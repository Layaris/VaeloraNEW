// Icone delle abilità: dipinte da noi con luce additiva, una ricetta per abilità. Spazio di disegno 100 x 100.
import { alone, brilla, dipinto, granaSu, mischia, poligono, scalaDi, semina, sfuma, tela, telaNuvole, vela, volume, FERRO, ORO, type C2, type Materia, type Tela } from './pennello.ts';

/** fondo, colore, chiaro */
type Tinta = [string, string, string];
const T: Record<string, Tinta> = {
  rosso: ['#3a0205', '#ff2a1c', '#ffb09a'], oro: ['#2c1603', '#f5a52a', '#ffe9ac'], sole: ['#3a1c02', '#ffc648', '#fff6d0'], brace: ['#2f0a02', '#ff6a1a', '#ffd08a'],
  acciaio: ['#0f1013', '#93a0ad', '#eef4f8'], rame: ['#240c05', '#c96a34', '#ffd3a4'],
  bronzo: ['#1f150c', '#d08a45', '#ffdcae'], notte: ['#030a26', '#2f7bff', '#bfe4ff'], acqua: ['#02191c', '#2fd6c4', '#d6fff6'], argento: ['#0b1826', '#7fbfe6', '#f2fbff'],
  viola: ['#14032a', '#a044ff', '#ecc8ff'], cremisi: ['#26020f', '#ff2a5c', '#ffb7c8'], vuoto: ['#07041c', '#6a5cff', '#d3f0ff'], cenere: ['#14121c', '#9d93c4', '#eeeaff'],
  /** la magia bianca dell'Eclissario: luce chiara su blu notte, bordo azzurro, oro solo nei dettagli. Né l'oro acceso della Lama né il blu elettrico del Fulmine */
  perla: ['#060b26', '#b4c2ec', '#ffffff'], orlo: ['#16365e', '#6fbcf5', '#eef8ff'], filo: ['#4a3414', '#eec472', '#fff4d6'], alba: ['#3a1030', '#ff9fb4', '#fff0ee'],
  giada: ['#02180e', '#33d27c', '#d5ffdc'], fulmine: ['#04102e', '#49a6ff', '#f0fbff'], vita: ['#02201a', '#4fe39a', '#f1ffe2'], veleno: ['#0a1c02', '#8fe02c', '#f0ffb4'],
};
const g = Math.PI / 180;
const arco = (cx: number, cy: number, r: number, da: number, a: number, k = 1, giro = 0) => { const p = new Path2D(); p.ellipse(cx, cy, r, r * k, giro * g, da * g, a * g); return p; };
const linea = (...q: number[]) => { const p = new Path2D(); for (let i = 0; i < q.length; i += 2) i ? p.lineTo(q[i], q[i + 1]) : p.moveTo(q[0], q[1]); return p; };
function dentro(x: C2, cx: number, cy: number, giro: number, scala: number, f: () => void) { x.save(); x.translate(cx, cy); x.rotate(giro * g); x.scale(scala, scala); f(); x.restore(); }

/** Falce di luce: un fendente che si assottiglia alle punte. */
function falce(x: C2, cx: number, cy: number, r: number, da: number, a: number, sp: number, c: Tinta, forza = 1) {
  const p = new Path2D(), n = 28;
  for (let i = 0; i <= n; i++) { const t = i / n, w = (da + (a - da) * t) * g; p.lineTo(cx + Math.cos(w) * r, cy + Math.sin(w) * r); }
  for (let i = n; i >= 0; i--) { const t = i / n, w = (da + (a - da) * t) * g, q = r - sp * Math.sin(Math.PI * Math.pow(t, 0.7)); p.lineTo(cx + Math.cos(w) * q, cy + Math.sin(w) * q); }
  p.closePath(); x.save(); x.globalCompositeOperation = 'lighter'; x.shadowColor = c[1]; x.shadowBlur = sp * 1.6 * scalaDi(x);
  x.fillStyle = alone(x, cx, cy, r, vela(c[1], 0), vela(c[1], 0.15 * forza), vela(c[1], 0.8 * forza), vela(c[2], forza)); x.fill(p); x.restore();
  brilla(x, arco(cx, cy, r, da + 6, a - 4), c[1], sp * 0.16, forza, c[2]);
}
function raggi(x: C2, cx: number, cy: number, n: number, r0: number, r1: number, c: Tinta, r: () => number, w = 1) {
  for (let i = 0; i < n; i++) { const a = (i / n + (r() - 0.5) * 0.5 / n) * Math.PI * 2, q = r1 * (0.6 + r() * 0.4); brilla(x, linea(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, cx + Math.cos(a) * q, cy + Math.sin(a) * q), c[1], w * (0.5 + r()), 0.7, c[2]); }
}
function lampo(x: C2, x0: number, y0: number, x1: number, y1: number, c: Tinta, r: () => number, w = 2.4, rami = 2) {
  const q = [x0, y0], n = 6, dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy);
  for (let i = 1; i < n; i++) { const t = i / n, s = (i % 2 ? 1 : -1) * (0.05 + r() * 0.1) * l; q.push(x0 + dx * t - (dy / l) * s, y0 + dy * t + (dx / l) * s); }
  q.push(x1, y1); brilla(x, linea(...q), c[1], w, 1, c[2]);
  for (let i = 0; i < rami; i++) { const k = 2 * (1 + Math.floor(r() * (n - 2))), a = Math.atan2(dy, dx) + (r() - 0.5) * 2.2, s = l * 0.24; brilla(x, linea(q[k], q[k + 1], q[k] + Math.cos(a) * s * 0.5 + 2, q[k + 1] + Math.sin(a) * s * 0.5, q[k] + Math.cos(a + 0.3) * s, q[k + 1] + Math.sin(a + 0.3) * s), c[1], w * 0.45, 0.8, c[2]); }
}
/** Lama scura con filo acceso, come nelle bozze: punta in alto. Lunga 100, centrata. */
export function lama(x: C2, c: Tinta, tipo: 'sciabola' | 'pugnale' | 'dentata' | 'dritta' = 'sciabola', m: Materia = FERRO, luce = 1) {
  const p = new Path2D();
  if (tipo === 'sciabola') { p.moveTo(-4.4, 22); p.bezierCurveTo(-7, -4, -7.5, -30, 11, -60); p.bezierCurveTo(11.5, -50, 10, -44, 6.5, -37); p.bezierCurveTo(3.6, -22, 3.6, -4, 5, 22); }
  else if (tipo === 'pugnale') { p.moveTo(-4.5, 14); p.bezierCurveTo(-8, 0, -6, -18, 1, -34); p.bezierCurveTo(6, -18, 7, 0, 4.5, 14); }
  else if (tipo === 'dentata') { p.moveTo(-5, 22); p.lineTo(-9, 8); p.lineTo(-5, 4); p.lineTo(-10, -12); p.lineTo(-5, -16); p.lineTo(-7, -32); p.lineTo(4, -54); p.lineTo(9, -26); p.lineTo(6, 22); }
  else { p.moveTo(-6, 22); p.lineTo(-6, -38); p.lineTo(0, -54); p.lineTo(6, -38); p.lineTo(6, 22); }
  p.closePath();
  if (luce > 0.5) { x.save(); x.shadowColor = c[1]; x.shadowBlur = 14 * scalaDi(x); x.fillStyle = c[1]; x.fill(p); x.restore(); }
  volume(x, p, { chiaro: mischia(m.chiaro, c[2], 0.45), medio: m.medio, scuro: m.scuro }, [-10, -58, 22, 82], { bordo: 1, lucido: 0.45 });
  const f = new Path2D(); if (tipo === 'pugnale') { f.moveTo(1, -33); f.bezierCurveTo(6, -18, 7, 0, 4.5, 13); } else if (tipo === 'sciabola') { f.moveTo(-4.4, 20); f.bezierCurveTo(-7, -4, -7.5, -30, 11, -59); } else { f.moveTo(tipo === 'dritta' ? 0 : 4, -53); f.lineTo(tipo === 'dritta' ? 6 : 9, tipo === 'dritta' ? -38 : -26); f.lineTo(6, 20); }
  brilla(x, f, luce > 0.5 ? c[1] : m.chiaro, luce > 0.5 ? 1.5 : 0.8, luce, c[2]);
  const y = tipo === 'pugnale' ? 14 : 22, guardia = new Path2D(); guardia.moveTo(-15, y - 3); guardia.quadraticCurveTo(0, y + 3, 15, y - 3); guardia.lineTo(12, y + 4); guardia.quadraticCurveTo(0, y + 8, -12, y + 4); guardia.closePath();
  const manico = poligono(-2.6, y + 5, 2.6, y + 5, 2.2, y + 22, -2.2, y + 22);
  volume(x, manico, { chiaro: '#8a3a2a', medio: '#4a1a12', scuro: '#1c0805' }, [-3, y + 5, 6, 18], { bordo: 0.7 });
  volume(x, guardia, ORO, [-15, y - 3, 30, 12], { bordo: 0.8, lucido: 0.5 });
  const pomo = new Path2D(); pomo.arc(0, y + 24, 3.6, 0, 7); volume(x, pomo, ORO, [-4, y + 20, 8, 8], { bordo: 0.7, lucido: 0.6 });
}
export function freccia(x: C2, c: Tinta) {
  brilla(x, linea(0, 50, 0, -30), c[1], 2, 0.7, c[2]);
  volume(x, poligono(-1.4, 40, -1.4, -30, 1.4, -30, 1.4, 40), { chiaro: '#d9b98a', medio: '#7a4f28', scuro: '#2e1a0b' }, [-2, -30, 4, 70], { bordo: 0.6 });
  volume(x, poligono(0, -52, 7, -30, 2, -33, 0, -28, -2, -33, -7, -30), { chiaro: '#ffffff', medio: '#8fa8bd', scuro: '#26323f' }, [-7, -52, 14, 24], { bordo: 0.8, lucido: 0.6 });
  for (const s of [-1, 1]) volume(x, poligono(s * 1.4, 26, s * 7, 34, s * 7, 46, s * 1.4, 39), { chiaro: c[2], medio: c[1], scuro: c[0] }, [-7, 26, 14, 20], { bordo: 0.6 });
}
export function fiamma(x: C2, cx: number, cy: number, s: number, c: Tinta, r: () => number) {
  x.save(); x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 9; i++) {
    const k = 1 - i / 11, w = s * 0.42 * k, h = s * (1.05 - i * 0.075), d = (r() - 0.5) * s * 0.35, p = new Path2D(); const y = cy + s * 0.5;
    p.moveTo(cx, y); p.bezierCurveTo(cx - w * 1.5, y - h * 0.15, cx - w * 1.2, y - h * 0.55, cx + d * 0.6, y - h * 0.68); p.quadraticCurveTo(cx + d * 0.4, y - h * 0.85, cx + d, y - h); p.bezierCurveTo(cx + d + w * 0.5, y - h * 0.6, cx + w * 1.7, y - h * 0.35, cx, y);
    x.shadowColor = c[1]; x.shadowBlur = s * 0.07 * scalaDi(x); x.fillStyle = sfuma(x, 0, y, 0, y - h, vela(i > 5 ? c[2] : c[1], i > 5 ? 0.3 : 0.16), vela(i > 6 ? c[2] : c[1], 0.3), vela(c[1], 0.05)); x.fill(p); if (i % 3 === 0) brilla(x, p, c[1], s * 0.008, 0.45, c[2]);
  }
  x.restore();
}
function sfera(x: C2, cx: number, cy: number, r: number, c: Tinta, nera = false) {
  x.save(); x.shadowColor = c[1]; x.shadowBlur = r * 0.9 * scalaDi(x); const p = arco(cx, cy, r, 0, 360);
  x.fillStyle = nera ? alone(x, cx, cy, r, '#000000', '#050210', '#0d0626', vela(c[1], 0.9)) : alone(x, cx - r * 0.3, cy - r * 0.35, r * 1.35, '#ffffff', c[2], c[1], c[0]); x.fill(p); x.fill(p); x.restore();
  brilla(x, arco(cx, cy, r, 180, 330), c[1], r * 0.06, 1, c[2]);
}
function ali(x: C2, cx: number, cy: number, s: number, c: Tinta) {
  for (const v of [-1, 1]) for (let i = 0; i < 6; i++) {
    const a = (-78 + i * 21) * g, l = s * (1 - i * 0.11), ex = cx + v * Math.cos(a) * l, ey = cy + Math.sin(a) * l * 0.95, p = new Path2D();
    p.moveTo(cx + v * 2, cy + i * 1.6); p.quadraticCurveTo(cx + v * (s * 0.5), cy - s * 0.5 + i * s * 0.16, ex, ey); p.quadraticCurveTo(cx + v * s * 0.42, cy - s * 0.18 + i * s * 0.17, cx + v * 2, cy + 5 + i * 1.6);
    x.save(); x.globalCompositeOperation = 'lighter'; x.shadowColor = c[1]; x.shadowBlur = 5 * scalaDi(x); x.fillStyle = sfuma(x, cx, cy, ex, ey, vela(c[1], 0.15), vela(c[1], 0.55), vela(c[2], 0.95)); x.fill(p); x.restore();
    const o = new Path2D(); o.moveTo(cx + v * 2, cy + i * 1.6); o.quadraticCurveTo(cx + v * (s * 0.5), cy - s * 0.5 + i * s * 0.16, ex, ey); brilla(x, o, c[1], 0.8, 0.8, c[2]);
  }
}
export function goccia(x: C2, cx: number, cy: number, s: number, c: Tinta) {
  const p = new Path2D(); p.moveTo(cx, cy - s); p.bezierCurveTo(cx + s * 0.2, cy - s * 0.4, cx + s * 0.75, cy, cx + s * 0.62, cy + s * 0.4); p.arc(cx, cy + s * 0.38, s * 0.62, 0, Math.PI); p.bezierCurveTo(cx - s * 0.75, cy, cx - s * 0.2, cy - s * 0.4, cx, cy - s);
  x.save(); x.shadowColor = c[1]; x.shadowBlur = s * 0.6 * scalaDi(x); x.fillStyle = c[1]; x.fill(p); x.restore();
  volume(x, p, { chiaro: c[2], medio: c[1], scuro: c[0] }, [cx - s * 0.65, cy - s, s * 1.3, s * 2], { lucido: 0.9, bordo: s * 0.05 });
}
export function scudo(x: C2, cx: number, cy: number, s: number, m: Materia, c: Tinta, luce = 1) {
  const f = (k: number) => { const p = new Path2D(), q = s * k; p.moveTo(cx, cy - q); p.quadraticCurveTo(cx + q * 0.45, cy - q * 0.72, cx + q * 0.82, cy - q * 0.72); p.bezierCurveTo(cx + q * 0.86, cy + q * 0.2, cx + q * 0.45, cy + q * 0.75, cx, cy + q); p.bezierCurveTo(cx - q * 0.45, cy + q * 0.75, cx - q * 0.86, cy + q * 0.2, cx - q * 0.82, cy - q * 0.72); p.quadraticCurveTo(cx - q * 0.45, cy - q * 0.72, cx, cy - q); return p; };
  if (luce > 0.5) { x.save(); x.shadowColor = c[1]; x.shadowBlur = s * 0.5 * scalaDi(x); x.fillStyle = c[1]; x.fill(f(1)); x.restore(); }
  volume(x, f(1), ORO, [cx - s, cy - s, s * 2, s * 2], { lucido: 0.5 }); volume(x, f(0.82), m, [cx - s, cy - s, s * 2, s * 2], { lucido: 0.4 });
  const r = f(0.6); /* filetto che segue il bordo e borchia: niente croci (NO4) */ if (luce > 0.5) brilla(x, r, c[1], s * 0.045, 0.7, c[2]); else { x.strokeStyle = ORO.medio; x.lineWidth = s * 0.05; x.stroke(r); }
  const b = arco(cx, cy - s * 0.12, s * 0.2, 0, 360); volume(x, b, ORO, [cx - s * 0.2, cy - s * 0.32, s * 0.4, s * 0.4], { lucido: 0.8 });
}
/** Testa di leone che ruggisce, di fronte: criniera a fiamme, occhi accesi. Centrata, raggio s. */
export function leone(x0: C2, cx: number, cy: number, s: number, c: Tinta, oro: Materia = ORO) {
  const [q, x] = tela(x0.canvas.width, x0.canvas.height); x.setTransform(x0.getTransform());
  const P = (...q: number[]) => { const p = new Path2D(); p.moveTo(cx + q[0] * s, cy + q[1] * s); for (let i = 2; i < q.length; i += 4) p.quadraticCurveTo(cx + q[i] * s, cy + q[i + 1] * s, cx + q[i + 2] * s, cy + q[i + 3] * s); p.closePath(); return p; }, B: [number, number, number, number] = [cx - s, cy - s, s * 2, s * 2];
  for (const [n, r0, m] of [[17, 1, { chiaro: c[1], medio: mischia(c[1], c[0], 0.55), scuro: c[0] }], [15, 0.84, { chiaro: mischia(oro.medio, c[1], 0.35), medio: mischia(oro.medio, c[0], 0.45), scuro: oro.scuro }], [11, 0.66, oro]] as [number, number, Materia][]) for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + r0 * 3, k = r0 * (1 + (i % 2 ? 0.09 : -0.07)); x.save(); x.translate(cx, cy); x.rotate(a); const p = new Path2D(); p.moveTo(-s * 0.17, -s * 0.3); p.quadraticCurveTo(-s * 0.24, -s * 0.72 * k, s * 0.13, -s * 1.06 * k); p.quadraticCurveTo(s * 0.03, -s * 0.72 * k, s * 0.2, -s * 0.3); p.closePath(); volume(x, p, m, [-s * 0.2, -s * k, s * 0.4, s * 0.7 * k], { bordo: s * 0.03, lucido: 0.2 }); x.restore(); }
  // muso: fronte larga, zigomi, mascella aperta
  volume(x, P(0, -0.44, 0.3, -0.46, 0.42, -0.24, 0.5, 0.02, 0.34, 0.26, 0.34, 0.56, 0.12, 0.72, 0, 0.76, -0.12, 0.72, -0.34, 0.56, -0.34, 0.26, -0.5, 0.02, -0.42, -0.24, -0.3, -0.46, 0, -0.44), oro, B, { bordo: s * 0.045, lucido: 0.4 });
  x.fillStyle = '#2a0f06'; x.fill(P(0, 0.2, 0.18, 0.2, 0.27, 0.12, 0.3, 0.38, 0.2, 0.6, 0, 0.66, -0.2, 0.6, -0.3, 0.38, -0.27, 0.12, -0.18, 0.2, 0, 0.2)); x.fillStyle = '#8a2416'; x.fill(P(0, 0.42, 0.13, 0.42, 0.14, 0.54, 0, 0.62, -0.14, 0.54, -0.13, 0.42, 0, 0.42));
  volume(x, P(0, -0.08, 0.1, -0.06, 0.13, 0.06, 0.3, 0.04, 0.29, 0.2, 0.14, 0.26, 0, 0.19, -0.14, 0.26, -0.29, 0.2, -0.3, 0.04, -0.13, 0.06, -0.1, -0.06, 0, -0.08), { chiaro: oro.chiaro, medio: mischia(oro.medio, oro.chiaro, 0.4), scuro: oro.medio }, [cx - s * 0.3, cy - s * 0.08, s * 0.6, s * 0.34], { bordo: s * 0.022 }); x.fillStyle = '#1c0804'; x.fill(P(0, 0.0, 0.14, -0.05, 0.12, 0.04, 0.06, 0.13, 0, 0.13, -0.06, 0.13, -0.12, 0.04, -0.14, -0.05, 0, 0));
  x.strokeStyle = vela(oro.scuro, 0.8); x.lineWidth = s * 0.026; x.lineCap = 'round'; for (const v of [-1, 1]) for (const [a, b, d, e] of [[0.07, -0.4, 0.05, -0.12], [0.16, -0.44, 0.2, -0.34], [0.4, 0.02, 0.3, 0.12]]) x.stroke(linea(cx + v * a * s, cy + b * s, cx + v * d * s, cy + e * s));
  x.fillStyle = '#fff2d2'; for (const v of [-1, 1]) { x.fill(P(v * 0.24, 0.18, v * 0.22, 0.36, v * 0.155, 0.46, v * 0.1, 0.32, v * 0.1, 0.21, v * 0.18, 0.24, v * 0.24, 0.18)); x.fill(P(v * 0.21, 0.6, v * 0.17, 0.5, v * 0.16, 0.42, v * 0.1, 0.52, v * 0.1, 0.62, v * 0.16, 0.62, v * 0.21, 0.6)); }
  dipinto(q, 'leone', 0.8); for (const v of [-1, 1]) { x.fillStyle = '#140402'; x.fill(poligono(cx + v * 0.07 * s, cy - 0.06 * s, cx + v * 0.12 * s, cy - 0.17 * s, cx + v * 0.4 * s, cy - 0.3 * s, cx + v * 0.36 * s, cy - 0.1 * s, cx + v * 0.2 * s, cy - 0.02 * s)); x.fillStyle = c[2]; x.shadowColor = '#ff7a2a'; x.shadowBlur = s * 0.16 * scalaDi(x); x.fill(P(v * 0.14, -0.1, v * 0.2, -0.17, v * 0.32, -0.17, v * 0.26, -0.06, v * 0.14, -0.1)); x.shadowBlur = 0; }
  x0.save(); x0.setTransform(1, 0, 0, 1, 0, 0); x0.shadowColor = c[1]; x0.shadowBlur = q.width * 0.1; x0.drawImage(q, 0, 0); x0.restore();
}
/** Scudo di bronzo ritagliato, senza fondo: la promessa del Fabbro. */
export function insegnaScudo(lato = 48): Tela { const [q, x] = tela(lato, lato); x.scale(lato / 100, lato / 100); scudo(x, 50, 51, 45, { chiaro: '#c08a4c', medio: '#75481f', scuro: '#2c1608' }, T.oro, 0.4); return q; }
function occhio(x: C2, c: Tinta) {
  const p = new Path2D(); p.moveTo(10, 52); p.quadraticCurveTo(50, 14, 92, 46); p.quadraticCurveTo(52, 84, 10, 52); p.closePath();
  x.save(); x.fillStyle = '#02060c'; x.fill(p); x.clip(p); sfera(x, 52, 48, 19, c); x.fillStyle = '#01030a'; x.beginPath(); x.ellipse(52, 48, 4, 15, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(45, 40, 3.4, 0, 7); x.fill(); x.restore(); brilla(x, p, c[1], 2.4, 1, c[2]);
  brilla(x, linea(14, 36, 46, 12, 88, 26), c[1], 1.6, 0.8, c[2]);
}
function vortici(x: C2, c: Tinta, r: () => number, n = 4) {
  for (let i = 0; i < n; i++) { const p = new Path2D(), y = 24 + i * (56 / n), d = 10 + r() * 8; p.moveTo(6, y + 8); p.bezierCurveTo(34, y - 10, 58, y + 14, 78 - r() * 12, y); for (let t = 0; t < 1.6; t += 0.1) { const a = t * Math.PI, q = d * (1 - t / 2.1); p.lineTo(78 - r() * 0.6 + Math.sin(a) * q - 4, y - d + Math.cos(a) * q); } brilla(x, p, c[1], 1.7, 0.95, c[2]); }
}
function spirito(x: C2, cx: number, cy: number, s: number, c: Tinta) {
  const p = new Path2D(); p.moveTo(cx - s * 0.5, cy); p.bezierCurveTo(cx - s * 0.5, cy - s * 0.9, cx + s * 0.5, cy - s * 0.9, cx + s * 0.5, cy); p.bezierCurveTo(cx + s * 0.55, cy + s * 0.6, cx + s * 0.1, cy + s * 0.7, cx + s * 0.7, cy + s * 1.35); p.bezierCurveTo(cx - s * 0.1, cy + s * 1.1, cx - s * 0.55, cy + s * 0.7, cx - s * 0.5, cy);
  x.save(); x.globalCompositeOperation = 'lighter'; x.shadowColor = c[1]; x.shadowBlur = s * 0.5 * scalaDi(x); x.fillStyle = sfuma(x, cx, cy - s, cx + s * 0.4, cy + s * 1.3, vela(c[2], 0.95), vela(c[1], 0.6), vela(c[1], 0)); x.fill(p); x.restore();
  x.fillStyle = '#0a0220'; for (const v of [-0.2, 0.22]) { x.beginPath(); x.ellipse(cx + v * s, cy - s * 0.15, s * 0.1, s * 0.17, v, 0, 7); x.fill(); } x.beginPath(); x.ellipse(cx, cy + s * 0.25, s * 0.1, s * 0.2, 0, 0, 7); x.fill();
}
function luna(x: C2, cx: number, cy: number, s: number, c: Tinta) {
  const p = new Path2D(); p.arc(cx, cy, s, 0.6, 5.3); p.quadraticCurveTo(cx - s * 0.7, cy + s * 0.1, cx + Math.cos(0.6) * s, cy + Math.sin(0.6) * s); p.closePath();
  x.save(); x.shadowColor = c[1]; x.shadowBlur = s * 0.7 * scalaDi(x); x.fillStyle = sfuma(x, cx - s, cy - s, cx + s, cy + s, '#ffffff', c[2], c[1]); x.fill(p); x.fill(p); x.restore();
}
function crepe(x: C2, c: Tinta, r: () => number) {
  for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2 + r() * 0.3, q = [50, 60]; for (let k = 1; k < 5; k++) q.push(50 + Math.cos(a + (r() - 0.5) * 0.5) * k * 12, 60 + Math.sin(a + (r() - 0.5) * 0.5) * k * 7.5); brilla(x, linea(...q), c[1], 1.8 * (0.6 + r() * 0.7), 0.95, c[2]); }
  for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.08 + 0.84 * i / 8), d = 25 + r() * 16, s = 4 + r() * 5, px = 50 + Math.cos(a) * d, py = 56 + Math.sin(a) * d; dentro(x, px, py, r() * 360, s / 10, () => volume(x, poligono(-9, -5, 1, -10, 10, -2, 6, 9, -6, 8), { chiaro: '#d6b48c', medio: '#6a4a30', scuro: '#1d120a' }, [-10, -10, 20, 20], { bordo: 1.4 })); }
}
function fenice(x: C2, c: Tinta, r: () => number) {
  ali(x, 50, 50, 46, c); fiamma(x, 50, 74, 34, c, r);
  const p = new Path2D(); p.moveTo(50, 80); p.bezierCurveTo(38, 60, 44, 44, 50, 36); p.bezierCurveTo(46, 28, 52, 20, 60, 24); p.lineTo(68, 28); p.lineTo(60, 31); p.bezierCurveTo(58, 44, 62, 60, 50, 80);
  x.save(); x.shadowColor = '#fff2b0'; x.shadowBlur = 8 * scalaDi(x); x.fillStyle = sfuma(x, 40, 20, 60, 80, '#ffffff', c[2], c[1]); x.fill(p); x.restore();
}

/** Busto incappucciato: cappuccio, volto in ombra con gli occhi accesi, mantello a pieghe e sciarpa. */
function incappucciato(x: C2, c: Tinta, m: Materia, opz: { sciarpa?: string; occhi?: string } = {}) {
  const manto = new Path2D('M50 10 Q74 14 75 44 Q77 56 86 63 Q96 76 99 104 H1 Q4 76 14 63 Q23 56 25 44 Q26 14 50 10Z'); x.save(); x.shadowColor = c[1]; x.shadowBlur = 9 * scalaDi(x); x.fillStyle = c[0]; x.fill(manto); x.restore();
  volume(x, manto, m, [4, 10, 92, 94], { bordo: 1.3, lucido: 0.25 });
  for (const d of ['M27 60 Q20 78 20 102', 'M36 68 Q31 84 33 102', 'M73 60 Q80 78 80 102', 'M64 68 Q69 84 67 102', 'M50 74 L50 102']) { const q = new Path2D(d); x.strokeStyle = '#00000090'; x.lineWidth = 2.6; x.stroke(q); x.save(); x.translate(-1.2, 0); x.strokeStyle = vela(m.chiaro, 0.35); x.lineWidth = 0.9; x.stroke(q); x.restore(); }
  const vuoto = new Path2D('M50 22 Q66 26 65 46 Q62 60 50 65 Q38 60 35 46 Q34 26 50 22Z'); x.fillStyle = sfuma(x, 0, 22, 0, 66, '#020304', '#000', mischia(c[0], '#000000', 0.4)); x.fill(vuoto); x.strokeStyle = vela(m.chiaro, 0.7); x.lineWidth = 1.1; x.stroke(vuoto);
  for (const v of [-1, 1]) { const o = new Path2D(); o.moveTo(50 + v * 3, 46); o.quadraticCurveTo(50 + v * 8, 41, 50 + v * 12.5, 39.5); o.quadraticCurveTo(50 + v * 10, 46, 50 + v * 3, 46); brilla(x, o, opz.occhi ?? c[1], 1.5, 1, '#fff'); }
  const sc = new Path2D('M31 58 Q50 76 69 58 L74 66 Q50 88 26 66Z'); volume(x, sc, { chiaro: mischia(opz.sciarpa ?? c[1], '#ffffff', 0.35), medio: mischia(opz.sciarpa ?? c[1], '#000000', 0.25), scuro: mischia(opz.sciarpa ?? c[1], '#000000', 0.8) }, [26, 58, 48, 28], { bordo: 1 });
  brilla(x, new Path2D('M27 43 Q28 15 50 11'), c[1], 0.9, 0.9, c[2]);
}
/** Lingua di fuoco piena, da scura a chiara: tre strati sfalsati, così si leggono le punte. */
/** Una perla: bianca in alto, fredda sotto, con un filo d'azzurro sul bordo. t: di un altro colore */
function perla(x: C2, cx: number, cy: number, r: number, t?: Tinta) {
  const p = arco(cx, cy, r, 0, 360); x.save(); x.shadowColor = t ? t[1] : '#dbe8ff'; x.shadowBlur = r * 0.7 * scalaDi(x); x.fillStyle = t ? alone(x, cx - r * 0.3, cy - r * 0.35, r * 1.4, '#ffffff', t[2], t[1], t[0]) : alone(x, cx - r * 0.32, cy - r * 0.38, r * 1.45, '#ffffff', '#f6f9ff', '#a9c0e4', '#3f649f'); x.fill(p); x.restore();
  brilla(x, arco(cx, cy, r * 0.94, 20, 130), T.orlo[1], r * 0.05, 0.9, T.orlo[2]);
}
/** Stella a quattro punte lunghe, sottile: k = quanto è larga la vita */
function stella(x: C2, cx: number, cy: number, s: number, c: Tinta, k: number) {
  const p = new Path2D(); for (let i = 0; i < 8; i++) { const a = i * 45 * g - Math.PI / 2, d = i % 2 ? s * k : s * (i % 4 ? 0.72 : 1); p.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d); } p.closePath();
  x.save(); x.globalCompositeOperation = 'lighter'; x.shadowColor = c[1]; x.shadowBlur = s * 0.3 * scalaDi(x); x.fillStyle = alone(x, cx, cy, s, '#ffffff', c[2], c[1]); x.fill(p); x.restore();
}
function vampa(x: C2, c: Tinta, d: string, dentroD: string, cuore: string, b: [number, number, number, number]) {
  const [X, Y, W, H] = b; x.save(); x.shadowColor = c[1]; x.shadowBlur = 9 * scalaDi(x); x.fillStyle = sfuma(x, X, Y + H, X + W, Y, mischia(c[1], c[0], 0.2), c[1], mischia(c[1], c[0], 0.55)); x.fill(new Path2D(d)); x.shadowBlur = 4 * scalaDi(x); x.shadowColor = c[2]; x.fillStyle = sfuma(x, X, Y + H, X + W, Y, mischia(c[1], c[2], 0.75), mischia(c[1], c[2], 0.35), c[1]); x.fill(new Path2D(dentroD)); x.fillStyle = sfuma(x, X, Y + H, X + W, Y, '#fffdf0', c[2], mischia(c[1], c[2], 0.5)); x.fill(new Path2D(cuore)); x.restore();
  brilla(x, new Path2D(d), c[1], 0.8, 0.6, c[2]);
}

type Ricetta = [keyof typeof T & string, (x: C2, c: Tinta, r: () => number) => void];
const RICETTE: Record<string, Ricetta> = {
  colpo_spaccaguardia: ['bronzo', (x, c, r) => { dentro(x, 44, 54, -8, 1, () => scudo(x, 0, 0, 34, { chiaro: '#7e8894', medio: '#38424e', scuro: '#10151b' }, c)); lampo(x, 58, 16, 40, 92, T.sole, r, 2.6, 4); dentro(x, 62, 44, 38, 0.92, () => lama(x, T.sole)); raggi(x, 46, 52, 12, 3, 24, T.sole, r); }],
  ruota_tempesta: ['acciaio', (x, c, r) => { for (let i = 0; i < 3; i++) dentro(x, 50, 50, i * 120, 1, () => { falce(x, 0, 0, 46, -88, 26, 15, ['#0f1013', '#5f7488', '#b9cbd8'], 0.62); for (let k = 0; k < 5; k++) brilla(x, arco(0, 0, 25 + k * 4.6 + r() * 2, -70 + k * 9, 6 + k * 7), c[1], 0.7 + r() * 0.9, 0.75, c[2]); });  dentro(x, 50, 52, 45, 0.92, () => lama(x, c)); for (let i = 0; i < 9; i++) { const a = r() * 6.28; brilla(x, linea(50 + Math.cos(a) * 40, 50 + Math.sin(a) * 40, 50 + Math.cos(a + 0.18) * 47, 50 + Math.sin(a + 0.18) * 47), T.oro[1], 0.8, 0.8, c[2]); } }],
  carica_leone: ['rame', (x, c, r) => { for (let i = 0; i < 15; i++) { const y = 6 + i * 6.3 + r() * 3, w = 14 + r() * 26; brilla(x, linea(r() * 8, y, w, 50 + (y - 50) * 0.72), c[1], 0.7 + r() * 1.4, 0.75, c[2]); brilla(x, linea(100 - r() * 8, y, 100 - w, 50 + (y - 50) * 0.72), c[1], 0.7 + r() * 1.4, 0.75, c[2]); } leone(x, 50, 51, 43, c); }],
  fendente_sole: ['sole', (x, c, r) => { sfera(x, 50, 36, 17, c); raggi(x, 50, 36, 22, 21, 50, c, r, 1.2); x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = sfuma(x, 30, 0, 70, 0, '#00000000', vela(c[1], 0.7), vela(c[2], 0.9), vela(c[1], 0.7), '#00000000'); x.fillRect(30, 20, 40, 76); x.restore(); dentro(x, 50, 46, 180, 0.9, () => lama(x, c, 'dritta')); falce(x, 50, 52, 40, 20, 160, 11, c); }],
  furia_guerriera: ['rosso', (x, c, r) => { lampo(x, 6, 12, 92, 86, c, r, 2.4, 5); lampo(x, 4, 60, 96, 40, c, r, 1.4, 4); dentro(x, 48, 52, 45, 1.06, () => lama(x, c)); raggi(x, 54, 46, 16, 4, 34, c, r); }],
  lama_ardente: ['brace', (x, c, r) => { vampa(x, c, 'M50 98 Q12 94 14 60 Q16 44 28 32 Q28 46 37 48 Q32 24 54 2 Q52 22 65 32 Q71 40 70 50 Q79 44 80 32 Q92 48 88 68 Q84 96 50 98Z', 'M50 94 Q22 90 24 64 Q26 54 32 48 Q36 58 43 56 Q40 36 54 20 Q56 36 64 44 Q69 54 67 62 Q75 58 78 50 Q84 90 50 94Z', 'M50 90 Q32 86 33 68 Q40 70 46 62 Q48 50 54 40 Q58 54 61 62 Q63 72 70 70 Q68 88 50 90Z', [14, 2, 76, 96]); dentro(x, 50, 54, 24, 1.02, () => lama(x, T.sole)); for (let i = 0; i < 12; i++) sfera(x, 12 + r() * 76, 6 + r() * 80, 0.5 + r() * 1.2, T.sole); }],
  urlo_guerra: ['bronzo', (x, c, r) => { for (let i = 0; i < 4; i++) brilla(x, arco(30, 62, 30 + i * 14, -78, 4), T.oro[1], 2.8 - i * 0.45, 0.95 - i * 0.15, T.oro[2]); raggi(x, 58, 34, 9, 8, 40, T.oro, r, 0.6);
    const p = new Path2D('M64 18 Q84 26 80 48 Q66 44 56 50 Q44 58 40 72 Q34 88 18 90 Q8 90 9 82 Q22 80 26 66 Q32 38 64 18Z'); volume(x, p, { chiaro: '#fff0d2', medio: '#b98a56', scuro: '#3a1d0a' }, [8, 18, 76, 72], { lucido: 0.6, bordo: 1.6 });
    for (const d of ['M40 34 Q50 40 52 54', 'M28 54 Q38 58 42 66', 'M21 74 Q28 76 31 84']) { const q = new Path2D(d); x.strokeStyle = '#1c0c04'; x.lineWidth = 7; x.stroke(q); x.strokeStyle = ORO.scuro; x.lineWidth = 5.4; x.stroke(q); x.strokeStyle = ORO.medio; x.lineWidth = 3.6; x.stroke(q); x.strokeStyle = ORO.chiaro; x.lineWidth = 1.1; x.stroke(q); }
    dentro(x, 72, 33, 21, 1, () => { volume(x, arco(0, 0, 8.5, 0, 360, 1.95), ORO, [-9, -17, 18, 34], { bordo: 1.1, lucido: 0.6 }); x.fillStyle = '#160a04'; x.fill(arco(1, 0, 5.4, 0, 360, 2.3)); }); }],
  pestone_sismico: ['bronzo', (x, c, r) => { brilla(x, arco(50, 60, 44, 0, 360, 0.5), c[1], 2.4, 0.8, c[2]); brilla(x, arco(50, 60, 30, 0, 360, 0.5), c[1], 1.6, 0.8, c[2]); crepe(x, T.brace, r); const p = new Path2D(); p.moveTo(38, 4); p.lineTo(62, 4); p.lineTo(60, 38); p.quadraticCurveTo(76, 44, 78, 56); p.lineTo(36, 58); p.closePath(); volume(x, p, { chiaro: '#b89a72', medio: '#54402c', scuro: '#17100a' }, [36, 4, 42, 54], { bordo: 1.4, lucido: 0.3 }); volume(x, poligono(35, 14, 65, 14, 63, 22, 36, 22), ORO, [35, 14, 30, 8], { bordo: 0.9, lucido: 0.5 }); }],
  affondo_ruggente: ['bronzo', (x, c, r) => { falce(x, 26, 84, 74, -82, -8, 20, c); falce(x, 20, 90, 52, -84, -6, 15, T.sole); dentro(x, 46, 56, 45, 0.95, () => lama(x, c, 'dritta')); raggi(x, 78, 24, 12, 2, 20, T.sole, r); }],
  pelle_bronzo: ['bronzo', (x, c, r) => { raggi(x, 50, 46, 16, 34, 54, T.oro, r, 0.7); const M: Materia = { chiaro: '#ffe2b4', medio: '#b06c2e', scuro: '#371805' };
    for (const v of [-1, 1]) for (let i = 2; i >= 0; i--) volume(x, new Path2D(v < 0 ? `M24 ${22 + i * 9} Q6 ${20 + i * 11} 4 ${42 + i * 11} Q16 ${40 + i * 9} 28 ${40 + i * 8}Z` : `M76 ${22 + i * 9} Q94 ${20 + i * 11} 96 ${42 + i * 11} Q84 ${40 + i * 9} 72 ${40 + i * 8}Z`), M, [2, 20, 96, 50], { bordo: 1.1, lucido: 0.4 });
    const p = new Path2D('M26 16 Q38 26 50 26 Q62 26 74 16 Q82 40 74 62 Q66 84 50 92 Q34 84 26 62 Q18 40 26 16Z'); volume(x, p, M, [20, 16, 60, 76], { lucido: 0.75, bordo: 1.8 });
    for (const d of ['M50 30 V84', 'M28 42 Q38 56 50 48 Q62 56 72 42', 'M32 62 Q42 68 50 63 Q58 68 68 62', 'M37 76 Q44 80 50 77 Q56 80 63 76']) { const q = new Path2D(d); x.strokeStyle = '#2a1004d0'; x.lineWidth = 3; x.stroke(q); x.save(); x.translate(0, 1.6); x.strokeStyle = '#ffe6bcb0'; x.lineWidth = 0.9; x.stroke(q); x.restore(); }
    volume(x, poligono(50, 27, 58, 37, 50, 49, 42, 37), ORO, [42, 27, 16, 22], { bordo: 1, lucido: 0.9 }); }],
  spirito_indomito: ['giada', (x, c, r) => { dentro(x, 0, -4, 0, 1, () => vampa(x, T.vita, 'M50 98 Q12 94 14 60 Q16 44 28 32 Q28 46 37 48 Q32 24 54 2 Q52 22 65 32 Q71 40 70 50 Q79 44 80 32 Q92 48 88 68 Q84 96 50 98Z', 'M50 94 Q22 90 24 64 Q26 54 32 48 Q36 58 43 56 Q40 36 54 20 Q56 36 64 44 Q69 54 67 62 Q75 58 78 50 Q84 90 50 94Z', 'M50 90 Q32 86 33 68 Q40 70 46 62 Q48 50 54 40 Q58 54 61 62 Q63 72 70 70 Q68 88 50 90Z', [14, 2, 76, 96])); const p = new Path2D(); p.moveTo(50, 88); p.bezierCurveTo(10, 60, 20, 32, 38, 34); p.quadraticCurveTo(47, 35, 50, 45); p.quadraticCurveTo(53, 35, 62, 34); p.bezierCurveTo(80, 32, 90, 60, 50, 88); volume(x, p, { chiaro: '#eaffd8', medio: '#1f8f50', scuro: '#032413' }, [18, 34, 64, 54], { lucido: 0.9, bordo: 1.8 }); brilla(x, p, c[1], 1.2, 0.7, c[2]); for (let i = 0; i < 8; i++) sfera(x, 14 + r() * 72, 4 + r() * 60, 0.6 + r(), T.sole); }],

  lama_volante: ['acqua', (x, c, r) => { falce(x, 50, 50, 44, 190, 330, 14, c); falce(x, 50, 50, 44, 10, 150, 14, c); for (let i = 0; i < 4; i++) dentro(x, 50, 50, 20 + i * 90, 0.72, () => { const p = poligono(-6, -6, 0, -52, 9, -10, 6, 0); volume(x, p, { chiaro: '#ffffff', medio: '#7ea6ac', scuro: '#13282c' }, [-6, -52, 15, 52], { bordo: 1.4, lucido: 0.5 }); }); volume(x, arco(50, 50, 8, 0, 360), ORO, [42, 42, 16, 16], { lucido: 0.7 }); raggi(x, 50, 50, 10, 34, 50, c, r, 0.6); }],
  lame_gemelle: ['acqua', (x, c) => { for (const [a, k] of [[-30, 1], [0, 0.7], [30, 1]] as const) dentro(x, 50, 50, a, 1, () => falce(x, -30, 0, 66, -38, 38, 9 * k, c)); dentro(x, 40, 54, 38, 1.06, () => lama(x, c, 'pugnale')); dentro(x, 60, 54, -38, 1.06, () => lama(x, c, 'pugnale')); }],
  passo_ombra: ['acqua', (x, c, r) => { for (let i = 3; i > 0; i--) { x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.42 - i * 0.09; x.translate(-i * 13 + 8, i * 2); x.fillStyle = sfuma(x, 0, 0, 100, 0, vela(c[1], 0), c[1]); x.fill(new Path2D('M50 10 Q74 14 75 44 Q77 56 86 63 Q96 76 99 104 H1 Q4 76 14 63 Q23 56 25 44 Q26 14 50 10Z')); x.restore(); }
    for (let i = 0; i < 8; i++) brilla(x, linea(0, 14 + i * 11 + r() * 5, 24 + r() * 14, 14 + i * 11), c[1], 0.9, 0.7, c[2]); dentro(x, 8, 4, 0, 0.94, () => incappucciato(x, c, { chiaro: '#4f8a8c', medio: '#12343a', scuro: '#020a0c' })); }],
  pioggia_lame: ['acqua', (x, c, r) => { brilla(x, arco(50, 50, 41, 0, 360), c[1], 1.6, 0.8, c[2]); raggi(x, 50, 50, 20, 14, 46, c, r, 0.7); for (let i = 0; i < 8; i++) dentro(x, 50, 50, i * 45 + 12, 0.62, () => { x.translate(0, -36); lama(x, c, 'pugnale'); }); sfera(x, 50, 50, 8, c); }],
  velo_notte: ['notte', (x, c) => { luna(x, 60, 36, 26, c); const p = new Path2D(); p.moveTo(6, 78); p.bezierCurveTo(26, 40, 44, 98, 62, 62); p.bezierCurveTo(74, 40, 84, 60, 98, 48); p.lineTo(98, 100); p.lineTo(6, 100); p.closePath(); x.fillStyle = sfuma(x, 0, 45, 0, 100, '#1b3a86ee', '#050b22'); x.fill(p); for (let i = 0; i < 4; i++) { const q = new Path2D(), d = i * 8; q.moveTo(2, 78 + d); q.bezierCurveTo(26, 40 + d, 44, 98 + d * 0.6, 62, 62 + d); q.bezierCurveTo(74, 40 + d, 84, 60 + d, 98, 48 + d); brilla(x, q, c[1], 1.6 - i * 0.25, 0.9 - i * 0.16, c[2]); } }],
  veleno_lunare: ['veleno', (x, c, r) => { luna(x, 66, 32, 22, T.argento); dentro(x, 42, 50, 35, 1.12, () => lama(x, c, 'pugnale')); goccia(x, 34, 76, 14, c); goccia(x, 58, 82, 8, c); goccia(x, 76, 70, 5.5, c); for (let i = 0; i < 9; i++) sfera(x, 12 + r() * 78, 56 + r() * 38, 1 + r() * 2, c); }],
  freccia_perforante: ['notte', (x, c, r) => { for (let i = 0; i < 3; i++) dentro(x, 66 - i * 17, 34 + i * 17, 45, 1, () => brilla(x, arco(0, 0, 25 - i * 5, 0, 360, 0.34), c[1], 2 - i * 0.4, 0.9, c[2])); dentro(x, 50, 50, 45, 1.12, () => freccia(x, c)); raggi(x, 88, 12, 12, 1, 26, T.argento, r, 0.9); }],
  raffica: ['notte', (x, c, r) => { for (let i = 0; i < 5; i++) dentro(x, 50, 106, -44 + i * 22, 0.94, () => { x.translate(0, -52); freccia(x, c); }); brilla(x, arco(50, 106, 98, -140, -40), c[1], 1.6, 0.8, c[2]); raggi(x, 50, 100, 12, 4, 34, c, r); }],
  cielo_frecce: ['notte', (x, c, r) => { brilla(x, arco(50, 84, 38, 0, 360, 0.26), c[1], 2, 1, c[2]); brilla(x, arco(50, 84, 24, 0, 360, 0.26), c[1], 1.4, 0.8, c[2]); for (const [a, b, s] of [[22, 28, 0.6], [74, 24, 0.6], [38, 50, 0.72], [64, 56, 0.72], [50, 34, 0.86]] as const) dentro(x, a, b, 188 + r() * 6, s, () => freccia(x, c)); }],
  occhio_falco: ['argento', (x, c, r) => { raggi(x, 52, 48, 18, 26, 52, c, r, 0.7); occhio(x, ['#1c1002', '#ffb52e', '#fff0b8']); }],
  respiro_vento: ['argento', (x, c, r) => { for (const [d, w] of [['M4 40 Q30 28 56 36 Q80 42 80 24 Q78 10 64 12 Q54 15 57 25 Q61 32 68 26', 3.4], ['M2 56 Q34 44 66 54 Q96 62 94 80 Q90 94 77 90 Q68 85 73 76 Q79 71 84 78', 3.4], ['M8 72 Q28 62 46 70 Q62 78 57 89 Q50 97 42 91 Q38 85 45 82', 2.6]] as const) { const q = new Path2D(d); x.save(); x.lineCap = 'round'; x.globalCompositeOperation = 'lighter'; x.shadowColor = c[1]; x.shadowBlur = 8 * scalaDi(x); x.strokeStyle = vela(c[1], 0.4); x.lineWidth = w * 3; x.stroke(q); x.restore(); brilla(x, q, c[1], w, 1, c[2]); }
    for (let i = 0; i < 5; i++) dentro(x, 14 + r() * 74, 14 + r() * 74, r() * 360, 0.5 + r() * 0.4, () => volume(x, new Path2D('M0 -11 Q8 -3 0 11 Q-8 -3 0 -11Z'), { chiaro: '#ffffff', medio: '#9cc9e4', scuro: '#1f4a68' }, [-6, -11, 12, 22], { bordo: 0.9 })); }],

  morso_ombra: ['viola', (x, c, r) => { x.fillStyle = alone(x, 50, 50, 40, vela(T.cremisi[1], 0.9), vela(c[1], 0.35), '#00000000'); x.fillRect(0, 0, 100, 100); raggi(x, 50, 50, 10, 4, 26, T.cremisi, r, 0.8);
    for (const v of [1, -1]) { x.save(); x.translate(50, 50); x.scale(1, v); x.translate(-50, -50); for (const [a, l, w] of [[16, 34, 9], [32, 24, 7], [44, 20, 6], [56, 20, 6], [68, 24, 7], [84, 34, 9]] as const) volume(x, new Path2D(`M${a - w} 20 Q${a - w * 0.5} ${20 + l * 0.6} ${a + (50 - a) * 0.12} ${20 + l} Q${a + w * 0.7} ${20 + l * 0.5} ${a + w} 20Z`), { chiaro: '#ffffff', medio: '#d2bfe8', scuro: '#4a2a72' }, [a - w, 20, w * 2, l], { bordo: 0.9, lucido: 0.5 });
      const p = new Path2D('M-4 -4 H104 V16 Q92 34 84 25 Q68 30 60 25 Q50 29 40 25 Q30 30 16 25 Q8 34 -4 16Z'); volume(x, p, { chiaro: '#8a4ac8', medio: '#38145e', scuro: '#0c0218' }, [-4, -4, 108, 38], { bordo: 1.2, lucido: 0.3 }); x.restore(); } }],
  artiglio_spettrale: ['viola', (x, c) => { for (let i = 0; i < 4; i++) dentro(x, 50, 50, 28, 1, () => falce(x, -42 + i * 15 - 24, 4 + i * 2, 62, -44 + i * 2, 40 - i * 3, 9 + (i === 1 || i === 2 ? 4 : 0), i === 2 ? T.cremisi : c)); }],
  balzo_infernale: ['cremisi', (x, c, r) => { for (let i = 0; i < 12; i++) brilla(x, linea(20 + r() * 40, r() * 16, 44 + r() * 14, 62 + r() * 8), c[1], 0.8 + r() * 2.2, 0.7, c[2]); brilla(x, arco(52, 80, 40, 0, 360, 0.3), c[1], 2.4, 1, c[2]); brilla(x, arco(52, 80, 26, 0, 360, 0.3), c[1], 1.8, 1, c[2]); fiamma(x, 52, 62, 62, c, r); dentro(x, 50, 48, 172, 0.9, () => lama(x, c, 'dentata')); }],
  esplosione_ombra: ['viola', (x, c, r) => { const p = new Path2D(); for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2, d = i % 2 ? 22 : 34 + r() * 15; p.lineTo(50 + Math.cos(a) * d, 50 + Math.sin(a) * d); } p.closePath(); x.fillStyle = '#06010fcc'; x.fill(p); brilla(x, p, c[1], 1.8, 1, c[2]); sfera(x, 50, 50, 17, c, true); raggi(x, 50, 50, 14, 20, 50, T.cremisi, r, 0.8); }],
  lama_vorace: ['cremisi', (x, c, r) => { falce(x, 50, 50, 42, 110, 260, 14, c); falce(x, 50, 50, 42, -60, 70, 14, T.viola); dentro(x, 50, 48, 22, 1.04, () => lama(x, c, 'dentata')); goccia(x, 26, 76, 11, c); goccia(x, 78, 80, 7, c); raggi(x, 58, 20, 8, 2, 16, c, r); }],
  guscio_ombra: ['viola', (x, c) => { sfera(x, 50, 50, 41, c, true); x.save(); x.clip(arco(50, 50, 41, 0, 360)); for (let i = -3; i < 4; i++) for (let k = -3; k < 4; k++) { const cx = 50 + i * 17.3 + (k % 2 ? 8.6 : 0), cy = 50 + k * 15, q = new Path2D(); for (let n = 0; n < 6; n++) q.lineTo(cx + Math.sin(n * 60 * g) * 9.6, cy + Math.cos(n * 60 * g) * 9.6); q.closePath(); const d = Math.hypot(cx - 50, cy - 50) / 44; brilla(x, q, c[1], 0.8, 0.25 + d * 0.65, c[2]); } x.restore(); brilla(x, arco(50, 50, 41, 0, 360), c[1], 2.4, 1, c[2]); dentro(x, 50, 50, 0, 0.5, () => lama(x, T.cremisi, 'dentata')); }],
  globo_vuoto: ['perla', (x, c, r) => { raggi(x, 50, 50, 16, 25, 48, c, r, 0.55); for (let i = 0; i < 3; i++) { falce(x, 50, 50, 46, i * 120 - 24, i * 120 + 74, 5, c, 0.6); brilla(x, arco(50, 50, 47.5, i * 120 - 18, i * 120 + 66), T.orlo[1], 1.3, 0.9, T.orlo[2]); }
    perla(x, 50, 50, 24); dentro(x, 50, 50, -20, 1, () => { brilla(x, arco(0, 0, 37, -18, 198, 0.24), T.orlo[1], 1.7, 1, '#ffffff'); perla(x, 35, 2.6, 4.4, T.filo); }); stella(x, 42, 41, 14, c, 0.12); }],
  fuoco_vuoto: ['perla', (x, c, r) => { const fuori = 'M50 97 Q16 95 13 66 Q11 48 24 36 Q26 50 33 52 Q28 26 48 3 Q50 24 62 34 Q68 42 67 54 Q77 50 78 36 Q91 52 87 70 Q83 95 50 97Z', chiara: Tinta = ['#5a7fb8', '#d3e2f6', '#ffffff']; x.save(); x.shadowColor = T.orlo[1]; x.shadowBlur = 11 * scalaDi(x); x.fillStyle = T.orlo[1]; x.fill(new Path2D(fuori)); x.restore();
    vampa(x, chiara, fuori, 'M50 93 Q23 91 21 67 Q21 58 27 52 Q33 62 40 58 Q37 38 49 20 Q53 38 61 46 Q67 56 65 64 Q74 62 78 56 Q81 90 50 93Z', 'M50 90 Q31 88 30 72 Q38 74 44 66 Q45 53 50 41 Q57 55 59 64 Q61 74 70 74 Q68 88 50 90Z', [13, 3, 76, 94]);
    for (const d of ['M34 86 Q24 74 30 62', 'M44 84 Q38 64 47 44', 'M66 86 Q77 76 73 66', 'M56 82 Q61 70 56 58']) { x.strokeStyle = '#7fa9d899'; x.lineWidth = 1.4; x.lineCap = 'round'; x.stroke(new Path2D(d)); }
    const cuore = new Path2D('M50 88 Q40 86 41 77 Q47 74 50 63 Q53 74 59 77 Q60 86 50 88Z'); x.fillStyle = sfuma(x, 0, 63, 0, 88, '#fff8e2', T.filo[1], '#b67f2c'); x.fill(cuore); brilla(x, new Path2D(fuori), T.orlo[1], 1.6, 1, T.orlo[2]);
    for (let i = 0; i < 9; i++) stella(x, 8 + r() * 84, 5 + r() * 50, 1.8 + r() * 3, i % 4 ? T.orlo : T.filo, 0.16); }],
  spiriti_vendicativi: ['perla', (x, c, r) => { const n = [[3, 88], [27, 30], [50, 74], [73, 25], [98, 62]]; brilla(x, linea(...n.flat()), T.orlo[1], 2.4, 0.6, c[2]); brilla(x, linea(...n.flat()), c[1], 0.9, 1, '#ffffff');
    for (const [i, [a, b]] of n.slice(1, 4).entries()) { raggi(x, a, b, 10, 12, 23, c, r, 0.55); dentro(x, a, b, [-18, 14, 22][i], 1 + i * 0.05, () => { const q = i % 2 ? -1 : 1; x.save(); x.shadowColor = T.orlo[1]; x.shadowBlur = 8 * scalaDi(x);
      volume(x, poligono(0, -23 * q, 11, -4 * q, 5, 18 * q, -7, 13 * q, -10, -6 * q), { chiaro: '#ffffff', medio: '#d6e2f2', scuro: '#46668e' }, [-11, -23, 22, 46], { bordo: 1.2, lucido: 0.7 }); x.restore();
      x.fillStyle = '#ffffffd0'; x.fill(poligono(0, -21 * q, -2, 2 * q, 9.6, -4 * q)); x.fillStyle = vela(T.orlo[1], 0.65); x.fill(poligono(-2, 2 * q, 9.6, -4 * q, 4.6, 16 * q)); brilla(x, linea(0, -21 * q, -2, 2 * q, 4.6, 16 * q), T.filo[1], 0.6, 1); }); } }],
  // una conchiglia di madreperla semiaperta che custodisce una luce piccola: riflessi azzurri e rosa
  velo_cinereo: ['perla', (x, c, r) => { raggi(x, 50, 56, 14, 30, 58, c, r, 0.4);
    /** una valva a ventaglio vista di fronte: coste dal cardine all'orlo ondulato. v: -1 in alto, 1 in basso */
    const valva = (cy: number, rx: number, ry: number, v: 1 | -1, dentroLei: boolean) => { const p = new Path2D(), n = 9, a0 = 6, pt = (a: number, k = 1): [number, number] => [50 - Math.cos(a * g) * rx * k, cy + v * Math.sin(a * g) * ry * k]; p.moveTo(50 - rx * 0.2, cy); p.lineTo(...pt(a0));
      for (let i = 0; i < n; i++) { const da = a0 + (i * (180 - 2 * a0)) / n, a = a0 + ((i + 1) * (180 - 2 * a0)) / n; p.quadraticCurveTo(...pt((da + a) / 2, 1.13), ...pt(a)); } p.lineTo(50 + rx * 0.2, cy); p.closePath();
      x.save(); x.shadowColor = T.orlo[1]; x.shadowBlur = 8 * scalaDi(x); x.fillStyle = dentroLei ? alone(x, 50, cy, Math.max(rx, ry) * 1.05, '#ffffff', '#ffc4dc', '#8fc4f2', '#3b5f9c') : sfuma(x, 50 - rx, cy, 50 + rx, cy + v * ry, '#f4f8ff', '#e3b4d2', '#4d79b8'); x.fill(p); x.restore();
      x.save(); x.clip(p); x.lineCap = 'round'; for (let i = 0; i <= n; i++) { const a = a0 + (i * (180 - 2 * a0)) / n, f = linea(50 + (50 - pt(a)[0]) * -0.12, cy, ...pt(a, 1.02)); x.strokeStyle = '#2b4c8899'; x.lineWidth = 1.7; x.stroke(f); x.translate(0.9, 0); x.strokeStyle = i % 2 ? '#ffe4f0d0' : '#ffffffd0'; x.lineWidth = 0.9; x.stroke(f); x.translate(-0.9, 0); }
      for (const [k, t] of [[0.62, '#ff8fc0'], [0.84, '#7fd0ff']] as const) { x.strokeStyle = vela(t, 0.55); x.lineWidth = 3.2; x.stroke(arco(50, cy, rx * k, v > 0 ? 0 : 180, v > 0 ? 180 : 360, ry / rx)); } x.restore();
      brilla(x, p, T.orlo[1], 1.1, 0.95, '#ffffff'); };
    valva(62, 42, 54, -1, true); x.fillStyle = alone(x, 50, 60, 30, '#ffffffee', '#cfe6ffaa', '#7fc0ff00'); x.fill(arco(50, 60, 30, 0, 360)); valva(66, 44, 25, 1, false);
    perla(x, 50, 57, 9.5); stella(x, 50, 56, 19, T.orlo, 0.09); for (let i = 0; i < 6; i++) stella(x, 10 + r() * 80, 4 + r() * 14, 1.6 + r() * 2.2, i % 3 ? T.orlo : T.alba, 0.16); }],
  // il sole che sorge, attraversato da una crepa rossa: la forza si paga
  patto_sangue: ['perla', (x, c, r) => { raggi(x, 50, 72, 13, 40, 62, T.orlo, r, 0.5); for (let i = 0; i < 9; i++) stella(x, 6 + r() * 88, 5 + r() * 34, 1.6 + r() * 3, i % 3 ? T.orlo : T.filo, 0.14); x.fillStyle = alone(x, 50, 72, 62, '#ffd9a8aa', '#8fb8ef55', '#8fb8ef00'); x.fillRect(0, 0, 100, 72);
    const cielo = new Path2D(); cielo.rect(0, 0, 100, 72); x.save(); x.clip(cielo); const sole = arco(50, 72, 34, 0, 360); x.save(); x.shadowColor = T.orlo[1]; x.shadowBlur = 14 * scalaDi(x); x.fillStyle = alone(x, 50, 66, 38, '#ffffff', '#fffaf0', '#ffeccb', '#f3c98a'); x.fill(sole); x.restore(); brilla(x, arco(50, 72, 34, 180, 360), T.orlo[1], 1.6, 1, '#ffffff');
    x.clip(sole); x.shadowColor = '#ff8a6a'; x.shadowBlur = 4 * scalaDi(x);   // da bordo a bordo, come in un guscio: si apre in rami che toccano l'orizzonte. Niente saette, croci o figure
    const crepa = (w0: number, w1: number, ...l: number[]) => { const n = l.length / 2, su: number[] = [], giu: number[] = []; for (let i = 0; i < n; i++) { const p = Math.max(0, i - 1) * 2, q = Math.min(n - 1, i + 1) * 2, dx = l[q]! - l[p]!, dy = l[q + 1]! - l[p + 1]!, m = Math.hypot(dx, dy), w = (w0 + ((w1 - w0) * i) / (n - 1)) / 2; su.push(l[i * 2]! - (dy / m) * w, l[i * 2 + 1]! + (dx / m) * w); giu.unshift(l[i * 2]! + (dy / m) * w, l[i * 2 + 1]! - (dx / m) * w); }
      x.fillStyle = sfuma(x, 70, 40, 30, 74, '#8c0a24', '#d0183c', '#f04a58'); x.fill(poligono(...su, ...giu)); };
    crepa(4.4, 2.8, 73, 42, 67, 46, 66, 50, 59, 52, 56, 56); crepa(2.8, 1.2, 57, 54.5, 50, 57, 47, 61, 40, 62, 36, 67, 29, 69, 26, 73); crepa(2.4, 1, 56, 55, 58, 60, 55, 64, 58, 68, 56, 73); crepa(1.6, 0.4, 66, 49, 70, 54, 69, 58, 74, 62, 74, 67); crepa(1.3, 0.3, 47, 60.5, 47, 65, 43, 68, 43, 73); crepa(1.3, 0.3, 60, 52, 54, 48, 53, 44, 48, 42); crepa(1, 0.3, 40, 62, 34, 59, 30, 60); x.restore();
    for (let i = 0; i < 4; i++) { const w = 47 - i * 9; brilla(x, linea(50 - w, 73 + i * 6.5, 50 + w * (0.9 - i * 0.08), 73 + i * 6.5), i % 2 ? T.filo[1] : T.orlo[1], 2 - i * 0.35, 1 - i * 0.14, '#ffffff'); } }],

  scintilla_sacra: ['sole', (x, c, r) => { for (const [cx, cy, s] of [[50, 48, 46], [22, 78, 16], [80, 24, 14]] as const) { const p = new Path2D(); for (let i = 0; i < 8; i++) { const a = i * 45 * g - Math.PI / 2, d = i % 2 ? s * 0.13 : s * (i % 4 ? 0.7 : 1); p.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d); } p.closePath(); x.save(); x.globalCompositeOperation = 'lighter'; x.shadowColor = c[1]; x.shadowBlur = s * 0.6 * scalaDi(x); x.fillStyle = alone(x, cx, cy, s, '#ffffff', c[2], c[1]); x.fill(p); x.fill(p); x.restore(); } brilla(x, arco(50, 48, 25, 0, 360), c[1], 1, 0.6, c[2]); raggi(x, 50, 48, 16, 12, 38, c, r, 0.5); }],
  alito_fuoco: ['brace', (x, c, r) => { vampa(x, c, 'M10 90 Q14 60 34 48 Q30 34 40 18 Q46 32 56 32 Q62 16 78 8 Q74 24 84 28 Q90 24 98 26 Q90 36 92 46 Q98 52 98 62 Q86 58 78 64 Q82 74 76 86 Q66 74 54 76 Q34 78 10 90Z', 'M12 88 Q20 64 42 54 Q40 42 45 32 Q52 44 62 42 Q68 30 76 24 Q74 38 84 42 Q80 52 70 56 Q70 66 68 72 Q58 64 46 70 Q30 78 12 88Z', 'M12 88 Q26 68 48 60 Q58 54 66 44 Q64 56 56 62 Q36 74 12 88Z', [10, 8, 88, 82]);
    for (let i = 0; i < 14; i++) sfera(x, 30 + r() * 66, 6 + r() * 80, 0.6 + r() * 1.3, T.sole); sfera(x, 13, 87, 7, T.sole); brilla(x, arco(13, 87, 12, 200, 380), c[1], 1.3, 0.9, c[2]); }],
  furia_brace: ['brace', (x, c, r) => { raggi(x, 50, 52, 26, 12, 54, c, r, 1.5); for (let i = 0; i < 7; i++) dentro(x, 50, 52, i * 51, 1, () => fiamma(x, 0, -24, 34, c, r)); sfera(x, 50, 52, 14, T.sole); for (let i = 0; i < 16; i++) sfera(x, r() * 100, r() * 100, 0.7 + r() * 1.7, c); }],
  fenice_nascente: ['brace', (x, c, r) => fenice(x, ['#2f0a02', '#ff7a1e', '#ffe9a0'], r)],
  scudo_giada: ['giada', (x, c) => { brilla(x, arco(50, 50, 42, 0, 360), c[1], 1.4, 0.8, c[2]); for (let i = 0; i < 6; i++) dentro(x, 50, 50, i * 60 + 15, 1, () => { const p = poligono(-10, -45, 10, -45, 13, -32, 0, -23, -13, -32); volume(x, p, { chiaro: '#eafff0', medio: '#37b173', scuro: '#04341d' }, [-13, -45, 26, 22], { bordo: 1.2, lucido: 0.7 }); }); scudo(x, 50, 50, 21, { chiaro: '#d8ffe4', medio: '#2c9e63', scuro: '#04301a' }, c); }],
  ardore_fenice: ['brace', (x, c, r) => { fiamma(x, 50, 46, 86, c, r); for (const v of [-24, 0, 24]) dentro(x, 50, 92, v, v ? 0.82 : 1, () => { const p = new Path2D(); p.moveTo(0, 0); p.bezierCurveTo(-17, -26, -13, -58, 0, -82); p.bezierCurveTo(13, -58, 17, -26, 0, 0); volume(x, p, { chiaro: '#fff4c0', medio: '#ff8a2a', scuro: '#7a1204' }, [-15, -82, 30, 82], { bordo: 1.2, lucido: 0.5 }); brilla(x, linea(0, 0, 0, -74), c[1], 0.9, 1, '#fff'); sfera(x, 0, -56, 5, T.notte); }); }],
  saetta_errante: ['fulmine', (x, c, r) => { const n = [[14, 80], [40, 26], [62, 68], [88, 18]]; for (let i = 0; i < 3; i++) lampo(x, n[i][0], n[i][1], n[i + 1][0], n[i + 1][1], c, r, 3, 2); n.forEach(([a, b], i) => { sfera(x, a, b, 7 - i * 0.6, c); raggi(x, a, b, 8, 7, 16, c, r, 0.6); }); }],
  tempesta: ['fulmine', (x, c, r) => { lampo(x, 30, 34, 20, 96, c, r, 2.4, 2); lampo(x, 54, 34, 56, 98, c, r, 3.4, 3); lampo(x, 76, 32, 84, 90, c, r, 2.2, 2); for (const [a, b, s] of [[26, 28, 17], [50, 20, 21], [74, 28, 17], [38, 34, 14], [62, 35, 14]] as const) { x.fillStyle = alone(x, a - s * 0.3, b - s * 0.5, s * 1.3, '#c8dcf4', '#50688e', '#0e1730'); x.beginPath(); x.arc(a, b, s, 0, 7); x.fill(); } brilla(x, linea(14, 44, 34, 48, 52, 46, 70, 49, 88, 42), c[1], 1.4, 0.8, c[2]); }],
  lancia_luce: ['fulmine', (x, c, r) => { raggi(x, 72, 24, 14, 6, 34, T.sole, r, 0.8); dentro(x, 48, 52, 42, 1, () => { brilla(x, linea(0, 62, 0, -30), c[1], 3.4, 0.8, c[2]); volume(x, poligono(-2, 64, -2, -20, 2, -20, 2, 64), ORO, [-2, -20, 4, 84], { bordo: 0.9, lucido: 0.5 });
    const p = new Path2D('M0 -62 Q11 -40 7 -24 L14 -20 L4 -12 L0 -6 L-4 -12 L-14 -20 L-7 -24 Q-11 -40 0 -62Z'); x.save(); x.shadowColor = c[1]; x.shadowBlur = 12 * scalaDi(x); x.fillStyle = c[1]; x.fill(p); x.restore(); volume(x, p, { chiaro: '#ffffff', medio: '#a8d4ff', scuro: '#1f4f9c' }, [-14, -62, 28, 56], { bordo: 1.1, lucido: 0.7 }); brilla(x, linea(0, -56, 0, -16), T.sole[1], 1, 0.9, '#fff'); for (let i = 0; i < 3; i++) brilla(x, arco(0, 4 + i * 17, 13 - i * 2, 0, 360, 0.32), T.sole[1], 1.3, 0.95); }); }],
  fonte_vita: ['vita', (x, c, r) => { for (let i = 0; i < 4; i++) brilla(x, arco(50, 80, 14 + i * 10, 0, 360, 0.26), c[1], 1.8 - i * 0.3, 1 - i * 0.18, c[2]); for (const v of [-1, 1]) for (let i = 0; i < 3; i++) { const p = new Path2D(); p.moveTo(50, 78); p.quadraticCurveTo(50 + v * (8 + i * 7), 22 - i * 3 + i * i * 6, 50 + v * (18 + i * 10), 64 + i * 3); brilla(x, p, c[1], 1.6, 0.8, c[2]); } goccia(x, 50, 42, 26, ['#03402c', '#3fdf96', '#f2ffe4']); raggi(x, 50, 46, 8, 28, 40, T.sole, r, 0.5); }],
  ali_seta: ['argento', (x, c, r) => { ali(x, 50, 62, 50, ['#0b1826', '#7fc4ff', '#ffffff']); sfera(x, 50, 58, 7, T.sole); raggi(x, 50, 58, 10, 8, 22, T.sole, r, 0.5); }],
  attacco: ['oro', (x, c) => { dentro(x, 50, 52, 38, 1, () => lama(x, c)); dentro(x, 50, 52, -38, 1, () => lama(x, c)); }],
  schivata: ['acqua', (x, c, r) => { falce(x, 40, 56, 46, -70, 40, 18, c); falce(x, 30, 60, 38, -60, 30, 12, c, 0.7); for (let i = 0; i < 7; i++) brilla(x, linea(2 + r() * 10, 18 + i * 11, 36 + r() * 26, 18 + i * 11 - 6), c[1], 1.3, 0.8, c[2]); brilla(x, linea(62, 24, 88, 46, 66, 72), c[1], 4, 1, c[2]); }],
};
export const TINTA_EFFETTO: Record<string, string> = { stordimento: 'sole', rallentamento: 'argento', caduta: 'bronzo', veleno: 'veleno', bruciatura: 'brace', provocazione: 'rosso' };
const RIPIEGO: Record<string, string> = { stordimento: 'tempesta', rallentamento: 'respiro_vento', veleno: 'veleno_lunare', bruciatura: 'alito_fuoco', caduta: 'pestone_sismico', provocazione: 'urlo_guerra',
  fiaccola: 'alito_fuoco', aiuto_squadra: 'scudo_giada', scudo: 'guscio_ombra', segno: 'occhio_falco', segno_branco: 'morso_ombra', silenzio: 'velo_notte', ruolo_lama: 'attacco', ruolo_roccia: 'pelle_bronzo', ruolo_scudo: 'scudo_giada', ruolo_vento: 'respiro_vento', ruolo_fonte: 'fonte_vita', ruolo_eco: 'saetta_errante', ruolo_passo: 'ali_seta' };

/** Le luci vicine al bianco prendono il colore dell'abilità e i mezzi toni guadagnano contrasto: niente macchie bruciate. */
function tempera(x: C2, n: number, t: Tinta) {
  const d = x.getImageData(0, 0, n, n), p = d.data, k = [1, 3, 5].map((i) => parseInt(t[2].slice(i, i + 2), 16)), v = [1, 3, 5].map((i) => parseInt(t[1].slice(i, i + 2), 16));
  for (let i = 0; i < p.length; i += 4) {
    const min = Math.min(p[i], p[i + 1], p[i + 2]) / 255, f = Math.max(0, (min - 0.55) / 0.45), viva = Math.max(p[i], p[i + 1], p[i + 2]) / 255 - min;
    for (let c = 0; c < 3; c++) { let q = p[i + c]; if (f > 0 && viva < 0.35) q += (k[c] * (1 - f * 0.5) + v[c] * f * 0.18 + 255 * f * 0.32 - q) * 0.42 * f; const u = Math.min(1, q / 255); p[i + c] = 255 * (u * 0.72 + (u * u * (3 - 2 * u)) * 0.28) * 0.98; }
  }
  x.putImageData(d, 0, 0);
}
const fatte = new Map<string, Tela>();
/** [scuro, vivo, chiaro]: gli stessi colori dell'icona, per l'anteprima */
export const tintaDi = (id: string): string[] => T[RICETTE[id]?.[0] ?? 'oro'] ?? T.oro;
export const abilitaConosciute = () => Object.keys(RICETTE);
/** Icona quadrata dell'abilità (senza cornice). */
export function iconaAbilita(id: string, lato = 160): Tela {
  const chiave = id + lato; let c = fatte.get(chiave); if (c) return c;
  const [tinta, disegna] = RICETTE[id] ?? RICETTE[RIPIEGO[id] ?? 'attacco'], t = T[tinta], r = semina(id), [q, x] = tela(lato, lato);
  x.scale(lato / 100, lato / 100);
  x.fillStyle = alone(x, 50, 48, 74, mischia(t[0], t[1], 0.5), mischia(t[0], t[1], 0.2), t[0], '#040203'); x.fillRect(0, 0, 100, 100);
  x.save(); x.globalCompositeOperation = 'color-dodge'; x.globalAlpha = 0.55; x.translate(50, 50); x.rotate(r() * 6); x.scale(0.72, 0.72); x.drawImage(telaNuvole(), -128, -128); x.restore();
  x.save(); x.globalCompositeOperation = 'multiply'; x.fillStyle = alone(x, 50, 48, 76, '#ffffff', mischia(t[1], '#ffffff', 0.5), mischia(t[1], '#000000', 0.55)); x.fillRect(0, 0, 100, 100); x.restore();
  x.save(); x.globalCompositeOperation = 'lighter'; x.translate(50, 50); for (let i = 0; i < 30; i++) { const a = (i / 30) * 6.283 + r() * 0.16, l = 44 + r() * 34, w = 0.012 + r() * 0.034, q = 8 + r() * 12; x.fillStyle = alone(x, 0, 0, l, vela(t[1], 0), vela(t[1], 0.34), vela(t[1], 0)); x.beginPath(); x.moveTo(Math.cos(a) * q, Math.sin(a) * q); x.lineTo(Math.cos(a - w) * l, Math.sin(a - w) * l); x.lineTo(Math.cos(a + w) * l, Math.sin(a + w) * l); x.fill(); } x.restore();
  for (let i = 0; i < 18; i++) { const a = r() * 6.3, d = 22 + r() * 34; x.fillStyle = vela(t[2], 0.35 + r() * 0.5); x.beginPath(); x.arc(50 + Math.cos(a) * d, 50 + Math.sin(a) * d, 0.35 + r() * 0.75, 0, 7); x.fill(); }
  disegna(x, t, r);
  tempera(x, lato, t); x.globalCompositeOperation = 'source-over';
  x.fillStyle = alone(x, 50, 46, 76, '#00000000', '#00000000', '#00000033', '#000000d8'); x.fillRect(0, 0, 100, 100);
  x.fillStyle = sfuma(x, 0, 0, 60, 70, '#ffffff2e', '#ffffff00', '#ffffff00'); x.fillRect(0, 0, 100, 100);
  x.setTransform(1, 0, 0, 1, 0, 0); granaSu(x, lato, lato, 0.1);
  fatte.set(chiave, q); return q;
}
