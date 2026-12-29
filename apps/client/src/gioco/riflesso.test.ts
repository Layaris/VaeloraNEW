// Le mosse allo specchio devono essere davvero lo specchio (stessa caduta, dall'altra parte), e chi muore in piedi non deve restare in piedi.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { expect, it, vi } from 'vitest';
import { aTerraDopo, cedeDa, rifletti } from './riflesso.ts';
import { mescola } from './trotto.ts';
vi.setConfig({ testTimeout: 60000 });
(globalThis as { self?: unknown }).self ??= { URL: { createObjectURL: () => '', revokeObjectURL() {} } }; THREE.TextureLoader.prototype.load = ((_: string, si?: (t: THREE.Texture) => void) => { const t = new THREE.Texture(); si?.(t); return t; }) as never;
const CARTELLA = new URL('../../public/modelli/mostri/', import.meta.url), apri = async (nome: string) => { const b = readFileSync(new URL(nome + '.glb', CARTELLA)); return new GLTFLoader().setKTX2Loader({ loadTexture: () => Promise.resolve(new THREE.Texture()), load: (_: string, si: (t: THREE.Texture) => void) => si(new THREE.Texture()) } as never).setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, ''); };

it.each([['lupo', 'morte', 'ditaA'], ['orso', 'caduto', 'ditaP'], ['predone', 'morte', 'piede']])('%s, %s: allo specchio', async (nome, mossa, osso) => {
  const g = await apri(nome), c = g.animations.find((x) => x.name === mossa)!, r = rifletti(c, g.scene, 'r'), mixer = new THREE.AnimationMixer(g.scene), dove = (clip: THREE.AnimationClip, t: number, o: string) => { mixer.stopAllAction(); mixer.clipAction(clip).reset().play(); mixer.setTime(t); g.scene.updateMatrixWorld(true); return new THREE.Vector3().setFromMatrixPosition(g.scene.getObjectByName(o)!.matrixWorld); };
  for (const q of [0.05, 0.3, 0.55, 0.95]) for (const [a, b] of [['bacino', 'bacino'], ['testa', 'testa'], [osso + '_s', osso + '_d'], [osso + '_d', osso + '_s']] as const) { const t = c.duration * q, v = dove(c, t, a), w = dove(r, t, b); expect(Math.hypot(v.x + w.x, v.y - w.y, v.z - w.z), `${a} a ${t.toFixed(2)} s`).toBeLessThan(0.02); }
});

it('chi muore in piedi crolla subito', async () => {
  for (const nome of ['predone', 'predone_b', 'bruto', 'bruto_b', 'predona', 'gobbo']) { const g = await apri(nome), m = g.animations.find((x) => x.name === 'morte')!, [da, giu] = cedeDa(m); expect(giu, nome).toBeGreaterThan(da); expect((giu - da) / 1.28, nome).toBeLessThan(0.45); const t = aTerraDopo(g.animations.find((x) => x.name === 'caduto')!); expect(t, nome).toBeGreaterThan(0.2); expect(t, nome).toBeLessThan(0.9); }
});

it.each(['predone', 'predone_b', 'bruto', 'bruto_b', 'predona', 'gobbo', 'scheletro', 're_scheletro'])('il passo svelto di %s: fra passo e corsa, senza strappi', async (nome) => {
  const g = await apri(nome), clip = (n: string) => g.animations.find((x) => x.name === n)!, r = mescola(clip('cammina'), clip('corre'), g.scene, 0.45)!; expect(r, nome).toBeTruthy(); const u = [0, 1].map(() => 0); g.scene.traverse((o) => { const e = o.userData as { velocitaPasso?: number; velocitaCorsa?: number }; if (e.velocitaPasso) u[0] = e.velocitaPasso; if (e.velocitaCorsa) u[1] = e.velocitaCorsa; });
  expect(r.dati.v).toBeGreaterThan(u[0]! * 1.2); expect(r.dati.v).toBeLessThan(u[1]! * 0.8); const mixer = new THREE.AnimationMixer(g.scene), a = mixer.clipAction(r.clip); a.play(); const n = 60, pose = Array.from({ length: n }, (_, i) => { mixer.setTime((r.clip.duration * i) / n); g.scene.updateMatrixWorld(true); return ['testa', 'mano_s', 'mano_d', 'punta_s', 'punta_d'].map((o) => new THREE.Vector3().setFromMatrixPosition(g.scene.getObjectByName(o)!.matrixWorld)); });
  for (let k = 0; k < 5; k++) { const v = pose.map((x, i) => x[k]!.distanceTo(pose[(i + 1) % n]![k]!)); expect(Math.max(...v), `${nome} ${k}`).toBeLessThan(0.14); } expect(Math.min(...pose.flatMap((x) => [x[3]!.y, x[4]!.y])), nome).toBeGreaterThan(-0.03);
});
