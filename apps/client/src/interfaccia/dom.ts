// Piccoli aiuti per il DOM. I testi passano sempre da textContent: i nomi e la chat arrivano da altri giocatori.
import testi from '../../../../content/testi/it.json' with { type: 'json' };
import { copiata } from './immagini.ts';
import { tela, type Tela } from './pennello.ts';

type Figlio = Node | string | null | undefined | false;
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, classe = '', ...figli: Figlio[]): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag); if (classe) n.className = classe;
  for (const f of figli) if (f) n.append(f);
  return n;
}
const scritti = new WeakMap<Node, string>();
/** Cambia il testo solo se è diverso: niente lavoro inutile al browser. */
export function scrivi(n: HTMLElement, s: string) { if (scritti.get(n) !== s) { scritti.set(n, s); n.textContent = s; } }
export function classe(n: HTMLElement, c: string, si: boolean) { if (n.classList.contains(c) !== si) n.classList.toggle(c, si); }
const variabili = new WeakMap<HTMLElement, Record<string, string>>();
export function variabile(n: HTMLElement, k: string, v: string) { let m = variabili.get(n); if (!m) variabili.set(n, (m = {})); if (m[k] !== v) { m[k] = v; n.style.setProperty(k, v); } }
/** Le icone sono tele in memoria: per mostrarle più volte si copiano. */
export function copia(c: Tela, cls = 'ic'): Tela { const [q, x] = tela(c.width, c.height); x.drawImage(c, 0, 0); q.className = cls; copiata(c, q); return q; }

type Ramo = { [k: string]: string | Ramo };
const T: Record<string, string> = {}; const stendi = (r: Ramo, su: string) => { for (const [k, v] of Object.entries(r)) if (typeof v === 'string') T[su + k] = v; else stendi(v, su + k + '.'); }; stendi(testi, '');
export const haTesto = (k: string) => Object.hasOwn(T, k);
/** Testo dal file di lingua, con {valori}. Una chiave mancante si vede subito: torna la chiave. */
export function t(k: string, v?: Record<string, string | number>): string {
  const s = T[k] ?? k; return v ? s.replace(/\{(\w+)\}/g, (_, n) => String(v[n] ?? '')) : s;
}
const NF = new Intl.NumberFormat('it-IT', { useGrouping: 'always' } as unknown as Intl.NumberFormatOptions);
export const num = (n: number) => NF.format(Math.round(n));
export const perc = (n: number, d = 0) => (n * 100).toFixed(d).replace('.', ',').replace(/,0+$/, '') + '%';
export function bottone(scritta: string, f: () => void, cls = '') { const b = el('button', 'bt ' + cls, scritta); b.addEventListener('click', f); return b; }
