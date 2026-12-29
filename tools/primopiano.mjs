// Primi piani del personaggio dentro il gioco vero: volto, mani, petto, schiena, stivali e la vista di chi gioca, con la luce che si vuole. Serve a guardare i materiali e i modelli, non i movimenti (quelli: tools/studio.mjs).
//   node tools/primopiano.mjs uscita.jpg "?classe=guerriero&corpo=m&arma=spada_10&qualita=alta;?classe=ninja…" --scatti=volto,mani,petto,schiena,stivali,gioco [--ora=12.5,18.6] [--w=520 --h=560] [--t=1.2] [--ordini=attacca] [--chi=allevatrice]
// Una riga per ogni indirizzo e per ogni ora, una colonna per scatto. Uno scatto si scrive anche per esteso: osso:gradi:distanza:alzata:campo (head:20:0.6:0.05:30).
import { createServer } from 'vite'; import { createRequire } from 'node:module'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { mkdirSync, rmSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright'), [uscita = 'primopiano.jpg', righe = '?'] = process.argv.slice(2).filter((a) => !a.startsWith('--')), opz = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d;
const NOTI = { volto: 'head:12:0.62:0.07:30', tre: 'head:42:0.62:0.07:30', profilo: 'head:90:0.62:0.07:30', nuca: 'head:180:0.8:0.05:32', busto: 'spine_03:15:1.5:0.05:36', petto: 'spine_03:10:0.95:0.02:36', vita: 'pelvis:10:0.95:0.05:36', schiena: 'spine_03:180:1.25:0:38', mani: 'hand_r:40:0.5:0:34', manos: 'hand_l:-20:0.5:0:34', stivali: 'foot_r:30:0.8:0.12:38', gambe: 'calf_r:20:1.3:0.1:40', intero: 'pelvis:20:3.1:0:42', dietro: 'pelvis:200:3.1:0:42', gioco: 'pelvis:180:5.5:1.5:50', lontano: 'pelvis:160:8:1.8:50' };
const scatti = opz('scatti', 'volto,petto,schiena,mani,stivali,gioco').split(',').map((s) => (NOTI[s] ?? s).split(':')), ore = opz('ora', '12.5').split(',').map(Number), w = +opz('w', 460), h = +opz('h', 520), tempo = +opz('t', 1.2), ordini = opz('ordini', '').split(';').filter(Boolean), temp = `/tmp/primopiano-${process.pid}`; mkdirSync(temp, { recursive: true });
const server = await createServer({ root: fileURLToPath(new URL('../apps/client', import.meta.url)), server: { port: 5200 + (process.pid % 700), hmr: false, watch: null }, logLevel: 'error', cacheDir: `/tmp/vite-primo-${process.pid % 700}` }); await server.listen();
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let n = 0;
try {
  for (const riga of righe.split(';')) {
    const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', (e) => console.log('ERRORE', e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) console.log('CONSOLE', m.text().slice(0, 1500)); });
    await p.goto(`http://localhost:${server.config.server.port}/${riga}&manuale=1&partita=0&interfaccia=0&giro=0&dir=0&pos=${opz('pos', '5,-144')}&comparse=0`); await p.waitForFunction('window.PRONTO', null, { timeout: 240000 });
    await p.evaluate(() => { window.PASSO(0.5); window.TT = 0; }); for (const o of ordini) await p.evaluate((q) => window.VAELORA.prova(q), o); for (let t = 0; t < tempo; t += 1 / 30) await p.evaluate(() => window.PASSO(1 / 30));
    for (const ora of ore) {
      await p.evaluate((o) => { window.ORA = o; for (let i = 0; i < 3; i++) window.PASSO(1 / 60); }, ora);
      for (const [osso, g, d, su, campo] of scatti) {
        await p.evaluate(([osso, g, d, su, campo]) => {
          const V = window.VAELORA, c = V.motore.camera, r = V.eroe.radice, q = c.position.clone(), f = c.fov; r.updateMatrixWorld(true); let o = null; r.traverse((x) => { if (!o && x.isBone && x.name === osso) o = x; }); (o ?? r).getWorldPosition(q);
          const a = (g * Math.PI) / 180, y = q.y + su; c.position.set(q.x + Math.sin(a) * d, y + (d > 4 ? 0.9 : 0), q.z + Math.cos(a) * d); c.lookAt(q.x, d > 4 ? q.y + 0.25 : y, q.z); c.fov = campo; c.near = 0.05; c.updateProjectionMatrix(); c.updateMatrixWorld(true); V.motore.disegna(); c.fov = f; c.near = 0.1; c.updateProjectionMatrix();
        }, [osso, +g, +d, +su, +campo]);
        await p.screenshot({ path: `${temp}/${String(n++).padStart(4, '0')}.png`, timeout: 120000 });
      }
    }
    await p.close();
  }
  spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-pattern_type', 'glob', '-i', `${temp}/*.png`, '-vf', `tile=${scatti.length}x${Math.ceil(n / scatti.length)}:padding=3`, '-frames:v', '1', '-q:v', '2', uscita], { stdio: 'inherit' }); console.log(uscita);
} finally { await b.close(); await server.close(); rmSync(temp, { recursive: true, force: true }); }
