// L'aura dei pezzi potenziati: vive sui bordi, il centro resta leggibile (CO1). Dal +7 un filo di luce, al +9 il colore del regno con le fiammelle.
import { scalaDi, semina, sfuma, tela, vela, type C2, type Tela } from './pennello.ts';

/** le due tinte del regno: quella del bordo e quella delle punte delle fiamme */
export const TINTE_REGNO: Record<string, [string, string]> = { solenne: ['#ffae2a', '#ff3a1c'], umbrar: ['#a45cff', '#7fd4ff'] };
let mio = 'solenne'; /** il regno di chi gioca: la sua luce accende i +9 */ export const regnoMio = (r?: string) => (r && TINTE_REGNO[r] ? (mio = r) : mio);
/** solo il bordo acceso: il pezzo resta pulito al centro (CO1) */
export function bordoAcceso(im: Tela, tinta: string, spesso: number): Tela {
  const m = Math.ceil(spesso * 2.4), [q, x] = tela(im.width + m * 2, im.height + m * 2); x.shadowColor = tinta; for (const b of [spesso * 2, spesso, spesso * 0.45]) { x.shadowBlur = b; x.drawImage(im, m, m); x.drawImage(im, m, m); }
  x.shadowBlur = 0; x.globalCompositeOperation = 'destination-out'; x.drawImage(im, m, m); return q;
}
/** punti del contorno, da dove salgono le fiammelle: misure 0..1 sull'immagine */
export function contorno(im: Tela): [number, number][] {
  const w = 48, h = Math.max(8, Math.round((48 * im.height) / im.width)), [q, x] = tela(w, h); x.drawImage(im, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data, pieno = (a: number, b: number) => a >= 0 && b >= 0 && a < w && b < h && d[(b * w + a) * 4 + 3] > 110, v: [number, number][] = [];
  for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) if (pieno(a, b) && (!pieno(a, b - 1) || !pieno(a - 1, b) || !pieno(a + 1, b))) v.push([(a + 0.5) / w, (b + 0.5) / h]); return v;
}
const lingue = new Map<string, Tela>();
export function lingua(a: string, b: string): Tela { const k = a + b; let q = lingue.get(k); if (q) return q; const [c, x] = tela(40, 72); q = c; x.filter = 'blur(1.6px)'; x.fillStyle = sfuma(x, 0, 68, 0, 4, vela(a, 0.95), vela(a, 0.8), vela(b, 0.65), vela(b, 0)); x.fill(new Path2D('M20 68 C4 62 6 44 15 30 C19 22 19 12 24 3 C25 16 35 30 34 46 C33 60 28 68 20 68Z')); x.filter = 'none'; lingue.set(k, q); return q; }
/** Il pezzo già disegnato in `x` riceve la sua aura: `k` pixel per centesimo di casella. */
export function accendi(x: C2, piu: number, tinta: string, k: number, seme: string, regno = mio) {
  const q = x.canvas as Tela, [im, y] = tela(q.width, q.height); y.drawImage(q, 0, 0); const nove = piu >= 9, [a, b] = TINTE_REGNO[regno], bordo = bordoAcceso(im, nove ? a : tinta, (nove ? 7.5 : piu === 8 ? 5.5 : 3.4) * k), g = (bordo.width - im.width) / 2;
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.shadowColor = 'transparent'; x.globalAlpha = 1; x.clearRect(0, 0, q.width, q.height); x.imageSmoothingQuality = 'high'; x.drawImage(bordo, -g, -g); if (nove) x.drawImage(bordo, -g, -g);
  if (nove) { // fiammelle dal contorno verso l'alto, dietro il pezzo; qualcuna piccola davanti, sui bordi
    const r = semina(seme), p = contorno(im), f = lingua(a, b), metti = (n: number, da: number, a1: number) => { for (let i = 0; i < n && p.length; i++) { const [u, v] = p[Math.floor(((i + r() * 0.8) / n) * p.length)], l = (da + r() * a1) * k; x.globalAlpha = 0.55 + r() * 0.35; x.drawImage(f, u * q.width - l / 2, v * q.height - l * 1.5, l, l * 1.8); } x.globalAlpha = 1; };
    const area = Math.sqrt((q.width * q.height) / (k * k)) / 100; metti(Math.round(12 * area), 12, 13); x.drawImage(im, 0, 0); metti(Math.round(3 * area), 6, 5);
  } else x.drawImage(im, 0, 0);
  x.restore();
}
