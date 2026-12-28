// Corre in piano e su pendii veri: nessuna zampa può saltare da un fotogramma all'altro. In salita saltavano di venti centimetri a ogni falcata (28/12).
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { beforeAll, expect, it, vi } from 'vitest';
const file = (u: string) => readFileSync(new URL('../../public' + u, import.meta.url)), ktx = { load: (_u: string, ok: (t: THREE.Texture) => void) => ok(new THREE.Texture()) };
vi.mock('../grafica/carica.ts', () => ({ caricaModello: (url: string) => { const b = file(url); return new GLTFLoader().setKTX2Loader(ktx as never).setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, ''); } }));
vi.stubGlobal('self', globalThis); vi.stubGlobal('fetch', async () => ({ json: async () => JSON.parse(file('/modelli/mostri/tinte.json').toString()) })); vi.setConfig({ testTimeout: 60000 });
let Creatura: typeof import('./creatura.ts').Creatura; beforeAll(async () => { ({ Creatura } = await import('./creatura.ts')); });
it.each(['lupo_nero', 'lupo_grigio', 'cinghiale', 'scrofa', 'orso_bruno', 'volpe_rossa', 'iena_ridente', 'predone_bosco', 'predone_rete', 'ossuto_errante'].flatMap((s) => [[s, 'piano', 0], [s, 'salita', 0.25], [s, 'discesa', -0.25], [s, 'salita forte', 0.45]]))('%s corre in %s', async (specie, _n, pend) => {
  const c = await Creatura.crea(specie as string, 'lupo'), ossa: THREE.Object3D[] = []; c.radice.traverse((o) => { if (/^(testa|torace|mano_[sd]|piede_[sd])$/.test(o.name)) ossa.push(o); }); (c as unknown as { terra: unknown }).terra = (_x: number, z: number) => z * (pend as number);
  const v = 6.5, pose: THREE.Vector3[][] = [], giu: string[] = []; for (let i = 0; i < 240; i++) { const z = (i / 60) * v; c.radice.position.set(0, z * (pend as number), z); c.stato('corre', v); if (i === 100 && process.env.COLPO) c.frusta?.(Math.PI, 0.5, 0.75); c.aggiorna(1 / 60, 8); c.radice.updateMatrixWorld(true); pose.push(ossa.map((o) => c.radice.worldToLocal(new THREE.Vector3().setFromMatrixPosition(o.matrixWorld)))); }
  for (let i = 30; i < 239; i++) ossa.forEach((o, k) => { const d = (a: number) => pose[a]![k]!.distanceTo(pose[a - 1]![k]!), m = d(i), q = Math.max(d(i - 1), d(i + 1)); if (m > 0.1 && m > q * 1.8) giu.push(`${o.name} ${i} ${(m * 100).toFixed(0)}cm (${(d(i - 1) * 100).toFixed(0)} ${(d(i + 1) * 100).toFixed(0)}) y ${pose[i - 1]![k]!.y.toFixed(2)} ${pose[i]![k]!.y.toFixed(2)}`); });
  expect(giu).toEqual([]);
});
