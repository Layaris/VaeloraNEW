// Le due squadre delle Tre Torri come si riconoscono: un colore e una forma, sempre insieme. Azzurro e arancio si distinguono anche da chi confonde rosso e verde; triangolo e quadrato da chiunque.
// Lo usano il campo (segni sotto i piedi, stendardi) e l'interfaccia (nomi, minimappa, riquadro).
import type { Squadra } from '@vaelora/protocol';

export const COLORE_SQUADRA = ['#5cbcff', '#ff9a3c'] as const, SCURO_SQUADRA = ['#0d3a66', '#6b2c04'] as const, /** torre di nessuno */ LIBERA = '#d9d2c0';
let mia: Squadra | null = null;
/** la mia squadra: la dice il server appena si entra nel campo; fuori non c'è */ export const miaSquadra = () => mia;
export const diventaMia = (s: Squadra | null) => { mia = s; };
let conFiaccola: readonly number[] = [];
/** chi porta una fiaccola adesso: il suo nome si vede sempre, con una piccola fiamma accanto */ export const haFiaccola = (id: number) => conFiaccola.includes(id);
export const conLaFiaccola = () => conFiaccola;
export const portano = (chi: readonly number[]) => { conFiaccola = chi; };
/** è dell'altra squadra? null = non siamo nel campo, valgono le regole di sempre */
export const avversario = (e: { squadra?: Squadra }): boolean | null => (e.squadra === undefined || mia === null ? null : e.squadra !== mia);

/** la forma della squadra, con il centro in (x, y) e raggio r; null = un rombo, di nessuno */
export function formaSquadra(c: Pick<CanvasRenderingContext2D, 'beginPath' | 'moveTo' | 'lineTo' | 'closePath'>, s: Squadra | null, x: number, y: number, r: number) {
  const p = s === 0 ? [[0, -1.12], [1.06, 0.76], [-1.06, 0.76]] : s === 1 ? [[-0.86, -0.86], [0.86, -0.86], [0.86, 0.86], [-0.86, 0.86]] : [[0, -1.1], [0.8, 0], [0, 1.1], [-0.8, 0]];
  c.beginPath(); p.forEach(([a, b], i) => (i ? c.lineTo(x + a! * r, y + b! * r) : c.moveTo(x + a! * r, y + b! * r))); c.closePath();
}
/** piena, con il bordo scuro: si legge su ogni fondo */
export function segnoSquadra(c: CanvasRenderingContext2D, s: Squadra | null, x: number, y: number, r: number, bordo = '#0c0a08') { formaSquadra(c, s, x, y, r); c.lineJoin = 'round'; c.lineWidth = Math.max(2, r * 0.42); c.strokeStyle = bordo; c.stroke(); c.fillStyle = s === null ? LIBERA : COLORE_SQUADRA[s]; c.fill(); }
/** una fiamma piccola, alta r*2,4, con il centro in (x, y): bordo scuro, arancio fuori e giallo dentro */
export function segnoFiamma(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  const lingua = (k: number, giu: number) => { const a = (u: number) => x + u * r * k, b = (v: number) => y + giu * r + v * r * k; c.beginPath(); c.moveTo(a(0.12), b(-1.3)); c.bezierCurveTo(a(0.2), b(-0.6), a(0.92), b(-0.25), a(0.8), b(0.45)); c.bezierCurveTo(a(0.72), b(1), a(0.3), b(1.12), a(0), b(1.12)); c.bezierCurveTo(a(-0.4), b(1.12), a(-0.8), b(0.9), a(-0.8), b(0.35)); c.bezierCurveTo(a(-0.8), b(-0.05), a(-0.5), b(-0.2), a(-0.42), b(-0.62)); c.bezierCurveTo(a(-0.2), b(-0.45), a(-0.12), b(-0.3), a(-0.08), b(-0.12)); c.bezierCurveTo(a(0.12), b(-0.4), a(0.2), b(-0.8), a(0.12), b(-1.3)); c.closePath(); };
  c.lineJoin = 'round'; lingua(1, 0); c.lineWidth = Math.max(2.4, r * 0.5); c.strokeStyle = '#1a0a02'; c.stroke(); c.fillStyle = '#ff8a1e'; c.fill(); lingua(0.56, 0.42); c.fillStyle = '#ffe98a'; c.fill();
}
