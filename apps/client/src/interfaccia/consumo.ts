// Il consumo del metallo: oro che si spegne a macchie, graffi, tacche sugli spigoli, bordi mangiati. Si passa una volta sola sulle cornici già dipinte.
import { semina, telaNuvole, vela, type Tela } from './pennello.ts';

let rumore: Uint8ClampedArray | null = null;
/** nuvole ripetibili, 0..1 */
function nube(a: number, b: number) { rumore ??= telaNuvole().getContext('2d')!.getImageData(0, 0, 256, 256).data; return rumore[(((b & 255) << 8) | (a & 255)) * 4] / 255; }
const fra = (v: number, a: number, b: number) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
let media = -1; const livello = () => { if (media < 0) { let t = 0; for (let i = 0; i < 1024; i++) t += nube(i * 37, i * 91); media = t / 1024; } return media; };
/** `ripete`: la cornice si affianca a se stessa, quindi niente graffi a cavallo del taglio e bordo in alto che combacia */
export function consuma(q: Tela, seme: string, forza = 1, opz: { bordo?: boolean; ripete?: boolean; densita?: number } = {}): Tela {
  const w = q.width, h = q.height, x = q.getContext('2d')!, r = semina(seme), im = x.getImageData(0, 0, w, h), d = im.data, m = livello(), da = Math.floor(r() * 256), db = Math.floor(r() * 256), lum = (i: number) => d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11, chiari: number[] = [], A = new Uint8Array(w * h); for (let i = 0; i < A.length; i++) A[i] = d[i * 4 + 3];
  const onda = (a: number, k: number) => Math.sin((a / w) * Math.PI * 2 * k + k * 1.7);
  for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) {
    const p = b * w + a, i = p * 4; if (A[p] < 24) continue; const l = lum(i), grande = nube(a + da, b * 2 + db) - m, fine = nube(a * 3 + db, b * 3 + da) - m, oro = fra(l, 52, 130);
    // i fili chiari si spengono a macchie; il ferro prende grana e qualche alone di ruggine bruna
    const spento = fra(grande * 1.5 + fine, 0.0, 0.22) * 0.62 * forza * oro, k = (1 - spento) * (1 + fine * 0.95 * forza * (1 - oro * 0.5)), rugg = fra(-grande + fine * 0.5, 0.05, 0.2) * 9 * forza * (1 - oro);
    d[i] = d[i] * k + rugg; d[i + 1] = d[i + 1] * k + rugg * 0.42; d[i + 2] = d[i + 2] * k + rugg * 0.12; if (l > 105 && r() < 0.05) chiari.push(p);
    // spigoli mangiati: dove il pezzo finisce, qualche pixel manca
    if (opz.bordo && A[p] > 200 && fine > 0.05) { const s = a > 1 && b > 1 && a < w - 2 && b < h - 2 ? Math.min(A[p - 2], A[p + 2], A[p - 2 * w], A[p + 2 * w]) : 255; if (s < 60) d[i + 3] *= 1 - fra(fine, 0.05, 0.14) * 0.85; }
    if (opz.ripete && b < 7) { const j = 1.4 + onda(a, 3) * 0.7 + onda(a, 7) * 0.8 + onda(a, 17) * 0.7 + onda(a, 29) * 0.5; if (b < j) d[i + 3] = 0; else if (b < j + 1.2) { d[i] *= 0.35; d[i + 1] *= 0.35; d[i + 2] *= 0.35; } }
  }
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.putImageData(im, 0, 0); x.globalCompositeOperation = 'source-atop'; x.lineCap = 'round';
  for (let i = 0; i < ((w * h) / 1500) * forza * (opz.densita ?? 1); i++) { // graffi sottili, con la loro ombra
    const l = 4 + r() ** 2 * 26, g = (r() < 0.72 ? -0.35 : 1.1) + (r() - 0.5) * 0.7, a = opz.ripete ? l + r() * (w - l * 2) : r() * w, b = r() * h, dx = Math.cos(g) * l, dy = Math.sin(g) * l, al = 0.1 + r() * 0.24; for (const [o, c] of [[1, vela('#000000', al * 1.7)], [0, vela('#f0e2c0', al)]] as const) { x.strokeStyle = c; x.lineWidth = 0.6 + r() * 0.6; x.beginPath(); x.moveTo(a, b + o); x.quadraticCurveTo(a + dx / 2 + r() * 2, b + dy / 2 + o, a + dx, b + dy + o); x.stroke(); }
  }
  for (const p of chiari) { if (r() > 0.42 * forza) continue; const a = p % w, b = Math.floor(p / w), g = 0.7 + r() ** 2 * 2.2; x.fillStyle = '#0a0705c0'; x.beginPath(); x.ellipse(a, b, g * (1 + r()), g * 0.8, r() * 3, 0, 7); x.fill(); if (g > 1.4) { x.strokeStyle = '#f4e6c470'; x.lineWidth = 0.6; x.beginPath(); x.arc(a + 0.4, b + 0.6, g, 0.2, 1.6); x.stroke(); } }
  x.restore(); return q;
}
