import { describe, expect, it } from 'vitest';
import type { MappaSim } from '@vaelora/protocol';
import { Azioni } from './azioni.ts';
import { CORSA, nuovoMoto, passoMoto, type Voglia } from './movimento.ts';

const mappa = (altro: Partial<MappaSim> = {}): MappaSim => ({ id: 'prova', lato: 400, altezza: () => 0, ostacoli: [], sicure: [], png: [], branchi: [], pietre: [], nascita: { x: 0, z: 0, dir: 0 }, ...altro });
const avanti = (altro: Partial<Voglia> = {}): Voglia => ({ dx: 0, dz: 1, salta: false, moltiplicatore: 1, guarda: null, ...altro });

describe('movimento', () => {
  it('in un secondo di corsa piena fa i metri della velocità di corsa', () => {
    const s = nuovoMoto(0, 0, 0, mappa()); for (let i = 0; i < 30; i++) passoMoto(s, avanti(), mappa()); const z0 = s.z; for (let i = 0; i < 60; i++) passoMoto(s, avanti(), mappa());
    expect(s.z - z0).toBeCloseTo(CORSA, 2);
  });
  it('si ferma entro due decimi di secondo', () => { const s = nuovoMoto(0, 0, 0, mappa()); for (let i = 0; i < 60; i++) passoMoto(s, avanti(), mappa()); for (let i = 0; i < 12; i++) passoMoto(s, avanti({ dz: 0 }), mappa()); expect(Math.hypot(s.vx, s.vz)).toBe(0); });
  it('non attraversa gli ostacoli tondi e quelli ruotati', () => {
    const m = mappa({ ostacoli: [{ f: 'cerchio', x: 0, z: 5, r: 1 }, { f: 'rett', x: 20, z: 5, mx: 3, mz: 0.5, giro: 0.4 }] });
    for (const x of [0.1, 20.2]) { const s = nuovoMoto(x, 0, 0, m); for (let i = 0; i < 180; i++) { passoMoto(s, avanti(), m); const o = m.ostacoli[x < 1 ? 0 : 1]; if (o.f === 'cerchio') expect(Math.hypot(s.x - o.x, s.z - o.z)).toBeGreaterThanOrEqual(o.r + 0.44); else { const c = Math.cos(o.giro), q = Math.sin(o.giro), dx = s.x - o.x, dz = s.z - o.z; /* distanza dal bordo del rettangolo: attorno agli spigoli si gira in tondo, come sul server */ expect(Math.hypot(Math.max(0, Math.abs(dx * c - dz * q) - o.mx), Math.max(0, Math.abs(dx * q + dz * c) - o.mz))).toBeGreaterThanOrEqual(0.44); } } }
  });
  it('non sale una parete', () => { const m = mappa({ altezza: (_x, z) => Math.max(0, z - 3) * 3 }); const s = nuovoMoto(0, 0, 0, m); for (let i = 0; i < 240; i++) passoMoto(s, avanti(), m); expect(s.y).toBeLessThan(0.5); });
  it('il salto torna a terra', () => { const s = nuovoMoto(0, 0, 0, mappa()); passoMoto(s, avanti({ salta: true }), mappa()); let alto = 0; for (let i = 0; i < 90; i++) { passoMoto(s, avanti(), mappa()); alto = Math.max(alto, s.y); } expect(alto).toBeGreaterThan(0.8); expect(s.aTerra).toBe(true); });
});

describe('sequenza dei colpi', () => {
  const gira = (a: Azioni, da: number, sec: number) => { let t = da; for (; t < da + sec; t += 1 / 60) a.aggiorna(t); return t; };
  it('tenendo premuto lega i colpi 1-2-3 e ricomincia', () => { const visti: number[] = []; const a = new Azioni((_n, _m, c) => visti.push(c), () => {}); a.tenuto = true; gira(a, 0, 3); expect(visti.slice(0, 6)).toEqual([1, 2, 3, 1, 2, 3]); });
  it("con l'intervallo della simulazione i colpi partono a quel ritmo", () => { let n = 0; const a = new Azioni(() => n++, () => {}); a.intervallo = 0.5; a.tenuto = true; gira(a, 0, 4.99); expect(n).toBeGreaterThanOrEqual(9); expect(n).toBeLessThanOrEqual(10); });
  it('i colpi in fila non perdono tempo tra uno e l\'altro, nemmeno a 30 fotogrammi', () => { for (const fps of [30, 50, 60, 144]) { const quando: number[] = [], a = new Azioni(() => quando.push(t), () => {}); a.intervallo = 0.55; a.tenuto = true; let t = 0; for (; t < 11.2; t += 1 / fps) a.aggiorna(t); expect(quando.length).toBe(21); expect(quando[20]! - quando[0]!).toBeLessThan(20 * 0.55 + 1 / fps + 1e-6); } });
  it("un'abilità premuta durante un colpo parte appena si può", () => { const visti: string[] = []; const a = new Azioni((n) => visti.push(n), () => {}); a.chiedi('attacco', 0); gira(a, 0, 0.2); a.chiedi('ruota_tempesta', 0.2); gira(a, 0.2, 0.4); expect(visti).toEqual(['attacco', 'ruota_tempesta']); });
  it('un tasto vecchio si dimentica', () => { const visti: string[] = []; const a = new Azioni((n) => visti.push(n), () => {}); a.chiedi('ruota_tempesta', 0); gira(a, 0, 0.1); a.chiedi('attacco', 0.1); gira(a, 0.1, 2); expect(visti).toEqual(['ruota_tempesta']); });
});
