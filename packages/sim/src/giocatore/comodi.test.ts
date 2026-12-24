// Barra veloce, pozioni da sole, dividere una pila (docs/17.8, 04.8, 06.3).
import type { Comando } from '@vaelora/protocol';
import { DATI } from '@vaelora/shared';
import { expect, test } from 'vitest';
import { banco } from '../mondo/banco.ts';

function pronto() { const b = banco(), e = b.giocatore(0, 0, 30), st = e.g!.stato, fai = (c: Comando) => { b.eventi.length = 0; b.sim.comando(e.id, c); b.sim.passo(); return b.tipo('esito').at(-1); }; return { b, e, st, fai }; }
test('barra veloce: solo tonici, piatti, pergamene e sella; si scambiano, si svuotano, restano nel salvataggio', () => {
  const { b, e, st, fai } = pronto(), Q = DATI.regole.barraVeloce, V = (casella: number, id: string | null) => fai({ t: 'veloce', casella, id }); expect(st.veloce).toBeUndefined();
  V(0, 'tonico_del_vento'); V(5, 'sella'); V(1, 'pergamena_del_ritorno'); expect(st.veloce!.length).toBe(Q.caselle * Q.pagine); expect([st.veloce![0], st.veloce![5], st.veloce![1]]).toEqual(['tonico_del_vento', 'sella', 'pergamena_del_ritorno']);
  V(5, 'tonico_del_vento'); expect([st.veloce![0], st.veloce![5]]).toEqual(['sella', 'tonico_del_vento']);                       // già in un altro posto: si scambiano
  for (const id of ['spada_1', 'libro_carica_leone', 'pozione_rossa_1', 'niente', '__proto__']) expect(V(2, id)!.ok, id).toBe(false); expect(V(8, 'sella')!.ok).toBe(false); expect(st.veloce![2]).toBeNull();
  const s = JSON.parse(JSON.stringify(b.sim.esci(e.id))); expect(s.stato.veloce[5]).toBe('tonico_del_vento'); const t = pronto(); t.fai({ t: 'veloce', casella: 0, id: 'sella' }); t.fai({ t: 'veloce', casella: 0, id: null }); expect(t.st.veloce!.some(Boolean)).toBe(false);
});
test('pozioni da sole: spente di partenza, sotto la soglia si beve con la stessa attesa, mai in duello o a terra', () => {
  const { b, e, st, fai } = pronto(); b.immortali = false; st.pozioni = { vita: 10, mana: 10 }; e.vita = e.vitaMax * 0.2; st.mana = 0; b.avanza(1); expect(st.pozioni).toEqual({ vita: 10, mana: 10 });
  fai({ t: 'autopozioni', vita: 0.5, mana: 0 }); e.vita = e.vitaMax * 0.2; b.avanza(1); expect(st.pozioni).toEqual({ vita: 9, mana: 10 });
  for (let k = 0; k < 12; k++) { e.vita = e.vitaMax * 0.2; b.avanza(0.5); } expect(st.pozioni.vita).toBe(9); for (let k = 0; k < 6; k++) { e.vita = e.vitaMax * 0.2; b.avanza(0.5); } expect(st.pozioni.vita).toBe(8);   // 8 s come a mano
  e.vita = e.vitaMax * 0.9; b.avanza(10); expect(st.pozioni.vita).toBe(8); fai({ t: 'autopozioni', vita: 0, mana: 0.3 }); st.mana = 0; b.avanza(1); expect(st.pozioni.mana).toBe(9); st.pozioni.mana = 0; st.mana = 0; b.eventi.length = 0; b.avanza(10); expect(b.tipo('esito').length).toBe(0);   // finite: tace
  expect(fai({ t: 'autopozioni', vita: 1.5, mana: 0 })!.ok).toBe(false); expect(fai({ t: 'autopozioni', vita: NaN, mana: 0 } as Comando)!.ok).toBe(false); fai({ t: 'autopozioni', vita: 0, mana: 0 }); expect(st.autoPozioni).toEqual({ vita: 0, mana: 0 });
});
test('dividere una pila: due pile, stesso totale; i materiali e le cose col lucchetto no', () => {
  const { b, e, st, fai } = pronto(), dai = (id: string, quanti: number) => { b.m.s.oggetti.dai(e, b.m.s.oggetti.crea(id, { quanti })); return st.borsa.findIndex((o) => o?.id === id); }, i = dai('tonico_del_vento', 30), pile = () => st.borsa.filter((o) => o?.id === 'tonico_del_vento').map((o) => o!.quanti);
  expect(fai({ t: 'dividi', casella: i, quanti: 12 })!.ok).toBe(true); expect(pile().sort()).toEqual([12, 18]); const u = st.borsa.filter((o) => o?.id === 'tonico_del_vento').map((o) => o!.uid); expect(new Set(u).size).toBe(2); expect(u.some((x) => x.startsWith('_'))).toBe(false);
  for (const q of [0, -1, 18, 19, 1.5]) expect(fai({ t: 'dividi', casella: i, quanti: q })!.ok, String(q)).toBe(false); expect(pile().reduce((a, k) => a + k, 0)).toBe(30);
  st.borsa[i]!.bloccato = true; expect(fai({ t: 'dividi', casella: i, quanti: 2 })!.motivo).toBe('bloccato'); const mat = dai('scheggia_mistica', 10); expect(mat).toBeGreaterThanOrEqual(180); expect(fai({ t: 'dividi', casella: mat, quanti: 2 })!.motivo).toBe('non_si_divide');
  delete st.borsa[i]!.bloccato; for (let k = 0; k < 180; k++) st.borsa[k] ??= b.m.s.oggetti.crea('collana_1'); expect(fai({ t: 'dividi', casella: i, quanti: 2 })!.motivo).toBe('borsa_piena');
});
