// I ritratti dei famigli dai loro modelli veri: apps/client/public/icone/famigli/<specie>_<stadio>.webp, sfondo trasparente (il medaglione lo dipinge il gioco).
//   node tools/ritratti-famigli.mjs [specie,specie] [--stadi=1,2,3] [--prova=cartella]
import { createServer } from 'vite'; import { createRequire } from 'node:module'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright'), qui = fileURLToPath(new URL('.', import.meta.url)), opz = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d, TUTTE = ['riccio', 'gufetto', 'volpe', 'lupacchiotto', 'tartaruga', 'gazza', 'lucertola', 'lince', 'leoncino', 'draghetto'];
/** chi ha bisogno di un'inquadratura sua */ const COME = { gazza: { giro: 74, alza: 6, aria: 1.24, ora: 0.8, chiaro: 1.45 }, lucertola: { giro: 34, alza: 16, aria: 1.3 }, tartaruga: { aria: 1.42, giu: 0.1 }, draghetto: { aria: 1.05, giu: 0.02 }, leoncino: { aria: 1.2 }, riccio: { giro: 42, aria: 1.16 } };
const specie = (process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2].split(',') : TUTTE), fuori = opz('prova', fileURLToPath(new URL('../apps/client/public/icone/famigli', import.meta.url))); mkdirSync(fuori, { recursive: true });
const server = await createServer({ root: fileURLToPath(new URL('../apps/client', import.meta.url)), server: { port: 5800 + (process.pid % 90), hmr: false, watch: null }, logLevel: 'error', cacheDir: `/tmp/vite-ritratti-${process.pid % 90}` }); await server.listen(); const base = `http://localhost:${server.config.server.port}`;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const p = await b.newPage({ viewport: { width: 700, height: 700 } }); p.on('pageerror', (e) => console.log('ERRORE', e.message)); p.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 400)));
  await p.route('**/foglio-ritratti', (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><body style="margin:0;background:#222"><script type="module" src="/@fs${qui}ritratti-famigli-pagina.ts"></script>` })); await p.goto(base + '/foglio-ritratti'); await p.waitForFunction('window.fai', null, { timeout: 120000 });
  for (const s of specie) for (const n of opz('stadi', '1,2,3').split(',')) {
    const url = await p.evaluate(([s, n, c]) => window.fai(s, n, c), [s, +n, COME[s] ?? {}]), png = `/tmp/ritratto-${process.pid}.png`; writeFileSync(png, Buffer.from(url.split(',')[1], 'base64'));
    spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-vf', 'scale=224:224:flags=lanczos', '-c:v', 'libwebp', '-pix_fmt', 'yuva420p', '-quality', '84', `${fuori}/${s}_${n}.webp`], { stdio: 'inherit' }); rmSync(png); console.log(s, n);
  }
} finally { await b.close(); await server.close(); }
