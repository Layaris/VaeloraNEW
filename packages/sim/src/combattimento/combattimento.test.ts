import { expect, test } from 'vitest';
import type { Evento } from '@vaelora/protocol';
import { danno, DATI } from '@vaelora/shared';
import { banco, eroe, fantoccio, senzaCaso } from './banco.ts';

const mosse = (ev: Evento[], chi: number) => ev.filter((x): x is Extract<Evento, { t: 'mossa' }> => x.t === 'mossa' && x.chi === chi);
const colpi = (ev: Evento[]) => ev.filter((x): x is Extract<Evento, { t: 'colpo' }> => x.t === 'colpo');

test('sequenza base: tre colpi con i coefficienti dei dati e danno uguale alla formula', () => {
  const b = banco(), e = senzaCaso(eroe(b)), f = fantoccio(b, 0, 2, { vita: 1e6 }); b.eventi(e);
  for (let i = 0; i < 60; i++) { b.sim.comando(e.id, { t: 'attacca', n: i, dir: 0 }); b.passi(0.05); }
  const ev = b.eventi(e), c = colpi(ev), nomi = mosse(ev, e.id).map((x) => x.mossa);
  expect(nomi.slice(0, 4)).toEqual(['base1', 'base2', 'base3', 'base1']);
  expect(nomi.length).toBe(7);                                          // 2 al secondo: a 0; 0,5; ... 3 s
  const atteso = (k: number) => Math.round(danno({ att: e.attacco, dif: f.difesa, coeff: k }));
  expect(c.slice(0, 3).map((x) => x.danno)).toEqual(DATI.regole.combattimento.combo.map(atteso));
});
