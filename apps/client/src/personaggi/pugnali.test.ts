// I due pugnali: uno per mano, ognuno con la sua scia; stesse mosse di base, punte fuori dal terreno, mani mai a scatto, niente errori se manca un'abilità.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { corredoDi } from './corredi.ts';
import { ABILITA } from '../gioco/azioni.ts';
import { MOSSE } from './mosse-guerriero.ts';
import { MOSSE_PUGNALI } from './mosse-pugnali.ts';
import { caricaProva, pugnali, scena } from './scena-prova.ts';

let seme = 1; const caso = Math.random; beforeEach(() => { seme = 1; Math.random = () => (seme = (seme * 16807) % 2147483647) / 2147483647; }); afterAll(() => { Math.random = caso; });
beforeAll(caricaProva);
type S = ReturnType<typeof scena>;
const conPugnali = (suolo?: (x: number, z: number) => number, all = false) => { const s = scena(suolo); s.p.cambia(pugnali); s.p.allerta = all; s.passo(0.8); return s; };
const osso = (s: S, n: string) => s.p.ossa.get(n)!, dove = (o: THREE.Object3D) => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
const GESTI = Object.keys(MOSSE_PUGNALI).filter((n) => !/^(caduta|morte|fermo|guardia|cammina|corre|arresto|ferma)/.test(n));
/** quota minima delle due punte e giro massimo di una mano in un sessantesimo, in gradi */
const guarda = (s: S, secondi: number, suolo: (x: number, z: number) => number = () => 0) => { let punta = 9, giro = 0; const m = ['hand_l', 'hand_r'].map((n) => ({ o: osso(s, n), q: osso(s, n).getWorldQuaternion(new THREE.Quaternion()) })), q = new THREE.Quaternion(); s.passo(secondi, () => { for (const o of [s.p.puntaLama, s.p.coppia!.punta]) { const p = dove(o); punta = Math.min(punta, p.y - suolo(p.x, p.z)); } for (const k of m) { k.o.getWorldQuaternion(q); giro = Math.max(giro, THREE.MathUtils.radToDeg(q.angleTo(k.q))); k.q.copy(q); } }); return { punta, giro }; };

describe('due pugnali', () => {
  it('la scheda sceglie il corredo dal nome dell\'arma', () => { expect(corredoDi('pugnali_10')).toBe('pugnali'); expect(corredoDi('spada_10')).toBe('sciabola'); });
  it('stesse durate dove decide la simulazione, colpo al 40% come la simulazione', () => {
    for (const n of Object.keys(MOSSE_PUGNALI)) if (!/^(attacco|cammina|corre|arresto|ferma|guardia)/.test(n)) /* la guardia è un ciclo: ogni arma respira col suo tempo */ expect(MOSSE_PUGNALI[n].durata, n).toBeCloseTo((MOSSE[n] ?? ABILITA[n] ?? MOSSE[n.replace(/2$/, '')] /* la seconda morte dura quanto la prima */).durata, 3);
    for (let i = 1; i <= 5; i++) { const m = MOSSE_PUGNALI['attacco' + i]; expect(m.eventi.find((e) => e[1] === 'colpo')![0]).toBeCloseTo(0.4, 3); expect(m.lame).toBeTruthy(); }
  });
  it('un pugnale per mano: punte lontane fra loro, ognuna a un avambraccio dal suo pugno', () => {
    const s = conPugnali(undefined, true); for (const [o, k] of [[s.p.puntaLama, 'presa_r'], [s.p.coppia!.punta, 'presa_l']] as const) { const d = dove(o).distanceTo(dove(osso(s, k))); expect(d, k).toBeGreaterThan(0.3); expect(d, k).toBeLessThan(0.5); }
    expect(dove(s.p.puntaLama).distanceTo(dove(s.p.coppia!.punta))).toBeGreaterThan(0.25);
  });
  it('ogni colpo accende tutte e due le lame, ciascuna nel suo momento', () => {
    const vuole = ['lr', 'lr', 'lr', 'lr', 'lr']; for (let i = 0; i < 5; i++) { const s = conPugnali(undefined, true), si = new Set<string>(); s.p.mossa('attacco' + (i + 1), 0.43); s.passo(0.43, () => { for (const k of ['l', 'r'] as const) if (s.p.coppia!.taglia(k)) si.add(k); }); expect([...si].sort().join(''), `colpo ${i + 1}`).toBe(vuole[i]); }
  });
  it('serie al ritmo del gioco, 2,35 al secondo: punte fuori dal terreno, mani senza scatti', () => {
    const s = conPugnali(undefined, true); for (let i = 0; i < 10; i++) { s.p.mossa('attacco' + (i % 5 + 1), 1 / 2.35); const g = guarda(s, 1 / 2.35); expect(g.punta, `colpo ${i + 1}`).toBeGreaterThan(0.02); expect(g.giro, `colpo ${i + 1}`).toBeLessThan(75); }
  });
  it('punte fuori dal terreno in piano e in pendio, da fermo, in corsa e quando è colpito', () => {
    for (const [nome, suolo] of [['piano', () => 0], ['salita', (_x: number, z: number) => z * 0.25], ['discesa', (_x: number, z: number) => -z * 0.25]] as const) {
      for (const n of GESTI) { const s = conPugnali(suolo, true); s.p.mossa(n, MOSSE_PUGNALI[n].durata); expect(guarda(s, 1.2, suolo).punta, `${n} ${nome}`).toBeGreaterThan(nome === 'piano' ? 0 : -0.06); }
      const s = conPugnali(suolo); s.v.dz = 1; expect(guarda(s, 1.5, suolo).punta, `corsa ${nome}`).toBeGreaterThan(0.09); s.v.dz = 0; expect(guarda(s, 1.2, suolo).punta, `arresto ${nome}`).toBeGreaterThan(0.1);
    }
  }, 60000);
  it('un\'abilità che non ha ancora il suo gesto non rompe niente, e si torna alla sciabola a metà di una mossa', () => {
    const s = conPugnali(undefined, true); s.p.mossa('fendente_sole', 1.15); s.passo(0.4); s.p.impugna('spada_38'); s.passo(1); expect(s.p.coppia).toBeNull(); s.p.mossa('fendente_sole', 1.15); s.passo(0.4); s.p.cambia(pugnali); s.passo(1.2); expect(Number.isFinite(dove(s.p.puntaLama).y)).toBe(true);
  });
});
