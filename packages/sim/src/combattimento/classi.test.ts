// Gli effetti particolari di Ninja, Eclissario e Sciamana, uno per uno: ogni abilità fa quello che dice la sua descrizione.
import { expect, test } from 'vitest';
import { type Classe, type Evento } from '@vaelora/protocol';
import { DATI } from '@vaelora/shared';
import type { Entita } from '../nucleo.ts';
import { banco, type Banco, eroe, fantoccio, senzaCaso } from './banco.ts';
import { ABILITA, valoreDi } from './interprete.ts';
import { lavoro } from './lavoro.ts';

const lancia = (b: Banco, e: Entita, id: string, dir = 0, altro: object = {}) => b.sim.comando(e.id, { t: 'abilita', n: 0, id, dir, ...altro });
const colpi = (ev: Evento[], tipo?: string) => ev.filter((x): x is Extract<Evento, { t: 'colpo' }> => x.t === 'colpo' && (!tipo || x.tipo === tipo));
const pronto = (classe: Classe, via: string, livello = 12, seme = 1) => { const b = banco({}, seme), e = senzaCaso(eroe(b, { classe, via, livello, abilita: 1 })); b.passi(0.1); b.eventi(e); return { b, e, C: b.sim.mondo.s.combattimento }; };
const rivale = (b: Banco, z: number, opz: object = {}) => senzaCaso(eroe(b, { regno: 'umbrar', livello: 20, x: 0, z, nome: 'Rivale', ...opz }));
const bersaglio = (b: Banco, x: number, z: number) => fantoccio(b, x, z, { vita: 1e6, livello: 12, velocita: 5 });
const bonus = (id: string, stat: string, livello = 1) => valoreDi(ABILITA.get(id)!.bonus.find((x) => x.stat === stat)!.valori, livello, null);
/** mette due giocatori nello stesso gruppo coi comandi veri */
const insieme = (b: Banco, a: Entita, c: Entita) => { b.sim.comando(a.id, { t: 'gruppo', azione: 'invita', chi: c.id }); b.passi(0.1); b.sim.comando(c.id, { t: 'gruppo', azione: 'accetta', chi: a.id }); b.passi(0.1); expect(b.sim.mondo.s.gruppo.membri(a).length).toBe(2); };

// ---------------------------------------------------------------- Ninja
test('Lame Gemelle e Pioggia di Lame: cinque tagli davanti, otto tutto intorno', () => {
  let p = pronto('ninja', 'via_pugnale'), davanti = bersaglio(p.b, 0, 3), dietro = bersaglio(p.b, 0, -3); lancia(p.b, p.e, 'lame_gemelle'); p.b.passi(1.5); expect(colpi(p.b.eventi(p.e)).length).toBe(5); expect(dietro.vita).toBe(1e6);
  p = pronto('ninja', 'via_pugnale'); davanti = bersaglio(p.b, 0, 4); dietro = bersaglio(p.b, 0, -4); lancia(p.b, p.e, 'pioggia_lame'); p.b.passi(2); const v = colpi(p.b.eventi(p.e)); expect(v.filter((x) => x.a === davanti.id).length).toBe(8); expect(v.filter((x) => x.a === dietro.id).length).toBe(8);
});
test('Passo d\'Ombra: riappare alle spalle e il critico sale del 30%', () => {
  let critici = 0; const N = 300;
  for (let s = 1; s <= N; s++) {
    const { b, e } = pronto('ninja', 'via_pugnale', 5, s), f = bersaglio(b, 0, 8); f.dir = Math.PI; lancia(b, e, 'passo_ombra'); b.passi(0.4); const ev = b.eventi(e); critici += colpi(ev)[0].critico ? 1 : 0;
    if (s === 1) { expect(e.z).toBeGreaterThan(8); expect(e.z).toBeLessThan(10); expect(Math.abs(e.dir)).toBeCloseTo(Math.PI); expect(ev.some((x) => x.t === 'correggi')).toBe(true); }
  }
  expect(critici / N).toBeGreaterThan(0.22); expect(critici / N).toBeLessThan(0.38);
  const { b, e } = pronto('ninja', 'via_pugnale'); lancia(b, e, 'passo_ombra'); expect(b.eventi(e).some((x) => x.t === 'esito' && x.motivo === 'nessun_bersaglio')).toBe(true); expect(e.g!.stato.mana).toBe(e.g!.stato.manaMax);
});
test('Velo della Notte: critico e corsa, e per 3 secondi nessuno lo aggancia', () => {
  const { b, e, C } = pronto('ninja', 'via_pugnale', 20), v = e.velocita, r = rivale(b, 6), mira = () => { b.passi(1); b.sim.comando(r.id, { t: 'attacca', n: 0, dir: Math.PI * 0.9 }); return Math.abs(Math.abs(r.dir) - Math.PI) < 0.01; };
  e.z = 4; expect(mira()).toBe(true); lancia(b, e, 'velo_notte', Math.PI); b.passi(0.5); expect(C.ha(e, 'velo')).toBe(true); expect(e.critico).toBeGreaterThanOrEqual(0.06); expect(e.velocita / v).toBeCloseTo(1.08); expect(mira()).toBe(false); b.passi(2.5); expect(C.ha(e, 'velo')).toBe(false); expect(mira()).toBe(true);
});
test('Veleno Lunare: i colpi base avvelenano, 2% dell\'attacco al secondo per 5 secondi, e rubano vita', () => {
  const { b, e, C } = pronto('ninja', 'via_pugnale'), f = bersaglio(b, 0, 1.5); lancia(b, e, 'veleno_lunare'); b.passi(0.6); e.critico = 0; e.vita = 100; b.eventi(e); b.sim.comando(e.id, { t: 'attacca', n: 0, dir: 0 }); b.passi(0.3);
  const d = colpi(b.eventi(e))[0].danno; expect(C.ha(f, 'veleno')).toBe(true); expect(e.vita).toBeGreaterThan(100 + d * 0.02); b.passi(6); const dot = colpi(b.eventi(e), 'dot'); expect(dot.length).toBe(5); expect(dot[0].danno).toBe(Math.max(1, Math.round(e.attacco * 0.02)));
});
test('Freccia Perforante: attraversa tutti e ignora il 20% della difesa', () => {
  const { b, e } = pronto('ninja', 'via_arco'), v = [3, 8, 14].map((z) => bersaglio(b, 0, z)), fuori = bersaglio(b, 3, 8); lancia(b, e, 'freccia_perforante'); b.passi(1.5);
  const giusto = 2.6 * e.attacco * e.attacco / (e.attacco + v[0].difesa * 0.8); for (const f of v) expect(Math.abs(1e6 - f.vita - giusto)).toBeLessThan(1); expect(fuori.vita).toBe(1e6);
});
test('Cielo di Frecce: sei scariche in 3 secondi dove si è scelto, e rallenta del 25%', () => {
  const { b, e, C } = pronto('ninja', 'via_arco'), f = bersaglio(b, 5, 9); lancia(b, e, 'cielo_frecce', 0, { punto: { x: 5, z: 9 } }); b.passi(1); expect(C.velocita(f)).toBeCloseTo(5 * 0.75); b.passi(3); expect(colpi(b.eventi(e)).length).toBe(6);
  const g = pronto('ninja', 'via_arco'); const h = bersaglio(g.b, 0, 40); lancia(g.b, g.e, 'cielo_frecce', 0, { punto: { x: 0, z: 40 } }); g.b.passi(4); expect(h.vita).toBe(1e6);      // oltre i 14 metri non arriva
});
test('Raffica: chi sta al centro prende tutte le frecce, gli altri meno', () => { const { b, e } = pronto('ninja', 'via_arco'), c = bersaglio(b, 0, 6), l = bersaglio(b, 2, 6); lancia(b, e, 'raffica', 0, { bersaglio: c.id }); b.passi(1); const v = colpi(b.eventi(e)); expect(v.filter((x) => x.a === c.id).length).toBe(5); expect(v.filter((x) => x.a === l.id).length).toBe(3); });
test('Occhio del Falco: due metri di portata in più; Respiro del Vento: metà effetto al gruppo', () => {
  const { b, e } = pronto('ninja', 'via_arco'), amico = eroe(b, { livello: 12, x: 5, z: 0, nome: 'Amico' }), lontano = eroe(b, { livello: 12, x: 60, z: 0, nome: 'Lontano' }); insieme(b, e, amico);
  const O = b.sim.mondo.s.oggetti, vero = O.bonus.bind(O); O.bonus = (x) => ({ ...vero(x), arma: { tipo: 'arco', livello: 12, piu: 0 } }); b.sim.mondo.s.giocatore.ricalcola(e);
  const p = lavoro(e).arma.portata, f = bersaglio(b, 0, p + 1.8), tira = () => { b.sim.comando(e.id, { t: 'attacca', n: 0, dir: 0 }); b.passi(1.2); };
  expect(p).toBe(14); tira(); expect(f.vita).toBe(1e6); lancia(b, e, 'occhio_falco'); b.passi(0.6); tira(); expect(f.vita).toBeLessThan(1e6);
  const v = amico.velocita; lancia(b, e, 'respiro_vento'); b.passi(0.6); expect(lavoro(e).b.velocitaAttacco).toBeCloseTo(0.08); expect(amico.velocita / v).toBeCloseTo(1.04); expect(lavoro(amico).b.velocitaAttacco).toBeCloseTo(0.04); expect(lontano.effetti.length).toBe(0);
});

// ---------------------------------------------------------------- Eclissario
test('Artiglio Spettrale brucia il 3% del mana ai nemici', () => { const { b, e } = pronto('eclissario', 'via_lama_oscura', 20), r = rivale(b, 3), prima = r.g!.stato.mana; lancia(b, e, 'artiglio_spettrale'); b.passi(0.35); expect(prima - r.g!.stato.mana).toBeGreaterThan(r.g!.stato.manaMax * 0.02); expect(prima - r.g!.stato.mana).toBeLessThanOrEqual(r.g!.stato.manaMax * 0.03 + 0.01); });
test('Balzo Infernale: si arriva sul punto scelto e chi è sotto rallenta del 30%', () => { const { b, e, C } = pronto('eclissario', 'via_lama_oscura'), f = bersaglio(b, 1, 9); lancia(b, e, 'balzo_infernale', 0, { punto: { x: 0, z: 9 } }); b.passi(0.9); expect(e.z).toBeCloseTo(9, 1); expect(C.velocita(f)).toBeCloseTo(3.5); });
test('Esplosione d\'Ombra: una volta su quattro toglie un potenziamento, mai un altro effetto', () => {
  let tolti = 0; const N = 200;
  for (let s = 1; s <= N; s++) { const { b, e, C } = pronto('eclissario', 'via_lama_oscura', 20, s), r = rivale(b, 3); C.effetto(r, { id: 'tonico_del_cervo', durata: 99, stat: { corsa: 0.1 }, da: r }); C.effetto(r, { id: 'lama_ardente', durata: 60, stat: { attacco: 0.1 }, da: r }); const a = r.attacco; lancia(b, e, 'esplosione_ombra'); b.passi(0.5); if (!C.ha(r, 'lama_ardente')) { tolti++; expect(r.attacco).toBeLessThan(a); } expect(C.ha(r, 'tonico_del_cervo')).toBe(true); }
  expect(tolti / N).toBeGreaterThan(0.17); expect(tolti / N).toBeLessThan(0.33);
});
test('Lama Vorace ruba vita, Guscio d\'Ombra restituisce il danno, Velo di Perla ridà vita, Patto dell\'Alba costa il 5%', () => {
  let p = pronto('eclissario', 'via_lama_oscura'), f = bersaglio(p.b, 0, 2); lancia(p.b, p.e, 'lama_vorace'); p.b.passi(0.6); p.e.critico = 0; p.e.vita = 100; const d = p.C.infliggi(p.e, f, { coeff: 5, tipo: 'normale' }); expect(p.e.vita - 100).toBeCloseTo(d * bonus('lama_vorace', 'furtoVita'));
  lancia(p.b, p.e, 'guscio_ombra'); p.b.passi(0.6); p.e.vita = p.e.vitaMax; const v = f.vita, subito = p.C.infliggi(f, p.e, { coeff: 3, tipo: 'normale' }); expect(v - f.vita).toBe(Math.max(1, Math.round(subito * bonus('guscio_ombra', 'riflesso'))));
  p = pronto('eclissario', 'via_eclissi'); const vita = p.e.vita, a = p.e.attacco; lancia(p.b, p.e, 'patto_sangue'); p.b.passi(0.35); expect(vita - p.e.vita).toBeGreaterThan(p.e.vitaMax * 0.045); expect(vita - p.e.vita).toBeLessThan(p.e.vitaMax * 0.055); expect(p.e.attacco / a).toBeCloseTo(1.1); p.b.passi(0.5);
  lancia(p.b, p.e, 'velo_cinereo'); p.b.passi(0.6); expect(lavoro(p.e).b.vitaAlSecondo).toBeCloseTo(0.003);
});
test('Schegge di luce: la Via dell\'Alba colpisce da 11 metri anche col colpo base', () => { const { b, e } = pronto('eclissario', 'via_eclissi'), f = bersaglio(b, 0, 10.5); expect(lavoro(e).arma.portata).toBe(11); b.sim.comando(e.id, { t: 'attacca', n: 0, dir: 0 }); b.passi(1); expect(f.vita).toBeLessThan(1e6); });
test('Schegge di luce: la mossa porta il suo nome a chi colpisce e a chi guarda, il danno resta "base" e le altre armi non cambiano', () => {
  const { b, e } = pronto('eclissario', 'via_eclissi'); bersaglio(b, 0, 10.5); const chiGuarda = rivale(b, -6); b.passi(0.1); b.eventi(chiGuarda); b.eventi(e); b.sim.comando(e.id, { t: 'attacca', n: 0, dir: 0 }); b.passi(1);
  const mosse = (v: Evento[], di: number) => v.filter((x): x is Extract<Evento, { t: 'mossa' }> => x.t === 'mossa' && x.chi === di).map((x) => x.mossa), miei = b.eventi(e);
  expect(mosse(miei, e.id)).toEqual(['schegge_luce']); expect(mosse(b.eventi(chiGuarda), e.id)).toEqual(['schegge_luce']); expect(colpi(miei).map((x) => x.mossa)).toEqual(['base1']);
  for (const [classe, via] of [['eclissario', 'via_lama_oscura'], ['ninja', 'via_arco']] as const) { const p = pronto(classe, via); bersaglio(p.b, 0, 2); p.b.sim.comando(p.e.id, { t: 'attacca', n: 0, dir: 0 }); p.b.passi(1); expect(mosse(p.b.eventi(p.e), p.e.id)).toEqual(['base1']); }
});
test('Astro Bianco scoppia sul primo nemico e prende chi gli sta vicino', () => { const { b, e } = pronto('eclissario', 'via_eclissi'), a = bersaglio(b, 0, 7), v = bersaglio(b, 2, 7), dietro = bersaglio(b, 0, 13); lancia(b, e, 'globo_vuoto'); b.passi(1); expect(a.vita).toBeLessThan(1e6); expect(v.vita).toBeLessThan(1e6); expect(dietro.vita).toBe(1e6); });
test('Fiamma Pallida: metà subito, metà come bruciatura in 6 secondi', () => { const { b, e } = pronto('eclissario', 'via_eclissi'); bersaglio(b, 0, 8); lancia(b, e, 'fuoco_vuoto', 0, { punto: { x: 0, z: 8 } }); b.passi(8); const ev = b.eventi(e), somma = (t: string) => colpi(ev, t).reduce((s, x) => s + x.danno, 0); expect(colpi(ev, 'dot').length).toBe(6); expect(somma('dot') / somma('abilita')).toBeGreaterThan(0.9); expect(somma('dot') / somma('abilita')).toBeLessThan(1.1); });
test('Riflessi Taglienti: quattro nemici, -15% a ogni salto, -10% di difesa', () => { const { b, e, C } = pronto('eclissario', 'via_eclissi'), v = [6, 9, 12, 15, 18].map((z) => bersaglio(b, 0, z)); lancia(b, e, 'spiriti_vendicativi', 0, { bersaglio: v[0].id }); b.passi(1); const d = colpi(b.eventi(e)).map((x) => x.danno); expect(d.length).toBe(4); expect(d[1] / d[0]).toBeCloseTo(0.85, 1); expect(d[3] / d[0]).toBeCloseTo(0.85 ** 3, 1); expect(C.ha(v[3], 'difesa_giu')).toBe(true); expect(v[4].vita).toBe(1e6); });

// ---------------------------------------------------------------- Sciamana
test('Alito di Fuoco lascia una bruciatura di 4 secondi; Furia di Brace respinge di 3 metri', () => {
  const { b, e, C } = pronto('sciamana', 'via_fenice'), f = bersaglio(b, 0, 4); lancia(b, e, 'alito_fuoco'); b.passi(1.2); expect(C.ha(f, 'bruciatura')).toBe(true); b.passi(5); const ev = b.eventi(e); expect(colpi(ev, 'abilita').length).toBe(4); expect(colpi(ev, 'dot').length).toBeGreaterThanOrEqual(4);
  lancia(b, e, 'furia_brace'); b.passi(0.8); expect(f.z).toBeCloseTo(7);
});
test('Fenice Nascente: una striscia larga 3 metri lunga 16', () => { const { b, e } = pronto('sciamana', 'via_fenice'), v = [bersaglio(b, 0, 3), bersaglio(b, 1.2, 9), bersaglio(b, -1.2, 14)], fuori = [bersaglio(b, 3, 8), bersaglio(b, 0, 19)]; lancia(b, e, 'fenice_nascente'); b.passi(1.5); for (const f of v) expect(f.vita).toBeLessThan(1e6); for (const f of fuori) expect(f.vita).toBe(1e6); });
test('Scudo di Giada e Ardore: al gruppo entro 15 metri con effetto pieno, due Sciamane non si sommano', () => {
  const { b, e } = pronto('sciamana', 'via_fenice'), amico = eroe(b, { livello: 12, x: 8, z: 0, nome: 'Amico' }), solo = eroe(b, { livello: 12, x: -3, z: 0, nome: 'Solo' }); insieme(b, e, amico); const dif = amico.difesa, att = amico.attacco, ds = solo.difesa;
  lancia(b, e, 'scudo_giada'); b.passi(0.6); lancia(b, e, 'ardore_fenice'); b.passi(0.6); expect(amico.difesa / dif).toBeCloseTo(1.08); expect(amico.attacco / att).toBeCloseTo(1.06); expect(solo.difesa).toBe(ds);
  const altra = eroe(b, { classe: 'sciamana', livello: 12, x: 9, z: 0, nome: 'Altra' }); b.sim.mondo.s.combattimento.effetto(amico, { id: 'scudo_giada', durata: 60, stat: { difesa: 0.12 }, da: altra }); expect(amico.difesa / dif).toBeCloseTo(1.12);
});
test('Saetta Errante: cinque nemici, -10% a ogni salto; Lancia di Luce: uno solo', () => {
  const { b, e } = pronto('sciamana', 'via_fulmine'), v = [5, 8, 11, 14, 17, 20].map((z) => bersaglio(b, 0, z)); lancia(b, e, 'saetta_errante', 0, { bersaglio: v[0].id }); b.passi(1); const d = colpi(b.eventi(e)).map((x) => x.danno); expect(d.length).toBe(5); expect(d[4] / d[0]).toBeCloseTo(0.9 ** 4, 1);
  lancia(b, e, 'lancia_luce'); b.passi(1); const l = colpi(b.eventi(e)); expect(l.length).toBe(1); expect(l[0].a).toBe(v[0].id);
});
test('Tempesta: cinque fulmini, ognuno stordisce il 15% delle volte', () => { let n = 0; const N = 150; for (let s = 1; s <= N; s++) { const { b, e, C } = pronto('sciamana', 'via_fulmine', 5, s), f = bersaglio(b, 0, 8); lancia(b, e, 'tempesta', 0, { punto: { x: 0, z: 8 } }); let visto = false; for (let k = 0; k < 80; k++) { b.passi(0.05); visto ||= C.ha(f, 'stordimento'); } if (visto) n++; } const atteso = 1 - 0.85 ** 5; expect(n / N).toBeGreaterThan(atteso - 0.14); expect(n / N).toBeLessThan(atteso + 0.14); });
test('Fonte di Vita: cura il compagno scelto o il più ferito, toglie un effetto negativo, in PvP il 40% in meno', () => {
  const { b, e, C } = pronto('sciamana', 'via_fulmine', 20), amico = eroe(b, { livello: 20, x: 10, z: 0, nome: 'Amico' }); insieme(b, e, amico); amico.vita = 200; e.vita = e.vitaMax * 0.9; C.effetto(amico, { id: 'rallentamento', durata: 60, valore: 0.4 }); b.eventi(e);
  const quanto = (chi: Entita) => { chi.vita = 200; b.eventi(e); lancia(b, e, 'fonte_vita', 0, chi === e || C.ha(amico, 'x') ? { bersaglio: chi.id } : {}); b.passi(0.4); const c = colpi(b.eventi(e), 'cura'); return { a: c.map((x) => x.a), v: c[0]?.danno / chi.vitaMax }; };
  const u = quanto(amico); expect(u.a).toEqual([amico.id]); expect(u.v).toBeCloseTo(0.18, 1); expect(C.ha(amico, 'rallentamento')).toBe(false);
  b.passi(16); amico.vita = 200; expect(quanto(e).a).toEqual([e.id]); e.vita = e.vitaMax;
  b.passi(16); lavoro(amico).ultimoPvp = b.sim.mondo.ora; const p = quanto(amico); expect(p.a).toEqual([amico.id]); expect(p.v / u.v).toBeCloseTo(0.6, 1);
});
test('Ali di Seta: attacco e corsa più veloci', () => { const { b, e } = pronto('sciamana', 'via_fulmine'); lancia(b, e, 'ali_seta'); b.passi(0.6); expect(lavoro(e).b.velocitaAttacco).toBeCloseTo(0.06); expect(e.velocita).toBeCloseTo(DATI.regole.combattimento.velocitaCorsa * 1.08); });

// ---------------------------------------------------------------- Incisioni
test('Incisioni nel combattimento: ognuna fa la sua parte e i tetti tengono', () => {
  const b = banco(), e = eroe(b, { livello: 20 }), f = bersaglio(b, 0, 2), O = b.sim.mondo.s.oggetti, vero = O.bonus.bind(O), G = b.sim.mondo.s.giocatore, C = b.sim.mondo.s.combattimento; let inc: Record<string, number> = {}; O.bonus = (x) => ({ ...vero(x), incisioni: x === e ? inc : {} });
  const con = (i: typeof inc) => { inc = i; G.ricalcola(e); }; con({}); const p = { a: e.attacco, d: e.difesa, v: e.vitaMax, c: e.critico, s: e.velocita, m: e.g!.stato.manaMax };
  con({ 'attacco %': 10, 'difesa %': 8, vita: 600, mana: 400, 'critico %': 8, 'corsa %': 10 }); expect(e.attacco / p.a).toBeCloseTo(1.1, 1); expect(e.difesa / p.d).toBeCloseTo(1.08, 1); expect(e.vitaMax - p.v).toBeCloseTo(600, -1); expect(e.g!.stato.manaMax - p.m).toBeCloseTo(400, -1); expect(e.critico - p.c).toBeCloseTo(0.08); expect(e.velocita / p.s).toBeCloseTo(1.1);
  con({ 'attacco %': 999, 'critico %': 999, 'furto vita %': 999, "velocità d'attacco %": 999, 'corsa %': 999 }); const l = lavoro(e).b, T = DATI.incisioni.tettiPersonaggio as Record<string, number>; expect(e.attacco / p.a).toBeCloseTo(1 + T['attacco %'] / 100, 1); expect(e.critico - p.c).toBeCloseTo(T['critico %'] / 100); expect(l.furtoVita).toBeCloseTo(T['furto vita %'] / 100); expect(l.velocitaAttacco).toBeCloseTo(T["velocità d'attacco %"] / 100); expect(e.velocita / p.s).toBeCloseTo(1 + T['corsa %'] / 100);
  const danno = (critico = false) => C.infliggi(e, f, { coeff: 20, tipo: 'normale', critico, senzaCritico: !critico }); con({}); const base = danno(), crit = danno(true); con({ 'perforazione %': 20 }); expect(danno()).toBeGreaterThan(base); con({ 'danno critico %': 15 }); expect(danno(true) / crit).toBeGreaterThan(1.05);
  const subito = () => { e.vita = e.vitaMax; return C.infliggi(f, e, { coeff: 5, tipo: 'normale', senzaCritico: true }); }; con({}); const s = subito(); expect(s).toBeGreaterThan(0); con({ 'riflesso %': 5 }); const v = f.vita, d = subito(); expect(v - f.vita).toBe(Math.max(1, Math.round(d * 0.05)));
  con({ 'schivata %': 100 }); expect(subito()).toBe(0); con({ 'blocco %': 100 }); expect(subito()).toBeLessThan(s); expect(subito()).toBeGreaterThan(0);
  con({ 'velocità abilità %': 10 }); b.passi(2); e.g!.stato.abilita[0].livello = 1; const m = b.sim.mondo.ora, id = e.g!.stato.abilita[0].id; lancia(b, e, id); expect(e.g!.stato.abilita[0].prontaA - m).toBeCloseTo(ABILITA.get(id)!.ricarica / 1.1);
  con({ 'resistenza ai controlli %': 50 }); b.passi(13); C.effetto(e, { id: 'stordimento', durata: 1, da: f }); expect(e.effetti.find((x) => x.id === 'stordimento')!.finoA - b.sim.mondo.ora).toBeCloseTo(0.5);
});

// ---------------------------------------------------------------- le armi del Ninja (Daniele, 25/12/2026, 08:32 UTC)
test('Ninja: con i pugnali più colpi, più leggeri, e abilità più forti; con la spada ogni colpo pesa di più. A tutti i livelli, contro i mostri e tra giocatori', () => {
  /** stesso Ninja, cambia solo l'arma: colpi al secondo contati dalle mosse, danno di un colpo normale e di un'abilità */
  const misura = (tipo: string, livello: number, contro: 'mostro' | 'giocatore') => {
    const b = banco(), O = b.sim.mondo.s.oggetti, vero = O.bonus.bind(O); O.bonus = (x) => ({ ...vero(x), arma: { tipo, livello, piu: 0 } });
    const e = senzaCaso(eroe(b, { classe: 'ninja', via: livello >= 5 ? 'via_pugnale' : undefined, livello, abilita: 1 })), f = contro === 'mostro' ? fantoccio(b, 0, 1.6, { vita: 1e9, livello }) : senzaCaso(eroe(b, { regno: 'umbrar', livello, x: 0, z: 1.6, nome: 'Rivale' }));
    b.sim.mondo.s.giocatore.ricalcola(e); expect(lavoro(e).arma.tipo).toBe(tipo); f.difesa = 0; e.attacco *= 100; /* danni grandi: l'arrotondamento di ogni colpo non conta */ b.passi(0.1); b.eventi(e);
    const danni = (id?: string) => { f.vita = f.vitaMax = 1e9; if (id) lancia(b, e, id); else b.sim.comando(e.id, { t: 'attacca', n: 0, dir: 0 }); b.passi(1.5); return colpi(b.eventi(e)).filter((x) => (id ? x.mossa === id : x.mossa === 'base1')).reduce((s, x) => s + x.danno, 0); };
    const colpo = danni(), base = danni('lama_volante'), abilita = livello >= 5 ? ['lame_gemelle', 'passo_ombra', 'pioggia_lame'].map(danni) : [];
    b.passi(2); b.eventi(e); let mosse = 0; const t0 = b.sim.mondo.ora; while (b.sim.mondo.ora - t0 < 10) { f.vita = 1e9; b.sim.comando(e.id, { t: 'attacca', n: 0, dir: 0 }); b.passi(0.05); mosse += b.eventi(e).filter((x) => x.t === 'mossa' && x.chi === e.id && /^base/.test(x.mossa)).length; }
    return { alSecondo: mosse / 10, colpo, abilita: [base, ...abilita] };
  };
  for (const contro of ['mostro', 'giocatore'] as const) for (const livello of contro === 'mostro' ? [2, 15, 30, 50, 75, 99] : [15, 30, 50, 75, 99]) { // sotto il 15 non ci si batte tra giocatori
    const p = misura('pugnali', livello, contro), s = misura('spada', livello, contro), dove = `${contro}, livello ${livello}`;
    expect(p.alSecondo / s.alSecondo, dove).toBeGreaterThan(1.3);                                    // 1. si sente
    expect(p.colpo, dove).toBeGreaterThan(0); expect(p.colpo / s.colpo, dove).toBeLessThan(0.75);     // 2 e 4. il colpo della spada pesa di più
    p.abilita.forEach((x, i) => { expect(x, dove).toBeGreaterThan(0); expect(x / s.abilita[i]!, dove).toBeGreaterThan(contro === 'mostro' ? 1.1 : 1.05); expect(x / s.abilita[i]!, dove).toBeLessThan(1.2); }); // 3. le abilità
  }
});
test('le abilità dell\'Arco non prendono la forza dei pugnali, e con l\'arco non cambia niente', () => {
  const armi = DATI.classi.classi.find((c) => c.id === 'ninja')!.armi, arco = armi.find((a) => a.tipo === 'arco')!; expect(arco).toEqual({ tipo: 'arco', att: 0.91, colpiAlSecondo: 1.7, portata: 14, scudo: false });
  const danno = (tipo: string) => { const b = banco(), O = b.sim.mondo.s.oggetti, vero = O.bonus.bind(O); O.bonus = (x) => ({ ...vero(x), arma: { tipo, livello: 30, piu: 0 } }); const e = senzaCaso(eroe(b, { classe: 'ninja', via: 'via_arco', livello: 30, abilita: 1 })), f = fantoccio(b, 0, 6, { vita: 1e9, livello: 30 }); b.sim.mondo.s.giocatore.ricalcola(e); f.difesa = 0; b.eventi(e); lancia(b, e, 'freccia_perforante'); b.passi(2); return colpi(b.eventi(e))[0]!.danno; };
  expect(danno('pugnali')).toBe(danno('spada')); expect(danno('arco')).toBeGreaterThan(danno('pugnali'));
});
