import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { CameraGioco } from './camera.ts';
// lezione CO: il bersaglio di un combattimento resta nel 70% centrale del quadro
describe('camera in combattimento', () => {
  const prova = (distanza: number, da: number, largo = 16 / 9) => {
    const c = new THREE.PerspectiveCamera(50, largo, 0.1, 500), v = new CameraGioco(c, (a, b) => a.distanceTo(b), () => 0); v.alza = 0.26; v.distanza = v.distanzaVoluta = 5.2; for (let i = 0; i < 60; i++) v.aggiorna(1 / 60, 0, 0, 0, false);
    v.affronto = { x: Math.sin(da) * distanza, z: Math.cos(da) * distanza }; for (let i = 0; i < 36; i++) v.aggiorna(1 / 60, 0, 0, 0, false); v.quadro.visti = v.quadro.fuori = 0; for (let i = 0; i < 120; i++) v.aggiorna(1 / 60, 0, 0, 0, false);
    const io = new THREE.Vector3(0, 1, 0).project(c); return { fuori: v.quadro.fuori / v.quadro.visti, io: Math.max(Math.abs(io.x), Math.abs(io.y)) };
  };
  for (const d of [1.5, 2.5, 4]) it(`nemico a ${d} m da ogni lato: dentro il quadro dopo sei decimi, e l'eroe pure`, () => { for (let k = 0; k < 16; k++) { const r = prova(d, (k * Math.PI) / 8); expect(r.fuori, `lato ${k}`).toBeLessThan(0.1); expect(r.io, `eroe, lato ${k}`).toBeLessThan(0.7); } });
  it('telefono in orizzontale stretto (4:3)', () => { for (let k = 0; k < 16; k++) expect(prova(2.5, (k * Math.PI) / 8, 4 / 3).fuori, `lato ${k}`).toBeLessThan(0.1); });
});
