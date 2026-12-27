import { expect, test } from 'vitest';
import { caricaMappa } from '@vaelora/mappe';
import { haEmblema } from './ritratti-persone.ts';

test('ogni persona della Valle ha il suo emblema: nessuna parla con la faccia del Capitano', () => {
  expect(caricaMappa('valle_lumeria').png.map((p) => p.id).filter((id) => !haEmblema(id))).toEqual([]);
}, 30000);
