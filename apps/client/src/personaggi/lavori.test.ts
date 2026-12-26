// Pesca, piccone, raccolta, gesti e cavallo: la mossa giusta al momento giusto, il movimento interrompe sempre, in sella il corpo sta sul seggio e niente salta.
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { inSella, prossima } from './lavori.ts';
import { MOSSE_MESTIERI } from './mosse-mestieri.ts';
import { caricaProva, pugnali, scena, spadone } from './scena-prova.ts';

vi.mock('../grafica/carica.ts', () => ({ caricaModello: async (url: string) => {
  if (url.includes('/mestieri/')) { const g = new THREE.Group(), p = new THREE.Object3D(); p.name = 'punta'; p.position.y = 2; g.add(p); return { scene: g, animations: [] }; }
  const b = readFileSync(new URL('../../public' + url, import.meta.url)); return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, '');
} }));
vi.mock('./cavallo.ts', () => ({ creaCavallo: async () => { const r = new THREE.Group(), sella = new THREE.Object3D(); sella.position.set(0, 1.5, 0.06); r.add(sella); let v = 0; return { radice: r, sella, staffa: () => false, passo: 0, andatura: { passo: 0, trotto: 0, galoppo: 0 }, stato(_a: string, q: number) { v = q; }, mossa() {}, aggiorna(this: { passo: number; andatura: { galoppo: number } }, dt: number) { this.passo = (this.passo + (dt * v) / 5) % 1; this.andatura.galoppo += ((v > 1 ? 1 : 0) - this.andatura.galoppo) * (1 - Math.exp(-dt / 0.13)); }, libera() {} }; } }));
beforeAll(caricaProva);
type S = ReturnType<typeof scena>; const dentro = (s: S) => s.p as unknown as { corso: { nome: string; t: number } | null; kit: unknown; lavori: { cavallo: unknown; su: number } | null; ferroVero: THREE.Object3D; corredo: { nome: string } };
const attendi = async (s: S, si: () => boolean) => { for (let i = 0; i < 400 && !si(); i++) { await new Promise((r) => setTimeout(r, 10)); } expect(si()).toBe(true); s.passo(0); };
const pronta = async (s: S) => { s.passo(0.3); s.p.preparaLavori(); await attendi(s, () => !!dentro(s).kit); await new Promise((r) => setTimeout(r, 20)); return s; };
const osso = (s: S, n: string) => new THREE.Vector3().setFromMatrixPosition(s.p.ossa.get(n)!.matrixWorld);
/** lo spostamento più grande di testa, bacino e mani in un sessantesimo, metri, rispetto al personaggio che cammina */
const scatto = (s: S, secondi: number) => { let peggio = 0; const n = ['pelvis', 'head', 'hand_l', 'hand_r', 'foot_l', 'foot_r'], prima = n.map((o) => osso(s, o).sub(s.p.radice.position)); s.passo(secondi, () => n.forEach((o, i) => { const q = osso(s, o).sub(s.p.radice.position); peggio = Math.max(peggio, q.distanceTo(prima[i])); prima[i] = q; })); return peggio; };

describe('mestieri', () => {
  it('ogni fase della simulazione ha la sua mossa, e la stessa notizia due volte non la fa ripartire', () => {
    expect(prossima('', 'pesca', 'attesa')).toBe('pesca_lancio'); expect(prossima('pesca_attesa', 'pesca', 'abbocca')).toBeNull(); expect(prossima('pesca_attesa', 'pesca', 'lotta')).toBe('pesca_strappo'); expect(prossima('pesca_lotta', 'pesca', 'lotta')).toBeNull();
    expect(prossima('pesca_lotta', null, undefined, true)).toBe('pesca_presa'); expect(prossima('pesca_lotta', null)).toBe(''); expect(prossima('coglie', null)).toBe('coglie_su'); expect(prossima('scava', null)).toBe(''); expect(prossima('', null)).toBeNull(); expect(prossima('attacco1', null)).toBeNull();
  });
  it('lancio, attesa, strappo, lotta e presa, poi torna fermo con la sua arma in mano', async () => {
    const s = await pronta(scena()), d = dentro(s); s.p.lavora('pesca', { fase: 'attesa' }); s.passo(0.4); expect(d.corso!.nome).toBe('pesca_lancio'); expect(d.ferroVero.visible).toBe(false); s.passo(2); expect(d.corso!.nome).toBe('pesca_attesa');
    s.passo(8); expect(d.corso!.nome).toBe('pesca_attesa'); s.p.lavora('pesca', { fase: 'lotta' }); s.passo(0.2); expect(d.corso!.nome).toBe('pesca_strappo'); s.passo(1); expect(d.corso!.nome).toBe('pesca_lotta'); s.p.lavora(null, { preso: true }); s.passo(0.2); expect(d.corso!.nome).toBe('pesca_presa'); s.passo(2); expect(d.corso).toBeNull(); expect(d.ferroVero.visible).toBe(true); expect(d.ferroVero.scale.x).toBe(1);
  });
  it('chi si muove smette subito, con ogni arma e senza scatti', async () => {
    for (const a of [null, spadone, pugnali]) for (const f of [(p: S['p']) => p.lavora('scava'), (p: S['p']) => p.lavora('coglie'), (p: S['p']) => p.gesto('seduto'), (p: S['p']) => p.gesto('ballo')]) { const s = scena(); if (a) s.p.cambia(a); await pronta(s); f(s.p); s.passo(1.4); expect(dentro(s).corso).toBeTruthy(); s.v.dz = 1; expect(scatto(s, 0.6)).toBeLessThan(0.26); expect(dentro(s).corso).toBeNull(); }
  });
  it('il piccone batte una volta a giro nel punto giusto', async () => { const s = await pronta(scena()); let n = 0; s.p.fatto = (f) => { if (f === 'piccone') n++; }; s.p.lavora('scava'); s.passo(4.6); expect(n).toBe(3); });
  it('sul ceppo posa l\'arma accanto e la riprende alzandosi; se intanto ne riceve un\'altra resta seduto', async () => { const s = await pronta(scena()), d = dentro(s); s.p.gesto('ceppo'); s.passo(3); expect(d.corso!.nome).toBe('ceppo'); expect(s.p.seduto).toBe(true); const accanto = () => s.p.radice.getObjectByName('arma_accanto'); expect(accanto()).toBeTruthy(); s.p.gesto('seduto'); s.passo(0.2); expect(d.corso!.nome).toBe('ceppo'); s.p.cambia(spadone); s.passo(1); expect(d.corso!.nome).toBe('ceppo'); expect(accanto()).toBeTruthy(); s.p.alzati(); s.passo(2); expect(s.p.seduto).toBe(false); expect(accanto()).toBeFalsy(); });
  it('seduto resta seduto, alzati() lo rimette in piedi; un attacco parte comunque', async () => { const s = await pronta(scena()), d = dentro(s); s.p.gesto('seduto'); s.passo(3); expect(d.corso!.nome).toBe('seduto'); expect(osso(s, 'pelvis').y).toBeLessThan(0.4); s.p.alzati(); s.passo(1.6); expect(d.corso).toBeNull(); expect(osso(s, 'pelvis').y).toBeGreaterThan(0.8); s.p.gesto('seduto'); s.passo(2); s.p.mossa('attacco1', 0.57); s.passo(0.1); expect(d.corso!.nome).toBe('attacco1'); });
  it('l\'abbraccio avvicina il corpo a chi è lontano, poi torna al suo posto', async () => { const s = await pronta(scena()); s.p.gesto('abbraccio', { x: 0, z: 1.6 }); s.passo(1.4); const z = osso(s, 'pelvis').z; expect(z).toBeGreaterThan(0.3); expect(z).toBeLessThan(0.65); s.passo(2.5); expect(Math.abs(osso(s, 'pelvis').z)).toBeLessThan(0.15); });
  it('raccogliendo la mano si chiude sulla pianta entro il secondo e mezzo del server, anche se la pianta sta di sbieco', async () => {
    const s = await pronta(scena()); let quando = -1, t = 0; s.p.fatto = (f) => { if (f === 'raccolto') quando = t; }; s.p.lavora('coglie', { dove: { x: 0.25, y: 0, z: 0.9 } }); const pugno = () => new THREE.Vector3().setFromMatrixPosition((s.p.ossa.get('presa_r') ?? s.p.ossa.get('hand_r')!).matrixWorld); let vicino = 9; s.passo(1.5, () => { t += 1 / 60; vicino = Math.min(vicino, pugno().distanceTo(new THREE.Vector3(0.25, 0.17, 0.9))); }); expect(vicino).toBeLessThan(0.03); expect(quando).toBeGreaterThan(1); expect(quando).toBeLessThan(1.4);
  });
  it('ballando in due le mani restano unite, uno guida e l\'altro segue allo specchio', async () => {
    const s = await pronta(scena()), q = await pronta(scena()); q.m.x = 0.4; q.m.z = 1.8; q.m.dir = Math.PI + 0.2; q.passo(0.2); s.p.gesto('ballo', q.p.radice.position); q.p.gesto('ballo', s.p.radice.position); const n = [dentro(s).corso!.nome, dentro(q).corso!.nome].sort(); expect(n).toEqual(['ballo_due', 'ballo_due_s']);
    const mano = (x: S, k: string) => new THREE.Vector3().setFromMatrixPosition((x.p.ossa.get('presa_' + k) ?? x.p.ossa.get('hand_' + k)!).matrixWorld); s.passo(0.55); q.passo(0.55); for (let i = 0; i < 80; i++) { s.passo(1 / 60); q.passo(1 / 60); expect(mano(s, 'l').distanceTo(mano(q, 'r')), 'fotogramma ' + i).toBeLessThan(0.09); expect(mano(s, 'r').distanceTo(mano(q, 'l')), 'fotogramma ' + i).toBeLessThan(0.09); }
  });
  it('la canna finito il lavoro sfuma in mano, non sparisce di colpo', async () => { const s = await pronta(scena()); s.p.lavora('pesca', { fase: 'attesa' }); s.passo(2); const canna = () => s.p.ossa.get('presa_r')!.children.some((o) => !!o.getObjectByName('punta')); expect(canna()).toBe(true); s.p.lavora(null); s.passo(0.12); expect(canna()).toBe(true); s.passo(0.6); expect(canna()).toBe(false); });
});
describe('in sella', () => {
  const monta = async (s: S) => { s.p.mossa('sale', 0.6); await attendi(s, () => !!dentro(s).lavori?.cavallo); };
  it('in sella si colpisce dalla parte del nemico', () => { expect(inSella('attacco1', 1.2)).toBe('sella_colpo2'); expect(inSella('attacco2', -1.2)).toBe('sella_colpo1'); expect(inSella('attacco3', 1.2)).toBe('sella_colpo3'); expect(inSella('attacco1', 0.1)).toBe('sella_colpo1'); expect(inSella('colpito', 1.2)).toBe('sella_colpito'); });
  it('i colpi a cavallo durano quanto dice la simulazione e colpiscono al 40%', () => { for (let i = 1; i <= 5; i++) expect(MOSSE_MESTIERI[inSella('attacco' + i)].eventi.find((e) => e[1] === 'colpo')![0]).toBeCloseTo(0.4, 3); });
  it('sale in sei decimi senza scatti, sta sul seggio, colpisce, scende e torna a camminare', async () => {
    for (const a of [null, spadone, pugnali]) {
      const s = scena(), d = dentro(s); if (a) s.p.cambia(a); await pronta(s); await monta(s); s.passo(0.017); expect(scatto(s, 0.7)).toBeLessThan(0.24); expect(s.p.aCavallo).toBe(true); s.passo(0.3); const y = osso(s, 'pelvis').y; expect(y).toBeGreaterThan(1.5); expect(y).toBeLessThan(1.8);
      s.v.dz = 1; expect(scatto(s, 1)).toBeLessThan(0.2); for (let i = 1; i <= 3; i++) { s.p.mossa('attacco' + i, 0.5); let colpi = 0; s.p.evento = (n) => { if (n === 'colpo') colpi++; }; s.passo(0.5); expect(colpi).toBe(1); } s.passo(0.6); expect(d.corso).toBeNull(); s.v.dz = 0; s.passo(0.5);
      s.p.mossa('scende', 0.6); expect(scatto(s, 1.1)).toBeLessThan(0.24); expect(s.p.aCavallo).toBe(false); s.p.cavalca(0); s.v.dz = 1; s.passo(1); expect(osso(s, 'pelvis').y).toBeLessThan(1.1); expect(osso(s, 'pelvis').distanceTo(s.p.radice.position)).toBeLessThan(1.1);
    }
  });
  it('chi appare già in sella ci sta subito, chi muore cade a terra', async () => { const s = await pronta(scena()); s.p.cavalca(2); await attendi(s, () => !!dentro(s).lavori?.cavallo); s.passo(0.4); expect(osso(s, 'pelvis').y).toBeGreaterThan(1.5); s.p.stato('morto', 0); expect(s.p.aCavallo).toBe(false); s.p.aggiorna(1 / 60, 4); expect(dentro(s).corso!.nome).toBe('morte'); });
});
