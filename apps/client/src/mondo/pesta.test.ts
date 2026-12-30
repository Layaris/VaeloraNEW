import { expect, it } from 'vitest'; import { calpesta, POSTI, uPesta } from './pesta.ts';
const a = (id: number, x: number, tipo = 'mostro') => ({ scheda: { id, tipo }, x, z: 0 }), quanti = () => uPesta.value.filter((v) => v.w > 0);
it('l\'erba si piega sotto mostri e bottino vicini, non sotto le persone, e si rialza quando se ne vanno', () => {
  const tanti = [...Array(12)].map((_, i) => a(i + 1, i)); for (let i = 0; i < 30; i++) calpesta(1 / 60, [...tanti, a(99, 0.5, 'png'), a(98, 60)], 0, 0);
  expect(quanti()).toHaveLength(POSTI); expect(Math.max(...quanti().map((v) => v.x))).toBe(POSTI - 1); expect(quanti().every((v) => v.w === 1)).toBe(true);
  for (let i = 0; i < 180; i++) calpesta(1 / 60, [a(50, 2, 'bottino')], 0, 0); expect(quanti()).toHaveLength(1); expect(quanti()[0].z).toBeLessThan(1);
  for (let i = 0; i < 180; i++) calpesta(1 / 60, [], 0, 0); expect(quanti()).toHaveLength(0);
});
