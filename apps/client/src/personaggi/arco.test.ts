// Il Ninja con l'arco: arco nella sinistra, corda e freccia nella destra, la freccia parte quando lo dice la simulazione.
import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { TEMPI_NINJA } from '../effetti/ninja.ts';
import { piega, tensione } from './arco.ts';
import { corredoPer } from './corredi.ts';
import { MOSSE_ARCO } from './mosse-arco.ts';
import { arco, caricaProva, pugnali, scena } from './scena-prova.ts';

beforeAll(caricaProva);
const dove = (o: THREE.Object3D) => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
type Dentro = { tiro: { teso: number; inVolo: number }; tesa: boolean };
const con = () => { const s = scena(), mondo = new THREE.Scene(); mondo.add(s.p.radice); s.p.cambia(pugnali); s.p.cambia(arco); s.p.impugna('arco_10'); s.p.allerta = true; s.passo(0.8); return { ...s, mondo, d: s.p as unknown as Dentro }; };

describe("il Ninja con l'arco", () => {
  it("l'arma della scheda porta il corredo giusto", () => { expect(corredoPer('pugnali', 'arco_10')).toBe('arco'); expect(corredoPer('pugnali', 'pugnali_10')).toBe('pugnali'); });
  it('i colpi base scoccano al 40%, come la simulazione, e nello stesso istante la destra lascia la corda', () => {
    for (let i = 1; i <= 5; i++) { const m = MOSSE_ARCO['attacco' + i]; expect(m.eventi.find((e) => e[1] === 'colpo')![0]).toBeCloseTo(0.4, 3); expect(m.corda![0][1]).toBeCloseTo(0.4, 3); }
  });
  it('le abilità lasciano la corda quando partono le frecce degli effetti', () => {
    const lascia = (n: string) => { const m = MOSSE_ARCO[n]; return m.corda!.filter((c) => c[1] < 2).map((c) => c[1] * m.durata); };
    expect(lascia('freccia_perforante')[0]).toBeCloseTo(0.35, 2); expect(lascia('cielo_frecce')[0]).toBeCloseTo(0.45, 2); expect(lascia('raffica')).toHaveLength(5); lascia('raffica').forEach((t, i) => expect(t).toBeCloseTo(0.3 + 0.05 * i, 2));
    expect(MOSSE_ARCO.freccia_perforante.durata).toBeCloseTo(0.55, 3); expect(MOSSE_ARCO.raffica.durata).toBeCloseTo(0.65, 3); expect(MOSSE_ARCO.cielo_frecce.durata).toBeCloseTo(0.6, 3); expect(TEMPI_NINJA).toBeDefined();
  });
  it('la corda non si allunga: a riposo è dritta, alla guancia i flettenti cedono', () => { expect(tensione(new THREE.Vector3(0, 0.06, -0.111))).toBeLessThan(0.02); const t = tensione(new THREE.Vector3(0, 0.06, -0.7)); expect(t).toBeGreaterThan(0.7); expect(t).toBeLessThan(1.2); expect(piega(0, new THREE.Vector3()).length()).toBe(0); });
  it("arco nella sinistra, pugnali nei foderi, e un colpo: tende, scocca una freccia, la corda torna ferma e la freccia arriva", () => {
    const s = con(); expect(s.p.coppia).toBeNull(); const sx = dove(s.p.ossa.get('presa_l')!), alto = dove(s.p.puntaLama); expect(sx.distanceTo(alto)).toBeGreaterThan(0.6); expect(sx.distanceTo(alto)).toBeLessThan(1);
    let teso = 0, quando = -1, t = 0; s.p.mossa('attacco1', 0.588); s.passo(0.588, () => { t += 1 / 60; teso = Math.max(teso, s.d.tiro.teso); if (quando < 0 && s.d.tiro.inVolo) quando = t; });
    expect(teso).toBeGreaterThan(0.7); expect(Math.abs(quando - 0.235)).toBeLessThan(0.034); s.passo(1.2); expect(s.d.tiro.inVolo).toBe(0); expect(s.mondo.getObjectByName('freccia_in_volo')).toBeUndefined(); expect(s.d.tesa).toBe(true); expect(s.d.tiro.teso).toBeLessThan(0.75);
  });
  it('la freccia va al bersaglio, non oltre', () => { const s = con(); s.p.bersaglio = { x: 0, y: 1.2, z: 6 }; let lontano = 0; s.p.mossa('attacco1', 0.588); s.passo(1, () => { const f = s.mondo.getObjectByName('freccia_in_volo'); if (f) lontano = Math.max(lontano, f.position.z); }); expect(lontano).toBeGreaterThan(4); expect(lontano).toBeLessThan(6.2); });
  it('a mani vuote o lavorando non resta niente di teso', () => { const s = con(); s.p.impugna('mano'); s.passo(1.6); expect(s.d.tesa).toBe(false); expect(s.p.radice.getObjectByName('freccia_arco')?.visible ?? false).toBe(false); });
});
