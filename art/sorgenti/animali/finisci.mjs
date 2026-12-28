// Dai pezzi scolpiti ai file del gioco: un solo disegno per materiale, tre livelli di dettaglio nello stesso indice (extras.livelli = [inizio, quanti]), quadri KTX2, geometria compressa.
// Uso: node finisci.mjs <cartella di lavoro> <cavalli | famigli> <nome>[:triangoli0,triangoli1,triangoli2] ...   (QUALITA=190 davanti per un quadro dei colori più leggero, di norma 235; RILIEVO=lato del quadro dei rilievi, di norma quello scolpito)
// Ricetta dei famigli (dieci specie sotto i 9 MB): QUALITA=180 RILIEVO=256 RDO=6 (la Lucertola, che pesa di più, con QUALITA=150), senza scrivere i triangoli: li ricava dai limiti 3000/1200/500 tolte le ciocche.
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions'; import { dedup, prune, weld, quantize, resample } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer'; import { ktx2 } from 'ktx2-encoder/gltf-transform'; import sharp from 'sharp'; import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]); const [lav, dove, ...chi] = process.argv.slice(2), USCITA = fileURLToPath(new URL(`../../../apps/client/public/modelli/${dove}/`, import.meta.url)); mkdirSync(USCITA, { recursive: true });
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder }), imageDecoder = async (b) => { const { data, info } = await sharp(b).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { data: new Uint8Array(data), width: info.width, height: info.height }; };
const riduci = async (t, k) => { const l = t.getSize()[0]; t.setImage(await sharp(t.getImage()).resize(Math.round(l * k)).png().toBuffer()).setMimeType('image/png'); };
/** Un osso che in una mossa resta com'è a riposo non ha bisogno di una traccia: il gioco lo lascia dov'è. */
function fermi(r) {
  for (const a of r.listAnimations()) for (const c of a.listChannels()) {
    const o = c.getTargetNode(), via = c.getTargetPath(), rest = via === 'rotation' ? o.getRotation() : via === 'scale' ? o.getScale() : o.getTranslation(), v = c.getSampler().getOutput().getArray(), k = rest.length; let d = 0;
    for (let i = 0; i < v.length; i += k) { let s = 1; if (via === 'rotation') { let p = 0; for (let h = 0; h < 4; h++) p += v[i + h] * rest[h]; s = p < 0 ? -1 : 1; } for (let h = 0; h < k; h++) d = Math.max(d, Math.abs(v[i + h] * s - rest[h])); }
    if (d < 2e-4) { const s = c.getSampler(); c.dispose(); if (!a.listChannels().some((x) => x.getSampler() === s)) s.dispose(); }
  }
}
/** Le rotazioni in interi da 16 bit: un trentamillesimo di giro non si vede, e pesano la metà. */
function interi(r) { const fatti = new Set(); for (const a of r.listAnimations()) for (const c of a.listChannels()) { const o = c.getSampler().getOutput(); if (c.getTargetPath() !== 'rotation' || fatti.has(o)) continue; fatti.add(o); o.setArray(Int16Array.from(o.getArray(), (x) => Math.round(Math.max(-1, Math.min(1, x)) * 32767))).setNormalized(true); } }
/** Nel primo livello palpebre e bordo dell'occhio non si semplificano: un triangolo in meno lì e la pelle entra nell'occhio. */
function attornoAgliOcchi(r, p, pos, chi = '') {
  const W = p.getAttribute('WEIGHTS_0'), J = p.getAttribute('JOINTS_0'), sk = r.listSkins()[0]; if (!W || !sk) return null; const ossa = sk.listJoints().map((j) => j.getName()), n = pos.length / 3, F = new Uint8Array(n), C = {}, w = [], j = [];
  for (let i = 0; i < n; i++) { W.getElement(i, w); J.getElement(i, j); for (let k = 0; k < 4; k++) if (w[k] > .6 && ossa[j[k]]?.startsWith('palpebra')) (C[ossa[j[k]]] ??= []).push(i); }
  for (const v of Object.values(C)) { const c = [0, 1, 2].map((a) => { const q = v.map((i) => pos[i * 3 + a]); return (Math.min(...q) + Math.max(...q)) / 2; }); let R = 0; for (const i of v) R = Math.max(R, Math.hypot(pos[i * 3] - c[0], pos[i * 3 + 1] - c[1], pos[i * 3 + 2] - c[2])); for (let i = 0; i < n; i++) if (Math.hypot(pos[i * 3] - c[0], pos[i * 3 + 1] - c[1], pos[i * 3 + 2] - c[2]) < R * 1.05) F[i] = 1; }
  if (/^gazza|^leoncino_[23]/.test(chi)) for (let i = 0; i < n; i++) { W.getElement(i, w); J.getElement(i, j); for (let k = 0; k < 4; k++) if (w[k] > .9 && ossa[j[k]] === 'cosa') F[i] = 1; }      // la moneta della Gazza e la lanterna del Leoncino restano tonde
  return Object.keys(C).length ? F : null;
}
/** Riscrive l'indice del file senza le voci che valgono già così e senza campionatori doppi: sono 40 mila lettere in meno. */
function asciuga(f) {
  const b = readFileSync(f), l = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + l)), resto = b.subarray(20 + l);
  for (const a of j.accessors) { if (!a.normalized) delete a.normalized; if (!a.byteOffset) delete a.byteOffset; }
  for (const a of j.animations ?? []) { const gia = new Map(), n = []; const dove_ = a.samplers.map((s) => { const k = s.input + ',' + s.output; if (!gia.has(k)) { gia.set(k, n.length); n.push(s.interpolation === 'LINEAR' ? { input: s.input, output: s.output } : s); } return gia.get(k); }); a.samplers = n; for (const c of a.channels) c.sampler = dove_[c.sampler]; }
  let t = Buffer.from(JSON.stringify(j)); t = Buffer.concat([t, Buffer.alloc((4 - (t.length % 4)) % 4, 32)]); const testa = Buffer.from(b.subarray(0, 20)); testa.writeUInt32LE(20 + t.length + resto.length, 8); testa.writeUInt32LE(t.length, 12); writeFileSync(f, Buffer.concat([testa, t, resto]));
}
for (const q of chi) {
  const [n, conti = ''] = q.split(':'), T = conti.split(',').map(Number), d = await io.read(`${lav}/${n}.glb`), r = d.getRoot(), dati = r.listNodes().map((x) => x.getExtras()).find((e) => e.livelli) ?? {};
  if (!conti && dove === 'famigli') [/^leoncino_[23]/.test(n) ? 3400 : 3000, 1200, 500].forEach((x, i) => { T[i] = x - (dati.livelli?.punte?.[i] ?? 0); });      // i limiti contano anche le ciocche; la criniera ne ha tante, e da vicino il muso e la lanterna non devono pagarle
  if (existsSync(`${lav}/${n}_bc.png`) && !r.listTextures().length) for (const m of r.listMaterials()) { // bardature: i quadri sono a parte
    const f = async (k, l) => { const i = sharp(readFileSync(`${lav}/${n}_${k}.png`)).removeAlpha(), w = (await i.metadata()).width; return d.createTexture(`${n}_${k}`).setMimeType('image/png').setImage(await i.resize(Math.round(w * l)).png().toBuffer()); }; const orm = await f('orm', 0.5);
    m.setName(m.getName().replace(/\.\d+$/, '')).setBaseColorFactor([1, 1, 1, 1]).setBaseColorTexture(await f('bc', 1)).setNormalTexture(await f('n', 0.5)).setMetallicRoughnessTexture(orm).setOcclusionTexture(orm).setRoughnessFactor(1).setMetallicFactor(1).setDoubleSided(true);
  } else for (const t of r.listTextures()) { if (/orm$/.test(t.getName())) await riduci(t, 0.5); if (process.env.RILIEVO && /rilievo$/.test(t.getName())) await riduci(t, +process.env.RILIEVO / t.getSize()[0]); }
  await d.transform(dedup({ keepUniqueNames: true }), weld()); const conto = [];
  for (const m of r.listMeshes()) for (const p of m.listPrimitives()) {
    const nome = p.getMaterial().getName(), dato = dati.livelli?.[nome], idx = new Uint32Array(p.getIndices().getArray()), P = p.getAttribute('POSITION'), pos = new Float32Array(P.getArray()), N = new Float32Array(p.getAttribute('NORMAL').getArray()), U = new Float32Array(p.getAttribute('TEXCOORD_0').getArray()), pezzi = [], out = [];
    if (dato) { let da = 0; for (const c of dato) { pezzi.push(idx.slice(da, da + c * 3)); da += c * 3; } }
    else { const A = new Float32Array((N.length / 3) * 5); for (let i = 0; i < N.length / 3; i++) { A.set(N.subarray(i * 3, i * 3 + 3), i * 5); A.set(U.subarray(i * 2, i * 2 + 2), i * 5 + 3); }
      const fisso = attornoAgliOcchi(r, p, pos, n); let prima = idx; for (const t of T) { if (t * 3 >= idx.length) { pezzi.push(idx); continue; } let [x] = MeshoptSimplifier.simplifyWithAttributes(prima, pos, 3, A, 5, [0.35, 0.35, 0.35, 0.6, 0.6], prima === idx ? fisso : null, t * 3, 1, []); if (dove === 'famigli' && x.length > t * 3 * 1.02) { const [z] = MeshoptSimplifier.simplifyWithAttributes(prima, pos, 3, A, 5, [0.35, 0.35, 0.35, 0.6, 0.6], prima === idx ? fisso : null, t * 3, 1, ['Permissive', 'Prune']); if (z.length < x.length && z.length > t * 1.5) x = z; } if (x.length > t * 3 * 1.2) { const [y] = MeshoptSimplifier.simplifySloppy(x, pos, 3, null, t * 3, 1); if (y.length > t * 3 * 0.5) x = y; } pezzi.push(x); prima = x; } }
    const liv = []; let da = 0; for (const x of pezzi) { const y = new Uint32Array(x); liv.push([da, y.length]); da += y.length; out.push(...y); }
    p.setIndices(d.createAccessor().setType('SCALAR').setArray(P.getCount() > 65535 ? new Uint32Array(out) : new Uint16Array(out)).setBuffer(r.listBuffers()[0])); p.setExtras({ livelli: liv }); m.setExtras({ ...m.getExtras(), livelli: liv }); conto.push(nome + ' ' + liv.map((l) => l[1] / 3).join('/'));
  }
  if (dove === 'famigli') fermi(r); const num = { isSetKTX2SRGBTransferFunc: false, isPerceptual: false }, base = { generateMipmap: true, imageDecoder };
  await d.transform(resample({ tolerance: dove === 'famigli' ? 4e-4 : 1e-4 }), prune({ keepLeaves: true, keepAttributes: true, keepExtras: true }), quantize({ quantizePosition: 14, quantizeNormal: 9, quantizeTexcoord: 13 }), ktx2({ isUASTC: true, needSupercompression: true, enableRDO: true, rdoQualityLevel: +(process.env.RDO ?? 3), slots: /normal/i, ...base, ...num }), ktx2({ isUASTC: false, qualityLevel: 160, compressionLevel: 2, slots: /metallic|occlusion/i, ...base, ...num }), ktx2({ isUASTC: false, qualityLevel: +(process.env.QUALITA ?? 235), compressionLevel: 3, isPerceptual: true, slots: /baseColor|emissive/i, ...base }));
  if (dove === 'famigli') interi(r); d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE }); await io.write(`${USCITA}${n}.glb`, d); if (dove === 'famigli') asciuga(`${USCITA}${n}.glb`); console.log(n, conto.join(', '), (statSync(`${USCITA}${n}.glb`).size / 1e3).toFixed(0), 'KB');
}
