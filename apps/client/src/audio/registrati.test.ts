import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { pezzi, scarto } from './registrati.ts';
import { RICETTE } from './ricette.ts';
import { SR } from './sintesi.ts';
const indice = JSON.parse(readFileSync(new URL('../../public/suoni/indice.json', import.meta.url), 'utf8')) as Record<string, { suoni: Record<string, [number, number][]> }>;
test('ogni suono registrato ha un volume e una priorità in ricette.ts', () => { for (const p of Object.values(indice)) for (const [id, l] of Object.entries(p.suoni)) { expect(RICETTE[id], id).toBeTruthy(); expect(l.length, id).toBeGreaterThan(0); } });
test('lo schiocco dice lo spostamento e i pezzi si tagliano nel punto giusto', () => {
  const s = new Float32Array(SR); const k = 700; s[Math.round(0.02 * SR) + k] = 0.9; expect(scarto(s)).toBe(k); s[SR / 2 + k] = 0.5;
  let n = 0; pezzi(s, { colpo: [[0.5, 0.1], [0.7, 0.1]] }, 1, (id, v, x) => { n++; expect([id, v, x.length, x[0]]).toEqual(['colpo', 0, 0.1 * SR, 0.5]); }); expect(n).toBe(1);
});
