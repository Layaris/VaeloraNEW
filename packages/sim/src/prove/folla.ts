// Una folla da misurare: tanti giocatori finti che costano poco, perché si misura il server e non loro.
// I finti leggono il mondo di nascosto per scegliere il bersaglio, ma agiscono solo con i comandi, al ritmo di una persona che combatte.
import { caricaMappa } from '@vaelora/mappe';
import { PASSO, type Classe, type IdEntita, type MappaSim } from '@vaelora/protocol';
import { creaCaso, DATI } from '@vaelora/shared';
import { creaCodificatore } from '../codifica/index.ts';
import { creaSimulazione } from '../simulazione.ts';
import type { Entita, Salvataggio } from '../nucleo.ts';

/**
 * sparsi: su tutta la mappa, a caccia di 600 mostri.
 * grande: una mappa finta di 1.024 metri con 40 branchi e 14 Pietre, tutti a caccia attorno ai branchi (docs/PROMPT-PARTE-B-2.md, punto 2).
 * caccia: tutti nello stesso punto contro mostri e una Pietra.
 * mischia: tutti nello stesso punto, metà per regno, tutti contro tutti con abilità ad area. È il caso peggiore: nessuno muore e nessuno si ferma.
 */
export type Scena = 'sparsi' | 'grande' | 'caccia' | 'mischia';
export interface Misura { passoMs: number[]; codificaMs: number[]; comandiMs: number[]; pacchetti: number; byte: number; eventi: number; byteMassimi: number; colpi: number; secondi: number }

const CLASSI: Classe[] = ['guerriero', 'ninja', 'eclissario', 'sciamana'], LIVELLO = 30, PUNTO = { x: 35, z: -118 }, CERCHIO = 12, MOSTRI_SPARSI = 600, ROBUSTI = 60, IMMORTALI = 1e4;
/** ogni quanto un finto decide (secondi) */ const DECIDE = 0.25;
/** la mappa grande che verrà: qui solo le misure contano */ const GRANDE = { lato: 1024, branchi: 40, quanti: 8, pietre: 14, bordo: 60 };
/** quattro volte il terreno di oggi: stesse salite, stessa fittezza di ostacoli */
function mappaGrande(): MappaSim {
  const m = caricaMappa('valle_lumeria'), c = creaCaso(9), k = GRANDE.lato / m.lato, largo = GRANDE.lato / 2 - GRANDE.bordo, specie = m.branchi.map((b) => b.mostro);
  const fuori = () => { let p; do p = { x: c.tra(-largo, largo), z: c.tra(-largo, largo) }; while (Math.hypot(p.x, p.z + 6) < 75); return p; };
  const altri = Array.from({ length: k * k - 1 }, () => m.ostacoli.filter((o) => Math.hypot(o.x, o.z + 6) > 58).map((o) => ({ ...o, ...fuori() }))).flat();
  return { ...m, lato: GRANDE.lato, altezza: (x, z) => m.altezza(x / k, z / k) * k, ostacoli: [...m.ostacoli, ...altri], pietre: [], branchi: Array.from({ length: GRANDE.branchi }, (_, i) => ({ mostro: specie[i % specie.length]!, ...fuori(), raggio: 14, quanti: GRANDE.quanti })) };
}
const sparpagliati = (s: Scena) => s === 'sparsi' || s === 'grande';
const mappaCon = (scena: Scena): MappaSim => {
  if (scena === 'grande') return mappaGrande(); const m = caricaMappa('valle_lumeria'); if (scena === 'mischia') return { ...m, branchi: [], covi: [], principianti: [] }; // il punto della mischia nella valle vera è un prato dei principianti: qui si misura la folla, non chi si può colpire
  if (scena === 'caccia') return { ...m, branchi: [{ mostro: m.branchi[0]!.mostro, ...PUNTO, raggio: 24, quanti: 60 }, ...m.branchi] };
  const specie = m.branchi.map((b) => b.mostro), c = creaCaso(3), branchi = [...m.branchi]; let n = 0; for (const b of branchi) n += b.quanti;
  for (; n < MOSTRI_SPARSI; n += 5) { const a = c.tra(0, Math.PI * 2), r = c.tra(80, 235); branchi.push({ mostro: c.scegli(specie), x: Math.max(-235, Math.min(235, Math.sin(a) * r)), z: Math.max(-235, Math.min(235, Math.cos(a) * r)), raggio: 12, quanti: 5 }); }
  return { ...m, branchi };
};
/** otto personaggi di livello 30, uno per Via, da cui si copiano tutti gli altri */
function modelli(): Salvataggio[] {
  const sim = creaSimulazione({ mappa: { ...caricaMappa('valle_lumeria'), branchi: [] }, seme: 1 }), m = sim.mondo;
  return CLASSI.flatMap((classe) => DATI.classi.classi.find((c) => c.id === classe)!.dottrine.map((via) => {
    const id = sim.entra({ t: 'entra', nome: 'Modello', classe, corpo: 'm', regno: 'solenne' }), e = m.giocatori.get(id)!;
    while (e.g!.stato.livello < LIVELLO) m.s.giocatore.esperienza(e, e.g!.stato.espPerSalire);
    sim.comando(id, { t: 'via', id: via.id }); for (const a of e.g!.stato.abilita) a.livello = 10; e.g!.stato.aurei = 1e6;
    return sim.esci(id)!;
  }));
}

export function creaFolla(o: { quanti: number; scena: Scena; seme?: number; /** metri attorno al punto in cui si sta: 12 è spalla a spalla */ cerchio?: number; /** con che cosa si misurano i tempi, in millisecondi: di norma l'orologio */ orologio?: () => number }) {
  const adesso = o.orologio ?? (() => performance.now());
  const caso = creaCaso((o.seme ?? 5) + 77), sim = creaSimulazione({ mappa: mappaCon(o.scena), seme: o.seme ?? 5 }), m = sim.mondo, tipi = modelli();
  const finti: { id: IdEntita; e: Entita; preda: Entita | null; n: number; pensa: number; dir: number; fermo: boolean; codifica: ReturnType<typeof creaCodificatore> }[] = [];
  for (let i = 0; i < o.quanti; i++) {
    const s = structuredClone(tipi[i % tipi.length]!); s.stato.regno = o.scena === 'mischia' && (i >> 3) % 2 ? 'umbrar' : 'solenne'; s.stato.nome = 'Finto' + i;
    if (o.scena === 'grande') { const b = caso.scegli(m.mappa.branchi), a = caso.tra(0, Math.PI * 2), r = 24 * Math.sqrt(caso.numero()); s.x = b.x + Math.sin(a) * r; s.z = b.z + Math.cos(a) * r; }
    else if (sparpagliati(o.scena)) { const l = m.mappa.lato / 2 - 16; do { s.x = caso.tra(-l, l); s.z = caso.tra(-l, l); } while (Math.hypot(s.x, s.z + 6) < 60); }
    else { const a = caso.tra(0, Math.PI * 2), r = (o.cerchio ?? CERCHIO) * Math.sqrt(caso.numero()); s.x = PUNTO.x + Math.sin(a) * r; s.z = PUNTO.z + Math.cos(a) * r; }
    const id = sim.entra({ t: 'entra', nome: s.stato.nome, classe: s.stato.classe, corpo: 'm', regno: s.stato.regno }, s);
    finti.push({ id, e: m.giocatori.get(id)!, preda: null, n: 0, pensa: (i % 5) * PASSO, dir: 0, fermo: true, codifica: creaCodificatore() });
  }
  if (o.scena === 'grande') for (let k = 0; k < GRANDE.pietre; k++) { const b = m.mappa.branchi[k * 2]!; m.s.pietre.faiCadere('branco', b.x + 18, b.z); }
  if (o.scena === 'caccia') m.s.pietre.faiCadere('branco', PUNTO.x, PUNTO.z - 6);

  function cerca(f: (typeof finti)[number]): Entita | null {
    const { e } = f; if (o.scena === 'mischia') { for (let k = 0; k < 12; k++) { const x = caso.scegli(finti).e; if (x.regno !== e.regno && Math.hypot(x.x - e.x, x.z - e.z) < 9) return x; } return null; }
    const l = m.vicine(e.x, e.z, 26, 'mostro'); let meglio: Entita | null = null, d = Infinity; for (const x of l) { const q = Math.hypot(x.x - e.x, x.z - e.z); if (q < d) { d = q; meglio = x; } }
    return meglio ?? m.vicine(e.x, e.z, 26, 'pietra')[0] ?? null;
  }
  const robusti = new Set<IdEntita>();
  /** I mostri della prima mappa sono deboli e in mille li finirebbero subito: qui durano molto di più, così il lavoro resta quello di una caccia vera. Dove sono tutti insieme, mostri e Pietra non cadono mai. */
  function rinforza() {
    const forte = (e: Entita) => (o.scena === 'caccia' || (o.scena === 'grande' && e.tipo === 'pietra') ? IMMORTALI : ROBUSTI);   // le 14 Pietre della mappa grande restano in piedi per tutta la misura
    for (const e of m.entita.values()) if ((e.tipo === 'mostro' || e.tipo === 'pietra') && !e.morto) {
      if (!robusti.has(e.id)) { robusti.add(e.id); const k = forte(e); e.vitaMax *= k; e.vita *= k; }
      if (o.scena === 'caccia' && e.vita < e.vitaMax * 0.7) { e.vitaMax = Math.max(e.vitaMax, 1e7); e.vita = e.vitaMax; }
    }
  }
  /** i comandi di questo passo: quelli che manderebbe una persona con i tasti premuti */
  function comandi() {
    if (o.scena === 'caccia' || (sparpagliati(o.scena) && m.passo % 10 === 0)) rinforza();
    for (const f of finti) {
      const { e } = f; if (m.ora < f.pensa) continue; f.pensa += DECIDE; const st = e.g!.stato;
      if (e.vita < e.vitaMax * 0.6 && !sparpagliati(o.scena) && !e.morto) e.vita = e.vitaMax;    // nella folla nessuno deve cadere: chi cade non costa niente
      if (e.morto) { sim.comando(f.id, { t: 'rialzati', dove: 'qui' }); continue; }
      if (!f.preda || f.preda.morto || m.entita.get(f.preda.id) !== f.preda || caso.prova(0.03)) f.preda = cerca(f);
      const b = f.preda, meta = b ?? (sparpagliati(o.scena) ? { x: e.x + Math.sin(f.id * 7 + Math.floor(m.ora / 6)) * 9, z: e.z + Math.cos(f.id * 7 + Math.floor(m.ora / 6)) * 9 } : PUNTO);
      const d = Math.hypot(meta.x - e.x, meta.z - e.z), dir = Math.atan2(meta.x - e.x, meta.z - e.z);
      if (!b || d > 2.4 + (b.raggio - 0.45)) { if (f.fermo || Math.abs(dir - f.dir) > 0.2) { sim.comando(f.id, { t: 'muovi', n: ++f.n, dx: Math.sin(dir), dz: Math.cos(dir), x: e.x, z: e.z }); f.dir = dir; f.fermo = false; } if (d > 7) continue; }
      else if (!f.fermo) { sim.comando(f.id, { t: 'muovi', n: ++f.n, dx: 0, dz: 0, x: e.x, z: e.z }); f.fermo = true; }
      if (!b) continue;
      if (st.mana < st.manaMax * 0.2) st.mana = st.manaMax;
      const a = st.abilita.find((y) => y.livello > 0 && y.prontaA <= m.ora && y.mana <= st.mana);
      if (a) sim.comando(f.id, { t: 'abilita', n: ++f.n, id: a.id, dir, bersaglio: b.id }); else sim.comando(f.id, { t: 'attacca', n: ++f.n, dir, bersaglio: b.id });
    }
  }
  /** come il server: due passi, poi un pacchetto a testa. Con `leggi` si vede quello che arriva a uno */
  function giro(mis?: Misura, leggi?: (id: IdEntita, b: Uint8Array) => void) {
    for (let k = 0; k < 2; k++) {
      let t = adesso(); comandi(); mis?.comandiMs.push(adesso() - t);
      t = adesso(); sim.passo(); mis?.passoMs.push(adesso() - t);
    }
    const t = adesso(); let pacchetti = 0, byte = 0, eventi = 0;
    for (const f of finti) { const e = sim.ritira(f.id); if (!e.length) continue; const b = f.codifica(e); pacchetti++; byte += b.length; eventi += e.length; if (mis && b.length > mis.byteMassimi) mis.byteMassimi = b.length; leggi?.(f.id, b); }
    if (mis) { mis.codificaMs.push((adesso() - t) / 2); mis.pacchetti += pacchetti; mis.byte += byte; mis.eventi += eventi; mis.secondi += PASSO * 2; }
  }
  const vuota = (): Misura => ({ passoMs: [], codificaMs: [], comandiMs: [], pacchetti: 0, byte: 0, eventi: 0, byteMassimi: 0, colpi: 0, secondi: 0 });
  return {
    sim, m, finti, giro,
    /** scalda e poi misura per tanti secondi simulati */
    misura(secondi: number, scalda = 5): Misura { for (let k = 0; k < scalda * 10; k++) giro(); const mis = vuota(); let accesa = true; m.quando('danno', () => { if (accesa) mis.colpi++; }); for (let k = 0; k < secondi * 10; k++) giro(mis); accesa = false; return mis; },
  };
}
/** passo + codifica, un numero per giro del server (due passi): riportato a un passo */
export function riassumi(mis: Misura) {
  const totale = mis.codificaMs.map((c, i) => c + (mis.passoMs[i * 2]! + mis.passoMs[i * 2 + 1]!) / 2), ordina = (l: number[]) => [...l].sort((a, b) => a - b), media = (l: number[]) => l.reduce((a, b) => a + b, 0) / (l.length || 1), q = (l: number[], p: number) => ordina(l)[Math.min(l.length - 1, Math.floor(l.length * p))]!;
  return { passo: media(mis.passoMs), passo99: q(mis.passoMs, 0.99), codifica: media(mis.codificaMs), comandi: media(mis.comandiMs), totale: media(totale), totale99: q(totale, 0.99), massimo: q(totale, 1) };
}
