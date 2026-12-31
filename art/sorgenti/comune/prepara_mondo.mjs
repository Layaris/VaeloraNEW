// Rende leggeri modelli e texture del mondo.
//   node prepara_mondo.mjs glb ingresso.glb uscita.glb        dati per vertice a 8 bit (COLOR_0) + geometria compressa
//   node prepara_mondo.mjs dividi tutto.glb base.glb vicino.glb nome1,nome2   i pezzi nominati vanno in un secondo file, che il gioco scarica dopo l'ingresso
//   node prepara_mondo.mjs cambia vecchio.glb nuovi.glb   i pezzi di nuovi.glb (già passati da 'glb') prendono il posto di quelli con lo stesso nome in vecchio.glb; gli altri restano com'erano
//   node prepara_mondo.mjs tex cartellaPng cartellaUscita [nomi...]   KTX2: colore in ETC1S 1024, rilievo in UASTC 512 ('piccole' al posto di 'tex': i rilievi a 256 per il primo ingresso, nome_n1.ktx2)
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { mergeDocuments, prune, unpartition, weld, reorder, quantize } from '@gltf-transform/functions'; import { EXTMeshoptCompression } from '@gltf-transform/extensions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'; import { encodeToKTX2 } from 'ktx2-encoder'; import sharp from 'sharp'; import fs from 'node:fs';
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const [modo, da, a, ...nomi] = process.argv.slice(2);
if (modo === 'glb') {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
  const doc = await io.read(da), nomiDi = (d) => new Set(d.getRoot().listNodes().filter((n) => n.getMesh()).map((n) => n.getName())), nuovi = nomiDi(doc);
  // Blender aggiunge .001 quando un nome è già preso: il gioco non troverebbe più il pezzo. Meglio fermarsi qui e lasciare il file buono.
  const doppi = [...nuovi].filter((n) => /\.\d{3}$/.test(n)), persi = fs.existsSync(a) && !nomi.includes('togli') ? [...nomiDi(await io.read(a))].filter((n) => !nuovi.has(n)) : [];
  if (doppi.length || persi.length) { console.error('-> NON SCRITTO', a, doppi.length ? 'nomi doppi: ' + doppi : '', persi.length ? 'pezzi spariti (se è voluto aggiungi "togli"): ' + persi : ''); process.exit(1); }
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
    const t = p.getAttribute('TEXCOORD_0'); // le coordinate stanno in 0..32: divise per 32 entrano in 16 bit (il motore rimoltiplica)
    if (t) { const w = t.getArray(), z = new Uint16Array(w.length); let fuori = 0; for (let i = 0; i < w.length; i++) { if (w[i] > 32) fuori++; z[i] = Math.round(Math.min(1, Math.max(0, w[i] / 32)) * 65535); } t.setArray(z).setNormalized(true); if (fuori) console.log("fuori misura", m.getName(), fuori); }
    if (/^(pinnacolo|parete)_\w+/.test(m.getName()) && !/foglie/.test(m.getName())) { // le schegge staccate dal corpo della guglia si vedrebbero sospese nel cielo: via
      const P = p.getAttribute('POSITION').getArray(), I = p.getIndices().getArray(), chi = new Map(), su = []; const capo = (i) => { while (su[i] !== i) i = su[i] = su[su[i]]; return i; };
      const di = Array.from({ length: P.length / 3 }, (_, i) => { const k = [0, 1, 2].map((c) => Math.round(P[i * 3 + c] * 1000)).join(); if (!chi.has(k)) { chi.set(k, su.length); su.push(su.length); } return chi.get(k); });
      for (let i = 0; i < I.length; i += 3) { su[capo(di[I[i + 1]])] = capo(di[I[i]]); su[capo(di[I[i + 2]])] = capo(di[I[i]]); } const n = new Map(); for (let i = 0; i < I.length; i += 3) { const c = capo(di[I[i]]); n.set(c, (n.get(c) ?? 0) + 1); }
      const minimo = I.length / 3 * 0.02, buoni = []; for (let i = 0; i < I.length; i += 3) if (n.get(capo(di[I[i]])) >= minimo) buoni.push(I[i], I[i + 1], I[i + 2]); console.log('-> schegge tolte', m.getName(), (I.length - buoni.length) / 3); p.getIndices().setArray(Uint32Array.from(buoni));
    }
    const la = p.getAttribute('_LASTRA'); if (la) la.setArray(Int16Array.from(la.getArray(), (v) => Math.round(Math.max(-1, Math.min(1, v / 4)) * 32767))).setNormalized(true); // misure dei conci, fino a 4 metri per parte
    const d = p.getAttribute('_DATI'); if (!d) continue;
    const v = d.getArray(), u = new Uint8Array(v.length); for (let i = 0; i < v.length; i++) u[i] = Math.round(Math.min(1, Math.max(0, v[i])) * 255);
    p.setAttribute('COLOR_0', doc.createAccessor().setType('VEC4').setArray(u).setNormalized(true).setBuffer(doc.getRoot().listBuffers()[0])); p.setAttribute('_DATI', null); d.dispose();
  }
  await doc.transform(prune({ keepAttributes: true }), weld(), reorder({ encoder: MeshoptEncoder, target: 'size' }), quantize({ quantizePosition: /borgo/.test(a) ? 12 : 13, quantizeNormal: 8, quantizeTexcoord: 13, quantizeColor: 8, normalizeWeights: false }));
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const prova = a.replace(/\.glb$/, '.nuovo.glb'); await io.write(prova, doc); fs.renameSync(prova, a); // mai un file a metà: gli altri girano sulla stessa cartella
  console.log(a, (fs.statSync(da).size / 1e6).toFixed(2), '->', (fs.statSync(a).size / 1e6).toFixed(2), 'MB');
} else if (modo === 'cambia') {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder }), doc = await io.read(da), nuovo = await io.read(a), pezzi = (d) => d.getRoot().listNodes().filter((n) => n.getMesh()), qui = new Set(pezzi(doc).map((n) => n.getName()));
  for (const n of pezzi(nuovo)) if (!qui.has(n.getName())) { n.getMesh().dispose(); n.dispose(); } const cambiati = new Set(pezzi(nuovo).map((n) => n.getName())); for (const n of pezzi(doc)) if (cambiati.has(n.getName())) { n.getMesh().dispose(); n.dispose(); }
  mergeDocuments(doc, nuovo); const [scena, ...altre] = doc.getRoot().listScenes(); for (const s of altre) { for (const n of s.listChildren()) scena.addChild(n); s.dispose(); } await doc.transform(prune({ keepAttributes: true }), unpartition());
  const prova = da.replace(/\.glb$/, '.nuovo.glb'); await io.write(prova, doc); fs.renameSync(prova, da); console.log(da, 'cambiati', cambiati.size, (fs.statSync(da).size / 1e6).toFixed(2), 'MB');
} else if (modo === 'dividi') {
  const [vicino, elenco] = nomi, scelti = new Set(elenco.split(',')), io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
  const pezzi = [[a, (n) => !scelti.has(n)], [vicino, (n) => scelti.has(n)]].map(async ([file, tieni]) => {
    const doc = await io.read(da); for (const n of doc.getRoot().listNodes()) if (n.getMesh() && !tieni(n.getName())) { n.getMesh().dispose(); n.dispose(); }
    await doc.transform(prune({ keepAttributes: true })); const prova = file.replace(/\.glb$/, '.nuovo.glb'); await io.write(prova, doc); return [prova, file, doc.getRoot().listMeshes().length]; });
  for (const [prova, file, quanti] of await Promise.all(pezzi)) { fs.renameSync(prova, file); console.log(file, quanti, 'pezzi', (fs.statSync(file).size / 1e6).toFixed(2), 'MB'); }
} else {
  fs.mkdirSync(a, { recursive: true }); let tot = 0;
  const imageDecoder = async (b) => { const { data, info } = await sharp(b).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { data: new Uint8Array(data), width: info.width, height: info.height }; };
  for (const f of fs.readdirSync(da).filter((x) => x.endsWith('.png') && (!nomi.length || nomi.some((n) => x.startsWith(n + '_'))))) {
    const rilievo = f.endsWith('_n.png'), u = `${a}/${f.replace('.png', modo === 'piccole' ? '1.ktx2' : '.ktx2')}`; if (modo === 'piccole' && !rilievo) continue;
    const k = await encodeToKTX2(new Uint8Array(modo === 'piccole' ? await sharp(`${da}/${f}`).resize(256, 256, { kernel: 'cubic' }).png().toBuffer() : fs.readFileSync(`${da}/${f}`)), rilievo
      ? { isUASTC: true, needSupercompression: true, enableRDO: true, rdoQualityLevel: /^(legno|colmo|dettagli|lastre|assi|sasso|pietra|intonaco|erba|tegola|corteccia)/.test(f) ? 7 : 6.5, isNormalMap: false, isPerceptual: false, isSetKTX2SRGBTransferFunc: false, generateMipmap: true, imageDecoder }
      : { isUASTC: false, qualityLevel: /^(erba|terra|roccia|tegola|foglie|aghi|stoffe)/.test(f) ? 165 : 128, compressionLevel: 2, isPerceptual: true, isSetKTX2SRGBTransferFunc: true, generateMipmap: true, imageDecoder });
    fs.writeFileSync(u, k); tot += k.length; console.log(f, (k.length / 1024).toFixed(0), 'KB');
  }
  console.log('totale', (tot / 1e6).toFixed(2), 'MB');
}
