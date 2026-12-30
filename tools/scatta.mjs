// Scatti e video del gioco senza schermo.
//   node tools/scatta.mjs "?scena=villaggio&cam=bozza-villaggio&interfaccia=0" uscita.png [larghezza altezza]
//   node tools/scatta.mjs "?scena=villaggio&copione=corsa" uscita.mp4 1280 720 --secondi=8
//   --lato=1.45: la camera resta di fianco all'eroe, per giudicare i movimenti
//   --audio: il video esce con i suoni del gioco, ricalcolati fuori tempo reale (serve una partita vera, cioè un copione)
// Con un .mp4 il tempo del gioco avanza a passi fissi: il video è fluido anche se il computer è lento.
import { createServer } from 'vite'; import { createRequire } from 'node:module'; import { execFileSync, spawn } from 'node:child_process'; import { renameSync, rmSync, writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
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
    /* --fai='2.5;codice': a quell'istante esegue il codice, V = window.VAELORA. Per provare una cosa che nel gioco accade di rado */ const fai = opz('fai', ''); if (fai) await p.evaluate((f) => { const k = f.indexOf(';'); window.FAI = [+f.slice(0, k), f.slice(k + 1)]; }, fai);
    for (let i = 0; i < n; i++) { await p.evaluate(([dt, t, lato]) => { window.ORA_VIDEO = t; const V = window.VAELORA; if (window.FAI && t >= window.FAI[0]) { const f = window.FAI[1]; window.FAI = null; new Function('V', f)(V); } if (lato && V && t > 2) { const d = V.moto.dir + lato - V.vista.giro; V.vista.giro += Math.atan2(Math.sin(d), Math.cos(d)) * 0.055; } window.PASSO(dt); }, [1 / fps, i / fps, +opz('lato', 0)]); const f = await p.screenshot({ type: 'jpeg', quality: 92, timeout: 120000 }); if (!ff.stdin.write(f)) await new Promise((r) => ff.stdin.once('drain', r)); /* a che punto siamo, per i filmati lunghi */ if (i % 10 === 0) writeFileSync(uscita + '.passo', `${i}/${n} ${new Date().toISOString()}\n`); }
    ff.stdin.end(); await new Promise((r) => ff.on('close', r)); if (process.argv.includes('--audio')) await sonoro(p, n / fps); console.log(uscita, n, 'fotogrammi', JSON.stringify(await p.evaluate('window.MISURE?.() ?? {}')));
  }
} finally { await b.close(); await server.close(); }
/** rifà l'audio dalle note prese durante il video e lo unisce */
async function sonoro(p, sec) {
  const note = await p.evaluate('JSON.stringify(window.SUONI_VIDEO ?? [])'); writeFileSync(uscita.replace(/\.mp4$/, '.suoni.json'), note); await p.goto(`${base}/prove-b/mixa.html`); await p.waitForFunction('window.PRONTO', null, { timeout: 60000 });
  const pcm = await p.evaluate(([a, s]) => window.mixa(JSON.parse(a), s), [note, sec]), f = uscita.replace(/\.mp4$/, ''); writeFileSync(f + '.pcm', Buffer.from(pcm, 'base64'));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', uscita, '-f', 's16le', '-ar', '44100', '-ac', '2', '-i', f + '.pcm', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', f + '.con.mp4']); renameSync(f + '.con.mp4', uscita); rmSync(f + '.pcm');
}
