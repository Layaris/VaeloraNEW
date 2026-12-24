// LE PIETRE MISTICHE (docs/05): annuncio, caduta, impatto, ondate alle soglie di vita, la legge di ognuna, la fine.
import { curvaDi, DATI, MOSTRI, PIETRE } from '@vaelora/shared';
import type { Entita, IdEntita, Mondo, SistemaPietre } from '../nucleo.ts';
import { dist, puntoLibero, sicura } from '../mostri/comune.ts';
import { mente } from '../mostri/index.ts';
import { LEGGI, type Contesto } from './leggi.ts';

const P = DATI.pietre;
export const ANNUNCIO = 2, CADUTA = 3;
const RAGGIO = 1.6, IMPATTO = 5, SPINTA_PASSI = 6, MASSIMO_EVOCATI = 30, ATTORNO = 40;
/** "+35% per ogni giocatore in più che la colpisce (massimo 8)" */
const [PIU, MASSIMO] = (P.vitaPerGruppo.match(/\d+/g) ?? []).map(Number) as [number, number];
/** quota dei punti della mappa occupati insieme: ne resta sempre uno libero, così la prossima cade altrove */
const PUNTI_USATI = 0.75, PRIMA = [15, 90] as const;

export function creaPietre(m: Mondo): SistemaPietre {
  const vive = new Map<IdEntita, Contesto>();
  /** pietre annunciate o in piedi: il punto è occupato */
  const occupati = new Map<IdEntita, { x: number; z: number }>();
  /** cadute automatiche in attesa (ora in cui parte l'annuncio) */
  let attese: number[] = [];
  const dice = (fase: 'annuncio' | 'cade' | 'impatto' | 'ondata' | 'rotta', id: IdEntita, x: number, z: number, livello: number, altro: { tra?: number; ondata?: number } = {}) => m.manda({ t: 'pietra', fase, id, x, z, livello, ...altro }, fase === 'ondata' ? { vicino: { x, z } } : 'tutti');

  function contesto(e: Entita): Contesto {
    const dato = PIETRE.get(e.p!.dato)!, evocati = new Set<Entita>();
    const c: Contesto = {
      m, e, dato, colpitaA: m.ora, lavoro: e.p!.lavoro,
      evocati: () => { for (const x of evocati) if (m.entita.get(x.id) !== x) evocati.delete(x); return [...evocati].filter((x) => !x.morto); },
      attorno: (r) => m.vicine(e.x, e.z, r, 'giocatore'),
      evoca(id, opz = {}) {
        const vicino = opz.vicinoA, q = puntoLibero(m, vicino?.x ?? e.x, vicino?.z ?? e.z, vicino ? 9 : 9, vicino ? 6 : 4), g = opz.bersaglio ?? c.attorno(ATTORNO).sort((a, b) => dist(a, q) - dist(b, q) || a.id - b.id)[0];
        const x = m.s.mostri.crea(id, q.x, q.z, { pietra: e.id, livello: dato.livello, ...(opz.moltVita && { moltVita: opz.moltVita }), ...(g && { bersaglio: g.id }) });
        x.m!.casa = { x: e.x, z: e.z }; x.azioneFinoA = m.ora + 0.8;   // sta uscendo dal terreno
        evocati.add(x); LEGGI[dato.id]?.nato?.(c, x); return x;
      },
    };
    return c;
  }
  function ondata(c: Contesto, n: number) {
    const gruppi = n === 0 ? P.ondate.allArrivo : P.ondate.gruppiPerOndata[n - 1]!, [min, max] = P.ondate.mostriPerGruppo as [number, number], extra = Math.floor(Math.min(MASSIMO, c.e.p!.danni.size) / 2);
    c.e.p!.ondata = n; dice('ondata', c.e.id, c.e.x, c.e.z, c.e.livello, { ondata: n });
    for (let g = 0; g < gruppi; g++) {
      const quanti = m.caso.intero(min, max) + extra;
      for (let k = 0; k < quanti && c.evocati().length < MASSIMO_EVOCATI; k++) c.evoca(m.caso.scegli(c.dato.mostri));
    }
  }
  function impatto(id: IdEntita, dato: string, x: number, z: number) {
    const d = PIETRE.get(dato)!, curva = curvaDi(d.livello);
    const e = m.aggiungi({ id, tipo: 'pietra', modello: d.id, nome: d.nome, livello: d.livello, x, z, raggio: RAGGIO, vita: curva.vitaPietra, vitaMax: curva.vitaPietra, attacco: curva.mostro.attacco, difesa: curva.mostro.difesa, ostile: true, p: { dato: d.id, danni: new Map(), ondata: 0, lavoro: {} } });
    dice('impatto', id, x, z, d.livello);
    // chi è a meno di 5 m viene spinto via, senza danno
    for (const g of m.vicine(x, z, IMPATTO, 'giocatore')) {
      const r = dist(g, e), a = r > 0.05 ? Math.atan2(g.x - x, g.z - z) : g.dir + Math.PI, passo = (IMPATTO + 0.5 - r) / SPINTA_PASSI;
      for (let k = 0; k < SPINTA_PASSI; k++) m.dopo(k * 0.05, () => { if (m.giocatori.has(g.id)) m.s.combattimento.sposta(g, Math.sin(a) * passo, Math.cos(a) * passo); });
      m.dopo(SPINTA_PASSI * 0.05, () => m.manda({ t: 'correggi', n: g.g!.n, x: g.x, z: g.z }, { solo: g.id }));
    }
    const c = contesto(e); vive.set(id, c); ondata(c, 0);
  }

  m.quando('danno', ({ da, a, danno }) => {
    const c = a.tipo === 'pietra' ? vive.get(a.id) : undefined; if (!c || !da.g) return;
    c.colpitaA = m.ora; const p = a.p!, nuovo = !p.danni.has(da.id);
    p.danni.set(da.id, (p.danni.get(da.id) ?? 0) + danno);
    if (nuovo && a.vita > 0 && p.danni.size > 1 && p.danni.size <= MASSIMO) {   // più mani, più vita: la proporzione resta uguale
      const prima = a.vitaMax; a.vitaMax = Math.round(curvaDi(a.livello).vitaPietra * (1 + (PIU / 100) * (p.danni.size - 1))); a.vita *= a.vitaMax / prima;
    }
  });
  m.quando('morte', ({ chi }) => {
    if (chi.m?.pietra !== undefined) { const c = vive.get(chi.m.pietra); if (c) LEGGI[c.dato.id]?.caduto?.(c, chi); return; }
    const c = chi.tipo === 'pietra' ? vive.get(chi.id) : undefined; if (!c) return;
    vive.delete(chi.id); occupati.delete(chi.id); chi.morto = true; chi.azione = 'morto';
    dice('rotta', chi.id, chi.x, chi.z, chi.livello);
    for (const e of c.evocati()) { mente(e).evocato = true; m.s.combattimento.togliEffetto(e, 'coraggio'); }
    m.s.gruppo.premia(chi);
    m.dopo(0.5, () => m.togli(chi.id, 'morto'));
    if (c.lavoro.automatica) attese.push(m.ora + m.caso.tra(P.comparsa.ricomparsaMinuti[0]! * 60, P.comparsa.ricomparsaMinuti[1]! * 60));
  });

  function faiCadere(dato: string, x: number, z: number, automatica = false): IdEntita {
    const d = PIETRE.get(dato); if (!d) throw new Error('pietra sconosciuta: ' + dato);
    const id = m.nuovoId(); occupati.set(id, { x, z });
    dice('annuncio', id, x, z, d.livello, { tra: ANNUNCIO + CADUTA });
    m.dopo(ANNUNCIO, () => dice('cade', id, x, z, d.livello, { tra: CADUTA }));
    m.dopo(ANNUNCIO + CADUTA, () => { impatto(id, dato, x, z); if (automatica) vive.get(id)!.lavoro.automatica = true; });
    return id;
  }
  /** la pietra adatta ai mostri del posto, a volte un gradino più su */
  function pietraDelPosto(x: number, z: number): string {
    let livello = 5, vicino = Infinity;
    for (const b of m.mappa.branchi) { const d = Math.hypot(b.x - x, b.z - z), t = MOSTRI.get(b.mostro); if (t && d < vicino) { vicino = d; livello = t.livello; } }
    livello += m.caso.tra(0, 5);
    return [...PIETRE.values()].reduce((a, b) => (Math.abs(b.livello - livello) < Math.abs(a.livello - livello) ? b : a)).id;
  }
  const libero = (q: { x: number; z: number }) => !sicura(m, q.x, q.z, 5) && [...occupati.values()].every((o) => dist(o, q) >= P.comparsa.distanzaTraPietre)
    && m.mappa.sicure.every((s) => Math.hypot(q.x - s.x, q.z - s.z) >= P.comparsa.distanzaMinimaDalVillaggio);
  const quante = Math.min(P.comparsa.perMappaPerCanale, Math.ceil(m.mappa.pietre.length * PUNTI_USATI));
  for (let k = 0; k < quante; k++) attese.push(m.caso.tra(PRIMA[0], PRIMA[1]));

  return {
    faiCadere: (dato, x, z) => faiCadere(dato, x, z),
    passo() {
      for (const c of [...vive.values()]) {
        const { e } = c, posto = occupati.get(e.id)!; e.x = posto.x; e.z = posto.z;   // non si muove mai
        while (e.p!.ondata < P.ondate.soglieVita.length && e.vita / e.vitaMax <= P.ondate.soglieVita[e.p!.ondata]!) ondata(c, e.p!.ondata + 1);
        LEGGI[c.dato.id]?.passo?.(c);
      }
      if (m.passo % 20 || !attese.length) return;
      attese = attese.filter((ora) => {
        if (ora > m.ora) return true;
        const punti = m.mappa.pietre.filter(libero); if (!punti.length) return true;
        const q = m.caso.scegli(punti); faiCadere(pietraDelPosto(q.x, q.z), q.x, q.z, true); return false;
      });
    },
  };
}
