// Dal .blend dell'armatura pesante ai tre file del gioco. Il corpo che resta (testa, capelli, braccia, mani, calzoni, stivali, corda) si ritaglia dai modelli del Guerriero già finiti:
// stessi triangoli, stesse UV, nessuna immagine ripetuta; nel gioco prende i materiali del Guerriero. Solo i pezzi nuovi portano immagini loro.
// Se il Guerriero cambia (guerriero_l*.glb) questo file va rilanciato.   Uso: node finisci.mjs <cartella di lavoro> [cartella d'uscita]
// CHI=guerriera, CHI=ninja_f: stessi pezzi sul corpo di lei (per_lei.py). Il file porta solo la forma: le immagini sono quelle di pesante_l*.glb e pesante_n_l*.glb.
// CHI=eclissario, eclissario_f, sciamana, sciamana_f: la veste ricca dei maghi (maghi/ricetta.py --pesante 1), ognuna con immagini sue.
// CHI=ninja: la sua armatura (ninja/pesante), con immagini sue, sul suo corpo; faretra, foderi e pugnali restano maglie a parte con il loro nome.
import { ginocchi } from '../../ginocchi.mjs';
import { NodeIO, Document } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { dedup, prune, weld, compactPrimitive, meshopt, dequantize, mergeDocuments, unpartition } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer'; import { ktx2 } from 'ktx2-encoder/gltf-transform'; import sharp from 'sharp'; import { readFileSync, statSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const BASE = process.env.CHI ?? 'guerriero', LEI = BASE === 'guerriera' || BASE === 'ninja_f', NINJA = !BASE.startsWith('guerrier'), MAGHI = /^(eclissario|sciamana)/.test(BASE), F = { guerriero: '', guerriera: '_f', ninja: '_n', ninja_f: '_nf', eclissario: '_e', eclissario_f: '_ef', sciamana: '_s', sciamana_f: '_sf' }[BASE]; const [lav, dove] = process.argv.slice(2), R = fileURLToPath(new URL('../../../../../', import.meta.url)), GIOCO = R + 'apps/client/public/modelli/personaggi/', P = dove ? dove + '/' : GIOCO;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const im = (lato) => async (b) => { const { data, info } = await sharp(b).resize(lato, lato, { fit: 'inside', withoutEnlargement: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { data: new Uint8Array(data), width: info.width, height: info.height }; };
const tri = (d) => d.getRoot().listMeshes().reduce((s, m) => s + m.listPrimitives().reduce((a, p) => a + p.getIndices().getCount() / 3, 0), 0);
// ------------------------------------------------ che cosa resta del Guerriero: si vota isola per isola, col pezzo più vicino fra quelli di partenza
const B = readFileSync(`${lav}/corpo${F}.bin`), NP = B.readUInt32LE(0), PP = new Float32Array(B.buffer.slice(B.byteOffset + 4, B.byteOffset + 4 + NP * 12)), KK = B.subarray(4 + NP * 12), CELLA = 0.012, griglia = new Map(), casa = (x, y, z) => `${Math.floor(x / CELLA)},${Math.floor(y / CELLA)},${Math.floor(z / CELLA)}`;
for (let i = 0; i < NP; i++) { const k = casa(PP[i * 3], PP[i * 3 + 1], PP[i * 3 + 2]); let c = griglia.get(k); if (!c) griglia.set(k, (c = [])); c.push(i); }
function vicino(x, y, z) { const a = Math.floor(x / CELLA), b = Math.floor(y / CELLA), c = Math.floor(z / CELLA); let m = 1e9, chi = -1; for (let r = 1; r <= 4 && m > ((r - 1) * CELLA) ** 2; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) for (const n of griglia.get(`${a + i},${b + j},${c + k}`) ?? []) { const d = (PP[n * 3] - x) ** 2 + (PP[n * 3 + 1] - y) ** 2 + (PP[n * 3 + 2] - z) ** 2; if (d < m) { m = d; chi = n; } } return [chi, m]; }
/** posizioni dei vertici in metri, nella posa di riposo: i file finiti le tengono compresse in un'altra scala */
function metri(nodo, prim) { // posa di riposo: somma pesata di (osso a riposo) x (inversa di legatura); a riposo vale per tutti la stessa matrice, basta il primo osso
  const s = nodo.getSkin(), j0 = s.listJoints()[0], inv = s.getInverseBindMatrices().getElement(0, []), k_ = s.listJoints()[0].getWorldScale()[0], w = j0.getWorldMatrix().map((x, i) => (i % 4 < 3 ? x / k_ : x)), m = Array(16).fill(0); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) for (let k = 0; k < 4; k++) m[c * 4 + r] += w[k * 4 + r] * inv[c * 4 + k];
  const A = prim.getAttribute('POSITION'), o = new Float32Array(A.getCount() * 3), e = []; for (let i = 0; i < A.getCount(); i++) { A.getElement(i, e); for (let r = 0; r < 3; r++) o[i * 3 + r] = m[r] * e[0] + m[4 + r] * e[1] + m[8 + r] * e[2] + m[12 + r]; } return o; }
function ritaglia(d) {
  for (const n of d.getRoot().listNodes()) { const m = n.getMesh(); if (!m || !n.getSkin()) continue; for (const p of m.listPrimitives()) {
    const X = metri(n, p), I = p.getIndices().getArray(), nv = X.length / 3, capo = new Int32Array(nv).map((_, i) => i), su = (i) => { while (capo[i] !== i) i = capo[i] = capo[capo[i]]; return i; }; for (let i = 0; i < I.length; i += 3) { capo[su(I[i])] = su(I[i + 1]); capo[su(I[i + 2])] = su(I[i + 1]); }
    // un'isola = triangoli che dividono i vertici; le normali spezzate la dividono in pezzetti, quindi si uniscono anche i vertici nello stesso punto con la stessa UV
    const T = p.getAttribute('TEXCOORD_0'), uno = new Map(), e = []; for (let i = 0; i < nv; i++) { T.getElement(i, e); const k = `${X[i * 3].toFixed(4)},${X[i * 3 + 1].toFixed(4)},${X[i * 3 + 2].toFixed(4)},${e[0].toFixed(3)},${e[1].toFixed(3)}`, j = uno.get(k); if (j === undefined) uno.set(k, i); else capo[su(i)] = su(j); }
    const voti = new Map(); for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], [chi, dist] = vicino((X[a] + X[b] + X[c]) / 3, (X[a + 1] + X[b + 1] + X[c + 1]) / 3, (X[a + 2] + X[b + 2] + X[c + 2]) / 3); if (chi < 0) continue; const k = su(I[i]), v = voti.get(k) ?? [0, 0], w = 1 / (0.0004 + Math.sqrt(dist)); v[KK[chi]] += w; voti.set(k, v); }
    const tieni = []; for (let i = 0; i < I.length; i += 3) { const v = voti.get(su(I[i])); if (v && v[1] >= v[0]) tieni.push(I[i], I[i + 1], I[i + 2]); }
    p.setIndices(d.createAccessor().setType('SCALAR').setArray(new Uint32Array(tieni)).setBuffer(d.getRoot().listBuffers()[0])); compactPrimitive(p);
  } }
}
function semplifica(d, rapporto, errore, lontano) {
  for (const m of d.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
    const A = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL'), T = p.getAttribute('TEXCOORD_0'), n = A.getCount(), xyz = new Float32Array(n * 3), at = new Float32Array(n * 5), e = [];
    for (let i = 0; i < n; i++) { A.getElement(i, e); xyz.set(e.slice(0, 3), i * 3); N.getElement(i, e); at.set(e.slice(0, 3), i * 5); T.getElement(i, e); at.set(e.slice(0, 2), i * 5 + 3); }
    const I = new Uint32Array(p.getIndices().getArray()), stoffa = p.getMaterial().getAlphaMode() !== 'OPAQUE', meta = Math.floor(I.length / 3 * (stoffa ? Math.min(1, rapporto * 1.6) : rapporto)) * 3, [r] = MeshoptSimplifier.simplifyWithAttributes(I, xyz, 3, at, 5, [.45, .45, .45, .6, .6], null, meta, errore, lontano ? ['Prune'] : []);
    p.setIndices(d.createAccessor().setType('SCALAR').setArray(r).setBuffer(d.getRoot().listBuffers()[0])); compactPrimitive(p);
  }
}
/** ogni materiale una maglia con il suo nome: il gioco le ritrova così */
function separa(d, nomi) { for (const n of d.getRoot().listNodes()) { const m = n.getMesh(); if (!m || !n.getSkin() || /^(faretra|foderi|pugnale_[lr])$/.test(n.getName())) continue; const pp = m.listPrimitives(); for (const p of pp) { const nome = nomi(p.getMaterial()), me = d.createMesh(nome).addPrimitive(p); d.getRoot().listScenes()[0]; const q = d.createNode(nome).setMesh(me).setSkin(n.getSkin()).setTranslation(n.getTranslation()).setRotation(n.getRotation()).setScale(n.getScale()); (n.getParentNode() ?? d.getRoot().listScenes()[0]).addChild(q); m.removePrimitive(p); } n.setMesh(null).setSkin(null); m.dispose(); if (NINJA && !n.listChildren().length) n.dispose(); } }
async function livello(l, lato, rapporto, errore, taglio) {
  const nuovo = await io.read(`${lav}/pesante${F}.glb`), vecchio = await io.read(`${process.env.CORPI ?? GIOCO}${BASE}_l${l}.glb`); await vecchio.transform(dequantize()); ritaglia(vecchio);
  for (const m of vecchio.getRoot().listMaterials()) m.setBaseColorTexture(null).setNormalTexture(null).setOcclusionTexture(null).setMetallicRoughnessTexture(null);
  for (const m of nuovo.getRoot().listMaterials()) { m.setOcclusionTexture(m.getMetallicRoughnessTexture()); m.setName(m.getName().split('.')[0]); if (LEI && m.getName().endsWith('_stoffe')) m.setAlphaMode('MASK'); if (m.getAlphaMode() !== 'OPAQUE') m.setAlphaMode('MASK').setAlphaCutoff(taglio).setDoubleSided(true); else m.setDoubleSided(false); }
  if (lato === 0) for (const m of nuovo.getRoot().listMaterials()) m.setBaseColorTexture(null).setNormalTexture(null).setOcclusionTexture(null).setMetallicRoughnessTexture(null);
  await nuovo.transform(dedup(), weld()); semplifica(nuovo, rapporto, errore, l === 2);
  separa(nuovo, (m) => (m.getAlphaMode() === 'OPAQUE' ? 'pesante_spallacci' : 'pesante_stoffe')); separa(vecchio, (m) => (m.getAlphaMode() === 'OPAQUE' ? 'guerriero_corpo' : 'guerriero_stoffe'));
  // le maglie nuove passano sullo scheletro del Guerriero: stesse ossa per nome, riposi loro
  const t0 = tri(vecchio), t1 = tri(nuovo); mergeDocuments(vecchio, nuovo); const root = vecchio.getRoot(), [s0, s1] = root.listScenes(), ossa = new Map(root.listSkins()[0].listJoints().map((n) => [n.getName(), n]));
  for (const n of root.listNodes()) { const m = n.getMesh(); if (!m || !m.getName().startsWith('pesante')) continue; const s = n.getSkin(), k = vecchio.createSkin('pesante').setInverseBindMatrices(s.getInverseBindMatrices()); for (const j of s.listJoints()) k.addJoint(ossa.get(j.getName())); const padre = root.listNodes().find((q) => q.getMesh()?.getName() === 'guerriero_corpo').getParentNode(); n.setSkin(k); (padre ?? s0).addChild(n); }
  s1.dispose(); await vecchio.transform(prune({ keepLeaves: true, keepExtras: true, keepAttributes: true }), unpartition());
  const numeri = { isSetKTX2SRGBTransferFunc: false, isPerceptual: false };
  if (lato) await vecchio.transform(ktx2({ isUASTC: true, needSupercompression: true, enableRDO: true, rdoQualityLevel: 3.2, slots: /normal/i, generateMipmap: true, imageDecoder: im(Math.round(lato * .6875 / 4) * 4), ...numeri }), ktx2({ isUASTC: false, qualityLevel: 220, compressionLevel: 2, slots: /metallic|occlusion/i, generateMipmap: true, imageDecoder: im(lato), ...numeri }), ktx2({ isUASTC: false, qualityLevel: 245, compressionLevel: 3, slots: /baseColor/i, generateMipmap: true, imageDecoder: im(lato) }));
  await vecchio.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizeNormal: 10, quantizePosition: 14, quantizeTexcoord: 14, quantizationVolume: 'scene' })); if (!NINJA && !MAGHI) console.log('ginocchiere:', ginocchi(vecchio)); const f = `${P}pesante${F}_l${l}.glb`; await io.write(f, vecchio); console.log('FATTO', `pesante${F}_l${l}.glb`, 'corpo', t0, '+ armatura', t1, '=', t0 + t1, 'triangoli', (statSync(f).size / 1e6).toFixed(2), 'MB');
}
// lontano (l2) niente immagini: usa quelle del medio
const QUALI = (process.env.LIVELLI ?? '0,1,2').split(',').map(Number); for (const [l, ...k] of (MAGHI ? [[0, 1536, .60, .010, .5], [1, 768, .27, .030, .45], [2, 0, .11, .08, .4]] : NINJA ? [[0, 1536, .52, .012, .5], [1, 768, .24, .035, .45], [2, 0, .13, .08, .4]] : [[0, 2048, .292, .018, .5], [1, 1024, .118, .045, .45], [2, 0, .070, .10, .4]])) if (QUALI.includes(l)) await livello(l, LEI ? 0 : k[0], ...k.slice(1));
