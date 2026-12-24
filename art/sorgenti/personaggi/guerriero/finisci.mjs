// Dai GLB grezzi ai file del gioco: occlusione collegata, livelli di dettaglio, KTX2 e meshopt. Le mosse (guerriero_mosse.glb) nascono altrove: qui non si toccano mai.
// Uso: node finisci.mjs <cartella di lavoro>
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { dedup, prune, weld, simplifyPrimitive, meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer'; import { ktx2 } from 'ktx2-encoder/gltf-transform'; import sharp from 'sharp'; import { statSync, mkdirSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const [lav] = process.argv.slice(2); const R = fileURLToPath(new URL('../../../../', import.meta.url)), P = R + 'apps/client/public/modelli/personaggi/'; mkdirSync(P, { recursive: true });
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const im = (lato) => async (b) => { const { data, info } = await sharp(b).resize(lato, lato, { fit: 'inside', withoutEnlargement: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { data: new Uint8Array(data), width: info.width, height: info.height }; };
const tri = (d) => d.getRoot().listMeshes().reduce((s, m) => s + m.listPrimitives().reduce((a, p) => a + p.getIndices().getCount() / 3, 0), 0);
async function modello(da, a, lato, rapporto, taglio, errore = .01) {
  const d = await io.read(da);
  for (const m of d.getRoot().listMaterials()) { m.setOcclusionTexture(m.getMetallicRoughnessTexture()); m.setName(m.getName().split('.')[0]); if (m.getAlphaMode() !== 'OPAQUE') m.setAlphaMode('MASK').setAlphaCutoff(taglio).setDoubleSided(true); else m.setDoubleSided(false); }
  await d.transform(dedup(), weld());
  if (rapporto < 1) for (const m of d.getRoot().listMeshes()) for (const p of m.listPrimitives()) simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio: rapporto, error: errore, lockBorder: false });
  await d.transform(prune({ keepLeaves: true, keepExtras: true })); const t = tri(d);
  await d.transform(ktx2({ isUASTC: true, needSupercompression: true, slots: /normal/i, generateMipmap: true, imageDecoder: im(lato) }), ktx2({ isUASTC: false, qualityLevel: 200, compressionLevel: 2, generateMipmap: true, imageDecoder: im(lato) }), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizeNormal: 10, quantizePosition: 14, quantizeTexcoord: 14 }));
  await io.write(a, d); console.log(a.slice(R.length), t, 'triangoli', (statSync(a).size / 1e6).toFixed(2), 'MB');
}
await modello(lav + '/guerriero.glb', P + 'guerriero_l0.glb', 2048, .56, .5, .0016); await modello(lav + '/guerriero.glb', P + 'guerriero_l1.glb', 1024, .22, .45, .008); await modello(lav + '/guerriero.glb', P + 'guerriero_l2.glb', 512, .075, .4, .03); await modello(lav + '/sciabola.glb', P + 'sciabola.glb', 1024, 1, .5);
