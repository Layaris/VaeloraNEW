// GLI OSTACOLI VICINI a un punto: nella valle da un chilometro sono migliaia, attorno a un punto poche decine. Funzione pura della mappa: non cambia nessun risultato, solo quanto ci si mette.
import type { Ostacolo } from '@vaelora/protocol';

const CELLA = 8, /** quanto più largo dell'ostacolo si può cercare */ MARGINE = 1.5, NIENTE: Ostacolo[] = [];
const griglie = new WeakMap<Ostacolo[], { quanti: number; celle: Map<number, Ostacolo[]> }>();
const chiave = (i: number, j: number) => (i + 4096) * 8192 + j + 4096;

/** tutti gli ostacoli il cui cerchio, allargato fino a 1,5 metri, può contenere il punto (e qualcuno in più: la misura vera la fa chi chiama) */
export function vicini(ostacoli: Ostacolo[], x: number, z: number): Ostacolo[] {
  let g = griglie.get(ostacoli);
  if (!g || g.quanti !== ostacoli.length) {
    g = { quanti: ostacoli.length, celle: new Map() }; griglie.set(ostacoli, g);
    for (const o of ostacoli) {
      const r = (o.f === 'cerchio' ? o.r : Math.hypot(o.mx, o.mz)) + MARGINE;
      for (let i = Math.floor((o.x - r) / CELLA); i <= Math.floor((o.x + r) / CELLA); i++) for (let j = Math.floor((o.z - r) / CELLA); j <= Math.floor((o.z + r) / CELLA); j++) {
        const k = chiave(i, j), l = g.celle.get(k); if (l) l.push(o); else g.celle.set(k, [o]);
      }
    }
  }
  return g.celle.get(chiave(Math.floor(x / CELLA), Math.floor(z / CELLA))) ?? NIENTE;
}
