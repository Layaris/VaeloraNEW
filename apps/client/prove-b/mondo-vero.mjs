// Banco delle prove dentro il gioco vero (mondo, simulazione e interfaccia insieme), con le proposte spente nei dati accese solo qui: il server di prova le serve già a true, il codice del gioco non lo sa.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const R = fileURLToPath(new URL('../../../', import.meta.url)), { chromium } = createRequire(R + 'tools/scatta.mjs')('playwright'), { createServer } = await import('vite');
const ACCESI = { name: 'accese-per-la-prova', enforce: 'pre', transform(s, id) { if (/dati\/(allenamento|missioni-borgo)\.json/.test(id)) return { code: s.replace(/"acces([ai])": false/, '"acces$1": true'), map: null }; } };
export const FORMATI = [['computer', 1280, 720, false, ''], ['telefono-di-lato', 844, 390, true, '&tocco=1'], ['telefono-dritto', 390, 844, true, '&tocco=1']];
export async function mondoVero(sigla, porta, f, domanda) {
  const solo = process.argv.find((a) => a.startsWith('--solo='))?.slice(7), foto = process.argv[2]?.startsWith('--') ? undefined : process.argv[2], server = await createServer({ root: R + 'apps/client', plugins: [ACCESI], server: { port: porta, strictPort: false, hmr: false, watch: null }, logLevel: 'error', cacheDir: '/tmp/vite-b' + porta + (solo ?? '') }); await server.listen();
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let male = 0, fatte = 0;
  try {
    for (const [nome, w, h, dita, extra] of FORMATI) {
      if (solo && solo !== nome) continue; const va = (che, si, altro = '') => { fatte++; if (!si) male++; console.log(si ? 'ok  ' : 'NO  ', nome + ': ' + che, si ? '' : altro); };
      const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: dita, isMobile: dita, deviceScaleFactor: dita ? 2 : 1 }), p = await c.newPage(); p.setDefaultTimeout(120000); p.on('pageerror', (e) => va('nessun errore di pagina', false, e.message));
      await p.goto(`http://localhost:${server.httpServer.address().port}/?manuale=1&qualita=media&${domanda}${extra}`, { timeout: 600000 }); await p.waitForFunction('window.PRONTO', null, { timeout: 600000 });
      await p.evaluate(() => { const V = window.VAELORA; window.S = () => V.partita.filo.sim; window.IO = () => S().mondo.giocatori.get(V.partita.io); window.PORTA = (x, z, giro) => { const e = IO(); e.x = V.moto.x = x; e.z = V.moto.z = z; if (giro !== undefined) V.vista.giro = giro; V.vista.taglia?.(); }; });
      const passo = (s = 0.1, n = 1) => p.evaluate(([s, n]) => { for (let i = 0; i < n; i++) window.PASSO(s); }, [s, n]);
      const a = { p, nome, dita, dritto: h > w, va, passo, porta: async (x, z, giro) => { await p.evaluate(([x, z, g]) => PORTA(x, z, g ?? undefined), [x, z, giro ?? null]); await passo(0.2, 3); },
        clic: async (q) => { await (dita ? q.tap() : q.click()); await passo(0.1, 2); }, apri: async (id, d) => { await p.evaluate(([id, d]) => window.VAELORA.partita.interfaccia.apri(id, d), [id, d]); await passo(0.1, 2); },
        chiudi: async () => { for (let i = 0; i < 5 && await p.evaluate(() => window.VAELORA.partita.interfaccia.finestraAperta); i++) { await p.keyboard.press('Escape'); await passo(0.1); } },
        scatta: async (n) => { if (!dita) await p.mouse.move(5, 300); await passo(0.05); await p.waitForTimeout(400); if (foto) await p.screenshot({ path: `${foto}/${sigla}-${n}-${nome}.png`, timeout: 120000 }); },
        grandi: (sel) => p.evaluate((s) => { const v = [...document.querySelectorAll(s)].filter((n) => n.checkVisibility({ visibilityProperty: true })).map((n) => { const r = n.getBoundingClientRect(); return [n.textContent.slice(0, 20), Math.round(r.width), Math.round(r.height)]; }); return { si: v.length > 0 && v.every((q) => q[1] >= 43.5 && q[2] >= 43.5), v }; }, sel),
        dentro: (sel) => p.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1; }, sel) };
      await f(a); await c.close();
    }
  } finally { await b.close(); await server.close(); }
  console.log(`${fatte - male} prove riuscite su ${fatte}`); process.exitCode = male ? 1 : 0;
}
