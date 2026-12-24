// Terreno: un pezzo ogni 64 m, tre dettagli scelti per distanza, gonne ai bordi. Le altezze sono quelle di @vaelora/mappe.
import * as THREE from 'three';
import { altezzaTerreno, baseOggetto, DATI_LUMERIA, NATURA_LUMERIA, pesiSuolo, POSE } from '@vaelora/mappe';
import { materialeTerreno } from './materiali.ts';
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
  GIRI = q === 'bassa' ? [40, 18, 10] : q === 'media' ? [46, 22, 11] : [60, 30, 12]; const lato = DATI_LUMERIA.lato, N = q === 'bassa' ? 512 : 1024, d = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const [e, l, o, f] = pesiSuolo(((i + 0.5) / N - 0.5) * lato, ((j + 0.5) / N - 0.5) * lato), k = (j * N + i) * 4; d[k] = e * 255; d[k + 1] = l * 255; d[k + 2] = o * 255; d[k + 3] = f * 255; }
  // ai piedi di massi, tronchi e arredi: terra smossa e ombra di contatto, così nulla sembra appoggiato sopra il prato
  const segna = (x: number, z: number, r: number, buio: number, terra: number) => { const k = N / lato, R = r * 1.9 + 0.5, a = Math.max(0, Math.floor((x - R + lato / 2) * k)), b = Math.min(N - 1, Math.ceil((x + R + lato / 2) * k)), c = Math.max(0, Math.floor((z - R + lato / 2) * k)), e = Math.min(N - 1, Math.ceil((z + R + lato / 2) * k));
    for (let j = c; j <= e; j++) for (let i = a; i <= b; i++) { const t = Math.min(1, Math.max(0, (Math.hypot((i + 0.5) / k - lato / 2 - x, (j + 0.5) / k - lato / 2 - z) - r * 0.75) / (R - r * 0.75))), q = (j * N + i) * 4, f = t * t * (3 - 2 * t); d[q] *= 1 - terra * (1 - f) * (0.7 + 0.3 * Math.sin(i * 2.1 + j * 3.7)); d[q + 2] *= 1 - buio * (1 - f); } };
  for (const m of NATURA_LUMERIA.massi) if (m.s > 0.3) segna(m.x, m.z, m.s, 0.62, 0.72); for (const c of NATURA_LUMERIA.cespugli) segna(c.x, c.z, 0.62 * c.s, 0.6, 0.25); for (const t of NATURA_LUMERIA.alberi) segna(t.x, t.z, 0.55 * t.s, 0.5, 0.75); for (const p of POSE) { const b = baseOggetto(p); if (b && !/staccionata|bancarella/.test(p.m)) segna(p.x, p.z, Math.min(b[0], 1.6) * 0.9, 0.5, 0.3); }
  const pesi = new THREE.DataTexture(d, N, N); pesi.minFilter = THREE.LinearMipmapLinearFilter; pesi.magFilter = THREE.LinearFilter; pesi.generateMipmaps = true; pesi.needsUpdate = true;
  const M = 512, h = new Uint16Array(M * M); for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) h[j * M + i] = THREE.DataUtils.toHalfFloat(altezzaTerreno(((i + 0.5) / M - 0.5) * lato, ((j + 0.5) / M - 0.5) * lato));
  const altezze = new THREE.DataTexture(h, M, M, THREE.RedFormat, THREE.HalfFloatType); altezze.minFilter = altezze.magFilter = THREE.LinearFilter; altezze.needsUpdate = true;
  const mat = materialeTerreno(q, pesi, lato), gruppo = new THREE.Group(); gruppo.name = 'terreno'; const pezzi: { x: number; z: number; g: (THREE.BufferGeometry | null)[]; m: THREE.Mesh; ora: number }[] = [];
  for (let z = -lato / 2; z < lato / 2; z += PEZZO) for (let x = -lato / 2; x < lato / 2; x += PEZZO) { const g = pezzo(x, z, GIRI[2]), m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; gruppo.add(m); pezzi.push({ x: x + PEZZO / 2, z: z + PEZZO / 2, g: [null, null, g], m, ora: 2 }); }
  const lontano = q === 'bassa' ? 70 : 105;
  const aggiorna = (x: number, z: number, tutti = false) => { let fatti = 0;
    for (const p of pezzi) { const d2 = Math.max(Math.abs(p.x - x), Math.abs(p.z - z)), v = d2 < 48 ? 0 : d2 < lontano ? 1 : 2; if (v === p.ora) continue; if (!p.g[v]) { if (!tutti && fatti++) continue; p.g[v] = pezzo(p.x - PEZZO / 2, p.z - PEZZO / 2, GIRI[v]); } p.m.geometry = p.g[v]!; p.ora = v; } };
  return { gruppo, pesi, altezze, aggiorna, libera: () => { for (const p of pezzi) p.g.forEach((g) => g?.dispose()); mat.dispose(); pesi.dispose(); altezze.dispose(); } };
}
