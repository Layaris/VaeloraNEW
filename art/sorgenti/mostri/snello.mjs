// Alleggerisce le tracce delle mosse nei .glb già finiti senza cambiarle a occhio: rotazioni in interi a 16 bit (errore sotto 0,003 gradi), tempi e valori uguali scritti una volta sola.
// Uso: node art/sorgenti/mostri/snello.mjs lupo orso […]   (dopo mosse.mjs; si può ripetere senza danno)
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
for (const nome of process.argv.slice(2)) {
  const file = fileURLToPath(new URL(`../../../apps/client/public/modelli/mostri/${nome}.glb`, import.meta.url)), prima = statSync(file).size, doc = await io.read(file), R = doc.getRoot(), buf = R.listBuffers()[0];
  const uguali = new Map(), fatti = new Map(), stesso = (a) => { const v = a.getArray(), k = `${a.getType()} ${v.constructor.name} ${a.getNormalized()} ${v.join(',')}`; if (!uguali.has(k)) uguali.set(k, a); return uguali.get(k); };
  const interi = (a) => { if (!(a.getArray() instanceof Float32Array)) return a; const v = a.getArray(), q = new Int16Array(v.length); for (let i = 0; i < v.length; i += 4) { const l = Math.hypot(v[i], v[i + 1], v[i + 2], v[i + 3]) || 1; for (let k = 0; k < 4; k++) q[i + k] = Math.round(v[i + k] / l * 32767); } return doc.createAccessor().setType('VEC4').setArray(q).setNormalized(true).setBuffer(buf); };
  const snello = (a, giro) => { if (!fatti.has(a)) fatti.set(a, stesso(giro ? interi(a) : a)); return fatti.get(a); };
  for (const an of R.listAnimations()) for (const c of an.listChannels()) { const p = c.getSampler(); p.setInput(snello(p.getInput(), false)); p.setOutput(snello(p.getOutput(), c.getTargetPath() === 'rotation')); }
  for (const a of R.listAccessors()) if (a.listParents().every((x) => x === R || x.propertyType === 'Root')) a.dispose();
  await io.write(file, doc); console.log(nome, prima, '->', statSync(file).size, 'byte');
}
