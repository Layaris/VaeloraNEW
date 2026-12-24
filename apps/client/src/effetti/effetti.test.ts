// Difetti che il revisore ha segnalato più di una volta: qui diventano prove, così non tornano (docs/26, lezione CO).
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Scia } from './scia.ts';

describe('scia della lama', () => {
  it('a taglio finito resta attaccata alla lama e si spegne in fretta', () => {
    const s = new Scia(new THREE.Scene()), punta = new THREE.Vector3(), base = new THREE.Vector3(); let massimo = 0, spenta = 9;
    for (let i = 0; i <= 60; i++) {
      const t = i / 60, a = t * 9; base.set(Math.sin(a) * 0.6, 1.2, Math.cos(a) * 0.6); punta.set(Math.sin(a) * 1.8, 1.2 + Math.sin(a * 2) * 0.5, Math.cos(a) * 1.8);
      s.attiva = t > 0.1 && t < 0.45; s.aggiorna(t, punta, base); massimo = Math.max(massimo, s.distacco(punta)); if (t >= 0.45 && !s.mesh.visible) spenta = Math.min(spenta, t);
    }
    expect(massimo).toBeLessThan(0.3); expect(spenta - 0.45).toBeLessThan(0.16);
  });
  it('un taglio nuovo non si collega al precedente', () => {
    const s = new Scia(new THREE.Scene()), punta = new THREE.Vector3(0, 1, 2), base = new THREE.Vector3(0, 1, 1);
    s.attiva = true; for (let i = 0; i < 6; i++) { punta.x = i * 0.2; s.aggiorna(i / 60, punta, base); } s.attiva = false; for (let i = 6; i < 9; i++) s.aggiorna(i / 60, punta, base);
    punta.set(5, 1, 0); base.set(4, 1, 0); s.attiva = true; s.aggiorna(0.16, punta, base); expect(s.mesh.visible).toBe(false);
  });
  it('quando la lama torna indietro il nastro si spegne: nessun gomito', () => {
    const s = new Scia(new THREE.Scene()), punta = new THREE.Vector3(), base = new THREE.Vector3(); s.attiva = true; let spenta = 9;
    for (let i = 0; i <= 40; i++) { const t = i / 60, a = t < 0.2 ? t * 14 : 2.8 - (t - 0.2) * 9; base.set(Math.sin(a) * 0.6, 1.2, Math.cos(a) * 0.6); punta.set(Math.sin(a) * 1.8, 1.2, Math.cos(a) * 1.8); s.aggiorna(t, punta, base); if (t > 0.2 && !s.mesh.visible) spenta = Math.min(spenta, t); }
    expect(spenta).toBeLessThan(0.36);
  });
});
