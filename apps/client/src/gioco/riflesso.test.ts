// Le mosse allo specchio devono essere davvero lo specchio (stessa caduta, dall'altra parte). Chi muore non ha più cadute disegnate: le sue prove stanno in crollo.test.ts.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { expect, it, vi } from 'vitest';
import { rifletti } from './riflesso.ts';
import { mescola } from './trotto.ts';
vi.setConfig({ testTimeout: 60000 });
(globalThis as { self?: unknown }).self ??= { URL: { createObjectURL: () => '', revokeObjectURL() {} } }; THREE.TextureLoader.prototype.load = ((_: string, si?: (t: THREE.Texture) => void) => { const t = new THREE.Texture(); si?.(t); return t; }) as never;
const CARTELLA = new URL('../../public/modelli/mostri/', import.meta.url), apri = async (nome: string) => { const b = readFileSync(new URL(nome + '.glb', CARTELLA)); return new GLTFLoader().setKTX2Loader({ loadTexture: () => Promise.resolve(new THREE.Texture()), load: (_: string, si: (t: THREE.Texture) => void) => si(new THREE.Texture()) } as never).setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, ''); };

it.each([['lupo', 'caduto', 'ditaA'], ['orso', 'caduto', 'ditaP'], ['predone', 'caduto', 'piede']])('%s, %s: allo specchio', async (nome, mossa, osso) => {
  const g = await apri(nome), c = g.animations.find((x) => x.name === mossa)!, r = rifletti(c, g.scene, 'r'), mixer = new THREE.AnimationMixer(g.scene), dove = (clip: THREE.AnimationClip, t: number, o: string) => { mixer.stopAllAction(); mixer.clipAction(clip).reset().play(); mixer.setTime(t); g.scene.updateMatrixWorld(true); return new THREE.Vector3().setFromMatrixPosition(g.scene.getObjectByName(o)!.matrixWorld); };
  for (const q of [0.05, 0.3, 0.55, 0.95]) for (const [a, b] of [['bacino', 'bacino'], ['testa', 'testa'], [osso + '_s', osso + '_d'], [osso + '_d', osso + '_s']] as const) { const t = c.duration * q, v = dove(c, t, a), w = dove(r, t, b); expect(Math.hypot(v.x + w.x, v.y - w.y, v.z - w.z), `${a} a ${t.toFixed(2)} s`).toBeLessThan(0.02); }
});

it('chi è buttato a terra ci arriva in fretta', async () => {
  for (const nome of ['predone', 'predone_b', 'bruto', 'bruto_b', 'predona', 'gobbo']) { const y = (await apri(nome)).animations.find((x) => x.name === 'caduto')!.tracks.find((x) => x.name === 'bacino.position')!, h = Array.from(y.times, (_, i) => y.values[i * 3 + 1]!), min = Math.min(...h), t = y.times[h.findIndex((v) => v < min + (Math.max(...h) - min) * 0.12)]! + 0.2; expect(t, nome).toBeGreaterThan(0.2); expect(t, nome).toBeLessThan(0.9); }
});

it.each(['predone', 'predone_b', 'bruto', 'bruto_b', 'predona', 'gobbo', 'scheletro', 're_scheletro'])('il passo svelto di %s: fra passo e corsa, senza strappi', async (nome) => {
  const g = await apri(nome), clip = (n: string) => g.animations.find((x) => x.name === n)!, r = mescola(clip('cammina'), clip('corre'), g.scene, 0.45)!; expect(r, nome).toBeTruthy(); const u = [0, 1].map(() => 0); g.scene.traverse((o) => { const e = o.userData as { velocitaPasso?: number; velocitaCorsa?: number }; if (e.velocitaPasso) u[0] = e.velocitaPasso; if (e.velocitaCorsa) u[1] = e.velocitaCorsa; });
  expect(r.dati.v).toBeGreaterThan(u[0]! * 1.2); expect(r.dati.v).toBeLessThan(u[1]! * 0.8); const mixer = new THREE.AnimationMixer(g.scene), a = mixer.clipAction(r.clip); a.play(); const n = 60, pose = Array.from({ length: n }, (_, i) => { mixer.setTime((r.clip.duration * i) / n); g.scene.updateMatrixWorld(true); return ['testa', 'mano_s', 'mano_d', 'punta_s', 'punta_d'].map((o) => new THREE.Vector3().setFromMatrixPosition(g.scene.getObjectByName(o)!.matrixWorld)); });
  for (let k = 0; k < 5; k++) { const v = pose.map((x, i) => x[k]!.distanceTo(pose[(i + 1) % n]![k]!)); expect(Math.max(...v), `${nome} ${k}`).toBeLessThan(0.14); } expect(Math.min(...pose.flatMap((x) => [x[3]!.y, x[4]!.y])), nome).toBeGreaterThan(-0.03);
});

it.each(['predone', 'predone_b', 'bruto', 'bruto_b', 'predona', 'gobbo', 'scheletro', 're_scheletro'])('il passo di lato di %s: il piede a terra non scivola, i piedi si incrociano, la giuntura non si vede', async (nome) => {
  const g = await apri(nome); let v = 0; g.scene.traverse((o) => { v ||= (o.userData as { velocitaLato?: number }).velocitaLato ?? 0; }); expect(v).toBeGreaterThan(2);
  for (const [clip, verso] of [['lato_s', 1], ['lato_d', -1]] as const) { const c = g.animations.find((x) => x.name === clip)!, mixer = new THREE.AnimationMixer(g.scene); mixer.clipAction(c).play(); const n = Math.round(c.duration * 60), p = Array.from({ length: n + 1 }, (_, i) => { mixer.setTime(Math.min(i / 60, c.duration - 1e-4)); g.scene.updateMatrixWorld(true); return ['punta_s', 'punta_d', 'testa'].map((o) => new THREE.Vector3().setFromMatrixPosition(g.scene.getObjectByName(o)!.matrixWorld)); });
    let fermi = 0; for (const k of [0, 1]) for (let i = 0; i < n; i++) { const a = p[i]![k]!, b = p[i + 1]![k]!, va = (b.x - a.x) * 60 + verso * v; if (Math.abs(va) < 0.35 && a.y < 0.06) fermi++; expect(a.y, `${clip} ${i}`).toBeGreaterThan(-0.02); }
    expect(fermi / n, clip).toBeGreaterThan(0.85) /* quasi sempre almeno un piede è piantato */; const largo = p.map((x) => x[0]!.x - x[1]!.x); expect(Math.min(...largo), clip).toBeLessThan(-0.1); expect(Math.max(...largo), clip).toBeGreaterThan(0.3); for (let k = 0; k < 3; k++) expect(p[0]![k]!.distanceTo(p[n]![k]!), clip).toBeLessThan(0.02); }
});
