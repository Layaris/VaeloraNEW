// Chi gira attorno all'eroe guardandolo si muove di traverso: Vivo deve accorgersene sempre, anche quando cambia verso o riparte dopo un colpo.
import * as THREE from 'three';
import { expect, it } from 'vitest';
import { Vivo } from './vivo.ts';
it('gira attorno all\'eroe: il verso del passo di lato è quello giusto, anche dopo una fermata e dopo un cambio al volo', () => {
  const vivo = new Vivo(new THREE.Object3D(), new Map()), dt = 1 / 60; let x = 0, z = -3.4, dir = 0;
  const gira = (v: number, secondi: number) => { for (let i = 0; i < secondi * 60; i++) { const d = Math.hypot(x, z), dx = -x / d, dz = -z / d; x += dz * v * dt; z -= dx * v * dt; dir = Math.atan2(-x, -z); vivo.applica(dt, x, z, dir, Math.abs(v), v ? 'cammina' : 'fermo', false); } };
  gira(2.64, 1.5); expect(vivo.traverso).toBe(1); gira(0, 0.9); expect(vivo.traverso).toBe(0);
  gira(-2.64, 0.25); expect(vivo.traverso).toBe(-1); gira(-2.64, 3); expect(vivo.traverso).toBe(-1); gira(2.64, 0.5); expect(vivo.traverso).toBe(1); gira(2.64, 3); expect(vivo.traverso).toBe(1);
  // va dritto addosso all'eroe: niente passo di lato
  for (let i = 0; i < 40; i++) { const d = Math.hypot(x, z); x -= (x / d) * 2.6 * dt; z -= (z / d) * 2.6 * dt; vivo.applica(dt, x, z, dir, 2.6, 'cammina', false); } expect(vivo.traverso).toBe(0);
});
