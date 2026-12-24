// Scatti e video del gioco senza schermo.
//   node tools/scatta.mjs "?scena=villaggio&cam=bozza-villaggio&interfaccia=0" uscita.png [larghezza altezza]
//   node tools/scatta.mjs "?scena=villaggio&copione=corsa" uscita.mp4 1280 720 --secondi=8
// Con un .mp4 il tempo del gioco avanza a passi fissi: il video è fluido anche se il computer è lento.
import { createServer } from 'vite'; import { createRequire } from 'node:module'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const [domanda = '', uscita = 'scatto.png', w = 1672, h = 941] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const opz = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d;
const pagina = opz('pagina', '/'); const video = uscita.endsWith('.mp4');
const server = await createServer({ root: fileURLToPath(new URL('../apps/client', import.meta.url)), server: { port: 5200 + (process.pid % 700), hmr: false, watch: null }, logLevel: 'error', cacheDir: `/tmp/vite-scatta-${process.pid % 700}` }); await server.listen();
const base = `http://localhost:${server.config.server.port}`;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +opz('densita', 1), hasTouch: !!opz('tocco', '') });
  p.on('pageerror', (e) => console.log('ERRORE', e.message, (e.stack ?? '').split('\n')[1] ?? '')); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/ReadPixels|KHR_parallel/.test(m.text()) && console.log(m.type(), m.text().slice(0, 600)));
  await p.goto(base + pagina + domanda + (video ? (domanda ? '&' : '?') + 'manuale=1' : ''));
  await p.waitForFunction('window.PRONTO', null, { timeout: 240000 });
  if (!video) { await p.screenshot({ path: uscita, timeout: 120000 }); console.log(uscita, JSON.stringify(await p.evaluate('window.MISURE?.() ?? {}'))); }
  else {
    const fps = +opz('fps', 30), n = Math.round(+opz('secondi', 6) * fps);
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', fps, '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-movflags', '+faststart', uscita], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let i = 0; i < n; i++) { await p.evaluate((dt) => window.PASSO(dt), 1 / fps); const f = await p.screenshot({ type: 'jpeg', quality: 92, timeout: 120000 }); if (!ff.stdin.write(f)) await new Promise((r) => ff.stdin.once('drain', r)); }
    ff.stdin.end(); await new Promise((r) => ff.on('close', r)); console.log(uscita, n, 'fotogrammi', JSON.stringify(await p.evaluate('window.MISURE?.() ?? {}')));
  }
} finally { await b.close(); await server.close(); }
