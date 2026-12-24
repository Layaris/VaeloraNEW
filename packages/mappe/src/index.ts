// Forma delle mappe: funzioni pure, usate uguali dal client (per disegnare) e dalla simulazione (per muovere).
import type { MappaSim, Ostacolo } from '@vaelora/protocol';
import lumeria from './valle_lumeria.json' with { type: 'json' };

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

/** 1 al centro della strada, 0 fuori. La strada parte dalla piazza, passa il portale e serpeggia verso nord. */
export function strada(x: number, z: number): number {
  const centro = z < -30 ? Math.sin((z + 30) * 0.025) * 14 : 0;
  return 1 - liscio(2.6, 5.5, Math.abs(x - centro)) * (z < 14 ? 1 : 0) - (z >= 14 ? 1 : 0);
}

export function altezzaLumeria(x: number, z: number): number {
  const r = Math.hypot(x, z + 6);
  const fuori = liscio(48, 95, r);
  const colline = (rumore(x * 0.012 + 9, z * 0.012 + 4) - 0.45) * 15 + (rumore(x * 0.045, z * 0.045) - 0.5) * 2.4;
  const bordo = liscio(46, 0, distanzaDalBordo(x, z)) * 34;
  const micro = (rumore(x * 0.35, z * 0.35) - 0.5) * 0.10;
  return colline * fuori * (1 - 0.75 * Math.max(0, strada(x, z))) + bordo + micro;
}

/** Ingombri di edifici e oggetti grandi della piazza. Si aggiornano insieme alla disposizione in apps/client/src/mondo. */
const ostacoliLumeria: Ostacolo[] = [];

export function caricaMappa(id: string): MappaSim {
  if (id !== lumeria.id) throw new Error('mappa sconosciuta: ' + id);
  return { ...lumeria, altezza: altezzaLumeria, ostacoli: ostacoliLumeria };
}
export const DATI_LUMERIA = lumeria;
