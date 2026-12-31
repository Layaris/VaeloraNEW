// Durable Object di un conto: chi può entrarci (dispositivi collegati), i suoi personaggi, il magazzino comune, il registro di Aurei e oggetti,
// le sanzioni, e la regola "uno solo collegato, una sola zona proprietaria". Tutto in SQLite, tutto in fila: due richieste insieme non si pestano.
import { DurableObject, type StatoOggetto } from 'cloudflare:workers';
import type { Fattezze, Oggetto } from '@vaelora/protocol';
import { istanza } from '@vaelora/mappe';
import { convertiTesto, DATI, gradoFama, regnoAperto } from '@vaelora/shared';
import { nomeNo } from '@vaelora/shared/src/parole.ts';
import { nomeValido } from '@vaelora/sim/src/codifica/comandi.ts';
import { CAMBIO_MS, DOVE, NOMI, UN_CAMBIO_OGNI_MS, type Ambiente, type PortaConto, type Richiesta, type Scheda } from './ambiente.ts';
import { impronta, nuovoSegreto } from './impronte.ts';
import { avere, avereDi, differenza } from './registro.ts';

/** docs/01.1 */ const PERSONAGGI_MASSIMI = 5, OSPITE_MS = 30 * 86_400_000;
/** Limite della riga SQLite di un Durable Object: 2 MB. Un personaggio pieno sta sotto i 60 KB: oltre questo è un errore. */
const SCHEDA_MASSIMA = 512 * 1024;
/** Un dispositivo resta collegato 30 giorni dall'ultima volta; la data si riscrive al massimo una volta al giorno. */
const SESSIONE_MS = 30 * 86_400_000, RINNOVA_MS = 86_400_000, DISPOSITIVI_MASSIMI = 20, AVVISI_MASSIMI = 20;
/** docs/16.4: avviso, silenzio 1 ora, 1 giorno, 7 giorni, sospensione */
export const SANZIONI = ['avviso', 'ora', 'giorno', 'settimana', 'sospeso'] as const;
export type Sanzione = (typeof SANZIONI)[number];
const DURATA: Record<Sanzione, number> = { avviso: 0, ora: 3_600_000, giorno: 86_400_000, settimana: 7 * 86_400_000, sospeso: 0 };
const BLOCCATI_MASSIMI = 200;
/** docs/01.1: cancellare un personaggio. Spenta finché non è deciso quanti giorni ci sono per ripensarci (docs/35, 19): nessuno può chiederlo e niente viene tolto */ const CANCELLA = DATI.regole.cancellazione;
/** docs/01.1: cambiare nome. Spenta finché le regole non sono approvate (docs/29, 183) */ const RINOMINA = DATI.regole.cambioNome;
/** quello che gli altri oggetti devono ancora sapere: si riprova dopo un minuto, poi due, quattro… mai più di un'ora */ const RIPROVA_MS = 60_000, RIPROVA_MASSIMO_MS = 3_600_000;
/** nuovo null = cancellato. chiave: quella che teneva il nome vecchio; fino: quanto resta riservato */ interface Detto { vecchio: string; nuovo: string | null; regno: string; chiave: string; fino: number }
/** SQLite tiene i numeri interi fino a 2^53: abbastanza per "sempre" */ const SEMPRE = 8e15;
export interface Dispositivo { id: string; nome: string }
interface RigaConto { ospite: number; creato: number; maschera: string }
interface RigaSessione { id: string; impronta: string; dispositivo: string; nome: string; creata: number; scade: number; usata: number }
export interface VistaConto {
  ospite: boolean; /** quando scade la prova (millisecondi) */ scade: number | null; email: string; recupero: boolean; sospeso: boolean; mutoFino: number;
  personaggi: { nome: string; classe: string; corpo: string; fattezze?: Fattezze; regno: string; livello: number; via: string | null; ultimo: boolean; /** dove si è fermato, e quando (millisecondi) */ mappa: string | null; x: number; z: number; visto: number | null; /** quello che ha addosso, come lo vedono gli altri, e il grado della Fama da -4 a 4: servono alla schermata attorno al fuoco */ aspetto: { arma?: string; armatura?: string; piuArma: number; piuArmatura: number; tinta?: string }; coperto?: boolean; fama: number; /** chiesta la cancellazione: quando se ne va davvero (millisecondi) */ cancellato?: number; /** fino a quando può cambiare nome (millisecondi); manca se non può */ rinominaFino?: number }[];
  /** quante volte e per quanti giorni dalla nascita si può cambiare nome; manca se è spento */ cambioNome?: { volte: number; giorni: number };
  /** giorni per ripensarci; manca se la cancellazione è spenta */ cancellazione?: number;
  dispositivi: { id: string; nome: string; creata: number; usata: number; questo: boolean }[];
  avvisi: { id: number; tipo: string; testo: string; quando: number }[]; bloccati: string[];
}

export class Conto extends DurableObject<Ambiente> implements PortaConto {
  private coda: Promise<unknown> = Promise.resolve();
  /** l'ultima scheda ricevuta da questa sessione: basta in memoria, il disordine dura millisecondi */ private giunta = { sessione: '', numero: 0 };
  constructor(ctx: StatoOggetto, env: Ambiente) {
    super(ctx, env); const crea = (t: string) => ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS ' + t);
    crea('personaggio (chiave TEXT PRIMARY KEY, scheda TEXT NOT NULL, versione INTEGER NOT NULL) WITHOUT ROWID'); crea('proprietario (uno INTEGER PRIMARY KEY CHECK (uno = 1), zona TEXT NOT NULL, sessione TEXT NOT NULL, chiave TEXT NOT NULL)');
    // Dov'era l'ultimo personaggio, quando ha lasciato e quando ha cambiato canale l'ultima volta (millisecondi). Resta anche se l'oggetto dorme.
    crea('passaggio (uno INTEGER PRIMARY KEY CHECK (uno = 1), zona TEXT NOT NULL, chiave TEXT NOT NULL, lasciato INTEGER NOT NULL, cambiato INTEGER NOT NULL)');
    crea('visto (chiave TEXT PRIMARY KEY, zona TEXT NOT NULL, quando INTEGER NOT NULL) WITHOUT ROWID');   // dove e quando ha giocato ogni personaggio, per l'elenco
    crea('cancellato (chiave TEXT PRIMARY KEY, scade INTEGER NOT NULL) WITHOUT ROWID');   // chi è in attesa di essere cancellato, e fino a quando si può annullare
    // Il cambio del nome: quando è nato ognuno (si cerca nel registro una volta sola), i nomi avuti, quello che si sta prendendo adesso, e quello che gli altri oggetti devono ancora sapere.
    crea('nascita (chiave TEXT PRIMARY KEY, quando INTEGER NOT NULL) WITHOUT ROWID'); crea('rinominato (id INTEGER PRIMARY KEY, chiave TEXT NOT NULL, da TEXT NOT NULL, a TEXT NOT NULL, quando INTEGER NOT NULL)');
    crea('rinomina (chiave TEXT PRIMARY KEY, nuova TEXT NOT NULL) WITHOUT ROWID'); crea('da_dire (id INTEGER PRIMARY KEY AUTOINCREMENT, dati TEXT NOT NULL, tentativi INTEGER NOT NULL DEFAULT 0)');
    crea('conto (uno INTEGER PRIMARY KEY CHECK (uno = 1), ospite INTEGER NOT NULL, creato INTEGER NOT NULL, maschera TEXT NOT NULL)');
    crea('sessione (id TEXT PRIMARY KEY, impronta TEXT NOT NULL UNIQUE, dispositivo TEXT NOT NULL, nome TEXT NOT NULL, creata INTEGER NOT NULL, scade INTEGER NOT NULL, usata INTEGER NOT NULL)');
    crea('conosciuto (dispositivo TEXT PRIMARY KEY) WITHOUT ROWID'); crea('avviso (id INTEGER PRIMARY KEY AUTOINCREMENT, tipo TEXT NOT NULL, testo TEXT NOT NULL, quando INTEGER NOT NULL)');
    crea('recupero (uno INTEGER PRIMARY KEY CHECK (uno = 1), impronta TEXT NOT NULL)'); crea('magazzino (uno INTEGER PRIMARY KEY CHECK (uno = 1), cose TEXT NOT NULL)');
    crea('bloccato (nome TEXT PRIMARY KEY) WITHOUT ROWID'); crea('sanzione (id INTEGER PRIMARY KEY AUTOINCREMENT, tipo TEXT NOT NULL, motivo TEXT NOT NULL, quando INTEGER NOT NULL, fino INTEGER NOT NULL, tolta INTEGER NOT NULL DEFAULT 0)');
    // Solo aggiunte: nessuna istruzione di questo file cambia o toglie una riga del registro.
    // Senza AUTOINCREMENT: quello scrive una riga in più a ogni aggiunta (la tabella sqlite_sequence), e qui il numero cresce comunque, perché non si toglie mai niente.
    crea('movimento (id INTEGER PRIMARY KEY, quando INTEGER NOT NULL, dove TEXT NOT NULL, sessione TEXT NOT NULL, aurei INTEGER NOT NULL, cose TEXT NOT NULL, perche TEXT NOT NULL)');
  }
  private sql<R>(testo: string, ...v: (string | number | null)[]) { return this.ctx.storage.sql.exec<R>(testo, ...v).toArray(); }
  private scheda(chiave: string): Scheda | null { const [r] = this.sql<{ scheda: string }>('SELECT scheda FROM personaggio WHERE chiave = ?', chiave); return r ? (JSON.parse(convertiTesto(r.scheda)) as Scheda) : null; }

  private visto(chiave: string, zona: string) { this.sql('INSERT OR REPLACE INTO visto VALUES (?, ?, ?)', chiave, zona, Date.now()); }

  // ---- il magazzino è del conto (docs/01.1): sta in una riga sua, e nella scheda ci va solo mentre si gioca
  private cose(): (Oggetto | null)[] | undefined { const [r] = this.sql<{ cose: string }>('SELECT cose FROM magazzino'); return r ? (JSON.parse(convertiTesto(r.cose)) as (Oggetto | null)[]) : undefined; }
  private scrivi(chiave: string, scheda: Scheda) {
    const { magazzino: _, ...senza } = scheda.salvato.stato, testo = JSON.stringify({ ...scheda, salvato: { ...scheda.salvato, stato: senza } });
    if (testo.length > SCHEDA_MASSIMA) throw new Error('scheda troppo grande');
    this.sql('INSERT INTO personaggio VALUES (?, ?, 1) ON CONFLICT(chiave) DO UPDATE SET scheda = excluded.scheda, versione = versione + 1', chiave, testo);
  }
  /** scheda, magazzino e registro insieme: o tutto o niente */
  private conserva(chiave: string, testo: string, sessione: string, dove: string, perche: string) {
    this.ctx.storage.transactionSync(() => {
      const nuova = JSON.parse(testo) as Scheda, st = nuova.salvato.stato, prima = avere(this.scheda(chiave)), dopo = avere(nuova), cose = differenza(prima.cose, dopo.cose), aurei = dopo.aurei - prima.aurei, mag = this.cose();
      this.scrivi(chiave, nuova); if (st.magazzino) { const q = JSON.stringify(st.magazzino); if (q !== JSON.stringify(mag)) { if (q.length > SCHEDA_MASSIMA) throw new Error('magazzino troppo grande'); this.sql('INSERT OR REPLACE INTO magazzino VALUES (1, ?)', q); } }
      const nelMag = st.magazzino ? differenza(avereDi(mag ?? []), avereDi(st.magazzino)) : [], ora = Date.now();
      if (aurei || cose.length) this.sql('INSERT INTO movimento (quando, dove, sessione, aurei, cose, perche) VALUES (?, ?, ?, ?, ?, ?)', ora, `${chiave}@${dove}`, sessione, aurei, JSON.stringify(cose), perche);
      if (nelMag.length) this.sql('INSERT INTO movimento (quando, dove, sessione, aurei, cose, perche) VALUES (?, ?, ?, 0, ?, ?)', ora, 'magazzino', sessione, JSON.stringify(nelMag), chiave);
    });
  }
  /** docs/21.10, controllo notturno: la somma del registro è uguale a quello che c'è, nessun oggetto sta in due posti, niente sotto zero. [] = tutto torna */
  async controlla(): Promise<string[]> {
    const sbagli: string[] = [], somma = new Map<string, { aurei: number; cose: Map<string, number> }>(), posti = new Map<string, string>();
    for (const r of this.sql<{ dove: string; aurei: number; cose: string }>('SELECT dove, aurei, cose FROM movimento ORDER BY id')) { const k = r.dove.split('@')[0]!; let s = somma.get(k); if (!s) somma.set(k, (s = { aurei: 0, cose: new Map() })); s.aurei += r.aurei; for (const [uid, , , n] of JSON.parse(r.cose) as [string, string, number, number][]) s.cose.set(uid, (s.cose.get(uid) ?? 0) + n); }
    const guarda = (k: string, aurei: number, cose: ReturnType<typeof avereDi>) => {
      const s = somma.get(k) ?? { aurei: 0, cose: new Map<string, number>() }; if (s.aurei !== aurei || aurei < 0) sbagli.push(`${k}: Aurei ${aurei}, dal registro ${s.aurei}`);
      for (const [uid, o] of cose) { if (s.cose.get(uid) !== o.quanti || o.quanti <= 0) sbagli.push(`${k}: ${uid} ${o.quanti}, dal registro ${s.cose.get(uid) ?? 0}`); if (posti.has(uid)) sbagli.push(`${uid} sta in ${posti.get(uid)} e in ${k}`); posti.set(uid, k); }
      for (const [uid, n] of s.cose) if (n !== 0 && !cose.has(uid)) sbagli.push(`${k}: ${uid} manca, dal registro ${n}`);
    };
    for (const { chiave } of this.sql<{ chiave: string }>('SELECT chiave FROM personaggio')) { const a = avere(this.scheda(chiave)); guarda(chiave, a.aurei, a.cose); } guarda('magazzino', 0, avereDi(this.cose() ?? [])); return sbagli;
  }
  async movimenti(quanti = 50) { return this.sql<{ quando: number; dove: string; aurei: number; cose: string; perche: string }>('SELECT quando, dove, aurei, cose, perche FROM movimento ORDER BY id DESC LIMIT ?', quanti); }

  // ---- chi può entrare
  private riga() { return this.sql<RigaConto>('SELECT ospite, creato, maschera FROM conto')[0]; }
  private avvisa(tipo: string, testo: string) { this.sql('INSERT INTO avviso (tipo, testo, quando) VALUES (?, ?, ?)', tipo, testo, Date.now()); this.sql('DELETE FROM avviso WHERE id NOT IN (SELECT id FROM avviso ORDER BY id DESC LIMIT ?)', AVVISI_MASSIMI); }
  /** Il conto nasce la prima volta; con un indirizzo non è più di prova. Ridà il segreto del dispositivo: è l'unica volta che esiste in chiaro. */
  async apri(chi: Dispositivo, maschera: string | null): Promise<{ segreto: string; scade: number; dispositivoNuovo: boolean }> {
    const segreto = nuovoSegreto(), segno = await impronta(segreto), ora = Date.now(), scade = ora + SESSIONE_MS;
    return this.ctx.storage.transactionSync(() => {
      if (!this.riga()) this.sql('INSERT INTO conto VALUES (1, ?, ?, ?)', maschera === null ? 1 : 0, ora, maschera ?? ''); else if (maschera !== null) this.sql('UPDATE conto SET ospite = 0, maschera = ?', maschera);
      const altri = this.sql('SELECT 1 FROM conosciuto LIMIT 1').length > 0, nuovo = altri && !this.sql('SELECT 1 FROM conosciuto WHERE dispositivo = ?', chi.id).length;
      this.sql('INSERT OR IGNORE INTO conosciuto VALUES (?)', chi.id); if (nuovo) this.avvisa('dispositivo', chi.nome);
      this.sql('DELETE FROM sessione WHERE dispositivo = ? OR scade <= ?', chi.id, ora);                          // lo stesso dispositivo ha un gettone solo
      this.sql('INSERT INTO sessione VALUES (?, ?, ?, ?, ?, ?, ?)', crypto.randomUUID(), segno, chi.id, chi.nome, ora, scade, ora);
      this.sql('DELETE FROM sessione WHERE id NOT IN (SELECT id FROM sessione ORDER BY usata DESC, rowid DESC LIMIT ?)', DISPOSITIVI_MASSIMI);
      return { segreto, scade, dispositivoNuovo: nuovo };
    });
  }
  private sospeso() { return this.sql("SELECT 1 FROM sanzione WHERE tipo = 'sospeso' AND tolta = 0").length > 0; }
  private muto() { return this.sql<{ fino: number | null }>("SELECT MAX(fino) AS fino FROM sanzione WHERE tipo <> 'sospeso' AND tolta = 0")[0]?.fino ?? 0; }
  /** null = vale; altrimenti perché no */
  private perche(segno: string): string | null {
    const [s] = this.sql<RigaSessione>('SELECT * FROM sessione WHERE impronta = ?', segno), ora = Date.now(); if (!s || s.scade <= ora) return 'gettone';
    if (ora - s.usata > RINNOVA_MS) this.sql('UPDATE sessione SET usata = ?, scade = ? WHERE id = ?', ora, ora + SESSIONE_MS, s.id); return null;
  }
  private perchePerGiocare(segno: string): string | null { const p = this.perche(segno), c = this.riga(); return p ?? (this.sospeso() ? 'sospeso' : c?.ospite && Date.now() > c.creato + OSPITE_MS ? 'prova_finita' : null); }
  async vale(segno: string) { return this.perchePerGiocare(segno); }
  async valido(segno: string) { return this.perche(segno) === null; }
  async vista(segno: string): Promise<VistaConto | null> {
    if (this.perche(segno)) return null; this.togliScaduti(); const c = this.riga()!, [u] = this.sql<{ chiave: string }>('SELECT chiave FROM passaggio');
    return {
      ospite: !!c.ospite, scade: c.ospite ? c.creato + OSPITE_MS : null, email: c.maschera, recupero: this.sql('SELECT 1 FROM recupero').length > 0, sospeso: this.sospeso(), mutoFino: this.muto(), ...(CANCELLA.approvato && { cancellazione: CANCELLA.giorni }), ...(RINOMINA.approvato && { cambioNome: { volte: RINOMINA.volte, giorni: RINOMINA.entroGiorni } }),
      personaggi: this.sql<{ chiave: string }>('SELECT chiave FROM personaggio').map(({ chiave }) => { const { stato: s, x, z } = this.scheda(chiave)!.salvato, [v] = this.sql<{ zona: string; quando: number }>('SELECT zona, quando FROM visto WHERE chiave = ?', chiave); return { nome: s.nome, classe: s.classe, corpo: s.corpo, ...(s.fattezze && { fattezze: s.fattezze }), regno: s.regno, livello: s.livello, via: s.via, ultimo: u?.chiave === chiave, mappa: v?.zona.split('/')[0] ?? null, x, z, visto: v?.quando ?? null, aspetto: { ...(s.indossato?.arma && { arma: s.indossato.arma.id }), ...(s.indossato?.armatura && { armatura: s.indossato.armatura.id }), piuArma: s.indossato?.arma?.piu ?? 0, piuArmatura: s.indossato?.armatura?.piu ?? 0, ...(s.indossato?.armatura?.tinta && { tinta: s.indossato.armatura.tinta }) }, ...(s.indossato?.mantello && { coperto: true }), fama: gradoFama(s.fama ?? 0), ...(CANCELLA.approvato && this.inAttesa(chiave)), ...(RINOMINA.approvato && !this.nonRinomina(chiave) && { rinominaFino: this.scadeNome(chiave) }) }; }),
      dispositivi: this.sql<RigaSessione>('SELECT * FROM sessione WHERE scade > ? ORDER BY usata DESC', Date.now()).map((s) => ({ id: s.id, nome: s.nome, creata: s.creata, usata: s.usata, questo: s.impronta === segno })),
      avvisi: this.sql<{ id: number; tipo: string; testo: string; quando: number }>('SELECT * FROM avviso ORDER BY id DESC'), bloccati: this.sql<{ nome: string }>('SELECT nome FROM bloccato').map((b) => b.nome),
    };
  }
  async letti(segno: string): Promise<boolean> { if (this.perche(segno)) return false; this.sql('DELETE FROM avviso'); return true; }
  /** `id` null = tutti tranne questo. Chi sta giocando con quel gettone esce subito. */
  async scollega(segno: string, id: string | null): Promise<boolean> {
    if (this.perche(segno)) return false; const via = id === null ? this.sql<RigaSessione>('SELECT * FROM sessione WHERE impronta <> ?', segno) : this.sql<RigaSessione>('SELECT * FROM sessione WHERE id = ?', id);
    for (const s of via) this.sql('DELETE FROM sessione WHERE id = ?', s.id); for (const s of via) await this.caccia(s.impronta); return via.length > 0;
  }
  async esci(segno: string): Promise<boolean> { if (this.perche(segno)) return false; this.sql('DELETE FROM sessione WHERE impronta = ?', segno); await this.caccia(segno); return true; }
  private async caccia(segno: string | null) { const [p] = this.sql<{ zona: string }>('SELECT zona FROM proprietario'); if (p) try { await this.zona(p.zona).scollega(this.ctx.id.name!, segno); } catch (e) { console.error('scollega', e); } }
  /** Il codice di recupero: uno solo, quello nuovo annulla il vecchio. Ridà l'impronta di quello di prima, da togliere dall'indice. */
  async nuovoRecupero(segno: string, codice: string): Promise<{ ok: boolean; vecchio: string | null }> {
    if (this.perche(segno)) return { ok: false, vecchio: null }; const [v] = this.sql<{ impronta: string }>('SELECT impronta FROM recupero'); this.sql('INSERT OR REPLACE INTO recupero VALUES (1, ?)', codice); return { ok: true, vecchio: v?.impronta ?? null };
  }
  /** Entra chi ha il codice di recupero: vale una volta, e tutti gli altri dispositivi si scollegano. */
  async recupera(codice: string): Promise<boolean> {
    if (!this.sql('DELETE FROM recupero WHERE impronta = ? RETURNING impronta', codice).length) return false;
    this.sql('DELETE FROM sessione'); this.avvisa('recupero', ''); await this.caccia(null); return true;
  }

  // ---- cancellare un personaggio (docs/01.1): si chiede, si conferma con un codice (lo controlla accesso.ts) e per qualche giorno si può annullare
  private inAttesa(chiave: string) { const [r] = this.sql<{ scade: number }>('SELECT scade FROM cancellato WHERE chiave = ?', chiave); return r && { cancellato: r.scade }; }
  private chiaveDi(nome: string) { const n = chiaveNome(nome); return this.sql<{ chiave: string }>('SELECT chiave FROM personaggio').find((p) => chiaveNome(p.chiave.split('/')[1]!) === n)?.chiave; }
  /** I giorni sono passati: se ne va la scheda, e il registro dice dove sono finiti Aurei e oggetti. Il magazzino è del conto e resta; anche il nome resta di questo conto, così nessuno può farsi passare per lui */
  private togliScaduti(giaInFila = false) {
    if (!CANCELLA.approvato) return; for (const { chiave } of this.sql<{ chiave: string }>('SELECT chiave FROM cancellato WHERE scade <= ?', Date.now())) this.ctx.storage.transactionSync(() => {
      const st = this.scheda(chiave)?.salvato.stato; if (st) { this.sql('INSERT INTO da_dire (dati) VALUES (?)', JSON.stringify({ vecchio: st.nome, nuovo: null, regno: st.regno, chiave, fino: 0 } satisfies Detto)); if (!giaInFila) this.poi(); }   // Compagnia e amici: scritto insieme alla cancellazione, così arriva anche se adesso non rispondono
      const a = avere(this.scheda(chiave)); this.sql('INSERT INTO movimento (quando, dove, sessione, aurei, cose, perche) VALUES (?, ?, ?, ?, ?, ?)', Date.now(), chiave, '', -a.aurei, JSON.stringify(differenza(a.cose, new Map())), 'cancellato');
      for (const dove of ['personaggio', 'visto', 'passaggio', 'cancellato', 'nascita', 'rinominato']) this.sql(`DELETE FROM ${dove} WHERE chiave = ?`, chiave);
    });
  }
  // ---- quello che gli altri oggetti devono sapere, e la sveglia
  /** in fila con gli ingressi: niente si pesta */ private inFila<T>(f: () => Promise<T>): Promise<T> { const fatto = this.coda.then(f); this.coda = fatto.catch(() => {}); return fatto; }
  private poi() { this.ctx.waitUntil(this.inFila(() => this.sistema()).catch((e) => console.error('sistema', e))); }
  /** Un oggetto che dorme si sveglia da solo il giorno in cui un personaggio va cancellato: la Compagnia e gli amici non aspettano che il padrone torni. Una sola sveglia, solo se serve. */
  async alarm() { await this.inFila(() => this.sistema()); }
  private async arma() {
    const [t] = this.sql<{ n: number; t: number | null }>('SELECT COUNT(*) AS n, MAX(tentativi) AS t FROM da_dire'), [c] = CANCELLA.approvato ? this.sql<{ q: number | null }>('SELECT MIN(scade) AS q FROM cancellato') : [], sospeso = t!.n > 0 || this.sql('SELECT 1 FROM rinomina LIMIT 1').length > 0;
    const quando = Math.min(c?.q ?? Infinity, sospeso ? Date.now() + Math.min(RIPROVA_MASSIMO_MS, RIPROVA_MS * 2 ** (t!.t ?? 0)) : Infinity); if (Number.isFinite(quando)) await this.ctx.storage.setAlarm(quando); else if ((await this.ctx.storage.getAlarm()) !== null) await this.ctx.storage.deleteAlarm();
  }
  private async sistema() {
    this.togliScaduti(true); try {
      // un cambio di nome rimasto a metà (la macchina è caduta tra il nome preso e la scheda scritta): il nome si libera, il personaggio è com'era
      for (const { chiave, nuova } of this.sql<{ chiave: string; nuova: string }>('SELECT chiave, nuova FROM rinomina')) { await this.indice(nuova.split('/')[1]!).lascia(this.io() + nuova); this.sql('DELETE FROM rinomina WHERE chiave = ?', chiave); }
      await this.dici();
    } finally { await this.arma(); }
  }
  /** Una alla volta, nell'ordine in cui sono successe. Ripeterle non cambia niente; la riga si toglie solo quando sono arrivate tutte. */
  private async dici() {
    for (const { id, dati } of this.sql<{ id: number; dati: string }>('SELECT id, dati FROM da_dire ORDER BY id')) {
      const d = JSON.parse(dati) as Detto, compagnie = this.env.COMPAGNIE.getByName('tutto', DOVE); try {
        if (d.nuovo !== null) await this.indice(d.vecchio).riserva(this.io() + d.chiave, d.nuovo, d.fino); await this.env.PRESENZE.getByName(NOMI, DOVE).rinomina(d.vecchio, d.nuovo);
        await (d.nuovo === null ? this.mercato().dimentica(d.vecchio) : this.mercato().rinomina(d.vecchio, d.nuovo));
        if (d.nuovo === null) await compagnie.cancellato(d.vecchio, d.regno); else await compagnie.rinominato(`nome/${this.io()}${id}`, d.vecchio, d.nuovo, d.regno);
        await Promise.all((await this.env.PRESENZE.getByName(d.regno, DOVE).zone()).map(async (z) => { try { await this.zona(z).rinominato(d.vecchio, d.nuovo); } catch (e) { console.error('rinominato', z, e); } }));   // chi è in una zona che non risponde lo saprà quando rientra
        this.sql('DELETE FROM da_dire WHERE id = ?', id);
      } catch (e) { this.sql('UPDATE da_dire SET tentativi = tentativi + 1 WHERE id = ?', id); throw e; }
    }
  }
  private io() { return this.ctx.id.name! + '/'; }
  async regnoDi(chiave: string) { return this.scheda(chiave)?.salvato.stato.regno ?? null; }
  private mercato() { return this.env.MERCATO.getByName('tutto', DOVE); }
  private indice(nome: string) { return this.env.INDICE.getByName(chiaveNome(nome), DOVE); }
  /** amici e ignorati scritti con un nome che non c'è più: si guardano una volta, a ogni ingresso, tutti insieme */
  private async cambiati(chiave: string): Promise<Map<string, string | null>> {
    const l = [...(this.scheda(chiave)?.salvato.stato.amici ?? []).map((a) => a.nome), ...this.sql<{ nome: string }>('SELECT nome FROM bloccato').map((b) => b.nome)]; if (!l.length) return new Map();
    try { return new Map((await this.env.PRESENZE.getByName(NOMI, DOVE).nomi(l)).map(([a, b]) => [a.trim().toLowerCase(), b])); } catch (e) { console.error('nomi', e); return new Map(); }
  }

  // ---- cambiare nome (docs/01.1; numeri in dati/regole.json, cambioNome)
  private nato(chiave: string): number | null {
    const [n] = this.sql<{ quando: number }>('SELECT quando FROM nascita WHERE chiave = ?', chiave); if (n) return n.quando;
    const [m] = this.sql<{ quando: number }>("SELECT quando FROM movimento WHERE dove >= ? AND dove < ? AND perche LIKE '%nascita%' ORDER BY id DESC LIMIT 1", chiave + '@', chiave + 'A'); this.sql('INSERT INTO nascita VALUES (?, ?)', chiave, m?.quando ?? 0); return m?.quando ?? 0;
  }
  private scadeNome(chiave: string) { return (this.nato(chiave) ?? 0) + RINOMINA.entroGiorni * 86_400_000; }
  /** perché questo personaggio adesso non può cambiare nome, qualunque nome scelga; null = può */
  private nonRinomina(chiave: string): string | null {
    if (this.inAttesa(chiave)) return 'cancellato'; if (this.sql<{ n: number }>('SELECT COUNT(*) AS n FROM rinominato WHERE chiave = ?', chiave)[0]!.n >= RINOMINA.volte) return 'nome_gia_cambiato'; if (Date.now() >= this.scadeNome(chiave)) return 'nome_tardi';
    if (this.sql('SELECT 1 FROM proprietario WHERE chiave = ?', chiave).length) return 'in_gioco'; return this.inSospeso(this.scheda(chiave)!);
  }
  /** Roba, Aurei o impegni ancora fuori dalla sua borsa, scritti altrove col suo nome: prima li chiude. Vale per il nome e per la cancellazione: chi aggiunge aste o ordini al mercato li conta qui, così nessuno resta a metà */
  private inSospeso(s: Scheda): string | null { const b = s.salvato.stato.bancarella; return s.banco || s.compere?.length || s.passaggi?.length || s.pratica || b?.merce.length || b?.incasso ? 'bancarella' : null; }
  /** Il personaggio non gioca, il nome è libero e passa gli stessi controlli di chi nasce. Prima si scrive l'intenzione, poi si prende il nome nuovo, poi scheda e registro cambiano insieme: se la macchina cade in mezzo o è tutto fatto o niente. */
  rinomina(segno: string, nome: string, nuovo: string): Promise<{ ok: true; nome: string; riservatoFino: number } | { ok: false; motivo: string }> {
    return this.inFila(async () => {
      const no = (motivo: string) => ({ ok: false as const, motivo }), male = this.perchePerGiocare(segno); if (male) return no(male); if (!RINOMINA.approvato) return no('richiesta'); this.togliScaduti(true); const chiave = this.chiaveDi(nome); if (!chiave) return no('richiesta');
      const ferma = this.nonRinomina(chiave) ?? (this.scheda(chiave)!.fondazione ? 'in_gioco' : null) ?? (!nomeValido(nuovo) ? 'nome' : chiaveNome(nuovo) === chiaveNome(chiave.split('/')[1]!) ? 'nome_uguale' : nomeNo(nuovo)) ?? ((await this.mercato().impegni(nome)) ? 'bancarella' : null); if (ferma) return no(ferma);   // ordini, aste e cassa stanno nel mercato col suo nome
      await this.sistema(); const nuova = `${chiave.split('/')[0]}/${nuovo.trim().toLowerCase()}`; this.sql('INSERT OR REPLACE INTO rinomina VALUES (?, ?)', chiave, nuova); await this.arma();
      if (!(await this.prendiNome(nuova))) { this.sql('DELETE FROM rinomina WHERE chiave = ?', chiave); await this.arma(); return no('nome_preso'); }
      const fino = Date.now() + RINOMINA.riservatoGiorni * 86_400_000, dice = this.ctx.storage.transactionSync(() => {
        const s = this.scheda(chiave)!, st = s.salvato.stato, vecchio = st.nome, a = avere(s), ora = Date.now(), muovi = (k: string, aurei: number, cose: ReturnType<typeof differenza>) => this.sql('INSERT INTO movimento (quando, dove, sessione, aurei, cose, perche) VALUES (?, ?, ?, ?, ?, ?)', ora, k, '', aurei, JSON.stringify(cose), 'rinominato');
        st.nome = nuovo; this.sql('DELETE FROM personaggio WHERE chiave = ?', chiave); this.scrivi(nuova, s); muovi(chiave, -a.aurei, differenza(a.cose, new Map())); muovi(nuova, a.aurei, differenza(new Map(), a.cose));
        for (const t of ['visto', 'nascita', 'rinominato', 'passaggio']) { if (t === 'visto' || t === 'nascita') this.sql(`DELETE FROM ${t} WHERE chiave = ?`, nuova); this.sql(`UPDATE ${t} SET chiave = ? WHERE chiave = ?`, nuova, chiave); }
        this.sql('INSERT INTO rinominato (chiave, da, a, quando) VALUES (?, ?, ?, ?)', nuova, vecchio, nuovo, ora); this.sql('DELETE FROM rinomina WHERE chiave = ?', chiave); this.sql('INSERT INTO da_dire (dati) VALUES (?)', JSON.stringify({ vecchio, nuovo, regno: st.regno, chiave, fino } satisfies Detto)); return true;
      });
      if (dice) await this.sistema().catch((e) => console.error('rinominato', e)); return { ok: true, nome: nuovo, riservatoFino: fino };   // il nome è già cambiato: se qualcuno non ha risposto ci pensa la sveglia
    });
  }
  /** Perché adesso non si può cancellare; null = si può. Si chiede prima di consumare il codice, così dopo aver chiuso il gioco o il banco è ancora buono */
  async ostacolo(segno: string, nome: string): Promise<string | null> {
    const no = this.perche(segno); if (no) return no; const chiave = this.chiaveDi(nome); if (!CANCELLA.approvato || !chiave) return 'richiesta'; if (this.inAttesa(chiave)) return null;
    if (this.sql('SELECT 1 FROM proprietario WHERE chiave = ?', chiave).length) return 'in_gioco';
    const s = this.scheda(chiave)!, fuori = this.inSospeso(s); if (fuori) return fuori;   // roba e Aurei ancora fuori dalla sua borsa: prima se li riprende
    if (await this.mercato().impegni(s.salvato.stato.nome)) return 'bancarella';   // ordini, aste, offerte e cassa
    return s.fondazione ? 'capitano' : this.env.COMPAGNIE.getByName('tutto', DOVE).trattiene(s.salvato.stato.nome);   // docs/35.19: gli altri non restano senza, e tesoreria, deposito e guerra non spariscono con lui
  }
  /** Il codice è già stato controllato. `scade`: fino a quando si può annullare */
  cancella(segno: string, nome: string): Promise<{ ok: true; scade: number } | { ok: false; motivo: string }> { return this.inFila(() => this.segnaDaCancellare(segno, nome)); }
  private async segnaDaCancellare(segno: string, nome: string): Promise<{ ok: true; scade: number } | { ok: false; motivo: string }> {
    const no = await this.ostacolo(segno, nome); if (no) return { ok: false, motivo: no }; const chiave = this.chiaveDi(nome)!, gia = this.inAttesa(chiave); if (gia) return { ok: true, scade: gia.cancellato };
    /* prima lo sa la sua Compagnia: se poi qui non si scrive niente, basta che giochi e torna come prima */ const st = this.scheda(chiave)?.salvato.stato, suo = st && (await this.env.COMPAGNIE.getByName('tutto', DOVE).inPartenza(st.nome, true)); if (suo) return { ok: false, motivo: suo };
    const scade = Date.now() + CANCELLA.giorni * 86_400_000; this.sql('INSERT INTO cancellato VALUES (?, ?)', chiave, scade); await this.arma(); return { ok: true, scade };
  }
  /** Per ripensarci basta essere entrati nel conto */
  async tieni(segno: string, nome: string): Promise<boolean> { if (this.perche(segno)) return false; this.togliScaduti(); const chiave = this.chiaveDi(nome); const ok = !!chiave && this.sql('DELETE FROM cancellato WHERE chiave = ? RETURNING chiave', chiave).length > 0; if (ok) { const st = this.scheda(chiave!)?.salvato.stato; if (st) await this.env.COMPAGNIE.getByName('tutto', DOVE).inPartenza(st.nome, false).catch((e) => console.error('compagnie', e)); /* se non risponde, basta che giochi */ await this.arma(); } return ok; }

  // ---- persone (docs/16.4)
  async blocca(nome: string, si: boolean): Promise<string[] | null> {
    const n = nome.trim().toLowerCase(); if (!si) this.sql('DELETE FROM bloccato WHERE nome = ?', n); else if (this.sql<{ n: number }>('SELECT COUNT(*) AS n FROM bloccato')[0]!.n >= BLOCCATI_MASSIMI) return null; else this.sql('INSERT OR IGNORE INTO bloccato VALUES (?)', n);
    return this.sql<{ nome: string }>('SELECT nome FROM bloccato').map((b) => b.nome);
  }
  /** Decide sempre una persona. */
  async sanziona(tipo: Sanzione, motivo: string): Promise<void> {
    const ora = Date.now(), fino = tipo === 'sospeso' ? SEMPRE : ora + DURATA[tipo]; this.sql('INSERT INTO sanzione (tipo, motivo, quando, fino) VALUES (?, ?, ?, ?)', tipo, motivo, ora, fino); this.avvisa('sanzione_' + tipo, motivo);
    if (tipo === 'sospeso') return this.caccia(null); if (tipo === 'avviso') return;
    const [p] = this.sql<{ zona: string }>('SELECT zona FROM proprietario'); if (p) await this.zona(p.zona).silenzia(this.ctx.id.name!, fino);
  }
  /** la decisione si può contestare e togliere: la riga resta scritta */
  async perdona(): Promise<void> { this.sql('UPDATE sanzione SET tolta = 1'); const [p] = this.sql<{ zona: string }>('SELECT zona FROM proprietario'); if (p) await this.zona(p.zona).silenzia(this.ctx.id.name!, 0); }

  // ---- personaggi e zone
  private zona(nome: string) { return this.env.ZONA.getByName(nome, DOVE); }
  /** docs/01.1: cinque personaggi per conto, tutti dello stesso regno; il nome è uno solo in tutto il gioco */
  private async vietato(chi: Richiesta): Promise<string | null> {
    this.togliScaduti(); if (CANCELLA.approvato && this.inAttesa(chi.chiave)) return 'cancellato'; if (this.sql('SELECT 1 FROM personaggio WHERE chiave = ?', chi.chiave).length) return null;
    const altri = this.sql<{ scheda: string }>('SELECT scheda FROM personaggio'); if (altri.length >= PERSONAGGI_MASSIMI) return 'troppi_personaggi';
    if (altri.length && (JSON.parse(altri[0]!.scheda) as Scheda).salvato.stato.regno !== chi.regno) return 'altro_regno'; if (!regnoAperto(chi.regno)) return 'regno_chiuso';
    const suo = chi.chiave.split('/')[1]!, brutto = nomeNo(suo); if (brutto) return brutto;                                     // solo per chi nasce adesso: chi c'è già resta com'è
    if (!(await this.prendiNome(chi.chiave))) return 'nome_preso';
    // chi l'aveva prima (cancellato, o con un altro nome da più di un mese) non c'entra più: chi lo aveva tra gli amici non si ritrova questo
    if (CANCELLA.approvato || RINOMINA.approvato) { for (const { id, dati } of this.sql<{ id: number; dati: string }>('SELECT id, dati FROM da_dire')) if (chiaveNome((JSON.parse(dati) as Detto).vecchio) === chiaveNome(suo)) this.sql('DELETE FROM da_dire WHERE id = ?', id); try { await this.env.PRESENZE.getByName(NOMI, DOVE).rinato(suo); } catch (e) { console.error('rinato', e); } }
    return null;
  }
  /** il nome di questa chiave è mio da adesso (o lo era già) */
  private async prendiNome(chiave: string): Promise<boolean> {
    const indice = this.indice(chiave.split('/')[1]!), io = this.io(); if (await indice.prendi(io + chiave)) return true; if (!CANCELLA.approvato) return false;
    // il nome di un personaggio mio che ho cancellato: lo riuso anche con un'altra classe
    const di = await indice.chi(), vecchia = di?.startsWith(io) && di.slice(io.length); if (!di || !vecchia || this.sql('SELECT chiave FROM personaggio WHERE chiave = ? UNION SELECT chiave FROM proprietario WHERE chiave = ?', vecchia, vecchia).length) return false;
    await indice.lascia(di); return indice.prendi(io + chiave);
  }
  /** La zona chiede il personaggio. Se è ancora in un'altra zona, prima quella lo salva e lo lascia, poi questa lo prende. */
  prendi(chi: Richiesta): ReturnType<PortaConto['prendi']> {
    const fatto = this.coda.then(async (): ReturnType<PortaConto['prendi']> => {
      const no = chi.impronta === null ? null : this.perchePerGiocare(chi.impronta); if (no) return { ok: false, motivo: no };
      const nomi = CANCELLA.approvato || RINOMINA.approvato; if (nomi && this.sql('SELECT 1 FROM da_dire LIMIT 1').length) await this.sistema().catch((e) => console.error('sistema', e));   // chi rientra col nome nuovo trova gli amici già avvisati
      const [prima] = this.sql<{ zona: string; sessione: string; chiave: string }>('SELECT zona, sessione, chiave FROM proprietario');
      const [ultimo] = this.sql<{ zona: string; chiave: string; lasciato: number; cambiato: number }>('SELECT zona, chiave, lasciato, cambiato FROM passaggio');
      const cripta = istanza(chi.zona.split('/')[0]!), /** entrare nella Cripta e tornare al proprio canale non è un cambio canale: il passaggio resta quello di prima */ cambio = !cripta && ultimo?.chiave === chi.chiave && ultimo.zona !== chi.zona, vietato = await this.vietato(chi); if (vietato) return { ok: false, motivo: vietato };
      const cede = async (perche: 'resta' | 'cambio' | 'altro') => { const r = await this.zona(prima!.zona).cede(this.ctx.id.name!, prima!.sessione, perche); if (r.ok && r.scheda) this.conserva(prima!.chiave, r.scheda, prima!.sessione, prima!.zona, 'cambio'); return r; };
      if (prima && chi.auto && prima.zona !== chi.zona && prima.chiave === chi.chiave) { const r = await cede('resta'); if (!r.ok) return { ok: false, motivo: r.motivo, dove: prima.zona }; }
      if (cambio && Date.now() - ultimo.cambiato < UN_CAMBIO_OGNI_MS) return { ok: false, motivo: 'presto', dove: ultimo.zona };
      if (prima) { const r = await cede(cambio ? 'cambio' : 'altro'); if (!r.ok) return { ok: false, motivo: r.motivo, dove: prima.zona }; }
      else if (cambio) { const manca = ultimo.lasciato + CAMBIO_MS - Date.now(); if (manca > 0) await new Promise((f) => setTimeout(f, manca)); }   // è uscito da solo: i 3 secondi valgono lo stesso
      const cambiati = nomi ? await this.cambiati(chi.chiave) : null;
      if (chi.impronta !== null && this.perche(chi.impronta)) return { ok: false, motivo: 'gettone' };                          // scollegato mentre aspettava
      const scheda = this.scheda(chi.chiave); if (scheda) scheda.salvato.stato.magazzino = this.cose() ?? scheda.salvato.stato.magazzino;
      if (cambiati?.size) { const st = scheda?.salvato.stato, visti = new Set<string>(); if (st?.amici) st.amici = st.amici.flatMap((a) => { const k = a.nome.trim().toLowerCase(), n = cambiati.has(k) ? cambiati.get(k)! : a.nome; if (n === null || visti.has(n.toLowerCase())) return []; visti.add(n.toLowerCase()); return [{ ...a, nome: n }]; }); for (const { nome } of this.sql<{ nome: string }>('SELECT nome FROM bloccato')) { const n = cambiati.get(nome); if (n) { this.sql('DELETE FROM bloccato WHERE nome = ?', nome); this.sql('INSERT OR IGNORE INTO bloccato VALUES (?)', n.trim().toLowerCase()); } } }   // di chi è stato cancellato il blocco resta: il nome è ancora suo
      if (!cripta && (ultimo?.zona !== chi.zona || ultimo.chiave !== chi.chiave)) this.sql('INSERT INTO passaggio VALUES (1, ?, ?, 0, ?) ON CONFLICT(uno) DO UPDATE SET zona = excluded.zona, chiave = excluded.chiave, lasciato = 0, cambiato = excluded.cambiato', chi.zona, chi.chiave, cambio ? Date.now() : 0);
      this.sql('INSERT INTO proprietario VALUES (1, ?, ?, ?) ON CONFLICT(uno) DO UPDATE SET zona = excluded.zona, sessione = excluded.sessione, chiave = excluded.chiave', chi.zona, chi.sessione, chi.chiave);
      this.sql('DELETE FROM cancellato WHERE chiave = ?', chi.chiave);   // chi gioca non è in attesa di sparire, qualunque cosa sia successa intanto
      this.visto(chi.chiave, chi.zona); return { ok: true, scheda, ...(!scheda && { magazzino: this.cose() }), mutoFino: this.muto(), bloccati: this.sql<{ nome: string }>('SELECT nome FROM bloccato').map((b) => b.nome) };
    });
    this.coda = fatto.catch(() => {});
    return fatto;
  }
  async salva(sessione: string, chiave: string, testo: string, lascia: boolean, numero = 0, perche = ''): Promise<boolean> {
    return this.ctx.storage.transactionSync(() => {
      const [p] = this.sql<{ sessione: string; zona: string }>('SELECT sessione, zona FROM proprietario');
      if (p?.sessione !== sessione) return false;
      const vecchia = numero > 0 && this.giunta.sessione === sessione && numero < this.giunta.numero;
      if (testo && !vecchia) { this.conserva(chiave, testo, sessione, p.zona, perche); this.giunta = { sessione, numero }; }
      if (lascia) { this.sql('DELETE FROM proprietario'); this.sql('UPDATE passaggio SET lasciato = ?', Date.now()); this.visto(chiave, p.zona); }
      return true;
    });
  }
}
/** Lo stesso nome scritto in modi diversi (maiuscole, forme Unicode) è lo stesso nome. */
export const chiaveNome = (nome: string) => 'nome/' + nome.normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ');
