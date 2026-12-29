// Il personaggio da solo, da vicino, da due lati, con i comandi di un giocatore: per guardare i passaggi veri del gioco.
//   node tools/studio.mjs "?classe=guerriero&arma=spada_10" uscita.jpg "0.5 attacca;2.6 lascia;3 muovi 0 1;4 fermo" --da=0.4 --passo=0.05 --quanti=20 [--viste=90,20 --dist=2.7 --colonne=10 --vuoto=1]
import { createServer } from 'vite'; import { createRequire } from 'node:module'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { mkdirSync, rmSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright'), [domanda = '?', uscita = 'studio.jpg', ordini = ''] = process.argv.slice(2).filter((a) => !a.startsWith('--')), opz = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d;
const da = +opz('da', 0), passo = +opz('passo', 0.05), quanti = +opz('quanti', 20), viste = opz('viste', '90,20').split(',').map(Number), dist = +opz('dist', 2.7), col = +opz('colonne', 10), w = +opz('w', 240), h = +opz('h', 300), temp = `/tmp/studio-${process.pid}`; mkdirSync(temp, { recursive: true });
const lista = ordini.split(';').filter(Boolean).map((r) => { const [t, che, x, y] = r.trim().split(/\s+/); return [+t, che === 'attacca' ? { a: 'attacca', premuto: true } : che === 'lascia' ? { a: 'attacca', premuto: false } : che === 'muovi' ? { a: 'muovi', x: +x, y: +y } : che === 'fermo' ? { a: 'muovi', x: 0, y: 0 } : che === 'schiva' ? { a: 'schiva' } : che === 'abilita' ? { a: 'abilita', casella: +x } : { prova: che }]; });
const server = await createServer({ root: fileURLToPath(new URL('../apps/client', import.meta.url)), server: { port: 5950 + (process.pid % 700), hmr: false, watch: null }, logLevel: 'error', cacheDir: `/tmp/vite-striscia-${process.pid % 700}` }); await server.listen();
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', (e) => console.log('ERRORE', e.message));
  await p.goto(`http://localhost:${server.config.server.port}/${domanda}&manuale=1&partita=0&interfaccia=0&giro=0&dir=0&pos=${opz('pos', '5,-144')}&comparse=0`); await p.waitForFunction('window.PRONTO', null, { timeout: 240000 });
  /* gli effetti mettono il fuoco dietro il corpo rispetto a chi guarda: qui chi guarda è la prima vista, non la camera del gioco */ await p.evaluate((g) => { const a = (g * Math.PI) / 180, d = window.VAELORA.effetti.destra; d.setFromMatrixColumn = () => d.set(Math.cos(a), 0, -Math.sin(a)); window.PASSO(0.5); window.TT = 0; }, viste[0]);
  let t = 0, fatti = 0; const vai = async (fino) => { while (t < fino - 1e-6) { while (fatti < lista.length && lista[fatti][0] <= t + 1e-6) await p.evaluate((o) => (o.prova ? window.VAELORA.prova(o.prova) : window.VAELORA.azione(o)), lista[fatti++][1]); const d = Math.min(1 / 60, fino - t); await p.evaluate((x) => window.PASSO(x), d); t += d; } };
  for (let i = 0; i < quanti; i++) {
    await vai(da + i * passo);
    for (let k = 0; k < viste.length; k++) {
      await p.evaluate(([g, d]) => { const V = window.VAELORA, c = V.motore.camera, e = V.eroe.radice.position, a = (g * Math.PI) / 180, f = c.fov; c.position.set(e.x + Math.sin(a) * d, e.y + 1.25, e.z + Math.cos(a) * d); c.lookAt(e.x, e.y + 0.92, e.z); c.fov = 46; c.updateProjectionMatrix(); c.updateMatrixWorld(true); V.motore.disegna(); c.fov = f; c.updateProjectionMatrix(); }, [viste[k], dist]);
      await p.screenshot({ path: `${temp}/${String(Math.floor(i / col) * viste.length * col + k * col + (i % col)).padStart(4, '0')}.png`, timeout: 120000 });
    }
  }
  spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-pattern_type', 'glob', '-i', `${temp}/*.png`, '-vf', `tile=${col}x${Math.ceil(quanti / col) * viste.length}:padding=3`, '-frames:v', '1', '-q:v', '3', uscita], { stdio: 'inherit' }); console.log(uscita);
} finally { await b.close(); await server.close(); rmSync(temp, { recursive: true, force: true }); }
