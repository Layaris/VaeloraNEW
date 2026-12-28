// Ultimo passo dei gesti: mette mangia, carezza e dorme nei modelli finiti, senza toccare forma e quadri. Uso: node gesti.mjs <cartella di lavoro> [specie_stadio ...]
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { prune, resample } from '@gltf-transform/functions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
const [lav, ...chi] = process.argv.slice(2), QUI = fileURLToPath(new URL('../../../apps/client/public/modelli/famigli/', import.meta.url)); await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
for (const n of chi.length ? chi : readdirSync(QUI).filter((f) => /_[123]\.glb$/.test(f)).map((f) => f.slice(0, -4))) {
  const f = `${lav}/${n}.gesti.json`; if (!existsSync(f)) { console.log(n, 'manca'); continue; } const dati = JSON.parse(readFileSync(f, 'utf8')), prima = statSync(`${QUI}${n}.glb`).size, d = await io.read(`${QUI}${n}.glb`), r = d.getRoot(), buf = r.listBuffers()[0], nodi = new Map(r.listNodes().map((x) => [x.getName(), x]));
  for (const a of r.listAnimations()) if (dati.mosse[a.getName()]) { for (const s of a.listSamplers()) s.dispose(); for (const c of a.listChannels()) c.dispose(); a.dispose(); }
  for (const [nome, m] of Object.entries(dati.mosse)) {
    const a = d.createAnimation(nome), t = d.createAccessor().setType('SCALAR').setArray(Float32Array.from(m.t)).setBuffer(buf);
    for (const [via, che, tipo] of [['rotation', m.r, 'VEC4'], ['translation', m.t_, 'VEC3'], ['scale', m.s, 'VEC3']]) for (const [o, v] of Object.entries(che)) { const s = d.createAnimationSampler().setInput(t).setOutput(d.createAccessor().setType(tipo).setArray(Float32Array.from(v.flat())).setBuffer(buf)).setInterpolation('LINEAR'); a.addSampler(s).addChannel(d.createAnimationChannel().setSampler(s).setTargetNode(nodi.get(o)).setTargetPath(via)); }
  }
  for (const x of r.listNodes()) { const e = x.getExtras(); if (e.velocita) x.setExtras({ ...e, cibo: dati.cibo, ...(dati.mano !== undefined && { mano: dati.mano }) }); }
  await d.transform(resample({ tolerance: 4e-4 }), prune({ keepLeaves: true, keepAttributes: true, keepExtras: true }));
  const fatti = new Set(); for (const a of r.listAnimations()) for (const c of a.listChannels()) { const o = c.getSampler().getOutput(); if (c.getTargetPath() !== 'rotation' || fatti.has(o) || o.getNormalized()) continue; fatti.add(o); o.setArray(Int16Array.from(o.getArray(), (x) => Math.round(Math.max(-1, Math.min(1, x)) * 32767))).setNormalized(true); }
  await io.write(`${QUI}${n}.glb`, d); asciuga(`${QUI}${n}.glb`); console.log(n, (prima / 1e3).toFixed(0), '->', (statSync(`${QUI}${n}.glb`).size / 1e3).toFixed(0), 'KB', r.listAnimations().map((a) => a.getName()).join(' '));
}
/** come in finisci.mjs: via dall'indice le voci che valgono già così e i campionatori doppi */
function asciuga(f) {
  const b = readFileSync(f), l = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + l)), resto = b.subarray(20 + l);
  for (const a of j.accessors) { if (!a.normalized) delete a.normalized; if (!a.byteOffset) delete a.byteOffset; }
  for (const a of j.animations ?? []) { const gia = new Map(), n = []; const dove_ = a.samplers.map((s) => { const k = s.input + ',' + s.output; if (!gia.has(k)) { gia.set(k, n.length); n.push(s.interpolation === 'LINEAR' ? { input: s.input, output: s.output } : s); } return gia.get(k); }); a.samplers = n; for (const c of a.channels) c.sampler = dove_[c.sampler]; }
  let t = Buffer.from(JSON.stringify(j)); t = Buffer.concat([t, Buffer.alloc((4 - (t.length % 4)) % 4, 32)]); const testa = Buffer.from(b.subarray(0, 20)); testa.writeUInt32LE(20 + t.length + resto.length, 8); testa.writeUInt32LE(t.length, 12); writeFileSync(f, Buffer.concat([testa, t, resto]));
}
