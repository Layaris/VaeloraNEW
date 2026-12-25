import { expect, it } from 'vitest';
import * as THREE from 'three';
import type { SchedaEntita } from '@vaelora/protocol';
import { Cose, modelloDi, salto } from './cose.ts';

const scheda = (id: number, tipo: 'png' | 'bottino', modello: string, x = 0, z = 0) => ({ id, tipo, modello, nome: '', livello: 1, x, z, dir: 0, vita: 1, vitaMax: 1 }) as SchedaEntita;
it('il modello di una cosa è il suo, o quello della famiglia', () => { const e = ['vena', 'vena_ferro_nero', 'falo']; expect(modelloDi('vena_rame', e)).toBe('vena'); expect(modelloDi('vena_ferro_nero', e)).toBe('vena_ferro_nero'); expect(modelloDi('gallina_nera', e)).toBeNull(); });
it('quello che cade parte dal corpo, fa un arco e si ferma al suo posto', () => {
  const scena = new THREE.Group(), c = new Cose(scena, () => 0), o = new THREE.Vector3(); c.aggiorna(1, o); c.nasce(scheda(1, 'bottino', 'spada_nuova', 3, 0), { x: 0, z: 0 }); const n = scena.children[0]; c.aggiorna(1.2, o); expect(n.position.x).toBeGreaterThan(0.5); expect(n.position.x).toBeLessThan(2.5); expect(n.position.y).toBeGreaterThan(0.5); c.aggiorna(2, o); expect(n.position.toArray()).toEqual([3, 0, 0]); expect([salto(0) > 0.5, salto(1)]).toEqual([true, 0]);
});
it('niente resta invisibile: una cosa senza modello ha il suo segno; una persona del Borgo no, ha già il corpo', () => {
  const scena = new THREE.Group(), c = new Cose(scena, () => 0); c.nasce(scheda(1, 'png', 'cosa_mai_vista'), null); c.nasce(scheda(2, 'png', 'fabbro'), null); c.nasce(scheda(3, 'png', 'acqua_riva_1'), null); expect(scena.children.length).toBe(2); expect(scena.children[0].children.length).toBe(2); c.via(1); c.svuota(); expect(scena.children.length).toBe(0);
});
