// La seconda parte delle Compagnie (docs/12), dentro lo stesso Durable Object della prima: livelli, tesoreria, deposito, registro, guerre, sala. Ogni pezzo ha il suo interruttore in dati/compagnie.json: spento, qui non nasce nemmeno una tabella.
// Roba e Aurei non viaggiano mai da soli. La zona scrive nella scheda del giocatore "sto dando questo" o "sto chiedendo questo" con un id, poi chiede qui: la risposta a un id è una sola per sempre, finché la zona non dice `chiuso`.
// Se la zona cade, se il giocatore cambia canale o viene cacciato a metà, chi ritrova la scheda richiede con lo stesso id e finisce il lavoro: o è successo tutto, o non è successo niente.
import type { Comando, DepositoCompagnia, DiarioGuerre, GuerraFatta, ModoGuerraCompagnie, Oggetto, RegistroCompagnia, RigaRegistro, SecondaCompagnia, SegnoCompagnia, SfidaCompagnia, Stendardo } from '@vaelora/protocol';
import { accesa, chiaveCompagnia, convertiTesto, DATI, dopoGuerra, GRADI2, livelloCompagnia, MODI_GUERRA, missioniDellaSettimana, oraItaliana, PER_PAGINA, PERMESSI2, puntiDaAurei, puntiDaEsperienza, puo2, qualcosaAccesa, settimanaDi, STANZE, type Grado2, type Permesso2 } from '@vaelora/shared';
import { borsaVuota, copia, metti, type Borsa } from '@vaelora/sim/src/oggetti/borsa.ts';
import type { ChiCompagnia, Conteggio, EsitoCampo, EsitoCompagnia, Passaggio } from './ambiente.ts';
import type { Compagnia, Giro, Membro } from './compagnie.ts';

const C2 = DATI.compagnie.seconda, D = C2.deposito, G = C2.guerre, GIORNO_MS = 86_400_000;
type Chiede = Extract<Comando, { t: 'compagnia' }>;
/** punti: tutti, da quando è nata */ type Riga = { id: number; punti: number; tesoro: number; gradi: string; settimana: number; missioni: string; stanze: string; punteggio: number; vinte: number; perse: number; pari: number };
type Missioni = { membri: number; fatti: Record<string, number>; /** pagate */ prese: string[]; /** chi ha già giocato oggi */ oggi: { giorno: number; chi: string[] } };
type Sfida = { id: number; da: number; a: number; chi: string; modo: ModoGuerraCompagnie; misura: number; posta: number; fase: 'chiesta' | 'accettata'; quando: number; zona: string | null; dentro: string };
/** quello che serve dalla prima parte */
export interface Prima {
  sql<R>(testo: string, ...v: (string | number | null)[]): R[]; compagnia(id: number): Compagnia | undefined; membro(nome: string): Membro | undefined; membri(id: number): Membro[]; nomi(id: number): string[]; segno(c: Compagnia): SegnoCompagnia;
  cambia(regno: string, f: (g: Giro) => EsitoCompagnia): EsitoCompagnia; collegati(regno: string, nomi: string[]): Promise<string[]>;
}
const no = (motivo: string, dati?: unknown): EsitoCompagnia => ({ ok: false, motivo, ...(dati !== undefined && { dati }) }), secondi = (ms: number) => Math.floor(ms / 1000), oggi = () => oraItaliana(Date.now() / 1000).giorno;
const AZIONI = new Set(['deposito', 'registro', 'gradi2', 'costruisci', 'sala', 'sfida', 'sfida_si', 'sfida_no', 'sfida_ritira', 'campo', 'diario']);
/** quanto si aspetta il risultato di una guerra dopo che doveva essere finita: poi non vale e le poste tornano */ const TOLLERANZA_MS = 10 * 60_000;
/** quanto può durare una guerra, dal via alla fine: secondi */
export function durataGuerra(modo: string, misura: number) { const m = MODI_GUERRA.find((x) => x.id === modo)!; return 60 * (modo === 'campo' ? misura : modo === 'assedio' ? misura * 2 + 1 : m.minuti!); }

export class Seconda {
  private fatta = false; private pulito = 0; private pulendo = false; private rifiutate = new Map<string, number>();
  constructor(private p: Prima) {}
  /** le tabelle nascono la prima volta che servono */
  private pronta() {
    if (this.fatta) return; this.fatta = true; const crea = (t: string) => this.p.sql('CREATE ' + t);
    crea('TABLE IF NOT EXISTS seconda (id INTEGER PRIMARY KEY, punti REAL NOT NULL, tesoro INTEGER NOT NULL, gradi TEXT NOT NULL, settimana INTEGER NOT NULL, missioni TEXT NOT NULL, stanze TEXT NOT NULL, punteggio INTEGER NOT NULL, vinte INTEGER NOT NULL, perse INTEGER NOT NULL, pari INTEGER NOT NULL)');
    crea('TABLE IF NOT EXISTS deposito (id INTEGER NOT NULL, pagina INTEGER NOT NULL, caselle TEXT NOT NULL, PRIMARY KEY (id, pagina)) WITHOUT ROWID');
    crea('TABLE IF NOT EXISTS registro (n INTEGER PRIMARY KEY AUTOINCREMENT, id INTEGER NOT NULL, quando INTEGER NOT NULL, giorno INTEGER NOT NULL, chiave TEXT NOT NULL, chi TEXT NOT NULL, che TEXT NOT NULL, oggetto TEXT, quanti INTEGER, aurei INTEGER, testo TEXT)'); crea('INDEX IF NOT EXISTS registro_id ON registro (id, n)'); crea('INDEX IF NOT EXISTS registro_giorno ON registro (chiave, giorno)');
    crea('TABLE IF NOT EXISTS passato (id TEXT PRIMARY KEY, esito TEXT NOT NULL, quando INTEGER NOT NULL) WITHOUT ROWID');
    crea('TABLE IF NOT EXISTS contato (zona TEXT PRIMARY KEY, n INTEGER NOT NULL) WITHOUT ROWID');   // l'ultimo conteggio arrivato da ogni zona
    crea("TABLE IF NOT EXISTS sfida (id INTEGER PRIMARY KEY AUTOINCREMENT, da INTEGER NOT NULL, a INTEGER NOT NULL, chi TEXT NOT NULL, modo TEXT NOT NULL, misura INTEGER NOT NULL, posta INTEGER NOT NULL, fase TEXT NOT NULL, quando INTEGER NOT NULL, zona TEXT UNIQUE, dentro TEXT NOT NULL DEFAULT '[[],[]]')");
    crea('TABLE IF NOT EXISTS guerra (n INTEGER PRIMARY KEY AUTOINCREMENT, zona TEXT NOT NULL UNIQUE, da INTEGER NOT NULL, a INTEGER NOT NULL, dati_da TEXT NOT NULL, dati_a TEXT NOT NULL)');
  }

  // ---------------------------------------------------------------- leggere
  private riga(id: number): Riga {
    this.pronta(); const [r] = this.p.sql<Riga>('SELECT * FROM seconda WHERE id = ?', id); if (r) return r;
    this.p.sql('INSERT INTO seconda VALUES (?, 0, 0, ?, -1, ?, ?, ?, 0, 0, 0)', id, JSON.stringify(GRADI2), '{}', '[]', G.punteggio.inizio); return this.p.sql<Riga>('SELECT * FROM seconda WHERE id = ?', id)[0]!;
  }
  private gradi = (r: Riga) => JSON.parse(r.gradi) as Grado2[];
  livello(id: number): number { return accesa('livelli') ? livelloCompagnia(this.riga(id).punti).livello : 1; }
  /** finché i livelli sono spenti nessuna porta resta chiusa per quello */ private basta = (id: number, livello: number) => !accesa('livelli') || this.livello(id) >= livello;
  private stanze = (r: Riga) => JSON.parse(r.stanze) as string[];
  /** docs/12.4: il Magazzino è una stanza della sala; se la sala è spenta basta il livello */
  private chiusoPerche(id: number): string | null { if (!this.basta(id, D.livello)) return 'compagnia.deposito_livello'; return accesa('sala') && !this.stanze(this.riga(id)).includes('magazzino') ? 'compagnia.deposito_stanza' : null; }
  private pagine(id: number): Borsa[] { const l = this.p.sql<{ pagina: number; caselle: string }>('SELECT pagina, caselle FROM deposito WHERE id = ?', id); return Array.from({ length: D.pagine }, (_, i) => { const x = l.find((r) => r.pagina === i); return x ? (JSON.parse(convertiTesto(x.caselle)) as Borsa) : borsaVuota(PER_PAGINA); }); }
  private scriviPagina(id: number, pagina: number, b: Borsa) { this.p.sql('INSERT OR REPLACE INTO deposito VALUES (?, ?, ?)', id, pagina, JSON.stringify(b)); }
  /** prese ancora possibili oggi; null = senza limite */
  private prese(id: number, m: Membro): number | null { const g = this.gradi(this.riga(id)), lim = g[m.grado]?.limite ?? 1; if (!puo2(g, m.grado, 'prendere')) return 0; if (!lim || m.grado === 0) return null; return Math.max(0, lim - this.p.sql<{ n: number }>("SELECT COUNT(*) AS n FROM registro WHERE chiave = ? AND giorno = ? AND che = 'prendi'", m.chiave, oggi())[0]!.n); }
  private aureiOggi = (k: string) => this.p.sql<{ n: number | null }>("SELECT SUM(aurei) AS n FROM registro WHERE chiave = ? AND giorno = ? AND che = 'dona'", k, oggi())[0]!.n ?? 0;
  private scrive(id: number, m: { chiave: string; nome: string } | null, che: RigaRegistro['che'], v: { oggetto?: Oggetto; quanti?: number; aurei?: number; testo?: string }) { this.p.sql('INSERT INTO registro (id, quando, giorno, chiave, chi, che, oggetto, quanti, aurei, testo) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', id, Date.now(), oggi(), m?.chiave ?? '', m?.nome ?? '', che, v.oggetto ? JSON.stringify(v.oggetto) : null, v.quanti ?? null, v.aurei ?? null, v.testo ?? null); }

  /** la settimana nuova comincia da sola, con le missioni misurate su quanti giocano davvero */
  private missioni(id: number): { r: Riga; m: Missioni; elenco: ReturnType<typeof missioniDellaSettimana> } {
    const r = this.riga(id), s = settimanaDi(oggi()); let m = JSON.parse(r.missioni) as Missioni;
    if (r.settimana !== s) { const dal = Date.now() - C2.livelli.missioni.membriAttiviGiorni * GIORNO_MS; m = { membri: this.p.membri(id).filter((x) => x.visto > dal).length, fatti: {}, prese: [], oggi: { giorno: 0, chi: [] } }; r.settimana = s; r.missioni = JSON.stringify(m); this.p.sql('UPDATE seconda SET settimana = ?, missioni = ? WHERE id = ?', s, r.missioni, id); }
    return { r, m, elenco: missioniDellaSettimana(s, m.membri) };
  }
  /** quello che si aggiunge allo stato di un membro; undefined = tutto spento */
  stato(c: Compagnia, m: Membro): SecondaCompagnia | undefined {
    if (!qualcosaAccesa()) return undefined; const r = this.riga(c.id), soldi = accesa('livelli') || accesa('deposito') || accesa('guerre') || accesa('sala'), s: SecondaCompagnia = { gradi: this.gradi(r), ...(soldi && { tesoro: r.tesoro }) };
    if (accesa('livelli')) { const x = this.missioni(c.id), G0 = oggi(), l = livelloCompagnia(x.r.punti), lunedi = (settimanaDi(G0) + 1) * 7 - 3; s.livelli = { ...l, missioni: x.elenco.map((q) => ({ ...q, fatti: Math.min(q.su, x.m.fatti[q.id] ?? 0) })), finoA: secondi(Date.now()) - oraItaliana(Date.now() / 1000).secondi + (lunedi - G0) * 86_400 }; s.dono = { esp: 0, aurei: Math.max(0, C2.livelli.aureiConPuntiAlGiorno - this.aureiOggi(m.chiave)) }; }
    if (accesa('deposito')) s.deposito = { aperto: !this.chiusoPerche(c.id), pagine: D.pagine, prese: this.prese(c.id, m) };
    if (accesa('sala')) s.sala = { stanze: this.stanze(r) };
    if (accesa('guerre')) { const q = this.sfidaDi(c.id); s.guerre = { punteggio: r.punteggio, vinte: r.vinte, perse: r.perse, pari: r.pari, ...(q && { sfida: q }) }; }
    return s;
  }

  // ---------------------------------------------------------------- punti
  private punti(c: Compagnia, quanti: number, g: Giro) {
    if (!accesa('livelli') || !(quanti > 0)) return; const r = this.riga(c.id), prima = livelloCompagnia(r.punti).livello, dopo = livelloCompagnia(r.punti + quanti).livello; this.p.sql('UPDATE seconda SET punti = punti + ? WHERE id = ?', quanti, c.id);
    if (dopo > prima) { const tutti = this.p.nomi(c.id); for (const k of tutti) g.viste.add(k); g.detti.push({ a: tutti, chiave: 'compagnia.detto.livello', valori: { n: dopo } }); }
  }
  /** questo conteggio non è ancora arrivato? I numeri di una zona crescono sempre: basta ricordare l'ultimo */
  nuovo(da: { zona: string; n: number }) { this.pronta(); return this.p.sql('INSERT INTO contato VALUES (?, ?) ON CONFLICT (zona) DO UPDATE SET n = excluded.n WHERE excluded.n > n RETURNING n', da.zona, da.n).length > 0; }
  /** quello che i membri hanno fatto in una zona dall'ultima volta: per le missioni della settimana */
  conta(id: number, n: Conteggio): void {
    if (!accesa('livelli')) return; const c = this.p.compagnia(id); if (!c) return;
    this.p.cambia(c.regno, (g) => {
      const { m, elenco } = this.missioni(id), G0 = oggi(); if (m.oggi.giorno !== G0) m.oggi = { giorno: G0, chi: [] }; const nuovi = n.chi.filter((k) => !m.oggi.chi.includes(k) && this.p.membro(k)?.id === id); m.oggi.chi.push(...nuovi); const fatti: Record<string, number> = { mostri: n.mostri, pietre: n.pietre, elite: n.elite, giornate: nuovi.length };
      for (const q of elenco) { const v = Math.max(0, Math.floor(fatti[q.id] ?? 0)); if (v) m.fatti[q.id] = (m.fatti[q.id] ?? 0) + v; if ((m.fatti[q.id] ?? 0) >= q.su && !m.prese.includes(q.id)) { m.prese.push(q.id); const tutti = this.p.nomi(id); for (const k of tutti) g.viste.add(k); g.detti.push({ a: tutti, chiave: 'compagnia.detto.missione', valori: { nome: 'compagnia.missione.' + q.id, punti: q.punti } }); this.punti(c, q.punti, g); } }
      this.p.sql('UPDATE seconda SET missioni = ? WHERE id = ?', JSON.stringify(m), id); return { ok: true };
    });
  }

  // ---------------------------------------------------------------- roba e Aurei
  /** Lo stesso id ha sempre la stessa risposta. Chi è stato cacciato, ha cambiato grado o Compagnia si guarda qui, adesso. */
  passa(chi: ChiCompagnia, p: Passaggio): EsitoCompagnia {
    this.pronta(); const [gia] = this.p.sql<{ esito: string }>('SELECT esito FROM passato WHERE id = ?', p.id); if (gia) return JSON.parse(convertiTesto(gia.esito)) as EsitoCompagnia;
    let r: EsitoCompagnia = no('riprova'); this.p.cambia(chi.regno, (g) => { r = this.muove(chi, p, g); this.p.sql('INSERT INTO passato VALUES (?, ?, ?)', p.id, JSON.stringify(r), Date.now()); return { ok: true }; }); return r;
  }
  /** la scheda del giocatore è scritta e non richiederà più questi id */ chiuso(ids: string[]) { if (!this.fatta) return; for (const i of ids) this.p.sql('DELETE FROM passato WHERE id = ?', i); }
  private muove(chi: ChiCompagnia, p: Passaggio, g: Giro): EsitoCompagnia {
    const m = this.p.membro(chi.nome), c = m && this.p.compagnia(m.id); if (!m || !c || m.id !== p.compagnia) return no('compagnia.nessuna'); const r = this.riga(c.id), gradi = this.gradi(r), n = p.quanti; if (!Number.isSafeInteger(n) || n < 1) return no('non_valida'); const vedono = () => { for (const k of this.p.nomi(c.id)) g.viste.add(k); };
    switch (p.che) {
      case 'dona_esp': if (!accesa('livelli')) return no('compagnia.spenta'); this.scrive(c.id, m, 'dona', { quanti: n }); this.punti(c, puntiDaEsperienza(n, p.livello), g); return { ok: true, dati: { punti: Math.round(puntiDaEsperienza(n, p.livello)) } };
      case 'dona_aurei': { const pt = accesa('livelli') ? puntiDaAurei(n, this.aureiOggi(m.chiave)) : 0; this.p.sql('UPDATE seconda SET tesoro = tesoro + ? WHERE id = ?', n, c.id); this.scrive(c.id, m, 'dona', { aurei: n }); this.punti(c, pt, g); vedono(); return { ok: true, dati: { punti: Math.round(pt) } }; }
      case 'tesoro': if (!puo2(gradi, m.grado, 'tesoro')) return no('compagnia.non_puoi'); if (r.tesoro < n) return no('compagnia.tesoro_poco'); this.p.sql('UPDATE seconda SET tesoro = tesoro - ? WHERE id = ?', n, c.id); this.scrive(c.id, m, 'tesoro', { aurei: n }); vedono(); return { ok: true };
      case 'metti': {
        if (!accesa('deposito')) return no('compagnia.spenta'); const o = p.oggetto, perche = this.chiusoPerche(c.id); if (!o) return no('non_valida'); if (perche) return no(perche); if (!puo2(gradi, m.grado, 'vedere')) return no('compagnia.non_puoi');
        for (const [i, b] of this.pagine(c.id).entries()) if (metti(b, copia(o))) { this.scriviPagina(c.id, i, b); this.scrive(c.id, m, 'metti', { oggetto: o, quanti: o.quanti }); return { ok: true }; } return no('compagnia.deposito_pieno');
      }
      case 'prendi': {
        if (!accesa('deposito')) return no('compagnia.spenta'); if (!puo2(gradi, m.grado, 'prendere')) return no('compagnia.non_puoi'); if (this.prese(c.id, m) === 0) return no('compagnia.deposito_limite');
        for (const [i, b] of this.pagine(c.id).entries()) {
          const j = b.findIndex((x) => x?.uid === p.uid), o = j < 0 ? null : b[j]!; if (!o) continue; if (n > o.quanti) return no('compagnia.deposito_cambiato'); const suo = copia(o); suo.quanti = n; if (n === o.quanti) b[j] = null; else { o.quanti -= n; suo.uid = 'dep-' + p.id; }   // una parte della pila: nome nuovo, che nessun altro può avere
          this.scriviPagina(c.id, i, b); this.scrive(c.id, m, 'prendi', { oggetto: suo, quanti: n }); return { ok: true, dati: { oggetto: suo } };
        } return no('compagnia.deposito_preso');
      }
    }
    return no('non_valida');
  }

  // ---------------------------------------------------------------- la finestra
  /** queste azioni sono mie */ mia = (azione: string) => AZIONI.has(azione);
  async comando(chi: ChiCompagnia, c: Chiede): Promise<EsitoCompagnia> {
    if (!qualcosaAccesa()) return no('compagnia.spenta'); this.pronta(); this.pulisci(); const m = this.p.membro(chi.nome), mia = m && this.p.compagnia(m.id); if (!m || !mia) return no('compagnia.nessuna'); const g2 = this.gradi(this.riga(m.id)), posso = (x: Permesso2) => puo2(g2, m.grado, x);
    switch (c.azione) {
      case 'deposito': { if (!accesa('deposito')) return no('compagnia.spenta'); if (!posso('vedere')) return no('compagnia.non_puoi'); const p = this.chiusoPerche(m.id); if (p) return no(p, { n: D.livello }); return { ok: true, dati: { caselle: this.pagine(m.id).flat(), prese: this.prese(m.id, m) } satisfies DepositoCompagnia }; }
      case 'registro': { const P = D.registroPerPagina, pagina = c.pagina ?? 0, l = this.p.sql<{ quando: number; chi: string; che: RigaRegistro['che']; oggetto: string | null; quanti: number | null; aurei: number | null; testo: string | null }>('SELECT * FROM registro WHERE id = ? AND quando > ? ORDER BY n DESC LIMIT ? OFFSET ?', m.id, Date.now() - D.registroGiorni * GIORNO_MS, P + 1, pagina * P); return { ok: true, dati: { pagina, altre: l.length > P, righe: l.slice(0, P).map((x) => ({ quando: secondi(x.quando), chi: x.chi, che: x.che, ...(x.oggetto && { oggetto: JSON.parse(convertiTesto(x.oggetto)) as Oggetto }), ...(x.quanti !== null && { quanti: x.quanti }), ...(x.aurei !== null && { aurei: x.aurei }), ...(x.testo && { testo: x.testo }) })) } satisfies RegistroCompagnia }; }
      case 'gradi2': return this.p.cambia(chi.regno, (g) => { const n = c.grado ?? -1; if (m.grado !== 0) return no('compagnia.non_puoi'); if (n < 1 || n >= g2.length || !c.puo2 || c.limite === undefined || !(c.limite >= 0 && c.limite <= C2.limiteMassimo)) return no('non_valida'); g2[n] = { puo: PERMESSI2.filter((x) => c.puo2!.includes(x)), limite: c.limite }; this.p.sql('UPDATE seconda SET gradi = ? WHERE id = ?', JSON.stringify(g2), m.id); for (const k of this.p.nomi(m.id)) g.viste.add(k); return { ok: true }; });
      case 'costruisci': return this.p.cambia(chi.regno, (g) => {
        if (!accesa('sala')) return no('compagnia.spenta'); if (!posso('costruire')) return no('compagnia.non_puoi'); const r = this.riga(m.id), fatte = this.stanze(r), s = STANZE.find((x) => x.id === c.stanza); if (!s || s.manca) return no('non_valida'); if (fatte.includes(s.id)) return no('compagnia.stanza_gia'); if (s.id !== 'salone' && !fatte.includes('salone')) return no('compagnia.prima_il_salone'); if (!this.basta(m.id, s.livello)) return no('compagnia.stanza_livello', { n: s.livello }); if (r.tesoro < s.costo) return no('compagnia.tesoro_poco');
        this.p.sql('UPDATE seconda SET tesoro = tesoro - ?, stanze = ? WHERE id = ?', s.costo, JSON.stringify([...fatte, s.id]), m.id); this.scrive(m.id, m, 'costruisci', { aurei: s.costo, testo: s.id }); const tutti = this.p.nomi(m.id); for (const k of tutti) g.viste.add(k); g.detti.push({ a: tutti, chiave: 'compagnia.detto.costruita', valori: { nome: 'compagnia.stanza.' + s.id } }); return { ok: true };
      });
      case 'sala': { if (!accesa('sala')) return no('compagnia.spenta'); const l = this.stanze(this.riga(m.id)); return l.includes('salone') ? { ok: true, dati: { id: m.id, stanze: l } } : no('compagnia.senza_sala'); }
      case 'diario': return accesa('guerre') ? { ok: true, dati: this.diario(m.id) } : no('compagnia.spenta');
    }
    if (!accesa('guerre')) return no('compagnia.spenta'); return this.guerra(chi, c, m, mia, posso('guerre'));
  }

  // ---------------------------------------------------------------- guerre
  private aperte(id: number) { return this.p.sql<Sfida>('SELECT * FROM sfida WHERE da = ? OR a = ? ORDER BY id', id, id); }
  /** quella che conta di più: la guerra, poi la mia sfida, poi la prima arrivata */
  private sfidaDi(id: number): SfidaCompagnia | undefined {
    const l = this.aperte(id), s = l.find((x) => x.fase === 'accettata') ?? l.find((x) => x.da === id) ?? l[0], altra = s && this.p.compagnia(s.da === id ? s.a : s.da); if (!s || !altra) return undefined;
    return { id: s.id, fase: s.fase === 'accettata' ? (Date.now() >= s.quando ? 'guerra' : 'attesa') : s.da === id ? 'mandata' : 'arrivata', altra: { ...this.p.segno(altra), nome: altra.nome, punteggio: this.riga(altra.id).punteggio }, modo: s.modo, misura: s.misura, posta: s.posta, da: s.chi, quando: secondi(s.quando) };
  }
  /** Compagnie che non si possono sciogliere adesso, e perché */
  vincolo(id: number): string | null { if (!qualcosaAccesa()) return null; this.pronta(); if (this.aperte(id).some((s) => s.fase === 'accettata')) return 'compagnia.in_guerra'; if (this.riga(id).tesoro > 0) return 'compagnia.tesoro_dentro'; return this.pagine(id).some((b) => b.some(Boolean)) ? 'compagnia.roba_dentro' : null; }
  /** ha cambiato nome: quello che ha già preso e donato oggi, il suo posto in guerra e la sfida che ha mandato restano suoi */
  rinominato(k: string, n: string, nome: string, id?: number) {
    if (!this.fatta && !qualcosaAccesa()) return; this.pronta(); this.p.sql('UPDATE registro SET chiave = ? WHERE chiave = ?', n, k); if (id === undefined) return; const cambia = (l: string[]) => l.map((x) => (x === k ? n : x));
    for (const s of this.aperte(id)) { const l = JSON.parse(s.dentro) as [string[], string[]], io = s.da === id ? 0 : 1; l[io] = cambia(l[io]); this.p.sql('UPDATE sfida SET chi = ?, dentro = ? WHERE id = ?', io === 0 && s.chi.trim().toLowerCase() === k ? nome : s.chi, JSON.stringify(l), s.id); }
    const r = this.riga(id), m = JSON.parse(r.missioni) as Partial<Missioni>; if (m.oggi) { m.oggi.chi = cambia(m.oggi.chi); this.p.sql('UPDATE seconda SET missioni = ? WHERE id = ?', JSON.stringify(m), id); }
  }
  sciolta(id: number) { if (!this.fatta && !qualcosaAccesa()) return []; this.pronta(); const chi = this.aperte(id).map((s) => (s.da === id ? s.a : s.da)); for (const s of this.aperte(id)) this.annulla(s); for (const t of ['seconda', 'deposito', 'registro']) this.p.sql(`DELETE FROM ${t} WHERE id = ?`, id); return chi.flatMap((x) => this.p.nomi(x)); }
  /** la guerra non si è fatta: le poste tornano a tutti e due */
  private annulla(s: Sfida) { if (s.fase === 'accettata' && s.posta) for (const [id, altra] of [[s.da, s.a], [s.a, s.da]] as const) { if (!this.p.compagnia(id)) continue; this.riga(id); this.p.sql('UPDATE seconda SET tesoro = tesoro + ? WHERE id = ?', s.posta, id); this.scrive(id, null, 'posta_torna', { aurei: s.posta, testo: this.p.compagnia(altra)?.nome ?? '' }); } this.p.sql('DELETE FROM sfida WHERE id = ?', s.id); }
  /** sfide scadute, guerre senza risultato, registro vecchio */
  pulisci() {
    if (!this.fatta || this.pulendo) return; const ora = Date.now(); this.p.sql("DELETE FROM sfida WHERE fase = 'chiesta' AND quando <= ?", ora); for (const s of this.p.sql<Sfida>("SELECT * FROM sfida WHERE fase = 'accettata' AND quando <= ?", ora)) if (ora > s.quando + durataGuerra(s.modo, s.misura) * 1000 + TOLLERANZA_MS) this.mai(s);
    for (const [k, q] of this.rifiutate) if (q <= ora) this.rifiutate.delete(k); if (ora - this.pulito > GIORNO_MS) { this.pulito = ora; this.p.sql('DELETE FROM registro WHERE quando <= ?', ora - D.registroGiorni * GIORNO_MS); this.p.sql('DELETE FROM contato WHERE n <= ?', ora - D.registroGiorni * GIORNO_MS); }
  }
  private async guerra(chi: ChiCompagnia, c: Chiede, m: Membro, mia: Compagnia, posso: boolean): Promise<EsitoCompagnia> {
    if (c.azione === 'campo') {
      let r: EsitoCompagnia = no('compagnia.nessuna_guerra'); this.p.cambia(chi.regno, () => { const s = this.aperte(m.id).find((x) => x.fase === 'accettata'); if (!s?.zona) return r; /* docs/29, 132: combatte solo chi era già dei nostri quando la sfida è stata accettata */ if (m.dal > s.quando - G.attesaSecondi * 1000) return (r = no('compagnia.guerra_tardi')); const io = s.da === m.id ? 0 : 1, l = JSON.parse(s.dentro) as [string[], string[]]; if (!l[io].includes(m.chiave)) { if (l[io].length >= G.massimoPerParte) return (r = no('compagnia.campo_pieno')); l[io].push(m.chiave); this.p.sql('UPDATE sfida SET dentro = ? WHERE id = ?', JSON.stringify(l), s.id); }
        const nomi = [s.da, s.a].map((x) => { const q = this.p.compagnia(x)!; return { nome: q.nome, sigla: q.sigla, stendardo: JSON.parse(q.stendardo) as Stendardo }; }); return (r = { ok: true, dati: { zona: s.zona, squadra: io, modo: s.modo, misura: s.misura, inizio: secondi(s.quando), nomi } }); }); return r;
    }
    /** chi è collegato si chiede alle Presenze: intanto può essere stato cacciato o aver perso il permesso */ const ancora = () => { const x = this.p.membro(chi.nome); return x?.id === mia.id && puo2(this.gradi(this.riga(mia.id)), x.grado, 'guerre'); };
    if (!posso) return no('compagnia.non_puoi'); const M = MODI_GUERRA.find((x) => x.id === c.modo), posta = c.posta ?? 0;
    const puoCombattere = (id: number, io: boolean, posta: number): string | null => (!this.basta(id, G.livello) ? (io ? 'compagnia.guerra_livello' : 'compagnia.guerra_livello_loro') : this.aperte(id).some((s) => s.fase === 'accettata') ? (io ? 'compagnia.in_guerra' : 'compagnia.in_guerra_loro') : this.riga(id).tesoro < posta ? (io ? 'compagnia.tesoro_poco' : 'compagnia.tesoro_poco_loro') : null);
    const pochi = async (c: Compagnia, io: boolean) => ((await this.p.collegati(c.regno, this.p.nomi(c.id))).length < G.collegati ? no(io ? 'compagnia.guerra_pochi' : 'compagnia.guerra_pochi_loro', { n: G.collegati }) : null);
    if (c.azione === 'sfida') {
      if (!M || !M.misure.includes(c.misura ?? -1) || !(posta >= 0 && posta <= G.postaMassima)) return no('non_valida'); const [altra] = this.p.sql<Compagnia>('SELECT * FROM compagnia WHERE chiave = ?', chiaveCompagnia(c.nome ?? '')); if (!altra) return no('compagnia.non_esiste'); if (altra.id === m.id) return no('compagnia.te_stessa'); if (altra.regno !== mia.regno) return no('sociale.altro_regno');
      const poca = (await pochi(mia, true)) ?? (await pochi(altra, false)); if (poca) return poca;
      return this.p.cambia(chi.regno, (g) => {
        if (this.p.membro(chi.nome)?.id !== mia.id || !this.p.compagnia(altra.id)) return no('non_valida'); if (!ancora()) return no('compagnia.non_puoi'); const p = puoCombattere(mia.id, true, posta) ?? puoCombattere(altra.id, false, posta); if (p) return no(p, { n: G.livello }); if (this.aperte(mia.id).some((s) => s.da === mia.id)) return no('compagnia.sfida_gia'); if (this.aperte(mia.id).some((s) => s.da === altra.id)) return no('compagnia.sfida_loro'); if ((this.rifiutate.get(`${mia.id}/${altra.id}`) ?? 0) > Date.now()) return no('compagnia.sfida_rifiutata_ora');
        this.p.sql("INSERT INTO sfida (da, a, chi, modo, misura, posta, fase, quando) VALUES (?, ?, ?, ?, ?, ?, 'chiesta', ?)", mia.id, altra.id, chi.nome, M.id, c.misura!, posta, Date.now() + G.rispostaMinuti * 60_000); const loro = this.p.nomi(altra.id); for (const k of [...loro, ...this.p.nomi(mia.id)]) g.viste.add(k); g.detti.push({ a: loro, chiave: 'compagnia.detto.sfida', valori: { nome: mia.nome } }); return { ok: true, motivo: 'compagnia.sfida_mandata' };
      });
    }
    const trova = () => this.aperte(m.id).find((s) => s.id === c.id && s.fase === 'chiesta'), s0 = trova(); if (!s0) return no('compagnia.sfida_scaduta'); const altra = this.p.compagnia(s0.da === m.id ? s0.a : s0.da)!, tutti = (g: Giro) => { for (const k of [...this.p.nomi(s0.da), ...this.p.nomi(s0.a)]) g.viste.add(k); };
    if (c.azione === 'sfida_ritira') return this.p.cambia(chi.regno, (g) => { if (s0.da !== m.id) return no('non_valida'); this.p.sql('DELETE FROM sfida WHERE id = ?', s0.id); tutti(g); return { ok: true }; });
    if (s0.a !== m.id) return no('non_valida');
    if (c.azione === 'sfida_no') return this.p.cambia(chi.regno, (g) => { this.p.sql('DELETE FROM sfida WHERE id = ?', s0.id); this.rifiutate.set(`${s0.da}/${s0.a}`, Date.now() + G.rispostaMinuti * 60_000); tutti(g); g.detti.push({ a: this.p.nomi(s0.da), chiave: 'compagnia.detto.sfida_no', valori: { nome: mia.nome } }); return { ok: true }; });
    if (c.azione !== 'sfida_si') return no('non_valida'); const poca = (await pochi(mia, true)) ?? (await pochi(altra, false)); if (poca) return poca;
    return this.p.cambia(chi.regno, (g) => {
      const s = trova(); if (!s || this.p.membro(chi.nome)?.id !== mia.id) return no('compagnia.sfida_scaduta'); if (!ancora()) return no('compagnia.non_puoi'); const p = puoCombattere(mia.id, true, s.posta) ?? puoCombattere(altra.id, false, s.posta); if (p) return no(p, { n: G.livello }); const inizio = Date.now() + G.attesaSecondi * 1000;
      for (const x of [...this.aperte(s.da), ...this.aperte(s.a)]) if (x.id !== s.id) { this.p.sql('DELETE FROM sfida WHERE id = ?', x.id); for (const k of [...this.p.nomi(x.da), ...this.p.nomi(x.a)]) g.viste.add(k); }   // le altre sfide non servono più
      if (s.posta) for (const [id, nome] of [[s.da, mia.nome], [s.a, altra.nome]] as const) { this.p.sql('UPDATE seconda SET tesoro = tesoro - ? WHERE id = ?', s.posta, id); this.scrive(id, null, 'posta', { aurei: s.posta, testo: nome }); }
      // il nome della zona comincia col secondo in cui nasce, come le altre istanze: vecchio non si apre più
      const zona = `campo_compagnie/${secondi(Date.now())}${String(s.id % 100_000).padStart(5, '0')}`; this.p.sql("UPDATE sfida SET fase = 'accettata', quando = ?, zona = ? WHERE id = ?", inizio, zona, s.id); tutti(g); g.detti.push({ a: [...this.p.nomi(s.da), ...this.p.nomi(s.a)], chiave: 'compagnia.detto.guerra', valori: { minuti: Math.round(G.attesaSecondi / 60) } }); return { ok: true };
    });
  }
  /** Il campo racconta com'è finita. Una volta sola: ripetuto non paga due volte. */
  guerraFinita(zona: string, e: EsitoCampo): void {
    this.pronta(); const [s] = this.p.sql<Sfida>("SELECT * FROM sfida WHERE zona = ? AND fase = 'accettata'", zona), A = s && this.p.compagnia(s.da), B = s && this.p.compagnia(s.a); if (!s || !A || !B) return;
    this.p.cambia(A.regno, (g) => {
      if (!this.p.sql('SELECT 1 FROM sfida WHERE id = ?', s.id).length) return { ok: true };   // aspettata troppo: è già annullata
      if (e.annullata) this.annulla(s); else {
        const a = this.riga(A.id), b = this.riga(B.id), v = e.vince === 0 ? 1 : e.vince === 1 ? 0 : 0.5, [pa, pb] = dopoGuerra(a.punteggio, b.punteggio, v);
        for (const [io, id, p, altra] of [[0, A.id, pa, B], [1, B.id, pb, A]] as const) { const vinta = e.vince === io, pari = e.vince === null, premio = vinta ? s.posta * 2 : pari ? s.posta : 0; this.p.sql('UPDATE seconda SET punteggio = ?, vinte = vinte + ?, perse = perse + ?, pari = pari + ?, tesoro = tesoro + ? WHERE id = ?', p, +vinta, +(!vinta && !pari), +pari, premio, id); if (premio) this.scrive(id, null, pari ? 'posta_torna' : 'premio', { aurei: premio, testo: altra.nome }); }
        this.p.sql('DELETE FROM sfida WHERE id = ?', s.id); this.segna(s, A, B, e, [pa - a.punteggio, pb - b.punteggio]);
      }
      if (e.annullata) this.segna(s, A, B, e, [0, 0]); for (const [io, c, altra] of [[0, A, B], [1, B, A]] as const) { const l = this.p.nomi(c.id); for (const k of l) g.viste.add(k); g.detti.push({ a: l, chiave: 'compagnia.detto.guerra_' + (e.annullata ? 'annullata' : e.vince === null ? 'pari' : e.vince === io ? 'vinta' : 'persa'), valori: { nome: altra.nome, a: e.punti[io], b: e.punti[1 - io]! } }); } return { ok: true };
    });
  }
  /** Aspettata troppo: non si è fatta. Lo sanno tutte e due, come quando lo dice il campo */
  private mai(s: Sfida) { const [a, b] = [s.da, s.a].map((x) => this.p.compagnia(x)); if (!s.zona || !a || !b) return this.annulla(s); this.pulendo = true; try { this.guerraFinita(s.zona, { annullata: true, vince: null, punti: [0, 0], righe: [] }); } finally { this.pulendo = false; } }
  private segna(s: Sfida, A: Compagnia, B: Compagnia, e: EsitoCampo, d: [number, number]) {
    const vista = (io: 0 | 1): GuerraFatta => { const q = io ? A : B; return { quando: secondi(Date.now()), altra: q.nome, sigla: q.sigla, stendardo: JSON.parse(q.stendardo) as Stendardo, modo: s.modo, misura: s.misura, posta: s.posta, esito: e.annullata ? 'annullata' : e.vince === null ? 'pari' : e.vince === io ? 'vinta' : 'persa', punti: [e.punti[io], e.punti[io ? 0 : 1]], punteggio: d[io], migliori: e.righe.slice(0, 5).map((r) => ({ nome: r.nome, mio: r.squadra === io, battuti: r.battuti, cadute: r.cadute, punti: r.punti })) }; };
    this.p.sql('INSERT OR IGNORE INTO guerra (zona, da, a, dati_da, dati_a) VALUES (?, ?, ?, ?, ?)', s.zona, A.id, B.id, JSON.stringify(vista(0)), JSON.stringify(vista(1)));
  }
  private diario(id: number): DiarioGuerre {
    const guerre = this.p.sql<{ da: number; dati_da: string; dati_a: string }>('SELECT * FROM guerra WHERE da = ? OR a = ? ORDER BY n DESC LIMIT 20', id, id).map((r) => JSON.parse(r.da === id ? r.dati_da : r.dati_a) as GuerraFatta);
    const classifica = this.p.sql<Riga>('SELECT * FROM seconda WHERE vinte + perse + pari > 0 ORDER BY punteggio DESC, vinte DESC, id LIMIT 10').flatMap((r) => { const c = this.p.compagnia(r.id); return c ? [{ ...this.p.segno(c), nome: c.nome, punteggio: r.punteggio, vinte: r.vinte, ...(r.id === id && { mia: true }) }] : []; }); return { guerre, classifica };
  }
}
