import { expect, test } from 'vitest';
import { type Classe, type Evento } from '@vaelora/protocol';
import type { Entita } from '../nucleo.ts';
import { costoCambioVia } from '../giocatore/index.ts';
import { banco, type Banco, eroe, fantoccio, senzaCaso } from './banco.ts';
import { ABILITA } from './interprete.ts';
import { lavoro } from './lavoro.ts';
import { VARIANTI, variantePronta } from './varianti.ts';

type Colpo = Extract<Evento, { t: 'colpo' }>;
const colpi = (ev: Evento[]) => ev.filter((x): x is Colpo => x.t === 'colpo' && x.tipo !== 'dot' && x.tipo !== 'cura');
const lancia = (b: Banco, e: Entita, id: string, altro: object = {}) => b.sim.comando(e.id, { t: 'abilita', n: 0, id, dir: 0, ...altro });
const esito = (b: Banco, e: Entita) => b.eventi(e).filter((x): x is Extract<Evento, { t: 'esito' }> => x.t === 'esito').at(-1);
const scegli = (b: Banco, e: Entita, abilita: string, quale: 0 | 1) => { b.sim.comando(e.id, { t: 'variante', op: 'v-' + abilita + quale, abilita, quale }); return esito(b, e); };
/** livello 45, tutte le abilità al grado B; con variante = quale la usa subito */
function pronto(classe: Classe, via: string, id?: string, quale?: 0 | 1) {
  const b = banco(), e = eroe(b, { classe, via, livello: 28, abilita: 10 }); for (const a of e.g!.stato.abilita) if (ABILITA.get(a.id)!.via) a.grado = 'B';
  b.sim.mondo.s.giocatore.ricalcola(e); senzaCaso(e); b.eventi(e); if (id !== undefined) expect(scegli(b, e, id, quale!)?.ok).toBe(true); return { b, e, C: b.sim.mondo.s.combattimento, st: e.g!.stato };
}
const bersaglio = (b: Banco, x: number, z: number) => fantoccio(b, x, z, { vita: 1e7, livello: 28, velocita: 5 });
const danno = (f: Entita) => 1e7 - f.vita;
/** rapporto tra il danno con la variante e quello senza, sullo stesso bersaglio */
function rapporto(classe: Classe, via: string, id: string, quale: 0 | 1, z: number, sec = 5) { const prova = (v: boolean) => { const { b, e } = v ? pronto(classe, via, id, quale) : pronto(classe, via), f = bersaglio(b, 0, z); e.attacco *= 100; /* danni grandi: l'arrotondamento di ogni colpo non conta */ lancia(b, e, id, { bersaglio: f.id, punto: { x: 0, z } }); b.passi(sec); return danno(f); }; return prova(true) / prova(false); }

test('le varianti si leggono dai dati: ogni abilità di Via ne ha due, sono tutte pronte', () => {
  expect(VARIANTI.size).toBe(40); const pronte = [...VARIANTI].flatMap(([id, v]) => v.map((a, i) => [id, i, !!a] as const)); expect(pronte.length).toBe(80); expect(pronte.filter((x) => x[2]).length).toBe(80);
  for (const [id, i, si] of pronte) if (si) expect(JSON.stringify(VARIANTI.get(id)![i])).not.toBe(JSON.stringify(ABILITA.get(id)));      // una variante pronta cambia davvero qualcosa
});
test('si sceglie solo dal grado B, fuori dal combattimento', () => {
  const { b, e, st } = pronto('guerriero', 'via_lama'), v = st.abilita.find((a) => a.id === 'ruota_tempesta')!;
  expect(scegli(b, e, 'ruota_tempesta', 0)).toMatchObject({ ok: true, op: 'v-ruota_tempesta0' }); expect(v.variante).toBe(0);
  v.grado = 'C'; expect(scegli(b, e, 'ruota_tempesta', 0)?.motivo).toBe('grado'); v.grado = 'B'; expect(variantePronta('furia_guerriera', 1)).toBe(true); expect(variantePronta('furia_guerriera', 2)).toBe(false);
  expect(scegli(b, e, 'tempesta', 0)?.motivo).toBe('non_tua'); expect(scegli(b, e, 'colpo_spaccaguardia', 0)?.motivo).toBe('non_tua'); expect(scegli(b, e, 'constructor', 0)?.motivo).toBe('non_tua'); expect(scegli(b, e, 'ruota_tempesta', 7 as 1)?.motivo).toBe('non_valida');
  const f = bersaglio(b, 0, 2); b.sim.comando(e.id, { t: 'attacca', n: 0, dir: 0 }); b.passi(1); expect(f.vita).toBeLessThan(1e7); b.eventi(e); expect(scegli(b, e, 'ruota_tempesta', 0)?.motivo).toBe('in_combattimento');
});
test('attacchi: raggio, danno, ricarica, forma', () => {
  expect(rapporto('guerriero', 'via_lama', 'ruota_tempesta', 0, 2)).toBeCloseTo(0.88, 2); expect(rapporto('sciamana', 'via_fulmine', 'tempesta', 1, 8)).toBeCloseTo(1.2, 1); expect(rapporto('ninja', 'via_pugnale', 'lame_gemelle', 1, 3)).toBeCloseTo(0.9, 2); expect(rapporto('ninja', 'via_arco', 'raffica', 0, 6)).toBeCloseTo(0.9, 1);
  let p = pronto('guerriero', 'via_lama', 'ruota_tempesta', 0), f = bersaglio(p.b, 0, 5.3); lancia(p.b, p.e, 'ruota_tempesta'); p.b.passi(2); expect(danno(f)).toBeGreaterThan(0);
  p = pronto('eclissario', 'via_lama_oscura', 'balzo_infernale', 1); expect(p.st.abilita.find((a) => a.id === 'balzo_infernale')!.ricarica).toBe(ABILITA.get('balzo_infernale')!.ricarica - 3); const ora = p.b.sim.mondo.ora; lancia(p.b, p.e, 'balzo_infernale', { punto: { x: 0, z: 5 } }); expect(p.st.abilita.find((a) => a.id === 'balzo_infernale')!.prontaA - ora).toBeCloseTo(8);
  p = pronto('guerriero', 'via_scudo', 'pestone_sismico', 0); f = bersaglio(p.b, 0, 9.5); const dietro = bersaglio(p.b, 0, -3); lancia(p.b, p.e, 'pestone_sismico'); p.b.passi(2); expect(danno(f)).toBeGreaterThan(0); expect(danno(dietro)).toBe(0);
  p = pronto('guerriero', 'via_scudo', 'affondo_ruggente', 0); bersaglio(p.b, 0, 2); f = bersaglio(p.b, 3, 2); lancia(p.b, p.e, 'affondo_ruggente'); p.b.passi(2); expect(danno(f)).toBeGreaterThan(0);
});
test('attacchi: difesa giù, silenzio, segno, attirare, mana e vita ripresi', () => {
  let p = pronto('guerriero', 'via_lama', 'carica_leone', 1), f = bersaglio(p.b, 0, 6); lancia(p.b, p.e, 'carica_leone'); p.b.passi(1); expect(p.C.ha(f, 'difesa_giu')).toBe(true);
  p = pronto('sciamana', 'via_fulmine', 'lancia_luce', 0); f = bersaglio(p.b, 0, 6); const prima = p.C.infliggi(p.e, f, { coeff: 20, tipo: 'normale', senzaCritico: true }); lancia(p.b, p.e, 'lancia_luce'); p.b.passi(1); expect(p.C.infliggi(p.e, f, { coeff: 20, tipo: 'normale', senzaCritico: true }) / prima).toBeCloseTo(1.08, 2);
  p = pronto('ninja', 'via_arco', 'freccia_perforante', 1); f = bersaglio(p.b, 0, 8); const g = bersaglio(p.b, 0, 12); lancia(p.b, p.e, 'freccia_perforante'); p.b.passi(1.5); expect(f.z).toBeCloseTo(4); expect(g.z).toBe(12);
  p = pronto('guerriero', 'via_scudo', 'urlo_guerra', 0); f = bersaglio(p.b, 0, 4); lancia(p.b, p.e, 'urlo_guerra'); p.b.passi(1); expect(f.z).toBeLessThan(4);
  p = pronto('guerriero', 'via_scudo', 'affondo_ruggente', 1); for (let i = 0; i < 5; i++) bersaglio(p.b, i * 0.6 - 1.2, 2.5); p.e.vita = 100; lancia(p.b, p.e, 'affondo_ruggente'); p.b.passi(1); expect((p.e.vita - 100) / p.e.vitaMax).toBeGreaterThan(0.089); expect((p.e.vita - 100) / p.e.vitaMax).toBeLessThan(0.1);
  p = pronto('eclissario', 'via_eclissi', 'spiriti_vendicativi', 1); const r = eroe(p.b, { regno: 'umbrar', livello: 28, x: 0, z: 6 }); lancia(p.b, p.e, 'spiriti_vendicativi', { bersaglio: r.id }); p.b.passi(0.4); expect(p.C.ha(r, 'silenzio')).toBe(true); p.b.passi(0.7); expect(p.C.ha(r, 'silenzio')).toBe(false);
  p = pronto('eclissario', 'via_lama_oscura', 'artiglio_spettrale', 1); const s = eroe(p.b, { regno: 'umbrar', livello: 28, x: 0, z: 3 }); p.st.mana = 100; lancia(p.b, p.e, 'artiglio_spettrale'); const m = p.st.mana; p.b.passi(0.4); expect(p.st.mana - m).toBeGreaterThan(s.g!.stato.manaMax * 0.029);
  p = pronto('ninja', 'via_pugnale', 'pioggia_lame', 1); p.b.sim.comando(p.e.id, { t: 'muovi', n: 1, dx: 0, dz: 1, x: 0, z: 0 }); lancia(p.b, p.e, 'pioggia_lame'); p.b.passi(1); expect(p.e.z).toBeGreaterThan(p.e.velocita * 0.9);
});
test('potenziamenti e cure: i numeri della variante, da soli e col gruppo', () => {
  let p = pronto('guerriero', 'via_lama', 'furia_guerriera', 0), d = p.e.difesa; lancia(p.b, p.e, 'furia_guerriera'); p.b.passi(0.6); expect(p.e.difesa).toBe(d); expect(lavoro(p.e).b.velocitaAttacco).toBeCloseTo(0.17 * 2 / 3);
  p = pronto('eclissario', 'via_lama_oscura', 'guscio_ombra', 0); d = p.e.difesa; lancia(p.b, p.e, 'guscio_ombra'); p.b.passi(0.6); expect(p.e.difesa / d).toBeCloseTo(1 + 0.175 / 2); expect(lavoro(p.e).b.riflesso).toBeCloseTo(0.16);
  p = pronto('eclissario', 'via_eclissi', 'patto_sangue', 1); const v = p.e.vita, a = p.e.attacco; lancia(p.b, p.e, 'patto_sangue'); p.b.passi(0.6); expect(p.e.vita).toBe(v); expect(p.e.attacco / a).toBeCloseTo(1 + 0.215 * 2 / 3);
  p = pronto('ninja', 'via_pugnale', 'velo_notte', 0); lancia(p.b, p.e, 'velo_notte'); p.b.passi(5); expect(p.C.ha(p.e, 'velo')).toBe(true); p.b.passi(1); expect(p.C.ha(p.e, 'velo')).toBe(false);
  const insieme = (b: Banco, e: Entita) => { const x = eroe(b, { livello: 28, x: 5, z: 0, nome: 'Amico' }); b.sim.comando(e.id, { t: 'gruppo', azione: 'invita', chi: x.id }); b.passi(0.1); b.sim.comando(x.id, { t: 'gruppo', azione: 'accetta', chi: e.id }); b.passi(0.1); return x; };
  p = pronto('guerriero', 'via_lama', 'lama_ardente', 0); let x = insieme(p.b, p.e), ax = x.attacco; lancia(p.b, p.e, 'lama_ardente'); p.b.passi(0.6); expect(x.attacco / ax).toBeCloseTo(1 + 0.17 / 2);
  p = pronto('sciamana', 'via_fulmine', 'fonte_vita', 0); x = insieme(p.b, p.e); x.vita = p.e.vita = 100; lancia(p.b, p.e, 'fonte_vita'); p.b.passi(0.4); for (const y of [x, p.e]) expect((y.vita - 100) / y.vitaMax).toBeCloseTo(0.15, 1);
  p = pronto('sciamana', 'via_fulmine', 'ali_seta', 1); x = insieme(p.b, p.e); for (const y of [x, p.e]) p.C.effetto(y, { id: 'rallentamento', durata: 60, valore: 0.4 }); lancia(p.b, p.e, 'ali_seta'); p.b.passi(0.6); for (const y of [x, p.e]) expect(p.C.ha(y, 'rallentamento')).toBe(false);
});
test('cambio di Via dopo il 30: costa Aurei, serve la chiave, la stessa chiave non paga due volte', () => {
  const b = banco(), e = eroe(b, { livello: 40, via: 'via_lama' }), st = e.g!.stato, costo = costoCambioVia(40), chiedi = (id: string, op?: string) => { b.eventi(e); b.sim.comando(e.id, { t: 'via', id, op }); return esito(b, e); }; expect(costo).toBe(80000); expect(costoCambioVia(30)).toBe(0); expect(st.via).toBe('via_lama');
  expect(chiedi('via_scudo')?.motivo).toBe('op_mancante'); st.aurei = costo - 1; expect(chiedi('via_scudo', 'a')?.motivo).toBe('aurei'); expect(st.aurei).toBe(costo - 1); st.aurei = costo * 3; st.abilita.find((a) => a.id === 'ruota_tempesta')!.variante = 0;
  expect(chiedi('via_scudo', 'b')).toMatchObject({ ok: true, op: 'b' }); expect(st.via).toBe('via_scudo'); expect(st.aurei).toBe(costo * 2); expect(st.abilita.every((a) => a.variante === undefined)).toBe(true);
  expect(chiedi('via_lama', 'c')?.ok).toBe(true); expect(chiedi('via_scudo', 'b')?.ok).toBe(true); expect(st.via).toBe('via_lama'); expect(st.aurei).toBe(costo);          // 'b' era già stata fatta: non si ripaga
  const s = JSON.parse(JSON.stringify(b.sim.mondo.s.giocatore.salva(e))), c = banco(), e2 = c.sim.mondo.giocatori.get(c.sim.entra({ t: 'entra', nome: 'Prova', classe: 'guerriero', corpo: 'm', regno: 'solenne' }, s))!; c.sim.comando(e2.id, { t: 'via', id: 'via_scudo', op: 'b' }); expect(e2.g!.stato.aurei).toBe(costo); expect(e2.g!.stato.via).toBe('via_lama');
});
