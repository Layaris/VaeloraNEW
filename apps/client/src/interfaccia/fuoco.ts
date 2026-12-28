// LE FINESTRE DALLA TASTIERA (docs/17.5): Tab entra nella finestra aperta e gira tra le cose che si possono premere, le frecce vanno a quella più vicina in quella direzione, Invio e Spazio la premono, Esc chiude.
// Finché non si preme Tab con una finestra aperta non cambia niente; un clic del mouse rimette tutto com'era.
import type { Contesto } from './contesto.ts';
import { classe } from './dom.ts';

const PREMIBILI = 'button:not(:disabled),input:not(:disabled),select,a[href],[role=button],.pezzo:not(.ombra),.voce[data-vai],.legenda .voce';
/** chi sta davanti, dal più importante: la prima che si vede prende la tastiera */ const DAVANTI = ['.finestre>.domanda', '.menu-persona.si', '.scheda-volante.si.fissa', '.finestre>.finestra', '.f-scambio', '.invito.si', '.dado.si'];
export interface Posto { x: number; y: number; w: number; h: number }
/** la cosa più vicina andando in una direzione: conta la distanza in avanti, e il doppio quella di lato. -1 = da quella parte non c'è niente */
export function vicino(da: Posto, v: readonly Posto[], dx: number, dz: number): number {
  let meglio = -1, minimo = Infinity; const cx = da.x + da.w / 2, cy = da.y + da.h / 2;
  v.forEach((q, i) => {
    const ox = q.x + q.w / 2 - cx, oy = q.y + q.h / 2 - cy, avanti = ox * dx + oy * dz; if (avanti < 4) return; const /* di lato conta solo lo spazio vuoto tra i due */ lato = dx ? Math.max(0, Math.abs(oy) - (da.h + q.h) / 2) + Math.abs(oy) * 0.12 : Math.max(0, Math.abs(ox) - (da.w + q.w) / 2) + Math.abs(ox) * 0.12, d = avanti + lato * 2.6; if (d < minimo) { minimo = d; meglio = i; }
  }); return meglio;
}
const FRECCE: Record<string, [number, number]> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
export function creaFuoco(cx: Contesto) {
  let attivo = false, ultimo: Posto | null = null, dove: HTMLElement | null = null; /* non si guarda la trasparenza: una finestra che si sta aprendo c'è già */ const vede = (n: Element) => n.checkVisibility({ visibilityProperty: true });
  const spegni = () => { if (!attivo) return; attivo = false; ultimo = dove = null; classe(cx.radice, 'con-tasti', false); };
  const davanti = (): HTMLElement | null => { for (const s of DAVANTI) { const v = [...cx.radice.querySelectorAll<HTMLElement>(s)].filter(vede); if (v.length) return v.sort((a, b) => (+b.style.zIndex || 0) - (+a.style.zIndex || 0))[0]!; } return null; };
  const posto = (n: Element): Posto => { const r = n.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };
  const cose = (f: HTMLElement) => [...f.querySelectorAll<HTMLElement>(PREMIBILI)].filter((n) => vede(n) && n.getBoundingClientRect().width > 2 && !n.parentElement?.closest('.pezzo'));
  function vai(n: HTMLElement | undefined) { if (!n) return; if (n.tabIndex < 0) n.tabIndex = -1; if (!n.hasAttribute('tabindex') && !/^(BUTTON|INPUT|SELECT|A)$/.test(n.tagName)) n.tabIndex = -1; n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest', inline: 'nearest' }); dove = n; ultimo = posto(n); }
  /** quello che c'è adesso sotto la tastiera; se la finestra si è ridisegnata, la cosa allo stesso posto */
  function ora(f: HTMLElement, v: HTMLElement[]) { const a = document.activeElement as HTMLElement | null; if (a && f.contains(a) && v.includes(a)) return v.indexOf(a); if (!ultimo || (dove && !f.contains(dove) && dove.isConnected)) return -1; let k = -1, d = 60; v.forEach((n, i) => { const q = posto(n), m = Math.hypot(q.x - ultimo!.x, q.y - ultimo!.y); if (m < d) { d = m; k = i; } }); return k; }
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const f = davanti(); if (!f) return spegni(); const a = document.activeElement, scrive = a instanceof HTMLInputElement && a.type !== 'range';
    const mia = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (e.code === 'Tab') { mia(); if (!attivo) { attivo = true; classe(cx.radice, 'con-tasti', true); } const v = cose(f), k = ora(f, v); return vai(v[k < 0 ? (e.shiftKey ? v.length - 1 : 0) : (k + (e.shiftKey ? -1 : 1) + v.length) % v.length]); }
    if (!attivo || scrive) return; const v = cose(f), k = ora(f, v), q = FRECCE[e.code];
    if (q) { if (a instanceof HTMLInputElement && q[0]) return e.stopImmediatePropagation(); mia(); if (k < 0) return vai(v[0]); const n = vicino(posto(v[k]!), v.map(posto), q[0], q[1]); if (n >= 0) vai(v[n]); return; }
    if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') { mia(); if (e.repeat || k < 0) return; const n = v[k]!; ultimo = posto(n); if (n.classList.contains('pezzo') && !n.matches('button')) { const r = n.getBoundingClientRect(), prima = cx.radice.querySelector('.scheda-volante.si.fissa'); n.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 })); /* dove non c'è un menu dell'oggetto (scambio, forgia) vale il clic */ if (!cx.radice.querySelector('.scheda-volante.si.fissa') || prima) n.click(); } else n.click(); requestAnimationFrame(() => { const g = davanti(); if (attivo && g && !g.contains(document.activeElement)) { const w = cose(g), j = ora(g, w); vai(w[Math.max(0, j)]); } }); }
  }, true);
  addEventListener('pointerdown', spegni, true); return { get attivo() { return attivo; } };
}
