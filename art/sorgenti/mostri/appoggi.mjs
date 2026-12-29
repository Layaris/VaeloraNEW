// Prova degli appoggi sul file consegnato: deforma la rete vera in ogni fotogramma e misura la quota delle suole. Se nel file mancano gli appoggi dichiarati la prova fallisce.
// Uso: node art/sorgenti/mostri/appoggi.mjs lupo [volpe ...]   Esce con errore se una zampa in appoggio e' staccata o affonda piu' di 8 mm, o se scivola piu' di 30 mm per appoggio.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const molt = (a, b) => { const r = new Float64Array(16); for (let c = 0; c < 4; c++) for (let i = 0; i < 4; i++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + i] * b[c * 4 + k]; r[c * 4 + i] = s; } return r; };
const trs = (t, q, s) => { const [x, y, z, w] = q; return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0, 2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0, 2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, t[0], t[1], t[2], 1]; };
const ZAMPE = ['ditaA_s', 'ditaA_d', 'ditaP_s', 'ditaP_d'], CHIAVI = ['As', 'Ad', 'Ps', 'Pd']; let male = 0;
for (const nome of process.argv.slice(2)) {
  const doc = await io.read(new URL(`../../../apps/client/public/modelli/mostri/${nome}.glb`, import.meta.url).pathname), R = doc.getRoot(), pelli = R.listSkins(), ossa = pelli.flatMap((k) => k.listJoints()), inv = pelli.flatMap((k) => k.listJoints().map((_, i) => k.getInverseBindMatrices().getElement(i, []))), padre = new Map(), extra = R.listNodes().map((n) => n.getExtras()).find((e) => e.appoggi) ?? {};
  for (const n of R.listNodes()) for (const f of n.listChildren()) padre.set(f, n);
  // ogni maglia usa la sua pelle: le ossa di tutte le pelli stanno in fila e gli indici partono dall'inizio della sua. I pezzi spenti (acc_...) non contano, a qualunque profondita' stiano
  const inizio = new Map(); { let o = 0; for (const k of pelli) { inizio.set(k, o); o += k.listJoints().length; } }
  const spento = (n) => { for (let x = n; x; x = padre.get(x)) if (x.getName().startsWith('acc_')) return true; return false; };
  const vert = []; for (const n of R.listNodes()) { if (!n.getMesh() || !n.getSkin() || spento(n)) continue; const o = inizio.get(n.getSkin()); for (const pr of n.getMesh().listPrimitives()) { if (pr.getMaterial()?.getName() === 'pelo') continue; const P = pr.getAttribute('POSITION'), J = pr.getAttribute('JOINTS_0'), W = pr.getAttribute('WEIGHTS_0'); for (let i = 0; i < P.getCount(); i++) vert.push([P.getElement(i, []), J.getElement(i, []).map((x) => x + o), W.getElement(i, [])]); } }
  const iZ = ZAMPE.map((z) => ossa.findIndex((o) => o.getName() === z));
  const gruppi = iZ.map((z) => vert.filter(([, j, w]) => j.some((x, k) => ossa[x] === ossa[z] && w[k] > 0.5))); console.log(`\n${nome}: ${vert.length} vertici controllati`);
  for (const an of R.listAnimations()) {
    const canali = an.listChannels().map((c) => ({ n: c.getTargetNode(), p: c.getTargetPath(), t: c.getSampler().getInput().getArray(), v: c.getSampler().getOutput() })), T = Math.max(...canali.map((c) => c.t[c.t.length - 1])), ap = extra.appoggi?.[an.getName()], manca = !ap || CHIAVI.some((k) => !ap[k]?.length) || !CHIAVI.some((k) => ap[k].includes('1')), N = ap?.As ? ap.As.length - 1 : Math.round(T * 30);
    let minimo = 9, dove = 0; const quote = [[], [], [], []], zeta = [[], [], [], []];
    for (let f = 0; f <= N; f++) {
      const t = f * T / N, loc = new Map(); for (const n of R.listNodes()) loc.set(n, { translation: n.getTranslation(), rotation: n.getRotation(), scale: n.getScale() });
      for (const c of canali) { let i = 0; while (i < c.t.length - 2 && c.t[i + 1] < t) i++; const u = c.t.length < 2 ? 0 : Math.min(1, Math.max(0, (t - c.t[i]) / (c.t[i + 1] - c.t[i]))), a = c.v.getElement(i, []), b = c.t.length < 2 ? a : c.v.getElement(i + 1, []); const s = c.p === 'rotation' && a.reduce((q, x, k) => q + x * b[k], 0) < 0 ? -1 : 1; let r = a.map((x, k) => x + (b[k] * s - x) * u); if (c.p === 'rotation') { const l = Math.hypot(...r); r = r.map((x) => x / l); } loc.get(c.n)[c.p] = r; }
      const mondo = new Map(), M = (n) => { if (mondo.has(n)) return mondo.get(n); const l = loc.get(n), m = trs(l.translation, l.rotation, l.scale), p = padre.get(n), r = p ? molt(M(p), m) : m; mondo.set(n, r); return r; };
      const B = ossa.map((o, i) => molt(M(o), inv[i])), punto = ([p, j, w], a) => { let s = 0; for (let k = 0; k < 4; k++) if (w[k] > 0) { const m = B[j[k]]; s += w[k] * (m[a] * p[0] + m[4 + a] * p[1] + m[8 + a] * p[2] + m[12 + a]); } return s; };
      for (const v of vert) { const y = punto(v, 1); if (y < minimo) { minimo = y; dove = f; } }
      gruppi.forEach((g, z) => { let y = 9; for (const v of g) y = Math.min(y, punto(v, 1)); quote[z].push(y); zeta[z].push(M(ossa[iZ[z]])[14]); });
    }
    let alto = 0, peggio = '', basso = 0, scivola = 0; const vel = an.getName() === 'cammina' ? extra.velocitaPasso : an.getName() === 'corre' ? extra.velocitaCorsa : an.getName() === 'trotta' ? extra.velocitaTrotto : 0, av = extra.avanza?.[an.getName()], strada = (t) => av ? av[2] * Math.min(Math.max(t - av[0], 0), av[1] - av[0]) : vel * t;   // avanza: dentro una mossa il server porta avanti la bestia (la carica)
    CHIAVI.forEach((k, z) => { let z0 = null; for (let f = 0; f <= N; f++) { if (ap?.[k]?.[f] === '1') { if (quote[z][f] > alto) { alto = quote[z][f]; peggio = `${k} al fotogramma ${f}`; } basso = Math.min(basso, quote[z][f]); const x = zeta[z][f] + strada(f * T / N); if (z0 === null) z0 = [x, x]; z0 = [Math.min(z0[0], x), Math.max(z0[1], x)]; scivola = Math.max(scivola, z0[1] - z0[0]); } else z0 = null; } });
    const mm = (x) => (x * 1000).toFixed(0), ok = !manca && alto < 0.008 && basso > -0.008 && minimo > -0.012 && scivola < 0.03; if (!ok) male++;
    if (manca) console.log(`  MALE ${an.getName().padEnd(9)} nel file mancano gli appoggi dichiarati (extras.appoggi)`); else console.log(`  ${ok ? 'ok ' : 'MALE'} ${an.getName().padEnd(9)} suole in appoggio da ${mm(basso)} a ${mm(alto)} mm${ok ? '' : ` (${peggio})`}, scivolano ${mm(scivola)} mm, punto piu' basso di tutto il corpo ${mm(minimo)} mm (fotogramma ${dove})`);
  }
}
process.exit(male ? 1 : 0);
