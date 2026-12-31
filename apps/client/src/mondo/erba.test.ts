import { describe, expect, it } from 'vitest'; import * as THREE from 'three';
import { creaErba } from './erba.ts'; import { suolo } from './calcoli.ts';
import { NATURA_LUMERIA as A, pesiSuolo } from '@vaelora/mappe';

const carta = () => new THREE.DataTexture(new Uint8Array(1024 * 1024 * 4), 1024, 1024), testo = (m: THREE.Material) => { const s = { uniforms: {}, vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader }; m.onBeforeCompile(s as never, null as never); return s.vertexShader; };
describe('erba', () => {
  it('se due tappeti scrivono numeri diversi nel programma, hanno anche chiavi diverse: altrimenti la scheda video ne usa uno solo per tutti e due', () => {
    for (const q of ['media', 'alta', 'ultra'] as const) { const t = creaErba(q, carta(), new THREE.Texture(), 512), mm = t.map((e) => e.rete.material as THREE.Material); expect(new Set(mm.map((m) => m.customProgramCacheKey())).size).toBe(new Set(mm.map(testo)).size); }
    expect(creaErba('bassa', carta(), new THREE.Texture(), 512)).toHaveLength(0);
  });
  it('attorno ai tronchi che stanno nel prato l\'erba c\'è, e sotto il tronco c\'è ombra', () => {
    let visti = 0; for (const t of A.alberi) { if (visti >= 12) break; const tx = Math.floor(t.x / 64), tz = Math.floor(t.z / 64), i = (t.x - tx * 64) * 2, j = (t.z - tz * 64) * 2; if (i < 8 || j < 8 || i > 120 || j > 120 || pesiSuolo(t.x, t.z)[0] < 0.8 || pesiSuolo(t.x + 1.4 * t.s, t.z)[0] < 0.8) continue; visti++;
      const s = suolo(tx, tz, 128, 8), a = (Math.floor(j) * 128 + Math.floor(i)) * 4, b = (Math.floor(j) * 128 + Math.floor(i + 2.8 * t.s)) * 4; expect(s.pesi[b]).toBeGreaterThan(150); expect(s.pesi[a + 2]).toBeLessThan(s.pesi[b + 2]); }
    expect(visti).toBeGreaterThan(3);
  }, 600_000); // la prima volta si prepara tutta la mappa: su una macchina carica ci vogliono parecchi secondi
});
