// Dai file grezzi ai file del gioco: due livelli di dettaglio per persona, movimenti ridotti, texture comuni in KTX2.
// Uso: node finisci.mjs <cartella di lavoro> [nomi separati da virgola | trame | tutto]
import { NodeIO, Document } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { dedup, prune, weld, resample, simplifyPrimitive, meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer'; import { ktx2 } from 'ktx2-encoder/gltf-transform'; import sharp from 'sharp'; import { statSync, readFileSync, writeFileSync, existsSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const [lav, cosa = 'tutto', suff = ''] = process.argv.slice(2); const R = fileURLToPath(new URL('../../../../', import.meta.url)), P = R + 'apps/client/public/modelli/personaggi/'; const NOMI = ['fabbro', 'mercante_generale', 'custode', 'maestro_armi', 'mercante_stoffe'];
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const im = (lato) => async (b) => { const { data, info } = await sharp(b).resize(lato, lato, { fit: 'inside', withoutEnlargement: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { data: new Uint8Array(data), width: info.width, height: info.height }; };
const conta = (m) => m.listPrimitives().reduce((a, p) => a + p.getIndices().getCount() / 3, 0);
/** triangoli voluti per gruppo: v volti e mani, vm capelli, a abiti, am stoffe a due facce */
const L0 = { v: 5600, vm: 2300, a: 4300, am: 3200 }, L1 = { v: 900, vm: 420, a: 800, am: 600 };
async function persona(id) {
  const d = await io.read(`${lav}/g_${id}.glb`), r = d.getRoot(); await d.transform(weld()); const nodo = r.listNodes().find((n) => n.getMesh()), m0 = nodo.getMesh().setName('l0'); nodo.setName('l0');
  const m1 = m0.clone().setName('l1'); for (const p of m1.listPrimitives()) m1.removePrimitive(p); for (const p of m0.listPrimitives()) { const q = p.clone(); q.setIndices(p.getIndices().clone()); for (const s of p.listSemantics()) q.setAttribute(s, p.getAttribute(s).clone()); m1.addPrimitive(q); }
  const giu = (m, T, err) => { for (const p of m.listPrimitives()) { const k = p.getMaterial().getName().slice(8), n = p.getIndices().getCount() / 3; if (n > T[k]) simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio: T[k] / n, error: err, lockBorder: false }); } };
  giu(m0, L0, 0.012); giu(m1, L1, 0.08); const n1 = d.createNode('l1').setMesh(m1).setSkin(nodo.getSkin()); r.listScenes()[0].addChild(n1);
  await d.transform(resample({ tolerance: 3e-4 }), dedup({ keepUniqueNames: true }), prune({ keepLeaves: true, keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizeNormal: 10, quantizePosition: 14, quantizeTexcoord: 14 }));
  const f = `${P}paesani_${id}.glb`; await io.write(f, d); console.log(`paesani_${id}.glb`, conta(m0), '+', conta(m1), 'triangoli', (statSync(f).size / 1e6).toFixed(2), 'MB');
}
async function trame() {
  const d = new Document(), b = d.createBuffer(), sc = d.createScene(), me = d.createMesh('campioni'); const acc = (t, a) => d.createAccessor().setType(t).setArray(a).setBuffer(b); const pos = acc('VEC3', new Float32Array([0, 0, 0, 1e-3, 0, 0, 0, 1e-3, 0])), nor = acc('VEC3', new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1])), uv = acc('VEC2', new Float32Array([0, 0, 1, 0, 0, 1]));
  for (const g of ['v', 'a']) {
    const t = (n) => d.createTexture(`paesani_${g}_${n}`).setImage(readFileSync(`${lav}/paesani_${g}${suff}_${n}.png`)).setMimeType('image/png'); const orm = t('orm');
    const m = d.createMaterial(`paesani_${g}`).setBaseColorTexture(t('bc')).setNormalTexture(t('n')).setMetallicRoughnessTexture(orm).setOcclusionTexture(orm).setAlphaMode('MASK').setAlphaCutoff(0.5); me.addPrimitive(d.createPrimitive().setAttribute('POSITION', pos).setAttribute('NORMAL', nor).setAttribute('TEXCOORD_0', uv).setMaterial(m));
  }
  sc.addChild(d.createNode('campioni').setMesh(me));
  await d.transform(ktx2({ isUASTC: true, needSupercompression: true, slots: /normal/i, generateMipmap: true, imageDecoder: im(2048) }), ktx2({ isUASTC: false, qualityLevel: 210, compressionLevel: 2, slots: /baseColor/i, generateMipmap: true, imageDecoder: im(2048) }), ktx2({ isUASTC: false, qualityLevel: 160, compressionLevel: 2, slots: /metallic|occlusion/i, generateMipmap: true, imageDecoder: im(1024) }));
  const f = P + 'paesani_trame.glb'; await io.write(f, d); console.log('paesani_trame.glb', (statSync(f).size / 1e6).toFixed(2), 'MB');
}
const chi = cosa === 'tutto' ? NOMI : cosa === 'trame' ? [] : cosa.split(',').filter((n) => NOMI.includes(n)); for (const id of chi) await persona(id); if (cosa === 'tutto' || cosa.includes('trame')) await trame();
const j = {}; for (const id of NOMI) if (existsSync(`${lav}/g_${id}.json`)) j[id] = JSON.parse(readFileSync(`${lav}/g_${id}.json`));
writeFileSync(R + 'apps/client/src/personaggi/mosse-paesani.ts', '// Generato da art/sorgenti/personaggi/paesani/finisci.mjs: durate ed eventi in secondi, testa = altezza in metri.\nexport const MOSSE_PAESANI: Record<string, { testa: number; mosse: Record<string, { durata: number; eventi: [number, string][] }> }> = {\n' + Object.entries(j).map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`).join('\n') + '\n};\n');
