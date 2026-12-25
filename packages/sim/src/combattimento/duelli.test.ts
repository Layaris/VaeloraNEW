// Duelli tra le otto Vie dentro la simulazione vera. Qui si controlla solo che finiscano in un tempo sensato:
// la tabella delle vittorie la stampa node tools/b/duelli.mjs.
import { expect, test } from 'vitest';
import { duello } from './duellanti.ts';

test('due Guerrieri di livello 30 si battono per un tempo da duello, non per un colpo', () => {
  const r = [1, 2, 3, 4].map((s) => duello(0, 1, 30, s).durata), media = r.reduce((a, b) => a + b, 0) / r.length; expect(media).toBeGreaterThan(10); expect(media).toBeLessThan(60);
});
