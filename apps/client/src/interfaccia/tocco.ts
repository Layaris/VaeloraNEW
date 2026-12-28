// Telefono: levetta che nasce sotto il pollice, resto dello schermo per la camera, schivata e salto. Attacco e abilità sono quelli della barra, disposti ad arco dal CSS.
import type { Contesto } from './contesto.ts';
import { classe, copia, el, t } from './dom.ts';
import { iconaAbilita } from './icone-abilita.ts';

/** tocco lungo su un giocatore: millisecondi e pixel di tolleranza */ const LUNGO = 450, TREMA = 12;
const CORSA = 46, MORTA = 0.14; // unità di escursione della levetta; zona morta
export function creaTocco(cx: Contesto, hud: HTMLElement) {
  const zona = el('div', 'zona-camera'), pomo = el('i', 'pomo'), base = el('div', 'levetta', pomo), schiva = el('button', 'casella tasto-schiva', el('div', 'arte', copia(iconaAbilita('schivata'))), el('div', 'bordo')), salta = el('button', 'tondo tasto-salta', el('i')); schiva.title = t('tasto.schiva'); salta.title = t('tasto.salta');
  hud.prepend(zona, base); hud.append(schiva, salta); schiva.addEventListener('pointerdown', (e) => { e.preventDefault(); cx.azione({ a: 'schiva' }); }); salta.addEventListener('pointerdown', (e) => { e.preventDefault(); cx.azione({ a: 'salta' }); });
  let dito = -1, x0 = 0, y0 = 0; const camera = new Map<number, [number, number]>(); let lungo = 0, lx = 0, ly = 0, di = -1; const lascia = () => { clearTimeout(lungo); di = -1; };
  const ferma = () => { dito = -1; pomo.style.transform = ''; base.style.left = base.style.top = ''; classe(base, 'viva', false); cx.azione({ a: 'muovi', x: 0, y: 0 }); };
  zona.addEventListener('pointerdown', (e) => {
    e.preventDefault(); zona.setPointerCapture(e.pointerId); const b = zona.getBoundingClientRect(), x = e.clientX - b.x, y = e.clientY - b.y, lato = cx.imp.unaMano || (cx.imp.mancino ? x > b.width * 0.55 : x < b.width * 0.45);
    if (dito < 0 && lato && y > b.height * 0.3) { dito = e.pointerId; x0 = e.clientX; y0 = e.clientY; base.style.left = x + 'px'; base.style.top = y + 'px'; classe(base, 'viva', true); } else camera.set(e.pointerId, [e.clientX, e.clientY]);
    // un dito solo, fermo su un giocatore: il suo menu. Vale anche dalla parte della levetta, che finché non si muove non fa niente
    lascia(); if (camera.size + +(dito >= 0) === 1) { di = e.pointerId; lx = e.clientX; ly = e.clientY; lungo = window.setTimeout(() => { di = -1; const p = cx.giocatoreSotto(lx, ly); if (!p) return; if (dito >= 0) ferma(); camera.clear(); if (cx.imp.vibra) navigator.vibrate?.(12); cx.menu(p, lx, ly); }, LUNGO); }
  });
  zona.addEventListener('pointermove', (e) => {
    if (e.pointerId === di && Math.hypot(e.clientX - lx, e.clientY - ly) > TREMA) lascia();
    if (e.pointerId === dito) { const r = CORSA * cx.u; let x = (e.clientX - x0) / r, y = (e.clientY - y0) / r; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } pomo.style.transform = `translate(${x * r}px,${y * r}px)`; cx.azione(l < MORTA ? { a: 'muovi', x: 0, y: 0 } : { a: 'muovi', x, y: -y }); return; }
    const p = camera.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1];
    if (camera.size === 2) { const q = [...camera].find(([k]) => k !== e.pointerId)![1], prima = Math.hypot(p[0] - q[0], p[1] - q[1]); cx.azione({ a: 'zoom', d: (prima - Math.hypot(e.clientX - q[0], e.clientY - q[1])) * 0.02 }); } else cx.azione({ a: 'camera', dx, dy });
    camera.set(e.pointerId, [e.clientX, e.clientY]);
  });
  const su = (e: PointerEvent) => { if (e.pointerId === dito) ferma(); if (e.pointerId === di) lascia(); camera.delete(e.pointerId); }; for (const k of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) zona.addEventListener(k, su);
  // se sullo schermo non c'è più nessun dito la levetta torna al centro, anche quando il telefono si è mangiato il suo "dito alzato": altrimenti l'eroe corre da solo e non lo si riprende più
  for (const k of ['touchend', 'touchcancel'] as const) window.addEventListener(k, (e) => { if (!e.touches.length) { if (dito >= 0) ferma(); lascia(); camera.clear(); } }, { capture: true, passive: true });
  return { ferma() { if (dito >= 0) ferma(); lascia(); camera.clear(); } };
}
