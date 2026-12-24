// Forma delle mappe: funzioni pure, usate uguali dal client (per disegnare) e dalla simulazione (per muovere).
import type { MappaSim, Ostacolo } from '@vaelora/protocol';
import lumeria from './valle_lumeria.json' with { type: 'json' };
import { natura, ostacoliDi, POSE, PINNACOLI, FORGIA, PORTALE, ALBERO_GIGANTE } from './disposizione.ts';
export * from './disposizione.ts';

const mescola = (a: number, b: number, t: number) => a + (b - a) * t;
const liscio = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const caso = (ix: number, iz: number) => { let h = Math.imul(ix, 374761393) + Math.imul(iz, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Rumore liscio 0..1, uguale ovunque (niente Math.random). */
export function rumore(x: number, z: number): number {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  return mescola(mescola(caso(ix, iz), caso(ix + 1, iz), u), mescola(caso(ix, iz + 1), caso(ix + 1, iz + 1), u), v);
}

/** Quanto manca al bordo giocabile (metri). La usano tutti: montagne, mostri, nebbia, piante (lezione VE12). */
export const distanzaDalBordo = (x: number, z: number, lato = lumeria.lato) => lato / 2 - Math.max(Math.abs(x), Math.abs(z));

/** Dove passa il centro della strada alla quota z: dalla piazza piega verso il portale, poi serpeggia verso nord. */
export const centroStrada = (z: number) => z > -40 ? PORTALE.x * liscio(2, -20, z) : PORTALE.x + Math.sin((z + 40) * 0.025) * 14;
/** 1 al centro della strada, 0 fuori. */
export function strada(x: number, z: number): number {
  if (z > 14) return 0;
  return 1 - liscio(2.6, 5.5, Math.abs(x - centroStrada(z)));
}

/** Pavimenti rialzati su cui si cammina (forgia): si sommano al terreno solo per i piedi. */
const pavimento = (x: number, z: number) => { const d = distanzaPosa(FORGIA, 5.35, 4.3, x, z); return d > 0.25 ? 0 : 0.15 * (1 - d / 0.25); };
export const altezzaLumeria = (x: number, z: number) => altezzaTerreno(x, z) + pavimento(x, z);

export function altezzaTerreno(x: number, z: number): number {
  const r = Math.hypot(x, z + 6);
  const fuori = liscio(48, 95, r);
  const colline = (rumore(x * 0.012 + 9, z * 0.012 + 4) - 0.45) * 15 + (rumore(x * 0.045, z * 0.045) - 0.5) * 2.4;
  const bordo = liscio(46, 0, distanzaDalBordo(x, z)) * 34;
  // fianchi della valle: due dorsali boscose ai lati della strada
  const dorsali = 15 * liscio(42, 96, Math.abs(x - centroStrada(z))) * liscio(-34, -70, z) * (0.55 + 0.9 * rumore(x * 0.018 + 31, z * 0.018));
  const micro = (rumore(x * 0.35, z * 0.35) - 0.5) * 0.07;
  return colline * fuori * (1 - 0.75 * Math.max(0, strada(x, z))) + bordo + dorsali + micro;
}

/** Distanza da un ostacolo con spigoli veri (0 dentro). Serve alle ombre di contatto sul terreno e a non piantare alberi nelle case. */
function distanzaPosa(p: { x: number; z: number; giro: number }, mx: number, mz: number, x: number, z: number): number {
  const a = p.giro * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), dx = x - p.x, dz = z - p.z, u = c * dx - s * dz, v = s * dx + c * dz; return Math.hypot(Math.max(0, Math.abs(u) - mx), Math.max(0, Math.abs(v) - mz));
}
const GRANDI: [{ x: number; z: number; giro: number }, number, number][] = [[FORGIA, 5.5, 4.3], [PORTALE, 7, 1.6], ...POSE.filter((p) => /casa|padiglione|bancarella|pozzo|carretto/.test(p.m)).map((p): [typeof p, number, number] => [p, ...(({ casa_alta: [5.8, 5.1], padiglione: [5.2, 4.2], casa_bassa: [4.5, 3.3], bancarella: [2.4, 1.6], pozzo: [0.9, 0.9], carretto: [1.1, 0.7] } as Record<string, [number, number]>)[p.m])])];

/** Quanto terreno è piazza: 1 al centro, 0 nel prato. */
export function piazza(x: number, z: number): number { const a = Math.hypot(x - 1.6, (z + 0.5) / 1.12); return 1 - liscio(10.5, 18, a + (rumore(x * 0.17, z * 0.17) - 0.5) * 9); }

/** Suolo in un punto: [erba, lastre, luce di contatto], tutti 0..1. */
export function pesiSuolo(x: number, z: number): [number, number, number] {
  const n = rumore(x * 0.21 + 3, z * 0.21) * 0.6 + rumore(x * 0.6, z * 0.6 + 9) * 0.4; let p = piazza(x, z);
  p = Math.max(p, strada(x, z) * (0.75 + 0.5 * n)); let e = 1 - Math.min(1, p);
  // ciuffi dentro la piazza: in primo piano a sinistra come nella bozza, e qua e là
  const sin = Math.exp(-(((x + 6.9) / 4.2) ** 2) - ((z - 4.2) / 4.8) ** 2) * 1.5 + Math.exp(-(((x + 11) / 5) ** 2) - ((z + 13.5) / 3.2) ** 2) * 1.2 + Math.exp(-(((x - 9.5) / 4) ** 2) - ((z + 9.5) / 3.6) ** 2) * 0.95 + Math.exp(-(((x - 5.4) / 1.9) ** 2) - ((z - 1.2) / 1.3) ** 2) * 0.8;
  e = Math.max(e, liscio(0.30, 1.25, sin * (0.35 + n * 1.15))); e = Math.max(e, liscio(0.70, 0.88, n) * 0.62);
  let o = 1, l = 0; const vicino = Math.abs(x) < 45 && z > -65 && z < 45;
  if (vicino) { for (const [q, mx, mz] of GRANDI) { const d = distanzaPosa(q, mx, mz, x, z); if (q !== PORTALE) o = Math.min(o, 0.34 + 0.66 * liscio(0, 2.2, d)); if (d > 0 && d < 1.6 && q !== PORTALE) e = Math.max(e, liscio(1.5, 0.2, d) * liscio(0.3, 0.6, n) * 0.8); }
    const da = Math.hypot(x - ALBERO_GIGANTE.x, z - ALBERO_GIGANTE.z); o = Math.min(o, 0.45 + 0.55 * liscio(1, 5.5, da)); l = 1 - liscio(1.2, 2.4, distanzaPosa(PORTALE, 6.3, 0.5, x, z)) ; if (l > 0.3) e *= 0.3; }
  return [Math.min(1, e), l, o];
}

const libero = (x: number, z: number, r: number) => {
  if (Math.hypot(x, z + 6) < 24 || strada(x, z) > 0.02 || distanzaDalBordo(x, z) < 4) return false;
  for (const [q, mx, mz] of GRANDI) if (distanzaPosa(q, mx, mz, x, z) < r + 2) return false;
  for (const p of PINNACOLI) if (Math.hypot(p.x - x, p.z - z) < (p.m === 'c' ? 24 : 36) * p.s * 1.05) return false;
  return true;
};
/** Quanto è fitto il bosco: radure larghe dove stanno i mostri, alberi ai bordi e attorno al Borgo. */
const fitto = (x: number, z: number) => { let f = liscio(0.40, 0.72, rumore(x * 0.021 + 5, z * 0.021 + 2)) * 0.9 + liscio(60, 12, distanzaDalBordo(x, z)) * 0.6 + 0.04 + 0.75 * liscio(34, 46, Math.hypot(x, z + 6)) * liscio(86, 66, Math.hypot(x, z + 6)); for (const b of lumeria.branchi) f *= 0.10 + 0.90 * liscio(b.raggio, b.raggio + 14, Math.hypot(x - b.x, z - b.z)); return f; };

/** Alberi, massi, cespugli: calcolati una volta sola, uguali per client e simulazione. */
export const NATURA_LUMERIA = natura(libero, fitto, lumeria.lato);
/** Ingombri di edifici e oggetti grandi. Nascono dalla disposizione, non si scrivono a mano. */
const ostacoliLumeria: Ostacolo[] = ostacoliDi(NATURA_LUMERIA);

export function caricaMappa(id: string): MappaSim {
  if (id !== lumeria.id) throw new Error('mappa sconosciuta: ' + id);
  return { ...lumeria, altezza: altezzaLumeria, ostacoli: ostacoliLumeria };
}
export const DATI_LUMERIA = lumeria;
