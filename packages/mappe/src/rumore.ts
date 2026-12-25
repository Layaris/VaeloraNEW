// Numeri "a caso" sempre uguali: niente Math.random, così client e server vedono la stessa valle.
export const mescola = (a: number, b: number, t: number) => a + (b - a) * t;
export const liscio = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Come Math.hypot, ma dieci volte più in fretta e uguale su ogni macchina. */
export const lungo = (a: number, b: number, c = 0) => Math.sqrt(a * a + b * b + c * c);
const caso = (ix: number, iz: number) => { let h = Math.imul(ix, 374761393) + Math.imul(iz, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Rumore liscio 0..1, uguale ovunque. */
export function rumore(x: number, z: number): number {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  return mescola(mescola(caso(ix, iz), caso(ix + 1, iz), u), mescola(caso(ix, iz + 1), caso(ix + 1, iz + 1), u), v);
}
/** Una fila di numeri 0..1 che dipende solo dal quadrato: cambiare un posto non rimescola gli altri. */
export function casoDi(ix: number, iz: number, sale: number) { let s = (Math.floor(caso(ix * 3 + sale, iz * 7 - sale) * 2147483645) + 1) % 2147483647; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
