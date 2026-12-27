// Quanto pesa sullo schermo il campo delle Tre Torri pieno: 80 contro 80 veri (la simulazione, i finti, il client com'è), tutti attorno al Guado o sparsi sul campo. Come `npm run folla`, che misura la piazza e la caccia.
//   node tools/b/folla-guerra.mjs [--per=80] [--qualita=bassa,media,alta] [--scene=guado,sparsi] [--scatti=/tmp/x]
// Disegni e triangoli sono quelli veri, ombre comprese. I millisecondi sono di questo computer senza scheda grafica: valgono per il lavoro del processore, non per i fotogrammi al secondo di un telefono.
import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import { createServer } from 'vite';
const RADICE = fileURLToPath(new URL('../..', import.meta.url)), arg = (n, v) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? v, lista = (n, v) => arg(n, v).split(','), per = +arg('per', 80), scatti = arg('scatti', '');
const { chromium } = createRequire(RADICE + 'tools/scatta.mjs')('playwright'), server = await createServer({ root: RADICE + 'apps/client', server: { port: 6990 + (process.pid % 9), hmr: false, watch: null }, logLevel: 'error', cacheDir: arg('cache', `/tmp/vite-folla-guerra-${process.pid}`) }); await server.listen();
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  for (const q of lista('qualita', 'bassa,media,alta')) {
    const dita = q !== 'alta', p = await (await b.newContext({ viewport: dita ? { width: 844, height: 390 } : { width: 1280, height: 720 }, hasTouch: dita })).newPage(); p.setDefaultTimeout(600000); p.on('pageerror', (e) => console.log('ERRORE', e.message));
    await p.goto(`http://localhost:${server.config.server.port}/?manuale=1&guerra=${per}&livello=30&via=via_lama&luogo=0,8&pos=0,8&qualita=${q}${dita ? '&tocco=1' : ''}`); await p.waitForFunction('window.PRONTO');
    await p.evaluate(() => {
      const V = window.VAELORA, M = V.motore, dipinge = M.disegna.bind(M), T = (window.TEMPI = { sim: 0, disegno: 0 }); let si = true; window.DIPINGI = (x) => { si = x; }; M.disegna = (...a) => { if (!si) return; const t = performance.now(); dipinge(...a); T.disegno += performance.now() - t; };
      window.SIM = () => V.partita.filo.sim; window.IO = () => SIM().mondo.giocatori.get(V.partita.io); window.GENTE = () => [...SIM().mondo.giocatori.values()]; V.partita.filo.sim.mondo.s.guerra.prova({ iscrizione: 3, attesa: 3 });
      window.STA = (x, z, dir) => { const e = IO(); Object.assign(e, { x, z, dir }); Object.assign(V.moto, { x, z, dir }); V.vista.giro = dir; e.vita = e.vitaMax; V.vista.taglia?.(); };
    });
    const passi = async (n, dt = 1 / 30, ferma = 0) => { for (let i = 0; i < n; i += 10) { await p.evaluate(([k, dt]) => { DIPINGI(false); for (let i = 0; i < k; i++) PASSO(dt); DIPINGI(true); }, [Math.min(10, n - i), dt]); if (ferma) await p.waitForTimeout(ferma); } };
    await passi(20); await p.evaluate(() => { SIM().comando(IO().id, { t: 'guerra', op: 'x1', azione: 'partecipa' }); }); for (let i = 0; i < 60 && !(await p.evaluate(() => VAELORA.passaggio.guerra)); i++) await passi(10); await p.waitForFunction('!window.VAELORA.passaggio.velato'); await p.evaluate(() => { const S = SIM(), v = S.passo.bind(S); S.passo = () => { const e = IO(); if (e && !e.morto) { e.vita = e.vitaMax; e.g.invulnerabileFinoA = 1e9; } v(); }; } /* chi guarda non cade: la finestra scura coprirebbe la scena */
    ); await passi(150);
    for (const s of lista('scene', 'guado,sparsi')) {
      // tutti al Guado e in battaglia; oppure lasciati alle loro torri e visti dal mezzo
      if (s === 'guado') await p.evaluate(() => { let i = 0; for (const e of GENTE()) { if (e === IO()) continue; const a = (i * 2.399) % 6.283, r = 6 + Math.sqrt(i++ / 160) * 17; e.x = Math.sin(a) * r; e.z = Math.cos(a) * r; } STA(-3, 24, Math.PI); });
      else { await passi(900, 1 / 30); await p.evaluate(() => STA(0, 20, Math.PI)); }
      await passi(60, 1 / 30, 150); for (let i = 0; i < 12; i++) { await p.evaluate(() => VAELORA.motore.disegna()); await passi(5, 1 / 30, 150); }   // i corpi e i materiali arrivano a poco a poco
      if (s === 'guado') await p.evaluate(() => { let i = 0; for (const e of GENTE()) { if (e === IO() || e.morto) continue; const a = (i * 2.399) % 6.283, r = 6 + Math.sqrt(i++ / 160) * 17; e.x = Math.sin(a) * r; e.z = Math.cos(a) * r; } STA(-3, 24, Math.PI); });
      // si combatte: un nemico scelto davanti a me, col suo contorno acceso (guerra/contorno.ts), che pesa anche lui
      await p.evaluate(() => { window.SFIDA = () => { const e = IO(), V = VAELORA, d = V.vista.giro; let m = GENTE().find((q) => q.id === window.LUI && !q.morto); if (!m) { m = GENTE().filter((q) => q.squadra !== e.squadra && !q.morto && q.modello !== 'ninja' /* sotto il Velo della Notte sparisce davvero, contorno compreso */).sort((a, b) => Math.hypot(a.x - e.x, a.z - e.z) - Math.hypot(b.x - e.x, b.z - e.z))[0]; window.LUI = m?.id; } if (!m) return; m.vita = m.vitaMax; if (Math.hypot(m.x - e.x, m.z - e.z) > 7) { m.x = e.x + Math.sin(d) * 4; m.z = e.z + Math.cos(d) * 4; } V.partita.scegli(m.id); }; }); for (let i = 0; i < 20; i++) { await p.evaluate(() => SFIDA()); await passi(3, 1 / 30, 120); }
      await passi(20); let contorno = 0, peggio = { t: 0, d: 0 }, tot = [], dis = [], simu = [];
      for (let k = 0; k < 40; k++) {
        const m = await p.evaluate((k) => { const e = IO(); if (!e.morto) e.vita = e.vitaMax; SFIDA(); TEMPI.disegno = 0; const S = SIM(), v = S.passo; let sim = 0; S.passo = () => { const t = performance.now(); v(); sim += performance.now() - t; }; DIPINGI(k % 4 === 0); const t = performance.now(); PASSO(1 / 30); const tutto = performance.now() - t; S.passo = v; DIPINGI(true); return { ...(k % 4 === 0 && { m: MISURE(), c: VAELORA.passaggio.contorno?.costo ?? 0 }), tutto, sim, disegno: TEMPI.disegno }; }, k);
        if (m.m) { contorno = Math.max(contorno, m.c); peggio.t = Math.max(peggio.t, m.m.triangoli); peggio.d = Math.max(peggio.d, m.m.disegni); dis.push(m.disegno); } else { tot.push(m.tutto - m.sim); simu.push(m.sim); }
      }
      const mezzo = (l, k = 0.5) => l.sort((x, y) => x - y)[Math.floor(l.length * k)].toFixed(1), g = await p.evaluate(() => ({ attori: VAELORA.partita.regista.attori.size, veri: VAELORA.comparse.veri, vivi: GENTE().filter((e) => !e.morto).length, scala: MISURE().scala }));
      console.log(`${s} ${q} (${dita ? 'telefono' : 'computer'}): ${peggio.d} disegni, ${peggio.t.toLocaleString('it')} triangoli; attorno ${g.attori}, in piedi ${g.vivi}, con il corpo vero ${g.veri}; client senza disegno ${mezzo(tot)} ms (95%: ${mezzo(tot, 0.95)}, con i finti dentro), comandi di disegno ${mezzo(dis)} ms, scala ${g.scala}; contorno del bersaglio ${contorno} disegni, già contati`);
      if (scatti) { await p.evaluate(() => PASSO(0.02)); await p.screenshot({ path: `${scatti}/${s}-${q}.png` }); }
    }
    await p.context().close();
  }
} finally { await b.close(); await server.close(); }
process.exit(0);
