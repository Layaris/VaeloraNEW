// I colori del regno addosso ai guerrieri: le stoffe rosse e blu di Solenne diventano viola e verde acqua per Umbrar.
// Solo colore nello shader: nessuna texture in più. Chi si può colpire ha anche un filo di luce sul contorno.
import * as THREE from 'three';
import { senzaBagliore } from '../effetti/potenziamento.ts';
export type Stendardo = 'solenne' | 'umbrar';
const fatti = new Map<string, THREE.MeshStandardMaterial>(), partenza = new WeakMap<THREE.Material, THREE.MeshStandardMaterial>();
/** come è vestito adesso ognuno */ const stati = new WeakMap<THREE.Object3D, [Stendardo, boolean]>();
const FILO = { solenne: new THREE.Color(1.0, 0.16, 0.08), umbrar: new THREE.Color(0.55, 0.16, 1.0) };

function veste(m: THREE.MeshStandardMaterial, regno: Stendardo, nemico: boolean) {
  const k = m.uuid + regno + nemico; let n = fatti.get(k); if (n) return n;
  n = m.clone(); const prima = m.onBeforeCompile, chiave = m.customProgramCacheKey(), filo = { value: FILO[regno] }, forza = { value: nemico ? 0.55 : 0 }, cambia = { value: regno === 'umbrar' ? 1 : 0 };
  n.onBeforeCompile = (s, r) => {
    prima.call(m, s, r); Object.assign(s.uniforms, { filoRegno: filo, forzaRegno: forza, cambiaRegno: cambia });
    s.fragmentShader = 'uniform vec3 filoRegno; uniform float forzaRegno; uniform float cambiaRegno;\n' + s.fragmentShader.replace('/*REGNO*/0.0', 'cambiaRegno') /* tinte delle armature, vesti.ts */
      .replace('#include <map_fragment>', `#include <map_fragment>
{ vec3 q = diffuseColor.rgb; float rosso = smoothstep(.27, .15, max(q.g, q.b) / max(q.r, 1e-4)) * smoothstep(.022, .05, q.r), blu = smoothstep(1.15, 1.6, q.b / max(q.r, 1e-4)) * smoothstep(.006, .02, q.b);
  q = mix(q, vec3(.46, .10, 1.05) * q.r, rosso * cambiaRegno); q = mix(q, vec3(.10, .62, .56) * q.b, blu * cambiaRegno * (1. - rosso)); diffuseColor.rgb = q; }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ float orlo = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition))); totalEmissiveRadiance += filoRegno * (forzaRegno * (1. - .8 * metalnessFactor) * pow(orlo, 3.2)); }`);
  };
  n.customProgramCacheKey = () => chiave + 'regno'; partenza.set(n, m); fatti.set(k, n); return n;
}
/** cambia i colori di un personaggio già in scena; si può richiamare quando diventa nemico o torna amico */
export function vestiRegno(radice: THREE.Object3D, regno: Stendardo, nemico = false) {
  stati.set(radice, [regno, nemico]); radice.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh || !(m.material as THREE.MeshStandardMaterial).isMeshStandardMaterial) return;
    const ora = senzaBagliore(m.material as THREE.MeshStandardMaterial), nata = partenza.get(ora) ?? ora; /* il bagliore del potenziamento si rimette da solo sopra i colori nuovi */ m.material = regno === 'solenne' && !nemico ? nata : veste(nata, regno, nemico);
  });
}

/** il corpo ha maglie nuove (un'altra armatura): riprendono i colori che aveva */
export function rivesti(radice: THREE.Object3D) { const s = stati.get(radice); if (s) vestiRegno(radice, ...s); }
export const regnoDi = (radice: THREE.Object3D): Stendardo => stati.get(radice)?.[0] ?? 'solenne';
