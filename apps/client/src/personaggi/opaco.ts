// Stoffa, cuoio, pelle e capelli non brillano come plastica: più una superficie è ruvida e non metallica, meno riflette, soprattutto di taglio contro il cielo.
import type * as THREE from 'three';

// La texture compressa tiene pochi livelli per colore e sulla pelle liscia lasciava chiazze rosa e gialle: chi è già color pelle prende una tinta sola, con il suo chiaro e scuro.
const LUCI = `{ vec3 c = diffuseColor.rgb; float somma = c.r + c.g + c.b; vec3 pelle = vec3(.539, .284, .177); float k = (1. - smoothstep(.030, .070, distance(c / max(somma, 1e-4), pelle))) * smoothstep(.06, .16, somma) * (1. - metalnessFactor); diffuseColor.rgb = mix(c, pelle * somma, .85 * k); }
#include <lights_physical_fragment>
float opaco = smoothstep(.50, .80, roughnessFactor) * (1. - metalnessFactor);
material.specularColor *= 1. - .95 * opaco; material.specularColorBlended = mix(material.specularColor, diffuseColor.rgb, metalnessFactor); material.specularF90 = mix(material.specularF90, .01, sqrt(opaco));`;
// La luce d'ambiente è arancio dalla terra e viola dal cielo: su un volto in ombra faceva macchie di due colori. Sul personaggio resta la sua forza, con un terzo della tinta.
const AMBIENTE = `#include <lights_fragment_maps>
#if defined( RE_IndirectDiffuse )
irradiance = mix(dot(irradiance, vec3(.2126, .7152, .0722)) * vec3(1.05, .99, .94), irradiance, .35);
{ float scuro = smoothstep(.13, .015, dot(diffuseColor.rgb, vec3(.2126, .7152, .0722))), orlo = 1. - saturate(dot(geometryNormal, geometryViewDir)); irradiance *= mix(vec3(1.12), vec3(2.35, 2.2, 2.1), scuro) * (1. + .9 * orlo * orlo); } // panni neri e scuri: in ombra e da dietro restano leggibili, con un filo di luce sul contorno, non un buco nero
#endif`;
// Sotto le falde e nel rovescio dei teli l'ombra dipinta arriva a zero: quando la stoffa si muove e quel punto si scopre, sembrava un buco nero nel vestito. L'ombra ha un fondo, più chiaro nel rovescio.
const OMBRA = `vec3 primaOmbra = reflectedLight.indirectDiffuse;
#include <aomap_fragment>
reflectedLight.indirectDiffuse = max(reflectedLight.indirectDiffuse, primaOmbra * (gl_FrontFacing ? .34 : .70));`;
const ROVESCIO = `if (!gl_FrontFacing) diffuseColor.rgb += vec3(.024, .020, .021) * (1. - smoothstep(0., .02, dot(diffuseColor.rgb, vec3(.2126, .7152, .0722))));
`;
export function opaco(m: THREE.MeshStandardMaterial) {
  m.onBeforeCompile = (x) => { x.fragmentShader = x.fragmentShader.replace('#include <lights_physical_fragment>', ROVESCIO + LUCI).replace('#include <lights_fragment_maps>', AMBIENTE).replace('#include <aomap_fragment>', OMBRA); };
  m.customProgramCacheKey = () => 'guerriero-opaco';
}
