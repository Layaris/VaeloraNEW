// Quattro oggetti piccoli: Presenze (in quale canale gioca ognuno), Indice (chi arriva primo tiene il nome), Freno (quante volte da un indirizzo), Posta (il codice via e-mail).
import { DurableObject, type StatoOggetto } from 'cloudflare:workers';
import { BATTE_OGNI_MS, chiave, SCADE_MS } from './altrove.ts';
import type { Ambiente, PortaIndice, PortaPresenze, RigaAltrove } from './ambiente.ts';
import { impronta, nuovoCodice } from './impronte.ts';

/** Un oggetto per ogni nome di personaggio e per ogni codice di recupero: dentro c'è solo di chi è. Le richieste a uno stesso oggetto vanno in fila, quindi due che chiedono lo stesso nome insieme non possono averlo tutti e due. */
export class Indice extends DurableObject<Ambiente> implements PortaIndice {
  constructor(ctx: StatoOggetto, env: Ambiente) { super(ctx, env); ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS voce (uno INTEGER PRIMARY KEY CHECK (uno = 1), chi TEXT NOT NULL)'); ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS riserva (uno INTEGER PRIMARY KEY CHECK (uno = 1), chi TEXT NOT NULL, verso TEXT NOT NULL, fino INTEGER NOT NULL)'); }
  private leggi() { return this.ctx.storage.sql.exec<{ chi: string }>('SELECT chi FROM voce').toArray()[0]?.chi ?? null; }
  /** passati i giorni la riserva se ne va da sola, quando qualcuno guarda */
  private riservato() { const sql = this.ctx.storage.sql, [q] = sql.exec<{ chi: string; verso: string; fino: number }>('SELECT chi, verso, fino FROM riserva').toArray(); if (!q || q.fino > Date.now()) return q; sql.exec('DELETE FROM riserva'); return undefined; }
  async riserva(chi: string, verso: string, fino: number) { const sql = this.ctx.storage.sql; if (this.leggi() !== chi) return; this.ctx.storage.transactionSync(() => { sql.exec('DELETE FROM voce'); sql.exec('INSERT OR REPLACE INTO riserva VALUES (1, ?, ?, ?)', chi, verso, fino); }); }
  async verso() { return this.riservato()?.verso ?? null; }
  async prendi(chi: string) { if (this.riservato()) return false; this.ctx.storage.sql.exec('INSERT OR IGNORE INTO voce VALUES (1, ?)', chi); return this.leggi() === chi; }
  async chi() { return this.leggi(); }
  async lascia(chi: string) { this.ctx.storage.sql.exec('DELETE FROM voce WHERE chi = ?', chi); }
}

/** Uno per regno: in quale zona sta giocando ognuno. Si scrive una riga solo quando cambia qualcosa, e una per zona al minuto. Senza ROWID: con una chiave di testo ogni scrittura ne varrebbe due. */
export class Presenze extends DurableObject<Ambiente> implements PortaPresenze {
  constructor(ctx: StatoOggetto, env: Ambiente) {
    super(ctx, env); ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS zona (nome TEXT PRIMARY KEY, vita TEXT NOT NULL, visto INTEGER NOT NULL) WITHOUT ROWID');
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS presenza (chiave TEXT PRIMARY KEY, zona TEXT NOT NULL, riga TEXT NOT NULL) WITHOUT ROWID'); ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS cambiato (chiave TEXT PRIMARY KEY, nome TEXT) WITHOUT ROWID');
  }
  private riga(nome: string): RigaAltrove | null {
    const [r] = this.ctx.storage.sql.exec<{ riga: string }>('SELECT p.riga AS riga FROM presenza p JOIN zona z ON z.nome = p.zona WHERE p.chiave = ? AND z.visto > ?', chiave(nome), Date.now() - SCADE_MS).toArray(); return r ? (JSON.parse(r.riga) as RigaAltrove) : null;
  }
  /** `vita` cambia ogni volta che la zona si riaccende: quello che aveva detto prima di cadere non vale più */
  async segna(zona: string, vita: string, righe: RigaAltrove[], cerca: string[]) {
    const sql = this.ctx.storage.sql, ora = Date.now(), [z] = sql.exec<{ vita: string; visto: number }>('SELECT vita, visto FROM zona WHERE nome = ?', zona).toArray();
    if (z?.vita !== vita) sql.exec('DELETE FROM presenza WHERE zona = ?', zona);
    if (z?.vita !== vita || ora - z.visto > BATTE_OGNI_MS / 2) sql.exec('INSERT OR REPLACE INTO zona VALUES (?, ?, ?)', zona, vita, ora);
    for (const r of righe) sql.exec('INSERT OR REPLACE INTO presenza VALUES (?, ?, ?)', chiave(r.nome), zona, JSON.stringify(r));
    return cerca.flatMap((n) => { const r = this.riga(n); return r && r.zona !== zona ? [r] : []; });
  }
  async esce(zona: string, nome: string) { this.ctx.storage.sql.exec('DELETE FROM presenza WHERE chiave = ? AND zona = ?', chiave(nome), zona); }
  async trova(nomi: string[]) { return nomi.flatMap((n) => this.riga(n) ?? []); }
  async dove(nome: string) { return this.riga(nome)?.zona ?? null; }
  async zone() { return this.ctx.storage.sql.exec<{ nome: string }>('SELECT nome FROM zona WHERE visto > ?', Date.now() - SCADE_MS).toArray().map((z) => z.nome); }
  // ---- i nomi cambiati (docs/29, 183). Chi ha un amico o un ignorato scritto col nome vecchio lo ritrova con quello nuovo quando rientra, anche dopo mesi
  async rinomina(vecchio: string, nuovo: string | null) {
    const k = chiave(vecchio), sql = this.ctx.storage.sql; this.ctx.storage.transactionSync(() => { if (nuovo !== null) sql.exec('DELETE FROM cambiato WHERE chiave = ?', chiave(nuovo)); for (const { chiave: q, nome } of sql.exec<{ chiave: string; nome: string | null }>('SELECT chiave, nome FROM cambiato WHERE nome IS NOT NULL').toArray()) if (chiave(nome!) === k) sql.exec('UPDATE cambiato SET nome = ? WHERE chiave = ?', nuovo, q); sql.exec('INSERT OR REPLACE INTO cambiato VALUES (?, ?)', k, nuovo); });
  }
  async nomi(l: string[]) { return l.flatMap((n): [string, string | null][] => { const [q] = this.ctx.storage.sql.exec<{ nome: string | null }>('SELECT nome FROM cambiato WHERE chiave = ?', chiave(n)).toArray(); return q ? [[n, q.nome]] : []; }); }
  async rinato(nome: string) { this.ctx.storage.sql.exec('DELETE FROM cambiato WHERE chiave = ?', chiave(nome)); }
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
/** Un codice vale solo per la cosa per cui è stato chiesto: quello per entrare non cancella niente, e il contrario. */ export type Scopo = 'entrare' | 'cancellare';
export type EsitoCodice = { ok: true; conto: string; nuovo: boolean } | { ok: false; motivo: 'codice_scaduto' | 'codice_sbagliato' | 'troppi_tentativi' | 'email_gia_usata' | 'email_diversa'; rimasti?: number };
/** Un oggetto per indirizzo e-mail (il suo nome è l'impronta, mai l'indirizzo): il codice in corso e il conto a cui porta. */
export class Posta extends DurableObject<Ambiente> {
  constructor(ctx: StatoOggetto, env: Ambiente) {
    super(ctx, env); ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS codici (scopo TEXT PRIMARY KEY, impronta TEXT NOT NULL, scade INTEGER NOT NULL, sbagli INTEGER NOT NULL) WITHOUT ROWID'); ctx.storage.sql.exec('DROP TABLE IF EXISTS codice');   // quella di prima, senza scopo: i suoi codici duravano dieci minuti
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS invio (quando INTEGER NOT NULL)'); ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS conto (uno INTEGER PRIMARY KEY CHECK (uno = 1), id TEXT NOT NULL)');
  }
  private sql<R>(testo: string, ...v: (string | number)[]) { return this.ctx.storage.sql.exec<R>(testo, ...v).toArray(); }
  /** `conto`: per una cosa che si fa dentro a un conto l'indirizzo dev'essere già il suo, altrimenti la lettera non parte. Quante lettere si possono chiedere si conta tutte insieme */
  async chiedi(scopo: Scopo, conto?: string): Promise<{ codice: string } | { tra: number } | { diversa: true }> {
    if (conto !== undefined && this.suo() !== conto) return { diversa: true };
    const codice = nuovoCodice(), segno = await this.segno(scopo, codice), ora = Date.now(); this.sql('DELETE FROM invio WHERE quando <= ?', ora - ORA_MS);
    const invii = this.sql<{ quando: number }>('SELECT quando FROM invio ORDER BY quando'), ultimo = invii.at(-1)?.quando ?? -Infinity;
    if (ora - ultimo < ANCORA_MS) return { tra: ultimo + ANCORA_MS - ora }; if (invii.length >= PER_ORA) return { tra: invii[0]!.quando + ORA_MS - ora };
    this.sql('INSERT INTO invio VALUES (?)', ora); this.sql('INSERT OR REPLACE INTO codici VALUES (?, ?, ?, 0)', scopo, segno, ora + DURA_MS); return { codice };
  }
  private segno(scopo: Scopo, codice: string) { return impronta(this.ctx.id.name + scopo + codice); }
  /** null = il codice è giusto, e da adesso non vale più; altrimenti perché no */
  private async sbagliato(scopo: Scopo, codice: string): Promise<Extract<EsitoCodice, { ok: false }> | null> {
    const segno = await this.segno(scopo, codice), [c] = this.sql<{ impronta: string; scade: number; sbagli: number }>('SELECT impronta, scade, sbagli FROM codici WHERE scopo = ?', scopo);
    if (!c || c.scade <= Date.now()) return { ok: false, motivo: 'codice_scaduto' }; if (c.sbagli >= TENTATIVI) return { ok: false, motivo: 'troppi_tentativi' };
    if (c.impronta !== segno) { this.sql('UPDATE codici SET sbagli = sbagli + 1 WHERE scopo = ?', scopo); const rimasti = TENTATIVI - c.sbagli - 1; return { ok: false, motivo: rimasti ? 'codice_sbagliato' : 'troppi_tentativi', rimasti }; }
    this.sql('DELETE FROM codici WHERE scopo = ?', scopo); return null;
  }
  private suo() { return this.sql<{ id: string }>('SELECT id FROM conto')[0]?.id; }
  /** Il codice giusto conferma una cosa che si fa dentro a `conto`: l'indirizzo dev'essere già il suo. Qui non si lega mai un indirizzo nuovo. */
  async conferma(scopo: Scopo, codice: string, conto: string): Promise<EsitoCodice> { return (await this.sbagliato(scopo, codice)) ?? (this.suo() === conto ? { ok: true, conto, nuovo: false } : { ok: false, motivo: 'email_diversa' }); }
  /** Il codice giusto vale una volta sola. `proposto`: il conto da usare se l'indirizzo è nuovo. `collega`: si sta dando un indirizzo a un conto di prova, quindi l'indirizzo dev'essere nuovo per forza. */
  async verifica(codice: string, proposto: string, collega: boolean): Promise<EsitoCodice> {
    const no = await this.sbagliato('entrare', codice); if (no) return no; const gia = this.suo();
    if (gia) return collega && gia !== proposto ? { ok: false, motivo: 'email_gia_usata' } : { ok: true, conto: gia, nuovo: false };
    this.sql('INSERT INTO conto VALUES (1, ?)', proposto); return { ok: true, conto: proposto, nuovo: true };
  }
}
