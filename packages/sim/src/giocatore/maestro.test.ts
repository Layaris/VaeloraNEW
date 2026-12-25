// Il Maestro delle Vie (docs/02.3, 03.2, 03.5, 07.4): dove c'è, Via, varianti e azzeramento si fanno da lui.
import { expect, test } from 'vitest';
import { banco, type Banco } from '../mondo/banco.ts';
import type { Comando, Entita } from '../nucleo.ts';

const MAPPA = { png: [{ id: 'maestro_vie', x: 0, z: 0, dir: 0 }] } as any;
const chiedi = (b: Banco, e: Entita, c: Comando) => { b.eventi.length = 0; b.sim.comando(e.id, c); return b.tipo('esito').at(-1) as any; };
const conPunti = (b: Banco, e: Entita, n = 9) => { const st = e.g!.stato; st.puntiCaratteristica = n; for (let i = 0; i < n; i++) chiedi(b, e, { t: 'caratteristica', quale: i % 3 ? 'for' : 'vit' }); };

test('lontano da lui non si sceglie la Via, non si cambia variante e non si azzera; vicino sì', () => {
  const b = banco(MAPPA), e = b.giocatore(30, 0, 30), st = e.g!.stato; conPunti(b, e);
  expect(chiedi(b, e, { t: 'via', id: 'via_lama', op: 'a' }).motivo).toBe('lontano'); expect(chiedi(b, e, { t: 'azzera', op: 'b' }).motivo).toBe('lontano'); expect(st.via).toBeNull();
  e.x = 5; expect(chiedi(b, e, { t: 'via', id: 'via_lama', op: 'c' }).ok).toBe(true); const a = st.abilita.find((x) => x.id === 'ruota_tempesta')!; a.livello = 10; a.grado = 'B';
  e.x = 30; expect(chiedi(b, e, { t: 'variante', op: 'd', abilita: a.id, quale: 0 }).motivo).toBe('lontano'); e.x = 5; expect(chiedi(b, e, { t: 'variante', op: 'e', abilita: a.id, quale: 0 }).motivo).not.toBe('lontano');
});
test('dove il Maestro non c\'è ancora si fa tutto ovunque, come prima', () => { const b = banco(), e = b.giocatore(30, 0, 5); expect(chiedi(b, e, { t: 'via', id: 'via_lama' }).ok).toBe(true); });
test('azzerare ridà tutti i punti: gratis fino al 30, poi 2.000 Aurei per livello, mai due volte con la stessa chiave', () => {
  const b = banco(MAPPA), e = b.giocatore(0, 0, 30), st = e.g!.stato, base = { ...st.caratteristiche }, att = e.attacco; conPunti(b, e); expect(e.attacco).toBeGreaterThan(att);
  expect(chiedi(b, e, { t: 'azzera', op: 'a' })).toMatchObject({ ok: true, dati: { punti: 9, costo: 0 } }); expect(st.caratteristiche).toEqual(base); expect(st.puntiCaratteristica).toBe(9); expect(e.attacco).toBe(att);
  expect(chiedi(b, e, { t: 'azzera', op: 'b' }).motivo).toBe('niente_da_azzerare');
  st.livello = 31; conPunti(b, e); st.aurei = 61_999; expect(chiedi(b, e, { t: 'azzera', op: 'c' }).motivo).toBe('aurei'); expect(st.puntiCaratteristica).toBe(0);
  st.aurei = 130_000; expect(chiedi(b, e, { t: 'azzera', op: 'd' }).ok).toBe(true); expect(st.aurei).toBe(68_000); chiedi(b, e, { t: 'azzera', op: 'd' }); expect(st.aurei).toBe(68_000);
});
test('riprendere i punti abilità: tornano tutti, la barra si svuota, chi ha letto un libro tiene la sua abilità', () => {
  const b = banco(MAPPA), e = b.giocatore(30, 0, 30), st = e.g!.stato; e.x = 0; chiedi(b, e, { t: 'via', id: 'via_lama', op: 'v' });
  expect(chiedi(b, e, { t: 'azzera_abilita', op: 'a' }).motivo).toBe('niente_da_azzerare');
  st.puntiAbilita = 29; const [p, s, terza] = st.abilita.filter((a) => a.id !== 'colpo_spaccaguardia'), avevo = st.puntiAbilita, base = st.abilita.find((a) => a.id === 'colpo_spaccaguardia')?.livello;
  for (let i = 0; i < 10; i++) chiedi(b, e, { t: 'impara', abilita: p.id }); for (let i = 0; i < 5; i++) chiedi(b, e, { t: 'impara', abilita: s.id }); expect([p.grado, p.livello, s.livello]).toEqual(['C', 10, 5]);
  e.x = 30; expect(chiedi(b, e, { t: 'azzera_abilita', op: 'b' }).motivo).toBe('lontano'); e.x = 0;
  expect(chiedi(b, e, { t: 'azzera_abilita', op: 'c' })).toMatchObject({ ok: true, dati: { punti: 15, costo: 0 } }); chiedi(b, e, { t: 'azzera_abilita', op: 'c' });
  expect([p.livello, p.grado, s.livello, st.puntiAbilita]).toEqual([0, null, 0, avevo]); expect(st.barra).not.toContain(p.id); expect(st.barra).not.toContain(s.id); expect(st.abilita.find((a) => a.id === 'colpo_spaccaguardia')?.livello).toBe(base);
  for (let i = 0; i < 10; i++) chiedi(b, e, { t: 'impara', abilita: p.id }); chiedi(b, e, { t: 'impara', abilita: terza.id }); (e.g!.combattimento as any).libri[p.id] = 1;
  st.livello = 31; st.aurei = 61_999; expect(chiedi(b, e, { t: 'azzera_abilita', op: 'd' }).motivo).toBe('aurei'); st.aurei = 62_000; expect(chiedi(b, e, { t: 'azzera_abilita', op: 'e' })).toMatchObject({ ok: true, dati: { punti: 1, costo: 62_000 } }); expect([p.livello, p.grado, st.aurei]).toEqual([10, 'C', 0]);
});
