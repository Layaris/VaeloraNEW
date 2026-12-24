// Volo della camera per i video: dalla forgia alla piazza, sotto il portale, fino al ponte e alla valle. Il gioco non lo carica.
import * as THREE from 'three';
import { altezzaTerreno } from '@vaelora/mappe';

/** secondi, posizione, punto guardato: le altezze sono metri sopra il terreno */
const TAPPE: [number, [number, number, number], [number, number, number]][] = ([
  [0, [-3.2, 3.0, 4.4], [-9.4, 1.9, -1.6]],
  [3, [-0.6, 3.3, 1.2], [-4.5, 3.2, -14]],
  [6, [3.6, 3.5, -7.5], [5.4, 3.4, -23.5]],
  [9, [6.0, 3.1, -19.5], [5.2, 3.2, -44]],
  [12, [5.6, 3.0, -35], [3.4, 2.6, -62]],
  [15, [5.2, 3.0, -49], [-3, 2.6, -80]],
  [18, [1.4, 4.4, -59.5], [-13, 3.4, -112]],
] as [number, [number, number, number], [number, number, number]][]).map(([t, p, g]) => [t, [p[0], p[1] + altezzaTerreno(p[0], p[2]), p[2]], [g[0], g[1] + altezzaTerreno(g[0], g[2]), g[2]]]);
export const DURATA_VOLO = 18;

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
