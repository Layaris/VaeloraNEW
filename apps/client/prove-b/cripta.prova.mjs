// La Cripta di Lumeria giocata nel gioco vero, dalla porta nella valle al premio e di nuovo fuori. Uso: node apps/client/prove-b/cripta.prova.mjs [cartella per le immagini] [--solo=computer] [--qualita=alta]
// Finestre, pulsanti e colpi sono quelli di chi gioca. Per non durare un quarto d'ora la prova sposta l'eroe da un posto all'altro e lascia poca vita a mostri e capi: le regole e i tempi veri si provano in packages/sim/src/cripta.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const R = fileURLToPath(new URL('../../../', import.meta.url)), { chromium } = createRequire(R + 'tools/scatta.mjs')('playwright'), { createServer } = await import('vite'), opz = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d, foto = process.argv.slice(2).find((a) => !a.startsWith('--')), solo = opz('solo', '');
const PORTA = 5231, server = await createServer({ root: R + 'apps/client', server: { port: PORTA, strictPort: true, hmr: false, watch: null }, logLevel: 'error', cacheDir: '/tmp/vite-b-cripta' }); await server.listen();
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let male = 0, fatte = 0;
try {
  for (const [nome, w, h, dita, extra] of [['computer', 1280, 720, false, ''], ['telefono-di-lato', 844, 390, true, '&tocco=1'], ['telefono-dritto', 390, 844, true, '&tocco=1&lingua=en']]) {
    if (solo && solo !== nome) continue; const en = extra.includes('lingua=en');
    const va = (che, si, altro = '') => { fatte++; if (!si) male++; console.log(si ? 'ok  ' : 'NO  ', nome + ': ' + che, si ? '' : altro); };
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: dita, deviceScaleFactor: dita ? 2 : 1 }), p = await c.newPage(); p.setDefaultTimeout(120000); p.on('pageerror', (e) => va('nessun errore di pagina', false, e.message + (e.stack ?? '').split('\n')[1])); p.on('console', (m) => m.type() === 'error' && !/ReadPixels|KHR_parallel|Failed to load resource/.test(m.text()) && va('nessun errore scritto', false, m.text().slice(0, 300)));
    await p.goto(`http://localhost:${PORTA}/?manuale=1&livello=20&via=via_lama&luogo=430,-405&pos=430,-405&qualita=${opz('qualita', dita ? 'media' : 'alta')}${extra}`, { timeout: 400000 }); await p.waitForFunction('window.PRONTO', null, { timeout: 400000 });
    const passo = (s = 0.05) => p.evaluate((s) => window.PASSO(s), s), testo = async (q) => ((await p.locator(q).count()) ? (await p.locator(q).first().innerText()).replace(/\s+/g, ' ') : ''), scatta = async (n) => { if (!dita) await p.mouse.move(5, 300); await passo(0.02); if (foto) await p.screenshot({ path: `${foto}/${nome}-${n}.png`, timeout: 120000 }); };
    const preme = async (q) => { const l = typeof q === 'string' ? p.locator(q) : q; await (dita ? l.first().tap() : l.first().click()); await passo(0.15); };
    /** aspetta una cosa facendo andare il gioco */ const finche = async (f, sec = 20, passi = 0.25) => { for (let i = 0; i * passi < sec; i++) { if (await p.evaluate(f)) return true; await passo(passi); } return p.evaluate(f); };
    await p.evaluate(() => {
      const V = window.VAELORA; window.IO = () => V.partita.filo.sim.mondo.giocatori.get(V.partita.io); window.MOSTRI_VIVI = () => V.partita.filo.sim.mondo.elenco.filter((e) => e.tipo === 'mostro' && !e.morto);
      window.STA = (x, z, dir = Math.PI) => { const e = window.IO(); Object.assign(e, { x, z, dir }); Object.assign(V.moto, { x, z, dir, y: 0 }); V.vista.giro = dir; e.vita = e.vitaMax; V.vista.taglia?.(); }; window.DEBOLI = (n) => { for (const m of window.MOSTRI_VIVI()) m.vita = Math.min(m.vita, n); };
      const M = V.motore, dipinge = M.disegna.bind(M); /* mentre si picchia non serve dipingere ogni passo */ window.DIPINGI = (si) => { M.disegna = si ? dipinge : () => {}; };
      window.STATO = null; V.partita.filo.allaRicezione((e) => { if (e.t === 'cripta' && e.stato) window.STATO = e.stato; });
      const s = V.partita.filo.sim.mondo; s.s.oggetti.dai(window.IO(), s.s.oggetti.crea('sigillo_della_cripta', {}));
    });
    // ------------------------------------------------ la porta
    await p.evaluate(() => window.STA(436, -413)); await passo(0.5); await passo(0.3); va('davanti alla porta c’è il pulsante', /Cripta|Crypt/.test(await testo('.azione.si')), await testo('.azione')); await scatta('1-porta');
    if (dita) await preme('.azione.si'); else { await p.keyboard.press('f'); await passo(0.3); } await passo(0.3);
    const f = await testo('.f-cripta'); va('la finestra dice chi, livello, sigillo e durata', /Aldric/.test(f) && /20/.test(f) && /12-18/.test(f) && /(ne hai|you have) 1/i.test(f), f); await scatta('2-finestra');
    va('niente esce dai lati', await p.evaluate(() => { const c = document.querySelector('.f-cripta .corpo'); return c.scrollWidth <= c.clientWidth + 1; }));
    await preme(p.locator('.f-cripta .bt.forte')); va('si è nella Cripta', await finche(() => window.VAELORA.passaggio.dentro, 5)); await p.waitForFunction('!window.VAELORA.passaggio.velato', null, { timeout: 200000 }); await passo(0.5);
    va('il Sigillo è speso', await p.evaluate(() => !window.IO().g.stato.borsa.some((o) => o?.id === 'sigillo_della_cripta'))); va('il riquadro dice la sala e il tempo', /(Ossari|Ossuar)/i.test(await testo('.riq-cripta')) && /(39|40):\d\d/.test(await testo('.riq-cripta')), await testo('.riq-cripta')); await scatta('3-scala');
    // ------------------------------------------------ gli Ossari
    await p.evaluate(() => { window.STA(-9, 50, -2.6); }); await passo(0.6); await passo(0.6); await scatta('4-ossari');
    const colpisci = async (fine, sec, n = 1) => { await p.evaluate(() => { window.DIPINGI(false); window.VAELORA.azione({ a: 'attacca', premuto: true }); }); let ok = false; for (let i = 0; i < sec * 2 && !ok; i++) { await p.evaluate((n) => { window.DEBOLI(n); const e = window.IO(); e.vita = e.vitaMax; const m = window.MOSTRI_VIVI().sort((a, b) => Math.hypot(a.x - e.x, a.z - e.z) - Math.hypot(b.x - e.x, b.z - e.z))[0]; if (m && Math.hypot(m.x - e.x, m.z - e.z) > 2.2) { const d = Math.atan2(m.x - e.x, m.z - e.z); window.STA(m.x - Math.sin(d) * 1.8, m.z - Math.cos(d) * 1.8, d); } }, n); await passo(0.5); ok = await p.evaluate(fine); } await p.evaluate(() => { window.DIPINGI(true); window.VAELORA.azione({ a: 'attacca', premuto: false }); }); return ok; };
    va('i tre ossari si spezzano a colpi veri', await colpisci(() => window.STATO.sala === 1, 420)); await passo(1.5); await p.evaluate(() => window.STA(4, 15.5, Math.PI)); await passo(0.6); await scatta('5-porta-aperta');
    // ------------------------------------------------ il Custode
    await p.evaluate(() => window.STA(1.5, -7)); await passo(1); await passo(0.5); va('la barra del capo c’è, con lo scudo intero', (await p.locator('.barra-capo.si.con-scudo .scudo i.si').count()) === 10, await testo('.barra-capo')); await scatta('6-custode');
    const vitaCustode = () => p.evaluate(() => { const c = window.VAELORA.partita.filo.sim.mondo.entita.get(window.STATO.capo); return c ? c.vita / c.vitaMax : 0; }); await colpisci(() => window.STATO.scudo?.colpi <= 4 || window.STATO.sala !== 1, 30, 1e9); va('con lo scudo su non perde vita', (await vitaCustode()) === 1); await scatta('7-scudo');
    va('dieci colpi rompono lo scudo', await colpisci(() => window.STATO.scudo?.colpi === 0 || window.STATO.sala !== 1, 30, 1e9)); await scatta('8-scudo-rotto'); va('il Custode cade e si apre il Trono', await colpisci(() => window.STATO.sala === 2, 40)); await passo(1.5);
    // ------------------------------------------------ il Re Sepolto
    await passo(3); await p.evaluate(() => window.STA(0, -56)); await passo(0.6); await passo(0.6); await scatta('9-trono');
    const re = () => p.evaluate(() => { const r = window.VAELORA.partita.filo.sim.mondo.entita.get(window.STATO.capo); return r && { x: r.x, z: r.z, q: r.vita / r.vitaMax }; });
    { const avvisi = p.evaluate(() => { window.CERCHI = []; window.VAELORA.partita.filo.allaRicezione((e) => { if (e.t === 'pericolo') window.CERCHI.push(JSON.stringify(e)); }); }); await avvisi; }
    await p.evaluate(() => { const r = window.VAELORA.partita.filo.sim.mondo.entita.get(window.STATO.capo); window.STA(r.x + 1, r.z + 6.5, Math.PI); window.VAELORA.azione({ a: 'attacca', premuto: true }); }); await passo(0.4); await p.evaluate(() => window.VAELORA.azione({ a: 'attacca', premuto: false }));
    va('il colpo a terra si annuncia col cerchio', await finche(() => { const e = window.IO(); e.vita = e.vitaMax; return window.CERCHI.length > 0; }, 25, 0.1), 'nessun preavviso'); await passo(0.75); await scatta('10-colpo-a-terra'); await passo(0.5); await scatta('11-impatto');
    await p.evaluate(() => { const r = window.VAELORA.partita.filo.sim.mondo.entita.get(window.STATO.capo); r.vita = r.vitaMax * 0.665; }); const servi = () => window.MOSTRI_VIVI().length >= 4; va('sotto il 66% arrivano tre servi', await colpisci(servi, 30, 1e9)); await passo(1); await scatta('12-servi');
    await p.evaluate(() => { const r = window.VAELORA.partita.filo.sim.mondo.entita.get(window.STATO.capo); r.vita = r.vitaMax * 0.255; }); va('sotto il 25% va in furia', await colpisci(() => window.STATO.furia === true, 40, 1e9)); await passo(0.6); await scatta('13-furia');
    va('il Re cade', await colpisci(() => !!window.STATO.fatta, 60)); await passo(2); const o = await testo('.riq-cripta'); va('il riquadro manda al forziere', /(forziere|chest)/i.test(o), o);
    // ------------------------------------------------ il premio
    await p.evaluate(() => window.STA(0.6, -67)); await passo(0.5); await passo(0.3); await scatta('14-forziere'); va('davanti al forziere c’è il pulsante', /(forziere|chest)/i.test(await testo('.azione.si')), await testo('.azione')); await preme('.azione.si'); await passo(0.3);
    va('tre pezzi fra cui scegliere', (await p.locator('.f-cripta_premio .uno').count()) === 3); await scatta('15-premio'); await preme(p.locator('.f-cripta_premio .uno').nth(1)); await scatta('16-scelto'); const prima = await p.evaluate(() => window.IO().g.stato.borsa.filter(Boolean).length); await preme(p.locator('.f-cripta_premio .bt.forte')); await passo(0.4);
    va('il pezzo raro è nella borsa', await p.evaluate((n) => window.IO().g.stato.borsa.filter(Boolean).length > n && window.IO().g.stato.borsa.some((o) => o && /_cripta$/.test(o.id) && o.rarita === 'raro'), prima)); va('il forziere è vuoto e la finestra chiusa', !(await p.locator('.f-cripta_premio').count())); await passo(0.5); await scatta('17-preso');
    // ------------------------------------------------ fuori
    await preme('.riq-cripta .bt'); await preme('.domanda .bt.forte'); va('si torna nella valle', await finche(() => !window.VAELORA.passaggio.dentro, 5)); await p.waitForFunction('!window.VAELORA.passaggio.velato', null, { timeout: 200000 }); await passo(0.6); await passo(0.4);
    va('si è alla porta', await p.evaluate(() => Math.hypot(window.VAELORA.moto.x - 436, window.VAELORA.moto.z + 421) < 20)); va('niente della Cripta resta sullo schermo', !(await p.locator('.riq-cripta,.barra-capo').count())); await scatta('18-fuori');
    const m = await p.evaluate(() => window.MISURE?.()?.manca); va('nessun testo mancante', !m?.length, JSON.stringify(m)); await c.close();
  }
} finally { await b.close(); await server.close(); }
console.log(`${fatte - male} prove riuscite su ${fatte}`); process.exitCode = male ? 1 : 0;
