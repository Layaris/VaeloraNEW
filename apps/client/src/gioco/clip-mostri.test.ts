// Le animazioni dei mostri non devono avere fotogrammi in cui una zampa o la testa salta: rimontate a tempo di gioco si vedono come uno scatto.
import { readFileSync, readdirSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { expect, it, vi } from 'vitest';
vi.setConfig({ testTimeout: 60000 });
(globalThis as { self?: unknown }).self ??= { URL: { createObjectURL: () => '', revokeObjectURL() {} } }; const immagine = () => new THREE.Texture(); THREE.TextureLoader.prototype.load = ((_: string, si?: (t: THREE.Texture) => void) => { const t = immagine(); si?.(t); return t; }) as never;
const CARTELLA = new URL('../../public/modelli/mostri/', import.meta.url), PUNTI = /^(testa|torace|mano_[sd]|piede_[sd])$/;
it.each(readdirSync(CARTELLA).filter((f) => f.endsWith('.glb') && !/_l\d/.test(f)))('%s', async (file) => {
  const b = readFileSync(new URL(file, CARTELLA)), g = await new GLTFLoader().setKTX2Loader({ loadTexture: () => Promise.resolve(new THREE.Texture()), load: (_: string, si: (t: THREE.Texture) => void) => si(new THREE.Texture()) } as never).setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, '');
  const ossa: THREE.Object3D[] = []; g.scene.traverse((o) => { if (PUNTI.test(o.name)) ossa.push(o); }); const mixer = new THREE.AnimationMixer(g.scene), male: string[] = [];
  for (const c of g.animations) {
    mixer.stopAllAction(); const a = mixer.clipAction(c); a.reset().play(); const n = Math.round(c.duration * 60), gira = /^(fermo|cammina|trotta|corre)/.test(c.name), pose: THREE.Vector3[][] = [];
    for (let i = 0; i < n; i++) { mixer.setTime(i / 60); g.scene.updateMatrixWorld(true); pose.push(ossa.map((o) => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld))); }
    const p = (i: number, k: number) => pose[gira ? (i + n) % n : i]?.[k]; ossa.forEach((o, k) => { for (let i = gira ? 0 : 2; i < (gira ? n : n - 1); i++) { const v = [i - 2, i - 1, i, i + 1].map((x) => p(x, k)); if (v.some((x) => !x)) continue; const m = v[1]!.distanceTo(v[2]!), q = Math.max(v[0]!.distanceTo(v[1]!), v[2]!.distanceTo(v[3]!)); if (m > 0.07 && m > q * 2.2 && c.name !== 'tiro' /* chi scocca lascia la corda di colpo */) male.push(`${c.name} ${o.name} ${(i / 60).toFixed(3)}/${c.duration.toFixed(2)} ${(m * 100).toFixed(0)}cm (${(q * 100).toFixed(0)})`); } });
  }
  expect(male).toEqual([]);
});
