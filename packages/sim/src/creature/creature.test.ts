import { afterEach, beforeEach, expect, test } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { accendiLibro, LIBRO, libroAcceso, MOSTRI, segniDi, soglieDi } from '@vaelora/shared';
import type { Entita } from '../nucleo.ts';
import { type Banco, banco } from '../mondo/banco.ts';
import { mente } from '../mostri/index.ts';

const uccidi = (b: Banco, e: Entita, id: string, volte = 1) => { for (let i = 0; i < volte; i++) { const x = b.m.s.mostri.crea(id, e.x + 1, e.z); mente(x).rialzato = true; b.m.s.combattimento.infliggi(e, x, { coeff: 0, tipo: 'normale', fisso: 1e9 }); } };
beforeEach(() => accendiLibro()); afterEach(() => accendiLibro(false));

test('spento: non conta niente, e i dati oggi lo tengono spento', () => {
  accendiLibro(false); expect(JSON.parse(readFileSync('dati/creature.json', 'utf8')).acceso).toBe(false); expect(libroAcceso()).toBe(false);
  const b = banco(), e = b.giocatore(0, 0, 10); uccidi(b, e, 'volpe_rossa', 3); expect(e.g!.stato.creature).toBeUndefined();
});
test('ogni pagina ha la sua figura e la sua storia, in italiano e in inglese', () => {
  const t = ['it', 'en'].map((l) => JSON.parse(readFileSync(`content/testi/${l}.json`, 'utf8')) as { creature: { storia: Record<string, string> }; titolo: Record<string, string> }), tutte = LIBRO.flatMap((z) => z.pagine); expect(tutte).toHaveLength(45); expect(new Set(tutte).size).toBe(45);
  for (const id of tutte) { expect(existsSync(`apps/client/public/creature/${id}.webp`), id).toBe(true); for (const x of t) expect(x.creature.storia[id]?.length, id).toBeGreaterThan(20); }
  for (const z of LIBRO) for (const x of t) expect([x.titolo[z.incontrati], x.titolo[z.studiati]].every(Boolean)).toBe(true);
});
test('conta fino al segno pieno e poi basta; il salvataggio lo tiene', () => {
  const b = banco(), e = b.giocatore(0, 0, 30), s = soglieDi('codamozza'); expect(s).toEqual([1, 3, 10]); uccidi(b, e, 'codamozza', 12); expect(e.g!.stato.creature).toEqual({ codamozza: 10 }); expect([0, 1, 2, 3, 9, 10].map((n) => segniDi('codamozza', n))).toEqual([0, 1, 1, 2, 2, 3]);
  expect(JSON.parse(JSON.stringify(b.sim.salva(e.id)!)).stato.creature).toEqual({ codamozza: 10 });
});
test('la zona completa dà il titolo una volta sola, e nessuna forza', () => {
  const b = banco(), e = b.giocatore(0, 0, 60), st = e.g!.stato, z = LIBRO.find((k) => k.id === 'cripta')!; const forza = [e.vitaMax, st.livello].join();
  st.creature = Object.fromEntries(z.pagine.map((k) => [k, soglieDi(k)[2]! - 1])); st.creature[z.pagine[0]!] = 0; uccidi(b, e, z.pagine[0]!); expect(st.titoli).toEqual([z.incontrati]); expect(MOSTRI.get(z.pagine[0]!)!.zona).toBe('cripta');
  for (const k of z.pagine) { st.creature[k] = soglieDi(k)[2]! - 1; uccidi(b, e, k, 2); } expect(st.titoli).toEqual([z.incontrati, z.studiati]); expect([e.vitaMax, st.livello].join()).toBe(forza);
});
test('in gruppo la pagina si riempie a tutti i vicini', () => {
  const b = banco(), a = b.giocatore(0, 0, 5, 'A'), c = b.giocatore(1, 0, 5, 'C'); b.sim.comando(a.id, { t: 'gruppo', azione: 'invita', chi: c.id }); b.sim.comando(c.id, { t: 'gruppo', azione: 'accetta', chi: a.id }); b.avanza(0.1); uccidi(b, a, 'volpe_rossa', 2); expect([a, c].map((e) => e.g!.stato.creature)).toEqual([{ volpe_rossa: 2 }, { volpe_rossa: 2 }]);
});
