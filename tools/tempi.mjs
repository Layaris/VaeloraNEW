// Quando parte il colpo, quando la lama tocca, quando risponde la simulazione, quando il nemico reagisce: tutto in secondi di gioco.
//   node tools/tempi.mjs "?classe=guerriero&corpo=f&arma=spada_10&copione=capi&nemici=vecchio_grugno&ogni=30&luogo=5,-144&interfaccia=0&qualita=bassa&livello=16" [da che secondo]
import { createServer } from 'vite'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const server = await createServer({ root: fileURLToPath(new URL('../apps/client', import.meta.url)), server: { port: 6801, hmr: false, watch: null }, logLevel: 'error', cacheDir: '/tmp/vite-tempi' }); await server.listen();
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try { const p = await b.newPage({ viewport: { width: 64, height: 48 } }); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto(`http://localhost:6801/${process.argv[2]}&manuale=1`); await p.waitForFunction('window.PRONTO', null, { timeout: 240000 });
console.log(await p.evaluate((da) => { const V = VAELORA, R = V.partita.regista, out = []; let T = 0; const n = (s) => out.push(T.toFixed(3) + ' ' + s);
 const w = (o, k, f) => { const v = o[k].bind(o); o[k] = (...a) => { f(...a); return v(...a); }; };
 w(R, 'anticipa', (q, x, z) => { const m = [...R.attori.values()].filter((a) => a.scheda.tipo === 'mostro' && a.azione !== 'morto').map((a) => a.scheda.modello + ' ' + Math.hypot(a.x - x, a.z - z).toFixed(2) + '/' + (a.corpo?.altezza ?? 0).toFixed(1)); n('  lama tocca ' + q + ' ' + m); });
 w(R, 'evento', (e) => { if (e.t === 'colpo' && e.da === R.io) n('    server colpo ' + e.mossa); }); w(R, 'botta', (a, e) => n('      REAZIONE ' + e.mossa)); w(V.eroe, 'mossa', (id, d) => n('parte ' + id + ' ' + d.toFixed(2)));
 for (let i = 0; i < 60 * 10; i++) { PASSO(1 / 60); T += 1 / 60; if (T > da) { const e = V.eroe, q = e.punta ?? null; } } return out.filter((x) => parseFloat(x) > da).join('\n'); }, +(process.argv[3] ?? 6))); } finally { await b.close(); await server.close(); }
