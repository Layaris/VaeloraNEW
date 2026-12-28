// Le abitudini dei famigli: fanno solo le loro, col loro ritmo, e lasciano perdere appena il padrone si muove o combatte.
import { describe, expect, test } from 'vitest';
import type { AspettoFamiglio } from '@vaelora/protocol';
import type { Famiglio } from '../personaggi/famiglio.ts';
import { type Attorno, Indole, QUIETE } from './indole.ts';

const GIORNO: Attorno = { ...QUIETE, fuochi: [{ x: 3, z: 0 }] }, P = { x: 0, z: 0, dir: 0 };
function prova(f: Partial<AspettoFamiglio>, secondi: number, qui: Attorno = GIORNO, o: { v?: (t: number) => number; combatte?: boolean } = {}) {
  let s = 7; const fatti: string[] = [], c = { libero: true, sonno: 45, lasciato: 0, mossa(id: string) { fatti.push(id); }, vai(_x: number, _z: number, fa: string) { fatti.push('vai:' + fa); }, lascia() { this.lasciato++; } }, i = new Indole(() => (s = (s * 16807) % 2147483647) / 2147483647), gesti = new Set<string>();
  for (let t = 0; t < secondi; t += 0.05) { i.passo(0.05, c as unknown as Famiglio, { specie: 'volpe', stadio: 1, ...f }, P, o.v?.(t) ?? 0, qui, o.combatte ?? false); if (i.gesto) gesti.add(i.gesto); i.gesto = ''; } return { fatti, gesti: [...gesti].sort(), c };
}
describe('le abitudini', () => {
  test('ognuno fa le sue due e nessun\'altra', () => {
    expect(prova({ indole: 'curioso', abitudini: ['farfalle', 'fiuta'] }, 400).gesti).toEqual(['farfalle', 'fiuta']); expect(new Set(prova({ indole: 'curioso', abitudini: ['farfalle', 'fiuta'] }, 400).fatti)).toEqual(new Set(['vai:esulta', 'vai:raccoglie'])); expect(prova({ indole: 'fiero', abitudini: ['guardia', 'tuoni'] }, 400).gesti).toEqual(['guardia']);
  });
  test('l\'allegro si muove più spesso del pigro, che si addormenta prima', () => {
    const a = prova({ indole: 'allegro', abitudini: ['fiuta', 'guardia'] }, 900), p = prova({ indole: 'pigro', abitudini: ['fiuta', 'guardia'] }, 900); expect(a.fatti.length).toBeGreaterThan(p.fatti.length * 1.8); expect(p.c.sonno).toBeLessThan(a.c.sonno / 3); expect(a.fatti.length).toBeLessThan(900 / 10);
  });
  test('farfalle solo di giorno e all\'asciutto; il sonno solo se c\'è un fuoco vicino', () => {
    const f = { indole: 'allegro', abitudini: ['farfalle', 'fuoco'] }; expect(prova(f, 300, { ...QUIETE, notte: 1 }).gesti).toEqual([]); expect(prova(f, 300, { ...QUIETE, piove: true, fuochi: [{ x: 40, z: 0 }] }).gesti).toEqual([]); expect(prova(f, 300, { ...GIORNO, notte: 1 }).fatti.every((x) => x === 'vai:dorme')).toBe(true);
  });
  test('trema ai lampi solo chi ne ha paura', () => { const T = { ...QUIETE, lampo: 1 }; expect(prova({ indole: 'fiero', abitudini: ['tuoni', 'fiuta'] }, 1, T).gesti).toEqual(['tuoni']); expect(prova({ indole: 'fiero', abitudini: ['guardia', 'fiuta'] }, 1, T).fatti).toEqual([]); });
  test('fa festa quando ci si ferma dopo una bella corsa, non a ogni passo', () => { const f = { indole: 'allegro', abitudini: ['capriole', 'tuoni'] }; expect(prova(f, 12, GIORNO, { v: (t) => (t < 9 ? 5 : 0) }).fatti).toEqual(['esulta']); expect(prova(f, 12, GIORNO, { v: (t) => (t < 2 ? 5 : 0) }).fatti).toEqual([]); });
  test('mentre si corre o si combatte non gioca; se si riparte lascia il sonnellino', () => { const f = { indole: 'allegro', abitudini: ['fiuta', 'fuoco'] }; expect(prova(f, 300, GIORNO, { v: () => 5 }).fatti).toEqual([]); expect(prova(f, 300, GIORNO, { combatte: true }).fatti).toEqual([]); expect(prova(f, 100, GIORNO, { v: (t) => (t > 90 ? 5 : 0) }).c.lasciato).toBeGreaterThan(0); });
  test('affamato: niente giochi, si guarda la pancia e si accuccia presto', () => { const r = prova({ indole: 'allegro', abitudini: ['fiuta', 'guardia'], fame: true }, 120); expect(new Set(r.fatti)).toEqual(new Set(['fermo2'])); expect(r.gesti).toEqual([]); expect(r.c.sonno).toBeLessThan(15); });
});
