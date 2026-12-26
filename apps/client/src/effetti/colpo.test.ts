import { expect, it } from 'vitest';
import { coloreColpo } from './abilita.ts';
import { TINTE_SCIAMANA } from './sciamana.ts';

it('la campana suona e non brucia: sul nemico luce, non fiamme; il ventaglio resta di fuoco', () => { expect(coloreColpo('sciamana', 'campana_20_cripta')).toBe(TINTE_SCIAMANA.oroChiaro); expect(coloreColpo('sciamana', 'ventaglio_10')).not.toBe(TINTE_SCIAMANA.oroChiaro); expect(coloreColpo('ninja', 'pugnali_10')).not.toBe(TINTE_SCIAMANA.oroChiaro); });
