// Le parti di accessibilità e telefono che si provano senza pagina: misure dei caratteri, scossa e lampi, frecce dei suoni, tasti davanti all'eroe, tastiera nelle finestre.
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { calma, EVENTO_CALMA, LAMPO_TENUE } from './calma.ts';
import * as THREE from 'three';
import { creaAtmosfera } from '../mondo/atmosfera.ts';
import { misure } from './misure.ts';

(globalThis as { ResizeObserver?: unknown }).ResizeObserver ??= class { observe() {} disconnect() {} };
const { volumiVeri } = await import('./accessibile.ts'), { vicino } = await import('./fuoco.ts'), { angoloSchermo, sulBordo } = await import('./sottotitoli.ts'), { coperto, gambe } = await import('./velo.ts');

describe('misure del foglio di stile', () => {
  it('le misure normali seguono la bozza', () => expect(misure('a{width:44u;margin:-3.5u 0}')).toBe('a{width:calc(44*var(--u));margin:calc(-3.5*var(--u)) 0}'));
  it('i caratteri hanno un minimo e seguono la grandezza scelta', () => {
    const m = (n: string) => `max(var(--minimo,12px),calc(${n}*var(--u)*var(--testo,1)))`;
    expect(misure('a{font-size:14u;top:2u}')).toBe(`a{font-size:${m('14')};top:calc(2*var(--u))}`);
    expect(misure("a{font:600 15.5u Cinzel,serif}")).toBe(`a{font:600 ${m('15.5')} Cinzel,serif}`);
    expect(misure('a{font:500 15u/1.25 X;left:1u}')).toBe(`a{font:500 ${m('15')}/1.25 X;left:calc(1*var(--u))}`);
  });
});
describe('scossa e lampi', () => {
  beforeAll(() => { const e = new EventTarget(); vi.stubGlobal('addEventListener', e.addEventListener.bind(e)); vi.stubGlobal('dispatchEvent', e.dispatchEvent.bind(e)); });
  it('di norma passa tutto uguale; con le scelte la scossa si riduce o sparisce e il lampo si attenua', () => {
    const scosse: number[] = [], lampi: number[] = [], camera = { scuoti: (f: number) => void scosse.push(f) }, effetti = { lampo: (_x: number, _y: number, _z: number, _c: never, f: number) => void lampi.push(f) };
    calma(camera, effetti); const prova = () => { camera.scuoti(0.5); (effetti.lampo as (...a: unknown[]) => void)(0, 0, 0, null, 6, 0.4); };
    prova(); expect([scosse, lampi]).toEqual([[0.5], [6]]);
    dispatchEvent(new CustomEvent(EVENTO_CALMA, { detail: { scossa: 0.4, lampi: true } })); prova(); expect(scosse[1]).toBeCloseTo(0.2); expect(lampi[1]).toBeCloseTo(6 * LAMPO_TENUE);
    dispatchEvent(new CustomEvent(EVENTO_CALMA, { detail: { scossa: 0, lampi: false } })); prova(); expect(scosse).toHaveLength(2); expect(lampi[2]).toBe(6);
  });
});
describe('suoni', () => {
  it('il silenzio mette tutto a zero ma non perde la scelta delle due orecchie uguali', () => {
    const volumi = { generale: 0.8, musica: 0.6, effetti: 0.9, ambiente: 0.7 };
    expect(volumiVeri({ volumi, muto: false, mono: false })).toEqual({ ...volumi, mono: false }); expect(volumiVeri({ volumi, muto: true, mono: true })).toEqual({ generale: 0, musica: 0, effetti: 0, ambiente: 0, mono: true });
  });
});
describe('temporale', () => {
  it('con meno lampi il temporale resta, ma il guizzo quasi non si vede', () => {
    const e = new EventTarget(); vi.stubGlobal('addEventListener', e.addEventListener.bind(e)); vi.stubGlobal('dispatchEvent', e.dispatchEvent.bind(e)); const caso = vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const aria = { foschia: new THREE.Color(), verso: new THREE.Color(), bruma: new THREE.Vector4(), densita: 0.01 }, picco = () => { let m = 0; for (let i = 0; i < 1800; i++) { a.aggiorna(1 / 60, aria as never); m = Math.max(m, a.lampo); } return m; }, c = { value: new THREE.Color() }, cielo = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ uniforms: { alto: c, mezzo: { value: new THREE.Color() }, basso: { value: new THREE.Color() } } })), a = creaAtmosfera(cielo, new THREE.Scene(), new URLSearchParams('?ora=22&tempo=temporale'));
    const pieno = picco(); expect(pieno).toBeGreaterThan(0.4); dispatchEvent(new CustomEvent(EVENTO_CALMA, { detail: { scossa: 1, lampi: true } })); expect(picco()).toBeCloseTo(pieno * LAMPO_TENUE); caso.mockRestore();
  });
});
describe('da dove arriva un suono', () => {
  it('davanti, a destra, dietro: come si vede sullo schermo', () => {
    for (const camera of [0, 1.2, -2.5]) { const s = Math.sin(camera), c = Math.cos(camera); expect(angoloSchermo(s, c, camera)).toBeCloseTo(0); expect(Math.abs(angoloSchermo(-s, -c, camera))).toBeCloseTo(Math.PI); expect(angoloSchermo(-c, s, camera)).toBeCloseTo(Math.PI / 2); }
  });
  it('la freccia resta sul bordo', () => { for (let a = -3; a <= 3; a += 0.5) { const [x, y] = sulBordo(a, 0.06); expect(Math.max(Math.abs(x - 0.5), Math.abs(y - 0.5))).toBeCloseTo(0.44); } expect(sulBordo(0)[1]).toBeLessThan(0.1); });
});
describe("tasti davanti all'eroe", () => {
  const g = gambe({ x: 200, y: 100 }, { x: 200, y: 600 });
  it('conta la parte bassa del corpo', () => { expect(g.y).toBeGreaterThan(300); expect(g.bottom).toBeGreaterThan(600); });
  it('un tasto sulle gambe è davanti, uno di fianco no', () => { expect(coperto({ x: 170, y: 450, right: 234, bottom: 514 }, g)).toBeGreaterThan(0.9); expect(coperto({ x: 300, y: 450, right: 364, bottom: 514 }, g)).toBe(0); });
});
describe('frecce nelle finestre', () => {
  const q = [[0, 0], [50, 0], [100, 0], [0, 50], [50, 50], [100, 50]].map(([x, y]) => ({ x: x!, y: y!, w: 40, h: 40 }));
  it('va alla casella accanto e si ferma al bordo', () => { expect(vicino(q[0]!, q, 1, 0)).toBe(1); expect(vicino(q[4]!, q, 0, -1)).toBe(1); expect(vicino(q[4]!, q, -1, 0)).toBe(3); expect(vicino(q[2]!, q, 1, 0)).toBe(-1); });
});
