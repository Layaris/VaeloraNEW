import type { Entita, Mondo } from '../nucleo.ts';
import { vicini } from '../mondo/vicini.ts';

/** docs/07.6: un giorno dura 96 minuti, 60 di luce, 12 di tramonto, 18 di notte, 6 di alba. */
const GIORNO = 96 * 60, NOTTE_DA = 72 * 60, NOTTE_A = 90 * 60;
export const notte = (m: Mondo): boolean => { const t = m.ora % GIORNO; return t >= NOTTE_DA && t < NOTTE_A; };

export const dist = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
/** riporta un angolo tra -π e π */
export const angolo = (a: number): number => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
export function girati(e: Entita, dir: number, velocita: number, dt: number): void {
  const d = angolo(dir - e.dir), max = velocita * dt;
  e.dir = angolo(e.dir + Math.max(-max, Math.min(max, d)));
}
export const sicura = (m: Mondo, x: number, z: number, margine = 0): boolean => m.mappa.sicure.some((s) => Math.hypot(x - s.x, z - s.z) < s.raggio + margine);
/** è nel cerchio della sua prova, contro proprio quello lì: vale anche dentro una zona sicura */
export const inSfida = (e: Entita, con: Entita): boolean => { const p = e.sfida; return !!p && p.con === con.id && con.sfida?.con === e.id && dist(e, p) <= p.raggio && dist(con, p) <= p.raggio; };
/** un mostro non può stare qui: zona sicura, bordo o ostacolo */
export function vietato(m: Mondo, x: number, z: number): boolean {
  if (sicura(m, x, z, 2) || Math.max(Math.abs(x), Math.abs(z)) > m.mappa.lato / 2 - 12) return true;
  return vicini(m.mappa.ostacoli, x, z).some((o) => (o.f === 'cerchio' ? Math.hypot(x - o.x, z - o.z) < o.r + 1 : Math.hypot(x - o.x, z - o.z) < Math.hypot(o.mx, o.mz) + 1));
}
/** metri veri tra un punto e il bordo dell'ostacolo più vicino (negativi dentro un cerchio): conta la forma, non il cerchio che la racchiude */
export const aria = (m: Mondo, x: number, z: number): number => Math.min(Infinity, ...m.mappa.ostacoli.map((o) => {
  const dx = x - o.x, dz = z - o.z; if (o.f === 'cerchio') return Math.hypot(dx, dz) - o.r; const c = Math.cos(o.giro), s = Math.sin(o.giro);
  return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - o.mx), Math.max(0, Math.abs(dx * s + dz * c) - o.mz));
}));
/** un punto a caso libero dentro il cerchio (dopo 12 tentativi il centro) */
export function puntoLibero(m: Mondo, x: number, z: number, raggio: number, minimo = 0): { x: number; z: number } {
  for (let k = 0; k < 12; k++) {
    const a = m.caso.tra(-Math.PI, Math.PI), r = minimo + (raggio - minimo) * Math.sqrt(m.caso.numero()), px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r;
    if (!vietato(m, px, pz)) return { x: px, z: pz };
  }
  return { x, z };
}
