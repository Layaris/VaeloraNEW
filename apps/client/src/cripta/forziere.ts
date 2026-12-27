// Il forziere del Re Sepolto, fatto di forme semplici messe insieme: due disegni soli, cassa e coperchio. Il resto della Cripta è il modello di mondo/cripta.ts.
import * as THREE from 'three';
import { type Impasto, rad, S, type Tono } from './impasto.ts';

const INTONACO = S('intonaco'), FERRO = S('dettagli');
/** pezzo dentro un altro: posto, giri in gradi (x, y, z), misure */
const pezzo = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx * rad, ry * rad, rz * rad, 'YXZ')), new THREE.Vector3(sx, sy, sz));
function dado(seme: number) { let a = seme >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function metti(I: Impasto, base: THREE.Matrix4, g: THREE.BufferGeometry, m: THREE.Matrix4, tono: Tono, strato: number, tinta: number, scala = 0.8) { const prima = I.tono; I.tono = tono; I.forma(g, base.clone().multiply(m), strato, tinta, scala); I.tono = prima; }
const blocco = (w: number, h: number, d: number, n = 1) => new THREE.BoxGeometry(w, h, d, 1, n, 1).translate(0, h / 2, 0);
const tornio = (v: [number, number][], n = 12) => new THREE.LatheGeometry(v.map(([r, y]) => new THREE.Vector2(r, y)), n);
function lastra(f: (s: THREE.Shape) => void, spesso: number, smusso = 0.03, passi = 6, buchi: ((s: THREE.Path) => void)[] = []) { const s = new THREE.Shape(); f(s); for (const b of buchi) { const h = new THREE.Path(); b(h); s.holes.push(h); } return new THREE.ExtrudeGeometry(s, { depth: spesso, bevelEnabled: smusso > 0, bevelSize: smusso, bevelThickness: smusso, bevelSegments: 1, curveSegments: passi }); }
let cranio: THREE.BufferGeometry | null = null;
function teschio(I: Impasto, base: THREE.Matrix4, tinta = 0.5) {
  if (!cranio) { const g = (cranio = new THREE.SphereGeometry(0.5, 8, 6)), p = g.attributes.position!; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (y < -0.05 && z > 0) { x *= 0.78; z *= 1.02; } if (y < -0.2) { x *= 0.8; z *= 0.86; } if (z < 0) z *= 1.18; p.setXYZ(i, x * 0.86, y * 0.96, z); } g.computeVertexNormals(); }
  metti(I, base, cranio.clone(), pezzo(0, 0.5, 0), 'osso', INTONACO, tinta); metti(I, base, blocco(0.4, 0.22, 0.34), pezzo(0, 0.02, 0.17), 'osso', INTONACO, tinta * 0.86);
  for (const l of [-1, 1]) metti(I, base, new THREE.CircleGeometry(0.125, 6), pezzo(l * 0.175, 0.46, 0.475, -4, l * 14, 0), 'nero', FERRO, 0); metti(I, base, new THREE.CircleGeometry(0.055, 3), pezzo(0, 0.27, 0.515, 0, 0, 90), 'nero', FERRO, 0); metti(I, base, new THREE.PlaneGeometry(0.3, 0.03), pezzo(0, 0.13, 0.345), 'nero', FERRO, 0);
}
/** Il forziere, in due parti: cassa e coperchio a botte (che gira attorno al suo spigolo dietro). Legno quasi nero e ferro, come il resto della Cripta; d'oro solo borchie, serratura e monete */
export function forziere(cassa: Impasto, coperchio: Impasto) {
  const Z = new THREE.Matrix4(), LEGNO = S('assi'), W = 1.7, D = 1.05;
  { const g = blocco(W, 0.66, D, 2), p = g.attributes.position!; for (let i = 0; i < p.count; i++) { const k = 0.92 + 0.12 * (p.getY(i) / 0.66); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } metti(cassa, Z, g, pezzo(0, 0.1, 0), 'pietra', LEGNO, 0.22, 0.7); }
  const oro = (I: Impasto, g: THREE.BufferGeometry, m: THREE.Matrix4, k = 0.5) => metti(I, Z, g, m, 'oro', FERRO, k), ferro = (I: Impasto, g: THREE.BufferGeometry, m: THREE.Matrix4, k = 0.7) => metti(I, Z, g, m, 'ferro', FERRO, k * 0.3);
  ferro(cassa, blocco(W * 1.07, 0.09, D * 1.09), pezzo(0, 0.7, 0)); ferro(cassa, blocco(W * 0.98, 0.1, D * 1.0), pezzo(0, 0.08, 0)); for (const a of [-1, 1]) for (const b of [-1, 1]) { ferro(cassa, tornio([[0.07, 0], [0.13, 0.05], [0.1, 0.12], [0.07, 0.16]], 8), pezzo(a * W * 0.44, -0.02, b * D * 0.42), 0.45); ferro(cassa, blocco(0.13, 0.62, 0.13), pezzo(a * W * 0.49, 0.12, b * D * 0.485, b * 3, 0, a * -3), 0.45); }
  for (const x of [-0.42, 0.42]) { ferro(cassa, blocco(0.12, 0.62, D * 1.07), pezzo(x, 0.12, 0)); for (const y of [0.24, 0.56]) oro(cassa, new THREE.SphereGeometry(0.035, 6, 4), pezzo(x, y, D * 0.535)); }
  // dentro: il fondo scuro e il mucchio d'oro
  oro(cassa, new THREE.SphereGeometry(0.5, 12, 6, 0, 7, 0, 1.6), pezzo(0, 0.66, 0, 0, 0, 0, W * 0.92, 0.3, D * 0.9), 0.75); { const r = dado(7); for (let i = 0; i < 26; i++) { const x = (r() - 0.5) * 1.3, z = (r() - 0.5) * 0.76; oro(cassa, new THREE.CylinderGeometry(0.075, 0.075, 0.022, 8), pezzo(x, 0.7 + 0.13 * Math.sqrt(Math.max(0, 1 - x * x * 1.6 - z * z * 4)), z, r() * 60 - 30, r() * 360, r() * 60 - 30), 0.7); } }
  // coperchio: mezza botte. Lo zero è lo spigolo dietro
  const R = D / 2, C = R, botte = (r: number, w: number) => new THREE.CylinderGeometry(r, r, w, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2);
  metti(coperchio, Z, botte(R * 1.02, W * 1.03), pezzo(0, 0.06, C, 0, 0, 0, 1, 0.8, 1), 'pietra', LEGNO, 0.24, 0.7); ferro(coperchio, blocco(W * 1.08, 0.09, D * 1.1), pezzo(0, 0, C)); for (const x of [-0.42, 0.42]) ferro(coperchio, botte(R * 1.07, 0.12), pezzo(x, 0.06, C, 0, 0, 0, 1, 0.8, 1)); for (const x of [-W * 0.5, W * 0.5]) ferro(coperchio, botte(R * 1.08, 0.09), pezzo(x, 0.06, C, 0, 0, 0, 1, 0.8, 1), 0.45);
  oro(coperchio, lastra((s) => { s.moveTo(-0.17, 0.16); s.lineTo(-0.15, -0.1); s.lineTo(0, -0.24); s.lineTo(0.15, -0.1); s.lineTo(0.17, 0.16); }, 0.05, 0.02), pezzo(0, 0.03, C + D * 0.55), 0.5); teschio(coperchio, pezzo(0, -0.1, C + D * 0.57, 0, 0, 0, 0.22), 0.6);
}
