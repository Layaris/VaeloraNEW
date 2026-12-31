// Durable Object del mercato (docs/13.2): l'archivio unico delle bancarelle di tutti i canali, per cercare, e il registro delle vendite, per il prezzo medio.
// Qui dentro stanno anche gli ordini d'acquisto e le aste (piazza.ts): di quelli questo è il posto vero.
// Le bancarelle invece sono una copia: la roba vera la tiene la zona della bancarella, e chi compra passa sempre da lei. Se questa copia resta indietro si vede una cosa già venduta, mai una cosa doppia.
import { DurableObject, type StatoOggetto } from 'cloudflare:workers';
import type { Oggetto, PaginaMercato, Vendita } from '@vaelora/protocol';
import { DATI, voceCatalogo } from '@vaelora/shared';
import { chiave } from './altrove.ts';
import { DOVE, type Ambiente, type ChiPiazza, type DettoPiazza, type EsitoPratica, type GuardaPiazza, type Notizia, type PortaMercato, type PostoBanco, type Pratica, type Ricerca, type VenditaFatta } from './ambiente.ts';
import { creaPiazza } from './piazza.ts';
import { chiaveNome } from './conto.ts';

const { mercato: M, tassa: T } = DATI.commercio, GIORNO_MS = 86_400_000, PER_PAGINA = 20;
const ORDINI = { prezzo: 'm.unita, m.uid', prezzo_giu: 'm.unita DESC, m.uid', livello: 'm.livello DESC, m.unita, m.uid' } as const;
interface Riga { cosa: string; prezzo: number; nome: string; mappa: string; canale: number; x: number; z: number }

export class Mercato extends DurableObject<Ambiente> implements PortaMercato {
  constructor(ctx: StatoOggetto, env: Ambiente) {
    super(ctx, env); const crea = (t: string) => ctx.storage.sql.exec('CREATE ' + t);
    crea('TABLE IF NOT EXISTS banco (chiave TEXT PRIMARY KEY, nome TEXT NOT NULL, zona TEXT NOT NULL, numero INTEGER NOT NULL, regno TEXT NOT NULL, mappa TEXT NOT NULL, canale INTEGER NOT NULL, x REAL NOT NULL, z REAL NOT NULL, fino INTEGER NOT NULL) WITHOUT ROWID');
    crea('TABLE IF NOT EXISTS merce (chiave TEXT NOT NULL, uid TEXT NOT NULL, oggetto TEXT NOT NULL, tipo TEXT NOT NULL, livello INTEGER NOT NULL, piu INTEGER NOT NULL, prezzo INTEGER NOT NULL, unita REAL NOT NULL, cosa TEXT NOT NULL, PRIMARY KEY (chiave, uid)) WITHOUT ROWID');
    crea('INDEX IF NOT EXISTS merce_oggetto ON merce (oggetto)');
    // Solo aggiunte: è il registro delle vendite (docs/13.4).
    crea('TABLE IF NOT EXISTS vendita (id TEXT PRIMARY KEY, quando INTEGER NOT NULL, zona TEXT NOT NULL, da TEXT NOT NULL, a TEXT NOT NULL, uid TEXT NOT NULL, oggetto TEXT NOT NULL, piu INTEGER NOT NULL, quanti INTEGER NOT NULL, prezzo INTEGER NOT NULL, tassa INTEGER NOT NULL, commissione INTEGER NOT NULL)');
    crea('INDEX IF NOT EXISTS vendita_oggetto ON vendita (oggetto, piu, quando)');
    this.converti();
  }
  /** le merci esposte quando un oggetto ha cambiato nome (dati/conversioni.json); il registro delle vendite resta com'era */
  private converti() { for (const [v, n] of Object.entries(DATI.conversioni.oggetti as Record<string, string>)) this.sql(`UPDATE merce SET oggetto = ? || substr(oggetto, ?), cosa = replace(cosa, ?, ?) WHERE oggetto GLOB ?`, n, v.length + 1, `"id":"${v}_`, `"id":"${n}_`, v + '_[0-9]*'); }
  private sql<R>(testo: string, ...v: (string | number)[]) { return this.ctx.storage.sql.exec<R>(testo, ...v).toArray(); }

  // ---- ordini e aste
  /** a che ora è puntata la sveglia; 0 = non si sa (l'oggetto è ripartito) */ private svegliaA = 0;
  private laPiazza = creaPiazza({
    sql: (t, ...v) => this.sql(t, ...v), insieme: (f) => this.ctx.storage.transactionSync(f), adesso: () => Date.now(), medio: (x) => this.medio(x), venduti: (x) => this.settimana(x).quanti,
    vendita: (v) => this.registra(v), racconta: (l) => this.ctx.waitUntil(this.racconta(l).catch((e) => console.error('piazza', e))),
    sveglia: (t) => { if (this.svegliaA > Date.now() && this.svegliaA <= t) return; this.svegliaA = t; void this.ctx.storage.setAlarm(t); },
  });
  /** a chi gioca adesso lo si dice subito; gli altri lo sanno quando entrano */
  private async racconta(l: DettoPiazza[]) {
    const zone = new Map<string, DettoPiazza[]>(); for (const regno of new Set(l.map((x) => x.regno))) { const suoi = l.filter((x) => x.regno === regno); for (const r of await this.env.PRESENZE.getByName(regno, DOVE).trova([...new Set(suoi.map((x) => x.a))])) zone.set(r.zona, [...(zone.get(r.zona) ?? []), ...suoi.filter((x) => x.a === chiave(r.nome))]); }
    this.laPiazza.dette((await Promise.all([...zone].map(([z, m]) => this.env.ZONA.getByName(z, DOVE).piazza(m).catch((e) => { console.error('piazza', z, e); return [] as number[]; })))).flat());
  }
  async piazza(chi: ChiPiazza, c: GuardaPiazza) { return this.laPiazza.guarda(chi, c); }
  async lettere(nome: string) { return this.laPiazza.lettere(nome); }
  /** una lettera per un nome che non esiste, o dell'altro regno, torna subito indietro: qui dentro non entra */
  private async destinatario(chi: ChiPiazza, a: string): Promise<string | null> { const di = await this.env.INDICE.getByName(chiaveNome(a), DOVE).chi(), taglio = di?.indexOf('/') ?? -1; if (!di || taglio < 0) return 'posta.nessuno'; const g = await this.env.CONTO.getByName(di.slice(0, taglio), DOVE).regnoDi(di.slice(taglio + 1)); if (g === null && (await this.env.PRESENZE.getByName(chi.regno, DOVE).trova([chiave(a)])).length) return null; /* è appena nato: la sua scheda non è ancora scritta, ma gioca adesso in questo regno */ return g === null ? 'posta.nessuno' : g !== chi.regno ? 'scambio.altro_regno' : null; }
  async pratica(chi: ChiPiazza, q: Pratica, annulla: boolean): Promise<EsitoPratica> { if (q.fa.azione === 'scrivi' && !annulla) { const p = await this.destinatario(chi, q.fa.a); if (p) return { ok: false, motivo: p, dati: { nome: q.fa.a } }; } return this.laPiazza.pratica(chi, q, annulla); }
  async cassa(nome: string) { return this.laPiazza.cassa(nome); }
  async saluta(nome: string) { return this.laPiazza.saluta(nome); }
  async impegni(nome: string) { return this.laPiazza.impegni(nome); }
  async rinomina(prima: string, dopo: string) { this.laPiazza.rinomina(prima, dopo); }
  async dimentica(nome: string) { this.laPiazza.dimentica(nome); }
  async alarm() { this.svegliaA = 0; this.laPiazza.svegliata(); }

  /** La stessa notizia può arrivare due volte: la seconda non cambia niente. */
  async riceve(l: Notizia[]) {
    this.ctx.storage.transactionSync(() => { for (const n of l) {
      if ('vendita' in n) { this.registra(n.vendita); continue; }
      const { nome, zona, numero, stato: s } = n.banco, k = chiave(nome), [gia] = this.sql<{ numero: number }>('SELECT numero FROM banco WHERE chiave = ?', k); if (gia && gia.numero >= numero) continue;
      if (!s?.finoA) { this.sql('DELETE FROM merce WHERE chiave = ?', k); if (gia) this.sql('UPDATE banco SET numero = ?, fino = 0 WHERE chiave = ?', numero, k); continue; }
      this.sql('INSERT OR REPLACE INTO banco VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', k, nome, zona, numero, s.regno, s.mappa, s.canale ?? 1, s.x, s.z, Math.round(s.finoA * 1000));
      const prima = new Map(this.sql<{ uid: string; cosa: string; prezzo: number }>('SELECT uid, cosa, prezzo FROM merce WHERE chiave = ?', k).map((r) => [r.uid, r]));   // si riscrive solo quello che cambia
      for (const { oggetto: o, prezzo } of s.merce) { const cosa = JSON.stringify(o), p = prima.get(o.uid), v = voceCatalogo(o.id); prima.delete(o.uid); if (p?.cosa !== cosa || p.prezzo !== prezzo) this.sql('INSERT OR REPLACE INTO merce VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', k, o.uid, o.id, v.categoria, v.livello, o.piu, prezzo, prezzo / o.quanti, cosa); }
      for (const uid of prima.keys()) this.sql('DELETE FROM merce WHERE chiave = ? AND uid = ?', k, uid);
    } });
  }
  private registra(v: VenditaFatta) {
    const nuova = this.sql('INSERT OR IGNORE INTO vendita VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id', v.id, v.quando, v.zona, v.da, v.a, v.uid, v.oggetto, v.piu, v.quanti, v.prezzo, v.tassa, v.commissione).length > 0, s = this.settimane.get(`${v.oggetto}+${v.piu}`); if (nuova && s) { s.aurei += v.prezzo; s.quanti += v.quanti; }
  }
  /** Le vendite degli ultimi giorni di un pezzo, sommate. Per le cose che si vendono tutto il giorno sono migliaia di righe: si sommano ogni dieci minuti, e in mezzo si aggiungono quelle nuove. */
  private settimane = new Map<string, { aurei: number; quanti: number; fino: number }>();
  private settimana(o: Pick<Oggetto, 'id' | 'piu'>) {
    const k = `${o.id}+${o.piu}`, ora = Date.now(), gia = this.settimane.get(k); if (gia && gia.fino > ora) return gia; if (this.settimane.size > 2000) this.settimane.clear();
    const [r] = this.sql<{ a: number | null; q: number | null }>('SELECT SUM(prezzo) AS a, SUM(quanti) AS q FROM vendita WHERE oggetto = ? AND piu = ? AND quando > ?', o.id, o.piu, ora - M.giorni * GIORNO_MS), s = { aurei: r?.a ?? 0, quanti: r?.q ?? 0, fino: ora + 600_000 }; this.settimane.set(k, s); return s;
  }
  async cerca(c: Ricerca, regno: string, qui: string): Promise<PaginaMercato> {
    const dove = ['b.fino > ?', '(b.regno = ? OR (b.mappa = ? AND ? = ?))'], v: (string | number)[] = [Date.now(), regno, T.oraMercante.mappa, qui, T.oraMercante.mappa], se = (che: string, ...x: (string | number | undefined)[]) => { if (x.some((y) => y === undefined)) return; dove.push(che); v.push(...(x as (string | number)[])); };
    if (c.id) se(c.id.length ? `m.oggetto IN (${c.id.map(() => '?').join(', ')})` : '0', ...c.id); se('m.tipo = ?', c.tipo); se('m.livello >= ?', c.livelloMin); se('m.livello <= ?', c.livelloMax); se('m.piu >= ?', c.piuMin); se('m.piu <= ?', c.piuMax); se('m.prezzo >= ?', c.prezzoMin); se('m.prezzo <= ?', c.prezzoMax);
    for (const i of c.incisioni ?? []) se("EXISTS (SELECT 1 FROM json_each(m.cosa, '$.incisioni') j WHERE json_extract(j.value, '$.tipo') = ? AND json_extract(j.value, '$.valore') >= ?)", i.tipo, i.valore);
    const pagina = c.pagina ?? 0, r = this.sql<Riga>(`SELECT m.cosa, m.prezzo, b.nome, b.mappa, b.canale, b.x, b.z FROM merce m JOIN banco b ON b.chiave = m.chiave WHERE ${dove.join(' AND ')} ORDER BY ${ORDINI[c.ordine ?? 'prezzo']} LIMIT ? OFFSET ?`, ...v, PER_PAGINA + 1, pagina * PER_PAGINA), medi = new Map<string, number | null>();
    return { pagina, altre: r.length > PER_PAGINA, righe: r.slice(0, PER_PAGINA).map(({ cosa, nome, ...x }) => { const oggetto = JSON.parse(cosa) as Oggetto, q = `${oggetto.id}+${oggetto.piu}`; if (!medi.has(q)) medi.set(q, this.medio(oggetto)); const medio = medi.get(q); return { oggetto, ...x, di: nome, ...(medio && { medio }) }; }) };
  }
  /** di un pezzo solo: dieci zanne vendute insieme contano come dieci */
  private medio(o: Pick<Oggetto, 'id' | 'piu'>) { const s = this.settimana(o); return s.quanti ? s.aurei / s.quanti : null; }
  async aperte(nomi: string[]) { return this.sql<PostoBanco>('SELECT nome, mappa, canale, fino FROM banco WHERE fino > ? AND chiave IN (SELECT value FROM json_each(?))', Date.now(), JSON.stringify(nomi.map(chiave))); }
  async trova(di: string, uid: string) {
    const [r] = this.sql<{ zona: string; cosa: string; prezzo: number }>('SELECT b.zona, m.cosa, m.prezzo FROM merce m JOIN banco b ON b.chiave = m.chiave WHERE m.chiave = ? AND m.uid = ? AND b.fino > ?', chiave(di), uid, Date.now()); return r ? { zona: r.zona, oggetto: JSON.parse(r.cosa) as Vendita['oggetto'], prezzo: r.prezzo } : null;
  }
}
