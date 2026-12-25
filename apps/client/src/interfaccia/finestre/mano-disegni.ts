// Come si disegnano le prove di mano: acqua, pesce, lenza, roccia, bagliore, erba. Gli sfondi sono fatti in Blender (art/sorgenti/icone/mano.py); finché non arrivano c'è il disegno semplice.
import { semina, type C2 } from '../pennello.ts';

/** metà della tela, e raggio in cui si gioca (dentro la cornice): 1 nei messaggi al server = ZONA */
export const L = 600, C = L / 2, ZONA = 0.755, R = C * ZONA;
const TAU = Math.PI * 2, quadri = new Map<string, HTMLImageElement>();
/** l'immagine se c'è già; la prima volta la va a prendere */
export function quadro(nome: string): HTMLImageElement | null {
  let q = quadri.get(nome); if (!q) { q = new Image(); q.src = `${import.meta.env.BASE_URL}icone/mestieri/${nome}.webp`; quadri.set(nome, q); } return q.complete && q.naturalWidth ? q : null;
}
export const prepara = (...nomi: string[]) => { for (const n of nomi) quadro(n); };
export const polo = (a: number, r: number) => [C + Math.sin(a) * r, C - Math.cos(a) * r] as const;
const tondo = (x: C2, r: number) => { x.beginPath(); x.arc(C, C, r, 0, TAU); };

export function sfondo(x: C2, nome: string, colori: string[], gira = 0) {
  x.clearRect(0, 0, L, L); const g = x.createRadialGradient(C, C, 10, C, C, R); colori.forEach((k, i) => g.addColorStop(i / (colori.length - 1), k)); x.fillStyle = g; tondo(x, R + 8); x.fill();
  const q = nome && quadro(nome); if (q) { x.save(); tondo(x, R + 8); x.clip(); x.translate(C, C); x.rotate(gira); x.drawImage(q, -R - 12, -R - 12, (R + 12) * 2, (R + 12) * 2); x.restore(); }
  const o = x.createRadialGradient(C, C, R * 0.72, C, C, R + 6); o.addColorStop(0, 'rgba(0,0,0,0)'); o.addColorStop(1, 'rgba(0,0,0,.55)'); x.fillStyle = o; tondo(x, R + 8); x.fill();
}
export function cornice(x: C2) { const q = quadro('cornice'); if (q) x.drawImage(q, 0, 0, L, L); else { tondo(x, R + 10); x.lineWidth = 20; x.strokeStyle = '#2a1c0e'; x.stroke(); x.lineWidth = 8; x.strokeStyle = '#c8923c'; x.stroke(); } }
/** il tempo che resta: un filo di luce appena dentro la cornice */
export function tempo(x: C2, q: number, colore: string) { if (q <= 0) return; x.save(); x.lineCap = 'round'; x.beginPath(); x.arc(C, C, R - 5, -Math.PI / 2, -Math.PI / 2 + Math.min(1, q) * TAU); x.lineWidth = 9; x.strokeStyle = '#000a'; x.stroke(); x.lineWidth = 5; x.strokeStyle = colore; x.shadowColor = colore; x.shadowBlur = 12; x.stroke(); x.restore(); }

// ---------------------------------------------------------------- pesca
export function onde(x: C2, ora: number, da: readonly [number, number] = [C, C], forza = 1) {
  x.save(); tondo(x, R); x.clip(); x.lineWidth = 2.5; for (let k = 0; k < 3; k++) { const q = (ora * 0.32 + k / 3) % 1; x.strokeStyle = `rgba(220,250,250,${0.42 * (1 - q) * forza})`; x.beginPath(); x.ellipse(da[0], da[1], 16 + q * R * 0.7, (16 + q * R * 0.7) * 0.94, 0, 0, TAU); x.stroke(); } x.restore();
}
export function galleggiante(x: C2, px: number, py: number, sotto = 0, gira = 0, k = 1) {
  const q = quadro('galleggiante'), l = 74 * k * (1 - sotto * 0.25); x.save(); x.translate(px, py); x.rotate(gira); x.globalAlpha = 1 - sotto * 0.45; x.shadowColor = '#001018'; x.shadowBlur = 8; x.shadowOffsetY = 5;
  if (q) x.drawImage(q, -l / 2, -l * 0.62, l, l); else { x.fillStyle = '#f2e6c8'; x.beginPath(); x.arc(0, 0, 17 * k, 0, TAU); x.fill(); x.fillStyle = '#c23a2a'; x.beginPath(); x.arc(0, 0, 17 * k, Math.PI, 0); x.fill(); } x.restore();
}
/** l'ombra del pesce vista da sopra: nuota lungo il cerchio, la coda batte più forte quando scatta. Quale pesce sia si scopre solo tirandolo su. */
export function ombra(x: C2, a: number, giro: number, ora: number, buono: boolean) {
  const r = R * 0.66, verso = giro < 0 ? -1 : 1, forza = Math.min(1, 0.45 + Math.abs(giro) * 0.55), N = 14, lungo = 1.02, P: [number, number, number][] = [];
  for (let i = 0; i <= N; i++) { const t = i / N, b = a + verso * (0.42 - t * lungo * 0.86), [px, py] = polo(b, r + Math.sin(ora * (6 + forza * 7) - t * 4.6) * t * t * 24 * forza); P.push([px, py, 23 * Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.06)) ** 0.75 * (1 - t * 0.42)]); }
  const lato = (s: number) => P.map(([px, py, w], i) => { const [ax, ay] = P[Math.max(0, i - 1)]!, [bx, by] = P[Math.min(N, i + 1)]!, l = Math.hypot(bx - ax, by - ay) || 1; return [px - ((by - ay) / l) * w * s, py + ((bx - ax) / l) * w * s] as const; }), su = lato(1), giu = lato(-1), giri = (p: Path2D, q: (readonly [number, number])[]) => q.forEach(([u, v], i) => (i ? p.lineTo(u, v) : p.moveTo(u, v)));
  const corpo = new Path2D(); giri(corpo, su); for (const [u, v] of [...giu].reverse()) corpo.lineTo(u, v); corpo.closePath();
  const [cx, cy] = P[N]!, [dx, dy] = P[N - 1]!, g = Math.atan2(cy - dy, cx - dx), coda = new Path2D(); coda.moveTo(cx - Math.cos(g) * 8, cy - Math.sin(g) * 8); coda.quadraticCurveTo(cx + Math.cos(g - 0.5) * 22, cy + Math.sin(g - 0.5) * 22, cx + Math.cos(g - 0.55) * 44, cy + Math.sin(g - 0.55) * 44); coda.quadraticCurveTo(cx + Math.cos(g) * 20, cy + Math.sin(g) * 20, cx + Math.cos(g + 0.55) * 44, cy + Math.sin(g + 0.55) * 44); coda.quadraticCurveTo(cx + Math.cos(g + 0.5) * 22, cy + Math.sin(g + 0.5) * 22, cx - Math.cos(g) * 8, cy - Math.sin(g) * 8);
  const pinne = new Path2D(); for (const s of [1, -1]) { const q = (s > 0 ? su : giu)[4]!, z = P[4]!, k = Math.atan2(q[1] - z[1], q[0] - z[0]) + s * verso * -0.7 * (s > 0 ? 1 : 1); pinne.moveTo(q[0], q[1]); pinne.quadraticCurveTo(q[0] + Math.cos(k) * 22, q[1] + Math.sin(k) * 22, q[0] + Math.cos(k + 0.35) * 26, q[1] + Math.sin(k + 0.35) * 26); const w = (s > 0 ? su : giu)[6]!; pinne.lineTo(w[0], w[1]); pinne.closePath(); }
  x.save(); x.shadowColor = '#00141c'; x.shadowBlur = 14; x.shadowOffsetY = 9; x.fillStyle = '#0a2a34e6'; x.fill(coda); x.fill(pinne); const v = x.createRadialGradient(P[5]![0], P[5]![1], 4, P[5]![0], P[5]![1], 90); v.addColorStop(0, '#1c5a66'); v.addColorStop(1, '#071c24'); x.fillStyle = v; x.fill(corpo); x.restore();
  x.lineWidth = 3; x.strokeStyle = buono ? '#ffe39a' : '#9fdce4b0'; x.stroke(corpo); x.lineWidth = 2; x.stroke(coda); x.strokeStyle = '#d8f6f640'; x.beginPath(); P.slice(2, N - 1).forEach(([u, w], i) => (i ? x.lineTo(u, w) : x.moveTo(u, w))); x.stroke();
  for (const q of [su[1]!, giu[1]!]) { x.fillStyle = '#f8f0c8'; x.beginPath(); x.arc((q[0] + P[1]![0]) / 2, (q[1] + P[1]![1]) / 2, 3.4, 0, TAU); x.fill(); }
}
/** lo spicchio giusto attorno al pesce, e la lenza che parte dal centro */
export function lotta(x: C2, pesce: number, mezza: number, lenza: number, buono: boolean, ora: number, disegnaPesce: () => void) {
  x.save(); x.beginPath(); x.moveTo(C, C); x.arc(C, C, R - 10, pesce - Math.PI / 2 - mezza, pesce - Math.PI / 2 + mezza); x.closePath(); const g = x.createRadialGradient(C, C, 20, C, C, R); g.addColorStop(0, buono ? 'rgba(255,214,110,.1)' : 'rgba(255,255,255,.03)'); g.addColorStop(1, buono ? 'rgba(255,206,90,.5)' : 'rgba(235,250,250,.24)'); x.fillStyle = g; x.fill(); x.lineWidth = 2; x.strokeStyle = buono ? '#ffe39ab0' : '#ffffff50'; x.stroke(); x.restore(); disegnaPesce();
  const [px, py] = polo(lenza, R * 0.86), n = Math.sin(ora * 34) * (buono ? 2.4 : 0.8), mx = (C + px) / 2 + Math.cos(lenza) * n, my = (C + py) / 2 + Math.sin(lenza) * n; x.save(); x.lineCap = 'round'; for (const [w, c] of [[7, '#00141caa'], [3.4, buono ? '#ffe39a' : '#fffaf0']] as const) { x.lineWidth = w; x.strokeStyle = c; x.beginPath(); x.moveTo(C, C); x.quadraticCurveTo(mx, my, px, py); x.stroke(); }
  x.fillStyle = '#1a120a'; x.beginPath(); x.arc(C, C, 9, 0, TAU); x.fill(); x.fillStyle = '#d9a441'; x.beginPath(); x.arc(C, C, 6, 0, TAU); x.fill(); if (buono) { x.shadowColor = '#ffcf5a'; x.shadowBlur = 22; x.fillStyle = '#ffcf5a66'; x.beginPath(); x.arc(px, py, 24, 0, TAU); x.fill(); } x.restore(); galleggiante(x, px, py, 0, lenza * 0 + Math.sin(ora * 9) * 0.12, 0.86);
}

// ---------------------------------------------------------------- vena
export interface Colpo { x: number; y: number; bene: boolean; quando: number }
const crepe = new Map<string, Path2D>();
/** crepe che partono dal punto colpito, sempre uguali per quel colpo */
function crepa(c: Colpo): Path2D {
  const k = `${c.x.toFixed(3)}|${c.y.toFixed(3)}`; let p = crepe.get(k); if (p) return p; if (crepe.size > 40) crepe.clear(); p = new Path2D(); const r = semina(k), px = C + c.x * R, py = C + c.y * R, n = c.bene ? 6 : 3;
  for (let i = 0; i < n; i++) { let a = (i / n) * TAU + r() * 0.8, u = px, v = py; p.moveTo(u, v); for (let j = 0, l = (c.bene ? 4 : 2) + Math.floor(r() * 2); j < l; j++) { a += (r() - 0.5) * 1.1; const d = 14 + r() * (c.bene ? 26 : 14); u += Math.cos(a) * d; v += Math.sin(a) * d; p.lineTo(u, v); } } crepe.set(k, p); return p;
}
export function ferite(x: C2, colpi: Colpo[], ora: number, luce: string) {
  x.save(); tondo(x, R + 2); x.clip(); x.lineCap = x.lineJoin = 'round';
  for (const c of colpi) { const p = crepa(c), eta = ora - c.quando, caldo = c.bene ? Math.max(0.28, 1 - eta * 1.1) : Math.max(0, 0.5 - eta * 1.4); x.strokeStyle = '#0b0705'; x.lineWidth = c.bene ? 7 : 4; x.stroke(p); x.strokeStyle = '#ffffff30'; x.lineWidth = 1.4; x.save(); x.translate(1.6, 2); x.stroke(p); x.restore(); if (caldo) { x.globalAlpha = caldo; x.strokeStyle = luce; x.lineWidth = 2.6; x.shadowColor = luce; x.shadowBlur = 12; x.stroke(p); x.globalAlpha = 1; x.shadowBlur = 0; } }
  for (const c of colpi) { const t = ora - c.quando; if (t > 0.55 || t < 0) continue; const r = semina(`s${c.x}`), px = C + c.x * R, py = C + c.y * R, q = 1 - t / 0.55; x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(px, py, 0, px, py, 70); g.addColorStop(0, `rgba(255,236,190,${q * q * (c.bene ? 0.95 : 0.35)})`); g.addColorStop(1, 'rgba(255,150,50,0)'); x.fillStyle = g; x.fillRect(px - 70, py - 70, 140, 140); for (let k = 0; k < (c.bene ? 22 : 8); k++) { const a = r() * TAU, v = 90 + r() * 260, d = v * t * (1 - t * 0.6), l = 8 + r() * 14, sx = px + Math.cos(a) * d, sy = py + Math.sin(a) * d + 260 * t * t; x.strokeStyle = `rgba(255,${190 + Math.floor(r() * 60)},${110 + Math.floor(r() * 90)},${q})`; x.lineWidth = 1.6 + r() * 2; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx - Math.cos(a) * l * q, sy - Math.sin(a) * l * q); x.stroke(); } x.globalCompositeOperation = 'source-over'; }
  x.restore();
}
/** il punto debole: un bagliore con un anello che si stringe; quando lo tocca il tempo è finito */
export function bagliore(x: C2, bx: number, by: number, raggio: number, resta: number, ora: number) {
  const px = C + bx * R, py = C + by * R, r = raggio * R, k = 1 + Math.sin(ora * 9) * 0.05; x.save(); tondo(x, R + 2); x.clip(); x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(px, py, 2, px, py, r * k); g.addColorStop(0, 'rgba(255,250,220,.95)'); g.addColorStop(0.45, 'rgba(255,190,70,.75)'); g.addColorStop(1, 'rgba(255,120,20,.06)'); x.fillStyle = g; x.beginPath(); x.arc(px, py, r * k, 0, TAU); x.fill(); x.globalCompositeOperation = 'source-over';
  x.lineWidth = 7; x.strokeStyle = '#1a0c04c0'; x.beginPath(); x.arc(px, py, r, 0, TAU); x.stroke(); x.lineWidth = 3.6; x.strokeStyle = '#ffe9a8'; x.stroke(); x.lineWidth = 3; x.strokeStyle = `rgba(255,${resta < 0.35 ? '120,70' : '233,168'},${0.35 + (1 - resta) * 0.6})`; x.beginPath(); x.arc(px, py, r * (1 + resta * 1.25), 0, TAU); x.stroke();
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + ora * 0.9; x.strokeStyle = '#fff6d0'; x.lineWidth = 4; x.beginPath(); x.moveTo(px + Math.cos(a) * r * 1.02, py + Math.sin(a) * r * 1.02); x.lineTo(px + Math.cos(a) * r * 0.78, py + Math.sin(a) * r * 0.78); x.stroke(); } x.restore();
}
// ---------------------------------------------------------------- erba
export function erba(x: C2, icona: CanvasImageSource, q: number, ora: number) {
  const l = R * 1.42; x.save(); x.translate(C, C + l * 0.42); x.rotate(Math.sin(ora * 13) * 0.035 * (0.4 + q)); x.translate(0, -q * 16); x.shadowColor = '#000'; x.shadowBlur = 22; x.shadowOffsetY = 10; x.drawImage(icona, -l / 2, -l * 0.94, l, l); x.restore();
  x.save(); tondo(x, R); x.clip(); x.globalCompositeOperation = 'lighter'; const r = semina('polline'); for (let k = 0; k < 16; k++) { const f = r(), t = (ora * (0.35 + f * 0.3) + r()) % 1, a = r() * TAU, d = R * (0.2 + r() * 0.6); x.fillStyle = `rgba(230,255,170,${Math.sin(t * Math.PI) * 0.7})`; x.beginPath(); x.arc(C + Math.cos(a) * d + Math.sin(ora * 2 + k) * 6, C + Math.sin(a) * d * 0.7 + 60 - t * 130, 1.8 + f * 2.4, 0, TAU); x.fill(); } x.restore();
}
