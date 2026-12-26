// La gonna lunga di chi siede. In piedi ogni punto della stoffa segue in buona parte la coscia; da seduti la coscia sta in piano e l'orlo finirebbe in avanti, a campana.
// Qui la stessa forma riceve pesi suoi: sotto il ginocchio la stoffa lascia la coscia e segue il telo che scende con la gamba. Si calcola una volta sola per forma e si scambia solo mentre si sta seduti.
import * as THREE from 'three';

const seduti = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>(), M = new THREE.Matrix4();
/** i teli: chi sta davanti e di lato scende con la gamba, quelli dietro pendono da soli */ const TELO = /^(tab_|falda|rosso|str_|blu_|strac)/, FUORI = /^(tab_|falda|strac)/;
/** i lembi più vicini di così (metri) sono la stessa cucitura e si muovono insieme */ const CUCITURA = 0.012;
export function gonnaSeduta(m: THREE.SkinnedMesh): THREE.BufferGeometry {
  let s = seduti.get(m.geometry); if (s) return s; const g = m.geometry, B = m.skeleton.bones, P = g.attributes.position!, N = g.attributes.normal!, I = g.attributes.skinIndex!, W = g.attributes.skinWeight!, n = P.count;
  const pos = new Float32Array(n * 3), w = new Float32Array(n * 4), idx = new Uint16Array(n * 4), unita = 1 / new THREE.Vector3().setFromMatrixScale(m.bindMatrix).x;
  const k = B.findIndex((b) => b.name === 'calf_l'), ginocchio = k < 0 ? -1e9 : new THREE.Vector3().setFromMatrixPosition(M.copy(m.skeleton.boneInverses[k]!).invert()).y;
  // solo la stoffa: dove sta, da che parte guarda, a quali ossa è legata
  const qui: { i: number; p: THREE.Vector3; n: THREE.Vector3; o: Map<number, number>; sopra: number }[] = [], celle = new Map<string, number[]>(), cella = (v: number) => Math.floor(v / CUCITURA);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = P.getX(i); pos[i * 3 + 1] = P.getY(i); pos[i * 3 + 2] = P.getZ(i); let telo = 0, coscia = 0, sopra = 0; const o = new Map<number, number>();
    for (let c = 0; c < 4; c++) { const v = W.getComponent(i, c), b = I.getComponent(i, c), nome = B[b]?.name ?? ''; w[i * 4 + c] = v; idx[i * 4 + c] = b; if (!v) continue; o.set(b, (o.get(b) ?? 0) + v); if (FUORI.test(nome)) sopra += v; else if (nome.startsWith('rosso')) sopra -= v; if (TELO.test(nome)) telo += v; else if (nome.startsWith('thigh')) coscia += v; }
    if (telo < 0.04) continue; const p = new THREE.Vector3().fromBufferAttribute(P, i).applyMatrix4(m.bindMatrix), giu = telo < 0.12 || coscia < 0.02 ? 0 : THREE.MathUtils.smoothstep(ginocchio + 0.09 - p.y, 0, 0.16) * 0.94;
    if (giu) { let tot = 0; for (const [b, v] of o) { const x = B[b]!.name.startsWith('thigh') ? v * (1 - giu) : v; o.set(b, x); tot += x; } for (const [b, v] of o) o.set(b, v / tot); }
    const c = `${cella(p.x)},${cella(p.y)},${cella(p.z)}`, l = celle.get(c); if (l) l.push(qui.length); else celle.set(c, [qui.length]); qui.push({ i, p, n: new THREE.Vector3().fromBufferAttribute(N, i), o, sopra });
  }
  for (const q of qui) {
    const o = new Map<number, number>(), nm = new THREE.Vector3(), cx = cella(q.p.x), cy = cella(q.p.y), cz = cella(q.p.z); let sopra = 0, tot = 0;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (const j of celle.get(`${cx + a},${cy + b},${cz + c}`) ?? []) { const r = qui[j]!, f = 1 - r.p.distanceTo(q.p) / CUCITURA; if (f <= 0 || (f < 0.8 && r.n.dot(q.n) < 0.2)) continue; tot += f; sopra += r.sopra * f; nm.addScaledVector(r.n, f); for (const [e, v] of r.o) o.set(e, (o.get(e) ?? 0) + v * f); }
    const primi = [...o].sort((x, y) => y[1] - x[1]).slice(0, 4), somma = primi.reduce((x, y) => x + y[1], 0); for (let c = 0; c < 4; c++) { idx[q.i * 4 + c] = primi[c]?.[0] ?? 0; w[q.i * 4 + c] = (primi[c]?.[1] ?? 0) / somma; }
    // in piega gli strati si toccherebbero: quello di sotto rientra di un centimetro
    nm.normalize().multiplyScalar(THREE.MathUtils.clamp((sopra / tot) * 3, -1, 0) * 0.012 * unita); pos[q.i * 3]! += nm.x; pos[q.i * 3 + 1]! += nm.y; pos[q.i * 3 + 2]! += nm.z;
  }
  s = new THREE.BufferGeometry(); for (const [nome, a] of Object.entries(g.attributes)) s.setAttribute(nome, a);
  s.setAttribute('position', new THREE.BufferAttribute(pos, 3)); s.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4)); s.setAttribute('skinIndex', new THREE.BufferAttribute(idx, 4));
  s.setIndex(g.index); s.groups = g.groups; s.morphAttributes = g.morphAttributes; s.morphTargetsRelative = g.morphTargetsRelative; s.boundingBox = g.boundingBox; s.boundingSphere = g.boundingSphere; s.userData.inPiedi = g; seduti.set(g, s); return s;
}
/** mette o toglie i pesi da seduti */
export function siediGonna(maglie: Iterable<THREE.SkinnedMesh>, si: boolean) { for (const m of maglie) { const via = m.geometry.userData.inPiedi as THREE.BufferGeometry | undefined; if (si && !via) m.geometry = gonnaSeduta(m); else if (!si && via) m.geometry = via; } }
