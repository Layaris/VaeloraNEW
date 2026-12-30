// Durable Object delle Compagnie (docs/12): uno solo, per tutti i canali, le mappe e i regni. Qui stanno i membri, i gradi, gli inviti e la carta di fondazione, e qui si decide ogni permesso.
// Le richieste a un oggetto vanno in fila e ogni cambio si fa in una volta sola: due che fondano lo stesso nome insieme non possono averlo tutti e due, e un doppio clic non fa niente due volte.
// Chi è collegato lo sa Presenze; a ognuno arriva il suo stato intero, con un numero che cresce: la zona butta via quelli più vecchi.
import { DurableObject, type StatoOggetto } from 'cloudflare:workers';
import type { CartaCompagnia, Comando, CosaMostrata, DettagliCompagnia, InvitoCompagnia, PaginaVetrina, PermessoCompagnia, SegnoCompagnia, StatoCompagnia, Stendardo, VetrinaCompagnia } from '@vaelora/protocol';
import { chiaveCompagnia, DATI, etichettaGrado, GRADI, membriMassimi, nomeCompagnia, PERMESSI, puo, siglaCompagnia, stendardoBuono } from '@vaelora/shared';
import { nomeNo } from '@vaelora/shared/src/parole.ts';
import { chiave } from './altrove.ts';
import { Seconda } from './compagnie-seconda.ts';
import { DOVE, type Ambiente, type ChiCompagnia, type Conteggio, type EsitoCampo, type EsitoCompagnia, type NotiziaCompagnia, type Passaggio, type PortaCompagnie, type RigaAltrove, type VistaCompagnia } from './ambiente.ts';

const C = DATI.compagnie, S = C.semplice, ORA_MS = 3_600_000, GIORNO_MS = 24 * ORA_MS, CAPO = 0, VICE = 1;
/** un no si ricorda per chi riprova dopo una caduta; poi si riguarda tutto da capo. Un sì non si dimentica mai: chi ha pagato e ha avuto la sua Compagnia non riceve indietro gli Aurei, nemmeno se intanto l'ha sciolta */ const FATTE_MS = 60 * GIORNO_MS;
/** come per i gruppi: chi ha appena detto no non si richiama subito */ const DOPO_RIFIUTO_MS = 20_000;
export type Compagnia = { id: number; nome: string; sigla: string; regno: string; motto: string; stendardo: string; messaggio: string | null; gradi: string; vetrina: string | null; nata: number };
export type Membro = { chiave: string; id: number; nome: string; livello: number; classe: ChiCompagnia['classe']; grado: number; visto: number; /** da quando è dei nostri */ dal: number };
type Carta = { chiave: string; nome: string; regno: string; compagnia: string; sigla: string; motto: string; stendardo: string; scade: number };
type Invito = { id: number; chi: string; genere: 'entra' | 'firma'; di: string; da: string; scade: number };
type Gradi = StatoCompagnia['gradi'];
type Chiede = Extract<Comando, { t: 'compagnia' }>;
/** quello che succede dopo un cambio: a chi rimandare il suo stato, che cosa dire e a chi */
export interface Giro { viste: Set<string>; nuovi: Map<string, number>; detti: { a: string[]; chiave: string; valori: Record<string, string | number> }[] }

const no = (motivo: string, dati?: unknown): EsitoCompagnia => ({ ok: false, motivo, ...(dati !== undefined && { dati }) }), secondi = (ms: number) => Math.floor(ms / 1000);
const GRADI_DI_BASE: Gradi = GRADI.map((g) => ({ puo: [...g.puo] as PermessoCompagnia[] }));

export class Compagnie extends DurableObject<Ambiente> implements PortaCompagnie {
  private rifiuti = new Map<string, number>(); private ultimo = 0;
  /** livelli, deposito, guerre, sala: compagnie-seconda.ts */ private due = new Seconda({ sql: (t, ...v) => this.sql(t, ...v), compagnia: (id) => this.compagnia(id), membro: (n) => this.membro(n), membri: (id) => this.membri(id), nomi: (id) => this.nomi(id), segno: (c) => this.segno(c), cambia: (r, f) => this.cambia(r, f), collegati: async (r, l) => (await this.online(r, l)).map((x) => chiave(x.nome)) });
  constructor(ctx: StatoOggetto, env: Ambiente) {
    super(ctx, env); const crea = (t: string) => ctx.storage.sql.exec('CREATE ' + t);
    crea('TABLE IF NOT EXISTS compagnia (id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL, chiave TEXT NOT NULL UNIQUE, sigla TEXT NOT NULL UNIQUE, regno TEXT NOT NULL, motto TEXT NOT NULL, stendardo TEXT NOT NULL, messaggio TEXT, gradi TEXT NOT NULL, vetrina TEXT, nata INTEGER NOT NULL)');
    crea('TABLE IF NOT EXISTS membro (chiave TEXT PRIMARY KEY, id INTEGER NOT NULL, nome TEXT NOT NULL, livello INTEGER NOT NULL, classe TEXT NOT NULL, grado INTEGER NOT NULL, visto INTEGER NOT NULL, dal INTEGER NOT NULL) WITHOUT ROWID'); crea('INDEX IF NOT EXISTS membro_id ON membro (id)');
    // la carta tiene da parte il nome e la sigla mentre si cercano le firme
    crea('TABLE IF NOT EXISTS carta (chiave TEXT PRIMARY KEY, nome TEXT NOT NULL, regno TEXT NOT NULL, compagnia TEXT NOT NULL, chiave_nome TEXT NOT NULL UNIQUE, sigla TEXT NOT NULL UNIQUE, motto TEXT NOT NULL, stendardo TEXT NOT NULL, scade INTEGER NOT NULL) WITHOUT ROWID');
    crea('TABLE IF NOT EXISTS firma (chiave TEXT PRIMARY KEY, carta TEXT NOT NULL, nome TEXT NOT NULL, livello INTEGER NOT NULL, classe TEXT NOT NULL) WITHOUT ROWID');
    crea('TABLE IF NOT EXISTS invito (id INTEGER PRIMARY KEY AUTOINCREMENT, chi TEXT NOT NULL, genere TEXT NOT NULL, di TEXT NOT NULL, da TEXT NOT NULL, scade INTEGER NOT NULL, UNIQUE (chi, genere, di))');
    crea('TABLE IF NOT EXISTS richiesta (chi TEXT NOT NULL, id INTEGER NOT NULL, nome TEXT NOT NULL, livello INTEGER NOT NULL, classe TEXT NOT NULL, quando INTEGER NOT NULL, scade INTEGER NOT NULL, PRIMARY KEY (chi, id)) WITHOUT ROWID');
    crea('TABLE IF NOT EXISTS fatta (id TEXT PRIMARY KEY, esito TEXT NOT NULL, quando INTEGER NOT NULL) WITHOUT ROWID');
  }

  // ---------------------------------------------------------------- leggere
  private sql<R>(testo: string, ...v: (string | number | null)[]) { return this.ctx.storage.sql.exec<R>(testo, ...v).toArray(); }
  private compagnia(id: number) { return this.sql<Compagnia>('SELECT * FROM compagnia WHERE id = ?', id)[0]; }
  private membro(nome: string) { return this.sql<Membro>('SELECT * FROM membro WHERE chiave = ?', chiave(nome))[0]; }
  private carta(nome: string) { return this.sql<Carta>('SELECT * FROM carta WHERE chiave = ?', chiave(nome))[0]; }
  private membri(id: number) { return this.sql<Membro>('SELECT * FROM membro WHERE id = ? ORDER BY grado, dal, nome', id); }
  private quanti(id: number) { return this.sql<{ n: number }>('SELECT COUNT(*) AS n FROM membro WHERE id = ?', id)[0]!.n; }
  private firme(carta: string) { return this.sql<{ chiave: string; nome: string; livello: number; classe: string }>('SELECT * FROM firma WHERE carta = ? ORDER BY nome', carta); }
  private chiPuo(id: number, che: PermessoCompagnia) { const c = this.compagnia(id), g = c ? (JSON.parse(c.gradi) as Gradi) : []; return this.membri(id).filter((m) => puo(g, m.grado, che)).map((m) => m.chiave); }
  private nomi(id: number) { return this.membri(id).map((m) => m.chiave); }
  private numero() { return (this.ultimo = Math.max(this.ultimo + 1, Date.now())); }
  private segno(c: Compagnia): SegnoCompagnia { return { id: c.id, sigla: c.sigla, stendardo: JSON.parse(c.stendardo) as Stendardo }; }

  /** il Capitano e, se ce n'è uno che gioca ancora, il Vice visto per ultimo: quello che riceve il comando (docs/12) */
  private comandanti(id: number) {
    const l = this.membri(id), capo = l.find((x) => x.grado === CAPO), manca = capo ? (Date.now() - Math.abs(capo.visto)) / GIORNO_MS : 0, vice = l.filter((x) => x.grado === VICE && x.visto > Math.abs(capo?.visto ?? 0) && Date.now() - x.visto < S.capoAssente.passaGiorni * GIORNO_MS).sort((a, b) => b.visto - a.visto)[0]; return { capo, vice, manca };
  }
  private stato(c: Compagnia, m: Membro): StatoCompagnia {
    const gradi = JSON.parse(c.gradi) as Gradi, { manca, vice } = this.comandanti(c.id), A = S.capoAssente, seconda = this.due.stato(c, m);
    return { ...this.segno(c), nome: c.nome, motto: c.motto, capo: this.sql<{ nome: string }>('SELECT nome FROM membro WHERE id = ? AND grado = 0', c.id)[0]?.nome ?? '', quanti: this.quanti(c.id), massimo: membriMassimi(this.due.livello(c.id)), nata: secondi(c.nata), gradi, grado: m.grado, ...(manca >= A.avvisoGiorni && { assenza: { giorni: Math.floor(manca), ...(vice && { a: vice.nome, tra: Math.max(1, Math.ceil(A.passaGiorni - manca)) }) } }),
      ...(c.messaggio && { messaggio: JSON.parse(c.messaggio) as StatoCompagnia['messaggio'] }), ...(c.vetrina && { vetrina: JSON.parse(c.vetrina) as VetrinaCompagnia }), ...(puo(gradi, m.grado, 'invitare') && { richieste: this.sql<{ n: number }>('SELECT COUNT(*) AS n FROM richiesta WHERE id = ?', c.id)[0]!.n }), ...(seconda && { seconda }) };
  }
  private inviti(k: string): InvitoCompagnia[] {
    return this.sql<Invito>('SELECT * FROM invito WHERE chi = ? ORDER BY id', k).flatMap((i): InvitoCompagnia[] => {
      const base = { genere: i.genere, da: i.da, scade: secondi(i.scade) }; if (i.genere === 'firma') { const f = this.carta(i.di); return f ? [{ ...base, id: i.id, sigla: f.sigla, stendardo: JSON.parse(f.stendardo) as Stendardo, nome: f.compagnia, motto: f.motto }] : []; }
      const c = this.compagnia(+i.di); return c ? [{ ...base, ...this.segno(c), id: i.id, nome: c.nome, motto: c.motto, quanti: this.quanti(c.id) }] : [];
    });
  }
  private vista(nome: string, nuovo?: number): VistaCompagnia {
    const k = chiave(nome), m = this.membro(k), c = m && this.compagnia(m.id), f = this.carta(k);
    const carta: CartaCompagnia | null = f ? { nome: f.compagnia, sigla: f.sigla, motto: f.motto, stendardo: JSON.parse(f.stendardo) as Stendardo, firme: this.firme(k).map((x) => x.nome), scade: secondi(f.scade) } : null;
    return { n: this.numero(), mia: m && c ? this.stato(c, m) : null, carta, inviti: this.inviti(k), ...(nuovo !== undefined && { nuovo }) };
  }
  /** quello che è scaduto se ne va prima di guardare qualsiasi cosa */
  private pulisci() {
    const ora = Date.now(); if (this.sql('SELECT 1 FROM carta WHERE scade <= ? LIMIT 1', ora).length) for (const { chiave: k } of this.sql<Carta>('SELECT * FROM carta WHERE scade <= ?', ora)) this.strappa(k);
    for (const t of ['invito', 'richiesta']) this.sql(`DELETE FROM ${t} WHERE scade <= ?`, ora); this.sql("DELETE FROM fatta WHERE quando <= ? AND esito LIKE '{\"ok\":false%'", ora - FATTE_MS); if (this.rifiuti.size > 1000) for (const [k, q] of this.rifiuti) if (q <= ora) this.rifiuti.delete(k); this.due.pulisci();
  }

  // ---------------------------------------------------------------- dire
  private online(regno: string, nomi: string[]): Promise<RigaAltrove[]> { return nomi.length ? this.env.PRESENZE.getByName(regno, DOVE).trova(nomi) : Promise.resolve([]); }
  /** manda a ognuno il suo, zona per zona. Quello che tocca alla zona che ha chiesto torna con la risposta. Una zona che non risponde non ferma le altre: chi c'è dentro riceve lo stato quando rientra o apre la finestra. */
  private async spedisci(regno: string, g: Giro, chat?: NotiziaCompagnia['chat'] & { a: string[] }) {
    const righe = await this.online(regno, [...new Set([...g.viste, ...g.detti.flatMap((d) => d.a), ...(chat?.a ?? [])])]), zone = new Map<string, NotiziaCompagnia[]>();
    for (const r of righe) {
      const k = chiave(r.nome), l = zone.get(r.zona) ?? []; zone.set(r.zona, l);
      if (g.viste.has(k)) l.push({ a: [k], vista: this.vista(k, g.nuovi.get(k)) }); for (const d of g.detti) if (d.a.includes(k)) l.push({ a: [k], detto: { chiave: d.chiave, valori: d.valori } });
    }
    if (chat) for (const [z, l] of zone) l.push({ a: righe.filter((r) => r.zona === z).map((r) => chiave(r.nome)), chat: { da: chat.da, testo: chat.testo, ...(chat.mostra && { mostra: chat.mostra }) } });
    await Promise.all([...zone].map(([z, l]) => this.env.ZONA.getByName(z, DOVE).compagnia(l).catch((e) => console.error('compagnie', z, e))));
  }
  private parti(regno: string, g: Giro) { if (g.viste.size || g.detti.length) this.ctx.waitUntil(this.spedisci(regno, g).catch((e) => console.error('compagnie', e))); }
  /** un cambio: o tutto o niente, e solo dopo si racconta */
  private cambia(regno: string, f: (g: Giro) => EsitoCompagnia): EsitoCompagnia {
    const g: Giro = { viste: new Set(), nuovi: new Map(), detti: [] }, r = this.ctx.storage.transactionSync(() => { this.pulisci(); return f(g); }); if (r.ok) this.parti(regno, g); return r;
  }

  // ---------------------------------------------------------------- cambiare
  /** toglie la carta di uno, con le firme e le domande di firma; ridà chi aspettava */
  private strappa(k: string) { const chi = [k, ...this.firme(k).map((f) => f.chiave), ...this.sql<Invito>("SELECT * FROM invito WHERE genere = 'firma' AND di = ?", k).map((i) => i.chi)]; this.sql('DELETE FROM carta WHERE chiave = ?', k); this.sql('DELETE FROM firma WHERE carta = ?', k); this.sql("DELETE FROM invito WHERE genere = 'firma' AND di = ?", k); return chi; }
  private sciolta(id: number) { const altri = this.due.sciolta(id); this.sql('DELETE FROM compagnia WHERE id = ?', id); this.sql('DELETE FROM membro WHERE id = ?', id); this.sql('DELETE FROM richiesta WHERE id = ?', id); const l = this.sql<Invito>("DELETE FROM invito WHERE genere = 'entra' AND di = ? RETURNING *", String(id)); return [...l.map((i) => i.chi), ...altri]; }
  /** uno diventa membro: le sue firme, richieste e inviti non servono più. Ridà chi deve saperlo oltre alla Compagnia */
  private aggiungi(id: number, p: { nome: string; livello: number; classe: string }, grado: number): string[] {
    const k = chiave(p.nome), ora = Date.now(); this.sql('INSERT INTO membro VALUES (?, ?, ?, ?, ?, ?, ?, ?)', k, id, p.nome, p.livello, p.classe, grado, ora, ora);
    const da = this.sql<{ carta: string }>('DELETE FROM firma WHERE chiave = ? RETURNING carta', k).map((f) => f.carta), altre = this.sql<{ id: number }>('DELETE FROM richiesta WHERE chi = ? RETURNING id', k); this.sql('DELETE FROM invito WHERE chi = ?', k);
    return [...da, ...altre.filter((r) => r.id !== id).flatMap((r) => this.chiPuo(r.id, 'invitare'))];
  }
  /** si può entrare in questa Compagnia? */
  private posto(c: Compagnia, nome: string, regno: string): string | null { if (c.regno !== regno) return 'sociale.altro_regno'; const m = this.membro(nome); if (m) return m.id === c.id ? 'compagnia.gia_dentro' : 'compagnia.gia_in_una'; if (this.carta(nome)) return 'compagnia.ha_una_carta'; return this.quanti(c.id) >= membriMassimi(this.due.livello(c.id)) ? 'compagnia.piena' : null; }
  /** via dalla Compagnia, se il Capitano sparisce davvero (personaggio cancellato) il comando passa al più alto in grado, da più tempo */
  private esceDavvero(m: Membro, g: Giro) {
    const altri = this.membri(m.id).filter((x) => x.chiave !== m.chiave); if (!altri.length) { for (const k of this.sciolta(m.id)) g.viste.add(k); return; } this.sql('DELETE FROM membro WHERE chiave = ?', m.chiave);
    if (m.grado === CAPO) { const n = altri.find((x) => x.visto > 0) ?? altri[0]!; /* uno che sta per sparire solo se non c'è nessun altro */ this.sql('UPDATE membro SET grado = 0 WHERE chiave = ?', n.chiave); g.detti.push({ a: altri.map((x) => x.chiave), chiave: 'compagnia.detto.comando', valori: { nome: n.nome } }); } else g.detti.push({ a: altri.map((x) => x.chiave), chiave: 'compagnia.detto.uscito', valori: { nome: m.nome } });
    for (const x of altri) g.viste.add(x.chiave);
  }

  // ---------------------------------------------------------------- chi va e viene
  /** `nato`: il personaggio comincia adesso. Se il nome era di un altro, cancellato, quello che resta di lui qui se ne va. */
  async entra(chi: ChiCompagnia, nato: boolean): Promise<VistaCompagnia> {
    const k = chiave(chi.nome); if (nato) this.dimenticato(chi.nome, chi.regno); this.pulisci(); this.sql('UPDATE membro SET livello = ?, visto = ?, nome = ? WHERE chiave = ?', chi.livello, Date.now(), chi.nome, k); await this.assenza(k, chi.regno); return this.vista(k);
  }
  /** docs/12: il Capitano che non si vede da 60 giorni lascia il comando al Vice più attivo. Si guarda quando qualcuno della Compagnia entra o apre la finestra: se non gioca nessuno non serve a nessuno. Chi è collegato adesso è presente, da quanto lo dice Presenze */
  private async assenza(nome: string, regno: string) {
    const m = this.membro(nome), A = S.capoAssente; if (!m || this.comandanti(m.id).manca < A.avvisoGiorni) return;
    try { for (const r of await this.online(regno, this.membri(m.id).filter((x) => x.grado <= VICE).map((x) => x.chiave))) this.sql('UPDATE membro SET visto = ? WHERE chiave = ?', Date.now(), chiave(r.nome)); } catch (e) { console.error('compagnie', e); return; }   // senza sapere chi è collegato non si toglie il comando a nessuno
    this.cambia(regno, (g) => {
      const { capo, vice, manca } = this.comandanti(m.id); if (!capo || !vice || manca < A.passaGiorni) return { ok: true };
      this.sql('UPDATE membro SET grado = ? WHERE chiave = ?', VICE, capo.chiave); this.sql('UPDATE membro SET grado = ? WHERE chiave = ?', CAPO, vice.chiave); const tutti = this.nomi(m.id); for (const x of tutti) g.viste.add(x); g.detti.push({ a: tutti, chiave: 'compagnia.detto.comando', valori: { nome: vice.nome } }); return { ok: true };
    });
  }
  async esce(nome: string, livello: number) { this.sql('UPDATE membro SET visto = ?, livello = ? WHERE chiave = ?', Date.now(), livello, chiave(nome)); }
  private dimenticato(nome: string, regno: string) {
    const k = chiave(nome); this.cambia(regno, (g) => { const m = this.membro(k); if (m) this.esceDavvero(m, g); for (const x of this.strappa(k)) if (x !== k) g.viste.add(x); for (const f of this.sql<{ carta: string }>('DELETE FROM firma WHERE chiave = ? RETURNING carta', k)) g.viste.add(f.carta); this.sql('DELETE FROM invito WHERE chi = ?', k); this.sql('DELETE FROM richiesta WHERE chi = ?', k); g.viste.delete(k); return { ok: true }; });
  }
  async cancellato(nome: string, regno: string) { this.dimenticato(nome, regno); }
  /** Un nome nuovo, la stessa persona: grado, anzianità, carta, firme, inviti e richieste restano suoi, e i compagni leggono subito il nome nuovo. Se sotto quel nome era rimasto qualcosa di uno cancellato, se ne va prima. */
  async rinominato(id: string, vecchio: string, nuovo: string, regno: string) {
    const k = chiave(vecchio), n = chiave(nuovo); if (this.sql('SELECT 1 FROM fatta WHERE id = ?', id).length) return; if (n !== k) this.dimenticato(nuovo, regno);
    this.cambia(regno, (g) => {
      const m = this.membro(k), carte = [k, ...this.sql<{ carta: string }>('SELECT carta FROM firma WHERE chiave = ? OR carta = ?', k, k).map((f) => f.carta)]; this.sql('UPDATE membro SET chiave = ?, nome = ? WHERE chiave = ?', n, nuovo, k); this.sql('UPDATE carta SET chiave = ?, nome = ? WHERE chiave = ?', n, nuovo, k); this.sql('UPDATE firma SET carta = ? WHERE carta = ?', n, k); this.sql('UPDATE firma SET chiave = ?, nome = ? WHERE chiave = ?', n, nuovo, k);
      this.sql("UPDATE invito SET da = ? WHERE lower(da) = ?", nuovo, k); this.sql("UPDATE invito SET di = ? WHERE genere = 'firma' AND di = ?", n, k); this.sql('UPDATE invito SET chi = ? WHERE chi = ?', n, k); this.sql('UPDATE richiesta SET chi = ?, nome = ? WHERE chi = ?', n, nuovo, k); this.due.rinominato(k, n, nuovo, m?.id);
      if (m) { const c = this.compagnia(m.id), scritto = c?.messaggio ? (JSON.parse(c.messaggio) as { da?: string }) : null; if (scritto?.da && chiave(scritto.da) === k) this.sql('UPDATE compagnia SET messaggio = ? WHERE id = ?', JSON.stringify({ ...scritto, da: nuovo }), m.id); for (const x of this.nomi(m.id)) g.viste.add(x); }
      for (const x of carte) if (x !== k) g.viste.add(x); this.sql('INSERT OR REPLACE INTO fatta VALUES (?, ?, ?)', id, JSON.stringify({ ok: true }), Date.now()); return { ok: true };
    });
  }
  /** docs/35.19: chi comanda una Compagnia con altri dentro passa prima il comando */
  async comanda(nome: string) { const m = this.membro(nome); return !!m && m.grado === CAPO && this.quanti(m.id) > 1; }
  /** anche chi è rimasto solo: prima svuota la Compagnia o finisce la guerra, perché tesoreria, deposito e posta sparirebbero con lui */
  async trattiene(nome: string) { const m = this.membro(nome); return !m ? null : (await this.comanda(nome)) ? 'capitano' as const : this.quanti(m.id) === 1 && this.due.vincolo(m.id) ? 'compagnia_piena' as const : null; }

  /** Chi aspetta di essere cancellato ha `visto` con il segno meno: per il comando non c'è già più, e la data resta. Se rientra o ci ripensa torna come prima. */
  async inPartenza(nome: string, si: boolean) { const p = si ? await this.trattiene(nome) : null; if (!p) this.sql('UPDATE membro SET visto = ? * abs(visto) WHERE chiave = ?', si ? -1 : 1, chiave(nome)); return p; }

  async parla(nome: string, regno: string, testo: string, mostra?: CosaMostrata): Promise<EsitoCompagnia> {
    const m = this.membro(nome); if (!m) return no('compagnia.nessuna'); await this.spedisci(regno, { viste: new Set(), nuovi: new Map(), detti: [] }, { a: this.nomi(m.id), da: m.nome, testo, ...(mostra && { mostra }) }); return { ok: true };
  }

  /** Gli Aurei sono già usciti e scritti nella scheda di chi fonda. Lo stesso id ha sempre la stessa risposta: se la zona cade a metà chiede di nuovo, e o la Compagnia c'è o gli Aurei tornano. */
  async fonda(chi: ChiCompagnia, id: string): Promise<EsitoCompagnia> {
    const [gia] = this.sql<{ esito: string }>('SELECT esito FROM fatta WHERE id = ?', id); if (gia) return JSON.parse(gia.esito) as EsitoCompagnia;
    return this.cambia(chi.regno, (g) => {
      const k = chiave(chi.nome), perche = this.nonFonda(k), f = this.carta(k), r: EsitoCompagnia = perche ? no(perche) : { ok: true };
      if (!perche && f) {
        const firme = this.firme(k).slice(0, C.fondazione.firme), [c] = this.sql<{ id: number }>('INSERT INTO compagnia (nome, chiave, sigla, regno, motto, stendardo, gradi, nata) VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING id', f.compagnia, chiaveCompagnia(f.compagnia), f.sigla, f.regno, f.motto, f.stendardo, JSON.stringify(GRADI_DI_BASE), Date.now());
        for (const x of this.strappa(k)) g.viste.add(x); for (const x of this.aggiungi(c!.id, chi, CAPO)) g.viste.add(x); for (const x of firme) for (const y of this.aggiungi(c!.id, x, S.gradoDiChiFirma)) g.viste.add(y);
        g.detti.push({ a: this.nomi(c!.id), chiave: 'compagnia.detto.fondata', valori: { nome: f.compagnia } });
      }
      this.sql('INSERT INTO fatta VALUES (?, ?, ?)', id, JSON.stringify(r), Date.now()); return r;
    });
  }
  private nonFonda(k: string): string | null { if (this.membro(k)) return 'compagnia.gia_mia'; if (!this.carta(k)) return 'compagnia.senza_carta'; return this.firme(k).length < C.fondazione.firme ? 'compagnia.poche_firme' : null; }

  /** Tutto quello che si chiede dalla finestra. Il livello e gli Aurei per fondare li guarda la zona, che ha la scheda. */
  async comando(chi: ChiCompagnia, c: Chiede): Promise<EsitoCompagnia & { vista?: VistaCompagnia }> {
    const r = c.azione === 'invita' || c.azione === 'firma' ? await this.chiama(chi, c) : c.azione === 'stato' ? await this.dettagli(chi) : c.azione === 'cerca' ? this.cerca(chi, c) : this.due.mia(c.azione) ? await this.due.comando(chi, c) : this.cambia(chi.regno, (g) => this.fai(chi, c, g));
    return c.azione === 'cerca' ? r : { ...r, vista: this.vista(chi.nome) };
  }
  async passa(chi: ChiCompagnia, p: Passaggio) { const r = this.due.passa(chi, p); return { ...r, vista: this.vista(chi.nome) }; }
  async chiuso(ids: string[]) { this.due.chiuso(ids); }
  async conta(l: [number, Conteggio][], da?: { zona: string; n: number }) { this.ctx.storage.transactionSync(() => { if (!da || this.due.nuovo(da)) for (const [id, n] of l) this.due.conta(id, n); }); }
  async guerraFinita(zona: string, e: EsitoCampo) { this.due.guerraFinita(zona, e); }
  private fai(chi: ChiCompagnia, c: Chiede, g: Giro): EsitoCompagnia {
    const k = chiave(chi.nome), m = this.membro(k), mia = m && this.compagnia(m.id), gradi = mia ? (JSON.parse(mia.gradi) as Gradi) : [], tutti = () => { for (const n of this.nomi(mia!.id)) g.viste.add(n); }, detto = (che: string, valori: Record<string, string | number>, a = this.nomi(mia!.id)) => { g.detti.push({ a, chiave: 'compagnia.detto.' + che, valori }); };
    switch (c.azione) {
      case 'prepara': {
        if (m) return no('compagnia.gia_mia'); if (this.carta(k)) return no('compagnia.carta_gia'); const nome = nomeCompagnia(c.nome), sigla = siglaCompagnia(c.sigla), motto = c.testo ?? ''; if (!nome) return no('compagnia.nome'); if (!sigla) return no('compagnia.sigla'); if (motto.length > S.motto || !stendardoBuono(c.stendardo)) return no('non_valida');
        const brutto = nomeNo(nome) ?? nomeNo(sigla); if (brutto) return no(brutto); const kn = chiaveCompagnia(nome), presa = (che: string, v: string, carta: string) => this.sql(`SELECT 1 FROM compagnia WHERE ${che} = ? UNION ALL SELECT 1 FROM carta WHERE ${carta} = ?`, v, v).length > 0;
        if (presa('chiave', kn, 'chiave_nome')) return no('compagnia.nome_preso'); if (presa('sigla', sigla, 'sigla')) return no('compagnia.sigla_presa');
        for (const f of this.sql<{ carta: string }>('DELETE FROM firma WHERE chiave = ? RETURNING carta', k)) g.viste.add(f.carta);   // chi ne fonda una sua non firma quella di un altro
        this.sql('INSERT INTO carta VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', k, chi.nome, chi.regno, nome, kn, sigla, motto, JSON.stringify(c.stendardo), Date.now() + S.cartaGiorni * GIORNO_MS); return { ok: true };
      }
      case 'strappa': if (!this.carta(k)) return no('compagnia.senza_carta'); for (const x of this.strappa(k)) if (x !== k) g.viste.add(x); return { ok: true };
      case 'fonda': { const p = this.nonFonda(k); return p ? no(p) : { ok: true }; }                // prima di toccare gli Aurei: la zona poi chiama `fonda`
      case 'accetta': {
        const [i] = this.sql<Invito>('SELECT * FROM invito WHERE id = ? AND chi = ?', c.id ?? -1, k); if (!i) return no('compagnia.invito_scaduto'); if (m) return no('compagnia.gia_mia'); if (this.carta(k)) return no('compagnia.prima_la_carta');
        if (i.genere === 'firma') { const f = this.carta(i.di); if (!f) return no('compagnia.invito_scaduto'); if (this.firme(i.di).length >= C.fondazione.firme) return no('compagnia.firme_ci_sono'); for (const x of this.sql<{ carta: string }>('DELETE FROM firma WHERE chiave = ? RETURNING carta', k)) g.viste.add(x.carta); this.sql('INSERT INTO firma VALUES (?, ?, ?, ?, ?)', k, i.di, chi.nome, chi.livello, chi.classe); this.sql('DELETE FROM invito WHERE id = ?', i.id); if (this.firme(i.di).length >= C.fondazione.firme) for (const x of this.sql<Invito>("DELETE FROM invito WHERE genere = 'firma' AND di = ? RETURNING *", i.di)) g.viste.add(x.chi); /* le altre domande non servono più */ g.viste.add(i.di); g.detti.push({ a: [i.di], chiave: 'compagnia.detto.firmato', valori: { nome: chi.nome } }); return { ok: true, motivo: 'compagnia.hai_firmato' }; }
        const q = this.compagnia(+i.di); if (!q) return no('compagnia.invito_scaduto'); const p = this.posto(q, k, chi.regno); if (p) return no(p); this.dentro(q, chi, g); return { ok: true, motivo: 'compagnia.sei_dentro' };
      }
      case 'rifiuta': {
        const [i] = this.sql<Invito>('DELETE FROM invito WHERE id = ? AND chi = ? RETURNING *', c.id ?? -1, k); if (!i) return { ok: true }; this.rifiuti.set(`${i.genere}/${i.di}/${k}`, Date.now() + DOPO_RIFIUTO_MS); g.detti.push({ a: [chiave(i.da)], chiave: i.genere === 'firma' ? 'compagnia.detto.non_firma' : 'compagnia.detto.rifiutato', valori: { nome: chi.nome } }); return { ok: true };
      }
      case 'chiedi': {
        const q = this.compagnia(c.id ?? -1); if (!q?.vetrina) return no('compagnia.non_cerca'); const p = this.posto(q, k, chi.regno); if (p) return no(p === 'compagnia.gia_in_una' ? 'compagnia.gia_mia' : p === 'compagnia.ha_una_carta' ? 'compagnia.prima_la_carta' : p); if (chi.livello < (JSON.parse(q.vetrina) as VetrinaCompagnia).livello) return no('compagnia.livello_cercato');
        if (this.sql('SELECT 1 FROM richiesta WHERE chi = ? AND id = ?', k, q.id).length) return no('compagnia.gia_chiesto'); if (this.sql('SELECT 1 FROM richiesta WHERE chi = ?', k).length >= S.richiesteAperte) return no('compagnia.troppe_richieste');
        this.sql('INSERT INTO richiesta VALUES (?, ?, ?, ?, ?, ?, ?)', k, q.id, chi.nome, chi.livello, chi.classe, Date.now(), Date.now() + S.richiestaGiorni * GIORNO_MS); const l = this.chiPuo(q.id, 'invitare'); for (const x of l) g.viste.add(x); g.detti.push({ a: l, chiave: 'compagnia.detto.chiede', valori: { nome: chi.nome } }); return { ok: true, motivo: 'compagnia.chiesto' };
      }
      case 'ritira': if (this.sql('DELETE FROM richiesta WHERE chi = ? AND id = ? RETURNING chi', k, c.id ?? -1).length) for (const x of this.chiPuo(c.id!, 'invitare')) g.viste.add(x); return { ok: true };
    }
    // da qui in poi serve una Compagnia
    if (!m || !mia) return no('compagnia.nessuna'); const capo = m.grado === CAPO, altro = c.nome !== undefined ? this.membro(c.nome) : undefined, suo = altro?.id === m.id ? altro : undefined;
    switch (c.azione) {
      case 'esci': if (capo && this.quanti(m.id) > 1) return no('compagnia.passa_il_comando'); if (capo) { const p = this.due.vincolo(m.id); if (p) return no(p); for (const x of this.sciolta(m.id)) g.viste.add(x); return { ok: true, motivo: 'compagnia.e_sciolta' }; } this.esceDavvero(m, g); return { ok: true, motivo: 'compagnia.sei_uscito' };
      case 'sciogli': { if (!capo) return no('compagnia.non_puoi'); const p = this.due.vincolo(m.id); if (p) return no(p); const l = this.nomi(m.id).filter((x) => x !== k); for (const x of [...l, ...this.sciolta(m.id)]) g.viste.add(x); detto('sciolta', { nome: mia.nome }, l); return { ok: true, motivo: 'compagnia.e_sciolta' }; }
      case 'espelli': if (!puo(gradi, m.grado, 'espellere')) return no('compagnia.non_puoi'); if (!suo) return no('compagnia.non_membro'); if (suo.grado <= m.grado) return no('compagnia.grado_alto'); this.sql('DELETE FROM membro WHERE chiave = ?', suo.chiave); tutti(); g.viste.add(suo.chiave); detto('espulso', { nome: suo.nome }); detto('sei_fuori', { nome: mia.nome }, [suo.chiave]); return { ok: true };
      case 'comando': if (!capo) return no('compagnia.non_puoi'); if (!suo || suo.chiave === k) return no('compagnia.non_membro'); if (suo.visto < 0) return no('compagnia.se_ne_va'); this.sql('UPDATE membro SET grado = ? WHERE chiave = ?', VICE, k); this.sql('UPDATE membro SET grado = ? WHERE chiave = ?', CAPO, suo.chiave); tutti(); detto('comando', { nome: suo.nome }); return { ok: true };
      case 'grado': { const n = c.grado ?? -1; if (!capo) return no('compagnia.non_puoi'); if (!suo || suo.chiave === k) return no('compagnia.non_membro'); if (n <= CAPO || n >= GRADI.length || (GRADI[n]!.libero && !gradi[n]!.nome)) return no('non_valida'); if (suo.grado === n) return { ok: true }; this.sql('UPDATE membro SET grado = ? WHERE chiave = ?', n, suo.chiave); tutti(); return { ok: true }; }
      case 'gradi': {
        const n = c.grado ?? -1, q = gradi[n]; if (!capo) return no('compagnia.non_puoi'); if (!q || n === CAPO || !c.puo) return no('non_valida'); let nome = q.nome;
        if (GRADI[n]!.libero && c.testo !== undefined) { if (c.testo) { const e = etichettaGrado(c.testo); if (!e) return no('compagnia.etichetta'); const b = nomeNo(e); if (b) return no(b); nome = e; } else { nome = undefined; this.sql('UPDATE membro SET grado = ? WHERE id = ? AND grado = ?', S.gradoDiChiFirma, m.id, n); } }   // un grado che non c'è più: chi lo aveva torna Membro
        gradi[n] = { ...(nome && { nome }), puo: PERMESSI.filter((x) => c.puo!.includes(x)) }; this.sql('UPDATE compagnia SET gradi = ? WHERE id = ?', JSON.stringify(gradi), m.id); tutti(); return { ok: true };
      }
      case 'messaggio': { if (!puo(gradi, m.grado, 'annunci')) return no('compagnia.non_puoi'); const t = c.testo ?? ''; if (t.length > S.messaggio) return no('non_valida'); this.sql('UPDATE compagnia SET messaggio = ? WHERE id = ?', t ? JSON.stringify({ testo: t, da: m.nome, quando: secondi(Date.now()) }) : null, m.id); tutti(); return { ok: true }; }
      case 'motto': if (!capo) return no('compagnia.non_puoi'); if ((c.testo ?? '').length > S.motto) return no('non_valida'); this.sql('UPDATE compagnia SET motto = ? WHERE id = ?', c.testo ?? '', m.id); tutti(); return { ok: true };
      case 'stendardo': if (!capo) return no('compagnia.non_puoi'); if (!stendardoBuono(c.stendardo)) return no('non_valida'); this.sql('UPDATE compagnia SET stendardo = ? WHERE id = ?', JSON.stringify(c.stendardo), m.id); tutti(); return { ok: true };
      case 'vetrina': {
        if (!puo(gradi, m.grado, 'annunci')) return no('compagnia.non_puoi'); const v = c.vetrina, W = S.vetrina; if (v && (v.testo.length > W.testo || !W.stili.includes(v.stile) || !W.orari.includes(v.orario) || !W.lingue.includes(v.lingua) || !(v.livello >= 1 && v.livello <= DATI.regole.livelloMassimo))) return no('non_valida');
        this.sql('UPDATE compagnia SET vetrina = ? WHERE id = ?', v ? JSON.stringify({ testo: v.testo, stile: v.stile, orario: v.orario, lingua: v.lingua, livello: v.livello }) : null, m.id); if (!v) this.sql('DELETE FROM richiesta WHERE id = ?', m.id); tutti(); return { ok: true };
      }
      case 'accogli': case 'respingi': {
        if (!puo(gradi, m.grado, 'invitare')) return no('compagnia.non_puoi'); const [q] = this.sql<{ nome: string; livello: number; classe: ChiCompagnia['classe'] }>('SELECT nome, livello, classe FROM richiesta WHERE chi = ? AND id = ?', chiave(c.nome), m.id), avvisa = () => { for (const x of this.chiPuo(m.id, 'invitare')) g.viste.add(x); }; if (!q) return no('compagnia.richiesta_scaduta');
        if (c.azione === 'respingi') { this.sql('DELETE FROM richiesta WHERE chi = ? AND id = ?', chiave(q.nome), m.id); avvisa(); detto('respinto', { nome: mia.nome }, [chiave(q.nome)]); return { ok: true }; }
        const p = this.posto(mia, q.nome, mia.regno); if (p) return no(p); this.dentro(mia, q, g); detto('accolto', { nome: mia.nome }, [chiave(q.nome)]); return { ok: true };
      }
    }
    return no('non_valida');
  }
  private dentro(c: Compagnia, p: { nome: string; livello: number; classe: string }, g: Giro) { const k = chiave(p.nome), a = this.nomi(c.id); for (const x of this.aggiungi(c.id, p, S.gradoDiChiEntra)) g.viste.add(x); for (const x of [...a, k]) g.viste.add(x); g.detti.push({ a, chiave: 'compagnia.detto.entrato', valori: { nome: p.nome } }); }

  /** Invitare e chiedere una firma: prima si sente la zona di chi riceve (lo può aver bloccato, o non volere inviti), poi si guarda tutto da capo, perché intanto può essere cambiato. */
  private async chiama(chi: ChiCompagnia, c: Chiede): Promise<EsitoCompagnia> {
    const k = chiave(chi.nome), a = chiave(c.nome), firma = c.azione === 'firma'; if (!a) return no('non_valida'); if (a === k) return no('te_stesso');
    const mio = () => { const m = this.membro(k); return firma ? (this.carta(k) ? k : null) : m && puo(JSON.parse(this.compagnia(m.id)!.gradi) as Gradi, m.grado, 'invitare') ? String(m.id) : null; };
    if (mio() === null) return no(firma ? 'compagnia.senza_carta' : this.membro(k) ? 'compagnia.non_puoi' : 'compagnia.nessuna'); const [r] = await this.online(chi.regno, [a]); if (!r) return no('compagnia.non_collegato');
    const si = await this.env.ZONA.getByName(r.zona, DOVE).compagniaAccetta(a, chi.nome); if (!si) return no('sociale.non_accetta');
    return this.cambia(chi.regno, (g) => {
      const di = mio(); if (di === null) return no('non_valida'); if (firma) { if (this.membro(a)) return no('compagnia.gia_in_una'); if (this.carta(a)) return no('compagnia.ha_una_carta'); if (this.firme(k).some((f) => f.chiave === a)) return no('compagnia.gia_firmato'); if (this.firme(k).length >= C.fondazione.firme) return no('compagnia.firme_piene'); }
      else { const p = this.posto(this.compagnia(+di)!, a, chi.regno); if (p) return no(p); }
      if (this.sql('SELECT 1 FROM invito WHERE chi = ? AND genere = ? AND di = ?', a, firma ? 'firma' : 'entra', di).length) return no('compagnia.gia_invitato'); if ((this.rifiuti.get(`${firma ? 'firma' : 'entra'}/${di}/${a}`) ?? 0) > Date.now()) return no('sociale.rifiutato_da_poco');
      const [i] = this.sql<{ id: number }>('INSERT INTO invito (chi, genere, di, da, scade) VALUES (?, ?, ?, ?, ?) RETURNING id', a, firma ? 'firma' : 'entra', di, chi.nome, Date.now() + S.invitoOre * ORA_MS); g.viste.add(a); g.nuovi.set(a, i!.id); return { ok: true, motivo: firma ? 'compagnia.firma_chiesta' : 'compagnia.invitato' };
    });
  }
  private async dettagli(chi: ChiCompagnia): Promise<EsitoCompagnia> {
    this.pulisci(); await this.assenza(chi.nome, chi.regno); const m = this.membro(chi.nome); if (!m) return { ok: true, dati: { membri: [], richieste: [] } satisfies DettagliCompagnia }; const righe = new Map((await this.online(chi.regno, this.nomi(m.id)).catch(() => [])).map((r) => [chiave(r.nome), r])), io = this.membro(chi.nome); if (io?.id !== m.id) return { ok: true, dati: { membri: [], richieste: [] } satisfies DettagliCompagnia };
    const membri = this.membri(m.id).map((x) => { const r = righe.get(x.chiave), [mappa, canale] = r?.zona.split('/') ?? []; return { nome: x.nome, livello: r?.livello ?? x.livello, classe: x.classe, grado: x.grado, collegato: !!r, visto: secondi(r ? Date.now() : Math.abs(x.visto)), ...(r && { mappa, canale: +canale! }) }; });
    const dati: DettagliCompagnia = { membri, richieste: puo(JSON.parse(this.compagnia(m.id)!.gradi) as Gradi, io.grado, 'invitare') ? this.sql<{ nome: string; livello: number; classe: ChiCompagnia['classe']; quando: number }>('SELECT nome, livello, classe, quando FROM richiesta WHERE id = ? ORDER BY quando', m.id).map((r) => ({ ...r, quando: secondi(r.quando) })) : [] }; return { ok: true, dati };
  }
  /** la vetrina: le Compagnie che cercano gente, prima quelle con posto e più grandi */
  private cerca(chi: ChiCompagnia, c: Chiede): EsitoCompagnia {
    this.pulisci(); const P = S.vetrina.perPagina, pagina = c.pagina ?? 0, t = chiaveCompagnia((c.testo ?? '').slice(0, 40)), k = chiave(chi.nome);
    const l = this.sql<Compagnia & { quanti: number; chiesta: number }>(`SELECT c.*, (SELECT COUNT(*) FROM membro m WHERE m.id = c.id) AS quanti, EXISTS (SELECT 1 FROM richiesta r WHERE r.id = c.id AND r.chi = ?) AS chiesta FROM compagnia c WHERE c.vetrina IS NOT NULL AND c.regno = ? AND (? = '' OR instr(c.chiave, ?) OR instr(lower(c.sigla), ?)) ORDER BY quanti >= ?, quanti DESC, c.id LIMIT ? OFFSET ?`, k, chi.regno, t, t, t, membriMassimi(), P + 1, pagina * P);
    return { ok: true, dati: { pagina, altre: l.length > P, righe: l.slice(0, P).map((x) => ({ ...this.segno(x), nome: x.nome, motto: x.motto, quanti: x.quanti, massimo: membriMassimi(this.due.livello(x.id)), vetrina: JSON.parse(x.vetrina!) as VetrinaCompagnia, ...(x.chiesta && { chiesta: true }) })) } satisfies PaginaVetrina };
  }
}
