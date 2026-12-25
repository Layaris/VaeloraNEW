import { describe, expect, it } from 'vitest';
import { Voci } from './voci.ts';

describe('mosse preparate alla prima richiesta', () => {
  it('costruisce subito solo ciò che serve o che muove qualcosa di nuovo, il resto una volta sola quando lo si chiede', () => {
    const fatte: string[] = [], v = new Voci<string>(), metti = (n: string, t: string[], s = false) => v.affida(n, t, s, () => { fatte.push(n); return n; });
    metti('fermo', ['a', 'b'], true); metti('taglio', ['a']); metti('caduta', ['a', 'c']); metti('corre', ['b'], true); metti('schiva', ['c']);
    expect(fatte).toEqual(['fermo', 'caduta', 'corre']); expect(v.has('taglio')).toBe(true); expect(v.has('boh')).toBe(false); expect([...v.values()]).toEqual(['fermo', 'caduta', 'corre']);
    expect(v.get('taglio')).toBe('taglio'); expect(v.get('taglio')).toBe('taglio'); expect(v.get('boh')).toBeUndefined(); expect(fatte).toEqual(['fermo', 'caduta', 'corre', 'taglio']);
  });
});
