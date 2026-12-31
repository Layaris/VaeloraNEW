// Le armi in piedi nel prato, con la luce vera del gioco: per giudicarle fianco a fianco.
//   node tools/armi.mjs uscita.png spada_1,spada_5,spadone_10 [--cartella=/modelli/armi/] [--verso=90] [--h=700] [--ora=12.5]
import { createServer } from 'vite'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright'), [uscita = 'armi.png', nomi = 'spada_10'] = process.argv.slice(2).filter((a) => !a.startsWith('--')), opz = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d, lista = nomi.split(',');
const server = await createServer({ root: fileURLToPath(new URL('../apps/client', import.meta.url)), server: { port: 7000 + (process.pid % 700), hmr: false, watch: null }, logLevel: 'error', cacheDir: `/tmp/vite-armi-${process.pid % 700}` }); await server.listen();
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const h = +opz('h', 720), p = await b.newPage({ viewport: { width: Math.round(Math.max(400, lista.length * h * 0.24)), height: h } }); p.on('pageerror', (e) => console.log('ERRORE', e.message));
  await p.goto(`http://localhost:${server.config.server.port}/?classe=guerriero&qualita=alta&manuale=1&partita=0&interfaccia=0&giro=0&dir=0&pos=5,-144&comparse=0`); await p.waitForFunction('window.PRONTO', null, { timeout: 240000 });
  await p.evaluate(async ([lista, cart, verso, ora]) => {
    window.ORA = ora; PASSO(0.5); const { caricaModello } = await import('/src/grafica/carica.ts'), V = VAELORA, o = V.eroe.radice.position; V.eroe.radice.visible = false; let i = 0;
    for (const n of lista) { const g = (await caricaModello(`${cart}${n}.glb`)).scene.clone(true); g.traverse((m) => { if (/_l[12]$/.test(m.name)) m.visible = false; m.frustumCulled = false; }); const r = V.scena.children[0].clone ? new V.eroe.radice.constructor() : null; r.add(g); g.rotation.set(0, 0, 0); r.position.set(o.x + (i++ - (lista.length - 1) / 2) * 0.36, o.y + 1.1, o.z); r.rotation.y = verso * Math.PI / 180; V.scena.add(r); }
    window.TIENI = () => { const c = V.motore.camera, l = lista.length; c.position.set(o.x, o.y + 1.45, o.z + 3.9); c.lookAt(o.x, o.y + 1.45, o.z); c.fov = 22.5; c.near = 0.05; c.updateProjectionMatrix(); c.updateMatrixWorld(true); V.motore.disegna(); };
  }, [lista, opz('cartella', '/modelli/armi/'), +opz('verso', 0), +opz('ora', 12.5)]);
  await p.waitForTimeout(500); await p.evaluate(() => { PASSO(1 / 60); TIENI(); }); await p.screenshot({ path: uscita }); console.log(uscita);
} finally { await b.close(); await server.close(); }
