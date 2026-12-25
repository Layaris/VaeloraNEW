// Cercare solo gli ostacoli vicini: con mille metri di valle gli ostacoli sono migliaia, attorno all'eroe sono dieci.
import type { Ostacolo } from '@vaelora/protocol';
import { lungo } from './rumore.ts';

const CELLA = 8, NIENTE: Ostacolo[] = [];
const griglie = new WeakMap<Ostacolo[], { quanti: number; m: Map<number, Ostacolo[]> }>();
/** Dà la funzione che, per un punto, torna gli ostacoli che un corpo largo fino a due metri può toccare. La griglia si fa una volta sola per elenco e si rifà se l'elenco si allunga. */
export function creaVicini(ostacoli: Ostacolo[]): (x: number, z: number) => Ostacolo[] {
  return (x, z) => {
    let g = griglie.get(ostacoli);
    if (!g || g.quanti !== ostacoli.length) {
      g = { quanti: ostacoli.length, m: new Map() }; griglie.set(ostacoli, g);
      for (const o of ostacoli) { const r = (o.f === 'cerchio' ? o.r : lungo(o.mx, o.mz)) + 2.2; for (let i = Math.floor((o.x - r) / CELLA); i <= Math.floor((o.x + r) / CELLA); i++) for (let j = Math.floor((o.z - r) / CELLA); j <= Math.floor((o.z + r) / CELLA); j++) { const k = (i + 4096) * 8192 + j + 4096, l = g.m.get(k); if (l) l.push(o); else g.m.set(k, [o]); } }
    }
    return g.m.get((Math.floor(x / CELLA) + 4096) * 8192 + Math.floor(z / CELLA) + 4096) ?? NIENTE;
  };
}
