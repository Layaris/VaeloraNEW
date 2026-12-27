// Caratteri e fogli di stile delle pagine ferme (pagina principale, guida, pagina che non c'è).
import { readdirSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
const PUBBLICA = fileURLToPath(new URL('../../apps/client/public/sito/', import.meta.url));
const carattere = (n) => { const f = readdirSync(PUBBLICA).find((x) => x.startsWith(n) && x.endsWith('.woff2')); if (!f) throw new Error('manca il carattere ' + n); return '/sito/' + f; };
export const caratteri = () => { const [a, b, c] = [carattere('della-respira'), carattere('alegreya-sans-500'), carattere('alegreya-sans-700')], f = (n, w, u) => `@font-face{font-family:'${n}';font-weight:${w};font-display:swap;src:url(${u}) format('woff2')}`; return { precarica: [a, b], css: f('Della Respira', 400, a) + f('Alegreya Sans', '400 600', b) + f('Alegreya Sans', '700 900', c) }; };
export const stringi = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '').replace(/\s*([{}>;])\s*/g, '$1').replace(/;}/g, '}');
