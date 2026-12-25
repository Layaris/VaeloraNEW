import { expect, test } from 'vitest';
// @ts-ignore originale in JavaScript, senza tipi
import * as Originale from '../../../strumenti/formule.mjs';
import * as F from './formule.ts';
import { CURVA, DATI } from './dati.ts';
import { creaCaso } from './caso.ts';

const O = Originale as any;
const CLASSI = ['guerriero', 'ninja', 'eclissario', 'sciamana'] as const;
const caso = creaCaso(7);

test('le formule in TypeScript danno gli stessi risultati di strumenti/formule.mjs', () => {
  for (const k of ['LIVELLO_MASSIMO', 'MOLT_PIU', 'QUOTE_SET', 'TETTI_UCCISIONE', 'PESI_ATT', 'BONUS_GRUPPO'] as const) expect(F[k]).toEqual(O[k]);
  for (let lv = 1; lv <= F.LIVELLO_MASSIMO; lv++) for (const k of ['attArma', 'difSet', 'espMostro', 'aureiMostro', 'tettoUccisione'] as const) expect(F[k](lv)).toBe(O[k](lv));
  for (let d = -20; d <= 20; d++) expect(F.espRelativa(d)).toBe(O.espRelativa(d));
  for (let p = 0; p <= 9; p += 0.25) expect(F.moltPiu(p)).toBe(O.moltPiu(p));
  for (const g of [null, 'C', 'B', 'A', 'S'] as const) for (let l = 0; l <= 10; l++) expect(F.potenzaAbilita(Math.max(1, l), g, l)).toBe(O.potenzaAbilita(Math.max(1, l), g, l));
  for (let i = 0; i < 3000; i++) {
    const stat = { vit: caso.intero(1, 90), int: caso.intero(1, 90), for: caso.intero(1, 90), des: caso.intero(1, 90) };
    const a = { classe: caso.scegli(CLASSI), lv: caso.intero(1, 99), stat, armaLv: caso.intero(1, 99), setLv: caso.intero(1, 99), piu: caso.tra(0, 9), bonus: caso.tra(0, 1), moltClasse: caso.tra(0.7, 1.4), fissi: caso.intero(0, 2000) };
    expect(F.attacco(a)).toBe(O.attacco(a)); expect(F.difesa(a)).toBe(O.difesa(a));
    expect(F.vitaMassima(a)).toBe(O.vitaMassima(a)); expect(F.manaMassimo(a)).toBe(O.manaMassimo(a));
    const d = { att: caso.tra(1, 2000), dif: caso.tra(0, 2000), coeff: caso.tra(0.1, 4), critico: caso.prova(0.5), bonus: caso.tra(-0.2, 0.5), pvp: caso.prova(0.5), coeffPvp: caso.tra(0.1, 0.3) };
    expect(F.danno(d)).toBe(O.danno(d));
    const base = caso.intero(1, 79), g = { mostroLv: caso.intero(1, 99), livelli: Array.from({ length: caso.intero(1, 8) }, () => base + caso.intero(0, 20)), modo: caso.scegli(['equa', 'livello'] as const), affiatamento: caso.tra(0, 0.1), moltTipo: caso.tra(0.8, 8), expPerSalire: caso.prova(0.5) ? (l: number) => CURVA[l - 1].expPerSalire : null };
    expect(F.espGruppo(g)).toEqual(O.espGruppo(g));
  }
});

test('i numeri scritti nelle formule sono gli stessi dei dati', () => {
  const r = DATI.regole;
  expect(F.LIVELLO_MASSIMO).toBe(r.livelloMassimo);
  expect(F.danno({ att: 100, dif: 0, critico: true })).toBeCloseTo(100 * r.combattimento.critico, 9);
  for (const [k, v] of Object.entries(r.esperienza.differenzaLivello)) if (k !== 'oltre') expect(F.espRelativa(Number(k))).toBe(v);
  expect(F.espRelativa(-16)).toBe(r.esperienza.differenzaLivello.oltre);
  expect(F.TETTI_UCCISIONE).toEqual(r.esperienza.tettoPerUccisione.gradini); expect([1, 5, 6, 10, 11, 20, 21, 30, 31, 50, 51, 100].map(F.tettoUccisione)).toEqual([0.2, 0.2, 0.1, 0.1, 0.05, 0.05, 0.03, 0.03, 0.02, 0.02, 0.01, 0.01]);
  for (const c of CURVA) { expect(F.espMostro(c.livello)).toBe(c.mostro.esperienza); expect(Math.round(F.aureiMostro(c.livello))).toBe(c.mostro.aurei); }
  for (const c of DATI.classi.classi) expect(Object.keys(F.PESI_ATT)).toContain(c.id);
  expect(F.coeffPvp(15, r.pvp.coefficienteDanno)).toBe(r.pvp.coefficienteDanno.al15);
  expect(F.coeffPvp(99, r.pvp.coefficienteDanno)).toBeCloseTo(0.26 - 0.0011 * 84, 9);
});
test('fattore delle Vie nei duelli: un numero per ogni Via, in linea retta tra due livelli, fermo ai due capi', () => {
  const v = DATI.regole.pvp.vie, f = v.fattori as Record<string, number[]>;
  expect(Object.keys(f).sort()).toEqual(DATI.classi.classi.flatMap((c) => c.dottrine.map((x) => x.id)).sort());
  for (const [via, l] of Object.entries(f)) {
    expect(l.length).toBe(v.livelli.length); for (const x of l) { expect(x).toBeGreaterThan(0.85); expect(x).toBeLessThan(1.15); }
    v.livelli.forEach((lv, i) => expect(F.fattoreVia(via, lv)).toBeCloseTo(l[i]!, 9));
    expect(F.fattoreVia(via, 1)).toBeCloseTo(l[0]!, 9); expect(F.fattoreVia(via, 120)).toBeCloseTo(l.at(-1)!, 9); expect(F.fattoreVia(via, 40)).toBeCloseTo((l[1]! + l[2]!) / 2, 9);
  }
  for (const [via, armi] of Object.entries(v.fattoriArma as Record<string, Record<string, number[]>>)) for (const [arma, l] of Object.entries(armi)) {
    expect(DATI.classi.classi.find((c) => c.dottrine.some((d) => d.id === via))!.armi.map((a) => a.tipo)).toContain(arma); expect(l.length).toBe(v.livelli.length);
    for (const x of l) { expect(x).toBeGreaterThan(0.85); expect(x).toBeLessThan(1.15); }
    v.livelli.forEach((lv, i) => { expect(F.fattoreVia(via, lv, arma)).toBeCloseTo(l[i]!, 9); expect(F.fattoreVia(via, lv, 'arco')).toBeCloseTo(f[via]![i]!, 9); });
  }
  expect(F.fattoreVia(null, 50)).toBe(1); expect(F.fattoreVia('altro', 50)).toBe(1);
});
