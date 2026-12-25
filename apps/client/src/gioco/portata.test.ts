import { expect, it } from 'vitest';
import { daLontano, portataArma } from './portata.ts';
it('l\'arco arriva lontano, le altre armi e le mani nude no', () => { expect(portataArma('arco_20')).toBe(14); expect(daLontano(portataArma('arco'))).toBe(true); for (const a of ['spada_10', 'spadone_5', 'pugnali_30', 'mano', undefined, 'arcobaleno_3']) expect(daLontano(portataArma(a))).toBe(false); });
