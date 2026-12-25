// I dodici modelli dei mestieri nel motore vero: si caricano, hanno tutte le immagini, la misura giusta e i nodi promessi in docs/CONTRATTI.md. Uso: node apps/client/prove-b/modelli.prova.mjs [cartella per le immagini]
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const R = fileURLToPath(new URL('../../../', import.meta.url)), { chromium } = createRequire(R + 'tools/scatta.mjs')('playwright'), { createServer } = await import('vite'), foto = process.argv[2];
const server = await createServer({ root: R + 'apps/client', server: { port: 5193, strictPort: true, hmr: false, watch: null }, logLevel: 'error', cacheDir: '/tmp/vite-b13' }); await server.listen();
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); let male = 0, fatte = 0; const va = (n, si, extra = '') => { fatte++; if (!si) male++; console.log(si ? 'ok  ' : 'NO  ', n, si ? '' : extra); };
const MISURE = { vena_rame: [1, 1.3], vena_argento: [1, 1.3], vena_ferro_nero: [0.9, 1.3], falo: [0.8, 1], erba_salvia_del_borgo: [0.4, 0.7], erba_menta_di_fiume: [0.4, 0.7], erba_radice_di_giada: [0.4, 0.7], erba_fior_di_brace: [0.5, 0.75], erba_muschio_lunare: [0.4, 0.7], piccone: [0.85, 1.05], canna: [2.4, 2.8], galleggiante: [0.2, 0.3] };
try {
  const p = await b.newPage({ viewport: { width: 1680, height: 1260 } }); p.on('pageerror', (e) => va('nessun errore di pagina', false, e.message)); await p.goto('http://localhost:5193/prove-b/modelli.html'); await p.waitForFunction('window.PRONTO', null, { timeout: 120000 }); const d = await p.evaluate(() => window.DATI);
  for (const [n, [da, a]] of Object.entries(MISURE)) { const x = d[n]; va(`${n}: alto ${x.alto} m, ${x.tri} triangoli`, x.alto >= da && x.alto <= a && x.tri > 300 && x.tri < 9500, JSON.stringify(x)); va(`${n}: colore, rilievo, metallo, ruvidità e ombra ci sono`, x.mancano === 0, JSON.stringify(x)); if (/^(vena|erba|falo)/.test(n)) va(`${n}: poggia a terra`, x.sotto <= 0.02 && x.sotto > -0.6, String(x.sotto)); if (n.startsWith('vena')) va(`${n}: la pietra e il metallo si separano`, x.nodi.includes('roccia') && x.nodi.includes('metallo'), x.nodi.join()); }
  va('la canna dice da dove parte la lenza', d.canna.nodi.includes('punta'), d.canna.nodi.join()); if (foto) await p.locator('canvas').screenshot({ path: foto + '/modelli.png' });
} finally { await b.close(); await server.close(); }
console.log(`${fatte - male} prove riuscite su ${fatte}`); process.exitCode = male ? 1 : 0;
