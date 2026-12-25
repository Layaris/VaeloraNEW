// Blocchi semplici dei luoghi nuovi: servono a percorrere e a misurare la valle. L'arte definitiva li sostituisce uno alla volta (stesso nome, stesso ingombro).
import * as THREE from 'three';

const STRATO = { legno: 0, assi: 1, tegola: 2, pietra: 3, intonaco: 4, stoffe: 6, corteccia: 7, roccia: 8, terra: 9, erba: 10 } as const;
type Parte = [THREE.BufferGeometry, keyof typeof STRATO, tinta: number, buio?: number];
/** Unisce forme di Three.js nel formato dei nostri modelli: disegno ogni due metri preso dalla posizione, colore di vertice = luce, tinta, vento, strato. */
function modello(parti: Parte[]): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = [];
  for (const [g0, s, tinta, buio = 1] of parti) { const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.abs(n.getX(i)), b = Math.abs(n.getY(i)), c = Math.abs(n.getZ(i)), [u, v] = b > a && b > c ? [x, z] : a > c ? [z, y] : [x, y]; pos.push(x, y, z); nor.push(n.getX(i) * 127, n.getY(i) * 127, n.getZ(i) * 127, 0); uv.push((u * 0.5 + 16) / 32 * 65535, (v * 0.5 + 16) / 32 * 65535); col.push(255 * buio * Math.min(1, 0.55 + Math.max(0, y) * 0.3), tinta * 255, 0, STRATO[s]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(nor), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(uv), 2, true)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(col), 4, true)); g.setIndex(Array.from({ length: pos.length / 3 }, (_, i) => i)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}
const cassa = (w: number, h: number, d: number, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateX(rx).rotateZ(rz).rotateY(ry); return g.translate(x, y + h / 2, z); };
const tronco = (r0: number, r1: number, h: number, lati = 8, x = 0, y = 0, z = 0) => new THREE.CylinderGeometry(r1, r0, h, lati, 1).translate(x, y + h / 2, z);

export function blocchi(): Map<string, THREE.BufferGeometry> {
  const m = new Map<string, THREE.BufferGeometry>();
  m.set('manichino', modello([[tronco(0.09, 0.07, 1.7, 6), 'legno', 0.5], [cassa(1.2, 0.12, 0.12, 0, 1.25), 'legno', 0.5], [tronco(0.24, 0.28, 0.62, 8, 0, 0.85), 'stoffe', 0.5], [new THREE.SphereGeometry(0.17, 8, 6).translate(0, 1.78, 0), 'stoffe', 0.6]]));
  m.set('solco', modello([[cassa(1.1, 0.35, 12, 0, -0.1), 'terra', 0.4], [cassa(0.5, 0.5, 11, 0, 0.12), 'erba', 0.5]]));
  m.set('torre', modello([...([[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]] as const).map(([x, z]): Parte => [cassa(0.28, 6.4, 0.28, x, -0.6, z), 'legno', 0.45]), [cassa(3.6, 0.2, 3.6, 0, 4.4), 'assi', 0.5], [cassa(3.6, 0.9, 0.12, 0, 4.6, 1.75), 'assi', 0.5], [cassa(3.6, 0.9, 0.12, 0, 4.6, -1.75), 'assi', 0.5], [cassa(0.12, 0.9, 3.6, 1.75, 4.6), 'assi', 0.5], [new THREE.ConeGeometry(3.3, 1.9, 4).rotateY(Math.PI / 4).translate(0, 7.3, 0), 'tegola', 0.5]]));
  m.set('tenda', modello([[new THREE.CylinderGeometry(2.1, 2.1, 4.6, 3, 1).rotateX(Math.PI / 2).rotateZ(Math.PI / 2 * 0).translate(0, 0.95, 0), 'stoffe', 0.35]]));
  m.set('cedro_nero', modello([[tronco(2.6, 1.2, 20, 12), 'corteccia', 0.3], ...[0, 1, 2, 3, 4, 5].map((k): Parte => [new THREE.ConeGeometry(12 - k * 1.8, 5.5, 11).translate(Math.sin(k * 2) * 1.2, 12 + k * 4.6, Math.cos(k * 2) * 1.2), 'erba', 0.12, 0.45])]));
  m.set('monolite', modello([[new THREE.CylinderGeometry(0.62, 1.02, 5, 4, 3).rotateY(Math.PI / 4).scale(1, 1, 0.55).translate(0, 2.1, 0), 'pietra', 0.5]]));
  m.set('lastra', modello([[cassa(2.6, 0.34, 1.4, 0, 0.1, 0, 0.12, 0, 0.1), 'pietra', 0.5]]));
  m.set('guglia_nera', modello([[new THREE.CylinderGeometry(0.35, 2.2, 13, 6, 4).translate(0, 5.4, 0), 'roccia', 0.1, 0.35], [new THREE.CylinderGeometry(0.2, 1.4, 8, 5, 2).translate(1.7, 3, 0.6), 'roccia', 0.1, 0.35]]));
  m.set('porta_cripta', modello([[cassa(1.5, 6.6, 1.8, -2.7, -0.6), 'pietra', 0.45], [cassa(1.5, 6.6, 1.8, 2.7, -0.6), 'pietra', 0.45], [cassa(7.4, 1.5, 2.2, 0, 5.8), 'pietra', 0.5], [cassa(4, 6.2, 0.3, 0, -0.5, -0.5), 'pietra', 0.05, 0.1], [cassa(9, 0.4, 3.6, 0, -0.2, 1.8), 'pietra', 0.5]]));
  // paglia intrecciata a giri, con tre uova chiare
  m.set('nido', modello([...[0, 1, 2, 3].map((k): Parte => [new THREE.TorusGeometry(0.56 + k * 0.05, 0.13, 6, 16).rotateX(Math.PI / 2).rotateY(k * 0.7).translate(0, 0.08 + k * 0.1, 0), 'legno', 0.75 - k * 0.05]), ...Array.from({ length: 18 }, (_, k): Parte => [cassa(0.5, 0.03, 0.03, Math.sin(k * 2.4) * 0.66, 0.1 + (k % 5) * 0.08, Math.cos(k * 2.4) * 0.66, 0.3 * Math.sin(k), k * 2.4 + 0.4, 0.25 * Math.cos(k * 3)), 'legno', 0.85]), [new THREE.CircleGeometry(0.55, 14).rotateX(-Math.PI / 2).translate(0, 0.14, 0), 'terra', 0.4, 0.6], ...[0, 1, 2].map((k): Parte => [new THREE.SphereGeometry(0.15, 10, 8).scale(1, 1.3, 1).translate(Math.sin(k * 2.1) * 0.2, 0.3, Math.cos(k * 2.1) * 0.2), 'intonaco', 0.75])]));
  m.set('falo', modello([...Array.from({ length: 9 }, (_, k): Parte => [new THREE.IcosahedronGeometry(0.2, 0).translate(Math.sin(k * 0.698) * 0.72, 0.08, Math.cos(k * 0.698) * 0.72), 'pietra', 0.4]), ...[0, 1, 2].map((k): Parte => [cassa(0.16, 1.1, 0.16, 0, 0, 0, 1.05, k * 2.1), 'legno', 0.15, 0.4])]));
  return m;
}
