// La Pietra Mistica con lo stesso fuoco e fumo delle magie (docs/39): la scia della caduta, l'impatto, le ondate, la rottura. Le macerie, il cratere e le schegge restano in pietra.ts.
// Niente cerchi disegnati a terra: l'onda è polvere vera che corre via. A terra solo polvere e colore della legge; il fuoco rosso sta in alto, sul punto dell'impatto.
import * as THREE from 'three';
import { Arte, caso } from './arte.ts';

const C = (r: number, g: number, b: number) => new THREE.Color(r, g, b);
const TERRA = C(0.30, 0.215, 0.135), FUMO = C(0.045, 0.035, 0.030), CHIARO = C(1.1, 1.0, 0.85);
/** la tinta di una legge è pensata per brillare: per il fuoco serve più satura e mai sopra 1 */
const fuoco = (c: THREE.Color) => { const m = Math.max(c.r, c.g, c.b, 0.001); const caldo = c.r >= c.b * 2 && c.r > c.g, e = caldo ? 1.55 : 1.45, l = caldo ? 1 : 0.8; return C((c.r / m) ** e * l, (c.g / m) ** e * l, (c.b / m) ** e * l); };
interface P { x: number; y: number; z: number }

export class ArtePietra extends Arte {
  /** la scia: fuoco vicino alla Pietra, fumo nero che resta nel cielo. da, a = dov'era e dov'è: gli sbuffi riempiono il tratto */
  scia_(da: P, a: P, v: P, scia: THREE.Color, k: number) {
    const f = fuoco(scia), d = Math.hypot(a.x - da.x, a.y - da.y, a.z - da.z), n = Math.max(1, Math.min(5, Math.round(d / 2.2)));
    for (let i = 1; i <= n; i++) { const u = i / n, x = da.x + (a.x - da.x) * u, y = da.y + (a.y - da.y) * u, z = da.z + (a.z - da.z) * u; this.boato(x + v.x * 1.2, y + v.y * 1.2 + 1.5, z + v.z * 1.2, caso(2, 2.8) * (1 + 0.35 * k), caso(0.4, 0.6), f, 0.45, 2, 0, [v.x * 5, v.y * 5, v.z * 5]); if (i % 2) this.boato(x + v.x * 3.4 + caso(-0.4, 0.4), y + v.y * 3.4 + 1.5, z + v.z * 3.4 + caso(-0.4, 0.4), caso(2, 3) * (1 + 0.3 * k), caso(1.5, 2.2), FUMO, 1, 2, 0.05, [v.x * 2, v.y * 2 + 0.5, v.z * 2]); }
  }
  /** verso chi guarda: lì di solito c'è l'eroe, e gli sbuffi restano bassi e piccoli */ private verso(s: number, k: number) { return k * this.k.destra.x - s * this.k.destra.z > 0.35; }
  /** polvere e colore che corrono via dal cratere, bassi: è l'onda */
  private corre(p: P, quanti: number, r0: number, v: number, grande: number, c: readonly THREE.Color[], fumo: number, ritardo = 0) { const n = this.quanti(quanti); for (let i = 0; i < n; i++) { const b = ((i + caso(-0.35, 0.35)) / n) * 6.283, s = Math.sin(b), k = Math.cos(b), w = v * caso(0.8, 1.15), q = this.verso(s, k) ? 0.36 : 1; this.boato(p.x + s * r0, this.k.altezza(p.x + s * r0, p.z + k * r0) + grande * 0.42 * q, p.z + k * r0, grande * q * caso(0.75, 1.25), caso(1, 1.6), c[i % c.length], fumo, 0, ritardo + caso(0, 0.06), [s * w, 0.5, k * w]); } }
  /** un filo di luce dice dove cadrà */
  annuncio(p: P, tinta: THREE.Color, sec: number) { const f = fuoco(tinta); for (let i = 0; i < Math.max(1, Math.floor(sec / 0.5)); i++) this.k.tra(i * 0.5, () => { this.tenda(p.x, p.y, p.z, 0.45 + i * 0.12, 15 + i * 2, 0.75, f); this.corre(p, 5, 0.8, 1.8 + i * 0.5, 0.5, [f, TERRA], 0.7); }); }
  cade(p: P, scia: THREE.Color, tinta: THREE.Color, tinta2: THREE.Color, k: number) {
    const f = fuoco(scia), t = fuoco(tinta), r = 1 + 0.45 * k;
    this.palla(p.x, p.y + 1.6, p.z, 5.2 * r, 0.36, f, 0, 0, [0, 0, 0], 1); this.boato(p.x, p.y + 2.4, p.z, 5.4 * r, 1.25, f, 0.6, 2, 0.02, [0, 2.4, 0]); for (let i = 0; i < 6; i++) { const b = i * 1.047 + caso(-0.2, 0.2), s = Math.sin(b), c = Math.cos(b); if (!this.verso(s, c)) this.boato(p.x + s * 1.6, p.y + 1.7, p.z + c * 1.6, caso(2.4, 3.4) * r, caso(0.9, 1.3), i % 2 ? f : t, 0.7, 2, caso(0, 0.08), [s * 5, 2.8, c * 5]); this.vampa(p.x + s * 2.1, p.y - 0.1, p.z + c * 2.1, caso(4, 6.5) * r, caso(0.9, 1.4), i % 2 ? t : f, 0.6, 0.15, 0.05 + i * 0.03); }
    for (let i = 0; i < 4; i++) this.boato(p.x + caso(-1.2, 1.2), p.y + 3.5 + i * 1.3, p.z + caso(-1.2, 1.2), (4.2 + i * 0.7) * r, 2.2 + i * 0.35, i === 1 ? t.clone().multiplyScalar(0.45) : FUMO, 1, 2, 0.16 + i * 0.1, [caso(-0.6, 0.6), 2.4 + i * 0.5, caso(-0.6, 0.6)]);
    this.corre(p, 20, 1.6, 22 + 8 * k, 2.2 * r, [TERRA, TERRA, t], 1); this.corre(p, 14, 1.2, 11, 1.7 * r, [t, TERRA, f], 0.75, 0.09); if (k > 0.1) this.corre(p, 18, 1.6, 34, 2.2 * r, [TERRA, fuoco(tinta2)], 1, 0.2);
    this.raggiera(p.x, p.y + 1.4, p.z, 22, 9 * r, 0.22 * r, 0.6, [f, t, CHIARO], 0, 0.08, 0, -0.05); this.braci(p.x, p.y + 1.6, p.z, 40, 14, f, 0.9); this.tenda(p.x, p.y, p.z, 1.5 * r, 11 + 6 * k, 0.55, t, 0.03);
  }
  ondata(p: P, tinta: THREE.Color, k: number) { const t = fuoco(tinta); this.palla(p.x, p.y + 2.2, p.z, 3 + k, 0.3, t, 0, 0, [0, 0, 0], 1); this.boato(p.x, p.y + 2.6, p.z, 3.8 + k, 1, t, 0.55, 2, 0.02, [0, 1.6, 0]); for (let i = 0; i < 5; i++) { const b = i * 1.257 + caso(-0.3, 0.3); this.vampa(p.x + Math.sin(b) * 1.7, p.y - 0.1, p.z + Math.cos(b) * 1.7, caso(2.6, 4) * (1 + 0.3 * k), caso(0.7, 1), t, 0.6, 0.2, i * 0.03); } this.corre(p, 15, 1.5, 13 + 5 * k, 1.35, [t, TERRA], 0.85); this.raggiera(p.x, p.y + 2.2, p.z, 14, 5.5, 0.14, 0.5, [t, CHIARO], 0, 0.06, 0, -0.1); }
  /** si rompe: esplode da dentro nel colore della legge, poi ogni legge finisce a modo suo */
  rompi(p: P, che: string, scia: THREE.Color, tinta: THREE.Color, tinta2: THREE.Color, k: number) {
    const f = fuoco(scia), t = fuoco(tinta), t2 = fuoco(tinta2), r = 1 + 0.4 * k, su = (x: number) => p.y + x; const nera = che === 'notte' ? 1 : 0;
    this.palla(p.x, su(2), p.z, 5 * r, 0.34, t, 0, 0, [0, 0, 0], 1); this.boato(p.x, su(2.6), p.z, 6.2 * r, 1.5, t, 0.55, 2, 0.02, [0, 2.2, 0]); for (let i = 0; i < 10; i++) { const b = i * 0.628 + caso(-0.2, 0.2), s = Math.sin(b), c = Math.cos(b); if (!this.verso(s, c)) this.boato(p.x + s, su(caso(1.2, 3)), p.z + c, caso(2.6, 3.8) * r, caso(1, 1.6), i % 3 === 0 ? t2 : t, 0.7, 2, 0.04 + caso(0, 0.12), [s * 8, caso(1.5, 4), c * 8]); }
    for (let i = 0; i < 4; i++) this.boato(p.x + caso(-1.5, 1.5), su(4 + i * 1.4), p.z + caso(-1.5, 1.5), (4.6 + i * 0.7) * r, 2.4 + i * 0.4, i === 2 ? t.clone().multiplyScalar(0.45) : FUMO, 1, 2, 0.22 + i * 0.1, [caso(-0.7, 0.7), 2.2 + i * 0.4, caso(-0.7, 0.7)]);
    this.corre(p, 24, 1.4, 26 + 8 * k, 2.3 * r, [TERRA, TERRA, t], 1); this.corre(p, 14, 1.2, 13, 1.8 * r, [t, t2, TERRA], 0.7, 0.1); this.raggiera(p.x, su(2), p.z, 28, 11 * r, 0.26 * r, 0.7, nera ? [t, t2] : [t, t2, CHIARO], nera, 0.1, 0, -0.1); this.braci(p.x, su(2), p.z, 50, 16, t, 0.9);
    if (che === 'anime' || che === 'foglie') { for (let i = 0; i < 9; i++) { const b = i * 0.7, d = caso(0.6, 2.6); this.boato(p.x + Math.sin(b) * d, su(1), p.z + Math.cos(b) * d, caso(0.8, 1.4), caso(1.6, 2.4), i % 2 ? t : t2, 0.4, 2, 0.35 + i * 0.09, [Math.cos(b) * 1.6, 7, -Math.sin(b) * 1.6]); } this.tenda(p.x, p.y, p.z, 2.6, 11, 1.4, t2, 0.2); } // gli spiriti se ne vanno verso l'alto
    else if (che === 'notte') { this.palla(p.x, su(2.2), p.z, 4.5 * r, 1.1, t, 1, 0.12); this.raggiera(p.x, su(2.2), p.z, 26, 8, 0.24, 0.9, [t2, t], 1, 0.3, 0, -0.4); } // il buio si apre
    else if (che === 'eruzione') { for (let i = 0; i < 7; i++) this.vampa(p.x + caso(-0.9, 0.9), p.y, p.z + caso(-0.9, 0.9), caso(9, 15) * r, caso(1.1, 1.8), i % 2 ? f : t, 0.65, 0.1, i * 0.11); } // una bocca di vulcano
    else if (che === 'ferro') this.raggiera(p.x, su(1.8), p.z, 30, 15, 0.12, 0.45, [CHIARO, t], 0, 0.25, 0, -0.1);
    else if (che === 'fulmine') for (let i = 0; i < 4; i++) { this.tenda(p.x + caso(-1, 1), p.y, p.z + caso(-1, 1), 0.7, 28, 0.32, i % 2 ? t2 : t, i * 0.16); this.palla(p.x, su(1), p.z, 3.4, 0.24, t, 0, i * 0.16, [0, 0, 0], 1); }
    else if (che === 'gelo') { this.corre(p, 18, 1.5, 17, 2.6, [C(0.55, 0.66, 0.78), t], 0.9, 0.15); this.raggiera(p.x, su(0.6), p.z, 26, 6, 0.3, 1.3, [CHIARO, t], 0, 0.2, 0, 0.05); }
    else if (che === 'veleno') for (let i = 0; i < 10; i++) { const b = i * 0.63, v = caso(2, 6); this.boato(p.x + Math.sin(b), su(caso(0.8, 2)), p.z + Math.cos(b), caso(2.4, 3.6), caso(2.2, 3.4), t, 0.9, 2, 0.2 + i * 0.05, [Math.sin(b) * v, 0.8, Math.cos(b) * v]); }
  }
}
