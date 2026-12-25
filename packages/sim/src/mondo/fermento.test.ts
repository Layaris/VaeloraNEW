import { afterEach, expect, test } from 'vitest';
import { DATI, MOSTRI } from '@vaelora/shared';
import { banco } from './banco.ts';

const F = DATI.regole.farming.zoneInFermento, a = F.a as string[]; const prima = [...a]; afterEach(() => { a.splice(0, a.length, ...prima); });
const branchi = ['lupo_grigio', 'cinghiale', 'orso_bruno', 'lupo_nero', 'volpe_rossa', 'ossuto_errante'].map((mostro, i) => ({ mostro, x: i * 60 - 150, z: 80, raggio: 8, quanti: 4 }));
const calde = (b: ReturnType<typeof banco>, cosa: 'esperienza' | 'aurei' = 'esperienza') => [...new Set([...b.m.entita.values()].filter((e) => e.m && b.m.s.mondo.fermento(e, cosa) > 1).map((e) => e.m!.dato))].sort();

test('finché i dati non dicono a che cosa va il 15% le zone in fermento sono spente', () => {
  a.length = 0; const b = banco({ branchi }), e = b.giocatore(0, 0, 9); b.avanza(3); expect(calde(b)).toEqual([]); expect(calde(b, 'aurei')).toEqual([]); expect(b.tipo('annuncio')).toEqual([]); void e;
});

test('accese: due branchi per mappa, ogni due ore cambiano, chi entra lo sa, e il mostro vale il 15% in più solo di quella cosa', () => {
  a.splice(0, a.length, 'esperienza'); const b = banco({ branchi }), e = b.giocatore(0, 0, 9); b.avanza(3); const prime = calde(b); expect(prime).toHaveLength(F.perMappa); expect(calde(b, 'aurei')).toEqual([]);
  expect(b.tipo('annuncio').filter((x) => x.chiave === 'fermento').map((x) => x.valori!.mostro).sort()).toEqual(prime.map((k) => MOSTRI.get(k)!.nome).sort());
  const dentro = [...b.m.entita.values()].find((x) => x.m?.dato === prime[0])!; expect(b.m.s.mondo.fermento(dentro, 'esperienza')).toBeCloseTo(1.15); expect(b.m.s.mondo.fermento(b.m.s.mostri.crea(prime[0]!, 0, 0), 'esperienza')).toBe(1);   // uno evocato altrove non conta
  b.eventi.length = 0; b.m.annuncia('entrato', { chi: e }); expect(b.tipo('annuncio')).toHaveLength(2);
  const vero = b.m.adesso, dopo = F.ogniOre * 3600; b.m.adesso = () => vero() + dopo; b.avanza(3); const seconde = calde(b); expect(seconde).toHaveLength(2); expect(seconde.some((k) => prime.includes(k))).toBe(false);
});
