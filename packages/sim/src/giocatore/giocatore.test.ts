import { expect, test } from 'vitest';
import type { Evento } from '@vaelora/protocol';
import { attaccoConArma, CURVA, curvaDi, DATI } from '@vaelora/shared';
import type { Entita } from '../nucleo.ts';
import { banco, type Banco, eroe, fantoccio, mappaPiatta } from '../combattimento/banco.ts';
import { lavoro } from '../combattimento/lavoro.ts';
import { creaSimulazione } from '../simulazione.ts';

const R = DATI.regole, S = (b: Banco) => b.sim.mondo.s, esiti = (ev: Evento[]) => ev.filter((x) => x.t === 'esito').map((x: any) => (x.ok ? 'ok' : x.motivo));
const uccidi = (b: Banco, e: Entita, da: Entita) => { e.vita = 1; S(b).combattimento.infliggi(da, e, { coeff: 50, tipo: 'normale' }); };

test('personaggio nuovo: caratteristiche della classe, borsa vuota di 180 caselle, vita piena, corsa dei dati', () => {
  for (const c of DATI.classi.classi) {
    const b = banco(), e = eroe(b, { classe: c.id as any }), st = e.g!.stato;
    expect(st.caratteristiche).toEqual(c.base); expect(st.borsa.length).toBe(180); expect(st.barra.length).toBe(6); expect(e.vita).toBe(e.vitaMax); expect(st.mana).toBe(st.manaMax); expect(e.velocita).toBe(R.combattimento.velocitaCorsa);
    expect(e.critico).toBeCloseTo(0.05 + ((c as any).bonusCritico ?? 0) + 0.002 * c.base.des);
  }
});
test('l\'attacco usa l\'arma indossata per il fattore del suo tipo', () => {
  const b = banco(), e = eroe(b), o = S(b).oggetti.bonus(e), arma = DATI.classi.classi[0].armi.find((a) => a.tipo === o.arma?.tipo)!;
  expect(e.attacco).toBeCloseTo(attaccoConArma({ classe: 'guerriero', lv: 1, stat: e.g!.stato.caratteristiche, arma: o.attArma * arma.att }));
});
test('lanterne: un punto al 25, 50 e 75%; al livello nuovo vita piena e punti abilità', () => {
  const b = banco(), e = eroe(b), st = e.g!.stato, G = S(b).giocatore, serve = st.espPerSalire; b.eventi(e);
  G.esperienza(e, Math.ceil(serve * 0.25)); expect(st.puntiCaratteristica).toBe(1); G.esperienza(e, Math.ceil(serve * 0.5)); expect(st.puntiCaratteristica).toBe(3); e.vita = 10;
  G.esperienza(e, serve); expect(st.livello).toBe(2); expect(st.puntiCaratteristica).toBe(3 + 1);   // l'avanzo vale già un terzo del livello 2
  expect(e.vita).toBe(e.vitaMax); expect(st.esp).toBeLessThan(st.espPerSalire);
  const ev = b.eventi(e); expect(ev.filter((x) => x.t === 'esperienza').length).toBe(3); expect(ev.some((x) => x.t === 'livello' && x.livello === 2)).toBe(true);
  const c = banco(), f = eroe(c, { livello: 99 }), sf = f.g!.stato; expect(sf.livello).toBe(99); expect(sf.puntiCaratteristica).toBe(98 * 3); expect(sf.puntiAbilita).toBe(4 + 94); S(c).giocatore.esperienza(f, 2e9); expect(sf.livello).toBe(100); expect(sf.puntiCaratteristica).toBe(297); S(c).giocatore.esperienza(f, 2e9); expect(sf.livello).toBe(100); expect(sf.esp).toBe(0);
});
test('un premio enorme fa salire più livelli insieme', () => { const b = banco(), e = eroe(b); S(b).giocatore.esperienza(e, CURVA.slice(0, 9).reduce((s, c) => s + c.expPerSalire, 0)); expect(e.livello).toBe(10); expect(e.g!.stato.puntiCaratteristica).toBe(27); });
test('caratteristiche: servono i punti, massimo 90, la vita massima cresce', () => {
  const b = banco(), e = eroe(b), st = e.g!.stato, cmd = () => b.sim.comando(e.id, { t: 'caratteristica', quale: 'vit' }); b.eventi(e); cmd(); st.puntiCaratteristica = 100; const v = e.vitaMax; cmd(); expect(e.vitaMax).toBeGreaterThan(v); expect(st.caratteristiche.vit).toBe(7);
  for (let i = 0; i < 90; i++) cmd(); expect(st.caratteristiche.vit).toBe(90); const x = esiti(b.eventi(e)); expect(x[0]).toBe('senza_punti'); expect(x.at(-1)).toBe('massimo');
  b.sim.comando(e.id, { t: 'caratteristica', quale: '__proto__' as any }); expect(esiti(b.eventi(e))).toEqual(['sconosciuta']);
});
test('Via dal livello 5, punti abilità, grado C al decimo punto, cambio di Via senza perdere nulla', () => {
  const b = banco(), e = eroe(b, { livello: 4 }), st = e.g!.stato, via = (id: string) => b.sim.comando(e.id, { t: 'via', id }), impara = (abilita: string) => b.sim.comando(e.id, { t: 'impara', abilita }); b.eventi(e);
  via('via_lama'); expect(st.via).toBeNull(); S(b).giocatore.esperienza(e, st.espPerSalire); expect(st.puntiAbilita).toBe(4); via('via_pugnale'); via('via_lama'); expect(st.via).toBe('via_lama'); expect(st.abilita.length).toBe(6);
  impara('urlo_guerra'); impara('ruota_tempesta'); expect(st.puntiAbilita).toBe(3); expect(st.barra).toContain('ruota_tempesta'); expect(esiti(b.eventi(e))).toEqual(['livello', 'non_tua', 'ok', 'non_tua', 'ok']);
  while (st.livello < 12) S(b).giocatore.esperienza(e, st.espPerSalire); for (let i = 0; i < 12; i++) impara('ruota_tempesta'); const r = st.abilita.find((a) => a.id === 'ruota_tempesta')!; expect(r.livello).toBe(10); expect(r.grado).toBe('C'); lavoro(e).libri.ruota_tempesta = 4;
  via('via_scudo'); const u = st.abilita.find((a) => a.id === 'urlo_guerra')!; expect([u.livello, u.grado, lavoro(e).libri.urlo_guerra]).toEqual([10, 'C', 4]); expect(st.barra).toContain('urlo_guerra');
});
test('rigenerazione: 2% al secondo fuori dal combattimento, 0,4% dentro', () => {
  const b = banco(), e = eroe(b), f = fantoccio(b, 0, 3); e.vita = 100; b.passi(5); expect(e.vita - 100).toBeCloseTo(e.vitaMax * 0.02 * 5, 5);
  S(b).combattimento.infliggi(f, e, { coeff: 1, tipo: 'normale' }); const v = e.vita; b.passi(5); expect(e.vita - v).toBeCloseTo(e.vitaMax * 0.004 * 5, 5);
});
test('pozioni: 22% della vita tipica in 3 secondi, una ogni 8, si consumano', () => {
  const b = banco(), e = eroe(b, { livello: 10 }), st = e.g!.stato, f = fantoccio(b, 0, 3), bevi = () => b.sim.comando(e.id, { t: 'pozione', tipo: 'vita' }); st.pozioni.vita = 2; e.vita = 100; S(b).combattimento.infliggi(f, e, { coeff: 0.01, tipo: 'normale' }); const v = e.vita; b.eventi(e);
  bevi(); bevi(); expect(esiti(b.eventi(e))).toEqual(['ok', 'in_ricarica']); expect(st.pozioni.vita).toBe(1); b.passi(3.5);
  expect(e.vita - v).toBeCloseTo(curvaDi(10).giocatoreTipico.vita * 0.22 + e.vitaMax * 0.004 * 3.5, 3); b.passi(5); bevi(); b.passi(9); bevi(); expect(esiti(b.eventi(e))).toEqual(['ok', 'finite']);
});
test('sconfitta: dal 15 si perde il 2%, mai in PvP né sotto il livello; l\'Eco ne ridà tre quarti', () => {
  const b = banco({ nascita: { x: 50, z: 50, dir: 0 } }), e = eroe(b, { livello: 15, x: 0, z: 0 }), st = e.g!.stato, f = fantoccio(b, 0, 3), G = S(b).giocatore; G.esperienza(e, st.espPerSalire * 0.3); const prima = st.esp, persa = Math.round(st.espPerSalire * 0.02), punti = st.puntiCaratteristica; b.eventi(e);
  uccidi(b, e, f); expect(e.morto).toBe(true); expect(st.vita).toBe(0); expect(st.esp).toBe(prima - persa); b.sim.comando(e.id, { t: 'rialzati', dove: 'qui' }); expect(e.morto).toBe(true);
  b.sim.comando(e.id, { t: 'rialzati', dove: 'villaggio' }); expect([e.x, e.z, e.morto]).toEqual([50, 50, false]); expect(S(b).combattimento.ha(e, 'debolezza')).toBe(true); expect(S(b).combattimento.infliggi(f, e, { coeff: 1, tipo: 'normale' })).toBe(0);
  e.x = 1; e.z = 0; b.passi(0.5); expect(st.esp).toBe(prima - persa + Math.round(persa * 0.75)); expect(st.puntiCaratteristica).toBe(punti);
  const g = eroe(b, { livello: 14 }), eg = g.g!.stato; G.esperienza(g, 1000); uccidi(b, g, f); expect(eg.esp).toBe(1000); b.passi(5.1); b.sim.comando(g.id, { t: 'rialzati', dove: 'qui' }); expect(g.morto).toBe(false); expect(g.vita / g.vitaMax).toBeCloseTo(0.3, 1);
  const h = eroe(b, { livello: 16, regno: 'umbrar' }), hs = h.g!.stato; G.esperienza(h, 5000); e.g!.invulnerabileFinoA = 0; h.x = e.x; h.z = e.z; for (let i = 0; i < 20 && !h.morto; i++) { h.vita = 1; S(b).combattimento.infliggi(e, h, { coeff: 5, tipo: 'normale' }); } expect(h.morto).toBe(true); expect(hs.esp).toBe(5000);
});
test('aurei: mai sotto zero', () => { const b = banco(), e = eroe(b), G = S(b).giocatore, a = e.g!.stato.aurei; expect(G.aurei(e, 100)).toBe(true); expect(G.aurei(e, -a - 101)).toBe(false); expect(e.g!.stato.aurei).toBe(a + 100); expect(G.aurei(e, NaN)).toBe(false); });

test('salvataggio e ripresa: non si perde nulla, neanche su un server appena acceso', () => {
  const b = banco(), e = eroe(b, { livello: 12, via: 'via_lama', abilita: 4, x: 12, z: -7 }), st = e.g!.stato; S(b).giocatore.esperienza(e, st.espPerSalire * 0.6); S(b).giocatore.aurei(e, 777); b.passi(30);
  st.abilita[0].livello = 10;                    // quella di base cresce da sola
  b.sim.comando(e.id, { t: 'abilita', n: 0, id: 'lama_ardente', dir: 0 }); b.passi(3); lavoro(e).libri.ruota_tempesta = 3; st.abilita.find((a) => a.id === 'ruota_tempesta')!.libri = 3; e.vita = 200; st.vita = 200; const attacco = e.attacco, manca = st.abilita.find((a) => a.id === 'lama_ardente')!.prontaA - b.sim.mondo.ora;
  const prima = structuredClone(st), salvato = JSON.parse(JSON.stringify(b.sim.esci(e.id)!)); expect(b.sim.mondo.giocatori.size).toBe(0);
  const altra = creaSimulazione({ mappa: mappaPiatta(), seme: 99 }), id = altra.entra({ t: 'entra', nome: 'Altro', classe: 'ninja', corpo: 'f', regno: 'umbrar' }, salvato), r = altra.mondo.giocatori.get(id)!, rs = r.g!.stato;
  const senzaOre = (s: typeof st) => ({ ...s, abilita: s.abilita.map((a) => ({ ...a, prontaA: 0 })) }); expect(senzaOre(rs)).toEqual(senzaOre(prima)); expect([r.x, r.z, r.vita]).toEqual([12, -7, 200]); expect(r.attacco).toBeCloseTo(attacco); expect(lavoro(r).libri.ruota_tempesta).toBe(3); expect(lavoro(r).lanterne).toBe(2);
  expect(rs.abilita.find((a) => a.id === 'lama_ardente')!.prontaA - altra.mondo.ora).toBeCloseTo(manca); expect(altra.salva(id)!.stato).toEqual(altra.mondo.giocatori.get(id)!.g!.stato);
  for (let i = 0; i < 20 * 95; i++) altra.passo(); expect(r.attacco).toBeLessThan(attacco);                              // il potenziamento ripreso finisce
});
test('chi esce sconfitto rientra sconfitto', () => { const b = banco(), e = eroe(b), f = fantoccio(b, 0, 2); uccidi(b, e, f); const s = b.sim.esci(e.id)!, id = b.sim.entra({ t: 'entra', nome: 'x', classe: 'guerriero', corpo: 'm', regno: 'solenne' }, s), r = b.sim.mondo.giocatori.get(id)!; expect(r.morto).toBe(true); b.sim.comando(id, { t: 'rialzati', dove: 'villaggio' }); expect(r.vita).toBe(r.vitaMax); });
test('i tonici attivi restano dopo l\'uscita, i controlli no', () => {
  const b = banco(), e = eroe(b), C = S(b).combattimento; C.effetto(e, { id: 'tonico_del_cervo', durata: 900, stat: { corsa: 0.1 }, da: e }); C.effetto(e, { id: 'rallentamento', durata: 3, valore: 0.3 }); b.passi(10); C.effetto(e, { id: 'blocco', durata: 1.5 });
  const r = b.sim.mondo.giocatori.get(b.sim.entra({ t: 'entra', nome: 'x', classe: 'guerriero', corpo: 'm', regno: 'solenne' }, b.sim.esci(e.id)!))!;
  expect(r.effetti.map((f) => f.id)).toEqual(['tonico_del_cervo']); expect(r.effetti[0].finoA - b.sim.mondo.ora).toBeCloseTo(890); expect(r.velocita).toBeCloseTo(6.2 * 1.1);
});
test('barra: si mette, si scambia, si svuota; solo abilità imparate', () => {
  const b = banco(), e = eroe(b, { livello: 6, via: 'via_lama', abilita: 1 }), st = e.g!.stato, barra = (casella: number, id: string | null) => b.sim.comando(e.id, { t: 'barra', casella, id }); st.barra = ['colpo_spaccaguardia', null, null, null, null, null]; b.eventi(e);
  barra(3, 'carica_leone'); barra(0, 'carica_leone'); expect(st.barra).toEqual(['carica_leone', null, null, 'colpo_spaccaguardia', null, null]); barra(0, null); expect(st.barra[0]).toBeNull();
  barra(9, null); barra(1, 'urlo_guerra'); expect(esiti(b.eventi(e))).toEqual(['non_valida', 'non_valida']);
});
