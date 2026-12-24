// Tre oggetti piccoli: Indice (chi arriva primo tiene il nome), Freno (quante volte da un indirizzo), Posta (il codice via e-mail).
import { DurableObject, type StatoOggetto } from 'cloudflare:workers';
import type { Ambiente, PortaIndice } from './ambiente.ts';
import { impronta, nuovoCodice } from './impronte.ts';

/** Un oggetto per ogni nome di personaggio e per ogni codice di recupero: dentro c'è solo di chi è. Le richieste a uno stesso oggetto vanno in fila, quindi due che chiedono lo stesso nome insieme non possono averlo tutti e due. */
export class Indice extends DurableObject<Ambiente> implements PortaIndice {
  constructor(ctx: StatoOggetto, env: Ambiente) { super(ctx, env); ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS voce (uno INTEGER PRIMARY KEY CHECK (uno = 1), chi TEXT NOT NULL)'); }
  private leggi() { return this.ctx.storage.sql.exec<{ chi: string }>('SELECT chi FROM voce').toArray()[0]?.chi ?? null; }
  async prendi(chi: string) { this.ctx.storage.sql.exec('INSERT OR IGNORE INTO voce VALUES (1, ?)', chi); return this.leggi() === chi; }
  async chi() { return this.leggi(); }
  async lascia(chi: string) { this.ctx.storage.sql.exec('DELETE FROM voce WHERE chi = ?', chi); }
}

/** Limite per indirizzo (docs/21.11): conta le prove dentro una finestra di tempo che scorre. Oltre, si rifiuta senza guardare altro. */
export class Freno extends DurableObject<Ambiente> {
  constructor(ctx: StatoOggetto, env: Ambiente) { super(ctx, env); ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS prova (che TEXT NOT NULL, quando INTEGER NOT NULL)'); }
  /** 0 = si può; altrimenti tra quanti millisecondi riprovare */
  async tocca(che: string, massimo: number, finestraMs: number): Promise<number> {
    const ora = Date.now(), sql = this.ctx.storage.sql; sql.exec('DELETE FROM prova WHERE che = ? AND quando <= ?', che, ora - finestraMs);
    const [r] = sql.exec<{ n: number; prima: number }>('SELECT COUNT(*) AS n, MIN(quando) AS prima FROM prova WHERE che = ?', che).toArray();
    if (r!.n >= massimo) return Math.max(1, r!.prima + finestraMs - ora);
    sql.exec('INSERT INTO prova VALUES (?, ?)', che, ora); return 0;
  }
}

/** docs/21.11: 6 cifre, 10 minuti, 5 tentativi */ const DURA_MS = 10 * 60_000, TENTATIVI = 5;
/** Un codice nuovo al minuto, cinque l'ora: nessuno può riempire la posta di un altro. */ const ANCORA_MS = 60_000, ORA_MS = 3_600_000, PER_ORA = 5;
export type EsitoCodice = { ok: true; conto: string; nuovo: boolean } | { ok: false; motivo: 'codice_scaduto' | 'codice_sbagliato' | 'troppi_tentativi' | 'email_gia_usata'; rimasti?: number };
/** Un oggetto per indirizzo e-mail (il suo nome è l'impronta, mai l'indirizzo): il codice in corso e il conto a cui porta. */
export class Posta extends DurableObject<Ambiente> {
  constructor(ctx: StatoOggetto, env: Ambiente) {
    super(ctx, env); ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS codice (uno INTEGER PRIMARY KEY CHECK (uno = 1), impronta TEXT NOT NULL, scade INTEGER NOT NULL, sbagli INTEGER NOT NULL)');
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS invio (quando INTEGER NOT NULL)'); ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS conto (uno INTEGER PRIMARY KEY CHECK (uno = 1), id TEXT NOT NULL)');
  }
  private sql<R>(testo: string, ...v: (string | number)[]) { return this.ctx.storage.sql.exec<R>(testo, ...v).toArray(); }
  async chiedi(): Promise<{ codice: string } | { tra: number }> {
    const codice = nuovoCodice(), segno = await impronta(this.ctx.id.name + codice), ora = Date.now(); this.sql('DELETE FROM invio WHERE quando <= ?', ora - ORA_MS);
    const invii = this.sql<{ quando: number }>('SELECT quando FROM invio ORDER BY quando'), ultimo = invii.at(-1)?.quando ?? -Infinity;
    if (ora - ultimo < ANCORA_MS) return { tra: ultimo + ANCORA_MS - ora }; if (invii.length >= PER_ORA) return { tra: invii[0]!.quando + ORA_MS - ora };
    this.sql('INSERT INTO invio VALUES (?)', ora); this.sql('INSERT OR REPLACE INTO codice VALUES (1, ?, ?, 0)', segno, ora + DURA_MS); return { codice };
  }
  /** Il codice giusto vale una volta sola. `proposto`: il conto da usare se l'indirizzo è nuovo. `collega`: si sta dando un indirizzo a un conto di prova, quindi l'indirizzo dev'essere nuovo per forza. */
  async verifica(codice: string, proposto: string, collega: boolean): Promise<EsitoCodice> {
    const segno = await impronta(this.ctx.id.name + codice), [c] = this.sql<{ impronta: string; scade: number; sbagli: number }>('SELECT impronta, scade, sbagli FROM codice');
    if (!c || c.scade <= Date.now()) return { ok: false, motivo: 'codice_scaduto' }; if (c.sbagli >= TENTATIVI) return { ok: false, motivo: 'troppi_tentativi' };
    if (c.impronta !== segno) { this.sql('UPDATE codice SET sbagli = sbagli + 1'); const rimasti = TENTATIVI - c.sbagli - 1; return { ok: false, motivo: rimasti ? 'codice_sbagliato' : 'troppi_tentativi', rimasti }; }
    this.sql('DELETE FROM codice'); const [gia] = this.sql<{ id: string }>('SELECT id FROM conto');
    if (gia) return collega && gia.id !== proposto ? { ok: false, motivo: 'email_gia_usata' } : { ok: true, conto: gia.id, nuovo: false };
    this.sql('INSERT INTO conto VALUES (1, ?)', proposto); return { ok: true, conto: proposto, nuovo: true };
  }
}
