import { expect, it } from 'vitest';
import { resta } from './dirada.ts';
const eroe = { x: 0, y: -0.3, z: -6.4 };
it('un mostro fra la camera e chi gioca si dirada, e solo lì', () => {
  expect(resta({ x: 0, y: -0.2, z: -3.2 }, eroe)).toBeLessThan(0.2); expect(resta({ x: 1.6, y: -0.2, z: -3.2 }, eroe)).toBe(1); expect(resta({ x: 0, y: -0.3, z: -7.5 }, eroe)).toBe(1);
  const mischia = resta({ x: 0, y: -0.3, z: -5 }, eroe); expect(mischia).toBeGreaterThan(0.55); expect(mischia).toBeLessThan(0.9); expect(resta({ x: 0, y: 0, z: -3 }, null)).toBe(1);
});
it('addosso alla camera sparisce, senza scatti', () => {
  expect(resta({ x: 0.3, y: 0, z: -0.5 }, eroe)).toBe(0); let prima = resta({ x: -4, y: -0.2, z: -3.2 }, eroe); for (let x = -4; x < 4; x += 0.02) { const k = resta({ x, y: -0.2, z: -3.2 }, eroe); expect(Math.abs(k - prima)).toBeLessThan(0.07); prima = k; }
});
