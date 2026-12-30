// Lo spadone: due mani sull'elsa in ogni istante, punta fuori dal terreno, piedi che non strisciano, cambio d'arma a metà di una mossa.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { corredoDi } from './corredi.ts';
import { MOSSE } from './mosse-guerriero.ts';
import { MOSSE_SPADONE } from './mosse-spadone.ts';
import { caricaProva, scena, spadone } from './scena-prova.ts';

let seme = 1; const caso = Math.random; beforeEach(() => { seme = 1; Math.random = () => (seme = (seme * 16807) % 2147483647) / 2147483647; }); afterAll(() => { Math.random = caso; });
beforeAll(caricaProva);
const DUE = Object.keys(MOSSE_SPADONE).filter((n) => !/^(caduta|morte|fermo|guardia|cammina|corre|arresto|ferma)/.test(n));
type S = ReturnType<typeof scena>;
const conSpadone = (suolo?: (x: number, z: number) => number, all = false) => { const s = scena(suolo); s.p.cambia(spadone); s.p.allerta = all; s.passo(0.8); return s; };
const osso = (s: S, n: string) => s.p.ossa.get(n)!, dove = (o: THREE.Object3D) => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
/** metri fra il pugno sinistro e il suo posto sull'elsa */
const stacco = (s: S) => dove(osso(s, 'presa_l')).distanceTo(dove(osso(s, 'presa_r')).addScaledVector(new THREE.Vector3(0, 1, 0).transformDirection(osso(s, 'presa_r').matrixWorld), -spadone.elsa!));
const guarda = (s: S, secondi: number, suolo: (x: number, z: number) => number = () => 0) => { let mano = 0, punta = 9, giro = 0; const g = osso(s, 'lowerarm_l'), q = g.getWorldQuaternion(new THREE.Quaternion()), o = new THREE.Quaternion(); s.passo(secondi, () => { mano = Math.max(mano, stacco(s)); const p = dove(s.p.puntaLama); punta = Math.min(punta, p.y - suolo(p.x, p.z)); g.getWorldQuaternion(o); giro = Math.max(giro, o.angleTo(q)); q.copy(o); }); return { mano, punta, giro: giro * 57.3 }; };

describe('spadone a due mani', () => {
  it('la scheda sceglie il corredo dal nome dell\'arma', () => { expect(corredoDi('spadone_10')).toBe('spadone'); expect(corredoDi('spada_10')).toBe('sciabola'); expect(corredoDi(undefined)).toBe('sciabola'); });
  it('stesse mosse, stesse durate e stessi istanti dei colpi della sciabola nelle abilità', () => {
    expect(Object.keys(MOSSE_SPADONE).sort()).toEqual(Object.keys(MOSSE).sort());
    for (const n of Object.keys(MOSSE)) if (!/^(attacco|cammina|corre|arresto|ferma|guardia)/.test(n)) { /* la guardia è un ciclo: ogni arma respira col suo tempo */ expect(MOSSE_SPADONE[n].durata, n).toBeCloseTo(MOSSE[n].durata, 3); expect(MOSSE_SPADONE[n].eventi.filter((e) => e[1] === 'colpo'), n).toEqual(MOSSE[n].eventi.filter((e) => e[1] === 'colpo')); }
  });
  it('la mano sinistra resta sull\'elsa: riposo, guardia, passo, corsa, arresti, giri', () => {
    for (const all of [false, true]) for (const mol of [1, 0.25]) { const s = conSpadone(undefined, all), v = `${all} ${mol}`; s.v.moltiplicatore = mol; expect(guarda(s, 1).mano, v).toBeLessThan(0.015); s.v.dz = 1; expect(guarda(s, 1.6).mano, v).toBeLessThan(0.02); s.v.dz = -1; expect(guarda(s, 1).mano, v).toBeLessThan(0.02); s.v.dz = 0; const f = guarda(s, 1.5); expect(f.mano, v).toBeLessThan(0.02); expect(f.punta, v).toBeGreaterThan(0.05); }
  });
  it('la mano sinistra resta sull\'elsa in ogni attacco, abilità e colpo subito, anche in corsa, e il braccio non scatta', () => {
    for (const corsa of [0, 1]) for (const n of DUE) { const s = conSpadone(undefined, true); s.v.dz = corsa; s.passo(corsa * 0.8); s.p.mossa(n, MOSSE_SPADONE[n].durata); s.v.dz = 0; const g = guarda(s, MOSSE_SPADONE[n].durata + 0.8); expect(g.mano, `${n} ${corsa}`).toBeLessThan(0.02); expect(g.giro, `${n} ${corsa} avambraccio`).toBeLessThan(75); }
    for (const [x, z] of [[0, 2], [0, -2], [2, 0], [-2, 0]]) for (const forte of [false, true]) { const s = conSpadone(undefined, true); s.p.colpitoDa({ x, z }, forte); expect(guarda(s, 0.9).mano, `colpito ${x},${z} ${forte}`).toBeLessThan(0.02); }
  }, 60000);
  it('attacchi in serie al ritmo del gioco: 1,75 al secondo, cinque colpi di fila, mani ferme sull\'elsa', () => {
    const s = conSpadone(undefined, true); for (let i = 0; i < 10; i++) { s.p.mossa('attacco' + (i % 5 + 1), 1 / 1.75); const g = guarda(s, 1 / 1.75); expect(g.mano, `colpo ${i + 1}`).toBeLessThan(0.02); expect(g.punta, `colpo ${i + 1}`).toBeGreaterThan(0); /* il quinto (30/12, sesto giro) cade di traverso e chiude in affondo: la punta arriva a un palmo da terra senza mai entrarci */ if (i % 5 === 4) expect(g.punta, 'il quinto arriva in basso').toBeLessThan(0.12); }
  });
  it('il quinto colpo: quando le zolle volano la punta è fra 0 e 12 centimetri da terra, e ci resta un attimo', () => {
    const s = conSpadone(undefined, true); for (let i = 1; i < 5; i++) { s.p.mossa('attacco' + i, 1 / 1.75); s.passo(1 / 1.75); } const d = MOSSE_SPADONE.attacco5, colpo = d.eventi.find((e) => e[1] === 'colpo')![0] / 1.75; s.p.mossa('attacco5', 1 / 1.75); s.passo(colpo); const punta = () => dove(s.p.puntaLama).y; expect(punta(), 'all\'impatto').toBeGreaterThan(0); expect(punta(), 'all\'impatto').toBeLessThan(0.12); let alta = 0; s.passo(0.12, () => { alta = Math.max(alta, punta()); }); expect(alta, 'per 0,12 s').toBeLessThan(0.12);
  });
  it('la punta non entra nel terreno, in piano e sui pendii, se la mossa non lo vuole', () => {
    for (const [nome, suolo] of [['piano', () => 0], ['salita', (_x: number, z: number) => z * 0.25], ['discesa', (_x: number, z: number) => -z * 0.25], ['traverso', (x: number) => x * 0.25]] as const) {
      for (const n of DUE) { if (spadone.tocca.test(n)) continue; const s = conSpadone(suolo, true); s.p.mossa(n, MOSSE_SPADONE[n].durata); expect(guarda(s, 1.5, suolo).punta, `${n} ${nome}`).toBeGreaterThan(0.02); }
      const s = conSpadone(suolo); s.v.dz = 1; expect(guarda(s, 1.5, suolo).punta, `corsa ${nome}`).toBeGreaterThan(0.3);
    }
  }, 60000);
  it('i piedi non strisciano nelle partenze, negli arresti e nei giri', () => {
    for (const mol of [1, 0.25]) for (const all of [false, true]) { const s = conSpadone(undefined, all); s.v.moltiplicatore = mol; let m = 0; const o = () => { m = Math.max(m, ...s.stato.striscia); }; s.v.dz = 1; s.passo(1.3, o); s.v.dz = 0; s.passo(1.2, o); s.v.dx = 1; s.passo(0.8, o); s.v.dx = 0; s.passo(1, o); expect(m, `${mol} ${all}`).toBeLessThan(0.045); } // la guardia dello spadone è larga: girando sul posto a passo lento si concede un centimetro in più
  });
  it('in guardia il volto è libero: la sciabola sale di lato e resta lontana dalla testa, lo spadone sale accanto alla spalla destra e lontano dalla testa', () => {
    for (const due of [false, true]) {
      const s = scena(); if (due) s.p.cambia(spadone); s.p.allerta = true; s.passo(1.5); let alto = -9, lato = -9, vicino = 9;
      s.passo(4, () => { const t = dove(osso(s, 'head')), p = dove(s.p.puntaLama), b = dove(s.p.baseLama); t.y += 0.1; alto = Math.max(alto, p.y - t.y + 0.1); lato = Math.max(lato, dove(osso(s, 'presa_r')).x - s.m.x); const q = p.clone().sub(b), u = Math.max(0, Math.min(1, t.clone().sub(b).dot(q) / q.lengthSq())); vicino = Math.min(vicino, t.distanceTo(b.addScaledVector(q, u))); });
      expect(lato, `due mani ${due}`).toBeLessThan(-0.2); if (due) { expect(alto, 'la punta è in alto').toBeGreaterThan(0.6); expect(vicino, 'metri fra lama e testa').toBeGreaterThan(0.24); } else { expect(alto, 'la punta non supera i capelli').toBeLessThan(0.25); expect(vicino, 'metri fra lama e testa').toBeGreaterThan(0.4); }
    }
  });
  it('si cambia arma a metà di una mossa: niente scatti, il ferro nuovo è in mano e si torna indietro', () => {
    for (const n of ['attacco2', 'pestone_sismico', null]) { const s = scena(); let cambi = 0; s.p.armaCambiata = () => { cambi++; }; const base = s.p.radice.children; s.p.allerta = true; s.passo(0.8); if (n) { s.p.mossa(n, MOSSE[n].durata); s.passo(MOSSE[n].durata * 0.4); } s.p.cambia(spadone); expect(cambi).toBe(1); expect(guarda(s, 0.7).giro, `${n} avambraccio`).toBeLessThan(75); s.passo(0.3); expect(guarda(s, 0.5).mano).toBeLessThan(0.02);
      const lungo = dove(s.p.puntaLama).distanceTo(dove(osso(s, 'presa_r'))); expect(lungo).toBeGreaterThan(1.3); s.p.impugna('spada_38'); s.passo(0.5); expect(cambi).toBe(2); expect(dove(s.p.puntaLama).distanceTo(dove(osso(s, 'presa_r')))).toBeLessThan(1.05); expect(base.length).toBeGreaterThan(0); }
  });
});
