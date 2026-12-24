// Dai GLB grezzi ai file del gioco: occlusione collegata, livelli di dettaglio, KTX2 e meshopt, animazioni ridotte, eventi.
// Uso: node finisci.mjs <cartella di lavoro> [modello|mosse|tutto]
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { dedup, prune, weld, resample, simplifyPrimitive, meshopt, quantize } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer'; import { ktx2 } from 'ktx2-encoder/gltf-transform'; import sharp from 'sharp'; import { statSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const [lav, cosa = 'tutto'] = process.argv.slice(2); const R = fileURLToPath(new URL('../../../../', import.meta.url)), P = R + 'apps/client/public/modelli/personaggi/'; mkdirSync(P, { recursive: true });
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const im = (lato) => async (b) => { const { data, info } = await sharp(b).resize(lato, lato, { fit: 'inside', withoutEnlargement: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { data: new Uint8Array(data), width: info.width, height: info.height }; };
const tri = (d) => d.getRoot().listMeshes().reduce((s, m) => s + m.listPrimitives().reduce((a, p) => a + p.getIndices().getCount() / 3, 0), 0);
async function modello(da, a, lato, rapporto, taglio) {
  const d = await io.read(da);
  for (const m of d.getRoot().listMaterials()) { m.setOcclusionTexture(m.getMetallicRoughnessTexture()); m.setName(m.getName().split('.')[0]); if (m.getAlphaMode() !== 'OPAQUE') m.setAlphaMode('MASK').setAlphaCutoff(taglio).setDoubleSided(true); else m.setDoubleSided(false); }
  await d.transform(dedup(), weld());
  if (rapporto < 1) for (const m of d.getRoot().listMeshes()) for (const p of m.listPrimitives()) simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio: rapporto, error: rapporto < .15 ? .06 : .02, lockBorder: false });
  await d.transform(prune({ keepLeaves: true, keepExtras: true })); const t = tri(d);
  await d.transform(ktx2({ isUASTC: true, needSupercompression: true, slots: /normal/i, generateMipmap: true, imageDecoder: im(lato) }), ktx2({ isUASTC: false, qualityLevel: 200, compressionLevel: 2, generateMipmap: true, imageDecoder: im(lato) }), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizeNormal: 10, quantizePosition: 14, quantizeTexcoord: 14 }));
  await io.write(a, d); console.log(a.slice(R.length), t, 'triangoli', (statSync(a).size / 1e6).toFixed(2), 'MB');
}
if (cosa !== 'mosse') { await modello(lav + '/guerriero.glb', P + 'guerriero_l0.glb', 2048, 1, .5); await modello(lav + '/guerriero.glb', P + 'guerriero_l1.glb', 1024, .27, .45); await modello(lav + '/guerriero.glb', P + 'guerriero_l2.glb', 512, .085, .4); await modello(lav + '/sciabola.glb', P + 'sciabola.glb', 1024, 1, .5); }
if (cosa !== 'modello') {
  const d = await io.read(lav + '/guerriero_mosse.glb'); for (const m of d.getRoot().listMeshes()) m.dispose(); for (const m of [...d.getRoot().listSkins(), ...d.getRoot().listMaterials(), ...d.getRoot().listTextures()]) m.dispose();
  for (const a of d.getRoot().listAnimations()) for (const c of a.listChannels()) { const n = c.getTargetNode()?.getName(), p = c.getTargetPath(); if (p === 'scale' || (p === 'translation' && n !== 'pelvis')) c.dispose(); }
  await d.transform(resample({ tolerance: 4e-4 }), prune({ keepLeaves: true }), dedup(), meshopt({ encoder: MeshoptEncoder, level: 'medium' })); await io.write(P + 'guerriero_mosse.glb', d); console.log('mosse', d.getRoot().listAnimations().length, (statSync(P + 'guerriero_mosse.glb').size / 1e6).toFixed(2), 'MB');
  const j = JSON.parse(readFileSync(lav + '/mosse.json')); writeFileSync(R + 'apps/client/src/personaggi/mosse-guerriero.ts', '// Generato da art/sorgenti/personaggi/guerriero/finisci.mjs: durate in secondi, eventi in frazione della mossa.\nexport type NomeEvento = \'passo\' | \'scia_inizio\' | \'scia_fine\' | \'colpo\';\nexport const MOSSE: Record<string, { durata: number; ciclo: boolean; eventi: [number, NomeEvento][] }> = {\n' + Object.entries(j).map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`).join('\n') + '\n};\n');
}
