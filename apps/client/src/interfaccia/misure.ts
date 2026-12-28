// Le misure dei fogli di stile. Nel CSS si scrive in "u" (l'unità della bozza, IN12); qui diventano pixel veri.
// I caratteri hanno due regole in più: non scendono mai sotto `--minimo` (12 pixel: sotto non si leggono, docs/17.5) e seguono `--testo`, la grandezza scelta nelle Impostazioni.
// Chi è rimpicciolito con `scale` scrive il suo `--minimo` nel foglio, così il conto torna sullo schermo.
const NUMERO = '(-?\\d*\\.?\\d+)', CARATTERE = new RegExp(`(font-size:\\s*|font:[^;{}]*?\\s)${NUMERO}u\\b`, 'g'), MISURA = new RegExp(`${NUMERO}u\\b`, 'g');
export const misure = (css: string) => css.replace(CARATTERE, '$1max(var(--minimo,12px),calc($2*var(--u)*var(--testo,1)))').replace(MISURA, 'calc($1*var(--u))');
/** Le finestre fitte: chi mette `--leggi:19` su un pezzo di pagina alza lì a 19 unità tutti i caratteri più piccoli, chi non lo mette vede le misure di prima. Va passato prima di `misure` */
export const leggibili = (css: string) => css.replace(CARATTERE, '$1max(var(--minimo,12px),calc(max($2,var(--leggi,0))*var(--u)*var(--testo,1)))');
/** mette un foglio nella pagina, una volta sola */
export function metti(id: string, css: string) { if (document.getElementById(id)) return; const s = document.createElement('style'); s.id = id; s.textContent = misure(css); document.head.append(s); }
