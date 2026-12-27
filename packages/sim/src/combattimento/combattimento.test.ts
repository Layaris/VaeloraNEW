import { expect, test } from 'vitest';
import { type Evento, PASSO } from '@vaelora/protocol';
import { coeffPvp, danno, DATI, fattoreVia, MOSTRI, potenzaAbilita } from '@vaelora/shared';
import type { Entita } from '../nucleo.ts';
import { banco, type Banco, eroe, fantoccio, senzaCaso } from './banco.ts';
import { ABILITA } from './interprete.ts';
import { lavoro } from './lavoro.ts';

const R = DATI.regole.combattimento;
const mosse = (ev: Evento[], chi: number) => ev.filter((x): x is Extract<Evento, { t: 'mossa' }> => x.t === 'mossa' && x.chi === chi);
const colpi = (ev: Evento[], tipo?: string) => ev.filter((x): x is Extract<Evento, { t: 'colpo' }> => x.t === 'colpo' && (!tipo || x.tipo === tipo));
const attacca = (b: Banco, e: Entita, dir = 0) => b.sim.comando(e.id, { t: 'attacca', n: 0, dir });
const lancia = (b: Banco, e: Entita, id: string, dir = 0, altro: object = {}) => b.sim.comando(e.id, { t: 'abilita', n: 0, id, dir, ...altro });
const muovi = (b: Banco, e: Entita, n: number, dx: number, dz: number, x = e.x, z = e.z) => b.sim.comando(e.id, { t: 'muovi', n, dx, dz, x, z });

// ---------------------------------------------------------------- movimento
test('si corre a 6,2 metri al secondo finché non arriva lo stop', () => {
  const b = banco(), e = eroe(b); muovi(b, e, 1, 0, 1); b.passi(2);
  expect(e.z).toBeCloseTo(R.velocitaCorsa * 2, 5); expect(e.azione).toBe('corre'); expect(e.dir).toBeCloseTo(0);
  muovi(b, e, 2, 0, 0); b.passi(1); expect(e.z).toBeCloseTo(R.velocitaCorsa * 2, 5); expect(e.azione).toBe('fermo');
});
test('ostacoli: non si entra, si scivola lungo il bordo, i muri ruotati fermano', () => {
  const b = banco({ ostacoli: [{ f: 'cerchio', x: 0.3, z: 5, r: 2 }, { f: 'rett', x: 40, z: 5, mx: 6, mz: 0.1, giro: Math.PI / 6 }] });
  const e = eroe(b); muovi(b, e, 1, 0, 1);
  for (let i = 0; i < 40; i++) { b.passi(PASSO); expect(Math.hypot(e.x - 0.3, e.z - 5)).toBeGreaterThanOrEqual(2 + e.raggio - 1e-6); }
  expect(e.z).toBeGreaterThan(7);                                        // l'ha aggirato scivolando
  const f = eroe(b, { x: 40, z: 0, nome: 'Muro' }); muovi(b, f, 1, 0, 1); b.passi(1.2);
  const c = Math.cos(Math.PI / 6), s = Math.sin(Math.PI / 6), lz = (f.x - 40) * s + (f.z - 5) * c;
  expect(lz).toBeLessThanOrEqual(-0.1 - f.raggio + 1e-6); expect(Math.abs(f.x - 40)).toBeGreaterThan(1);
});
test('né corsa né schivata attraversano un muro sottile, e il bordo della mappa tiene', () => {
  const b = banco({ lato: 40, ostacoli: [{ f: 'rett', x: 0, z: 3, mx: 10, mz: 0.05, giro: 0 }] }), e = eroe(b);
  b.sim.comando(e.id, { t: 'schiva', n: 0, dir: 0 }); b.passi(0.5); expect(e.z).toBeLessThan(3);
  muovi(b, e, 1, 0, -1); b.passi(10); expect(e.z).toBeGreaterThanOrEqual(-19); expect(e.z).toBeLessThan(-18);
});
test('oltre 50 gradi non si sale, sotto sì', () => {
  const pendio = (gradi: number) => { const b = banco({ altezza: (_x, z) => Math.max(0, z - 5) * Math.tan((gradi * Math.PI) / 180) }), e = eroe(b); muovi(b, e, 1, 0, 1); b.passi(3); return e.z; };
  expect(pendio(55)).toBeLessThan(6); expect(pendio(40)).toBeCloseTo(R.velocitaCorsa * 3, 1);
});
test('trucchi respinti: teletrasporto corretto, posizioni gonfiate e direzioni lunghe non danno velocità', () => {
  const b = banco(), e = eroe(b); muovi(b, e, 1, 0, 1, 30, 30); b.passi(PASSO);
  expect(b.eventi(e).some((x) => x.t === 'correggi' && x.n === 1)).toBe(true); expect(Math.hypot(e.x, e.z)).toBeLessThan(1);
  const z0 = e.z; let n = 2;
  for (let i = 0; i < 100; i++) { muovi(b, e, n++, 0, 50, e.x, e.z + 1); b.passi(PASSO); }   // 5 secondi dicendo sempre "sono un metro più avanti"
  expect((e.z - z0) / 5).toBeLessThan(R.velocitaCorsa * 1.12);
  const p = e.z; muovi(b, e, 1, 0, -1); muovi(b, e, n, NaN, 1); b.passi(PASSO); expect(e.z).toBeGreaterThan(p);          // comandi vecchi o rotti ignorati
});
test('uno scarto piccolo si assorbe senza correzioni', () => {
  const b = banco(), e = eroe(b); b.passi(1); muovi(b, e, 1, 0, 0, 0.3, 0); expect(e.x).toBeCloseTo(0.3); expect(b.eventi(e).some((x) => x.t === 'correggi')).toBe(false);
});

test('lo stop del server ferma chi perde la linea; chi rientra ricomincia a contare da 1', () => {
  const b = banco(), e = eroe(b); muovi(b, e, 40, 0, 1); b.passi(0.5); muovi(b, e, e.g!.n, 0, 0); const z = e.z; b.passi(1); expect(e.z).toBe(z);
  b.sim.rientra(e.id); muovi(b, e, 1, 0, 1); b.passi(1); expect(e.z).toBeGreaterThan(z + 5);
});
test('chi si rialza col tasto ancora premuto riparte', () => {
  const b = banco(), e = eroe(b), f = fantoccio(b, 0, 2); e.vita = 1; b.sim.mondo.s.combattimento.infliggi(f, e, { coeff: 50, tipo: 'normale' }); expect(e.morto).toBe(true); muovi(b, e, 1, 1, 0); b.passi(1); expect(e.x).toBe(0);
  b.sim.comando(e.id, { t: 'rialzati', dove: 'villaggio' }); b.passi(1); expect(e.x).toBeCloseTo(6.2, 1);
});

// ---------------------------------------------------------------- attacco base
test('sequenza base: colpi, tempi e danno uguale alla formula', () => {
  const b = banco(), e = senzaCaso(eroe(b)), f = fantoccio(b, 0, 2, { vita: 1e6 }); b.eventi(e);
  for (let i = 0; i < 60; i++) { attacca(b, e); b.passi(PASSO); }
  const ev = b.eventi(e), nomi = mosse(ev, e.id).map((x) => x.mossa);
  expect(nomi.slice(0, 4)).toEqual(['base1', 'base2', 'base3', 'base1']);
  expect(nomi.length).toBe(7);                                          // 2 al secondo: a 0; 0,5; ... 3 s
  expect(colpi(ev).slice(0, 3).map((x) => x.danno)).toEqual(R.combo.map((k) => Math.round(danno({ att: e.attacco, dif: f.difesa, coeff: k }))));
});
test('il quarto colpo arriva al 30 e il quinto al 50, e fa cadere i mostri normali', () => {
  for (const [lv, n] of [[29, 3], [30, 4], [50, 5]]) {
    const b = banco(), e = eroe(b, { livello: lv }), f = fantoccio(b, 0, 2, { vita: 1e9, livello: lv }); b.eventi(e); let caduto = false;
    for (let i = 0; i < 80; i++) { attacca(b, e); b.passi(PASSO); caduto ||= b.sim.mondo.s.combattimento.ha(f, 'caduta'); }
    expect(new Set(mosse(b.eventi(e), e.id).map((x) => x.mossa)).size).toBe(n); expect(caduto).toBe(n === 5);
  }
});
test('la velocità media dei colpi è quella dell\'arma anche quando non è un multiplo del passo', () => {
  const b = banco(), e = eroe(b, { classe: 'ninja' }); fantoccio(b, 0, 1.5, { vita: 1e9 }); b.eventi(e);
  for (let i = 0; i < 400; i++) { attacca(b, e); b.passi(PASSO); }
  expect(mosse(b.eventi(e), e.id).length / 20).toBeCloseTo(lavoro(e).arma.colpiAlSecondo, 1);
});
test('cono: cinque bersagli pieni, gli altri metà, chi sta dietro niente', () => {
  const b = banco(), e = senzaCaso(eroe(b)); for (let i = 0; i < 7; i++) fantoccio(b, -0.9 + i * 0.3, 1.8, { vita: 1e6 }); const dietro = fantoccio(b, 0, -2, { vita: 1e6 }); b.eventi(e);
  attacca(b, e); b.passi(0.3); const d = colpi(b.eventi(e)).map((x) => x.danno).sort((x, y) => y - x);
  expect(d.length).toBe(7); expect(d[4]).toBe(d[0]); expect(d[5]).toBeLessThanOrEqual(Math.ceil(d[0] / 2)); expect(dietro.vita).toBe(1e6);
});
test('aiuto alla mira entro 60 gradi e passo avanti', () => {
  const b = banco(), e = eroe(b), f = fantoccio(b, 2.4, 2.4, { vita: 1e6 }); attacca(b, e, 0); expect(e.dir).toBeCloseTo(Math.PI / 4); b.passi(0.3);
  expect(Math.hypot(e.x, e.z)).toBeGreaterThan(0.5); expect(f.vita).toBeLessThan(1e6);
  const c = banco(), g = eroe(c); fantoccio(c, 2, -0.8, { vita: 1e6 }); attacca(c, g, 0); expect(g.dir).toBe(0);
});
test('annullamenti: prima dell\'impatto si aspetta, dopo si passa subito a schivata, abilità o corsa', () => {
  const b = banco(), e = eroe(b, { livello: 5 }), f = fantoccio(b, 0, 2, { vita: 1e6 }); b.passi(1); b.eventi(e);
  attacca(b, e); b.passi(0.1); b.sim.comando(e.id, { t: 'schiva', n: 0, dir: Math.PI }); expect(e.azione).toBe('attacca');
  b.passi(0.15); expect(f.vita).toBeLessThan(1e6); expect(e.azione).toBe('schiva');                    // la memoria l'ha tenuta fino all'impatto
  b.passi(2); attacca(b, e); muovi(b, e, 1, 1, 0); b.passi(0.1); const lento = Math.abs(e.x); b.passi(0.3); expect(e.azione).toBe('corre'); expect(lento).toBeLessThan(R.velocitaCorsa * 0.1 * 0.5);
});
test('memoria dei tasti: un comando di 0,4 s fa si esegue, uno di 0,6 s no', () => {
  for (const [attesa, atteso] of [[0.4, true], [0.6, false]] as const) {
    const b = banco(), e = eroe(b), f = fantoccio(b, 0, 3); b.eventi(e);
    b.sim.mondo.s.combattimento.effetto(e, { id: 'stordimento', durata: attesa, da: f }); b.sim.comando(e.id, { t: 'schiva', n: 0, dir: 0 }); b.passi(attesa + 0.1);
    expect(mosse(b.eventi(e), e.id).length > 0).toBe(atteso);
  }
});

// ---------------------------------------------------------------- schivata
test('schivata: due cariche che tornano, 4,76 metri, invulnerabile per 0,28 s', () => {
  const b = banco(), e = eroe(b), f = fantoccio(b, 0, 2), C = b.sim.mondo.s.combattimento, st = e.g!.stato.schivate, sc = () => b.sim.comando(e.id, { t: 'schiva', n: 0, dir: Math.PI / 2 }); b.eventi(e);
  sc(); expect(st.cariche).toBe(1); expect(C.infliggi(f, e, { coeff: 1, tipo: 'normale' })).toBe(0); expect(colpi(b.eventi(e), 'mancato').length).toBe(1);
  b.passi(0.4); expect(e.x).toBeCloseTo(R.schivata.durata * R.schivata.velocita, 5); expect(C.infliggi(f, e, { coeff: 1, tipo: 'normale' })).toBeGreaterThan(0);
  sc(); b.passi(0.4); expect(st.cariche).toBe(0); sc(); b.passi(0.1); expect(e.x).toBeLessThan(10);
  b.passi(2.5); expect(st.cariche).toBe(2);
});
test('schivata perfetta: chi schiva un colpo segnalato al momento giusto guadagna il 10% di critico', () => {
  const b = banco(), e = eroe(b), f = fantoccio(b, 0, 4), C = b.sim.mondo.s.combattimento, prima = e.critico;
  C.pericolo(f, { tipo: 'cerchio', raggio: 3 }, 0, 0, 0, 1, { coeff: 2, tipo: 'abilita' }); b.passi(0.8);
  b.sim.comando(e.id, { t: 'schiva', n: 0, dir: Math.PI }); b.passi(0.25); expect(e.vita).toBe(e.vitaMax); expect(e.critico).toBeCloseTo(prima + 0.1); b.passi(3); expect(e.critico).toBeCloseTo(prima);
  C.pericolo(f, { tipo: 'cerchio', raggio: 30 }, 0, 0, 0, 1, { coeff: 2, tipo: 'abilita' }); b.passi(1.1); expect(e.vita).toBeLessThan(e.vitaMax);
});

// ---------------------------------------------------------------- abilità del Guerriero
const guerriero = (via: string, livello = 5, seme = 1) => { const b = banco({}, seme), e = senzaCaso(eroe(b, { livello, via, abilita: 1 })); b.eventi(e); return { b, e, C: b.sim.mondo.s.combattimento }; };
const atteso = (e: Entita, f: Entita, id: string) => { const a = ABILITA.get(id)!, v = e.g!.stato.abilita.find((x) => x.id === id)!, arma = lavoro(e).arma, conArma = !a.via || a.via === arma.abilitaDi ? arma.abilita ?? 1 : 1; return danno({ att: e.attacco, dif: f.difesa, coeff: a.coefficiente * potenzaAbilita(v.livello, v.grado) * conArma }); };
/** entro un punto per colpo: il danno si arrotonda a ogni colpo */
const vicino = (vero: number, giusto: number, colpi = 1) => expect(Math.abs(vero - giusto), `${vero} invece di ${giusto}`).toBeLessThanOrEqual(0.51 * colpi);
test('Colpo Spaccaguardia: arriva al livello 2, costa mana, va in ricarica, danno della scheda', () => {
  const b = banco(), e = eroe(b); expect(e.g!.stato.abilita.length).toBe(0); b.sim.mondo.s.giocatore.esperienza(e, e.g!.stato.espPerSalire); senzaCaso(e);
  expect(e.g!.stato.barra[0]).toBe('colpo_spaccaguardia'); const f = fantoccio(b, 0, 2, { vita: 1e6 }), mana = e.g!.stato.mana; b.eventi(e);
  lancia(b, e, 'colpo_spaccaguardia'); expect(e.g!.stato.mana).toBeCloseTo(mana - Math.ceil(e.g!.stato.manaMax * 0.04)); b.passi(0.5);
  vicino(1e6 - f.vita, atteso(e, f, 'colpo_spaccaguardia')); expect(mosse(b.eventi(e), e.id)[0].impatti).toEqual([0.3]);
  lancia(b, e, 'colpo_spaccaguardia'); expect(b.eventi(e).some((x) => x.t === 'esito' && x.motivo === 'in_ricarica')).toBe(true);
  b.passi(4.6); lancia(b, e, 'colpo_spaccaguardia'); expect(mosse(b.eventi(e), e.id).length).toBe(1);
});
test('Ruota della Tempesta: tre giri attorno, all\'ultimo attira di un metro', () => {
  const { b, e } = guerriero('via_lama'), f = fantoccio(b, 0, 3.5, { vita: 1e6 }), g = fantoccio(b, 0, -3, { vita: 1e6 }); lancia(b, e, 'ruota_tempesta'); b.passi(1.2);
  const c = colpi(b.eventi(e)); expect(c.filter((x) => x.a === f.id).length).toBe(3); expect(c.filter((x) => x.a === g.id).length).toBe(3);
  vicino(1e6 - f.vita, atteso(e, f, 'ruota_tempesta'), 3); expect(f.z).toBeCloseTo(2.5); expect(g.z).toBeCloseTo(-2);
});
test('Carica del Leone: scatta di 9 metri, travolge chi trova e lo fa cadere', () => {
  const { b, e, C } = guerriero('via_lama'), dentro = fantoccio(b, 0, 4, { vita: 1e6 }), fuori = fantoccio(b, 4, 4, { vita: 1e6 }); lancia(b, e, 'carica_leone'); b.passi(0.6);
  expect(C.ha(dentro, 'caduta')).toBe(true); expect(fuori.vita).toBe(1e6); vicino(1e6 - dentro.vita, atteso(e, dentro, 'carica_leone')); b.passi(0.3); expect(e.z).toBeGreaterThan(2.5); expect(e.z).toBeLessThan(4);   // si ferma addosso
  b.passi(10); e.x = 20; e.z = 0; lancia(b, e, 'carica_leone'); b.passi(1); expect(e.z).toBeCloseTo(9, 1);                                          // a vuoto: tutti i 9 metri
});
test('Fendente del Sole: +20% contro chi è rallentato', () => {
  const { b, e, C } = guerriero('via_lama'), f = fantoccio(b, 0, 4, { vita: 1e6 }); lancia(b, e, 'fendente_sole'); b.passi(0.75); vicino(1e6 - f.vita, atteso(e, f, 'fendente_sole'));
  b.passi(12); C.effetto(f, { id: 'rallentamento', durata: 5, valore: 0.3, da: e }); f.vita = 1e6; lancia(b, e, 'fendente_sole'); b.passi(0.75); vicino(1e6 - f.vita, atteso(e, f, 'fendente_sole') * 1.2);
});
test('Furia Guerriera e Lama Ardente: bonus dei dati, poi finiscono', () => {
  const { b, e } = guerriero('via_lama'), att = e.attacco, dif = e.difesa; lancia(b, e, 'furia_guerriera'); b.passi(0.6); lancia(b, e, 'lama_ardente'); b.passi(0.6);
  expect(e.velocita).toBeCloseTo(R.velocitaCorsa * 1.05); expect(lavoro(e).b.velocitaAttacco).toBeCloseTo(0.1); expect(e.difesa).toBeCloseTo(dif * 0.9); expect(e.attacco).toBeCloseTo(att * 1.08);
  b.passi(61); expect(e.difesa).toBeCloseTo(dif); b.passi(30); expect(e.attacco).toBeCloseTo(att);
});
test('Urlo di Guerra: respinge, provoca e toglie il 10% di attacco', () => {
  const { b, e, C } = guerriero('via_scudo'), f = fantoccio(b, 0, 3, { vita: 1e6 }), colpo = () => C.infliggi(f, e, { coeff: 3, tipo: 'normale', senzaCritico: true }), prima = colpo();
  lancia(b, e, 'urlo_guerra'); b.passi(0.5); expect(C.ha(f, 'provocazione')).toBe(true); expect(f.effetti.find((x) => x.id === 'provocazione')!.da).toBe(e.id); expect(f.z).toBeCloseTo(5);
  expect(colpo()).toBeLessThan(prima); b.passi(4.2); expect(C.ha(f, 'provocazione')).toBe(false); expect(C.ha(f, 'attacco_giu')).toBe(true);
});
test('Pestone Sismico: rallenta del 40% per 3 s e stordisce circa una volta su quattro', () => {
  let storditi = 0; const N = 200;
  for (let i = 0; i < N; i++) {
    const { b, e, C } = guerriero('via_scudo', 5, i + 1), f = fantoccio(b, 0, 4, { vita: 1e6, velocita: 5 }); lancia(b, e, 'pestone_sismico'); b.passi(0.5); if (C.ha(f, 'stordimento')) storditi++;
    if (i === 0) { vicino(1e6 - f.vita, atteso(e, f, 'pestone_sismico')); b.passi(1.6); expect(C.velocita(f)).toBeCloseTo(3); b.passi(1.5); expect(C.velocita(f)).toBeCloseTo(5); }
  }
  expect(storditi / N).toBeGreaterThan(0.15); expect(storditi / N).toBeLessThan(0.35);
});
test('Affondo Ruggente: passo avanti di 3 metri, due colpi, -15% di difesa', () => {
  const { b, e, C } = guerriero('via_scudo'), f = fantoccio(b, 0, 6, { vita: 1e6 }); lancia(b, e, 'affondo_ruggente'); b.passi(0.9);
  expect(e.z).toBeCloseTo(3, 1); expect(colpi(b.eventi(e)).length).toBe(2); expect(C.ha(f, 'difesa_giu')).toBe(true);
  expect(C.infliggi(e, f, { coeff: 1, tipo: 'normale' })).toBe(Math.round(danno({ att: e.attacco, dif: f.difesa * 0.85 })));
});
test('Pelle di Bronzo: più difesa, dal grado A non si cade. Spirito Indomito: 1% di vita al secondo sotto attacco', () => {
  const { b, e, C } = guerriero('via_scudo'), dif = e.difesa, f = fantoccio(b, 0, 3); lancia(b, e, 'pelle_bronzo'); b.passi(0.6); expect(e.difesa).toBeCloseTo(dif * 1.12);
  expect(C.effetto(e, { id: 'caduta', durata: 0.8, da: f })).toBe(true); b.passi(100); e.g!.stato.abilita.find((a) => a.id === 'pelle_bronzo')!.grado = 'A'; lancia(b, e, 'pelle_bronzo'); b.passi(0.6); expect(e.difesa).toBeCloseTo(dif * 1.34);
  expect(C.effetto(e, { id: 'caduta', durata: 0.8, da: f })).toBe(false);
  e.vita = 100; e.ultimoScontro = b.sim.mondo.ora; lancia(b, e, 'spirito_indomito'); b.passi(5.5); const q = (e.vita - 100) / e.vitaMax; expect(q).toBeGreaterThan(0.065); expect(q).toBeLessThan(0.078);   // 5 s x (1% + 0,4%)
});
test('tutte le 44 abilità, in ogni Via, partono e fanno il danno della scheda o il loro effetto', () => {
  const DOPPIO: Record<string, number> = { alito_fuoco: 1.1 };         // bruciatura leggera in più
  for (const c of DATI.classi.classi) for (const d of c.dottrine) {
    const b = banco(), e = senzaCaso(eroe(b, { classe: c.id as any, livello: 12, via: d.id, abilita: 5 })); expect(e.g!.stato.via).toBe(d.id);
    for (const v of e.g!.stato.abilita) {
      const a = ABILITA.get(v.id)!; if (a.tipo !== 'attacco') continue;
      e.x = 0; e.z = 0; e.critico = 0; e.g!.stato.mana = e.g!.stato.manaMax; const f = fantoccio(b, 0, 2.6, { vita: 1e7, livello: 12 }), giusto = atteso(e, f, v.id); b.eventi(e);
      if (a.extra.critAlleSpalle) a.extra.critAlleSpalle = 0;
      lancia(b, e, v.id, 0, { punto: { x: 0, z: 2.6 } }); b.passi(8);
      expect(mosse(b.eventi(e), e.id).map((x) => x.mossa), v.id).toEqual([v.id]);
      const q = (1e7 - f.vita) / giusto / (DOPPIO[v.id] ?? 1), ignora = a.extra.ignoraDifesa ? (e.attacco + f.difesa) / (e.attacco + f.difesa * (1 - a.extra.ignoraDifesa)) : 1;
      const tondo = (0.5 * a.colpi) / giusto;    // ogni colpo si arrotonda
      expect(q / ignora, v.id).toBeGreaterThan(0.99 - tondo); expect(q / ignora, v.id).toBeLessThan(1.05 + tondo);       // l'affondo toglie difesa già al primo dei due colpi
      b.sim.mondo.togli(f.id, 'morto'); b.passi(20);
    }
    for (const v of e.g!.stato.abilita) {
      const a = ABILITA.get(v.id)!; if (a.tipo === 'attacco') continue;
      e.g!.stato.mana = e.g!.stato.manaMax; e.vita = e.vitaMax * 0.5; b.eventi(e); lancia(b, e, v.id); b.passi(1); const ev = b.eventi(e);
      if (a.tipo === 'cura') expect(colpi(ev, 'cura').length).toBe(1); else expect(ev.some((x) => x.t === 'effetto' && x.id === v.id && x.attivo), v.id).toBe(true);
    }
  }
});

// ---------------------------------------------------------------- controlli, PvP, capi
test('resistenza crescente: pieno, metà, un quarto, niente; torna dopo 12 secondi', () => {
  const b = banco(), e = eroe(b), f = fantoccio(b, 0, 2, { vita: 1e6 }), C = b.sim.mondo.s.combattimento, dura = () => { const s = C.effetto(f, { id: 'stordimento', durata: 1, da: e }); return s ? f.effetti[0].finoA - b.sim.mondo.ora : 0; };
  const d: number[] = []; for (let i = 0; i < 4; i++) { d.push(Math.round(dura() * 100) / 100); b.passi(2); } expect(d).toEqual(DATI.regole.pvp.resistenzaRipetuta); b.passi(12); expect(dura()).toBeCloseTo(1);
});
const duellanti = (opz: { lv?: number; sicure?: any[]; regno?: 'solenne' | 'umbrar' } = {}) => {
  const b = banco({ sicure: opz.sicure ?? [] }), a = senzaCaso(eroe(b, { livello: opz.lv ?? 20, nome: 'Uno' })), c = senzaCaso(eroe(b, { livello: opz.lv ?? 20, regno: opz.regno ?? 'umbrar', nome: 'Due', x: 0, z: 2 }));
  return { b, a, c, C: b.sim.mondo.s.combattimento };
};
test('PvP: solo tra regni diversi, dal livello minimo, fuori dalle zone sicure', () => {
  let d = duellanti(); expect(d.C.nemici(d.a, d.c)).toBe(true);
  d = duellanti({ regno: 'solenne' }); expect(d.C.nemici(d.a, d.c)).toBe(false); d = duellanti({ lv: 14 }); expect(d.C.nemici(d.a, d.c)).toBe(false); expect(d.C.infliggi(d.a, d.c, { coeff: 1, tipo: 'normale' })).toBe(0);
  d = duellanti({ sicure: [{ x: 0, z: 2, raggio: 1 }] }); expect(d.C.nemici(d.a, d.c)).toBe(false);
});
test('PvP: coefficiente, bonus di regno che si annulla, tetto al 25%, controlli più corti, mai fermi oltre 1,2 s', () => {
  const { b, a, c, C } = duellanti(), k = coeffPvp(20, DATI.regole.pvp.coefficienteDanno);
  expect(C.infliggi(a, c, { coeff: 1, tipo: 'normale' })).toBe(Math.round(danno({ att: a.attacco, dif: c.difesa, pvp: true, coeffPvp: k })));
  expect(C.infliggi(c, a, { coeff: 1, tipo: 'normale' })).toBe(Math.round(danno({ att: c.attacco, dif: a.difesa, pvp: true, coeffPvp: k })));
  expect(C.infliggi(a, c, { coeff: 100, tipo: 'abilita' })).toBe(Math.round(c.vitaMax * 0.25));
  C.effetto(c, { id: 'caduta', durata: 0.8, da: a }); expect(C.ha(c, 'caduta')).toBe(false); expect(C.ha(c, 'barcollamento')).toBe(true);
  C.effetto(c, { id: 'stordimento', durata: 5, da: a }); C.effetto(c, { id: 'blocco', durata: 5, da: a }); let fermo = 0; for (let i = 0; i < 60; i++) { if (C.velocita(c) === 0) fermo += PASSO; b.passi(PASSO); } expect(fermo).toBeLessThanOrEqual(1.25);
  c.vita = c.vitaMax * 0.012; C.effetto(c, { id: 'veleno', durata: 20, valore: 50, da: a }); b.passi(3); expect(c.morto).toBe(false);
});
test('il fattore delle Vie conta tra giocatori e mai contro i mostri', () => {
  const { b, a, c, C } = duellanti({ lv: 30 }), k = coeffPvp(30, DATI.regole.pvp.coefficienteDanno), lupo = fantoccio(b, 2, 0, { vita: 1e6 }), colpo = { coeff: 3, tipo: 'normale' } as const, visti = new Set<number>();
  for (const via of Object.keys(DATI.regole.pvp.vie.fattori)) {
    a.g!.stato.via = via; c.vita = c.vitaMax; const tra = C.infliggi(a, c, colpo);
    expect(tra).toBe(Math.round(danno({ att: a.attacco, dif: c.difesa, coeff: 3, pvp: true, coeffPvp: k }) * fattoreVia(via, 30, lavoro(a).arma.tipo))); visti.add(C.infliggi(a, lupo, colpo));
  }
  expect(visti.size).toBe(1);
});
test('capi immuni ai controlli, ma finito l\'equilibrio restano scoperti: +25% di danno', () => {
  const b = banco(), e = senzaCaso(eroe(b)), C = b.sim.mondo.s.combattimento, capo = fantoccio(b, 0, 2, { vita: 1e6, dato: [...MOSTRI.values()].find((m) => m.tipo === 'capo')!.id }), prima = C.infliggi(e, capo, { coeff: 5, tipo: 'normale' });
  for (let i = 0; i < 4; i++) expect(C.effetto(capo, { id: 'stordimento', durata: 1.5, da: e })).toBe(false);
  expect(C.puoAgire(capo)).toBe(true); expect(C.ha(capo, 'scoperto')).toBe(true); expect(C.infliggi(e, capo, { coeff: 5, tipo: 'normale' }) / prima).toBeCloseTo(1.25, 1);
});
test('ruoli del gruppo: vita, cure e durata dei potenziamenti', () => {
  const { b, e, C } = guerriero('via_lama'), ruolo = (stat: Record<string, number>) => C.effetto(e, { id: 'ruolo_prova', durata: 999, stat, da: e }), v = e.vitaMax;
  ruolo({ vita: 0.12 }); expect(e.vitaMax / v).toBeCloseTo(1.12, 2); ruolo({ cure: 0.15 }); expect(e.vitaMax).toBe(v); e.vita = 10; expect(C.cura(e, e, 100)).toBe(115);
  ruolo({ durataPotenziamenti: 0.3 }); lancia(b, e, 'furia_guerriera'); b.passi(0.5); expect(e.effetti.find((f) => f.id === 'furia_guerriera')!.finoA - b.sim.mondo.ora).toBeCloseTo(60 * 1.3, 0);
});
test('danni nel tempo: un colpo al secondo, tipo dot; le cure non superano il massimo', () => {
  const b = banco(), e = eroe(b), f = fantoccio(b, 0, 2, { vita: 1000 }), C = b.sim.mondo.s.combattimento; b.eventi(e);
  C.effetto(f, { id: 'veleno', durata: 5, valore: 10, da: e }); b.passi(6); expect(colpi(b.eventi(e), 'dot').map((x) => x.danno)).toEqual([10, 10, 10, 10, 10]); expect(C.cura(e, e, 1e6)).toBe(0); expect(e.vita).toBe(e.vitaMax);
});

// ---------------------------------------------------------------- chi viene spinto
test('chi viene spinto lo sa nello stesso istante, e sa il posto giusto: da un mostro, da un muro, due volte di fila', () => {
  const b = banco({ ostacoli: [{ f: 'rett', x: 40, z: 1.5, mx: 6, mz: 0.1, giro: 0 }] }), C = b.sim.mondo.s.combattimento, e = eroe(b, { livello: 20 }), f = fantoccio(b, 0, -2), dove = () => b.eventi(e).filter((x): x is Extract<Evento, { t: 'correggi' }> => x.t === 'correggi').at(-1);
  muovi(b, e, 7, 0, 0); b.passi(PASSO); b.eventi(e);
  C.infliggi(f, e, { coeff: 0.1, tipo: 'normale', spinta: 2 }); expect(e.z).toBeCloseTo(2);
  const q = dove(); expect(q).toBeDefined(); expect(q!.n).toBe(7); expect(q!.x).toBeCloseTo(e.x); expect(q!.z).toBeCloseTo(e.z);   // prima di qualunque altro passo e di qualunque altro comando
  C.infliggi(f, e, { coeff: 0.1, tipo: 'normale', spinta: 1 }); C.infliggi(f, e, { coeff: 0.1, tipo: 'normale', spinta: 1 }); expect(dove()!.z).toBeCloseTo(4);   // più spinte insieme: l'ultima dice dov'è davvero
  e.x = 40; e.z = 0; f.x = 40; C.infliggi(f, e, { coeff: 0.1, tipo: 'normale', spinta: 5 }); expect(e.z).toBeLessThan(1.5); expect(dove()!.z).toBeCloseTo(e.z);   // contro il muro: il posto dove si è fermato, non quello della spinta intera
});
test('chi è spinto e ha già detto dov\'era prima della spinta non torna indietro', () => {
  const b = banco(), C = b.sim.mondo.s.combattimento, e = eroe(b, { livello: 20 }), f = fantoccio(b, 0, -2); b.passi(1); muovi(b, e, 1, 0, 0);
  C.infliggi(f, e, { coeff: 0.1, tipo: 'normale', spinta: 2 }); muovi(b, e, 2, 0, 0, 0, 0); expect(e.z).toBeCloseTo(2);   // il comando era già in viaggio
});
test('chi non si muove di suo (una Pietra) o non è un giocatore non riceve richiami', () => {
  const b = banco(), C = b.sim.mondo.s.combattimento, e = eroe(b, { livello: 20 }), f = fantoccio(b, 0, 2, { vita: 1e6 }); b.eventi(e); C.infliggi(e, f, { coeff: 0.1, tipo: 'normale', spinta: 2 }); expect(f.z).toBeCloseTo(4); expect(b.eventi(e).some((x) => x.t === 'correggi')).toBe(false);
});
