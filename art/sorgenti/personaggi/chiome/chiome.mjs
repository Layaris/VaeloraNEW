// Le chiome di Ninja, Eclissario e Sciamana, uomo e donna, rifatte a ciocche larghe (30/12/2026): si aprono i file del gioco, si tolgono le ciocche di prima e si cuciono quelle nuove. Le immagini restano byte per byte.
//   node art/sorgenti/personaggi/chiome/chiome.mjs estrai <corpo> <cartella>      testa e vestiti a riposo, in metri, per chiome.py
//   node art/sorgenti/personaggi/chiome/chiome.mjs taglio <corpo> <cartella> <n>  mette in tagli_<corpo>.glb il taglio corto di chiome.py (… corto): eclissario 1, ninja 2, sciamana 1
//   node art/sorgenti/personaggi/chiome/chiome.mjs cuci <corpo> <cartella> [nome del file]   mette nei tre livelli quello che chiome.py ha fatto (si può ripetere); l'armatura pesante ha la stessa testa: pesante_n, _nf, _e, _ef, _s, _sf
// Poi va sempre ripassato mani.mjs. I capelli si riconoscono dal posto nell'immagine, come fa il gioco (personaggi/tagli.ts).
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'; import { fileURLToPath } from 'node:url'; import { readFileSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const [fare, corpo, lav, nome = corpo] = process.argv.slice(2), P = fileURLToPath(new URL('../../../../apps/client/public/modelli/personaggi', import.meta.url)), io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const molt = (a, b) => { const o = []; for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = [0, 1, 2, 3].reduce((s, k) => s + a[k * 4 + r] * b[c * 4 + k], 0); return o; }, per = (m, p, w = 1) => [0, 1, 2].map((r) => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r] * w);
const unita3 = (v) => { const l = Math.hypot(...v) || 1; return v.map((y) => y / l); };
/** inversa di una matrice affine */
const inversa = (m) => { const [a, b, c, , d, e, f, , g, h, i, , x, y, z] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = a * A + b * B + c * C, r = [A / D, (c * h - b * i) / D, (b * f - c * e) / D, 0, B / D, (a * i - c * g) / D, (c * d - a * f) / D, 0, C / D, (b * g - a * h) / D, (a * e - b * d) / D, 0]; return [...r, -(r[0] * x + r[4] * y + r[8] * z), -(r[1] * x + r[5] * y + r[9] * z), -(r[2] * x + r[6] * y + r[10] * z), 1]; };
/** chi ha i capelli a schede con i fili disegnati (fili.py) li tiene in un posto suo dell'immagine, scritto nei file */ const EX = (await io.read(`${P}/tagli_${corpo}.glb`)).getRoot().listScenes()[0].getExtras(), FILI = EX.fili;
const via = FILI ? EX.via.slice(0, -1) : EX.via, MASSA = via[0], /* le ciocche hanno il pezzo d'immagine più largo; il resto sono legacci e fermagli */ CAPELLI = via.slice(1).reduce((a, q) => (q[2] - q[0] > a[2] - a[0] ? q : a)), LEGACCI = via.slice(1).filter((q) => q !== CAPELLI), sta = (q, u) => u[0] >= q[0] && u[0] <= q[2] && u[1] >= q[1] && u[1] <= q[3];
/** dalla rete ai metri del corpo a riposo: con la donna si toglie la scala dello scheletro, così le misure sono quelle dei sorgenti */
const metri = (d, p) => { const s = d.getRoot().listSkins()[0], J = s.listJoints(), i = J.findIndex((n) => n.getName() === 'head'), k = d.getRoot().listNodes().find((n) => n.getName() === 'scheletro')?.getScale()[0] ?? 1; return { M: molt([1 / k, 0, 0, 0, 0, 1 / k, 0, 0, 0, 0, 1 / k, 0, 0, 0, 0, 1], molt(J[i].getWorldMatrix(), s.getInverseBindMatrices().getElement(i, []))), J: J.map((n) => n.getName()) }; };
/** legacci e fermagli: si tolgono o si spostano (millimetri: x di lato, avanti, su). Quanto si è già spostato resta scritto nella rete, così si può ripetere */
function pezzi(d, p, C) {
  const U = p.getAttribute('TEXCOORD_0'), A = p.getAttribute('POSITION'), { M } = metri(d, p), giu = inversa(M), e = p.getExtras(), gia = e.chioma ?? {}, u = [], v = []; let I = Array.from(p.getIndices().getArray());
  for (const [k, c] of Object.entries(C)) { const z = LEGACCI[+k]; if (c === 'via') { I = I.filter((_, i, a) => { const t = i - i % 3; return ![0, 1, 2].every((q) => sta(z, U.getElement(a[t + q], u))); }); continue; }
    if (c.d) { if (gia[k] === 'posa') { console.log('fermaglio già posato: per rifarlo si riparte dal file di prima'); continue; } const cella = (T, y) => { const i = Math.min(T.length - 2, Math.max(0, Math.floor((y - T[0]) / (T[1] - T[0])))); return [i, Math.min(1, Math.max(0, (y - T[i]) / (T[1] - T[0])))]; };
      for (let i = 0; i < U.getCount(); i++) if (sta(z, U.getElement(i, u))) { const q = per(M, A.getElement(i, v)), [a, f] = cella(c.z, q[1] * 1e3), [b, g] = cella(c.x, q[0] * 1e3), D = c.d; q[2] += ((D[a][b] * (1 - g) + D[a][b + 1] * g) * (1 - f) + (D[a + 1][b] * (1 - g) + D[a + 1][b + 1] * g) * f) / 1e3; A.setElement(i, per(giu, q)); } gia[k] = 'posa'; continue; }
    const da = gia[k] ?? [0, 0, 0], s = [0, 2, 1].map((q) => (c[q] - da[q]) / 1e3); for (let i = 0; i < U.getCount(); i++) if (sta(z, U.getElement(i, u))) A.setElement(i, per(giu, per(M, A.getElement(i, v)).map((x, q) => x + s[q]))); gia[k] = c; }
  p.setExtras({ ...e, chioma: gia }); p.getIndices().setArray(new (p.getIndices().getArray().constructor)(I));
}
if (fare === 'estrai') {
  mkdirSync(lav, { recursive: true }); const d = await io.read(`${P}/${corpo}_l0.glb`), o = { via, fili: FILI, pezzi: [] };
  for (const m of d.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
    const { M, J } = metri(d, p), A = p.getAttribute('POSITION'), U = p.getAttribute('TEXCOORD_0'), W = p.getAttribute('WEIGHTS_0'), Jn = p.getAttribute('JOINTS_0'), I = Array.from(p.getIndices().getArray()), v = [], uv = [], capo = [], braccio = [];
    for (let i = 0; i < A.getCount(); i++) { v.push(...per(M, A.getElement(i, [])).map((x) => +x.toFixed(6))); uv.push(...U.getElement(i, []).map((x) => +x.toFixed(5))); const w = W.getElement(i, []), j = Jn.getElement(i, []); let t = 0, b = 0; for (let k = 0; k < 4; k++) { if (J[j[k]] === 'head' || J[j[k]] === 'neck_01') t += w[k]; if (/^(hand|lowerarm|index|middle|ring|pinky|thumb)/.test(J[j[k]])) b += w[k]; } capo.push(+t.toFixed(3)); braccio.push(+b.toFixed(3)); }
    o.pezzi.push({ nome: m.getName(), opaco: p.getMaterial().getAlphaMode() === 'OPAQUE', v, uv, f: I, capo, braccio });
  }
  writeFileSync(`${lav}/corpo.json`, JSON.stringify(o)); console.log(corpo, o.pezzi.map((p) => `${p.nome} ${p.f.length / 3}`).join(', '));
} else if (fare === 'taglio') {
  // un taglio in più (tagli_<corpo>.glb): si cambiano solo le ciocche del nodo taglio_<n>; i legacci restano. Si può ripetere
  const file = `${P}/tagli_${corpo}.glb`, prima = statSync(file).size, d = await io.read(file), R = d.getRoot(), n = process.argv[5] ?? '1';
  for (const l of [0, 1, 2]) {
    const nodo = R.listNodes().find((q) => q.getName() === `taglio_${n}_l${l}`), s = nodo.getSkin(), J = s.listJoints().map((q) => q.getName()), p = nodo.getMesh().listPrimitives().find((q) => q.getMaterial().getAlphaMode() !== 'OPAQUE'), G = JSON.parse(readFileSync(`${lav}/corto_l${l}.json`, 'utf8')).capelli, N = G.v.length / 3, buf = R.listBuffers()[0], B = s.getInverseBindMatrices(), i = J.indexOf('head'), k = R.listNodes().find((q) => q.getName() === 'scheletro')?.getScale()[0] ?? 1;
    const M = molt([1 / k, 0, 0, 0, 0, 1 / k, 0, 0, 0, 0, 1 / k, 0, 0, 0, 0, 1], molt(s.listJoints()[i].getWorldMatrix(), B.getElement(i, []))), giu = inversa(M), V = []; for (let q = 0; q < N; q++) V.push(per(giu, G.v.slice(q * 3, q * 3 + 3)));
    if (V.some((q) => q.some((y) => Math.abs(y) > (l > 1 ? 1.006 : 1.002)))) throw new Error('fuori scala: il taglio esce dalla misura del file');
    for (const nome of p.listSemantics()) { const a = p.getAttribute(nome), T = a.getArray().constructor, e = a.getElementSize(), x = new T(N * e), max = { Int16Array: 32767, Uint16Array: 65535, Int8Array: 127, Uint8Array: 255 }[T.name], met = (o, y) => { x[o] = a.getNormalized() ? Math.round(y * max) : y; };
      for (let q = 0; q < N; q++) { if (nome === 'POSITION') V[q].forEach((y, c) => met(q * e + c, Math.max(-1, Math.min(1, y)))); else if (nome === 'NORMAL') unita3(per(giu, G.n.slice(q * 3, q * 3 + 3), 0)).forEach((y, c) => met(q * e + c, y)); else if (nome === 'TEXCOORD_0') for (let c = 0; c < 2; c++) met(q * e + c, G.uv[q * 2 + c]); else if (nome === 'JOINTS_0') for (let c = 0; c < 4; c++) x[q * e + c] = G.p[q][c] ? J.indexOf(G.p[q][c][0]) : 0; else if (nome === 'WEIGHTS_0') { let r = 255; for (let c = 3; c > 0; c--) { const w = G.p[q][c] ? Math.round(G.p[q][c][1] * 255) : 0; r -= w; x[q * e + c] = w; } x[q * e] = r; } }
      p.setAttribute(nome, d.createAccessor().setType(a.getType()).setArray(x).setNormalized(a.getNormalized()).setBuffer(buf)); if (a.listParents().every((q) => q.propertyType === 'Root')) a.dispose(); }
    const I = p.getIndices(); p.setIndices(d.createAccessor().setType('SCALAR').setArray(new Uint16Array(G.f)).setBuffer(buf)); if (I.listParents().every((q) => q.propertyType === 'Root')) I.dispose();
  }
  await io.write(file, d); console.log(corpo, 'taglio', n, prima, '->', statSync(file).size);
} else for (const l of [0, 1, 2]) {
  const file = `${P}/${nome}_l${l}.glb`, prima = statSync(file).size, d = await io.read(file), R = d.getRoot(), buf = R.listBuffers()[0], C = JSON.parse(readFileSync(`${lav}/chioma_l${l}.json`, 'utf8')); let tolti = 0;
  for (const m of R.listMeshes()) for (const p of m.listPrimitives()) {
    const opaco = p.getMaterial().getAlphaMode() === 'OPAQUE', U = p.getAttribute('TEXCOORD_0'), I = p.getIndices().getArray(), u = [], F = []; if (!/^guerriero/.test(m.getName())) continue; if (opaco) { pezzi(d, p, C.pezzi ?? {}); continue; } const Z = [MASSA, CAPELLI, ...(C.fili ?? FILI ? [C.fili ?? FILI] : [])];
    for (let t = 0; t < I.length; t += 3) { const q = Z.find((z) => [0, 1, 2].every((k) => sta(z, U.getElement(I[t + k], u)))); if (q) tolti++; else F.push(I[t], I[t + 1], I[t + 2]); }
    const { M, J } = metri(d, p), giu = inversa(M), n = U.getCount(), nuovo = new Int32Array(n).fill(-1); let quanti = 0; for (const i of F) if (nuovo[i] < 0) nuovo[i] = quanti++; const G = C.capelli, base = quanti, N = G.v.length / 3; quanti += N; const buttati = [];
    for (const s of p.listSemantics()) {
      const a = p.getAttribute(s), v = a.getArray(), k = a.getElementSize(), x = new v.constructor(quanti * k), norma = a.getNormalized(), int = (y) => (v instanceof Int16Array ? Math.round(Math.max(-1, Math.min(1, y)) * 32767) : v instanceof Uint16Array ? Math.round(y * 65535) : v instanceof Int8Array ? Math.round(y * 127) : v instanceof Uint8Array ? Math.round(y * 255) : y); if (s === 'COLOR_0') x.fill(255);
      for (let i = 0; i < n; i++) if (nuovo[i] >= 0) for (let c = 0; c < k; c++) x[nuovo[i] * k + c] = v[i * k + c];
      for (let i = 0; i < N; i++) { const o = (base + i) * k;
        if (s === 'POSITION') per(giu, G.v.slice(i * 3, i * 3 + 3)).forEach((y, c) => { if (norma && Math.abs(y) > (l > 1 ? 1.006 : 1.002)) throw new Error('fuori scala ' + y); x[o + c] = norma ? int(y) : y; });
        else if (s === 'NORMAL') { const q = per(giu, G.n.slice(i * 3, i * 3 + 3), 0), h = Math.hypot(...q); q.forEach((y, c) => { x[o + c] = norma ? int(y / h) : y / h; }); }
        else if (s === 'TEXCOORD_0') for (let c = 0; c < 2; c++) x[o + c] = norma ? int(G.uv[i * 2 + c]) : G.uv[i * 2 + c];
        else if (s === 'JOINTS_0') for (let c = 0; c < 4; c++) x[o + c] = G.p[i][c] ? J.indexOf(G.p[i][c][0]) : 0;
        else if (s === 'WEIGHTS_0') { let r = 255; for (let c = 3; c > 0; c--) { const w = G.p[i][c] ? Math.round(G.p[i][c][1] * 255) : 0; r -= w; x[o + c] = norma ? w : w / 255; } x[o] = norma ? r : r / 255; } }
      p.setAttribute(s, d.createAccessor().setType(a.getType()).setArray(x).setNormalized(norma).setBuffer(buf)); buttati.push(a);
    }
    const f = [...F.map((i) => nuovo[i]), ...G.f.map((i) => i + base)]; buttati.push(p.getIndices()); p.setIndices(d.createAccessor().setType('SCALAR').setArray(quanti < 65535 ? new Uint16Array(f) : new Uint32Array(f)).setBuffer(buf)); for (const a of buttati) if (a.listParents().every((q) => q.propertyType === 'Root')) a.dispose();
  }
  if (C.fili) { const s = R.listScenes()[0]; s.setExtras({ ...s.getExtras(), fili: C.fili }); if (!l) { const q = `${P}/tagli_${corpo}.glb`, T = await io.read(q), z = T.getRoot().listScenes()[0]; z.setExtras({ ...z.getExtras(), via: [...via, C.fili], fili: C.fili }); await io.write(q, T); } }
  await io.write(file, d); console.log(nome, l, 'tolti', tolti, 'messi', C.capelli.f.length / 3, prima, '->', statSync(file).size);
}
