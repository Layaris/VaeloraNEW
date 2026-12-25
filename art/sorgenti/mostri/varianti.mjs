// I segni delle varianti (GR3) aggiunti ai modelli già finiti, senza rifare il corpo: nodi 'acc_…' spenti finché tinte.json non li chiede.
// 1) node varianti.mjs estrai <cartella>              legge i corpi pubblicati e ne scrive la forma a riposo (json)
// 2) python3 varianti.py <cartella> [corpi…]          costruisce i pezzi sulla pelle vera e la tavola dei materiali
// 3) node varianti.mjs unisci <cartella> [corpi…]     li mette nei file .glb al posto di quelli di prima (si può rilanciare)
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRTextureBasisu } from '@gltf-transform/extensions';
import { ktx2 } from 'ktx2-encoder/gltf-transform';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const QUI = fileURLToPath(new URL('../../../apps/client/public/modelli/mostri/', import.meta.url)), [cosa, cartella, ...scelti] = process.argv.slice(2);
const corpi = scelti.length ? scelti : ['lupo', 'volpe', 'cinghiale', 'orso', 'scheletro'];
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const per = (a, b) => { const r = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let q = 0; q < 4; q++) for (let k = 0; k < 4; k++) r[c * 4 + q] += a[k * 4 + q] * b[c * 4 + k]; return r; };
/** inversa di una matrice affine */
function inversa(m) {
  const [a, b, c, , d, e, f, , g, h, i, , x, y, z] = m, D = a * (e * i - f * h) - d * (b * i - c * h) + g * (b * f - c * e), q = 1 / D;
  const r = [(e * i - f * h) * q, (c * h - b * i) * q, (b * f - c * e) * q, 0, (f * g - d * i) * q, (a * i - c * g) * q, (c * d - a * f) * q, 0, (d * h - e * g) * q, (b * g - a * h) * q, (a * e - b * d) * q, 0, 0, 0, 0, 1];
  r[12] = -(r[0] * x + r[4] * y + r[8] * z); r[13] = -(r[1] * x + r[5] * y + r[9] * z); r[14] = -(r[2] * x + r[6] * y + r[10] * z); return r;
}
if (cosa === 'estrai') for (const nome of corpi) {
  const doc = await io.read(QUI + nome + '.glb'), nodo = doc.getRoot().listNodes().find((n) => n.getName() === nome + '_corpo'), pelle = nodo.getSkin(), ossa = pelle.listJoints(), ibm = pelle.getInverseBindMatrices();
  const M = ossa.map((o, i) => per(o.getWorldMatrix(), ibm.getElement(i, []))), parti = {};
  for (const p of nodo.getMesh().listPrimitives()) {
    const A = (s) => p.getAttribute(s), n = A('POSITION').getCount(), P = [], N = [], J = [], W = []; for (let i = 0; i < n; i++) {
      const v = A('POSITION').getElement(i, []), q = A('NORMAL').getElement(i, []), j = A('JOINTS_0').getElement(i, []), w = A('WEIGHTS_0').getElement(i, []), a = [0, 0, 0], b = [0, 0, 0];
      for (let k = 0; k < 4; k++) if (w[k]) { const m = M[j[k]]; for (let r = 0; r < 3; r++) { a[r] += w[k] * (m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r]); b[r] += w[k] * (m[r] * q[0] + m[4 + r] * q[1] + m[8 + r] * q[2]); } }
      P.push(a); N.push(b); J.push(j); W.push(w);
    }
    parti[p.getMaterial().getName()] = { P, N, J, W, F: [...p.getIndices().getArray()] };
  }
  writeFileSync(`${cartella}/${nome}.json`, JSON.stringify({ ossa: ossa.map((o) => o.getName()), dove: ossa.map((o) => o.getWorldMatrix()), parti })); console.log(nome, Object.entries(parti).map(([k, v]) => k + ' ' + v.P.length).join(', '));
} else for (const nome of corpi) for (const [liv, coda] of ['', '_l1', '_l2'].entries()) {
  const file = QUI + nome + coda + '.glb', prima = statSync(file).size, doc = await io.read(file), R = doc.getRoot(), buf = R.listBuffers()[0], pezzi = JSON.parse(readFileSync(`${cartella}/${nome}_pezzi${liv}.json`, 'utf8'));
  // via quelli di un giro precedente
  for (const n of R.listNodes()) if (n.getExtras().variante) { const m = n.getMesh(); for (const p of m.listPrimitives()) { for (const a of p.listAttributes()) a.dispose(); p.getIndices().dispose(); p.dispose(); } m.dispose(); n.getSkin()?.dispose(); n.dispose(); }
  for (const m of R.listMaterials()) if (m.getExtras().variante) m.dispose(); for (const t of R.listTextures()) if (t.getName().startsWith('varianti_')) t.dispose(); for (const a of R.listAccessors()) if (a.getName() === 'varianti_ibm') a.dispose();
  const radice = R.listNodes().find((n) => n.getName() === nome), corpo = R.listNodes().find((n) => n.getName() === nome + '_corpo'), ossa = corpo.getSkin().listJoints(), pelo = corpo.getMesh().listPrimitives().map((p) => p.getMaterial()).find((m) => m.getName() === 'pelo');
  const acc = (tipo, arr, norm = false, nomeA = '') => doc.createAccessor(nomeA).setType(tipo).setArray(arr).setNormalized(norm).setBuffer(buf), n8 = (a, k, T) => { const r = new T(a.length); for (let i = 0; i < a.length; i++) r[i] = Math.round(Math.max(k === 127 ? -1 : 0, Math.min(1, a[i])) * k); return r; };
  const pelle = doc.createSkin().setSkeleton(corpo.getSkin().getSkeleton()).setInverseBindMatrices(acc('MAT4', new Float32Array(ossa.flatMap((o) => inversa(o.getWorldMatrix()))), false, 'varianti_ibm')); for (const o of ossa) pelle.addJoint(o);
  const lato = [1024, 512, 0][liv]; let col = null, ril = null; if (lato && existsSync(`${cartella}/tavola.png`)) { const im = async (f) => sharp(`${cartella}/${f}.png`).resize(lato, lato / 2).png().toBuffer(); col = doc.createTexture('varianti_colore').setMimeType('image/png').setImage(await im('tavola')); ril = doc.createTexture('varianti_rilievo').setMimeType('image/png').setImage(await im('rilievo')); }
  // 'occhi' = il nome che il gioco non tinge con il colore della specie; 'pelo' = bordi morbidi e niente ombra portata
  const fatti = {}, materia = (k) => fatti[k] ??= (() => {
    const m = doc.createMaterial('occhi').setExtras({ variante: 1 }).setMetallicFactor(k === 'metallo' ? .75 : 0).setRoughnessFactor({ metallo: .48, lucido: .18, opaco: .9, pelo: .85, luce: 1, piano: .8, nudo: .62 }[k]);
    if (k === 'pelo') { if (pelo?.getBaseColorTexture()) m.setBaseColorTexture(pelo.getBaseColorTexture()).setAlphaMode('MASK').setAlphaCutoff(.32); return m; }
    if (k === 'luce') { m.setName('bagliore').setEmissiveFactor([1, .42, .08]); return m; }
    if (k === 'piano') return m.setDoubleSided(true); if (col) { if (k !== 'lucido') m.setBaseColorTexture(col); m.setNormalTexture(ril).setNormalScale(k === 'lucido' ? .35 : 1); } m.setDoubleSided(k === 'opaco'); return m; })();
  const conto = {};
  for (const [nomeP, prim] of Object.entries(pezzi)) {
    const mesh = doc.createMesh(nomeP.slice(4) + '_forma'); conto[nomeP] = 0;
    for (const [k, g] of Object.entries(prim)) { conto[nomeP] += g.F.length / 3; const p = doc.createPrimitive().setMaterial(materia(k)).setIndices(acc('SCALAR', g.P.length / 3 > 65535 ? new Uint32Array(g.F) : new Uint16Array(g.F)));
      p.setAttribute('POSITION', acc('VEC3', new Float32Array(g.P))).setAttribute('NORMAL', acc('VEC3', n8(g.N, 127, Int8Array), true)).setAttribute('COLOR_0', acc('VEC3', n8(g.C, 255, Uint8Array), true)).setAttribute('JOINTS_0', acc('VEC4', new Uint8Array(g.J))).setAttribute('WEIGHTS_0', acc('VEC4', new Uint8Array(g.W), true)); if (liv < 2) p.setAttribute('TEXCOORD_0', acc('VEC2', new Float32Array(g.U))); mesh.addPrimitive(p); }
    radice.addChild(doc.createNode(nomeP).setMesh(mesh).setSkin(pelle).setExtras({ accessorio: true, variante: 1 }));
  }
  if (col) { const dec = async (b) => { const { data, info } = await sharp(b).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { data: new Uint8Array(data), width: info.width, height: info.height }; }; doc.createExtension(KHRTextureBasisu).setRequired(true);
    await doc.transform(ktx2({ isUASTC: false, qualityLevel: 190, isSetKTX2SRGBTransferFunc: true, generateMipmap: true, imageDecoder: dec, pattern: /varianti_colore/ }), ktx2({ isUASTC: false, qualityLevel: 230, isPerceptual: false, isSetKTX2SRGBTransferFunc: false, generateMipmap: true, imageDecoder: dec, pattern: /varianti_rilievo/ })); }
  await io.write(file, doc); console.log(nome + coda, (prima / 1e6).toFixed(2), '->', (statSync(file).size / 1e6).toFixed(2), 'MB', JSON.stringify(conto));
}
