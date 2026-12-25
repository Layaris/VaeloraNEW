// Banco di montaggio dei suoni: legge le registrazioni CC0 (tools/suoni/fonti.json), le taglia, le intona e le impila con i pezzi calcolati.
import { execFileSync } from 'node:child_process'; import { existsSync, mkdirSync, readFileSync } from 'node:fs'; import { homedir } from 'node:os';
import { filtro, picco, SR, vuoto } from '../../apps/client/src/audio/sintesi.ts';
export const CARTELLA = process.env.VAELORA_SUONI ?? homedir() + '/.cache/vaelora-suoni', FONTI = JSON.parse(readFileSync(new URL('./fonti.json', import.meta.url)));
export const usate = new Set(); const letti = new Map();
export function fonte(id) {
  id = String(id); if (letti.has(id)) return letti.get(id); if (!FONTI[id]) throw new Error('registrazione non in elenco: ' + id); const f = `${CARTELLA}/${id}.ogg`;
  if (!existsSync(f)) { mkdirSync(CARTELLA, { recursive: true }); execFileSync('curl', ['-sfL', '-o', f, FONTI[id].file]); }
  const b = execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 29 }), s = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length & ~3))); letti.set(id, s); usate.add(id); return s;
}
/** cambia l'altezza (e la durata) come un nastro */
export function nastro(s, r) { if (r === 1) return s.slice(); const u = new Float32Array(Math.floor((s.length - 2) / r)); for (let i = 0; i < u.length; i++) { const x = i * r, k = Math.floor(x), f = x - k; u[i] = s[k] * (1 - f) + s[k + 1] * f; } return u; }
/** un pezzo di registrazione: secondi da-a, portato a picco 1. tono: altezza; alto/basso: tagli in Hz; su/giu: secondi di apertura e chiusura */
export function pz(id, da, a, { tono = 1, alto = 0, basso = 0, su = 0.004, giu = 0.03, vol = 1 } = {}) {
  const t = fonte(id); let s = nastro(t.slice(Math.max(0, Math.round(da * SR)), Math.min(t.length, Math.round(a * SR))), tono); if (alto) s = filtro(filtro(s, 'alto', alto), 'alto', alto); if (basso) s = filtro(filtro(s, 'basso', basso), 'basso', basso);
  const n = Math.max(1, su * SR), m = Math.max(1, giu * SR); for (let i = 0; i < n && i < s.length; i++) s[i] *= i / n; for (let i = 0; i < m && i < s.length; i++) s[s.length - 1 - i] *= i / m; const p = picco(s) || 1; for (let i = 0; i < s.length; i++) s[i] *= vol / p; return s;
}
/** impila: [pezzo, volume, secondo]… la durata viene da sola */
export function strati(...l) { const fine = Math.max(...l.map(([s, , t = 0]) => t + s.length / SR)), u = vuoto(fine + 0.01); for (const [s, v = 1, t = 0] of l) { const d = Math.round(t * SR); for (let i = 0; i < s.length && d + i < u.length; i++) u[d + i] += s[i] * v; } return u; }
/** dove sta il punto più forte, in secondi: serve per mettere d'accordo aria e contatto */
export function cima(s) { let m = 0, k = 0; const h = 160; for (let i = 0; i + h < s.length; i += h) { let e = 0; for (let j = 0; j < h; j++) e += s[i + j] ** 2; if (e > m) { m = e; k = i; } } return k / SR; }
/** forza media dei tratti che si sentono, per mettere tutti i suoni allo stesso livello */
export function forza(s) { const h = 640, v = []; for (let i = 0; i + h <= s.length; i += h) { let e = 0; for (let j = 0; j < h; j++) e += s[i + j] ** 2; v.push(e / h); } if (!v.length) return picco(s) * 0.5; v.sort((a, b) => b - a); const n = Math.max(1, Math.ceil(v.length * 0.3)); return Math.sqrt(v.slice(0, n).reduce((a, b) => a + b, 0) / n); }
/** toglie quello che viene prima del colpo vero: il suono parte insieme al contatto */
export function attacco(s, prima = 0.006) { const h = 64, e = []; for (let i = 0; i + h <= s.length; i += h) { let x = 0; for (let j = 0; j < h; j++) x += s[i + j] ** 2; e.push(x); } const m = Math.max(...e), k = e.findIndex((x) => x > m * 0.12), da = Math.max(0, k * h - Math.round(prima * SR)), r = s.slice(da); for (let i = 0; i < 48 && i < r.length; i++) r[i] *= i / 48; return r; }
