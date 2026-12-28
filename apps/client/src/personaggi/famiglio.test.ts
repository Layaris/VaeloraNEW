// Il famiglio accanto all'eroe sul telefono dritto (390x844): dentro la visuale e sopra i comandi. E quando mangia il cibo c'è davvero, davanti al muso.
import * as THREE from 'three';
import { describe, expect, test } from 'vitest';
import { Famiglio } from './famiglio.ts';

const nuovo = (scena = new THREE.Group()) => {
  const m = new THREE.Group(); m.userData = { alto: 0.38, lungo: 0.236, cibo: 0.204, velocita: { cammina: 0.4, corre: 2.5 } }; const o = new THREE.Bone(); o.name = 'corpo'; m.add(o);
  const mossa = (n: string, d: number) => new THREE.AnimationClip(n, d, [new THREE.VectorKeyframeTrack('corpo.position', [0, d], [0, 0, 0, 0, 0.01, 0])]);
  const f = new Famiglio(m, [mossa('fermo', 3), mossa('fermo2', 3), mossa('cammina', 0.5), mossa('corre', 0.4), mossa('arriva', 1), mossa('mangia', 4), mossa('carezza', 3.6)], 'volpe', 3); scena.add(f.radice); return f;
};
describe('famiglio accanto al padrone', () => {
  test('telefono dritto: resta nello schermo e lontano dalla levetta, da qualunque parte guardino eroe e camera', () => {
    for (let k = 0; k < 8; k++) for (const dir of [0, 1.6, 3.1, -1.6]) {
      const g = (k / 8) * Math.PI * 2, p = { x: 5, z: -3 }, c = new THREE.PerspectiveCamera(50, 390 / 844, 0.1, 100); c.position.set(p.x - Math.sin(g) * 6, 3.2, p.z - Math.cos(g) * 6); c.lookAt(p.x, 1.2, p.z); c.updateMatrixWorld(); const f = nuovo(); f.stretto = true; f.occhio = c.position; f.arriva(p, dir); for (let i = 0; i < 90; i++) f.accompagna(1 / 30, p, dir, 0, 6);
      for (const alto of [0, f.altezza]) { const v = f.radice.position.clone().setY(alto).project(c); expect(Math.abs(v.x)).toBeLessThan(0.85); expect((1 - v.y) / 2).toBeLessThan(0.68); }
    }
  });
  test('mangia: il cibo è a terra sotto il muso, finisce, e sparisce anche se lo si interrompe', () => {
    const scena = new THREE.Group(), f = nuovo(scena), cibo = () => scena.children.find((o) => o.name === 'cibo'); f.occhio = { x: 0, z: 6 }; f.arriva({ x: 0, z: 0 }, 0); for (let i = 0; i < 40; i++) f.aggiorna(1 / 30, 3);
    f.mangia('pesce'); const c = cibo()!; expect(Math.hypot(c.position.x - f.radice.position.x, c.position.z - f.radice.position.z)).toBeCloseTo(0.204 * 1.3, 2); for (let i = 0; i < 130; i++) f.aggiorna(1 / 30, 3); expect(cibo()).toBeUndefined();
    f.mangia('erba'); f.lascia(); f.aggiorna(1 / 30, 3); expect(cibo()).toBeUndefined();
  });
});
