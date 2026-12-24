// GLB grezzo -> GLB leggero (meshopt + KTX2). Uso: node tools/comprimi.mjs ingresso.glb uscita.glb [rapportoTriangoli] [--lato=1024]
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
const imageDecoder = async (b) => { const { data, info } = await sharp(b).resize(lato, lato, { fit: 'inside', withoutEnlargement: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { data: new Uint8Array(data), width: info.width, height: info.height }; };
const passi = [dedup(), weld(), resample(), prune({ keepExtras: true })];
if (+rapporto < 1) passi.push(simplify({ simplifier: MeshoptSimplifier, ratio: +rapporto, error: 0.01 }));
// rilievo, ruvidità e metallo sono numeri, non colori: se marcati sRGB il gioco li legge storti (pelle a chiazze, metalli slavati)
const numeri = { isPerceptual: false, isSetKTX2SRGBTransferFunc: false };
passi.push(ktx2({ isUASTC: true, needSupercompression: true, slots: /normal/i, generateMipmap: true, imageDecoder, ...numeri }), ktx2({ isUASTC: false, qualityLevel: 180, slots: /metallic|occlusion|roughness/i, generateMipmap: true, imageDecoder, ...numeri }), ktx2({ isUASTC: false, qualityLevel: 180, slots: /baseColor|emissive/i, generateMipmap: true, imageDecoder }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await doc.transform(...passi); await io.write(uscita, doc);
console.log(uscita, (statSync(ingresso).size / 1e6).toFixed(2), '->', (statSync(uscita).size / 1e6).toFixed(2), 'MB');
