import { expect, test } from 'vitest';
import type { Comando, Evento } from '@vaelora/protocol';
import { DATI } from '@vaelora/shared';
import type { Entita } from '../nucleo.ts';
import { banco } from '../mondo/banco.ts';
import { GESTI } from './gesti.ts';

function piazza() {
  const b = banco(), a = b.giocatore(0, 0, 20, 'Aria'), c = b.giocatore(2, 0, 20, 'Boro'), d = b.giocatore(30, 0, 20, 'Celio'); b.avanza(0.1);
  const di = (e: Entita, id: string, con?: Entita) => { b.eventi.length = 0; b.sim.comando(e.id, { t: 'gesto', id, ...(con && { con: con.id }) } as Comando); return b.tipo('esito').at(-1) as { ok: boolean; motivo?: string } | undefined; };
  const fatti = () => b.eventi.filter(({ ev }) => ev.t === 'gesto').map(({ ev }) => ev as Extract<Evento, { t: 'gesto' }>);
  return { b, a, c, d, di, fatti };
}

test('un saluto lo vedono quelli attorno; uno alla volta', () => {
  const { b, a, di, fatti } = piazza(); expect(di(a, 'saluto')).toBeUndefined(); expect(fatti()).toEqual([{ t: 'gesto', chi: a.id, id: 'saluto' }]); expect(b.eventi.at(-1)!.a).toEqual({ vicino: a });
  expect(di(a, 'saluto')?.motivo).toBe('attendi'); b.avanza(DATI.sociale.gesti.durata + 0.1); expect(di(a, 'saluto')).toBeUndefined(); expect(di(a, 'volare')?.motivo).toBe('sconosciuta');
});

test('sedersi: si resta seduti finché non si fa altro, e chi arriva dopo lo vede', () => {
  const { b, a, d, di } = piazza(); d.x = 400; b.avanza(0.5); di(a, 'seduto'); b.avanza(8); expect(a.seduto).toBe(true); expect(b.eventi.some(({ ev }) => ev.t === 'gesto' && ev.id === 'seduto')).toBe(true);
  b.sim.ritira(d.id); d.x = 5; b.avanza(0.5); expect(b.sim.ritira(d.id).filter((e) => e.t === 'appare' && e.e.id === a.id && e.e.seduto).length).toBe(1);
  // si muove: in piedi, e chi guarda riceve la scheda senza `seduto`
  b.sim.comando(a.id, { t: 'muovi', n: 1, dx: 1, dz: 0, x: a.x, z: a.z }); b.avanza(0.3); expect(a.seduto).toBeFalsy(); const v = b.sim.ritira(d.id).filter((e): e is Extract<Evento, { t: 'appare' }> => e.t === 'appare' && e.e.id === a.id).at(-1); expect(v && !v.e.seduto).toBe(true);
  // la seconda volta ci si alza; un colpo fa alzare
  b.sim.comando(a.id, { t: 'muovi', n: 2, dx: 0, dz: 0, x: a.x, z: a.z }); b.avanza(3.5); di(a, 'seduto'); expect(a.seduto).toBe(true); di(a, 'seduto'); expect(a.seduto).toBeFalsy(); b.avanza(3.5); di(a, 'seduto'); b.avanza(0.2); b.sim.comando(a.id, { t: 'attacca', n: 3, dir: 0 }); b.avanza(0.1); expect(a.seduto).toBeFalsy();
});

test('in due: il primo chiede, parte quando l\'altro risponde con lo stesso gesto', () => {
  const { b, a, c, d, di, fatti } = piazza(); expect(di(a, 'ballo')?.motivo).toBe('gesto.con_chi'); expect(di(a, 'ballo', d)?.motivo).toBe('lontano');
  expect(di(a, 'ballo', c)).toMatchObject({ ok: true, motivo: 'gesto.chiesto' }); expect(b.tipo('gesto_invito')).toEqual([{ t: 'gesto_invito', da: a.id, nome: 'Aria', id: 'ballo' }]); expect(fatti()).toEqual([]); expect(di(a, 'ballo', c)?.motivo).toBe('gesto.gia_chiesto');
  di(c, 'ballo', a); expect(fatti()).toEqual([{ t: 'gesto', chi: c.id, id: 'ballo', con: a.id }]); expect(Math.cos(c.dir - a.dir)).toBeCloseTo(-1); expect(di(a, 'saluto')?.motivo).toBe('attendi');
  // una richiesta vecchia non vale più: diventa una richiesta nuova
  b.avanza(4); di(a, 'abbraccio', c); b.avanza(61); expect(di(c, 'abbraccio', a)?.motivo).toBe('gesto.chiesto');
});

test('non a terra, non in sella, non in combattimento, non da chi ti ha bloccato', () => {
  const { b, a, c, di } = piazza(); a.sella = 1; expect(di(a, 'saluto')?.motivo).toBe('gesto.sella'); delete a.sella; b.sim.ignora(c.id, ['Aria']); expect(di(a, 'ballo', c)?.motivo).toBe('sociale.non_accetta');
  a.morto = true; expect(di(a, 'seduto')?.motivo).toBe('morto'); a.morto = false;
});

test('i gesti nominati dai documenti: sedersi e tre in coppia', () => { expect(GESTI.filter((g) => g.coppia).map((g) => g.id).sort()).toEqual(['abbraccio', 'ballo', 'sfida']); expect(GESTI.some((g) => g.id === 'seduto' && g.resta)).toBe(true); });

test('camminare piano: la stessa levetta spinta poco va a 2,4 metri al secondo', () => {
  const { b, a } = piazza(), R = DATI.regole.combattimento, x0 = a.x; b.sim.comando(a.id, { t: 'muovi', n: 1, dx: 0, dz: R.camminata / R.velocitaCorsa, x: a.x, z: a.z }); const z0 = a.z; b.avanza(5);
  expect((a.z - z0) / 5).toBeCloseTo(R.camminata, 1); expect(a.x).toBeCloseTo(x0); expect(a.azione).toBe('cammina');
});
