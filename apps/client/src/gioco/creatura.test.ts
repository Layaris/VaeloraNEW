import { expect, it } from 'vitest';
import * as THREE from 'three';
import { lucente, mossaDi } from './creatura.ts';

it('ogni specie usa le sue animazioni: gli arcieri tirano, chi non dice niente morde', () => {
  expect(mossaDi('attacca1', undefined, 0)).toBe('attacca1'); expect(mossaDi('attacca2', ['tiro'], 3)).toBe('tiro'); expect(mossaDi('attacca1', ['tiro'], 0)).toBe('tiro');
  expect(mossaDi('attacca2', ['attacca1', 'balzo'], 0)).toBe('balzo'); expect([0, 1, 2].map((n) => mossaDi('attacca1', ['attacca1', 'attacca2', 'attacca3', 'parata'], n))).toEqual(['attacca1', 'attacca3', 'attacca1']);
  expect(mossaDi('caduto', ['tiro'], 0)).toBe('caduto'); expect(mossaDi('attacca2', ['parata'], 0)).toBe('attacca2');
});

it('il colpo non accende i bagliori: sono luce pura, senza emissione, e farlo fermava il disegno del gioco', () => {
  const brace = new THREE.MeshBasicMaterial({ name: 'bagliore' }) as unknown as THREE.MeshStandardMaterial, pelo = new THREE.MeshStandardMaterial({ name: 'pelo' });
  expect(lucente(brace)).toBe(brace); expect(brace.emissive).toBeUndefined(); expect(lucente(pelo)).not.toBe(pelo); expect(lucente(lucente(pelo))).toBe(lucente(pelo));
});
