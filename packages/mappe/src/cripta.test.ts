import { describe, expect, it } from 'vitest';
import { altezzaCripta, BRACIERI_CRIPTA, CENTRO_CUSTODE, mappaCripta, PORTE_CRIPTA, soffittoCripta, TRONO } from './cripta.ts';

const PASSO = 0.25, EROE = 0.4;
/** tutti i punti dove si arriva a piedi partendo dall'ingresso */
function raggiunti(chiuse: string[] = []) {
  const m = mappaCripta(chiuse), v = m.ostacoli, N = 480, visto = new Uint8Array(N * N), cella = (x: number, z: number) => Math.round(x / PASSO + N / 2) + Math.round(z / PASSO + N / 2) * N, coda: [number, number][] = [[m.nascita!.x, m.nascita!.z]];
  const urta = (x: number, z: number) => v.some((o) => o.f === 'cerchio' ? Math.hypot(x - o.x, z - o.z) < o.r + EROE : Math.abs(x - o.x) < o.mx + EROE && Math.abs(z - o.z) < o.mz + EROE);
  while (coda.length) { const [x, z] = coda.pop()!, k = cella(x, z); if (visto[k] || Math.abs(x) > 58 || Math.abs(z) > 58 || urta(x, z)) continue; visto[k] = 1; coda.push([x + PASSO, z], [x - PASSO, z], [x, z + PASSO], [x, z - PASSO]); }
  return { ha: (x: number, z: number) => visto[cella(x, z)] === 1, quanti: visto.reduce((a, b) => a + b, 0) * PASSO * PASSO, visto, N };
}
describe('la Cripta da dentro', () => {
  it('a porte aperte si arriva dal fondo della scala fino al trono, e da nessuna parte si esce dai muri', () => {
    const r = raggiunti(); expect(r.ha(0, 26)).toBe(true); expect(r.ha(CENTRO_CUSTODE.x, CENTRO_CUSTODE.z)).toBe(true); expect(r.ha(TRONO.x, -46)).toBe(true); expect(r.quanti).toBeGreaterThan(900); expect(r.quanti).toBeLessThan(1950);
    for (let j = 0; j < r.N; j++) for (let i = 0; i < r.N; i++) if (r.visto[i + j * r.N]) { const x = (i - r.N / 2) * PASSO, z = (j - r.N / 2) * PASSO; expect(z < 48.7 ? soffittoCripta(x, z) - altezzaCripta(x, z) : 3, `${x} ${z}`).toBeGreaterThan(2.2); }
  });
  it('ogni sigillo chiude davvero la strada', () => {
    expect(PORTE_CRIPTA).toHaveLength(2); const a = raggiunti(['sigillo_ossari']), b = raggiunti(['sigillo_custode']);
    expect(a.ha(0, 14)).toBe(true); expect(a.ha(0, 9)).toBe(false); expect(b.ha(0, -12)).toBe(true); expect(b.ha(0, -17)).toBe(false);
  });
  it('i mostri nascono dove si può stare e i gradini si salgono a piedi', () => {
    const r = raggiunti(); for (const b of mappaCripta().branchi) expect(r.ha(b.x, b.z), b.mostro).toBe(true);
    for (let z = -52; z < 48; z += 0.1) expect(Math.abs(altezzaCripta(0, z + 0.1) - altezzaCripta(0, z)) / 0.1).toBeLessThan(1); expect(BRACIERI_CRIPTA.length).toBe(16);
  });
});
