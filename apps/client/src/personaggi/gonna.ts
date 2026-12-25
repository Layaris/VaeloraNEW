// La gonna corta dei soldati (di guardia, di ronda e in battaglia): quattro lembi che accompagnano le cosce, così il ginocchio non la buca.
import * as THREE from 'three';

/** Quanto ogni lembo della gonna segue la coscia che gli sta sotto: davanti quella più avanti, dietro quella più indietro, ai lati la sua. */
const SEGUE = { gonna_f: 1.0, gonna_l: 0.92, gonna_d: 0.75, gonna_r: 0.92 } as const;
/** La stoffa della gonna accompagna le cosce: nell'affondo il lembo davanti sale col ginocchio e non viene bucato. */
export class Gonna {
  private lembi: { o: THREE.Object3D; puro: THREE.Quaternion; nome: keyof typeof SEGUE; toccato: boolean }[] = []; private gambe: { coscia: THREE.Object3D; polpaccio: THREE.Object3D; riposo: THREE.Vector3; q: THREE.Quaternion; avanti: number }[] = []; private fronte = new THREE.Vector3();
  private static v = new THREE.Vector3(); private static q = new THREE.Quaternion(); private static i = new THREE.Quaternion();
  constructor(m: THREE.SkinnedMesh) {
    const ossa = m.skeleton.bones, nato = (n: string) => m.skeleton.boneInverses[ossa.findIndex((o) => o.name === n)]?.clone().invert(), trova = (n: string) => ossa.find((o) => o.name === n), bacino = nato('pelvis'); if (!bacino) return; const dentro = bacino.clone().invert();
    this.fronte.set(0, 0, 1).transformDirection(dentro); const posto = (n: string) => new THREE.Vector3().setFromMatrixPosition(nato(n)!).applyMatrix4(dentro);
    for (const l of ['l', 'r']) { const coscia = trova(`thigh_${l}`), polpaccio = trova(`calf_${l}`); if (!coscia || !polpaccio || coscia.parent?.name !== 'pelvis') return; this.gambe.push({ coscia, polpaccio, riposo: posto(`calf_${l}`).sub(posto(`thigh_${l}`)).normalize(), q: new THREE.Quaternion(), avanti: 0 }); }
    for (const nome of Object.keys(SEGUE) as (keyof typeof SEGUE)[]) { const o = trova(nome); if (o?.parent?.name === 'pelvis') this.lembi.push({ o, puro: new THREE.Quaternion(), nome, toccato: false }); }
  }
  /** La stoffa nasce per ondeggiare appena, legata al bacino quasi fino all'orlo: qui si scioglie subito sotto la cintura, così copre la coscia anche in alto. Una volta sola per modello. */
  static sciogli(m: THREE.SkinnedMesh) {
    const g = m.geometry, si = g.getAttribute('skinIndex'), sw = g.getAttribute('skinWeight'); if (g.userData.sciolta || !si || !sw) return; g.userData.sciolta = true; const lembi = new Set(m.skeleton.bones.flatMap((o, i) => (o.name in SEGUE ? [i] : []))), bacino = m.skeleton.bones.findIndex((o) => o.name === 'pelvis');
    for (let v = 0; v < sw.count; v++) {
      let s = 0, p = -1; for (let k = 0; k < 4; k++) { const i = si.getComponent(v, k); if (sw.getComponent(v, k) <= 0) continue; if (lembi.has(i)) s += sw.getComponent(v, k); else if (i === bacino) p = k; }
      if (s < 0.01 || p < 0) continue; const b = sw.getComponent(v, p), t = s + b, n = Math.min(t, t * (1 - Math.pow(1 - Math.min(1, s / t / 0.86), 3))); for (let k = 0; k < 4; k++) if (lembi.has(si.getComponent(v, k))) sw.setComponent(v, k, (sw.getComponent(v, k) * n) / s); sw.setComponent(v, p, t - n);
    }
    sw.needsUpdate = true;
  }
  /** Prima delle mosse: la gonna torna come la vuole l'animazione. */
  rimetti() { for (const l of this.lembi) if (l.toccato) { l.o.quaternion.copy(l.puro); l.toccato = false; } }
  segui() {
    if (this.gambe.length < 2) return; const { v, q, i } = Gonna;
    for (const g of this.gambe) { v.copy(g.polpaccio.position).applyQuaternion(g.coscia.quaternion).normalize(); g.q.setFromUnitVectors(g.riposo, v); g.avanti = v.dot(this.fronte) - g.riposo.dot(this.fronte); }
    const [s, d] = this.gambe, k = THREE.MathUtils.smoothstep(d.avanti - s.avanti, -0.25, 0.25);
    for (const l of this.lembi) {
      if (l.nome === 'gonna_l') q.copy(s.q); else if (l.nome === 'gonna_r') q.copy(d.q); else q.copy(s.q).slerp(d.q, l.nome === 'gonna_f' ? k : 1 - k);
      l.puro.copy(l.o.quaternion); l.toccato = true; l.o.quaternion.premultiply(i.identity().slerp(q, SEGUE[l.nome]));
    }
  }
}
