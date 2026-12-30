// Terreno: un pezzo ogni 64 m, tre dettagli scelti per distanza, gonne ai bordi. Le altezze sono quelle di @vaelora/mappe.
// Le carte del suolo coprono solo i 512 m attorno all'eroe e scorrono con lui: il quadrato che resta indietro lascia il posto a quello che arriva davanti.
import * as THREE from 'three';
import { DATI_LUMERIA, quotaRuscello, RUSCELLO } from '@vaelora/mappe';
import { FINESTRA, PEZZO, svolgi, type Forma, type Suolo } from './calcoli.ts';
import type { Cantiere } from './cantiere.ts';
import { materialeTerreno } from './materiali.ts';
import { cornice } from './orlo.ts';
import { letto } from './letto.ts';
import type { Qualita } from '../grafica/qualita.ts';

const LATI = FINESTRA / PEZZO;
interface Pezzo { tx: number; tz: number; x: number; z: number; g: (THREE.BufferGeometry | null)[]; chiesto: boolean[]; m: THREE.Mesh | null; ora: number; da: number; sf: THREE.Sphere | null; ix: Uint16Array | null }

function geometria(f: Forma): THREE.BufferGeometry { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(f.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(f.n, 3)); if (f.w) g.setAttribute('pes', new THREE.BufferAttribute(f.w, 4, true)); g.setIndex(new THREE.BufferAttribute(f.ix, 1)); g.computeBoundingSphere(); return g; }

export function creaTerreno(q: Qualita, cantiere: Cantiere, renderer: THREE.WebGLRenderer) {
  const GIRI = q === 'bassa' ? [34, 15, 8] : q === 'media' ? [46, 22, 11] : [60, 30, 12], lato = DATI_LUMERIA.lato, N = q === 'bassa' ? 512 : 1024, M = 512, n1 = N / LATI, m1 = M / LATI;
  const carta = <T extends Uint8Array | Uint16Array>(d: T, l: number, mezza: boolean) => { const t = new THREE.DataTexture(d as unknown as Uint8Array<ArrayBuffer>, l, l, mezza ? THREE.RedFormat : THREE.RGBAFormat, mezza ? THREE.HalfFloatType : THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = mezza ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter; t.generateMipmaps = !mezza; t.needsUpdate = true; return t; };
  const d = new Uint8Array(N * N * 4), h = new Uint16Array(M * M), d2 = new Uint8Array(M * M * 4), pesi = carta(d, N, false), altezze = carta(h, M, true), pesi2 = carta(d2, M, false);
  const chi = new Int32Array(LATI * LATI).fill(-1), atteso = new Int32Array(LATI * LATI).fill(-1), chiave = (tx: number, tz: number) => (tx + 64) * 128 + tz + 64, posto = (t: number) => ((t + LATI / 2) % LATI + LATI) % LATI; let vive = false; const sente: ((i: number, j: number) => void)[] = [], dove = new THREE.Vector2();
  const piastre = { pesi: carta(new Uint8Array(n1 * n1 * 4), n1, false), altezze: carta(new Uint16Array(m1 * m1), m1, true), pesi2: carta(new Uint8Array(m1 * m1 * 4), m1, false) }; for (const p of Object.values(piastre)) { p.generateMipmaps = false; p.minFilter = THREE.LinearFilter; }
  const stendi = (tx: number, tz: number, s: Suolo) => {
    const i = posto(tx), j = posto(tz), k = j * LATI + i, c = chiave(tx, tz); if (atteso[k] !== c) return; chi[k] = c; // arrivato tardi: lì ora ci va un altro quadrato
    for (let r = 0; r < n1; r++) d.set(s.pesi.subarray(r * n1 * 4, (r + 1) * n1 * 4), ((j * n1 + r) * N + i * n1) * 4); for (let r = 0; r < m1; r++) { h.set(s.altezze.subarray(r * m1, (r + 1) * m1), (j * m1 + r) * M + i * m1); d2.set(s.pesi2.subarray(r * m1 * 4, (r + 1) * m1 * 4), ((j * m1 + r) * M + i * m1) * 4); }
    // a gioco avviato si manda alla scheda video solo il quadrato nuovo
    if (vive) for (const [n, grande, l] of [['pesi', pesi, n1], ['altezze', altezze, m1], ['pesi2', pesi2, m1]] as const) { const p = piastre[n]; (p.image.data as Uint8Array).set(s[n] as Uint8Array); renderer.copyTextureToTexture(p, grande, null, dove.set(i * l, j * l)); }
    for (const f of sente) f(i, j);
  };
  // dopo un salto la carta di un quadrato può tardare: finché non arriva ci sta una versione grossa (un punto ogni 8 m), sfumata. Senza, quel quadrato resta terra nuda con i bordi dritti
  const GR = 8, abbozza = (tx: number, tz: number) => {
    const s = svolgi({ t: 'suolo', tx, tz, N: GR, M: GR }), i = posto(tx), j = posto(tz); chi[j * LATI + i] = -1; /* sotto non c'è più la carta di prima: tornando subito indietro si credeva ancora buona e restava la versione grossa */
    const spalma = (da: ArrayLike<number>, in_: Uint8Array | Uint16Array, l: number, lato: number, canali: number) => { for (let r = 0; r < l; r++) { const v = Math.min(GR - 1, Math.max(0, ((r + 0.5) / l) * GR - 0.5)), v0 = Math.floor(v), v1 = Math.min(GR - 1, v0 + 1), fv = v - v0; for (let c = 0; c < l; c++) { const u = Math.min(GR - 1, Math.max(0, ((c + 0.5) / l) * GR - 0.5)), u0 = Math.floor(u), u1 = Math.min(GR - 1, u0 + 1), fu = u - u0, o = ((j * l + r) * lato + i * l + c) * canali; for (let k = 0; k < canali; k++) in_[o + k] = (da[(v0 * GR + u0) * canali + k] * (1 - fu) + da[(v0 * GR + u1) * canali + k] * fu) * (1 - fv) + (da[(v1 * GR + u0) * canali + k] * (1 - fu) + da[(v1 * GR + u1) * canali + k] * fu) * fv; } } };
    spalma(s.pesi, d, n1, N, 4); spalma(s.pesi2, d2, m1, M, 4); for (let r = 0; r < m1; r++) for (let c = 0; c < m1; c++) h[(j * m1 + r) * M + i * m1 + c] = s.altezze[Math.floor((r / m1) * GR) * GR + Math.floor((c / m1) * GR)]; // le altezze sono mezze virgole: non si possono mescolare
  };
  // pelo dell'acqua lungo il ruscello, da ovest a est: serve alla riva bagnata
  const la = new Uint16Array(1024); for (let i = 0; i < 1024; i++) la[i] = THREE.DataUtils.toHalfFloat(quotaRuscello(RUSCELLO.da + ((i + 0.5) / 1024) * (RUSCELLO.a - RUSCELLO.da)) - 0.13); const pelo = new THREE.DataTexture(la, 1024, 1, THREE.RedFormat, THREE.HalfFloatType); pelo.minFilter = pelo.magFilter = THREE.LinearFilter; pelo.needsUpdate = true;
  const mat = materialeTerreno(q, pesi, FINESTRA, pesi2, pelo), gruppo = new THREE.Group(); gruppo.name = 'terreno'; const pezzi: Pezzo[] = [], T = lato / PEZZO / 2, vl = (GIRI[2] + 3) ** 2, tl = (GIRI[2] + 2) ** 2 * 6;
  for (let tz = -T; tz < T; tz++) for (let tx = -T; tx < T; tx++) pezzi.push({ tx, tz, x: (tx + 0.5) * PEZZO, z: (tz + 0.5) * PEZZO, g: [null, null, null], chiesto: [false, false, false], m: null, ora: 2, da: pezzi.length * vl, sf: null, ix: null });
  const lontano = q === 'bassa' ? 70 : 105;
  // i pezzi lontani stanno in una sola geometria: a ogni cambio di vista si riscrive solo l'elenco dei triangoli, e costano un disegno in tutto (con loro anche la cornice oltre il confine e il letto del ruscello)
  const orlo = [...cornice(q), ...letto(q)], daO: number[] = []; let nv = pezzi.length * vl, tr = pezzi.length * tl; for (const g of orlo) { daO.push(nv); nv += g.attributes.position.count; tr += g.index!.count; }
  const gl = new THREE.BufferGeometry(), aP = new THREE.BufferAttribute(new Float32Array(nv * 3), 3), aN = new THREE.BufferAttribute(new Float32Array(nv * 3), 3), aW = new THREE.BufferAttribute(new Uint8Array(nv * 4), 4, true); orlo.forEach((g, i) => { aP.array.set(g.attributes.position.array, daO[i] * 3); aN.array.set(g.attributes.normal.array, daO[i] * 3); for (let k = daO[i]; k < daO[i] + g.attributes.position.count; k++) aW.setXYZW(k, 0.8, 0, 0.35, 0.1); });
  gl.setAttribute('position', aP); gl.setAttribute('normal', aN); gl.setAttribute('pes', aW); const ixl = new THREE.BufferAttribute(new Uint32Array(tr), 1); ixl.setUsage(THREE.DynamicDrawUsage); gl.setIndex(ixl); const ml = new THREE.Mesh(gl, mat); ml.receiveShadow = true; ml.frustumCulled = false; ml.matrixAutoUpdate = false; gruppo.add(ml); let prima = '';
  const arriva = (p: Pezzo, v: number, f: Forma) => {
    if (v === 2) { aP.array.set(f.p, p.da * 3); aN.array.set(f.n, p.da * 3); aW.array.set(f.w!, p.da * 4); if (vive) { aP.addUpdateRange(p.da * 3, vl * 3); aN.addUpdateRange(p.da * 3, vl * 3); aW.addUpdateRange(p.da * 4, vl * 4); } aP.needsUpdate = aN.needsUpdate = aW.needsUpdate = true; const g = geometria(f); p.sf = g.boundingSphere; p.ix = f.ix; prima = ''; return; }
    p.g[v] = geometria(f);
  };
  const chiedi = (p: Pezzo, v: number, peso: number) => { if (p.chiesto[v]) return; p.chiesto[v] = true; cantiere.chiedi({ t: 'forma', tx: p.tx, tz: p.tz, n: GIRI[v], lontano: v > 0 }, peso, (f) => { if (p.chiesto[v]) arriva(p, v, f); }); };
  const vedi = (fr: THREE.Frustum, x: number, z: number) => { let k = 0, chiave = ''; const visti: [ArrayLike<number>, number][] = []; for (const p of pezzi) { const si = p.ora === 2 && p.sf !== null && fr.intersectsSphere(p.sf); chiave += si ? 1 : 0; if (si) visti.push([p.ix!, p.da]); } orlo.forEach((g, i) => { const si = (i < 4 || Math.hypot(g.boundingSphere!.center.x - x, g.boundingSphere!.center.z - z) < (q === 'bassa' ? 95 : 190)) && fr.intersectsSphere(g.boundingSphere!); chiave += si ? 1 : 0; if (si) visti.push([g.index!.array, daO[i]]); });
    if (chiave === prima) return; prima = chiave; const a = ixl.array as Uint32Array; for (const [s, da] of visti) for (let j = 0; j < s.length; j++) a[k++] = s[j] + da; ixl.clearUpdateRanges(); ixl.addUpdateRange(0, k); ixl.needsUpdate = true; gl.setDrawRange(0, k); ml.visible = k > 0; };
  /** Chiede quello che serve attorno a un punto. Con `subito` i quadrati sotto i piedi si fanno qui e ora (dopo un salto da un capo all'altro della mappa). */
  const servi = (x: number, z: number, subito = false) => {
    const cx = Math.round(x / PEZZO), cz = Math.round(z / PEZZO); let abbozzi = 0; for (let i = cx - LATI / 2; i < cx + LATI / 2; i++) for (let j = cz - LATI / 2; j < cz + LATI / 2; j++) { const k = posto(j) * LATI + posto(i), c = chiave(i, j); if (atteso[k] === c && !(subito && chi[k] !== c)) continue; atteso[k] = c; if (chi[k] === c) continue;
      if (subito && Math.max(Math.abs((i + 0.5) * PEZZO - x), Math.abs((j + 0.5) * PEZZO - z)) < 70) stendi(i, j, svolgi({ t: 'suolo', tx: i, tz: j, N: n1, M: m1 })); else { if (subito) { abbozza(i, j); abbozzi++; } cantiere.chiedi({ t: 'suolo', tx: i, tz: j, N: n1, M: m1 }, 0, (s) => stendi(i, j, s)); } }
    if (abbozzi) pesi.needsUpdate = altezze.needsUpdate = pesi2.needsUpdate = true;
    for (const p of pezzi) { const dd = Math.max(Math.abs(p.x - x), Math.abs(p.z - z)); chiedi(p, 2, dd < 190 ? -60 : 40); if (dd < 48 + 30) chiedi(p, 0, -40); else if (dd > 124 && p.chiesto[0]) { p.chiesto[0] = false; p.g[0]?.dispose(); p.g[0] = null; } if (dd < lontano + 34) chiedi(p, 1, -50); else if (dd > lontano + 96 && p.chiesto[1]) { p.chiesto[1] = false; p.g[1]?.dispose(); p.g[1] = null; }
      if (subito && dd < 48) for (const v of [2, 1, 0]) if (v === 2 ? !p.sf : !p.g[v]) arriva(p, v, svolgi({ t: 'forma', tx: p.tx, tz: p.tz, n: GIRI[v], lontano: v > 0 })); }
  };
  const aggiorna = (x: number, z: number, fr?: THREE.Frustum) => {
    for (const p of pezzi) { const dd = Math.max(Math.abs(p.x - x), Math.abs(p.z - z)), voglio = dd < 48 ? 0 : dd < lontano ? 1 : 2, v = voglio === 0 ? (p.g[0] ? 0 : p.g[1] ? 1 : 2) : voglio === 1 ? (p.g[1] ? 1 : p.g[0] ? 0 : 2) : 2; if (v !== 2) { if (!p.m) { p.m = new THREE.Mesh(p.g[v]!, mat); p.m.receiveShadow = true; p.m.matrixAutoUpdate = false; gruppo.add(p.m); } p.m.geometry = p.g[v]!; } p.ora = v; if (p.m) p.m.visible = v !== 2; } if (fr) vedi(fr, x, z); };
  return { gruppo, pesi, altezze, servi, aggiorna, /** da qui in poi le carte si aggiornano a pezzetti */ avvia() { for (const t of [pesi, altezze, pesi2]) renderer.initTexture(t); vive = true; }, /** chiama quando un quadrato della carta cambia (posto nella carta) */ ascolta(f: (i: number, j: number) => void) { sente.push(f); },
    libera: () => { for (const p of pezzi) p.g.forEach((g) => g?.dispose()); gl.dispose(); mat.dispose(); for (const t of [pesi, pesi2, pelo, altezze, ...Object.values(piastre)]) t.dispose(); } };
}
