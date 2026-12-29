// Le Ricerche del Saggio, con mouse e dita veri. Uso: node apps/client/prove-b/ricerche.prova.mjs [cartella per le immagini]
import { segate } from './bordi.mjs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const R = fileURLToPath(new URL('../../../', import.meta.url)), { chromium } = createRequire(R + 'tools/scatta.mjs')('playwright'), { createServer } = await import('vite'), foto = process.argv[2];
const server = await createServer({ root: R + 'apps/client', server: { port: 5195, strictPort: true, hmr: false, watch: null }, logLevel: 'error', cacheDir: '/tmp/vite-b15' }); await server.listen();
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); let male = 0, fatte = 0;
const va = (nome, si, extra = '') => { fatte++; if (!si) male++; console.log(si ? 'ok  ' : 'NO  ', nome, si ? '' : extra); };
try {
  for (const [nome, w, h, dita, domanda] of [['computer', 1280, 720, false, ''], ['telefono di lato', 844, 390, true, '&tocco=1&tacca=47'], ['telefono dritto', 390, 844, true, '&tocco=1&tacca=47']]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: dita, deviceScaleFactor: dita ? 2 : 1 }), p = await c.newPage(); p.on('pageerror', (e) => va(nome + ': nessun errore di pagina', false, e.message));
    await p.goto('http://localhost:5195/prove-b/interfaccia.html?attesa=100&momento=quieto&libri=2' + domanda); await p.waitForFunction('window.PRONTO', null, { timeout: 60000 });
    const detti = () => p.evaluate(() => JSON.parse(JSON.stringify(window.DETTI.splice(0))).filter((k) => k.t === 'ricerca')), scatta = async (n) => { await p.evaluate(() => window.PASSO(0)); await p.waitForTimeout(150); { const s = await segate(p); va(nome + ': ' + n + ', niente segato dal bordo', !s.length, s.join('; ')); } if (foto) await p.screenshot({ path: `${foto}/ricerche-${nome.replaceAll(' ', '-')}-${n}.png` }); }, clic = (q) => (dita ? q.tap() : q.click());
    const metti = async (ricerche, livello, quanti = 0, id = 'occhio_lucido') => { await p.evaluate(([ricerche, livello, quanti, id]) => { const borsa = Array(180).fill(null); if (quanti) borsa[0] = { uid: 'q', id, quanti, piu: 0, rarita: 'comune', livello: 1 }; window.UI.evento({ t: 'stato', stato: { ricerche: ricerche ?? undefined, livello, borsa } }); window.PASSO(0.05); }, [ricerche, livello, quanti, id]); };
    const testo = () => p.locator('.ricerche').innerText(), dai = p.locator('.ricerche .bt'), linguette = p.locator('.dal-saggio>.linguette button');
    await p.evaluate(() => window.UI.apri('saggio')); va(nome + ': si apre sui libri', await p.locator('.dal-saggio .saggio .due-vie').isVisible()); await scatta('0-libri'); await metti(null, 12); await clic(linguette.nth(1));
    va(nome + ': prima del 20 dice quando', /livello 20/i.test(await testo()) && await dai.isDisabled(), await testo()); await metti({ fatte: 0, consegnati: 4, restano: 3, giorno: 1 }, 21); va(nome + ': senza oggetti non si dà', await dai.isDisabled() && /4 di 10/.test(await testo()) && /possibili: 3/.test(await testo()), await testo());
    va(nome + ': nessun avviso sulla linguetta', !(await linguette.nth(1).getAttribute('class')).includes('ha')); await metti({ fatte: 0, consegnati: 4, restano: 3, giorno: 1 }, 21, 5); va(nome + ': la linguetta segnala che si può dare', (await linguette.nth(1).getAttribute('class')).includes('ha')); await scatta('1-in-corso');
    await detti(); await clic(dai); { const d = await detti(); va(nome + ': consegna', d.length === 1 && !!d[0].op, JSON.stringify(d)); } await metti({ fatte: 0, consegnati: 5, restano: 0, giorno: 1 }, 21, 4); va(nome + ': finite le consegne di oggi il pulsante si spegne', await dai.isDisabled());
    { const r = await dai.boundingBox(); va(nome + ': il pulsante si preme bene', !dita || r.height >= 44, JSON.stringify(r)); va(nome + ': niente esce dai lati', await p.evaluate(() => { const c = document.querySelector('.f-saggio .corpo'); return c.scrollWidth <= c.clientWidth + 1 && [...document.querySelectorAll('.ricerche *')].every((k) => k.getBoundingClientRect().right <= innerWidth + 1); })); }
    await metti({ fatte: 6, consegnati: 11, restano: 7, giorno: 1 }, 70, 3, 'cenere_tiepida'); va(nome + ': più avanti', /Fanti di Cenere/.test(await testo()) && (await p.locator('.altra.si').count()) === 6); await scatta('2-avanti');
    await metti({ fatte: 10, consegnati: 0, restano: 9, giorno: 1 }, 99); va(nome + ': finite tutte', /finite tutte/.test(await testo()) && (await dai.count()) === 0); await clic(linguette.nth(0)); va(nome + ': si torna ai libri', await p.locator('.dal-saggio .saggio .due-vie').isVisible());
    await c.close();
  }
} finally { await b.close(); await server.close(); }
console.log(`${fatte - male} prove riuscite su ${fatte}`); process.exitCode = male ? 1 : 0;
