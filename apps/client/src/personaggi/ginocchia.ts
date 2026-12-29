// Le ginocchiere: una piastra rigida sta sul ginocchio, non sullo stinco. L'osso `ginocchio_*` (art/sorgenti/personaggi/ginocchi.mjs) è figlio dello stinco: qui gira indietro con la piega, così guarda sempre dove guarda il ginocchio,
// rientra quanto rientra la stoffa sotto e si schiaccia sulla rotula: una cupola alta nove centimetri, su un ginocchio tondo e piegato, di lato resterebbe per aria in punta e in coda. Chi non ha la ginocchiera non ha l'osso, e non costa niente.
import * as THREE from 'three';

/** Per ogni piega (gradi): quanta parte della piega la piastra torna indietro, quanto si sposta verso il ginocchio e in alto (metri), quanto resta profonda e alta. Trovati cercando il minor vuoto di lato fra piastra e calzoni sui modelli veri; li tiene fermi ginocchia.test.ts */
type Riga = [gradi: number, gira: number, dentro: number, su: number, fonda: number, alta: number];
interface Posa { /** punto più sporgente della piastra a riposo, davanti al ginocchio: si schiaccia da lì (metri) */ cima: number; righe: Riga[] }
const POSE: Record<'uomo' | 'donna' | 'uomoPesante' | 'donnaPesante', Posa> = {
  uomo: { cima: 0.191, righe: [[0, 0.5, 0.066, -0.008, 0.5, 0.92], [12, 0.58, 0.072, 0.002, 0.45, 0.9], [25, 0.6, 0.074, 0.024, 0.44, 0.9], [45, 0.6, 0.079, 0.028, 0.46, 0.9], [60, 0.56, 0.09, 0.02, 0.44, 0.9], [75, 0.55, 0.096, 0.01, 0.48, 0.9], [90, 0.55, 0.105, 0.008, 0.45, 0.9], [105, 0.53, 0.113, 0, 0.45, 0.9], [120, 0.53, 0.122, -0.006, 0.45, 0.92], [135, 0.55, 0.135, -0.002, 0.45, 0.92]] },
  donna: { cima: 0.164, righe: [[0, 0.4, 0.055, 0.004, 0.6, 0.92], [15, 0.4, 0.059, 0.004, 0.5, 0.9], [25, 0.42, 0.055, 0.006, 0.55, 0.9], [32, 0.45, 0.06, 0.004, 0.5, 0.88], [45, 0.37, 0.062, 0.008, 0.45, 0.86], [60, 0.4, 0.069, 0.008, 0.45, 0.85], [75, 0.44, 0.077, 0.008, 0.45, 0.85], [90, 0.49, 0.084, 0.008, 0.45, 0.85], [105, 0.51, 0.094, 0.008, 0.45, 0.85], [120, 0.48, 0.109, 0.003, 0.45, 0.85], [135, 0.49, 0.121, 0.002, 0.45, 0.85]] },
  uomoPesante: { cima: 0.146, righe: [[0, 0.4, 0, 0.002, 1, 0.94], [15, 0.42, 0.01, 0.004, 0.92, 0.92], [25, 0.42, 0.012, -0.004, 0.95, 0.92], [45, 0.65, 0.014, 0.02, 1, 0.9], [60, 0.65, 0.025, 0.016, 1, 0.9], [75, 0.65, 0.033, 0.016, 1, 0.9], [90, 0.65, 0.041, 0.016, 1, 0.9], [105, 0.65, 0.057, 0.016, 1, 0.9], [120, 0.65, 0.069, 0.016, 1, 0.9], [135, 0.65, 0.077, 0.016, 1, 0.9]] },
  donnaPesante: { cima: 0.127, righe: [[0, 0.4, 0, -0.006, 1, 0.94], [25, 0.5, 0.013, -0.006, 1, 0.9], [34, 0.58, 0.02, 0, 0.95, 0.9], [45, 0.7, 0.017, 0.008, 1, 0.9], [60, 0.7, 0.022, 0.006, 1, 0.9], [75, 0.7, 0.029, 0, 1, 0.9], [90, 0.7, 0.036, 0, 1, 0.95], [105, 0.7, 0.045, 0, 1, 1], [120, 0.7, 0.057, 0, 1, 1], [135, 0.65, 0.068, 0, 1, 1]] },
};
interface Ginocchio { stinco: THREE.Bone; piastra: THREE.Bone; riposo: THREE.Quaternion; davanti: THREE.Vector3; alto: THREE.Vector3 }
const q = new THREE.Quaternion(), fermo = new THREE.Quaternion(), R: number[] = [0, 0, 0, 0, 0];

export class Ginocchia {
  private due: Ginocchio[] = []; /** porta l'armatura pesante */ pesante = false;
  /** con le ossa a riposo e il corpo che guarda +Z */
  constructor(ossa: Map<string, THREE.Bone>, private donna = false) {
    for (const l of ['l', 'r']) { const stinco = ossa.get('calf_' + l), piastra = ossa.get('ginocchio_' + l); if (!stinco || !piastra) continue; const via = stinco.getWorldQuaternion(new THREE.Quaternion()).invert(); this.due.push({ stinco, piastra, riposo: stinco.quaternion.clone().invert(), davanti: new THREE.Vector3(0, 0, 1).applyQuaternion(via), alto: new THREE.Vector3(0, 1, 0).applyQuaternion(via) }); }
  }
  /** dopo l'ultimo ritocco alle gambe */
  aggiorna() {
    if (!this.due.length) return; const { cima, righe } = POSE[this.donna ? (this.pesante ? 'donnaPesante' : 'donna') : this.pesante ? 'uomoPesante' : 'uomo'];
    for (const g of this.due) {
      q.copy(g.riposo).multiply(g.stinco.quaternion); if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const piega = Math.min(135, 2 * Math.acos(Math.min(1, q.w)) * THREE.MathUtils.RAD2DEG); q.invert();
      let i = 1; while (i < righe.length - 1 && righe[i][0] < piega) i++; const a = righe[i - 1], b = righe[i], t = (piega - a[0]) / (b[0] - a[0]); for (let k = 0; k < 5; k++) R[k] = a[k + 1] + (b[k + 1] - a[k + 1]) * t; const [gira, dentro, su, fonda, alta] = R;
      // le ossa dello stinco hanno y e z lungo la gamba e davanti (a meno di due gradi): la scala schiaccia proprio lì
      g.piastra.quaternion.slerpQuaternions(fermo, q, gira); g.piastra.scale.set(1, alta, fonda); g.piastra.position.copy(g.davanti).multiplyScalar(cima * (1 - fonda) - dentro).addScaledVector(g.alto, su).applyQuaternion(g.piastra.quaternion); g.piastra.updateMatrixWorld(true);
    }
  }
}
