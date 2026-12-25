// Dove stanno i pezzi di parete rocciosa: in fila lungo i fianchi ripidi delle conche e sul gradino che chiude la valle vicina. Si vedono e basta: a fermare l'eroe ci pensano già gli appoggi di index.ts.
import { altezzaTerreno, dalSentiero, fuoriConca, zonaDi } from './index.ts';
import { lungo } from './rumore.ts';
import { CRIPTA, oltreBalza } from './terre.ts';

/** `v`: quale dei due pezzi; `y`: quota del piede; `giro` in gradi, il fronte guarda verso chi sta in basso. */
export interface Balza { x: number; z: number; y: number; giro: number; s: number; sy: number; v: 0 | 1; /** quanto si sporge verso il basso o si appoggia al monte, e di lato */ px: number; pz: number }
let fatte: Balza[] | null = null;
export function balze(): Balza[] {
  if (fatte) return fatte; const o: Balza[] = [], celle = new Map<number, Balza[]>(), C = 14, ch = (i: number, j: number) => (i + 64) * 256 + j + 64, h = altezzaTerreno;
  const libero = (x: number, z: number, passo: number) => { const i = Math.floor(x / C), j = Math.floor(z / C); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of celle.get(ch(i + a, j + b)) ?? []) if (lungo(q.x - x, q.z - z) < (passo + 6.8 * q.s) / 2) return false; return true; };
  for (let gx = -168; gx <= 168; gx++) for (let gz = -168; gz <= 168; gz++) {
    const x0 = gx * 3 + (gz & 1), z0 = gz * 3, r = oltreBalza(x0, z0); if (r < 0) continue; const d = fuoriConca(x0, z0), orlo = r > 0.6 && r < 4 && d > 6; if (!orlo && (d < 0.8 || d > 5.2)) continue; if (Math.abs(x0) > 500 || Math.abs(z0) > 500) continue;
    const f = orlo ? oltreBalza : fuoriConca, e = 2.4; let nx = f(x0 + e, z0) - f(x0 - e, z0), nz = f(x0, z0 + e) - f(x0, z0 - e); const l = lungo(nx, nz); if (l < 0.4) continue; nx /= l; nz /= l; const ora = orlo ? r : d;
    const x = x0 - nx * (ora - 1.7), z = z0 - nz * (ora - 1.7), sale = h(x + nx * 5, z + nz * 5) - h(x - nx * 3.4, z - nz * 3.4); if (sale < 2.4 || lungo(x - CRIPTA.x, z - CRIPTA.z) < 14 || (orlo && dalSentiero(x, z) < 11)) continue;
    const v = Math.sin(x * 12.9898 + z * 78.233) * 437.5, c = v - Math.floor(v), s = Math.min(1.6, Math.max(0.5, sale / 6.8)) * (0.92 + 0.2 * c), braci = zonaDi(x, z).id === 'braci' ? 1.08 : 1; if (!libero(x, z, 6.8 * s)) continue;
    const piede = Math.min(h(x - nx * 1.6 - nz * 4.4 * s, z - nz * 1.6 + nx * 4.4 * s), h(x - nx * 1.6 + nz * 4.4 * s, z - nz * 1.6 - nx * 4.4 * s), h(x - nx * 1.6, z - nz * 1.6)), q: Balza = { x, z, y: piede - 0.25, giro: Math.atan2(-nx, -nz) * 180 / Math.PI + (c - 0.5) * 16, s, sy: s * (0.78 + 0.5 * ((c * 7) % 1)) * braci, px: nx * (((c * 17) % 1) * 0.16 - 0.03) + nz * (((c * 29) % 1) - 0.5) * 0.16, pz: nz * (((c * 17) % 1) * 0.16 - 0.03) - nx * (((c * 29) % 1) - 0.5) * 0.16, v: (c * 13) % 1 > 0.6 ? 1 : 0 };
    o.push(q); const k = ch(Math.floor(x / C), Math.floor(z / C)), w = celle.get(k); if (w) w.push(q); else celle.set(k, [q]);
  }
  return (fatte = o);
}
