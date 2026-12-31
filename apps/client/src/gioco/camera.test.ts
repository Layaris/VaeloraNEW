import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { altezzaTerreno } from '@vaelora/mappe';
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
  // 31/12: scendendo dal dosso a sud del Borgo la terra copriva l'eroe fino al collo per mezzo secondo. Il terreno è quello vero della valle
  /** si cammina a 5 m/s verso `giro`: quanta parte del corpo si vede nel fotogramma peggiore, quanti metri d'aria ha sotto la vista dall'occhio al petto, il peggior strappo e quanto si guarda dall'alto (radianti) */
  const scende = (x0: number, z0: number, giro: number, suolo: (x: number, z: number) => number, sec = 6) => {
    let vede = 1, erba = 1, aria = 9, alto = 0; const passo = (t: number) => Math.max(0, t - 0.5) * 5, dove = (t: number) => ({ x: x0 + Math.sin(giro) * passo(t), z: z0 + Math.cos(giro) * passo(t) }); let i = 0;
    const r = gira(suolo, aperto, (t, v) => { v.giro = giro; return dove(t); }, sec, (c) => { const { x, z } = dove(i++ / 60), y = suolo(x, z), sotto = (h: number, /** l'erba oltre il primo metro */ palmo = 0) => { let m = 9; const D = Math.hypot(c.x - x, c.z - z); for (let k = 1; k < 40; k++) { const s = k / 40; m = Math.min(m, h + (c.y - h) * s - suolo(x + (c.x - x) * s, z + (c.z - z) * s) - (s * D > 1 ? palmo : 0)); } return m; };
      let n = 0; for (let k = 0; k < 20; k++) if (sotto(y + 0.05 + (k * 1.8) / 19) >= 0) n++; vede = Math.min(vede, n / 20); n = 0; for (let k = 0; k < 20; k++) if (sotto(y + 0.05 + (k * 1.8) / 19, 0.18) >= 0) n++; erba = Math.min(erba, n / 20); aria = Math.min(aria, sotto(y + 1.3)); alto = Math.max(alto, Math.atan2(c.y - y - 1.2, Math.hypot(c.x - x, c.z - z))); });
    return { vede, erba, aria, alto, strappo: r.peggio }; };
  const valle = altezzaTerreno as (x: number, z: number) => number;
  for (const [nome, x, z, g] of [['il dosso a sud del Borgo', 52, -120, -0.9], ['il dosso, più a ponente', 52, -120, Math.PI * 1.5], ['il dosso, verso nord', 52, -120, Math.PI * 1.75], ['la conca a levante', 70, -60, Math.PI / 4], ['la conca, in giù', 70, -60, Math.PI]] as [string, number, number, number][])
    it(`si scende a 5 m/s, ${nome}: l’eroe resta in vista`, () => { const r = scende(x, z, g, valle); expect(r.vede).toBeGreaterThanOrEqual(0.9); expect(r.erba, 'anche con un palmo d’erba in mezzo').toBeGreaterThanOrEqual(0.9); expect(r.aria).toBeGreaterThan(0.29); expect(r.strappo).toBeLessThan(3); expect(r.alto).toBeLessThan(0.8); });
  // 31/12: da 6 a 8 metri lo sguardo passava in un attimo dall'orizzonte a terra e il cielo spariva
  for (const [nome, x, z, g] of [['scendendo dal dosso', 52, -120, -0.9], ['tornando su', 34, -106, Math.PI - 0.9], ['di traverso', 52, -120, -0.9 + Math.PI / 2], ['la conca a levante', 70, -60, Math.PI / 4]] as [string, number, number, number][])
    it(`l’eroe resta grande, con i piedi nel quadro, ${nome}`, () => {
      const c = new THREE.PerspectiveCamera(52, 16 / 9, 0.1, 500), v = new CameraGioco(c, aperto, valle); v.alza = 0.12; let cielo = -9, piedi = 9, svelta = 0, statura = 9, ieri: number | null = null;
      for (let i = 0; i < 300; i++) { const d = Math.max(0, i / 60 - 0.5) * 5, px = x + Math.sin(g) * d, pz = z + Math.cos(g) * d, y = valle(px, pz); v.giro = g; v.aggiorna(1 / 60, px, y, pz, true); if (i < 60) continue; c.updateMatrixWorld(); const giu = -Math.asin(c.getWorldDirection(new THREE.Vector3()).y); cielo = Math.max(cielo, Math.tan(giu) / Math.tan((c.fov * Math.PI) / 360)); const giuNel = new THREE.Vector3(px, y, pz).project(c).y; piedi = Math.min(piedi, giuNel); statura = Math.min(statura, (new THREE.Vector3(px, y + 1.8, pz).project(c).y - giuNel) / 2); if (ieri !== null) svelta = Math.max(svelta, Math.abs(giu - ieri) * 60); ieri = giu; }
      expect(statura, 'l’eroe è alto almeno un quarto del quadro').toBeGreaterThanOrEqual(0.25); expect(cielo, 'l’orizzonte esce al massimo di poco e solo sui ciglioni: prima vengono i piedi e la statura (giro 11)').toBeLessThan(1.3); expect(piedi, 'i piedi stanno sopra i quattro quinti del quadro').toBeGreaterThan(-0.6); expect(svelta, 'radianti al secondo').toBeLessThan(0.8); });
  it('in salita non ci si alza affatto, e sotto una parete non si finisce a picco sull’eroe', () => {
    const su = scende(0, 0, 0, (_x, z) => Math.max(0, z - 6) * 0.6); expect(su.alto).toBeLessThan(0.35); expect(su.vede).toBe(1);
    const parete = scende(0, 1, 0, (_x, z) => 14 / (1 + Math.exp((z + 3) * 3)), 4); expect(parete.alto).toBeLessThan(1.05); expect(parete.strappo).toBeLessThan(3); });
});
