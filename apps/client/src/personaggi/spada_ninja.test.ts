// Il Ninja con la spada: la sciabola vera nella destra, la sinistra libera, i pugnali nei foderi; colpi suoi, più larghi e più lenti di quelli dei pugnali.
import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { corredoPer } from './corredi.ts';
import { MOSSE_PUGNALI } from './mosse-pugnali.ts';
import { MOSSE_SPADA_NINJA } from './mosse-spada_ninja.ts';
import { caricaProva, pugnali, scena, spadaNinja } from './scena-prova.ts';

beforeAll(caricaProva);
const dove = (o: THREE.Object3D) => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
const con = (c: typeof spadaNinja) => { const s = scena(); s.p.cambia(c); s.p.allerta = true; s.passo(0.8); return s; };
/** metri che fa la punta della destra in un colpo */
const arriva = (c: typeof spadaNinja, nome: string, sec: number) => { const s = con(c); let max = 0; s.p.mossa(nome, sec); s.passo(sec, () => { const p = dove(s.p.puntaLama), b = dove(s.p.ossa.get('pelvis')!); max = Math.max(max, Math.hypot(p.x - b.x, p.z - b.z)); }); return max; };

describe('il Ninja con la spada', () => {
  it('chi nasce coi pugnali prende la spada con le movenze sue; il Guerriero no; a mani vuote ognuno tiene le proprie', () => {
    expect(corredoPer('pugnali', 'spada_10')).toBe('spada_ninja'); expect(corredoPer('pugnali', 'pugnali_10')).toBe('pugnali'); expect(corredoPer('pugnali', undefined)).toBe('pugnali'); expect(corredoPer('sciabola', 'spada_10')).toBe('sciabola'); expect(corredoPer('sciabola', 'pugnali_10')).toBe('pugnali');
  });
  it('ha tutte le mosse dei pugnali, col colpo al 40% come la simulazione, e una lama sola (il filo lo prova filo.test.ts)', () => {
    expect(Object.keys(MOSSE_SPADA_NINJA).sort()).toEqual(Object.keys(MOSSE_PUGNALI).filter((n) => n in MOSSE_SPADA_NINJA).sort());
    for (let i = 1; i <= 5; i++) { const m = MOSSE_SPADA_NINJA['attacco' + i]; expect(m.eventi.find((e) => e[1] === 'colpo')![0]).toBeCloseTo(0.4, 3); if (m.gira) expect(m.gira.length).toBe(41); expect(m.lame).toBeUndefined(); }
  });
  it('una lama sola: a sinistra niente, e i pugnali restano nei foderi', () => { const s = con(spadaNinja); expect(s.p.coppia).toBeNull(); expect(dove(s.p.puntaLama).distanceTo(dove(s.p.ossa.get('presa_r')!))).toBeGreaterThan(0.7); });
  it('la spada arriva più lontano dei pugnali: quanto la punta si allontana dal corpo', () => { for (let i = 1; i <= 5; i++) expect(arriva(spadaNinja, 'attacco' + i, 0.556), 'colpo ' + i).toBeGreaterThan(1.1 * arriva(pugnali, 'attacco' + i, 0.425)); });
});
