// Pennello: tele, rumore e volumi dipinti. Tutta la grafica dell'interfaccia nasce da qui, a tempo di avvio: nessuna immagine esterna.
export type C2 = CanvasRenderingContext2D;
export type Tela = HTMLCanvasElement;

export function tela(w: number, h: number): [Tela, C2] {
  const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h);
  return [c, c.getContext('2d')!];
}
/** Caso ripetibile: la stessa icona è sempre uguale. */
export function semina(testo: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < testo.length; i++) h = Math.imul(h ^ testo.charCodeAt(i), 16777619);
  return () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
let grana: Tela, nuvole: Tela;
/** Grana fine, grigia, ripetibile: dà materia alle superfici. */
export function telaGrana(): Tela {
  if (grana) return grana;
  const [c, x] = tela(256, 256), d = x.createImageData(256, 256), r = semina('grana');
  for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (r() - 0.5) * 150; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  x.putImageData(d, 0, 0); return (grana = c);
}
/** Nuvole morbide in scala di grigi: base di fumo ed energia. */
export function telaNuvole(): Tela {
  if (nuvole) return nuvole;
  const [c, x] = tela(256, 256), r = semina('nuvole');
  x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256); x.globalCompositeOperation = 'lighter'; x.imageSmoothingQuality = 'high';
  for (const [n, a] of [[4, 0.42], [8, 0.28], [16, 0.18], [40, 0.12], [90, 0.08]] as const) {
    const [p, y] = tela(n, n), d = y.createImageData(n, n);
    for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    y.putImageData(d, 0, 0); x.globalAlpha = a; x.drawImage(p, 0, 0, 256, 256);
  }
  return (nuvole = c);
}
export function granaSu(x: C2, w: number, h: number, forza = 0.25, scala = 1) {
  x.save(); x.globalCompositeOperation = 'overlay'; x.globalAlpha = forza; x.scale(scala, scala);
  x.fillStyle = x.createPattern(telaGrana(), 'repeat')!; x.fillRect(0, 0, w / scala, h / scala); x.restore();
}
export function sfuma(x: C2, x0: number, y0: number, x1: number, y1: number, ...c: string[]) {
  const g = x.createLinearGradient(x0, y0, x1, y1); c.forEach((k, i) => g.addColorStop(i / (c.length - 1 || 1), k)); return g;
}
export function alone(x: C2, cx: number, cy: number, r: number, ...c: string[]) {
  const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); c.forEach((k, i) => g.addColorStop(i / (c.length - 1 || 1), k)); return g;
}
/** #rrggbb + 0..1 */
export const vela = (c: string, a: number) => c.slice(0, 7) + Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, '0');
export function mischia(a: string, b: string, t: number) {
  const p = (c: string, i: number) => parseInt(c.slice(i, i + 2), 16);
  return '#' + [1, 3, 5].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t).toString(16).padStart(2, '0')).join('');
}
/** L'ombra della tela non segue la scala: la misura giusta si ricava da qui. */
export const scalaDi = (x: C2) => { const t = x.getTransform(); return Math.hypot(t.a, t.b); };
/** Tratto luminoso: alone largo, colore pieno, cuore quasi bianco. */
export function brilla(x: C2, p: Path2D, colore: string, w: number, forza = 1, cuore = '#fffaf0') {
  x.save(); x.globalCompositeOperation = 'lighter'; x.lineCap = x.lineJoin = 'round';
  const k = scalaDi(x);
  x.shadowColor = colore; x.shadowBlur = w * 5 * k; x.strokeStyle = vela(colore, 0.35 * forza); x.lineWidth = w * 2.6; x.stroke(p);
  x.shadowBlur = w * 2 * k; x.strokeStyle = vela(colore, 0.9 * forza); x.lineWidth = w; x.stroke(p);
  x.shadowBlur = 0; x.strokeStyle = vela(cuore, 0.95 * forza); x.lineWidth = w * 0.42; x.stroke(p); x.restore();
}
export interface Materia { chiaro: string; medio: string; scuro: string }
/** Riempie una forma come un volume dipinto: luce dall'alto a sinistra, ombra dentro il bordo, filo di luce. */
export function volume(x: C2, p: Path2D, m: Materia, [bx, by, bw, bh]: [number, number, number, number], opz: { lucido?: number; bordo?: number; grana?: number; filo?: string } = {}) {
  const k = scalaDi(x), u = Math.max(bw, bh), bordo = opz.bordo ?? u * 0.035;
  x.save(); x.lineJoin = 'round';
  x.strokeStyle = mischia(m.scuro, '#050302', 0.72); x.lineWidth = bordo * 1.7; x.stroke(p);
  x.fillStyle = sfuma(x, bx, by, bx + bw, by + bh, m.chiaro, m.medio, m.scuro); x.fill(p); x.clip(p);
  x.shadowColor = '#000'; x.shadowBlur = u * 0.12 * k; x.shadowOffsetX = -u * 0.03 * k; x.shadowOffsetY = -u * 0.05 * k;
  x.strokeStyle = vela(m.scuro, 0.8); x.lineWidth = bordo; x.stroke(p); x.shadowColor = 'transparent';
  if (opz.lucido) { x.globalCompositeOperation = 'screen'; x.fillStyle = alone(x, bx + bw * 0.32, by + bh * 0.22, u * 0.45, vela('#ffffff', opz.lucido), '#00000000'); x.fillRect(bx, by, bw, bh); }
  x.globalCompositeOperation = 'overlay'; x.globalAlpha = opz.grana ?? 0.35; x.fillStyle = x.createPattern(telaNuvole(), 'repeat')!; x.fillRect(bx, by, bw, bh);
  x.globalCompositeOperation = 'source-over'; x.globalAlpha = 0.75; x.translate(bordo * 0.8, bordo * 0.9);
  x.strokeStyle = opz.filo ?? vela(mischia(m.chiaro, '#ffffff', 0.45), 0.8); x.lineWidth = bordo * 0.7; x.stroke(p); x.restore();
}
export function poligono(...p: number[]) { const q = new Path2D(); for (let i = 0; i < p.length; i += 2) i ? q.lineTo(p[i], p[i + 1]) : q.moveTo(p[0], p[1]); q.closePath(); return q; }
export const ORO: Materia = { chiaro: '#ffe7a8', medio: '#c8923c', scuro: '#5a3410' };
export const FERRO: Materia = { chiaro: '#8d8171', medio: '#473e34', scuro: '#17120e' };
/** Mano finale sugli oggetti: rilievo a pennellate, luce calda in alto a sinistra, ombra bruna in basso a destra. Toglie l'aria da disegno piatto. */
export function dipinto(q: Tela, seme: string, forza = 1) {
  const w = q.width, h = q.height, x = q.getContext('2d')!, im = x.getImageData(0, 0, w, h), d = im.data, n = w * h, r = semina(seme), u = Math.min(w, h) / 96;
  const alfa = new Float32Array(n), lum = new Float32Array(n);
  for (let i = 0; i < n; i++) { const a = d[i * 4 + 3] / 255; alfa[i] = a; lum[i] = ((d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255) * a; }
  const sfoca = (v: Float32Array, raggio: number) => { let da: Float32Array = v, a: Float32Array = new Float32Array(n); for (let g = 0; g < 4; g++) { const oriz = g % 2 === 0, L = oriz ? w : h, M = oriz ? h : w, p = oriz ? 1 : w, s = oriz ? w : 1; for (let j = 0; j < M; j++) { let t = 0; const b = j * s; for (let k = -raggio; k <= raggio; k++) t += k < 0 || k >= L ? 0 : da[b + k * p]; for (let i = 0; i < L; i++) { a[b + i * p] = t / (raggio * 2 + 1); const e = i + raggio + 1, f = i - raggio; t += (e < L ? da[b + e * p] : 0) - (f >= 0 ? da[b + f * p] : 0); } } const z = da === v ? new Float32Array(n) : da; da = a; a = z; } return da; };
  // pennellate: tratti corti orientati, come setole
  const [pq, px] = tela(w, h); px.fillStyle = '#808080'; px.fillRect(0, 0, w, h); px.lineCap = 'round';
  for (let i = 0; i < n / (26 * u * u); i++) { const a = r() * w, b = r() * h, g = -0.9 + r() * 0.9, l = (3 + r() * 9) * u; px.strokeStyle = r() > 0.5 ? '#ffffff30' : '#00000034'; px.lineWidth = (0.7 + r() * 2.2) * u; px.beginPath(); px.moveTo(a, b); px.quadraticCurveTo(a + Math.cos(g) * l * 0.5 + r() * 2, b + Math.sin(g) * l * 0.5, a + Math.cos(g) * l, b + Math.sin(g) * l); px.stroke(); }
  const setole = px.getImageData(0, 0, w, h).data, grande = sfoca(alfa, Math.max(2, Math.round(9 * u))), fine = sfoca(lum, Math.max(1, Math.round(1.3 * u)));
  const alt = (i: number) => grande[i] * 6.5 + fine[i] * 1.7 + setole[i * 4] / 255 * 0.2 * forza;
  for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) {
    const i = b * w + a; if (alfa[i] < 0.2) continue; const j = i * 4;
    const gx = (alt(a < w - 1 ? i + 1 : i) - alt(a ? i - 1 : i)) * u, gy = (alt(b < h - 1 ? i + w : i) - alt(b ? i - w : i)) * u;
    let s = (gx * 0.62 + gy * 0.8) * 1.9 * forza; s = s / (1 + Math.abs(s)); const pen = (setole[j] / 255 - 0.5) * 0.3 * forza, giu = (a / w * 0.4 + b / h * 0.6 - 0.36) * 0.5 * forza, l = lum[i] / alfa[i];
    const k = 1 + s * (s > 0 ? 0.62 : 0.78) + pen - giu, tetto = 1 - Math.max(0, l - 0.5) * 0.5; let R = d[j] * k * tetto, G = d[j + 1] * k * tetto, B = d[j + 2] * k * tetto;
    if (s > 0) { R += s * 30; G += s * 24; B += s * 14; } else { R += -s * 9; G += -s * 2; B += -s * 5; }
    d[j] = R; d[j + 1] = G; d[j + 2] = B;
  }
  x.putImageData(im, 0, 0);
}
