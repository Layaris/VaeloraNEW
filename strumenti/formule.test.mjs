// Prove delle formule.  Uso:  node --test strumenti/formule.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from './formule.mjs';
import { impronta } from './duelli.mjs';
const leggi = (n) => JSON.parse(readFileSync(new URL('../dati/' + n, import.meta.url), 'utf8'));
const { livelli } = leggi('curva-livelli.json');
const perSalire = (l) => livelli[l - 1].expPerSalire;

test('i numeri del gruppo nel codice e nei dati sono gli stessi', () => {
  const g = leggi('gruppo.json');
  for (let n = 1; n <= 8; n++) assert.equal(F.BONUS_GRUPPO[n], g.bonusEsperienza[n]);
});
test('in gruppo ognuno prende meno per mostro, ma il totale è più alto', () => {
  const solo = F.espGruppo({ mostroLv: 40, livelli: [40] })[0];
  let prima = solo;
  for (let n = 2; n <= 8; n++) {
    const v = F.espGruppo({ mostroLv: 40, livelli: Array(n).fill(40) });
    assert.ok(v[0] < solo); assert.ok(v.reduce((a, b) => a + b, 0) > prima); prima = v.reduce((a, b) => a + b, 0);
  }
});
test('divisione per livello: chi è più alto prende di più', () => {
  const [a, b, c] = F.espGruppo({ mostroLv: 36, livelli: [30, 35, 42], modo: 'livello' });
  assert.ok(a < b); assert.ok(b < c * 1.2);
});
test('oltre 20 livelli di differenza non si condivide; oltre 8 giocatori non si può', () => {
  assert.throws(() => F.espGruppo({ mostroLv: 50, livelli: [50, 29] }));
  assert.throws(() => F.espGruppo({ mostroLv: 50, livelli: Array(9).fill(50) }));
});
test('antitraino: con un mostro altissimo il piccolo non supera il tetto', () => {
  const [, piccolo] = F.espGruppo({ mostroLv: 60, livelli: [50, 32], moltTipo: 90, expPerSalire: perSalire });
  assert.ok(piccolo <= perSalire(32) * 0.02 + 1);
});
test('un mostro molto più debole non dà niente', () => assert.equal(F.espGruppo({ mostroLv: 20, livelli: [40] })[0], 0));
test('il danno non è mai zero e il critico vale 1,8', () => {
  assert.equal(F.danno({ att: 0.001, dif: 99999 }), 1);
  assert.ok(Math.abs(F.danno({ att: 100, dif: 50, critico: true }) / F.danno({ att: 100, dif: 50 }) - 1.8) < 1e-9);
});
test('la potenza delle abilità cresce sempre: 10 punti, C, B, A, S', () => {
  const v = [F.potenzaAbilita(1), F.potenzaAbilita(10), F.potenzaAbilita(10, 'C'), F.potenzaAbilita(10, 'C', 9), F.potenzaAbilita(10, 'B'), F.potenzaAbilita(10, 'B', 9), F.potenzaAbilita(10, 'A'), F.potenzaAbilita(10, 'A', 9), F.potenzaAbilita(10, 'S')];
  for (let i = 1; i < v.length; i++) assert.ok(v[i] > v[i - 1]);
});
test('l\'esperienza per salire cresce a ogni livello', () => { for (let l = 2; l < F.LIVELLO_MASSIMO; l++) assert.ok(perSalire(l) > perSalire(l - 1)); });
test('i valori di riferimento della tabella non sono cambiati per sbaglio', () => {
  assert.equal(Math.round(F.attArma(99)), 418); assert.equal(Math.round(F.difSet(99)), 278); assert.equal(F.espMostro(99), 15986);
});
test('in gruppo nessuno guadagna meno Aurei che da solo (entro l\'1%)', () => {
  const g = leggi('gruppo.json'), resa = [0, 1, 0.94, 0.90, 0.87, 0.84, 0.81, 0.78, 0.75];
  for (let n = 1; n <= 8; n++) assert.ok(Math.abs(resa[n] * (1 + g.bonusAurei[n]) - 1) < 0.01);
});

// ---- equilibrio tra le Vie: controlla i risultati salvati da strumenti/duelli.mjs
test('i risultati dei duelli sono aggiornati (se fallisce: node strumenti/duelli.mjs)', () => assert.equal(leggi('risultati-duelli.json').impronta, impronta()));
test('ogni Via vince tra il 44% e il 56% dei duelli a ogni livello provato', () => {
  const { vie } = leggi('risultati-duelli.json');
  assert.equal(vie.length, 8);
  for (const v of vie) for (const [l, p] of Object.entries(v.vittorie)) assert.ok(p >= 44 && p <= 56, `${v.nome} al livello ${l}: ${p}%`);
});
test('nessuno scontro diretto è più sbilanciato di 67 a 33', () => {
  const r = leggi('risultati-duelli.json');
  for (const [l, s] of Object.entries(r.scontroPeggiore)) assert.ok(s.v >= 33, `${s.chi} contro ${s.contro} al livello ${l}: ${s.v}%`);
});
test('tra la Via più veloce e la più lenta a cacciare ci sono al massimo 15 punti', () => {
  for (const [l, p] of Object.entries(leggi('risultati-duelli.json').scartoFarming)) assert.ok(p <= 15, `livello ${l}: ${p}%`);
});
test('un duello pari dura il tempo giusto: né un attimo né un\'eternità', () => {
  for (const [l, s] of Object.entries(leggi('risultati-duelli.json').durataMediaSecondi)) assert.ok(s >= 15 && s <= 35, `livello ${l}: ${s} s`);
});
