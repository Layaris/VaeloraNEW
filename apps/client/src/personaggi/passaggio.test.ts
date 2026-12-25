import * as THREE from 'three';
import { expect, test } from 'vitest';
import { Passaggio } from './passaggio.ts';

function finto() {
  const radice = new THREE.Group(), corpo = new THREE.Mesh(new THREE.BoxGeometry()), ferro = new THREE.Group(), lama = new THREE.Mesh(new THREE.BoxGeometry()), base = new THREE.Object3D(), punta = new THREE.Object3D(); punta.position.y = 1; ferro.add(lama, base, punta); radice.add(corpo, ferro);
  const p = new Passaggio({ radice, maglie: () => [corpo], ferri: () => [{ o: ferro, base, punta }], mostra: (si) => (ferro.visible = si), regno: () => 'solenne' }), pelli = () => { let n = 0; radice.traverse((o) => { if (o.name === 'passaggio') n++; }); return n; };
  return { p, ferro, lama, pelli, passa: (t: number) => { for (let i = 0; i < Math.round(t * 60); i++) p.aggiorna(1 / 60); } };
}
test('l’armatura cambia una volta sola, sotto la luce, e alla fine non resta niente', () => {
  const s = finto(); let n = 0; s.p.armatura(() => n++); s.passa(0.2); expect(n).toBe(0); expect(s.pelli()).toBe(2); s.passa(0.2); expect(n).toBe(1); expect(s.pelli()).toBe(2); s.passa(0.8); expect(n).toBe(1); expect(s.pelli()).toBe(0);
});
test('l’arma si ritira, cambia e ricresce; durante lo scambio il ferro vero non si vede', () => {
  const s = finto(); let n = 0; s.p.arma(true, true, () => n++); s.passa(0.05); expect(s.lama.visible).toBe(true); s.passa(0.15); expect(s.lama.visible).toBe(false); expect(n).toBe(0); s.passa(0.15); expect(n).toBe(1); s.passa(0.3); expect(s.lama.visible).toBe(true); s.passa(0.4); expect(s.pelli()).toBe(0);
});
test('togliere l’arma lascia la mano vuota, rimetterla la fa crescere dalla mano', () => {
  const s = finto(); s.p.arma(true, false, () => {}); s.passa(1); expect(s.ferro.visible).toBe(false); expect(s.pelli()).toBe(0); s.p.arma(false, true, () => {}); s.passa(0.1); expect(s.pelli()).toBe(1); s.passa(1); expect(s.ferro.visible).toBe(true); expect(s.pelli()).toBe(0);
});
test('un cambio che ne interrompe un altro non perde nessuno scambio', () => { const s = finto(), l: string[] = []; s.p.armatura(() => l.push('a')); s.passa(0.1); s.p.armatura(() => l.push('b')); s.passa(2); s.p.arma(true, true, () => l.push('c')); s.passa(0.1); s.p.arma(true, true, () => l.push('d')); s.passa(2); expect(l.join('')).toBe('abcd'); expect(s.pelli()).toBe(0); });
