// I segni delle varianti (GR3) aggiunti ai modelli già finiti, senza rifare il corpo: nodi 'acc_…' spenti finché tinte.json non li chiede.
// 1) node varianti.mjs estrai <cartella>              legge i corpi pubblicati e ne scrive la forma a riposo (json)
// 2) python3 varianti.py <cartella> [corpi…]          costruisce i pezzi sulla pelle vera e la tavola dei materiali
// 4) node varianti.mjs sdoppia <cartella> predone bruto   dal modello intero (in <cartella>/intero) i due gemelli
// 3) node varianti.mjs unisci <cartella> [corpi…]     li mette nei file .glb al posto di quelli di prima (si può rilanciare)
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRTextureBasisu, KHRMaterialsUnlit } from '@gltf-transform/extensions';
import { ktx2 } from 'ktx2-encoder/gltf-transform';
import { prune } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const QUI = fileURLToPath(new URL('../../../apps/client/public/modelli/mostri/', import.meta.url)), [cosa, cartella, ...scelti] = process.argv.slice(2);
const corpi = scelti.length ? scelti : ['lupo', 'volpe', 'cinghiale', 'orso', 'scheletro', 'iena', 'predone', 'predona', 'bruto', 'gobbo'];
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const per = (a, b) => { const r = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let q = 0; q < 4; q++) for (let k = 0; k < 4; k++) r[c * 4 + q] += a[k * 4 + q] * b[c * 4 + k]; return r; };
/** inversa di una matrice affine */
function inversa(m) {
  const [a, b, c, , d, e, f, , g, h, i, , x, y, z] = m, D = a * (e * i - f * h) - d * (b * i - c * h) + g * (b * f - c * e), q = 1 / D;
  const r = [(e * i - f * h) * q, (c * h - b * i) * q, (b * f - c * e) * q, 0, (f * g - d * i) * q, (a * i - c * g) * q, (c * d - a * f) * q, 0, (d * h - e * g) * q, (b * g - a * h) * q, (a * e - b * d) * q, 0, 0, 0, 0, 1];
  r[12] = -(r[0] * x + r[4] * y + r[8] * z); r[13] = -(r[1] * x + r[5] * y + r[9] * z); r[14] = -(r[2] * x + r[6] * y + r[10] * z); return r;
}
/** dove sta ogni osso in ogni mossa, 30 volte al secondo: serve a far cadere e dondolare i pezzi */
function pose(doc, ossa) {
  const fuori = {}, matrice = (t, q, s) => { const [x, y, z, w] = q; return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0, 2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0, 2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, t[0], t[1], t[2], 1]; };
  for (const a of doc.getRoot().listAnimations()) {
    const tracce = new Map(); let fine = 0; for (const c of a.listChannels()) { const n = c.getTargetNode(); if (!n || n.getExtras().variante || c.getTargetPath() === 'weights') continue; const p = c.getSampler(), T = p.getInput().getArray(), O = p.getOutput(); fine = Math.max(fine, T[T.length - 1]); if (!tracce.has(n)) tracce.set(n, {}); tracce.get(n)[c.getTargetPath()] = (t) => { let i = 0; while (i < T.length - 1 && T[i + 1] < t) i++; const u = O.getElement(i, []), v = O.getElement(Math.min(i + 1, T.length - 1), []), k = i + 1 < T.length ? Math.max(0, Math.min(1, (t - T[i]) / (T[i + 1] - T[i] || 1))) : 0; const g = u.length === 4 && u.reduce((h, x, j) => h + x * v[j], 0) < 0 ? -1 : 1, m = u.map((x, j) => x * (1 - k) + v[j] * g * k); if (m.length === 4) { const h = Math.hypot(...m); return m.map((x) => x / h); } return m; }; }
    const n = Math.max(2, Math.round(fine * 30) + 1), quadri = []; for (let i = 0; i < n; i++) { const t = fine * i / (n - 1), fatti = new Map(), mondo = (o) => { if (!o || !o.getTranslation) return null; if (fatti.has(o)) return fatti.get(o); const k = tracce.get(o) ?? {}, l = matrice(k.translation?.(t) ?? o.getTranslation(), k.rotation?.(t) ?? o.getRotation(), k.scale?.(t) ?? o.getScale()), su = mondo(o.getParentNode()), m = su ? per(su, l) : l; fatti.set(o, m); return m; }; quadri.push(ossa.map((o) => mondo(o).map((x) => +x.toFixed(5)))); }
    fuori[a.getName()] = { fine, quadri };
  }
  return fuori;
}
if (cosa === 'estrai') for (const nome of corpi) {
  const doc = await io.read(QUI + nome + '.glb'), nodo = doc.getRoot().listNodes().find((n) => n.getName() === nome + '_corpo'), pelle = nodo.getSkin(), ossa = pelle.listJoints().filter((o) => !o.getExtras().variante);
  const parti = {};
  // i corpi di banda.py hanno la pelle in un nodo a parte: per posare i pezzi serve tutta la persona
  const banda = doc.getRoot().listNodes().some((n) => n.getExtras().banda), nodi = banda ? doc.getRoot().listNodes().filter((n) => n === nodo || [nome + '_pelle', 'acc_volto_a', 'acc_volto_b', 'acc_volto_c', 'acc_volto_d', 'acc_volto_e', 'acc_volto_f', 'acc_volto_g'].includes(n.getName().split('__')[0])) : [nodo];
  for (const [p, volto, suaIbm] of nodi.flatMap((n) => n.getMesh().listPrimitives().map((p) => [p, /^acc_volto_[b-g]/.exec(n.getName())?.[0], n.getSkin()]))) {
    const ib = suaIbm.getInverseBindMatrices(), suoi = suaIbm.listJoints(), M = suoi.map((o, i) => per(o.getWorldMatrix(), ib.getElement(i, [])));   // ogni nodo compresso ha le sue matrici
    const A = (s) => p.getAttribute(s), n = A('POSITION').getCount(), P = [], N = [], J = [], W = [], U = [], C = []; for (let i = 0; i < n; i++) {
      const v = A('POSITION').getElement(i, []), q = A('NORMAL').getElement(i, []), j = A('JOINTS_0').getElement(i, []), w = A('WEIGHTS_0').getElement(i, []), a = [0, 0, 0], b = [0, 0, 0];
      for (let k = 0; k < 4; k++) if (w[k]) { const m = M[j[k]]; for (let r = 0; r < 3; r++) { a[r] += w[k] * (m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r]); b[r] += w[k] * (m[r] * q[0] + m[4 + r] * q[1] + m[8 + r] * q[2]); } }
      P.push(a); N.push(b); J.push(j); W.push(w); if (A('TEXCOORD_0')) U.push(A('TEXCOORD_0').getElement(i, [])); if (A('COLOR_0')) C.push(A('COLOR_0').getElement(i, []).slice(0, 3));
    }
    const m = volto ?? (banda) ? volto ?? 'corpo' : p.getMaterial().getName(), gia = parti[m]; if (!gia) parti[m] = { P, N, J, W, U, C, F: [...p.getIndices().getArray()] }; else { const o = gia.P.length; for (const [k, v] of Object.entries({ P, N, J, W, U, C })) for (const x of v) gia[k].push(x); for (const i of p.getIndices().getArray()) gia.F.push(i + o); }
  }
  writeFileSync(`${cartella}/${nome}_pose.json`, JSON.stringify(pose(doc, ossa)));
  writeFileSync(`${cartella}/${nome}.json`, JSON.stringify({ ossa: ossa.map((o) => o.getName()), dove: ossa.map((o) => o.getWorldMatrix()), parti })); console.log(nome, Object.entries(parti).map(([k, v]) => k + ' ' + v.P.length).join(', '));
} else { if (cosa === 'unisci') for (const nome of corpi) for (const [liv, coda] of ['', '_l1', '_l2'].entries()) {
  if (!existsSync(QUI + nome + coda + '.glb')) continue;
  const file = QUI + nome + coda + '.glb', prima = statSync(file).size, doc = await io.read(file), R = doc.getRoot(), buf = R.listBuffers()[0], pezzi = JSON.parse(readFileSync(`${cartella}/${nome}_pezzi${liv}.json`, 'utf8'));
  // via quelli di un giro precedente
  for (const a of R.listAnimations()) for (const c of a.listChannels()) if (c.getTargetNode()?.getExtras().variante) { const p = c.getSampler(); c.dispose(); p.getInput()?.dispose(); p.getOutput()?.dispose(); p.dispose(); }
  for (const n of R.listNodes()) if (n.getExtras().variante && !n.getMesh()) n.dispose();
  for (const n of R.listNodes()) if (n.getExtras().variante) { const m = n.getMesh(); for (const p of m.listPrimitives()) { for (const a of p.listAttributes()) a.dispose(); p.getIndices().dispose(); p.dispose(); } m.dispose(); n.getSkin()?.dispose(); n.dispose(); }
  for (const m of R.listMaterials()) if (m.getExtras().variante) m.dispose(); for (const t of R.listTextures()) if (t.getName().startsWith('varianti_')) t.dispose(); for (const a of R.listAccessors()) if (a.getName().startsWith('varianti_')) a.dispose();
  const radice = R.listNodes().find((n) => n.getName() === nome), corpo = R.listNodes().find((n) => n.getName() === nome + '_corpo'), ossa = [...corpo.getSkin().listJoints()], pelo = corpo.getMesh().listPrimitives().map((p) => p.getMaterial()).find((m) => m.getName() === 'pelo');
  const acc = (tipo, arr, norm = false, nomeA = '') => doc.createAccessor(nomeA).setType(tipo).setArray(arr).setNormalized(norm).setBuffer(buf), n8 = (a, k, T) => { const r = new T(a.length); for (let i = 0; i < a.length; i++) r[i] = Math.round(Math.max(k === 127 ? -1 : 0, Math.min(1, a[i])) * k); return r; };
  // ossa in più per quello che pende o cade, con il movimento già calcolato da varianti.py
  const suaPelle = corpo.getSkin(), suoi = ossa.length, ibmCorpo = [...suaPelle.getInverseBindMatrices().getArray()].slice(0, suoi * 16);
  const extra = JSON.parse(readFileSync(`${cartella}/${nome}_ossa.json`, 'utf8')), nuovi = new Map();
  for (const o of extra.ossa) { const n = doc.createNode(o.nome).setTranslation(o.t).setRotation(o.q).setExtras({ variante: 1 }); ossa.find((x) => x.getName() === o.padre).addChild(n); ossa.push(n); nuovi.set(o.nome, n); }
  if (!liv) for (const a of R.listAnimations()) { const m = extra.mosse[a.getName()]; if (!m || !nuovi.size) continue; const T = doc.createAccessor('varianti_t').setType('SCALAR').setArray(new Float32Array(m.t)).setBuffer(buf);
    for (const [k, q] of Object.entries(m.ossa)) { const p = doc.createAnimationSampler().setInput(T).setOutput(doc.createAccessor('varianti_q').setType('VEC4').setArray(new Float32Array(q)).setBuffer(buf)).setInterpolation('LINEAR'); a.addSampler(p).addChannel(doc.createAnimationChannel().setTargetNode(nuovi.get(k)).setTargetPath('rotation').setSampler(p)); } }
  const pelle = doc.createSkin().setSkeleton(corpo.getSkin().getSkeleton()).setInverseBindMatrices(acc('MAT4', new Float32Array(ossa.flatMap((o) => inversa(o.getWorldMatrix()))), false, 'varianti_ibm')); for (const o of ossa) pelle.addJoint(o);
  // il gioco fonde corpo e pezzi in una maglia sola con lo scheletro del corpo (gioco/fusa.ts): deve conoscere anche le ossa in più. D = come sono compressi i vertici del corpo
  const D = per(ossa[0].getWorldMatrix(), ibmCorpo.slice(0, 16)), vecchia = suaPelle.getInverseBindMatrices(); for (const o of ossa.slice(suoi)) suaPelle.addJoint(o);
  suaPelle.setInverseBindMatrices(acc('MAT4', new Float32Array([...ibmCorpo, ...ossa.slice(suoi).flatMap((o) => per(inversa(o.getWorldMatrix()), D))]), false, 'corpo_ibm')); if (!vecchia.listParents().some((x) => x.propertyType === 'Skin')) vecchia.dispose();
  const fr = nuovi.get('freccia'); if (fr && extra.freccia) {      // la freccia sull'arco compare quando si tende la corda e sparisce allo scatto
    fr.setScale([.001, .001, .001]); const a = liv ? null : R.listAnimations().find((x) => x.getName() === 'tiro'); if (a) { const [t0, t1] = extra.freccia, s = [.001, .001, .001, 1, 1, 1, 1, 1, 1, .001, .001, .001], p = doc.createAnimationSampler().setInput(doc.createAccessor('varianti_t').setType('SCALAR').setArray(new Float32Array([t0, t0 + .10, t1, t1 + .02])).setBuffer(buf)).setOutput(doc.createAccessor('varianti_s').setType('VEC3').setArray(new Float32Array(s)).setBuffer(buf)).setInterpolation('LINEAR'); a.addSampler(p).addChannel(doc.createAnimationChannel().setTargetNode(fr).setTargetPath('scale').setSampler(p)); } }
  if (!liv) for (const [osso, per_] of Object.entries(extra.scala ?? {})) for (const a of R.listAnimations()) {      // la fiamma che si spegne quando chi la porta è a terra; nelle altre mosse resta accesa
    const [t, s] = per_[a.getName()] ?? [[0], [1]], p = doc.createAnimationSampler().setInput(doc.createAccessor('varianti_t').setType('SCALAR').setArray(new Float32Array(t)).setBuffer(buf)).setOutput(doc.createAccessor('varianti_s').setType('VEC3').setArray(new Float32Array(s.flatMap((x) => [x, x, x]))).setBuffer(buf)).setInterpolation('LINEAR'); a.addSampler(p).addChannel(doc.createAnimationChannel().setTargetNode(nuovi.get(osso)).setTargetPath('scale').setSampler(p)); }
  const lato = [1024, 512, 0][liv]; let col = null, ril = null; if (lato && existsSync(`${cartella}/tavola.png`)) { const im = async (f) => sharp(`${cartella}/${f}.png`).resize(lato, lato / 2).png().toBuffer(); col = doc.createTexture('varianti_colore').setMimeType('image/png').setImage(await im('tavola')); ril = doc.createTexture('varianti_rilievo').setMimeType('image/png').setImage(await im('rilievo')); }
  // 'occhi' = il nome che il gioco non tinge con il colore della specie; 'pelo' = bordi morbidi e niente ombra portata
  const fatti = {}, materia = (k) => fatti[k] ??= (() => {
    if (k === 'mantello') return pelo; if (k === 'pelle') return R.listNodes().find((n) => n.getName() === 'acc_volto_a').getMesh().listPrimitives()[0].getMaterial(); if (k === 'corpo') return corpo.getMesh().listPrimitives().map((p) => p.getMaterial()).find((m) => m.getName() === 'corpo');   // stesso pelo e stessa pelle: prendono la tinta della specie
    if (k === 'fiamma' && liv < 2) return doc.createMaterial('bagliore').setExtras({ variante: 1 }).setAlphaMode('BLEND').setDoubleSided(true).setExtension('KHR_materials_unlit', doc.createExtension(KHRMaterialsUnlit).createUnlit());      // luce sua, bordi che sfumano: la trasparenza è nel colore dei punti
    const m = doc.createMaterial('occhi').setExtras({ variante: 1 }).setMetallicFactor(k === 'metallo' ? .75 : 0).setRoughnessFactor({ metallo: .48, lucido: .2, umido: .34, opaco: .9, pelo: .85, luce: 1, piano: .8, nudo: .62, fiamma: 1 }[k]);
    if (k === 'pelo') { if (pelo?.getBaseColorTexture()) m.setBaseColorTexture(pelo.getBaseColorTexture()).setAlphaMode('MASK').setAlphaCutoff(.32); return m; }
    if (k === 'luce' || k === 'fiamma') { m.setName('bagliore').setEmissiveFactor([1, .42, .08]); return m; }
    if (k === 'piano') return m.setDoubleSided(true); if (col) { if (k !== 'lucido') m.setBaseColorTexture(col); else m.setAlphaMode('BLEND').setBaseColorFactor([1, 1, 1, .88]); m.setNormalTexture(ril).setNormalScale(k === 'lucido' ? .35 : k === 'umido' ? .7 : 1); } m.setDoubleSided(k === 'opaco'); return m; })();
  const conto = {};
  for (const [nomeP, prim] of Object.entries(pezzi)) {
    conto[nomeP] = 0; let quale = 0;   // un nodo per materiale: il gioco nasconde i pezzi guardando il nome di ogni forma
    for (const [k, g] of Object.entries(prim)) { conto[nomeP] += g.F.length / 3; const p = doc.createPrimitive().setMaterial(materia(k)).setIndices(acc('SCALAR', g.P.length / 3 > 65535 ? new Uint32Array(g.F) : new Uint16Array(g.F)));
      p.setAttribute('POSITION', acc('VEC3', new Float32Array(g.P))).setAttribute('NORMAL', acc('VEC3', n8(g.N, 127, Int8Array), true)).setAttribute('COLOR_0', acc(g.C.length / g.P.length > 1.2 ? 'VEC4' : 'VEC3', n8(g.C, 255, Uint8Array), true)).setAttribute('JOINTS_0', acc('VEC4', new Uint8Array(g.J))).setAttribute('WEIGHTS_0', acc('VEC4', new Uint8Array(g.W), true)); if (liv < 2) p.setAttribute('TEXCOORD_0', acc('VEC2', new Float32Array(g.U))); const nome1 = nomeP + (quale++ ? '__' + k : ''); radice.addChild(doc.createNode(nome1).setMesh(doc.createMesh(nome1 + '_forma').addPrimitive(p)).setSkin(pelle).setExtras({ accessorio: true, variante: 1 })); }
  }
  // l'arco resta com'era nel corpo approvato (lo usano tre arcieri); cambia solo la corda, piu' grossa
  const arco = R.listNodes().find((n) => n.getName() === 'acc_arco'); if (arco) {
    for (const x of R.listAnimations()) { for (const c of x.listChannels()) if (c.getTargetNode() === arco) { const p = c.getSampler(); c.dispose(); p.getInput()?.dispose(); p.getOutput()?.dispose(); p.dispose(); } }
    const corda = R.listNodes().find((n) => n.getName().endsWith('arco_corda')); if (corda) { const k = 4.4 / (corda.getExtras().grossa ?? 1); corda.setExtras({ ...corda.getExtras(), grossa: 4.4 }); const A = corda.getMesh().listPrimitives()[0].getAttribute('POSITION'), n = A.getCount(); let m = 0; for (let e = 0; e < n; e++) m += A.getElement(e, [])[0] / n; for (let e = 0; e < n; e++) { const v = A.getElement(e, []); v[0] = m + (v[0] - m) * k; A.setElement(e, v); } }
  }
  // i pezzi che c'erano gia': il gioco guarda il nome del gruppo acc_ piu' vicino, quindi la forma dentro non lo ripete
  for (const n of R.listNodes()) { const m = n.getMesh(); if (!m || n.getExtras().variante || n === corpo) continue; let a = n; while (a && !(a.getName?.() ?? '').startsWith('acc_')) a = a.getParentNode(); if (!a) continue; const base = a.getName().split('__')[0]; if (a !== n || a.getParentNode()?.getName() === base) n.setName(n.getName().replace(base + '__', '') || 'forma');
    const pr = m.listPrimitives(); for (const p of pr.slice(1)) { m.removePrimitive(p); const x = doc.createNode(base + '__' + p.getMaterial().getName()).setMesh(doc.createMesh(base + '__' + p.getMaterial().getName()).addPrimitive(p)).setTranslation(n.getTranslation()).setRotation(n.getRotation()).setScale(n.getScale()).setExtras({ ...n.getExtras() }); if (n.getSkin()) x.setSkin(n.getSkin()); n.getParentNode().addChild(x); } }
  if (col) { const dec = async (b) => { const { data, info } = await sharp(b).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { data: new Uint8Array(data), width: info.width, height: info.height }; }; doc.createExtension(KHRTextureBasisu).setRequired(true);
    await doc.transform(ktx2({ isUASTC: false, qualityLevel: 190, isSetKTX2SRGBTransferFunc: true, generateMipmap: true, imageDecoder: dec, pattern: /varianti_colore/ }), ktx2({ isUASTC: false, qualityLevel: 230, isPerceptual: false, isSetKTX2SRGBTransferFunc: false, generateMipmap: true, imageDecoder: dec, pattern: /varianti_rilievo/ })); }
  await io.write(file, doc); console.log(nome + coda, (prima / 1e6).toFixed(2), '->', (statSync(file).size / 1e6).toFixed(2), 'MB', JSON.stringify(conto));
}
// 'sdoppia': il modello intero diventa due modelli gemelli. In ognuno restano solo i pezzi delle sue specie; il gemello '_b' ha le mosse '~b' con i nomi di sempre, così due vicini non si muovono uguale
if (cosa === 'sdoppia') for (const nome of corpi) for (const g of ['', '_b']) for (const coda of ['', '_l1', '_l2']) {
  const doc = await io.read(`${cartella}/intero/${nome}${coda}.glb`), R = doc.getRoot(), T = JSON.parse(readFileSync(QUI + 'tinte.json', 'utf8')), porta = new Set(Object.values(T).filter((t) => t.modello === nome + g).flatMap((t) => t.accessori.map((a) => a.split('__')[0])));
  const via = (a) => { for (const c of a.listChannels()) c.dispose(); for (const p of a.listSamplers()) p.dispose(); a.dispose(); }, due = new Set(R.listAnimations().map((a) => a.getName()).filter((n) => n.endsWith('~b')).map((n) => n.slice(0, -2)));
  for (const a of R.listAnimations()) { const n = a.getName(); if (g ? due.has(n) : n.endsWith('~b')) via(a); else if (g) a.setName(n.replace('~b', '')); }
  for (const n of R.listNodes()) { let a = n; while (a && !(a.getName?.() ?? '').startsWith('acc_')) a = a.getParentNode?.() ?? null; if (a && n.getMesh() && !porta.has(a.getName().split('__')[0])) n.setMesh(null).setSkin(null); }
  for (const n of R.listNodes()) { const { gemello, ...e } = n.getExtras(); if (gemello) n.setExtras(g ? { ...e, ...gemello } : e); }      // velocità vere del passo e della corsa del gemello
  // le ossa in più dei pezzi tolti restano ferme: niente tracce
  const usate = new Set(); for (const n of R.listNodes()) { const m = n.getMesh(), s = n.getSkin(); if (!m || !s) continue; const J = s.listJoints(); for (const p of m.listPrimitives()) { const A = p.getAttribute('JOINTS_0'), W = p.getAttribute('WEIGHTS_0'); for (let i = 0; i < A.getCount(); i++) { const j = A.getElement(i, []), w = W.getElement(i, []); for (let k = 0; k < 4; k++) if (w[k] > 0) usate.add(J[j[k]]); } } }
  const serve = (n) => usate.has(n) || n.listChildren().some(serve); for (const a of R.listAnimations()) for (const c of a.listChannels()) { const n = c.getTargetNode(); if (n?.getExtras().variante && !serve(n)) { const p = c.getSampler(); c.dispose(); p.dispose(); } }
  await doc.transform(prune({ keepAttributes: true, keepLeaves: true })); const f = `${QUI}${nome}${g}${coda}.glb`; await io.write(f, doc); console.log(nome + g + coda, (statSync(f).size / 1e6).toFixed(2), 'MB');
}
// tinte.json elenca per intero le forme accese: 'acc_x' porta con se' ogni 'acc_x__...' (letti dai file di tutti i corpi)
const nomi = {}, T = JSON.parse(readFileSync(QUI + 'tinte.json', 'utf8')); const forme = (f) => { if (!existsSync(f)) return []; const b = readFileSync(f), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))); return j.nodes.filter((n) => n.mesh !== undefined && /^acc_.*__/.test(n.name ?? '')).map((n) => n.name); };
for (const t of Object.values(T)) if (t.accessori) { nomi[t.modello] ??= [...new Set(['', '_l1', '_l2'].flatMap((l) => forme(QUI + t.modello + l + '.glb')))]; const b = t.accessori.filter((a) => !a.includes('__')); t.accessori = [...b, ...nomi[t.modello].filter((n) => b.includes(n.split('__')[0]))]; }
writeFileSync(QUI + 'tinte.json', '{\n' + Object.entries(T).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n'); }
