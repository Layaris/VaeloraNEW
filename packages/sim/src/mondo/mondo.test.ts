import { describe, expect, it } from 'vitest';
import { caricaMappa } from '@vaelora/mappe';
import { TIPI_MOSTRO } from '@vaelora/shared';
import { banco } from './banco.ts';
import { sicura } from '../mostri/comune.ts';
import { mente } from '../mostri/index.ts';

describe('mondo vivo', () => {
  it('la Valle di Lumeria nasce con tutti i suoi branchi, fuori dalla zona sicura, e cadono le pietre', () => {
    const mappa = caricaMappa('valle_lumeria'), b = banco(mappa), quanti = mappa.branchi.reduce((s, x) => s + x.quanti, 0);
    expect(b.mostri().length).toBe(quanti); for (const e of b.mostri()) expect(sicura(b.m, e.x, e.z)).toBe(false);
    b.avanza(110); expect([...b.m.entita.values()].some((e) => e.tipo === 'pietra')).toBe(true);
  });
  it('con più gente la ricomparsa è più veloce, mai oltre il doppio', () => {
    const attesa = (gente: number) => {
      const b = banco({ branchi: [{ mostro: 'volpe_rossa', x: 0, z: 0, raggio: 3, quanti: 1 }] }), l = Array.from({ length: gente }, (_, i) => b.giocatore(10 + i, 0, 2, 'P' + i));
      b.m.s.combattimento.infliggi(l[0]!, b.mostri()[0]!, { coeff: 0, tipo: 'normale', fisso: 999 }); b.avanza(3.6); let t = 0; while (!b.mostri().length && t < 60) { b.avanza(0.5); t += 0.5; } return t;
    };
    const solo = attesa(1), folla = attesa(20); expect(solo).toBeGreaterThan(TIPI_MOSTRO.normale!.ricomparsa - 1.5); expect(folla).toBeLessThan(solo * 0.6); expect(folla).toBeGreaterThanOrEqual(solo / 2 - 0.5);
  });
  it('200 mostri svegli contro 8 giocatori: un passo costa pochi millisecondi', () => {
    const b = banco({ branchi: Array.from({ length: 25 }, (_, i) => ({ mostro: ['lupo_grigio', 'volpe_famelica', 'cinghiale', 'orso_bruno', 'arciere_osso'][i % 5]!, x: (i % 5) * 14 - 28, z: Math.floor(i / 5) * 14 - 28, raggio: 6, quanti: 8 })) });
    const l = Array.from({ length: 8 }, (_, i) => b.giocatore((i % 4) * 16 - 24, Math.floor(i / 4) * 16 - 8, 10, 'P' + i));
    b.avanza(3); for (const e of b.mostri()) b.m.s.combattimento.infliggi(l[e.id % 8]!, e, { coeff: 0, tipo: 'normale', fisso: 1 }); b.avanza(2);
    const n = 400, t0 = process.hrtime.bigint(); b.avanza(n * 0.05, () => l.forEach((g, i) => { g.x += Math.sin(b.m.ora + i) * 0.2; b.sim.ritira(g.id); })); const ms = Number(process.hrtime.bigint() - t0) / 1e6 / n;
    const svegli = b.mostri().filter((e) => mente(e).stato !== 'dorme').length, lotta = b.mostri().filter((e) => mente(e).stato === 'insegue').length;
    console.log(`passo medio ${ms.toFixed(2)} ms, mostri svegli ${svegli}, in lotta ${lotta}`);
    expect(svegli).toBeGreaterThan(190); expect(ms).toBeLessThan(25);
  });
});
