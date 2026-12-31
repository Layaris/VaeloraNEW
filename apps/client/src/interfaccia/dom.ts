// Piccoli aiuti per il DOM. I testi passano sempre da textContent: i nomi e la chat arrivano da altri giocatori.
import testi from '../../../../content/testi/it.json' with { type: 'json' };
import inglese from '../../../../content/testi/en.json' with { type: 'json' };
import nomiInglesi from '../../../../content/testi/en-nomi.json' with { type: 'json' };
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

// ------------------------------------------------------------------ lingua
/** Italiano o inglese (docs/32). Si sceglie nelle Impostazioni e vale dalla pagina ricaricata; ?lingua=en per provarla. */
export type Lingua = 'it' | 'en';
const CHIAVE_LINGUA = 'vaelora.lingua';
export const LINGUA: Lingua = ((): Lingua => { try { const l = new URLSearchParams(location.search).get('lingua') ?? localStorage.getItem(CHIAVE_LINGUA); return l === 'en' ? 'en' : 'it'; } catch { return 'it'; } })();
export function cambiaLingua(l: Lingua) { try { localStorage.setItem(CHIAVE_LINGUA, l); } catch { /* memoria vietata: resta quella di adesso */ } const u = new URL(location.href); u.searchParams.delete('lingua'); location.replace(u); }
const INGLESE: Record<string, string> = nomiInglesi;
/** I nomi e le frasi che arrivano dai dati del gioco sono in italiano: qui diventano quelli della lingua scelta. */
export const tr = (s: string): string => (LINGUA === 'en' && Object.hasOwn(INGLESE, s) ? INGLESE[s] : s);
/** un numero con la virgola o il punto, secondo la lingua */
export const decimali = (n: number | string) => (LINGUA === 'en' ? String(n) : String(n).replace('.', ','));

type Ramo = { [k: string]: string | Ramo };
const T: Record<string, string> = {}; const stendi = (r: Ramo, su: string) => { for (const [k, v] of Object.entries(r)) if (typeof v === 'string') T[su + k] = v; else stendi(v, su + k + '.'); }; stendi(testi, ''); if (LINGUA === 'en') stendi(inglese, '');
export const haTesto = (k: string) => Object.hasOwn(T, k);
/** Testo dal file di lingua, con {valori}. Una chiave mancante si vede subito: torna la chiave. */
export function t(k: string, v?: Record<string, string | number>): string {
  const s = T[k] ?? k; return v ? s.replace(/\{(\w+)\}/g, (_, n) => String(v[n] ?? '')) : s;
}
const NF = new Intl.NumberFormat(LINGUA === 'en' ? 'en-GB' : 'it-IT', { useGrouping: 'always' } as unknown as Intl.NumberFormatOptions);
export const num = (n: number) => NF.format(Math.round(n));
/** Prima e dopo di un potenziamento: se tondi sarebbero uguali si scrivono con un decimale, altrimenti chi ha pagato legge «18 → 18» e pensa di non aver avuto niente. */
export const primaDopo = (a: number, b: number): [string, string] => { if (a === b || Math.round(a) !== Math.round(b)) return [num(a), num(b)]; const f = (n: number) => decimali(n.toFixed(1)); return f(a) === f(b) ? [decimali(a.toFixed(2)), decimali(b.toFixed(2))] : [f(a), f(b)]; };
export const perc = (n: number, d = 0) => decimali((n * 100).toFixed(d).replace(/\.0+$/, '')) + '%';
export function bottone(scritta: string, f: () => void, cls = '') { const b = el('button', 'bt ' + cls, scritta); b.addEventListener('click', f); return b; }
/** quanti pixel può tremare un dito che sta fermo: oltre, sta scorrendo */ const FERMO = 5;
/** Con il dito si tiene premuto per leggere la scheda. Appena il dito si muove non è più "tenere premuto": chi comincia a scorrere piano si trovava la scheda sotto il dito, e l'elenco non scorreva più. Torna se l'ultimo tocco era tenuto */
export function tieniPremuto(k: HTMLElement, ms: number, fai: () => void): () => boolean {
  let tenuto = false, orologio = 0, x = 0, y = 0; const basta = () => clearTimeout(orologio);
  k.addEventListener('pointerdown', (e) => { basta(); tenuto = false; x = e.clientX; y = e.clientY; orologio = window.setTimeout(() => { tenuto = true; fai(); }, ms); });
  k.addEventListener('pointermove', (e) => { if (Math.hypot(e.clientX - x, e.clientY - y) >= FERMO) basta(); }); for (const e of ['pointerup', 'pointercancel', 'pointerleave']) k.addEventListener(e, basta); return () => tenuto;
}
