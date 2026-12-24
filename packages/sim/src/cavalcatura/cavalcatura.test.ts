import { expect, test } from 'vitest';
import type { Comando } from '@vaelora/protocol';
import { creaCaso } from '@vaelora/shared';
import type { Entita } from '../nucleo.ts';
import { creaSimulazione } from '../simulazione.ts';
import { fantoccio } from '../combattimento/banco.ts';
import { type Banco, banco, mappaPiatta } from '../mondo/banco.ts';

const PNG = [{ id: 'stalliere', x: 2, z: 0, dir: 0 }]; let n = 0;
const fai = (b: Banco, e: Entita, c: object) => { b.eventi.length = 0; b.sim.comando(e.id, { t: 'stalliere', op: 'k' + ++n, ...c } as Comando); return b.tipo('esito').at(-1) as { ok: boolean; motivo?: string; dati?: unknown }; };
const fischia = (b: Banco, e: Entita) => { b.eventi.length = 0; b.sim.comando(e.id, { t: 'sella' }); return (b.tipo('esito').at(-1) as { motivo?: string } | undefined)?.motivo; };
const cade = (b: Banco, e: Entita, dato = 'disertore_arciere') => b.m.annuncia('abbattuto', { chi: e, cosa: fantoccio(b as never, 9, 9, { dato }) });

test('prestito: dal 10, una volta sola, un giorno, corre a 9,5 e poi il cavallo torna dallo Stalliere', () => {
  const b = banco({ png: PNG }), e = b.giocatore(0, 0, 9); expect(fischia(b, e)).toBe('sella.nessuna'); expect(fai(b, e, { fai: 'prestito' }).motivo).toBe('livello');
  e.g!.stato.livello = 10; b.m.s.giocatore.ricalcola(e); expect(fai(b, e, { fai: 'prestito' }).ok).toBe(true); expect(fai(b, e, { fai: 'prestito' }).motivo).toBe('sella.gia_prestito');
  expect(fischia(b, e)).toBeUndefined(); b.avanza(0.5); expect(e.sella).toBeUndefined(); b.avanza(0.15); expect(e.sella).toBe(1); expect(e.g!.stato).toMatchObject({ velocita: 9.5, cavalcatura: { stadio: 0, inSella: true } });
  const z = e.z; b.sim.comando(e.id, { t: 'muovi', n: 1, dx: 0, dz: 1, x: e.x, z: e.z }); b.avanza(2); expect(e.z - z).toBeCloseTo(19, 0);
  e.g!.stato.cavalcatura!.prestito = b.m.adesso() + 1; b.avanza(3); expect(e.sella).toBeUndefined(); expect(e.g!.stato.cavalcatura).toEqual({ stadio: 0, prestito: 0 }); expect(fischia(b, e)).toBe('sella.nessuna'); e.x = 0; e.z = 0; expect(fai(b, e, { fai: 'prestito' }).motivo).toBe('sella.gia_prestito');
});

test('la propria: dal 25, venti Arcieri Disertori in 30 minuti e 100.000 Aurei, tutto o niente', () => {
  const b = banco({ png: PNG }), e = b.giocatore(0, 0, 24); expect(fai(b, e, { fai: 'prova' }).motivo).toBe('livello'); e.g!.stato.livello = 25; expect(fai(b, e, { fai: 'compra' }).motivo).toBe('sella.senza_prova'); expect(fai(b, e, { fai: 'prova' }).ok).toBe(true); expect(fai(b, e, { fai: 'prova' }).motivo).toBe('sella.gia_prova');
  cade(b, e, 'lupo_grigio'); for (let i = 0; i < 19; i++) cade(b, e); expect(e.g!.stato.cavalcatura!.prova!.fatti).toBe(19); expect(fai(b, e, { fai: 'compra' }).motivo).toBe('sella.senza_prova');
  e.g!.stato.cavalcatura!.prova!.finoA = b.m.adesso() - 1; b.avanza(1.1); expect(e.g!.stato.cavalcatura!.prova).toBeUndefined();                       // tempo finito: si ricomincia, gratis
  fai(b, e, { fai: 'prova' }); for (let i = 0; i < 25; i++) cade(b, e); expect(e.g!.stato.cavalcatura!.prova!.fatti).toBe(20); e.g!.stato.aurei = 99999; expect(fai(b, e, { fai: 'compra' }).motivo).toBe('aurei');
  e.g!.stato.aurei = 100500; expect(fai(b, e, { fai: 'compra' })).toMatchObject({ ok: true, dati: { stadio: 1, costo: 100000 } }); expect(e.g!.stato.aurei).toBe(500); b.sim.comando(e.id, { t: 'stalliere', op: 'k' + n, fai: 'compra' }); expect(e.g!.stato).toMatchObject({ aurei: 500, cavalcatura: { stadio: 1 } });
  e.g!.stato.livello = 60; expect(fai(b, e, { fai: 'prova' }).motivo).toBe('non_ancora'); expect(fai(b, e, { fai: 'nome', nome: 'Vento' }).ok).toBe(true); expect(e.g!.stato.cavalcatura!.nome).toBe('Vento'); expect(fai(b, e, { fai: 'nome', nome: '<b>' }).motivo).toBe('nome'); e.x = 50; expect(fai(b, e, { fai: 'nome', nome: 'Lampo' }).motivo).toBe('lontano');
});

test('in sella: gli altri lo vedono, attacco base sì, abilità e schivata no; la difesa vale solo coi mostri; si cade di sella morendo', () => {
  const b = banco({ png: PNG }), e = b.giocatore(0, 0, 30), a = b.giocatore(3, 0, 30, 'Altro'); fai(b, e, { fai: 'prestito' }); b.sim.ritira(a.id); fischia(b, e); b.avanza(0.8); const visti = b.sim.ritira(a.id);
  expect(visti.some((x) => x.t === 'mossa' && x.mossa === 'sale')).toBe(true); expect(visti.some((x) => x.t === 'appare' && x.e.id === e.id && x.e.sella === 1)).toBe(true);
  b.eventi.length = 0; b.sim.comando(e.id, { t: 'schiva', n: 1, dir: 0 }); expect((b.tipo('esito')[0] as { motivo: string }).motivo).toBe('sella.scendi'); expect(e.g!.stato.schivate.cariche).toBe(e.g!.stato.schivate.massimo);
  const m = fantoccio(b as never, 0, 1.5, { livello: 30 }); m.critico = 0; const colpo = () => { e.vita = e.vitaMax; return b.m.s.combattimento.infliggi(m, e, { coeff: 1, tipo: 'normale', senzaCritico: true }); }, media = () => { let s = 0; for (let i = 0; i < 200; i++) s += colpo(); return s / 200; };
  const su = media(); b.sim.comando(e.id, { t: 'attacca', n: 2, dir: 0 }); b.avanza(0.5); expect(b.tipo('colpo').some((x) => x.a === m.id && x.danno > 0)).toBe(true); expect(e.sella).toBe(1);
  fischia(b, e); b.avanza(0.7); expect(e.sella).toBeUndefined(); expect(e.g!.stato.velocita).toBeCloseTo(6.2, 1); expect(su).toBeLessThan(media() * 0.95);
  fischia(b, e); b.avanza(0.7); expect(e.sella).toBe(1); b.immortali = false; e.vita = 1; b.m.s.combattimento.infliggi(m, e, { coeff: 50, tipo: 'normale' }); expect(e.morto).toBe(true); expect(e.sella).toBeUndefined(); expect(e.g!.stato.cavalcatura!.inSella).toBeUndefined();
});

test('uscendo in sella si rientra a piedi e la cavalcatura resta; chi si è mosso a caso non rompe niente', () => {
  const mappa = mappaPiatta({ png: PNG }), s = creaSimulazione({ mappa, seme: 3 }), entra = { t: 'entra', nome: 'Prova', classe: 'ninja', corpo: 'f', regno: 'umbrar' } as const, id = s.entra(entra), e = s.mondo.giocatori.get(id)!;
  e.g!.stato.livello = 12; s.comando(id, { t: 'stalliere', op: 'a', fai: 'prestito' }); s.comando(id, { t: 'sella' }); for (let i = 0; i < 20; i++) s.passo(); expect(e.sella).toBe(1);
  const salvato = s.esci(id)!, s2 = creaSimulazione({ mappa, seme: 4 }), e2 = s2.mondo.giocatori.get(s2.entra(entra, JSON.parse(JSON.stringify(salvato))))!; expect(e2.sella).toBeUndefined(); expect(e2.g!.stato.cavalcatura!.inSella).toBeUndefined(); expect(e2.g!.stato.velocita).toBeLessThan(7); expect(e2.g!.stato.cavalcatura!.prestito).toBeGreaterThan(0);
  const c = creaCaso(5); e2.g!.stato.livello = 60; e2.g!.stato.aurei = 250000;
  for (let i = 0; i < 4000; i++) { const t = c.numero(); s2.comando(e2.id, (t < 0.3 ? { t: 'sella' } : t < 0.6 ? { t: 'stalliere', op: 'r' + i, fai: c.scegli(['prestito', 'prova', 'compra', 'nome']), nome: c.scegli(['Vento', '', 'x']) } : { t: 'attacca', n: i, dir: c.numero() * 6 }) as Comando); if (c.prova(0.1)) s2.mondo.annuncia('abbattuto', { chi: e2, cosa: { m: { dato: 'disertore_arciere' } } as Entita }); s2.passo(); const st = e2.g!.stato; expect(st.velocita).toBe(e2.sella ? 9.5 : 6.2); }
  expect(e2.g!.stato).toMatchObject({ aurei: 150000, cavalcatura: { stadio: 1 } });
});
