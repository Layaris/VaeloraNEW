// Le forme delle Pietre Mistiche: ogni legge ha la sua sagoma, la sua materia, le sue incisioni e la sua luce (docs/05). Tutto scolpito qui una volta per legge e poi condiviso.
// Per aggiungerne o cambiarne una si tocca solo la tabella LEGGI in fondo. Qui ci sono solo aspetto e forma: i numeri di gioco stanno in dati/pietre-mistiche.json.
import * as THREE from 'three';
import { rumore } from '@vaelora/mappe';

type Tre = [number, number, number];
const r3 = (x: number, y: number, z: number) => rumore(x + y * 0.71 + 40, z - y * 0.53 + 17);
/** numeri a caso sempre uguali: la stessa Pietra è identica per tutti */
const dado = (seme: number) => { let s = Math.floor(Math.abs(seme) * 7919) % 2147483646 + 1; return (a = 0, b = 1) => { s = (s * 16807) % 2147483647; return a + (s / 2147483647) * (b - a); }; };

interface Posa { p?: Tre; r?: Tre; s?: number | Tre; /** 0 materia della Pietra, 1 seconda materia */ tipo?: number; /** quanto è accesa da dentro, 0..1; con una funzione cambia lungo il pezzo (0 alla radice, 1 in cima) */ caldo?: number | ((v: number) => number); /** superficie morbida (ossa, corna) invece che a scaglie */ liscia?: boolean }
/** Raccoglie i pezzi di una Pietra in una maglia sola: un disegno invece di sei. dato = [ombra di contatto, acceso, seme, materia]. */
class Raccolta {
  pos: number[] = []; nor: number[] = []; dat: number[] = [];
  metti(g: THREE.BufferGeometry, o: Posa = {}) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...(o.p ?? [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.r ?? [0, 0, 0]))), typeof o.s === 'number' ? new THREE.Vector3(o.s, o.s, o.s) : new THREE.Vector3(...(o.s ?? [1, 1, 1])));
    const p = g.attributes.position, n = g.attributes.normal, ix = g.index, q = ix ? ix.count : p.count, nm = new THREE.Matrix3().getNormalMatrix(m), t = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], u = new THREE.Vector3(), w = new THREE.Vector3(), seme = Math.abs(Math.sin((o.p?.[0] ?? 0) * 12.9 + (o.p?.[2] ?? 0) * 78.2 + this.pos.length)); g.computeBoundingBox(); const b = g.boundingBox!, alto = Math.max(1e-3, b.max.y - b.min.y);
    for (let i = 0; i < q; i += 3) {
      const k = [0, 1, 2].map((j) => (ix ? ix.getX(i + j) : i + j)); k.forEach((v, j) => t[j].fromBufferAttribute(p, v).applyMatrix4(m)); if (!o.liscia) u.subVectors(t[1], t[0]).cross(w.subVectors(t[2], t[0])).normalize();
      k.forEach((v, j) => { this.pos.push(t[j].x, t[j].y, t[j].z); if (o.liscia) u.fromBufferAttribute(n, v).applyMatrix3(nm).normalize(); this.nor.push(u.x, u.y, u.z); const a = Math.min(1, Math.max(0, (t[j].y + 0.1) / 1.1)), v0 = (p.getY(v) - b.min.y) / alto; this.dat.push(0.30 + 0.70 * a * (2 - a), typeof o.caldo === 'function' ? o.caldo(v0) : o.caldo ?? 0, seme, o.tipo ?? 0); });
    }
    return this;
  }
  get vuota() { return !this.pos.length; }
  /** `sospesa`: non tocca terra, quindi niente ombra né terriccio in basso */ fatta(sospesa = false) { if (sospesa) for (let i = 0; i < this.dat.length; i += 4) { this.dat[i] = 1; this.dat[i + 3] += 2; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('dato', new THREE.Float32BufferAttribute(this.dat, 4)); g.computeBoundingSphere(); return g; }
}

// ---- i mattoni
/** Scheggia di roccia a piani spezzati, che si stringe verso l'alto. */
function scheggia(alta: number, larga: number, seme: number, fine = 9): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(1, fine), p = g.attributes.position, v = new THREE.Vector3(), piani: THREE.Vector4[] = []; // tagli netti: danno le facce grandi della roccia vera
  for (let i = 0; i < 15; i++) { const a = i * 2.399 + seme, q = Math.sin(i * 1.7 + seme * 3) * 0.75; piani.push(new THREE.Vector4(Math.cos(a), q, Math.sin(a), 0.60 + 0.26 * r3(i * 1.3 + seme, 0, i * 2.1)).normalize()); }
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize(); let r = 1.25; for (const w of piani) { const d = v.x * w.x + v.y * w.y + v.z * w.z; if (d > 0.02) r = Math.min(r, (w.w * 1.02) / d); }
    r *= 1 + (r3(v.x * 3 + seme, v.y * 3, v.z * 3) - 0.5) * 0.14 + (r3(v.x * 9, v.y * 9 + seme, v.z * 9) - 0.5) * 0.07; const t = v.y * r * 0.5 + 0.5, stretta = 1 - 0.58 * Math.pow(Math.max(0, t), 1.6);
    p.setXYZ(i, v.x * r * larga * stretta + Math.pow(Math.max(0, t), 2) * larga * 0.25 * Math.sin(seme * 5), (t - 0.12) * alta, v.z * r * larga * stretta);
  }
  return g;
}
/** Masso tondeggiante, senza punta. */
function masso(raggio: number, seme: number, fine = 5, schiaccia = 0.8): THREE.BufferGeometry { const g = new THREE.IcosahedronGeometry(1, fine), p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const r = raggio * (0.86 + 0.34 * r3(v.x * 1.6 + seme, v.y * 1.6, v.z * 1.6) + 0.10 * r3(v.x * 5, v.y * 5 + seme, v.z * 5)); p.setXYZ(i, v.x * r, v.y * r * schiaccia, v.z * r); } return g; }
/** Corno, costola, radice: un tubo che si assottiglia lungo una curva. */
function corno(punti: Tre[], raggio: number, seme: number, punta = 0.06, nodi = 0.12, piatto = 1): THREE.BufferGeometry {
  const c = new THREE.CatmullRomCurve3(punti.map((q) => new THREE.Vector3(...q))), n = raggio < 0.06 ? 3 : raggio < 0.15 ? 7 : 17, m = raggio < 0.06 ? 4 : raggio < 0.15 ? 5 : 8, f = c.computeFrenetFrames(n, false), pos: number[] = [], ix: number[] = [], v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) { const t = i / n, o = c.getPointAt(t), r = raggio * Math.max(punta, Math.pow(1 - t, 0.72)) * (1 + nodi * (r3(t * 9 + seme, 0, 3) - 0.5) * 2); for (let j = 0; j < m; j++) { const a = (j / m) * Math.PI * 2, q = 1 + 0.16 * (r3(Math.cos(a) * 2 + seme, t * 6, Math.sin(a) * 2) - 0.5); v.copy(o).addScaledVector(f.normals[i], Math.cos(a) * r * q).addScaledVector(f.binormals[i], Math.sin(a) * r * q * piatto); pos.push(v.x, v.y, v.z); if (i < n) { const k = i * m + j, h = i * m + (j + 1) % m; ix.push(k, h, k + m, h, h + m, k + m); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
/** Canna di basalto: sei lati, spigoli rotti, cima tagliata di sbieco. */
function canna(raggio: number, alta: number, seme: number): THREE.BufferGeometry { const g = new THREE.CylinderGeometry(raggio * 0.94, raggio * 1.08, alta, 6, 7).toNonIndexed(), p = g.attributes.position, d = dado(seme), sx = d(-0.35, 0.35), sz = d(-0.35, 0.35), giro = d(0, 6); for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i) + alta / 2, z = p.getZ(i); const k = Math.round((y / alta) * 7), l = 1 + (r3(Math.round(x * 9) + seme, k * 1.9, Math.round(z * 9)) - 0.5) * 0.13, a = giro; if (y > alta * 0.99) y += x * sx + z * sz; const e = (k % 3 === 0 ? 0.96 : 1) * l; [x, z] = [(x * Math.cos(a) - z * Math.sin(a)) * e, (x * Math.sin(a) + z * Math.cos(a)) * e]; p.setXYZ(i, x, y, z); } return g; }
/** Cristallo a sei facce con la punta. */
function cristallo(raggio: number, alto: number, seme: number, facce = 6): THREE.BufferGeometry { const d = dado(seme), pos: number[] = [], giri = [[0, 0.72], [0.14, 1], [0.66 + d(0, 0.1), 0.86], [1, 0]], v = (i: number, k: number): Tre => { const a = (i / facce) * 6.283 + seme, r = raggio * giri[k][1] * (0.86 + 0.28 * r3(i % facce + seme, 0, 4)); return [Math.cos(a) * r + (k === 3 ? raggio * 0.2 * Math.sin(seme * 3) : 0), alto * giri[k][0] * (k === 2 ? 0.94 + 0.12 * r3(i % facce, seme, 2) : 1), Math.sin(a) * r]; }; for (let i = 0; i < facce; i++) for (let k = 0; k < 3; k++) { const a = v(i, k), b = v(i + 1, k), c = v(i, k + 1), e = v(i + 1, k + 1); pos.push(...a, ...c, ...b); if (k < 2) pos.push(...b, ...c, ...e); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; }
/** Falce o anello di pietra: una lama curva nel piano verticale, affilata fuori, che si assottiglia alle punte. `da` e `a` in gradi, 0 in alto. */
function falce(raggio: number, da: number, a: number, largo: number, spesso: number, seme: number, punte = true): THREE.BufferGeometry {
  const n = 44, sez = [[0.62, 0], [0.25, 0.75], [-0.35, 1], [-0.62, 0.35], [-0.62, -0.35], [-0.35, -1], [0.25, -0.75]], m = sez.length, pos: number[] = []; const v = (i: number, j: number): Tre => { const t = i / n, w = (da + (a - da) * t) * Math.PI / 180, k = punte ? Math.pow(Math.max(0, Math.sin(Math.PI * t)), 0.62) : 1, q = 1 + (r3(Math.round(t * 17) + seme, j, 1) - 0.5) * 0.20, [u, s] = sez[j % m], r = raggio + u * largo * k * q; return [Math.sin(w) * r, Math.cos(w) * r, s * spesso * 0.5 * (0.10 + 0.9 * k) * q]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const A = v(i, j), B = v(i + 1, j), C = v(i, j + 1), D = v(i + 1, j + 1); pos.push(...A, ...C, ...B, ...B, ...C, ...D); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
/** Blocco squadrato con gli spigoli rotti (sale, ferro). */
function blocco(x: number, y: number, z: number, seme: number, rotto = 0.10): THREE.BufferGeometry { const g = new THREE.BoxGeometry(x, y, z, 5, 5, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i) / x * 2, b = p.getY(i) / y * 2, c = p.getZ(i) / z * 2, o = [a, b, c].filter((q) => Math.abs(q) > 0.95).length, k = o > 1 ? 1 - rotto * (0.4 + 1.3 * r3(a * 3 + seme, b * 3, c * 3)) : 1; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } return g; }

// ---- le leggi
export interface Pianta { /** il corpo che resta fino alla fine */ base: Raccolta; /** pezzi che si staccano alla terza e alla quinta ondata */ stacca: [Raccolta, Raccolta]; /** quello che galleggia e gira attorno all'asse */ vola: Raccolta }
export type Spettacolo = 'terra' | 'anime' | 'notte' | 'eruzione' | 'ferro' | 'fulmine' | 'gelo' | 'veleno' | 'foglie';
export interface Legge {
  livello: number; tinta: Tre; tinta2?: Tre; /** colori delle due materie, prima della luce */ A: Tre; B: Tre; /** ruvido e metallo delle due materie */ sup: [number, number, number, number];
  /** quanto valgono le incisioni: vene, rune, fessure di fuoco, stelle */ segni: [number, number, number, number]; /** pori e striature d'osso */ pori?: number; /** disegni incisi, se non sono quelli del suo spettacolo */ segno?: [number, number]; /** quanti riquadri restano senza disegno, 0..1 */ radi?: number; /** quanto è rimpicciolita tutta la figura */ misura?: number; /** quello che si posa in cima (muschio, neve, cenere) e quanto */ posa?: [number, number, number, number];
  /** testa della scia che cade */ scia: Tre; che: Spettacolo; /** altezza del centro di ciò che galleggia e giri al secondo */ asse?: [number, number]; forma: (o: Pianta) => void;
}
const FUOCO: Tre = [1.9, 0.48, 0.05];
/** Sassi della stessa materia piantati attorno al piede. */
const piede = (o: Pianta, seme: number, quanti: number, raggio: number, tipo = 1, s = 1) => { const d = dado(seme); for (let i = 0; i < quanti; i++) { const a = (i / quanti) * 6.283 + d(-0.3, 0.3), r = raggio * d(0.82, 1.18); o.base.metti(scheggia(d(0.6, 1.25) * s, d(0.28, 0.5) * s, seme + i * 1.7, 3), { p: [Math.sin(a) * r, -0.12, Math.cos(a) * r], r: [Math.cos(a) * 0.55, i, -Math.sin(a) * 0.55], tipo }); } };

export const LEGGI: Record<string, Legge> = {
  branco: { livello: 5, tinta: [0.30, 1.25, 0.28], A: [0.026, 0.024, 0.032], B: [0.030, 0.034, 0.024], sup: [0.62, 0.15, 0.8, 0], segni: [1, 0.25, 0, 0], posa: [0.055, 0.075, 0.020, 0.7], scia: FUOCO, che: 'terra',
    forma: (o) => { ([[5.2, 1.35, 0, 0, 0.08, 1], [3.3, 0.8, 1.25, 0.3, -0.40, 2.3], [2.7, 0.74, -1.15, 0.5, 0.48, 4.1], [2, 0.62, 0.2, -1.25, 0.3, 5.7]] as const).forEach(([h, l, x, z, i, s], k) => (k === 1 ? o.stacca[1] : k === 3 ? o.stacca[0] : o.base).metti(scheggia(h, l, s, k ? 7 : 9), { p: [x, -0.25, z], r: [z * 0.28, s, i] })); piede(o, 7.9, 4, 1.5); } },
  zanna: { livello: 10, tinta: [1.6, 0.66, 0.08], A: [0.060, 0.038, 0.022], B: [0.30, 0.215, 0.11], sup: [0.58, 0.05, 0.42, 0], segni: [0.8, 0.5, 0, 0], posa: [0.09, 0.065, 0.035, 0.5], scia: FUOCO, che: 'terra',
    forma: (o) => { o.base.metti(scheggia(4.2, 1.2, 1.4), { p: [0, -0.25, 0], r: [0, 1, 0.05] }).metti(scheggia(2.2, 0.8, 5.2, 6), { p: [-0.8, -0.25, -0.7], r: [-0.3, 2, 0.3] }); ([[1, 0.7, 1], [-1, 0.6, 0.9], [0.35, -1.15, 0.72], [-0.55, 1.2, 0.62]] as const).forEach(([x, z, s], k) => (k === 2 ? o.stacca[0] : k === 1 ? o.stacca[1] : o.base).metti(corno([[x * 1.0, -0.3, z], [x * 1.85, 0.9 * s, z * 1.5], [x * 1.75, 2.3 * s, z * 1.35], [x * 0.95, 3.5 * s, z * 0.75]], 0.36 * s, k * 3.1), { tipo: 1, liscia: true })); piede(o, 3.3, 5, 1.5, 0); } },

  // ossa vere, non roccia: una cassa toracica che esce da terra, col teschio cornuto in cima, e stringe il cuore della Pietra
  osso: { livello: 15, tinta: [1.25, 0.86, 0.34], tinta2: [1.35, 1.0, 0.5], A: [0.245, 0.195, 0.130], B: [0.040, 0.033, 0.030], sup: [0.92, 0, 0.6, 0.1], segni: [0, 0.55, 0, 0], pori: 1, misura: 0.84, posa: [0.10, 0.080, 0.050, 0.25], scia: [1.7, 1.25, 0.55], che: 'anime',
    forma: (o) => {
      o.base.metti(scheggia(3.7, 0.80, 2.2, 6), { p: [0, -0.2, 0.12], r: [0, 0.4, 0.03], tipo: 1, caldo: (v) => 0.05 * v }).metti(scheggia(1.9, 0.5, 4.4, 5), { p: [0.45, -0.2, 0.45], r: [0.15, 0, -0.22], tipo: 1 }); // il cuore scuro con le rune
      const schiena = (t: number): Tre => [0.05 * Math.sin(t * 4), 0.1 + t * 4.0, -1.02 + 1.05 * t * t]; o.base.metti(corno([schiena(-0.06), schiena(0.2), schiena(0.45), schiena(0.7), schiena(0.9), schiena(1.0)], 0.21, 3, 0.62, 0.05), { liscia: true });
      for (let k = 0; k < 12; k++) { const t = k / 11, [x, y, z] = schiena(t), g = 0.36 - 0.12 * t; o.base.metti(masso(g, k * 2.3, 2, 0.62), { p: [x, y, z], r: [-0.55 * t, k, 0], liscia: true }).metti(corno([[x, y, z - g * 0.5], [x, y + 0.05, z - g * 1.5], [x, y - 0.20, z - g * 2.3]], 0.145 - 0.04 * t, k), { liscia: true }); } // vertebre a contatto, con la loro spina
      for (let k = 0; k < 6; k++) for (const l of [-1, 1]) { const s = 1.02 - 0.095 * k, y = 0.80 + k * 0.56, z = -0.95 + 0.13 * k; if (k === 2 && l === 1) { o.base.metti(corno([[0.1, y, z], [1.05, y + 0.30, z + 0.10], [1.55, y + 0.15, z + 0.65]], 0.23, 8, 0.7), { liscia: true }); continue; } // una costola è spezzata
        (k === 4 && l === 1 ? o.stacca[1] : k === 1 && l === -1 ? o.stacca[0] : o.base).metti(corno([[l * 0.08, y, z], [l * 1.15 * s, y + 0.30, z + 0.02], [l * 1.72 * s, y + 0.14, 0.10], [l * 1.62 * s, y - 0.12, 0.92 * s], [l * 0.92 * s, y - 0.24, 1.55 * s]], 0.33 - 0.026 * k, k * 3 + l, 0.12, 0.10, 0.62), { liscia: true }); }
      const T: Tre = [0, 4.45, 0.42]; o.base.metti(corno([schiena(0.88), schiena(1), [0, 4.22, 0.16], [0, 4.40, 0.34]], 0.30, 9, 0.85, 0.05), { liscia: true }); for (let k = 0; k < 3; k++) o.base.metti(masso(0.31, k + 60, 2, 0.6), { p: [0, 4.02 + k * 0.13, 0.02 + k * 0.10], r: [-0.7, k, 0], liscia: true }); // il collo arriva fin dentro il cranio
      o.base.metti(masso(0.56, 5.5, 5, 0.86), { p: T, r: [0.25, 0, 0], s: [0.92, 1, 1.12], liscia: true }).metti(masso(0.36, 2.2, 4, 0.72), { p: [0, 4.13, 1.06], r: [0.42, 0, 0], s: [0.74, 0.95, 1.55], liscia: true }).metti(masso(0.27, 7.2, 3, 0.42), { p: [0, 3.80, 0.86], r: [0.62, 0, 0], s: [0.9, 1, 1.6], liscia: true }); // cranio, muso, mandibola
      for (const l of [-1, 1]) { o.base.metti(masso(0.235, 3, 3, 0.95), { p: [l * 0.27, 4.40, 0.89], tipo: 1 }).metti(masso(0.048, 4, 2, 0.9), { p: [l * 0.275, 4.39, 1.095], tipo: 1, caldo: 0.85 }).metti(masso(0.075, l + 9, 2, 0.7), { p: [l * 0.10, 4.10, 1.50], r: [0.5, 0, l * 0.5], tipo: 1 }).metti(corno([[l * 0.10, 4.63, 0.98], [l * 0.30, 4.66, 0.99], [l * 0.50, 4.52, 0.84]], 0.10, 6 + l, 0.5), { liscia: true }); // orbite accese sotto l'arcata
        o.base.metti(corno([[l * 0.34, 4.68, 0.30], [l * 0.95, 4.95, 0.10], [l * 1.35, 5.45, 0.20], [l * 1.18, 6.05, 0.62], [l * 0.78, 6.35, 0.95]], 0.25, 40 + l, 0.05, 0.16), { liscia: true }); }
      for (let i = 0; i < 6; i++) o.base.metti(corno([[(i - 2.5) * 0.085, 3.94, 1.36], [(i - 2.5) * 0.085, 3.82, 1.40], [(i - 2.5) * 0.08, 3.70, 1.36]], 0.045, i, 0.2), { liscia: true }); // denti
      piede(o, 11.3, 6, 1.75, 1, 0.8); const d = dado(77); for (let i = 0; i < 6; i++) { const a = d(0, 6.28), r = d(1.6, 2.4); o.base.metti(corno([[0, -0.2, 0], [d(-0.2, 0.2), d(0.4, 0.8), 0], [d(-0.4, 0.4), d(0.8, 1.3), d(-0.3, 0.3)]], d(0.10, 0.145), i, 0.3), { p: [Math.sin(a) * r, 0, Math.cos(a) * r], r: [Math.cos(a) * 0.5, a, 0], liscia: true }); }
    } },

  // una luna nera in piedi, lucida come vetro, con un cuore di cristallo che galleggia nel suo incavo
  crepuscolo: { radi: 0.62, livello: 20, tinta: [0.42, 0.40, 1.75], tinta2: [0.85, 0.35, 1.5], A: [0.018, 0.021, 0.046], B: [0.055, 0.060, 0.115], sup: [0.24, 0.35, 0.14, 0.2], segni: [0.12, 0.5, 0, 1.3], posa: [0.03, 0.03, 0.05, 0.2], scia: [0.75, 0.55, 2.0], che: 'notte', asse: [2.72, 0.09],
    forma: (o) => {
      o.base.metti(falce(1.72, -205, 62, 1.12, 0.98, 3.1), { p: [0.12, 2.62, 0], r: [0, 0.12, 0.05] }); o.base.metti(falce(1.06, -190, 40, 0.18, 0.30, 6.2), { p: [0.12, 2.68, 0], r: [0, 0.12, 0.05], tipo: 1, caldo: 0.55 }); // filo di luce lungo il bordo interno
      o.base.metti(masso(1.15, 4.4, 5, 0.62), { p: [0, 0.10, 0] }).metti(scheggia(1.7, 0.6, 9.1, 5), { p: [-1.15, -0.2, 0.45], r: [0.1, 1, 0.45] }); o.stacca[0].metti(scheggia(2.1, 0.55, 2.7, 6), { p: [1.35, -0.2, 0.3], r: [0.1, 2, -0.42] }); o.stacca[1].metti(scheggia(1.5, 0.5, 6.3, 5), { p: [-0.3, -0.2, -1.2], r: [-0.4, 0, 0.1] });
      o.vola.metti(cristallo(0.30, 0.78, 1.7), { p: [0, 0, 0], tipo: 1, caldo: (v) => 0.75 - 0.5 * v }).metti(cristallo(0.30, 0.62, 1.7), { p: [0, 0.02, 0], r: [Math.PI, 0, 0], tipo: 1, caldo: (v) => 0.75 - 0.5 * v }); const d = dado(5); for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283, r = d(2.35, 2.8); o.vola.metti(cristallo(d(0.07, 0.17), d(0.35, 0.85), i * 1.3, 5), { p: [Math.sin(a) * r, d(-0.75, 0.75), Math.cos(a) * r], r: [d(-0.5, 0.5), 0, d(-0.5, 0.5)], tipo: 0, caldo: 0.10 }); }
      piede(o, 8.8, 5, 1.65, 0, 0.75);
    } },

  // canne di basalto attorno a una bocca di fuoco: tra l'una e l'altra si vede la lava
  brace: { livello: 25, tinta: [1.75, 0.42, 0.05], tinta2: [1.9, 0.95, 0.22], A: [0.030, 0.025, 0.024], B: [0.040, 0.012, 0.006], sup: [0.86, 0, 0.6, 0], segni: [0, 0, 0.95, 0], posa: [0.085, 0.078, 0.074, 0.55], scia: [2.1, 0.70, 0.08], che: 'eruzione',
    forma: (o) => {
      const d = dado(25), R = 0.46; o.base.metti(new THREE.SphereGeometry(1.2, 14, 9), { p: [0, 1.15, 0], s: [1, 1.12, 1], tipo: 1, caldo: (v) => 1.0 - 0.3 * v }); // il cuore fuso
      for (let q = -3; q <= 3; q++) for (let r = -3; r <= 3; r++) { const l = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)); if (l === 0 || l > 3) continue; const x = R * 1.82 * (q + r / 2), z = R * 1.575 * r, verso = Math.atan2(x, z), alta = [0, 4.5, 3.2, 1.35][l] * (0.72 + 0.42 * r3(q * 3.1 + 4, 0, r * 2.7)) * (1 + 0.22 * Math.cos(verso - 2.6)); if (l === 3 && d() < 0.42) continue; const k = l === 2 && q === 2 ? 1 : l === 2 && r === -2 && q === 0 ? 2 : 0;
        (k ? o.stacca[k - 1] : o.base).metti(canna(R * d(0.86, 0.98), alta, q * 7 + r), { p: [x, -0.2, z], r: [Math.cos(verso) * 0.055 * l, 0, -Math.sin(verso) * 0.055 * l], caldo: (v) => 0.16 * Math.pow(1 - v, 5) }); }
      piede(o, 2.9, 7, 2.15, 0, 0.7);
    } },

  // un uovo di lastre chiodate, chiuso da fasce
  ferro: { radi: 0.66, livello: 30, tinta: [0.75, 1.0, 1.35], A: [0.115, 0.120, 0.135], B: [0.075, 0.050, 0.034], sup: [0.36, 0.95, 0.55, 0.8], segni: [0, 1, 0, 0], posa: [0.10, 0.052, 0.024, 0.45], scia: [1.5, 1.1, 0.7], che: 'ferro',
    forma: (o) => { // lastre di corazza piantate a terra attorno a un cuore rovente, strette da due cerchi battuti
      o.base.metti(scheggia(3.9, 0.72, 5.1, 7), { p: [0, -0.2, 0], tipo: 1, caldo: 0.35 });
      for (let k = 0; k < 7; k++) { const a = k * 0.8976, alta = [3.9, 3.0, 4.6, 2.7, 3.6, 4.2, 3.1][k], q = k === 1 ? o.stacca[0] : k === 4 ? o.stacca[1] : o.base, r = 0.98; q.metti(blocco(0.92, alta, 0.26, k + 2, 0.16), { p: [Math.sin(a) * r, alta / 2 - 0.3, Math.cos(a) * r], r: [-0.13 * Math.cos(a), a, 0.13 * Math.sin(a)] }).metti(cristallo(0.52, 0.95, k, 4), { p: [Math.sin(a) * (r - 0.06 * alta), alta - 0.62, Math.cos(a) * (r - 0.06 * alta)], r: [-0.13 * Math.cos(a), a, 0.13 * Math.sin(a)], s: [1, 1, 0.30] });
        for (const y of [0.55, 1.75]) q.metti(masso(0.12, k + y, 2, 0.8), { p: [Math.sin(a + 0.3) * (1.24 - 0.13 * y), y, Math.cos(a + 0.3) * (1.24 - 0.13 * y)], tipo: 1 }).metti(masso(0.12, k + y + 3, 2, 0.8), { p: [Math.sin(a - 0.3) * (1.24 - 0.13 * y), y, Math.cos(a - 0.3) * (1.24 - 0.13 * y)], tipo: 1 }); }
      for (const [y, r] of [[1.15, 1.20], [2.35, 1.05]]) o.base.metti(new THREE.TorusGeometry(r, 0.13, 5, 14), { p: [0, y, 0], r: [Math.PI / 2 + 0.05, 0, 0], tipo: 1 }); piede(o, 5, 7, 1.75); } },
  // guglie a zigzag, come fulmini piantati a terra
  tuono: { livello: 35, tinta: [1.7, 1.45, 0.20], tinta2: [1.1, 1.15, 1.0], A: [0.045, 0.045, 0.060], B: [0.16, 0.14, 0.06], sup: [0.40, 0.5, 0.25, 0.4], segni: [1.5, 0.3, 0, 0], scia: [1.9, 1.7, 0.6], che: 'fulmine', asse: [3.4, 0.22],
    forma: (o) => { // saette di pietra scura: blocchi spezzati a zigzag che si reggono uno sull'altro, col filo acceso
      const saetta = (x: number, z: number, s: number, k: Raccolta, e: number, giro: number) => { let u = x, y = -0.35; const n = 5; for (let i = 0; i < n; i++) { const v = (i % 2 ? 1 : -1) * 0.46, h = (1.45 - i * 0.16) * s, l = (0.98 - i * 0.17) * s; k.metti(blocco(l, h * 1.42, l * 0.72, e + i, 0.24), { p: [u - Math.sin(v) * h * 0.5, y + Math.cos(v) * h * 0.5, z], r: [0, giro, v], caldo: (q) => (i === n - 1 ? 0.07 * q : 0) }); u -= Math.sin(v) * h; y += Math.cos(v) * h * 0.90; } k.metti(cristallo(0.24 * s, 1.5 * s, e, 5), { p: [u, y - 0.25 * s, z], r: [0, 0, 0.30], tipo: 1, caldo: 0.18 }); };
      saetta(0.1, 0, 1.08, o.base, 1, 0.2); saetta(1.25, 0.35, 0.60, o.stacca[1], 4, -0.3); saetta(-1.2, 0.5, 0.52, o.stacca[0], 7, 0.5); saetta(0.2, -1.05, 0.46, o.base, 9, 0.1);
      for (let i = 0; i < 6; i++) { const a = i * 1.047; o.vola.metti(cristallo(0.11, 0.62, i, 5), { p: [Math.sin(a) * 1.25, (i % 2) * 0.55 - 0.3, Math.cos(a) * 1.25], r: [0.25 * Math.cos(a), 0, -0.25 * Math.sin(a)], tipo: 0, caldo: 0.10 }); } piede(o, 6, 7, 1.6, 0); } },
  // due monoliti dei due regni, uno contro l'altro
  confine: { livello: 40, tinta: [1.6, 0.16, 0.14], tinta2: [0.75, 0.20, 1.6], A: [0.050, 0.030, 0.036], B: [0.16, 0.13, 0.12], sup: [0.5, 0.2, 0.4, 0.3], segni: [0.2, 1.5, 0, 0], scia: [1.8, 0.35, 0.8], che: 'notte', asse: [2.6, 0.3],
    forma: (o) => { for (const l of [-1, 1]) o.base.metti(blocco(1.05, 4.9, 1.25, l * 3, 0.16), { p: [l * 1.12, 2.1, 0], r: [0, l * 0.12, l * 0.15] }).metti(cristallo(0.62, 1.2, l * 2, 4), { p: [l * 0.76, 4.45, 0], r: [0, 0.78, l * 0.15] }); o.stacca[0].metti(blocco(0.7, 1.7, 0.7, 5, 0.2), { p: [-1.9, 0.6, 0.6], r: [0.2, 0.5, 0.3] }); o.stacca[1].metti(blocco(0.7, 2.0, 0.7, 6, 0.2), { p: [1.9, 0.7, -0.5], r: [-0.2, 0.2, -0.3] }); o.vola.metti(masso(0.42, 2, 4, 1), { tipo: 1, caldo: 0.8 }).metti(falce(0.78, 0, 359, 0.14, 0.16, 2, false), { r: [1.2, 0, 0.3], caldo: 0.3 }); piede(o, 9, 7, 1.8, 0); } },
  // un mucchio di cubi di sale
  sale: { livello: 45, tinta: [1.3, 0.72, 0.80], A: [0.40, 0.29, 0.28], B: [0.47, 0.40, 0.37], sup: [0.22, 0, 0.35, 0], segni: [0.35, 0.3, 0, 0], posa: [0.50, 0.46, 0.44, 0.35], scia: [1.6, 1.0, 1.0], che: 'gelo',
    forma: (o) => { const d = dado(45); for (let i = 0; i < 17; i++) { const s = i < 5 ? 1.7 - i * 0.14 : d(0.45, 1.05), a = i * 2.4, r = i < 5 ? 0.12 * i : d(0.9, 1.7); (i === 7 ? o.stacca[0] : i === 9 ? o.stacca[1] : o.base).metti(blocco(s, s, s, i, 0.06), { p: [Math.sin(a) * r, i < 5 ? 0.6 + i * 0.86 : d(0.1, 1.5), Math.cos(a) * r], r: [d(-0.35, 0.35), a, d(-0.35, 0.35)], caldo: 0.03, tipo: i % 2 }); } } },
  // sacche gonfie e lucide
  veleno: { livello: 50, tinta: [0.55, 1.6, 0.10], A: [0.035, 0.055, 0.022], B: [0.085, 0.145, 0.018], sup: [0.24, 0, 0.13, 0], segni: [0.9, 0, 0, 0], scia: [0.9, 1.7, 0.2], che: 'veleno',
    forma: (o) => { // spine nere che si chiudono su un grappolo di cristalli velenosi
      o.base.metti(scheggia(2.5, 1.05, 3.3, 7), { p: [0, -0.3, 0] }); for (let i = 0; i < 9; i++) { const a = i * 2.399, r = i ? 0.30 + 0.07 * i : 0, h = 2.3 - 0.17 * i; o.base.metti(cristallo(0.36 - 0.018 * i, h, i + 3, 6), { p: [Math.sin(a) * r, 0.9 + 0.05 * (i % 3), Math.cos(a) * r], r: [Math.cos(a) * r * 0.62, i, -Math.sin(a) * r * 0.62], tipo: 1, caldo: (v) => 0.05 + 0.30 * v }); }
      for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.2, k = i === 2 ? o.stacca[0] : i === 6 ? o.stacca[1] : o.base, h = 2.5 + 1.0 * ((i * 7) % 3) / 2, x = Math.sin(a), z = Math.cos(a); k.metti(corno([[x * 1.05, -0.3, z * 1.05], [x * 1.85, 0.9, z * 1.85], [x * 1.65, h * 0.72, z * 1.65], [x * 0.75, h, z * 0.75]], 0.30, i, 0.05, 0.20), {}); for (let j = 0; j < 3; j++) { const t = 0.35 + j * 0.55; k.metti(corno([[x * (1.55 + 0.1 * j), t, z * (1.55 + 0.1 * j)], [x * (1.95 + 0.1 * j), t + 0.20, z * (1.95 + 0.1 * j)], [x * (2.15 + 0.1 * j), t + 0.48, z * (2.15 + 0.1 * j)]], 0.085, i + j, 0.05), {}); } }
      for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.5; o.base.metti(masso(0.20 + 0.05 * (i % 3), i, 3, 0.55), { p: [Math.sin(a) * 1.5, 0.02, Math.cos(a) * 1.5], tipo: 1, caldo: 0.20, liscia: true }); } piede(o, 8, 6, 1.9); } },
  // un ventaglio di lame di ghiaccio
  brina: { livello: 55, tinta: [0.45, 1.05, 1.6], A: [0.20, 0.33, 0.42], B: [0.42, 0.58, 0.68], sup: [0.10, 0, 0.06, 0], segni: [0.7, 0.2, 0, 0], posa: [0.72, 0.80, 0.86, 0.9], scia: [0.8, 1.3, 1.9], che: 'gelo',
    forma: (o) => { const d = dado(55); for (let i = 0; i < 15; i++) { const a = (i / 15) * 6.283 * 2.4, e = i < 7 ? (i - 3) * 0.30 : d(-0.95, 0.95), h = i < 7 ? 4.9 - Math.abs(i - 3) * 0.62 : d(1.2, 2.2); (i === 0 ? o.stacca[0] : i === 6 ? o.stacca[1] : o.base).metti(cristallo(i < 7 ? 0.50 : 0.28, h, i * 1.3), { p: [i < 7 ? (i - 3) * 0.24 : Math.sin(a) * 1.1, -0.25, i < 7 ? 0.1 * Math.sin(i * 2) : Math.cos(a) * 1.1], r: [i < 7 ? Math.sin(i) * 0.14 : Math.cos(a) * 0.7, 0, i < 7 ? -e : -Math.sin(a) * 0.7], tipo: i % 2, caldo: (v) => 0.22 * (1 - v) }); } } },
  // schegge in volo a spirale attorno a uno stelo
  tormenta: { livello: 60, tinta: [0.85, 1.15, 1.6], A: [0.12, 0.15, 0.20], B: [0.26, 0.32, 0.40], sup: [0.35, 0.2, 0.15, 0], segni: [0.4, 0.8, 0, 0], posa: [0.75, 0.80, 0.86, 0.8], scia: [1.2, 1.5, 1.9], che: 'gelo', asse: [2.6, 0.55],
    forma: (o) => { // una colonna di ghiaccio torta dal vento: le lame ci crescono sopra a spirale e puntano tutte nello stesso verso
      o.base.metti(scheggia(4.7, 0.74, 3), { p: [0, -0.2, 0], r: [0, 0, 0.08] });
      for (let i = 0; i < 26; i++) { const t = i / 25, a = t * 12.2, r = 0.62 - 0.36 * t, k = i > 19 && i < 23 ? o.stacca[0] : i > 8 && i < 12 ? o.stacca[1] : o.base, u = a + 1.05; k.metti(cristallo(0.25 - 0.09 * t, 1.65 - 0.75 * t, i, 5), { p: [Math.sin(a) * r, 0.15 + t * 3.9, Math.cos(a) * r], r: [Math.cos(u) * 1.02, 0, -Math.sin(u) * 1.02], tipo: 1, caldo: (v) => 0.10 * v }); }
      for (let i = 0; i < 9; i++) { const a = i * 0.698; o.vola.metti(cristallo(0.07, 0.46, i, 5), { p: [Math.sin(a) * 1.75, (i % 3 - 1) * 0.75, Math.cos(a) * 1.75], r: [Math.cos(a + 1.5) * 1.2, 0, -Math.sin(a + 1.5) * 1.2], tipo: 1, caldo: 0.12 }); } piede(o, 4, 8, 1.5, 0); } },
  // una palla di crosta che si spacca
  magma: { livello: 65, tinta: [1.9, 0.26, 0.03], tinta2: [2.0, 1.0, 0.2], A: [0.030, 0.018, 0.015], B: [0.05, 0.01, 0.004], sup: [0.8, 0, 0.5, 0], segni: [0.3, 0, 1.8, 0], posa: [0.07, 0.06, 0.055, 0.4], scia: [2.2, 0.6, 0.05], che: 'eruzione',
    forma: (o) => { o.base.metti(masso(1.52, 2, 7, 1.05), { p: [0, 1.85, 0], tipo: 1, caldo: 0.85 }); const d = dado(65); for (let i = 0; i < 19; i++) { const y = 1 - (i / 18) * 1.85, q = Math.sqrt(1 - y * y), a = i * 2.399, r = 1.62; (i === 5 ? o.stacca[0] : i === 8 ? o.stacca[1] : o.base).metti(masso(0.78, i * 1.9, 4, 0.42), { p: [Math.sin(a) * q * r, 1.9 + y * r, Math.cos(a) * q * r], r: [Math.acos(y) * Math.cos(a), d(0, 1), -Math.acos(y) * Math.sin(a)] }); } for (const l of [-1, 1]) o.base.metti(corno([[l * 0.8, 2.8, 0], [l * 1.7, 3.6, 0.1], [l * 1.6, 4.9, 0.3]], 0.42, l * 3)); piede(o, 7, 7, 1.7, 0); } },
  // tronconi bruciati, spenti
  cenere: { radi: 0.68, livello: 70, tinta: [1.05, 0.70, 0.45], A: [0.055, 0.052, 0.050], B: [0.16, 0.15, 0.14], sup: [0.95, 0, 0.95, 0], segni: [0.4, 0.5, 0.45, 0], posa: [0.30, 0.285, 0.27, 1.1], scia: [1.2, 0.7, 0.4], che: 'terra',
    forma: (o) => { ([[0, 0, 4.6, 0.62, 0.10], [0.95, 0.3, 3.0, 0.42, -0.24], [-0.9, 0.4, 2.4, 0.40, 0.30], [0.1, -0.95, 3.4, 0.36, 0.05], [-0.2, 1.1, 1.5, 0.34, 0.1]] as const).forEach(([x, z, h, r, i], k) => (k === 2 ? o.stacca[0] : k === 1 ? o.stacca[1] : o.base).metti(corno([[x, -0.3, z], [x - i * h * 0.3, h * 0.4, z], [x - i * h, h, z * 0.7]], r, k * 4, 0.55, 0.35), { tipo: 0 }).metti(corno([[x - i * h * 0.5, h * 0.62, z], [x - i * h * 0.5 + 0.7, h * 0.8, z + 0.2], [x - i * h * 0.5 + 1.0, h * 1.02, z]], r * 0.4, k), {})); piede(o, 3, 8, 1.6); } },
  // una porta con una faccia che galleggia nel mezzo
  sussurri: { livello: 75, tinta: [0.35, 1.35, 0.85], A: [0.075, 0.090, 0.075], B: [0.30, 0.36, 0.31], sup: [0.6, 0, 0.3, 0.1], segni: [0.2, 1.3, 0, 0.2], posa: [0.045, 0.075, 0.030, 0.8], scia: [0.6, 1.6, 1.1], che: 'anime', asse: [2.3, 0.05],
    forma: (o) => { o.base.metti(falce(1.75, -128, 128, 0.80, 1.05, 4, false), { p: [0, 2.6, 0], s: [0.92, 1.12, 1] }); o.base.metti(blocco(0.95, 1.7, 1.1, 3, 0.2), { p: [-1.45, 0.4, 0] }).metti(blocco(0.95, 1.7, 1.1, 8, 0.2), { p: [1.45, 0.4, 0] }); o.stacca[0].metti(scheggia(1.8, 0.5, 4, 5), { p: [-2.0, -0.2, 0.6], r: [0, 0, 0.4] }); o.stacca[1].metti(scheggia(1.5, 0.5, 7, 5), { p: [2.0, -0.2, -0.5], r: [0, 0, -0.4] }); o.vola.metti(masso(0.62, 5, 6, 1.35), { s: [0.85, 1, 0.42], tipo: 1, caldo: 0.18 }); for (const l of [-1, 1]) o.vola.metti(masso(0.13, 2, 2, 0.6), { p: [l * 0.21, 0.14, 0.24], tipo: 1, caldo: 1 }); piede(o, 5, 6, 1.9, 0); } },
  // radici che stringono un sasso
  radici: { livello: 80, tinta: [0.25, 0.95, 0.18], A: [0.065, 0.044, 0.026], B: [0.075, 0.080, 0.070], sup: [0.85, 0, 0.7, 0], segni: [0.35, 0.6, 0, 0], posa: [0.050, 0.085, 0.018, 1.1], scia: [0.7, 1.4, 0.3], che: 'foglie',
    forma: (o) => { o.base.metti(scheggia(4.3, 1.05, 6), { p: [0, -0.2, 0], tipo: 1 }); for (let k = 0; k < 9; k++) { const a = k * 0.698, giro = k % 2 ? 1 : -1, f = (t: number, r: number, y: number): Tre => [Math.sin(a + giro * t) * r, y, Math.cos(a + giro * t) * r]; (k === 3 ? o.stacca[0] : k === 6 ? o.stacca[1] : o.base).metti(corno([f(0, 2.5, -0.3), f(0.2, 1.6, 0.35), f(0.9, 1.15, 1.4), f(1.8, 0.95, 2.6), f(2.6, 0.72, 3.6 + (k % 3) * 0.35), f(2.9, 1.05, 4.3 + (k % 3) * 0.4)], 0.30 - (k % 3) * 0.05, k * 2, 0.16, 0.3), { liscia: true }); } } },
  // una corona d'artigli attorno a una gemma
  cremisi: { livello: 85, tinta: [1.8, 0.10, 0.16], A: [0.045, 0.018, 0.022], B: [0.28, 0.018, 0.030], sup: [0.28, 0.4, 0.07, 0.1], segni: [0.6, 0.5, 0, 0], scia: [2.0, 0.25, 0.25], che: 'ferro', asse: [3.1, 0.12],
    forma: (o) => { for (let k = 0; k < 7; k++) { const a = k * 0.898, u = Math.sin(a), v = Math.cos(a), s = k % 2 ? 0.78 : 1; (k === 2 ? o.stacca[0] : k === 5 ? o.stacca[1] : o.base).metti(corno([[u * 0.5, -0.3, v * 0.5], [u * 1.75, 0.9 * s, v * 1.75], [u * 1.95, 2.7 * s, v * 1.95], [u * 1.05, 4.7 * s, v * 1.05]], 0.44 * s, k * 2, 0.03, 0.10, 0.6)); } o.base.metti(masso(1.0, 3, 5, 0.7), { p: [0, 0.4, 0] }); o.vola.metti(cristallo(0.55, 1.45, 3), { tipo: 1, caldo: 0.35 }).metti(cristallo(0.55, 1.0, 3), { r: [Math.PI, 0, 0], tipo: 1, caldo: 0.35 }); piede(o, 5, 5, 1.6, 0); } },
  // un disco pieno stretto fra due corna
  luna_rossa: { livello: 90, tinta: [1.5, 0.09, 0.05], A: [0.050, 0.036, 0.040], B: [0.24, 0.045, 0.035], sup: [0.55, 0.2, 0.5, 0], segni: [0.15, 1.1, 0, 0.4], scia: [1.9, 0.2, 0.1], che: 'notte', asse: [3.35, 0.03],
    forma: (o) => { o.vola.metti(masso(1.28, 6, 8, 1), { s: [1, 1, 0.34], tipo: 1, caldo: 0.42 }); for (const l of [-1, 1]) (l > 0 ? o.base : o.base).metti(corno([[l * 0.35, -0.3, 0], [l * 1.85, 0.9, 0], [l * 2.30, 2.9, 0], [l * 1.65, 4.9, 0], [l * 0.85, 5.7, 0]], 0.56, l * 2, 0.04, 0.10, 0.8)); o.base.metti(scheggia(1.9, 0.95, 4, 6), { p: [0, -0.3, 0] }); o.stacca[0].metti(scheggia(1.7, 0.55, 5, 5), { p: [-1.2, -0.2, 0.8], r: [0.3, 0, 0.3] }); o.stacca[1].metti(scheggia(1.9, 0.55, 8, 5), { p: [1.2, -0.2, -0.8], r: [-0.3, 0, -0.3] }); piede(o, 6, 7, 1.8, 0); } },
  // un anello intero, mezzo sole e mezza luna
  eclisse: { livello: 95, tinta: [1.8, 1.15, 0.25], tinta2: [0.85, 0.25, 1.8], A: [0.075, 0.058, 0.035], B: [0.34, 0.24, 0.10], sup: [0.32, 0.85, 0.15, 0.9], segni: [0, 1.4, 0, 0.9], scia: [2.0, 1.3, 0.6], che: 'fulmine', asse: [3.1, 0.08],
    forma: (o) => { o.base.metti(falce(2.0, -168, 168, 0.72, 0.80, 3, false), { p: [0, 3.0, 0] }); for (let k = 0; k < 11; k++) { const a = (k / 11) * 6.283 + 0.28; if (Math.cos(a) < -0.85) continue; (k === 3 ? o.stacca[0] : k === 8 ? o.stacca[1] : o.base).metti(cristallo(0.24, k % 2 ? 0.85 : 1.35, k, 4), { p: [Math.sin(a) * 2.3, 3.0 + Math.cos(a) * 2.3, 0], r: [0, 0, -a], tipo: 1, caldo: 0.10 }); } o.base.metti(blocco(2.3, 1.0, 1.7, 4, 0.2), { p: [0, 0.35, 0] }); o.vola.metti(masso(0.95, 8, 7, 1), { s: [1, 1, 0.55], caldo: 0.10 }).metti(falce(1.10, 0, 359, 0.14, 0.12, 4, false), { tipo: 1, caldo: 0.9 }).metti(falce(1.45, 20, 200, 0.12, 0.10, 6), { r: [0, 1.2, 0], tipo: 1, caldo: 0.5 }); piede(o, 6, 8, 1.9, 0); } },
};

export interface Scolpita { base: THREE.BufferGeometry; stacca: (THREE.BufferGeometry | null)[]; vola: THREE.BufferGeometry | null }
const fatte = new Map<string, Scolpita>();
/** La forma di una legge: si scolpisce una volta sola e la usano tutte le Pietre uguali. */
export function scolpita(id: string): Scolpita {
  let s = fatte.get(id); if (s) return s; const o: Pianta = { base: new Raccolta(), stacca: [new Raccolta(), new Raccolta()], vola: new Raccolta() }; LEGGI[id].forma(o);
  fatte.set(id, (s = { base: o.base.fatta(), stacca: o.stacca.map((r) => (r.vuota ? null : r.fatta())), vola: o.vola.vuota ? null : o.vola.fatta(true) })); const k = LEGGI[id].misura; if (k) for (const g of [s.base, ...s.stacca, s.vola]) { g?.scale(k, k, k); g?.computeBoundingSphere(); } return s;
}
/** Scolpisce le altre nei momenti liberi, una alla volta: quando una Pietra cade la sua forma è già pronta. */
let avviato = false; /** le Pietre che cadono nella Valle di Lumeria */ const PRIMA_MAPPA = 26;
export function scolpisciConCalma() { if (avviato || typeof requestIdleCallback === 'undefined') return; avviato = true; const l = Object.keys(LEGGI).filter((id) => LEGGI[id].livello <= PRIMA_MAPPA), avanti = () => { const id = l.shift(); if (!id) return; scolpita(id); requestIdleCallback(avanti, { timeout: 4000 }); }; requestIdleCallback(avanti, { timeout: 4000 }); }
/** Un frammento per le macerie: pochi triangoli, la stessa materia. Dalle Pietre d'osso volano ossa, dalle altre sassi spaccati. */
const pezzetti: THREE.BufferGeometry[] = [];
export const frammento = (osso: boolean) => { const k = osso ? 1 : 0; if (!pezzetti[k]) { const o = new Raccolta(); if (osso) { o.metti(corno([[-0.80, -0.34, 0], [-0.46, 0.06, 0.05], [0.10, 0.20, 0.02], [0.60, 0.02, 0], [0.80, -0.26, 0.03]], 0.17, 2, 0.42, 0.14, 0.58), { liscia: true }).metti(corno([[-0.66, -0.12, 0.02], [-0.70, 0.02, 0.06], [-0.86, 0.10, 0.10]], 0.10, 4, 0.10, 0.2, 0.5), { liscia: true }); // un tratto di costola spezzata, con la scheggia
 } else o.metti(scheggia(1.05, 0.60, 4.2, 4), { p: [0, -0.40, 0], r: [0.3, 0, 0.2] }); for (let i = 3; i < o.dat.length; i += 4) o.dat[i] += 4; /* 4 in più: una maceria, senza disegni incisi */ pezzetti[k] = o.fatta(true); } return pezzetti[k]; };
