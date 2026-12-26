// Gli arredi della Cripta, fatti di forme semplici messe insieme: teschi, ossa, loculi, statue, sarcofagi, stendardi, bracieri, archi, trono e forziere.
// Ogni pezzo nasce attorno a zero e guarda verso +z; chi lo posa dà la matrice. Tutto finisce nell'Impasto: nessun disegno in più.
import * as THREE from 'three';
import { Impasto, rad, S, type Tono, type V3 } from './impasto.ts';

const SU = new THREE.Vector3(0, 1, 0), PIETRA = S('pietra'), STOFFA = S('intonaco'), INTONACO = S('intonaco'), FERRO = S('dettagli'), SASSO = S('sasso');
/** posto, giro in gradi attorno a y, misura */
export const posa = (x: number, y: number, z: number, giro = 0, s = 1, sy = s) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(SU, giro * rad), new THREE.Vector3(s, sy, s));
/** pezzo dentro un altro: posto, giri in gradi (x, y, z), misure */
export const pezzo = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx * rad, ry * rad, rz * rad, 'YXZ')), new THREE.Vector3(sx, sy, sz));
/** numeri a caso ma sempre gli stessi: la Cripta è uguale per tutti */
export function dado(seme: number) { let a = seme >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
type Caso = () => number;

/** mette un pezzo dentro un altro, di una certa materia */
export function metti(I: Impasto, base: THREE.Matrix4, g: THREE.BufferGeometry, m: THREE.Matrix4, tono: Tono, strato: number, tinta: number, scala = 0.8) { const prima = I.tono; I.tono = tono; I.forma(g, base.clone().multiply(m), strato, tinta, scala); I.tono = prima; }
const blocco = (w: number, h: number, d: number, n = 1) => new THREE.BoxGeometry(w, h, d, 1, n, 1).translate(0, h / 2, 0);
const tornio = (v: [number, number][], n = 12) => new THREE.LatheGeometry(v.map(([r, y]) => new THREE.Vector2(r, y)), n);
/** contorno disegnato e poi spesso, con lo spigolo smussato */
function lastra(f: (s: THREE.Shape) => void, spesso: number, smusso = 0.03, passi = 6, buchi: ((s: THREE.Path) => void)[] = []) { const s = new THREE.Shape(); f(s); for (const b of buchi) { const h = new THREE.Path(); b(h); s.holes.push(h); } return new THREE.ExtrudeGeometry(s, { depth: spesso, bevelEnabled: smusso > 0, bevelSize: smusso, bevelThickness: smusso, bevelSegments: 1, curveSegments: passi }); }

/** sui telefoni i pezzi piccoli hanno meno facce e i mucchi meno ossa */ let leggero = false; export const alleggerisci = (si: boolean) => { if (si !== leggero) cranio = null; leggero = si; };
let cranio: THREE.BufferGeometry | null = null;
/** un teschio: volta, orbite scavate, zigomi, mascella. Largo circa `s` */
export function teschio(I: Impasto, base: THREE.Matrix4, tinta = 0.5) {
  if (!cranio) { const g = (cranio = leggero ? new THREE.SphereGeometry(0.5, 6, 4) : new THREE.SphereGeometry(0.5, 8, 6)), p = g.attributes.position!; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (y < -0.05 && z > 0) { x *= 0.78; z *= 1.02; } if (y < -0.2) { x *= 0.8; z *= 0.86; } if (z < 0) z *= 1.18; p.setXYZ(i, x * 0.86, y * 0.96, z); } g.computeVertexNormals(); }
  metti(I, base, cranio.clone(), pezzo(0, 0.5, 0), 'osso', INTONACO, tinta); metti(I, base, blocco(0.4, 0.22, 0.34), pezzo(0, 0.02, 0.17), 'osso', INTONACO, tinta * 0.86);
  for (const l of [-1, 1]) metti(I, base, new THREE.CircleGeometry(0.125, 6), pezzo(l * 0.175, 0.46, 0.475, -4, l * 14, 0), 'nero', FERRO, 0); metti(I, base, new THREE.CircleGeometry(0.055, 3), pezzo(0, 0.27, 0.515, 0, 0, 90), 'nero', FERRO, 0); metti(I, base, new THREE.PlaneGeometry(0.3, 0.03), pezzo(0, 0.13, 0.345), 'nero', FERRO, 0);
}
/** un osso lungo, steso lungo x */
export function osso(I: Impasto, base: THREE.Matrix4, lungo = 0.8, tinta = 0.45) {
  metti(I, base, new THREE.CylinderGeometry(0.035, 0.035, lungo, 4, 1, true), pezzo(0, 0.05, 0, 0, 0, 90), 'osso', INTONACO, tinta); for (const l of [-1, 1]) for (const k of [-1, 1]) metti(I, base, new THREE.OctahedronGeometry(0.07, 0), pezzo((l * lungo) / 2, 0.055, k * 0.035, 20, 30), 'osso', INTONACO, tinta);
}
/** mucchio: ossa di sotto, teschi sopra e attorno */
export function mucchio(I: Impasto, base: THREE.Matrix4, raggio: number, quante: number, r: Caso) {
  if (leggero) quante = Math.ceil(quante * 0.55);
  for (let i = 0; i < quante; i++) { const a = r() * 7, d = Math.sqrt(r()) * raggio, alto = Math.max(0, 1 - d / raggio) * raggio * 0.42; osso(I, base.clone().multiply(pezzo(Math.sin(a) * d, alto + r() * 0.05, Math.cos(a) * d, 0, r() * 360, r() * 26 - 13)), 0.5 + r() * 0.45, 0.32 + r() * 0.25); }
  for (let i = 0; i < Math.ceil(quante / 3.2); i++) { const a = r() * 7, d = Math.sqrt(r()) * raggio * 0.85, alto = Math.max(0, 1 - d / raggio) * raggio * 0.42; teschio(I, base.clone().multiply(pezzo(Math.sin(a) * d, alto, Math.cos(a) * d, r() * 40 - 20, r() * 360, r() * 50 - 25, 0.3)), 0.42 + r() * 0.2); }
}
/** candele di altezze diverse sciolte insieme. Dà indietro le punte: lì vanno le fiammelle */
export function candele(I: Impasto, base: THREE.Matrix4, n: number, r: Caso, largo = 0.26): V3[] {
  const v: V3[] = []; for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + r(), d = i ? largo * (0.55 + 0.45 * r()) : 0, h = 0.12 + r() * 0.3 + (i ? 0 : 0.12), x = Math.sin(a) * d, z = Math.cos(a) * d; metti(I, base, tornio([[0.085, 0], [0.06, 0.03], [0.05, h], [0, h - 0.01]], 7), pezzo(x, 0, z), 'cera', INTONACO, 0.6); v.push(new THREE.Vector3(x, h, z).applyMatrix4(base).toArray() as V3); } return v;
}
/** braciere: tre zampe, coppa, orlo. La fiamma sta a 1,15 metri */
export function braciere(I: Impasto, base: THREE.Matrix4) {
  metti(I, base, tornio([[0.1, 0.5], [0.16, 0.62], [0.44, 0.84], [0.52, 1.0], [0.56, 1.0], [0.56, 1.06], [0.48, 1.06], [0.36, 0.9], [0, 0.86]], 12), pezzo(0, 0, 0), 'ferro', FERRO, 0.6); metti(I, base, new THREE.TorusGeometry(0.55, 0.035, 4, 14), pezzo(0, 1.03, 0, 90), 'oro', FERRO, 0.4);
  for (let i = 0; i < 3; i++) { const a = i * 120 + 30; metti(I, base, blocco(0.07, 1.0, 0.11), pezzo(Math.sin(a * rad) * 0.42, 0, Math.cos(a * rad) * 0.42, -20, a, 0), 'ferro', FERRO, 0.5); metti(I, base, blocco(0.13, 0.08, 0.2), pezzo(Math.sin(a * rad) * 0.46, 0, Math.cos(a * rad) * 0.46, 0, a), 'ferro', FERRO, 0.5); }
}
/** arco basso di conci fra due punti alla stessa quota: y0 sulle spalle, y1 al colmo */
export function arcata(I: Impasto, a: { x: number; z: number }, b: { x: number; z: number }, y0: number, y1: number, largo = 0.9, tinta = 0.34) {
  const n = 9, dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz), giro = Math.atan2(-dz, dx) / rad, base = posa((a.x + b.x) / 2, 0, (a.z + b.z) / 2, giro); const y = (t: number) => y0 + (y1 - y0) * Math.pow(Math.sin(t * Math.PI), 0.62);
  for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, xa = (t0 - 0.5) * L, xb = (t1 - 0.5) * L, ya = y(t0), yb = y(t1), l = Math.hypot(xb - xa, yb - ya) + 0.05; metti(I, base, new THREE.BoxGeometry(l, i === 4 ? 0.78 : 0.6, i === 4 ? largo * 1.14 : largo, 2, 1, 1), pezzo((xa + xb) / 2, (ya + yb) / 2 + 0.2, 0, 0, 0, Math.atan2(yb - ya, xb - xa) / rad), 'pietra', PIETRA, tinta + (i % 2) * 0.05, 0.5); }
}
const ogiva = (s: THREE.Path, a: number, h: number, imposta: number) => { s.moveTo(-a, 0); s.lineTo(-a, imposta); s.quadraticCurveTo(-a * 0.96, h * 0.86, 0, h); s.quadraticCurveTo(a * 0.96, h * 0.86, a, imposta); s.lineTo(a, 0); s.closePath(); };
/** la cornice a punta di una nicchia larga 2a e alta h: copre gli angoli del buco quadrato */
export function cornice(I: Impasto, base: THREE.Matrix4, a: number, h: number, tinta = 0.44) {
  const w = a + 0.28; metti(I, base, lastra((s) => { s.moveTo(-w, 0); s.lineTo(-w, h * 0.62); s.quadraticCurveTo(-w * 0.98, h * 0.94, 0, h + 0.38); s.quadraticCurveTo(w * 0.98, h * 0.94, w, h * 0.62); s.lineTo(w, 0); s.closePath(); }, 0.2, 0.03, 7, [(s) => ogiva(s, a, h, h * 0.58)]), pezzo(0, 0, -0.03), 'pietra', PIETRA, tinta, 0.6);
  for (const l of [-1, 1]) { metti(I, base, blocco(0.42, 0.3, 0.36), pezzo(l * (a + 0.14), -0.02, 0.1), 'pietra', PIETRA, tinta * 0.9); metti(I, base, blocco(0.4, 0.16, 0.34), pezzo(l * (a + 0.14), h * 0.56, 0.1), 'pietra', PIETRA, tinta * 1.1); }
}
/** il guardiano di pietra: mantello, spalle, elmo a punta, spada piantata davanti. Alto 2,7 metri. corona = re morto */
export function statua(I: Impasto, base: THREE.Matrix4, occhi: Tono, corona = false, tinta = 0.5) {
  const P = (g: THREE.BufferGeometry, m: THREE.Matrix4, k = 1) => metti(I, base, g, m, 'pietra', SASSO, tinta * k, 0.7);
  P(blocco(1.25, 0.26, 0.95), pezzo(0, 0, 0), 0.8); const veste = tornio([[0.56, 0], [0.5, 0.14], [0.42, 0.75], [0.34, 1.12], [0.42, 1.5], [0.46, 1.74], [0.3, 1.92], [0.14, 2.0]], 14), p = veste.attributes.position!; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i), k = 1 + (y < 1.1 ? 0.09 * Math.sin(Math.atan2(x, z) * 9) * (1 - y / 1.1) : 0); p.setXYZ(i, x * k, y, z * k * 0.7); } veste.computeVertexNormals(); P(veste, pezzo(0, 0.24, 0));
  for (const l of [-1, 1]) { P(new THREE.SphereGeometry(0.25, 8, 6), pezzo(l * 0.45, 1.98, 0, 0, 0, l * -18, 1, 0.8, 0.95), 1.1); P(new THREE.CylinderGeometry(0.11, 0.13, 0.62, 7), pezzo(l * 0.46, 1.68, 0.12, -28, 0, l * 10)); P(new THREE.CylinderGeometry(0.09, 0.11, 0.56, 7), pezzo(l * 0.27, 1.42, 0.36, -62, 0, l * 52)); }
  P(tornio([[0.21, 0], [0.24, 0.12], [0.235, 0.3], [0.17, 0.46], [0, 0.56]], 10), pezzo(0, 2.14, 0.03), 1.1); metti(I, base, new THREE.PlaneGeometry(0.27, 0.05), pezzo(0, 2.36, 0.272), occhi, FERRO, 0.3); metti(I, base, new THREE.PlaneGeometry(0.05, 0.2), pezzo(0, 2.25, 0.27), 'nero', FERRO, 0);
  P(lastra((s) => { s.moveTo(-0.075, 0.12); s.lineTo(0, 0); s.lineTo(0.075, 0.12); s.lineTo(0.075, 1.16); s.lineTo(-0.075, 1.16); }, 0.05, 0.015), pezzo(0, 0.27, 0.46), 1.25); P(blocco(0.5, 0.085, 0.11), pezzo(0, 1.44, 0.49), 1.2); P(blocco(0.075, 0.3, 0.075), pezzo(0, 1.5, 0.49), 1.1);
  if (corona) for (let i = 0; i < 7; i++) { const a = i * (360 / 7); metti(I, base, new THREE.ConeGeometry(0.05, i % 2 ? 0.2 : 0.3, 4), pezzo(Math.sin(a * rad) * 0.225, 2.6, 0.03 + Math.cos(a * rad) * 0.225), 'oro', FERRO, 0.5); }
}
/** sarcofago lungo 2,5 metri (lungo z): zoccolo, cassa svasata, coperchio a spioventi con la spada scolpita. scosta = quanto il coperchio è spostato */
export function sarcofago(I: Impasto, base: THREE.Matrix4, scosta: number, r: Caso) {
  const P = (g: THREE.BufferGeometry, m: THREE.Matrix4, k = 0.42) => metti(I, base, g, m, 'pietra', PIETRA, k, 0.7);
  P(blocco(1.42, 0.2, 2.62), pezzo(0, 0, 0), 0.34); const c = blocco(1.12, 0.78, 2.3, 2), p = c.attributes.position!; for (let i = 0; i < p.count; i++) { const k = 0.9 + 0.12 * (p.getY(i) / 0.78); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * (0.97 + 0.04 * (p.getY(i) / 0.78))); } P(c, pezzo(0, 0.2, 0), 0.46);
  for (const l of [-1, 1]) for (let i = 0; i < 3; i++) { P(lastra((s) => ogiva(s, 0.26, 0.56, 0.3), 0.03, 0.02, 4, [(s) => ogiva(s, 0.2, 0.46, 0.27)]), pezzo(l * 0.545, 0.3, (i - 1) * 0.72, 0, l * 90, 0), 0.52); } for (const l of [-1, 1]) P(new THREE.TorusGeometry(0.2, 0.035, 4, 12), pezzo(0, 0.62, l * 1.15), 0.52);
  if (scosta) { metti(I, base, blocco(0.92, 0.02, 2.08), pezzo(0, 0.965, 0), 'nero', FERRO, 0); teschio(I, base.clone().multiply(pezzo(-0.22, 0.9, 0.72, -50, 180, 0, 0.3)), 0.5); for (let i = 0; i < 4; i++) osso(I, base.clone().multiply(pezzo(-0.2 + r() * 0.2, 0.95, 0.5 - i * 0.3, 0, 20 + r() * 50, 0)), 0.5); }
  const T = base.clone().multiply(pezzo(scosta * 0.55, 1.0 - scosta * 0.06, scosta * 0.14, 0, scosta * 13, -scosta * 5)), Q = (g: THREE.BufferGeometry, m: THREE.Matrix4, k: number) => metti(I, T, g, m, 'pietra', PIETRA, k, 0.7);
  Q(lastra((s) => { s.moveTo(-0.66, 0); s.lineTo(-0.66, 0.1); s.lineTo(-0.34, 0.3); s.lineTo(0.34, 0.3); s.lineTo(0.66, 0.1); s.lineTo(0.66, 0); }, 2.4, 0.02), pezzo(0, 0, -1.2), 0.5); Q(blocco(0.12, 0.05, 1.5), pezzo(0, 0.31, -0.12), 0.62); Q(blocco(0.5, 0.055, 0.12), pezzo(0, 0.31, 0.5), 0.62); Q(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 8), pezzo(0, 0.35, 0.84), 0.62);
}
/** telo strappato che pende da un'asta lungo x: fili di lunghezza diversa, pieghe, bordo e insegna d'oro. Si vede da davanti e da dietro */
export function stendardo(I: Impasto, base: THREE.Matrix4, largo: number, lungo: number, tono: Tono, r: Caso, asta = true, retro = true) {
  const n = 10, giu = 8, pt = (i: number, j: number, dove: number[]): V3 => { const u = i / n - 0.5, l = dove[i]!, y = -l * (j / giu); return [u * largo * (1 - 0.06 * (j / giu)), y, Math.sin(u * 13 + base.elements[12]!) * 0.055 * (0.35 + j / giu) + 0.05 * Math.sin(j * 0.8)]; };
  let v = r(); const lunghi = Array.from({ length: n + 1 }, (_, i) => { v = v * 0.35 + r() * 0.65; const u = Math.abs(i / n - 0.5) * 2; return lungo * (0.98 - 0.34 * v - 0.16 * u - (r() > 0.8 ? 0.2 : 0)); });
  const strisce = (da: number, a: number, su: number, giuJ: number, t: Tono, fuori: number, tinta: number) => { for (const verso of retro ? [1, -1] : [1]) { const p: number[] = [], ix: number[] = []; for (let j = su; j <= giuJ; j++) for (let i = da; i <= a; i++) { const q = pt(i, j, lunghi); p.push(q[0], q[1], q[2] + verso * fuori); } const w = a - da + 1; for (let j = 0; j < giuJ - su; j++) for (let i = 0; i < a - da; i++) { const k = j * w + i; if (verso > 0) ix.push(k, k + w, k + w + 1, k, k + w + 1, k + 1); else ix.push(k, k + w + 1, k + w, k, k + 1, k + w + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); metti(I, base, g, new THREE.Matrix4(), t, STOFFA, tinta, 0.7); } };
  strisce(0, n, 0, giu, tono, 0.004, 0.5); strisce(0, 1, 0, giu - 1, 'oro', 0.012, 0.12); strisce(n - 1, n, 0, giu - 1, 'oro', 0.012, 0.12); strisce(0, n, 0, 1, 'oro', 0.014, 0.12);
  const segno = lungo * 0.4; for (const verso of retro ? [1, -1] : [1]) { const E = base.clone().multiply(pezzo(0, -segno, verso * 0.09, 0, verso > 0 ? 0 : 180, 0, largo * 0.3)); metti(I, E, new THREE.RingGeometry(0.78, 0.92, 18), pezzo(0, 0, 0), 'oro', FERRO, 0.3); metti(I, E, new THREE.ShapeGeometry(new THREE.Shape([[-0.5, -0.36], [0.5, -0.36], [0.6, 0.36], [0.27, 0.02], [0, 0.52], [-0.27, 0.02], [-0.6, 0.36]].map(([x, y]) => new THREE.Vector2(x, y)))), pezzo(0, 0, 0.004), 'oro', FERRO, 0.3); }
  if (asta) { metti(I, base, new THREE.CylinderGeometry(0.045, 0.045, largo + 0.44, 6), pezzo(0, 0.03, 0, 0, 0, 90), 'ferro', FERRO, 0.6); for (const l of [-1, 1]) metti(I, base, new THREE.OctahedronGeometry(0.1), pezzo(l * (largo / 2 + 0.24), 0.03, 0), 'oro', FERRO, 0.45); }
}
/** macerie: sassi storti sparsi */
export function macerie(I: Impasto, base: THREE.Matrix4, raggio: number, n: number, r: Caso) { for (let i = 0; i < n; i++) { const a = r() * 7, d = Math.sqrt(r()) * raggio, s = 0.1 + r() * r() * 0.42; metti(I, base, i % 3 ? new THREE.DodecahedronGeometry(s) : blocco(s * 2, s * 1.1, s * 1.4), pezzo(Math.sin(a) * d, i % 3 ? s * 0.4 : -0.04, Math.cos(a) * d, r() * 40, r() * 360, r() * 40, 1, 0.75, 1), 'pietra', PIETRA, 0.3 + r() * 0.16, 0.8); } }

/** Il trono: gradini, seduta con cuscino, schienale a guglia con la raggiera di lame, braccioli che finiscono in un teschio. Alto 5,4 metri */
export function trono(I: Impasto, base: THREE.Matrix4) {
  const P = (g: THREE.BufferGeometry, m: THREE.Matrix4, k = 0.3) => metti(I, base, g, m, 'pietra', PIETRA, k, 0.7), O = (g: THREE.BufferGeometry, m: THREE.Matrix4, k = 0.5) => metti(I, base, g, m, 'oro', FERRO, k), F = (g: THREE.BufferGeometry, m: THREE.Matrix4, k = 0.6) => metti(I, base, g, m, 'ferro', FERRO, k);
  for (const [r, y] of [[2.5, -0.1], [2.15, 0.1], [1.8, 0.3]] as const) { P(new THREE.CylinderGeometry(r, r + 0.05, 0.22, 24).translate(0, 0.11, 0), pezzo(0, y, 0.1, 0, 0, 0, 1, 1, 0.92), 0.36); O(new THREE.TorusGeometry(r + 0.01, 0.022, 4, 32), pezzo(0, y + 0.2, 0.1, 90, 0, 0, 1, 0.92, 1), 0.3); }
  P(blocco(1.7, 0.62, 1.35, 2), pezzo(0, 0.5, 0.1), 0.3); for (let i = -1; i < 2; i++) O(lastra((s) => ogiva(s, 0.21, 0.42, 0.22), 0.02, 0.012, 5, [(s) => ogiva(s, 0.16, 0.34, 0.2)]), pezzo(i * 0.52, 0.58, 0.785), 0.4);
  O(blocco(1.8, 0.07, 1.44), pezzo(0, 1.1, 0.1), 0.3); { const g = new THREE.SphereGeometry(0.5, 14, 8), p = g.attributes.position!; for (let i = 0; i < p.count; i++) { const f = (v: number) => Math.sign(v) * Math.pow(Math.abs(v) * 2, 0.45) / 2; p.setXYZ(i, f(p.getX(i)), p.getY(i), f(p.getZ(i))); } g.computeVertexNormals(); metti(I, base, g, pezzo(0, 1.22, 0.12, 0, 0, 0, 1.36, 0.3, 1.14), 'rosso', STOFFA, 0.6); }
  // la raggiera: undici lame dietro lo schienale
  for (let i = -5; i <= 5; i++) { const a = i * 14.5, l = i % 2 ? 1.75 : 2.5, D = pezzo(0, 3.0, -0.62, 0, 0, -a); const Q = base.clone().multiply(D), lama = lastra((s) => { s.moveTo(-0.1, 0.9); s.lineTo(-0.15, 1.1 + l * 0.35); s.lineTo(0, 0.95 + l); s.lineTo(0.15, 1.1 + l * 0.35); s.lineTo(0.1, 0.9); }, 0.05, 0.025); metti(I, Q, lama, pezzo(0, 0, 0), i % 2 ? 'oro' : 'ferro', FERRO, i % 2 ? 0.45 : 0.8); }
  F(new THREE.TorusGeometry(1.0, 0.09, 6, 28), pezzo(0, 3.0, -0.56), 0.7); O(new THREE.TorusGeometry(1.12, 0.035, 4, 28), pezzo(0, 3.0, -0.55), 0.5);
  // schienale: guglia di pietra, orlo d'oro, velluto, corona
  const guglia = (s: THREE.Path, w: number, y0: number, h: number) => { s.moveTo(-w, y0); s.lineTo(-w * 1.1, y0 + h * 0.6); s.quadraticCurveTo(-w * 0.62, y0 + h * 0.74, 0, y0 + h); s.quadraticCurveTo(w * 0.62, y0 + h * 0.74, w * 1.1, y0 + h * 0.6); s.lineTo(w, y0); s.closePath(); };
  P(lastra((s) => guglia(s, 0.8, 0, 3.5), 0.28, 0.05, 8), pezzo(0, 1.0, -0.66), 0.34); O(lastra((s) => guglia(s, 0.68, 0.1, 3.08), 0.05, 0.02, 8, [(s) => guglia(s, 0.6, 0.16, 2.9)]), pezzo(0, 1.0, -0.37), 0.5); metti(I, base, lastra((s) => guglia(s, 0.6, 0.16, 2.9), 0.04, 0, 8), pezzo(0, 1.0, -0.36), 'rosso', STOFFA, 0.5);
  { const E = base.clone().multiply(pezzo(0, 3.0, -0.3, 0, 0, 0, 0.36)); metti(I, E, new THREE.TorusGeometry(1, 0.09, 4, 22), pezzo(0, 0, 0), 'oro', FERRO, 0.6); metti(I, E, lastra((s) => { for (const [i, [x, y]] of [[-0.5, -0.4], [0.5, -0.4], [0.62, 0.36], [0.27, 0.0], [0, 0.56], [-0.27, 0.0], [-0.62, 0.36]].entries()) i ? s.lineTo(x!, y!) : s.moveTo(x!, y!); }, 0.1, 0.03), pezzo(0, 0, -0.02), 'oro', FERRO, 0.6); }
  O(new THREE.OctahedronGeometry(0.15), pezzo(0, 4.66, -0.52, 0, 0, 0, 0.9, 1.7, 0.9), 0.6);
  for (const l of [-1, 1]) {
    P(tornio([[0.24, 0], [0.24, 0.12], [0.16, 0.2], [0.15, 1.5], [0.2, 1.6], [0.14, 1.7], [0.13, 2.7], [0.22, 2.82], [0.22, 2.95], [0.1, 3.0]], 10), pezzo(l * 1.02, 0.5, -0.5), 0.36); F(new THREE.ConeGeometry(0.15, 0.9, 6), pezzo(l * 1.02, 3.92, -0.5), 0.8); O(new THREE.TorusGeometry(0.17, 0.035, 4, 12), pezzo(l * 1.02, 2.15, -0.5, 90), 0.5); O(new THREE.OctahedronGeometry(0.075), pezzo(l * 1.02, 4.42, -0.5), 0.6);
    P(lastra((s) => { s.moveTo(-0.62, 0); s.lineTo(-0.62, 0.66); s.quadraticCurveTo(0.1, 0.42, 0.42, 0.52); s.quadraticCurveTo(0.7, 0.55, 0.68, 0.3); s.quadraticCurveTo(0.66, 0.12, 0.5, 0); }, 0.24, 0.03, 6), pezzo(l * 0.97 + 0.12, 1.12, 0.12, 0, -90, 0), 0.36); teschio(I, base.clone().multiply(pezzo(l * 0.97, 1.56, 0.62, 6, l * -4, 0, 0.44)), 0.55);
    P(blocco(0.4, 0.62, 1.3), pezzo(l * 0.97, 0.5, 0.1), 0.32);
  }
}
/** Il rosone dietro il trono: cristallo viola fra raggi di pietra. raggio 1 = un metro */
export function rosone(I: Impasto, base: THREE.Matrix4, raggio: number) {
  const P = (g: THREE.BufferGeometry, m: THREE.Matrix4, k = 0.34) => metti(I, base, g, m, 'pietra', PIETRA, k, 0.7);
  metti(I, base, new THREE.RingGeometry(raggio * 0.04, raggio * 0.98, 36, 3), pezzo(0, 0, -0.05), 'viola', FERRO, 0.3); P(new THREE.TorusGeometry(raggio, 0.26, 6, 36), pezzo(0, 0, 0)); P(new THREE.TorusGeometry(raggio * 0.56, 0.09, 5, 28), pezzo(0, 0, 0)); P(new THREE.CylinderGeometry(raggio * 0.2, raggio * 0.2, 0.2, 16), pezzo(0, 0, 0, 90));
  for (let i = 0; i < 12; i++) { const Q = base.clone().multiply(pezzo(0, 0, 0, 0, 0, i * 30)); metti(I, Q, blocco(0.1, raggio * 0.85, 0.16), pezzo(0, raggio * 0.14, 0), 'pietra', PIETRA, 0.34); metti(I, Q, new THREE.TorusGeometry(raggio * 0.13, 0.05, 4, 10), pezzo(0, raggio * 0.8, 0, 0, 0, 0), 'pietra', PIETRA, 0.34); }
}
/** Il forziere, in due parti: cassa e coperchio a botte (che gira attorno al suo spigolo dietro). Legno scuro, ferro, oro, un teschio per serratura */
export function forziere(cassa: Impasto, coperchio: Impasto) {
  const Z = new THREE.Matrix4(), LEGNO = S('assi'), W = 1.7, D = 1.05;
  { const g = blocco(W, 0.66, D, 2), p = g.attributes.position!; for (let i = 0; i < p.count; i++) { const k = 0.92 + 0.12 * (p.getY(i) / 0.66); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } metti(cassa, Z, g, pezzo(0, 0.1, 0), 'pietra', LEGNO, 0.4, 0.7); }
  const oro = (I: Impasto, g: THREE.BufferGeometry, m: THREE.Matrix4, k = 0.5) => metti(I, Z, g, m, 'oro', FERRO, k), ferro = (I: Impasto, g: THREE.BufferGeometry, m: THREE.Matrix4, k = 0.7) => metti(I, Z, g, m, 'ferro', FERRO, k);
  oro(cassa, blocco(W * 1.07, 0.09, D * 1.09), pezzo(0, 0.7, 0)); ferro(cassa, blocco(W * 0.98, 0.1, D * 1.0), pezzo(0, 0.08, 0)); for (const a of [-1, 1]) for (const b of [-1, 1]) { oro(cassa, tornio([[0.07, 0], [0.13, 0.05], [0.1, 0.12], [0.07, 0.16]], 8), pezzo(a * W * 0.44, -0.02, b * D * 0.42), 0.45); oro(cassa, blocco(0.13, 0.62, 0.13), pezzo(a * W * 0.49, 0.12, b * D * 0.485, b * 3, 0, a * -3), 0.45); }
  for (const x of [-0.42, 0.42]) { ferro(cassa, blocco(0.12, 0.62, D * 1.07), pezzo(x, 0.12, 0)); for (const y of [0.24, 0.56]) oro(cassa, new THREE.SphereGeometry(0.035, 6, 4), pezzo(x, y, D * 0.535)); }
  // dentro: il fondo scuro e il mucchio d'oro
  oro(cassa, new THREE.SphereGeometry(0.5, 12, 6, 0, 7, 0, 1.6), pezzo(0, 0.66, 0, 0, 0, 0, W * 0.92, 0.3, D * 0.9), 0.75); { const r = dado(7); for (let i = 0; i < 26; i++) { const x = (r() - 0.5) * 1.3, z = (r() - 0.5) * 0.76; oro(cassa, new THREE.CylinderGeometry(0.075, 0.075, 0.022, 8), pezzo(x, 0.7 + 0.13 * Math.sqrt(Math.max(0, 1 - x * x * 1.6 - z * z * 4)), z, r() * 60 - 30, r() * 360, r() * 60 - 30), 0.7); } }
  // coperchio: mezza botte. Lo zero è lo spigolo dietro
  const R = D / 2, C = R, botte = (r: number, w: number) => new THREE.CylinderGeometry(r, r, w, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2);
  metti(coperchio, Z, botte(R * 1.02, W * 1.03), pezzo(0, 0.06, C, 0, 0, 0, 1, 0.8, 1), 'pietra', LEGNO, 0.42, 0.7); oro(coperchio, blocco(W * 1.08, 0.09, D * 1.1), pezzo(0, 0, C)); for (const x of [-0.42, 0.42]) ferro(coperchio, botte(R * 1.07, 0.12), pezzo(x, 0.06, C, 0, 0, 0, 1, 0.8, 1)); for (const x of [-W * 0.5, W * 0.5]) oro(coperchio, botte(R * 1.08, 0.09), pezzo(x, 0.06, C, 0, 0, 0, 1, 0.8, 1), 0.45);
  oro(coperchio, lastra((s) => { s.moveTo(-0.17, 0.16); s.lineTo(-0.15, -0.1); s.lineTo(0, -0.24); s.lineTo(0.15, -0.1); s.lineTo(0.17, 0.16); }, 0.05, 0.02), pezzo(0, 0.03, C + D * 0.55), 0.5); teschio(coperchio, pezzo(0, -0.1, C + D * 0.57, 0, 0, 0, 0.22), 0.6);
}
