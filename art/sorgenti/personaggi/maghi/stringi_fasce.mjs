// Le fasce delle gambe della Sciamana finivano a imbuto sopra il ginocchio: sedendosi uscivano dalla gonna come due polsini bianchi. Tagliarle a metà polpaccio (26/12) era peggio: correndo la gamba di dietro esce dalla gonna
// e lo stivale restava sospeso da solo, senza gamba. Ora le fasce restano intere e si stringono salendo, come un polpaccio vero.
// node art/sorgenti/personaggi/maghi/stringi_fasce.mjs <file.glb con le fasce intere> <uscita.glb> …
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
await MeshoptDecoder.ready; await MeshoptEncoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const DA = -0.66, A = -0.42, STRETTO = +(process.env.STRETTO ?? 0.66), liscio = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
for (let q = 2; q + 1 < process.argv.length; q += 2) {
  const d = await io.read(process.argv[q]); let mossi = 0; for (const n of d.getRoot().listNodes()) { if (!n.getMesh() || !n.getSkin()) continue; const M = n.getWorldMatrix(), s = [M[0], M[5], M[10]], t = [M[12], M[13], M[14]]; if (Math.abs(M[1]) + Math.abs(M[2]) + Math.abs(M[4]) + Math.abs(M[6]) + Math.abs(M[8]) + Math.abs(M[9]) > 1e-6) throw new Error('nodo girato'); for (const p of n.getMesh().listPrimitives()) {
    const P = p.getAttribute('POSITION'), I = p.getIndices(), v = [], su = Array.from({ length: P.getCount() }, (_, i) => i), capo = (x) => { while (su[x] !== x) x = su[x] = su[su[x]]; return x; }, qui = new Map(), mondo = (i) => P.getElement(i, v).map((a, k) => a * s[k] + t[k]);
    for (let i = 0; i < P.getCount(); i++) { const k = P.getElement(i, v).map((a) => a.toFixed(4)).join(); if (qui.has(k)) su[capo(i)] = capo(qui.get(k)); else qui.set(k, i); } for (let i = 0; i < I.getCount(); i += 3) { const a = capo(I.getScalar(i)); su[capo(I.getScalar(i + 1))] = a; su[capo(I.getScalar(i + 2))] = a; }
    const alto = new Map(), basso = new Map(), c = new Map(); for (let i = 0; i < P.getCount(); i++) { const k = capo(i), w = mondo(i); alto.set(k, Math.max(alto.get(k) ?? -9, w[1])); basso.set(k, Math.min(basso.get(k) ?? 9, w[1])); }
    // le due fasce: pezzi che finiscono al ginocchio e partono dalla caviglia (la gonna continua fino in vita)
    const fascia = (k) => alto.get(k) < -0.38 && alto.get(k) > -0.55 && basso.get(k) < -0.75; for (let i = 0; i < P.getCount(); i++) { const k = capo(i); if (!fascia(k)) continue; const w = mondo(i), g = c.get(k) ?? { n: 0, x: 0, z: 0, y: 0 }; if (w[1] > -0.62) { g.n++; g.x += w[0]; g.z += w[2]; g.y += w[1]; } c.set(k, g); }
    for (let i = 0; i < P.getCount(); i++) { const k = capo(i); if (!fascia(k)) continue; const g = c.get(k), w = mondo(i), f = 1 - (1 - STRETTO) * liscio((w[1] - DA) / (A - DA)); if (f > 0.999 || !g.n) continue; P.setElement(i, [(g.x / g.n + (w[0] - g.x / g.n) * f - t[0]) / s[0], (w[1] - t[1]) / s[1], (g.z / g.n + (w[2] - g.z / g.n) * f - t[2]) / s[2]]); mossi++; }
  } }
  await io.write(process.argv[q + 1], d); console.log(process.argv[q + 1].split('/').pop(), 'punti stretti', mossi);
}
