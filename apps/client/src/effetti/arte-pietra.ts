// La Pietra Mistica con lo stesso fuoco e fumo delle magie (docs/39): la scia della caduta, l'impatto, le ondate, la rottura. Le macerie, il cratere e le schegge restano in pietra.ts.
// Niente cerchi disegnati a terra: l'onda è polvere vera che corre via. A terra solo polvere e colore della legge; il fuoco rosso sta in alto, sul punto dell'impatto.
import * as THREE from 'three';
import type { FormaPericolo } from '@vaelora/protocol';
import { Arte, caso, polvere } from './arte.ts';

const C = (r: number, g: number, b: number) => new THREE.Color(r, g, b);
const TERRA = polvere(0.34, 0.255, 0.165), TERRA2 = polvere(0.25, 0.185, 0.12), FUMO = C(0.045, 0.035, 0.030), CHIARO = C(1.1, 1.0, 0.85);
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
  /** IL COLPO CHE ARRIVA dove prima c'era il segnale di pericolo: riempie proprio quella forma, così si vede che cosa si è schivato. che: 'terra' (polvere e basta) o il modo di una legge */
  colpo(f: FormaPericolo, x: number, z: number, dir: number, che: string, tinta: THREE.Color | null) {
    const c = tinta ? fuoco(tinta) : TERRA, y = this.k.altezza(x, z), p = { x, y, z }, brucia = che === 'eruzione', due = tinta ? [c, c, TERRA] : [TERRA, TERRA2], fumo = brucia ? 0.65 : 0.95;
    const sbuffo = (px: number, pz: number, g: number, rit: number, vx = 0, vz = 0, i = 0) => { const h = this.k.altezza(px, pz); this.boato(px, h + g * 0.45, pz, g * caso(0.8, 1.2), caso(0.7, 1.15), due[i % due.length]!, fumo, 0, rit, [vx, 1.1, vz]); if (brucia && i % 2 === 0) this.vampa(px, h - 0.05, pz, g * caso(1.6, 2.3), caso(0.7, 1), c, 0.6, 0.2, rit); };
    if (f.tipo === 'linea') { const s = Math.sin(dir), k = Math.cos(dir), n = Math.max(3, Math.round(f.lunghezza / 0.62)); for (let i = 0; i < n; i++) { const d = ((i + 0.5) / n) * f.lunghezza, l = caso(-0.3, 0.3) * f.larghezza; sbuffo(x + s * d + k * l, z + k * d - s * l, 0.42 + f.larghezza * 0.16, i * 0.02, s * 2.5, k * 2.5, i); } if (tinta) for (let i = 0; i < 4; i++) this.ago(x + s * i * f.lunghezza * 0.2, y + 0.5, z + k * i * f.lunghezza * 0.2, s, 0.05, k, f.lunghezza * 0.32, 0.09, 0.32, c, 0, i * 0.03); return; /* la terra non manda raggi di luce: quelli solo alle magie */ }
    if (f.tipo === 'cono') { const n = this.quanti(16); for (let i = 0; i < n; i++) { const b = dir + (((i + 0.5) / n) * 2 - 1) * f.angolo * 0.5, s = Math.sin(b), k = Math.cos(b), v = f.raggio * caso(1.8, 2.8); this.boato(x + s * 0.8, y + 0.7, z + k * 0.8, caso(0.8, 1.3) * f.raggio * 0.16, caso(0.7, 1.1), due[i % due.length]!, fumo, 0, caso(0, 0.12), [s * v, 0.4, k * v]); if (tinta && i % 2) this.ago(x + s, y + 0.8, z + k, s, caso(-0.05, 0.12), k, f.raggio * 0.55, 0.1, 0.45, i % 4 === 1 ? CHIARO : c, 0, caso(0, 0.1)); } return; }
    if (f.tipo === 'anello') { const m = (f.interno + f.raggio) / 2, l = f.raggio - f.interno, n = this.quanti(Math.min(38, Math.round(m * 6))); for (let i = 0; i < n; i++) { const b = ((i + caso(-0.3, 0.3)) / n) * 6.283, s = Math.sin(b), k = Math.cos(b), q = this.verso(s, k) ? 0.6 : 1; sbuffo(x + s * m, z + k * m, Math.min(1.5, 0.35 + l * 0.32) * q, caso(0, 0.08), s * 1.5, k * 1.5, i); } return; }
    const R = f.raggio, g = Math.min(1.7, 0.4 + R * 0.22); // cerchio
    if (tinta) this.palla(x, y + 0.35, z, Math.min(3, R * 0.75), 0.24, c, che === 'notte' ? 1 : 0, 0, [0, 0, 0], 1); this.corre(p, 10 + Math.round(R * 2.5), R * 0.35, R * 2, g * 1.15, due, fumo); this.boato(x, y + g * 0.7, z, g * 1.35, 1, due[0]!, fumo, 2, 0.02, [0, 1.6, 0]); if (tinta) { this.raggiera(x, y + 0.25, z, 9, R * 0.95, 0.1, 0.4, [c, CHIARO], che === 'notte' ? 1 : 0, 0.04, 0, 0.02); this.k.lampo(x, y + 1, z, c, 2.4, 0.25); }
    if (brucia) for (let i = 0; i < 5; i++) { const b = i * 1.257 + caso(-0.3, 0.3), d = R * 0.5; this.vampa(x + Math.sin(b) * d, y - 0.05, z + Math.cos(b) * d, R * caso(0.7, 1.05), caso(0.8, 1.2), c, 0.6, 0.15, i * 0.03); }
    else if (che === 'fulmine') { this.tenda(x, y, z, 0.5, 13, 0.3, c); this.tenda(x, y, z, 0.28, 13, 0.22, CHIARO, 0.09); this.braci(x, y + 0.4, z, 14, 6, c); }
    else if (che === 'veleno') for (let i = 0; i < 5; i++) { const b = i * 1.257; this.boato(x + Math.sin(b) * R * 0.4, y + 0.6, z + Math.cos(b) * R * 0.4, g * 1.1, caso(1.4, 2.1), c, 0.85, 2, 0.08, [0, 0.6, 0]); }
    else if (che === 'anime') for (let i = 0; i < 4; i++) { const b = i * 1.571; this.boato(x + Math.sin(b) * R * 0.45, y + 0.4, z + Math.cos(b) * R * 0.45, 0.5, 1.1, c, 0.4, 2, i * 0.04, [Math.cos(b), 4, -Math.sin(b)]); }
  }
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
