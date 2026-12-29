// Chi gioca si vede sempre: un mostro addosso alla camera, o in mezzo fra la camera e l'eroe, si dirada a puntini proprio dove copre, e torna pieno appena si sposta.
// Lo decide ogni punto del corpo da solo, dalla sua posizione: niente stati da ricordare, niente scatti, nessun materiale in più. L'ombra non cambia, perché ha un materiale suo.
import * as THREE from 'three';

/** petto dell'eroe nel mondo; w = 1 quando c'è un eroe da far vedere. Lo scrive il Regista a ogni fotogramma */
export const CHI_GIOCA = { value: new THREE.Vector4(0, 0, 0, 0) };
/** Prende la posizione rispetto alla camera (davanti = z negativa) e dice quanto del corpo resta, 0..1 */
export const DIRADA = `uniform vec4 uGioca; float resta(vec3 p) { float k = smoothstep(.8, 2.3, length(p)); if (uGioca.w > .5) { vec3 h = (viewMatrix * vec4(uGioca.xyz, 1.)).xyz; if (h.z < -1.5 && p.z < -.2) { float copre = 1. - smoothstep(.62, 1.5, length((p.xy * (h.z / p.z) - h.xy) / vec2(.95, 1.3))); k = min(k, 1. - copre * (.36 * smoothstep(.8, 1.3, p.z - h.z) + .5 * smoothstep(1.5, 2.6, p.z - h.z))); } } return k; }
void dirada(vec3 p) { float k = resta(p); if (k < .995 && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) >= k) discard; }`;
/** Lo stesso conto di `resta`, per le prove. p e h: rispetto alla camera */
export function resta(p: { x: number; y: number; z: number }, h: { x: number; y: number; z: number } | null): number {
  const s = THREE.MathUtils.smoothstep; let k = s(Math.hypot(p.x, p.y, p.z), 0.8, 2.3); if (h && h.z < -1.5 && p.z < -0.2) { const q = h.z / p.z, copre = 1 - s(Math.hypot((p.x * q - h.x) / 0.95, (p.y * q - h.y) / 1.3), 0.62, 1.5); k = Math.min(k, 1 - copre * (0.36 * s(p.z - h.z, 0.8, 1.3) + 0.5 * s(p.z - h.z, 1.5, 2.6)) /* in mischia si vedono tutti e due: chi è addosso all'eroe si dirada appena */); } return k;
}
/** aggiunge il conto a un materiale già fatto (occhi, pelo e corde tenuti fuori dalla maglia unica) */
export function dirada<T extends THREE.Material>(m: T): T {
  if (m.userData.dirada || !(m as unknown as THREE.MeshStandardMaterial).isMeshStandardMaterial) return m; m.userData.dirada = true; const prima = m.onBeforeCompile, chiave = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => { prima.call(m, s, r); s.uniforms.uGioca = CHI_GIOCA; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + DIRADA).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\ndirada(-vViewPosition);'); }; m.customProgramCacheKey = () => chiave + 'dirada'; m.needsUpdate = true; return m;
}
