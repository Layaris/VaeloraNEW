// Un'abilità si sposta trascinandola: dalla finestra Abilità alla barra, da una casella all'altra della barra in basso, fuori dalla barra per toglierla (Daniele, 30/12). Il server decide e scambia le due caselle.
import type { Contesto } from './contesto.ts';
import { copia, el } from './dom.ts';
import { iconaAbilita } from './icone-abilita.ts';

const SOGLIA = 7; // pixel prima che un tocco diventi trascinamento
/** segue il puntatore finché si lascia. `partito` una volta sola quando comincia davvero; `fine` dice la casella sotto, null se è fuori dalla barra, e se si era mosso */
export function trascinaAbilita(cx: Contesto, e: PointerEvent, id: string | null, o: { partito?(): void; fine(casella: number | null, mosso: boolean, annullato: boolean): void }) {
  const x0 = e.clientX, y0 = e.clientY, lato = 58 * cx.u; let ombra: HTMLElement | null = null;
  const muovi = (k: PointerEvent) => {
    if (!ombra) { if (!id || Math.hypot(k.clientX - x0, k.clientY - y0) < SOGLIA) return; ombra = el('div', 'pezzo ombra', copia(iconaAbilita(id))); ombra.style.width = ombra.style.height = lato + 'px'; cx.radice.append(ombra); o.partito?.(); }
    const b = cx.radice.getBoundingClientRect(); ombra.style.transform = `translate(${k.clientX - b.x - lato / 2}px,${k.clientY - b.y - lato / 2}px)`;
  };
  const fine = (k: PointerEvent) => {
    window.removeEventListener('pointermove', muovi); window.removeEventListener('pointerup', fine); window.removeEventListener('pointercancel', fine);
    if (k.type === 'pointerup') muovi(k); /* un gesto svelto può finire prima che arrivi un movimento */ const mosso = !!ombra; ombra?.remove(); const c = mosso ? document.elementFromPoint(k.clientX, k.clientY)?.closest<HTMLElement>('[data-barra]') : null; o.fine(c ? +c.dataset.barra! : null, mosso, k.type !== 'pointerup');
  };
  window.addEventListener('pointermove', muovi); window.addEventListener('pointerup', fine); window.addEventListener('pointercancel', fine);
}
