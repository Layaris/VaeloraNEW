// Volo della camera sul Borgo per i video: portale, piazza, albero, forgia, banco, e chiude sul pinnacolo. Il gioco non lo carica.
import * as THREE from 'three';

/** secondi, posizione, punto guardato */
const TAPPE: [number, [number, number, number], [number, number, number]][] = [
  [0, [6.4, 1.9, -9.5], [5.4, 4.6, -23.5]],
  [2.6, [5.2, 4.4, 0.5], [3.4, 2.6, -18]],
  [4.8, [1.2, 5.6, 4.5], [-5.5, 3.2, -18]],
  [6.8, [-1.4, 3.7, 5.6], [-9.2, 2.3, -3.6]],
  [9, [-3.4, 1.95, 4.4], [-9.6, 1.45, 0.4]],
  [11.1, [0.4, 2.8, 8.2], [7.6, 1.8, -1.5]],
  [12.3, [3.2, 4.2, 10.2], [8, 3, -8]],
  [15, [3.4, 9.5, 12.5], [3.5, 17, -60]],
];
export const DURATA_VOLO = 15;

/** Tangente di Hermite su tempi non uniformi: niente strappi alle tappe; agli estremi si parte e si arriva fermi. */
function lungo(k: 1 | 2, t: number, u: THREE.Vector3) {
  const n = TAPPE.length; let i = 0; while (i < n - 2 && t > TAPPE[i + 1][0]) i++;
  const p = (j: number, a: number) => TAPPE[j][k][a], T = (j: number) => TAPPE[j][0], v = (j: number, a: number) => (j === 0 || j === n - 1 ? 0 : (p(j + 1, a) - p(j - 1, a)) / (T(j + 1) - T(j - 1)));
  const h = T(i + 1) - T(i), s = THREE.MathUtils.clamp((t - T(i)) / h, 0, 1), s2 = s * s, s3 = s2 * s;
  return u.fromArray([0, 1, 2].map((a) => (2 * s3 - 3 * s2 + 1) * p(i, a) + (s3 - 2 * s2 + s) * h * v(i, a) + (3 * s2 - 2 * s3) * p(i + 1, a) + (s3 - s2) * h * v(i + 1, a)));
}

const guarda = new THREE.Vector3();
/** Mette la camera al secondo t e restituisce il punto a terra attorno a cui tenere ombre e dettagli. */
export function volo(t: number, camera: THREE.PerspectiveCamera) {
  lungo(1, t, camera.position); camera.lookAt(lungo(2, t, guarda)); camera.updateMatrixWorld(true);
  return { x: camera.position.x, y: 0, z: camera.position.z };
}
