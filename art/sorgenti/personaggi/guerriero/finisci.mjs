// Dai GLB grezzi ai file del gioco: occlusione collegata, livelli di dettaglio, KTX2 e meshopt. Le mosse (guerriero_mosse.glb) nascono altrove: qui non si toccano mai.
// Uso: node finisci.mjs <cartella di lavoro> [guerriero|guerriera|ninja|ninja_f|eclissario|eclissario_f|sciamana|sciamana_f] [cartella d'uscita]
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { dedup, prune, weld, compactPrimitive, meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer'; import { ktx2 } from 'ktx2-encoder/gltf-transform'; import sharp from 'sharp'; import { statSync, mkdirSync, readFileSync, existsSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
import { ginocchi } from '../ginocchi.mjs';
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const [lav, quale = 'guerriero', dove] = process.argv.slice(2), maghi = ['eclissario', 'eclissario_f', 'sciamana', 'sciamana_f'], chi = ['ninja', 'guerriera', 'ninja_f', ...maghi].includes(quale) ? quale : 'guerriero', donna = chi === 'guerriera' || chi.endsWith('_f'); const R = fileURLToPath(new URL('../../../../', import.meta.url)), P = dove ? dove + '/' : R + 'apps/client/public/modelli/personaggi/'; mkdirSync(P, { recursive: true });
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const im = (lato) => async (b) => { const { data, info } = await sharp(b).resize(lato, lato, { fit: 'inside', withoutEnlargement: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { data: new Uint8Array(data), width: info.width, height: info.height }; };
const tri = (d) => d.getRoot().listMeshes().reduce((s, m) => s + m.listPrimitives().reduce((a, p) => a + p.getIndices().getCount() / 3, 0), 0);
/** Alleggerisce tenendo conto di normali e pittura; nel livello da vicino il volto non si tocca, il resto paga per lui. */
function semplifica(d, rapporto, errore, volto, lontano) {
  const ossa = d.getRoot().listSkins()[0].listJoints().map((n) => n.getName()), testa = ossa.indexOf('head'), collo = ossa.indexOf('neck_01'), dita = new Set(donna ? ossa.flatMap((n, i) => (/^(index|middle|ring|pinky|thumb)_0[23]/.test(n) ? [i] : [])) : []);      // dita sottili: con meno facce i polpastrelli diventavano punte
  for (const m of d.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
    const P = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL'), T = p.getAttribute('TEXCOORD_0'), J = p.getAttribute('JOINTS_0'), W = p.getAttribute('WEIGHTS_0'), n = P.getCount(), xyz = new Float32Array(n * 3), at = new Float32Array(n * 5), ferma = new Uint8Array(n), e = [], opaco = p.getMaterial().getAlphaMode() === 'OPAQUE';
    for (let i = 0; i < n; i++) {
      P.getElement(i, e); xyz.set(e.slice(0, 3), i * 3); N.getElement(i, e); at.set(e.slice(0, 3), i * 5); T.getElement(i, e); at.set(e.slice(0, 2), i * 5 + 3);
      if (volto && opaco) { const j = J.getElement(i, []), w = W.getElement(i, []); let s = 0, q = 0; for (let k = 0; k < 4; k++) { if (j[k] === testa || j[k] === collo) s += w[k]; if (dita.has(j[k])) q += w[k]; } if (q > .5) ferma[i] = 1; if (s > .55 && xyz[i * 3 + 2] > (s > .97 ? .03 : -.02)) ferma[i] = 1; }
    }
    // livello medio: per chi conta gli errori le dita sono grandi il triplo, così perdono meno facce del resto e restano dita
    if (!volto && !lontano && dita.size) { const cen = {}, q = new Float32Array(n), cp = new Int32Array(n); for (let i = 0; i < n; i++) { const j = J.getElement(i, []), w = W.getElement(i, []); let m = 0; for (let k = 0; k < 4; k++) if (dita.has(j[k])) { q[i] += w[k]; if (w[k] > m) { m = w[k]; cp[i] = j[k]; } } if (q[i] > .5) { const c = (cen[cp[i]] ??= [0, 0, 0, 0]); for (let k = 0; k < 3; k++) c[k] += xyz[i * 3 + k]; c[3]++; } } for (let i = 0; i < n; i++) if (q[i] > .5) { const c = cen[cp[i]]; for (let k = 0; k < 3; k++) xyz[i * 3 + k] += (xyz[i * 3 + k] - c[k] / c[3]) * 2; } }
    // Guerriera e Guerriero, livello medio: anche le ginocchia contano di più, se no la gamba perde proprio le facce dietro la ginocchiera e la piastra resta staccata (prova in ginocchia.test.ts)
    /* da lontano lo scudo spariva del tutto (era un'isoletta) e con lui le ossa delle ginocchiere */ if (!volto && (chi === 'guerriero' || (chi === 'guerriera' && !lontano))) for (const nome of ['calf_l', 'calf_r']) { const g = d.getRoot().listSkins()[0].listJoints().find((q) => q.getName() === nome), m = g.getWorldMatrix(), k_ = donna ? .94 : 1, c = [m[12] / k_, m[13] / k_, m[14] / k_]; for (let i = 0; i < n; i++) { const v = [0, 1, 2].map((k) => xyz[i * 3 + k] - c[k]), s = Math.min(1, Math.max(0, (.18 - Math.hypot(...v)) / .08)); for (let k = 0; k < 3; k++) xyz[i * 3 + k] += v[k] * (lontano ? 1.6 : donna ? 1.5 : 3) * s; } }
    // Guerriero, livello medio (è quello che si vede da vicino in qualità bassa): la piega della bocca tiene i suoi punti, se no si apriva e ne usciva il nero di dentro; per chi conta gli errori il resto del volto è grande quasi il triplo
    const tratti = !volto && !lontano && opaco && chi === 'guerriero'; if (tratti) for (let i = 0; i < n; i++) { const x = xyz[i * 3], y = xyz[i * 3 + 1], z = xyz[i * 3 + 2], a = Math.abs(x); if (a < .028 && y > 1.669 && y < 1.681 && z > .10) ferma[i] = 1; const t = Math.min(1, Math.max(0, (y - 1.60) / .04)) * Math.min(1, Math.max(0, (z - .02) / .04)) * Math.min(1, Math.max(0, (1.80 - y) / .03)) * 1.7; xyz[i * 3] += x * t; xyz[i * 3 + 1] += (y - 1.70) * t; xyz[i * 3 + 2] += (z - .05) * t; }
    const I = new Uint32Array(p.getIndices().getArray()), meta = Math.floor(I.length / 3 * rapporto + (tratti ? 500 : 0)) * 3; const [r] = MeshoptSimplifier.simplifyWithAttributes(I, xyz, 3, at, 5, [.6, .6, .6, .6, .6], volto || tratti ? ferma : null, meta, errore, lontano ? ['Prune'] : []);
    p.setIndices(d.createAccessor().setType('SCALAR').setArray(r).setBuffer(d.getRoot().listBuffers()[0])); compactPrimitive(p);
  }
}
async function modello(da, a, lato, rapporto, taglio, errore = .01) {
  const d = await io.read(da); for (const n of d.getRoot().listNodes()) if (/^taglio_/.test(n.getName())) { n.getMesh()?.dispose(); n.dispose(); }      // i tagli di capelli in più hanno un file loro
  for (const m of d.getRoot().listMaterials()) { m.setOcclusionTexture(m.getMetallicRoughnessTexture()); m.setName(m.getName().split('.')[0]); if (m.getAlphaMode() !== 'OPAQUE') m.setAlphaMode('MASK').setAlphaCutoff(taglio).setDoubleSided(true); else m.setDoubleSided(false); }
  // nodi vuoti al centro del palmo chiuso, dove sta l'impugnatura: lì il gioco accende la perla di luce delle abilità del Ninja (la sinistra è anche il pugno che tiene l'arco)
  if (!chi.startsWith('guerrier')) for (const l of ['l', 'r']) { const n = d.getRoot().listNodes(), presa = n.find((q) => q.getName() === 'presa_' + l); if (!n.some((q) => q.getName() === 'mano_luce_' + l)) presa.addChild(d.createNode('mano_luce_' + l)); }
  // le donne hanno le stesse ossa degli uomini (braccia un poco più corte) e un corpo più piccolo: l'altezza vera la dà il nodo dello scheletro (corpo.SCALA_CORPO), così mosse e prese restano le stesse
  if (donna) d.getRoot().listNodes().find((q) => q.getName() === 'scheletro').setScale([.94, .94, .94]);
  await d.transform(dedup(), weld());
  if (chi === 'guerriero') { const s = d.getRoot().listScenes()[0]; s.setExtras({ ...s.getExtras(), viso: 3 }); }      // il volto misurato sulla tavola (fisionomia.py): la luce della pelle ha i suoi posti (personaggi/opaco.ts)
  if (rapporto < 1) semplifica(d, rapporto, errore, a.endsWith('_l0.glb'), a.endsWith('_l2.glb'));
  // il livello leggero fa anche l'ombra: la pelle del volto rientra di 4 mm, se no butta macchie di luce sul volto vero
  if (a.endsWith('_l2.glb')) { const testa = d.getRoot().listSkins()[0].listJoints().findIndex((n) => n.getName() === 'head'), v = [], q = [], fatti = new Set(); for (const m of d.getRoot().listMeshes()) for (const p of m.listPrimitives()) { if (p.getMaterial().getAlphaMode() !== 'OPAQUE') continue; const P = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL'), J = p.getAttribute('JOINTS_0'), W = p.getAttribute('WEIGHTS_0'); if (fatti.has(P)) continue; fatti.add(P); for (let i = 0; i < P.getCount(); i++) { const j = J.getElement(i, []), w = W.getElement(i, []); let s = 0; for (let k = 0; k < 4; k++) if (j[k] === testa) s += w[k]; P.getElement(i, v); N.getElement(i, q); P.setElement(i, v.map((x, k) => x - q[k] * .004 * s)); } } }
  await d.transform(prune({ keepLeaves: true, keepExtras: true })); const t = tri(d);
  // rilievo e ruvidità sono numeri, non colori: senza queste due voci il gioco li legge come sRGB e storce ogni normale
  const numeri = { isSetKTX2SRGBTransferFunc: false, isPerceptual: false };
  await d.transform(ktx2({ isUASTC: true, needSupercompression: true, enableRDO: chi !== 'guerriero', rdoQualityLevel: 1.5, slots: /normal/i, generateMipmap: true, imageDecoder: im(lato), ...numeri }), ktx2({ isUASTC: false, qualityLevel: 230, compressionLevel: 2, slots: /metallic|occlusion/i, generateMipmap: true, imageDecoder: im(lato), ...numeri }), ktx2({ isUASTC: false, qualityLevel: 255, compressionLevel: 3, slots: /baseColor/i, generateMipmap: true, imageDecoder: im(lato) }), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizeNormal: 10, quantizePosition: 14, quantizeTexcoord: 14, quantizationVolume: 'scene' }));
  if (!maghi.includes(chi) && !chi.startsWith('ninja')) console.log('ginocchiere:', ginocchi(d));
  await io.write(a, d); console.log('FATTO', a.split('/').pop(), t, 'triangoli', (statSync(a).size / 1e6).toFixed(2), 'MB');
}
/** I due tagli di capelli in più, a tre livelli di dettaglio in un file solo e senza immagini: usano quelle del corpo. Con loro viaggiano i rettangoli dell'immagine dove stanno i capelli di base: il gioco (personaggi/tagli.ts) li toglie da lì. */
async function tagli(a) {
  const d = await io.read(lav + '/guerriero.glb'), R = d.getRoot(), nodi = R.listNodes().filter((n) => /^taglio_\d$/.test(n.getName())); if (!nodi.length) return;
  for (const n of R.listNodes()) if (n.getMesh() && !nodi.includes(n)) { n.getMesh().dispose(); n.dispose(); }
  for (const m of R.listMaterials()) { m.setBaseColorTexture(null).setNormalTexture(null).setOcclusionTexture(null).setMetallicRoughnessTexture(null).setName(m.getName().split('.')[0]); if (m.getAlphaMode() !== 'OPAQUE') m.setAlphaMode('MASK').setAlphaCutoff(.45).setDoubleSided(true); }
  if (donna) R.listNodes().find((q) => q.getName() === 'scheletro').setScale([.94, .94, .94]);
  await d.transform(dedup(), weld()); const conto = [];
  for (const n of nodi) { const m = n.getMesh(); for (const [l, k, e] of [[0, .58, .006], [1, .27, .02], [2, .085, .08]]) { const q = d.createMesh(`${n.getName()}_l${l}`); let t = 0; for (const p of m.listPrimitives()) { const v = p.clone(); const [r] = sfoltisci(v, k * (chi === 'guerriero' ? .80 : 1), e * (chi === 'guerriero' ? 1.8 : 1), l); v.setIndices(d.createAccessor().setType('SCALAR').setArray(r).setBuffer(R.listBuffers()[0])); compactPrimitive(v); q.addPrimitive(v); t += r.length / 3; } n.getParentNode().addChild(d.createNode(q.getName()).setMesh(q).setSkin(n.getSkin())); conto.push(t); } n.dispose(); m.dispose(); }
  R.listScenes()[0].setExtras({ via: Object.values(JSON.parse(readFileSync(lav + '/rett.json', 'utf8'))) });
  await d.transform(prune({ keepLeaves: true, keepExtras: true, keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizeNormal: 8, quantizePosition: 13, quantizeTexcoord: 12, quantizationVolume: 'scene' })); await io.write(a, d); console.log('FATTO', a.split('/').pop(), conto.join(' '), 'triangoli', (statSync(a).size / 1e6).toFixed(2), 'MB');
}
/** Le ciocche si alleggeriscono in lunghezza; da lontano se ne tiene una parte sola, più larga: la sagoma resta piena. */
function sfoltisci(p, k, errore, l) {
  const P = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL'), T = p.getAttribute('TEXCOORD_0'), n = P.getCount(), xyz = new Float32Array(n * 3), at = new Float32Array(n * 5), e = [];
  for (let i = 0; i < n; i++) { P.getElement(i, e); xyz.set(e.slice(0, 3), i * 3); N.getElement(i, e); at.set(e.slice(0, 3), i * 5); T.getElement(i, e); at.set(e.slice(0, 2), i * 5 + 3); }
  const I = new Uint32Array(p.getIndices().getArray()), pieno = p.getMaterial().getAlphaMode() === 'OPAQUE'; if (l === 2 && pieno) return MeshoptSimplifier.simplifyWithAttributes(I, xyz, 3, at, 5, [.05, .05, .05, .01, .01], null, Math.floor(I.length / 3 * .16) * 3, .015, ['Permissive']);      // legacci e spilloni: tubi sottili, da lontano bastano pochi lati
  return MeshoptSimplifier.simplifyWithAttributes(I, xyz, 3, at, 5, [.25, .25, .25, .9, .9], null, Math.floor(I.length / 3 * k) * 3, errore, l === 2 ? ['Prune'] : []);
}
const [r0, r1, r2] = chi === 'sciamana' ? [.56, .238, .095] : maghi.includes(chi) ? [.56, .245, .095] : chi.startsWith('ninja') ? [.44, .19, .070] : donna ? [.455, .203, .070] : [.43, .170, .082];
for (const [l, ...k] of [[0, 2048, r0, .5, .0028], [1, 1024, r1, .45, .010], [2, 512, r2, .4, chi === 'guerriero' ? .09 : .05]]) if ((!process.env.LIVELLO || +process.env.LIVELLO === l) && (!process.env.SOLO || process.env.SOLO === 'corpo')) await modello(lav + '/guerriero.glb', `${P}${chi}_l${l}.glb`, ...k);
if (!process.env.SOLO || process.env.SOLO === 'tagli') await tagli(`${P}tagli_${chi}.glb`);
if (chi === 'guerriero' && existsSync(lav + '/sciabola.glb') && !process.env.SOLO) await modello(lav + '/sciabola.glb', P + 'sciabola.glb', 1024, 1, .5);
