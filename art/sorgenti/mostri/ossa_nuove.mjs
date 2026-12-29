// Mette nei .glb le due morti di scheletro e Re cotte da ossa_nuove.py (morte2, morte3), ossa delle stoffe comprese. Uso: node ossa_nuove.mjs <cartella> scheletro re_scheletro   poi snello.mjs
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder }), [cartella, ...corpi] = process.argv.slice(2);
for (const nome of corpi) {
  const file = fileURLToPath(new URL(`../../../apps/client/public/modelli/mostri/${nome}.glb`, import.meta.url)), doc = await io.read(file), R = doc.getRoot(), buf = R.listBuffers()[0], D = JSON.parse(readFileSync(`${cartella}/${nome}_morti.json`, 'utf8')), nodi = new Map(); for (const n of R.listNodes()) if (!nodi.has(n.getName())) nodi.set(n.getName(), n);
  const acc = (tipo, a) => doc.createAccessor().setType(tipo).setArray(new Float32Array(a)).setBuffer(buf);
  for (const [n, m] of Object.entries(D)) {
    R.listAnimations().find((a) => a.getName() === n)?.dispose(); const a = doc.createAnimation(n), T = acc('SCALAR', m.t), uno = acc('SCALAR', [0]);
    const mette = (nodo, via, v, k) => { const fermo = v.every((x, i) => Math.abs(x - v[i % k]) < 1e-5), p = doc.createAnimationSampler().setInput(fermo ? uno : T).setOutput(acc('VEC' + k, fermo ? v.slice(0, k) : v)).setInterpolation('LINEAR'); a.addSampler(p).addChannel(doc.createAnimationChannel().setTargetNode(nodi.get(nodo)).setTargetPath(via).setSampler(p)); };
    for (const [o, t] of Object.entries(m.tracce)) { if (t.pos) mette(o, 'translation', t.pos, 3); if (t.q) mette(o, 'rotation', t.q, 4); }
  }
  for (const a of R.listAccessors()) if (a.listParents().every((x) => x === R || x.propertyType === 'Root')) a.dispose();
  await io.write(file, doc);
}
