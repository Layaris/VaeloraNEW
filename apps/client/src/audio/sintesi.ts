// Mattoni della sintesi: calcolo diretto su Float32Array, senza Web Audio. Gira uguale nel browser, in un Worker e nelle prove.
import type { Caso } from '@vaelora/shared';

/** Campioni al secondo dei suoni cotti: 32 kHz bastano (niente sopra i 15 kHz) e pesano un quarto in meno. */
export const SR = 32000;
export type Suono = Float32Array;
type Curva = number | ((t: number) => number);
const val = (c: Curva, t: number) => (typeof c === 'number' ? c : c(t));

export const vuoto = (sec: number): Suono => new Float32Array(Math.ceil(sec * SR));
export const crea = (sec: number, f: (t: number, i: number) => number): Suono => { const s = vuoto(sec); for (let i = 0; i < s.length; i++) s[i] = f(i / SR, i); return s; };
/** aggiunge b dentro a, dal secondo t; la fine di b si spegne in 5 ms, così un pezzo tagliato non schiocca */
export function metti(a: Suono, b: Suono, t = 0, vol = 1): Suono {
  const da = Math.round(t * SR), n = Math.min(b.length, a.length - da);
  const f = Math.min(160, b.length >> 2), l = b.length;
  for (let i = 0; i < n; i++) a[da + i] += b[i] * vol * (l - i < f ? (l - i) / f : 1);
  return a;
}
export const insieme = (sec: number, ...parti: [Suono, number?, number?][]): Suono => { const s = vuoto(sec); for (const [b, vol, t] of parti) metti(s, b, t ?? 0, vol ?? 1); return s; };
export const rumore = (sec: number, c: Caso): Suono => crea(sec, () => c.numero() * 2 - 1);

/** punti [secondo, valore]: tratti con curva dolce verso il basso, come nei suoni veri */
export function inviluppo(s: Suono, punti: [number, number][]): Suono {
  let k = 0;
  for (let i = 0; i < s.length; i++) {
    const t = i / SR; while (k < punti.length - 2 && t >= punti[k + 1][0]) k++;
    const [t0, v0] = punti[k], [t1, v1] = punti[k + 1], u = Math.min(1, Math.max(0, (t - t0) / (t1 - t0)));
    s[i] *= v1 < v0 ? v1 + (v0 - v1) * (1 - u) ** 2.2 : v0 + (v1 - v0) * u;
  }
  return s;
}
export const decade = (s: Suono, tau: number, attacco = 0.001): Suono => { for (let i = 0; i < s.length; i++) { const t = i / SR; s[i] *= Math.min(1, t / attacco) * Math.exp(-t / tau); } return s; };
export const modula = (s: Suono, f: (t: number) => number): Suono => { for (let i = 0; i < s.length; i++) s[i] *= f(i / SR); return s; };

/** filtro a stato variabile, con frequenza che può muoversi nel tempo */
export function filtro(s: Suono, tipo: 'basso' | 'alto' | 'banda', freq: Curva, q = 0.7): Suono {
  let z1 = 0, z2 = 0, g = 0, a1 = 0, a2 = 0, a3 = 0; const k = 1 / q;
  for (let i = 0; i < s.length; i++) {
    if ((i & 15) === 0) { g = Math.tan(Math.PI * Math.min(0.46, Math.max(10, val(freq, i / SR)) / SR)); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; }
    const v3 = s[i] - z2, v1 = a1 * z1 + a2 * v3, v2 = z2 + a2 * z1 + a3 * v3;
    z1 = 2 * v1 - z1; z2 = 2 * v2 - z2;
    s[i] = tipo === 'basso' ? v2 : tipo === 'banda' ? v1 * k : s[i] - k * v1 - v2;
  }
  return s;
}
/** rumore già filtrato e con decadimento: il pezzo più usato */
export const soffio = (sec: number, c: Caso, freq: Curva, q: number, punti: [number, number][]): Suono => inviluppo(filtro(rumore(sec, c), 'banda', freq, q), punti);

/** corpo che risuona: ogni modo ha frequenza, tempo di decadimento e volume. È quello che distingue legno, osso, pietra, metallo. */
export function modi(sec: number, lista: [f: number, tau: number, vol: number][], c?: Caso): Suono {
  const s = vuoto(sec);
  for (const [f0, tau, vol] of lista) {
    const f = f0 * (c ? c.tra(0.985, 1.015) : 1); if (f > SR * 0.45) continue;
    const w = (2 * Math.PI * f) / SR, r = Math.exp(-1 / (tau * SR)), a = 2 * r * Math.cos(w), b = r * r;
    let y1 = 0, y2 = -Math.sin(w) * vol / r;
    const n = Math.min(s.length, Math.ceil(tau * 9 * SR));
    for (let i = 0; i < n; i++) { const y = a * y1 - b * y2; s[i] += y; y2 = y1; y1 = y; }
  }
  return s;
}
/** serie di modi inarmonici da una frequenza base (rapporti misurati a orecchio di fisica: lastra, barra, campana) */
export const RAPPORTI = {
  lama: [1, 2.32, 3.87, 5.21, 6.9, 8.83, 11.2], barra: [1, 2.756, 5.404, 8.933], campana: [0.5, 1, 1.183, 1.506, 2, 2.514, 2.662, 3.011, 4.166, 5.433],
  legno: [1, 2.57, 4.11, 6.35], pietra: [1, 1.47, 2.09, 2.83, 3.61, 4.7], osso: [1, 2.21, 3.33, 5.02],
};
export const serie = (f: number, tipo: keyof typeof RAPPORTI, tau: number, cala = 0.75): [number, number, number][] => RAPPORTI[tipo].map((r, i) => [f * r, tau / (1 + i * 0.55), cala ** i]);

/** colpo sordo: una pelle o un corpo che si abbassa di tono */
export function tonfo(sec: number, f0: number, f1: number, tau: number, scende = 0.03): Suono {
  let fase = 0;
  return crea(sec, (t) => { fase += (2 * Math.PI * (f1 + (f0 - f1) * Math.exp(-t / scende))) / SR; return Math.sin(fase) * Math.min(1, t / 0.0015) * Math.exp(-t / tau); });
}
/** corda pizzicata (Karplus-Strong) con punto di pizzico e smorzamento */
export function corda(f: number, sec: number, c: Caso, opz: { luce?: number; tenuta?: number; pizzico?: number } = {}): Suono {
  const { luce = 0.5, tenuta = 0.996, pizzico = 0.17 } = opz;
  const giro = SR / f - 0.5, n = Math.floor(giro), fr = giro - n, linea = new Float32Array(n + 1);
  let p = 0; for (let i = 0; i <= n; i++) { p += luce * (c.numero() * 2 - 1 - p); linea[i] = p; }
  const pp = Math.floor(n * pizzico), ecc = linea.slice(); for (let i = 0; i <= n; i++) linea[i] = ecc[i] - ecc[(i + n + 1 - pp) % (n + 1)];
  const s = vuoto(sec); let k = 0, prima = 0, media = 0;
  for (let i = 0; i < s.length; i++) {
    const a = linea[k], b = linea[(k + 1) % (n + 1)], x = a * (1 - fr) + b * fr;
    const y = tenuta * (0.5 * x + 0.5 * prima); prima = x; linea[k] = y; k = (k + 1) % (n + 1);
    media += 0.002 * (x - media); s[i] = x - media;
  }
  return s;
}
/** gola di animale: impulsi irregolari, risonanze della bocca, soffio. rauco 0..1 */
export function gola(sec: number, c: Caso, o: { f: (t: number) => number; formanti: [number, number, number][]; rauco: number; soffio: number; punti: [number, number][] }): Suono {
  let fase = 0, salto = 1, sub = 1; const eccita = vuoto(sec);
  for (let i = 0; i < eccita.length; i++) {
    fase += (o.f(i / SR) * salto) / SR;
    if (fase >= 1) { fase -= 1; salto = 1 + (c.numero() - 0.5) * 0.35 * o.rauco; sub = 1 - o.rauco * 0.75 * c.numero(); }
    const imp = fase < 0.55 ? Math.sin((Math.PI * fase) / 0.55) ** 2 : -0.35 * Math.sin((Math.PI * (fase - 0.55)) / 0.45);
    eccita[i] = imp * sub + (c.numero() * 2 - 1) * o.soffio * (0.35 + 0.65 * (fase < 0.55 ? 1 : 0));
  }
  const s = vuoto(sec);
  for (const [f, q, v] of o.formanti) metti(s, filtro(eccita.slice(), 'banda', f, q), 0, v);
  inviluppo(s, o.punti); const p = picco(s) || 1; for (let i = 0; i < s.length; i++) s[i] /= p;
  return s;
}
export function flauto(f: number, sec: number, c: Caso): Suono {
  let fase = 0; const a = crea(sec, (t) => {
    const vib = 1 + 0.0055 * Math.min(1, Math.max(0, (t - 0.35) / 0.5)) * Math.sin(2 * Math.PI * 5.1 * t) - 0.02 * Math.exp(-t / 0.03);
    fase += (2 * Math.PI * f * vib) / SR; const am = 1 + 0.12 * Math.min(1, t) * Math.sin(2 * Math.PI * 5.1 * t + 0.6);
    return am * (Math.sin(fase) + 0.32 * Math.sin(2 * fase + 0.4) + 0.16 * Math.sin(3 * fase) + 0.05 * Math.sin(4 * fase) + 0.03 * Math.sin(5 * fase));
  });
  const aria = insieme(sec, [filtro(rumore(sec, c), 'banda', f * 2, 3), 0.16], [filtro(rumore(sec, c), 'banda', Math.min(9000, f * 5), 1.2), 0.05], [soffio(0.12, c, f * 3, 1, [[0, 0], [0.015, 1], [0.12, 0]]), 0.5]);
  return inviluppo(metti(a, aria), [[0, 0], [0.07, 1], [sec - 0.25, 0.85], [sec, 0]]);
}
/** archi morbidi: più corde sfregate leggermente scordate */
export function archi(f: number, sec: number, c: Caso, luce = 5): Suono {
  const s = vuoto(sec);
  for (const d of [-0.004, -0.0015, 0.0012, 0.0038]) { let fa = c.numero(); const v = c.tra(4.6, 5.6), g = c.tra(0, 6); metti(s, crea(sec, (t) => { fa += (f * (1 + d + 0.002 * Math.sin(v * 2 * Math.PI * t + g))) / SR; fa -= Math.floor(fa); return fa * 2 - 1; }), 0, 0.25); }
  return inviluppo(filtro(filtro(s, 'basso', Math.min(f * luce, 5200), 0.7), 'alto', f * 0.7, 0.6), [[0, 0], [0.5, 1], [sec - 0.9, 0.9], [sec, 0]]);
}

/** coda di riverbero dentro il suono, per quelli che devono sembrare grandi */
export function coda(s: Suono, piuSec: number, quanto: number, scuro = 0.35): Suono {
  const u = vuoto(s.length / SR + piuSec); const g = (d: number) => 10 ** ((-3 * d) / (Math.max(0.2, piuSec) * SR));
  for (const d of [1187, 1361, 1523, 1709, 1931, 2203]) {
    const l = new Float32Array(d); let k = 0, lp = 0; const gg = g(d);
    for (let i = 0; i < u.length; i++) { const y = l[k]; lp += (1 - scuro) * (y - lp); l[k] = (i < s.length ? s[i] : 0) + lp * gg; k = (k + 1) % d; u[i] += y * 0.18; }
  }
  for (const d of [389, 131]) { const l = new Float32Array(d); let k = 0; for (let i = 0; i < u.length; i++) { const y = l[k], x = u[i] + y * -0.6; l[k] = x; u[i] = y + x * 0.6; k = (k + 1) % d; } }
  for (let i = 0; i < u.length; i++) u[i] = u[i] * quanto + (i < s.length ? s[i] : 0);
  return u;
}
export const satura = (s: Suono, k: number): Suono => { const n = Math.tanh(k); for (let i = 0; i < s.length; i++) s[i] = Math.tanh(s[i] * k) / n; return s; };
export const picco = (s: Suono): number => { let m = 0; for (let i = 0; i < s.length; i++) { const a = Math.abs(s[i]); if (a > m) m = a; } return m; };
/** toglie la corrente continua, porta il picco al valore chiesto e chiude i bordi: nessuno schiocco */
export function rifinisci(s: Suono, cima: number, anelloSec = 0): Suono {
  filtro(s, 'alto', 28, 0.7);
  if (!anelloSec) { const soglia = picco(s) * 0.0012; let n = s.length; while (n > 2000 && Math.abs(s[n - 1]) < soglia) n--; if (n < s.length) s = s.slice(0, n); } // niente silenzio in memoria
  if (anelloSec) { const n = Math.round(anelloSec * SR), l = s.length - n, r = new Float32Array(l); r.set(s.subarray(0, l)); for (let i = 0; i < n; i++) { const u = i / n; r[i] = s[i] * Math.sqrt(u) + s[l + i] * Math.sqrt(1 - u); } s = r; }
  else { const a = 24, b = Math.min(s.length >> 2, 900); for (let i = 0; i < a; i++) s[i] *= i / a; for (let i = 0; i < b; i++) s[s.length - 1 - i] *= i / b; }
  const p = picco(s) || 1; for (let i = 0; i < s.length; i++) s[i] *= cima / p;
  return s;
}
