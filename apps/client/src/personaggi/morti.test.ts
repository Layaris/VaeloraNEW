// Le due morti: rovesciato indietro da un colpo forte; in ginocchio e poi in avanti se è preso alle spalle o finito da un colpo leggero.
import { beforeAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { PASSO_MOTO } from '../gioco/movimento.ts';
import { caricaProva, scena } from './scena-prova.ts';
vi.setConfig({ testTimeout: 60000 });
beforeAll(caricaProva);

type Scena = ReturnType<typeof scena>;
const osso = (s: Scena, n: string) => new THREE.Vector3().setFromMatrixPosition((s.p as unknown as { ossa: Map<string, THREE.Bone> }).ossa.get(n)!.matrixWorld);
const sta = (s: Scena, azione: 'morto' | 'fermo', t: number) => { for (let i = 0; i < t * 60; i++) { s.p.stato(azione, 0); s.p.aggiorna(PASSO_MOTO, 4); s.p.radice.updateMatrixWorld(true); } };
const muore = (z: number | null, forte = false, volte = 1) => { const s = scena(); s.p.allerta = true; s.passo(1); if (z !== null) for (let i = 0; i < volte; i++) { s.p.colpitoDa({ x: 0, z }, forte, forte); s.passo(0.3); } sta(s, 'morto', 0.02); return s; };
describe('le due morti', () => {
  it('da che parte cade lo sceglie il corpo disegnato, da dove arriva l\'ultimo colpo e da quanto è forte', () => {
    for (const [z, forte, volte, quale] of [[null, false, 0, 'morte'], [2, true, 1, 'morte'], [2, false, 1, 'morte'], [2, false, 2, 'morte_b'], [-2, false, 1, 'morte_b'], [-2, true, 1, 'morte_b']] as const) expect(muore(z, forte, volte).p.mossaInCorso, `${z} ${forte} ${volte}`).toBe(quale);
  });
  it('cede un ginocchio, poi va giù in avanti, resta disteso e si rialza solo quando il gioco lo rialza', () => {
    const s = muore(-2), testa = () => osso(s, 'head').y; sta(s, 'morto', 0.55); expect(testa()).toBeGreaterThan(0.7); expect(osso(s, 'pelvis').y).toBeLessThan(0.75);
    sta(s, 'morto', 1.2); expect(testa()).toBeLessThan(0.45); expect(osso(s, 'pelvis').y).toBeLessThan(0.35); expect(osso(s, 'head').z).toBeGreaterThan(osso(s, 'pelvis').z + 0.3);
    sta(s, 'morto', 4); expect((s.p as unknown as { corso: { nome: string } | null }).corso?.nome).toBe('morte_b'); expect(testa()).toBeLessThan(0.45); sta(s, 'fermo', 1.2); expect(testa()).toBeGreaterThan(1.3);
  });
});
