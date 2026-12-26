import { expect, test } from 'vitest';
import { DATI } from '@vaelora/shared';
import testi from '../../../../content/testi/it.json' with { type: 'json' };
import { DISEGNATI } from './stendardo.ts';

test('ogni parte dello stendardo che sta nei dati ha il suo disegno e il suo nome', () => {
  const S = DATI.compagnie.stendardo, T = testi.compagnia as unknown as Record<string, Record<string, string>>;
  for (const k of ['sagome', 'campi', 'simboli'] as const) { expect([...DISEGNATI[k]].sort()).toEqual([...S[k]].sort()); for (const x of S[k]) expect(T[k]![x], x).toBeTruthy(); } for (const c of S.colori) expect(T.colori![c.id], c.id).toBeTruthy();
  for (const g of DATI.compagnie.semplice.gradi) expect(T.grado![g.id], g.id).toBeTruthy(); for (const [k, l] of [['stile', 'stili'], ['orario', 'orari'], ['lingua', 'lingue']] as const) for (const x of DATI.compagnie.semplice.vetrina[l]) expect(T[k]![x], x).toBeTruthy();
});
