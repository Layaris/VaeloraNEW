// Quanto pesa il campo delle Tre Torri pieno: 80 contro 80 guidati dal programma, nella simulazione vera. Uso: node tools/b/guerra.mjs [per squadra] [secondi]
import { build } from 'esbuild';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const per = Number(process.argv[2] ?? 80), secondi = Number(process.argv[3] ?? 180), dir = await mkdtemp(join(tmpdir(), 'guerra-')), radice = new URL('../../', import.meta.url).pathname;
await build({ stdin: { contents: `export { creaSimulazione } from './packages/sim/src/simulazione.ts'; export { creaFinti } from './packages/sim/src/guerra/finti.ts'; export { caricaMappa, MAPPA_TORRI } from './packages/mappe/src/index.ts'; export { faiSquadre } from './packages/sim/src/guerra/squadre.ts';`, resolveDir: radice, loader: 'ts' }, bundle: true, platform: 'node', format: 'esm', outfile: join(dir, 'm.mjs'), logLevel: 'error' });
const { creaSimulazione, creaFinti, caricaMappa, MAPPA_TORRI, faiSquadre } = await import(pathToFileURL(join(dir, 'm.mjs')).href); await rm(dir, { recursive: true });
const sim = creaSimulazione({ mappa: caricaMappa(MAPPA_TORRI), seme: 7, inizio: 1.8e9 }), F = creaFinti(sim, { perSquadra: [per, per], livello: 30, inizio: 1.8e9, seme: 2 }), tempi = [], eventi = { n: 0 }; let stato, cadute = 0, prese = 0;
const manda = sim.mondo.manda; sim.mondo.manda = (e, a) => { eventi.n++; if (e.t === 'guerra' && e.stato) stato = e.stato; if (e.t === 'guerra' && e.fatto?.cosa === 'presa') prese++; manda(e, a); }; sim.mondo.quando('morte', ({ chi }) => { if (chi.g) cadute++; });
for (let k = 0; k < secondi * 20; k++) { F.pensa(); const t = performance.now(); sim.passo(); if (k > 200) tempi.push(performance.now() - t); if (k % 2 === 0) for (const e of F.gente) sim.ritira(e.id); }
tempi.sort((a, b) => a - b); const q = (p) => tempi[Math.floor(p * (tempi.length - 1))].toFixed(2);
console.log(`${per} contro ${per}, ${secondi} s di battaglia: un passo costa ${(tempi.reduce((a, b) => a + b, 0) / tempi.length).toFixed(2)} ms in media, metà ${q(0.5)}, 95% ${q(0.95)}, 99% ${q(0.99)}, il peggiore ${q(1)} (se ne hanno 50)`);
console.log('punti', stato.punti, 'torri', stato.torri.map((t) => t.di), 'prese', prese, 'cadute', cadute, 'presenti', stato.presenti);
const C = ['guerriero', 'ninja', 'eclissario', 'sciamana'], t = performance.now(); faiSquadre(Array.from({ length: 160 }, (_, i) => ({ id: i, livello: 15 + (i * 7) % 40, classe: C[i % 4], ...(i < 80 && { gruppo: i >> 2 }) }))); console.log(`fare le squadre in 160: ${(performance.now() - t).toFixed(1)} ms`);
