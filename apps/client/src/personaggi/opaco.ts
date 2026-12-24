// Stoffa, cuoio, pelle e capelli non brillano come plastica: più una superficie è ruvida e non metallica, meno riflette, soprattutto di taglio contro il cielo.
import type * as THREE from 'three';

const LUCI = `#include <lights_physical_fragment>
float opaco = smoothstep(.50, .80, roughnessFactor) * (1. - metalnessFactor);
material.specularColor *= 1. - .95 * opaco; material.specularColorBlended = mix(material.specularColor, diffuseColor.rgb, metalnessFactor); material.specularF90 = mix(material.specularF90, .01, sqrt(opaco));`;
export function opaco(m: THREE.MeshStandardMaterial) {
  m.onBeforeCompile = (x) => { x.fragmentShader = x.fragmentShader.replace('#include <lights_physical_fragment>', LUCI); };
  m.customProgramCacheKey = () => 'guerriero-opaco';
}
