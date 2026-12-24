// Scatto di una finestra dell'interfaccia: node tools/finestra.mjs "?qualita=media" KeyC uscita.png [largo alto]
import { createServer } from 'vite'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'); const [domanda, tasto, uscita, w = 1280, h = 720] = process.argv.slice(2);
const server = await createServer({ root: process.cwd() + '/apps/client', server: { port: 6900, hmr: false, watch: null }, logLevel: 'error', cacheDir: '/tmp/vite-finestra' }); await server.listen();
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: +w, height: +h } }); p.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 400))); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto('http://localhost:6900/' + domanda + '&manuale=1'); await p.waitForFunction('window.PRONTO', null, { timeout: 400000 });
await p.evaluate(() => window.PASSO(0.5)); await p.keyboard.press(tasto); for (let i = 0; i < 6; i++) { await p.evaluate(() => window.PASSO(0.05)); await p.waitForTimeout(300); }
await p.screenshot({ path: uscita, timeout: 120000 }); await b.close(); await server.close();
