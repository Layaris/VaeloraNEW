// Terreno: un pezzo ogni 64 m, tre dettagli scelti per distanza, gonne ai bordi. Le altezze sono quelle di @vaelora/mappe.
import * as THREE from 'three';
import { altezzaTerreno, baseOggetto, DATI_LUMERIA, NATURA_LUMERIA, pesiSuolo, PIEDI_GUGLIE, POSE, quotaRuscello, RUSCELLO, TANE } from '@vaelora/mappe';
import { materialeTerreno } from './materiali.ts';
import { cornice, piana } from './orlo.ts';
import type { Qualita } from '../grafica/qualita.ts';

const PEZZO = 64; let GIRI = [60, 30, 12];

function pezzo(cx: number, cz: number, n: number): THREE.BufferGeometry {
  const m = n + 3, p = new Float32Array(m * m * 3), no = new Float32Array(m * m * 3), ix: number[] = []; const passo = PEZZO / n;
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
    const gi = Math.min(n, Math.max(0, i - 1)), gj = Math.min(n, Math.max(0, j - 1)), x = cx + gi * passo, z = cz + gj * passo, k = (j * m + i) * 3, gonna = i === 0 || j === 0 || i === m - 1 || j === m - 1;
    p[k] = x; p[k + 1] = altezzaTerreno(x, z) - (gonna ? 2.5 : 0); p[k + 2] = z; const e = 0.8; const a = altezzaTerreno(x + e, z) - altezzaTerreno(x - e, z), b = altezzaTerreno(x, z + e) - altezzaTerreno(x, z - e), l = Math.hypot(a, 2 * e, b); no[k] = -a / l; no[k + 1] = (2 * e) / l; no[k + 2] = -b / l;
    if (i < m - 1 && j < m - 1) { const q = j * m + i; ix.push(q, q + m, q + 1, q + 1, q + m, q + m + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(no, 3)); g.setIndex(ix); g.computeBoundingSphere(); return g;
}

export function creaTerreno(q: Qualita) {
  GIRI = q === 'bassa' ? [34, 15, 8] : q === 'media' ? [46, 22, 11] : [60, 30, 12]; const lato = DATI_LUMERIA.lato, N = q === 'bassa' ? 512 : 1024, d = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const [e, l, o, f] = pesiSuolo(((i + 0.5) / N - 0.5) * lato, ((j + 0.5) / N - 0.5) * lato), k = (j * N + i) * 4; d[k] = e * 255; d[k + 1] = l * 255; d[k + 2] = o * 255; d[k + 3] = f * 255; }
  // ai piedi di massi, tronchi e arredi: terra smossa e ombra di contatto, così nulla sembra appoggiato sopra il prato
  const segna = (x: number, z: number, r: number, buio: number, terra: number) => { const k = N / lato, R = r * 1.9 + 0.5, a = Math.max(0, Math.floor((x - R + lato / 2) * k)), b = Math.min(N - 1, Math.ceil((x + R + lato / 2) * k)), c = Math.max(0, Math.floor((z - R + lato / 2) * k)), e = Math.min(N - 1, Math.ceil((z + R + lato / 2) * k));
    for (let j = c; j <= e; j++) for (let i = a; i <= b; i++) { const t = Math.min(1, Math.max(0, (Math.hypot((i + 0.5) / k - lato / 2 - x, (j + 0.5) / k - lato / 2 - z) - r * 0.75) / (R - r * 0.75))), q = (j * N + i) * 4, f = t * t * (3 - 2 * t); d[q] *= 1 - terra * (1 - f) * (0.7 + 0.3 * Math.sin(i * 2.1 + j * 3.7)); d[q + 2] *= 1 - buio * (1 - f); } };
  for (const m of NATURA_LUMERIA.massi) if (m.s > 0.3) segna(m.x, m.z, m.s, 0.46, 0.55); for (const c of NATURA_LUMERIA.cespugli) segna(c.x, c.z, 0.62 * c.s, 0.6, 0.25); for (const t of NATURA_LUMERIA.alberi) segna(t.x, t.z, 0.8 * t.s, 0.45, 0.8); for (const p of POSE) { const b = baseOggetto(p); if (b && !/staccionata|bancarella/.test(p.m)) segna(p.x, p.z, Math.min(b[0], 1.6) * 0.9, 0.5, 0.3); }
  const pesi = new THREE.DataTexture(d, N, N); pesi.minFilter = THREE.LinearMipmapLinearFilter; pesi.magFilter = THREE.LinearFilter; pesi.generateMipmaps = true; pesi.needsUpdate = true;
  const M = 512, h = new Uint16Array(M * M); for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) h[j * M + i] = THREE.DataUtils.toHalfFloat(altezzaTerreno(((i + 0.5) / M - 0.5) * lato, ((j + 0.5) / M - 0.5) * lato));
  const altezze = new THREE.DataTexture(h, M, M, THREE.RedFormat, THREE.HalfFloatType); altezze.minFilter = altezze.magFilter = THREE.LinearFilter; altezze.needsUpdate = true;
  // seconda carta del suolo: r = ghiaia ai piedi delle rocce, g = ombra di chioma e foglie secche sotto gli alberi
  const d2 = new Uint8Array(M * M * 4), macchia = (x: number, z: number, r0: number, r1: number, ch: number, forza: number) => { const k = M / lato, a = Math.max(0, Math.floor((x - r1 + lato / 2) * k)), b = Math.min(M - 1, Math.ceil((x + r1 + lato / 2) * k)), c = Math.max(0, Math.floor((z - r1 + lato / 2) * k)), e = Math.min(M - 1, Math.ceil((z + r1 + lato / 2) * k));
    for (let j = c; j <= e; j++) for (let i = a; i <= b; i++) { const t = (Math.hypot((i + 0.5) / k - lato / 2 - x, (j + 0.5) / k - lato / 2 - z) - r0) / (r1 - r0); if (t > 1) continue; const f = t < 0 ? 1 : 1 - t * t * (3 - 2 * t), o = (j * M + i) * 4 + ch; d2[o] = 255 - (255 - d2[o]) * (1 - f * forza); } };
  for (const [x, z, r] of PIEDI_GUGLIE) macchia(x, z, r - 0.5, r + 3.2, 0, 0.75); for (const m of NATURA_LUMERIA.massi) if (m.s > 0.8) macchia(m.x, m.z, m.s * 0.8, m.s * 1.7 + 0.4, 0, 0.42); for (const t of TANE) macchia(t.x, t.z, 6, 11, 0, 0.35);
  for (const t of [...NATURA_LUMERIA.alberi, ...NATURA_LUMERIA.fondo]) macchia(t.x, t.z, 0.9 * t.s, 3.7 * t.s, 1, 0.75);
  const pesi2 = new THREE.DataTexture(d2, M, M); pesi2.minFilter = THREE.LinearMipmapLinearFilter; pesi2.magFilter = THREE.LinearFilter; pesi2.generateMipmaps = true; pesi2.needsUpdate = true;
  // pelo dell'acqua lungo il ruscello, da ovest a est: serve alla riva bagnata
  const la = new Uint16Array(256); for (let i = 0; i < 256; i++) la[i] = THREE.DataUtils.toHalfFloat(quotaRuscello(RUSCELLO.da + ((i + 0.5) / 256) * (RUSCELLO.a - RUSCELLO.da)) - 0.13); const pelo = new THREE.DataTexture(la, 256, 1, THREE.RedFormat, THREE.HalfFloatType); pelo.minFilter = pelo.magFilter = THREE.LinearFilter; pelo.needsUpdate = true;
  const mat = materialeTerreno(q, pesi, lato, pesi2, pelo), gruppo = new THREE.Group(); gruppo.name = 'terreno'; const pezzi: { x: number; z: number; g: (THREE.BufferGeometry | null)[]; m: THREE.Mesh; ora: number }[] = [];
  for (let z = -lato / 2; z < lato / 2; z += PEZZO) for (let x = -lato / 2; x < lato / 2; x += PEZZO) { const g = pezzo(x, z, GIRI[2]), m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; gruppo.add(m); pezzi.push({ x: x + PEZZO / 2, z: z + PEZZO / 2, g: [null, null, g], m, ora: 2 }); }
  const lontano = q === 'bassa' ? 70 : 105;
  // i pezzi lontani stanno in una sola geometria: a ogni cambio di vista si riscrive solo l'elenco dei triangoli, e costano un disegno in tutto
  // (con loro anche la cornice oltre il confine)
  const orlo = [...cornice(q), piana()], lontani = [...pezzi.map((p) => p.g[2]!), ...orlo], da: number[] = []; let nv = 0, tr = 0; for (const g of lontani) { da.push(nv); nv += g.attributes.position.count; tr += g.index!.count; }
  const gl = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) { const a = new Float32Array(nv * 3); lontani.forEach((g, i) => a.set(g.attributes[k].array as Float32Array, da[i] * 3)); gl.setAttribute(k, new THREE.BufferAttribute(a, 3)); }
  const ixl = new THREE.BufferAttribute(new Uint32Array(tr), 1); ixl.setUsage(THREE.DynamicDrawUsage); gl.setIndex(ixl); const ml = new THREE.Mesh(gl, mat); ml.receiveShadow = true; ml.frustumCulled = false; ml.matrixAutoUpdate = false; gruppo.add(ml); let prima = '';
  const vedi = (fr: THREE.Frustum) => { let k = 0, chiave = ''; lontani.forEach((g, i) => { chiave += (i >= pezzi.length || pezzi[i].ora === 2) && fr.intersectsSphere(g.boundingSphere!) ? 1 : 0; }); if (chiave === prima) return; prima = chiave; const a = ixl.array as Uint32Array; lontani.forEach((g, i) => { if (chiave[i] !== '1') return; const s = g.index!.array; for (let j = 0; j < s.length; j++) a[k++] = s[j] + da[i]; }); ixl.clearUpdateRanges(); ixl.addUpdateRange(0, k); ixl.needsUpdate = true; gl.setDrawRange(0, k); ml.visible = k > 0; };
  const aggiorna = (x: number, z: number, tutti = false, fr?: THREE.Frustum) => { let fatti = 0;
    for (const p of pezzi) { const d2 = Math.max(Math.abs(p.x - x), Math.abs(p.z - z)), v = d2 < 48 ? 0 : d2 < lontano ? 1 : 2; if (v !== p.ora && !p.g[v] && (tutti || !fatti++)) p.g[v] = pezzo(p.x - PEZZO / 2, p.z - PEZZO / 2, GIRI[v]); if (v !== p.ora && p.g[v]) { p.m.geometry = p.g[v]!; p.ora = v; } p.m.visible = p.ora !== 2; } if (fr) vedi(fr); };
  return { gruppo, pesi, altezze, aggiorna, libera: () => { for (const p of pezzi) p.g.forEach((g) => g?.dispose()); gl.dispose(); mat.dispose(); pesi.dispose(); pesi2.dispose(); pelo.dispose(); altezze.dispose(); } };
}
