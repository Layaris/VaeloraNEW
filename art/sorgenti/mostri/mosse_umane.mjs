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
  let a = R.listAnimations().find((x) => x.getName() === n); if (!a) a = doc.createAnimation(n); for (const c of a.listChannels()) { if (D.parziale && !D.ossa.includes(c.getTargetNode()?.getName())) continue; const p = c.getSampler(); c.dispose(); p.dispose(); }
  const T = acc('SCALAR', m.t), T0 = acc('SCALAR', [0]), N = m.t.length, metti = (nodo, via, tipo, v) => { const l = v.length / N; let fermo = true; for (let i = l; i < v.length && fermo; i++) fermo = Math.abs(v[i] - v[i % l]) < 1e-5; const p = doc.createAnimationSampler().setInput(fermo ? T0 : T).setOutput(acc(tipo, fermo ? v.slice(0, l) : v)).setInterpolation('LINEAR'); a.addSampler(p).addChannel(doc.createAnimationChannel().setTargetNode(nodo).setTargetPath(via).setSampler(p)); };
  metti(nodi.get('bacino'), 'translation', 'VEC3', m.pos); D.ossa.forEach((o, i) => metti(nodi.get(o), 'rotation', 'VEC4', m.q[i])); if (m.corda) metti(nodi.get('corda'), 'translation', 'VEC3', m.corda);
}
// La guardia dura di piu' (da 1,2 a 3,6 secondi): 'fermo' ricomincia dopo ogni mossa e i nemici si mettevano la mano sul fianco in mezzo alla lotta. Il respiro va avanti e indietro, poi i gesti riprendono
const segno = R.listNodes().find((n) => n.getExtras().colpo);
if (!D.parziale && !segno.getExtras().guardia) { const [G, PIU] = [1.1, 2.4], onda = (t) => (t < G ? t : t < G + PIU ? G * (.5 + .5 * Math.cos(2 * Math.PI * (t - G) / PIU)) : t - PIU);
  for (const a of R.listAnimations()) if (/^fermo(~b)?$/.test(a.getName())) for (const p of a.listSamplers()) { const T = p.getInput().getArray(), O = p.getOutput(), l = O.getElementSize(); if (T.length < 2) continue;
    const val = (t) => { let i = 0; while (i < T.length - 2 && T[i + 1] < t) i++; const u = O.getElement(i, []), v = O.getElement(i + 1, []), k = Math.max(0, Math.min(1, (t - T[i]) / (T[i + 1] - T[i] || 1))), g = l === 4 && u.reduce((h, x, j) => h + x * v[j], 0) < 0 ? -1 : 1, m = u.map((x, j) => x * (1 - k) + v[j] * g * k); if (l === 4) { const h = Math.hypot(...m); return m.map((x) => x / h); } return m; };
    const t = [...[...T].filter((x) => x < G), ...Array.from({ length: 21 }, (_, i) => G + PIU * i / 20), ...[...T].filter((x) => x > G + .02).map((x) => x + PIU)]; p.setInput(acc('SCALAR', t)).setOutput(acc(O.getType(), t.flatMap((x) => val(onda(x))))); }
  segno.setExtras({ ...segno.getExtras(), guardia: 1 }); }
// istanti dei colpi in secondi di mossa e velocita' vere di passo e corsa: li legge gioco/creatura.ts. 'gemello' = i valori del modello '_b', li mette a posto varianti.mjs sdoppia
for (const n of R.listNodes()) { const e = n.getExtras(); if (!e.colpo) continue; const colpo = { ...e.colpo }, x = { ...e }; for (const [m, q] of Object.entries(D.mosse)) { if (q.colpo) colpo[m] = q.colpo; if (q.velocita) { const [k, v] = q.velocita; if (m.endsWith('~b')) x.gemello = { ...x.gemello, [k]: v }; else x[k] = v; } } n.setExtras({ ...x, colpo }); }
for (const a of R.listAccessors()) if (a.listParents().every((x) => x === R || x.propertyType === 'Root')) a.dispose();
await io.write(a_, doc); console.log(a_, (statSync(da).size / 1e6).toFixed(2), '->', (statSync(a_).size / 1e6).toFixed(2), 'MB');
