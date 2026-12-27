// Mette nel .glb le mosse cotte da mosse_umane.py al posto di quelle con lo stesso nome; le altre restano come sono. Uso: node mosse_umane.mjs <mosse.json> <ingresso.glb> <uscita.glb>
// I pezzi che pendono (mantello, corde, campanelle) seguivano le mosse di prima: qui le loro tracce si tolgono, le rifa' varianti.mjs.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { readFileSync, statSync } from 'node:fs';
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder }), [dati, da, a_] = process.argv.slice(2);
const doc = await io.read(da), R = doc.getRoot(), buf = R.listBuffers()[0], D = JSON.parse(readFileSync(dati, 'utf8')), nodi = new Map(); for (const n of R.listNodes()) if (!nodi.has(n.getName())) nodi.set(n.getName(), n);
const acc = (tipo, a) => doc.createAccessor().setType(tipo).setArray(new Float32Array(a)).setBuffer(buf);
for (const [n, m] of Object.entries(D.mosse)) {
  let a = R.listAnimations().find((x) => x.getName() === n); if (!a) a = doc.createAnimation(n); for (const c of a.listChannels()) { const p = c.getSampler(); c.dispose(); p.dispose(); }
  const T = acc('SCALAR', m.t), T0 = acc('SCALAR', [0]), N = m.t.length, metti = (nodo, via, tipo, v) => { const l = v.length / N; let fermo = true; for (let i = l; i < v.length && fermo; i++) fermo = Math.abs(v[i] - v[i % l]) < 1e-5; const p = doc.createAnimationSampler().setInput(fermo ? T0 : T).setOutput(acc(tipo, fermo ? v.slice(0, l) : v)).setInterpolation('LINEAR'); a.addSampler(p).addChannel(doc.createAnimationChannel().setTargetNode(nodo).setTargetPath(via).setSampler(p)); };
  metti(nodi.get('bacino'), 'translation', 'VEC3', m.pos); D.ossa.forEach((o, i) => metti(nodi.get(o), 'rotation', 'VEC4', m.q[i])); if (m.corda) metti(nodi.get('corda'), 'translation', 'VEC3', m.corda);
}
// istanti dei colpi in secondi di mossa e velocita' vere di passo e corsa: li legge gioco/creatura.ts. 'gemello' = i valori del modello '_b', li mette a posto varianti.mjs sdoppia
for (const n of R.listNodes()) { const e = n.getExtras(); if (!e.colpo) continue; const colpo = { ...e.colpo }, x = { ...e }; for (const [m, q] of Object.entries(D.mosse)) { if (q.colpo) colpo[m] = q.colpo; if (q.velocita) { const [k, v] = q.velocita; if (m.endsWith('~b')) x.gemello = { ...x.gemello, [k]: v }; else x[k] = v; } } n.setExtras({ ...x, colpo }); }
for (const a of R.listAccessors()) if (a.listParents().every((x) => x === R || x.propertyType === 'Root')) a.dispose();
await io.write(a_, doc); console.log(a_, (statSync(da).size / 1e6).toFixed(2), '->', (statSync(a_).size / 1e6).toFixed(2), 'MB');
