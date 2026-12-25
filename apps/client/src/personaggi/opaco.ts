// Stoffa, cuoio, pelle e capelli non brillano come plastica: più una superficie è ruvida e non metallica, meno riflette, soprattutto di taglio contro il cielo.
import type * as THREE from 'three';

const LUCI = `#include <lights_physical_fragment>
float opaco = smoothstep(.50, .80, roughnessFactor) * (1. - metalnessFactor);
material.specularColor *= 1. - .95 * opaco; material.specularColorBlended = mix(material.specularColor, diffuseColor.rgb, metalnessFactor); material.specularF90 = mix(material.specularF90, .01, sqrt(opaco));`;
// La luce d'ambiente è arancio dalla terra e viola dal cielo: su un volto in ombra faceva macchie di due colori. Sul personaggio resta la sua forza, con un terzo della tinta.
const AMBIENTE = `#include <lights_fragment_maps>
#if defined( RE_IndirectDiffuse )
irradiance = mix(dot(irradiance, vec3(.2126, .7152, .0722)) * vec3(1.05, .99, .94), irradiance, .35);
#endif`;
export function opaco(m: THREE.MeshStandardMaterial) {
  m.onBeforeCompile = (x) => { x.fragmentShader = x.fragmentShader.replace('#include <lights_physical_fragment>', LUCI).replace('#include <lights_fragment_maps>', AMBIENTE); };
  m.customProgramCacheKey = () => 'guerriero-opaco';
}
