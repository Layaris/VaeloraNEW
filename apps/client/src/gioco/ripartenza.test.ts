import { describe, expect, it } from 'vitest';
import { ripartenza } from './continuo.ts';
describe('righe rade nella folla', () => {
  it('chi era fermo e riparte non scivola prima del tempo', () => expect(ripartenza({ t: 10, x: 0, z: 0 }, { x: 0.6, z: 0 }, 15)).toBeCloseTo(14.9));
  it('chi correva lontano si muove per tutto il buco, senza scatti', () => {
    for (const buco of [0.2, 0.4]) { const da = ripartenza({ t: 10, x: 0, z: 0 }, { x: 0, z: 6.2 * buco }, 10 + buco), v = (6.2 * buco) / (10 + buco - da); expect(v).toBeGreaterThan(6); expect(v).toBeLessThan(7.01); }
  });
  it('uno spostamento di colpo resta breve e non torna indietro nel tempo', () => expect(ripartenza({ t: 10, x: 0, z: 0 }, { x: 90, z: 0 }, 10.3)).toBe(10));
});
