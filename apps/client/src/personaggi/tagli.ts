// I tagli di capelli (art/sorgenti/personaggi/guerriero/tagli.py). Il primo sta nel corpo; gli altri due in un file piccolo per corpo, senza immagini.
// Qui si toglie il taglio di base, che si riconosce dal posto nell'immagine, e si cuce quello scelto nella STESSA maglia: stesso materiale, stesse ossa, nessun disegno in più. Vale anche per la testa sotto l'armatura pesante.
import * as THREE from 'three';
import { caricaModello } from '../grafica/carica.ts';

/** quanti tagli ha ogni corpo, quello di base compreso */ export const TAGLI = 3;
export interface Forbici { /** rettangoli dell'immagine con i capelli di base: x0, y0, x1, y1 */ via: number[][]; /** taglio e livello -> le sue maglie: ciocche (ritagliate) e legacci (pieni) */ forme: Map<string, THREE.SkinnedMesh[]> }
const pronti = new Map<string, Forbici>(), nome = (taglio: number, livello: number) => `taglio_${taglio}_l${livello}`;
/** i tagli di un corpo; se il file non arriva si resta con quello di base */
export async function caricaTagli(corpo: string, dove: string): Promise<void> {
  if (pronti.has(corpo)) return; try { const g = await caricaModello(`${dove}tagli_${corpo}.glb`); pronti.set(corpo, forbici(g.scene)); } catch (e) { console.warn('tagli', corpo, e); }
}
export const tagliDi = (corpo: string): Forbici | undefined => pronti.get(corpo);
export function forbici(scena: THREE.Object3D): Forbici {
  const forme = new Map<string, THREE.SkinnedMesh[]>(); scena.updateMatrixWorld(true);
  for (let t = 1; t < TAGLI; t++) for (let l = 0; l < 3; l++) { const m: THREE.SkinnedMesh[] = []; scena.getObjectByName(nome(t, l))?.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) m.push(o as THREE.SkinnedMesh); }); if (m.length) forme.set(nome(t, l), m); }
  return { via: (scena.userData.via as number[][] | undefined) ?? [], forme };
}
const ritagliata = (m: THREE.SkinnedMesh) => (m.material as THREE.MeshStandardMaterial).alphaTest > 0;
const fatte = new WeakMap<THREE.BufferGeometry, Map<string, THREE.BufferGeometry>>(), p = new THREE.Vector3(), n = new THREE.Vector3();
/** tagli sciolti che, sotto il colletto alto dell'armatura pesante, ci stanno infilati dentro */ const NEL_COLLETTO: Record<string, readonly number[]> = { guerriero: [2], guerriera: [2] };
const ORLO = 1.595; // il colletto, dietro, nei metri del corpo a riposo
/** dove nella rete cominciano i capelli aggiunti: lì tutto è capello, dalla radice alla punta */ export const DA_QUI = 'capelliDa';

/**
 * La stessa maglia con un altro taglio. Si fa una volta per taglio e per livello, poi la usano tutti.
 * @param colletto il corpo che porta la pesante: dietro la nuca le punte si fermano dentro il colletto, se no lo bucavano
 * @param aMetri dalla rete ai metri del corpo a riposo: ogni file comprime le posizioni a modo suo
 */
export function conTaglio(m: THREE.SkinnedMesh, taglio: number, livello: number, f: Forbici | undefined, aMetri: (m: THREE.SkinnedMesh, osso: number) => THREE.Matrix4, colletto?: string): THREE.BufferGeometry {
  const g = m.geometry, forma = f?.forme.get(nome(taglio, livello)), capo = m.skeleton.bones.findIndex((o) => o.name === 'head'); if (!f || !forma || capo < 0 || !g.index) return g;
  let v = fatte.get(g); if (!v) fatte.set(g, (v = new Map())); const dentro = !!colletto && !!NEL_COLLETTO[colletto]?.includes(taglio), k = `${taglio}|${livello}|${dentro}`; let r = v.get(k); if (r) return r;
  const uv = g.attributes.uv, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, N = uv.count, via = new Uint8Array(N); let testa = false;
  for (let i = 0; i < N; i++) { const x = uv.getX(i), y = uv.getY(i); if (f.via.some((q) => x >= q[0] && x <= q[2] && y >= q[1] && y <= q[3])) via[i] = 1; if (!testa) for (let c = 0; c < 4; c++) if (si.getComponent(i, c) === capo && sw.getComponent(i, c) > 0.5) testa = true; }
  // chi non ha la testa (faretra, foderi, pugnali) resta com'è
  const nuove = testa ? forma.filter((q) => ritagliata(q) === ritagliata(m)) : [], I = g.index, tieni: number[] = []; if (!testa) { v.set(k, g); return g; }
  for (let i = 0; i < I.count; i += 3) { const a = I.getX(i), b = I.getX(i + 1), c = I.getX(i + 2); if (!(via[a] && via[b] && via[c])) tieni.push(a, b, c); }
  const nuovo = new Int32Array(N).fill(-1); let quanti = 0; for (const i of tieni) if (nuovo[i] < 0) nuovo[i] = quanti++; const mia = quanti; for (const q of nuove) quanti += q.geometry.attributes.position.count;
  r = new THREE.BufferGeometry(); r.userData = { ...g.userData, [DA_QUI]: mia, puntiInteri: g.attributes.position.count }; r.boundingSphere = g.boundingSphere; r.boundingBox = g.boundingBox; const indice = new Uint32Array(tieni.length + nuove.reduce((s, q) => s + q.geometry.index!.count, 0)); tieni.forEach((i, j) => (indice[j] = nuovo[i]));
  const giu = aMetri(m, capo).invert(), passi = nuove.map((q) => { const M = giu.clone().multiply(aMetri(q, q.skeleton.bones.findIndex((o) => o.name === 'head'))); return { q, M, L: new THREE.Matrix3().getNormalMatrix(M), ossa: q.skeleton.bones.map((o) => { const i = m.skeleton.bones.findIndex((b) => b.name === o.name); return i < 0 ? capo : i; }) }; });
  for (const nomeA of Object.keys(g.attributes)) {
    if (nomeA === 'aZona') continue; const a = g.attributes[nomeA], posti = nomeA === 'position', o = posti ? new THREE.BufferAttribute(new Float32Array(quanti * 3), 3) /* compresse non bastano: uno spillone più alto della testa di base finirebbe fuori scala */ : new THREE.BufferAttribute(new ((a.array as Float32Array).constructor as Float32ArrayConstructor)(quanti * a.itemSize), a.itemSize, a.normalized); for (let i = 0; i < N; i++) if (nuovo[i] >= 0) for (let c = 0; c < a.itemSize; c++) o.setComponent(nuovo[i], c, a.getComponent(i, c));
    let da = mia; for (const { q, M, L, ossa } of passi) { const b = q.geometry.attributes[nomeA], t = q.geometry.attributes.position.count; if (b) for (let i = 0; i < t; i++) {
      if (posti) { p.fromBufferAttribute(b, i).applyMatrix4(M); o.setXYZ(da + i, p.x, p.y, p.z); } else if (nomeA === 'normal') { n.fromBufferAttribute(b, i).applyMatrix3(L).normalize(); o.setXYZ(da + i, n.x, n.y, n.z); }
      else for (let c = 0; c < a.itemSize; c++) { const x = b.getComponent(i, c); o.setComponent(da + i, c, nomeA === 'skinIndex' ? ossa[x] : x); } } da += t; }
    r.setAttribute(nomeA, o);
  }
  let da = mia, j = tieni.length; for (const q of nuove) { const J = q.geometry.index!, A = aMetri(q, q.skeleton.bones.findIndex((o) => o.name === 'head')), P = q.geometry.attributes.position, sotto = (i: number) => { p.fromBufferAttribute(P, i).applyMatrix4(A); return p.y < ORLO && p.z < 0.07; };
    for (let i = 0; i < J.count; i += 3) { const a = J.getX(i), b = J.getX(i + 1), c = J.getX(i + 2); if (dentro && (sotto(a) || sotto(b) || sotto(c))) continue; indice[j++] = a + da; indice[j++] = b + da; indice[j++] = c + da; } da += q.geometry.attributes.position.count; }
  r.setIndex(new THREE.BufferAttribute(quanti < 65535 ? new Uint16Array(indice.subarray(0, j)) : indice.slice(0, j), 1)); v.set(k, r); return r;
}
