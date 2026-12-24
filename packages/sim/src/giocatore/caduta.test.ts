// Farsi rialzare da un compagno e la Lacrima dell'Eco (docs/02.5, 06.7).
import { expect, test } from 'vitest';
import type { Evento } from '@vaelora/protocol';
import { lavoro } from '../combattimento/lavoro.ts';
import { banco, type Banco } from '../mondo/banco.ts';
import type { Entita } from '../nucleo.ts';

const cade = (b: Banco, e: Entita, da?: Entita) => b.m.s.combattimento.infliggi(da ?? b.mostri()[0]!, e, { coeff: 0, tipo: 'normale', fisso: 1e9, senzaCritico: true });
const esiti = (b: Banco, op: string) => b.tipo('esito').filter((x) => x.op === op) as Extract<Evento, { t: 'esito' }>[];
function scena(livello = 20) {
  const b = banco(); b.immortali = false; const a = b.giocatore(0, 0, livello, 'Alba'), c = b.giocatore(2, 0, livello, 'Bruno'); b.m.s.mostri.crea('volpe_rossa', 300, 300); b.avanza(0.1);
  for (const e of [a, c]) { e.g!.stato.espPerSalire = 100_000; e.g!.stato.esp = 50_000; }
  return { b, a, c, rialza: () => b.sim.comando(a.id, { t: 'rialza', chi: c.id }) };
}
const calma = (b: Banco) => { for (const g of b.m.giocatori.values()) { g.ultimoScontro = -999; } };

test('un compagno rialza in 5 secondi, fermo e fuori dal combattimento; si torna in piedi dov\'era, deboli', () => {
  const { b, a, c, rialza } = scena(); rialza(); expect(esiti(b, 'rialza').at(-1)!.motivo).toBe('rialza.in_piedi');
  cade(b, c); expect(c.morto).toBe(true); a.ultimoScontro = b.m.ora; rialza(); expect(esiti(b, 'rialza').at(-1)!.motivo).toBe('in_combattimento'); calma(b);
  a.x = 10; rialza(); expect(esiti(b, 'rialza').at(-1)!.motivo).toBe('lontano'); a.x = 0;
  rialza(); expect(b.tipo('effetto').filter((x) => x.id === 'rialza' && x.attivo).map((x) => [x.su, x.durata])).toEqual([[a.id, 5], [c.id, 5]]); b.avanza(4.8); expect(c.morto).toBe(true); b.avanza(0.3);
  expect(c.morto).toBe(false); expect([c.x, c.z]).toEqual([2, 0]); expect(c.vita).toBeLessThan(c.vitaMax * 0.35); expect(b.m.s.combattimento.ha(c, 'debolezza')).toBe(true); expect(esiti(b, 'rialza').at(-1)).toMatchObject({ ok: true, dati: { nome: 'Bruno' } });
});
test('muoversi, essere colpiti o il compagno che va al villaggio interrompono; due insieme non si può; l\'altro regno no', () => {
  const { b, a, c, rialza } = scena(); const d = b.giocatore(3, 0, 20, 'Carla'); cade(b, c); calma(b);
  rialza(); b.sim.comando(d.id, { t: 'rialza', chi: c.id }); expect(esiti(b, 'rialza').at(-1)!.motivo).toBe('rialza.gia'); b.avanza(1); a.x = 1; b.avanza(0.1); expect(esiti(b, 'rialza').at(-1)!.motivo).toBe('canto.interrotto');
  rialza(); b.avanza(1); a.ultimoScontro = b.m.ora; b.avanza(0.1); expect(esiti(b, 'rialza').at(-1)!.motivo).toBe('canto.interrotto'); calma(b);
  b.sim.comando(d.id, { t: 'rialza', chi: c.id }); b.avanza(1); b.sim.comando(c.id, { t: 'rialzati', dove: 'villaggio' }); b.avanza(6); expect(esiti(b, 'rialza').filter((x) => x.ok)).toEqual([]); expect(lavoro(c).rialzi).toBe(0);
  c.regno = 'umbrar'; c.x = 2; c.z = 0; cade(b, c); calma(b); rialza(); expect(esiti(b, 'rialza').at(-1)!.motivo).toBe('rialza.altro_regno');
  c.regno = 'solenne'; rialza(); b.avanza(1); b.sim.esci(c.id); b.avanza(6); expect(esiti(b, 'rialza').at(-1)!.motivo).toBe('canto.interrotto');
});
test('tre volte per scontro: finché qualcuno del gruppo combatte non se ne aggiunge una quarta', () => {
  const { b, a, c, rialza } = scena(); const d = b.giocatore(50, 0, 20, 'Dora'); for (const g of [c, d]) { b.sim.comando(a.id, { t: 'gruppo', azione: 'invita', chi: g.id }); b.sim.comando(g.id, { t: 'gruppo', azione: 'accetta', chi: a.id }); }
  const lotta = () => { d.ultimoScontro = b.m.ora; };
  for (let k = 0; k < 3; k++) { cade(b, c); a.ultimoScontro = -999; rialza(); b.avanza(5.2, lotta); expect(c.morto).toBe(false); c.g!.invulnerabileFinoA = 0; }
  cade(b, c); a.ultimoScontro = -999; rialza(); expect(esiti(b, 'rialza').at(-1)!.motivo).toBe('rialza.troppe');
  b.avanza(0.1, lotta); b.sim.comando(c.id, { t: 'rialzati', dove: 'villaggio' }); calma(b); b.avanza(12); expect(lavoro(c).rialzi).toBe(0);   // scontro finito: si riparte da zero
});
test('Lacrima dell\'Eco: accesa, la prossima caduta contro un mostro non toglie esperienza e la spegne', () => {
  const { b, c } = scena(), st = c.g!.stato, dai = (n: number) => b.m.s.oggetti.dai(c, b.m.s.oggetti.crea('lacrima_dell_eco', { quanti: n })), usa = (op: string) => { b.sim.comando(c.id, { t: 'usa', op, casella: st.borsa.findIndex((o) => o?.id === 'lacrima_dell_eco') }); return esiti(b, op).at(-1)!; }, ne = () => st.borsa.reduce((s, o) => s + (o?.id === 'lacrima_dell_eco' ? o.quanti : 0), 0);
  dai(3); expect(usa('a').ok).toBe(true); expect([st.lacrima, ne()]).toEqual([true, 2]); expect(usa('b').motivo).toBe('gia_attivo'); expect(ne()).toBe(2);
  b.m.s.combattimento.effetto(c, { id: 'x', durata: 1, da: c }); cade(b, c); expect(st.esp).toBe(50_000); expect(st.lacrima).toBeUndefined(); expect(b.tipo('annuncio').some((x) => x.chiave === 'lacrima.usata')).toBe(true);
  expect(usa('c').motivo).toBe('lacrima.niente'); b.sim.comando(c.id, { t: 'rialzati', dove: 'villaggio' }); b.avanza(4);
  // spenta: la caduta toglie il 2%, e usandola a terra torna tutto subito
  cade(b, c); expect(st.esp).toBe(48_000); const salvato = JSON.parse(JSON.stringify(b.sim.salva(c.id))); expect(salvato.extra.eco.adesso).toBe(true);
  expect(usa('d')).toMatchObject({ ok: true, dati: { torna: 2000 } }); expect([st.esp, ne(), lavoro(c).eco]).toEqual([50_000, 1, null]); b.sim.comando(c.id, { t: 'usa', op: 'e', casella: st.borsa.findIndex((o) => o?.id === 'lacrima_dell_eco') }); expect(ne()).toBe(1);
  // in piedi non ridà più niente: resta l'Eco da andare a toccare
  b.sim.comando(c.id, { t: 'rialzati', dove: 'villaggio' }); b.avanza(4); cade(b, c); b.sim.comando(c.id, { t: 'rialzati', dove: 'villaggio' }); expect(lavoro(c).eco?.adesso).toBeUndefined(); expect(lavoro(c).eco?.persa).toBe(2000);
});
test('Lacrima dell\'Eco: battuti da un giocatore non si consuma; da terra non si usa altro', () => {
  const { b, a, c } = scena(), st = c.g!.stato; b.m.s.oggetti.dai(c, b.m.s.oggetti.crea('tonico_del_cervo')); st.lacrima = true; a.regno = 'umbrar'; for (let k = 0; k < 50 && !c.morto; k++) b.m.s.combattimento.infliggi(a, c, { coeff: 0, tipo: 'normale', fisso: 1e9, senzaCritico: true }); expect(c.morto).toBe(true); expect([st.lacrima, st.esp]).toEqual([true, 50_000]);
  b.sim.comando(c.id, { t: 'usa', op: 't', casella: st.borsa.findIndex((o) => o?.id === 'tonico_del_cervo') }); expect(esiti(b, 't').at(-1)!.motivo).toBe('morto');
});
