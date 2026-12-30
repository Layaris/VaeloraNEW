// LE PIETRE MISTICHE (docs/05): annuncio, caduta, impatto, ondate alle soglie di vita, la legge di ognuna, la fine.
import { curvaDi, DATI, MOSTRI, PIETRE } from '@vaelora/shared';
import type { Entita, IdEntita, Mondo, SistemaPietre } from '../nucleo.ts';
import { dist, puntoLibero, sicura } from '../mostri/comune.ts';
import { mente } from '../mostri/index.ts';
import { LEGGI, type Contesto } from './leggi.ts';
import { libroACaso } from '../oggetti/bottino.ts';
import { creaTempesta } from './tempesta.ts';

const P = DATI.pietre;
export const ANNUNCIO = 2, CADUTA = 3;
const RAGGIO = 1.6, IMPATTO = 5, SPINTA_PASSI = 6, MASSIMO_EVOCATI = 30, ATTORNO = 40;
/** "+35% per ogni giocatore in più che la colpisce (massimo 8)" */
const [PIU, MASSIMO] = (P.vitaPerGruppo.match(/\d+/g) ?? []).map(Number) as [number, number];
/** "1 ogni 40", "1 ogni 25" */
const SPECIALI = Object.fromEntries([['oro', "Pietra d'Oro"], ['muta', 'Pietra Muta']].map(([k, nome]) => { const t = P.tipiSpeciali.find((x) => x.nome === nome)!; return [k, { nome, uno: Number(/1 ogni (\d+)/.exec(t.quanto)![1]) }]; })) as Record<Speciale, { nome: string; uno: number }>;
type Speciale = 'oro' | 'muta';
/** la Muta ha vita doppia e lascia libri in più */ const MUTA_VITA = P.numeriSpeciali.vitaMuta, MUTA_LIBRI = P.numeriSpeciali.libriInPiuMuta;
/** quota dei punti della mappa occupati insieme: ne resta sempre uno libero, così la prossima cade altrove */
const PUNTI_USATI = 0.75, PRIMA = [15, 90] as const;

/** di quanti livelli una pietra caduta da sola può superare i mostri del posto */ const SOPRA = 3;
export function creaPietre(m: Mondo): SistemaPietre {
  const vive = new Map<IdEntita, Contesto>();
  /** pietre annunciate o in piedi: il punto è occupato */
  const occupati = new Map<IdEntita, { x: number; z: number }>();
  /** cadute automatiche in attesa (ora in cui parte l'annuncio) */
  let attese: number[] = [];
  const dice = (fase: 'annuncio' | 'cade' | 'impatto' | 'ondata' | 'rotta', id: IdEntita, x: number, z: number, livello: number, altro: { modello?: string; tra?: number; ondata?: number } = {}) => m.manda({ t: 'pietra', fase, id, x, z, livello, ...altro }, fase === 'ondata' ? { vicino: { x, z } } : 'tutti');

  function contesto(e: Entita): Contesto {
    const dato = PIETRE.get(e.p!.dato)!, evocati = new Set<Entita>();
    const c: Contesto = {
      m, e, dato, colpitaA: m.ora, lavoro: e.p!.lavoro,
      evocati: () => { for (const x of evocati) if (m.entita.get(x.id) !== x) evocati.delete(x); return [...evocati].filter((x) => !x.morto); },
      attorno: (r) => m.vicine(e.x, e.z, r, 'giocatore'),
      gruppo: () => gruppo(c),
      spingi: (g, metri) => spingi(e, g, metri),
      spegni() { vive.delete(e.id); occupati.delete(e.id); if (e.p!.lavoro.automatica) attese.push(m.ora + P.comparsa.ricomparsaMinuti[0]! * 60); m.togli(e.id, 'uscito'); },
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
    if (c.lavoro.speciale === 'muta') { c.e.p!.ondata = n; return; }
    const gruppi = n === 0 ? P.ondate.allArrivo : P.ondate.gruppiPerOndata[n - 1]!;
    c.e.p!.ondata = n; dice('ondata', c.e.id, c.e.x, c.e.z, c.e.livello, { ondata: n });
    const pochi = n <= 1 ? comincia(c) : undefined; for (let g = 0; g < gruppi; g++) gruppo(c, pochi);
  }
  /** la prima Pietra della storia comincia piano (docs/29, riga 54), ma solo se attorno c'è soltanto chi la sta facendo per la storia: per gli altri è quella di sempre */
  function comincia(c: Contesto): [number, number] | undefined { let r: [number, number] | undefined; for (const g of c.attorno(ATTORNO)) if (!(r = m.s.missioni?.primaOndata(g, c.dato.id))) return; return r; }
  function gruppo(c: Contesto, [min, max] = P.ondate.mostriPerGruppo as [number, number]) {
    const quanti = m.caso.intero(min, max) + Math.floor(Math.min(MASSIMO, c.e.p!.danni.size) / 2);
    for (let k = 0; k < quanti && c.evocati().length < MASSIMO_EVOCATI; k++) c.evoca(m.caso.scegli(c.dato.mostri));
  }
  /** allontana g dalla pietra di tanti metri, in un attimo e senza danno; poi il client si riallinea */
  function spingi(e: Entita, g: Entita, metri: number) {
    const a = dist(g, e) > 0.05 ? Math.atan2(g.x - e.x, g.z - e.z) : g.dir + Math.PI, passo = metri / SPINTA_PASSI;
    for (let k = 0; k < SPINTA_PASSI; k++) m.dopo(k * 0.05, () => { if (m.giocatori.has(g.id)) m.s.combattimento.sposta(g, Math.sin(a) * passo, Math.cos(a) * passo); });
    m.dopo(SPINTA_PASSI * 0.05, () => m.manda({ t: 'correggi', n: g.g!.n, x: g.x, z: g.z }, { solo: g.id }));
  }
  const vitaPiena = (e: Entita) => curvaDi(e.livello).vitaPietra * (e.p!.lavoro.speciale === 'muta' ? MUTA_VITA : 1);
  function impatto(id: IdEntita, dato: string, x: number, z: number, speciale?: Speciale) {
    const d = PIETRE.get(dato)!, curva = curvaDi(d.livello), vita = curva.vitaPietra * (speciale === 'muta' ? MUTA_VITA : 1);
    const e = m.aggiungi({ id, tipo: 'pietra', modello: d.id, nome: speciale ? SPECIALI[speciale].nome : d.nome, livello: d.livello, x, z, raggio: RAGGIO, vita, vitaMax: vita, ...(speciale && { rarita: speciale === 'oro' ? 'leggendario' as const : 'raro' as const }), attacco: curva.mostro.attacco, difesa: curva.mostro.difesa, ostile: true, p: { dato: d.id, danni: new Map(), ondata: 0, lavoro: speciale ? { speciale } : {} } });
    dice('impatto', id, x, z, d.livello);
    // chi è a meno di 5 m viene spinto via, senza danno
    for (const g of m.vicine(x, z, IMPATTO, 'giocatore')) spingi(e, g, IMPATTO + 0.5 - dist(g, e));
    const c = contesto(e); vive.set(id, c); ondata(c, 0);
  }

  m.quando('danno', ({ da, a, danno }) => {
    const c = a.tipo === 'pietra' ? vive.get(a.id) : undefined; if (!c || !da.g) return;
    c.colpitaA = m.ora; const p = a.p!, nuovo = !p.danni.has(da.id);
    p.danni.set(da.id, (p.danni.get(da.id) ?? 0) + danno);
    if (nuovo && a.vita > 0 && p.danni.size > 1 && p.danni.size <= MASSIMO) {   // più mani, più vita: la proporzione resta uguale
      const prima = a.vitaMax; a.vitaMax = Math.round(vitaPiena(a) * (1 + (PIU / 100) * (p.danni.size - 1))); a.vita *= a.vitaMax / prima;
    }
  });
  m.quando('morte', ({ chi }) => {
    if (chi.m?.pietra !== undefined) { const c = vive.get(chi.m.pietra); if (c) LEGGI[c.dato.id]?.caduto?.(c, chi); return; }
    const c = chi.tipo === 'pietra' ? vive.get(chi.id) : undefined; if (!c) return;
    vive.delete(chi.id); occupati.delete(chi.id); chi.morto = true; chi.azione = 'morto';
    dice('rotta', chi.id, chi.x, chi.z, chi.livello);
    for (const e of c.evocati()) { mente(e).evocato = true; m.s.combattimento.togliEffetto(e, 'coraggio'); }
    m.s.gruppo.premia(chi); fineSpeciale(chi);
    m.dopo(0.5, () => m.togli(chi.id, 'morto'));
    if (c.lavoro.automatica) attese.push(m.ora + m.caso.tra(P.comparsa.ricomparsaMinuti[0]! * 60, P.comparsa.ricomparsaMinuti[1]! * 60));
  });

  /** d'Oro: scappa un ladro con il sacco. Muta: libri in più per chi l'ha rotta */
  function fineSpeciale(p: Entita) {
    const tipo = p.p!.lavoro.speciale as Speciale | undefined; if (!tipo) return;
    if (tipo === 'oro') { const g = m.vicine(p.x, p.z, ATTORNO, 'giocatore')[0]; m.s.mostri.crea('predone_bosco', p.x, p.z, { livello: p.livello, sorpresa: 'ladro', ...(g && { bersaglio: g.id }) }); m.manda({ t: 'annuncio', chiave: 'pietra.ladro' }, { vicino: { x: p.x, z: p.z } }); return; }
    let primo: Entita | undefined, max = 0; for (const [id, d] of p.p!.danni) { const g = m.giocatori.get(id); if (g && d > max) { max = d; primo = g; } }
    if (!primo) return; const chi = m.s.gruppo.vicini(primo);
    for (let k = 0; k < MUTA_LIBRI; k++) m.s.oggetti.lascia(p.x, p.z, [{ oggetto: m.s.oggetti.crea(libroACaso(m.caso)) }], [chi[k % chi.length]!.id]);
  }

  function faiCadere(dato: string, x: number, z: number, automatica = false, speciale?: Speciale): IdEntita {
    const d = PIETRE.get(dato); if (!d) throw new Error('pietra sconosciuta: ' + dato);
    const id = m.nuovoId(); occupati.set(id, { x, z });
    dice('annuncio', id, x, z, d.livello, { modello: d.id, tra: ANNUNCIO + CADUTA });
    m.dopo(ANNUNCIO, () => dice('cade', id, x, z, d.livello, { modello: d.id, tra: CADUTA }));
    m.dopo(ANNUNCIO + CADUTA, () => { impatto(id, dato, x, z, speciale); if (automatica) vive.get(id)!.lavoro.automatica = true; });
    return id;
  }
  /** la pietra adatta ai mostri del posto, a volte un gradino più su, mai oltre SOPRA livelli: gli evocati non devono chiudere la caccia a chi è del livello giusto */
  function pietraDelPosto(x: number, z: number): string {
    let livello = 5, vicino = Infinity, debole = Infinity;
    for (const b of m.mappa.branchi) { const d = Math.hypot(b.x - x, b.z - z), t = MOSTRI.get(b.mostro); if (!t) continue; if (d < vicino) { vicino = d; livello = t.livello; } if (d <= P.comparsa.livelloDalBrancoEntro) debole = Math.min(debole, t.livello); }
    if (debole < Infinity) livello = debole;   // il branco più debole lì attorno, non il più vicino (Daniele, 30/12/2026): chi caccia le volpi non si trova una Pietra dei lupi. Se attorno non c'è nessuno vale il più vicino
    const tutte = [...PIETRE.values()].sort((a, b) => a.livello - b.livello), adatte = tutte.filter((d) => d.livello <= livello + SOPRA); livello += m.caso.tra(0, SOPRA);
    return (adatte.length ? adatte : tutte.slice(0, 1)).reduce((a, b) => (Math.abs(b.livello - livello) < Math.abs(a.livello - livello) ? b : a)).id;
  }
  const libero = (q: { x: number; z: number }) => !sicura(m, q.x, q.z, 5) && [...occupati.values()].every((o) => dist(o, q) >= P.comparsa.distanzaTraPietre)
    && m.mappa.sicure.every((s) => Math.hypot(q.x - s.x, q.z - s.z) >= P.comparsa.distanzaMinimaDalVillaggio);
  /** quale Pietra cade lì, e se è una delle rare */
  function cadeLi(q: { x: number; z: number }, automatica: boolean) { const r = m.caso.numero(), oro = 1 / SPECIALI.oro.uno; faiCadere(pietraDelPosto(q.x, q.z), q.x, q.z, automatica, r < oro ? 'oro' : r < oro + 1 / SPECIALI.muta.uno ? 'muta' : undefined); }
  const tempesta = creaTempesta(m, (x, z) => { if (!libero({ x, z })) return false; cadeLi({ x, z }, false); return true; });
  const quante = Math.min(P.comparsa.perMappaPerCanale, Math.ceil(m.mappa.pietre.length * PUNTI_USATI));
  for (let k = 0; k < quante; k++) attese.push(m.caso.tra(PRIMA[0], PRIMA[1]));

  return {
    faiCadere: (dato, x, z, speciale) => faiCadere(dato, x, z, false, speciale),
    passo() {
      for (const c of [...vive.values()]) {
        const { e } = c, posto = occupati.get(e.id)!; e.x = posto.x; e.z = posto.z;   // non si muove mai
        while (e.p!.ondata < P.ondate.soglieVita.length && e.vita / e.vitaMax <= P.ondate.soglieVita[e.p!.ondata]!) ondata(c, e.p!.ondata + 1);
        if (c.lavoro.speciale !== 'muta') LEGGI[c.dato.id]?.passo?.(c);
      }
      tempesta.passo(); if (m.passo % 20 || !attese.length) return;
      attese = attese.filter((ora) => {
        if (ora > m.ora) return true;
        const punti = m.mappa.pietre.filter(libero); if (!punti.length) return true;
        cadeLi(m.caso.scegli(punti), true); return false;
      });
    },
  };
}
