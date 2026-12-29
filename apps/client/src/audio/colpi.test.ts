import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { addobbo, addosso, type Arma, armaDi, cade, COMPOSTI, contatto, DAI_BRANI, gesto, type Materia, materiaDi, parata, type Parte, schianto } from './colpi.ts';
import { RICETTE } from './ricette.ts';
const base = (JSON.parse(readFileSync(new URL('../../public/suoni/indice.json', import.meta.url), 'utf8')) as Record<string, { suoni: Record<string, [number, number][]> }>).base.suoni;
const ARMI: Arma[] = ['spada', 'spadone', 'pugnali', 'arco', 'tocco'], MATERIE: Materia[] = ['carne', 'osso', 'guscio', 'ferro', 'pietra', 'legno', 'spirito'];
const somma = (l: Parte[]) => l.reduce((t, p) => t + p[1], 0);
test('ogni strato di ogni colpo è nel pacchetto che si scarica per primo', () => {
  const tutti = [...ARMI.flatMap((a) => [...MATERIE.flatMap((m) => contatto(m, a, 1.3, true, 2)), ...gesto(a), ...gesto(a, true)]), ...addosso(true, true), ...addosso(false, false), ...parata(), ...cade(1, true), ...cade(), ...addobbo('corazza_1', true), ...addobbo('tenuta_1', true), ...Object.values(COMPOSTI).flatMap((f) => f())];
  for (const [id] of tutti) expect(base[id], id).toBeTruthy();
});
test('premi e annunci: strati registrati, un pezzo calcolato di riserva, e la prima nota entro un decimo', () => {
  const tutti = Object.assign({}, ...Object.values(JSON.parse(readFileSync(new URL('../../public/suoni/indice.json', import.meta.url), 'utf8')) as Record<string, { suoni: object }>).map((p) => p.suoni)); expect(Object.keys(DAI_BRANI)).toEqual(expect.arrayContaining(['esperienza', 'bottino_raro', 'bottino_leggendario', 'stordito', 'veleno', 'ui_annuncio']));
  for (const [n, f] of Object.entries(DAI_BRANI)) { expect(RICETTE[n]?.varianti, n).toBeGreaterThan(0); const l = f(); for (const [id] of l) expect(tutti[id], id).toBeTruthy(); expect(Math.min(...l.map((p) => p[2] ?? 0))).toBeLessThan(0.1); }
});
test('il contatto parte nell\'istante in cui la lama tocca, con taglio e peso insieme', () => { for (const a of ARMI) for (const m of MATERIE) { const p = contatto(m, a), t0 = p.filter(([, , q = 0]) => q === 0); expect(t0.length, a + m).toBeGreaterThanOrEqual(2); expect(p.some(([id]) => id === 's_corpo')).toBe(true); } });
test('la cima del fendente passa prima del contatto, mai sopra', () => { for (const a of ARMI.filter((x) => x !== 'arco')) for (const u of [false, true]) for (const [id, , quando = 0, tono = 1] of gesto(a, u)) if (id === 's_aria') { const cima = quando + 0.15 / tono; expect(cima, a).toBeLessThan(-0.02); expect(cima, a).toBeGreaterThan(-0.08); } });
test('un critico è chiaramente più grande, uno spadone pesa più di una spada e i pugnali meno', () => {
  for (const a of ARMI) expect(somma(contatto('carne', a, 1, true)) / somma(contatto('carne', a))).toBeGreaterThan(1.35);
  const peso = (a: Arma) => contatto('carne', a).find(([id]) => id === 's_corpo')![1]; expect(peso('spadone')).toBeGreaterThan(peso('spada') * 1.2); expect(peso('pugnali')).toBeLessThan(peso('spada') * 0.8); expect(schianto().length).toBeGreaterThan(1);
});
test('ogni strato dei colpi ha abbastanza varianti da non sembrare una mitragliatrice', () => { for (const [id, n] of [['s_netto', 5], ['s_corpo', 5], ['s_polpa', 4], ['s_aria', 5], ['s_ferro', 4]] as const) expect(base[id].length, id).toBeGreaterThanOrEqual(n); });
test('arma e materia si riconoscono dai nomi del gioco', () => { expect([armaDi('spada_10'), armaDi('spadone_10'), armaDi('pugnali_10'), armaDi('arco_10'), armaDi('ventaglio_10'), armaDi(undefined)]).toEqual(['spada', 'spadone', 'pugnali', 'arco', 'tocco', 'tocco']); expect([materiaDi('scheletro', false), materiaDi('lupo', false), materiaDi('lupo', true), materiaDi(undefined, false)]).toEqual(['osso', 'carne', 'ferro', 'carne']); });
