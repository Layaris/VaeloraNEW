// Ogni mostro ha i suoi pezzi e solo i suoi, a ogni distanza, in un disegno solo; e i pezzi uniti stanno esattamente dove stavano nel modello.
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type { Tinta } from './fusa.ts';

const file = (url: string) => readFileSync(new URL('../../public' + url, import.meta.url));
const letti = new Map<string, Promise<GLTF>>();
// le immagini qui non servono: ognuna diventa un segnaposto, ma due immagini diverse restano diverse
const ktx = { load: (_u: string, ok: (t: THREE.Texture) => void) => ok(new THREE.Texture()) };
const apri = (url: string) => { let p = letti.get(url); if (!p) { const b = file(url); letti.set(url, (p = new GLTFLoader().setKTX2Loader(ktx as never).setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, ''))); } return p; };
vi.mock('../grafica/carica.ts', () => ({ caricaModello: (url: string) => apri(url) }));
const tinte = JSON.parse(file('/modelli/mostri/tinte.json').toString()) as Record<string, Tinta>;
vi.stubGlobal('self', globalThis);
vi.stubGlobal('fetch', async () => ({ json: async () => tinte }));
let Creatura: typeof import('./creatura.ts').Creatura, F: typeof import('./fusa.ts');
beforeAll(async () => { ({ Creatura } = await import('./creatura.ts')); F = await import('./fusa.ts'); });
interface Dentro { livelli: THREE.SkinnedMesh[][]; ombra: THREE.SkinnedMesh[] }
const triangoli = (g: THREE.BufferGeometry) => (g.index?.count ?? g.attributes.position.count) / 3;

describe('i mostri in un disegno solo', () => {
  it('ogni specie porta tutti i suoi pezzi e nessun altro, a ogni livello di dettaglio', async () => {
    for (const [specie, t] of Object.entries(tinte)) {
      const scene = await Promise.all(['', '_l1', '_l2'].map((l) => apri(`/modelli/mostri/${t.modello}${l}.glb`).then((g) => g.scene))), f = F.fondi(scene, (await apri(`/modelli/mostri/${t.modello}.glb`)).animations, t, (m) => [m, m]);
      for (const [l, s] of scene.entries()) {
        const nomi = new Set(f.livelli[l].flatMap((g) => g.nomi).filter((n) => n.startsWith('acc_'))), suoi = (t.accessori ?? []).filter((a) => { let c = false; s.traverse((o) => { if (o.name === a) c = true; }); return c; }); expect([...nomi].sort(), `${specie} livello ${l}`).toEqual([...suoi].sort());
        if (!l) expect(suoi.length, specie).toBe((t.accessori ?? []).length);
        // nessun triangolo perso: quelli dei pezzi scelti, due volte quando il pezzo ha due facce
        const attesi = F.pezziDi(s, t).filter((p) => l || !p.maglia.geometry.morphAttributes.position).reduce((a, p) => a + triangoli(p.maglia.geometry) * (p.mat.side === THREE.DoubleSide && !(p.mat.transparent && l < 2) ? 2 : 1), 0), trovati = f.livelli[l].reduce((a, g) => a + triangoli(g.geometria), 0); expect(Math.abs(trovati - attesi), `${specie} ${l}`).toBeLessThanOrEqual(attesi * 0.1);
      }
    }
  }, 120000);
  it('da lontano un mostro costa un disegno, da vicino al massimo tre, più uno per l’ombra', async () => {
    for (const [specie, t] of Object.entries(tinte)) { const c = (await Creatura.crea(specie, t.modello)) as unknown as Dentro; expect(c.livelli[2].length, specie).toBe(1); expect(c.livelli[1].length, specie).toBeLessThanOrEqual(2); expect(c.livelli[0].length, specie).toBeLessThanOrEqual(3); expect(c.ombra.length, specie).toBe(1); }
  }, 120000);
  it('tutto il branco usa le stesse maglie e gli stessi materiali', async () => { const a = (await Creatura.crea('ossuto_lanciere', 'scheletro')) as unknown as Dentro, b = (await Creatura.crea('ossuto_lanciere', 'scheletro')) as unknown as Dentro; for (const l of [0, 1, 2]) a.livelli[l].forEach((m, i) => { expect(b.livelli[l][i].geometry).toBe(m.geometry); if (m.isSkinnedMesh) expect(b.livelli[l][i].material).toBe(m.material); }); expect(a.ombra[0].geometry).toBe(b.ombra[0].geometry); });
  it('le bestie hanno orecchie con la conca, il bordo e i ciuffi; da lontano niente ciuffi; le persone niente', async () => {
    for (const specie of ['lupo_nero', 'volpe_rossa', 'cinghiale', 'orso_bruno', 'iena_ridente', 'predone_cremisi']) { const c = (await Creatura.crea(specie, tinte[specie].modello)) as unknown as Dentro, persona = specie.startsWith('predone'), g = c.livelli.map((l) => l.map((m) => m.geometry).find((x) => x.attributes.pezzo)!), davanti = (x: THREE.BufferGeometry) => { let n = 0; const a = x.attributes.pezzo; for (let i = 0; i < a.count; i++) if (a.getY(i) > 200) n++; return n; };
      if (persona) { expect(g[0].userData.ciuffi).toBeUndefined(); expect(davanti(g[0])).toBe(0); continue; } expect(g[0].userData.ciuffi, specie).toBeGreaterThan(400); expect(g[0].userData.ciuffi, specie).toBeLessThan(600); expect(g[2].userData.ciuffi, specie).toBeUndefined(); expect(davanti(g[0]) - g[0].userData.ciuffi, specie).toBeGreaterThan(30); }
  }, 60000);
  it('in ogni posa i pezzi uniti stanno dove li metteva il modello intero', async () => {
    const { clone } = await import('three/addons/utils/SkeletonUtils.js');
    for (const [specie, mossa] of [['ossuto_errante', 'attacca1'], ['arciere_tumuli', 'tiro'], ['orso_rocce', 'attacca1'], ['cinghiale_corazzato', 'corre']] as const) {
      const t = tinte[specie], g = await apri(`/modelli/mostri/${t.modello}.glb`), intero = clone(g.scene), mix = new THREE.AnimationMixer(intero), clip = g.animations.find((a) => a.name === mossa)!; mix.clipAction(clip).play(); mix.setTime(clip.duration * 0.4); intero.updateMatrixWorld(true);
      const f = F.fondi([g.scene], g.animations, t, (m) => [m, m]), nodi = new Map<string, THREE.Object3D>(); intero.traverse((o) => { if (!nodi.has(o.name)) nodi.set(o.name, o); });
      const sk = new THREE.Skeleton(f.ossa.map((n) => nodi.get(n) as THREE.Bone), f.inversi), a = new THREE.Vector3(), b = new THREE.Vector3(); let peggio = 0, visti = 0;
      expect(f.livelli[0].filter((x) => x.mat.name === 'fusa').length, specie + ' ' + f.livelli[0].map((x) => x.nomi.join()).join(' / ')).toBe(1); const conto = F.pezziDi(intero, t).filter((p) => !p.maglia.geometry.morphAttributes.position && !p.mat.transparent).reduce((a, p) => a + p.maglia.geometry.attributes.position.count * (p.mat.side === THREE.DoubleSide ? 2 : 1), 0); expect(conto + (f.livelli[0][0].geometria.userData.ciuffi ?? 0) /* i peli delle orecchie, in coda alla maglia */, specie).toBe(f.livelli[0][0].geometria.attributes.position.count);
      const pezzi = F.pezziDi(intero, t).filter((p) => !p.maglia.geometry.morphAttributes.position && !p.mat.transparent), m = new THREE.SkinnedMesh(f.livelli[0][0].geometria); m.bind(sk, new THREE.Matrix4()); let da = 0;
      for (const p of pezzi) { const n = p.maglia.geometry.attributes.position.count; for (let i = 0; i < n; i += 37, visti++) { p.maglia.getVertexPosition(i, a).applyMatrix4(p.maglia.matrixWorld); m.getVertexPosition(da + i, b).applyMatrix4(m.matrixWorld); peggio = Math.max(peggio, a.distanceTo(b)); } da += n * (p.mat.side === THREE.DoubleSide ? 2 : 1); }
      expect(visti, specie).toBeGreaterThan(100); expect(peggio, specie).toBeLessThan(0.004);
    }
  }, 60000);
});
