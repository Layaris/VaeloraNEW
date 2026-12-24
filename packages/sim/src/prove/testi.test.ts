// Ogni motivo di rifiuto e ogni annuncio che la simulazione può mandare deve avere un testo da leggere: senza, il giocatore vede solo "non si può".
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

const SIM = fileURLToPath(new URL('../', import.meta.url)), TESTI = fileURLToPath(new URL('../../../../content/testi/it.json', import.meta.url));
test('ogni motivo e ogni annuncio della simulazione ha il suo testo in italiano', () => {
  const testi = new Set<string>(), chiavi = new Map<string, string>();
  const stendi = (o: object, su = ''): void => { for (const [k, v] of Object.entries(o)) if (typeof v === 'string') testi.add(su + k); else stendi(v as object, su + k + '.'); }; stendi(JSON.parse(readFileSync(TESTI, 'utf8')));
  for (const f of readdirSync(SIM, { recursive: true, encoding: 'utf8' })) if (f.endsWith('.ts') && !f.includes('.test.') && !f.startsWith('prove'))
    for (const m of readFileSync(SIM + f, 'utf8').matchAll(/motivo: '([\w.]+)'|\bno\((?:e, )?'([\w.]+)'\)|chiave: '([\w.]+)'/g)) { const k = (m[1] ?? m[2] ?? m[3])!; if (!k.endsWith('.')) chiavi.set(k, f); }
  expect(chiavi.size).toBeGreaterThan(30);
  expect([...chiavi].filter(([k]) => !testi.has(k) && !testi.has('motivo.' + k)).map(([k, f]) => `${k} (${f})`)).toEqual([]);
});
