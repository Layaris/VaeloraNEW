import { describe, expect, it } from 'vitest';
import { crepuscoloDi, GIORNO_MS, notteDi, oraDi, parteDi, tempoDi, TEMPI, TURNO_MS } from './ora.ts';

describe('ora e tempo della valle', () => {
  it('un giorno dura 96 minuti: 6 di alba, 60 di luce, 12 di tramonto, 18 di notte', () => {
    expect(GIORNO_MS).toBe(96 * 60_000); const n: Record<string, number> = {};
    for (let m = 0; m < 96; m++) { const p = parteDi(oraDi((m + 0.5) * 60_000)); n[p] = (n[p] ?? 0) + 1; }
    expect(n).toEqual({ alba: 6, luce: 60, tramonto: 12, notte: 18 });
  });
  it('a mezzogiorno è giorno pieno, a mezzanotte è notte piena, e in mezzo non ci sono salti', () => {
    expect(notteDi(12)).toBe(0); expect(crepuscoloDi(12)).toBe(0); expect(notteDi(0)).toBe(1); expect(notteDi(23)).toBe(1);
    let a = notteDi(oraDi(0)), c = crepuscoloDi(oraDi(0)); for (let ms = 1000; ms < GIORNO_MS * 2; ms += 1000) { const o = oraDi(ms), n = notteDi(o), k = crepuscoloDi(o); expect(Math.abs(n - a)).toBeLessThan(0.02); expect(Math.abs(k - c)).toBeLessThan(0.02); a = n; c = k; }
  });
  it('il tempo è lo stesso per chi guarda lo stesso orologio, cambia piano e il sereno è la norma', () => {
    const t0 = 1_790_000_000_000; expect(tempoDi(t0)).toEqual(tempoDi(t0)); const n: Record<string, number> = {}; for (let k = 0; k < 4000; k++) { const t = tempoDi(t0 + k * TURNO_MS).tempo; n[t] = (n[t] ?? 0) + 1; }
    for (const t of TEMPI) expect(n[t]).toBeGreaterThan(100); expect(n.sereno / 4000).toBeGreaterThan(0.5); expect(n.temporale / 4000).toBeLessThan(0.08);
    let p = tempoDi(t0).cielo; for (let s = 1; s < 4 * 3600; s++) { const c = tempoDi(t0 + s * 1000).cielo; for (const k of ['coperto', 'pioggia', 'nebbia', 'temporale'] as const) expect(Math.abs(c[k] - p[k])).toBeLessThan(0.05); p = c; }
  });
});
