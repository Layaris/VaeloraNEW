// Le Incisioni che agiscono su danno abilità, rigenerazione, pozioni, colpi dei giocatori e rallentamenti: quanto promette il numero, tanto succede.
import { expect, test } from 'vitest';
import type { Classe } from '@vaelora/protocol';
import { DATI } from '@vaelora/shared';
import type { Entita } from '../nucleo.ts';
import { banco, eroe, fantoccio, senzaCaso } from './banco.ts';
import { lavoro } from './lavoro.ts';

/** un eroe a cui si cambiano le Incisioni a piacere, come se le portasse addosso */
function inciso(classe: Classe = 'guerriero', via = 'via_lama') {
  const b = banco(), e = senzaCaso(eroe(b, { classe, via, livello: 28, abilita: 10 })), O = b.sim.mondo.s.oggetti, vero = O.bonus.bind(O); let inc: Record<string, number> = {};
  O.bonus = (x) => ({ ...vero(x), incisioni: x === e ? inc : {} });
  const con = (i: typeof inc) => { inc = i; b.sim.mondo.s.giocatore.ricalcola(e); senzaCaso(e); };
  con({}); return { b, e, con, st: e.g!.stato, C: b.sim.mondo.s.combattimento };
}
const nemico = (p: ReturnType<typeof inciso>, z = 2) => fantoccio(p.b, 0, z, { vita: 1e7, livello: 28, velocita: 5 });
const rivale = (p: ReturnType<typeof inciso>, z = 2) => senzaCaso(eroe(p.b, { regno: 'umbrar', livello: 28, x: 0, z, nome: 'Rivale' }));

test('danno abilità %: cresce il danno delle abilità, non quello degli attacchi normali', () => {
  const prova = (i: Record<string, number>) => { const p = inciso(), f = nemico(p); p.con(i); p.b.sim.comando(p.e.id, { t: 'abilita', n: 0, id: 'fendente_sole', dir: 0 }); p.b.passi(2); const abilita = 1e7 - f.vita; f.vita = 1e7; p.b.sim.comando(p.e.id, { t: 'attacca', n: 0, dir: 0 }); p.b.passi(0.8); return { abilita, normale: 1e7 - f.vita }; };
  const senza = prova({}), con = prova({ 'danno abilità %': 13 });
  expect(senza.abilita).toBeGreaterThan(0); expect(senza.normale).toBeGreaterThan(0); expect(con.abilita / senza.abilita).toBeCloseTo(1.13, 2); expect(con.normale).toBe(senza.normale);
});

test('rigenerazione vita % e mana %: il ritmo naturale sale di quel tanto, in pace e in combattimento', () => {
  const R = DATI.regole.combattimento;
  for (const guerra of [false, true]) {
    const torna = (i: Record<string, number>) => { const p = inciso(), f = nemico(p, 30); p.con(i); p.b.passi(1); if (guerra) p.C.infliggi(p.e, f, { coeff: 0.1, tipo: 'normale' }); p.e.vita = 100; p.st.mana = 10; p.b.passi(4); return { vita: (p.e.vita - 100) / p.e.vitaMax / 4, mana: (p.st.mana - 10) / p.st.manaMax / 4 }; };
    const q = guerra ? R.rigenerazioneInCombattimento : R.rigenerazioneFuoriCombattimento, a = torna({}), v = torna({ 'rigenerazione vita %': 20 }), m = torna({ 'rigenerazione mana %': 20 });
    expect(a.vita).toBeCloseTo(q.vita, 4); expect(a.mana).toBeCloseTo(q.mana, 4);
    expect(v.vita).toBeCloseTo(q.vita * 1.2, 4); expect(v.mana).toBeCloseTo(q.mana, 4); expect(m.mana).toBeCloseTo(q.mana * 1.2, 4); expect(m.vita).toBeCloseTo(q.vita, 4);
  }
});

test('effetto pozioni %: la pozione della vita e quella del mana rendono di più, con la stessa ricarica', () => {
  for (const tipo of ['vita', 'mana'] as const) {
    const bevi = (i: Record<string, number>) => {
      const p = inciso(), giu = () => { p.e.vita = 100; p.st.mana = 10; }, quanto = () => (tipo === 'vita' ? p.e.vita - 100 : p.st.mana - 10); p.con(i); p.st.pozioni[tipo] = 5; p.b.passi(1);
      giu(); p.b.passi(4); const naturale = quanto(); giu(); p.b.sim.comando(p.e.id, { t: 'pozione', tipo }); const l = lavoro(p.e).pozione[tipo]; expect(p.st.pozioni[tipo]).toBe(4); p.b.passi(4); return { reso: quanto() - naturale, attesa: l.prontaA - p.b.sim.mondo.ora };
    };
    const senza = bevi({}), con = bevi({ 'effetto pozioni %': 10 }); expect(senza.reso).toBeGreaterThan(0); expect(con.reso / senza.reso).toBeCloseTo(1.1, 2); expect(con.attesa).toBeCloseTo(senza.attesa);
  }
});

test('danni da giocatori -%: vale contro i giocatori e non contro i mostri, e si ferma al tetto del 25%', () => {
  const T = DATI.incisioni.tettiPersonaggio['danni da giocatori -%']; expect(T).toBe(25);
  const p = inciso(), r = rivale(p), f = nemico(p), prende = (da: Entita, i: Record<string, number>) => { p.con(i); p.e.vita = p.e.vitaMax; return p.C.infliggi(da, p.e, { coeff: da.g ? 15 : 5, tipo: 'normale', senzaCritico: true }); };
  const g = prende(r, {}), m = prende(f, {}); expect(g).toBeGreaterThan(0); expect(g).toBeLessThan(p.e.vitaMax * DATI.regole.pvp.tettoColpoSingolo); // sotto il tetto del colpo singolo, che nasconderebbe la riduzione
  expect(prende(r, { 'danni da giocatori -%': 14 }) / g).toBeCloseTo(0.86, 2); expect(prende(f, { 'danni da giocatori -%': 14 })).toBe(m);
  expect(prende(r, { 'danni da giocatori -%': 900 }) / g).toBeCloseTo(1 - T / 100, 2);
});

test('durata rallentamenti -%: accorcia i rallentamenti e lascia stare gli altri effetti', () => {
  const dura = (id: string, i: Record<string, number>) => { const p = inciso(), f = nemico(p); p.con(i); expect(p.C.effetto(p.e, { id, durata: 2, valore: 0.4, da: f })).toBe(true); return p.e.effetti.find((x) => x.id === id)!.finoA - p.b.sim.mondo.ora; };
  expect(dura('rallentamento', {})).toBeCloseTo(2); expect(dura('rallentamento', { 'durata rallentamenti -%': 20 })).toBeCloseTo(1.6); expect(dura('stordimento', { 'durata rallentamenti -%': 20 })).toBeCloseTo(dura('stordimento', {}));
  expect(dura('rallentamento', { 'durata rallentamenti -%': 20, 'resistenza ai controlli %': 15 })).toBeCloseTo(2 * 0.8 * 0.85);
});
