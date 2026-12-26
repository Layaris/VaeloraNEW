// Le ginocchiere: una piastra rigida sta sul ginocchio, non sullo stinco. L'osso `ginocchio_*` (art/sorgenti/personaggi/ginocchi.mjs) è figlio dello stinco: qui gira indietro di metà della piega, così guarda sempre dove guarda il ginocchio,
// e rientra quanto rientra la stoffa sotto quando la gamba si piega. Chi non ha la ginocchiera non ha l'osso, e non costa niente.
import * as THREE from 'three';

/** quanto rientra la piastra: metri moltiplicati per 1 - cos(mezza piega). Misurato con misura-ginocchi.mjs; quella dell'armatura pesante parte già più vicina alla stoffa */ const RIENTRO = 0.115, RIENTRO_PESANTE = 0.085;
/** da dritta la piastra poggia sul cuoio dello stinco; appena il ginocchio si piega quel cuoio resta giù e lei si accosta ai calzoni: metri, tutti a mezza piega di 13 gradi, e meno quando la piega è forte e a tenerla vicina basta il rientro */ const ACCOSTA = 0.032;
interface Ginocchio { stinco: THREE.Bone; piastra: THREE.Bone; riposo: THREE.Quaternion; davanti: THREE.Vector3 }
const q = new THREE.Quaternion(), fermo = new THREE.Quaternion();

export class Ginocchia {
  private due: Ginocchio[] = []; /** porta l'armatura pesante */ pesante = false;
  /** con le ossa a riposo e il corpo che guarda +Z */
  constructor(ossa: Map<string, THREE.Bone>) {
    for (const l of ['l', 'r']) { const stinco = ossa.get('calf_' + l), piastra = ossa.get('ginocchio_' + l); if (!stinco || !piastra) continue; this.due.push({ stinco, piastra, riposo: stinco.quaternion.clone().invert(), davanti: new THREE.Vector3(0, 0, 1).applyQuaternion(stinco.getWorldQuaternion(new THREE.Quaternion()).invert()) }); }
  }
  /** dopo l'ultimo ritocco alle gambe */
  aggiorna() {
    for (const g of this.due) {
      q.copy(g.riposo).multiply(g.stinco.quaternion); if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const mezza = Math.acos(Math.min(1, q.w)); q.invert();
      g.piastra.quaternion.slerpQuaternions(fermo, q, 0.5); g.piastra.position.copy(g.davanti).applyQuaternion(g.piastra.quaternion).multiplyScalar(this.pesante ? -RIENTRO_PESANTE * (1 - Math.cos(mezza)) : -RIENTRO * (1 - Math.cos(mezza)) - ACCOSTA * Math.min(1, mezza / 0.22) * (1 - 0.6 * Math.min(1, Math.max(0, (mezza - 0.6) / 0.4)))); g.piastra.updateMatrixWorld(true);
    }
  }
}
