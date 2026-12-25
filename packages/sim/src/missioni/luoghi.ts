// LE MISSIONI NEL MONDO (docs/35.5): le cose da raccogliere e le persone da raggiungere, i mostri che la mappa non ha ancora, il carro da scortare, l'ombra del maestro.
// Tutto c'è solo quando è vicino chi ha la missione, e lo vede solo lui: per gli altri la piazza resta com'è. I punti stanno nella mappa (MappaSim.luoghi).
import { type Apparizione, apparizioniDi, COSE, INCARICHI, type MissioneStoria, MOSTRI, mostriDi, NUMERI_MISSIONI, STORIA, TIPI_MOSTRO, type PassoStoria, puntiDi, type Punto } from '@vaelora/shared';
import type { StatoMissione } from '@vaelora/protocol';
import type { Entita, IdEntita, Mondo } from '../nucleo.ts';
import { VICINO_AL_PNG } from '../oggetti/privato.ts';
import { dist, puntoLibero, sicura } from '../mostri/comune.ts';
import { mente } from '../mostri/index.ts';

/** un passo da fare adesso */ export interface Aperto { e: Entita; q: MissioneStoria; s: StatoMissione; k: number; p: PassoStoria }
export interface Agganci { /** i passi che si possono fare adesso */ aperti(e: Entita): Aperto[]; avanza(a: Aperto, quanti?: number): void; /** torna a zero */ azzera(a: Aperto, k: number): void }
const C = NUMERI_MISSIONI.carro, O = NUMERI_MISSIONI.ombra;
/** ogni quanti passi si guarda chi c'è; metri da cui si vede una cosa; oltre tanti giocatori insieme la vedono tutti */ const GUARDA = 10, VISTA = 140, FOLLA = 60;
/** una gallina: metri a cui si spaventa, m/s */ const FUGA = { vede: 4.5, corre: 3.4, passeggia: 0.7 };
/** metri e secondi di chi compare solo per la missione */ const COMPARE = { metri: 110, resta: 20, ricompare: 60, attorno: 80 };
/** i mostri che tornano di rado: per una missione non si aspettano ore, ma quelli venuti apposta non lasciano niente */ const RARO = (id: string) => ['elite', 'capo'].includes(MOSTRI.get(id)?.tipo ?? '');
const CERCATI = new Set([...STORIA, ...INCARICHI].flatMap((q) => q.passi.filter((p) => p.fai === 'uccidi' && mostriDi(p).every(RARO)).flatMap(mostriDi)));
const DA_RACCOGLIERE = new Set(['raccogli', 'segui', 'ombra']);
interface Cosa { e: Entita; punto: Punto; chi: IdEntita[]; tx: number; tz: number; giraA: number }
interface Carro { e: Entita; di: Aperto; via: readonly Punto[]; k: number; lunga: number; fatta: number; agguati: number; nemici: Entita[]; soloDa: number; fineA: number }

export function creaLuoghi(m: Mondo, a: Agganci) {
  const cose = new Map<string, Cosa>(), perId = new Map<IdEntita, string>(), carri = new Map<IdEntita, Carro>(), ombre = new Map<IdEntita, { x: Entita; di: Aperto }>(); const finita = (id: IdEntita) => { ombre.delete(id); const e = m.giocatori.get(id); if (e) e.sfida = undefined; };
  const diRiserva = m.mappa.branchi.filter((b) => CERCATI.has(b.mostro)).map((b): Apparizione => ({ mostro: b.mostro, x: b.x, z: b.z, raggio: Math.min(b.raggio, 8), quanti: 1, ricompare: COMPARE.ricompare }));
  const comparse = [...apparizioniDi(m.mappa), ...diRiserva].map((c) => ({ c, posti: Array.from({ length: c.quanti }, () => ({ e: null as Entita | null, quando: 0 })), finoA: 0, /** da quando ha di nuovo il suo bottino: un capo ce l'ha ogni volta che tornerebbe da solo; quello richiamato prima, per una missione, no */ pienoA: diRiserva.includes(c) ? Infinity : 0 }));
  const uguali = (p: IdEntita[], q: IdEntita[] | undefined) => !!q && p.length === q.length && p.every((x, i) => x === q[i]);
  const presi = (o: Aperto) => o.s.passi[o.k]!.presi ?? [];

  // ---------------------------------------------------------------- cose per terra
  function guarda(tutti: Aperto[]) {
    const servono = new Map<string, { cosa: string; punto: Punto; chi: IdEntita[] }>();
    const metti = (o: Pick<Aperto, 'e' | 'p'>, i: number, punto: Punto) => { if ((punto.x - o.e.x) ** 2 + (punto.z - o.e.z) ** 2 > VISTA * VISTA) return; const k = `${o.p.luogo}|${o.p.cosa}|${i}`, v = servono.get(k); if (v) v.chi.push(o.e.id); else servono.set(k, { cosa: o.p.cosa, punto, chi: [o.e.id] }); };
    for (const o of tutti) if (DA_RACCOGLIERE.has(o.p.fai) && !ombre.has(o.e.id)) puntiDi(m.mappa, o.p).forEach((punto, i) => { if (o.p.fai === 'segui' ? i === o.s.passi[o.k]!.fatti : !presi(o).includes(i)) metti(o, i, punto); });
    // una persona o una porta non sparisce appena si è usata: resta finché la missione è aperta
    for (const e of m.giocatori.values()) for (const s of e.g!.stato.missioni ?? []) s.passi.forEach((v, k) => { const p = missione(s.id)?.passi[k]; if (p && COSE[p.cosa]?.resta && v.presi) for (const i of v.presi) { const punto = puntiDi(m.mappa, p)[i]; if (punto) metti({ e, p }, i, punto); } });
    for (const [k, v] of cose) if (!servono.has(k)) { cose.delete(k); perId.delete(v.e.id); m.togli(v.e.id, 'uscito'); }
    for (const [k, v] of servono) {
      let c = cose.get(k);
      if (!c) { const e = m.aggiungi({ tipo: 'png', modello: v.cosa, nome: 'png.' + v.cosa, livello: 0, x: v.punto.x, z: v.punto.z, dir: 0, visibileA: v.chi }); cose.set(k, (c = { e, punto: v.punto, chi: v.chi, tx: v.punto.x, tz: v.punto.z, giraA: 0 })); perId.set(e.id, k); }
      c.chi = v.chi; const vede = v.chi.length > FOLLA ? undefined : v.chi; if (vede ? !uguali(vede, c.e.visibileA) : c.e.visibileA) c.e.visibileA = vede;
    }
  }
  let missione: (id: string) => MissioneStoria | undefined = () => undefined;
  function interagisci(e: Entita, id: IdEntita): boolean {
    const chiave = perId.get(id), c = chiave && cose.get(chiave); if (!chiave || !c) return false; const [luogo, cosa, n] = chiave.split('|') as [string, string, string], i = Number(n);
    if (e.morto || dist(e, c.e) > VICINO_AL_PNG) return true;
    const o = a.aperti(e).find((x) => DA_RACCOGLIERE.has(x.p.fai) && x.p.luogo === luogo && x.p.cosa === cosa && (x.p.fai === 'segui' ? x.s.passi[x.k]!.fatti === i : !presi(x).includes(i))); if (!o) return true;
    if (o.p.fai === 'ombra') { sfida(o, c.punto); return true; }
    const v = o.s.passi[o.k]!; (v.presi ??= []).push(i); if (COSE[cosa]?.torna && v.presi.length >= puntiDi(m.mappa, o.p).length) v.presi = [i]; a.avanza(o);
    if (!COSE[cosa]?.resta) { c.chi = c.chi.filter((x) => x !== e.id); if (c.chi.length) c.e.visibileA = c.chi; else { cose.delete(chiave); perId.delete(id); m.togli(id, 'raccolto'); } }
    return true;
  }
  /** scappa da chi si avvicina, ma non lascia mai il suo cortile: si prende sempre */
  function gira(c: Cosa, raggio: number, dt: number) {
    const { e, punto } = c; let g: Entita | undefined, d0 = FUGA.vede; for (const id of c.chi) { const x = m.giocatori.get(id); if (x && !x.morto && dist(x, e) < d0) { d0 = dist(x, e); g = x; } }
    if (g) { const r = Math.atan2(e.x - g.x, e.z - g.z); c.tx = e.x + Math.sin(r) * 3; c.tz = e.z + Math.cos(r) * 3; c.giraA = m.ora + 1; } else if (m.ora >= c.giraA) { const r = m.caso.tra(-Math.PI, Math.PI), l = m.caso.tra(1, raggio * 0.6); c.tx = punto.x + Math.sin(r) * l; c.tz = punto.z + Math.cos(r) * l; c.giraA = m.ora + m.caso.tra(3, 7); }
    const fuori = Math.hypot(c.tx - punto.x, c.tz - punto.z); if (fuori > raggio) { c.tx = punto.x + ((c.tx - punto.x) / fuori) * raggio; c.tz = punto.z + ((c.tz - punto.z) / fuori) * raggio; }
    const dx = c.tx - e.x, dz = c.tz - e.z, d = Math.hypot(dx, dz); if (d < 0.15) { e.azione = 'fermo'; return; } const v = Math.min(d, (g ? FUGA.corre : FUGA.passeggia) * dt); e.dir = Math.atan2(dx, dz); e.azione = g ? 'corre' : 'cammina'; m.s.combattimento.sposta(e, (dx / d) * v, (dz / d) * v);
  }

  // ---------------------------------------------------------------- mostri che la mappa non ha ancora
  function compaiono(tutti: Aperto[]) {
    for (const x of comparse) {
      const { c } = x; if (tutti.some((o) => mostriDi(o.p).includes(c.mostro) && Math.hypot(o.e.x - c.x, o.e.z - c.z) < COMPARE.metri)) x.finoA = m.ora + COMPARE.resta;
      for (const p of x.posti) {
        if (p.e && m.entita.get(p.e.id) !== p.e) { if (p.e.morto && RARO(c.mostro) && !mente(p.e).soloMissione) x.pienoA = m.ora + TIPI_MOSTRO[MOSTRI.get(c.mostro)!.tipo]!.ricomparsa; p.e = null; p.quando = m.ora + c.ricompare; }
        if (m.ora < x.finoA) { if (!p.e && m.ora >= p.quando && !(diRiserva.includes(c) && m.vicine(c.x, c.z, COMPARE.attorno, 'mostro').some((k) => k.m!.dato === c.mostro))) { const q = puntoLibero(m, c.x, c.z, c.raggio); p.e = m.s.mostri.crea(c.mostro, q.x, q.z); if (RARO(c.mostro) && m.ora < x.pienoA) mente(p.e).soloMissione = true; } } else if (p.e && !p.e.morto && m.ora - p.e.ultimoScontro > 10) { m.togli(p.e.id, 'uscito'); p.e = null; p.quando = 0; }
      }
    }
  }

  // ---------------------------------------------------------------- il carro
  const lungo = (via: readonly Punto[]) => via.reduce((s, p, i) => (i ? s + dist(p, via[i - 1]!) : 0), 0);
  function parte(o: Aperto) {
    const via = puntiDi(m.mappa, o.p), p = via[0]!; if (carri.has(o.e.id) || dist(o.e, p) > C.parte) return;
    const e = m.aggiungi({ tipo: 'png', modello: o.p.cosa, nome: 'png.' + o.p.cosa, livello: 0, x: p.x, z: p.z, dir: Math.atan2(via[1]!.x - p.x, via[1]!.z - p.z), raggio: 1.2 });
    carri.set(o.e.id, { e, di: o, via, k: 1, lunga: lungo(via), fatta: 0, agguati: 0, nemici: [], soloDa: 0, fineA: 0 }); m.manda({ t: 'annuncio', chiave: 'missione.carro_parte' }, { solo: o.e.id });
  }
  function agguato(c: Carro, g: Entita) {
    c.agguati++; const chi = c.di.p.agguato ?? []; if (!chi.length || sicura(m, c.e.x, c.e.z, 12)) return;
    // hanno il livello di chi gioca e non lasciano niente: rifare la strada non è un modo di guadagnare
    for (let k = 0; k < C.nemici; k++) { const q = puntoLibero(m, c.e.x, c.e.z, 14, 9), x = m.s.mostri.crea(chi[k % chi.length]!, q.x, q.z, { livello: g.livello, bersaglio: g.id }); mente(x).premiato = true; mente(x).evocato = true; c.nemici.push(x); }
    m.manda({ t: 'annuncio', chiave: 'missione.agguato' }, { solo: g.id });
  }
  function via(c: Carro) { carri.delete(c.di.e.id); m.togli(c.e.id, 'uscito'); for (const x of c.nemici) if (!x.morto && m.entita.get(x.id) === x) m.togli(x.id, 'uscito'); }
  function guida(c: Carro, dt: number) {
    const g = c.di.e, { e } = c; if (c.fineA) { if (m.ora >= c.fineA) via(c); return; } if (m.giocatori.get(g.id) !== g || !g.g!.stato.missioni?.includes(c.di.s)) return via(c);
    const d = dist(g, e); if (d > C.perso || g.morto) { c.soloDa ||= m.ora; if (m.ora - c.soloDa > C.aspetta) { m.manda({ t: 'annuncio', chiave: 'missione.carro_perso' }, { solo: g.id }); via(c); } e.azione = 'fermo'; return; } c.soloDa = 0;
    c.nemici = c.nemici.filter((x) => !x.morto && m.entita.get(x.id) === x && dist(x, e) < 45); if (d > C.vicino || c.nemici.length) { e.azione = 'fermo'; return; }
    const p = c.via[c.k]!, dx = p.x - e.x, dz = p.z - e.z, r = Math.hypot(dx, dz), v = Math.min(r, C.velocita * dt); e.dir = Math.atan2(dx, dz); e.azione = 'cammina'; if (r > 0) { e.x += (dx / r) * v; e.z += (dz / r) * v; } c.fatta += v;
    if (c.agguati < C.agguati.length && c.fatta >= c.lunga * C.agguati[c.agguati]!) agguato(c, g);
    if (r - v < 0.05 && ++c.k >= c.via.length) {
      c.fineA = m.ora + C.resta; e.azione = 'fermo'; a.avanza(c.di);
      for (const x of m.s.gruppo.vicini(g)) if (x !== g && dist(x, e) < C.gruppo) { const o = a.aperti(x).find((y) => y.p.fai === 'scorta' && y.p.luogo === c.di.p.luogo); if (o) a.avanza(o); }
    }
  }

  // ---------------------------------------------------------------- l'ombra di un maestro
  function sfida(o: Aperto, p: Punto) {
    const { e } = o; if (ombre.has(e.id) || !o.p.ombre) return;
    // dentro una zona sicura si combatte solo in questo cerchio, e solo tra loro due (docs/29 n. 49): l'Ombra nasce sul lato opposto a chi la sfida
    const dentro = sicura(m, p.x, p.z, 2), r = dentro ? Math.atan2(p.x - e.x, p.z - e.z) : 0, q = dentro ? { x: p.x + Math.sin(r) * 4, z: p.z + Math.cos(r) * 4 } : puntoLibero(m, p.x, p.z, 6, 4), x = m.s.mostri.crea(o.p.ombre[e.g!.stato.classe], q.x, q.z, { livello: e.livello, moltVita: O.vita, bersaglio: e.id });
    x.nome = O.nome; x.visibileA = [e.id]; const difende = x.difende; x.difende = (da) => (da !== e ? 0 : difende?.(da) ?? 1); Object.assign(mente(x), { premiato: true, evocato: true, rialzato: true }); ombre.set(e.id, { x, di: o });
    if (dentro) { const c = { x: p.x, z: p.z, raggio: (p as { raggio?: number }).raggio || O.cerchio }; e.sfida = { con: x.id, ...c }; x.sfida = { con: e.id, ...c }; }
    m.manda({ t: 'annuncio', chiave: 'missione.ombra' }, { solo: e.id });
  }
  m.quando('morte', ({ chi }) => { for (const [id, o] of ombre) if (o.x === chi) { finita(id); if (m.giocatori.get(id) === o.di.e) a.avanza(o.di); } else if (id === chi.id) { finita(id); m.togli(o.x.id, 'uscito'); m.manda({ t: 'annuncio', chiave: 'missione.ombra_persa' }, { solo: id }); } });
  m.quando('uscito', ({ chi }) => { const o = ombre.get(chi.id); if (o) { finita(chi.id); m.togli(o.x.id, 'uscito'); } const c = carri.get(chi.id); if (c) via(c); });

  return {
    interagisci, /** come si legge una missione dal suo id */ leggi(f: typeof missione) { missione = f; },
    passo(dt: number) {
      if (m.passo % GUARDA === 0) {
        const tutti = [...m.giocatori.values()].flatMap((e) => (e.g!.stato.missioni?.length ? a.aperti(e) : [])); if (tutti.length || cose.size) guarda(tutti); compaiono(tutti); for (const o of tutti) if (o.p.fai === 'scorta') parte(o);
        for (const [id, o] of ombre) if (m.entita.get(o.x.id) !== o.x) finita(id); else if (o.x.sfida ? dist(o.x.sfida, o.di.e) > o.x.sfida.raggio + O.margine : dist(o.x, o.di.e) > O.lontano || sicura(m, o.di.e.x, o.di.e.z)) { finita(id); m.togli(o.x.id, 'uscito'); m.manda({ t: 'annuncio', chiave: 'missione.ombra_persa' }, { solo: id }); }
      }
      for (const c of cose.values()) { const r = COSE[c.e.modello]?.gira; if (r) gira(c, r, dt); } for (const c of [...carri.values()]) guida(c, dt);
    },
  };
}
