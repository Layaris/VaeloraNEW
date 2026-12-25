import { expect, test } from 'vitest';
import { aPezzi, PEZZO } from './a-pezzi.ts';

/** un orologio finto: ogni passo dura quello che deve, senza dipendere da quanto è occupata la macchina */
async function prova(durate: number[]) { let ora = 0, pause = 0; const pezzi: number[] = [], fatti: number[] = []; await aPezzi((function* () { for (const [i, d] of durate.entries()) { ora += d; fatti.push(i); yield; } })(), (ms) => pezzi.push(ms), () => ora, async () => { pause++; }); return { pezzi, fatti, pause }; }

test('passi brevi: tutti fatti, in ordine, e nessun pezzo sopra 8 ms', async () => { const n = 4000, { pezzi, fatti, pause } = await prova(Array.from({ length: n }, (_, i) => (i % 7) * 0.4)); expect(fatti).toEqual(Array.from({ length: n }, (_, i) => i)); expect(Math.max(...pezzi)).toBeLessThanOrEqual(8); expect(pause).toBe(pezzi.length - 1); });
test('un passo lungo non si porta dietro gli altri', async () => { const { pezzi } = await prova([1, 1, 20, 1, 1]); expect(pezzi[0]).toBe(22); expect(pezzi[1]).toBe(2); expect(PEZZO).toBeLessThan(8); });
test('niente da fare: finisce subito', async () => { expect(await prova([])).toEqual({ pezzi: [0], fatti: [], pause: 0 }); });
