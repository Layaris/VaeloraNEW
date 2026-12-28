// Banco comune delle prove dell'interfaccia: apre la pagina finta su computer, telefono di lato, telefono dritto e in inglese, e conta le prove riuscite.
import { segate } from './bordi.mjs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const R = fileURLToPath(new URL('../../../', import.meta.url)), { chromium } = createRequire(R + 'tools/scatta.mjs')('playwright'), { createServer } = await import('vite');
export const FORMATI = [['computer', 1280, 720, false, ''], ['telefono di lato', 844, 390, true, '&tocco=1&tacca=47'], ['telefono dritto', 390, 844, true, '&tocco=1&tacca=47'], ['inglese', 390, 844, true, '&tocco=1&lingua=en']];
/** SOLO="telefono di lato" prova un formato soltanto. porta: una diversa per ogni prova. f riceve gli attrezzi di una pagina già pronta */
export async function banco(sigla, porta, f, { domanda = '', formati = FORMATI, /** cosa preparare prima di aprire la pagina */ prima = null } = {}) {
  const foto = process.argv[2], server = await createServer({ root: R + 'apps/client', server: { port: porta, strictPort: true, hmr: false, watch: null }, logLevel: 'error', cacheDir: '/tmp/vite-b' + porta }); await server.listen();
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); let male = 0, fatte = 0;
  try {
    for (const [nome, w, h, dita, extra] of formati.filter(([n]) => !process.env.SOLO || n === process.env.SOLO)) {
      const va = (che, si, altro = '') => { fatte++; if (!si) male++; console.log(si ? 'ok  ' : 'NO  ', nome + ': ' + che, si ? '' : altro); };
      const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: dita, deviceScaleFactor: dita ? 2 : 1 }), p = await c.newPage(); p.on('pageerror', (e) => va('nessun errore di pagina', false, e.message)); await prima?.(p);
      await p.goto(`http://localhost:${porta}/prove-b/interfaccia.html?attesa=100&momento=quieto${domanda}${extra}`, { timeout: 400000 }); await p.waitForFunction('window.PRONTO', null, { timeout: 400000 });
      const passo = (n = 1) => p.evaluate((n) => { for (let i = 0; i < n; i++) window.PASSO(0.05); }, n);
      const a = {
        p, nome, dita, va, passo, dritto: h > w, en: nome.startsWith('inglese'),
        /** i comandi mandati dall'ultima volta. Una strada lunga si cerca in qualche fotogramma: per 'vai' si aspetta che l'eroe parta */ detti: async (t) => { if (t === 'vai') for (let i = 0; i < 150 && !(await p.evaluate(() => window.DETTI.some((k) => k.a === 'vai'))); i++) await passo(); return p.evaluate((t) => JSON.parse(JSON.stringify(window.DETTI.splice(0))).filter((k) => !t || k.t === t || k.a === t), t); },
        clic: async (q) => { await (dita ? q.tap() : q.click()); await passo(); }, evento: async (e) => { await p.evaluate((e) => window.UI.evento(e), e); await passo(); },
        apri: async (id, dati) => { await p.evaluate(([id, d]) => window.UI.apri(id, d), [id, dati]); await passo(); }, stato: (s) => a.evento({ t: 'stato', stato: s }),
        scatta: async (n) => { if (!dita) await p.mouse.move(5, 300); await p.evaluate(() => window.PASSO(0)); await p.waitForTimeout(250); const s = await segate(p); va(n + ', niente segato dal bordo', !s.length, s.join('; ')); if (foto) await p.screenshot({ path: `${foto}/${sigla}-${nome.replaceAll(' ', '-')}-${n}.png` }); },
        /** gli avvisi si mettono in fila: si aspetta il proprio */ avvisa: async (re) => { for (let i = 0; i < 260; i++) { if (re.test(await p.locator('.avvisi').innerText())) return true; await passo(); } return false; },
        /** niente esce dai lati della finestra né dello schermo */ stretto: (dove) => p.evaluate((q) => { const c = document.querySelector(q + ' .corpo') ?? document.querySelector(q); return c.scrollWidth <= c.clientWidth + 1 && [...c.querySelectorAll('*')].every((n) => !n.offsetParent || (n.getBoundingClientRect().right <= innerWidth + 1 && n.getBoundingClientRect().left >= -1)); }, dove),
        /** sul telefono si tocca bene: almeno 44 pixel */ grandi: (sel) => p.evaluate(async (s) => { const mosse = document.getAnimations().filter((a) => Number.isFinite(a.effect?.getComputedTiming().endTime)); /* si misura a finestra aperta: mentre cresce è più piccola */ await Promise.race([Promise.allSettled(mosse.map((a) => a.finished)), new Promise((f) => setTimeout(f, 3000))]); return [...document.querySelectorAll(s)].filter((n) => n.checkVisibility()).every((n) => { const r = n.getBoundingClientRect(); return r.height >= 43.5 && r.width >= 43.5; }); }, sel),
      };
      await f(a); const m = await p.evaluate(() => window.MISURE?.().testiMancanti); va('nessun testo mancante', !m?.length, JSON.stringify(m)); await c.close();
    }
  } finally { await b.close(); await server.close(); }
  console.log(`${fatte - male} prove riuscite su ${fatte}`); process.exitCode = male ? 1 : 0;
}
