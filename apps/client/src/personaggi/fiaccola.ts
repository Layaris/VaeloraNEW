// La fiaccola delle Tre Torri: un manico fasciato con la gabbia di ferro in cima. Si tiene alta nella sinistra; chi ha la sinistra già occupata (spadone, arco, due pugnali) la porta di traverso sulla schiena.
import * as THREE from 'three';

/** metri dal pugno alla brace, lungo il manico: da lì nasce il fuoco */ export const BRACE = 0.50;
let tipo: THREE.BufferGeometry | null = null, pelle: THREE.MeshStandardMaterial | null = null;
function forma(): THREE.BufferGeometry {
  const p: number[] = [], c: number[] = [], m: number[] = [], ix: number[] = [], k = new THREE.Color();
  /** tornito attorno al manico: [raggio, quota, colore] dal basso */
  const giro = (via: readonly (readonly [number, number, number])[], lati: number, ferro: number, x = 0, z = 0) => { const n = p.length / 3; via.forEach(([r, y, col]) => { k.set(col); for (let i = 0; i <= lati; i++) { const a = (i / lati) * Math.PI * 2, s = 1 + (ferro ? 0 : 0.07 * Math.sin(a * 3 + y * 21)); p.push(x + Math.sin(a) * r * s, y, z + Math.cos(a) * r * s); c.push(k.r, k.g, k.b); m.push(ferro); } }); for (let j = 0; j < via.length - 1; j++) for (let i = 0; i < lati; i++) { const a = n + j * (lati + 1) + i, b = a + lati + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } };
  const L = 0x5b3b22, L2 = 0x6e4a2c, F = 0x8a6f4d, F2 = 0x4c3a28, N = 0x2c2a2b, B = 0xff7a1c;
  giro([[0, -0.20, L], [0.017, -0.195, L], [0.020, -0.15, L2], [0.018, -0.08, L]], 8, 0);
  giro([[0.0205, -0.085, F2], [0.0225, -0.05, F], [0.0205, -0.02, F2], [0.0225, 0.01, F], [0.0205, 0.04, F2], [0.0225, 0.07, F], [0.0195, 0.09, F2]], 8, 0); // la fascia dove si stringe
  giro([[0.018, 0.085, L], [0.021, 0.20, L2], [0.024, 0.34, L]], 8, 0); giro([[0.024, 0.325, N], [0.032, 0.33, N], [0.032, 0.355, N], [0.024, 0.36, N]], 10, 1);
  giro([[0.026, 0.345, F2], [0.046, 0.38, F2], [0.054, 0.44, 0x2a1a10], [0.050, 0.50, 0x3a1a0a], [0.032, 0.545, B], [0, 0.56, B]], 9, 0.5); // stoppa imbevuta: in cima arde
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; let prima = p.length / 3; for (const [j, [r, y]] of ([[0.028, 0.345], [0.060, 0.40], [0.070, 0.47], [0.064, 0.535], [0.078, 0.575]] as const).entries()) { k.set(N); for (const [e, f] of [[-1, 0], [0, 1], [1, 0]] as const) { const g = a + (e * 0.0055) / r; p.push(Math.sin(g) * (r + f * 0.006), y, Math.cos(g) * (r + f * 0.006)); c.push(k.r, k.g, k.b); m.push(1); } if (j) { for (const q of [0, 1]) { ix.push(prima + q, prima + q + 1, prima + q + 3, prima + q + 1, prima + q + 4, prima + q + 3); ix.push(prima + q, prima + q + 3, prima + q + 1, prima + q + 1, prima + q + 3, prima + q + 4); } prima += 3; } } } // le cinque branche della gabbia
  giro([[0.066, 0.455, N], [0.074, 0.46, N], [0.074, 0.475, N], [0.066, 0.48, N]], 12, 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('ferro', new THREE.Float32BufferAttribute(m, 1)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
export function faiFiaccola(): THREE.Mesh {
  tipo ??= forma(); if (!pelle) { pelle = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 }); pelle.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float ferro; varying float vFe;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFe=ferro;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFe;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vFe>.9?.8:0.; if(vFe>.9) roughnessFactor=.45;').replace('#include <emissivemap_fragment>', 'if(vFe>.4&&vFe<.6) totalEmissiveRadiance+=vec3(2.4,.75,.12)*smoothstep(.18,.6,vColor.r);'); }; pelle.customProgramCacheKey = () => 'fiaccola'; }
  const o = new THREE.Mesh(tipo, pelle); o.castShadow = true; o.name = 'fiaccola'; return o;
}

const S = new THREE.Vector3(), E = new THREE.Vector3(), M = new THREE.Vector3(), T = new THREE.Vector3(), A = new THREE.Vector3(), D = new THREE.Vector3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), prima = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()];
/** gira un osso perché il tratto da `da` al punto `ora` vada verso `poi` (mondo) */
function punta(o: THREE.Object3D, da: THREE.Vector3, ora: THREE.Vector3, poi: THREE.Vector3) { A.subVectors(ora, da).normalize(); D.subVectors(poi, da).normalize(); q0.setFromUnitVectors(A, D); o.getWorldQuaternion(q1).premultiply(q0); o.parent!.getWorldQuaternion(q2); o.quaternion.copy(q2.invert()).multiply(q1); o.updateMatrixWorld(true); }

/** Il braccio sinistro che la tiene alta: pugno all'altezza della tempia, un passo avanti e di lato, gomito basso. `quanto` 0..1 la sfuma con la mossa in corso. */
export function braccioAlto(b: { omero: THREE.Object3D; avambraccio: THREE.Object3D; mano: THREE.Object3D; presa: THREE.Object3D }, giro: number, passo: number, quanto: number) {
  const ossa = [b.omero, b.avambraccio, b.mano]; ossa.forEach((o, i) => prima[i]!.copy(o.quaternion)); S.setFromMatrixPosition(b.omero.matrixWorld); E.setFromMatrixPosition(b.avambraccio.matrixWorld); M.setFromMatrixPosition(b.mano.matrixWorld);
  const s = Math.sin(giro), c = Math.cos(giro), l1 = S.distanceTo(E), l2 = E.distanceTo(M), L = l1 + l2, metti = (o: THREE.Vector3, lato: number, su: number, avanti: number) => o.set(c * lato + s * avanti, su, -s * lato + c * avanti);
  metti(T, 0.34, 0.50 + 0.025 * Math.sin(passo), 0.46).multiplyScalar(L).add(S); const d = Math.min(S.distanceTo(T), L * 0.97), a = Math.acos(THREE.MathUtils.clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  D.subVectors(T, S).normalize(); metti(A, 0.55, -1, 0.10); A.addScaledVector(D, -A.dot(D)).normalize(); const gomito = E.clone(), meta = new THREE.Vector3().copy(S).addScaledVector(D, Math.cos(a) * l1).addScaledVector(A, Math.sin(a) * l1);
  punta(b.omero, S, gomito, meta); E.setFromMatrixPosition(b.avambraccio.matrixWorld); M.setFromMatrixPosition(b.mano.matrixWorld); punta(b.avambraccio, E.clone(), M.clone(), T);
  // il pugno: il manico sale dritto, appena in fuori e in avanti, così la fiamma sta sopra la testa e lontano dal viso
  b.presa.getWorldQuaternion(q1); A.set(0, 1, 0).applyQuaternion(q1); metti(D, 0.20, 1, 0.16).normalize(); q0.setFromUnitVectors(A, D); b.mano.getWorldQuaternion(q1).premultiply(q0); b.mano.parent!.getWorldQuaternion(q2); b.mano.quaternion.copy(q2.invert()).multiply(q1);
  if (quanto < 1) ossa.forEach((o, i) => o.quaternion.slerpQuaternions(prima[i]!, o.quaternion.clone(), quanto)); b.omero.updateMatrixWorld(true);
}
