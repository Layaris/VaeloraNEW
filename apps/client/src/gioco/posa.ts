// Il corpo che cambia mossa: la posa nuova parte da quella che si vede, qualunque sia, e la differenza si scioglie in un attimo. Dissolvere due animazioni una nell'altra non bastava:
// un colpo che ricomincia da capo, o una mossa che ne interrompe un'altra a metà del passaggio, faceva saltare testa e zampe anche di mezzo metro in un solo fotogramma.
import * as THREE from 'three';

interface Voce { o: THREE.Object3D; /** come lo vuole l'animazione */ q: THREE.Quaternion; p: THREE.Vector3; /** quanto la posa vista era lontana da quella nuova */ dq: THREE.Quaternion; dp: THREE.Vector3; muove: boolean }
const nomi = new WeakMap<object, Map<string, boolean>>(), q = new THREE.Quaternion(), UGUALE = new THREE.Quaternion();
/** ossa toccate da queste animazioni; true = anche spostate */
function animate(clip: THREE.AnimationClip[]) {
  let m = nomi.get(clip); if (!m) { m = new Map(); for (const c of clip) for (const t of c.tracks) { const { nodeName: n, propertyName: k } = THREE.PropertyBinding.parseTrackName(t.name) as { nodeName: string; propertyName: string }; if (k === 'position') m.set(n, true); else if (k === 'quaternion' && !m.has(n)) m.set(n, false); } nomi.set(clip, m); } return m;
}

export class PosaContinua {
  private voci: Voce[] = []; private t = 0; private dura = 0; private nuova = false; private sopra = false;
  constructor(clip: THREE.AnimationClip[], perNome: Map<string, THREE.Object3D>) { for (const [n, muove] of animate(clip)) { const o = perNome.get(n); if (o) this.voci.push({ o, q: new THREE.Quaternion(), p: new THREE.Vector3(), dq: new THREE.Quaternion(), dp: new THREE.Vector3(), muove }); } }
  /** prima di far partire un'altra animazione: ricorda la posa che si vede adesso e rimette quella vera */
  cambia(secondi: number) {
    if (secondi <= 0) { this.ripristina(); this.dura = 0; this.nuova = false; return; }
    if (!this.nuova) for (const v of this.voci) { v.dq.copy(v.o.quaternion); v.dp.copy(v.o.position); } // finché non si disegna, la posa vista resta la stessa
    this.ripristina(); this.nuova = true; this.dura = secondi; this.t = 0;
  }
  /** toglie quello che ha aggiunto `applica`: il mixer riscrive solo le ossa che cambiano */
  ripristina() { if (!this.sopra) return; this.sopra = false; for (const v of this.voci) { v.o.quaternion.copy(v.q); if (v.muove) v.o.position.copy(v.p); } }
  /** dopo il mixer */
  applica(dt: number) {
    if (!this.dura) return; for (const v of this.voci) { v.q.copy(v.o.quaternion); v.p.copy(v.o.position); }
    if (this.nuova) { this.nuova = false; for (const v of this.voci) { v.dq.multiply(q.copy(v.q).invert()); if (v.dq.w < 0) v.dq.set(-v.dq.x, -v.dq.y, -v.dq.z, -v.dq.w); v.dp.sub(v.p); } }
    this.t += dt; const u = Math.min(1, this.t / this.dura), k = 1 - u * u * (3 - 2 * u); if (u >= 1) { this.dura = 0; return; } this.sopra = true;
    for (const v of this.voci) { v.o.quaternion.premultiply(q.slerpQuaternions(UGUALE, v.dq, k)); if (v.muove) v.o.position.addScaledVector(v.dp, k); }
  }
}
