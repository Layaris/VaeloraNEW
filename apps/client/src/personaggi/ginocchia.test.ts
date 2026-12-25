// Le ginocchiere stanno sul ginocchio: in guardia, in ginocchio e nel ballo la piastra non si allontana dalla stoffa che copre e non ci affonda.
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'; import { MeshoptDecoder as Apri } from 'three/addons/libs/meshopt_decoder.module.js';
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder } from 'meshoptimizer';
import { fileURLToPath } from 'node:url';
import { Ginocchia } from './ginocchia.ts';
import { caricaProva, scena } from './scena-prova.ts';

vi.mock('../grafica/carica.ts', () => ({ caricaModello: async (url: string) => {
  if (url.includes('/mestieri/')) { const g = new THREE.Group(), p = new THREE.Object3D(); p.name = 'punta'; p.position.y = 2; g.add(p); return { scene: g, animations: [] }; }
  const b = readFileSync(new URL('../../public' + url, import.meta.url)); return new GLTFLoader().setMeshoptDecoder(Apri).parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, '');
} }));
type Punto = { a: THREE.Vector3; o: number[]; w: number[] };
interface Corpo { ossa: Map<string, THREE.Bone>; giunti: string[]; inversa: THREE.Matrix4[]; piastra: Punto[]; panni: Punto[][]; ginocchia: Ginocchia }
/** le ossa vere del modello, la piastra sinistra e la stoffa intorno al ginocchio sinistro */
async function corpo(nome: string): Promise<Corpo> {
  await MeshoptDecoder.ready; const d = await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }).read(fileURLToPath(new URL(`../../public/modelli/personaggi/${nome}.glb`, import.meta.url))), R = d.getRoot(), ossa = new Map<string, THREE.Bone>();
  const copia = (n: ReturnType<typeof R.listNodes>[number]): THREE.Bone => { const b = new THREE.Bone(); b.name = n.getName(); b.position.fromArray(n.getTranslation()); b.quaternion.fromArray(n.getRotation()); b.scale.fromArray(n.getScale()); ossa.set(b.name, b); for (const f of n.listChildren()) b.add(copia(f)); return b; };
  const radice = new THREE.Group(); for (const n of R.listScenes()[0].listChildren()) radice.add(copia(n)); radice.updateMatrixWorld(true); const q = ossa.get('calf_l')!.getWorldPosition(new THREE.Vector3());
  let giunti: string[] = [], inversa: THREE.Matrix4[] = []; const piastra: Punto[] = [], panni: Punto[][] = [], riposo = new THREE.Vector3();
  for (const n of R.listNodes()) if (n.getMesh() && n.getSkin()) for (const p of n.getMesh()!.listPrimitives()) {
    const s = n.getSkin()!, nomi = s.listJoints().map((x) => x.getName()), inv = nomi.map((_, i) => new THREE.Matrix4().fromArray(s.getInverseBindMatrices()!.getElement(i, []))), base = giunti.length; giunti = giunti.concat(nomi); inversa = inversa.concat(inv);
    const P = p.getAttribute('POSITION')!, J = p.getAttribute('JOINTS_0')!, W = p.getAttribute('WEIGHTS_0')!, idx = p.getIndices()!.getArray()!, v: Punto[] = [], peso = (t: Punto, k: string) => t.w.reduce((a, w, i) => a + (giunti[t.o[i]] === k ? w : 0), 0);
    for (let i = 0; i < P.getCount(); i++) { const t = { a: new THREE.Vector3().fromArray(P.getElement(i, [])), o: J.getElement(i, []).map((x) => x + base), w: W.getElement(i, []) }; v.push(t); if (peso(t, 'ginocchio_l') > 0.5) piastra.push(t); }
    for (let i = 0; i < idx.length; i += 3) { const f = [v[idx[i]], v[idx[i + 1]], v[idx[i + 2]]]; if (f.every((t) => peso(t, 'calf_l') + peso(t, 'thigh_l') > 0.95) && f.some((t) => { const c = peso(t, 'calf_l'); return c > 0.03 && c < 0.97; })) { riposo.copy(f[0].a).applyMatrix4(inv[0]).applyMatrix4(ossa.get(nomi[0])!.matrixWorld); if (riposo.distanceTo(q) < 0.3) panni.push(f); } }
  }
  return { ossa, giunti, inversa, piastra, panni, ginocchia: Object.assign(new Ginocchia(ossa), { pesante: nome.startsWith('pesante') }) };
}
const m = new THREE.Matrix4(), t = new THREE.Vector3();
const dove = (c: Corpo, p: Punto) => { const r = new THREE.Vector3(); p.w.forEach((w, i) => { if (w > 0) r.addScaledVector(t.copy(p.a).applyMatrix4(m.multiplyMatrices(c.ossa.get(c.giunti[p.o[i]])!.matrixWorld, c.inversa[p.o[i]])), w); }); return r; };
/** lo spazio, in millimetri, fra ogni punto della piastra e la stoffa più vicina: quello di mezzo e quanto il centro sta lontano dal ginocchio */
function misura(c: Corpo) {
  c.ossa.get('calf_l')!.parent!.updateWorldMatrix(true, true); const stoffa = c.panni.map((f) => new THREE.Triangle(dove(c, f[0]), dove(c, f[1]), dove(c, f[2]))), punti = c.piastra.map((p) => dove(c, p)), d = punti.filter((_, i) => i % 3 === 0).map((p) => Math.min(...stoffa.map((f) => f.closestPointToPoint(p, t).distanceTo(p)))).sort((a, b) => a - b);
  const mezzo = punti.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(punti.length); return { spazio: d[d.length >> 1] * 1000, lontano: d[Math.floor(d.length * 0.95)] * 1000, ginocchio: mezzo.distanceTo(c.ossa.get('calf_l')!.getWorldPosition(new THREE.Vector3())) * 1000 };
}

describe('ginocchiere', () => {
  /** quanto è piegato il ginocchio (rispetto al riposo) e le sue rotazioni, nelle pose vere del gioco */ const pose: Record<string, { gradi: number; piega: THREE.Quaternion }> = {}; const corpi: Record<string, Corpo> = {};
  beforeAll(async () => {
    await caricaProva(); for (const n of ['guerriero_l1', 'guerriera_l1', 'pesante_l1', 'pesante_f_l1']) corpi[n] = await corpo(n); const riposo = corpi.guerriero_l1.ossa.get('calf_l')!.quaternion.clone().invert();
    const casi: [string, (p: ReturnType<typeof scena>['p']) => void, number][] = [['guardia', (p) => p.mossa('attacco1', 0.5), 2], ['in ginocchio', (p) => p.lavora('coglie'), 1.4], ['ballo', (p) => p.gesto('ballo'), 3]];
    for (const [nome, fai, dura] of casi) { const s = scena(); s.passo(0.3); s.p.preparaLavori(); for (let i = 0; i < 400 && !(s.p as unknown as { kit: unknown }).kit; i++) await new Promise((r) => setTimeout(r, 10)); fai(s.p); await new Promise((r) => setTimeout(r, 20)); let g = -1; s.passo(dura, () => { const q = riposo.clone().multiply(s.p.ossa.get('calf_l')!.quaternion), a = 2 * Math.acos(Math.min(1, Math.abs(q.w))) * 180 / Math.PI; if (a > g) { g = a; pose[nome] = { gradi: a, piega: q }; } }); }
  }, 60000);
  it('le tre pose piegano davvero il ginocchio', () => { expect(pose.guardia.gradi).toBeGreaterThan(60); expect(pose['in ginocchio'].gradi).toBeGreaterThan(100); expect(pose.ballo.gradi).toBeGreaterThan(50); });
  it('in guardia, in ginocchio e nel ballo la piastra sta vicina alla stoffa quanto da fermi; attaccata allo stinco se ne staccherebbe', () => {
    for (const [n, c] of Object.entries(corpi)) {
      expect(c.piastra.length, n).toBeGreaterThan(100); const calf = c.ossa.get('calf_l')!, piastra = c.ossa.get('ginocchio_l')!, q0 = calf.quaternion.clone(); c.ginocchia.aggiorna(); const fermo = misura(c);
      for (const [posa, x] of Object.entries(pose)) {
        calf.quaternion.copy(q0).multiply(x.piega); piastra.quaternion.identity(); piastra.position.set(0, 0, 0); const stinco = misura(c); c.ginocchia.aggiorna(); const ora = misura(c), chi = `${n} ${posa} (${x.gradi.toFixed(0)}°)`;
        expect(ora.spazio, chi).toBeLessThan(fermo.spazio + 14); expect(ora.lontano, chi).toBeLessThan(fermo.lontano + 3); expect(ora.ginocchio, chi).toBeGreaterThan(55); expect(stinco.spazio, chi + ' sullo stinco').toBeGreaterThan(ora.spazio + 10);
      } calf.quaternion.copy(q0);
    }
  });
});
