// La stessa mossa vista allo specchio: chi cade, incassa o morde lo fa da una parte o dall'altra secondo da dove arriva il colpo. Si calcola una volta per modello, mentre si carica: non pesa niente da scaricare.
import * as THREE from 'three';

const gemello = (n: string) => n.replace(/_([sd])(?=$|[^a-z])/, (_, l) => '_' + (l === 's' ? 'd' : 's'));
/** specchio sul piano che divide il corpo in destra e sinistra */ const giraQ = (q: THREE.Quaternion) => q.set(q.x, -q.y, -q.z, q.w);

interface Nodo { o: THREE.Object3D; padre: number; altro: number; q0: THREE.Quaternion; p0: THREE.Vector3; /** riposo nello spazio del modello */ Q0: THREE.Quaternion; P0: THREE.Vector3; q?: THREE.Interpolant; p?: THREE.Interpolant; q1: THREE.Quaternion; p1: THREE.Vector3; Q1: THREE.Quaternion; P1: THREE.Vector3; Q2: THREE.Quaternion; P2: THREE.Vector3; vq?: Float32Array; vp?: Float32Array }
const Z = () => new THREE.Vector3(), I = () => new THREE.Quaternion();

/** `scena`: il modello a riposo, ossa con nomi `_s` e `_d` */
export function rifletti(clip: THREE.AnimationClip, scena: THREE.Object3D, nome: string): THREE.AnimationClip {
  const nodi: Nodo[] = [], posto = new Map<THREE.Object3D, number>(), perNome = new Map<string, number>(); const vie = new Set(clip.tracks.map((t) => THREE.PropertyBinding.parseTrackName(t.name).nodeName));
  // solo i nodi che la mossa tocca, i loro gemelli, e chi sta sopra di loro
  const serve = new Set<THREE.Object3D>(); scena.traverse((o) => { if (!(o as THREE.Mesh).isMesh && (vie.has(o.name) || vie.has(gemello(o.name)))) for (let a: THREE.Object3D | null = o; a && !serve.has(a); a = a === scena ? null : a.parent) serve.add(a); });
  scena.traverse((o) => { if (!serve.has(o)) return; posto.set(o, nodi.length); if (!perNome.has(o.name)) perNome.set(o.name, nodi.length); nodi.push({ o, padre: o === scena ? -1 : posto.get(o.parent!) ?? -1, altro: -1, q0: o.quaternion.clone(), p0: o.position.clone(), Q0: I(), P0: Z(), q1: I(), p1: Z(), Q1: I(), P1: Z(), Q2: I(), P2: Z() }); });
  const tempi = new Set<number>(); for (const t of clip.tracks) { const { nodeName, propertyName } = THREE.PropertyBinding.parseTrackName(t.name) as { nodeName: string; propertyName: string }, n = nodi[perNome.get(nodeName) ?? -1]; if (!n) continue; if (propertyName === 'quaternion') n.q = (t as never as { createInterpolant(b?: Float32Array): THREE.Interpolant }).createInterpolant(new Float32Array(4)); else if (propertyName === 'position') n.p = (t as never as { createInterpolant(b?: Float32Array): THREE.Interpolant }).createInterpolant(new Float32Array(3)); for (const x of t.times) tempi.add(Math.round(x * 1e4) / 1e4); }
  const T = [...tempi].sort((a, b) => a - b), v = Z(), q = I();
  for (const n of nodi) { n.altro = perNome.get(gemello(n.o.name)) ?? perNome.get(n.o.name)!; const p = nodi[n.padre]; n.Q0.copy(n.q0); n.P0.copy(n.p0); if (p) { n.Q0.premultiply(p.Q0); n.P0.applyQuaternion(p.Q0).add(p.P0); } }
  for (const n of nodi) { const a = nodi[n.altro]!; if (n.q || a.q) n.vq = new Float32Array(T.length * 4); if (n.p || a.p) n.vp = new Float32Array(T.length * 3); }
  T.forEach((t, i) => {
    for (const n of nodi) { const p = nodi[n.padre]; if (n.q) n.q1.fromArray(n.q.evaluate(t) as never).normalize(); else n.q1.copy(n.q0); if (n.p) n.p1.fromArray(n.p.evaluate(t) as never); else n.p1.copy(n.p0); n.Q1.copy(n.q1); n.P1.copy(n.p1); if (p) { n.Q1.premultiply(p.Q1); n.P1.applyQuaternion(p.Q1).add(p.P1); } }
    for (const n of nodi) { const p = nodi[n.padre], a = nodi[n.altro]!;
      if (n.vq) { n.Q2.copy(giraQ(q.copy(a.Q1).multiply(n.Q2.copy(a.Q0).invert()))).multiply(n.Q0); } else { n.Q2.copy(n.q0); if (p) n.Q2.premultiply(p.Q2); } // quanto si è girato il gemello dal suo riposo, allo specchio
      if (n.vp) { v.copy(a.P1).sub(a.P0); v.x = -v.x; n.P2.copy(n.P0).add(v); } else { n.P2.copy(n.p0); if (p) n.P2.applyQuaternion(p.Q2).add(p.P2); }
      if (n.vq) { q.copy(n.Q2); if (p) q.premultiply(I2.copy(p.Q2).invert()); if (i && q.x * n.vq[i * 4 - 4]! + q.y * n.vq[i * 4 - 3]! + q.z * n.vq[i * 4 - 2]! + q.w * n.vq[i * 4 - 1]! < 0) q.set(-q.x, -q.y, -q.z, -q.w); q.toArray(n.vq, i * 4); }
      if (n.vp) { v.copy(n.P2); if (p) v.sub(p.P2).applyQuaternion(I2.copy(p.Q2).invert()); v.toArray(n.vp, i * 3); } }
  });
  const tt = new Float32Array(T), tracce: THREE.KeyframeTrack[] = []; const ferma = (a: Float32Array, l: number) => { for (let i = l; i < a.length; i++) if (Math.abs(a[i]! - a[i % l]!) > 1e-5) return false; return true; };
  for (const n of nodi) { if (n.vq) tracce.push(ferma(n.vq, 4) ? new THREE.QuaternionKeyframeTrack(n.o.name + '.quaternion', [0], [...n.vq.slice(0, 4)]) : new THREE.QuaternionKeyframeTrack(n.o.name + '.quaternion', tt as never, n.vq as never)); if (n.vp) tracce.push(ferma(n.vp, 3) ? new THREE.VectorKeyframeTrack(n.o.name + '.position', [0], [...n.vp.slice(0, 3)]) : new THREE.VectorKeyframeTrack(n.o.name + '.position', tt as never, n.vp as never)); }
  return new THREE.AnimationClip(nome, clip.duration, tracce);
}
const I2 = new THREE.Quaternion();

/** Quando, dentro la caduta, il corpo è arrivato a terra: il primo istante in cui il bacino sta quasi più in basso che può, e un attimo per posarsi. */
export function aTerraDopo(clip: THREE.AnimationClip, osso = 'bacino'): number {
  const t = clip.tracks.find((x) => x.name === osso + '.position'); if (!t || t.times.length < 4) return clip.duration * 0.35; let min = 1e9, max = -1e9; for (let i = 1; i < t.values.length; i += 3) { min = Math.min(min, t.values[i]!); max = Math.max(max, t.values[i]!); }
  for (let i = 0; i < t.times.length; i++) if (t.values[i * 3 + 1]! < min + (max - min) * 0.12) return Math.min(clip.duration * 0.6, t.times[i]! + 0.2); return clip.duration * 0.35;
}

/** Quando le gambe cedono e quando il corpo sta già crollando, in una morte che comincia in piedi: [ultimo istante col bacino ancora alto, primo istante sotto i tre quarti]. */
export function cedeDa(clip: THREE.AnimationClip, osso = 'bacino'): [number, number] {
  const t = clip.tracks.find((x) => x.name === osso + '.position'); if (!t || t.times.length < 4) return [0, 0]; const h = t.values[1]!; let da = 0, giu = 0;
  for (let i = 0; i < t.times.length; i++) { const y = t.values[i * 3 + 1]!; if (y >= h * 0.97) da = t.times[i]!; if (y < h * 0.75) { giu = t.times[i]!; break; } } return [Math.min(da, clip.duration * 0.4), giu];
}

/** Nelle morti che si fermano in ginocchio: quando il corpo, e non le ginocchia, batte a terra. */
export function tonfoDi(clip: THREE.AnimationClip, osso = 'bacino'): number {
  const t = clip.tracks.find((x) => x.name === osso + '.position'); if (!t || t.times.length < 4) return clip.duration * 0.6; const h = t.values[1]!, fine = t.values[t.values.length - 2]!; for (let i = 0; i < t.times.length; i++) if (t.values[i * 3 + 1]! < fine + (h - fine) * 0.12) return t.times[i]!; return clip.duration * 0.6;
}

/** Da che parte va giù un corpo che muore: dal bacino alla testa, a terra, visto dal personaggio (x sinistra, z davanti; lungo 0..1). Si misura una volta, mentre si carica; la mossa allo specchio va dall'altra parte. */
const cadute = new WeakMap<THREE.AnimationClip, [number, number]>();
export const cadeVerso = (clip: THREE.AnimationClip): [number, number] => cadute.get(clip) ?? [0, 0];
export function versoCaduta(clip: THREE.AnimationClip, specchio: THREE.AnimationClip, scena: THREE.Object3D) {
  const punto = (nome: string) => { const catena: THREE.Object3D[] = []; for (let o: THREE.Object3D | null | undefined = scena.getObjectByName(nome); o && o !== scena; o = o.parent) catena.unshift(o); const q = I(), p = Z(), v = Z(), g = I();
    for (const o of catena) { const fine = (via: string, n: number) => { const t = clip.tracks.find((x) => x.name === `${o.name}.${via}`); return t ? [...t.values.slice(-n)] : undefined; }, t = fine('position', 3), r = fine('quaternion', 4); p.add((t ? v.fromArray(t) : v.copy(o.position)).applyQuaternion(q)); q.multiply(r ? g.fromArray(r) : g.copy(o.quaternion)); } return p; };
  const d = punto('collo') /* non la testa: allo scheletro rotola via */.sub(punto('bacino')), l = Math.max(0.3, Math.hypot(d.x, d.y, d.z)); cadute.set(clip, [d.x / l, d.z / l]); cadute.set(specchio, [-d.x / l, d.z / l]);
}
