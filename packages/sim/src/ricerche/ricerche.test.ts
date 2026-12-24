import { expect, test } from 'vitest';
import type { Comando } from '@vaelora/protocol';
import { creaCaso, DATI, MOSTRI, oraItaliana, RICERCHE, voceCatalogo } from '@vaelora/shared';
import type { Entita } from '../nucleo.ts';
import { creaSimulazione } from '../simulazione.ts';
import { cadute } from '../oggetti/bottino.ts';
import { type Banco, banco, mappaPiatta } from '../mondo/banco.ts';
import { fantoccio } from '../combattimento/banco.ts';

const PNG = [{ id: 'saggio', x: 2, z: 0, dir: 0 }]; let n = 0;
const porta = (b: Banco, e: Entita, op = 'r' + ++n) => { b.eventi.length = 0; b.sim.comando(e.id, { t: 'ricerca', op } as Comando); return b.tipo('esito').at(-1) as { ok: boolean; motivo?: string; dati?: unknown }; };
const dai = (b: Banco, e: Entita, id: string, quanti: number) => b.m.s.oggetti.dai(e, b.m.s.oggetti.crea(id, { quanti }));

test('l\'ora italiana: mezzanotte, giorno della settimana, ora legale', () => {
  const o = (t: string) => oraItaliana(Date.parse(t) / 1000), h = (t: string) => o(t).secondi / 3600;
  expect(h('2026-12-24T17:00:00Z')).toBe(18); expect(h('2026-07-04T15:00:00Z')).toBe(17); expect(o('2026-07-04T15:00:00Z').settimana).toBe(6); expect(o('2026-12-24T22:59:59Z').giorno + 1).toBe(o('2026-12-24T23:00:00Z').giorno);
  expect([h('2026-03-29T00:59:59Z') | 0, h('2026-03-29T01:00:00Z'), h('2026-10-25T00:59:59Z') | 0, h('2026-10-25T01:00:00Z')]).toEqual([1, 3, 2, 2]); expect(o('2026-10-25T12:00:00Z').settimana).toBe(0);
});

test('i dati: ogni ricerca ha mostri che esistono, un oggetto nel catalogo e gli stessi bonus scritti nel testo', () => {
  expect(RICERCHE).toHaveLength(10);
  for (const r of RICERCHE) {
    expect(r.mostri.every((k) => MOSTRI.has(k)), r.nome).toBe(true); expect(voceCatalogo(r.id).nome).toBe(r.oggetto);
    expect(Object.values(r.valori).reduce((a, v) => a + v, 0), r.nome).toBe([...r.bonus.matchAll(/(\d+)/g)].reduce((a, x) => a + +x[1]!, 0));
  }
});

test('tre consegne al giorno, si accumulano fino a nove, poi il bonus resta per sempre anche dopo un\'uscita', () => {
  const b = banco({ png: PNG }), e = b.giocatore(0, 0, 19), st = e.g!.stato, id = 'occhio_lucido'; expect(porta(b, e).motivo).toBe('livello'); expect(st.ricerche).toBeUndefined();
  st.livello = 20; b.m.s.giocatore.ricalcola(e); expect(porta(b, e).motivo).toBe('ricerca.manca'); dai(b, e, id, 12); const vita = st.vitaMax;
  for (let i = 1; i <= 3; i++) expect(porta(b, e)).toMatchObject({ ok: true, dati: { consegnati: i, finita: false } }); expect(porta(b, e).motivo).toBe('ricerca.domani'); b.sim.comando(e.id, { t: 'ricerca', op: 'r' + n } as Comando);
  st.ricerche!.giorno -= 1; expect(porta(b, e, 'uguale').ok).toBe(true); expect(porta(b, e, 'uguale').ok).toBe(true); expect(st.ricerche).toMatchObject({ consegnati: 4, restano: 2 });   // la stessa consegna ripetuta non ne spende due
  st.ricerche!.giorno -= 30; for (let i = 0; i < 5; i++) porta(b, e); expect(st.ricerche).toMatchObject({ consegnati: 9, restano: 4 }); expect(st.vitaMax).toBe(vita);
  expect(porta(b, e)).toMatchObject({ ok: true, dati: { consegnati: 10, finita: true } }); expect(b.tipo('annuncio').at(-1)).toMatchObject({ chiave: 'ricerca.finita' }); expect(st.vitaMax).toBeGreaterThanOrEqual(vita + 200); expect(st.ricerche).toMatchObject({ fatte: 1, consegnati: 0, restano: 3 });
  expect(st.borsa.find((o) => o?.id === id)!.quanti).toBe(2); expect(porta(b, e).motivo).toBe('livello');                                                                              // la seconda è dal 28
  const con = st.vitaMax, dati = b.sim.esci(e.id)!, s = creaSimulazione({ seme: 3, mappa: mappaPiatta({ png: PNG }) }), i = s.entra({ t: 'entra', nome: st.nome, classe: st.classe, corpo: st.corpo, regno: st.regno }, JSON.parse(JSON.stringify(dati))), g = s.mondo.giocatori.get(i)!.g!.stato;
  expect(g.vitaMax).toBe(con); expect(g.ricerche).toMatchObject({ fatte: 1, restano: 3 }); e.x = 0;
});

test('lontano dal Saggio niente; tutte e dieci finite danno i bonus scritti', () => {
  const b = banco({ png: PNG }), e = b.giocatore(0, 0, 99), st = e.g!.stato; e.x = 30; expect(porta(b, e).motivo).toBe('lontano'); e.x = 0; porta(b, e); const prima = { v: st.velocita, vita: st.vitaMax, a: st.attacco };
  for (const r of RICERCHE) { dai(b, e, r.id, r.quanti); for (let i = 0; i < r.quanti; i++) { st.ricerche!.restano = 9; expect(porta(b, e).ok, r.nome).toBe(true); } }
  expect(porta(b, e).motivo).toBe('ricerca.finite'); expect(st.velocita).toBeGreaterThan(prima.v); expect(st.vitaMax).toBeGreaterThan(prima.vita + 1100); expect(st.attacco / prima.a).toBeGreaterThan(1.03);
});

test('cadono solo dai mostri giusti, con la probabilità scritta nei dati (dieci volte dalle élite)', () => {
  const b = banco({}), e = b.giocatore(0, 0, 18), caso = creaCaso(7), quante = (dato: string) => { const x = fantoccio(b as never, 5, 5, { dato }); x.livello = MOSTRI.get(dato)!.livello; let k = 0; for (let i = 0; i < 20000; i++) k += cadute(x, [e], caso, b.m.s.oggetti.crea, () => 1).filter((c) => c.oggetto.id === 'occhio_lucido').length; return k / 20000; };
  const p = DATI.oggetti.cadute.oggettoRicerca; expect(quante('predone_bosco')).toBeCloseTo(p, 2); expect(quante('varro')).toBeCloseTo(p * 10, 1); expect(quante('ossuto_tumuli')).toBe(0);
});
