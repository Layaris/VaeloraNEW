// Mette nei .glb il passo di lato cotto da passo_laterale.py (lato_s, lato_d). Le corde, i mantelli e tutto quello che non è corpo si muovono come al passo, col tempo nuovo. Uso: node passo_laterale.mjs <cartella> predone […]   poi snello.mjs. Con --mosse=morti --da=morte mette invece le morti di morti_umane.py (quello che pende si muove come nella morte vecchia).
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder }), opzione = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d, mosse = opzione('mosse', 'lato'), da = opzione('da', 'cammina'), [cartella, ...corpi] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
for (const nome of corpi) {
  const file = fileURLToPath(new URL(`../../../apps/client/public/modelli/mostri/${nome}.glb`, import.meta.url)), doc = await io.read(file), R = doc.getRoot(), buf = R.listBuffers()[0], D = JSON.parse(readFileSync(`${cartella}/${nome}_${mosse}.json`, 'utf8')), nodi = new Map(); for (const n of R.listNodes()) if (!nodi.has(n.getName())) nodi.set(n.getName(), n);
  const acc = (tipo, a) => doc.createAccessor().setType(tipo).setArray(new Float32Array(a)).setBuffer(buf), passo = R.listAnimations().find((a) => a.getName() === da), corpo = new Set(D.ossa.map((o) => nodi.get(o))); let v = 0;
  for (const [n, m] of Object.entries(D.mosse)) {
    R.listAnimations().find((a) => a.getName() === n)?.dispose(); const a = doc.createAnimation(n), T = acc('SCALAR', m.t), dura = m.t[m.t.length - 1], mette = (nodo, via, t, o, modo = 'LINEAR') => { const p = doc.createAnimationSampler().setInput(t).setOutput(o).setInterpolation(modo); a.addSampler(p).addChannel(doc.createAnimationChannel().setTargetNode(nodo).setTargetPath(via).setSampler(p)); }; v = m.v;
    mette(nodi.get('bacino'), 'translation', T, acc('VEC3', m.pos)); D.ossa.forEach((o, i) => mette(nodi.get(o), 'rotation', T, acc('VEC4', m.q[i])));
    const lungo = Math.max(...passo.listSamplers().map((p) => { const t = p.getInput().getArray(); return t[t.length - 1]; })), tempi = new Map(); for (const c of passo.listChannels()) { if (corpo.has(c.getTargetNode())) continue; const p = c.getSampler(), i = p.getInput(); if (!tempi.has(i)) tempi.set(i, acc('SCALAR', [...i.getArray()].map((x) => (x * dura) / lungo))); mette(c.getTargetNode(), c.getTargetPath(), tempi.get(i), p.getOutput(), p.getInterpolation()); }
  }
  if (v) for (const n of R.listNodes()) if (n.getExtras().velocitaPasso) n.setExtras({ ...n.getExtras(), velocitaLato: v });
  for (const a of R.listAccessors()) if (a.listParents().every((x) => x === R || x.propertyType === 'Root')) a.dispose();
  await io.write(file, doc);
}
