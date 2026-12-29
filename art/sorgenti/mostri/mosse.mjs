// Mette le mosse cotte da mosse.py nel .glb già finito: cambia solo le tracce delle ossa del corpo e gli appoggi dichiarati. Uso: node mosse.mjs <cartella> lupo […]   (il giro completo è scritto in mosse.py)
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder }), [cartella, ...corpi] = process.argv.slice(2);
for (const nome of corpi) {
  const file = fileURLToPath(new URL(`../../../apps/client/public/modelli/mostri/${nome}.glb`, import.meta.url)), prima = statSync(file).size, doc = await io.read(file), R = doc.getRoot(), buf = R.listBuffers()[0], D = JSON.parse(readFileSync(`${cartella}/${nome}_mosse.json`, 'utf8'));
  const nodi = new Map(R.listNodes().filter((n) => !n.getExtras().variante).map((n) => [n.getName(), n])), acc = (tipo, a) => doc.createAccessor().setType(tipo).setArray(new Float32Array(a)).setBuffer(buf);
  for (const [n, m] of Object.entries(D.mosse)) {
    let a = R.listAnimations().find((x) => x.getName() === n); if (!a) a = doc.createAnimation(n);
    for (const c of a.listChannels()) if (!c.getTargetNode()?.getExtras().variante) { const p = c.getSampler(); c.dispose(); p.dispose(); }
    const T = acc('SCALAR', m.t), T0 = acc('SCALAR', [0]), N = m.t.length, metti = (nodo, via, tipo, v) => {      // chi non si muove ha un fotogramma solo
      const l = v.length / N; let fermo = true; for (let i = l; i < v.length && fermo; i++) fermo = Math.abs(v[i] - v[i % l]) < 1e-5; const p = doc.createAnimationSampler().setInput(fermo ? T0 : T).setOutput(acc(tipo, fermo ? v.slice(0, l) : v)).setInterpolation('LINEAR'); a.addSampler(p).addChannel(doc.createAnimationChannel().setTargetNode(nodo).setTargetPath(via).setSampler(p)); };
    metti(nodi.get(D.ossa[0]), 'translation', 'VEC3', m.pos); D.ossa.forEach((o, i) => metti(nodi.get(o), 'rotation', 'VEC4', m.q[i]));
    for (const [o, z] of Object.entries(m.scorre)) { const t = nodi.get(o).getTranslation(); metti(nodi.get(o), 'translation', 'VEC3', z.map((x, i) => x + t[i % 3])); }
  }
  // i pezzi che pendono (collari, catene, fiamme): in un'andatura nuova dondolano come al passo, col suo tempo
  { const nuova = R.listAnimations().find((x) => x.getName() === 'trotta'), passo = R.listAnimations().find((x) => x.getName() === 'cammina'); if (D.mosse.trotta && nuova && passo) { for (const c of nuova.listChannels()) if (c.getTargetNode()?.getExtras().variante) { const p = c.getSampler(); c.dispose(); p.dispose(); }
    const dura = (a) => Math.max(...a.listSamplers().map((p) => { const t = p.getInput().getArray(); return t[t.length - 1]; })), k = dura(nuova) / dura(passo), tempi = new Map(); for (const c of passo.listChannels()) if (c.getTargetNode()?.getExtras().variante) { const p = c.getSampler(), i = p.getInput(); if (!tempi.has(i)) tempi.set(i, acc('SCALAR', [...i.getArray()].map((x) => x * k))); const q = doc.createAnimationSampler().setInput(tempi.get(i)).setOutput(p.getOutput()).setInterpolation(p.getInterpolation()); nuova.addSampler(q).addChannel(doc.createAnimationChannel().setTargetNode(c.getTargetNode()).setTargetPath(c.getTargetPath()).setSampler(q)); } } }
  for (const n of R.listNodes()) if (n.getExtras().appoggi) n.setExtras({ ...n.getExtras(), ...D.extra, appoggi: { ...n.getExtras().appoggi, ...D.appoggi } });   // con le velocita' e gli istanti dei colpi delle mosse nuove
  for (const a of R.listAccessors()) if (a.listParents().every((x) => x === R || x.propertyType === 'Root')) a.dispose();      // via le tracce vecchie
  await io.write(file, doc); console.log(nome, (prima / 1e6).toFixed(2), '->', (statSync(file).size / 1e6).toFixed(2), 'MB');
}
