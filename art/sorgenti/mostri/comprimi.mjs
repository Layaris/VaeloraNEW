// Come tools/comprimi.mjs, ma rilievo e occlusione/ruvidita sono dichiarati lineari: con la dichiarazione sRGB predefinita la luce si storce pezza per pezza.
// Uso: node art/sorgenti/mostri/comprimi.mjs ingresso.glb uscita.glb [--lato=1024]
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, weld, resample, simplify, meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
import { ktx2 } from 'ktx2-encoder/gltf-transform';
import sharp from 'sharp';
import { statSync } from 'node:fs';
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const liberi = process.argv.slice(2).filter((a) => !a.startsWith('--')); const [ingresso, uscita, rapporto = '1'] = liberi;
const lato = +(process.argv.find((a) => a.startsWith('--lato='))?.slice(7) ?? 2048);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(ingresso);
const leggero = process.argv.includes('--leggero');   // corpi con tanti vestiti: rilievo a meta', colore compresso di piu'
const imageDecoder = async (b) => { const { data, info } = await sharp(b).resize(lato, lato, { fit: 'inside', withoutEnlargement: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { data: new Uint8Array(data), width: info.width, height: info.height }; };
const passi = [dedup({ keepUniqueNames: true }), weld(), resample(), prune({ keepExtras: true })];
if (+rapporto < 1) passi.push(simplify({ simplifier: MeshoptSimplifier, ratio: +rapporto, error: 0.01 }));
const lineare = { isSetKTX2SRGBTransferFunc: false, isPerceptual: false, generateMipmap: true, imageDecoder };
if (leggero) { const meta = async (b) => { const { data, info } = await sharp(b).resize(lato / 2, lato / 2, { fit: 'inside', withoutEnlargement: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { data: new Uint8Array(data), width: info.width, height: info.height }; };
  passi.push(ktx2({ ...lineare, imageDecoder: meta, isUASTC: true, needSupercompression: true, slots: /normal/i }), ktx2({ ...lineare, imageDecoder: meta, isUASTC: false, qualityLevel: 150, slots: /occlusion|roughness/i }), ktx2({ isUASTC: false, qualityLevel: 220, isSetKTX2SRGBTransferFunc: true, generateMipmap: true, imageDecoder, slots: /base|emissive/i }), meshopt({ encoder: MeshoptEncoder, level: 'medium' })); }
else passi.push(ktx2({ ...lineare, isUASTC: true, needSupercompression: true, slots: /normal/i }), ktx2({ ...lineare, isUASTC: false, qualityLevel: 160, slots: /occlusion|roughness/i }), ktx2({ isUASTC: true, needSupercompression: true, enableRDO: true, rdoQualityLevel: 0.75, isSetKTX2SRGBTransferFunc: true, generateMipmap: true, imageDecoder, pattern: /corpo_colore/ }), ktx2({ isUASTC: false, qualityLevel: 200, isSetKTX2SRGBTransferFunc: true, generateMipmap: true, imageDecoder }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await doc.transform(...passi); await io.write(uscita, doc);
console.log(uscita, (statSync(ingresso).size / 1e6).toFixed(2), '->', (statSync(uscita).size / 1e6).toFixed(2), 'MB');
