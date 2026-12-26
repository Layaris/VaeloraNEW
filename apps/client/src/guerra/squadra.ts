// Le due squadre delle Tre Torri come si riconoscono: un colore e una forma, sempre insieme. Azzurro e arancio si distinguono anche da chi confonde rosso e verde; triangolo e quadrato da chiunque.
// Lo usano il campo (segni sotto i piedi, stendardi) e l'interfaccia (nomi, minimappa, riquadro).
import type { Squadra } from '@vaelora/protocol';

export const COLORE_SQUADRA = ['#5cbcff', '#ff9a3c'] as const, SCURO_SQUADRA = ['#0d3a66', '#6b2c04'] as const, /** torre di nessuno */ LIBERA = '#d9d2c0';
let mia: Squadra | null = null;
/** la mia squadra: la dice il server appena si entra nel campo; fuori non c'è */ export const miaSquadra = () => mia;
export const diventaMia = (s: Squadra | null) => { mia = s; };
/** è dell'altra squadra? null = non siamo nel campo, valgono le regole di sempre */
export const avversario = (e: { squadra?: Squadra }): boolean | null => (e.squadra === undefined || mia === null ? null : e.squadra !== mia);

/** la forma della squadra, con il centro in (x, y) e raggio r; null = un rombo, di nessuno */
export function formaSquadra(c: Pick<CanvasRenderingContext2D, 'beginPath' | 'moveTo' | 'lineTo' | 'closePath'>, s: Squadra | null, x: number, y: number, r: number) {
  const p = s === 0 ? [[0, -1.12], [1.06, 0.76], [-1.06, 0.76]] : s === 1 ? [[-0.86, -0.86], [0.86, -0.86], [0.86, 0.86], [-0.86, 0.86]] : [[0, -1.1], [0.8, 0], [0, 1.1], [-0.8, 0]];
  c.beginPath(); p.forEach(([a, b], i) => (i ? c.lineTo(x + a! * r, y + b! * r) : c.moveTo(x + a! * r, y + b! * r))); c.closePath();
}
/** piena, con il bordo scuro: si legge su ogni fondo */
export function segnoSquadra(c: CanvasRenderingContext2D, s: Squadra | null, x: number, y: number, r: number, bordo = '#0c0a08') { formaSquadra(c, s, x, y, r); c.lineJoin = 'round'; c.lineWidth = Math.max(2, r * 0.42); c.strokeStyle = bordo; c.stroke(); c.fillStyle = s === null ? LIBERA : COLORE_SQUADRA[s]; c.fill(); }
