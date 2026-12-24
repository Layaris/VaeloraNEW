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
  x.strokeStyle = '#0a0705'; x.lineWidth = bordo * 2; x.stroke(p);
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
