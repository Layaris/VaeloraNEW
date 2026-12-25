import { expect, test } from 'vitest';
import { caricaMappa } from '@vaelora/mappe';
import { DATI } from '@vaelora/shared';
import { creaSimulazione } from '../simulazione.ts';
import { inTempesta } from './tempesta.ts';

const s = (t: string) => Date.parse(t) / 1000, SABATO = s('2026-12-26T16:00:00Z');   // le 17 in Italia

test('l\'orario: sabato e domenica dalle 17 alle 17:30 italiane, anche con l\'ora legale', () => {
  expect(['2026-12-26T16:00:00Z', '2026-12-27T16:29:59Z', '2026-07-04T15:10:00Z'].map((t) => inTempesta(s(t)))).toEqual([true, true, true]);
  expect(['2026-12-26T15:59:59Z', '2026-12-26T16:30:00Z', '2026-12-25T16:10:00Z', '2026-07-04T16:10:00Z'].map((t) => inTempesta(s(t)))).toEqual([false, false, false, false]);
});

test('nella Valle vera: una Pietra ogni venti secondi, dove si arriva a piedi, lontano dal villaggio e dalle altre; dopo mezz\'ora smette', () => {
  const mappa = caricaMappa('valle_lumeria'), sim = creaSimulazione({ mappa, seme: 5, inizio: SABATO - 5 }), m = sim.mondo, viste = new Map<number, { x: number; z: number; ora: number }>(), detti: string[] = [];
  const id = sim.entra({ t: 'entra', nome: 'Alba', classe: 'guerriero', corpo: 'f', regno: 'solenne' }); let peggio = 0;
  const avanza = (secondi: number) => { for (let k = 0; k < secondi * 20; k++) { const t0 = performance.now(); sim.passo(); peggio = Math.max(peggio, performance.now() - t0); for (const e of sim.ritira(id)) { if (e.t === 'pietra' && e.fase === 'annuncio') viste.set(e.id, { x: e.x, z: e.z, ora: m.ora }); if (e.t === 'annuncio') detti.push(e.chiave); } } };
  avanza(4); expect(detti).not.toContain('tempesta.inizio'); avanza(126); expect(detti.filter((k) => k === 'tempesta.inizio')).toHaveLength(1);
  const C = DATI.pietre.comparsa, tutte = [...viste.values()], daSole = (q: { x: number; z: number }) => mappa.pietre.some((p) => p.x === q.x && p.z === q.z), sue = tutte.filter((q) => !daSole(q)); expect(sue.length).toBeGreaterThanOrEqual(6);
  for (let i = 1; i < sue.length; i++) expect(sue[i]!.ora - sue[i - 1]!.ora).toBeCloseTo(20, 0);
  for (const [i, q] of tutte.entries()) { for (const o of tutte.slice(0, i)) expect(Math.hypot(o.x - q.x, o.z - q.z)).toBeGreaterThanOrEqual(C.distanzaTraPietre - 0.01); for (const v of mappa.sicure) expect(Math.hypot(v.x - q.x, v.z - q.z)).toBeGreaterThanOrEqual(C.distanzaMinimaDalVillaggio); }
  expect(peggio).toBeLessThan(400);   // cercare i posti raggiungibili costa una volta sola
  const vero = m.adesso; m.adesso = () => vero() + 1700; avanza(2); expect(detti.at(-1)).toBe('tempesta.fine'); const n = viste.size; avanza(30); expect([...viste.values()].slice(n).every(daSole)).toBe(true);
}, 60000);
