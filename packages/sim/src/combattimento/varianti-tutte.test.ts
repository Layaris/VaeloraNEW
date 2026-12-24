// Una prova per ognuna delle 80 varianti: la frase di dati/classi.json dice una cosa, qui si guarda che succeda davvero.
import { expect, test } from 'vitest';
import { type Classe, type Evento } from '@vaelora/protocol';
import { DATI } from '@vaelora/shared';
import type { Entita } from '../nucleo.ts';
import { banco, type Banco, eroe, fantoccio, senzaCaso } from './banco.ts';
import { ABILITA, valoreDi } from './interprete.ts';
import { lavoro } from './lavoro.ts';

type Colpo = Extract<Evento, { t: 'colpo' }>;
type P = ReturnType<typeof pronto>;
const colpi = (ev: Evento[], tipo = 'abilita') => ev.filter((x): x is Colpo => x.t === 'colpo' && x.tipo === tipo);
/** un eroe di livello 28 con tutte le abilità al grado B; con quale sceglie la variante col comando vero */
function pronto(id: string, quale?: 0 | 1, seme = 1) {
  const a = ABILITA.get(id)!, b = banco({}, seme), e = eroe(b, { classe: a.classe as Classe, via: a.via!, livello: 28, abilita: 10 }), st = e.g!.stato, v = st.abilita.find((x) => x.id === id)!, C = b.sim.mondo.s.combattimento;
  for (const x of st.abilita) if (ABILITA.get(x.id)!.via) x.grado = 'B'; b.sim.mondo.s.giocatore.ricalcola(e); senzaCaso(e); b.passi(0.05);
  if (quale !== undefined) { b.sim.comando(e.id, { t: 'variante', op: 'v', abilita: id, quale }); expect(v.variante).toBe(quale); } b.eventi(e);
  return { b, e, st, v, C, l: lavoro(e), base: a, lancia: (altro: object = {}) => b.sim.comando(e.id, { t: 'abilita', n: 0, id, dir: 0, ...altro }), usa: (sec: number, altro: object = {}) => { b.sim.comando(e.id, { t: 'abilita', n: 0, id, dir: 0, ...altro }); b.passi(sec); return b.eventi(e); }, corri: () => b.sim.comando(e.id, { t: 'muovi', n: 1, dx: 0, dz: 1, x: e.x, z: e.z }) };
}
const nemico = (b: Banco, x: number, z: number, vita = 1e7) => fantoccio(b, x, z, { vita, livello: 28, velocita: 5 });
const rivale = (b: Banco, x: number, z: number) => senzaCaso(eroe(b, { regno: 'umbrar', livello: 28, x, z, nome: 'Rivale' }));
const amico = (p: P, x: number, z: number) => { const c = eroe(p.b, { livello: 28, x, z, nome: 'Amico' }); p.b.sim.comando(p.e.id, { t: 'gruppo', azione: 'invita', chi: c.id }); p.b.passi(0.1); p.b.sim.comando(c.id, { t: 'gruppo', azione: 'accetta', chi: p.e.id }); p.b.passi(0.1); expect(p.b.sim.mondo.s.gruppo.membri(p.e).length).toBe(2); return senzaCaso(c); };
/** spegne la rigenerazione naturale: resta solo la cura dell'abilità */
const senzaRiposo = (...chi: Entita[]) => { for (const e of chi) lavoro(e).rigenera = -1e6; };
const danno = (f: Entita) => 1e7 - f.vita;
/** danno con la variante diviso danno senza, sullo stesso bersaglio fermo */
function rapporto(id: string, quale: 0 | 1, z: number, sec = 5) { const una = (q?: 0 | 1) => { const p = pronto(id, q), f = nemico(p.b, 0, z); p.usa(sec, { bersaglio: f.id, punto: { x: 0, z } }); return danno(f); }; return una(quale) / una(); }
const quota = (id: string, stat: string) => valoreDi(ABILITA.get(id)!.bonus.find((x) => x.stat === stat)!.valori, 10, 'B');
/** danno di un colpo uguale per tutti, senza caso */
const colpo = (p: P, da: Entita, a: Entita, coeff = 20) => p.C.infliggi(da, a, { coeff, tipo: 'normale', senzaCritico: true });
const base = (p: P, chi: Entita = p.e, dir = 0) => { p.b.sim.comando(chi.id, { t: 'attacca', n: 0, dir }); p.b.passi(0.8); };
const vicino = (x: number, atteso: number, scarto = 0.02) => { expect(x).toBeGreaterThan(atteso - scarto); expect(x).toBeLessThan(atteso + scarto); };

const PROVE: Record<string, [() => void, () => void]> = {
  ruota_tempesta: [
    () => { vicino(rapporto('ruota_tempesta', 0, 2), 0.88); const p = pronto('ruota_tempesta', 0), f = nemico(p.b, 0, 5.4); p.usa(2); expect(danno(f)).toBeGreaterThan(0); },
    () => { vicino(rapporto('ruota_tempesta', 1, 2), 5 / 3); const p = pronto('ruota_tempesta', 1), f = nemico(p.b, 0, 2); expect(colpi(p.usa(3)).filter((x) => x.a === f.id).length).toBe(5); expect(p.v.ricarica).toBe(p.base.ricarica + 2); }],
  carica_leone: [
    () => { vicino(rapporto('carica_leone', 0, 6), 0.7); const p = pronto('carica_leone', 0), f = nemico(p.b, 0, 6); expect(p.v.cariche).toBe(2); p.usa(1); expect(p.v.cariche).toBe(1); f.z = p.e.z + 5; expect(colpi(p.usa(1)).length).toBe(1); expect(p.v.cariche).toBe(0); p.usa(1); expect(p.v.prontaA).toBeGreaterThan(p.b.sim.mondo.ora); p.b.passi(8); expect(p.v.cariche).toBe(1); p.b.passi(10); expect(p.v.cariche).toBe(2); },
    () => { const p = pronto('carica_leone', 1), f = nemico(p.b, 0, 6); p.usa(1); expect(f.effetti.find((x) => x.id === 'difesa_giu')!.stat).toEqual({ difesa: -0.1 }); }],
  fendente_sole: [
    () => { vicino(rapporto('fendente_sole', 0, 3), 0.85); const p = pronto('fendente_sole', 0), f = nemico(p.b, 0, 7.8); p.usa(1); expect(danno(f)).toBeGreaterThan(0); },
    () => { const p = pronto('fendente_sole', 1), f = nemico(p.b, 0, 3), fuori = nemico(p.b, 2.5, 3), ev = colpi(p.usa(7)), miei = ev.filter((x) => x.a === f.id); expect(miei.length).toBe(5); vicino(miei[1].danno / miei[0].danno, 0.1, 0.04); expect(ev.filter((x) => x.a === fuori.id).length).toBe(1); }],
  furia_guerriera: [
    () => { const p = pronto('furia_guerriera', 0), d = p.e.difesa; p.usa(0.6); expect(p.e.difesa).toBe(d); expect(p.l.b.velocitaAttacco).toBeCloseTo(quota('furia_guerriera', 'velocitaAttacco') * 2 / 3); },
    () => { const p = pronto('furia_guerriera', 1); p.usa(0.6); const f = p.e.effetti.find((x) => x.id === 'furia_guerriera')!, fine = f.finoA, uccidi = () => { const x = nemico(p.b, 0, 1, 1); colpo(p, p.e, x); expect(x.morto).toBe(true); }; uccidi(); expect(f.finoA - fine).toBeCloseTo(2); for (let i = 0; i < 30; i++) uccidi(); expect(f.finoA - fine).toBeCloseTo(30); }],
  lama_ardente: [
    () => { const p = pronto('lama_ardente', 0), c = amico(p, 5, 0), a = c.attacco; p.usa(0.6); expect(c.attacco / a).toBeCloseTo(1 + quota('lama_ardente', 'attacco') / 2); },
    () => { const p = pronto('lama_ardente', 1), k = () => { p.b.sim.mondo.s.giocatore.ricalcola(p.e); return p.e.critico; }, prima = k(); p.usa(0.6); expect(k() - prima).toBeCloseTo(0.06); }],
  urlo_guerra: [
    () => { const p = pronto('urlo_guerra', 0), f = nemico(p.b, 0, 4); p.usa(1); expect(f.z).toBeCloseTo(2); },
    () => { const p = pronto('urlo_guerra', 1), c = amico(p, 3, 0), f = nemico(p.b, 3, 2); p.usa(0.5); const s = Math.round(p.e.vitaMax * 0.06); expect(c.effetti.find((x) => x.id === 'scudo')!.valore).toBe(s); const v = c.vita; colpo(p, f, c, 0.5); const d = v - c.vita; expect(d).toBe(0); colpo(p, f, c, 40); expect(p.C.ha(c, 'scudo')).toBe(false); expect(c.vita).toBeLessThan(v); expect(p.C.ha(p.e, 'scudo')).toBe(false); }],
  pestone_sismico: [
    () => { const p = pronto('pestone_sismico', 0), f = nemico(p.b, 0, 9.5), dietro = nemico(p.b, 0, -3); p.usa(2); expect(danno(f)).toBeGreaterThan(0); expect(danno(dietro)).toBe(0); },
    () => { const p = pronto('pestone_sismico', 1), f = nemico(p.b, 0, 3); expect(colpi(p.usa(1)).length).toBe(1); const due = colpi((p.b.passi(1), p.b.eventi(p.e))); expect(due.length).toBe(1); vicino(danno(f) / due[0].danno, 3, 0.1); }],
  affondo_ruggente: [
    () => { const lato = (q?: 0) => { const p = pronto('affondo_ruggente', q); nemico(p.b, 0, 2); const f = nemico(p.b, 3, 2.2); p.usa(1.5); return danno(f); }; expect(lato()).toBe(0); expect(lato(0)).toBeGreaterThan(0); },
    () => { const cura = (quanti: number) => { const p = pronto('affondo_ruggente', 1); for (let i = 0; i < quanti; i++) nemico(p.b, i * 0.6 - 0.6, 2.5); p.e.vita = 100; senzaRiposo(p.e); p.usa(1); return (p.e.vita - 100) / p.e.vitaMax; }; vicino(cura(1), 0.03, 0.001); vicino(cura(5), 0.09, 0.001); }],
  pelle_bronzo: [
    () => { const p = pronto('pelle_bronzo', 0), f = nemico(p.b, 0, 2); p.usa(0.6); p.e.vita = p.e.vitaMax; const v = f.vita, d = colpo(p, f, p.e, 5); expect(v - f.vita).toBe(Math.max(1, Math.round(d * 0.08))); },
    () => { const p = pronto('pelle_bronzo', 1), d = p.e.difesa, v = p.e.velocita; p.usa(0.6); expect(p.e.difesa / d).toBeCloseTo(1 + quota('pelle_bronzo', 'difesa') * 0.75); expect(p.e.velocita / v).toBeCloseTo(1.08); }],
  spirito_indomito: [
    () => { const p = pronto('spirito_indomito', 0), f = nemico(p.b, 0, 2), giu = () => { p.e.vita = p.e.vitaMax * 0.16; colpo(p, f, p.e, 0.5); while (p.e.vita > p.e.vitaMax * 0.15) colpo(p, f, p.e, 0.5); }; p.e.vita = p.e.vitaMax * 0.5; colpo(p, f, p.e, 0.5); expect(p.C.ha(p.e, 'spirito_indomito')).toBe(false); const mana = p.st.mana; giu(); expect(p.C.ha(p.e, 'spirito_indomito')).toBe(true); expect(p.st.mana).toBe(mana); expect(p.v.prontaA).toBeGreaterThan(p.b.sim.mondo.ora); p.C.togliEffetto(p.e, 'spirito_indomito'); giu(); expect(p.C.ha(p.e, 'spirito_indomito')).toBe(false); },
    () => { const p = pronto('spirito_indomito', 1), c = amico(p, 8, 0), stat = p.base.bonus[0].stat; p.usa(0.6); const mio = p.e.effetti.find((x) => x.id === 'spirito_indomito')!, suo = c.effetti.find((x) => x.id === 'spirito_indomito')!; expect(suo.stat![stat]).toBeCloseTo(mio.stat![stat] / 2); }],
  lame_gemelle: [
    () => { vicino(rapporto('lame_gemelle', 0, 2), 1, 0.03); const crit = (q?: 0) => { const p = pronto('lame_gemelle', q), f = nemico(p.b, 0, 2); p.e.critico = 1; const n = colpi(p.usa(1.5)); expect(n.length).toBe(q === 0 ? 8 : 5); expect(n.every((x) => x.critico)).toBe(true); return danno(f); }; const p = pronto('lame_gemelle'), k = 1.8 + p.l.b.dannoCritico; vicino(crit(0) / crit(), (k + 0.2) / k, 0.03); },
    () => { vicino(rapporto('lame_gemelle', 1, 3), 0.9); const p = pronto('lame_gemelle', 1), f = nemico(p.b, 0, 5.2); p.usa(1.5); expect(danno(f)).toBeGreaterThan(0); }],
  passo_ombra: [
    () => { const p = pronto('passo_ombra', 0), f = nemico(p.b, 0, 8); p.usa(0.6, { bersaglio: f.id }); expect(p.e.z).toBeGreaterThan(6); const mana = p.st.mana, pronta = p.v.prontaA; p.b.passi(1); p.lancia(); expect(p.e.x).toBeCloseTo(0); expect(p.e.z).toBeCloseTo(0); expect(p.st.mana).toBeGreaterThanOrEqual(mana); expect(p.v.prontaA).toBe(pronta); p.lancia(); expect(p.e.z).toBeCloseTo(0); p.b.passi(12); p.usa(0.6, { bersaglio: f.id }); p.b.passi(3); const z = p.e.z; p.lancia(); expect(p.e.z).toBe(z); },
    () => { vicino(rapporto('passo_ombra', 1, 6), 0.75); const p = pronto('passo_ombra', 1), f = nemico(p.b, 0, 6); expect(colpi([...p.usa(0.6, { bersaglio: f.id }), ...p.usa(0.6, { bersaglio: f.id }), ...p.usa(0.6, { bersaglio: f.id })]).length).toBe(2); expect(p.v.cariche).toBe(0); }],
  pioggia_lame: [
    () => { const tardi = (q?: 0) => { const p = pronto('pioggia_lame', q), f = nemico(p.b, 0, 12); p.usa(1.5); f.z = 3; p.b.passi(5); return colpi(p.b.eventi(p.e)).length; }; expect(tardi()).toBe(0); expect(tardi(0)).toBeGreaterThanOrEqual(3); },
    () => { const strada = (q?: 1) => { const p = pronto('pioggia_lame', q); p.corri(); p.usa(1); return p.e.z / p.e.velocita; }; vicino(strada(1), 1, 0.06); expect(strada()).toBeLessThan(0.75); }],
  velo_notte: [
    () => { const p = pronto('velo_notte', 0); p.usa(5); expect(p.C.ha(p.e, 'velo')).toBe(true); expect(p.e.effetti.find((x) => x.id === 'velo_notte')!.stat!.critico).toBeCloseTo(quota('velo_notte', 'critico') / 2); p.b.passi(1); expect(p.C.ha(p.e, 'velo')).toBe(false); },
    () => { const p = pronto('velo_notte', 1), f = nemico(p.b, 0, 1.5), lancia = () => { p.usa(0.6); p.e.critico = -1; }; lancia(); base(p); base(p); const c = colpi(p.b.eventi(p.e), 'normale'); expect(c[0].critico).toBe(true); expect(c.slice(1).some((x) => x.critico)).toBe(false); expect(c.length).toBeGreaterThan(1); expect(f.vita).toBeLessThan(1e7); p.b.passi(60); lancia(); p.b.passi(3); base(p); expect(colpi(p.b.eventi(p.e), 'normale')[0].critico).toBe(false); }],
  veleno_lunare: [
    () => { const p = pronto('veleno_lunare', 0), f = nemico(p.b, 0, 1.5), forza = () => f.effetti.find((x) => x.id === 'veleno')!.valore! / (p.e.attacco * 0.02); p.usa(0.6); base(p); const uno = forza(); expect(uno).toBeGreaterThanOrEqual(1); for (let i = 0; i < 6; i++) base(p); expect(forza()).toBeCloseTo(3); p.b.passi(7); expect(p.C.ha(f, 'veleno')).toBe(false); },
    () => { const p = pronto('veleno_lunare', 1), r = rivale(p.b, 0, 1.6); r.vita = 300; const sana = p.C.cura(r, r, 100); p.usa(0.6); base(p); expect(p.C.ha(r, 'veleno')).toBe(true); expect(p.C.cura(r, r, 100) / sana).toBeCloseTo(0.75); }],
  freccia_perforante: [
    () => { const tira = (altro: object) => { const p = pronto('freccia_perforante', 0), f = nemico(p.b, 0, 6); p.lancia(altro); let t = 0; while (danno(f) === 0 && t < 3) { p.b.passi(0.05); t += 0.05; } return { d: danno(f), t }; }, veloce = tira({}), carico = tira({ carico: true }); vicino(carico.d / veloce.d, 1.4, 0.02); vicino(carico.t - veloce.t, 1, 0.06); },
    () => { const p = pronto('freccia_perforante', 1), f = nemico(p.b, 0, 8), g = nemico(p.b, 0, 12); p.usa(1.5); expect(f.z).toBeCloseTo(4); expect(g.z).toBe(12); expect(danno(g)).toBeGreaterThan(0); }],
  raffica: [
    () => { vicino(rapporto('raffica', 0, 6), 0.9); const p = pronto('raffica', 0), f = nemico(p.b, 0, 6), g = nemico(p.b, 1, 6); expect(colpi(p.usa(1, { bersaglio: g.id })).every((x) => x.a === g.id)).toBe(true); expect(danno(f)).toBe(0); },
    () => { const p = pronto('raffica', 1), f = nemico(p.b, 0, 5); expect(colpi(p.usa(1)).length).toBe(5); expect(p.e.z).toBeCloseTo(-5, 1); expect(danno(f)).toBeGreaterThan(0); }],
  cielo_frecce: [
    () => { vicino(rapporto('cielo_frecce', 0, 8), 0.8); const p = pronto('cielo_frecce', 0), f = nemico(p.b, 5.8, 8); p.usa(4, { punto: { x: 0, z: 8 } }); expect(danno(f)).toBeGreaterThan(0); },
    () => scappa('cielo_frecce', 1, 2)],
  occhio_falco: [
    () => { const p = pronto('occhio_falco', 0), f = nemico(p.b, 0, 40); p.usa(0.6); p.b.passi(0.5); const fermo = colpo(p, p.e, f); p.corri(); p.b.passi(0.3); expect(fermo / colpo(p, p.e, f)).toBeCloseTo(1.08, 2); p.b.sim.comando(p.e.id, { t: 'muovi', n: 2, dx: 0, dz: 0, x: p.e.x, z: p.e.z }); p.b.passi(1.1); expect(colpo(p, p.e, f)).toBe(fermo); },
    () => { const p = pronto('occhio_falco', 1), c = amico(p, 3, 0), f = nemico(p.b, 0, 3), altro = nemico(p.b, 3, -3), s = senzaCaso(eroe(p.b, { livello: 28, x: -3, z: 0, nome: 'Solo' })), prima = [p.e, c, s].map((x) => colpo(p, x, f) / x.attacco ** 2 * (x.attacco + f.difesa)); p.usa(0.6, { bersaglio: f.id }); expect(p.C.ha(f, 'segno_branco')).toBe(true); expect(p.C.ha(altro, 'segno_branco')).toBe(false); senzaCaso(p.e); const dopo = [p.e, c, s].map((x) => colpo(p, x, f) / x.attacco ** 2 * (x.attacco + f.difesa)); [1.05, 1.05, 1].forEach((k, i) => expect(dopo[i] / prima[i]).toBeCloseTo(k, 2)); }],
  respiro_vento: [
    () => { const p = pronto('respiro_vento', 0); expect(p.st.schivate.massimo).toBe(2); p.usa(0.6); expect(p.st.schivate).toMatchObject({ massimo: 3, cariche: 3 }); p.b.passi(60); expect(p.st.schivate).toMatchObject({ massimo: 2, cariche: 2 }); },
    () => { const p = pronto('respiro_vento', 1), c = amico(p, 5, 0), v = c.velocita; p.usa(0.6); expect(c.velocita / v).toBeCloseTo(1 + quota('respiro_vento', 'corsa')); p.b.passi(29); expect(p.C.ha(c, 'respiro_vento')).toBe(true); p.b.passi(1.5); expect(p.C.ha(c, 'respiro_vento')).toBe(false); }],
  artiglio_spettrale: [
    () => { const p = pronto('artiglio_spettrale', 0); nemico(p.b, 0, 3); const c = colpi(p.usa(1)); expect(c.length).toBe(2); vicino(c[1].danno / c[0].danno, 0.5, 0.03); },
    () => { const p = pronto('artiglio_spettrale', 1), r = rivale(p.b, 0, 3); p.st.mana = 100; senzaRiposo(p.e, r); p.lancia(); const m = p.st.mana, suo = r.g!.stato.mana; p.b.passi(0.4); const tolto = suo - r.g!.stato.mana; expect(tolto).toBeGreaterThan(0); expect(p.st.mana - m).toBeCloseTo(tolto); }],
  balzo_infernale: [
    () => { const p = pronto('balzo_infernale', 0), f = nemico(p.b, 2.5, 8); p.usa(1, { punto: { x: 0, z: 8 } }); expect(Math.hypot(f.x - p.e.x, f.z - p.e.z)).toBeLessThan(1.2); },
    () => { vicino(rapporto('balzo_infernale', 1, 6), 0.8); const p = pronto('balzo_infernale', 1), ora = p.b.sim.mondo.ora; p.lancia({ punto: { x: 0, z: 5 } }); expect(p.v.prontaA - ora).toBeCloseTo(p.base.ricarica - 3); }],
  esplosione_ombra: [
    () => { for (let s = 1; s <= 12; s++) { const p = pronto('esplosione_ombra', 0, s), r = rivale(p.b, 0, 3); p.C.effetto(r, { id: 'lama_ardente', durata: 60, stat: { attacco: 0.1 }, da: r }); p.lancia(); p.b.passi(0.9); expect(r.vita).toBe(r.vitaMax); p.b.passi(0.2); expect(r.vita).toBeLessThan(r.vitaMax); expect(p.C.ha(r, 'lama_ardente')).toBe(false); } },
    () => { vicino(rapporto('esplosione_ombra', 1, 2), 0.88); const p = pronto('esplosione_ombra', 1), f = nemico(p.b, 0, 5.9); p.usa(1); expect(danno(f)).toBeGreaterThan(0); }],
  lama_vorace: [
    () => { const p = pronto('lama_vorace', 0), f = nemico(p.b, 0, 2); p.usa(0.6); p.e.vita = 200; p.st.mana = 10; const d = colpo(p, p.e, f, 1); expect(p.e.vita).toBe(200); expect(p.st.mana - 10).toBeCloseTo(d * quota('lama_vorace', 'furtoVita') * p.st.manaMax / p.e.vitaMax); },
    () => { const p = pronto('lama_vorace', 1), f = nemico(p.b, 0, 2), q = quota('lama_vorace', 'furtoVita'), ruba = (vita: number) => { p.e.vita = p.e.vitaMax * vita; const v = p.e.vita, d = colpo(p, p.e, f, 1); return (p.e.vita - v) / d; }; p.usa(0.6); expect(ruba(0.5)).toBeCloseTo(q); expect(ruba(0.3)).toBeCloseTo(q * 2); }],
  guscio_ombra: [
    () => { const p = pronto('guscio_ombra', 0), d = p.e.difesa; p.usa(0.6); expect(p.e.difesa / d).toBeCloseTo(1 + quota('guscio_ombra', 'difesa') / 2); expect(p.l.b.riflesso).toBeCloseTo(quota('guscio_ombra', 'riflesso') * 2); },
    () => { const p = pronto('guscio_ombra', 1), f = nemico(p.b, 0, 2); p.usa(0.6); expect(colpo(p, f, p.e, 1)).toBe(0); expect(p.e.vita).toBe(p.e.vitaMax); expect(colpo(p, f, p.e, 1)).toBeGreaterThan(0); p.b.passi(11); expect(colpo(p, f, p.e, 1)).toBeGreaterThan(0); p.b.passi(1.1); expect(colpo(p, f, p.e, 1)).toBe(0); }],
  globo_vuoto: [
    () => { const p = pronto('globo_vuoto', 0), v = [nemico(p.b, 0, 4), nemico(p.b, 0, 9), nemico(p.b, 0, 14), nemico(p.b, 2, 15)], fuori = nemico(p.b, 2.5, 8), ev = colpi(p.usa(2)); for (const x of v) expect(ev.filter((q) => q.a === x.id).length).toBe(1); expect(danno(fuori)).toBe(0); },
    () => { vicino(rapporto('globo_vuoto', 1, 8), 1); const p = pronto('globo_vuoto', 1), davanti = nemico(p.b, 0, 4), f = nemico(p.b, 1, 9); const c = colpi(p.usa(2, { bersaglio: f.id })); expect(c.length).toBe(3); expect(c.every((x) => x.a === f.id)).toBe(true); expect(danno(davanti)).toBe(0); }],
  fuoco_vuoto: [
    () => { const tardi = (q?: 0) => { const p = pronto('fuoco_vuoto', q), f = nemico(p.b, 0, 30); p.usa(1, { punto: { x: 0, z: 8 } }); f.z = 9; p.b.passi(6); return colpi(p.b.eventi(p.e)).length; }; expect(tardi()).toBe(0); expect(tardi(0)).toBeGreaterThanOrEqual(4); },
    () => { const mana = (q?: 1) => { const p = pronto('fuoco_vuoto', q); nemico(p.b, 0, 8); nemico(p.b, 1, 8); p.st.mana = p.st.manaMax * 0.3; p.usa(0.6, { punto: { x: 0, z: 8 } }); const m = p.st.mana; p.b.passi(5); return (p.st.mana - m) / p.st.manaMax; }; vicino(mana(1) - mana(), 0.1, 0.021); }],
  spiriti_vendicativi: [
    () => { const p = pronto('spiriti_vendicativi', 0), v = [6, 9, 12].map((z) => nemico(p.b, 0, z)), c = colpi(p.usa(1, { bersaglio: v[0].id })); expect(c.map((x) => x.a)).toEqual([v[0].id, v[1].id, v[2].id, v[0].id]); vicino(c[3].danno / c[0].danno, 0.85 ** 3, 0.06); },
    () => { const p = pronto('spiriti_vendicativi', 1), r = rivale(p.b, 0, 6), f = nemico(p.b, 2, 6); p.usa(0.4, { bersaglio: r.id }); r.g!.stato.abilita[0].livello = 1; p.b.eventi(r); p.b.sim.comando(r.id, { t: 'abilita', n: 0, id: r.g!.stato.abilita[0].id, dir: Math.PI }); expect(p.b.eventi(r).some((x) => x.t === 'esito' && x.motivo === 'silenzio')).toBe(true); p.b.passi(0.55); expect(p.C.ha(r, 'silenzio')).toBe(false); expect(p.C.ha(f, 'silenzio')).toBe(true); p.b.passi(0.4); expect(p.C.ha(f, 'silenzio')).toBe(false); }],
  velo_cinereo: [
    () => { const p = pronto('velo_cinereo', 0), f = nemico(p.b, 0, 2); p.usa(0.6); p.e.vita = p.e.vitaMax; const m = p.st.mana, v = p.e.vita; colpo(p, f, p.e, 6); const vita = v - p.e.vita, mana = m - p.st.mana; vicino(mana / (vita + mana), 0.2, 0.01); p.st.mana = 0; const w = p.e.vita; colpo(p, f, p.e, 6); vicino((w - p.e.vita) / (vita + mana), 1, 0.01); },
    () => { const strada = (q?: 1) => { const p = pronto('velo_cinereo', q); p.usa(0.8); p.corri(); p.b.passi(0.2); const z = p.e.z; p.b.sim.comando(p.e.id, { t: 'abilita', n: 2, id: 'fuoco_vuoto', dir: 0 }); p.b.passi(0.35); return (p.e.z - z) / p.e.velocita / 0.35; }; vicino(strada(1), 1, 0.05); expect(strada()).toBeLessThan(0.6); }],
  patto_sangue: [
    () => { const p = pronto('patto_sangue', 0), v = p.e.vita, ora = p.b.sim.mondo.ora; p.usa(0.4); vicino((v - p.e.vita) / p.e.vitaMax, 0.1, 0.005); vicino(p.e.effetti.find((x) => x.id === 'patto_sangue')!.finoA - ora, p.base.durata * 2, 0.5); },
    () => { const p = pronto('patto_sangue', 1), v = p.e.vita, a = p.e.attacco; p.usa(0.6); expect(p.e.vita).toBe(v); expect(p.e.attacco / a).toBeCloseTo(1 + quota('patto_sangue', 'attacco') * 2 / 3); }],
  alito_fuoco: [
    () => { const p = pronto('alito_fuoco', 0), f = nemico(p.b, 0, 10), lato = nemico(p.b, 3.2, 6); p.usa(2, { bersaglio: f.id }); expect(danno(f)).toBeGreaterThan(0); expect(danno(lato)).toBe(0); },
    () => { const strada = (q?: 1) => { const p = pronto('alito_fuoco', q); p.corri(); p.usa(0.8); return p.e.z / p.e.velocita / 0.8; }; vicino(strada(1), 1, 0.08); expect(strada()).toBeLessThan(0.75); }],
  furia_brace: [
    () => { const tardi = (q?: 0) => { const p = pronto('furia_brace', q), f = nemico(p.b, 0, 20); p.usa(1); f.z = 4; p.b.passi(6); return colpi(p.b.eventi(p.e)).length; }; expect(tardi()).toBe(0); expect(tardi(0)).toBeGreaterThanOrEqual(4); },
    () => { const p = pronto('furia_brace', 1), c = amico(p, 4, 0); c.vita = 200; p.e.vita = 200; senzaRiposo(c, p.e); p.lancia(); p.b.passi(0.35); vicino((c.vita - 200) / c.vitaMax, 0.05, 0.001); expect(p.e.vita).toBe(200); }],
  fenice_nascente: [
    () => { const p = pronto('fenice_nascente', 0); nemico(p.b, 0, 6); const c = colpi(p.usa(3)); expect(c.length).toBe(2); vicino(c[1].danno / c[0].danno, 0.5, 0.02); },
    () => { const p = pronto('fenice_nascente', 1), c = amico(p, 0, 8); p.usa(1.2); expect(c.effetti.find((x) => x.id === 'scudo')!.valore).toBe(Math.round(c.vitaMax * 0.06)); p.C.togliEffetto(c, 'scudo'); c.x = 6; p.b.passi(12); p.usa(1.2); expect(p.C.ha(c, 'scudo')).toBe(false); }],
  scudo_giada: [
    () => { const p = pronto('scudo_giada', 0); p.usa(0.6); expect(p.l.b.vitaAlSecondo).toBeCloseTo(0.004); },
    () => { const p = pronto('scudo_giada', 1), c = amico(p, 5, 0), f = nemico(p.b, 0, 3), ferma = (x: Entita) => p.C.effetto(x, { id: 'stordimento', durata: 0.5, da: f }); p.usa(0.6); for (const x of [p.e, c]) { expect(ferma(x)).toBe(false); expect(ferma(x)).toBe(true); } p.b.passi(20.1); for (const x of [p.e, c]) expect(ferma(x)).toBe(false); }],
  ardore_fenice: [
    () => { const p = pronto('ardore_fenice', 0), c = amico(p, 5, 0), a = c.attacco; p.usa(0.6); expect(c.attacco / a).toBeCloseTo(1 + quota('ardore_fenice', 'attacco') / 2); expect(c.effetti.find((x) => x.id === 'ardore_fenice')!.stat!.critico).toBeCloseTo(0.06); },
    () => { const p = pronto('ardore_fenice', 1), a = p.e.attacco; p.usa(0.6); expect(p.e.attacco / a).toBeCloseTo(1 + quota('ardore_fenice', 'attacco') / 2); expect(p.l.b.velocitaAttacco).toBeCloseTo(0.08); }],
  saetta_errante: [
    () => { const salti = (q?: 0) => { const p = pronto('saetta_errante', q), a = nemico(p.b, 0, 5), b = nemico(p.b, 0, 8); return colpi(p.usa(1, { bersaglio: a.id })).map((x) => (x.a === a.id ? 'a' : x.a === b.id ? 'b' : '?')).join(''); }; expect(salti()).toBe('ab'); expect(salti(0)).toBe('abab'); },
    () => { const p = pronto('saetta_errante', 1), c = amico(p, 4, 0), v = [5, 8, 11].map((z) => nemico(p.b, 0, z)); c.vita = 200; senzaRiposo(c); p.lancia({ bersaglio: v[0].id }); p.b.passi(0.3); vicino((c.vita - 200) / c.vitaMax, 0.03, 0.001); }],
  tempesta: [
    () => scappa('tempesta', 0, 3.5),
    () => { vicino(rapporto('tempesta', 1, 8), 1.2); const p = pronto('tempesta', 1), f = nemico(p.b, 4, 8); p.usa(4, { punto: { x: 0, z: 8 } }); expect(danno(f)).toBe(0); }],
  lancia_luce: [
    () => { const p = pronto('lancia_luce', 0), f = nemico(p.b, 0, 6), s = senzaCaso(eroe(p.b, { livello: 28, x: 3, z: 0, nome: 'Altro' })), prima = colpo(p, s, f); p.usa(1); expect(colpo(p, s, f) / prima).toBeCloseTo(1.08, 2); p.b.passi(5); expect(colpo(p, s, f)).toBe(prima); },
    () => { vicino(rapporto('lancia_luce', 1, 6), 1.2); const p = pronto('lancia_luce', 1), f = nemico(p.b, 0, 6); expect(colpi(p.usa(0.9)).length).toBe(1); f.x = 3; expect(colpi((p.b.passi(1), p.b.eventi(p.e))).length).toBe(1); }],
  fonte_vita: [
    () => { const p = pronto('fonte_vita', 0), c = amico(p, 5, 0), q = valoreDi(p.base.cura!, 10, 'B'); c.vita = p.e.vita = 100; senzaRiposo(c, p.e); p.lancia(); p.b.passi(0.4); for (const x of [c, p.e]) vicino((x.vita - 100) / x.vitaMax, q / 2, 0.001); },
    () => { const cura = (q?: 1) => { const p = pronto('fonte_vita', q); p.e.vita = 100; p.lancia(); p.b.passi(0.4); const subito = p.e.vita - 100; p.b.passi(8.5); const tutta = p.e.vita - 100, fermo = pronto('fonte_vita', q); fermo.e.vita = 100; fermo.b.passi(8.9); return { subito, tutta: tutta - (fermo.e.vita - 100) }; }, a = cura(), l = cura(1); vicino(l.subito / a.subito, 0.5, 0.03); vicino(l.tutta / a.tutta, 0.5 + 0.5 * 1.3, 0.04); }],
  ali_seta: [
    () => { const p = pronto('ali_seta', 0), prima = p.l.b.rigeneraMana; p.usa(0.6); expect(p.l.b.rigeneraMana - prima).toBeCloseTo(0.1); },
    () => { const p = pronto('ali_seta', 1), c = amico(p, 5, 0); for (const x of [c, p.e]) p.C.effetto(x, { id: 'rallentamento', durata: 60, valore: 0.4 }); p.usa(0.6); for (const x of [c, p.e]) expect(p.C.ha(x, 'rallentamento')).toBe(false); }],
};
/** un nemico che si allontana piano dall'area: con la variante viene inseguito e prende più colpi */
function scappa(id: string, quale: 0 | 1, passo: number) {
  const quanti = (q?: 0 | 1) => { const p = pronto(id, q), f = nemico(p.b, 0, 8); p.lancia({ punto: { x: 0, z: 8 }, bersaglio: f.id }); for (let k = 0; k < 80; k++) { p.b.passi(0.05); f.x += passo * 0.05; } return colpi(p.b.eventi(p.e)).length; };
  expect(quanti(quale)).toBe(ABILITA.get(id)!.colpi); expect(quanti()).toBeLessThan(ABILITA.get(id)!.colpi);
}

const VIE = DATI.classi.classi.flatMap((c) => c.dottrine.flatMap((d) => d.abilita as { id: string; nome: string; varianti: string[] }[]));
test('ogni variante dei dati ha la sua prova', () => { expect(Object.keys(PROVE).sort()).toEqual(VIE.map((a) => a.id).sort()); });
for (const a of VIE) a.varianti.forEach((frase, i) => test(`${a.nome} — ${frase}`, () => PROVE[a.id][i]()));

test('uscire e rientrare non regala cariche né parate: si riprende da dove si era', () => {
  const rientra = (p: P) => { const s = JSON.parse(JSON.stringify(p.b.sim.esci(p.e.id)!)), id = p.b.sim.entra({ t: 'entra', nome: 'x', classe: p.st.classe, corpo: 'm', regno: 'solenne' }, s); return senzaCaso(p.b.sim.mondo.giocatori.get(id)!); };
  const p = pronto('carica_leone', 0), manca = () => lavoro(p.e).cariche.carica_leone.prossima - p.b.sim.mondo.ora; p.usa(1); expect(p.v.cariche).toBe(1);
  const m = manca(), r = rientra(p), v = r.g!.stato.abilita.find((x) => x.id === 'carica_leone')!; expect(v).toMatchObject({ variante: 0, cariche: 1 }); expect(lavoro(r).cariche.carica_leone.prossima - p.b.sim.mondo.ora).toBeCloseTo(m); p.b.passi(m + 0.1); expect(v.cariche).toBe(2);
  const g = pronto('guscio_ombra', 1), f = nemico(g.b, 0, 2); g.usa(0.6); expect(colpo(g, f, g.e, 1)).toBe(0); const q = rientra(g); q.g!.invulnerabileFinoA = 0; expect(g.C.ha(q, 'guscio_ombra')).toBe(true); expect(colpo(g, f, q, 1)).toBeGreaterThan(0); g.b.passi(12.1); expect(colpo(g, f, q, 1)).toBe(0);
});
