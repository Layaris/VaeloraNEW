// La prima mappa vera e le richieste: ogni caccia fino al livello 26 chiede solo mostri che nella valle ci sono davvero, e ogni mostro approvato ha il suo branco.
import { expect, test } from 'vitest';
import { DATI, MOSTRI } from '@vaelora/shared';
import { caricaMappa } from '@vaelora/mappe';

const qui = new Set(caricaMappa('valle_lumeria').branchi.map((b) => b.mostro));
test('le cacce fino al 26 chiedono solo mostri che hanno un branco nella valle', () => {
  expect(DATI.cacce.cacce.filter((c) => c.livello <= 26).flatMap((c) => c.bersagli.filter((b) => !qui.has(b.mostro)).map((b) => `${c.livello}: ${b.mostro}`))).toEqual([]);
});
test('nessun mostro con un branco è segnato da posare, e quello che manca è solo il piccolo della Scrofa', () => {
  expect([...MOSTRI.values()].filter((m) => m.daPosare && qui.has(m.id))).toEqual([]);
  expect([...MOSTRI.values()].filter((m) => ['valle', 'cedrombra', 'tumuli', 'braci'].includes(m.zona) && !qui.has(m.id)).map((m) => m.id)).toEqual(['cinghialetto']);
});
