// Il letto del ruscello sui due colli: gradini di roccia e pozze, con una maglia fitta dove l'acqua cade. Il terreno attorno ha un punto ogni metro e mezzo: da solo farebbe uno scivolo.
import * as THREE from 'three';
import { altezzaTerreno, centroRuscello, QUIETO, RUSCELLO, SALTI } from '@vaelora/mappe';
import type { Qualita } from '../grafica/qualita.ts';

/** Le righe della maglia lungo la corrente: larghe nelle pozze, fitte attorno a ogni salto. */
export function righe(q: Qualita, da: number, a: number, largo: number): number[] {
  const l: number[] = [], vicino = q === 'bassa' ? [-0.5, -0.05, 0.25, 0.6, 1.2] : q === 'media' ? [-0.8, -0.35, -0.1, 0.06, 0.22, 0.42, 0.7, 1.1] : [-0.9, -0.5, -0.28, -0.14, -0.03, 0.07, 0.17, 0.28, 0.42, 0.58, 0.8, 1.15];
  for (let x = da; x < a; x += largo) l.push(x); l.push(a);
  for (const s of SALTI) for (const k of vicino) { const x = s.x + s.verso * k; if (x > da && x < a) l.push(x); }
  l.sort((x, y) => x - y); return l.filter((x, i) => i === 0 || x - l[i - 1] > 0.05);
}
/** Un punto del ruscello: `a` metri di traverso, ad angolo retto con la corrente. */
export const punto = (x: number, a: number): [number, number] => { const dz = centroRuscello(x + 0.1) - centroRuscello(x - 0.1), l = Math.hypot(0.2, dz); return [x - (dz / l) * a, centroRuscello(x) + (0.2 / l) * a]; };

export function letto(q: Qualita): THREE.BufferGeometry[] {
  const larghe = [-5, -4.9, -3.4, -2.6, -1.9, -1, 0, 1, 1.9, 2.6, 3.4, 4.9, 5], fitte = q === 'bassa' ? [-5, -4.9, -2.8, -1.4, 0, 1.4, 2.8, 4.9, 5] : q === 'media' ? [-5, -4.9, -3.6, -2.7, -1.9, -1.1, 0, 1.1, 1.9, 2.7, 3.6, 4.9, 5] : [-5, -4.9, -3.9, -3.2, -2.7, -2.3, -1.9, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 1.9, 2.3, 2.7, 3.2, 3.9, 4.9, 5];
  // nel fondovalle il letto serve da lontano: la maglia larga (un punto ogni 2-5 m) non vede un solco di tre metri, e fra acqua e terra si aprivano fessure scure. A tratti, così si disegna solo quello in vista
  const t0 = QUIETO.da - 1, t1 = QUIETO.a + 1, meta = (t0 + t1) / 2;
  return [[RUSCELLO.da - 4, QUIETO.da + 0.6], [QUIETO.a - 0.6, RUSCELLO.a + 4], [t0, meta + 0.4], [meta - 0.4, t1]].map(([da, a], tratto) => { const file = tratto > 1 && q !== 'bassa' ? larghe : fitte, n = file.length;
    const r = righe(q, da, a, tratto > 1 ? 1.9 : q === 'bassa' ? 1.6 : 0.9), p = new Float32Array(r.length * n * 3), no = new Float32Array(r.length * n * 3), ix: number[] = [], e = 0.12;
    r.forEach((x0, i) => file.forEach((t, j) => { const [x, z] = punto(x0, t), /* la gonna ai lati chiude la fessura con la maglia larga del terreno */ k = (i * n + j) * 3, capo = i === 0 || i === r.length - 1, orlo = j === 0 || j === n - 1; p[k] = x; p[k + 1] = altezzaTerreno(x, z) - (orlo ? 0.9 : capo ? 0.3 : -0.012); p[k + 2] = z;
      const u = altezzaTerreno(x + e, z) - altezzaTerreno(x - e, z), v = altezzaTerreno(x, z + e) - altezzaTerreno(x, z - e), m = Math.hypot(u, 2 * e, v); no[k] = -u / m; no[k + 1] = (2 * e) / m; no[k + 2] = -v / m;
      if (i < r.length - 1 && j < n - 1) { const o = i * n + j; ix.push(o, o + 1, o + n, o + n, o + 1, o + n + 1); } }));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(no, 3)); g.setIndex(ix); g.computeBoundingSphere(); return g;
  });
}
