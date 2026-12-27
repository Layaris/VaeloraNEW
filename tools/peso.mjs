// Quanto pesa entrare nel gioco: tutto quello che scende dalla rete prima del primo fotogramma giocabile, con una partita normale nel Borgo (docs/36-fluidita.md).
//   node tools/peso.mjs                         bassa, media e alta: megabyte e che cosa pesa di più
//   node tools/peso.mjs --controlla             finisce con errore se si passa il tetto (npm run peso, dentro npm run controlli)
//   altre opzioni: --domanda='&livello=26&arma=spadone_26'  --qualita=media  --radice=<copia del progetto>  --dopo=20 (0 con --controlla: secondi di gioco in cui si conta quello che arriva dopo)  --json=<file>
// Si costruisce la versione finale e la si apre in un browser vuoto. Codice e modelli si contano compressi come li manda il server (gzip); immagini e texture lo sono già.
import { build, preview } from 'vite'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import { readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'; import { gzipSync } from 'node:zlib'; import { join, resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
/** Megabyte ammessi prima di giocare. */
const TETTO = { bassa: 12, media: 12, alta: 12, ultra: 12 };
const opz = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? (process.argv.includes(`--${n}`) ? '1' : d);
const client = join(resolve(opz('radice', fileURLToPath(new URL('..', import.meta.url)))), 'apps/client'), dist = `/tmp/peso-dist-${process.pid}`, MB = (b) => Number((b / 1048576).toFixed(2)), risultati = []; let male = false;
const pesi = new Map(), pesa = (k) => { if (!pesi.has(k)) { const f = join(dist, k === '/' ? 'index.html' : decodeURIComponent(k)); let n = 0; try { n = /\.(js|css|html|json|wasm|svg|glb)$/.test(f) ? gzipSync(readFileSync(f)).length : statSync(f).size; } catch { /* non è un file nostro */ } pesi.set(k, n); } return pesi.get(k); };
const parte = (k) => /personaggi/.test(k) ? 'personaggi' : /mostri/.test(k) ? 'mostri' : /edifici|natura|texture\/mondo/.test(k) ? 'mondo' : /modelli\/cose/.test(k) ? 'cose' : /\.(js|css|html|wasm|woff2)$|\/$/.test(k) ? 'codice' : 'interfaccia';
await build({ root: client, logLevel: 'error', build: { outDir: dist, emptyOutDir: true } }); const s = await preview({ root: client, build: { outDir: dist }, preview: { port: 5900 + (process.pid % 90) }, logLevel: 'error' }), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  for (const q of opz('qualita', 'bassa,media,alta').split(',')) {
    const c = await b.newContext({ viewport: { width: 960, height: 540 } }), p = await c.newPage(), visti = new Map(); let pronto = false; p.on('pageerror', (e) => { male = true; console.log('ERRORE', e.message); }); p.on('console', (m) => m.type() === 'error' && console.log('errore', m.text().slice(0, 300)));
    p.on('request', (r) => { const u = new URL(r.url()); if (u.protocol.startsWith('http') && !visti.has(u.pathname)) visti.set(u.pathname, pronto); });
    await p.exposeFunction('ENTRATO', () => { pronto = true; }); await p.addInitScript(() => { let v = false; Object.defineProperty(window, 'PRONTO', { get: () => v, set(x) { v = x; if (x) window.ENTRATO(); } }); });
    await p.goto(`http://localhost:${s.config.preview.port}/?qualita=${q}${opz('domanda', '')}`); await p.waitForFunction('window.PRONTO', null, { timeout: 600000 }); await p.waitForTimeout(1000 * +opz('dopo', opz('controlla', '') ? 0 : 20));
    const conta = (dopo) => { const file = [...visti].filter(([, d]) => d === dopo).map(([k]) => [k, pesa(k)]).sort((x, y) => y[1] - x[1]), parti = {}; let tot = 0; for (const [k, n] of file) { parti[parte(k)] = (parti[parte(k)] ?? 0) + n; tot += n; } return { MB: MB(tot), parti: Object.fromEntries(Object.entries(parti).map(([k, n]) => [k, MB(n)])), file: file.length, grossi: file.slice(0, dopo ? 8 : 30).map(([k, n]) => `${MB(n)} ${k}`) }; };
    const r = { qualita: q, tetto: TETTO[q], ingresso: conta(false), dopo: conta(true) }; risultati.push(r); const passa = r.ingresso.MB <= r.tetto; if (!passa) male = true;
    console.log(`${q}: ${r.ingresso.MB} MB per entrare (tetto ${r.tetto}) ${passa ? 'bene' : 'TROPPO'}; poi altri ${r.dopo.MB} MB\n  parti ${JSON.stringify(r.ingresso.parti)}, ${r.ingresso.file} file\n  ${r.ingresso.grossi.join('\n  ')}\n  dopo: ${r.dopo.grossi.join(', ')}`); await c.close();
  }
} finally { await b.close(); await s.close?.(); s.httpServer?.close(); rmSync(dist, { recursive: true, force: true }); }
if (opz('json', '')) writeFileSync(opz('json', ''), JSON.stringify(risultati, null, 1));
process.exit(opz('controlla', '') && male ? 1 : 0);
