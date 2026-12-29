// Il corpo è vivo anche quando non fa niente, e quando atterra pesa: respiro, fiato corto, occhi sul nemico, ginocchia che cedono. E niente di tutto questo muove i piedi.
import { beforeAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { AltroGiocatore } from '../gioco/altri.ts';
import { caricaProva, scena } from './scena-prova.ts';
vi.setConfig({ testTimeout: 60000 }); beforeAll(caricaProva);

type Dentro = { ossa: Map<string, THREE.Bone>; piedi: { pianta: THREE.Bone; fermo: boolean }[] };
const dentro = (s: ReturnType<typeof scena>) => s.p as unknown as Dentro, posto = (o: THREE.Object3D) => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld), osso = (s: ReturnType<typeof scena>, n: string) => posto(dentro(s).ossa.get(n)!);
/** quanto spazio occupa un punto mentre passa il tempo, in metri */
const spazio = (s: ReturnType<typeof scena>, secondi: number, dove: () => THREE.Vector3) => { const b = new THREE.Box3(); s.passo(secondi, () => b.expandByPoint(dove())); return b.getSize(new THREE.Vector3()).length(); };

describe('il corpo vivo', () => {
  it('in guardia il corpo si muove sempre un poco e i piedi restano dove sono', () => {
    const s = scena(); s.p.allerta = true; s.passo(1.5); const piedi = dentro(s).piedi.map(() => new THREE.Box3()); s.passo(4, () => dentro(s).piedi.forEach((f, i) => piedi[i]!.expandByPoint(posto(f.pianta))));
    for (const b of piedi) expect(b.getSize(new THREE.Vector3()).length()).toBeLessThan(0.012); for (const [n, minimo] of [['pelvis', 0.02], ['spine_03', 0.02], ['head', 0.025]] as const) expect(spazio(s, 4, () => osso(s, n)), n).toBeGreaterThan(minimo);
  });
  it('dopo la lotta si resta senza fiato, e poi passa', () => {
    const s = scena(), fiato = () => (s.p as unknown as { vita: { affanno: number } }).vita.affanno; s.p.allerta = true; s.passo(1);
    expect(fiato()).toBeLessThan(0.05); for (let i = 0; i < 6; i++) { s.p.mossa('attacco1', 0.6); s.passo(0.62); } s.passo(0.6); expect(fiato()).toBeGreaterThan(0.3); s.passo(14); expect(fiato()).toBeLessThan(0.1);
  });
  it.each([-70, -35, 35, 70])('la testa resta su chi si affronta, a %i gradi', (gradi) => {
    const s = scena(); s.p.allerta = true; const a = (gradi * Math.PI) / 180; s.p.sguardo = { x: Math.sin(a) * 3, y: 1.4, z: Math.cos(a) * 3 }; s.passo(1.2); const v = new THREE.Vector3().setFromMatrixColumn(dentro(s).ossa.get('head')!.matrixWorld, 2); expect(Math.abs(Math.atan2(v.x, v.z) - a)).toBeLessThan(0.3);
  });
  it('anche un altro giocatore tiene la testa su chi sta combattendo, lo segue mentre si sposta e dopo un poco smette', () => {
    const s = scena(); s.p.allerta = true; const altro = new AltroGiocatore(s.p as never), lupo = { x: 2, y: 0, z: 2, corpo: { altezza: 1 } }, testa = () => { const v = new THREE.Vector3().setFromMatrixColumn(dentro(s).ossa.get('head')!.matrixWorld, 2); return Math.atan2(v.x, v.z); }, vai = (t: number) => { for (let i = 0; i < t * 60; i++) { altro.stato('fermo', 0); altro.aggiorna(1 / 60, 4); s.p.radice.updateMatrixWorld(true); } };
    vai(0.5); altro.fissa(lupo); vai(1); expect(Math.abs(testa() - Math.PI / 4)).toBeLessThan(0.3); lupo.x = -2; vai(1); expect(Math.abs(testa() + Math.PI / 4)).toBeLessThan(0.3); vai(3.5); expect(Math.abs(testa())).toBeLessThan(0.35);
  });
  it('chi atterra pesa: le ginocchia cedono, poi si torna su, e i piedi non entrano nel terreno', () => {
    const s = scena(); s.p.allerta = true; s.passo(0.8); const alto = osso(s, 'pelvis').y; s.v.salta = true; s.passo(1 / 60); s.v.salta = false; s.p.mossa('salto', 0.9); while (!s.m.aTerra) s.passo(1 / 60); let basso = 9, sotto = 9; s.passo(0.4, () => { basso = Math.min(basso, osso(s, 'pelvis').y); for (const f of dentro(s).piedi) sotto = Math.min(sotto, posto(f.pianta).y); });
    expect(alto - basso).toBeGreaterThan(0.07); expect(alto - basso).toBeLessThan(0.3); expect(sotto).toBeGreaterThan(-0.012); s.passo(1.2); expect(Math.abs(osso(s, 'pelvis').y - alto)).toBeLessThan(0.04);
  });
  it('correndo in curva e tornando indietro il piede che regge non sprofonda', () => {
    const s = scena(); let sotto = 9; const guarda = () => { for (const f of dentro(s).piedi) if (f.fermo) sotto = Math.min(sotto, posto(f.pianta).y); }; for (const [x, z, t] of [[0, 1, 1.1], [1, 0, 0.8], [0, -1, 0.8], [0, 1, 0.9], [-0.7, 0.7, 0.7], [0, 0, 0.7]] as const) { s.v.dx = x; s.v.dz = z; s.passo(t, guarda); } expect(sotto).toBeGreaterThan(-0.006);
  });
  it('correndo a zig zag e partendo il busto non si butta mai di colpo, né a 60 né a 30 fotogrammi al secondo', () => {
    for (const ogni of [1, 2]) { const s = scena(), vero = s.p.aggiorna.bind(s.p); let n = 0; s.p.aggiorna = (_dt, m) => { if (++n % ogni === 0) vero(ogni / 60, m); }; const corpo = (s.p as unknown as { corpo: THREE.Object3D }).corpo; let prima: number[] | null = null, peggio = 0, era = [0, 0]; const guarda = () => { if (n % ogni) return; const ora = [corpo.rotation.x, corpo.rotation.z]; if (prima) { const v = ora.map((a, i) => a - prima![i]!); peggio = Math.max(peggio, ...v.map((a, i) => Math.abs(a - era[i]!))); era = v; } prima = ora; };
      s.passo(0.5, guarda); for (const [x, z, t] of [[0, 1, 1], [0.7, 0.7, 0.5], [-0.7, 0.7, 0.5], [0.7, 0.7, 0.5], [0, 0, 0.6], [0, -1, 0.8], [1, 0, 0.6], [0, 0, 0.5]] as const) { s.v.dx = x; s.v.dz = z; s.passo(t, guarda); } expect((peggio * 180) / Math.PI, `gradi, ${60 / ogni} al secondo`).toBeLessThan(ogni === 1 ? 3 : 7); }
  });
  it.each([60, 30])('partito e subito girato, il piede in aria non va più svelto di quando si corre dritti, a %i fotogrammi al secondo', (al) => {
    const ogni = 60 / al, corri = (T: number, gradi: number, allerta: boolean) => { const s = scena(), vero = s.p.aggiorna.bind(s.p); let n = 0, peggio = 0; s.p.allerta = allerta; s.p.aggiorna = (_dt, m) => { if (++n % ogni === 0) vero(ogni / 60, m); }; const era = dentro(s).piedi.map(() => null as THREE.Vector3 | null), guarda = () => { if (n % ogni) return; dentro(s).piedi.forEach((f, i) => { const o = posto(f.pianta); if (era[i]) peggio = Math.max(peggio, o.distanceTo(era[i]!) * al); era[i] = o; }); }, a = (gradi * Math.PI) / 180; s.passo(0.8, guarda); s.v.dz = 1; s.passo(T, guarda); s.v.dx = Math.sin(a); s.v.dz = Math.cos(a); s.passo(0.7, guarda); return peggio; };
    const dritto = corri(0.4, 0, false); for (const T of [0.08, 0.17, 0.27, 0.4, 0.7]) for (const g of [90, 135, 180, -90, -135]) for (const all of [false, true]) expect(corri(T, g, all), `dopo ${T} s, ${g} gradi`).toBeLessThan(dritto * 1.15);
  });
  it('comandi a caso per due minuti: corsa, soste, colpi e botte. Bacino e testa non scattano mai', () => {
    let seme = 7; const caso = () => (seme = (seme * 48271) % 2147483647) / 2147483647; const peggio = { pelvis: [0, ''], head: [0, ''] } as Record<string, [number, string]>;
    for (let k = 0; k < 10; k++) {
      seme = 100 + k * 977; const s = scena(), storia: string[] = []; let t = 0; s.p.allerta = k % 2 === 1; const era: Record<string, THREE.Vector3[]> = {};
      const guarda = () => { t += 1 / 60; const q = new THREE.Vector3(s.m.x, s.m.y, s.m.z); for (const n of ['pelvis', 'head']) { const o = osso(s, n).sub(q), e = (era[n] ??= []); if (e.length === 2) { const a = o.clone().addScaledVector(e[1]!, -2).add(e[0]!).length() * 60; if (a > peggio[n]![0]) peggio[n] = [a, `caso ${k} a ${t.toFixed(2)}: ${storia.slice(-3).join(' | ')}`]; e.shift(); } e.push(o); } };
      s.passo(0.5, guarda); while (t < 12) { const u = caso(); if (u < 0.5) { const a = (Math.floor(caso() * 8) * Math.PI) / 4; s.v.dx = Math.sin(a); s.v.dz = Math.cos(a); s.v.moltiplicatore = caso() < 0.2 ? 0.25 : 1; storia.push(`va ${Math.round(a * 57.3)}`); s.passo(0.15 + caso() * 0.8, guarda); }
        else if (u < 0.65) { s.v.dx = s.v.dz = 0; storia.push('fermo'); s.passo(0.12 + caso() * 0.7, guarda); }
        else if (u < 0.88) { const n = 'attacco' + (1 + Math.floor(caso() * 4)), m = s.v.moltiplicatore; storia.push(n); s.p.mossa(n, 0.6); s.v.moltiplicatore = 0.35; s.passo(0.4 + caso() * 0.25, guarda); s.v.moltiplicatore = m; }
        else { const a = caso() * 6.28; storia.push('botta'); s.p.colpitoDa({ x: s.m.x + Math.sin(a) * 2, z: s.m.z + Math.cos(a) * 2 }, caso() < 0.3); s.passo(0.15 + caso() * 0.4, guarda); } }
    }
    expect(peggio.pelvis![0], peggio.pelvis![1]).toBeLessThan(6); expect(peggio.head![0], peggio.head![1]).toBeLessThan(12);
  });
});
