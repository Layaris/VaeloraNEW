// L'arco in mano: i flettenti si piegano, la corda sono due tratti che seguono le dita, la freccia sta sulla corda e poi vola. Il modello (arco.glb) è rigido: qui prende vita.
import * as THREE from 'three';

/** la corda a riposo, dove si incocca (nodo `corda`), e i due puntali: metri, nello spazio dell'arco (asta lungo Y, dorso verso +Z) */
const COCCA = new THREE.Vector3(0, 0.06, -0.111), ALTO = new THREE.Vector3(0, 0.806, -0.119), BASSO = new THREE.Vector3(0, -0.562, -0.104);
/** sotto questa quota è impugnatura, e non si piega */
const PRESA = 0.07;
/** di quanto rientrano i puntali ad arco pieno, e di quanto si accorciano i flettenti */
const RIENTRA = 0.185, ACCORCIA = 0.065;
/** la freccia passa accanto al legno, appena sopra il pugno */
const FINESTRA = new THREE.Vector3(-0.021, 0.071, 0);
const FILO = 0.0019, FRECCIA = 0.85;
/** velocità della freccia, metri al secondo, e quanta strada fa se non c'è un bersaglio */
const SVELTA = 46, STRADA = 16;

/** spostamento di un punto dell'arco quando è teso del tutto */
export function piega(y: number, fuori: THREE.Vector3): THREE.Vector3 {
  const su = y > 0, s = Math.max(0, (Math.abs(y) - PRESA) / ((su ? ALTO.y : -BASSO.y) - PRESA)); return fuori.set(0, (su ? -1 : 1) * ACCORCIA * (su ? 1 : 0.8) * s ** 3, -RIENTRA * (su ? 1 : 0.92) * s * s);
}
const p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), p2 = new THREE.Vector3(), p3 = new THREE.Vector3(), q0 = new THREE.Quaternion(), m0 = new THREE.Matrix4(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const punta = (k: number, su: boolean, fuori: THREE.Vector3) => piega((su ? ALTO : BASSO).y, fuori).multiplyScalar(k).add(su ? ALTO : BASSO);
const LUNGA = ALTO.distanceTo(COCCA) + BASSO.distanceTo(COCCA);
/** quanto si piega l'arco (0..1,2) perché la corda, che non si allunga, passi per questo punto */
export function tensione(cocca: THREE.Vector3): number {
  let a = 0, b = 1.2; const lunga = (k: number) => punta(k, true, p2).distanceTo(cocca) + punta(k, false, p3).distanceTo(cocca); if (lunga(0) <= LUNGA) return 0; for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (lunga(m) > LUNGA) a = m; else b = m; } return (a + b) / 2;
}
/** posizioni in metri nello spazio del pezzo, senza la compressione del file; con la piega come forma alternativa */
function sciogli(g: THREE.BufferGeometry, m: THREE.Matrix4, conPiega: boolean): THREE.BufferGeometry {
  const p = g.attributes.position, n = new Float32Array(p.count * 3), d = new Float32Array(p.count * 3), o = g.clone(); for (let i = 0; i < p.count; i++) { p0.fromBufferAttribute(p, i).applyMatrix4(m).toArray(n, i * 3); piega(p0.y, p1).toArray(d, i * 3); }
  o.setAttribute('position', new THREE.BufferAttribute(n, 3)); if (conPiega) { o.morphAttributes.position = [new THREE.BufferAttribute(d, 3)]; o.morphTargetsRelative = true; } o.computeBoundingSphere(); if (o.boundingSphere) o.boundingSphere.radius += 0.25; return o;
}
export interface PezziArco { /** l'arco da solo, coi puntali come nodi */ arco: THREE.Object3D; formeArco: THREE.BufferGeometry[]; formeFreccia: THREE.BufferGeometry[]; materiale: THREE.Material }
/** Divide il file nei suoi pezzi: l'arco, la freccia (tre livelli ciascuno). La faretra il Ninja l'ha già addosso. */
export function smonta(scena: THREE.Object3D): PezziArco {
  scena.updateMatrixWorld(true); const forme = (nome: string) => { const n = scena.getObjectByName(nome)!, via = n.matrixWorld.clone().invert(), F: THREE.BufferGeometry[] = []; let mat: THREE.Material | null = null; n.traverse((o) => { const k = o as THREE.Mesh; if (!k.isMesh) return; const l = /_l([12])$/.exec(k.name); F[l ? +l[1] : 0] ??= sciogli(k.geometry, m0.multiplyMatrices(via, k.matrixWorld), nome === 'arco'); mat ??= k.material as THREE.Material; }); return { F, mat: mat! }; };
  const a = forme('arco'), f = forme('freccia'), arco = new THREE.Group(); arco.name = 'arco'; const maglia = new THREE.Mesh(a.F[0], a.mat); maglia.name = 'arco_l0'; maglia.castShadow = maglia.receiveShadow = true; maglia.updateMorphTargets(); arco.add(maglia);
  for (const [n, p] of [['base_lama', BASSO], ['punta_lama', ALTO]] as const) { const o = new THREE.Object3D(); o.name = n; o.position.copy(p); arco.add(o); } return { arco, formeArco: a.F, formeFreccia: f.F, materiale: a.mat };
}

let filo: THREE.BufferGeometry | null = null, coda: THREE.BufferGeometry | null = null, matFilo: THREE.Material | null = null, matCoda: THREE.Material | null = null;
interface Volo { o: THREE.Group; v: THREE.Vector3; resta: number; t: number; /** secondi da quando è arrivata: la scia si ritira verso il bersaglio */ fine: number }
/** quanto resta la scia dopo l'arrivo */ const RESTA = 0.2;
/** la scia: un filo bianco stretto dentro un alone verde acqua largo, pieni vicino alla freccia e spenti in fondo */
function scia(): THREE.BufferGeometry {
  const pos: number[] = [], col: number[] = [], ind: number[] = []; const L = 4.6, N = 6;
  for (const [r, c] of [[0.013, [1.5, 1.9, 1.8]], [0.052, [0.10, 0.42, 0.38]]] as const) for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI, x = Math.cos(a) * r, y = Math.sin(a) * r;
    for (const [da, qa, qb] of [[-1, 0, 1], [0, 1, 0]] as const) { const b = pos.length / 3; for (let i = 0; i <= N; i++) { const u = i / N, f = (1 - u) ** 1.6, l = 1 - 0.75 * u; for (const [s, q] of [[da, qa], [da + 1, qb]] as const) { pos.push(x * s * l, y * s * l, -u * L + 0.3); col.push(c[0] * f * q, c[1] * f * q, c[2] * f * q); } if (i < N) ind.push(b + i * 2, b + i * 2 + 1, b + i * 2 + 2, b + i * 2 + 1, b + i * 2 + 3, b + i * 2 + 2); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ind); return g;
}

/** L'arco di un personaggio: ogni fotogramma gli si dice dov'è la mano destra e se tiene la corda. */
export class Arco {
  /** 0 riposo, 1 teso del tutto */ teso = 0; private n = COCCA.clone(); private v = 0; private x = 0; private presa = 0; private tratti: THREE.Mesh[] = []; private freccia: THREE.Mesh; private maglia: THREE.Mesh; private voli: Volo[] = []; private libere: THREE.Group[] = []; private inMano = 0;
  constructor(private arco: THREE.Object3D, private pezzi: PezziArco) {
    filo ??= new THREE.CylinderGeometry(FILO, FILO, 1, 4, 1, true).translate(0, 0.5, 0); matFilo ??= new THREE.MeshStandardMaterial({ color: 0xcfc6ae, roughness: 0.7 });
    for (let i = 0; i < 2; i++) { const t = new THREE.Mesh(filo, matFilo); t.name = 'corda_arco'; t.frustumCulled = false; this.tratti.push(t); arco.add(t); }
    this.maglia = arco.getObjectByName('arco_l0') as THREE.Mesh; this.freccia = new THREE.Mesh(pezzi.formeFreccia[0], pezzi.materiale); this.freccia.name = 'freccia_arco'; this.freccia.castShadow = true; this.freccia.frustumCulled = false; this.freccia.visible = false; arco.add(this.freccia); this.disegna();
  }
  livello(n: number) { this.freccia.geometry = this.pezzi.formeFreccia[Math.max(0, n)] ?? this.pezzi.formeFreccia[0]; }
  /** via le frecce in aria e quella in mano */
  via() { for (const f of this.voli) f.o.removeFromParent(); this.voli.length = 0; this.freccia.visible = false; }
  /** mano: il pugno destro, nel mondo. tiene: le dita sono sulla corda. dardo: c'è una freccia fra le dita, anche lontano dalla corda. giu: verso della faretra, nel mondo. */
  aggiorna(dt: number, mano: THREE.Vector3, tiene: boolean, dardo: boolean, giu: THREE.Vector3) {
    this.arco.updateWorldMatrix(true, false); const m = p0.copy(mano).applyMatrix4(m0.copy(this.arco.matrixWorld).invert()); let lontano = m.distanceTo(this.n);
    if (tiene) { this.presa += (1 - this.presa) * (1 - Math.exp(-(lontano < 0.16 ? 60 : 9) * dt)); if (this.presa > 0.985 || lontano < 0.02) this.presa = 1; p1.copy(m); p1.x = THREE.MathUtils.clamp(p1.x, -0.12, 0.12); p1.z = Math.min(p1.z, COCCA.z); this.n.lerpVectors(COCCA, p1, this.presa); this.x = this.n.z - COCCA.z; this.v = 0; }
    else {      // lasciata: la corda batte oltre il riposo, trema e si ferma in un decimo di secondo
      this.presa = 0; const passi = Math.max(1, Math.ceil(dt * 960)), h = dt / passi, w = 2 * Math.PI * 24; for (let i = 0; i < passi; i++) { this.v += (-w * w * this.x - 2 * 0.13 * w * this.v) * h; this.x += this.v * h; if (this.x > 0.045) { this.x = 0.045; this.v *= -0.55; } } if (Math.abs(this.x) + Math.abs(this.v) / w < 4e-4) this.x = this.v = 0; this.n.copy(COCCA); this.n.z += this.x;
    }
    this.teso = tensione(this.n); if (this.maglia.morphTargetInfluences) this.maglia.morphTargetInfluences[0] = this.teso; this.disegna();
    // la freccia: con la cocca fra le dita; sulla corda guarda oltre il pugno sinistro, appena sfilata dalla faretra guarda ancora in giù e poi si volta
    this.inMano = dardo || tiene ? Math.min(1, this.inMano + dt * 24) : 0; this.freccia.visible = this.inMano > 0; if (this.inMano > 0) { const c = tiene && this.presa >= 1 ? p1.copy(this.n) : p1.copy(m); lontano = c.distanceTo(p2.copy(COCCA)); const w = THREE.MathUtils.smoothstep(lontano - Math.max(0, COCCA.z - c.z), 0.10, 0.42); p2.copy(FINESTRA).sub(c).normalize(); p3.copy(giu).transformDirection(m0); if (w > 0) { q0.setFromUnitVectors(p2, p3); p2.applyQuaternion(q0.slerp(new THREE.Quaternion(), 1 - w)); } this.freccia.position.copy(c); this.freccia.quaternion.setFromUnitVectors(Z, p2); this.freccia.scale.setScalar(this.inMano); }
  }
  private disegna() { for (const [i, t] of this.tratti.entries()) { const a = punta(this.teso, i === 0, p2), d = p3.copy(this.n).sub(a), l = d.length(); t.position.copy(a); t.quaternion.setFromUnitVectors(Y, d.divideScalar(l)); t.scale.set(1, l, 1); } }
  /** La freccia parte da dov'è, verso il bersaglio se c'è, e sparisce quando arriva. dove: chi la porta nel mondo (di solito la scena). */
  scocca(mondo: THREE.Object3D, meta: { x: number; y: number; z: number } | null, avanti: THREE.Vector3) {
    let o = this.libere.pop(); if (!o) { o = new THREE.Group(); const a = new THREE.Mesh(this.pezzi.formeFreccia[1] ?? this.pezzi.formeFreccia[0], this.pezzi.materiale); a.castShadow = true; coda ??= scia(); matCoda ??= new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }); const s = new THREE.Mesh(coda, matCoda); s.name = 'coda_freccia'; o.add(a, s); o.name = 'freccia_in_volo'; }
    this.arco.updateWorldMatrix(true, false); const da = o.position.copy(this.n).lerp(FINESTRA, 0.35).applyMatrix4(this.arco.matrixWorld), v = new THREE.Vector3(); let resta = STRADA; if (meta) { v.set(meta.x, meta.y, meta.z).sub(da); resta = Math.max(0.3, v.length() - FRECCIA * 0.7); v.normalize(); } else v.copy(avanti).normalize();
    o.quaternion.setFromUnitVectors(Z, v); o.scale.setScalar(1); o.children[1].scale.z = 0.01; mondo.worldToLocal(o.position); mondo.add(o); o.children[0].visible = true; this.voli.push({ o, v: v.multiplyScalar(SVELTA), resta, t: 0, fine: 0 });
  }
  /** le frecce in aria */
  vola(dt: number) {
    for (let i = this.voli.length - 1; i >= 0; i--) {
      const f = this.voli[i], l = Math.min(SVELTA * dt, Math.max(0, f.resta)); f.t += dt; f.o.position.addScaledVector(f.v, l / SVELTA); f.resta -= l; const lunga = Math.min(1, (SVELTA * f.t) / 4.3);
      if (f.resta > 1e-4) { f.o.children[1].scale.z = lunga; continue; } f.fine += dt; f.o.children[0].visible = false; const u = f.fine / RESTA; f.o.children[1].scale.set(1 - u * 0.6, 1 - u * 0.6, Math.max(0.01, lunga * (1 - u) ** 0.7));
      if (u >= 1) { f.o.removeFromParent(); f.o.children[1].scale.set(1, 1, 1); this.libere.push(f.o); this.voli.splice(i, 1); }
    }
  }
  get inVolo() { return this.voli.length; }
}
