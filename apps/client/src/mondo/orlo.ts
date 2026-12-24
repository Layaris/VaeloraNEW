// Oltre il confine: il terreno non finisce di taglio. Una cornice larga 430 m gira attorno alla mappa e si chiude con colli bassi, a nord continua nella piana del varco.
import * as THREE from 'three';
import { altezzaFuori, altezzaTerreno, DATI_LUMERIA } from '@vaelora/mappe';
import type { Qualita } from '../grafica/qualita.ts';

/** Quanto la cornice entra sotto il terreno vero, così non resta mai una fessura. */
const DENTRO = 2.5, PASSI = [-DENTRO, 0, 7, 16, 28, 44, 64, 90, 170, 270, 430];

/** Griglia (n x m punti) con altezza, normale e colore del prato; strato 10 = erba. */
function griglia(n: number, m: number, punto: (i: number, j: number) => [number, number, number]): THREE.BufferGeometry {
  const p = new Float32Array(n * m * 3), uv = new Uint16Array(n * m * 2), col = new Uint8Array(n * m * 4), ix: number[] = [];
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const k = j * n + i, [x, y, z] = punto(i, j); p.set([x, y, z], k * 3); uv[k * 2] = (((x + 600) / 18) / 80) * 65535; uv[k * 2 + 1] = (((z + 900) / 18) / 80) * 65535; col.set([235, 95 + 60 * Math.sin(x * 0.05) * Math.cos(z * 0.043), 0, 10], k * 4); if (i < n - 1 && j < m - 1) ix.push(k, k + n, k + 1, k + 1, k + n, k + n + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(new THREE.BufferAttribute(Uint32Array.from(ix), 1)); g.computeVertexNormals();
  const nn = new Int8Array(n * m * 4); for (let i = 0; i < n * m; i++) nn.set([g.attributes.normal.getX(i) * 127, g.attributes.normal.getY(i) * 127, g.attributes.normal.getZ(i) * 127], i * 4);
  g.setAttribute('normal', new THREE.BufferAttribute(nn, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true)); g.setAttribute('color', new THREE.BufferAttribute(col, 4, true)); g.computeBoundingSphere(); return g;
}

/** I quattro lati della cornice, dal nord in senso orario, ognuno con gli angoli. */
export function cornice(q: Qualita): THREE.BufferGeometry[] {
  const L = DATI_LUMERIA.lato / 2, n = { bassa: 30, media: 56, alta: 104, ultra: 104 }[q], righe = q === 'bassa' ? PASSI.filter((_, i) => i % 2 === 0) : PASSI;
  return [0, 1, 2, 3].map((lato) => griglia(n + 1, righe.length, (i, j) => {
    const d = righe[j], t = (i / n) * 2 - 1, u = t * (L + d), v = -(L + d), [x, z] = lato === 0 ? [u, v] : lato === 1 ? [-v, u] : lato === 2 ? [-u, -v] : [v, -u];
    return [x, d < 0 ? altezzaTerreno(x, z) - 0.9 : altezzaFuori(x, z) - (d === 0 ? 0.12 : 0), z];
  }));
}

/** La piana oltre il varco, fino alle guglie lontane. Sotto la cornice sta un poco più bassa. */
export function piana(): THREE.BufferGeometry { return griglia(27, 24, (i, j) => { const x = -410 + i * 20, z = -296 - j * 20; return [x, altezzaFuori(x, z) - (z > -360 ? 1.5 : 0), z]; }); }
