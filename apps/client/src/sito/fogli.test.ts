// I fogli di stile della facciata restano nella pagina mentre si gioca: non devono toccare nessun pezzo del gioco, nemmeno per un nome uguale.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
// @ts-expect-error strumento senza tipi
import { recinta } from '../../../../tools/sito/stile.mjs';
const qui = (f: string) => readFileSync(fileURLToPath(new URL(f, import.meta.url)), 'utf8');
const giu = (d: string): string[] => readdirSync(fileURLToPath(new URL(d, import.meta.url)), { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? giu(d + x.name + '/') : /\.(css|ts)$/.test(x.name) && !/\.test\.ts$/.test(x.name) ? [d + x.name] : []));
const teste = (css: string) => [...css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@keyframes[^{]+\{(?:[^{}]*\{[^{}]*\})*\s*\}/g, '').matchAll(/([^{}]+)\{/g)].map((m) => m[1]!.trim()).filter((s) => !s.startsWith('@') && s);
const divise = (s: string) => { const v = ['']; let n = 0; for (const c of s) { if (c === '(') n++; if (c === ')') n--; if (c === ',' && !n) v.push(''); else v[v.length - 1] += c; } return v.map((x) => x.trim()); };
it('ogni regola vale solo dentro alla facciata', () => {
  const liberi = divise(teste(recinta(qui('./casa.css'))).join(',')).filter((s) => !/^(:root|html|#casa|#sfondo)|:where\(#casa \*|#casa|\.soglia/.test(s)); expect(liberi).toEqual([]);
  const soglia = divise(teste(qui('./soglia.css')).join(',')).filter((s) => !/^\.soglia|^#sfondo|^html\.dal-sito|^\.[\w-]+-s\b/.test(s)); expect(soglia).toEqual([]);
});
it('le sue misure non hanno il nome di quelle del gioco', () => {
  const nomi = (css: string) => new Set([...css.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]!)), radice = nomi(qui('./casa.css').match(/:root\{[^}]*\}/)![0]), gioco = giu('../interfaccia/').map(qui).join('\n'); expect([...radice].filter((n) => new RegExp(n + '\\b(?!-)').test(gioco))).toEqual([]);
});
