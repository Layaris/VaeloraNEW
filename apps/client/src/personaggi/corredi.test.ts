// La Sciamana: ventaglio in una mano, campana a due mani, la sinistra sempre libera per la magia; l'Eclissario con la sua spada.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { corredoDi, corredoPer, monta } from './corredi.ts';

describe('le armi dei due maghi', () => {
  it('ventaglio e campana hanno un corredo loro, l\'Eclissario tiene la sua spada', () => {
    expect(corredoDi('ventaglio_10')).toBe('ventaglio'); expect(corredoDi('campana_10')).toBe('campana');
    expect(corredoPer('ventaglio', undefined)).toBe('ventaglio'); expect(corredoPer('ventaglio', 'campana_10')).toBe('campana'); expect(corredoPer('spada_luna', 'spada_10')).toBe('spada_luna'); expect(corredoPer('pugnali', 'spada_10')).toBe('spada_ninja');
  });
  it('ventaglio, campana e spada dell\'Eclissario si reggono con la destra: la sinistra fa la magia', () => {
    const f = () => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial()); m.name = 'arma'; g.add(m); return g; };
    for (const n of ['campana', 'ventaglio', 'spada_luna'] as const) { const v = monta(f(), [], {}, n); expect(v.elsa).toBeUndefined(); expect(v.coppia).toBeUndefined(); expect(v.nome).toBe(n); }
  });
});
