// I TASTI DAVANTI ALL'EROE, sul telefono: quando la camera è vicina l'arco delle abilità copre gambe e piedi. I tasti che stanno proprio lì davanti diventano trasparenti, gli altri restano pieni.
// Non si sposta niente: il pollice li trova sempre allo stesso posto, e quello premuto torna pieno.
import type { VistaMondo } from '../contratti.ts';
import type { Contesto } from './contesto.ts';
import { classe } from './dom.ts';

/** secondi tra una misura e l'altra */ const OGNI = 0.2;
/** del corpo conta dalla vita in giù, largo un terzo dell'altezza */ const DA = 0.42, LARGO = 0.34;
/** quanta parte del tasto deve stare davanti al corpo */ const PARTE = 0.18;
export interface Rett { x: number; y: number; right: number; bottom: number }
/** la parte bassa del corpo sullo schermo, dai pixel di testa e piedi */
export const gambe = (testa: { x: number; y: number }, piedi: { x: number; y: number }): Rett => { const alto = piedi.y - testa.y, m = (alto * LARGO) / 2; return { x: piedi.x - m, right: piedi.x + m, y: testa.y + alto * DA, bottom: piedi.y + alto * 0.04 }; };
/** quanta parte di `a` sta sopra `b`, da 0 a 1 */
export const coperto = (a: Rett, b: Rett) => { const w = Math.min(a.right, b.right) - Math.max(a.x, b.x), h = Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y); return w > 0 && h > 0 ? (w * h) / ((a.right - a.x) * (a.bottom - a.y)) : 0; };
export function creaVelo(cx: Contesto) {
  let da = 0, tasti: HTMLElement[] = [];
  return { ogni(dt: number, v: VistaMondo) {
    if (!cx.tocco || (da += dt) < OGNI) return; da = 0; if (!tasti.length) { tasti = [...cx.radice.querySelectorAll<HTMLElement>('.azioni>*,.tasto-schiva,.tasto-salta')]; for (const n of tasti) n.classList.add('velato'); }
    const su = cx.imp.velo && !cx.aperta() ? v.sulloSchermo(cx.arch.io, 1.9) : null, testa = su && { ...su }, piedi = testa && v.sulloSchermo(cx.arch.io, 0), corpo = testa && piedi && piedi.y - testa.y > 40 ? gambe(testa, piedi) : null, b = cx.radice.getBoundingClientRect();
    for (const n of tasti) { const r = n.getBoundingClientRect(); classe(n, 'davanti', !!corpo && r.width > 0 && coperto({ x: r.x - b.x, right: r.right - b.x, y: r.y - b.y, bottom: r.bottom - b.y }, corpo) > PARTE); }
  } };
}
