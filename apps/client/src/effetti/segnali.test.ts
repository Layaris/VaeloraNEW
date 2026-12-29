import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MOSTRA, RESTA, Segnali } from './segnali.ts';

const visibili = (s: THREE.Object3D) => s.children.filter((m) => m.visible && m.renderOrder === 20).length;

describe('segnali di pericolo', () => {
  it('le onde di una Pietra si vedono una dopo l\'altra, non tutte insieme', () => {
    const scena = new THREE.Group(), s = new Segnali(scena, () => 0); s.aggiorna(0);
    for (let k = 0; k < 5; k++) s.pericolo(k, { tipo: 'anello', interno: 2 + k * 2.4, raggio: 4.4 + k * 2.4 }, 0, 0, 0, 1 + k * 0.55);
    let massimo = 0; for (let t = 0.02; t < 3.2; t += 0.05) { s.aggiorna(t); massimo = Math.max(massimo, visibili(scena)); }
    expect(massimo).toBeLessThanOrEqual(3); s.aggiorna(4); expect(visibili(scena)).toBe(0);
  });
  it('un segnale corto si vede subito', () => { const scena = new THREE.Group(), s = new Segnali(scena, () => 0); s.aggiorna(0); s.pericolo(1, { tipo: 'cerchio', raggio: 3 }, 0, 0, 0, MOSTRA); s.aggiorna(0.02); expect(visibili(scena)).toBe(1); });
  it('se chi colpisce cade, il segnale si spegne', () => {
    const scena = new THREE.Group(), s = new Segnali(scena, () => 0); let vivo = true; s.aggiorna(0); s.pericolo(1, { tipo: 'cerchio', raggio: 3 }, 0, 0, 0, 1, () => vivo);
    s.aggiorna(0.3); expect(visibili(scena)).toBe(1); vivo = false; s.aggiorna(0.4); s.aggiorna(0.65); expect(visibili(scena)).toBe(0);
  });
  it('dopo il colpo la terra resta spaccata un attimo, sotto agli avvisi nuovi, e poi torna libera; se il colpo è annullato no', () => {
    const scena = new THREE.Group(), s = new Segnali(scena, () => 0), freddi = () => scena.children.filter((m) => m.visible && m.renderOrder === 19).length; s.aggiorna(0); s.pericolo(1, { tipo: 'cerchio', raggio: 3 }, 0, 0, 0, 1); s.aggiorna(0.9); expect(freddi()).toBe(0);
    s.aggiorna(1.3); expect(visibili(scena)).toBe(0); expect(freddi()).toBe(1); s.aggiorna(1.02 + RESTA); expect(freddi()).toBe(0);
  });
  it('dove due zone si sovrappongono si riempie solo la prima che colpisce', () => {
    const scena = new THREE.Group(), s = new Segnali(scena, () => 0); s.aggiorna(0); s.pericolo(1, { tipo: 'cerchio', raggio: 4 }, 0, 0, 0, 1); s.pericolo(2, { tipo: 'cerchio', raggio: 3 }, 2, 0, 0, 0.6); s.pericolo(3, { tipo: 'cerchio', raggio: 3 }, 20, 0, 0, 1);
    const pieni = () => scena.children.filter((m) => m.visible && m.renderOrder === 20).map((m) => ((m as THREE.Mesh).material as THREE.ShaderMaterial).uniforms.pieno1!.value as number);
    s.aggiorna(0.3); expect(pieni()).toEqual([0, 1, 1]); s.aggiorna(0.8); expect(pieni()).toEqual([1, 1]);
  });
});
