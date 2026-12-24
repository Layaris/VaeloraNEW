import { expect, test } from 'vitest';
import type { Comando } from '@vaelora/protocol';
import type { Entita } from '../nucleo.ts';
import { banco } from '../mondo/banco.ts';

function pronto() {
  const b = banco(), e = b.giocatore(100, 50, 12, 'Aria'); let ora = 1e6, n = 0; b.m.adesso = () => ora; b.avanza(0.1);
  const di = (azione: string, quale: number, nome?: string, chi: Entita = e) => { b.eventi.length = 0; b.sim.comando(chi.id, { t: 'segnalibro', op: 'k' + ++n, azione, quale, ...(nome !== undefined && { nome }) } as Comando); return b.tipo('esito').at(-1) as { ok: boolean; motivo?: string; dati?: { n?: number } }; };
  return { b, e, di, st: e.g!.stato, passa: (s: number) => { ora += s; }, mappa: b.m.mappa.id };
}

test('sei posti per mappa: si segnano, si nominano, si tolgono', () => {
  const { di, st, mappa } = pronto(); expect(di('metti', 0, '  Tana dei lupi ')).toMatchObject({ ok: true }); expect(st.segnalibri![mappa]).toEqual([{ x: 100, z: 50, nome: 'Tana dei lupi' }, null, null, null, null, null]);
  expect(di('metti', 5).ok).toBe(true); expect(di('metti', 6).motivo).toBe('fuori'); expect(di('nome', 5, 'x'.repeat(40)).ok).toBe(true); expect(st.segnalibri![mappa]![5]!.nome.length).toBe(24);
  expect(di('togli', 5).ok).toBe(true); expect(di('togli', 5).motivo).toBe('vuota'); expect(di('nome', 5, 'a').motivo).toBe('vuota'); expect(di('vai', 5).motivo).toBe('vuota');
});

test('ci si torna con 8 secondi fermi, poi 10 minuti di attesa che restano anche uscendo', () => {
  const { b, e, di, st, passa } = pronto(); di('metti', 0); e.x = 0; e.z = 0; b.avanza(0.1); expect(di('vai', 0).ok).toBe(true); expect(di('vai', 0).motivo).toBe('gia_attivo'); b.avanza(7.8); expect(e.x).toBe(0); b.avanza(0.4); expect([e.x, e.z]).toEqual([100, 50]); expect(b.tipo('correggi').length).toBe(1);
  expect(st.segnalibroA! - b.m.ora).toBeCloseTo(600, 0); const r = di('vai', 0); expect(r.motivo).toBe('segnalibro.presto'); expect(r.dati!.n).toBe(10); passa(599);
  const s = structuredClone(b.sim.salva(e.id)!); b.sim.esci(e.id); const c = b.m.giocatori.get(b.sim.entra({ t: 'entra', nome: 'Aria', classe: 'guerriero', corpo: 'm', regno: 'solenne' }, s))!; b.avanza(0.1);
  expect(c.g!.stato.segnalibroA! - b.m.ora).toBeCloseTo(1, 0); expect(di('vai', 0, undefined, c).motivo).toBe('segnalibro.presto'); passa(2); expect(di('vai', 0, undefined, c).ok).toBe(true);
});

test('se ci si sposta il canto si interrompe e non si perde l\'attesa; non in combattimento', () => {
  const { b, e, di } = pronto(); di('metti', 0); e.x = 0; b.avanza(0.1); di('vai', 0); b.avanza(3); e.x = 2; b.avanza(0.2); expect(b.tipo('esito').some((x) => (x as { motivo?: string }).motivo === 'canto.interrotto')).toBe(true); expect(di('vai', 0).ok).toBe(true); b.avanza(9); expect(e.x).toBe(100);
  const { b: b2, e: e2, di: di2 } = pronto(); di2('metti', 0); b2.m.s.combattimento.inCombattimento = (q) => q === e2; expect(di2('vai', 0).motivo).toBe('in_combattimento');
});
