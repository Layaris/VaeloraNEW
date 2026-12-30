// Come una bestia prende un colpo e resta viva (30/12, revisore: "da bassa a verticale e giù in due decimi, sembra saltare in piedi sulle zampe dietro").
// La schiena si alza poco e in un attimo vero, poi torna giù piano; le zampe dietro non lasciano mai terra.
// Il morso (gioco/morso.ts) faceva lo stesso difetto, ed era quello che si vedeva di più: lo slancio portava il petto quasi in verticale.
import { appendFileSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { beforeAll, expect, it, vi } from 'vitest';
const file = (u: string) => readFileSync(new URL('../../public' + u, import.meta.url)), ktx = { load: (_u: string, ok: (t: THREE.Texture) => void) => ok(new THREE.Texture()) };
vi.mock('../grafica/carica.ts', () => ({ caricaModello: (url: string) => { const b = file(url); return new GLTFLoader().setKTX2Loader(ktx as never).setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, ''); } }));
vi.stubGlobal('self', globalThis); vi.stubGlobal('fetch', async () => ({ json: async () => JSON.parse(file('/modelli/mostri/tinte.json').toString()) })); vi.setConfig({ testTimeout: 60000 });
let Creatura: typeof import('./creatura.ts').Creatura; beforeAll(async () => { ({ Creatura } = await import('./creatura.ts')); });
const BESTIE: [string, string][] = [['lupo_grigio', 'lupo'], ['volpe_rossa', 'volpe'], ['cinghiale', 'cinghiale'], ['orso_bruno', 'orso'], ['iena_braci', 'iena']], gradi = THREE.MathUtils.radToDeg;
it.each(BESTIE)('%s: un colpo la scuote, non la fa alzare in piedi', async (specie, base) => {
  let q = 777; const casuale = vi.spyOn(Math, 'random').mockImplementation(() => ((q = (q * 16807) % 2147483647) / 2147483647)); let righe = '';
  const peggio = { schiena: 0, su: 9, giu: 9, dietro: 0, scatto: 0 };
  for (const [da, forza, serie] of [[Math.PI, 0.75, 1], [Math.PI, 1.5, 1], [Math.PI, 0.75, 4], [0, 1.5, 1], [Math.PI / 2, 1.5, 1], [-Math.PI / 2, 0.75, 4]] as const) {
    const c = await Creatura.crea(specie, base), g = (n: string) => new THREE.Vector3().setFromMatrixPosition(c.radice.getObjectByName(n)!.matrixWorld), pendenza = (a: string, b: string) => { const v = g(b).sub(g(a)); return gradi(Math.asin(v.y / v.length())); }, passo = () => { c.aggiorna(1 / 60, 6); c.radice.updateMatrixWorld(true); };
    c.stato('fermo', 0); for (let i = 0; i < 40; i++) passo(); const p0 = pendenza('bacino', 'torace'), z0 = ['piede_s', 'piede_d'].map((n) => g(n).y), P: number[] = []; let dietro = 0; const D: number[] = [];
    for (let i = 0; i < 34 * serie + 40; i++) { if (i % 34 === 0 && i < 34 * serie) { c.frusta(da, i % 68 ? -0.6 : 0.6, forza); c.colpito(forza > 1); } c.stato('fermo', 0); passo(); P.push(pendenza('bacino', 'torace') - p0); D.push(Math.max(...['piede_s', 'piede_d'].map((n, k) => g(n).y - z0[k]!))); dietro = Math.max(dietro, D.at(-1)!); }
    const n = P.reduce((a, x, i) => (Math.abs(x) > Math.abs(P[a]!) ? i : a), 0), cima = Math.abs(P[n]!); let a = n; while (a > 0 && Math.abs(P[a]!) > cima * 0.1 && Math.sign(P[a]!) === Math.sign(P[n]!)) a--; let b = n; while (b < P.length - 1 && Math.abs(P[b]!) > cima * 0.25) b++;
    const scatto = Math.max(...P.slice(1).map((x, i) => Math.abs(x - P[i]!))); righe += `  da ${(da * 57.3).toFixed(0)} forza ${forza} x${serie}: schiena ${P[n]!.toFixed(0)} gradi, su in ${((n - a) / 60).toFixed(2)}, giù in ${((b - n) / 60).toFixed(2)}, zampe dietro alzate ${(dietro * 100).toFixed(1)} cm, scatto ${scatto.toFixed(1)}; piede ${D.slice(0, 40).filter((_, i) => i % 3 === 0).map((x) => (x * 100).toFixed(0)).join(' ')}; ${P.slice(0, 40).filter((_, i) => i % 3 === 0).map((x) => x.toFixed(0)).join(' ')}\n`;
    peggio.schiena = Math.max(peggio.schiena, cima); peggio.dietro = Math.max(peggio.dietro, dietro); peggio.scatto = Math.max(peggio.scatto, scatto); if (cima > 12) { peggio.su = Math.min(peggio.su, (n - a) / 60); peggio.giu = Math.min(peggio.giu, (b - n) / 60); } c.libera();
  }
  casuale.mockRestore(); if (process.env.MISURA) appendFileSync(process.env.MISURA, `COLPITA ${base}\n${righe}`);
  expect(peggio.schiena, 'schiena').toBeLessThan(31); expect(peggio.su, 'sale in').toBeGreaterThan(0.09); expect(peggio.giu, 'torna in').toBeGreaterThan(0.2); expect(peggio.dietro, 'zampe dietro').toBeLessThan(0.05);
});
it.each(BESTIE)('%s: morde, e intanto incassa, senza alzarsi in piedi', async (specie, base) => {
  let q = 31, righe = ''; const casuale = vi.spyOn(Math, 'random').mockImplementation(() => ((q = (q * 16807) % 2147483647) / 2147483647)); let cima = 0, svelta = 9;
  for (const m of ['attacca1', 'attacca3']) for (const colpo of [-1, 6, 16]) {
    const c = await Creatura.crea(specie, base), g = (n: string) => new THREE.Vector3().setFromMatrixPosition(c.radice.getObjectByName(n)!.matrixWorld), su = () => { const v = g('torace').sub(g('bacino')); return gradi(Math.asin(v.y / v.length())); }, passo = () => { c.aggiorna(1 / 60, 6); c.radice.updateMatrixWorld(true); }; c.stato('fermo', 0); for (let i = 0; i < 40; i++) passo();
    const p0 = su(), P: number[] = []; c.mossa(m, 1.05, 0.35); for (let i = 0; i < 60; i++) { if (i === colpo) c.frusta(Math.PI, 0.6, 0.75); passo(); P.push(su() - p0); } const a = Math.max(...P), n = P.indexOf(a); let j = n; while (j > 0 && P[j]! > a * 0.15) j--; cima = Math.max(cima, a); if (a > 10) svelta = Math.min(svelta, (n - j) / 60); righe += `  ${m} colpita a ${colpo}: su di ${a.toFixed(0)} gradi in ${((n - j) / 60).toFixed(2)} s\n`; c.libera();
  }
  casuale.mockRestore(); if (process.env.MISURA) appendFileSync(process.env.MISURA, `MORSO ${base}\n${righe}`); expect(cima, 'schiena').toBeLessThan(25); expect(svelta, 'sale in').toBeGreaterThan(0.065);
});
