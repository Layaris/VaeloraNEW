import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { posaNuova, posaPronta, rendiPigro } from './pigro.ts';

function corpo(spie?: string[]) {
  const radice = new THREE.Group(), osso = new THREE.Bone(), mano = new THREE.Bone(); osso.name = 'osso'; mano.name = 'mano'; mano.position.y = 1; osso.add(mano); radice.add(osso);
  const scena = new THREE.Scene(); scena.matrixAutoUpdate = false; // come in motore.ts: una scena che si ricalcola da sola obbligherebbe tutti
  scena.add(radice); rendiPigro(radice, spie); let conti = 0; const vero = mano.updateMatrixWorld; mano.updateMatrixWorld = function (f) { conti++; vero.call(this, f); };
  return { radice, osso, mano, disegna: () => { conti = 0; scena.updateMatrixWorld(); return conti; }, dove: () => new THREE.Vector3().setFromMatrixPosition(mano.matrixWorld) };
}
describe('corpi che si ricalcolano solo se serve', () => {
  it('fermo non costa, spostato o con una posa nuova torna esatto', () => {
    const c = corpo(); expect(c.disegna()).toBe(1); expect(c.disegna()).toBe(0);
    c.radice.position.x = 3; expect(c.disegna()).toBe(1); expect(c.dove().x).toBeCloseTo(3); expect(c.disegna()).toBe(0);
    c.osso.rotation.z = Math.PI / 2; posaNuova(c.radice); expect(c.disegna()).toBe(1); expect(c.dove().x).toBeCloseTo(2); expect(c.dove().y).toBeCloseTo(0);
  });
  it('nascosto non costa e riappare con la posa giusta', () => {
    const c = corpo(); c.disegna(); c.radice.visible = false; c.radice.position.z = 5; posaNuova(c.radice); expect(c.disegna()).toBe(0); c.radice.visible = true; expect(c.disegna()).toBe(1); expect(c.dove().z).toBeCloseTo(5);
  });
  it('con le spie si accorge da solo che le ossa si sono mosse; già pronto non si rifà', () => {
    const c = corpo(['osso']); c.disegna(); expect(c.disegna()).toBe(0); c.osso.rotation.x = 0.4; expect(c.disegna()).toBe(1); expect(c.disegna()).toBe(0);
    const d = corpo(); d.disegna(); d.osso.rotation.x = 0.4; posaNuova(d.radice); d.radice.updateMatrixWorld(true); posaPronta(d.radice); expect(d.disegna()).toBe(0); expect(d.dove().z).toBeGreaterThan(0.3);
  });
});
