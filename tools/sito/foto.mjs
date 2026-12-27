// Le fotografie della facciata e della guida, scattate dentro al gioco vero: stesso posto, stessa ora, stessa camera ogni volta. Poi `node tools/sito/immagini.mjs <cartella>` le sviluppa.
//   npm run avvio    e in un altro terminale:   node tools/sito/foto.mjs http://localhost:5173 <cartella> [solo questi nomi…]
// Lento apposta (senza scheda video un'ora buona): i passi si fanno a schermo piccolo e solo l'ultimo in grande.
import { createRequire } from 'node:module'; import { mkdirSync } from 'node:fs'; const { chromium } = createRequire(import.meta.url)('playwright');
const [dove = 'http://localhost:5173', cartella = 'grezze', ...solo] = process.argv.slice(2); mkdirSync(cartella, { recursive: true });

/** le nuvole di oggi, da ferme e ingrandite, sembrano dipinte: qui il cielo resta pulito */ const PULITO = (V) => V.scena.traverse((o) => { const u = o.material?.uniforms; if (u?.n && u.sole && u.alto) { const c = document.createElement('canvas'); c.width = c.height = 4; const t = new u.n.value.constructor(c); t.needsUpdate = true; u.n.value = t; } });
/** al portale restano solo le due guardie */ const SOLE_GUARDIE = (V) => { for (const o of V.scena.getObjectByName('gente')?.children ?? []) { const no = o.name.startsWith('paesano_') && !/guardia_(sinistra|destra)$/.test(o.name); o.traverse((m) => { if (m.isMesh) m.layers.mask = no ? 0 : 1; }); } };
const BORGO = '?manuale&partita=0&qualita=alta&interfaccia=0&cam=1&classe=guerriero&arma=spadone_38', PIETRA = '&manuale&partita=0&qualita=alta&interfaccia=0&pos=-60,-260&dir=3.14&arma=spadone_38&cadetra=0.2&lontana=8', CRIPTA = '?mappa=cripta&manuale&partita=0&qualita=alta&interfaccia=0';
/** via: indirizzo; a: l'eroe [x, z, verso]; cam: da dove, verso dove, campo; relativa: la camera segue l'eroe; ora e tempo del mondo; passi prima dello scatto */
const alba = { via: BORGO, ora: 5.33, tempo: 'nebbia', prepara: [SOLE_GUARDIE], passi: 20 }, valle = { via: BORGO, a: [0, 60, 0], cam: [-20, 16, 70, 30, 22, -200, 36], tempo: 'sereno', passi: 14 }, forgia = (g) => ({ via: `${CRIPTA}&arma=spada_10&piuArma=${g}&pos=0,36&dir=3.14`, cam: [1.42, 1.12, 34.05, 1.08, 1.28, 35.6, 34], misura: [2048, 1152], passi: 64 }), pietra = (id, ora) => ({ via: `?pietra=${id}${PIETRA}`, relativa: true, senzaEroe: true, cam: [-1.2, 0.9, -1.2, 0.2, 1.75, -9, 44], ora, tempo: 'nebbia', prepara: [PULITO], misura: [1200, 960], passi: 275 });
export const FOTO = {
  casa: { ...alba, a: [5, -7.6, 3.14], cam: [4.3, 1.55, 4.6, -2.6, 5, -26, 34] }, 'casa-dritta': { ...alba, a: [5.4, -7.6, 3.14], cam: [5, 1.5, 5.4, 5.1, 6.2, -26, 54], misura: [1080, 2160] },
  // il palco è lo sfondo della creazione: la camera è scritta anche in apps/client/src/sito/palco.ts (PRESA) e devono restare uguali
  palco: { ...alba, a: [60, 60, 0], cam: [5.2, 1.25, 5.4, 5.6, 1.62, -26, 34], misura: [2400, 1350] }, 'palco-dritto': { ...alba, a: [60, 60, 0], cam: [5.2, 1.25, 5.4, 5.6, 1.62, -26, 46], misura: [1080, 2160] },
  // i due regni: chi li serve, di spalle, davanti a casa sua. L'eroe di Solenne sta a due quinti della foto, quello di Umbrar a quattro quinti: la pagina ne mostra la parte sinistra e la destra
  'regno-solenne': { via: BORGO + '&regno=solenne', a: [5, -60, 2.8], relativa: true, cam: [-0.5, 1.4, 2.6, 6.6, 5, -20, 38], ora: 6.95, tempo: 'sereno', passi: 74 },
  'regno-umbrar': { via: BORGO.replace('guerriero', 'eclissario').replace('spadone', 'spada') + '&regno=umbrar', a: [4.5, -34, 2.9], relativa: true, cam: [0.45, 1.2, 2.66, -10.3, 4.2, -14.2, 40], ora: 20.3, tempo: 'nebbia', passi: 64 },
  'valle-giorno': { ...valle, ora: 6.62 }, 'valle-notte': { ...valle, ora: 20.4 },
  pietra: { ...pietra('brace', 20.2), senzaEroe: false, cam: [-1.9, 0.8, 3.6, -0.6, 1.35, -11, 33], misura: [2560, 1440] }, 'pietra-dritta': { ...pietra('brace', 20.2), cam: [-1.2, 0.8, 1.6, 0.1, 1, -9, 62], misura: [1080, 2160] },
  ...Object.fromEntries([['brace', 20.2], ['branco', 5.33], ['zanna', 5.33], ['osso', 5.33], ['crepuscolo', 20.2]].map(([id, ora]) => ['pietra-' + id, pietra(id, ora)])),
  cripta: { via: CRIPTA + '&arma=spadone_38', cam: [-0.8, 2.988, 39, 0, 2.988, 31, 48], passi: 65 }, ...Object.fromEntries([0, 7, 8, 9].map((g) => ['lama-' + g, forgia(g)])),
};
/** le quattro classi si fotografano sul palco: classe, corpo, arma, quanto è girata, e il riquadro in cui sta */
const CLASSI = { guerriero: ['m', 'spadone', 0.1, 0, 150, 1700], ninja: ['m', 'pugnali', -0.5, 0, 60, 1750], eclissario: ['m', 'spada', 0.25, 0, 60, 1750], sciamana: ['f', 'ventaglio', -0.2, 150, 90, 1750] };
if (process.argv[1]?.endsWith('foto.mjs')) {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), vuole = (n) => !solo.length || solo.includes(n);
  for (const [nome, f] of Object.entries(FOTO)) if (vuole(nome)) {
    const p = await b.newPage({ viewport: { width: 640, height: 400 } }), [w, h] = f.misura ?? [2560, 1440]; await p.goto(`${dove}/${f.via}`); await p.waitForFunction('window.PRONTO', null, { timeout: 600000 });
    await p.evaluate(({ f, prepara }) => { const V = window.VAELORA, vista = V.vista.aggiorna.bind(V.vista); if (f.a) [V.moto.x, V.moto.z, V.moto.dir] = f.a; if (f.ora) window.ORA = f.ora; if (f.tempo) window.TEMPO = f.tempo; if (f.senzaEroe) V.eroe.radice.visible = false; for (const q of prepara) new Function('V', `(${q})(V)`)(V);
      const c = [...f.cam], base = f.relativa ? (f.a && window.PASSO(1 / 30), [V.moto.x, V.eroe.radice.position.y, V.moto.z]) : [0, 0, 0]; for (let i = 0; i < 6; i++) c[i] += base[i % 3]; V.vista.aggiorna = (...a) => { vista(...a); const k = V.motore.camera; k.position.set(c[0], c[1], c[2]); k.lookAt(c[3], c[4], c[5]); if (k.fov !== c[6]) { k.fov = c[6]; k.updateProjectionMatrix(); } };
      const M = V.motore, d = M.disegna; M.disegna = () => {}; for (let i = 0; i < f.passi - 4; i++) window.PASSO(1 / 30); M.disegna = d; for (let i = 0; i < 4; i++) window.PASSO(1 / 30); }, { f: { ...f, prepara: undefined }, prepara: (f.prepara ?? []).map(String) });
    await p.setViewportSize({ width: w, height: h }); await p.evaluate(() => { dispatchEvent(new Event('resize')); window.PASSO(1 / 30); }); await p.screenshot({ path: `${cartella}/${nome}.png`, timeout: 600000 }); await p.close(); console.log('fatta', nome);
  }
  for (const [id, [corpo, arma, giro, x, y, alto]] of Object.entries(CLASSI)) if (vuole('classe-' + id)) {
    const p = await b.newPage({ viewport: { width: 1100, height: 1500 } }); await p.goto(dove + '/prove-sito/palco.html'); await p.waitForFunction('window.PALCO', null, { timeout: 300000 });
    await p.evaluate(async ({ id, corpo, arma, giro, x, y, alto }) => { const P = window.PALCO; P.quadro({ x, y, w: 1100, h: alto }); await P.mostra({ classe: id, corpo, regno: 'solenne', fattezze: { volto: 0, capelli: 0, tinta: 0, pelle: 0 } }, arma, false); P.vicino(false); P.gira(giro); for (let i = 0; i < 34; i++) P.passo(1 / 20, false); P.passo(0.03); }, { id, corpo, arma, giro, x, y, alto }); await p.screenshot({ path: `${cartella}/classe-${id}.png`, timeout: 300000 }); await p.close(); console.log('fatta', id);
  }
  await b.close();
}
