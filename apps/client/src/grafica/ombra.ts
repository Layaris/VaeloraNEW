// Una copia leggera che fa solo ombra: nel quadro principale non disegna niente, né triangoli né chiamate.
import { MeshDepthMaterial, type Material, type Mesh, type Object3D } from 'three';
/** Un materiale d'ombra per tipo di maglia (con le ossa, a copie): con quello comune three ricontrolla il programma a ogni passaggio da un tipo all'altro. */
export const OMBRA_OSSA = new MeshDepthMaterial(), OMBRA_COPIE = new MeshDepthMaterial();
export function soloOmbra<T extends Mesh>(m: T): T {
  m.castShadow = true; m.receiveShadow = false; if ((m as { isSkinnedMesh?: boolean }).isSkinnedMesh && !((m.material as Material).alphaTest > 0)) m.customDepthMaterial = OMBRA_OSSA;
  // la geometria è in comune con la copia che si vede: l'intervallo torna subito com'era
  (m as Object3D).onBeforeRender = (_r, _s, _c, g) => { g.drawRange.count = -1; }; (m as Object3D).onAfterRender = (_r, _s, _c, g) => { g.drawRange.count = Infinity; };
  return m;
}
