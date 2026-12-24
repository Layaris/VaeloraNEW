// Da un GLB con uno scheletro umanoide qualunque a un file di posizioni e rotazioni nel mondo, fotogramma per fotogramma.
// Uso: node estrai.mjs animazioni.glb uscita.json [fotogrammi al secondo] [nomi...]
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder } from 'meshoptimizer'; import { writeFileSync } from 'node:fs';
await MeshoptDecoder.ready; const [da, a, f = '60', ...nomi] = process.argv.slice(2); const fps = +f;
const d = await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }).read(da);
/** nomi diversi della stessa parte del corpo, minuscoli e senza segni */
const ALIAS = { pelvis: ['pelvis', 'defhips', 'hips', 'mixamorighips', 'hip'], spine_03: ['spine03', 'defspine003', 'spine2', 'mixamorigspine2', 'chest', 'upperchest'], head: ['head', 'defhead', 'mixamorighead'] };
for (const [k, L, S] of [['l', 'l', 'left'], ['r', 'r', 'right']]) for (const [n, x] of Object.entries({ upperarm: ['upperarm', 'arm'], lowerarm: ['lowerarm', 'forearm'], hand: ['hand'], thigh: ['thigh', 'upleg', 'upperleg'], calf: ['calf', 'shin', 'leg', 'lowerleg'], foot: ['foot'], ball: ['ball', 'toe', 'toebase', 'toes'], index_01: ['index01', 'findex01', 'handindex1', 'index1'], pinky_01: ['pinky01', 'fpinky01', 'handpinky1', 'pinky1'], middle_01: ['middle01', 'fmiddle01', 'handmiddle1', 'middle1'] })) ALIAS[`${n}_${k}`] = x.flatMap((q) => [q + L, 'def' + q + L, S + q, 'mixamorig' + S + q]);
const pulito = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, ''); const nodi = d.getRoot().listNodes(), ossa = {};
for (const [k, v] of Object.entries(ALIAS)) for (const q of v) { const n = nodi.find((m) => pulito(m.getName()) === q); if (n) { ossa[k] = n; break; } }
const mancano = Object.keys(ALIAS).filter((k) => !ossa[k]); if (mancano.length) console.log('ossa non trovate:', mancano.join(' '));
const riposo = Object.fromEntries(Object.entries(ossa).map(([k, n]) => [k, { t: n.getWorldTranslation(), q: n.getWorldRotation() }])); const base = new Map(nodi.map((n) => [n, [n.getTranslation(), n.getRotation(), n.getScale()]])); const out = { riposo, fps, clip: {} };
const lerp = (x, y, w) => x.map((v, i) => v + (y[i] - v) * w); const slerp = (x, y, w) => { let c = x.reduce((s, v, i) => s + v * y[i], 0); if (c < 0) { y = y.map((v) => -v); c = -c; } const r = lerp(x, y, w), l = Math.hypot(...r); if (c > 0.9995) return r.map((v) => v / l); const t = Math.acos(c), s = Math.sin(t); return x.map((v, i) => (Math.sin((1 - w) * t) * v + Math.sin(w * t) * y[i]) / s); };
for (const an of d.getRoot().listAnimations()) {
  if (nomi.length && !nomi.includes(an.getName())) continue; for (const [n, [t, r, s]] of base) n.setTranslation(t).setRotation(r).setScale(s);
  const can = an.listChannels().map((c) => { const s = c.getSampler(), T = s.getInput().getArray(), O = s.getOutput(); return { n: c.getTargetNode(), p: c.getTargetPath(), T, O, gradino: s.getInterpolation() === 'STEP' }; }); const fine = Math.max(...can.map((c) => c.T[c.T.length - 1])), N = Math.round(fine * fps) + 1, righe = Object.fromEntries(Object.keys(ossa).map((k) => [k, []]));
  for (let i = 0; i < N; i++) { const t = Math.min(fine, i / fps);
    for (const c of can) { let j = 0; while (j < c.T.length - 2 && c.T[j + 1] <= t) j++; const j2 = Math.min(j + 1, c.T.length - 1); const w = c.gradino || j2 === j ? 0 : Math.max(0, Math.min(1, (t - c.T[j]) / (c.T[j2] - c.T[j]))); const A = c.O.getElement(j, []), B = c.O.getElement(j2, []); if (c.p === 'rotation') c.n.setRotation(slerp(A, B, w)); else if (c.p === 'translation') c.n.setTranslation(lerp(A, B, w)); }
    for (const [k, n] of Object.entries(ossa)) righe[k].push([...n.getWorldTranslation(), ...n.getWorldRotation()].map((x) => +x.toFixed(5))); }
  out.clip[an.getName()] = { durata: fine, n: N, ossa: righe };
}
writeFileSync(a, JSON.stringify(out)); console.log(Object.entries(out.clip).map(([k, v]) => k + ' ' + v.durata.toFixed(2)).join(', '));
