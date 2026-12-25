import { expect, test } from 'vitest';
import type { Comando, Evento, RigaAmico, StatoBancarella } from '@vaelora/protocol';
import { caricaMappa } from '@vaelora/mappe';
import { DATI, spiazzi } from '@vaelora/shared';
import type { Entita } from '../nucleo.ts';
import { banco, mappaPiatta } from '../mondo/banco.ts';
import { creaSimulazione } from '../simulazione.ts';
import { quotaTassa } from './index.ts';

const B = DATI.commercio.bancarella;
function porto(mappa: Parameters<typeof banco>[0] = { id: 'porto_franco' }) {
  const b = banco(mappa), a = b.giocatore(0, 0, 20, 'Aria'), c = b.giocatore(8, 0, 20, 'Boro'); let n = 0;
  const di = (e: Entita, x: object) => { b.eventi.length = 0; b.sim.comando(e.id, { t: 'bancarella', op: `p${n++}`, ...x } as Comando); return b.tipo('esito').at(-1) as { ok: boolean; motivo?: string; dati?: any }; };
  const vuota = (e: Entita) => e.g!.stato.borsa.fill(null), dai = (e: Entita, id: string, quanti = 1) => { const o = b.m.s.oggetti.crea(id, { quanti }); b.m.s.oggetti.dai(e, o); return e.g!.stato.borsa.findIndex((x) => x?.id === id); };
  const quanti = (e: Entita, id: string) => e.g!.stato.borsa.reduce((s, o) => s + (o?.id === id ? o.quanti : 0), 0), sua = (e: Entita) => e.g!.stato.bancarella!, id = () => [...b.m.entita.values()].find((x) => x.modello.startsWith('bancarella'))?.id;
  vuota(a); vuota(c); a.g!.stato.aurei = 0; c.g!.stato.aurei = 10_000; const spada = dai(a, 'spada_1'), zanne = dai(a, 'zanna_di_lupo', 30);
  const apri = (x: object = {}) => di(a, { azione: 'apri', scritta: 'Spade e zanne', banco: 0, colore: 2, merce: [{ casella: spada, quanti: 1, prezzo: 1000 }, { casella: zanne, quanti: 20, prezzo: 333 }], ...x });
  const compra = (e: Entita, uid: string, prezzo: number) => di(e, { azione: 'compra', chi: id(), uid, prezzo });
  return { b, a, c, di, apri, compra, dai, vuota, quanti, sua, id, spada, zanne };
}

test('si apre a Porto Franco: la roba esce dalla borsa, il banco si vede, chi passa la guarda', () => {
  const p = porto(); expect(p.apri().ok).toBe(true); expect(p.quanti(p.a, 'zanna_di_lupo')).toBe(10); expect(p.quanti(p.a, 'spada_1')).toBe(0); expect(p.sua(p.a).merce.map((v) => [v.oggetto.id, v.oggetto.quanti, v.prezzo])).toEqual([['spada_1', 1, 1000], ['zanna_di_lupo', 20, 333]]);
  const e = p.b.m.entita.get(p.id()!)!; expect([e.tipo, e.modello, e.nome]).toEqual(['png', 'bancarella_stoffe_2', 'Spade e zanne']); expect(p.sua(p.a).finoA).toBeCloseTo(B.ore * 3600, 0);
  p.c.x = 4; p.b.eventi.length = 0; p.b.sim.comando(p.c.id, { t: 'interagisci', id: e.id }); const v = p.b.tipo('bancarella').at(-1) as Extract<Evento, { t: 'bancarella' }>; expect([v.di, v.merce!.length]).toEqual(['Aria', 2]);
  expect(p.apri().motivo).toBe('bancarella.gia');
});
test('nel Borgo si apre dal livello 1, ma solo negli spiazzi segnati e dentro la zona sicura', () => {
  const borgo = { id: 'valle_lumeria', sicure: [{ x: 0, z: -6, raggio: 58 }] }, P = spiazzi('valle_lumeria'); expect(P.length).toBeGreaterThan(0); expect(spiazzi('porto_franco')).toEqual([]);
  for (const s of P) { expect(Math.hypot(s.x, s.z + 6) + s.raggio).toBeLessThan(58); const p = porto(borgo); p.a.livello = 1; p.a.x = s.x + s.raggio + 0.5; p.a.z = s.z; expect(p.apri().motivo).toBe('bancarella.fuori_spiazzo'); p.a.x = s.x + s.raggio - 0.5; expect(p.apri().ok).toBe(true); }
  const f = porto(borgo); f.a.x = 0; f.a.z = 200; expect(f.apri().motivo).toBe('bancarella.non_qui');
  const io = caricaMappa('valle_lumeria'); for (const s of P) for (const q of io.png ?? []) expect(Math.hypot(q.x - s.x, q.z - s.z)).toBeGreaterThan(3);
});
test('dove non è scritto non si apre: nella capitale solo dentro la città', () => {
  expect(porto({ id: 'terre_brace', sicure: [{ x: 0, z: 0, raggio: 50 }] }).apri().motivo).toBe('bancarella.non_qui'); expect(porto({ id: 'colline_aurelia' }).apri().motivo).toBe('bancarella.non_qui'); expect(porto({ id: 'colline_aurelia', sicure: [{ x: 0, z: 0, raggio: 50 }] }).apri().ok).toBe(true);
});
test('chi non può aprire: livello, cartello vuoto, merce sbagliata, troppo vicino a un altro banco. La borsa resta com\'era', () => {
  const p = porto(), prima = JSON.stringify(p.a.g!.stato.borsa); p.a.livello = DATI.regole.scambio.dalLivello - 1; expect(p.apri().motivo).toBe('livello'); p.a.livello = 20;
  for (const [x, motivo] of [[{ scritta: '   ' }, 'bancarella.scritta_vuota'], [{ merce: [] }, 'bancarella.vuota'], [{ merce: [{ casella: p.spada, quanti: 1, prezzo: 0 }] }, 'bancarella.prezzo_no'], [{ merce: [{ casella: p.zanne, quanti: 31, prezzo: 5 }] }, 'quanti'], [{ merce: [{ casella: 99, quanti: 1, prezzo: 5 }] }, 'vuota'], [{ merce: [{ casella: p.spada, quanti: 1, prezzo: 5 }, { casella: p.spada, quanti: 1, prezzo: 5 }] }, 'vuota'], [{ colore: 77 }, 'non_valida'], [{ merce: Array.from({ length: B.oggetti + 1 }, () => ({ casella: 0, quanti: 1, prezzo: 1 })) }, 'bancarella.piena']] as const) expect(p.apri(x).motivo).toBe(motivo);
  p.a.g!.stato.borsa[p.spada]!.bloccato = true; expect(p.apri().motivo).toBe('bloccato'); delete p.a.g!.stato.borsa[p.spada]!.bloccato; expect(JSON.stringify(p.a.g!.stato.borsa)).toBe(prima);
  p.apri(); p.dai(p.c, 'spada_1'); p.c.x = 2; const c = p.c.g!.stato.borsa.findIndex((o) => !!o); expect(p.di(p.c, { azione: 'apri', scritta: 'x', merce: [{ casella: c, quanti: 1, prezzo: 9 }] }).motivo).toBe('bancarella.troppo_vicino');
});
test('comprare: paga chi compra, il padrone riceve il prezzo meno il 5%, la roba passa intera; ripetuto non si rifà', () => {
  const p = porto(), fatti: any[] = []; p.b.m.quando('bancarella', (f) => fatti.push(f)); p.apri(); const [s, z] = p.sua(p.a).merce.map((v) => v.oggetto.uid) as [string, string]; expect(p.compra(p.c, s, 1000).motivo).toBe('lontano'); p.c.x = 4;
  expect(p.compra(p.c, s, 900).motivo).toBe('bancarella.prezzo_cambiato'); expect(p.compra(p.a, s, 1000).motivo).toBe('non_valida'); const r = p.compra(p.c, s, 1000); expect(r.ok).toBe(true);
  expect([p.c.g!.stato.aurei, p.a.g!.stato.aurei, p.sua(p.a).incasso]).toEqual([9000, 950, 0]); expect(p.quanti(p.c, 'spada_1')).toBe(1); expect(p.compra(p.c, s, 1000).motivo).toBe('bancarella.venduto');
  const op = { t: 'bancarella', op: 'uguale', azione: 'compra', chi: p.id(), uid: z, prezzo: 333 } as Comando; p.b.sim.comando(p.c.id, op); p.b.sim.comando(p.c.id, op); expect([p.c.g!.stato.aurei, p.a.g!.stato.aurei, p.quanti(p.c, 'zanna_di_lupo')]).toEqual([8667, 950 + 333 - 17, 20]);
  expect(fatti.filter((f) => f.vendita).map((f) => [f.vendita.a.nome, f.vendita.prezzo, f.vendita.tassa])).toEqual([['Boro', 1000, 50], ['Boro', 333, 17]]);
});
test('chi non ha Aurei o posto non compra, e non cambia niente', () => {
  const p = porto(); p.apri(); p.c.x = 4; const s = p.sua(p.a).merce[0]!.oggetto.uid; p.c.g!.stato.aurei = 999; expect(p.compra(p.c, s, 1000).motivo).toBe('aurei'); p.c.g!.stato.aurei = 5000; for (let i = 0; i < 180; i++) p.dai(p.c, 'spada_1');
  expect(p.compra(p.c, s, 1000).motivo).toBe('borsa_piena'); expect([p.c.g!.stato.aurei, p.sua(p.a).merce.length]).toEqual([5000, 2]);
});
test('resta aperta quando il padrone se ne va: vende da sola, gli amici la vedono, al ritorno arrivano gli Aurei e la roba non si raddoppia', () => {
  const p = porto(); p.a.g!.stato.amici = [{ nome: 'Boro' }]; p.c.g!.stato.amici = [{ nome: 'Aria' }]; p.apri(); p.c.x = 4; const s = p.sua(p.a).merce[0]!.oggetto.uid, salvato = p.b.sim.esci(p.a.id)!; expect(p.id()).toBeDefined(); expect(p.compra(p.c, s, 1000).ok).toBe(true);
  p.b.eventi.length = 0; p.b.sim.comando(p.c.id, { t: 'amico', azione: 'elenco' }); expect((p.b.tipo('amici').at(-1) as { amici: RigaAmico[] }).amici[0]).toMatchObject({ nome: 'Aria', stato: 'bancarella', x: 0, z: 0 });
  p.b.eventi.length = 0; const a = p.b.m.giocatori.get(p.b.sim.entra({ t: 'entra', nome: 'Aria', classe: 'guerriero', corpo: 'm', regno: 'solenne' }, salvato))!; expect(a.g!.stato.aurei).toBe(950); expect(p.sua(a).merce.map((v) => v.oggetto.id)).toEqual(['zanna_di_lupo']); expect(p.b.tipo('annuncio')).toContainEqual({ t: 'annuncio', chiave: 'bancarella.mentre_non_ceri', valori: { n: 950 } });
  expect(p.sua(a).vendite).toEqual([{ id: 'spada_1', piu: 0, quanti: 1, aurei: 950 }]); expect(p.di(a, { azione: 'chiudi' }).ok).toBe(true); expect(p.quanti(a, 'zanna_di_lupo')).toBe(30); expect(p.id()).toBeUndefined();
});
test('dopo 24 ore chiude da sola; quello che non entra in borsa aspetta e non si perde', () => {
  const p = porto(); p.apri(); p.vuota(p.a); for (let i = 0; i < 180; i++) p.dai(p.a, 'spada_1'); p.sua(p.a).finoA = p.b.m.adesso() + 2; p.b.eventi.length = 0; p.b.avanza(4); expect(p.id()).toBeUndefined(); expect(p.b.tipo('annuncio').some((e: any) => e.chiave === 'bancarella.finita')).toBe(true);
  expect(p.sua(p.a).merce.map((v) => v.oggetto.id)).toEqual(['spada_1']); expect(p.quanti(p.a, 'zanna_di_lupo')).toBe(20); const u = p.sua(p.a).merce[0]!.oggetto.uid; expect(p.di(p.a, { azione: 'togli', uid: u }).motivo).toBe('borsa_piena'); const w = p.a.g!.stato.borsa.findIndex((o) => o?.id === 'zanna_di_lupo'); expect(p.di(p.a, { azione: 'apri', scritta: 'x', merce: [{ casella: w, quanti: 1, prezzo: 1 }] }).motivo).toBe('bancarella.da_riprendere');
  p.vuota(p.a); expect(p.di(p.a, { azione: 'togli', uid: u }).ok).toBe(true); expect(p.sua(p.a).merce).toEqual([]);
});
test('mentre è aperta si aggiunge, si toglie e si cambia prezzo; chi guarda lo vede subito', () => {
  const p = porto(); p.apri(); p.c.x = 4; p.b.sim.comando(p.c.id, { t: 'interagisci', id: p.id()! }); const u = p.sua(p.a).merce[0]!.oggetto.uid; p.di(p.a, { azione: 'prezzo', uid: u, prezzo: 700 }); expect((p.b.tipo('bancarella').at(-1) as any).merce[0].prezzo).toBe(700);
  expect(p.compra(p.c, u, 1000).motivo).toBe('bancarella.prezzo_cambiato'); expect(p.di(p.a, { azione: 'metti', casella: p.zanne, quanti: 10, prezzo: 50 }).ok).toBe(true); expect(p.sua(p.a).merce).toHaveLength(3); p.di(p.a, { azione: 'togli', uid: u }); expect(p.quanti(p.a, 'spada_1')).toBe(1);
  p.di(p.a, { azione: 'chiudi' }); expect((p.b.tipo('bancarella').at(-1) as any).merce).toBeUndefined(); expect(p.di(p.a, { azione: 'amplia' }).motivo).toBe('non_valida');  // il prezzo dell'ampliamento non è deciso: spento
});
test('Ora del Mercante: a Porto Franco dalle 18 alle 19 italiane la tassa è metà, altrove no', () => {
  const alle = (h: number, min = 0) => Date.UTC(2026, 11, 24, h - 1, min) / 1000; expect([quotaTassa('porto_franco', alle(17, 59)), quotaTassa('porto_franco', alle(18)), quotaTassa('porto_franco', alle(18, 59)), quotaTassa('porto_franco', alle(19)), quotaTassa('colline_aurelia', alle(18, 30))]).toEqual([0.05, 0.025, 0.025, 0.05, 0.05]);
});
test('un regno compra dall\'altro solo a Porto Franco', () => {
  for (const [mappa, si] of [['porto_franco', true], ['colline_aurelia', false]] as const) { const p = porto({ id: mappa, sicure: [{ x: 0, z: 0, raggio: 90 }] }); p.apri(); p.c.x = 4; p.c.regno = 'umbrar'; const r = p.compra(p.c, p.sua(p.a).merce[0]!.oggetto.uid, 1000); expect(si ? r.ok : r.motivo).toBe(si || 'scambio.altro_regno'); }
});
test('il canale riparte: il server rimette la bancarella; il padrone in un altro canale non può toccarla', () => {
  const p = porto(); p.apri(); const st: StatoBancarella = { ...structuredClone(p.sua(p.a)), canale: 1 }, salvato = p.b.sim.salva(p.a.id)!; salvato.stato.bancarella = structuredClone(st);
  const uno = creaSimulazione({ mappa: mappaPiatta({ id: 'porto_franco' }), seme: 3, canale: 1 }); uno.bancarella('Aria', st); expect([...uno.mondo.entita.values()].filter((e) => e.modello.startsWith('bancarella'))).toHaveLength(1); uno.bancarella('Aria', st); expect([...uno.mondo.entita.values()].filter((e) => e.modello.startsWith('bancarella'))).toHaveLength(1);
  const due = creaSimulazione({ mappa: mappaPiatta({ id: 'porto_franco' }), seme: 4, canale: 2 }), id = due.entra({ t: 'entra', nome: 'Aria', classe: 'guerriero', corpo: 'm', regno: 'solenne' }, salvato); expect([...due.mondo.entita.values()].some((e) => e.modello.startsWith('bancarella'))).toBe(false); due.ritira(id);
  due.comando(id, { t: 'bancarella', op: 'q', azione: 'chiudi' }); expect(due.ritira(id)).toContainEqual({ t: 'esito', op: 'q', ok: false, motivo: 'bancarella.altrove' });
});
