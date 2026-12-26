import { describe, expect, it } from 'vitest';
import { altezzaCripta, criptaChiusa, FORZIERE, ostacoliCripta, chiuse, SALE, salaDi, USCITA } from './cripta.ts';

/** metri tra un punto e l'ostacolo più vicino */
const libero = (x: number, z: number, v = ostacoliCripta(chiuse(0))) => Math.min(...v.map((o) => (o.f === 'cerchio' ? Math.hypot(x - o.x, z - o.z) - o.r : Math.hypot(Math.max(0, Math.abs(x - o.x) - o.mx), Math.max(0, Math.abs(z - o.z) - o.mz)))));
describe('i posti della Cripta per le regole', () => {
  it('ogni gruppo nasce tutto intero nel pavimento libero, e i gruppi non si toccano', () => {
    for (const g of SALE[0].gruppi) for (let a = 0; a < 48; a++) for (const r of [0, 0.5, 2.3]) expect(libero(g.x + Math.sin(a * 0.131) * r, g.z + Math.cos(a * 0.131) * r), `${g.x} ${g.z} ${a}`).toBeGreaterThan(0.42);
    const G = SALE[0].gruppi; for (let i = 0; i < 3; i++) for (let j = 0; j < i; j++) expect(Math.hypot(G[i]!.x - G[j]!.x, G[i]!.z - G[j]!.z)).toBeGreaterThan(12);
  });
  it('chi comincia una sala ci sta in quattro, dalla parte giusta del sigillo e lontano dai mostri', () => {
    SALE.forEach((s, i) => { for (const x of [-1.65, -0.55, 0.55, 1.65]) { expect(libero(x, s.inizio.z), s.id).toBeGreaterThan(0.4); expect(salaDi(s.inizio.z)).toBe(i); } });
    expect(SALE[0].inizio.z - SALE[0].gruppi[0].z - 2.3).toBeGreaterThan(12); expect(SALE[1].inizio.z - SALE[1].capo.z).toBeGreaterThan(12.5); expect(SALE[2].inizio.z - SALE[2].capo.z).toBeGreaterThan(12.5);
  });
  it('capi, forziere e uscita stanno su pavimento libero; la mappa di chi gioca comincia con i due sigilli chiusi', () => {
    for (const p of [SALE[1].capo, SALE[2].capo]) expect(libero(p.x, p.z)).toBeGreaterThan(2.5); expect(libero(FORZIERE.x, FORZIERE.z)).toBeGreaterThan(1.5); expect(altezzaCripta(FORZIERE.x, FORZIERE.z)).toBeGreaterThan(1); expect(libero(USCITA.x, USCITA.z)).toBeGreaterThan(0.4); expect(Math.hypot(USCITA.x - SALE[0].inizio.x, USCITA.z - SALE[0].inizio.z)).toBeGreaterThan(USCITA.raggio);
    const m = criptaChiusa(); expect(m.ostacoli.length).toBe(ostacoliCripta().length + 2); expect(m.branchi).toEqual([]); expect(m.zone![0]!.livelli).toEqual([18, 26]);
  });
});
