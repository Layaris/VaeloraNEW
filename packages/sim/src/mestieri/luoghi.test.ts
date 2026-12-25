// I luoghi dei mestieri (rive, vene, erbe, falò, persone) devono esistere nei dati e potersi raggiungere a piedi.
// Si controllano quelli proposti (dati/proposte/luoghi-mestieri.json) e, appena la mappa li ha, quelli veri.
import { describe, expect, it } from 'vitest';
import { caricaMappa } from '@vaelora/mappe';
import { MESTIERI } from '@vaelora/shared';
import type { MappaSim, Ostacolo } from '@vaelora/protocol';
import proposti from '../../../../dati/proposte/luoghi-mestieri.json' with { type: 'json' };
import { VICINO_AL_PNG } from '../oggetti/privato.ts';
import { banco } from '../mondo/banco.ts';

const vera = caricaMappa('valle_lumeria'), conProposte: MappaSim = { ...vera, png: [...vera.png, ...proposti.png], acque: proposti.acque, vene: proposti.vene, erbe: proposti.erbe, falo: proposti.falo };
/** in che punto dell'ostacolo si è, meno il raggio di un corpo */
const dentro = (o: Ostacolo, x: number, z: number, r: number) => { if (o.f === 'cerchio') return Math.hypot(o.x - x, o.z - z) < o.r + r; const c = Math.cos(o.giro ?? 0), s = Math.sin(o.giro ?? 0), dx = x - o.x, dz = z - o.z; return Math.abs(c * dx - s * dz) < o.mx + r && Math.abs(s * dx + c * dz) < o.mz + r; };
const giro = (x: number, z: number, raggi: number[]) => raggi.flatMap((r) => Array.from({ length: 16 }, (_, k) => [x + Math.sin(k * Math.PI / 8) * r, z + Math.cos(k * Math.PI / 8) * r] as const));

for (const [nome, m] of [(vera.acque || vera.vene ? ['nella mappa', vera] : ['proposti', conProposte]) as [string, MappaSim]]) describe('luoghi ' + nome, () => {
  // chi è scritto nella mappa ha già il suo corpo: non è un ostacolo per sé stesso
  const cose = m.ostacoli.filter((o) => !m.png.some((p) => p.x === o.x && p.z === o.z)), buono = (x: number, z: number) => Math.max(Math.abs(x), Math.abs(z)) < m.lato / 2 - 5 && !cose.some((o) => dentro(o, x, z, 0.45)) && Math.hypot(m.altezza(x + 1, z) - m.altezza(x - 1, z), m.altezza(x, z + 1) - m.altezza(x, z - 1)) / 2 < 0.7;
  it('ci sono tutti: tre persone, e ogni minerale e ogni erba dei dati ha almeno una zona', () => {
    for (const id of ['pescatore', 'minatore', 'gioielliere']) expect(m.png.filter((p) => p.id === id).length, id).toBe(1);
    expect([...new Set(m.vene!.map((v) => v.cosa))].sort()).toEqual(MESTIERI.miniera!.minerali.map((x) => x.id).sort()); expect([...new Set(m.erbe!.map((v) => v.cosa))].sort()).toEqual(MESTIERI.erbe!.erbe.map((x) => x.id).sort());
    for (const a of m.acque!) expect(MESTIERI.pesca!.pesci.some((p) => p.ambienti.includes(a.ambiente)), `riva ${a.x} ${a.z}`).toBe(true); expect(m.falo!.length).toBeGreaterThan(0);
  });
  it('ci si arriva: persone e falò liberi, rive a portata di lenza, zone con posto per tutto quello che cresce', () => {
    for (const p of [...m.png.filter((k) => /pescatore|minatore|gioielliere/.test(k.id)), ...m.falo!]) { expect(buono(p.x, p.z), JSON.stringify(p)).toBe(true); expect(giro(p.x, p.z, [2]).filter(([x, z]) => buono(x, z)).length, JSON.stringify(p)).toBeGreaterThan(9); }
    for (const a of m.acque!) expect(giro(a.x, a.z, [3, 4]).filter(([x, z]) => buono(x, z)).length, JSON.stringify(a)).toBeGreaterThan(9);
    for (const v of [...m.vene!, ...m.erbe!]) expect(giro(v.x, v.z, [v.raggio * 0.3, v.raggio * 0.6, v.raggio]).filter(([x, z]) => buono(x, z)).length / 48, JSON.stringify(v)).toBeGreaterThan(0.6);
  });
  it('niente si accavalla: cose della stessa zona a più di due metri, rive e falò con spazio attorno', () => {
    const b = banco(m, 3), e = [...b.m.entita.values()].filter((x) => /^(vena|erba|acqua|falo)/.test(x.modello)); expect(e.length).toBe(m.acque!.length + m.falo!.length + [...m.vene!, ...m.erbe!].reduce((s, z) => s + z.quante, 0));
    for (const x of e) { if (/^(vena|erba)/.test(x.modello)) expect(buono(x.x, x.z), `${x.modello} ${x.x} ${x.z}`).toBe(true); for (const y of e) if (x !== y) expect(Math.hypot(x.x - y.x, x.z - y.z), `${x.modello} e ${y.modello}`).toBeGreaterThan(2); }
    expect(VICINO_AL_PNG).toBeGreaterThanOrEqual(5);
  });
});
