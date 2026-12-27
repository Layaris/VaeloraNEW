import { expect, it } from 'vitest';
import { daLontano, portataArma } from './portata.ts';
it('la Via della Luce arriva a undici metri anche con la spada; le altre Vie no', () => { expect(portataArma('spada_10', 'via_eclissi')).toBe(11); expect(portataArma('spada_10', 'via_lama_oscura')).toBe(portataArma('spada_10')); expect(portataArma('arco_20', 'via_arco')).toBe(14); });
it('l\'arco arriva lontano, le altre armi e le mani nude no', () => { expect(portataArma('arco_20')).toBe(14); expect(daLontano(portataArma('arco'))).toBe(true); for (const a of ['spada_10', 'spadone_5', 'pugnali_30', 'mano', undefined, 'arcobaleno_3']) expect(daLontano(portataArma(a))).toBe(false); });
