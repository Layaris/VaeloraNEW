import { expect, test } from 'vitest';
import { chiaveCompagnia, DATI, etichettaGrado, GRADI, membriMassimi, nomeCompagnia, PARTI_STENDARDO, puo, siglaCompagnia, stendardoBuono } from './index.ts';

test('due nomi scritti in modo diverso ma uguali da leggere hanno la stessa chiave', () => {
  for (const [a, b] of [['Città Alta', 'CITTA-ALTA'], ["Lupi dell'Alba", 'lupi dell’alba'], ['Straße', 'STRASSE'], ['Łódź', 'lodz'], ['Ærø', 'aero']] as const) expect(chiaveCompagnia(a), a).toBe(chiaveCompagnia(b)); expect(chiaveCompagnia('Lupi')).not.toBe(chiaveCompagnia('Lupa'));
});
test('nomi e sigle: che cosa va e che cosa no', () => {
  expect(nomeCompagnia('  Lupi   del Nord ')).toBe('Lupi del Nord'); expect(nomeCompagnia('Àèì')).toBe('Àèì'); for (const n of ['ab', 'a b', '-Lupi', 'Lupi-', 'Lupi  - Nord', 'Lupi7', 'Лупи', 'Lu\u0000pi', 'x'.repeat(19), '', null, 7]) expect(nomeCompagnia(n), String(n)).toBeNull();
  expect(siglaCompagnia(' lu9i ')).toBe('LU9I'); for (const s of ['LUP', 'LUPII', 'LÙPI', '1234', 'LU I', undefined]) expect(siglaCompagnia(s), String(s)).toBeNull(); expect(etichettaGrado('Scout del Nord')).toBe('Scout del Nord'); expect(etichettaGrado('Sc')).toBeNull(); expect(etichettaGrado('Quindici lettere')).toBeNull();
});
test('gradi: il Capitano può tutto, gli altri solo il loro', () => {
  expect(GRADI.map((g) => g.id)).toEqual(['capitano', 'vice', 'veterano', 'libero1', 'libero2', 'libero3', 'membro', 'recluta']); expect(GRADI.filter((g) => g.libero)).toHaveLength(3); expect(GRADI[DATI.compagnie.semplice.gradoDiChiEntra]!.id).toBe('recluta'); expect(GRADI[DATI.compagnie.semplice.gradoDiChiFirma]!.id).toBe('membro');
  const nudi = GRADI.map(() => ({ puo: [] as string[] })); expect(puo(nudi, 0, 'espellere')).toBe(true); expect(puo(nudi, 1, 'espellere')).toBe(false); expect(puo(GRADI, 2, 'invitare')).toBe(true); expect(puo(GRADI, 2, 'annunci')).toBe(false); expect(puo(GRADI, 99, 'invitare')).toBe(false); expect(membriMassimi()).toBe(30); expect(membriMassimi(7)).toBe(40);
});
test('stendardo: solo parti che esistono, e il simbolo non sparisce nel campo', () => {
  expect(PARTI_STENDARDO[0]! * PARTI_STENDARDO[1]!).toBe(40); expect(stendardoBuono([0, 0, 0, 1, 2, 3])).toBe(true); for (const s of [[0, 0, 0, 1, 2, 1], [0, 0, 0, 1, 2], [8, 0, 0, 1, 2, 3], [0, 0, 0.5, 1, 2, 3], [0, 0, -1, 1, 2, 3], ['0', 0, 0, 1, 2, 3], null]) expect(stendardoBuono(s), JSON.stringify(s)).toBe(false);
  for (const l of [DATI.compagnie.stendardo.sagome, DATI.compagnie.stendardo.simboli, DATI.compagnie.stendardo.colori.map((c) => c.id)]) expect(new Set(l).size).toBe(l.length);
});
