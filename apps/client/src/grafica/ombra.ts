// Una copia leggera che fa solo ombra: nel quadro principale non disegna niente, né triangoli né chiamate.
import type { Mesh, Object3D } from 'three';
export function soloOmbra<T extends Mesh>(m: T): T {
  m.castShadow = true; m.receiveShadow = false;
  // la geometria è in comune con la copia che si vede: l'intervallo torna subito com'era
  (m as Object3D).onBeforeRender = (_r, _s, _c, g) => { g.drawRange.count = -1; }; (m as Object3D).onAfterRender = (_r, _s, _c, g) => { g.drawRange.count = Infinity; };
  return m;
}
