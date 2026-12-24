import { DATI, gradoFama } from '@vaelora/shared';
import { expect, test } from 'vitest';
import type { Regno } from '@vaelora/protocol';
import type { Entita } from '../nucleo.ts';
import { banco, eroe, type Banco } from './banco.ts';

const due = (opz: { regno?: Regno; lv?: number; neutrale?: boolean; sicure?: any[] } = {}) => {
  const b = banco({ neutrale: opz.neutrale ?? true, sicure: opz.sicure ?? [] }), a = eroe(b, { livello: opz.lv ?? 30, nome: 'Uno' }), c = eroe(b, { livello: opz.lv ?? 30, regno: opz.regno ?? 'solenne', nome: 'Due', x: 0, z: 2 }), n = b.sim.mondo.s.combattimento.nemici;
  return { b, a, c, puo: () => [n(a, c), n(c, a)], modo: (e: Entita, modo: 'pace' | 'regno' | 'libera') => { b.eventi(e); b.sim.comando(e.id, { t: 'modo', modo }); return b.eventi(e).find((x) => x.t === 'esito') as any; } };
};
const batti = (b: Banco, da: Entita, a: Entita) => { a.vita = 1; b.sim.mondo.s.combattimento.infliggi(da, a, { coeff: 5, tipo: 'normale' }); expect(a.morto).toBe(true); };
const alza = (b: Banco, e: Entita) => { b.sim.comando(e.id, { t: 'rialzati', dove: 'villaggio' }); e.g!.invulnerabileFinoA = 0; };

test('i nove titoli della Fama', () => {
  expect([-20000, -15000, -10000, -5000, -1000, -999, 0, 999, 1000, 5000, 10000, 15000, 20000].map(gradoFama).map((v) => v + 0)).toEqual([-4, -4, -3, -2, -1, 0, 0, 0, 1, 2, 3, 4, 4]);
});
test('tre modalità: pace nessuno, regno solo gli altri, libera tutti tranne il gruppo', () => {
  let d = due(); expect(d.puo()).toEqual([false, false]); expect(d.modo(d.a, 'libera').ok).toBe(true); expect(d.puo()).toEqual([true, false]);
  d.b.sim.comando(d.a.id, { t: 'gruppo', azione: 'invita', chi: d.c.id }); d.b.sim.comando(d.c.id, { t: 'gruppo', azione: 'accetta' }); expect(d.b.sim.mondo.s.gruppo.stesso(d.a, d.c)).toBe(true); expect(d.puo()).toEqual([false, false]);
  d = due({ regno: 'umbrar' }); expect(d.puo()).toEqual([true, true]); d.modo(d.a, 'pace'); expect(d.puo()).toEqual([false, true]);
});
test('libera: non sotto il suo livello, non nelle mappe di un regno, mai nella zona sicura', () => {
  let d = due({ neutrale: false }); expect(d.modo(d.a, 'libera')).toMatchObject({ ok: false, motivo: 'solo_neutrali' }); expect(d.puo()[0]).toBe(false);
  d = due({ lv: DATI.regole.pvp.libera.livelloMinimo - 1 }); expect(d.modo(d.a, 'libera')).toMatchObject({ ok: false, motivo: 'livello' });
  d = due({ sicure: [{ x: 0, z: 2, raggio: 1 }] }); d.modo(d.a, 'libera'); expect(d.puo()).toEqual([false, false]);
  d = due({ neutrale: false }); d.a.g!.stato.modo = 'libera'; expect(d.puo()[0]).toBe(false);   // chi la aveva accesa altrove non la porta qui
});
test('uccidere un compagno di regno che non si difende costa Fama; se si difende no; insistere costa sempre', () => {
  let d = due(); d.modo(d.a, 'libera'); batti(d.b, d.a, d.c); expect(d.a.g!.stato.fama).toBe(-2000); expect(d.a.fama).toBe(-1); expect(d.c.g!.stato.fama ?? 0).toBe(0);
  d = due(); d.modo(d.a, 'libera'); d.modo(d.c, 'libera'); d.b.sim.mondo.s.combattimento.infliggi(d.c, d.a, { coeff: 0.1, tipo: 'normale' }); batti(d.b, d.a, d.c); expect(d.a.g!.stato.fama ?? 0).toBe(0);
  d = due({ regno: 'umbrar' }); for (let i = 0; i < 4; i++) { batti(d.b, d.a, d.c); expect(d.a.g!.stato.fama ?? 0).toBe(i < 3 ? 0 : -200); d.b.passi(6); alza(d.b, d.c); }
});
test('la Fama cresce solo giocando, si ferma ai limiti e il titolo arriva agli altri', () => {
  const d = due(); for (let i = 0; i < 4; i++) { d.b.sim.comando(d.a.id, { t: 'bersaglio', id: null }); d.b.passi(91); } expect(d.a.g!.stato.fama).toBe(2); expect(d.c.g!.stato.fama ?? 0).toBeLessThanOrEqual(1);
  d.a.g!.stato.fama = -19000; d.modo(d.a, 'libera'); d.b.eventi(d.c); batti(d.b, d.a, d.c); expect(d.a.g!.stato.fama).toBe(-20000); d.b.passi(0.2);
  expect(d.b.eventi(d.c).filter((e) => e.t === 'appare').at(-1)).toMatchObject({ e: { id: d.a.id, fama: -4, libera: true } });
});
