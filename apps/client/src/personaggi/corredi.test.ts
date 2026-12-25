// La Sciamana: ventaglio in una mano, campana a due mani, con le movenze prese in prestito finché non ha le sue.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { corredoDi, corredoPer, monta } from './corredi.ts';

describe('le armi dei due maghi', () => {
  it('ventaglio e campana hanno un corredo loro, l\'Eclissario tiene la sua spada', () => {
    expect(corredoDi('ventaglio_10')).toBe('ventaglio'); expect(corredoDi('campana_10')).toBe('campana');
    expect(corredoPer('ventaglio', undefined)).toBe('ventaglio'); expect(corredoPer('ventaglio', 'campana_10')).toBe('campana'); expect(corredoPer('spada_ninja', 'spada_10')).toBe('spada_ninja');
  });
  it('la campana si regge con due mani, il ventaglio con una', () => {
    const f = () => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial()); m.name = 'arma'; g.add(m); return g; };
    expect(monta(f(), [], {}, 'campana').elsa).toBeGreaterThan(0.1); const v = monta(f(), [], {}, 'ventaglio'); expect(v.elsa).toBeUndefined(); expect(v.coppia).toBeUndefined(); expect(v.nome).toBe('ventaglio');
  });
});
