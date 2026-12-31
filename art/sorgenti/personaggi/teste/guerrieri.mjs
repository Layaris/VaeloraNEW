// Le teste nuove di Guerriero e Guerriera in un passo solo, da ripetere ogni volta che un loro modello viene rifatto (pesante, leggera, livelli): cambia solo la testa, il resto del file resta com'è.
//   PYTHON=<python con bpy, numpy e scipy> node art/sorgenti/personaggi/teste/guerrieri.mjs <cartella mpfb2> <cartella di lavoro> [--rifai]
// Un modello con la testa di prima riceve quella nuova. Uno che l'ha già non si tocca; con --rifai si riparte per lui dal modello di PRIMA, dunque solo quando è cambiata la ricetta e non il corpo.
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'; import { execFileSync, spawnSync } from 'node:child_process'; import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { join } from 'node:path';
const [mpfb, lav, rifai] = process.argv.slice(2), QUI = fileURLToPath(new URL('.', import.meta.url)), RADICE = join(QUI, '../../../..'), DOVE = 'apps/client/public/modelli/personaggi', PRIMA = 'a276167f' /* l'ultimo salvataggio con le teste di prima */, py = process.env.PYTHON ?? 'python3';
if (!mpfb || !lav) throw new Error('servono la cartella di mpfb2 e una cartella di lavoro'); await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]); const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const base = join(lav, 'base'); mkdirSync(base, { recursive: true }); const fai = (cosa, ...a) => { const r = spawnSync(cosa, a, { stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8', env: { ...process.env, PYTHON: py, PYTHONDONTWRITEBYTECODE: '1' } }); if (r.status) throw new Error(a.slice(0, 3).join(' ') + '\n' + r.stdout.slice(-900)); return r.stdout; };
for (const [corpo, pesante] of [['guerriero', 'pesante'], ['guerriera', 'pesante_f']]) {
  const nomi = [corpo, pesante].flatMap((n) => [0, 1, 2].map((l) => `${n}_l${l}`)), gia = new Map(); let nuovi = 0;
  for (const n of [...nomi, `tagli_${corpo}`]) { const f = join(RADICE, DOVE, n + '.glb'), b = readFileSync(f), prima = () => execFileSync('git', ['-C', RADICE, 'show', `${PRIMA}:${DOVE}/${n}.glb`], { maxBuffer: 1 << 28 });
    if (n.startsWith('tagli_')) { const p = prima(); writeFileSync(join(base, n + '.glb'), p); if (!b.equals(p) && !rifai) gia.set(f, b); continue; }
    if ((await io.readBinary(new Uint8Array(b))).getRoot().listScenes()[0].getExtras().volto) { writeFileSync(join(base, n + '.glb'), prima()); if (rifai) writeFileSync(f, readFileSync(join(base, n + '.glb'))); else gia.set(f, b); } else { writeFileSync(join(base, n + '.glb'), b); nuovi++; } }
  if (!nuovi && !rifai) { console.log(corpo, 'ha già la testa nuova dappertutto'); continue; }
  for (const f of gia.keys()) writeFileSync(f, readFileSync(join(base, f.split('/').pop())));      // si lavora su tutti (la testa è una sola), poi quelli già a posto tornano com'erano
  try { fai(process.execPath, join(QUI, 'teste.mjs'), 'estrai', corpo, base, lav);
    fai(py, '-B', join(QUI, 'testa.py'), mpfb, lav, corpo, ...nomi.map((n) => join(lav, n + '.json'))); for (const passo of ['metti', 'ciocche', 'tagli']) fai(process.execPath, join(QUI, 'teste.mjs'), passo, corpo, base, lav); }
  finally { for (const [f, b] of gia) writeFileSync(f, b); }
  console.log(corpo, 'testa nuova in', rifai ? nomi.length : nuovi, 'file'); }
