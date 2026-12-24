// Strisce di fotogrammi di una mossa, per guardarla davvero prima di girare un video (docs/26, lezione sul combattimento).
//   node tools/striscia.mjs "?qualita=media&pos=...&giro=.." cartella ruota_tempesta,carica_leone --da=0.1 --passo=0.1 --quanti=12 [--w=560 --h=400 --colonne=4]
import { createServer } from 'vite'; import { createRequire } from 'node:module'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright'); const [domanda = '?', cartella = '.', nomi = 'attacco'] = process.argv.slice(2).filter((a) => !a.startsWith('--')); const opz = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d;
const da = +opz('da', 0.05), passo = +opz('passo', 0.1), quanti = +opz('quanti', 12); mkdirSync(cartella, { recursive: true });
const server = await createServer({ root: fileURLToPath(new URL('../apps/client', import.meta.url)), server: { port: 5950 + (process.pid % 700), hmr: false, watch: null }, logLevel: 'error', cacheDir: `/tmp/vite-striscia-${process.pid % 700}` }); await server.listen();
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const p = await b.newPage({ viewport: { width: +opz('w', 560), height: +opz('h', 400) } }); p.on('pageerror', (e) => console.log('ERRORE', e.message, (e.stack ?? '').split('\n')[1] ?? '')); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/ReadPixels|KHR_parallel/.test(m.text()) && console.log(m.type(), m.text().slice(0, 900)));
  await p.goto(`http://localhost:${server.config.server.port}/${domanda}&manuale=1&partita=0`); await p.waitForFunction('window.PRONTO', null, { timeout: 240000 });
  for (const nome of nomi.split(',')) {
    await p.evaluate((n) => { window.PASSO(3); window.VAELORA.prova(n); window.PASSO(1 / 60); }, nome); const file = []; await p.evaluate((d) => window.PASSO(d), da);
    for (let i = 0; i < quanti; i++) { const f = `${cartella}/.${nome}_${String(i).padStart(2, '0')}.jpg`; await p.screenshot({ path: f, type: 'jpeg', quality: 92, timeout: 120000 }); file.push(f); await p.evaluate((d) => window.PASSO(d), passo); }
    await p.evaluate(() => window.VAELORA.prova(null)); spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${cartella}/.${nome}_%02d.jpg`, '-vf', `tile=${opz('colonne', 4)}x${Math.ceil(quanti / +opz('colonne', 4))}:padding=4`, '-frames:v', '1', `${cartella}/${nome}.jpg`], { stdio: 'inherit' }); spawnSync('rm', file); console.log(`${cartella}/${nome}.jpg`);
  }
} finally { await b.close(); await server.close(); }
