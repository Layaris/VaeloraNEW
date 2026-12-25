import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { sfidabile, type RegolePvp } from './ostili.ts';
import { daVicino, suolo, vicinoAllAsta } from './tocco-scena.ts';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
describe('il dito sul mondo', () => {
  it('un raggio che passa accanto a un corpo dice a quanti metri, anche sopra la testa e dietro', () => {
    const d = V(0, 0, 1); expect(vicinoAllAsta(V(0, 1, 0), d, 0.5, 0, 10, 2).dist).toBeCloseTo(0.5); expect(vicinoAllAsta(V(0, 1, 0), d, 0.5, 0, 10, 2).t).toBeCloseTo(10);
    expect(vicinoAllAsta(V(0, 3, 0), d, 0, 0, 10, 2).dist).toBeCloseTo(1); expect(vicinoAllAsta(V(0, 1, 0), d, 0, 0, -4, 2).dist).toBeCloseTo(4);
    const giu = V(0, -1, 1).normalize(), q = vicinoAllAsta(V(0, 6, 0), giu, 0, 0, 5, 2); expect(q.dist).toBeLessThan(1e-6); expect(q.t).toBeCloseTo(Math.hypot(5, 5));
  });
  it('trova il punto di terra, anche in salita, e niente se si guarda il cielo', () => {
    const p = suolo(V(0, 4, 0), V(0, -1, 1).normalize(), () => 0)!; expect(p.z).toBeCloseTo(4, 1); const s = suolo(V(0, 4, 0), V(0, 0, 1), (_, z) => z * 0.2)!; expect(s.z).toBeCloseTo(20, 1); expect(suolo(V(0, 4, 0), V(0, 0.3, 1).normalize(), () => 0)).toBeNull();
  });
});
it('vene ed erbe si lavorano da vicino, le persone no', () => { expect(daVicino('vena_rame')).toBeLessThan(2); expect(daVicino('erba_menta_di_fiume')).toBeLessThan(1.2); expect(daVicino('fabbro')).toBeNull(); expect(daVicino('acqua_lago')).toBeNull(); });
describe('chi si può colpire tra i giocatori', () => {
  const regole: RegolePvp = { livelloMinimo: 15, libera: { livelloMinimo: 15, soloNeutrali: false, divario: 15 } }, mappa = { sicure: [{ x: 0, z: 0, raggio: 50 }], principianti: [{ x: 200, z: 0, raggio: 30 }] };
  const prova = (io: object, lui: object, k: object = {}) => sfidabile({ regno: 'solenne', livello: 20, ...io }, { regno: 'solenne', livello: 20, ...lui }, { io: { x: 100, z: 0 }, lui: { x: 102, z: 0 }, mappa, regole, miHaColpito: false, ...k });
  it('regno contro regno, mai in Pace; in Libera anche i compagni di regno, ma non i molto più deboli', () => {
    expect(prova({}, { regno: 'umbrar' })).toBe(true); expect(prova({ modo: 'pace' }, { regno: 'umbrar' })).toBe(false); expect(prova({}, {})).toBe(false); expect(prova({ modo: 'libera' }, {})).toBe(true); expect(prova({ modo: 'libera', livello: 40 }, {})).toBe(false);
  });
  it('chi ha un titolo negativo o ci ha appena colpito si può colpire anche in Pace', () => { expect(prova({ modo: 'pace' }, { fama: -1 })).toBe(true); expect(prova({ modo: 'pace' }, { fama: 2 })).toBe(false); expect(prova({ modo: 'pace' }, {}, { miHaColpito: true })).toBe(true); });
  it('mai sotto il livello 15, nelle zone sicure e nei prati dei principianti', () => { expect(prova({ livello: 14 }, { fama: -4 })).toBe(false); expect(prova({}, { fama: -4 }, { io: { x: 40, z: 0 } })).toBe(false); expect(prova({}, { fama: -4 }, { lui: { x: 180, z: 0 } })).toBe(false); });
});
