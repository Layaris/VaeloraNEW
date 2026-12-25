// Le figure della folla (docs/36): dai modelli veri, copie da un migliaio, da cinquecento e da duecento triangoli, con una sola immagine per tutti. Le usa apps/client/src/personaggi/folla.ts.
// Nascono da sole quando un modello cambia (le chiama tools/leggeri.mjs) in public/modelli/leggeri/personaggi/folla.glb: non si toccano a mano e non si salvano nel repository.
//   node tools/figure.mjs [uscita.glb]     le rifà e dice quanto pesano
// PER AGGIUNGERE UN CORPO O UN'ARMA basta una riga in CORPI o ARMI: il gioco li trova per nome.
import { Document, NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions'; import { MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer'; import sharp from 'sharp'; import { Matrix4 } from 'three';
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'; import { createRequire } from 'node:module'; import { join } from 'node:path'; import { fileURLToPath } from 'node:url';

/** nome della figura -> modello da cui nasce */
export const CORPI = { guerriero: 'guerriero_l2', pesante: 'pesante_l2', ninja: 'ninja_l2', guerriera: 'guerriera_l2', ninja_f: 'ninja_f_l2', pesante_f: 'pesante_f_l2', pesante_n: 'pesante_n_l2', pesante_nf: 'pesante_nf_l2' }; // chi non c'è ancora si salta
/** modelli da cui un corpo prende le immagini che nel suo file mancano, prima del Guerriero */
const IMMAGINI = { pesante_f: ['guerriera_l1', 'pesante_l1'], pesante_n: ['ninja_l1'], pesante_nf: ['ninja_f_l1', 'pesante_n_l1'] };
export const ARMI = { sciabola: { file: 'sciabola', mano: 'presa_r' }, spadone: { file: 'spadone', nodo: /_l1$/, mano: 'presa_r', scorre: 0.004 }, pugnali: { file: 'pugnali', nodo: /_l1$/, mano: 'presa_r', coppia: 'presa_l' }, arco: { file: 'arco', nodo: /^arco_l1$/, mano: 'presa_l', traverso: true } }; // l'arco sta nella sinistra, girato di un quarto; corda e freccia da lontano non si vedono
/** triangoli dei quattro livelli */
export const TRIANGOLI = { corpo: [1700, 700, 230, 80], arma: [300, 110, 34, 12] };
/** Le ossa che restano: le dita vanno con la mano, le stoffe e i capelli con l'osso che li porta. */
const OSSA = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head', ...['l', 'r'].flatMap((k) => ['clavicle', 'upperarm', 'lowerarm', 'hand', 'presa', 'thigh', 'calf', 'foot', 'ball'].map((o) => `${o}_${k}`))];
const ANCA = 0.95, FUORI = 0.007, LATO = 512;                                         // il manico sta un dito fuori dal palmo (personaggi/index.ts); lato dell'immagine di ogni figura

let basis = null;
async function decodifica(cartella) { if (basis) return basis; const m = { exports: {} }; new Function('module', 'exports', 'require', '__filename', '__dirname', readFileSync(join(cartella, 'basis_transcoder.js'), 'utf8'))(m, m.exports, createRequire(import.meta.url), '', cartella); basis = await m.exports({ wasmBinary: readFileSync(join(cartella, 'basis_transcoder.wasm')) }); basis.initializeBasis(); return basis; }
/** immagine di un modello come numeri 0..255, dal livello largo al massimo `max` */
async function immagine(t, B, max = 1024) {
  if (!t) return null; const b = t.getImage(); if (t.getMimeType() !== 'image/ktx2') { const { data, info } = await sharp(b).resize({ width: max, withoutEnlargement: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { d: data, w: info.width, h: info.height }; }
  const f = new B.KTX2File(new Uint8Array(b)); f.startTranscoding(); let l = 0; while (l < f.getLevels() - 1 && f.getImageLevelInfo(l, 0, 0).origWidth > max) l++; const { origWidth: w, origHeight: h } = f.getImageLevelInfo(l, 0, 0), d = new Uint8Array(f.getImageTranscodedSizeInBytes(l, 0, 0, 13)); f.transcodeImage(d, l, 0, 0, 13, 0, -1, -1); f.close(); f.delete(); return { d, w, h };
}
const pixel = (im, u, v, k) => { u -= Math.floor(u); v -= Math.floor(v); const x = Math.min(im.w - 1, Math.floor(u * im.w)), y = Math.min(im.h - 1, Math.floor(v * im.h)); return im.d[(y * im.w + x) * 4 + k]; };

const mult = (m, x, y, z, w) => [m[0] * x + m[4] * y + m[8] * z + m[12] * w, m[1] * x + m[5] * y + m[9] * z + m[13] * w, m[2] * x + m[6] * y + m[10] * z + m[14] * w];
/** una maglia del modello: punti in metri, ossa ridotte a due per vertice fra quelle che restano */
async function maglia(prim, matrice, ossa, B, indici, carta, telo) {
  const P = prim.getAttribute('POSITION'), N = prim.getAttribute('NORMAL'), U = prim.getAttribute('TEXCOORD_0'), J = prim.getAttribute('JOINTS_0'), W = prim.getAttribute('WEIGHTS_0'), n = P.getCount(), e = [], f = [];
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), gio = new Uint8Array(n * 2), pes = new Float32Array(n), tel = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    P.getElement(i, e); pos.set(mult(matrice, e[0], e[1], e[2], 1), i * 3); N.getElement(i, e); const v = mult(matrice, e[0], e[1], e[2], 0), l = Math.hypot(...v) || 1; nor.set(v.map((x) => x / l), i * 3); U.getElement(i, e); uv.set(e.slice(0, 2), i * 2);
    if (!J) { gio[i * 2] = gio[i * 2 + 1] = ossa; pes[i] = 1; continue; } J.getElement(i, e); W.getElement(i, f); const s = new Map(); for (let k = 0; k < 4; k++) if (f[k] > 0) s.set(indici[e[k]], (s.get(indici[e[k]]) ?? 0) + f[k]); const o = [...s].sort((a, b) => b[1] - a[1]); gio[i * 2] = o[0][0]; gio[i * 2 + 1] = (o[1] ?? o[0])[0]; pes[i] = o[1] ? o[0][1] / (o[0][1] + o[1][1]) : 1;
    let c = 0; for (let k = 0; k < 4; k++) if (telo[e[k]]) c += f[k]; if (c > 0.5) { tel[i] = 1; const y = pos[i * 3 + 1], x = pos[i * 3], giu = Math.max(0, Math.min(1, (ANCA - y) / 0.45)) * Math.max(0, Math.min(1, (Math.abs(x) - 0.02) / 0.12)) * 0.8; gio[i * 2] = OSSA.indexOf('pelvis'); gio[i * 2 + 1] = OSSA.indexOf(x > 0 ? 'thigh_l' : 'thigh_r'); pes[i] = 1 - giu; } // i teli si aprono con le cosce
  }
  const m = carta?.(prim.getMaterial().getName()) ?? prim.getMaterial(); return { tel, pos, nor, uv, gio, pes, idx: new Uint32Array(prim.getIndices().getArray()), taglia: m.getAlphaMode() === 'MASK' ? m.getAlphaCutoff() : 0, fatt: { col: m.getBaseColorFactor(), rug: m.getRoughnessFactor(), met: m.getMetallicFactor() }, col: await immagine(m.getBaseColorTexture(), B), orm: await immagine(m.getMetallicRoughnessTexture(), B), ril: await immagine(m.getNormalTexture(), B), colS: await immagine(m.getBaseColorTexture(), B, 256), ormS: await immagine(m.getMetallicRoughnessTexture(), B, 256), rilS: await immagine(m.getNormalTexture(), B, 256) };
}
/** tutte le maglie di un corpo ridotte con lo stesso errore, così i triangoli vanno dove servono */
function riduci(maglie, quanti) {
  const prova = (err) => maglie.map((m) => { const n = m.pos.length / 3; m.attr ??= (() => { const a = new Float32Array(n * 3); a.set(m.nor); return a; })(); m.pesata ??= m.pos.map((x, i) => { const q = m.gio[((i / 3) | 0) * 2]; return x * (OSSA[q] === 'head' ? 2.5 : 1); }); return MeshoptSimplifier.simplifyWithAttributes(m.idx, m.pesata, 3, m.attr, 3, [0.02, 0.02, 0.02], null, 3, err, ['Permissive', 'Prune', 'ErrorAbsolute'])[0]; });
let meglio = null, n0 = 0, poco = null, n1 = 1e9; for (let err = 0.0008; err < 0.5; err *= 1.16) { const r = prova(err), n = r.reduce((s, x) => s + x.length / 3, 0); if (n <= quanti && n > n0) { meglio = r; n0 = n; } if (n && n < n1) { poco = r; n1 = n; } if (meglio && n < quanti * 0.6) break; } return meglio ?? poco;
}
/** primo punto toccato arrivando da fuori: distanza e coordinate, o null */
const tocca = (o, p, n) => { const e1x = o[3] - o[0], e1y = o[4] - o[1], e1z = o[5] - o[2], e2x = o[6] - o[0], e2y = o[7] - o[1], e2z = o[8] - o[2], hx = n[1] * e2z - n[2] * e2y, hy = n[2] * e2x - n[0] * e2z, hz = n[0] * e2y - n[1] * e2x, a = e1x * hx + e1y * hy + e1z * hz; if (Math.abs(a) < 1e-12) return null; const sx = p[0] - o[0], sy = p[1] - o[1], sz = p[2] - o[2], v = (sx * hx + sy * hy + sz * hz) / a; if (v < -0.001 || v > 1.001) return null; const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, w = (n[0] * qx + n[1] * qy + n[2] * qz) / a; if (w < -0.001 || v + w > 1.001) return null; return [(e2x * qx + e2y * qy + e2z * qz) / a, v, w]; };
const vicino = (o, px, py, pz) => { // punto più vicino su un triangolo: coordinate baricentriche e distanza
  const [ax, ay, az, bx, by, bz, cx, cy, cz] = o, abx = bx - ax, aby = by - ay, abz = bz - az, acx = cx - ax, acy = cy - ay, acz = cz - az, apx = px - ax, apy = py - ay, apz = pz - az, d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz; let v, w;
  if (d1 <= 0 && d2 <= 0) v = w = 0; else { const bpx = px - bx, bpy = py - by, bpz = pz - bz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz, cpx = px - cx, cpy = py - cy, cpz = pz - cz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz, vc = d1 * d4 - d3 * d2, vb = d5 * d2 - d1 * d6, va = d3 * d6 - d5 * d4;
    if (d3 >= 0 && d4 <= d3) { v = 1; w = 0; } else if (d6 >= 0 && d5 <= d6) { v = 0; w = 1; } else if (vc <= 0 && d1 >= 0 && d3 <= 0) { v = d1 / (d1 - d3); w = 0; } else if (vb <= 0 && d2 >= 0 && d6 <= 0) { v = 0; w = d2 / (d2 - d6); } else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { w = (d4 - d3) / (d4 - d3 + (d5 - d6)); v = 1 - w; } else { const den = 1 / (va + vb + vc); v = vb * den; w = vc * den; } }
  const x = ax + abx * v + acx * w - px, y = ay + aby * v + acy * w - py, z = az + abz * v + acz * w - pz; return [x * x + y * y + z * z, v, w];
};

const trasparente = (f, v, w) => { const m = f.m; if (!m.taglia || !m.col) return false; const [A, B, C] = f.i, u = m.uv[A * 2] * (1 - v - w) + m.uv[B * 2] * v + m.uv[C * 2] * w, t = m.uv[A * 2 + 1] * (1 - v - w) + m.uv[B * 2 + 1] * v + m.uv[C * 2 + 1] * w; return pixel(m.col, u, t, 3) / 255 < m.taglia; };
/** i triangoli del modello vero, pronti per cercarci il punto più vicino */
const pronti = new WeakMap(); function triangoli(maglie) { let v = pronti.get(maglie); if (v) return v; v = []; for (const m of maglie) for (let i = 0; i < m.idx.length; i += 3) { const t = [m.idx[i], m.idx[i + 1], m.idx[i + 2]], o = new Float32Array(9); t.forEach((q, k) => o.set(m.pos.subarray(q * 3, q * 3 + 3), k * 3)); v.push({ m, o, i: t, n: [0, 1, 2].map((x) => m.nor[t[0] * 3 + x] + m.nor[t[1] * 3 + x] + m.nor[t[2] * 3 + x]) }); } pronti.set(maglie, v); return v; }

/** Il corpo al tornio: attorno a ogni parte (testa, busto, braccia, gambe, piedi, teli) una fila di anelli che arriva dove arriva il modello vero. Con pochi triangoli resta chiuso e si piega bene; vale per qualunque corpo con queste ossa.
 *  parti: nome -> [anelli lungo l'asse, lati] */
export function tornio(maglie, riposi, parti) {
  const P = (o) => riposi.get(o).slice(12, 15), g = { pos: [], nor: [], gio: [], pes: [] }, idx = [], punti = []; for (const m of maglie) for (let i = 0; i < m.pos.length / 3; i++) punti.push({ p: m.pos.subarray(i * 3, i * 3 + 3), t: m.tel[i], o: OSSA[m.gio[i * 2]], g: [m.gio[i * 2], m.gio[i * 2 + 1]], w: m.pes[i] });
  const piu = (a, b, k = 1) => a.map((x, i) => x + b[i] * k), meno = (a, b) => a.map((x, i) => x - b[i]), sc = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], uno = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); }, per = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const parte = (nome, da, a, su, miei, tappi) => { // da, a: capi dell'asse
    const [anelli, lati] = parti[nome.replace(/_[lr]$/, '')]; if (!lati) return; const asse = meno(a, da), lungo = Math.hypot(...asse), z = uno(asse), x = uno(per(su, z)), y = per(z, x), dentro = punti.filter((q) => miei(q)).map((q) => { const d = meno([...q.p], da); return { q, t: sc(d, z) / lungo, x: sc(d, x), y: sc(d, y) }; }); if (!dentro.length) return; const base = g.pos.length / 3;
    const ts = Array.isArray(anelli) ? anelli : Array.from({ length: anelli }, (_, i) => i / (anelli - 1)); ts.forEach((t, k) => {
      const passo = Math.min(0.14, Math.max(0.03, Math.min(Math.abs(t - (ts[k - 1] ?? ts[1])), Math.abs((ts[k + 1] ?? ts[ts.length - 2]) - t)) * 0.55)); let fetta = dentro.filter((d) => Math.abs(d.t - t) < passo); if (fetta.length < 4) fetta = [...dentro].sort((m, n) => Math.abs(m.t - t) - Math.abs(n.t - t)).slice(0, 12);
      const cx = nome === 'busto' || nome === 'teli' ? 0 : fetta.reduce((s, d) => s + d.x, 0) / fetta.length, cy = fetta.reduce((s, d) => s + d.y, 0) / fetta.length, tot = new Map(); for (const d of fetta) d.q.g.forEach((o, i) => tot.set(o, (tot.get(o) ?? 0) + (i ? 1 - d.q.w : d.q.w))); const forti = [...tot].sort((m, n) => n[1] - m[1]);
      for (let l = 0; l < lati; l++) { const an = ((l + 0.5) / lati) * Math.PI * 2, dx = Math.cos(an), dy = Math.sin(an), spicchio = fetta.map((d) => ({ d, r: (d.x - cx) * dx + (d.y - cy) * dy })).filter(({ d, r }) => r > 0 && Math.abs((d.x - cx) * dy - (d.y - cy) * dx) < r * Math.tan(Math.PI / lati) + 0.004).sort((m, n) => n.r - m.r), r = (spicchio[Math.floor(spicchio.length * 0.06)]?.r ?? 0.02) * (lati < 6 ? 1.08 : 1.02);
        g.pos.push(...piu(piu(piu(da, z, t * lungo), x, cx + dx * r), y, cy + dy * r)); g.nor.push(...uno(piu(x.map((v) => v * dx), y, dy)));
        if (nome === 'teli') { const q = spicchio[0]?.d.q; g.gio.push(...(q?.g ?? [0, 0])); g.pes.push(q?.w ?? 1); } else { const [m, n] = [forti[0], forti[1] ?? forti[0]]; g.gio.push(m[0], n[0]); g.pes.push(m === n ? 1 : m[1] / (m[1] + n[1])); } }
      if (k) for (let l = 0; l < lati; l++) { const o = base + (k - 1) * lati, m = (l + 1) % lati; idx.push(o + l, o + m, o + lati + l, o + m, o + lati + m, o + lati + l); } });
    const tappo = (k, verso) => { const o = base + k * lati, n = z.map((v) => v * verso), c = g.pos.length / 3; for (let l = 0; l < lati; l++) { g.pos.push(...g.pos.slice((o + l) * 3, (o + l) * 3 + 3)); g.nor.push(...n); g.gio.push(...g.gio.slice((o + l) * 2, (o + l) * 2 + 2)); g.pes.push(g.pes[o + l]); } for (let l = 1; l < lati - 1; l++) verso > 0 ? idx.push(c, c + l, c + l + 1) : idx.push(c, c + l + 1, c + l); }; if (tappi & 1) tappo(0, -1); if (tappi & 2) tappo(ts.length - 1, 1);
  };
  const avanti = [0, 0, 1], testa = Math.max(...punti.filter((q) => q.o === 'head').map((q) => q.p[1])), collo = P('neck_01'), stoffa = punti.filter((q) => q.t && q.p[1] < ANCA + 0.1), h = P('head');
  parte('testa', [0, collo[1], collo[2]], [0, testa - 0.015, h[2]], avanti, (q) => !q.t && /^(neck_01|head)$/.test(q.o), 2); parte('busto', [0, 0.86, 0], [0, collo[1] + 0.02, collo[2]], avanti, (q) => !q.t && /^(pelvis|spine|clavicle)/.test(q.o), 3);
  for (const l of ['l', 'r']) {
    const s = P('upperarm_' + l), m = P('hand_' + l), v = uno(meno(m, s)); parte('braccio_' + l, s, piu(m, v, 0.15), avanti, (q) => !q.t && new RegExp(`^(upperarm|lowerarm|hand|presa)_${l}$`).test(q.o), 2);
    const c = P('thigh_' + l), p = P('foot_' + l); parte('gamba_' + l, c, p, avanti, (q) => !q.t && new RegExp(`^(thigh|calf)_${l}$`).test(q.o), 0); parte('piede_' + l, [p[0], p[1] * 0.5, p[2] - 0.09], [P('ball_' + l)[0], p[1] * 0.5, P('ball_' + l)[2] + 0.09], [0, 1, 0], (q) => !q.t && new RegExp(`^(foot|ball)_${l}$`).test(q.o), 3);
  }
  let inizioTeli = 1e9; if (stoffa.length > 40) { inizioTeli = g.pos.length / 3; const giu = [...stoffa].sort((a, b) => a.p[1] - b.p[1])[Math.floor(stoffa.length * 0.03)].p[1]; parte('teli', [0, ANCA + 0.04, 0], [0, giu, 0], avanti, (q) => q.t && q.p[1] < ANCA + 0.1, 0); }
  return { m: { tornito: true, teli: inizioTeli, pos: new Float32Array(g.pos), nor: new Float32Array(g.nor), gio: new Uint8Array(g.gio), pes: new Float32Array(g.pes) }, idx: new Uint32Array(idx), da: maglie };
}
/** anelli e lati delle parti dei due livelli al tornio: circa 230 e 80 triangoli */
const TORNIO = [
  { testa: [[0, 0.3, 0.62, 0.95], 6], busto: [[0, 0.45, 0.84, 1], 8], braccio: [[0, 0.45, 1], 4], gamba: [[0, 0.3, 0.6, 1], 4], piede: [2, 3], teli: [[0, 0.5, 1], 9] },
  { testa: [[0, 0.95], 4], busto: [[0, 0.88], 4], braccio: [[0, 0.95], 3], gamba: [[0, 0.5, 1], 3], piede: [], teli: [[0, 1], 5] },
];

/** Mette tutti i livelli di una figura in un quadrato di LATO punti: ogni coppia di triangoli ha la sua casella, e in ogni punto si copia quello che c'è sul modello vero nel posto più vicino. */
function dipingi(livelli, foglio) {
  const quadri = []; // coppie di triangoli con un lato in comune
  livelli.forEach((l, liv) => l.forEach(({ m, idx, da }) => {
    const chiave = (i) => `${m.pos[i * 3].toFixed(4)},${m.pos[i * 3 + 1].toFixed(4)},${m.pos[i * 3 + 2].toFixed(4)}`, tri = []; for (let i = 0; i < idx.length; i += 3) tri.push([idx[i], idx[i + 1], idx[i + 2]]);
    const lati = new Map(); tri.forEach((t, k) => { for (let e = 0; e < 3; e++) { const a = chiave(t[e]), b = chiave(t[(e + 1) % 3]), c = a < b ? a + b : b + a; if (!lati.has(c)) lati.set(c, []); lati.get(c).push([k, e]); } });
    const lung = (a, b) => Math.hypot(m.pos[a * 3] - m.pos[b * 3], m.pos[a * 3 + 1] - m.pos[b * 3 + 1], m.pos[a * 3 + 2] - m.pos[b * 3 + 2]), preso = new Set(), ordine = [...lati.values()].filter((v) => v.length === 2 && v[0][0] !== v[1][0]).map((v) => [lung(tri[v[0][0]][v[0][1]], tri[v[0][0]][(v[0][1] + 1) % 3]), v]).sort((a, b) => b[0] - a[0]); // prima i lati lunghi: la diagonale della casella
    for (const [, [[k1, e1], [k2, e2]]] of ordine) { if (preso.has(k1) || preso.has(k2)) continue; const t = tri[k1], s = tri[k2], a = t[e1], b = t[(e1 + 1) % 3], c = t[(e1 + 2) % 3], d = s[(e2 + 2) % 3]; if (chiave(s[e2]) !== chiave(b)) continue; preso.add(k1); preso.add(k2); quadri.push({ liv, m, da, v: [c, a, d, b] }); } // c alto a sinistra, a in alto a destra... la diagonale è a-b
    tri.forEach((t, k) => { if (!preso.has(k)) quadri.push({ liv, m, da, v: [t[2], t[0], null, t[1]] }); });
  }));
  const dist = (m, a, b) => Math.hypot(m.pos[a * 3] - m.pos[b * 3], m.pos[a * 3 + 1] - m.pos[b * 3 + 1], m.pos[a * 3 + 2] - m.pos[b * 3 + 2]); for (const q of quadri) { const [c, a, d, b] = q.v; q.lungo = Math.max(dist(q.m, c, a), dist(q.m, c, b), d === null ? 0 : Math.max(dist(q.m, d, a), dist(q.m, d, b))) * (OSSA[q.m.gio[c * 2]] === 'head' ? 1.6 : 1); }
  // caselle da 8, 16, 32 o 64 punti: la densità più alta che ci sta tutta
  const taglia = (q, k) => { const p = q.lungo * k * [1, 0.72, 0.5, 0.3][q.liv]; return p > 40 ? 64 : p > 20 ? 32 : p > 10 ? 16 : 8; }; let k = 900; const area = (k) => quadri.reduce((s, q) => s + taglia(q, k) ** 2, 0); while (area(k) > LATO * LATO) k *= 0.96;
  quadri.sort((a, b) => taglia(b, k) - taglia(a, k)); let cx = 0, cy = 0; const mazzi = [[], [], [], []]; const posti = []; // ordine di Morton: caselle di potenza di due, dalla più grande, riempiono il quadrato senza buchi
  let n = 0; for (const q of quadri) { const t = taglia(q, k), c = n; cx = cy = 0; for (let b = 0; b < 12; b++) { cx |= ((c >> (2 * b)) & 1) << b; cy |= ((c >> (2 * b + 1)) & 1) << b; } posti.push([q, cx * 8, cy * 8, t]); n += (t / 8) ** 2; }
  for (const [q, x0, y0, t] of posti) {
    const { m } = q, veri = triangoli(q.da), [c, a, d, b] = q.v, P = (i) => [m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]], N = (i) => [m.nor[i * 3], m.nor[i * 3 + 1], m.nor[i * 3 + 2]], pc = P(c), pa = P(a), pb = P(b), pd = d === null ? pa.map((x, i) => x + pb[i] - pc[i]) : P(d), nf = N(c).map((x, i) => x + N(a)[i] + N(b)[i]), nl = Math.hypot(...nf) || 1, fuori = !!m.tornito, pieno = m.tornito && c < m.teli;
    // triangoli veri che possono stare qui sotto
    const min = [0, 1, 2].map((i) => Math.min(pc[i], pa[i], pb[i], pd[i], ...(fuori ? [pc[i] + (nf[i] / nl) * 0.13, pd[i] + (nf[i] / nl) * 0.13, pc[i] - (nf[i] / nl) * 0.2] : [])) - 0.012), max = [0, 1, 2].map((i) => Math.max(pc[i], pa[i], pb[i], pd[i], ...(fuori ? [pc[i] + (nf[i] / nl) * 0.13, pd[i] + (nf[i] / nl) * 0.13, pc[i] - (nf[i] / nl) * 0.2] : [])) + 0.012);
    let forse; for (const largo of [0, 0.03, 0.1, 9]) { forse = veri.filter(({ o, n }) => n[0] * nf[0] + n[1] * nf[1] + n[2] * nf[2] > 0 && [0, 1, 2].every((i) => Math.max(o[i], o[3 + i], o[6 + i]) >= min[i] - largo && Math.min(o[i], o[3 + i], o[6 + i]) <= max[i] + largo)); if (forse.length > 1) break; } if (!forse.length) forse = veri;
    for (let y = 0; y < t; y++) for (let x = 0; x < t; x++) { // c = (0,0), a = (1,0), b = (0,1), d = (1,1); un punto di margine tutto attorno
      const punto = (mx, my) => { const s = Math.max(-0.02, Math.min(1.02, (x + mx - 0.5) / (t - 2))), r = Math.max(-0.02, Math.min(1.02, (y + my - 0.5) / (t - 2))), sotto = s + r <= 1; return [0, 1, 2].map((i) => sotto || d === null ? pc[i] + (pa[i] - pc[i]) * s + (pb[i] - pc[i]) * r : pd[i] + (pb[i] - pd[i]) * (1 - s) + (pa[i] - pd[i]) * (1 - r)); };
      const somma = [0, 0, 0, 0, 0, 0, 0], o = ((y0 + y) * LATO + x0 + x) * 4, strati = fuori ? [punto(-0.25, -0.25), punto(0.25, -0.25), punto(-0.25, 0.25), punto(0.25, 0.25)] : [punto(0, 0)];
      for (const p of strati) { // al tornio si guarda da fuori, come in una fotografia: resta lo strato che si vede
        const e = p; let chi = null, d0 = 1e9, bv = 0, bw = 0; if (fuori) { const verso = [0, 1, 2].map((i) => -nf[i] / nl), da = p.map((v, i) => v - verso[i] * 0.16); for (const f of forse) { const h = tocca(f.o, da, verso); if (h && h[0] > 0 && h[0] < 0.42 && h[0] < d0 && !trasparente(f, h[1], h[2])) { d0 = h[0]; chi = f; bv = h[1]; bw = h[2]; } } } if (!chi) for (const f of forse) { const [q2, v, w] = vicino(f.o, e[0], e[1], e[2]); if (q2 < d0) { d0 = q2; chi = f; bv = v; bw = w; } }
        const vm = m.tornito ? (chi.m.piccola ??= { ...chi.m, col: chi.m.colS, orm: chi.m.ormS, ril: chi.m.rilS }) : chi.m, [A, B, C] = chi.i, u = vm.uv[A * 2] * (1 - bv - bw) + vm.uv[B * 2] * bv + vm.uv[C * 2] * bw, vv = vm.uv[A * 2 + 1] * (1 - bv - bw) + vm.uv[B * 2 + 1] * bv + vm.uv[C * 2 + 1] * bw, z = vm.ril ? pixel(vm.ril, u, vv, 2) / 255 * 2 - 1 : 1, ao = vm.orm ? pixel(vm.orm, u, vv, 0) / 255 : 1, scuro = (0.62 + 0.38 * Math.max(0, z) ** 1.5) * (0.55 + 0.45 * ao); // il rilievo che non c'è più resta dipinto
        for (let i = 0; i < 3; i++) somma[i] += Math.min(255, (vm.col ? pixel(vm.col, u, vv, i) : 255) * vm.fatt.col[i] ** (1 / 2.2) * scuro ** (1 / 2.2)); somma[3] += !pieno && vm.taglia && vm.col && pixel(vm.col, u, vv, 3) / 255 < vm.taglia ? 0 : 255;
        somma[4] += chi.m.tinta ? 255 : 0; /* il rosso dice dove arriva la tinta di serie: sull'armatura sì, su pelle, sciarpa e panni di sotto no */ somma[5] += vm.fatt.rug * (vm.orm ? pixel(vm.orm, u, vv, 1) : 255); somma[6] += vm.fatt.met * (vm.orm ? pixel(vm.orm, u, vv, 2) : 255); }
      for (let i = 0; i < 3; i++) { foglio.col[o + i] = somma[i] / strati.length; foglio.orm[o + i] = somma[4 + i] / strati.length; } foglio.col[o + 3] = somma[3] / strati.length > 127 ? 255 : 0; foglio.orm[o + 3] = 255;
    }
    const uv = (s, r) => [(x0 + 1 + s * (t - 2)) / LATO, (y0 + 1 + r * (t - 2)) / LATO]; mazzi[q.liv].push({ m, v: d === null ? [c, a, b] : [c, a, b, d], uv: d === null ? [uv(0, 0), uv(1, 0), uv(0, 1)] : [uv(0, 0), uv(1, 0), uv(0, 1), uv(1, 1)] });
  }
  return mazzi;
}

export async function creaFigure(pubblica, uscita) {
  await MeshoptDecoder.ready; await MeshoptSimplifier.ready; const B = await decodifica(join(pubblica, 'decodificatori')), dove = join(pubblica, 'modelli/personaggi'), io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const doc = new Document(), buf = doc.createBuffer(), scena = doc.createScene('folla'), voci = [], fogli = []; doc.createExtension(EXTTextureWebP).setRequired(true); let skin = null, riposi = null;
  const figura = async (nome, maglie, quanti, corpo) => {
    const livelli = quanti.map((n, i) => (corpo && i > 1 ? [tornio(maglie, riposi, TORNIO[i - 2])] : riduci(maglie, n).map((idx, k) => ({ m: maglie[k], idx, da: [maglie[k]] })))), foglio = { col: new Uint8Array(LATO * LATO * 4), orm: new Uint8Array(LATO * LATO * 4) }, strato = fogli.push(foglio) - 1;
    dipingi(livelli, foglio).forEach((quadri, liv) => {
      const pos = [], uv = [], gio = [], pes = [], idx = [], somma = new Map(), quale = []; const chiave = (m, i) => `${m.pos[i * 3].toFixed(3)},${m.pos[i * 3 + 1].toFixed(3)},${m.pos[i * 3 + 2].toFixed(3)}`;
      const metti = (q, quali) => { const o = pos.length / 3; for (const k of quali) { const i = q.v[k]; pos.push(...q.m.pos.subarray(i * 3, i * 3 + 3)); uv.push(...q.uv[k]); gio.push(q.m.gio[i * 2], q.m.gio[i * 2 + 1], 0, 0); pes.push(q.m.pes[i], 1 - q.m.pes[i], 0, 0); quale.push([chiave(q.m, i), q.m.nor.subarray(i * 3, i * 3 + 3)]); } return o; };
      const faccia = (q, t) => { const [a, b, c] = t.map((k) => q.m.pos.subarray(q.v[k] * 3, q.v[k] * 3 + 3)), u = [0, 1, 2].map((x) => b[x] - a[x]), w = [0, 1, 2].map((x) => c[x] - a[x]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1; return n.map((x) => x / l); };
      for (const q of quadri) { const quattro = q.v.length === 4, piega = quattro && faccia(q, [0, 1, 2]).reduce((s, x, k) => s + x * faccia(q, [1, 3, 2])[k], 0) < 0.6, o = metti(q, quattro && !piega ? [0, 1, 2, 3] : [0, 1, 2]); idx.push(o, o + 1, o + 2); if (piega) { const o = metti(q, [1, 3, 2]); idx.push(o, o + 1, o + 2); } else if (quattro) idx.push(o + 1, o + 3, o + 2); } // i due triangoli di un riquadro piegato non dividono la luce
      // chiaro e scuro morbido: la normale è la media delle facce attorno a ogni punto che guardano dalla stessa parte (davanti e dietro di una lamiera sottile si toccano e si annullerebbero), più un poco di quella dipinta del modello vero
      const mia = []; for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3], x1 = pos[b] - pos[a], y1 = pos[b + 1] - pos[a + 1], z1 = pos[b + 2] - pos[a + 2], x2 = pos[c] - pos[a], y2 = pos[c + 1] - pos[a + 1], z2 = pos[c + 2] - pos[a + 2], n = [y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2], l = Math.hypot(...n) || 1; n.push(l); for (const k of [a, b, c]) { mia[k / 3] ??= n; const s = quale[k / 3][0]; somma.has(s) ? somma.get(s).push(n) : somma.set(s, [n]); } }
      const nor = quale.flatMap(([k, vera], i) => { const io = mia[i], punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], v = [0, 0, 0]; for (const n of somma.get(k)) if (punto(n, io) > 0.5 * n[3] * io[3]) for (let j = 0; j < 3; j++) v[j] += n[j]; const l = Math.hypot(...v) || 1, verso = Math.sign(punto(vera, io)) * 0.5, r = v.map((x, j) => x / l + vera[j] * verso), m = Math.hypot(...r) || 1; return r.map((x) => x / m); });
      const acc = (t, a) => doc.createAccessor().setType(t).setArray(a).setBuffer(buf), prim = doc.createPrimitive().setIndices(acc('SCALAR', new Uint16Array(idx))).setAttribute('POSITION', acc('VEC3', new Float32Array(pos))).setAttribute('NORMAL', acc('VEC3', new Int8Array(nor.map((x) => Math.round(x * 127)))).setNormalized(true))
        .setAttribute('TEXCOORD_0', acc('VEC2', new Float32Array(uv))).setAttribute('JOINTS_0', acc('VEC4', new Uint8Array(gio))).setAttribute('WEIGHTS_0', acc('VEC4', new Uint8Array(pes.map((x) => Math.round(x * 255)))).setNormalized(true));
      voci.push({ nome: `${nome}_${liv}`, prim, strato, triangoli: idx.length / 3 });
    });
  };
  for (const [nome, file] of Object.entries(CORPI)) {
    const f = join(dove, file + '.glb'); if (!existsSync(f)) continue; const d = await io.read(f), padre = (n) => { let p = n; while (p && !OSSA.includes(p.getName())) p = p.getParentNode(); return OSSA.indexOf(p?.getName() ?? 'pelvis'); };
    if (!skin) { // le ossa di riposo, con i loro nomi e la loro parentela
      const nodi = new Map(), ibm = new Float32Array(OSSA.length * 16); riposi = new Map(); OSSA.forEach((n, i) => { const m = d.getRoot().listNodes().find((j) => j.getName() === n).getWorldMatrix(); nodi.set(n, doc.createNode(n).setMatrix(m)); riposi.set(n, m); ibm.set(new Matrix4().fromArray(m).invert().elements, i * 16); });
      const radice = doc.createNode('ossa'); for (const q of nodi.values()) radice.addChild(q); scena.addChild(radice); skin = doc.createSkin('folla').setInverseBindMatrices(doc.createAccessor().setType('MAT4').setArray(ibm).setBuffer(buf)); for (const q of nodi.values()) skin.addJoint(q);
    }
    const carte = (await Promise.all([file.replace(/_l2$/, '_l1'), ...(IMMAGINI[nome] ?? []), 'guerriero_l1'].map((q) => join(dove, q + '.glb')).map((q) => io.read(q)))).flatMap((q) => q.getRoot().listMaterials()).filter((q) => q.getBaseColorTexture()), carta = (nome) => carte.find((q) => q.getName() === nome), teloDi = (n) => n.getSkin().listJoints().map((j) => { let p = j; while (p && !OSSA.includes(p.getName())) p = p.getParentNode(); return p !== j && p?.getName() === 'pelvis'; });
    /* i punti di ogni maglia sono compressi a modo loro: la prima delle sue ossa dice come riportarli in metri */ const posa = (k) => { const m = []; k.getInverseBindMatrices().getElement(0, m); return new Matrix4().fromArray(k.listJoints()[0].getWorldMatrix()).multiply(new Matrix4().fromArray(m)).elements; };
    const maglie = []; for (const n of d.getRoot().listNodes()) if (n.getMesh()) for (const p of n.getMesh().listPrimitives()) maglie.push({ ...(await maglia(p, posa(n.getSkin()), 0, B, n.getSkin().listJoints().map(padre), carta, teloDi(n))), tinta: n.getName().startsWith('pesante') }); await figura(nome, maglie, TRIANGOLI.corpo, true);
  }
  for (const [nome, a] of Object.entries(ARMI)) {
    const f = join(dove, a.file + '.glb'); if (!existsSync(f)) continue; const d = await io.read(f), nodi = d.getRoot().listNodes().filter((n) => n.getMesh()), n = (a.nodo && nodi.find((x) => a.nodo.test(x.getName()))) ?? nodi[0], maglie = [], per = (m, k) => { const r = []; for (let c = 0; c < 4; c++) for (let i = 0; i < 4; i++) r.push([0, 1, 2, 3].reduce((s, j) => s + m[j * 4 + i] * k[c * 4 + j], 0)); return r; };
    const mano = (osso, k) => per(riposi.get(osso), per(k, n.getWorldMatrix())); for (const p of n.getMesh().listPrimitives()) maglie.push(await maglia(p, mano(a.mano, a.traverso ? [0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, FUORI, 1] : [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, -(a.scorre ?? 0), -FUORI, 1]), OSSA.indexOf(a.mano), B));
    if (a.coppia) for (const p of n.getMesh().listPrimitives()) maglie.push(await maglia(p, mano(a.coppia, [1, 0, 0, 0, 0, -1, 0, 0, 0, 0, -1, 0, 0, 0, FUORI, 1]), OSSA.indexOf(a.coppia), B)); await figura(nome, maglie, TRIANGOLI.arma);
  }
  // un foglio solo: due colonne di quadrati
  const righe = Math.ceil(fogli.length / 2), w = LATO * 2, h = LATO * righe, tela = (k) => { const t = new Uint8Array(w * h * 4); fogli.forEach((f, i) => { const x = (i % 2) * LATO, y = (i >> 1) * LATO; for (let r = 0; r < LATO; r++) t.set(f[k].subarray(r * LATO * 4, (r + 1) * LATO * 4), ((y + r) * w + x) * 4); }); return t; };
  const carta = async (k, q) => doc.createTexture(k).setMimeType('image/webp').setImage(new Uint8Array(await sharp(tela(k), { raw: { width: w, height: h, channels: 4 } }).webp({ quality: q, alphaQuality: 100, exact: true }).toBuffer()));
  const mat = doc.createMaterial('folla').setBaseColorTexture(await carta('col', 90)).setMetallicRoughnessTexture(await carta('orm', 80)).setAlphaMode('MASK').setAlphaCutoff(0.5).setDoubleSided(true).setRoughnessFactor(1).setMetallicFactor(1);
  for (const v of voci) { const uv = v.prim.getAttribute('TEXCOORD_0'), e = []; for (let i = 0; i < uv.getCount(); i++) { uv.getElement(i, e); uv.setElement(i, [(e[0] + (v.strato % 2)) / 2, (e[1] + (v.strato >> 1)) / righe]); } v.prim.setMaterial(mat); scena.addChild(doc.createNode(v.nome).setMesh(doc.createMesh(v.nome).addPrimitive(v.prim)).setSkin(skin)); }
  const b = await io.writeBinary(doc); writeFileSync(`${uscita}.${process.pid}`, b); renameSync(`${uscita}.${process.pid}`, uscita); return { KB: Math.round(b.length / 1024), voci: voci.map((v) => `${v.nome} ${v.triangoli}`), carta: [w, h] };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const p = fileURLToPath(new URL('../apps/client/public', import.meta.url)), t = Date.now(); console.log(await creaFigure(p, process.argv[2] ?? join(p, 'modelli/leggeri/personaggi/folla.glb')), (Date.now() - t) / 1000 + ' s'); }
