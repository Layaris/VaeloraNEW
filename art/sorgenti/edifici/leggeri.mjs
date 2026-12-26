// Forme leggere dei pezzi del campo: per ognuno un gemello `nome_l1` con meno triangoli, per i telefoni. Va fatto fra Blender e prepara_mondo.mjs.
//   node leggeri.mjs pezzi.glb nome:quota,nome:quota,…     quota = triangoli da tenere, da 0 a 1
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { compactPrimitive, weld } from '@gltf-transform/functions'; import { MeshoptSimplifier } from 'meshoptimizer';
await MeshoptSimplifier.ready; MeshoptSimplifier.useExperimentalFeatures = true; const [file, elenco] = process.argv.slice(2), io = new NodeIO().registerExtensions(ALL_EXTENSIONS), d = await io.read(file), r = d.getRoot(); await d.transform(weld());
for (const [nome, quota] of elenco.split(',').map((x) => x.split(':'))) {
  const n = r.listNodes().find((n) => n.getName() === nome), m = n.getMesh(), nuovo = d.createMesh(nome + '_l1'); let prima = 0, dopo = 0;
  for (const p of m.listPrimitives()) {
    const q = p.clone(); for (const s of p.listSemantics()) q.setAttribute(s, p.getAttribute(s).clone()); const P = new Float32Array(p.getAttribute('POSITION').getArray()), I = new Uint32Array(p.getIndices().getArray()), N = new Float32Array(p.getAttribute('NORMAL').getArray());
    const [K] = MeshoptSimplifier.simplifyWithAttributes(I, P, 3, N, 3, [0.25, 0.25, 0.25], null, Math.floor((I.length / 3) * +quota) * 3, 0.06, ['Prune']); q.setIndices(d.createAccessor().setType('SCALAR').setArray(K).setBuffer(r.listBuffers()[0])); compactPrimitive(q); nuovo.addPrimitive(q); prima += I.length / 3; dopo += K.length / 3;
  }
  const g = d.createNode(nome + '_l1').setMesh(nuovo).setTranslation(n.getTranslation()).setRotation(n.getRotation()).setScale(n.getScale()); (n.getParentNode() ?? r.getDefaultScene() ?? r.listScenes()[0]).addChild(g); console.log(nome, prima, '->', dopo);
}
await io.write(file, d);
