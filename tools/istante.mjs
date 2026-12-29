// Fotogrammi di una partita vera, a certi istanti: per guardare un colpo o un effetto senza girare un video intero.
//   node tools/istante.mjs "?classe=guerriero&…&copione=caccia&seme=9" uscita.jpg 2.2,2.25,2.3 [--w=1280 --h=720] [--colonne=3] [--taglia=640:400:320:200]
import { createServer } from 'vite'; import { createRequire } from 'node:module'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { mkdirSync, rmSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright'), [domanda = '?', uscita = 'istante.jpg', tempi = '1'] = process.argv.slice(2).filter((a) => !a.startsWith('--')), opz = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d;
const lista = tempi.split(',').map(Number), col = +opz('colonne', Math.min(4, lista.length)), temp = `/tmp/istante-${process.pid}`, taglia = opz('taglia', ''); mkdirSync(temp, { recursive: true });
const server = await createServer({ root: fileURLToPath(new URL('../apps/client', import.meta.url)), server: { port: 5950 + (process.pid % 700), hmr: false, watch: null }, logLevel: 'error', cacheDir: `/tmp/vite-istante-${process.pid % 700}` }); await server.listen();
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const p = await b.newPage({ viewport: { width: +opz('w', 1280), height: +opz('h', 720) } }); p.on('pageerror', (e) => console.log('ERRORE', e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) console.log('CONSOLE', m.text().slice(0, 1200)); });
  await p.goto(`http://localhost:${server.config.server.port}/${domanda}&manuale=1`); await p.waitForFunction('window.PRONTO', null, { timeout: 240000 });
  // fra uno scatto e l'altro si va avanti senza disegnare: il caso è quello del seme, il disegno no
  let t = 0, n = 0; await p.evaluate(() => PASSO(1 / 30)); await p.waitForTimeout(6000); /* i corpi dei nemici si scaricano adesso */ for (const fino of lista) { await p.evaluate(([q, k]) => { if (k > 0) PASSO(k / 60); return q; }, [0, Math.max(0, Math.round((fino - t) * 60))]); t = fino; await p.screenshot({ path: `${temp}/${String(n++).padStart(3, '0')}.png`, timeout: 120000 }); }
  spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-pattern_type', 'glob', '-i', `${temp}/*.png`, '-vf', `${taglia ? `crop=${taglia},` : ''}tile=${col}x${Math.ceil(lista.length / col)}:padding=4`, '-frames:v', '1', '-q:v', '2', uscita], { stdio: 'inherit' }); console.log(uscita);
} finally { await b.close(); await server.close(); rmSync(temp, { recursive: true, force: true }); }
