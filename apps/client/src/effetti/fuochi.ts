// I fuochi d'artificio: un filo di faville che sale, un attimo di buio, il botto. Solo luce che frena, cade e si raffredda, più un velo di fumo rischiarato: niente disegni.
// Vanno dietro la persona, lontano da chi guarda, così in piazza si vedono interi e non coprono nessuno. Ognuno li vede dalla sua parte.
import * as THREE from 'three';
import { Arte, caso, type Punto } from './arte.ts';
import { type Razzo, SALITA } from './fuochi-tempi.ts';
import { BRACE, FILO, POLVERE, SCINTILLA } from './particelle.ts';

const C = (r: number, g: number, b: number) => new THREE.Color(r, g, b);
/** il colore pieno e quello del cuore, che è sempre un altro: due anelli uno dentro l'altro si leggono anche da lontano */
const TINTE: Record<Razzo['tinta'], readonly [THREE.Color, THREE.Color]> = { oro: [C(1.9, 0.86, 0.16), C(1.7, 0.42, 0.06)], azzurro: [C(0.22, 0.85, 2.1), C(1.5, 1.6, 1.8)], verde: [C(0.30, 1.75, 0.42), C(1.8, 1.0, 0.22)], viola: [C(1.25, 0.34, 2.0), C(0.35, 0.9, 2.0)], bianco: [C(1.7, 1.75, 1.9), C(1.9, 0.9, 0.2)] };
const FUMO = C(0.42, 0.40, 0.44), SCIA = C(1.8, 0.95, 0.35);
/** metri: quanto sale, e quanto si allontana da chi guarda mentre sale */ const ALTO = 18, VIA = 46;

export class ArteFuochi extends Arte {
  /** tutti i razzi di un fuoco, da un punto a terra */
  accendi(razzi: readonly Razzo[], x: number, y: number, z: number) { for (const r of razzi) this.k.tra(r.da, () => this.razzo(r, x, y, z)); }
  private razzo(r: Razzo, x: number, y: number, z: number) {
    const D = this.k.destra, s = Math.hypot(D.x, D.z) || 1, dx = D.x / s, dz = D.z / s, da: Punto = { x: x + dz * 2.5 + dx * r.lato * 0.15, y: y + 0.4, z: z - dx * 2.5 + dz * r.lato * 0.15 }, a: Punto = { x: x + dz * VIA + dx * r.lato, y: y + ALTO * r.alto, z: z - dx * VIA + dz * r.lato }, vx = (a.x - da.x) / SALITA, vz = (a.z - da.z) / SALITA, h = a.y - da.y;
    const quota = (u: number) => da.y + h * (1 - (1 - u) * (1 - u)); /* parte forte e in cima quasi si ferma */
    for (let i = 0; i < 26; i++) { const u = i / 26; this.k.tra(u * SALITA, () => { for (let k = 0; k < 3; k++) this.k.particelle.nasce({ x: da.x + vx * u * SALITA + caso(-0.06, 0.06), y: quota(u), z: da.z + vz * u * SALITA + caso(-0.06, 0.06), vx: vx * 0.12 + caso(-0.5, 0.5), vy: caso(-1.6, -0.2), vz: vz * 0.12 + caso(-0.5, 0.5), durata: caso(0.25, 0.7), colore: SCIA, tipo: SCINTILLA, grandezza: caso(0.03, 0.07), peso: 3, freno: 1 }); this.k.particelle.nasce({ x: da.x + vx * u * SALITA, y: quota(u), z: da.z + vz * u * SALITA, vx: vx * 0.9, vy: (h / SALITA) * 2 * (1 - u) * 0.9, vz: vz * 0.9, durata: 0.09, colore: SCIA, tipo: BRACE, grandezza: 0.07 + 0.25 * u }); }); }
    this.k.tra(SALITA, () => this.scoppia(r, a, y));
  }
  private scoppia(r: Razzo, p: Punto, terra: number) {
    const [fuori, dentro] = TINTE[r.tinta], n = this.quanti(r.botto === 'salice' ? 120 : 170), salice = r.botto === 'salice';
    this.palla(p.x, p.y, p.z, 2.6, 0.16, fuori, 0, 0, [0, 0, 0], 1); this.k.lampo(p.x * 0.35 + p.x * 0.65, terra + 5, p.z, fuori, 16, 0.7);
    for (let i = 0; i < n; i++) {
      // sparsi in modo uguale sulla sfera (spirale), non a caso: così il fiore è tondo
      const c = 1 - (2 * (i + 0.5)) / n, b = i * 2.39996, s = Math.sqrt(1 - c * c); let ux = Math.cos(b) * s, uy = c, uz = Math.sin(b) * s; const cuore = !salice && i % 4 === 0;
      if (r.botto === 'corona') { if (!cuore) { const g = (i / n) * 6.283 * 4; ux = Math.cos(g); uy = Math.sin(g) * 0.36 + Math.cos(g) * 0.14; uz = Math.sin(g) * 0.92; } }
      const v = (salice ? caso(8, 11) : cuore ? caso(6.4, 7.2) : caso(13.6, 15)) * (r.botto === 'corona' && !cuore ? 1.1 : 1), vita = salice ? caso(2.6, 3.9) : caso(1.35, 2.1), col = salice ? (i % 5 ? fuori : dentro) : cuore ? dentro : fuori;
      this.k.particelle.nasce({ x: p.x, y: p.y, z: p.z, vx: ux * v, vy: uy * v + 0.6, vz: uz * v, durata: vita, colore: col, tipo: FILO, grandezza: salice ? 0.10 : 0.13, giro: salice ? 3.2 : 1.7, peso: salice ? 1.7 : 1.25, freno: salice ? 0.95 : 1.55 });
      this.k.particelle.nasce({ x: p.x, y: p.y, z: p.z, vx: ux * v, vy: uy * v + 0.6, vz: uz * v, durata: vita * 0.95, colore: col, tipo: BRACE, grandezza: 0.26, peso: salice ? 1.7 : 1.25, freno: salice ? 0.95 : 1.55 });
    }
    // il crepitio: quando i fili rallentano, puntini bianchi qua e là che si accendono e muoiono
    for (let i = this.quanti(salice ? 70 : 34); i > 0; i--) { const b = caso(0, 6.283), c = caso(-1, 1), s = Math.sqrt(1 - c * c), R = caso(3, salice ? 7.6 : 8.4), q = salice ? caso(1.2, 2.9) : caso(0.8, 1.6); this.k.particelle.nasce({ x: p.x + Math.cos(b) * s * R, y: p.y + c * R - q * q * 0.75, z: p.z + Math.sin(b) * s * R, vx: 0, vy: -0.6, vz: 0, durata: caso(0.08, 0.2), colore: TINTE.bianco[0], tipo: BRACE, grandezza: caso(0.2, 0.36), ritardo: q }); }
    for (let i = 0; i < 5; i++) { const b = caso(0, 6.283); this.k.particelle.nasce({ x: p.x + Math.cos(b), y: p.y + caso(-0.8, 0.8), z: p.z + Math.sin(b), vx: Math.cos(b) * 1.2 + 0.5, vy: caso(-0.2, 0.3), vz: Math.sin(b) * 1.2, durata: caso(2, 3.2), colore: FUMO, tipo: POLVERE, grandezza: caso(1.8, 2.8), freno: 1, ritardo: 0.1 }); }
  }
}
