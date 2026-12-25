// Dai file grezzi ai file del gioco: una sola maglia e un solo materiale per persona, con quattro livelli di dettaglio in fila nello stesso indice
// (stessi vertici, altri triangoli); movimenti ridotti; un'unica coppia di quadri affiancati (volti a sinistra, abiti a destra) in KTX2 per tutti.
// Uso: node finisci.mjs <cartella di lavoro> [nomi separati da virgola | trame | tutto | nuovi | trame_b | soldato]. 'nuovi' e 'mestieri' = chi sta nel secondo e nel terzo quadro (paesani_trame_b.glb, paesani_trame_c.glb), che il gioco carica dopo gli altri.
import { NodeIO, Document } from '@gltf-transform/core'; import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions'; import { dedup, prune, weld, resample, compactPrimitive, quantize } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer'; import { ktx2 } from 'ktx2-encoder/gltf-transform'; import sharp from 'sharp'; import { statSync, readFileSync, writeFileSync, existsSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const [lav, cosa = 'tutto'] = process.argv.slice(2); const R = fileURLToPath(new URL('../../../../', import.meta.url)), P = R + 'apps/client/public/modelli/personaggi/'; const NOMI = ['fabbro', 'mercante_generale', 'custode', 'maestro_armi', 'mercante_stoffe', 'guardia', 'mercante_armi', 'passante_a', 'passante_b'], NUOVI = ['maestro_vie', 'capitano', 'saggio', 'stalliere'], MESTIERI = ['pescatore', 'minatore', 'gioielliere', 'allevatrice']; /** I quadri che il gioco carica dopo: lettera del file, chi ci sta. */
const DOPO = { nuovi: ['b', NUOVI], mestieri: ['c', MESTIERI] }, TUTTI = [...NOMI, ...NUOVI, ...MESTIERI], serie = (id) => (NUOVI.includes(id) ? 2 : MESTIERI.includes(id) ? 3 : 1);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const im = (lato) => async (b) => { const { data, info } = await sharp(b).resize(lato, lato, { fit: 'inside', withoutEnlargement: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { data: new Uint8Array(data), width: info.width, height: info.height }; };
/** Triangoli voluti per livello e gruppo: v volti e mani, vm capelli, a abiti, am stoffe a due facce. */
const LIVELLI = [{ v: 5300, vm: 2100, a: 4000, am: 2900 }, { v: 2100, vm: 900, a: 1750, am: 1250 }, { v: 950, vm: 400, a: 1000, am: 700 }, { v: 400, vm: 180, a: 600, am: 390 }], ERRORE = [0.06, 0.12, 0.3, 0.6];
/** I baffi pelo per pelo di questi due si pagano con triangoli della nuca, sotto l'elmo e il berretto. */
const MENO = { mercante_generale: 270, guardia: 400 };
/** Toglie triangoli guardando anche le normali: la luce sulla pelle resta liscia. */
function riduci(q, I, indici, err, fermi, mano, luce = 0.6) {
  const lock = new Uint8Array(q.n); for (const i of new Set(I)) { const x = q.pos[i * 3], y = q.pos[i * 3 + 1], z = q.pos[i * 3 + 2]; if (fermi.some((f) => Math.hypot(x - f[0], y - f[1], z - f[2]) < f[3])) lock[i] = 1; if (mano && q.w[i * 4] > 0.98 && q.j[i * 4] === mano.i && Math.hypot(x - mano.p[0], y - mano.p[1], z - mano.p[2]) > 0.17) lock[i] = 1; }
  return MeshoptSimplifier.simplifyWithAttributes(I, q.pos, 3, q.nor, 3, [luce, luce, luce], lock, Math.floor(indici / 3) * 3, err, [])[0];
}
/** I pezzi staccati di un gruppo (stivale, cintura, falda...): da lontano ognuno tiene la sua parte di triangoli, così nessuno sparisce. */
function pezzi(q, I) {
  const id = new Map(), su = []; const cima = (i) => { while (su[i] !== i) i = su[i] = su[su[i]]; return i; }; const di = new Map(), nodo = (v) => { let n = di.get(v); if (n === undefined) { const k = [0, 1, 2].map((h) => Math.round(q.pos[v * 3 + h] * 2e4)).join(); n = id.get(k); if (n === undefined) { n = su.length; su.push(n); id.set(k, n); } di.set(v, n); } return n; };
  for (let t = 0; t < I.length; t += 3) { const a = cima(nodo(I[t])); su[cima(nodo(I[t + 1]))] = a; su[cima(nodo(I[t + 2]))] = a; }
  const g = new Map(); for (let t = 0; t < I.length; t += 3) { const c = cima(nodo(I[t])); if (!g.has(c)) g.set(c, { I: [], area: 0 }); const p = g.get(c), v = [0, 1, 2].map((h) => { p.I.push(I[t + h]); return q.pos.subarray(I[t + h] * 3, I[t + h] * 3 + 3); }), e = [0, 1, 2].map((h) => v[1][h] - v[0][h]), f = [0, 1, 2].map((h) => v[2][h] - v[0][h]); p.area += Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]) / 2; }
  return [...g.values()];
}
/** Le minuzie (gemme, borchie) da vicino tengono pochi triangoli, da lontano spariscono: area minima in metri quadri per livello. */
const MINUZIA = [0, 0, 0.0015, 0.004];
function riduciPezzi(q, I, indici, err, mano, l) {
  const P = pezzi(q, I).filter((p) => p.area > MINUZIA[l]), out = [], n = (p) => p.I.length; let resto = indici, aperti = P.filter((p) => { p.fisso = mano && p.I.every((i) => q.w[i * 4] > 0.98 && q.j[i * 4] === mano.i); return !p.fisso; });
  for (let giro = 0; giro < 8; giro++) { const s = aperti.reduce((a, p) => a + p.area ** 0.7, 0), pieni = aperti.filter((p) => n(p) <= resto * p.area ** 0.7 / s); if (!pieni.length) { aperti.forEach((p) => (p.t = resto * p.area ** 0.7 / s)); break; } pieni.forEach((p) => { p.t = n(p); resto -= n(p); }); aperti = aperti.filter((p) => !pieni.includes(p)); if (!aperti.length) break; }
  for (const p of P) { const t = p.fisso ? Math.max(180, n(p) * 0.35) : Math.max(p.area < 0.004 ? 12 : 36, p.t ?? 0); out.push(...(n(p) > t ? riduci(q, Uint32Array.from(p.I), t, p.fisso ? 0.02 : err, [], null, 0.12) : p.I)); }
  return Uint32Array.from(out);
}
/** Triangoli in ordine comodo per la scheda grafica, senza cambiare i vertici. */
function inFila(I) { const a = I.slice(), [remap] = MeshoptEncoder.reorderMesh(a, true, false), inv = new Uint32Array(remap.length); remap.forEach((n, v) => { if (n !== 0xffffffff) inv[n] = v; }); return a.map((n) => inv[n]); }
async function persona(id) {
  const d = await io.read(`${lav}/g_${id}.glb`), r = d.getRoot(); await d.transform(weld()); const nodo = r.listNodes().find((n) => n.getMesh()), mesh = nodo.getMesh(), buf = r.listBuffers()[0];
  const prim = mesh.listPrimitives(), n = prim.reduce((a, p) => a + p.getAttribute('POSITION').getCount(), 0), q = { n, pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), uv: new Float32Array(n * 2), j: new Uint8Array(n * 4), w: new Float32Array(n * 4) }, gruppi = {}; let o = 0;
  for (const p of prim) {
    const k = p.getMaterial().getName().slice(8), m = p.getAttribute('POSITION').getCount(), e = [0, 0, 0, 0]; const copia = (s, a, c, f) => { const g = p.getAttribute(s); for (let i = 0; i < m; i++) { g.getElement(i, e); if (f) f(e); for (let h = 0; h < c; h++) a[(o + i) * c + h] = e[h]; } };
    copia('POSITION', q.pos, 3); copia('NORMAL', q.nor, 3); copia('TEXCOORD_0', q.uv, 2, (e) => { e[0] = e[0] * 0.5 + (k[0] === 'a' ? 0.5 : 0); }); copia('JOINTS_0', q.j, 4); copia('WEIGHTS_0', q.w, 4); gruppi[k] = Uint32Array.from(p.getIndices().getArray(), (i) => i + o); o += m;
  }
  { // triangoli scritti due volte nello stesso posto: con quelli la riduzione si ferma
    const visti = new Set(), I = gruppi.v, k = (i) => [0, 1, 2].map((h) => Math.round(q.pos[i * 3 + h] * 2e4)).join(), buoni = []; for (let t = 0; t < I.length; t += 3) { const c = [k(I[t]), k(I[t + 1]), k(I[t + 2])].sort().join('|'); if (!visti.has(c)) { visti.add(c); buoni.push(I[t], I[t + 1], I[t + 2]); } } if (buoni.length < I.length) { console.log(id, 'triangoli doppi tolti', (I.length - buoni.length) / 3); const usati = new Set(buoni); for (const i of new Set(I)) if (!usati.has(i)) q.pos[i * 3] += 0.003 + i * 1e-6; gruppi.v = Uint32Array.from(buoni); }
  }
  const fermi = JSON.parse(readFileSync(`${lav}/fermi_${id}.json`)), ossa = nodo.getSkin().listJoints(), h = ossa.findIndex((q) => q.getName() === 'hand_r'), mano = { i: h, p: ossa[h].getWorldTranslation() }; const tutti = [], livelli = [];
  LIVELLI.forEach((T, l) => {
    const I = []; for (const k in gruppi) { const t = (!l && id === 'fabbro' ? { ...T, v: 7600, a: 3700, am: 1700 } : id === 'fabbro' ? { ...T, v: T.v * 1.5 } : T)[k] * 3 - (!l && k === 'v' ? (MENO[id] ?? 0) * 3 : 0); if (gruppi[k].length > t) gruppi[k] = l && k[0] === 'a' ? riduciPezzi(q, gruppi[k], t, ERRORE[l], mano, l) : riduci(q, gruppi[k], t, ERRORE[l], l < 2 && k === 'v' ? (l ? fermi.map((f) => [f[0], f[1], f[2], f[3] * 0.6]) : fermi) : [], k === 'a' ? mano : null); I.push(...gruppi[k]); }
    livelli.push([tutti.length, I.length]); tutti.push(...inFila(Uint32Array.from(I)));
  });
  const acc = (t, a) => d.createAccessor().setType(t).setArray(a).setBuffer(buf), mat = d.createMaterial('paesani').setDoubleSided(true).setAlphaMode('MASK').setAlphaCutoff(0.5);
  const u = d.createPrimitive().setMaterial(mat).setIndices(acc('SCALAR', Uint32Array.from(tutti))).setAttribute('POSITION', acc('VEC3', q.pos)).setAttribute('NORMAL', acc('VEC3', q.nor)).setAttribute('TEXCOORD_0', acc('VEC2', q.uv)).setAttribute('JOINTS_0', acc('VEC4', q.j)).setAttribute('WEIGHTS_0', acc('VEC4', q.w));
  for (const p of prim) { mesh.removePrimitive(p); p.dispose(); } mesh.addPrimitive(u).setName(id).setExtras({ livelli }); compactPrimitive(u);
  await d.transform(resample({ tolerance: 3e-4 }), dedup({ keepUniqueNames: true }), prune({ keepLeaves: true, keepAttributes: true, keepExtras: true }), quantize({ quantizeNormal: 10, quantizePosition: 14, quantizeTexcoord: 15 }));
  d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const f = `${P}paesani_${id}.glb`; await io.write(f, d); console.log(`paesani_${id}.glb`, livelli.map((l) => l[1] / 3).join(' / '), 'triangoli', u.getAttribute('POSITION').getCount(), 'vertici', (statSync(f).size / 1e6).toFixed(2), 'MB');
}
async function trame(suff, fine, lati) {
  const d = new Document(), b = d.createBuffer(), sc = d.createScene(), acc = (t, a) => d.createAccessor().setType(t).setArray(a).setBuffer(b); const pos = acc('VEC3', new Float32Array([0, 0, 0, 1e-3, 0, 0, 0, 1e-3, 0])), nor = acc('VEC3', new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1])), uv = acc('VEC2', new Float32Array([0, 0, 1, 0, 0, 1]));
  /** Volti a sinistra, abiti a destra. */
  const quadro = async (n, lato) => { const canali = n === 'bc' ? 4 : 3, l = await Promise.all(['v', 'a'].map((g) => { let s = sharp(`${lav}/paesani_${g}${suff}_${n}.png`); if (canali === 3) s = s.removeAlpha(); return s.resize(lato, lato, { kernel: 'lanczos3' }).raw().toBuffer(); })), a = Buffer.alloc(lato * 2 * lato * canali), riga = lato * canali; for (let y = 0; y < lato; y++) for (let k = 0; k < 2; k++) l[k].copy(a, (y * 2 + k) * riga, y * riga, (y + 1) * riga); return d.createTexture('paesani_' + n).setMimeType('image/png').setImage(await sharp(a, { raw: { width: lato * 2, height: lato, channels: canali } }).png({ compressionLevel: 3 }).toBuffer()); };
  const [bc, n, orm] = [await quadro('bc', lati[0]), await quadro('n', lati[1]), await quadro('orm', lati[2])]; const m = d.createMaterial('paesani').setBaseColorTexture(bc).setNormalTexture(n).setMetallicRoughnessTexture(orm).setOcclusionTexture(orm).setAlphaMode('MASK').setAlphaCutoff(0.5).setDoubleSided(true);
  sc.addChild(d.createNode('campioni').setMesh(d.createMesh('campioni').addPrimitive(d.createPrimitive().setAttribute('POSITION', pos).setAttribute('NORMAL', nor).setAttribute('TEXCOORD_0', uv).setMaterial(m))));
  // rilievo e ruvidità sono numeri, non colori: senza queste due voci il gioco li legge come sRGB e storce ogni normale
  const numeri = { isSetKTX2SRGBTransferFunc: false, isPerceptual: false }, base = { generateMipmap: true, imageDecoder: im(4096) };
  await d.transform(ktx2({ isUASTC: true, needSupercompression: true, slots: /normal/i, ...base, ...numeri }), ktx2({ isUASTC: false, qualityLevel: 200, compressionLevel: 2, slots: /metallic|occlusion/i, ...base, ...numeri }), ktx2({ isUASTC: false, qualityLevel: 255, compressionLevel: 4, isPerceptual: false, slots: /baseColor/i, ...base }));
  for (const t of d.getRoot().listTextures()) console.log(t.getName(), t.getMimeType(), t.getSize(), (t.getImage().byteLength / 1e6).toFixed(2), 'MB');
  const f = P + `paesani_trame${fine}.glb`; await io.write(f, d); console.log(`paesani_trame${fine}.glb`, (statSync(f).size / 1e6).toFixed(2), 'MB');
}
/** Il soldato del Borgo ha il corpo e i colori della guardia: di suo ha solo le mosse, in un file leggero senza maglia. */
async function soloMosse(id, nome, da = 'g', tol = 3e-4) {
  const d = await io.read(`${lav}/${da}_${id}.glb`), r = d.getRoot(); for (const n of r.listNodes()) { n.setMesh(null); n.setSkin(null); } for (const l of [r.listSkins(), r.listMeshes(), r.listMaterials(), r.listTextures()]) for (const x of l) x.dispose();
  await d.transform(resample({ tolerance: tol }), dedup({ keepUniqueNames: true }), prune({ keepLeaves: true })); d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const f = `${P}paesani_${nome}.glb`; await io.write(f, d); console.log(`paesani_${nome}.glb`, r.listAnimations().map((a) => a.getName()).join(' '), (statSync(f).size / 1e3).toFixed(0), 'KB');
}
/** Chi si veste come un altro: stesso modello, abiti di un altro colore. */
const COME = { guardia_lontana: { come: 'guardia', tinta: '#c9b48e' } };
if (cosa === 'soldato') { await soloMosse('soldato_borgo', 'soldato_mosse'); process.exit(0); }
/** Le attività ampie e le camminate: file a parte, si scaricano a gioco avviato. 'vive' le rifà tutte, 'vive:nome,nome' solo quelle. */
if (cosa.startsWith('vive')) for (const id of TUTTI) if (existsSync(`${lav}/v_${id}.glb`) && (cosa === 'vive' || cosa.slice(5).split(',').includes(id))) await soloMosse(id, 'vive_' + id, 'v', 1e-3);
const chi = cosa.startsWith('vive') ? [] : cosa === 'tutto' ? NOMI : DOPO[cosa] ? DOPO[cosa][1] : cosa.split(',').filter((n) => TUTTI.includes(n)); for (const id of chi) await persona(id); if (cosa === 'tutto' || cosa === 'trame') await trame('', '', [2048, 1024, 512]);
for (const [n, [l, g]] of Object.entries(DOPO)) if (cosa === n || cosa === 'trame_' + l) await trame('_' + g[0], '_' + l, [1536, 768, 384]);
const j = {}; for (const id of TUTTI) if (existsSync(`${lav}/g_${id}.json`)) j[id] = { ...(serie(id) > 1 ? { serie: serie(id) } : {}), ...JSON.parse(readFileSync(`${lav}/g_${id}.json`)), ...(existsSync(`${lav}/v_${id}.json`) ? { vive: JSON.parse(readFileSync(`${lav}/v_${id}.json`)) } : {}) };
for (const [id, c] of Object.entries(COME)) if (j[c.come]) j[id] = { ...c, ...j[c.come] };
writeFileSync(R + 'apps/client/src/personaggi/mosse-paesani.ts', '// Generato da art/sorgenti/personaggi/paesani/finisci.mjs: durate ed eventi in secondi, testa = altezza in metri, serie 2 e 3 = quadri di colori che arrivano dopo, vive = attività ampie e camminate (paesani_vive_<nome>.glb; passo = metri al secondo).\nexport const MOSSE_PAESANI: Record<string, { serie?: number; come?: string; tinta?: string; testa: number; palpebra?: number; ferro?: number[][]; colpo?: number[]; mosse: Record<string, { durata: number; eventi: [number, string][] }>; vive?: Record<string, { durata: number; eventi: [number, string][]; passo?: number }> }> = {\n' + Object.entries(j).map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`).join('\n') + '\n};\n');
