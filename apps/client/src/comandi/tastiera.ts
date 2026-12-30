// Tastiera, mouse e tocco sul mondo -> azioni uguali per tutti i dispositivi (docs/20.21).
import type { AzioneGioco } from '../contratti.ts';

export function collegaComandi(tela: HTMLElement, manda: (a: AzioneGioco) => void) {
  const giu = new Set<string>();
  const levetta = () => manda({ a: 'muovi', x: +(giu.has('KeyD') || giu.has('ArrowRight')) - +(giu.has('KeyA') || giu.has('ArrowLeft')), y: +(giu.has('KeyW') || giu.has('ArrowUp')) - +(giu.has('KeyS') || giu.has('ArrowDown')) });
  const scrive = (e: Event) => (e.target as HTMLElement)?.matches?.('input,textarea');
  addEventListener('keydown', (e) => {
    if (e.repeat || scrive(e) || e.ctrlKey || e.metaKey) return;
    giu.add(e.code); levetta();
    const c = e.code;
    if (/^Digit[1-6]$/.test(c)) manda({ a: 'abilita', casella: +c[5] - 1 });
    else if (c === 'Space') { e.preventDefault(); manda({ a: 'attacca', premuto: true }); }
    else if (c === 'KeyX') manda({ a: 'salta' });
    else if (c.startsWith('Shift')) manda({ a: 'schiva' });
    else if (c === 'KeyZ') manda({ a: 'interagisci' });
    else if (c === 'F3') manda({ a: 'pozione', tipo: 'vita' });
    else if (c === 'F4') manda({ a: 'pozione', tipo: 'mana' });
    else if (c === 'Tab') { e.preventDefault(); manda({ a: 'bersaglio' }); }
  });
  addEventListener('keyup', (e) => { giu.delete(e.code); levetta(); if (e.code === 'Space') manda({ a: 'attacca', premuto: false }); });
  addEventListener('blur', () => { giu.clear(); levetta(); manda({ a: 'attacca', premuto: false }); });
  tela.addEventListener('contextmenu', (e) => e.preventDefault());
  tela.addEventListener('wheel', (e) => { e.preventDefault(); manda({ a: 'zoom', d: Math.sign(e.deltaY) * 0.1 }); }, { passive: false });
  const dita = new Map<number, { x: number; y: number }>(); let pizzico = 0;
  tela.addEventListener('pointerdown', (e) => {
    tela.focus(); tela.setPointerCapture(e.pointerId); dita.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (e.pointerType === 'mouse' && e.button === 0) manda({ a: 'attacca', premuto: true });
  });
  tela.addEventListener('pointermove', (e) => {
    const p = dita.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (e.pointerType === 'mouse' && !(e.buttons & 6) && !(e.buttons & 1)) return;
    if (dita.size === 2) { const [a, b] = [...dita.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pizzico) manda({ a: 'zoom', d: (pizzico - d) * 0.004 }); pizzico = d; return; }
    manda({ a: 'camera', dx, dy });
  });
  const su = (e: PointerEvent) => { dita.delete(e.pointerId); pizzico = 0; if (e.pointerType === 'mouse' && e.button === 0) manda({ a: 'attacca', premuto: false }); };
  tela.addEventListener('pointerup', su); tela.addEventListener('pointercancel', su);
}
