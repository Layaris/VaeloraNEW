// Ordini d'acquisto e Casa delle Aste (docs/13.2): l'archivio. Sta dentro l'oggetto del Mercato, su SQLite, ma non sa niente di Cloudflare: si prova da solo.
//
// Chi tiene che cosa. Quello che esce da una borsa per un ordine, un'asta o un'offerta entra qui, e qui resta finché non torna a qualcuno. In ogni momento ogni pezzo e ogni Aureo sta in un posto solo:
//   asta    il pezzo in vendita, e gli Aurei di chi è primo
//   ordine  gli Aurei dei pezzi non ancora arrivati
//   cassa   quello che aspetta il suo padrone: vincite, guadagni, offerte superate. Lo ritira lui, anche settimane dopo
// Ogni cambio arriva come "pratica", con un numero che per la stessa persona cresce sempre: la stessa pratica due volte ha la stessa risposta e non rifà niente, una vecchia arrivata tardi non fa niente.
// Una riga sola per persona ricorda l'ultima, così non c'è niente da pulire. Le richieste a un oggetto vanno in fila: due che rilanciano insieme sono uno prima e uno dopo.
// Le scadenze si chiudono da sole appena qualcuno guarda; la sveglia serve solo ad avvisare chi non guarda, ed è una per tutte le aste dello stesso minuto.
import type { CassaPiazza, MiaPiazza, NovitaPiazza, Oggetto, PaginaAste, PaginaOrdini, RigaAsta, RigaOrdine, ValorePiazza } from '@vaelora/protocol';
import { asteAccese, conLivello, converti, convertiTesto, DATI, offertaMinima, ordinabile, ordiniAccesi, PREZZO_MASSIMO, voceCatalogo } from '@vaelora/shared';
import { puoComprare, quotaTassa } from '@vaelora/sim/src/bancarella/index.ts';
import { chiave } from './altrove.ts';
import { creaPosta } from './posta.ts';
import type { ChiPiazza, DettoPiazza, EsitoPratica, GuardaPiazza, Pratica, SalutoPiazza, VenditaFatta } from './ambiente.ts';

const { ordini: O, aste: A, tassa: T } = DATI.commercio, ORA_MS = 3_600_000, MINUTO_MS = 60_000, PER_PAGINA = 20;
/** misure tecniche: righe di storia per persona, scadenze chiuse in un giro, ogni quanto un ordine che si riempie a poco a poco lo ridice */ const STORIA = 30, INSIEME = 100, RIDICE_MS = 10 * MINUTO_MS;
const ORDINE_ASTE = { finisce: 'fino, n', nuove: 'n DESC', prezzo: 'MAX(offerta, partenza), n', prezzo_giu: 'MAX(offerta, partenza) DESC, n', livello: 'livello DESC, fino, n' } as const, ORDINE_ORDINI = { finisce: 'scade, n', nuove: 'n DESC', prezzo: 'prezzo, n', prezzo_giu: 'prezzo DESC, n', livello: 'livello DESC, prezzo DESC, n' } as const;

export interface OpzioniPiazza {
  sql<R>(testo: string, ...v: (string | number)[]): R[]; /** o tutto o niente */ insieme<R>(f: () => R): R; adesso(): number;
  /** svegliami a quest'ora (millisecondi) */ sveglia(quando: number): void; /** a cose fatte: chi deve saperlo */ racconta(l: DettoPiazza[]): void;
  /** nel registro delle vendite, che fa anche il prezzo medio */ vendita(v: VenditaFatta): void; medio(o: { id: string; piu: number }): number | null; /** quanti ne sono stati venduti negli stessi giorni */ venduti(o: { id: string; piu: number }): number;
}
type Asta = { n: number; chi: string; nome: string; conto: string; regno: string; mappa: string; oggetto: string; piu: number; cosa: string; partenza: number; subito: number; offerta: number; di: string; di_nome: string; di_conto: string; di_regno: string; offerte: number; fino: number };
type Ordine = { n: number; chi: string; nome: string; conto: string; regno: string; mappa: string; oggetto: string; da: number; prezzo: number; restano: number; tutti: number; scade: number };
type Giro = DettoPiazza[];
const no = (motivo: string, dati?: unknown): EsitoPratica => ({ ok: false, motivo, ...(dati !== undefined && { dati }) }), intero = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= PREZZO_MASSIMO;
/** un oggetto può aver cambiato nome mentre era qui (dati/conversioni.json) */ const leggi = (testo: string) => JSON.parse(convertiTesto(testo)) as Oggetto;
const nuovoUid = () => 'z-' + crypto.randomUUID();

export function creaPiazza(o: OpzioniPiazza) {
  const { sql } = o, posta = creaPosta(o); let pronto = false;
  /** le tabelle nascono la prima volta che serve: con tutto spento il database resta com'è oggi */
  function pronta() {
    if (pronto) return; pronto = true; const crea = (t: string) => sql('CREATE ' + t);
    crea("TABLE IF NOT EXISTS asta (n INTEGER PRIMARY KEY AUTOINCREMENT, chi TEXT NOT NULL, nome TEXT NOT NULL, conto TEXT NOT NULL, regno TEXT NOT NULL, mappa TEXT NOT NULL, oggetto TEXT NOT NULL, tipo TEXT NOT NULL, livello INTEGER NOT NULL, piu INTEGER NOT NULL, cosa TEXT NOT NULL, partenza INTEGER NOT NULL, subito INTEGER NOT NULL, offerta INTEGER NOT NULL DEFAULT 0, di TEXT NOT NULL DEFAULT '', di_nome TEXT NOT NULL DEFAULT '', di_conto TEXT NOT NULL DEFAULT '', di_regno TEXT NOT NULL DEFAULT '', offerte INTEGER NOT NULL DEFAULT 0, fino INTEGER NOT NULL)");
    crea('INDEX IF NOT EXISTS asta_fino ON asta (fino)'); crea('INDEX IF NOT EXISTS asta_chi ON asta (chi)'); crea('INDEX IF NOT EXISTS asta_oggetto ON asta (oggetto)');
    crea('TABLE IF NOT EXISTS offerente (chi TEXT NOT NULL, asta INTEGER NOT NULL, PRIMARY KEY (chi, asta)) WITHOUT ROWID'); crea('INDEX IF NOT EXISTS offerente_asta ON offerente (asta)');
    crea('TABLE IF NOT EXISTS ordine (n INTEGER PRIMARY KEY AUTOINCREMENT, chi TEXT NOT NULL, nome TEXT NOT NULL, conto TEXT NOT NULL, regno TEXT NOT NULL, mappa TEXT NOT NULL, oggetto TEXT NOT NULL, tipo TEXT NOT NULL, livello INTEGER NOT NULL, da INTEGER NOT NULL, prezzo INTEGER NOT NULL, restano INTEGER NOT NULL, tutti INTEGER NOT NULL, scade INTEGER NOT NULL)');
    crea('INDEX IF NOT EXISTS ordine_scade ON ordine (scade)'); crea('INDEX IF NOT EXISTS ordine_chi ON ordine (chi)'); crea('INDEX IF NOT EXISTS ordine_oggetto ON ordine (oggetto)');
    crea('TABLE IF NOT EXISTS cassa (chi TEXT NOT NULL, k TEXT NOT NULL, quanti INTEGER NOT NULL, cosa TEXT NOT NULL, PRIMARY KEY (chi, k)) WITHOUT ROWID');   // k: '' = Aurei, altrimenti il tipo di pila o l'uid del pezzo unico
    crea('TABLE IF NOT EXISTS novita (n INTEGER PRIMARY KEY AUTOINCREMENT, chi TEXT NOT NULL, quando INTEGER NOT NULL, che TEXT NOT NULL, di INTEGER NOT NULL, id TEXT NOT NULL, piu INTEGER NOT NULL, quanti INTEGER NOT NULL, aurei INTEGER NOT NULL, letta INTEGER NOT NULL DEFAULT 0)'); crea('INDEX IF NOT EXISTS novita_chi ON novita (chi)');
    crea('TABLE IF NOT EXISTS pratica (chi TEXT PRIMARY KEY, n INTEGER NOT NULL, id TEXT NOT NULL, esito TEXT NOT NULL) WITHOUT ROWID');
  }

  // ---- la cassa: quello che aspetta il suo padrone
  function aCassa(chi: string, aurei: number) { if (aurei > 0) sql("INSERT INTO cassa VALUES (?, '', ?, '') ON CONFLICT (chi, k) DO UPDATE SET quanti = quanti + excluded.quanti", chi, aurei); }
  function cosaACassa(chi: string, x: Oggetto) { const pila = voceCatalogo(x.id).impila > 1, { bloccato: _, ...y } = x; sql('INSERT INTO cassa VALUES (?, ?, ?, ?) ON CONFLICT (chi, k) DO UPDATE SET quanti = quanti + excluded.quanti', chi, pila ? `${x.id}/${x.livello}/${x.rarita}/${x.piu}` : x.uid, x.quanti, JSON.stringify(pila ? { ...y, quanti: 1 } : y)); }
  /** le pile grandi si leggono già divise come staranno in borsa */
  function cassa(chi: string): CassaPiazza & { chiavi: string[] } {
    const r: CassaPiazza & { chiavi: string[] } = { aurei: 0, cose: [], chiavi: [] };
    for (const c of sql<{ k: string; quanti: number; cosa: string }>('SELECT k, quanti, cosa FROM cassa WHERE chi = ? ORDER BY k', chi)) { if (!c.k) { r.aurei = c.quanti; continue; } const x = leggi(c.cosa), pila = voceCatalogo(x.id).impila; for (let q = c.quanti, i = 0; q > 0; q -= pila, i++) { r.cose.push({ ...x, quanti: Math.min(q, pila), ...(pila > 1 && { uid: `${c.k}#${i}` }) }); r.chiavi.push(c.k); } } return r;
  }

  // ---- quello che è successo
  function dici(g: Giro, chi: string, regno: string, che: NovitaPiazza['che'], di: number, x: { id: string; piu: number; quanti: number }, aurei: number) {
    if (che === 'ordine') { const [r] = sql<{ n: number }>("SELECT n FROM novita WHERE chi = ? AND che = 'ordine' AND di = ? AND quando > ? ORDER BY n DESC LIMIT 1", chi, di, o.adesso() - RIDICE_MS); if (r) { sql('UPDATE novita SET quanti = quanti + ?, aurei = aurei + ?, letta = 0 WHERE n = ?', x.quanti, aurei, r.n); return; } }   // venti persone che vendono un pezzo l'una: una riga, un avviso
    const [r] = sql<{ n: number }>('INSERT INTO novita (chi, quando, che, di, id, piu, quanti, aurei) VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING n', chi, Math.floor(o.adesso()), che, di, x.id, x.piu, x.quanti, aurei); g.push({ a: chi, regno, n: r!.n, che, id: x.id, piu: x.piu, quanti: x.quanti, aurei });
    sql('DELETE FROM novita WHERE chi = ? AND n <= (SELECT n FROM novita WHERE chi = ? ORDER BY n DESC LIMIT 1 OFFSET ?)', chi, chi, STORIA);
  }
  const registra = (zona: 'asta' | 'ordine', quando: number, da: string, a: string, x: Oggetto, prezzo: number, tassa: number) => o.vendita({ id: crypto.randomUUID(), quando: Math.floor(quando), zona, da, a, uid: x.uid, oggetto: x.id, piu: x.piu, quanti: x.quanti, prezzo, tassa, commissione: 0 });
  const viaAsta = (n: number) => { sql('DELETE FROM asta WHERE n = ?', n); sql('DELETE FROM offerente WHERE asta = ?', n); };
  /** il pezzo è venduto a `prezzo`: chi vende ha i suoi Aurei in cassa. Il pezzo lo mette chi chiama */
  function venduta(g: Giro, a: Asta, compra: string, prezzo: number, quando: number): Oggetto { const x = leggi(a.cosa), tassa = Math.ceil(prezzo * quotaTassa(a.mappa, quando / 1000)); viaAsta(a.n); aCassa(a.chi, prezzo - tassa); registra('asta', quando, a.nome, compra, x, prezzo, tassa); dici(g, a.chi, a.regno, 'venduta', a.n, x, prezzo - tassa); return x; }
  /** aste e ordini finiti: ognuno ha quello che gli spetta, che ci sia o no */
  function scadute(g: Giro): number {
    const ora = o.adesso(), aste = sql<Asta>('SELECT * FROM asta WHERE fino <= ? ORDER BY fino, n LIMIT ?', ora, INSIEME), ordini = sql<Ordine>('SELECT * FROM ordine WHERE scade <= ? ORDER BY scade, n LIMIT ?', ora, INSIEME);
    for (const a of aste) { if (a.di) { const x = venduta(g, a, a.di_nome, a.offerta, a.fino); cosaACassa(a.di, x); dici(g, a.di, a.di_regno, 'vinta', a.n, x, a.offerta); } else { const x = leggi(a.cosa); viaAsta(a.n); cosaACassa(a.chi, x); dici(g, a.chi, a.regno, 'invenduta', a.n, x, 0); } }
    for (const q of ordini) { sql('DELETE FROM ordine WHERE n = ?', q.n); aCassa(q.chi, q.restano * q.prezzo); dici(g, q.chi, q.regno, 'ordine_scaduto', q.n, { id: q.oggetto, piu: 0, quanti: q.restano }, q.restano * q.prezzo); } return aste.length + ordini.length;
  }
  /** la prossima scadenza, arrotondata al minuto dopo: mille aste che finiscono insieme sono un risveglio solo */
  function punta() { const [r] = sql<{ a: number | null; b: number | null }>('SELECT (SELECT MIN(fino) FROM asta) AS a, (SELECT MIN(scade) FROM ordine) AS b'), t = Math.min(r!.a ?? Infinity, r!.b ?? Infinity); if (Number.isFinite(t)) o.sveglia(Math.ceil(Math.max(t, o.adesso() + 1) / MINUTO_MS) * MINUTO_MS); }
  function chiudiScadute(/** glielo sta già dicendo chi chiama */ tranne = '') { const g: Giro = [], ora = o.adesso(); if (!sql('SELECT 1 FROM asta WHERE fino <= ? UNION ALL SELECT 1 FROM ordine WHERE scade <= ? LIMIT 1', ora, ora).length) return; o.insieme(() => { while (scadute(g) >= INSIEME); }); const l = g.filter((x) => x.a !== tranne); if (l.length) o.racconta(l); }

  // ---- le pratiche
  /** si può trattare con questa persona? due regni solo a Porto Franco; mai con sé stessi, nemmeno con un altro personaggio dello stesso conto */
  const perche = (c: ChiPiazza, x: { chi: string; conto: string; regno: string; mappa: string }) => (x.chi === chiave(c.nome) ? 'aste.tua' : x.conto === c.conto ? 'aste.tuo_conto' : !puoComprare(x, c.regno, c.qui) ? 'scambio.altro_regno' : null);
  function fai(c: ChiPiazza, q: Pratica, g: Giro): EsitoPratica {
    const io = chiave(c.nome), ora = o.adesso(), r = q.fa, dati = q.aurei ?? 0;
    switch (r.azione) {
      case 'metti': {
        const x = q.oggetto; if (!asteAccese() || !x) return no('non_valida'); if (!intero(r.partenza) || (r.subito !== undefined && (!intero(r.subito) || r.subito <= r.partenza))) return no(r.subito ? 'aste.subito_basso' : 'bancarella.prezzo_no');
        if (sql<{ n: number }>('SELECT COUNT(*) AS n FROM asta WHERE chi = ? AND fino > ?', io, ora)[0]!.n >= A.aTesta) return no('aste.troppe', { n: A.aTesta }); const v = voceCatalogo(x.id), { bloccato: _, ...y } = x;
        const [a] = sql<{ n: number }>('INSERT INTO asta (chi, nome, conto, regno, mappa, oggetto, tipo, livello, piu, cosa, partenza, subito, fino) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING n', io, c.nome, c.conto, c.regno, c.qui, x.id, v.categoria, v.livello, x.piu, JSON.stringify(y), r.partenza, r.subito ?? 0, Math.floor(ora) + A.ore * ORA_MS); return { ok: true, dati: { n: a!.n } };
      }
      case 'offri': {
        const [a] = sql<Asta>('SELECT * FROM asta WHERE n = ? AND fino > ?', r.n, ora); if (!a) return no('aste.finita'); const p = perche(c, a); if (p) return no(p); const mia = a.di === io; if (!mia && a.di_conto === c.conto) return no('aste.tuo_conto');
        const paga = a.subito ? Math.min(dati, a.subito) : dati, minima = offertaMinima(a.offerta, a.partenza), compra = !!a.subito && paga >= a.subito; if (mia && !compra) return no('aste.gia_primo'); if (!intero(paga) || (!compra && paga < minima)) return no('aste.poco', { n: minima });
        if (a.di && !mia) { aCassa(a.di, a.offerta); dici(g, a.di, a.di_regno, 'superato', a.n, leggi(a.cosa), a.offerta); }
        if (compra) { const x = venduta(g, a, c.nome, paga, ora); return { ok: true, oggetti: [x], aurei: dati - paga + (mia ? a.offerta : 0) /* era già primo: la sua offerta torna con il resto */, dati: { comprata: true, id: x.id, piu: x.piu, quanti: x.quanti, aurei: paga } }; }
        const fino = a.fino - ora <= A.ultimiSecondi * 1000 ? Math.max(a.fino, Math.floor(ora) + A.allungaSecondi * 1000) : a.fino; sql('UPDATE asta SET offerta = ?, di = ?, di_nome = ?, di_conto = ?, di_regno = ?, offerte = offerte + 1, fino = ? WHERE n = ?', paga, io, c.nome, c.conto, c.regno, fino, a.n); sql('INSERT OR IGNORE INTO offerente VALUES (?, ?)', io, a.n);
        return { ok: true, dati: { aurei: paga, ...(fino !== a.fino && { allungata: Math.round((fino - ora) / 1000) }) } };
      }
      case 'lascia': { const [a] = sql<Asta>('SELECT * FROM asta WHERE n = ? AND fino > ? AND chi = ?', r.n, ora, io); if (!a) return no('aste.finita'); if (a.di) return no('aste.ha_offerte'); viaAsta(a.n); return { ok: true, oggetti: [leggi(a.cosa)] }; }
      case 'ordina': {
        if (!ordiniAccesi() || !ordinabile(r.cosa) || !intero(r.prezzo) || !intero(r.quanti) || r.prezzo * r.quanti > PREZZO_MASSIMO || dati !== r.prezzo * r.quanti) return no('non_valida'); if (sql<{ n: number }>('SELECT COUNT(*) AS n FROM ordine WHERE chi = ? AND scade > ?', io, ora)[0]!.n >= O.aTesta) return no('aste.troppi_ordini', { n: O.aTesta }); const v = voceCatalogo(r.cosa);
        const [x] = sql<{ n: number }>('INSERT INTO ordine (chi, nome, conto, regno, mappa, oggetto, tipo, livello, da, prezzo, restano, tutti, scade) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING n', io, c.nome, c.conto, c.regno, c.qui, r.cosa, v.categoria, v.livello, conLivello(r.cosa) ? r.da ?? 1 : 1, r.prezzo, r.quanti, r.quanti, Math.floor(ora) + O.ore * ORA_MS); return { ok: true, dati: { n: x!.n } };
      }
      case 'vendi': {
        const x = q.oggetto; if (!x) return no('non_valida'); const [a] = sql<Ordine>('SELECT * FROM ordine WHERE n = ? AND scade > ?', r.n, ora); if (!a) return no('aste.ordine_finito'); const p = perche(c, a); if (p) return no(p === 'aste.tua' ? 'aste.tuo_ordine' : p); if (a.prezzo !== r.prezzo) return no('bancarella.prezzo_cambiato'); if (x.id !== a.oggetto || (conLivello(x.id) && x.livello < a.da)) return no('aste.non_questo');
        const n = Math.min(x.quanti, a.restano), lordo = n * a.prezzo, tassa = Math.ceil(lordo * quotaTassa(a.mappa, ora / 1000)), dato: Oggetto = { ...x, quanti: n, uid: n === x.quanti ? x.uid : nuovoUid() }; if (n === a.restano) sql('DELETE FROM ordine WHERE n = ?', a.n); else sql('UPDATE ordine SET restano = restano - ? WHERE n = ?', n, a.n);
        cosaACassa(a.chi, dato); registra('ordine', ora, c.nome, a.nome, dato, lordo, tassa); if (n === a.restano) dici(g, a.chi, a.regno, 'ordine_finito', a.n, { id: a.oggetto, piu: 0, quanti: a.tutti }, a.tutti * a.prezzo); else dici(g, a.chi, a.regno, 'ordine', a.n, { id: a.oggetto, piu: 0, quanti: n }, lordo);
        return { ok: true, aurei: lordo - tassa, ...(n < x.quanti && { oggetti: [{ ...x, quanti: x.quanti - n }] }), dati: { id: x.id, piu: x.piu, quanti: n, aurei: lordo - tassa } };
      }
      case 'scrivi': case 'prendi': case 'butta': return no('non_valida');   // sono le lettere: le fa posta.ts
      case 'annulla': { const [a] = sql<Ordine>('DELETE FROM ordine WHERE n = ? AND chi = ? AND scade > ? RETURNING *', r.n, io, ora); return a ? { ok: true, aurei: a.restano * a.prezzo, dati: { aurei: a.restano * a.prezzo } } : no('aste.ordine_finito'); }
      case 'ritira': {
        const aurei = sql<{ quanti: number }>("DELETE FROM cassa WHERE chi = ? AND k = '' RETURNING quanti", io)[0]?.quanti ?? 0, oggetti: Oggetto[] = [];
        for (const p of r.prendi) { const [x] = sql<{ quanti: number; cosa: string }>('SELECT quanti, cosa FROM cassa WHERE chi = ? AND k = ?', io, p.k); if (!p.k || !x || !intero(p.quanti)) continue; const y = leggi(x.cosa), pila = voceCatalogo(y.id).impila, n = Math.min(p.quanti, x.quanti, pila); if (n === x.quanti) sql('DELETE FROM cassa WHERE chi = ? AND k = ?', io, p.k); else sql('UPDATE cassa SET quanti = quanti - ? WHERE chi = ? AND k = ?', n, io, p.k); oggetti.push({ ...y, quanti: n, ...(pila > 1 && { uid: nuovoUid() }) }); }
        const restano = cassa(io).cose.length; return aurei || oggetti.length ? { ok: true, aurei, oggetti, dati: { aurei, cose: oggetti.length, restano } } : no('aste.niente_da_ritirare');
      }
    }
  }

  // ---- guardare
  const visibile = ['(regno = ? OR (mappa = ? AND ? = ?))', (c: ChiPiazza) => [c.regno, T.oraMercante.mappa, c.qui, T.oraMercante.mappa]] as const;
  function filtri(c: ChiPiazza, q: GuardaPiazza, fine: string, prezzo: string) {
    const dove = [`${fine} > ?`, visibile[0]], v: (string | number)[] = [o.adesso(), ...visibile[1](c)], se = (che: string, ...x: (string | number | undefined)[]) => { if (x.some((y) => y === undefined)) return; dove.push(che); v.push(...(x as (string | number)[])); };
    if (q.id) se(q.id.length ? `oggetto IN (${q.id.map(() => '?').join(', ')})` : '0', ...q.id); se('tipo = ?', q.tipo); se('livello >= ?', q.livelloMin); se('livello <= ?', q.livelloMax); se(`${prezzo} >= ?`, q.prezzoMin); se(`${prezzo} <= ?`, q.prezzoMax); return { dove, v, se };
  }
  function medi() { const m = new Map<string, number | null>(); return (id: string, piu: number) => { const k = `${id}+${piu}`; if (!m.has(k)) m.set(k, o.medio({ id, piu })); const n = m.get(k); return n ? { medio: n } : {}; }; }
  const rigaAsta = (io: string, medio: ReturnType<typeof medi>, mie?: Set<number>) => (a: Asta): RigaAsta => ({ n: a.n, oggetto: leggi(a.cosa), di: a.nome, offerta: a.offerta, minima: a.subito ? Math.min(a.subito, offertaMinima(a.offerta, a.partenza)) : offertaMinima(a.offerta, a.partenza), ...(a.subito && { subito: a.subito }), offerte: a.offerte, resta: Math.max(0, Math.ceil((a.fino - o.adesso()) / 1000)), ...(a.chi === io ? { io: 'mia' as const } : a.di === io ? { io: 'primo' as const } : mie?.has(a.n) ? { io: 'superato' as const } : {}), ...medio(a.oggetto, a.piu) });
  const rigaOrdine = (io: string, medio: ReturnType<typeof medi>) => (a: Ordine): RigaOrdine => ({ n: a.n, cosa: a.oggetto, ...(a.da > 1 && { da: a.da }), di: a.nome, prezzo: a.prezzo, restano: a.restano, tutti: a.tutti, resta: Math.max(0, Math.ceil((a.scade - o.adesso()) / 1000)), ...(a.chi === io && { mio: true }), ...medio(a.oggetto, 0) });
  const miaCassa = (io: string): CassaPiazza => { const { chiavi: _, ...c } = cassa(io); return c; };
  function guarda(c: ChiPiazza, q: GuardaPiazza): PaginaAste | PaginaOrdini | MiaPiazza | ValorePiazza {
    pronta(); chiudiScadute(); const io = chiave(c.nome), ora = o.adesso(), pagina = q.pagina ?? 0, medio = medi();
    if (q.azione === 'valore') {
      const id = q.cosa ?? '', piu = q.piu ?? 0, [b] = sql<{ m: number | null }>('SELECT MIN(m.unita) AS m FROM merce m JOIN banco b ON b.chiave = m.chiave WHERE m.oggetto = ? AND m.piu = ? AND b.fino > ? AND b.regno = ?', id, piu, ora, c.regno), [p] = sql<{ m: number | null }>(`SELECT MAX(prezzo) AS m FROM ordine WHERE oggetto = ? AND scade > ? AND ${visibile[0]}`, id, ora, ...visibile[1](c));
      return { ...medio(id, piu), venduti: o.venduti({ id, piu }), ...(b?.m && { banco: b.m }), ...(p?.m && !piu && { ordine: p.m }) };
    }
    if (q.azione === 'mie') {
      const novita = sql<{ quando: number; che: NovitaPiazza['che']; id: string; piu: number; quanti: number; aurei: number; letta: number }>('SELECT * FROM novita WHERE chi = ? ORDER BY quando DESC, n DESC LIMIT ?', io, STORIA); if (novita.some((x) => !x.letta)) sql('UPDATE novita SET letta = 1 WHERE chi = ? AND letta = 0', io);
      const offerte = sql<Asta>('SELECT a.* FROM offerente f JOIN asta a ON a.n = f.asta WHERE f.chi = ? ORDER BY a.fino', io), viste = new Set(offerte.map((a) => a.n));
      return { aste: sql<Asta>('SELECT * FROM asta WHERE chi = ? ORDER BY fino', io).map(rigaAsta(io, medio)), offerte: offerte.map(rigaAsta(io, medio, viste)), ordini: sql<Ordine>('SELECT * FROM ordine WHERE chi = ? ORDER BY scade', io).map(rigaOrdine(io, medio)), cassa: miaCassa(io), novita: novita.map((x) => ({ che: x.che, id: converti(x.id), piu: x.piu, quanti: x.quanti, aurei: x.aurei, fa: Math.max(0, Math.round((ora - x.quando) / 1000)), ...(!x.letta && { nuova: true }) })) };
    }
    if (q.azione === 'ordini') { const f = filtri(c, q, 'scade', 'prezzo'), r = sql<Ordine>(`SELECT * FROM ordine WHERE ${f.dove.join(' AND ')} ORDER BY ${ORDINE_ORDINI[q.ordine ?? 'prezzo_giu']} LIMIT ? OFFSET ?`, ...f.v, PER_PAGINA + 1, pagina * PER_PAGINA); return { righe: r.slice(0, PER_PAGINA).map(rigaOrdine(io, medio)), pagina, altre: r.length > PER_PAGINA, cassa: miaCassa(io) }; }
    const f = filtri(c, q, 'fino', 'MAX(offerta, partenza)'); f.se('piu >= ?', q.piuMin); for (const i of q.incisioni ?? []) f.se("EXISTS (SELECT 1 FROM json_each(cosa, '$.incisioni') j WHERE json_extract(j.value, '$.tipo') = ? AND json_extract(j.value, '$.valore') >= ?)", i.tipo, i.valore);
    const r = sql<Asta>(`SELECT * FROM asta WHERE ${f.dove.join(' AND ')} ORDER BY ${ORDINE_ASTE[q.ordine ?? 'finisce']} LIMIT ? OFFSET ?`, ...f.v, PER_PAGINA + 1, pagina * PER_PAGINA), mie = new Set(sql<{ asta: number }>('SELECT asta FROM offerente WHERE chi = ?', io).map((x) => x.asta)); return { righe: r.slice(0, PER_PAGINA).map(rigaAsta(io, medio, mie)), pagina, altre: r.length > PER_PAGINA, cassa: miaCassa(io) };
  }

  /** le tabelle ci sono già? Con ordini e aste spenti non si creano per una domanda */ const nata = () => pronto || sql("SELECT 1 FROM sqlite_master WHERE name = 'asta'").length > 0;
  return {
    guarda,
    /** annulla: non si sa com'è andata la prima volta, quindi o è già fatta (e vale quella risposta) o non si fa più */
    pratica(c: ChiPiazza, q: Pratica, annulla: boolean): EsitoPratica {
      pronta(); chiudiScadute(); const io = chiave(c.nome), [gia] = sql<{ n: number; id: string; esito: string }>('SELECT n, id, esito FROM pratica WHERE chi = ?', io); if (gia?.id === q.id) return JSON.parse(convertiTesto(gia.esito)) as EsitoPratica; if (gia && gia.n >= q.n) return no('riprova');
      const g: Giro = [], r = o.insieme(() => { const e = annulla ? no('aste.annullata') : posta.fai(c, q, g) ?? fai(c, q, g); sql('INSERT OR REPLACE INTO pratica VALUES (?, ?, ?, ?)', io, q.n, q.id, JSON.stringify(e)); return e; }); if (g.length) o.racconta(g); if (r.ok && (q.fa.azione === 'metti' || q.fa.azione === 'ordina')) punta(); return r;
    },
    /** quello che aspetta, con le chiavi per chiederlo */ cassa(nome: string) { pronta(); chiudiScadute(); return cassa(chiave(nome)); },
    /** è appena entrato nel mondo: che cosa è successo mentre non c'era */
    saluta(nome: string): SalutoPiazza { pronta(); const io = chiave(nome); chiudiScadute(io); const l = sql<{ che: NovitaPiazza['che']; id: string; piu: number; quanti: number; aurei: number }>('SELECT che, id, piu, quanti, aurei FROM novita WHERE chi = ? AND letta = 0 ORDER BY n', io); if (l.length) sql('UPDATE novita SET letta = 1 WHERE chi = ? AND letta = 0', io); const c = cassa(io); return { novita: l.map((x) => ({ ...x, id: converti(x.id) })), aurei: c.aurei, cose: c.cose.length, lettere: posta.nuove(nome) }; }, lettere: (nome: string) => posta.leggi(nome),
    /** queste gliele hanno dette */ dette(l: number[]) { for (const n of l) sql('UPDATE novita SET letta = 1 WHERE n = ?', n); },
    /** la sveglia: chiude quello che è finito, poi punta la prossima */ svegliata() { if (!asteAccese() && !ordiniAccesi() && !nata()) return; pronta(); chiudiScadute(); punta(); },
    /** ha ancora qualcosa qui? Finché è così il suo nome non può passare a un altro */
    impegni(nome: string) { if (posta.impegni(nome)) return true; if (!nata()) return false; pronta(); chiudiScadute(); const io = chiave(nome); return sql('SELECT 1 FROM cassa WHERE chi = ? UNION ALL SELECT 1 FROM asta WHERE chi = ? OR di = ? UNION ALL SELECT 1 FROM ordine WHERE chi = ? LIMIT 1', io, io, io, io).length > 0; },
    /** il personaggio non c'è più (e non aveva impegni): chi prenderà il suo nome non legge i suoi avvisi */ dimentica(nome: string) { posta.dimentica(nome); if (!nata()) return; pronta(); for (const t of ['novita', 'offerente', 'pratica']) sql(`DELETE FROM ${t} WHERE chi = ?`, chiave(nome)); },
    /** il personaggio ha cambiato nome: le sue cose lo seguono. Da chiamare con il personaggio fuori dal mondo e senza pratiche aperte */
    rinomina(prima: string, dopo: string) {
      if (chiave(prima) !== chiave(dopo)) posta.rinomina(prima, dopo); if (!nata()) return; pronta(); const a = chiave(prima), b = chiave(dopo); if (a === b) return; o.insieme(() => { sql('UPDATE asta SET chi = ?, nome = ? WHERE chi = ?', b, dopo, a); sql('UPDATE asta SET di = ?, di_nome = ? WHERE di = ?', b, dopo, a); sql('UPDATE ordine SET chi = ?, nome = ? WHERE chi = ?', b, dopo, a); sql('UPDATE novita SET chi = ? WHERE chi = ?', b, a);
        // sotto il nome nuovo può esserci già qualcosa: si unisce. Ripeterlo non raddoppia: sotto il vecchio non resta niente
        sql('INSERT OR IGNORE INTO offerente SELECT ?, asta FROM offerente WHERE chi = ?', b, a); sql('INSERT INTO cassa SELECT ?, k, quanti, cosa FROM cassa WHERE chi = ? ON CONFLICT (chi, k) DO UPDATE SET quanti = quanti + excluded.quanti', b, a); for (const t of ['offerente', 'cassa']) sql(`DELETE FROM ${t} WHERE chi = ?`, a); sql('DELETE FROM pratica WHERE chi = ?', a); });
    },
  };
}
export type Piazza = ReturnType<typeof creaPiazza>;
