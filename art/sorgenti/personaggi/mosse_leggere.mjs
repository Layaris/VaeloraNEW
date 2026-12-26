// Le mosse dei personaggi in meno spazio: le rotazioni passano da numeri di 4 byte a numeri di 2 (errore massimo 0,004 gradi, non si vede). Si può ripetere senza danni.
//   node art/sorgenti/personaggi/mosse_leggere.mjs [file.glb …]     senza file: tutte le guerriero_mosse*.glb
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { meshopt } from '@gltf-transform/functions'; import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import { readdirSync, statSync } from 'node:fs'; import { fileURLToPath, pathToFileURL } from 'node:url';
/** da chiamare prima di meshopt */
export function rotazioniCorte(d) {
  for (const a of d.getRoot().listAnimations()) for (const c of a.listChannels()) {
    if (c.getTargetPath() !== 'rotation') continue; const o = c.getSampler().getOutput(), v = o.getArray(); if (!(v instanceof Float32Array)) continue; const s = new Int16Array(v.length);
    for (let i = 0; i < v.length; i += 4) { const l = Math.hypot(v[i], v[i + 1], v[i + 2], v[i + 3]) || 1; for (let k = 0; k < 4; k++) s[i + k] = Math.round((v[i + k] / l) * 32767); } o.setArray(s).setNormalized(true);
  }
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]); const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
  const P = fileURLToPath(new URL('../../../apps/client/public/modelli/personaggi/', import.meta.url)), file = process.argv.length > 2 ? process.argv.slice(2) : readdirSync(P).filter((f) => /^guerriero_mosse.*\.glb$/.test(f)).map((f) => P + f);
  for (const f of file) { const prima = statSync(f).size, d = await io.read(f); rotazioniCorte(d); await d.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' })); await io.write(f, d); console.log(f.split('/').pop(), (prima / 1024) | 0, '->', (statSync(f).size / 1024) | 0, 'KB'); }
}
