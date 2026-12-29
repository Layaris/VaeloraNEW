import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { CameraGioco, primoUrto } from './camera.ts';
// lezione CO: il bersaglio di un combattimento resta nel 70% centrale del quadro
describe('camera in combattimento', () => {
  const prova = (distanza: number, da: number, largo = 16 / 9) => {
    const c = new THREE.PerspectiveCamera(50, largo, 0.1, 500), v = new CameraGioco(c, (a, b) => a.distanceTo(b), () => 0); v.alza = 0.26; v.distanza = v.distanzaVoluta = 5.2; for (let i = 0; i < 60; i++) v.aggiorna(1 / 60, 0, 0, 0, false);
    v.affronto = { x: Math.sin(da) * distanza, z: Math.cos(da) * distanza }; for (let i = 0; i < 36; i++) v.aggiorna(1 / 60, 0, 0, 0, false); v.quadro.visti = v.quadro.fuori = 0; for (let i = 0; i < 120; i++) v.aggiorna(1 / 60, 0, 0, 0, false);
    const io = new THREE.Vector3(0, 1, 0).project(c); return { fuori: v.quadro.fuori / v.quadro.visti, io: Math.max(Math.abs(io.x), Math.abs(io.y)) };
  };
  for (const d of [1.5, 2.5, 4]) it(`nemico a ${d} m da ogni lato: dentro il quadro dopo sei decimi, e l'eroe pure`, () => { for (let k = 0; k < 16; k++) { const r = prova(d, (k * Math.PI) / 8); expect(r.fuori, `lato ${k}`).toBeLessThan(0.1); expect(r.io, `eroe, lato ${k}`).toBeLessThan(0.7); } });
  it('telefono in orizzontale stretto (4:3)', () => { for (let k = 0; k < 16; k++) expect(prova(2.5, (k * Math.PI) / 8, 4 / 3).fuori, `lato ${k}`).toBeLessThan(0.1); });
});

// Daniele: «va a scatti». La camera saltava di un metro in un fotogramma: la terra dietro si guardava in sei punti soli, e la distanza cambiava di colpo
describe('la camera non fa salti', () => {
  type P3 = { x: number; y: number; z: number };
  /** gioca e torna il peggior cambio di velocità (metri al secondo, da un fotogramma all'altro) e quanto l'occhio è rimasto sopra la terra */
  const gira = (suolo: (x: number, z: number) => number, libera: (a: THREE.Vector3, b: THREE.Vector3) => number, dove: (t: number, v: CameraGioco) => { x: number; z: number; affronto?: { x: number; z: number } | null }, sec: number, dopo?: (c: THREE.Vector3) => void) => {
    const c = new THREE.PerspectiveCamera(52, 16 / 9, 0.1, 500), v = new CameraGioco(c, libera, suolo); let p: P3 | null = null, q: P3 | null = null, peggio = 0, sopra = 9;
    for (let i = 0; i < sec * 60; i++) { const t = i / 60, d = dove(t, v); v.affronto = d.affronto ?? null; v.aggiorna(1 / 60, d.x, suolo(d.x, d.z), d.z, true); const n = c.position.clone(); dopo?.(n); sopra = Math.min(sopra, n.y - suolo(n.x, n.z)); if (p) { const w = { x: (n.x - p.x) * 60, y: (n.y - p.y) * 60, z: (n.z - p.z) * 60 }; if (q && t > 1) peggio = Math.max(peggio, Math.hypot(w.x - q.x, w.y - q.y, w.z - q.z)); q = w; } p = n; }
    return { peggio, sopra }; };
  const aperto = (a: THREE.Vector3, b: THREE.Vector3) => a.distanceTo(b);
  it('gobbe dietro: ci passa sopra, senza avvicinarsi a gradini', () => {
    const gobbe = (x: number, z: number) => 2.4 * Math.exp(-(((((x % 12) + 12) % 12) - 6) ** 2) / 3) * (0.5 + 0.5 * Math.sin(z * 0.4)); // dossi alti fino a due metri e mezzo
    const r = gira(gobbe, aperto, (t, v) => { v.giro = 1.2 * Math.sin(t * 0.7); return { x: 14 * Math.sin(t * 0.4), z: 14 * Math.cos(t * 0.4) }; }, 40); expect(r.peggio).toBeLessThan(3); expect(r.sopra).toBeGreaterThan(0.3); });
  it('lo spigolo di una casa che arriva dietro: si avvicina in tempo, mai dentro il muro', () => {
    const muro = new THREE.Box3(new THREE.Vector3(2, -1, -9), new THREE.Vector3(8, 6, -2.5)), raggio = new THREE.Ray(), qui = new THREE.Vector3(); const libera = (a: THREE.Vector3, b: THREE.Vector3) => { raggio.origin.copy(a); raggio.direction.copy(b).sub(a).normalize(); const l = a.distanceTo(b); return raggio.intersectBox(muro, qui) ? Math.max(1.2, Math.min(l, qui.distanceTo(a) - 0.3)) : l; };
    let dentro = 0, vicina = 9; const r = gira(() => 0, libera, (t, v) => { v.giro = 0.9 * Math.sin(t * 0.8); return { x: 1, z: 0 }; }, 30, (c) => { if (muro.containsPoint(c)) dentro++; vicina = Math.min(vicina, Math.hypot(c.x - 1, c.z)); });
    expect(dentro).toBe(0); expect(vicina).toBeLessThan(4); expect(r.peggio).toBeLessThan(3); });
  it('la mano gira la visuale di scatto contro un muro: l’occhio resta fuori', () => {
    const muro = new THREE.Box3(new THREE.Vector3(2, -1, -9), new THREE.Vector3(8, 6, 9)), raggio = new THREE.Ray(), qui = new THREE.Vector3(); let dentro = 0;
    gira(() => 0, (a, b) => { raggio.origin.copy(a); raggio.direction.copy(b).sub(a).normalize(); const l = a.distanceTo(b); return raggio.intersectBox(muro, qui) ? Math.max(1.2, Math.min(l, qui.distanceTo(a) - 0.3)) : l; }, (t, v) => { v.giro = Math.floor(t * 2) * 1.7; return { x: 0, z: 0 }; }, 20, (c) => { if (muro.containsPoint(c)) dentro++; }); expect(dentro).toBe(0); });
  it('si cambia nemico da una parte all’altra ogni secondo: l’inquadratura parte e arriva piano', () => {
    const r = gira(() => 0, aperto, (t) => ({ x: 0, z: 0, affronto: { x: Math.floor(t) % 2 ? 4 : -4, z: 1 } }), 20); expect(r.peggio).toBeLessThan(2.2); });
  it('fin dove è libera la strada: un punto preciso, non un gradino', () => {
    for (const m of [1.01, 2.34, 3.999, 5.2]) expect(Math.abs(primoUrto(new THREE.Vector3(), new THREE.Vector3(6, 0, 0), 0.45, (x) => x > m) - m)).toBeLessThan(0.01); expect(primoUrto(new THREE.Vector3(), new THREE.Vector3(6, 0, 0), 0.45, () => false)).toBe(6); });
});
