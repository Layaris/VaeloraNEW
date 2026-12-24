// Icone delle abilità: dipinte da noi con luce additiva, una ricetta per abilità. Spazio di disegno 100 x 100.
import { alone, brilla, granaSu, mischia, poligono, scalaDi, semina, sfuma, tela, telaNuvole, vela, volume, FERRO, ORO, type C2, type Materia, type Tela } from './pennello.ts';

/** fondo, colore, chiaro */
type Tinta = [string, string, string];
const T: Record<string, Tinta> = {
  rosso: ['#3a0205', '#ff2a1c', '#ffb09a'], oro: ['#2c1603', '#f5a52a', '#ffe9ac'], sole: ['#3a1c02', '#ffc648', '#fff6d0'], brace: ['#2f0a02', '#ff6a1a', '#ffd08a'],
  bronzo: ['#1f150c', '#d08a45', '#ffdcae'], notte: ['#030a26', '#2f7bff', '#bfe4ff'], acqua: ['#02191c', '#2fd6c4', '#d6fff6'], argento: ['#0b1826', '#7fbfe6', '#f2fbff'],
  viola: ['#14032a', '#a044ff', '#ecc8ff'], cremisi: ['#26020f', '#ff2a5c', '#ffb7c8'], vuoto: ['#07041c', '#6a5cff', '#d3f0ff'], cenere: ['#14121c', '#9d93c4', '#eeeaff'],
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
  if (tipo === 'sciabola') { p.moveTo(-5, 22); p.bezierCurveTo(-8, 0, -9, -22, 8, -52); p.bezierCurveTo(13, -36, 12, -14, 6, 22); }
  else if (tipo === 'pugnale') { p.moveTo(-4.5, 14); p.bezierCurveTo(-8, 0, -6, -18, 1, -34); p.bezierCurveTo(6, -18, 7, 0, 4.5, 14); }
  else if (tipo === 'dentata') { p.moveTo(-5, 22); p.lineTo(-9, 8); p.lineTo(-5, 4); p.lineTo(-10, -12); p.lineTo(-5, -16); p.lineTo(-7, -32); p.lineTo(4, -54); p.lineTo(9, -26); p.lineTo(6, 22); }
  else { p.moveTo(-6, 22); p.lineTo(-6, -38); p.lineTo(0, -54); p.lineTo(6, -38); p.lineTo(6, 22); }
  p.closePath();
  if (luce > 0.5) { x.save(); x.shadowColor = c[1]; x.shadowBlur = 14 * scalaDi(x); x.fillStyle = c[1]; x.fill(p); x.restore(); }
  volume(x, p, { chiaro: mischia(m.chiaro, c[2], 0.45), medio: m.medio, scuro: m.scuro }, [-10, -54, 22, 78], { bordo: 1, lucido: 0.3 });
  const f = new Path2D(); if (tipo === 'pugnale') { f.moveTo(1, -33); f.bezierCurveTo(6, -18, 7, 0, 4.5, 13); } else if (tipo === 'sciabola') { f.moveTo(8, -51); f.bezierCurveTo(13, -36, 12, -14, 6, 20); } else { f.moveTo(tipo === 'dritta' ? 0 : 4, -53); f.lineTo(tipo === 'dritta' ? 6 : 9, tipo === 'dritta' ? -38 : -26); f.lineTo(6, 20); }
  brilla(x, f, luce > 0.5 ? c[1] : m.chiaro, luce > 0.5 ? 1.5 : 0.8, luce, c[2]);
  const y = tipo === 'pugnale' ? 14 : 22, guardia = new Path2D(); guardia.moveTo(-15, y - 3); guardia.quadraticCurveTo(0, y + 3, 15, y - 3); guardia.lineTo(12, y + 4); guardia.quadraticCurveTo(0, y + 8, -12, y + 4); guardia.closePath();
  const manico = poligono(-2.6, y + 5, 2.6, y + 5, 2.2, y + 22, -2.2, y + 22);
  volume(x, manico, { chiaro: '#8a3a2a', medio: '#4a1a12', scuro: '#1c0805' }, [-3, y + 5, 6, 18], { bordo: 0.7 });
  volume(x, guardia, ORO, [-15, y - 3, 30, 12], { bordo: 0.8, lucido: 0.5 });
  const pomo = new Path2D(); pomo.arc(0, y + 24, 3.6, 0, 7); volume(x, pomo, ORO, [-4, y + 20, 8, 8], { bordo: 0.7, lucido: 0.6 });
}
export function dardo(x: C2, c: Tinta) {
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
  const r = new Path2D(); r.moveTo(cx, cy - s * 0.75); r.lineTo(cx, cy + s * 0.75); r.moveTo(cx - s * 0.6, cy - s * 0.15); r.lineTo(cx + s * 0.6, cy - s * 0.15); if (luce > 0.5) brilla(x, r, c[1], s * 0.045, 0.7, c[2]); else { x.strokeStyle = ORO.medio; x.lineWidth = s * 0.05; x.stroke(r); }
  const b = arco(cx, cy - s * 0.12, s * 0.2, 0, 360); volume(x, b, ORO, [cx - s * 0.2, cy - s * 0.32, s * 0.4, s * 0.4], { lucido: 0.8 });
}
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

type Ricetta = [keyof typeof T & string, (x: C2, c: Tinta, r: () => number) => void];
const ORL = T;
const RICETTE: Record<string, Ricetta> = {
  colpo_spaccaguardia: ['bronzo', (x, c, r) => { dentro(x, 44, 54, -8, 1, () => scudo(x, 0, 0, 34, { chiaro: '#7e8894', medio: '#38424e', scuro: '#10151b' }, c)); lampo(x, 58, 16, 40, 92, T.sole, r, 2.6, 4); dentro(x, 62, 44, 38, 0.92, () => lama(x, T.sole)); raggi(x, 46, 52, 12, 3, 24, T.sole, r); }],
  ruota_tempesta: ['oro', (x, c) => { falce(x, 50, 50, 44, 20, 200, 15, c); falce(x, 50, 50, 35, 150, 330, 13, c); falce(x, 50, 50, 43, 268, 385, 13, c); brilla(x, arco(50, 50, 24, 0, 360, 0.95), c[1], 1.2, 0.7, c[2]); dentro(x, 49, 52, 45, 0.94, () => lama(x, c)); }],
  carica_leone: ['oro', (x, c, r) => { for (let i = 0; i < 13; i++) { const d = (i - 6) * 7; brilla(x, linea(2 + r() * 18 + d * 0.35, 98 - r() * 18 + d * 0.35 - 6, 58 + d * 0.62 + r() * 8, 42 + d * 0.62 - r() * 8), c[1], 0.7 + r() * 1.5, 0.75, c[2]); } falce(x, 38, 62, 48, -92, 2, 16, c); dentro(x, 56, 44, 45, 1.05, () => lama(x, T.sole, 'dritta')); raggi(x, 86, 14, 14, 2, 24, T.sole, r, 0.9); }],
  fendente_sole: ['sole', (x, c, r) => { sfera(x, 50, 36, 17, c); raggi(x, 50, 36, 22, 21, 50, c, r, 1.2); x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = sfuma(x, 30, 0, 70, 0, '#00000000', vela(c[1], 0.7), vela(c[2], 0.9), vela(c[1], 0.7), '#00000000'); x.fillRect(30, 20, 40, 76); x.restore(); dentro(x, 50, 46, 180, 0.9, () => lama(x, c, 'dritta')); falce(x, 50, 52, 40, 20, 160, 11, c); }],
  furia_guerriera: ['rosso', (x, c, r) => { lampo(x, 6, 12, 92, 86, c, r, 2.4, 5); lampo(x, 4, 60, 96, 40, c, r, 1.4, 4); dentro(x, 48, 52, 45, 1.06, () => lama(x, c)); raggi(x, 54, 46, 16, 4, 34, c, r); }],
  lama_ardente: ['brace', (x, c, r) => { fiamma(x, 50, 52, 88, c, r); dentro(x, 48, 50, 18, 1.02, () => lama(x, c)); fiamma(x, 62, 34, 40, c, r); }],
  urlo_guerra: ['bronzo', (x, c, r) => { for (let i = 0; i < 5; i++) { brilla(x, arco(22, 72, 24 + i * 15, -84, -6), c[1], 3.4 - i * 0.45, 1 - i * 0.12, c[2]); } dentro(x, 27, 68, 45, 0.72, () => { const p = new Path2D(); p.moveTo(-15, -30); p.quadraticCurveTo(0, -22, 15, -30); p.bezierCurveTo(8, -6, 8, 14, 22, 30); p.quadraticCurveTo(6, 34, -3, 18); p.bezierCurveTo(-8, 4, -8, -14, -15, -30); volume(x, p, { chiaro: '#ffe9c4', medio: '#a86a35', scuro: '#321808' }, [-15, -30, 37, 64], { lucido: 0.6, bordo: 1.6 }); volume(x, arco(0, -29, 15.5, 0, 360, 0.3), ORO, [-16, -34, 32, 10], { bordo: 1 }); }); raggi(x, 38, 56, 9, 4, 26, c, r, 0.8); }],
  pestone_sismico: ['bronzo', (x, c, r) => { brilla(x, arco(50, 60, 44, 0, 360, 0.5), c[1], 2.4, 0.8, c[2]); brilla(x, arco(50, 60, 30, 0, 360, 0.5), c[1], 1.6, 0.8, c[2]); crepe(x, T.brace, r); const p = new Path2D(); p.moveTo(38, 4); p.lineTo(62, 4); p.lineTo(60, 38); p.quadraticCurveTo(76, 44, 78, 56); p.lineTo(36, 58); p.closePath(); volume(x, p, { chiaro: '#b89a72', medio: '#54402c', scuro: '#17100a' }, [36, 4, 42, 54], { bordo: 1.4, lucido: 0.3 }); volume(x, poligono(35, 14, 65, 14, 63, 22, 36, 22), ORO, [35, 14, 30, 8], { bordo: 0.9, lucido: 0.5 }); }],
  affondo_ruggente: ['bronzo', (x, c, r) => { falce(x, 26, 84, 74, -82, -8, 20, c); falce(x, 20, 90, 52, -84, -6, 15, T.sole); dentro(x, 46, 56, 45, 0.95, () => lama(x, c, 'dritta')); raggi(x, 78, 24, 12, 2, 20, T.sole, r); }],
  pelle_bronzo: ['bronzo', (x, c) => { sfera(x, 50, 50, 44, ['#1f150c', '#7a4a20', '#c98a4a']); const p = new Path2D(); p.moveTo(22, 20); p.quadraticCurveTo(50, 32, 78, 20); p.quadraticCurveTo(88, 46, 72, 70); p.quadraticCurveTo(60, 88, 50, 90); p.quadraticCurveTo(40, 88, 28, 70); p.quadraticCurveTo(12, 46, 22, 20); volume(x, p, { chiaro: '#ffe0b0', medio: '#b87434', scuro: '#3a1c08' }, [14, 20, 72, 70], { lucido: 0.7, bordo: 2 }); for (const q of [linea(50, 28, 50, 82), linea(26, 44, 48, 50), linea(74, 44, 52, 50), linea(32, 62, 49, 65), linea(68, 62, 51, 65), linea(37, 76, 49, 77), linea(63, 76, 51, 77)]) { x.strokeStyle = '#2a1406cc'; x.lineWidth = 2.6; x.stroke(q); brilla(x, q, c[1], 0.7, 0.6, c[2]); } }],
  spirito_indomito: ['giada', (x, c, r) => { fiamma(x, 50, 50, 86, T.sole, r); const p = new Path2D(); p.moveTo(50, 82); p.bezierCurveTo(10, 54, 20, 24, 38, 26); p.quadraticCurveTo(47, 27, 50, 38); p.quadraticCurveTo(53, 27, 62, 26); p.bezierCurveTo(80, 24, 90, 54, 50, 82); volume(x, p, { chiaro: '#eaffd8', medio: '#2fae62', scuro: '#04331c' }, [18, 24, 64, 58], { lucido: 0.9, bordo: 1.6 }); brilla(x, p, c[1], 1.6, 0.8, c[2]); }],

  lama_volante: ['acqua', (x, c, r) => { falce(x, 50, 50, 44, 190, 330, 14, c); falce(x, 50, 50, 44, 10, 150, 14, c); for (let i = 0; i < 4; i++) dentro(x, 50, 50, 20 + i * 90, 0.72, () => { const p = poligono(-6, -6, 0, -52, 9, -10, 6, 0); volume(x, p, { chiaro: '#ffffff', medio: '#7ea6ac', scuro: '#13282c' }, [-6, -52, 15, 52], { bordo: 1.4, lucido: 0.5 }); }); volume(x, arco(50, 50, 8, 0, 360), ORO, [42, 42, 16, 16], { lucido: 0.7 }); raggi(x, 50, 50, 10, 34, 50, c, r, 0.6); }],
  lame_gemelle: ['acqua', (x, c) => { for (const [a, k] of [[-30, 1], [0, 0.7], [30, 1]] as const) dentro(x, 50, 50, a, 1, () => falce(x, -30, 0, 66, -38, 38, 9 * k, c)); dentro(x, 40, 54, 38, 1.06, () => lama(x, c, 'pugnale')); dentro(x, 60, 54, -38, 1.06, () => lama(x, c, 'pugnale')); }],
  passo_ombra: ['acqua', (x, c, r) => { for (let i = 3; i >= 0; i--) { x.save(); x.globalAlpha = 1 - i * 0.24; x.translate(-i * 11 + 10, i * 3); const p = new Path2D(); p.moveTo(52, 12); p.bezierCurveTo(68, 14, 68, 32, 63, 40); p.bezierCurveTo(82, 48, 82, 74, 86, 94); p.lineTo(24, 94); p.bezierCurveTo(32, 74, 30, 50, 44, 40); p.bezierCurveTo(37, 30, 40, 14, 52, 12); if (i) { x.globalCompositeOperation = 'lighter'; x.fillStyle = vela(c[1], 0.3); x.fill(p); } else { volume(x, p, { chiaro: '#3b6a70', medio: '#0f2a30', scuro: '#020a0c' }, [24, 12, 62, 82], { bordo: 1.2 }); brilla(x, p, c[1], 1.1, 0.9, c[2]); } x.restore(); } brilla(x, linea(57, 29, 62, 27), c[1], 2, 1, '#fff'); brilla(x, linea(66, 28, 70, 29), c[1], 1.8, 1, '#fff'); for (let i = 0; i < 6; i++) brilla(x, linea(2, 20 + i * 13 + r() * 6, 30 + r() * 18, 20 + i * 13), c[1], 0.9, 0.6, c[2]); }],
  pioggia_lame: ['acqua', (x, c, r) => { brilla(x, arco(50, 50, 41, 0, 360), c[1], 1.6, 0.8, c[2]); raggi(x, 50, 50, 20, 14, 46, c, r, 0.7); for (let i = 0; i < 8; i++) dentro(x, 50, 50, i * 45 + 12, 0.62, () => { x.translate(0, -36); lama(x, c, 'pugnale'); }); sfera(x, 50, 50, 8, c); }],
  velo_notte: ['notte', (x, c) => { luna(x, 60, 36, 26, c); const p = new Path2D(); p.moveTo(6, 78); p.bezierCurveTo(26, 40, 44, 98, 62, 62); p.bezierCurveTo(74, 40, 84, 60, 98, 48); p.lineTo(98, 100); p.lineTo(6, 100); p.closePath(); x.fillStyle = sfuma(x, 0, 45, 0, 100, '#1b3a86ee', '#050b22'); x.fill(p); for (let i = 0; i < 4; i++) { const q = new Path2D(), d = i * 8; q.moveTo(2, 78 + d); q.bezierCurveTo(26, 40 + d, 44, 98 + d * 0.6, 62, 62 + d); q.bezierCurveTo(74, 40 + d, 84, 60 + d, 98, 48 + d); brilla(x, q, c[1], 1.6 - i * 0.25, 0.9 - i * 0.16, c[2]); } }],
  veleno_lunare: ['veleno', (x, c, r) => { luna(x, 66, 32, 22, T.argento); dentro(x, 42, 50, 35, 1.12, () => lama(x, c, 'pugnale')); goccia(x, 34, 76, 14, c); goccia(x, 58, 82, 8, c); goccia(x, 76, 70, 5.5, c); for (let i = 0; i < 9; i++) sfera(x, 12 + r() * 78, 56 + r() * 38, 1 + r() * 2, c); }],
  dardo_perforante: ['notte', (x, c, r) => { for (let i = 0; i < 3; i++) dentro(x, 66 - i * 17, 34 + i * 17, 45, 1, () => brilla(x, arco(0, 0, 25 - i * 5, 0, 360, 0.34), c[1], 2 - i * 0.4, 0.9, c[2])); dentro(x, 50, 50, 45, 1.12, () => dardo(x, c)); raggi(x, 88, 12, 12, 1, 26, T.argento, r, 0.9); }],
  raffica: ['notte', (x, c, r) => { for (let i = 0; i < 5; i++) dentro(x, 50, 106, -44 + i * 22, 0.94, () => { x.translate(0, -52); dardo(x, c); }); brilla(x, arco(50, 106, 98, -140, -40), c[1], 1.6, 0.8, c[2]); raggi(x, 50, 100, 12, 4, 34, c, r); }],
  cielo_dardi: ['notte', (x, c, r) => { brilla(x, arco(50, 84, 38, 0, 360, 0.26), c[1], 2, 1, c[2]); brilla(x, arco(50, 84, 24, 0, 360, 0.26), c[1], 1.4, 0.8, c[2]); for (const [a, b, s] of [[22, 28, 0.6], [74, 24, 0.6], [38, 50, 0.72], [64, 56, 0.72], [50, 34, 0.86]] as const) dentro(x, a, b, 188 + r() * 6, s, () => dardo(x, c)); }],
  occhio_falco: ['argento', (x, c, r) => { raggi(x, 52, 48, 18, 26, 52, c, r, 0.7); occhio(x, ['#1c1002', '#ffb52e', '#fff0b8']); }],
  respiro_vento: ['argento', (x, c, r) => vortici(x, c, r, 5)],

  morso_ombra: ['viola', (x, c, r) => { sfera(x, 50, 50, 20, c, true); for (const v of [1, -1]) { const p = new Path2D(); p.moveTo(6, 50 - v * 40); p.quadraticCurveTo(50, 50 - v * 58, 94, 50 - v * 40); p.lineTo(88, 50 - v * 16); for (let i = 0; i < 5; i++) { p.lineTo(80 - i * 16, 50 - v * (i % 2 ? -2 : 3) + (i === 0 || i === 4 ? v * 8 : 0)); p.lineTo(72 - i * 16, 50 - v * 24); } p.lineTo(12, 50 - v * 16); p.closePath(); volume(x, p, { chiaro: '#e6c6ff', medio: '#5b2596', scuro: '#12031f' }, [6, 0, 88, 100], { bordo: 1.4 }); brilla(x, p, c[1], 1.2, 0.8, c[2]); } raggi(x, 50, 50, 8, 2, 16, T.cremisi, r); }],
  artiglio_spettrale: ['viola', (x, c) => { for (let i = 0; i < 4; i++) dentro(x, 50, 50, 28, 1, () => falce(x, -42 + i * 15 - 24, 4 + i * 2, 62, -44 + i * 2, 40 - i * 3, 9 + (i === 1 || i === 2 ? 4 : 0), i === 2 ? T.cremisi : c)); }],
  balzo_infernale: ['cremisi', (x, c, r) => { for (let i = 0; i < 12; i++) brilla(x, linea(20 + r() * 40, r() * 16, 44 + r() * 14, 62 + r() * 8), c[1], 0.8 + r() * 2.2, 0.7, c[2]); brilla(x, arco(52, 80, 40, 0, 360, 0.3), c[1], 2.4, 1, c[2]); brilla(x, arco(52, 80, 26, 0, 360, 0.3), c[1], 1.8, 1, c[2]); fiamma(x, 52, 62, 62, c, r); dentro(x, 50, 48, 172, 0.9, () => lama(x, c, 'dentata')); }],
  esplosione_ombra: ['viola', (x, c, r) => { const p = new Path2D(); for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2, d = i % 2 ? 22 : 34 + r() * 15; p.lineTo(50 + Math.cos(a) * d, 50 + Math.sin(a) * d); } p.closePath(); x.fillStyle = '#06010fcc'; x.fill(p); brilla(x, p, c[1], 1.8, 1, c[2]); sfera(x, 50, 50, 17, c, true); raggi(x, 50, 50, 14, 20, 50, T.cremisi, r, 0.8); }],
  lama_vorace: ['cremisi', (x, c, r) => { falce(x, 50, 50, 42, 110, 260, 14, c); falce(x, 50, 50, 42, -60, 70, 14, T.viola); dentro(x, 50, 48, 22, 1.04, () => lama(x, c, 'dentata')); goccia(x, 26, 76, 11, c); goccia(x, 78, 80, 7, c); raggi(x, 58, 20, 8, 2, 16, c, r); }],
  guscio_ombra: ['viola', (x, c) => { sfera(x, 50, 50, 41, c, true); x.save(); x.clip(arco(50, 50, 41, 0, 360)); for (let i = -3; i < 4; i++) for (let k = -3; k < 4; k++) { const cx = 50 + i * 17.3 + (k % 2 ? 8.6 : 0), cy = 50 + k * 15, q = new Path2D(); for (let n = 0; n < 6; n++) q.lineTo(cx + Math.sin(n * 60 * g) * 9.6, cy + Math.cos(n * 60 * g) * 9.6); q.closePath(); const d = Math.hypot(cx - 50, cy - 50) / 44; brilla(x, q, c[1], 0.8, 0.25 + d * 0.65, c[2]); } x.restore(); brilla(x, arco(50, 50, 41, 0, 360), c[1], 2.4, 1, c[2]); dentro(x, 50, 50, 0, 0.5, () => lama(x, T.cremisi, 'dentata')); }],
  globo_vuoto: ['vuoto', (x, c, r) => { for (let i = 0; i < 5; i++) falce(x, 50, 50, 46 - i * 3, i * 72, i * 72 + 120, 12, i % 2 ? T.viola : c, 0.8); sfera(x, 50, 50, 21, c, true); dentro(x, 50, 50, -22, 1, () => { brilla(x, arco(0, 0, 41, 0, 360, 0.24), c[1], 2.4, 1, '#ffffff'); }); raggi(x, 50, 50, 8, 26, 48, c, r, 0.5); }],
  fuoco_vuoto: ['viola', (x, c, r) => { fiamma(x, 50, 48, 94, c, r); fiamma(x, 30, 62, 50, T.vuoto, r); fiamma(x, 70, 62, 50, T.vuoto, r); const p = new Path2D(); p.moveTo(50, 90); p.bezierCurveTo(26, 82, 36, 58, 48, 44); p.bezierCurveTo(50, 58, 70, 64, 50, 90); x.fillStyle = '#080014'; x.fill(p); brilla(x, p, c[1], 1.4, 0.9, c[2]); }],
  spiriti_vendicativi: ['vuoto', (x, c) => { brilla(x, linea(22, 66, 40, 38, 66, 64, 82, 30), T.viola[1], 1.4, 0.7, c[2]); spirito(x, 26, 56, 20, c); spirito(x, 74, 60, 17, T.viola); spirito(x, 52, 34, 28, c); }],
  velo_cinereo: ['cenere', (x, c, r) => { for (let i = 0; i < 6; i++) dentro(x, 50, 50, -18 + r() * 36, 1, () => brilla(x, arco(0, (i - 2.5) * 11, 40 - Math.abs(i - 2.5) * 5, 0, 360, 0.24), c[1], 1.6, 0.75, c[2])); for (let i = 0; i < 60; i++) { x.fillStyle = vela(c[2], 0.3 + r() * 0.7); x.fillRect(r() * 100, r() * 100, 0.8 + r() * 1.6, 0.8 + r() * 1.6); } const p = new Path2D(); p.arc(50, 34, 10, 0, 7); p.moveTo(34, 86); p.quadraticCurveTo(34, 48, 50, 48); p.quadraticCurveTo(66, 48, 66, 86); p.closePath(); x.fillStyle = '#08060ee0'; x.fill(p); brilla(x, p, c[1], 0.8, 0.8, c[2]); }],
  patto_sangue: ['cremisi', (x, c, r) => { brilla(x, arco(50, 50, 43, 0, 360), c[1], 1.8, 1, c[2]); brilla(x, arco(50, 50, 36, 0, 360), c[1], 0.9, 0.8, c[2]); const p = new Path2D(); for (let i = 0; i < 6; i++) { const a = (i * 144 - 90) * g; p.lineTo(50 + Math.cos(a) * 36, 50 + Math.sin(a) * 36); } brilla(x, p, c[1], 1.1, 0.7, c[2]); goccia(x, 50, 48, 25, c); raggi(x, 50, 52, 10, 26, 44, c, r, 0.5); }],

  scintilla_sacra: ['sole', (x, c, r) => { for (const [cx, cy, s] of [[50, 48, 46], [22, 78, 16], [80, 24, 14]] as const) { const p = new Path2D(); for (let i = 0; i < 8; i++) { const a = i * 45 * g - Math.PI / 2, d = i % 2 ? s * 0.13 : s * (i % 4 ? 0.7 : 1); p.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d); } p.closePath(); x.save(); x.globalCompositeOperation = 'lighter'; x.shadowColor = c[1]; x.shadowBlur = s * 0.6 * scalaDi(x); x.fillStyle = alone(x, cx, cy, s, '#ffffff', c[2], c[1]); x.fill(p); x.fill(p); x.restore(); } brilla(x, arco(50, 48, 25, 0, 360), c[1], 1, 0.6, c[2]); raggi(x, 50, 48, 16, 12, 38, c, r, 0.5); }],
  alito_fuoco: ['brace', (x, c, r) => { for (let i = 0; i < 6; i++) dentro(x, 12, 88, 18 + i * 11, 1, () => fiamma(x, 0, -56 - r() * 8, 76, c, r)); sfera(x, 13, 87, 8, T.sole); }],
  furia_brace: ['brace', (x, c, r) => { raggi(x, 50, 52, 26, 12, 54, c, r, 1.5); for (let i = 0; i < 7; i++) dentro(x, 50, 52, i * 51, 1, () => fiamma(x, 0, -24, 34, c, r)); sfera(x, 50, 52, 14, T.sole); for (let i = 0; i < 16; i++) sfera(x, r() * 100, r() * 100, 0.7 + r() * 1.7, c); }],
  fenice_nascente: ['brace', (x, c, r) => fenice(x, ['#2f0a02', '#ff7a1e', '#ffe9a0'], r)],
  scudo_giada: ['giada', (x, c) => { brilla(x, arco(50, 50, 42, 0, 360), c[1], 1.4, 0.8, c[2]); for (let i = 0; i < 6; i++) dentro(x, 50, 50, i * 60 + 15, 1, () => { const p = poligono(-10, -45, 10, -45, 13, -32, 0, -23, -13, -32); volume(x, p, { chiaro: '#eafff0', medio: '#37b173', scuro: '#04341d' }, [-13, -45, 26, 22], { bordo: 1.2, lucido: 0.7 }); }); scudo(x, 50, 50, 21, { chiaro: '#d8ffe4', medio: '#2c9e63', scuro: '#04301a' }, c); }],
  ardore_fenice: ['brace', (x, c, r) => { fiamma(x, 50, 46, 86, c, r); for (const v of [-24, 0, 24]) dentro(x, 50, 92, v, v ? 0.82 : 1, () => { const p = new Path2D(); p.moveTo(0, 0); p.bezierCurveTo(-17, -26, -13, -58, 0, -82); p.bezierCurveTo(13, -58, 17, -26, 0, 0); volume(x, p, { chiaro: '#fff4c0', medio: '#ff8a2a', scuro: '#7a1204' }, [-15, -82, 30, 82], { bordo: 1.2, lucido: 0.5 }); brilla(x, linea(0, 0, 0, -74), c[1], 0.9, 1, '#fff'); sfera(x, 0, -56, 5, T.notte); }); }],
  saetta_errante: ['fulmine', (x, c, r) => { const n = [[14, 80], [40, 26], [62, 68], [88, 18]]; for (let i = 0; i < 3; i++) lampo(x, n[i][0], n[i][1], n[i + 1][0], n[i + 1][1], c, r, 3, 2); n.forEach(([a, b], i) => { sfera(x, a, b, 7 - i * 0.6, c); raggi(x, a, b, 8, 7, 16, c, r, 0.6); }); }],
  tempesta: ['fulmine', (x, c, r) => { lampo(x, 30, 34, 20, 96, c, r, 2.4, 2); lampo(x, 54, 34, 56, 98, c, r, 3.4, 3); lampo(x, 76, 32, 84, 90, c, r, 2.2, 2); for (const [a, b, s] of [[26, 28, 17], [50, 20, 21], [74, 28, 17], [38, 34, 14], [62, 35, 14]] as const) { x.fillStyle = alone(x, a - s * 0.3, b - s * 0.5, s * 1.3, '#c8dcf4', '#50688e', '#0e1730'); x.beginPath(); x.arc(a, b, s, 0, 7); x.fill(); } brilla(x, linea(14, 44, 34, 48, 52, 46, 70, 49, 88, 42), c[1], 1.4, 0.8, c[2]); }],
  lancia_luce: ['fulmine', (x, c, r) => { dentro(x, 50, 50, 40, 1, () => { x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = sfuma(x, -16, 0, 16, 0, '#00000000', vela(c[1], 0.8), '#ffffff', vela(c[1], 0.8), '#00000000'); x.fillRect(-16, -70, 32, 140); x.restore(); const p = poligono(0, -58, 9, -30, 3.4, -24, 3, 60, -3, 60, -3.4, -24, -9, -30); x.fillStyle = '#fff'; x.fill(p); brilla(x, p, T.sole[1], 1.8, 1); for (let i = 0; i < 3; i++) brilla(x, arco(0, -6 + i * 18, 15 - i * 3, 0, 360, 0.3), T.sole[1], 1.4, 0.9); }); raggi(x, 86, 10, 10, 2, 22, T.sole, r, 0.8); }],
  fonte_vita: ['vita', (x, c, r) => { for (let i = 0; i < 4; i++) brilla(x, arco(50, 80, 14 + i * 10, 0, 360, 0.26), c[1], 1.8 - i * 0.3, 1 - i * 0.18, c[2]); for (const v of [-1, 1]) for (let i = 0; i < 3; i++) { const p = new Path2D(); p.moveTo(50, 78); p.quadraticCurveTo(50 + v * (8 + i * 7), 22 - i * 3 + i * i * 6, 50 + v * (18 + i * 10), 64 + i * 3); brilla(x, p, c[1], 1.6, 0.8, c[2]); } goccia(x, 50, 42, 26, ['#03402c', '#3fdf96', '#f2ffe4']); raggi(x, 50, 46, 8, 28, 40, T.sole, r, 0.5); }],
  ali_seta: ['argento', (x, c, r) => { ali(x, 50, 62, 50, ['#0b1826', '#7fc4ff', '#ffffff']); sfera(x, 50, 58, 7, T.sole); raggi(x, 50, 58, 10, 8, 22, T.sole, r, 0.5); }],
  attacco: ['oro', (x, c) => { dentro(x, 50, 52, 38, 1, () => lama(x, c)); dentro(x, 50, 52, -38, 1, () => lama(x, c)); }],
  schivata: ['acqua', (x, c, r) => { falce(x, 40, 56, 46, -70, 40, 18, c); falce(x, 30, 60, 38, -60, 30, 12, c, 0.7); for (let i = 0; i < 7; i++) brilla(x, linea(2 + r() * 10, 18 + i * 11, 36 + r() * 26, 18 + i * 11 - 6), c[1], 1.3, 0.8, c[2]); brilla(x, linea(62, 24, 88, 46, 66, 72), c[1], 4, 1, c[2]); }],
};
export const TINTA_EFFETTO: Record<string, string> = { stordimento: 'sole', rallentamento: 'argento', caduta: 'bronzo', veleno: 'veleno', bruciatura: 'brace', provocazione: 'rosso' };
const RIPIEGO: Record<string, string> = { stordimento: 'tempesta', rallentamento: 'respiro_vento', veleno: 'veleno_lunare', bruciatura: 'fuoco_vuoto', caduta: 'pestone_sismico', provocazione: 'urlo_guerra',
  scudo: 'guscio_ombra', segno: 'occhio_falco', segno_branco: 'morso_ombra', silenzio: 'velo_notte', ruolo_lama: 'attacco', ruolo_roccia: 'pelle_bronzo', ruolo_scudo: 'scudo_giada', ruolo_vento: 'respiro_vento', ruolo_fonte: 'fonte_vita', ruolo_eco: 'saetta_errante', ruolo_passo: 'ali_seta' };

const fatte = new Map<string, Tela>();
export const abilitaConosciute = () => Object.keys(RICETTE);
/** Icona quadrata dell'abilità (senza cornice). */
export function iconaAbilita(id: string, lato = 160): Tela {
  const chiave = id + lato; let c = fatte.get(chiave); if (c) return c;
  const [tinta, disegna] = RICETTE[id] ?? RICETTE[RIPIEGO[id] ?? 'attacco'], t = ORL[tinta], r = semina(id), [q, x] = tela(lato, lato);
  x.scale(lato / 100, lato / 100);
  x.fillStyle = alone(x, 50, 48, 74, mischia(t[0], t[1], 0.5), mischia(t[0], t[1], 0.2), t[0], '#040203'); x.fillRect(0, 0, 100, 100);
  x.save(); x.globalCompositeOperation = 'color-dodge'; x.globalAlpha = 0.55; x.translate(50, 50); x.rotate(r() * 6); x.scale(0.72, 0.72); x.drawImage(telaNuvole(), -128, -128); x.restore();
  x.save(); x.globalCompositeOperation = 'multiply'; x.fillStyle = alone(x, 50, 48, 76, '#ffffff', mischia(t[1], '#ffffff', 0.5), mischia(t[1], '#000000', 0.55)); x.fillRect(0, 0, 100, 100); x.restore();
  for (let i = 0; i < 9; i++) { const p = new Path2D(), a = r() * 6.3, d = 30 + r() * 40; p.moveTo(50 + Math.cos(a) * d, 50 + Math.sin(a) * d); p.bezierCurveTo(r() * 100, r() * 100, r() * 100, r() * 100, r() * 100, r() * 100); brilla(x, p, t[1], 0.35 + r() * 0.5, 0.4, t[2]); }
  disegna(x, t, r);
  x.globalCompositeOperation = 'source-over';
  x.fillStyle = alone(x, 50, 46, 76, '#00000000', '#00000000', '#00000033', '#000000d8'); x.fillRect(0, 0, 100, 100);
  x.fillStyle = sfuma(x, 0, 0, 60, 70, '#ffffff2e', '#ffffff00', '#ffffff00'); x.fillRect(0, 0, 100, 100);
  x.setTransform(1, 0, 0, 1, 0, 0); granaSu(x, lato, lato, 0.1);
  fatte.set(chiave, q); return q;
}
