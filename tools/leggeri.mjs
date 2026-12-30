// I modelli con cui si entra nel gioco: stessi triangoli di quelli veri, texture senza i livelli più grandi. Le texture intere arrivano a gioco avviato (apps/client/src/grafica/dopo.ts).
// Nascono da soli quando parte o si costruisce il gioco, in apps/client/public/modelli/leggeri/ (non si salvano nel repository): non serve lanciare niente quando un modello cambia.
//   node tools/leggeri.mjs     li rifà e dice quanto pesano
// Non si ricomprime nulla: ogni texture KTX2 contiene già le sue versioni da metà, un quarto e così via; si toglie quella grande. Per questo, quando arriva l'intera, i colori sono gli stessi.
import { createHash } from 'node:crypto'; import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'; import { spawn } from 'node:child_process'; import { gzipSync } from 'node:zlib'; import { basename, dirname, join } from 'node:path'; import { fileURLToPath } from 'node:url';
const VERSIONE = '2', TOGLI = 'togli';
/** file vero -> quanti livelli togliere a ogni immagine (il primo nome che combacia), o TOGLI: le immagini sono le stesse del livello vicino, più piccole, e si prendono da lì */
const RICETTE = [
  [/^personaggi\/(guerriero|guerriera|(ninja|eclissario|sciamana)(_f)?)_l1$/, [[/_(n|orm)$/, 1]]], [/^personaggi\/(guerriero|guerriera|(ninja|eclissario|sciamana)(_f)?)_l2$/, TOGLI], [/^personaggi\/(sciabola|pugnali|spada_luna|ventaglio|spadone|arco|spada_ninja|campana)$/, [[/_(n|orm)$/, 1]]], [/^personaggi\/pesante(_(n|e|ef|s|sf))?_l1$/, [[/_(n|orm)$/, 1]]],
  [/^personaggi\/paesani_trame$/, [[/_n$/, 2], [/_bc$/, 1]]],
];
/** KTX2 senza i primi `via` livelli */
export function accorcia(k, via) {
  const livelli = k.readUInt32LE(40), schema = k.readUInt32LE(44); via = Math.min(via, livelli - 1); if (via <= 0) return k; const n = livelli - via, numero = (o) => Number(k.readBigUInt64LE(o));
  const dfd = k.subarray(k.readUInt32LE(48), k.readUInt32LE(48) + k.readUInt32LE(52)), kvd = k.subarray(k.readUInt32LE(56), k.readUInt32LE(56) + k.readUInt32LE(60)); let sgd = k.subarray(numero(64), numero(64) + numero(72));
  if (schema === 1) sgd = Buffer.concat([sgd.subarray(0, 20), sgd.subarray(20 + via * 20)]); // BasisLZ: una riga di 20 byte per immagine, dal livello più grande
  const pezzi = [], testa = Buffer.from(k.subarray(0, 80)), indice = Buffer.alloc(n * 24); let o = 80 + n * 24; const metti = (b, passo) => { const vuoto = b.length ? (passo - (o % passo)) % passo : 0; pezzi.push(Buffer.alloc(vuoto), b); o += vuoto; const qui = b.length ? o : 0; o += b.length; return qui; };
  testa.writeUInt32LE(Math.max(1, k.readUInt32LE(20) >> via), 20); testa.writeUInt32LE(Math.max(1, k.readUInt32LE(24) >> via), 24); testa.writeUInt32LE(n, 40);
  testa.writeUInt32LE(metti(dfd, 4), 48); testa.writeUInt32LE(metti(kvd, 4), 56); testa.writeBigUInt64LE(BigInt(metti(sgd, 8)), 64); testa.writeBigUInt64LE(BigInt(sgd.length), 72);
  for (let i = n - 1; i >= 0; i--) { const v = 80 + (i + via) * 24, da = numero(v), l = numero(v + 8); indice.writeBigUInt64LE(BigInt(metti(k.subarray(da, da + l), schema ? 1 : 16)), i * 24); indice.writeBigUInt64LE(BigInt(l), i * 24 + 8); indice.writeBigUInt64LE(k.readBigUInt64LE(v + 16), i * 24 + 16); }
  return Buffer.concat([testa, indice, ...pezzi]);
}
/** GLB con le immagini accorciate o tolte; geometria, ossa e materiali restano byte per byte */
export function alleggerisci(b, ricetta) {
  const lj = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + lj)), bin = 20 + lj + 8, viste = j.bufferViews, via = new Set(), nuove = new Map();
  for (const im of j.images ?? []) { if (ricetta === TOGLI) { via.add(im.bufferView); continue; } const quanti = ricetta.find(([r]) => r.test(im.name ?? ''))?.[1] ?? 0, v = viste[im.bufferView], o = bin + (v.byteOffset ?? 0); if (quanti && /ktx2/.test(im.mimeType)) nuove.set(im.bufferView, accorcia(b.subarray(o, o + v.byteLength), quanti)); }
  if (ricetta === TOGLI) { delete j.images; delete j.textures; delete j.samplers; for (const m of j.materials ?? []) { for (const k of ['normalTexture', 'occlusionTexture', 'emissiveTexture']) delete m[k]; for (const k of ['baseColorTexture', 'metallicRoughnessTexture']) if (m.pbrMetallicRoughness) delete m.pbrMetallicRoughness[k]; } }
  if (ricetta === TOGLI) for (const k of ['extensionsUsed', 'extensionsRequired']) if (j[k]) j[k] = j[k].filter((e) => e !== 'KHR_texture_basisu');
  const pezzi = []; let o = 0; viste.forEach((v, i) => { const e = v.extensions?.EXT_meshopt_compression ?? v.extensions?.KHR_meshopt_compression, dove = e ?? v; if (dove.buffer !== 0) return; if (via.has(i)) { v.byteOffset = 0; v.byteLength = 1; return; } const da = bin + (dove.byteOffset ?? 0), dati = nuove.get(i) ?? b.subarray(da, da + dove.byteLength), vuoto = (16 - (o % 16)) % 16; pezzi.push(Buffer.alloc(vuoto), dati); o += vuoto; dove.byteOffset = o; dove.byteLength = dati.length; o += dati.length; });
  pezzi.push(Buffer.alloc((4 - (o % 4)) % 4)); const corpo = Buffer.concat(pezzi); j.buffers[0].byteLength = corpo.length; let t = Buffer.from(JSON.stringify(j)); t = Buffer.concat([t, Buffer.alloc((4 - (t.length % 4)) % 4, 32)]);
  const h = Buffer.alloc(20), h2 = Buffer.alloc(8); h.write('glTF', 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + t.length + corpo.length, 8); h.writeUInt32LE(t.length, 12); h.write('JSON', 16); h2.writeUInt32LE(corpo.length, 0); h2.write('BIN\0', 4); return Buffer.concat([h, t, h2, corpo]);
}
const scrivi = (f, b) => { mkdirSync(dirname(f), { recursive: true }); const t = `${f}.${process.pid}`; writeFileSync(t, b); renameSync(t, f); };
/** Rifà quelli che non corrispondono più al modello vero. pubblica = apps/client/public */
export function preparaLeggeri(pubblica) {
  const modelli = join(pubblica, 'modelli'), fuori = join(modelli, 'leggeri'), elenco = join(fuori, 'fonti.json'); let prima = {}; try { prima = JSON.parse(readFileSync(elenco)); } catch { /* prima volta */ } const ora = {}, fatti = [];
  for (const c of ['personaggi', 'mostri']) for (const f of readdirSync(join(modelli, c))) { const nome = `${c}/${basename(f, '.glb')}`, r = f.endsWith('.glb') && RICETTE.find(([q]) => q.test(nome)); if (!r) continue; const b = readFileSync(join(modelli, c, f)), uscita = join(fuori, c, f); ora[nome] = createHash('sha1').update(VERSIONE + r[1]).update(b).digest('hex');
    if (prima[nome] !== ora[nome] || !existsSync(uscita)) { const n = alleggerisci(b, r[1]); scrivi(uscita, n); fatti.push([nome, b.length, n.length]); } }
  if (fatti.length || Object.keys(prima).length !== Object.keys(ora).length) scrivi(elenco, JSON.stringify(ora, null, 1)); return fatti;
}
/** Le figure della folla (tools/figure.mjs) si rifanno solo quando cambia un modello da cui nascono: mezzo minuto, in un processo a parte. Mentre si sviluppa il gioco parte lo stesso; quando si costruisce si aspetta. */
export function preparaFigure(pubblica, aspetta) {
  const qui = fileURLToPath(new URL('./figure.mjs', import.meta.url)), uscita = join(pubblica, 'modelli/leggeri/personaggi/folla.glb'), segno = uscita + '.sha1', c = join(pubblica, 'modelli/personaggi'), h = createHash('sha1').update(readFileSync(qui)); for (const f of readdirSync(c).filter((f) => /^(guerrier[oa]|pesante(_[nes]?f?)?|(ninja|eclissario|sciamana)(_f)?)_l[12]\.glb$|^(tagli_\w+|sciabola|spadone|pugnali|arco|spada_ninja|spada_luna|ventaglio|campana)\.glb$/.test(f)).sort()) h.update(f).update(readFileSync(join(c, f))); const a = join(pubblica, 'modelli/armi'); if (existsSync(a)) for (const f of readdirSync(a).filter((f) => f.endsWith('.glb')).sort()) h.update(f).update(readFileSync(join(a, f)));
  const ora = h.digest('hex'); let prima = ''; try { prima = readFileSync(segno, 'utf8'); } catch { /* prima volta */ } if (prima === ora && existsSync(uscita) && existsSync(join(uscita, '../snelli.bin'))) return Promise.resolve(false); mkdirSync(dirname(uscita), { recursive: true });
  // Il segno lo scrive chi rifà le figure: così vale anche se il server che l'ha chiamato si chiude prima, e chi arriva mentre si lavora non ne lancia un altro
  const vivo = uscita + '.vivo'; if (!aspetta) try { const [pid, chi] = readFileSync(vivo, 'utf8').split(' '); if (chi === ora) { process.kill(+pid, 0); return Promise.resolve(false); } } catch { /* nessuno al lavoro */ }
  const fatto = new Promise((ok, no) => { const p = spawn(process.execPath, [qui, uscita, ora], { stdio: ['ignore', 'ignore', 'inherit'] }); if (p.pid) writeFileSync(vivo, `${p.pid} ${ora}`); p.on('error', no); p.on('exit', (n) => { if (n) return no(new Error('figure della folla non riuscite')); ok(true); }); }); if (!aspetta) fatto.catch((e) => console.error(e.message)); return fatto;
}
/** Nella versione finale ogni modello c'è anche compresso (.glz): molti server non comprimono i .glb, e la geometria scende di metà. Il gioco lo apre da sé (carica.ts). */
export function comprimiTutti(cartella) { for (const f of readdirSync(cartella, { withFileTypes: true, recursive: true })) if (f.isFile() && f.name.endsWith('.glb')) { const p = join(f.parentPath, f.name); writeFileSync(p.slice(0, -4) + '.glz', gzipSync(readFileSync(p), { level: 9 })); } }
/** estensione di Vite */
export const leggeri = () => { let radice = '', uscita = ''; return { name: 'vaelora-leggeri', async configResolved(c) { radice = c.publicDir; uscita = join(c.root, c.build.outDir); if (c.build.outDir.startsWith('/')) uscita = c.build.outDir; preparaLeggeri(radice); const f = preparaFigure(radice, c.command === 'build'); if (c.command === 'build') await f; else f.catch(() => {}); }, closeBundle() { if (existsSync(join(uscita, 'modelli'))) comprimiTutti(join(uscita, 'modelli')); } }; };
if (process.argv[1] === fileURLToPath(import.meta.url)) { const p = fileURLToPath(new URL('../apps/client/public', import.meta.url)); rmSync(join(p, 'modelli/leggeri'), { recursive: true, force: true }); for (const [n, a, b] of preparaLeggeri(p)) console.log(`${n}: ${(a / 1024) | 0} KB -> ${(b / 1024) | 0} KB`); }
