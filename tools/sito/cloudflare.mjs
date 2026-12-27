// Da apps/server/wrangler.jsonc (il server da solo) alla configurazione del sito intero: gli stessi oggetti, più i file fermi del gioco. Scrive apps/server/wrangler.sito.json, che non va nel repository.
//   npm run costruisci && node tools/sito/cloudflare.mjs        poi, solo in locale:  npx wrangler dev -c apps/server/wrangler.sito.json
// Pubblicare è un'altra cosa: serve il sì di Daniele (docs/31-cloudflare.md).
import { readFileSync, writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
const S = fileURLToPath(new URL('../../apps/server/', import.meta.url)), togli = (t) => t.replace(/"(?:[^"\\]|\\.)*"|\/\/[^\n]*/g, (m) => (m[0] === '"' ? m : ''));
/** le sole strade che svegliano il server: tutto il resto sono file, gratis e senza limite. La strada nuda e quella con qualcosa dopo vanno scritte tutte e due: `/zona/*` da solo non prende `/zona`, e nessuno entrerebbe */ export const STRADE = ['/accesso/*', '/canali', '/canali/*', '/zona', '/zona/*'];
/** canali: per due o tre amici ne bastano due. Ogni canale in più è una zona che `/canali` va a svegliare */
export const configura = (testo, { canali = '2' } = {}) => { const c = JSON.parse(togli(testo)); return { ...c, name: 'vaelora', vars: { ...c.vars, CANALI: canali }, assets: { directory: '../client/dist', run_worker_first: STRADE, not_found_handling: '404-page', html_handling: 'auto-trailing-slash' } }; };
if (process.argv[1] === fileURLToPath(import.meta.url)) { writeFileSync(S + 'wrangler.sito.json', JSON.stringify(configura(readFileSync(S + 'wrangler.jsonc', 'utf8')), null, 2) + '\n'); console.log('scritto apps/server/wrangler.sito.json'); }
