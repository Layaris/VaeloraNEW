// Caratteri e fogli di stile delle pagine ferme (pagina principale, guida, pagina che non c'è).
import { readdirSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
const PUBBLICA = fileURLToPath(new URL('../../apps/client/public/sito/', import.meta.url));
const carattere = (n) => { const f = readdirSync(PUBBLICA).find((x) => x.startsWith(n) && x.endsWith('.woff2')); if (!f) throw new Error('manca il carattere ' + n); return '/sito/' + f; };
export const caratteri = () => { const [a, b, c] = [carattere('della-respira'), carattere('alegreya-sans-500'), carattere('alegreya-sans-700')], f = (n, w, u) => `@font-face{font-family:'${n}';font-weight:${w};font-display:swap;src:url(${u}) format('woff2')}`; return { precarica: [a, b], css: f('Della Respira', 400, a) + f('Alegreya Sans', '400 600', b) + f('Alegreya Sans', '700 900', c) }; };
export const stringi = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '').replace(/\s*([{}>;])\s*/g, '$1').replace(/;}/g, '}');

/** Il foglio della pagina principale resta nella pagina anche mentre si gioca: una classe comune come .fine o .testa cambiava i pezzi del gioco con lo stesso nome (28/12: due fasce scure sopra mappa e ritratto).
 *  Ogni regola che comincia da una classe vale quindi solo dentro alla facciata; `:where` non le dà più forza di prima. */
export function recinta(css) {
  const pulito = css.replace(/\/\*[\s\S]*?\*\//g, ''); let fuori = '', i = 0; const uno = (s) => (/^\s*\.[\w-]+/.test(s) && !/#casa|#sfondo|\.soglia/.test(s) ? s.replace(/^(\s*\.[\w-]+)/, '$1:where(#casa *,#sfondo *,.soglia *)') : s);
  /** le virgole dentro alle parentesi non dividono */ const dividi = (s) => { const v = ['']; let dentro = 0; for (const c of s) { if (c === '(' || c === '[') dentro++; if (c === ')' || c === ']') dentro--; if (c === ',' && !dentro) v.push(''); else v[v.length - 1] += c; } return v; };
  const blocco = (fine) => { for (;;) { const a = pulito.indexOf('{', i), z = pulito.indexOf('}', i); if (a < 0 || (fine && z >= 0 && z < a)) { const q = fine ? z + 1 : pulito.length; fuori += pulito.slice(i, q); i = q; return; } const capo = pulito.slice(i, a); i = a + 1;
    if (/^\s*@(media|supports)/.test(capo)) { fuori += capo + '{'; blocco(true); } else if (/^\s*@/.test(capo)) { let n = 1, k = i; while (n) { if (pulito[k] === '{') n++; if (pulito[k] === '}') n--; k++; } fuori += capo + '{' + pulito.slice(i, k); i = k; } else { fuori += dividi(capo).map(uno).join(',') + '{' + pulito.slice(i, z + 1); i = z + 1; } } };
  blocco(false); return fuori;
}
