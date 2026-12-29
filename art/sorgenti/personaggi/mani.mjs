// Le mani viste da vicino: ombra vera tra le dita, pieghe alle falangi, nocche e polpastrelli più rosei. È un colore per punto, scritto nella rete: nessuna immagine in più, le immagini restano byte per byte.
//   node art/sorgenti/personaggi/mani.mjs [corpo,corpo…] [cartella dei modelli]      (si può ripetere: riparte sempre da capo)
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'; import { fileURLToPath } from 'node:url'; import { statSync } from 'node:fs';
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const CORPI = (process.argv[2] ?? 'ninja,ninja_f,eclissario,eclissario_f,sciamana,sciamana_f,guerriera,guerriero').split(','), P = process.argv[3] ?? fileURLToPath(new URL('../../../apps/client/public/modelli/personaggi', import.meta.url)), io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const per = (m, p, w = 1) => [0, 1, 2].map((r) => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r] * w), molt = (a, b) => { const o = []; for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = [0, 1, 2, 3].reduce((s, k) => s + a[k * 4 + r] * b[c * 4 + k], 0); return o; };
const croce = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unita = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }, meno = (a, b) => a.map((v, i) => v - b[i]), piu = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), lis = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, campana = (x, l) => Math.exp(-(x * x) / (l * l));
const DITA = ['index', 'middle', 'ring', 'pinky', 'thumb'], RAGGI = 96, LONTANO = 0.045;
/** direzioni sparse su mezza sfera, più fitte verso il centro (coseno) */
const VERSI = Array.from({ length: RAGGI }, (_, i) => { const u = (i + .5) / RAGGI, a = i * 2.399963, r = Math.sqrt(u); return [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - u)]; });
function colpisce(o, d, t) { const p = croce(d, t.e2), k = dot(t.e1, p); if (Math.abs(k) < 1e-12) return false; const s = meno(o, t.a), u = dot(s, p) / k; if (u < 0 || u > 1) return false; const q = croce(s, t.e1), v = dot(d, q) / k; if (v < 0 || u + v > 1) return false; const x = dot(t.e2, q) / k; return x > 1e-4 && x < LONTANO; }
function mani(d) {
  const R = d.getRoot(), skin = R.listSkins()[0], J = skin.listJoints(), N = J.map((n) => n.getName()), H = (n) => { const i = N.indexOf(n); return i < 0 ? null : J[i].getWorldMatrix().slice(12, 15); }; let n = 0;
  for (const p of R.listMeshes().flatMap((m) => m.listPrimitives())) {
    if (p.getMaterial().getAlphaMode() !== 'OPAQUE') continue; const A = p.getAttribute('POSITION'), L = p.getAttribute('NORMAL'), W = p.getAttribute('WEIGHTS_0'), Jn = p.getAttribute('JOINTS_0'), I = p.getIndices().getArray(), conta = A.getCount(), col = new Uint8Array(conta * 4).fill(255);
    const Ms = J.map((j, i) => molt(j.getWorldMatrix(), skin.getInverseBindMatrices().getElement(i, []))); let toccati = 0;
    for (const l of ['l', 'r']) {
      const mia = new Uint8Array(conta), Q = new Array(conta), B = new Array(conta); const e4 = [];
      for (let i = 0; i < conta; i++) { const w = W.getElement(i, []), j = Jn.getElement(i, []); let s = 0; w.forEach((v, k) => { if (v > 0 && new RegExp(`^(hand|${DITA.join('|')})(_|$)`).test(N[j[k]]) && N[j[k]].endsWith('_' + l)) s += v; }); if (s < .35) continue; mia[i] = 1; const k = w.indexOf(Math.max(...w)), M = Ms[j[k]]; Q[i] = per(M, A.getElement(i, [])); B[i] = unita(per(M, L.getElement(i, []), 0)); }
      const T = []; for (let t = 0; t < I.length; t += 3) if (mia[I[t]] && mia[I[t + 1]] && mia[I[t + 2]]) { const a = Q[I[t]]; T.push({ a, e1: meno(Q[I[t + 1]], a), e2: meno(Q[I[t + 2]], a) }); } if (!T.length) continue;
      const scala = Math.hypot(...meno(H('middle_01_' + l), H('hand_' + l))) / .095, h = H('hand_' + l), lungo = unita(meno(H('middle_01_' + l), h)), largo = unita(meno(H('index_01_' + l), H('pinky_01_' + l)));
      // il dorso: perpendicolare al palmo; dalla parte opposta a dove si piegano le dita
      let dorso = unita(croce(lungo, largo)); const piega = meno(piu(H('middle_03_' + l), H('ring_03_' + l)), piu(H('middle_02_' + l), H('ring_02_' + l))), base = meno(piu(H('middle_02_' + l), H('ring_02_' + l)), piu(H('middle_01_' + l), H('ring_01_' + l))); if (dot(unita(piega), dorso) - dot(unita(base), dorso) > 0) dorso = dorso.map((v) => -v);
      const memoria = new Map();
      for (let i = 0; i < conta; i++) { if (!mia[i]) continue; const q = Q[i], nn = B[i], chiave = [...q, ...nn].map((v) => Math.round(v * 2e3)).join(); let f = memoria.get(chiave);
        if (!f) {
          const x = unita(croce(nn, Math.abs(nn[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), y = croce(nn, x), o = piu(q, nn, 6e-4); let presi = 0; for (const v of VERSI) { const u = piu(piu(piu([0, 0, 0], x, v[0]), y, v[1]), nn, v[2]); if (T.some((t) => colpisce(o, u, t))) presi++; }
          const chiuso = presi / RAGGI, ombra = 1 - .62 * Math.min(1, chiuso * 1.15); // tra le dita
          const w = W.getElement(i, e4), j = Jn.getElement(i, []), capo = N[j[w.indexOf(Math.max(...w))]], dito = DITA.find((g) => capo.startsWith(g)); let piegaOmbra = 0, rosa = 0; const su = dot(nn, dorso);
          // nocche: la fila in cima al palmo, sul dorso
          for (const g of DITA) { const c = H(`${g}_01_${l}`); if (g === 'thumb') continue; const dd = Math.hypot(...meno(q, c)) / scala; rosa = Math.max(rosa, campana(dd, .017) * lis(.15, .7, su)); }
          if (dito) { const o1 = H(`${dito}_01_${l}`), o2 = H(`${dito}_02_${l}`), o3 = H(`${dito}_03_${l}`); if (o2 && o3) { const u2 = unita(meno(o3, o2)), r = q, fine = unita(meno(o3, o2)), lato = dito === 'thumb' ? 0 : su;
            for (const [c, u] of [[o2, unita(meno(o3, o1))], [o3, u2]]) { const t = dot(meno(r, c), u) / scala; piegaOmbra = Math.max(piegaOmbra, campana(t, .0035) * (lato > 0 ? .55 : .8)); rosa = Math.max(rosa, campana(t, .008) * .8 * lis(-.1, .6, lato)); }
            const t3 = dot(meno(r, o3), fine) / scala; rosa = Math.max(rosa, lis(.008, .020, t3) * .75); } }
          const k = ombra * (1 - .20 * piegaOmbra); f = [k * (1 - .02 * rosa), k * (1 - .115 * rosa - .10 * chiuso), k * (1 - .10 * rosa - .12 * chiuso)]; memoria.set(chiave, f); }
        // dal polso in su si torna piano al colore di prima
        const giu = lis(-.015, .030, dot(meno(q, h), lungo) / scala); for (let c = 0; c < 3; c++) col[i * 4 + c] = Math.round(255 * (1 - giu * (1 - f[c]))); toccati++; }
    }
    if (!toccati) continue; n += toccati; const prima = p.getAttribute('COLOR_0'); p.setAttribute('COLOR_0', d.createAccessor().setType('VEC4').setArray(col).setNormalized(true).setBuffer(R.listBuffers()[0])); prima?.dispose();
  }
  return n;
}
/** Le donne coi guanti a mezze dita: la punta del pollice era rimasta dipinta come il guanto. Prende la pelle del dorso dell'indice; dove comincia, i punti si sdoppiano. */
const POLLICI = ['ninja_f', 'eclissario_f', 'guerriera'];
function pollici(d) {
  const R = d.getRoot(), skin = R.listSkins()[0], J = skin.listJoints(), N = J.map((n) => n.getName()), H = (n) => J[N.indexOf(n)].getWorldMatrix().slice(12, 15), Ms = J.map((j, i) => molt(j.getWorldMatrix(), skin.getInverseBindMatrices().getElement(i, []))); let n = 0;
  for (const p of R.listMeshes().flatMap((m) => m.listPrimitives())) {
    if (p.getMaterial().getAlphaMode() !== 'OPAQUE' || p.getExtras().pollici) continue; const A = p.getAttribute('POSITION'), W = p.getAttribute('WEIGHTS_0'), Jn = p.getAttribute('JOINTS_0'), U = p.getAttribute('TEXCOORD_0'), conta = A.getCount(), nuova = new Map();
    for (const l of ['l', 'r']) { const punta = (dito) => { const o1 = H(`${dito}_01_${l}`), o2 = H(`${dito}_02_${l}`), o3 = H(`${dito}_03_${l}`), u = unita(meno(o3, o2)), lato = unita(croce(meno(o2, o1), meno(o3, o2))), su = croce(lato, u), g = []; for (let i = 0; i < conta; i++) { const w = W.getElement(i, []), j = Jn.getElement(i, []), k = w.indexOf(Math.max(...w)); if (N[j[k]] !== `${dito}_03_${l}`) continue; const q = meno(per(Ms[j[k]], A.getElement(i, [])), o3), s = dot(q, u); if (s < (dito === 'thumb' ? -.003 : .004)) continue; g.push({ i, s, a: Math.atan2(dot(q, lato), dot(q, su)), r: Math.hypot(dot(q, lato), dot(q, su)) }); } const m = Math.max(...g.map((v) => v.s)); g.forEach((v) => { v.s = v.s / m; }); return g; };
      const da = punta('index'), a = punta('thumb'); if (!da.length || !a.length) continue; /* un punto in mezzo al dorso, lontano dalle cuciture dell'immagine: la pelle lì è liscia */ const mira = da.slice().sort((x, y) => Math.abs(x.s - .5) + Math.abs(x.a) * .4 - Math.abs(y.s - .5) - Math.abs(y.a) * .4)[0], c = U.getElement(mira.i, []); for (const v of a) nuova.set(v.i, [c[0] + Math.sin(v.a) * .0025, c[1] + (v.s - .5) * .004]); }
    if (!nuova.size) continue; const I = p.getIndices().getArray(), mista = [], F = Array.from(I), doppi = new Map(); for (let k = 0; k < I.length; k += 3) { const m = [0, 1, 2].filter((x) => nuova.has(I[k + x])); if (m.length && m.length < 3) for (const x of m) mista.push(k + x); }
    for (const k of mista) { const i = I[k]; if (!doppi.has(i)) doppi.set(i, conta + doppi.size); F[k] = doppi.get(i); } const chi = [...doppi.keys()], buf = R.listBuffers()[0];
    for (const s of p.listSemantics()) { const o = p.getAttribute(s), v = o.getArray(), k = o.getElementSize(), x = new v.constructor((conta + chi.length) * k); x.set(v.subarray(0, conta * k)); chi.forEach((i, y) => { for (let c = 0; c < k; c++) x[(conta + y) * k + c] = v[i * k + c]; }); p.setAttribute(s, d.createAccessor().setType(o.getType()).setArray(x).setNormalized(o.getNormalized()).setBuffer(buf)); if (o.listParents().every((q) => q.propertyType === 'Root')) o.dispose(); }
    const V = p.getAttribute('TEXCOORD_0'); nuova.forEach((uv, i) => V.setElement(i, uv)); const vecchi = p.getIndices(); p.setIndices(d.createAccessor().setType('SCALAR').setArray(new (conta + chi.length > 65535 ? Uint32Array : Uint16Array)(F)).setBuffer(buf)); if (vecchi.listParents().every((q) => q.propertyType === 'Root')) vecchi.dispose(); p.setExtras({ ...p.getExtras(), pollici: 1 }); n += nuova.size; }
  return n;
}
for (const c of CORPI) for (const l of [0, 1]) { const f = `${P}/${c}_l${l}.glb`, d = await io.read(f), prima = statSync(f).size, po = POLLICI.includes(c) ? pollici(d) : 0, n = mani(d); if (!n) throw new Error('mani non trovate: ' + c); await io.write(f, d); console.log(c, l, n, 'punti', po ? `pollici ${po}` : '', prima, '->', statSync(f).size); }
