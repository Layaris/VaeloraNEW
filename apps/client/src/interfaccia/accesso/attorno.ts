// La pagina dei personaggi quando c'è il fuoco in 3D: l'elenco vero (tastiera e lettore di schermo) sta di lato o sotto, la scena accanto, e in basso chi è scelto con il pulsante per entrare.
import type { Fattezze } from '@vaelora/protocol';
import { bottone, el, t } from '../dom.ts';

/** quello che la scena sa fare; la fa gioco/al-fuoco.ts, qui non si conosce three */
export interface Scena {
  mostra(chi: { nome: string; classe: string; corpo: 'm' | 'f'; regno: 'solenne' | 'umbrar'; fattezze?: Fattezze; aspetto?: { arma?: string; armatura?: string; piuArma: number; piuArmatura: number; tinta?: string }; coperto?: boolean }[], liberi: number): Promise<void>;
  scegli(i: number | null, vicino?: boolean): void; quadro(r: { x: number; y: number; w: number; h: number }): void; tocca(x: number, y: number): { chi: number } | { posto: number } | null; pausa(si: boolean): void; libera(tieni?: { classe: string; corpo: string }): void;
}
export interface Punto { x: number; y: number; si: boolean }
export type CreaScena = (segna: (teste: Punto[], ceppi: Punto[]) => void, lento: () => void) => Promise<Scena | null>;
/** uno dell'elenco: la sua riga e quello che si legge quando è scelto */
export interface Voce { nome: string; riga: HTMLElement; /** livello e classe, Via, Fama, luogo */ righe: string[]; /** null = adesso non ci si entra */ entra: (() => void) | null }

/** I nomi sopra le teste, chi è scelto, il pulsante. Restituisce il nodo da mettere accanto all'elenco. */
export function creaAttorno(voci: Voce[], opz: { primo: number; /** creare un personaggio, se c'è posto */ crea: (() => void) | null; scena: () => Scena | null }) {
  let scelto = -1, vicino = false, premuto: { x: number; y: number } | null = null;
  const nomi = voci.map((v) => el('span', 'nome-f', v.nome)), piu = el('button', 'posto-f', el('i', '', '+')), nome = el('b', 'nome-s'), righe = el('p', 'righe-s'), tutti = bottone(t('accesso.fuoco.tutti'), () => scegli(scelto, false), 'piccolo tutti-f'), attesa = el('p', 'attesa-f', t('accesso.fuoco.accende'));
  const entra = bottone(t('accesso.entra'), () => voci[scelto]?.entra?.(), 'forte grande entra-f'), vuoto = !voci.length, scheda = el('div', 'scheda-f', ...(vuoto ? [el('p', 'righe-s', t('accesso.fuoco.primo')), ...(opz.crea ? [bottone(t('accesso.nuovo'), opz.crea, 'forte grande entra-f')] : [])] : [el('div', 'chi-s', nome, righe), entra]));
  scheda.setAttribute('aria-live', 'polite'); piu.setAttribute('aria-hidden', 'true'); piu.tabIndex = -1; piu.hidden = true; tutti.hidden = true; for (const n of nomi) n.setAttribute('aria-hidden', 'true'); if (opz.crea) piu.addEventListener('click', opz.crea);
  const vetro = el('div', 'vetro-f'), nodo = el('div', 'palco-f', vetro, ...nomi, piu, attesa, tutti, scheda);
  function scegli(i: number, daVicino = true) {
    if (!voci[i]) return; scelto = i; vicino = daVicino; const v = voci[i]!; voci.forEach((q, k) => { q.riga.classList.toggle('si', k === i); if (q.riga instanceof HTMLButtonElement) q.riga.setAttribute('aria-pressed', String(k === i)); nomi[k]!.classList.toggle('si', k === i); });
    nome.textContent = v.nome; righe.replaceChildren(...[v.righe.slice(0, 2), v.righe.slice(2)].map((q) => q.filter(Boolean)).filter((q) => q.length).flatMap((q) => [el('span', 'due-s', ...q.flatMap((s, k) => (k ? [' ', el('span', '', s)] : [el('span', '', s)]))), ' '])); entra.disabled = !v.entra; entra.setAttribute('aria-label', `${t('accesso.entra')}: ${v.nome}`); tutti.hidden = !vicino || !nodo.classList.contains('acceso'); v.riga.scrollIntoView?.({ block: 'nearest' }); opz.scena()?.scegli(i, daVicino); nodo.classList.toggle('vicino', vicino);
  }
  voci.forEach((v, i) => { if (v.riga instanceof HTMLButtonElement) v.riga.addEventListener('click', (e) => { if (e.detail === 0 && i === scelto && vicino) entra.focus(); else scegli(i); }); }); // Invio due volte: la prima sceglie, la seconda porta sul pulsante
  const dove = (e: PointerEvent) => opz.scena()?.tocca(e.clientX, e.clientY) ?? null;
  vetro.addEventListener('pointerdown', (e) => { premuto = { x: e.clientX, y: e.clientY }; });
  vetro.addEventListener('pointerup', (e) => { const da = premuto; premuto = null; if (!da || Math.hypot(e.clientX - da.x, e.clientY - da.y) > 14) return; const q = dove(e); if (!q) { if (vicino) scegli(scelto, false); } else if ('posto' in q) opz.crea?.(); else if (voci[q.chi]!.riga instanceof HTMLButtonElement) scegli(q.chi); else voci[q.chi]!.riga.querySelector('button')?.focus(); });
  let sopra = -1; vetro.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; const q = dove(e), k = q && 'chi' in q ? q.chi : -1; vetro.style.cursor = q ? 'pointer' : ''; if (k !== sopra) { nomi[sopra]?.classList.remove('sopra'); nomi[k]?.classList.add('sopra'); sopra = k; } });
  const tasti = (e: KeyboardEvent) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement) return; const n = voci.length, passo = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (passo && n) { let k = scelto; for (let q = 0; q < n; q++) { k = (k + passo + n) % n; if (voci[k]!.riga instanceof HTMLButtonElement && !(voci[k]!.riga as HTMLButtonElement).disabled) break; } scegli(k); (voci[k]!.riga as HTMLElement).focus?.({ preventScroll: true }); e.preventDefault(); }
    else if (e.key === 'Escape' && vicino) { scegli(scelto, false); e.preventDefault(); } else if (e.key === 'Enter' && document.activeElement === document.body) { if (vuoto) opz.crea?.(); else if (!entra.disabled) entra.click(); e.preventDefault(); }
  };
  addEventListener('keydown', tasti);
  /** la parte dello schermo in cui si vede la scena: il palco, meno la scheda in basso */
  const misura = () => { const a = nodo.getBoundingClientRect(), b = scheda.getBoundingClientRect(); if (a.width > 40) opz.scena()?.quadro({ x: a.left, y: a.top, w: a.width, h: Math.max(120, b.top - a.top) }); };
  const guarda = typeof ResizeObserver === 'function' ? new ResizeObserver(misura) : null; guarda?.observe(nodo); guarda?.observe(scheda); addEventListener('resize', misura);
  const metti = (n: HTMLElement, p: Punto | undefined, a: DOMRect, /** i nomi già messi: x al centro, y in basso, mezza larghezza, altezza */ gia: { x: number; y: number; m: number; h: number }[] = []) => {
    const si = !!p?.si && p.x > a.left + 8 && p.x < a.right; if (!si) { n.style.display = 'none'; return; } n.style.display = ''; const m = n.offsetWidth / 2, h = n.offsetHeight, x = Math.min(a.width - m, Math.max(m, p.x - a.left)); let y = Math.max(26, p.y - a.top);
    for (const q of [...gia].sort((u, v) => v.y - u.y)) if (Math.abs(q.x - x) < q.m + m + 6 && y > q.y - q.h - 2 && y - h < q.y + 2) y = Math.max(26, q.y - q.h - 2); // due nomi vicini si mettono uno sopra l'altro
    gia.push({ x, y, m, h }); n.style.transform = `translate(-50%,-100%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  };
  let riquadro: DOMRect | null = null, eta = 0;
  return {
    nodo, scegli, misura,
    /** la scena è pronta: si leva il velo */ acceso() { nodo.classList.add('acceso'); attesa.remove(); if (opz.crea) piu.hidden = false; misura(); if (voci[scelto]) opz.scena()?.scegli(scelto, vicino); tutti.hidden = !vicino; },
    /** a ogni fotogramma */ segna(teste: Punto[], ceppi: Punto[]) { if (!riquadro || ++eta % 20 === 0) riquadro = nodo.getBoundingClientRect(); const gia: Parameters<typeof metti>[3] = []; /* dal più basso: chi sta in piedi sale sopra i seduti */ [...nomi.keys()].sort((i, j) => (teste[j]?.y ?? 0) - (teste[i]?.y ?? 0)).forEach((i) => metti(nomi[i]!, teste[i], riquadro!, gia)); if (!piu.hidden) metti(piu, ceppi[0], riquadro); },
    via() { removeEventListener('keydown', tasti); removeEventListener('resize', misura); guarda?.disconnect(); },
  };
}
export type Attorno = ReturnType<typeof creaAttorno>;
