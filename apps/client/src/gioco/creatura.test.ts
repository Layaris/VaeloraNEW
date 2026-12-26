import { expect, it } from 'vitest';
import * as THREE from 'three';
import { dueTempi, lucente, mossaDi, ritmo } from './creatura.ts';

it('ogni specie usa le sue animazioni: gli arcieri tirano, chi non dice niente morde', () => {
  expect(mossaDi('attacca1', undefined, 0)).toBe('attacca1'); expect(mossaDi('attacca2', ['tiro'], 3)).toBe('tiro'); expect(mossaDi('attacca1', ['tiro'], 0)).toBe('tiro');
  expect(mossaDi('attacca2', ['attacca1', 'balzo'], 0)).toBe('balzo'); expect([0, 1, 2].map((n) => mossaDi('attacca1', ['attacca1', 'attacca2', 'attacca3', 'parata'], n))).toEqual(['attacca1', 'attacca3', 'attacca1']);
  expect(mossaDi('caduto', ['tiro'], 0)).toBe('caduto'); expect(mossaDi('attacca2', ['parata'], 0)).toBe('attacca2');
});

it('il colpo non accende i bagliori: sono luce pura, senza emissione, e farlo fermava il disegno del gioco', () => {
  const brace = new THREE.MeshBasicMaterial({ name: 'bagliore' }) as unknown as THREE.MeshStandardMaterial, pelo = new THREE.MeshStandardMaterial({ name: 'pelo' });
  expect(lucente(brace)).toBe(brace); expect(brace.emissive).toBeUndefined(); expect(lucente(pelo)).not.toBe(pelo); expect(lucente(lucente(pelo))).toBe(lucente(pelo));
});

it('il morso si chiude nell\'istante del danno, e la mossa dura quanto dice la simulazione', () => {
  const [a, b] = dueTempi(1.05, 0.53, 1.2, 0.4)!; expect(0.4 * a).toBeCloseTo(0.53); expect(0.53 + (1.2 - 0.4) * b).toBeCloseTo(1.05);
  expect(dueTempi(1.05, undefined, 1.2, 0.4)).toBeUndefined(); expect(dueTempi(1.05, 0.53, 1.2, undefined)).toBeUndefined(); expect(dueTempi(1.05, 0.9, 1.2, 0.1), 'nove volte più svelta: no').toBeUndefined();
});

it('le zampe vanno alla velocità vera, senza sembrare un film accelerato', () => { expect(ritmo(1.25, 1.25)).toBe(1); expect(ritmo(1, 1.25)).toBeCloseTo(0.8); expect(ritmo(9, 1.25)).toBe(1.6); });
