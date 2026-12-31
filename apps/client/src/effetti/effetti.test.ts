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
  it('nessun punto del nastro diventa «non un numero», con ferro e lame a velocità diverse', () => {
    const punta = new THREE.Vector3(), base = new THREE.Vector3(); let rotti = 0;
    for (let giro = 0; giro < 60; giro++) { const s = new Scia(new THREE.Scene()), g = 3 + giro * 0.37; s.ferro(giro % 2 === 0); s.attiva = true;
      for (let i = 0; i <= 12; i++) { const a = (i / 60) * g; base.set(60 + Math.sin(a) * 0.6, 1.2, -120 + Math.cos(a) * 0.6); punta.set(60 + Math.sin(a) * 1.8, 1.2 + a * 0.1, -120 + Math.cos(a) * 1.8); s.aggiorna(i / 60, punta, base); if (s.mesh.visible) for (const v of s.mesh.geometry.getAttribute('position').array) if (!Number.isFinite(v)) rotti++; } }
    expect(rotti).toBe(0);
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
  // giri e velocità diversi, anche con la lama che avanza: in ogni fotogramma, dal primo che si vede, il nastro è una falce
  for (const [nome, giro, passo] of [['largo', 9, 1], ['svelto', 26, 1], ['corto', 5, 1], ['a tratti', 16, 4]] as const) it(`a punta in testa e in coda in ogni istante, mai un ventaglio: ${nome}`, () => {
    const s = new Scia(new THREE.Scene()), punta = new THREE.Vector3(), base = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), m = new THREE.Vector3(), prima = new THREE.Vector3(); s.attiva = true; let visti = 0;
    for (let i = 0; i <= 15 * passo; i++) {
      const t = i / 60 / passo, g = t * giro; base.set(Math.sin(g) * 0.7, 1.3 - t, Math.cos(g) * 0.7 + t * 2); punta.set(Math.sin(g) * 1.75, 1.5 - t * 3, Math.cos(g) * 1.75 + t * 2); s.aggiorna(t, punta, base); if (!s.mesh.visible) continue;
      const p = s.mesh.geometry.getAttribute('position'), n = p.count / 2, larga: number[] = [], strada = [0]; for (let k = 0; k < n; k++) { a.fromBufferAttribute(p as THREE.BufferAttribute, k * 2); b.fromBufferAttribute(p as THREE.BufferAttribute, k * 2 + 1); larga.push(a.distanceTo(b)); m.copy(b); if (k) strada.push(strada[k - 1] + m.distanceTo(prima)); prima.copy(m); }
      const massima = Math.max(...larga), lunga = strada[n - 1]; if (lunga < 0.02) continue; visti++;
      larga.forEach((l, k) => { const q = strada[k] / lunga; if (q < 0.05 || q > 0.95) expect(l / massima, `${t.toFixed(3)} s, ${q.toFixed(2)}`).toBeLessThan(0.15); }); expect(massima / lunga, `${t.toFixed(3)} s`).toBeLessThan(0.4);
    }
    expect(visti).toBeGreaterThan(10);
  });
});
