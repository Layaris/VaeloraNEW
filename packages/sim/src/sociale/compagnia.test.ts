import { expect, test } from 'vitest';
import type { SegnoCompagnia } from '@vaelora/protocol';
import { banco, eroe } from '../combattimento/banco.ts';

const LUPI: SegnoCompagnia = { id: 1, sigla: 'LUPI', stendardo: [0, 1, 0, 3, 1, 0] }, CORVI: SegnoCompagnia = { id: 2, sigla: 'CORV', stendardo: [1, 0, 5, 6, 0, 1] };
const due = () => { const b = banco({ neutrale: true, sicure: [] }), a = eroe(b, { livello: 40, nome: 'Uno' }), c = eroe(b, { livello: 40, nome: 'Due', x: 0, z: 2 }), n = b.sim.mondo.s.combattimento.nemici; return { b, a, c, puo: () => [n(a, c), n(c, a)] }; };

test('in Libera non si colpisce la propria Compagnia; un’altra sì, e appena si esce si può di nuovo (docs/11.1)', () => {
  const d = due(); for (const e of [d.a, d.c]) d.b.sim.comando(e.id, { t: 'modo', modo: 'libera' }); expect(d.puo()).toEqual([true, true]);
  d.b.sim.compagnia(d.a.id, LUPI); expect(d.puo()).toEqual([true, true]); d.b.sim.compagnia(d.c.id, CORVI); expect(d.puo()).toEqual([true, true]); d.b.sim.compagnia(d.c.id, { ...LUPI }); expect(d.puo()).toEqual([false, false]);
  d.b.sim.compagnia(d.c.id, null); expect(d.puo()).toEqual([true, true]);
});
test('chi sta intorno vede sigla e stendardo appena cambiano, e il segno resta nel salvataggio', () => {
  const d = due(), visto = () => d.b.eventi(d.c).flatMap((e) => (e.t === 'appare' && e.e.id === d.a.id ? [e.e.compagnia] : [])); d.b.sim.passo(); visto(); d.b.sim.compagnia(d.a.id, LUPI); for (let i = 0; i < 10; i++) d.b.sim.passo(); expect(visto().at(-1)).toEqual(LUPI);
  d.b.sim.compagnia(d.a.id, { ...LUPI }); for (let i = 0; i < 10; i++) d.b.sim.passo(); expect(visto()).toEqual([]);   // uguale a prima: niente da rimandare
  const s = structuredClone(d.b.sim.salva(d.a.id)!); expect(s.extra.compagnia).toEqual(LUPI); const g = banco({}), id = g.sim.entra({ t: 'entra', nome: 'Uno', classe: 'guerriero', corpo: 'm', regno: 'solenne' }, s); expect(g.sim.mondo.giocatori.get(id)!.compagnia).toEqual(LUPI);
  s.extra.compagnia = { id: 'x' }; const r = banco({}), id2 = r.sim.entra({ t: 'entra', nome: 'Uno', classe: 'guerriero', corpo: 'm', regno: 'solenne' }, s); expect(r.sim.mondo.giocatori.get(id2)!.compagnia).toBeUndefined();
});
test('da soli, senza server: la risposta spiega che servono altri, e la chat non fa finta', () => {
  const d = due(); d.b.eventi(d.a); d.b.sim.comando(d.a.id, { t: 'compagnia', op: 'k', azione: 'prepara', nome: 'Lupi', sigla: 'LUPI' }); d.b.sim.comando(d.a.id, { t: 'chat', canale: 'compagnia', testo: 'ciao' }); const e = d.b.eventi(d.a);
  expect(e).toContainEqual({ t: 'esito', op: 'k', ok: false, motivo: 'compagnia.da_soli' }); expect(e).toContainEqual({ t: 'esito', op: 'chat', ok: false, motivo: 'compagnia.nessuna' }); expect(e.some((x) => x.t === 'chat')).toBe(false);
});
test('"solo da amici" vale anche per la propria Compagnia (docs/17.8)', () => {
  const d = due(), si = () => d.b.sim.mondo.s.sociale!.accetta(d.a, d.c, 'sussurri'); d.b.sim.comando(d.a.id, { t: 'richieste', cosa: 'sussurri', da: 'amici' }); expect(si()).toBe(false); d.b.sim.compagnia(d.a.id, LUPI); d.b.sim.compagnia(d.c.id, LUPI); expect(si()).toBe(true); d.b.sim.ignora(d.a.id, ['Due']); expect(si()).toBe(false);
});
