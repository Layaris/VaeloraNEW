// Mosse del Guerriero, senza passare da Blender e senza toccare il modello.
//   node mosse.mjs ossa <cartella>     legge le ossa a riposo dal modello del gioco e scrive scheletro.json
//   python mosse.py <cartella>/scheletro.json <cartella>/pose.json     calcola le mosse (nella cartella servono ual1.json e ual2.json, vedi estrai.mjs)
//   node mosse.mjs scrivi <cartella>   scrive guerriero_mosse.glb e mosse-guerriero.ts
// ARMA=pugnali: i due pugnali, guerriero_mosse_pugnali.glb e mosse-pugnali.ts, da pugnali_avanti.py (pugnali.py è la presa rovesciata di prima: ne usano le funzioni arco, ventaglio ed eclissario)
// ARMA=spada_ninja: il Ninja con la spada, guerriero_mosse_spada_ninja.glb e mosse-spada_ninja.ts, da spada_ninja.py
// ARMA=arco: il Ninja con l'arco, guerriero_mosse_arco.glb e mosse-arco.ts, da arco.py
// ARMA=ventaglio: la Sciamana col ventaglio o con la campana, da ventaglio.py · ARMA=eclissario: l'Eclissario con la spada, da eclissario.py Dopo ventaglio ed eclissario: node art/sorgenti/personaggi/chiome/visi.mjs mano (apre la mano sinistra)
// ARMA=mestieri: pesca, scavo, raccolta, gesti e cavaliere, guerriero_mosse_mestieri.glb e mosse-mestieri.ts, da mestieri.py
// Con ARMA=spadone davanti (a mosse.py e a mosse.mjs) si fanno invece le mosse dello spadone: guerriero_mosse_spadone.glb e mosse-spadone.ts, da spadone.py
import { NodeIO, Document } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { prune, meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'; import { execFileSync } from 'node:child_process'; import { statSync, readFileSync, writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
import { rotazioniCorte } from '../mosse_leggere.mjs';
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]); const [cosa, lav, modello] = process.argv.slice(2), ARMA = process.env.ARMA ?? ''; const R = fileURLToPath(new URL('../../../../', import.meta.url)), P = R + 'apps/client/public/modelli/personaggi/';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
/** di ogni osso si tengono solo gli istanti che servono: le dita con un errore sotto i due gradi, il corpo sotto il quarto, le gambe sotto il decimo (i piedi devono restare dove sono). Il file da scaricare cala di un terzo (31/12) */
const DITA = /^(index|middle|ring|pinky|thumb)_/, GAMBE = /^(pelvis|thigh|calf|foot|ball)/, [E_DITA, E_CORPO, E_GAMBE, CIFRE] = [0.015, 0.002, 0.0008, 16];
function pochi(v, n, tol, d = 4) {
  const tieni = new Set([0, n - 1]); const taglia = (a, b) => { let peggio = 0, dove = -1; for (let i = a + 1; i < b; i++) { const w = (i - a) / (b - a); let e = 0; for (let k = 0; k < d; k++) e = Math.max(e, Math.abs(v[i * d + k] - (v[a * d + k] * (1 - w) + v[b * d + k] * w))); if (e > peggio) { peggio = e; dove = i; } } if (peggio > tol) { tieni.add(dove); taglia(a, dove); taglia(dove, b); } };
  taglia(0, n - 1); return [...tieni].sort((a, b) => a - b);
}
if (cosa === 'ossa') {
  const d = await io.read(modello ?? P + 'guerriero_l2.glb'); const o = {};
  for (const j of d.getRoot().listSkins()[0].listJoints()) { const p = j.getParentNode()?.getName(); o[j.getName()] = { p: p === 'scheletro' ? null : p, t: j.getWorldTranslation(), q: j.getWorldRotation(), lt: j.getTranslation(), lq: j.getRotation() }; }
  writeFileSync(lav + '/scheletro.json', JSON.stringify(o)); console.log(Object.keys(o).length, 'ossa');
} else {
  const J = JSON.parse(readFileSync(lav + '/pose.json')), S = JSON.parse(readFileSync(lav + '/scheletro.json')); const RIGIDE = /^ginocchio_/; /* le ginocchiere seguono già la gamba e le altre classi non le hanno */ const d = new Document(), b = d.createBuffer(), sc = d.createScene('mosse'), nodi = {}; const usate = new Set(Object.values(J).flatMap((m) => m.ossa).filter((n) => !RIGIDE.test(n)));
  for (const n of usate) sc.addChild((nodi[n] = d.createNode(n).setTranslation(S[n].lt).setRotation(S[n].lq)));
  for (const [nome, m] of Object.entries(J)) {
    const a = d.createAnimation(nome); const tempi = new Map(), tempo = (k) => { const c = k.join(); if (!tempi.has(c)) tempi.set(c, d.createAccessor().setType('SCALAR').setArray(Float32Array.from(k, (i) => i / m.fps)).setBuffer(b)); return tempi.get(c); }; const B = m.ossa.length;
    const canale = (n, dove, tipo, v) => { const D = tipo === 'VEC4' ? 4 : 3, k = pochi(v, m.n, DITA.test(n) ? E_DITA : GAMBE.test(n) ? E_GAMBE : E_CORPO, D), t = tempo(k); v = Float32Array.from(k.flatMap((i) => [...v.subarray(i * D, i * D + D)])); const s = d.createAnimationSampler().setInput(t).setOutput(d.createAccessor().setType(tipo).setArray(v).setBuffer(b)).setInterpolation('LINEAR'); a.addSampler(s).addChannel(d.createAnimationChannel().setTargetNode(nodi[n]).setTargetPath(dove).setSampler(s)); };
    m.ossa.forEach((n, j) => { if (RIGIDE.test(n)) return; const v = new Float32Array(m.n * 4); for (let i = 0; i < m.n; i++) for (let k = 0; k < 4; k++) v[i * 4 + k] = m.q[(i * B + j) * 4 + k]; canale(n, 'rotation', 'VEC4', v); }); canale('pelvis', 'translation', 'VEC3', Float32Array.from(m.p));
  }
  await d.transform(prune({ keepLeaves: true })); rotazioniCorte(d, CIFRE); await d.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' })); const uscita = P + `guerriero_mosse${ARMA && '_' + ARMA}.glb`; await io.write(uscita, d);
  const riga = (m) => JSON.stringify({ durata: m.durata, ciclo: m.ciclo, eventi: m.eventi, ...(m.vera ? { vera: true } : {}), ...(m.lame ? { lame: m.lame } : {}), ...(m.gira ? { gira: m.gira } : {}), ...(m.gira_l ? { gira_l: m.gira_l } : {}), ...(m.corda ? { corda: m.corda } : {}), ...(m.ciclo ? { ...(m.vel ? { vel: m.vel, terra: m.terra } : ARMA === 'mestieri' ? { appoggi: m.appoggi } : {}) } : { coda: m.coda, ...(m.strada60.at(-1) > 0.01 ? { strada: m.strada60 } : {}), appoggi: m.appoggi, ...(m.due && m.due.some((x) => x < 0.5) ? { sola: [m.due.findIndex((x) => x < 0.5) / m.fps, (m.due.length - 1 - [...m.due].reverse().findIndex((x) => x < 0.5)) / m.fps].map((x) => +x.toFixed(3)) } : {}) }) });
  const righe = Object.entries(J).map(([k, m]) => `  ${k}: ${riga(m)},`).join('\n');
  if (ARMA) writeFileSync(R + `apps/client/src/personaggi/mosse-${ARMA}.ts`, `// Generato da art/sorgenti/personaggi/guerriero/mosse.mjs con ARMA=${ARMA}. Stessi nomi e stesse voci di mosse-guerriero.ts.\nimport type { DatiMossa } from './mosse-guerriero';\nexport const MOSSE_${ARMA.toUpperCase()}: Record<string, DatiMossa> = {\n${righe}\n};\n`);
  else writeFileSync(R + 'apps/client/src/personaggi/mosse-guerriero.ts', `// Generato da art/sorgenti/personaggi/guerriero/mosse.mjs. Durate in secondi, eventi in frazione della durata.
// coda: secondi di rientro oltre la durata, che ogni comando può interrompere. strada: metri in avanti, un valore ogni 1/60 s (coda compresa).
// appoggi: intervalli in secondi in cui il piede sinistro (l) e destro (r) sono fermi a terra. vel: velocità per cui è disegnato il ciclo, m/s. terra: appoggio del piede sinistro, in frazione del ciclo (il destro è mezzo giro più in là).
export type NomeEvento = 'passo' | 'scia_inizio' | 'scia_fine' | 'colpo';
export interface DatiMossa { durata: number; ciclo: boolean; eventi: [number, NomeEvento][]; coda?: number; strada?: number[]; appoggi?: Record<'l' | 'r', [number, number][]>; vel?: number; terra?: [number, number]; /** disegnata da un animatore (vero.py): il gioco non la corregge */ vera?: boolean; /** a due mani: secondi in cui la sinistra lascia l'elsa */ sola?: [number, number]; /** due armi: quando taglia ciascuna lama, in frazione della durata */ lame?: Partial<Record<'l' | 'r', [number, number][]>>; /** quanto il ferro gira nella presa durante il taglio, radianti: 41 valori lungo la durata. gira_l: il ferro della mano sinistra */ gira?: number[]; gira_l?: number[]; /** arco: da quando a quando la destra tiene la corda con la freccia, in frazione della durata; alla fine di ogni tratto la freccia parte. Il terzo numero: quando la freccia esce dalla faretra */ corda?: [number, number, number?][] }
export const MOSSE: Record<string, DatiMossa> = {\n${righe}\n};\n`);
  if (/^(ventaglio|eclissario)$/.test(ARMA)) execFileSync(process.execPath, [R + 'art/sorgenti/personaggi/chiome/visi.mjs', 'mano', ARMA], { stdio: 'inherit' });      // la mano sinistra si apre qui: lanciata a parte, ce ne si dimenticava (31/12)
  console.log(Object.keys(J).length, 'mosse', (statSync(uscita).size / 1e6).toFixed(2), 'MB');
}
