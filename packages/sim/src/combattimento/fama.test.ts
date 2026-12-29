import { DATI, gradoFama, MOSTRI, pratiDi } from '@vaelora/shared';
import { caricaMappa } from '@vaelora/mappe';
import { expect, test } from 'vitest';
import type { Regno } from '@vaelora/protocol';
import type { Entita } from '../nucleo.ts';
import { banco, eroe, fantoccio, type Banco } from './banco.ts';
import { lavoro } from './lavoro.ts';

const due = (opz: { regno?: Regno; lv?: number; neutrale?: boolean; sicure?: any[]; prati?: any[] } = {}) => {
  const b = banco({ neutrale: opz.neutrale ?? true, sicure: opz.sicure ?? [], ...(opz.prati && { principianti: opz.prati }) }), a = eroe(b, { livello: opz.lv ?? 30, nome: 'Uno' }), c = eroe(b, { livello: opz.lv ?? 30, regno: opz.regno ?? 'solenne', nome: 'Due', x: 0, z: 2 }), n = b.sim.mondo.s.combattimento.nemici;
  return { b, a, c, puo: () => [n(a, c), n(c, a)], modo: (e: Entita, modo: 'pace' | 'regno' | 'libera' | 'vendetta') => { b.eventi(e); b.sim.comando(e.id, { t: 'modo', modo }); return b.eventi(e).find((x) => x.t === 'esito') as any; } };
};
const batti = (b: Banco, da: Entita, a: Entita) => { a.vita = 1; b.sim.mondo.s.combattimento.infliggi(da, a, { coeff: 5, tipo: 'normale' }); expect(a.morto).toBe(true); };
const tocca = (b: Banco, da: Entita, a: Entita) => b.sim.mondo.s.combattimento.infliggi(da, a, { coeff: 0.1, tipo: 'normale' });
const alza = (b: Banco, e: Entita) => { b.sim.comando(e.id, { t: 'rialzati', dove: 'villaggio' }); e.g!.invulnerabileFinoA = 0; };

test('i nove titoli della Fama', () => {
  expect([-20000, -15000, -10000, -5000, -1000, -999, 0, 999, 1000, 5000, 10000, 15000, 20000].map(gradoFama).map((v) => v + 0)).toEqual([-4, -4, -3, -2, -1, 0, 0, 0, 1, 2, 3, 4, 4]);
});
test('tre modalità: pace nessuno, regno solo gli altri, libera tutti tranne il gruppo', () => {
  let d = due(); expect(d.puo()).toEqual([false, false]); expect(d.modo(d.a, 'libera').ok).toBe(true); expect(d.puo()).toEqual([true, false]);
  d.b.sim.comando(d.a.id, { t: 'gruppo', azione: 'invita', chi: d.c.id }); d.b.sim.comando(d.c.id, { t: 'gruppo', azione: 'accetta' }); expect(d.b.sim.mondo.s.gruppo.stesso(d.a, d.c)).toBe(true); expect(d.puo()).toEqual([false, false]);
  d = due({ regno: 'umbrar' }); expect(d.puo()).toEqual([true, true]); d.modo(d.a, 'pace'); expect(d.puo()).toEqual([false, true]);
});
const PRATO = [{ x: 0, z: 2, raggio: 1 }];
test('libera: dal suo livello, anche nelle mappe di un regno, mai nella zona sicura; dove la regola chiede le terre di nessuno, solo lì', () => {
  const L = DATI.regole.pvp.libera; expect([L.livelloMinimo, L.soloNeutrali, L.divario]).toEqual([15, false, 15]);
  let d = due({ neutrale: false, lv: 15 }); expect(d.modo(d.a, 'libera').ok).toBe(true); expect(d.puo()).toEqual([true, false]);
  d = due({ lv: 14 }); expect(d.modo(d.a, 'libera')).toMatchObject({ ok: false, motivo: 'livello' }); d.a.g!.stato.modo = 'libera'; expect(d.puo()).toEqual([false, false]);
  d = due({ sicure: PRATO }); d.modo(d.a, 'libera'); expect(d.puo()).toEqual([false, false]);
  L.soloNeutrali = true as false; try { d = due({ neutrale: false }); expect(d.modo(d.a, 'libera')).toMatchObject({ ok: false, motivo: 'solo_neutrali' }); d.a.g!.stato.modo = 'libera'; expect(d.puo()[0]).toBe(false); d = due(); expect(d.modo(d.a, 'libera').ok).toBe(true); } finally { L.soloNeutrali = false; }
});
test('libera: un compagno di regno con 15 livelli meno non si tocca; se è lui a colpire si può rispondere; cattivi e altro regno non cambiano', () => {
  const livelli = (d: ReturnType<typeof due>, a: number, c: number) => { d.a.livello = d.a.g!.stato.livello = a; d.c.livello = d.c.g!.stato.livello = c; };
  let d = due(); d.modo(d.a, 'libera'); livelli(d, 34, 20); expect(d.puo()).toEqual([true, false]); livelli(d, 35, 20); expect(d.puo()).toEqual([false, false]); expect(tocca(d.b, d.a, d.c)).toBe(0);
  d.modo(d.c, 'libera'); expect(d.puo()).toEqual([false, true]); expect(tocca(d.b, d.c, d.a)).toBeGreaterThan(0); expect(d.puo()).toEqual([true, true]); batti(d.b, d.a, d.c); expect(d.a.g!.stato.fama ?? 0).toBe(0);
  d = due(); d.modo(d.a, 'pace'); livelli(d, 60, 20); d.c.g!.stato.fama = -1000; expect(d.puo()).toEqual([true, false]);
  d = due({ regno: 'umbrar' }); livelli(d, 60, 20); expect(d.puo()).toEqual([true, true]);
});
test('prati dei principianti: tra giocatori niente, neanche i cattivi, i regni o la risposta; i mostri sì e i duelli sì', () => {
  let d = due({ prati: PRATO }); d.modo(d.a, 'libera'); expect(d.puo()).toEqual([false, false]); d.c.g!.stato.fama = -20000; expect(d.puo()).toEqual([false, false]); d.c.z = 40; expect(d.puo()).toEqual([true, false]);
  d = due({ regno: 'umbrar', prati: PRATO }); expect(d.puo()).toEqual([false, false]); d.c.z = 5; tocca(d.b, d.c, d.a); d.c.z = 2; expect(d.puo()).toEqual([false, false]);
  const m = fantoccio(d.b, 1, 2); expect(d.b.sim.mondo.s.combattimento.nemici(d.c, m)).toBe(true); expect(d.b.sim.mondo.s.combattimento.nemici(m, d.c)).toBe(true);
  d = due({ prati: PRATO }); d.b.sim.comando(d.a.id, { t: 'duello', azione: 'proponi', chi: d.c.id, scommessa: 0 }); d.b.sim.comando(d.c.id, { t: 'duello', azione: 'accetta', chi: d.a.id }); d.b.passi(4); expect(d.puo()).toEqual([true, true]);
});
test('nella Valle i prati sono le radure dei mostri fino alla zona da 15, e nessuna di quelle dopo', () => {
  const v = caricaMappa('valle_lumeria'); const dentro = (b: { x: number; z: number }) => v.principianti!.some((p) => Math.hypot(p.x - b.x, p.z - b.z) <= p.raggio), storti = v.branchi.filter((b) => dentro(b) !== (MOSTRI.get(b.mostro)!.zona === 'valle')).map((b) => b.mostro); expect(storti).toEqual([]); expect(v.principianti!.length).toBeGreaterThan(0);
  expect(pratiDi('valle_lumeria', [{ mostro: 'predone_bosco', x: 1, z: 1, raggio: 5 }, { mostro: 'lupo_spettrale', x: 2, z: 2, raggio: 5 }, { mostro: 'volpe_rossa', x: 3, z: 3, raggio: 5 }])).toEqual([{ x: 3, z: 3, raggio: 5 }]); expect(pratiDi('terre_confine', [{ mostro: 'volpe_rossa', x: 0, z: 0, raggio: 5 }])).toEqual([]);
});
test('uccidere un compagno di regno che non si difende costa Fama; se si difende no; insistere costa sempre', () => {
  let d = due(); d.modo(d.a, 'libera'); batti(d.b, d.a, d.c); expect(d.a.g!.stato.fama).toBe(-2000); expect(d.a.fama).toBe(-1); expect(d.c.g!.stato.fama ?? 0).toBe(0);
  d = due(); d.modo(d.a, 'libera'); d.modo(d.c, 'libera'); d.b.sim.mondo.s.combattimento.infliggi(d.c, d.a, { coeff: 0.1, tipo: 'normale' }); batti(d.b, d.a, d.c); expect(d.a.g!.stato.fama ?? 0).toBe(0);
  d = due({ regno: 'umbrar' }); for (let i = 0; i < 4; i++) { batti(d.b, d.a, d.c); expect(d.a.g!.stato.fama ?? 0).toBe(i < 3 ? 0 : -200); d.b.passi(6); alza(d.b, d.c); }
});
test('la Fama non cresce col tempo, si ferma ai limiti e il titolo arriva agli altri', () => {
  const d = due(); for (let i = 0; i < 4; i++) { d.b.sim.comando(d.a.id, { t: 'bersaglio', id: null }); d.b.passi(91); } expect(d.a.g!.stato.fama ?? 0).toBe(0);
  d.a.g!.stato.fama = -19000; d.modo(d.a, 'libera'); d.b.eventi(d.c); batti(d.b, d.a, d.c); expect(d.a.g!.stato.fama).toBe(-20000); d.b.passi(0.2);
  expect(d.b.eventi(d.c).filter((e) => e.t === 'appare').at(-1)).toMatchObject({ e: { id: d.a.id, fama: -4, libera: true } });
});
test('chi è cattivo lo colpisce anche chi è in Pace, può rispondere, e batterlo non costa niente', () => {
  const d = due(); d.modo(d.a, 'pace'); expect(d.puo()).toEqual([false, false]); d.c.g!.stato.fama = -999; expect(d.puo()).toEqual([false, false]); d.c.g!.stato.fama = -1000; expect(d.puo()).toEqual([true, false]);
  d.b.sim.mondo.s.combattimento.infliggi(d.a, d.c, { coeff: 0.1, tipo: 'normale' }); expect(d.puo()).toEqual([true, true]); d.b.passi(DATI.regole.fama.siDifende + 1); expect(d.puo()).toEqual([true, false]);
  batti(d.b, d.a, d.c); expect(d.a.g!.stato.fama ?? 0).toBe(0);
});
// numeri proposti (docs/35, 1): qui si accendono solo per provarli
const acceso = (che: { approvato: boolean }, prova: () => void) => { const prima = che.approvato; che.approvato = true; try { prova(); } finally { che.approvato = prima; } };
test('onore dai mostri: pieno da quelli del proprio livello, niente da quelli troppo deboli, più in fretta per i cattivi', () => acceso(DATI.regole.fama.mostri, () => {
  const d = due(), caccia = (lv: number, volte: number, piu = {}) => { for (let i = 0; i < volte; i++) d.b.sim.mondo.annuncia('abbattuto', { chi: d.a, cosa: { livello: lv, m: { dato: 'volpe_rossa' }, ...piu } as unknown as Entita }); return d.a.g!.stato.fama ?? 0; };
  expect(caccia(30, 3)).toBe(0); expect(caccia(35, 1)).toBe(1); expect(caccia(20, 50)).toBe(1); expect(caccia(25, 6)).toBe(2); expect(caccia(30, 1, { m: { dato: 'varro' } })).toBe(12);
  d.a.g!.stato.fama = -10; expect(caccia(30, 10)).toBe(0); expect(caccia(30, 4)).toBe(1);
}));
test("battuti da un giocatore: un solo oggetto può restare a terra, con i limiti decisi; i cattivi rischiano sempre", () => acceso(DATI.regole.pvp.oggettoPerso, () => {
  const giro = (lvDa: number, lvChi: number, fama: number, volte = 300) => { let cadute = 0; for (let i = 0; i < volte; i++) { const d = due({ regno: 'umbrar', lv: 40 }); d.a.livello = d.a.g!.stato.livello = lvDa; d.c.livello = d.c.g!.stato.livello = lvChi; d.c.g!.stato.fama = fama; const st = d.c.g!.stato; st.borsa.fill(null); st.borsa[0] = d.b.sim.mondo.s.oggetti.crea('scheggia_mistica', { quanti: 50 }); let n = 0; d.b.sim.mondo.caso.tra = ((v: typeof d.b.sim.mondo.caso.tra) => (x: number, y: number) => (n++, y === 1 && x === 0 ? (i + 0.5) / volte : v.call(d.b.sim.mondo.caso, x, y)))(d.b.sim.mondo.caso.tra); batti(d.b, d.a, d.c); const resta = st.borsa.reduce((s, o) => s + (o?.quanti ?? 0), 0); expect([50, 30]).toContain(resta); if (resta === 30) { cadute++; const t = [...d.b.sim.mondo.entita.values()].find((e) => e.b)!; expect(t.b).toMatchObject({ oggetto: { quanti: 20 }, di: [d.a.id] }); } } return cadute / volte; };
  expect(giro(35, 30, 0)).toBeCloseTo(0.01, 5); expect(giro(36, 30, 0)).toBe(0); expect(giro(20, 30, 5000, 100)).toBeCloseTo(0.01, 5); expect(giro(60, 30, -1000, 100)).toBeCloseTo(0.1, 5); expect(giro(60, 30, -20000, 100)).toBeCloseTo(0.7, 5);
}));

test('non si cambia modalità durante uno scontro, né coi mostri né in duello; fuori sì', () => {
  const d = due({ regno: 'umbrar' }), C = d.b.sim.mondo.s.combattimento; expect(d.modo(d.a, 'pace').ok).toBe(true); expect(d.a.g!.stato.modo).toBe('pace');
  d.a.ultimoScontro = d.b.sim.mondo.ora; expect(d.modo(d.a, 'regno')).toMatchObject({ ok: false, motivo: 'in_combattimento' }); expect(d.a.g!.stato.modo).toBe('pace'); expect(d.modo(d.a, 'pace').ok).toBe(true);
  d.a.ultimoScontro = -999; expect(d.modo(d.a, 'regno').ok).toBe(true); C.infliggi(d.a, d.c, { coeff: 0.1, tipo: 'normale' }); for (const e of [d.a, d.c]) expect(d.modo(e, 'pace')).toMatchObject({ ok: false, motivo: 'in_combattimento' });
  d.b.passi(11); expect(d.modo(d.c, 'pace').ok).toBe(true); expect(d.puo()).toEqual([true, false]);
  const vero = C.inDuello; C.inDuello = (e) => e === d.c; expect(d.modo(d.c, 'regno')).toMatchObject({ ok: false, motivo: 'in_combattimento' }); C.inDuello = vero;
});
test('Vendetta: Daniele, 28/12: basta un colpo, dura 5 minuti; se la regola si spegne non si sceglie più', () => {
  const V = DATI.regole.pvp.vendetta; expect(V).toMatchObject({ approvato: true, minuti: 5 }); V.approvato = false;
  try { const d = due(); expect(d.modo(d.a, 'vendetta')).toMatchObject({ ok: false, motivo: 'spenta' }); expect(d.a.g!.stato.vendetta).toBeUndefined();
    d.a.g!.stato.vendetta = true; d.modo(d.c, 'libera'); tocca(d.b, d.c, d.a); d.b.passi(DATI.regole.fama.siDifende + 1); expect(d.puo()[0]).toBe(false);   // neanche con una scheda scritta quando era accesa
  } finally { V.approvato = true; }
});
test('Vendetta: come Regno, più chi mi ha attaccato; non costa Fama, le protezioni restano, un duello non conta', () => {
  const V = DATI.regole.pvp.vendetta, pronti = (opz = {}) => { const d = due(opz); d.modo(d.a, 'vendetta'); d.modo(d.c, 'libera'); return d; };
  let d = due({ regno: 'umbrar' }); expect(d.modo(d.a, 'vendetta').ok).toBe(true); expect(d.a.g!.stato).toMatchObject({ modo: 'regno', vendetta: true }); expect(d.puo()[0]).toBe(true);
  d = pronti(); expect(d.puo()[0]).toBe(false); tocca(d.b, d.c, d.a); expect(d.puo()[0]).toBe(true);
  d.b.passi(DATI.regole.fama.siDifende + 5); expect(d.puo()[0]).toBe(true); batti(d.b, d.a, d.c); expect(d.a.g!.stato.fama ?? 0).toBe(0);
  d = pronti(); tocca(d.b, d.c, d.a); d.b.passi(V.minuti * 60 - 2); expect(d.puo()[0]).toBe(true); d.b.passi(3); expect(d.puo()[0]).toBe(false);
  d = pronti(); tocca(d.b, d.c, d.a); d.c.livello = DATI.regole.pvp.livelloMinimo - 1; expect(d.puo()[0]).toBe(false); d.c.livello = 30;
  d.b.passi(11); d.modo(d.a, 'regno'); expect(d.a.g!.stato.vendetta).toBe(false); expect(d.puo()[0]).toBe(false);
  d.modo(d.a, 'vendetta'); expect(d.puo()[0]).toBe(true);   // anche se la si sceglie dopo l'attacco
  d = due(); d.modo(d.a, 'vendetta'); const C = d.b.sim.mondo.s.combattimento; C.inDuello = () => true; tocca(d.b, d.c, d.a); C.inDuello = () => false; expect(d.puo()[0]).toBe(false);
});
test('Vendetta: finisce quando chi ha attaccato muore, per mano di chiunque; chi si vendica non apre un conto contro di sé', () => {
  const pronti = () => { const d = due(); d.modo(d.a, 'vendetta'); d.modo(d.c, 'libera'); tocca(d.b, d.c, d.a); d.b.passi(DATI.regole.fama.siDifende + 1); return d; };
  let d = pronti(); batti(d.b, d.a, d.c); alza(d.b, d.c); d.b.passi(DATI.regole.fama.siDifende + 1); d.modo(d.c, 'pace'); expect(d.puo()[0]).toBe(false);
  d = pronti(); d.b.sim.mondo.annuncia('morte', { chi: d.c, da: undefined } as never); expect(d.puo()[0]).toBe(false);   // ucciso da un mostro
  d = pronti(); batti(d.b, d.c, d.a); alza(d.b, d.a); d.b.passi(DATI.regole.fama.siDifende + 1); expect(d.puo()[0]).toBe(true);   // se cade chi si vendica, il conto resta aperto
  d = pronti(); d.modo(d.c, 'vendetta'); tocca(d.b, d.a, d.c); d.b.passi(DATI.regole.fama.siDifende + 1); d.c.ultimoScontro = -999; expect(d.modo(d.c, 'vendetta').ok).toBe(true); expect(d.puo()).toEqual([true, false]);
});
test('Vendetta: i due lo sanno, una volta per attacco e non a ogni colpo; e quando finisce', () => {
  const d = due(), detti = (e: Entita) => d.b.eventi(e).flatMap((x) => (x.t === 'annuncio' && x.chiave.startsWith('vendetta') ? [[x.chiave, x.valori!.chi]] : [])); d.modo(d.a, 'vendetta'); d.modo(d.c, 'libera'); detti(d.a); detti(d.c);
  for (let i = 0; i < 4; i++) { tocca(d.b, d.c, d.a); d.b.passi(1); } expect(detti(d.a)).toEqual([['vendetta', 'Due']]); expect(detti(d.c)).toEqual([['vendetta_da', 'Uno']]);
  d.b.passi(25); tocca(d.b, d.c, d.a); expect(detti(d.a)).toEqual([['vendetta_dura', 'Due']]); batti(d.b, d.a, d.c); expect(detti(d.a)).toEqual([['vendetta_fine', 'Due']]); expect(detti(d.c)).toEqual([['vendetta_dura', 'Uno']].slice(1).concat([['vendetta_da_dura', 'Uno'], ['vendetta_da_fine', 'Uno']]));
});

// ---- dalla parte di chi viene colpito (docs/11.10): può sempre rispondere, qualunque modalità abbia scelto
const SI_DIFENDE = DATI.regole.fama.siDifende;
test('chi viene colpito può rispondere, solo a chi l\'ha colpito e solo per i secondi scritti nei dati: Pace contro l\'altro regno', () => {
  const d = due({ regno: 'umbrar', neutrale: false }), altro = eroe(d.b, { livello: 30, regno: 'umbrar', nome: 'Terzo', x: 1, z: 2 }), n = d.b.sim.mondo.s.combattimento.nemici; d.modo(d.a, 'pace');
  expect(d.puo()).toEqual([false, true]); expect(tocca(d.b, d.a, d.c)).toBe(0); expect(tocca(d.b, d.c, d.a)).toBeGreaterThan(0); expect(d.puo()).toEqual([true, true]); expect(n(d.a, altro)).toBe(false);
  expect(tocca(d.b, d.a, d.c)).toBeGreaterThan(0); d.b.passi(SI_DIFENDE - 1); expect(d.puo()[0]).toBe(true); d.b.passi(1.5); expect(d.puo()).toEqual([false, true]);
});
test('chi viene colpito può rispondere: Regno contro un compagno in Libera, senza perdere Fama; il colpo ad area non prende chi non c\'entra', () => {
  const d = due(), vicino = eroe(d.b, { livello: 30, nome: 'Vicino', x: 1, z: 2 }), alto = eroe(d.b, { livello: 30, nome: 'Libero', x: -1, z: 2 }); d.b.sim.comando(d.a.id, { t: 'via', id: 'via_lama' }); for (const x of d.a.g!.stato.abilita) x.livello = 10; d.b.sim.mondo.s.giocatore.ricalcola(d.a); d.a.g!.stato.mana = d.a.g!.stato.manaMax; d.modo(d.c, 'libera'); d.modo(alto, 'libera'); expect(d.puo()).toEqual([false, true]);
  tocca(d.b, d.c, d.a); expect(d.puo()).toEqual([true, true]); const vite = [vicino.vita, alto.vita, d.c.vita];
  d.b.sim.comando(d.a.id, { t: 'abilita', n: 0, id: 'ruota_tempesta', dir: 0 }); d.b.passi(2);
  expect([vicino.vita, alto.vita]).toEqual(vite.slice(0, 2)); expect(d.c.vita).toBeLessThan(vite[2]!); tocca(d.b, d.c, d.a); batti(d.b, d.a, d.c); expect(d.a.g!.stato.fama ?? 0).toBe(0);
});
test('rispondere: le protezioni restano: gruppo, livello minimo, zona sicura, e un duello finito non continua', () => {
  let d = due(); d.modo(d.c, 'libera'); tocca(d.b, d.c, d.a); expect(d.puo()[0]).toBe(true); const L = d.c.livello; d.c.livello = DATI.regole.pvp.livelloMinimo - 1; expect(d.puo()[0]).toBe(false); d.c.livello = L;
  d.b.sim.comando(d.a.id, { t: 'gruppo', azione: 'invita', chi: d.c.id }); d.b.sim.comando(d.c.id, { t: 'gruppo', azione: 'accetta' }); expect(d.b.sim.mondo.s.gruppo.stesso(d.a, d.c)).toBe(true); expect(d.puo()).toEqual([false, false]);
  d = due({ sicure: [{ x: 0, z: 40, raggio: 5 }] }); d.modo(d.c, 'libera'); tocca(d.b, d.c, d.a); d.c.z = 40; expect(d.puo()).toEqual([false, false]);
  d = due(); d.b.sim.comando(d.a.id, { t: 'duello', azione: 'proponi', chi: d.c.id, scommessa: 0 }); d.b.sim.comando(d.c.id, { t: 'duello', azione: 'accetta', chi: d.a.id }); d.b.passi(4); expect(d.puo()).toEqual([true, true]); expect(tocca(d.b, d.c, d.a)).toBeGreaterThan(0); expect(tocca(d.b, d.a, d.c)).toBeGreaterThan(0);
  d.b.sim.esci(d.c.id); const c2 = eroe(d.b, { livello: 30, nome: 'Due', x: 0, z: 2 }); expect(d.b.sim.mondo.s.combattimento.nemici(d.a, c2)).toBe(false);
  d = due(); const C = d.b.sim.mondo.s.combattimento, vero = C.inDuello; d.modo(d.c, 'libera'); C.inDuello = () => true; tocca(d.b, d.c, d.a); C.inDuello = vero; expect(d.puo()[0]).toBe(false);
});
test('il riflesso dell\'armatura non è una risposta: chi abbatte un compagno che non si difende paga lo stesso', () => {
  for (const [modo, regno] of [['pace', 'solenne'], ['regno', 'solenne']] as const) {
    const d = due({ regno }); d.modo(d.a, modo); d.modo(d.c, 'libera'); lavoro(d.a).b.riflesso = 0.5; const prima = d.c.vita; tocca(d.b, d.c, d.a); expect(d.c.vita).toBeLessThan(prima); batti(d.b, d.c, d.a); expect(d.c.g!.stato.fama).toBe(-2000);
  }
});
