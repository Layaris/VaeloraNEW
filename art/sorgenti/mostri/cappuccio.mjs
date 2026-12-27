// Cappuccio e mantellina visti da vicino: legge le forme da un .glb e ci rimette quelle sistemate da cappuccio.py.
// node cappuccio.mjs leggi <modello.glb> <forme.json>      node cappuccio.mjs scrivi <modello.glb> <forme.json> <uscita.glb>
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { readFileSync, writeFileSync, statSync } from 'node:fs';
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder }), [cosa, da, json, a] = process.argv.slice(2), doc = await io.read(da), R = doc.getRoot(), buf = R.listBuffers()[0];
const forme = R.listNodes().filter((n) => n.getMesh() && /^acc_(cappuccio|mantella)$/.test(n.getName()) && !n.getExtras().rifinito)      /* una volta sola */;
if (cosa === 'leggi') writeFileSync(json, JSON.stringify(forme.map((n) => { const p = n.getMesh().listPrimitives()[0], J = n.getSkin().listJoints(), I = n.getSkin().getInverseBindMatrices(), g = (s) => { const A = p.getAttribute(s); return Array.from({ length: A.getCount() }, (_, i) => A.getElement(i, [])); }; return { nome: n.getName(), ossa: J.map((j) => j.getName()), dove: J.map((j) => j.getWorldMatrix()), ibm: J.map((_, i) => I.getElement(i, [])), P: g('POSITION'), N: g('NORMAL'), U: g('TEXCOORD_0'), J: g('JOINTS_0'), W: g('WEIGHTS_0'), F: [...p.getIndices().getArray()] }; })));
else {
  const D = JSON.parse(readFileSync(json, 'utf8')), acc = (t, v, n = false) => doc.createAccessor('cappuccio').setType(t).setArray(v).setNormalized(n).setBuffer(buf);
  for (const d of D) { const n = forme.find((x) => x.getName() === d.nome), p = n.getMesh().listPrimitives()[0], vecchi = [...p.listAttributes(), p.getIndices()];
    const T = p.getAttribute('POSITION'), tipo = T.getArray().constructor, norm = T.getNormalized(), k = norm ? { Int16Array: 32767, Int8Array: 127, Uint16Array: 65535, Uint8Array: 255 }[tipo.name] : 1; const P = tipo === Float32Array ? new Float32Array(d.P) : Int16Array.from(d.P, (x) => Math.round(Math.max(-32767, Math.min(32767, x * (norm ? 32767 : 1)))));
    p.setAttribute('POSITION', acc('VEC3', P, tipo !== Float32Array && norm)).setAttribute('NORMAL', acc('VEC3', Int8Array.from(d.N, (x) => Math.round(x * 127)), true)).setAttribute('TEXCOORD_0', acc('VEC2', new Float32Array(d.U))).setAttribute('JOINTS_0', acc('VEC4', new Uint8Array(d.J))).setAttribute('WEIGHTS_0', acc('VEC4', new Uint8Array(d.W), true)).setIndices(acc('SCALAR', new Uint16Array(d.F)));
    for (const x of vecchi) if (x.listParents().every((q) => q.propertyType === 'Root')) x.dispose(); n.setExtras({ ...n.getExtras(), rifinito: 1 }); console.log('  ', d.nome, d.F.length / 3, 'triangoli', tipo.name, norm, k); }
  await io.write(a, doc); console.log(a, (statSync(da).size / 1e6).toFixed(2), '->', (statSync(a).size / 1e6).toFixed(2), 'MB');
}
