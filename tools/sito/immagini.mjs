// Dalle foto grezze del nostro gioco (tools/sito/foto.mjs) alle immagini della pagina: correzione del colore, misure per ogni schermo, AVIF e una riserva WebP.
// Il nome porta l'impronta di quello che c'è dentro: il browser le tiene per sempre e quando cambiano si chiamano in un altro modo.
//   node tools/sito/immagini.mjs <cartella delle foto> [nome…]
import { createHash } from 'node:crypto'; import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import sharp from 'sharp';
const RADICE = fileURLToPath(new URL('../../', import.meta.url)), FUORI = RADICE + 'apps/client/public/sito/', ELENCO = RADICE + 'apps/client/src/sito/immagini.json';
/** misure: larghezze; q: qualità AVIF; il resto è la camera oscura: neri, luci, contrasto, mezzi toni, colore, e la tinta di ombre e luci */
const alba = { neri: 0.035, luci: 0.86, contrasto: 0.32, mezzi: 1.02, colore: 1.08, ombre: [-0.012, 0, 0.016], chiari: [0.022, 0.008, -0.02] };
export const RICETTE = {
  casa: { misure: [1280, 1920, 2560], q: 50, ...alba }, 'casa-dritta': { misure: [720, 1080], q: 50, ...alba },
  palco: { misure: [1280, 2048], q: 50, ...alba }, 'palco-dritto': { misure: [720, 1080], q: 50, ...alba },
  'regno-solenne': { misure: [960, 1920, 2560], q: 48, neri: 0.03, luci: 0.94, contrasto: 0.24, mezzi: 1.03, colore: 0.96, ombre: [0, 0, 0.01], chiari: [0.04, 0.016, -0.04] },
  'regno-umbrar': { misure: [960, 1920, 2560], q: 50, neri: 0.01, luci: 0.9, contrasto: 0.2, mezzi: 1.12, colore: 0.96, ombre: [0, 0, 0.012], chiari: [0.01, 0, -0.005] },
  'valle-giorno': { misure: [960, 1920, 2560], q: 48, neri: 0.03, luci: 0.95, contrasto: 0.25, mezzi: 1.04, colore: 0.86, ombre: [0, 0, 0.01], chiari: [0.05, 0.02, -0.05] },
  'valle-notte': { misure: [960, 1920, 2560], q: 50, neri: 0.01, luci: 0.8, contrasto: 0.2, mezzi: 1.1, colore: 0.95, ombre: [0, 0, 0.02], chiari: [0, 0, 0] },
  pietra: { misure: [1280, 1920, 2560], q: 48, neri: 0.02, luci: 0.94, contrasto: 0.28, mezzi: 1, colore: 1, ombre: [0, 0, 0.01], chiari: [0.015, 0.004, -0.01] }, 'pietra-dritta': { misure: [720, 1080], q: 48, come: 'pietra' },
  ...Object.fromEntries(['guerriero', 'ninja', 'eclissario', 'sciamana'].map((c) => ['classe-' + c, { misure: [640, 1100], q: 52, neri: 0.03, luci: 0.92, contrasto: 0.3, mezzi: 1.02, colore: 1.02, ombre: [0, 0, 0.012], chiari: [0.02, 0.006, -0.015] }])),
  ...Object.fromEntries([0, 7, 8, 9].map((g) => ['lama-' + g, { misure: [960, 1920], q: 50, neri: 0.02, luci: 0.96, contrasto: 0.22, mezzi: 0.88, colore: 0.92, ombre: [0, 0, 0.012], chiari: [0.01, 0, -0.01] }])),
  ...Object.fromEntries(['branco', 'zanna', 'osso', 'crepuscolo', 'brace'].map((c) => ['pietra-' + c, { misure: [480, 960], q: 50, neri: 0.02, luci: 0.94, contrasto: 0.28, mezzi: 1.02, colore: 1, ombre: [0, 0, 0.01], chiari: [0.015, 0.004, -0.01] }])),
  cripta: { misure: [960, 1920, 2560], q: 46, neri: 0.03, luci: 0.96, contrasto: 0.3, mezzi: 0.96, colore: 0.86, ombre: [0, 0, 0.012], chiari: [0.01, 0.002, -0.01] },
  nome: { misure: [640, 1280], q: 62 },
};
const impronta = (b) => createHash('sha256').update(b).digest('hex').slice(0, 8);
export function sviluppa(d, canali, o) {
  if (o.neri === undefined) return d; const tav = [0, 1, 2].map((c) => Float32Array.from({ length: 256 }, (_, i) => { let v = Math.max(0, Math.min(1, (i / 255 - o.neri) / (o.luci - o.neri))); v = Math.pow(v, 1 / o.mezzi); const s = v * v * (3 - 2 * v); v += (s - v) * o.contrasto; return v + o.ombre[c] * (1 - v) * 4 * v + o.chiari[c] * v * v; }));
  for (let i = 0; i < d.length; i += canali) { const r = tav[0][d[i]], g = tav[1][d[i + 1]], b = tav[2][d[i + 2]], l = r * 0.2126 + g * 0.7152 + b * 0.0722, k = o.colore; d[i] = Math.max(0, Math.min(255, (l + (r - l) * k) * 255 + 0.5)); d[i + 1] = Math.max(0, Math.min(255, (l + (g - l) * k) * 255 + 0.5)); d[i + 2] = Math.max(0, Math.min(255, (l + (b - l) * k) * 255 + 0.5)); }
  return d;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [da, ...quali] = process.argv.slice(2), elenco = existsSync(ELENCO) ? JSON.parse(readFileSync(ELENCO, 'utf8')) : {}; mkdirSync(FUORI, { recursive: true });
  for (const [nome, r0] of Object.entries(RICETTE)) {
    if (quali.length && !quali.includes(nome)) continue; const file = `${da}/${nome}.png`; if (!existsSync(file)) { console.log('manca', nome); continue; }
    const r = r0.come ? { ...RICETTE[r0.come], ...r0 } : r0, { data, info } = await sharp(file).raw().toBuffer({ resolveWithObject: true }); sviluppa(data, info.channels, r); const grande = () => sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } });
    for (const f of readdirSync(FUORI)) if (new RegExp(`^${nome}-\\d+\\.[0-9a-f]{8}\\.(avif|webp)$`).test(f)) rmSync(FUORI + f);
    const metti = (w, est, b) => { const n = `${nome}-${w}.${impronta(b)}.${est}`; writeFileSync(FUORI + n, b); return '/sito/' + n; }, voce = { w: info.width, h: info.height, file: [], riserva: '' }; let peso = [];
    for (const w of r.misure.filter((w) => w <= info.width)) { const b = await grande().resize({ width: w, kernel: 'lanczos3' }).avif({ quality: r.q, effort: 6, chromaSubsampling: '4:2:0' }).toBuffer(); voce.file.push({ via: metti(w, 'avif', b), w }); peso.push(`${w}: ${(b.length / 1024).toFixed(0)}`); }
    const w = r.misure[Math.min(1, r.misure.length - 1)], b = await grande().resize({ width: Math.min(w, info.width) }).webp({ quality: 74, effort: 5 }).toBuffer(); voce.riserva = metti(w, 'webp', b); elenco[nome] = voce; console.log(nome, peso.join('  '), `webp ${(b.length / 1024).toFixed(0)}`, 'KB');
  }
  writeFileSync(ELENCO, JSON.stringify(elenco, null, 1) + '\n');
}
