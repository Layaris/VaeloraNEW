// Le fattezze che si scelgono quando nasce un personaggio: volto, taglio e colore dei capelli, carnagione. Un corpo solo per classe: il volto è un campo di piccoli spostamenti sulla stessa rete,
// i colori sono numeri nello shader. Così cinque volti pesano come uno, e valgono su ogni corpo e a ogni livello di dettaglio.
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { Fattezze } from '@vaelora/protocol';
import { conTaglio, DA_QUI, TAGLI, tagliDi } from './tagli.ts';
import type { ModelloPersonaggio } from './index.ts';

/** Uno spostamento: dove (lato, altezza, davanti: metri sul Guerriero; il lato vale per tutti e due), quanto è largo, dove va. `scala` allarga o stringe attorno al punto (occhi). */
interface Mira { c: [number, number, number]; r: [number, number, number]; d?: [number, number, number]; scala?: [number, number] }
const OCCHI: [number, number, number] = [0.034, 1.745, 0.13], M = (c: Mira['c'], r: number | Mira['r'], d: Mira['d']): Mira => ({ c, r: typeof r === 'number' ? [r, r, r] : r, d });
/** millimetri scritti in metri: mascella, mento, zigomi, guance, naso (punta, dorso, ali), sopracciglia, labbra, occhi */
const mascella = (k: number) => [M([0.068, 1.658, 0.05], [0.030, 0.030, 0.055], [k, 0, 0]), M([0.045, 1.632, 0.085], [0.024, 0.020, 0.04], [k * 0.75, 0, 0])], mento = (giu: number, avanti: number) => [M([0, 1.618, 0.115], [0.036, 0.021, 0.05], [0, -giu, avanti])], zigomi = (k: number) => [M([0.062, 1.716, 0.09], [0.020, 0.015, 0.045], [k * 0.7, k * 0.15, k * 0.7])], guance = (k: number) => [M([0.05, 1.678, 0.10], [0.020, 0.020, 0.045], [k * 0.7, 0, k * 0.6])],
  naso = (punta: [number, number], dorso: number, ali: number) => [M([0, 1.703, 0.165], [0.016, 0.014, 0.03], [0, punta[0], punta[1]]), M([0, 1.727, 0.152], [0.011, 0.013, 0.03], [0, 0, dorso]), M([0.015, 1.699, 0.145], [0.010, 0.010, 0.022], [ali, 0, 0])], ciglia = (su: number, avanti: number) => [M([0.036, 1.766, 0.14], [0.030, 0.011, 0.04], [0, su, avanti])], labbra = (k: number) => [M([0, 1.6735, 0.15], [0.022, 0.006, 0.03], [0, k * 0.6, k]), M([0, 1.659, 0.147], [0.018, 0.006, 0.03], [0, -k * 0.7, k])], occhi = (x: number, y: number): Mira[] => [{ c: OCCHI, r: [0.024, 0.015, 0.06], scala: [x, y] }];
export const VOLTI: readonly { id: string; mire: Mira[] }[] = [
  { id: 'fiero', mire: [] },
  { id: 'robusto', mire: [...mascella(0.0155), ...mento(0.001, 0.005), ...zigomi(0.002), ...guance(0.004), ...naso([-0.001, 0], 0, 0.0055), ...ciglia(-0.0035, 0.005), ...occhi(0.94, 0.84)] },
  { id: 'affilato', mire: [...mascella(-0.010), ...mento(0.0095, 0.003), ...zigomi(0.0025), ...guance(-0.005), ...naso([-0.0055, 0.003], 0.002, -0.0035), ...ciglia(0.002, 0)] },
  { id: 'giovane', mire: [...mascella(-0.006), ...mento(-0.009, -0.004), ...zigomi(-0.002), ...guance(0.0055), ...naso([0.0055, -0.006], -0.005, -0.002), ...ciglia(0.0055, -0.003), ...labbra(0.0028), ...occhi(1.18, 1.3)] },
  { id: 'aquilino', mire: [...mascella(0.003), ...mento(0.006, 0.009), ...zigomi(0.005), ...guance(-0.004), ...naso([-0.006, 0.003], 0.0105, -0.001), ...ciglia(-0.0055, 0.004), ...labbra(-0.0018), ...occhi(1.06, 0.74)] },
];
/** scuro e chiaro di ogni colore di capelli; il primo è quello dipinto */
export const TINTE_CAPELLI = [null, '#2b1912', '#5a3520', '#a9834e', '#74301c', '#b4b8bd'] as const;
/** carnagioni: quanto si moltiplica quella dipinta */
export const CARNAGIONI: readonly (readonly [number, number, number] | null)[] = [null, [1.12, 1.16, 1.2], [0.74, 0.66, 0.6], [0.44, 0.36, 0.32]];
const buono = (n: number | undefined, quanti: number) => (Number.isInteger(n) && n! >= 0 && n! < quanti ? n! : 0);
/** quello che arriva dalla rete può essere vecchio o sbagliato: fuori misura vale il primo */
export const fattezzeBuone = (f?: Fattezze): Required<Fattezze> => ({ volto: buono(f?.volto, VOLTI.length), capelli: buono(f?.capelli, TAGLI), tinta: buono(f?.tinta, TINTE_CAPELLI.length), pelle: buono(f?.pelle, CARNAGIONI.length) });

/** sui corpi di donna gli stessi spostamenti, più leggeri */ const LEI = 0.62;
const TESTA = /^(head|capo_|capelli_)/, ALTEZZA_TESTA = 1.701, a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Vector3(), n = new THREE.Vector3();
/** dove va un punto del viso, in metri del Guerriero */
export function sposta(p: THREE.Vector3, mire: readonly Mira[], esce = new THREE.Vector3(), forza = 1) {
  esce.copy(p); for (const m of mire) for (const lato of m.c[0] ? [1, -1] : [1]) {
    const x = p.x - m.c[0] * lato, y = p.y - m.c[1], z = p.z - m.c[2], e = (x / m.r[0]) ** 2 + (y / m.r[1]) ** 2 + (z / m.r[2]) ** 2; if (e > 9) continue; const g = Math.exp(-e) * forza;
    if (m.d) { esce.x += m.d[0] * lato * g; esce.y += m.d[1] * g; esce.z += m.d[2] * g; } if (m.scala) { esce.x += x * (m.scala[0] - 1) * g; esce.y += y * (m.scala[1] - 1) * g; } }
  return esce;
}
/** dalla rete (compressa, con una scala sua) ai metri del Guerriero a riposo: i modelli non sono mai in posa, solo le loro copie */
function aMetri(m: THREE.SkinnedMesh, i: number) { const o = m.skeleton.bones[i]; o.updateWorldMatrix(true, false); const k = ALTEZZA_TESTA / o.matrixWorld.elements[13]; return new THREE.Matrix4().makeScale(k, k, k).multiply(o.matrixWorld).multiply(m.skeleton.boneInverses[i]).multiply(m.bindMatrix); }
const forme = new WeakMap<THREE.BufferGeometry, Map<number, THREE.BufferGeometry>>();
/** la stessa rete con un altro volto: tutto condiviso tranne posizioni e luci della testa. Si fa una volta per volto e per livello, poi la usano tutti. */
export function conVolto(m: THREE.SkinnedMesh, volto: number, g = m.geometry): THREE.BufferGeometry {
  const mire = VOLTI[volto]?.mire; if (!mire?.length) return g; let v = forme.get(g); if (!v) forme.set(g, (v = new Map())); let r = v.get(volto); if (r) return r;
  const i = m.skeleton.bones.findIndex((o) => o.name === 'head'); if (i < 0) return g; r = new THREE.BufferGeometry(); r.setIndex(g.index); for (const k of Object.keys(g.attributes)) r.setAttribute(k, g.attributes[k]); r.groups = g.groups; r.userData = g.userData; r.boundingSphere = g.boundingSphere; r.boundingBox = g.boundingBox;
  const su = aMetri(m, i), forza = m.skeleton.bones[i].matrixWorld.elements[13] < 1.65 ? LEI : 1, giu = su.clone().invert(), nm = new THREE.Matrix3().getNormalMatrix(su), nmi = nm.clone().invert();
  const p = g.attributes.position.clone(), l = g.attributes.normal.clone(), si = g.attributes.skinIndex, sw = g.attributes.skinWeight, testa = m.skeleton.bones.map((o) => TESTA.test(o.name)), h = 5e-4;
  for (let j = 0; j < p.count; j++) {
    let w = 0; for (let c = 0; c < 4; c++) if (testa[si.getComponent(j, c)]) w += sw.getComponent(j, c); if (w < 0.02) continue; a.fromBufferAttribute(p, j).applyMatrix4(su); sposta(a, mire, b, forza); if (a.distanceToSquared(b) < 1e-10) continue;
    // la luce segue la forma: la normale gira con la derivata dello spostamento
    n.fromBufferAttribute(l, j).applyMatrix3(nm).normalize(); const J = new THREE.Matrix3(), e = J.elements; for (let c = 0; c < 3; c++) { q.copy(a).setComponent(c, a.getComponent(c) + h); const s = sposta(q, mire, new THREE.Vector3(), forza).sub(b).divideScalar(h); e[c * 3] = s.x; e[c * 3 + 1] = s.y; e[c * 3 + 2] = s.z; }
    n.applyMatrix3(J.invert().transpose()).normalize().applyMatrix3(nmi).normalize(); l.setXYZ(j, n.x, n.y, n.z); b.lerpVectors(a, b, Math.min(1, w)).applyMatrix4(giu); p.setXYZ(j, b.x, b.y, b.z);
  }
  r.setAttribute('position', p); r.setAttribute('normal', l); v.set(volto, r); return r;
}

/** il Guerriero ha il volto dipinto con ombre e labbra più scure: lì il colore da solo non basta a riconoscere la pelle (con la carnagione bruna restavano chiazze chiare, con la chioma rossa un orecchio rosso) */
const dipinto = (k: THREE.Object3D): boolean => { let o: THREE.Object3D | null = k; while (o) { if (o.userData.viso === 3) return true; o = o.parent; } return false; };
/** per ogni punto: quanto è capelli, quanto può essere pelle, e se è di certo volto. Il colore dipinto decide il resto nello shader */
function segnaZone(m: THREE.SkinnedMesh, stoffe: boolean, g = m.geometry) {
  if (g.attributes.aZona) return; const daQui = stoffe ? (g.userData[DA_QUI] as number | undefined) ?? Infinity : Infinity; const i = m.skeleton.bones.findIndex((o) => o.name === 'head'), p = g.attributes.position, passi = 4, z = new Uint8Array(p.count * passi), si = g.attributes.skinIndex, sw = g.attributes.skinWeight, su = i < 0 ? new THREE.Matrix4() : aMetri(m, i);
  const nomi = m.skeleton.bones.map((o) => o.name), testa = nomi.map((o) => TESTA.test(o)), nuda = nomi.map((o) => /^(head|capo_|neck|clavicle|spine_03|upperarm|lowerarm|hand|thumb|index|middle|ring|pinky)/.test(o));
  const volto = !stoffe && dipinto(m);
  for (let j = 0; j < p.count; j++) { let t = 0, u = 0; for (let c = 0; c < 4; c++) { const o = si.getComponent(j, c), w = sw.getComponent(j, c); if (testa[o]) t += w; if (nuda[o]) u += w; }
    if (t > 0.02 && !stoffe) { a.fromBufferAttribute(p, j).applyMatrix4(su); t *= Math.max(THREE.MathUtils.smoothstep(a.y, 1.775, 1.795), (1 - THREE.MathUtils.smoothstep(a.z, 0.055, 0.085)) * THREE.MathUtils.smoothstep(a.y, 1.70, 1.74)); } // sul viso restano com'è: occhi, ciglia, sopracciglia
    if (volto) { a.fromBufferAttribute(p, j).applyMatrix4(su); const ax = Math.abs(a.x); z[j * passi + 2] = 255 * THREE.MathUtils.smoothstep(a.y, 1.53, 1.56) * (1 - THREE.MathUtils.smoothstep(a.y, 1.785, 1.80)) * Math.max(THREE.MathUtils.smoothstep(a.z, .03, .05), THREE.MathUtils.smoothstep(ax, .060, .066) * THREE.MathUtils.smoothstep(a.z, .005, .015)); }
    if (j >= daQui) t = 1; // i capelli lunghi sulla schiena seguono la schiena, ma sono capelli
    z[j * passi] = Math.min(1, t) * 255; z[j * passi + 1] = stoffe ? 0 : Math.min(1, u) * 255; }
  g.setAttribute('aZona', new THREE.BufferAttribute(z, passi, true));
}
const vestiti = new Map<string, THREE.MeshStandardMaterial>();
/** lo stesso programma per tutti i colori: cambiano solo i numeri */
function conColori(m: THREE.MeshStandardMaterial, tinta: number, pelle: number): THREE.MeshStandardMaterial {
  const k = `${m.uuid}|${tinta}|${pelle}`; let r = vestiti.get(k); if (r) return r; r = m.clone(); r.name = m.name; const prima = m.onBeforeCompile, chiave = m.customProgramCacheKey(), c = new THREE.Color(TINTE_CAPELLI[tinta] ?? '#000'), p = CARNAGIONI[pelle] ?? [1, 1, 1], stoffe = m.alphaTest > 0;
  const u = { fCapelli: { value: new THREE.Vector4(c.r, c.g, c.b, TINTE_CAPELLI[tinta] ? 1 : 0) }, fPelle: { value: new THREE.Vector3(...p) } };
  r.onBeforeCompile = (s, x) => { prima.call(m, s, x); Object.assign(s.uniforms, u);
    s.vertexShader = 'attribute vec4 aZona; varying vec3 vZona;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvZona = aZona.xyz;');
    s.fragmentShader = '#define COLORI_SCELTI\nuniform vec4 fCapelli; uniform vec3 fPelle; varying vec3 vZona; vec3 tonoScelto = vec3(1.);\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
{ vec3 q = diffuseColor.rgb; float l = dot(q, vec3(.2126, .7152, .0722)), tq = q.r / max(q.g, 1e-4), carne = vZona.z * smoothstep(1.20, 1.38, tq) * smoothstep(.008, .022, l), h = (1. - carne) * vZona.x * fCapelli.a${stoffe ? '' : ' * smoothstep(.09, .045, l)'};
  diffuseColor.rgb = mix(q, fCapelli.rgb * clamp(pow(l / .03, .6), .3, 1.5), h * smoothstep(3.6, 2.6, q.r / max(q.g, 1e-4)));
  ${stoffe ? '' : 'float rg = q.r / max(q.g, 1e-4), gb = q.g / max(q.b, 1e-4), pel = vZona.y * smoothstep(1.25, 1.5, rg) * smoothstep(3.2, 2.5, rg) * smoothstep(1.02, 1.12, gb) * smoothstep(2.1, 1.8, gb) * smoothstep(.05, .10, l); pel = max(pel, carne); tonoScelto = mix(vec3(1.), fPelle, pel * (1. - h)); diffuseColor.rgb *= tonoScelto;'} }`); };
  r.customProgramCacheKey = () => chiave + 'fattezze'; vestiti.set(k, r); return r;
}
/** lo stesso viso su un'altra maglia di quel corpo (la testa ritagliata sotto l'armatura): la forma, e le zone che servono ai colori. Il materiale lo mette chi veste. */
export function comeIlViso(m: THREE.SkinnedMesh, f: Fattezze | undefined, corpo: string, livello: number, /** sotto l'armatura pesante */ pesante = false): THREE.BufferGeometry {
  const { volto, capelli, tinta, pelle } = fattezzeBuone(f); if (!volto && !capelli && !tinta && !pelle) return m.geometry; const g = capelli ? conTaglio(m, capelli, livello, tagliDi(corpo), aMetri, pesante ? corpo : undefined) : m.geometry; segnaZone(m, (m.material as THREE.MeshStandardMaterial).alphaTest > 0, g); return conVolto(m, volto, g);
}
const copie = new WeakMap<THREE.Object3D, Map<string, THREE.Object3D>>();
/** lo stesso modello con un altro viso: stesse ossa, stesse mosse, stesse immagini */
export function conFattezze(modello: ModelloPersonaggio, f?: Fattezze): ModelloPersonaggio {
  const { volto, capelli, tinta, pelle } = fattezzeBuone(f), viso = { volto, capelli, tinta, pelle }; if (!volto && !capelli && !tinta && !pelle) return modello; const chiave = `${volto}|${capelli}|${tinta}|${pelle}`;
  const copia = (l: THREE.Object3D, livello: number) => { let v = copie.get(l); if (!v) copie.set(l, (v = new Map())); const c = `${chiave}|${livello}`; let r = v.get(c); if (r) return r; const maglie: THREE.SkinnedMesh[] = [], prime: THREE.SkinnedMesh[] = []; r = clone(l); l.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) prime.push(o as THREE.SkinnedMesh); }); r.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) maglie.push(o as THREE.SkinnedMesh); });
    prime.forEach((m, i) => { const mat = m.material as THREE.MeshStandardMaterial; maglie[i].geometry = comeIlViso(m, viso, modello.id, livello); if (tinta || pelle) maglie[i].material = conColori(mat, tinta, pelle); }); v.set(c, r); return r; };
  return { ...modello, viso, get livelli() { return modello.livelli.map(copia); } };
}
