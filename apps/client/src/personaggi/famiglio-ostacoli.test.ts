// Il famiglio non attraversa sassi, tronchi e muri: gira attorno, e se non basta ricompare accanto al padrone.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { caricaMappa } from '@vaelora/mappe';
import { creaTerreno } from '@vaelora/sim/src/combattimento/geometria.ts';
import { terrenoDi } from '../gioco/movimento.ts';
import { Famiglio } from './famiglio.ts';

const RAGGIO = 0.15, valle = caricaMappa('valle_lumeria');
const nuovo = (fuori: (p: { x: number; z: number }, r: number) => void) => {
  const m = new THREE.Group(); m.userData = { alto: 0.38, lungo: 0.236, velocita: { cammina: 0.4, corre: 2.5 } }; const o = new THREE.Bone(); o.name = 'corpo'; m.add(o);
  const mossa = (n: string, d: number) => new THREE.AnimationClip(n, d, [new THREE.VectorKeyframeTrack('corpo.position', [0, d], [0, 0, 0, 0, 0.01, 0])]);
  const f = new Famiglio(m, [mossa('fermo', 3), mossa('cammina', 0.5), mossa('corre', 0.4), mossa('arriva', 0.3), mossa('via', 0.3)], 'volpe', 3); f.fuori = fuori; return f;
};
/** la mappa di prova: un prato con dentro solo questi ostacoli */
const prato = (ostacoli: (typeof valle)['ostacoli']) => creaTerreno({ ...valle, altezza: () => 0, ostacoli });
const quanto = (t: ReturnType<typeof creaTerreno>, f: Famiglio) => { const p = { x: f.radice.position.x, z: f.radice.position.z }, a = { ...p }; t.libera(p, RAGGIO); return Math.hypot(p.x - a.x, p.z - a.z); };

describe('i famigli e gli ostacoli', () => {
  it('un masso proprio in mezzo: gli gira attorno senza entrarci e senza sparire', () => {
    const t = prato([{ f: 'cerchio', x: 0, z: 3, r: 1.2 }]), f = nuovo((p, r) => { t.libera(p, r); }); f.arriva({ x: 0, z: 0 }, 0); f.radice.position.set(0, 0, 0); for (let i = 0; i < 20; i++) f.aggiorna(1 / 60, 5);
    for (let i = 0; i < 240; i++) { f.accompagna(1 / 60, { x: 0, z: 8 }, 0, 0, 5); expect(quanto(t, f)).toBeLessThan(1e-6); expect(f.nascosto).toBe(false); }
    expect(Math.hypot(f.radice.position.x, f.radice.position.z - 8)).toBeLessThan(2.6);
  });
  it('un muro lungo: saluta, e ricompare dalla parte del padrone', () => {
    const t = prato([{ f: 'riquadro', x: 0, z: 3, mx: 30, mz: 0.4, giro: 0 }] as never), f = nuovo((p, r) => { t.libera(p, r); }); f.arriva({ x: 0, z: 0 }, 0);
    for (let i = 0; i < 480; i++) { f.accompagna(1 / 60, { x: 0, z: 6.5 }, 0, 0, 5); expect(quanto(t, f)).toBeLessThan(1e-6); }
    expect(f.nascosto).toBe(false); expect(f.radice.position.z).toBeGreaterThan(3.4);
  });
  it('nella valle vera, dietro un padrone che corre tra gli alberi, non entra mai in niente', () => {
    const t = terrenoDi(valle), f = nuovo((p, r) => { t.libera(p, r); }); let sparito = 0, passi = 0;
    for (const [x, z, dir] of [[52, -120, 0.4], [0, 20, 2], [-60, -40, 4], [90, 60, 5.2], [20, -80, 1.2]] as const) {
      const p = { x, z }; let d: number = dir; f.arriva(p, d);
      for (let i = 0; i < 900; i++) { d += Math.sin(i / 70) * 0.02; const a = { ...p }; t.muovi(p, Math.sin(d) * 5 / 60, Math.cos(d) * 5 / 60, 0.4); f.accompagna(1 / 60, p, d, Math.hypot(p.x - a.x, p.z - a.z) * 60, 5); passi++; if (f.nascosto) sparito++; else expect(quanto(t, f)).toBeLessThan(0.01); }
    }
    expect(sparito / passi).toBeLessThan(0.05);
  });
});
