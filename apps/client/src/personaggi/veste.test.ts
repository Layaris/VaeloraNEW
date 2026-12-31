// La veste lunga sta fuori dalle gambe: correndo, lo stinco e il piede della Sciamana la bucavano a ogni passo.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { describe, expect, it } from 'vitest';
import { Molle } from './molle.ts';
import { ALZA, cuciVeste, seguiGambe, spinta } from './veste.ts';

/** il corpo vero letto dal disco, senza immagini */
async function corpo(nome: string, dove = 'personaggi') {
  const b = readFileSync(new URL(`../../public/modelli/${dove}/${nome}.glb`, import.meta.url)), l = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + l).toString()); delete j.images; delete j.textures; delete j.samplers; j.materials = (j.materials ?? []).map((m: { name: string }) => ({ name: m.name })); for (const k of ['extensionsUsed', 'extensionsRequired']) j[k] = (j[k] ?? []).filter((e: string) => !/basisu|KHR_mat|texture/.test(e));
  let t = Buffer.from(JSON.stringify(j)); t = Buffer.concat([t, Buffer.alloc((4 - (t.length % 4)) % 4, 32)]); const resto = b.subarray(20 + l), h = Buffer.alloc(20); h.write('glTF', 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(20 + t.length + resto.length, 8); h.writeUInt32LE(t.length, 12); h.writeUInt32LE(0x4e4f534a, 16); const u = Buffer.concat([h, t, resto]);
  const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(u.buffer.slice(u.byteOffset, u.byteOffset + u.length) as ArrayBuffer, ''), maglie: THREE.SkinnedMesh[] = []; g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) maglie.push(o as THREE.SkinnedMesh); }); return { scena: g.scene, maglie };
}
const osso = (m: THREE.SkinnedMesh, n: string) => m.skeleton.bones.find((b) => b.name === n)!, gambe = (m: THREE.SkinnedMesh) => ['l', 'r'].map((l) => ['thigh_', 'calf_', 'foot_', 'ball_'].map((k) => new THREE.Vector3().setFromMatrixPosition(osso(m, k + l).matrixWorld)));
/** i punti della veste come li mette la scheda video, col corpo che guarda avanti; `spenta`: com'era prima */
function posa(m: THREE.SkinnedMesh, spenta = false) {
  const V = m.geometry.getAttribute('aVeste'), G = gambe(m), P: THREE.Vector3[] = []; let massimo = 0; for (let i = 0; i < V.count; i++) { const p = m.applyBoneTransform(i, new THREE.Vector3().fromBufferAttribute(m.geometry.getAttribute('position'), i)).applyMatrix4(m.matrixWorld), f = Math.hypot(V.getX(i), V.getY(i)); P.push(p); if (f < 0.5 || spenta) continue; const x = V.getX(i) / f, z = V.getY(i) / f, u = Math.max(0, spinta(p, x, z, V.getZ(i), G) - f + 1) * V.getW(i); massimo = Math.max(massimo, u); p.x += x * u; p.z += z * u; p.y += u * ALZA; } return { P, massimo };
}
/** quante volte il mezzo dello stinco e del piede passa attraverso la gonna di sopra */
function buchi(m: THREE.SkinnedMesh, P: THREE.Vector3[]) {
  const V = m.geometry.getAttribute('aVeste'), ix = m.geometry.index!, r = new THREE.Ray(), q = new THREE.Vector3(); let n = 0; for (const g of gambe(m)) for (const k of [1, 2]) { const L = g[k]!.distanceTo(g[k + 1]!); r.set(g[k]!, g[k + 1]!.clone().sub(g[k]!).normalize()); for (let i = 0; i < ix.count; i += 3) { const t = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)] as const; if (t.some((a) => Math.hypot(V.getX(a), V.getY(a)) < 0.5 || V.getZ(a) < 0)) continue; const h = r.intersectTriangle(P[t[0]]!, P[t[1]]!, P[t[2]]!, false, q); if (h && h.distanceTo(r.origin) < L) n++; } } return n;
}
describe('la veste lunga', () => {
  it.each(['sciamana_l1', 'sciamana_f_l1'])('%s: lo stinco che sale dietro non la buca, e a riposo resta com\'è', async (nome) => {
    const { scena, maglie } = await corpo(nome), m = maglie.find((q) => cuciVeste(q))!; expect(m).toBeDefined(); expect(posa(m).massimo).toBeLessThan(0.015); /* le ossa del file non sono al millimetro quelle con cui è cucita la pelle */
    let prima = 0, dopo = 0; for (const l of ['l', 'r']) for (const gradi of [40, 60, 80, 100]) { const c = osso(m, 'calf_' + l), q = c.quaternion.clone(), piede = () => new THREE.Vector3().setFromMatrixPosition(osso(m, 'foot_' + l).matrixWorld), da = piede(); // si piega il ginocchio attorno all'asse che porta il piede dietro
      const Q = c.parent!.getWorldQuaternion(new THREE.Quaternion()); c.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0).applyQuaternion(Q.invert()), (gradi * Math.PI) / 180)); scena.updateMatrixWorld(true); expect(piede().z, 'il piede va dietro').toBeLessThan(da.z - 0.15);
      prima += buchi(m, posa(m, true).P); dopo += buchi(m, posa(m).P); c.quaternion.copy(q); scena.updateMatrixWorld(true); }
    expect(prima).toBeGreaterThan(4); expect(dopo).toBe(0);
  });
  it.each(['sciamana_20', 'sciamana_f_26', 'guerriero_26', 'ninja_10', 'eclissario_f_15'])('%s: un pezzo d\'armatura senza ossa dei piedi si indossa senza errori', async (nome) => { const { maglie } = await corpo(nome, 'armature'); expect(maglie.length).toBeGreaterThan(0); for (const m of maglie) expect(cuciVeste(m)).toBe(false); });
  it('la spinta cresce e cala senza salti mentre la gamba passa', () => { const g = (z: number) => [[0, 0.9, 0], [0, 0.5, z * 0.4], [0, 0.35, z], [0, 0.3, z + 0.1]].map((a) => new THREE.Vector3(...(a as [number, number, number]))); let prima = -1, massimo = 0; for (let z = -0.8; z < 0.8; z += 0.01) { const s = spinta(new THREE.Vector3(0.05, 0.4, 0.2), 0, 1, 0.02, [g(z)]); if (prima >= 0) massimo = Math.max(massimo, Math.abs(s - prima)); prima = s; } expect(prima).toBeGreaterThan(0.4); expect(massimo).toBeLessThan(0.03); });
  it('chi porta i calzoni non ha niente in più, e le ossa in tavola restano le stesse', async () => {
    const g = await corpo('guerriero_l1'); for (const m of g.maglie) expect(cuciVeste(m)).toBe(false); const { scena, maglie } = await corpo('sciamana_l2'), m = maglie.find((q) => cuciVeste(q))!, s = m.skeleton; s.update(); const era = s.boneMatrices!.slice(0, s.bones.length * 16); seguiGambe(m, { v: 0.5 }, scena); s.update(); const D = s.boneMatrices!; expect([...D.slice(0, era.length)]).toEqual([...era]); const k = D.length - 16, p = gambe(m)[0]![2]!; expect([D[k + 8], D[k + 9], D[k + 10], D[k + 11], D[k + 3]].map((x) => +x!.toFixed(3))).toEqual([+p.x.toFixed(3), +p.y.toFixed(3), +p.z.toFixed(3), 0.5, 1]);
    expect(THREE.ShaderChunk.skinning_vertex.split('float fuori').length).toBe(2);
  });
});
describe('la coda di capelli', () => {
  it.each(['sciamana_l1', 'sciamana_f_l1', 'eclissario_f_l1'])('%s: girando la testa in corsa la ciocca non attraversa il collo', async (nome) => {
    const { scena, maglie } = await corpo(nome), B = new Map(maglie[0]!.skeleton.bones.map((b) => [b.name, b])), molle = new Molle(scena, B), testa = B.get('head')!, riposo = testa.quaternion.clone(), nuca = B.get('capelli_nuca')!, a = new THREE.Vector3(), b = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3(); let vicino = 9; const fermo = [9, 9, 9]; /* a riposo la ciocca di certe acconciature sfiora già la nuca: conta non andare più dentro di così */
    for (let i = -1; i < 600; i++) { const t = Math.max(0, i) / 60; if (i < 0) { scena.updateMatrixWorld(true); a.setFromMatrixPosition(B.get('neck_01')!.matrixWorld); b.setFromMatrixPosition(testa.matrixWorld); [0.13, 0.2, 0.27].forEach((y, k) => { nuca.localToWorld(p.set(0, y, 0)); new THREE.Line3(a, b).closestPointToPoint(p, true, q); fermo[k] = Math.min(0.06, q.distanceTo(p)); }); continue; } scena.position.z += 0.1 * Math.sin(t * 1.3); testa.quaternion.copy(riposo).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.35 * Math.sin(t * 2.1), 0.9 * Math.sin(t * 3.3), 0.3 * Math.sin(t * 1.7)))); scena.updateMatrixWorld(true); molle.aggiorna(1 / 60); scena.updateMatrixWorld(true); a.setFromMatrixPosition(B.get('neck_01')!.matrixWorld); b.setFromMatrixPosition(testa.matrixWorld); [0.13, 0.2, 0.27].forEach((y, k) => { nuca.localToWorld(p.set(0, y, 0)); new THREE.Line3(a, b).closestPointToPoint(p, true, q); vicino = Math.min(vicino, q.distanceTo(p) / fermo[k]!); }); }
    expect(vicino).toBeGreaterThan(0.8);
  });
  // Il 30/12 correndo dritti la chioma sciolta girava attorno alla nuca come un'elica: l'osso è corto e l'aria lo spingeva più in là della sua lunghezza.
  it.each(['eclissario_l1', 'eclissario_f_l1', 'sciamana_f_l1'])('%s: correndo la chioma resta dietro, non gira attorno alla nuca', async (nome) => {
    const { scena, maglie } = await corpo(nome), B = new Map(maglie[0]!.skeleton.bones.map((b) => [b.name, b])), molle = new Molle(scena, B), nuca = B.get('capelli_nuca')!, riposo = nuca.quaternion.clone(), spina = B.get('spine_03')!, dritta = spina.quaternion.clone(); let gira = 0;
    for (let i = 0; i < 240; i++) { const t = i / 60; scena.position.z += 0.09; scena.position.y = 0.03 * Math.abs(Math.sin(t * 10)); spina.quaternion.copy(dritta).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.1, 0.25 * Math.sin(t * 10), 0.08 * Math.sin(t * 10)))); scena.updateMatrixWorld(true); molle.aggiorna(1 / 60); gira = Math.max(gira, nuca.quaternion.angleTo(riposo)); }
    expect(gira).toBeLessThan(0.75);
  });
});
