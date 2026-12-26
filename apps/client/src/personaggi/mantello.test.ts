import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Mantello, taglia } from './mantello.ts';

// senza schermo le immagini non si caricano: qui conta solo la stoffa
THREE.TextureLoader.prototype.load = () => new THREE.Texture() as never;
/** un manichino di cilindri con le ossa che servono: due copie, una a riposo e una che si muove */
const OSSA: [string, string | null, number, number, number][] = [['pelvis', null, 0, 1, 0], ['spine_02', 'pelvis', 0, 1.2, 0], ['spine_03', 'spine_02', 0, 1.4, 0], ['neck_01', 'spine_03', 0, 1.58, 0], ['head', 'neck_01', 0, 1.7, 0], ...(['l', 'r'] as const).flatMap((l): [string, string, number, number, number][] => { const s = l === 'l' ? 1 : -1; return [['upperarm_' + l, 'spine_03', s * 0.19, 1.5, 0], ['lowerarm_' + l, 'upperarm_' + l, s * 0.3, 1.25, 0], ['hand_' + l, 'lowerarm_' + l, s * 0.38, 1.02, 0], ['thigh_' + l, 'pelvis', s * 0.1, 0.95, 0], ['calf_' + l, 'thigh_' + l, s * 0.1, 0.5, 0], ['foot_' + l, 'calf_' + l, s * 0.1, 0.08, 0]]; })];
function manichino() {
  const radice = new THREE.Group(), ossa = new Map<string, THREE.Bone>(); for (const [n, p, x, y, z] of OSSA) { const b = new THREE.Bone(), su = OSSA.find((o) => o[0] === p); b.name = n; b.position.set(x - (su?.[2] ?? 0), y - (su?.[3] ?? 0), z - (su?.[4] ?? 0)); (p ? ossa.get(p)! : radice).add(b); ossa.set(n, b); } radice.updateMatrixWorld(true);
  const lista = [...ossa.values()], pos: number[] = [], si: number[] = [], sw: number[] = []; for (const [a, b, r] of [['spine_02', 'neck_01', 0.13], ['spine_03', 'upperarm_l', 0.1], ['spine_03', 'upperarm_r', 0.1], ['upperarm_l', 'lowerarm_l', 0.06], ['upperarm_r', 'lowerarm_r', 0.06]] as const) { const A = ossa.get(a)!.getWorldPosition(new THREE.Vector3()), B = ossa.get(b)!.getWorldPosition(new THREE.Vector3()); for (let t = 0; t <= 8; t++) for (let k = 0; k < 16; k++) { const c = A.clone().lerp(B, t / 8), g = (k / 16) * Math.PI * 2; pos.push(c.x + Math.sin(g) * r, c.y, c.z + Math.cos(g) * r); si.push(lista.indexOf(ossa.get(a)!), 0, 0, 0); sw.push(1, 0, 0, 0); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); const m = new THREE.SkinnedMesh(g, new THREE.MeshBasicMaterial()); radice.add(m); m.bind(new THREE.Skeleton(lista)); return { radice, ossa, m };
}
const veste = () => { const r = manichino(), v = manichino(); return { ...v, x: new Mantello(v.radice, v.ossa, { ossa: r.ossa, maglie: [r.m] }) }; };

describe('Mantello del Viandante', () => {
  it('la mantellina sta fuori dalle spalle e il telo arriva sotto il ginocchio, dietro', () => { const r = manichino(), t = taglia({ ossa: r.ossa, maglie: [r.m] }), basso = t.telo[t.telo.length - 7]; expect(basso.y).toBeLessThan(0.5); expect(basso.y).toBeGreaterThan(0.1); expect(basso.z).toBeLessThan(-0.1); for (const v of t.mantellina) expect(Math.hypot(v.x, v.z)).toBeGreaterThan(0.06); });
  it('corre, gira di colpo e si ferma: la stoffa non si strappa, non si allunga e non entra nella schiena', () => {
    const { radice, x } = veste(), X = x['x'], C = 13, R = 12; let peggio = 0; for (let k = 0; k < 420; k++) { const t = k / 60; if (t < 4) { radice.rotation.y = t > 2 ? Math.PI : 0; radice.position.z += (t > 2 ? -6 : 6) / 60; } x.suolo = 0; x.aggiorna(1 / 60); for (let i = 0; i < X.length; i++) if (!Number.isFinite(X[i])) throw new Error('punto perso'); for (let j = 1; j < R; j++) for (let i = 0; i < C; i++) { const a = (j * C + i) * 3, b = a - C * 3; peggio = Math.max(peggio, Math.hypot(X[a] - X[b], X[a + 1] - X[b + 1], X[a + 2] - X[b + 2])); } }
    /* si gira di mezzo giro in un istante: per un attimo tira, ma tiene */ expect(peggio).toBeLessThan(0.27); let basso = 9; for (let i = 0; i < X.length; i += 3) basso = Math.min(basso, X[i + 1]); expect(basso).toBeGreaterThan(0); expect(basso).toBeLessThan(0.55); // fermo da tre secondi: pende
    const dietro = new THREE.Vector3(-Math.sin(radice.rotation.y), 0, -Math.cos(radice.rotation.y)); for (let j = 3; j < 7; j++) { const a = (j * C + 6) * 3; expect((X[a] - radice.position.x) * dietro.x + (X[a + 2] - radice.position.z) * dietro.z).toBeGreaterThan(0.1); }
  });
  it('col braccio armato tutto indietro la mano e l\'elsa restano fuori: la stoffa passa dalla parte del corpo', () => {
    for (const l of ['l', 'r'] as const) { const { radice, ossa, x } = veste(), s = l === 'l' ? 1 : -1, base = new THREE.Object3D(), punta = new THREE.Object3D(); base.position.set(0, -0.08, 0); punta.position.set(0, -0.8, -0.3); ossa.get('hand_' + l)!.add(base, punta); x.ferri = () => [{ base, punta, lato: s }];
      for (let k = 0; k < 150; k++) { const u = Math.min(1, k / 20); ossa.get('upperarm_' + l)!.rotation.x = 0.75 * u; radice.position.z += 5 / 60; radice.updateMatrixWorld(true); x.aggiorna(1 / 60); }
      const X = x.maglia.geometry.attributes.position, mano = ossa.get('hand_' + l)!.getWorldPosition(new THREE.Vector3()); radice.worldToLocal(mano); expect(mano.z).toBeLessThan(-0.2); let vicini = 0;
      for (let i = 0; i < 37 * 34; i++) { if (Math.abs(X.getY(i) - mano.y) > 0.06) continue; vicini++; expect(X.getX(i) * s, `${l} punto ${i}`).toBeLessThan(mano.x * s - 0.02); } expect(vicini).toBeGreaterThan(20); }
  });
  it('braccio indietro, di lato o in alto: la mantellina gli passa sopra senza strapparsi in schegge', () => {
    /* quanto ogni punto esce dalla riga dei vicini: una scheggia è un punto che scatta da solo */ const lati = (x: Mantello) => { const P = x.maglia.geometry.attributes.position, da = 37 * 34, n1 = 49, l: number[] = [], v = [0, 1, 2].map(() => new THREE.Vector3()); for (let j = 1; j < 9; j++) for (let i = 1; i < n1 - 1; i++) { for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(P, da + j * n1 + i + k - 1); l.push(v[0].add(v[2]).addScaledVector(v[1], -2).length()); } return l; };
    for (const [rx, rz] of [[1.2, 0], [0, 1.4], [-1.5, 0.5]]) { const { radice, ossa, x } = veste(); x.aggiorna(1 / 60); const prima = lati(x); ossa.get('upperarm_l')!.rotation.set(rx, 0, rz); radice.updateMatrixWorld(true); x.aggiorna(1 / 60); const dopo = lati(x); let peggio = 0; dopo.forEach((v, k) => { peggio = Math.max(peggio, v - prima[k]); }); expect(peggio, `braccio ${rx} ${rz}`).toBeLessThan(0.045); }
  });
  it('un fotogramma costa poco', () => { const { radice, x } = veste(); for (let k = 0; k < 60; k++) x.aggiorna(1 / 60); const t = performance.now(); for (let k = 0; k < 120; k++) { radice.position.z += 0.1; x.aggiorna(1 / 60); } const ms = (performance.now() - t) / 120; (globalThis as any).process.stdout.write(`mantello ${ms.toFixed(2)} ms\n`); expect(ms).toBeLessThan(5); });
});
