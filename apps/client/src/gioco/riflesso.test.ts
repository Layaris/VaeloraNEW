// Le mosse allo specchio devono essere davvero lo specchio (stessa caduta, dall'altra parte), e chi muore in piedi non deve restare in piedi.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { expect, it, vi } from 'vitest';
import { aTerraDopo, cedeDa, rifletti, tonfoDi } from './riflesso.ts';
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

it.each(['predone', 'predone_b', 'bruto', 'bruto_b', 'predona', 'gobbo', 'scheletro', 're_scheletro'])('il passo di lato di %s: il piede a terra non scivola, i piedi si incrociano, la giuntura non si vede', async (nome) => {
  const g = await apri(nome); let v = 0; g.scene.traverse((o) => { v ||= (o.userData as { velocitaLato?: number }).velocitaLato ?? 0; }); expect(v).toBeGreaterThan(2);
  for (const [clip, verso] of [['lato_s', 1], ['lato_d', -1]] as const) { const c = g.animations.find((x) => x.name === clip)!, mixer = new THREE.AnimationMixer(g.scene); mixer.clipAction(c).play(); const n = Math.round(c.duration * 60), p = Array.from({ length: n + 1 }, (_, i) => { mixer.setTime(Math.min(i / 60, c.duration - 1e-4)); g.scene.updateMatrixWorld(true); return ['punta_s', 'punta_d', 'testa'].map((o) => new THREE.Vector3().setFromMatrixPosition(g.scene.getObjectByName(o)!.matrixWorld)); });
    let fermi = 0; for (const k of [0, 1]) for (let i = 0; i < n; i++) { const a = p[i]![k]!, b = p[i + 1]![k]!, va = (b.x - a.x) * 60 + verso * v; if (Math.abs(va) < 0.35 && a.y < 0.06) fermi++; expect(a.y, `${clip} ${i}`).toBeGreaterThan(-0.02); }
    expect(fermi / n, clip).toBeGreaterThan(0.85) /* quasi sempre almeno un piede è piantato */; const largo = p.map((x) => x[0]!.x - x[1]!.x); expect(Math.min(...largo), clip).toBeLessThan(-0.1); expect(Math.max(...largo), clip).toBeGreaterThan(0.3); for (let k = 0; k < 3; k++) expect(p[0]![k]!.distanceTo(p[n]![k]!), clip).toBeLessThan(0.02); }
});

it.each(['predone', 'predone_b', 'bruto', 'bruto_b', 'predona', 'gobbo', 'scheletro'])('le altre due morti di %s: finisce steso, fermo, niente sotto terra, e in una posa diversa', async (nome) => {
  const g = await apri(nome), mixer = new THREE.AnimationMixer(g.scene), ossa: THREE.Object3D[] = []; g.scene.traverse((o) => { if (/^(bacino|lombi|dorso|torace|collo|testa|arma|(omero|avambraccio|mano|femore|tibia|piede|punta)_[sd])$/.test(o.name)) ossa.push(o); });
  const posa = (clip: string, t: number) => { mixer.stopAllAction(); const c = g.animations.find((x) => x.name === clip)!; mixer.clipAction(c).play(); mixer.setTime(Math.min(t, c.duration - 1e-4)); g.scene.updateMatrixWorld(true); return { p: ossa.map((o) => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld)), petto: new THREE.Vector3(0, 0, 1).transformDirection(g.scene.getObjectByName('torace')!.matrixWorld) }; };
  const vecchia = posa('morte', 9).petto, versi: THREE.Vector3[] = [];
  for (const clip of ['morte2', 'morte3']) { const c = g.animations.find((x) => x.name === clip)!, n = Math.round(c.duration * 30); expect(tonfoDi(c), clip).toBeGreaterThan(c.duration * 0.45); expect(tonfoDi(c), clip).toBeLessThan(c.duration * 0.8);
    for (let i = 0; i <= n; i++) for (const [k, v] of posa(clip, i / 30).p.entries()) expect(v.y, `${clip} ${i} ${ossa[k]!.name}`).toBeGreaterThan(-0.03);
    const a = posa(clip, c.duration - 0.12), b = posa(clip, 9); for (const [k, v] of b.p.entries()) { expect(v.y, `${clip} ${ossa[k]!.name}`).toBeLessThan(0.55); expect(v.distanceTo(a.p[k]!), `${clip} ${ossa[k]!.name}`).toBeLessThan(0.03); } versi.push(b.petto); }
  expect(versi[0]!.angleTo(versi[1]!)).toBeGreaterThan(0.5); for (const v of versi) expect(v.angleTo(vecchia)).toBeGreaterThan(0.6);
});

it('il Re Sepolto muore da re: ricade seduto, corona e spalle restano in alto, la spada è a terra, e si ferma lì', async () => {
  const g = await apri('re_scheletro'), mixer = new THREE.AnimationMixer(g.scene), c = g.animations.find((x) => x.name === 'morte2')!, ossa: THREE.Object3D[] = []; mixer.clipAction(c).play(); g.scene.traverse((o) => { if (/^(bacino|lombi|dorso|torace|collo|testa|arma|(omero|avambraccio|mano|femore|tibia|piede|punta)_[sd])$/.test(o.name)) ossa.push(o); });
  const posa = (t: number) => { mixer.setTime(Math.min(t, c.duration - 1e-4)); g.scene.updateMatrixWorld(true); return new Map(ossa.map((o) => [o.name, new THREE.Vector3().setFromMatrixPosition(o.matrixWorld)])); }, su = posa(0).get('bacino')!.y;
  for (let i = 0; i <= c.duration * 30; i++) for (const [n, v] of posa(i / 30)) expect(v.y, `${i} ${n}`).toBeGreaterThan(-0.03); expect(su - posa(0.5).get('bacino')!.y, 'a mezzo secondo sta già cadendo').toBeGreaterThan(0.3);
  const a = posa(c.duration - 0.12), b = posa(9); for (const [n, v] of b) expect(v.distanceTo(a.get(n)!), n).toBeLessThan(0.03); if (process.env.MISURA) console.log([...b].map(([n, v]) => `${n} ${v.y.toFixed(2)}`).join(' ')); expect(b.get('testa')!.y, 'la corona si vede').toBeGreaterThan(0.6); expect(b.get('collo')!.y, 'le spalle pure').toBeGreaterThan(0.55); expect(b.get('bacino')!.y, 'è seduto').toBeLessThan(0.5); expect(b.get('mano_d')!.y, 'la mano con la spada è a terra').toBeLessThan(0.25);
});
