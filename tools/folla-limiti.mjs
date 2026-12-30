// La folla resta nei limiti? Apre il gioco con 125 giocatori finti (piazza del Borgo e caccia attorno a una Pietra) e conta triangoli e disegni, ombre comprese. Esce con errore se si sfora.
//   npm run folla                                  tutte le scene, tre qualità (qualche minuto)
//   npm run folla -- --qualita=media --scene=piazza --scatti=/tmp/x     solo quelle, e salva gli scatti
import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import { createServer } from 'vite';
const RADICE = fileURLToPath(new URL('..', import.meta.url)), arg = (n, v) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? v, lista = (n, v) => arg(n, v).split(',');
/** Triangoli e disegni ammessi. Alla caccia i disegni sono di più: solo la valle, la Pietra e trenta bestie ne prendono circa 150 in media; i 125 giocatori ne aggiungono una decina. */
export const LIMITI = { bassa: { triangoli: 230_000, piazza: 125, caccia: 140 }, media: { triangoli: 550_000, piazza: 185, caccia: 195 }, alta: { triangoli: 1_500_000, piazza: 230, caccia: 250 } };
const SCENE = { piazza: 'folla=piazza&ninja=1', caccia: 'folla=caccia&fx=35&fz=-110&pos=35,-101&luogo=35,-101&livello=20&via=via_lama&ninja=1' };
let chromium; for (const da of [RADICE, '/opt/node-tools/node_modules/', process.env.PLAYWRIGHT ?? RADICE]) try { ({ chromium } = createRequire(da)('playwright')); break; } catch { /* altrove */ } if (!chromium) { console.error('Serve playwright: indicare la cartella con PLAYWRIGHT=…'); process.exit(2); }
const server = await createServer({ root: RADICE + 'apps/client', server: { port: 6900 + (process.pid % 90), hmr: false, watch: null }, logLevel: 'error', cacheDir: `/tmp/vite-folla-limiti-${process.pid}` }); await server.listen();
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), scatti = arg('scatti', ''); let male = 0;
try {
  for (const s of lista('scene', 'piazza,caccia')) for (const q of lista('qualita', 'bassa,media,alta')) {
    const p = await b.newPage({ viewport: { width: +arg('largo', 640), height: +arg('alto', 360) } }), errori = []; p.setDefaultTimeout(600000); p.on('pageerror', (e) => errori.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && /Shader Error/.test(m.text())) errori.push(m.text().replace(/\s+/g, ' ').slice(0, 400)); }); // un programma rifiutato dalla scheda video fa sparire chi lo usa
    await p.goto(`http://localhost:${server.config.server.port}/?${SCENE[s]}&manuale=1&seme=9&interfaccia=0&qualita=${q}`); await p.waitForFunction('window.PRONTO');
    const passi = (n) => p.evaluate((n) => { const M = VAELORA.motore, d = M.disegna.bind(M); M.disegna = () => {}; for (let i = 0; i < n; i++) PASSO(1 / 30); M.disegna = d; }, n);
    let pronta = false; for (let k = 0; k < 240 && !pronta; k++) { await passi(5); await p.waitForTimeout(500); pronta = await p.evaluate(() => { const f = VAELORA.comparse.folla; return f.pronta && [...f.tutte].every((x) => f.mosse.ha(x.corredo, 'saluto')); }); }
    await passi(60); for (let i = 0; i < 9; i++) { await p.evaluate(() => VAELORA.motore.disegna()); for (let k = 0; k < 4; k++) { await passi(3); await p.waitForTimeout(80); } /* i corpi veri compaiono quando i loro materiali sono pronti */ } let t = 0, d = 0; // qualche disegno di avvio: la folla si regola su quanto pesa il resto
    for (let i = 0; i < 4; i++) { for (let k = 0; k < 4; k++) { await passi(5); await p.waitForTimeout(80); } const m = await p.evaluate(() => { VAELORA.motore.disegna(); return MISURE(); }); t = Math.max(t, m.triangoli); d = Math.max(d, m.disegni); } // il peggiore di quattro momenti
    const quanti = await p.evaluate(() => ({ attorno: VAELORA.comparse.folla.tutte.size, veri: VAELORA.comparse.veri })), ok = pronta && !errori.length && quanti.attorno >= 125 && t <= LIMITI[q].triangoli && d <= LIMITI[q][s]; if (!ok) male++;
    console.log(`${ok ? 'bene' : 'MALE'}  ${s} ${q}: ${t.toLocaleString('it')} triangoli (al massimo ${LIMITI[q].triangoli.toLocaleString('it')}), ${d} disegni (al massimo ${LIMITI[q][s]}), ${quanti.attorno} giocatori, ${quanti.veri} con il corpo vero${pronta ? '' : ', figure mai arrivate'}${errori.length ? ' ERRORI: ' + errori[0] : ''}`); if (scatti) await p.screenshot({ path: `${scatti}/${s}-${q}.png` }); await p.close();
  }
} finally { await b.close(); await server.close(); } process.exitCode = male ? 1 : 0;
