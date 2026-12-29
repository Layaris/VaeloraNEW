// Il colpo che uccide si deve leggere: il petto cede dalla parte della spinta mentre i piedi reggono ancora, poi il corpo va giù da quella parte.
import { appendFileSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { beforeAll, expect, it, vi } from 'vitest';
const file = (u: string) => readFileSync(new URL('../../public' + u, import.meta.url)), ktx = { load: (_u: string, ok: (t: THREE.Texture) => void) => ok(new THREE.Texture()) };
vi.mock('../grafica/carica.ts', () => ({ caricaModello: (url: string) => { const b = file(url); return new GLTFLoader().setKTX2Loader(ktx as never).setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, ''); } }));
vi.stubGlobal('self', globalThis); vi.stubGlobal('fetch', async () => ({ json: async () => JSON.parse(file('/modelli/mostri/tinte.json').toString()) })); vi.setConfig({ testTimeout: 60000 });
let Creatura: typeof import('./creatura.ts').Creatura; beforeAll(async () => { ({ Creatura } = await import('./creatura.ts')); });
interface Morte { piega: number; attesa: number; verso: number; quale: string }
/** muore con una spinta verso `da` (0 = in avanti, da dietro; pi greco = all'indietro, da davanti): di quanti centimetri il petto va dalla parte della spinta, rispetto ai piedi, nei primi due decimi, dopo quanti secondi è caduto (bacino sceso di quattro decimi), e se alla fine la testa sta da quella parte (1 = del tutto) */
async function muore(specie: string, base: string, da: number): Promise<Morte> {
  const c = await Creatura.crea(specie, base), o = (n: string) => c.radice.getObjectByName(n)!, g = (n: string) => new THREE.Vector3().setFromMatrixPosition(o(n).matrixWorld), via = new THREE.Vector3(Math.sin(da), 0, Math.cos(da));
  const passo = () => { c.aggiorna(1 / 60, 6); c.radice.updateMatrixWorld(true); }, sporge = () => { const p = g('torace'); p.sub(g('piede_s').add(g('piede_d')).multiplyScalar(0.5)); return p.dot(via); };
  c.stato('fermo', 0); for (let i = 0; i < 40; i++) passo(); c.frusta(da, 0.2, 0.75); c.colpito(false); c.stato('morto', 0); const alto = g('bacino').y - Math.min(g('piede_s').y, g('piede_d').y), y0 = g('bacino').y, x0 = sporge(); let piega = -9, attesa = 0;
  for (let i = 1; i <= 200; i++) { passo(); if (i <= 12) piega = Math.max(piega, sporge() - x0); if (!attesa && y0 - g('bacino').y > alto * 0.4) attesa = i / 60; }
  const t = g('testa').sub(g('bacino')); t.y = 0; const verso = t.length() > 0.12 ? t.normalize().dot(via) : 0, quale = (c as unknown as { azione: THREE.AnimationAction }).azione.getClip().name; c.libera(); return { piega: piega * 100, attesa, verso, quale };
}
const CASI = [['predone_bosco', 'predone'], ['bruto_predoni', 'bruto'], ['ossuto_errante', 'scheletro'], ['lupo_grigio', 'lupo'], ['orso_bruno', 'orso'], ['re_sepolto', 're_scheletro']] as const;
it.each(CASI)('%s: chi muore cede dalla parte del colpo prima di cadere', async (specie, base) => {
  let q = 12345; const casuale = vi.spyOn(Math, 'random').mockImplementation(() => ((q = (q * 16807) % 2147483647) / 2147483647)), v: Morte[] = [];
  for (const da of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) for (let i = 0; i < 5; i++) v.push(await muore(specie, base, da)); casuale.mockRestore(); const media = (f: (m: Morte) => number) => v.reduce((t, m) => t + f(m), 0) / v.length;
  if (process.env.MISURA) appendFileSync(process.env.MISURA, `MISURA ${specie}: piega ${media((m) => m.piega).toFixed(1)} cm (min ${Math.min(...v.map((m) => m.piega)).toFixed(1)})  scende dopo ${media((m) => m.attesa).toFixed(2)} s  finisce dalla parte del colpo ${media((m) => m.verso).toFixed(2)}  ${[...new Set(v.map((m) => m.quale))].join(' ')}\n`);
  expect(media((m) => m.piega), 'il petto va dalla parte della spinta').toBeGreaterThan(12); expect(Math.min(...v.map((m) => m.piega)), 'da qualunque parte arrivi').toBeGreaterThan(5); expect(media((m) => m.verso), 'e la caduta la segue').toBeGreaterThan(-0.2);
});
