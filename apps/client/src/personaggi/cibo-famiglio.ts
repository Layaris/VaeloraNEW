// Che cosa si mette per terra al famiglio quando mangia (docs/14.2): un pesce su una foglia, un mazzetto d'erbe, una ciotola di stufato. Sparisce a morsi.
// Tutto disegnato qui, pochi triangoli e colori sui vertici: nessun file da scaricare. Alto pochi centimetri, il davanti è +X (di traverso al muso).
import * as THREE from 'three';

export type Cibo = 'pesce' | 'erba' | 'piatto';
const C = (h: string) => new THREE.Color(h);
let materia: THREE.MeshStandardMaterial | null = null;
/** geometria con i colori scritti sui vertici: colore(x, y, z) */
function pezzo(g: THREE.BufferGeometry, colore: (x: number, y: number, z: number, i: number) => THREE.Color): THREE.Mesh {
  const p = g.getAttribute('position'), c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) colore(p.getX(i), p.getY(i), p.getZ(i), i).toArray(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, (materia ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide }))); m.castShadow = m.receiveShadow = true; return m;
}
/** una foglia larga, un poco concava, con la nervatura */
function foglia(lunga: number, larga: number, verde: string, chiaro: string): THREE.Mesh {
  const g = new THREE.PlaneGeometry(1, 1, 10, 6); g.rotateX(-Math.PI / 2); const p = g.getAttribute('position'), a = C(verde), b = C(chiaro), q = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const t = p.getX(i) + 0.5, l = p.getZ(i) * 2, w = Math.sin(Math.PI * Math.min(1, t * 0.94 + 0.05)) ** 0.7; p.setXYZ(i, p.getX(i) * lunga, 0.004 + 0.014 * l * l * w + 0.012 * Math.max(0, t - 0.75), (l * larga * w) / 2); }
  return pezzo(g, (x, _y, z) => q.copy(a).lerp(b, Math.abs(z) < larga * 0.035 ? 1 : 0.25 * Math.abs(Math.sin((x / lunga) * 40 + Math.abs(z) * 90))));
}
/** un tratto di pesce, da u0 a u1 (0 la testa, 1 la coda): così si mangia a pezzi */
function tratto(u0: number, u1: number, L: number, lati = 12, giri = 6): THREE.Mesh {
  const V: number[] = [], F: number[] = [], raggio = (u: number) => (0.028 + 0.145 * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.07)) ** 0.85) * L; for (let i = 0; i <= giri; i++) { const u = u0 + ((u1 - u0) * i) / giri, r = raggio(u); for (let j = 0; j < lati; j++) { const a = (j / lati) * Math.PI * 2; V.push((u - 0.5) * L, 0.026 + Math.sin(a) * r * 0.42, Math.cos(a) * r); } }
  for (let i = 0; i < giri; i++) for (let j = 0; j < lati; j++) { const a = i * lati + j, b = i * lati + ((j + 1) % lati); F.push(a, b, a + lati, b, b + lati, a + lati); } for (const i of [0, giri]) for (let j = 1; j < lati - 1; j++) F.push(i * lati, i * lati + j, i * lati + j + 1);
  if (u1 > 0.99) { const n = V.length / 3; V.push(L * 0.47, 0.026, 0, L * 0.66, 0.03, L * 0.15, L * 0.58, 0.028, 0, L * 0.66, 0.03, -L * 0.15); F.push(n, n + 1, n + 2, n, n + 2, n + 3); } // la coda a ventaglio
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setIndex(F); const schiena = C('#4f6f78'), pancia = C('#e9e2cf'), oro = C('#d79a4a'), q = new THREE.Color();
  return pezzo(g, (x, y, z) => { const r = Math.max(0.004, raggio(x / L + 0.5)), k = z / r; q.copy(pancia).lerp(oro, THREE.MathUtils.smoothstep(-k, -0.35, 0.25)).lerp(schiena, THREE.MathUtils.smoothstep(-k, 0.25, 0.8)); return Math.sin(x * 330) * Math.sin(z * 330) > 0.5 && y > 0.02 ? q.multiplyScalar(0.8) : q; });
}
/** Il cibo a terra. morso(quanto): 0 intero, 1 finito. */
export class CiboATerra {
  readonly radice = new THREE.Group(); private bocconi: THREE.Object3D[] = [];
  constructor(readonly tipo: Cibo, misura = 1) {
    const r = this.radice, q = new THREE.Color(); r.name = 'cibo';
    if (tipo === 'pesce') {
      r.add(foglia(0.36, 0.19, '#2c4a1c', '#6d8c45')); const L = 0.25, lisca = pezzo(new THREE.CylinderGeometry(0.0035, 0.0025, L * 0.9, 5).rotateZ(Math.PI / 2).translate(0.01, 0.026, 0), () => q.set('#f3ecdc')); r.add(lisca); for (let i = 0; i < 6; i++) { const s = pezzo(new THREE.BoxGeometry(0.0028, 0.002, L * 0.2 * Math.sin(((i + 1.4) / 8) * Math.PI)).rotateY(0.35).translate((i / 6 - 0.38) * L, 0.027, 0), () => q.set('#f3ecdc')); lisca.add(s); }
      const testa = tratto(0, 0.24, L); testa.add(pezzo(new THREE.SphereGeometry(0.0055, 8, 6).translate(-L * 0.36, 0.042, -0.008), (_x, y) => q.set(y > 0.045 ? '#f8f4e6' : '#14100c'))); r.add(testa); this.bocconi = [tratto(0.24, 0.52, L), tratto(0.52, 0.78, L), tratto(0.78, 1, L, 12, 4)]; r.add(...this.bocconi);
    } else if (tipo === 'erba') {
      for (let i = 0; i < 9; i++) { const f = foglia(0.15 + 0.03 * (i % 3), 0.055, i % 2 ? '#2c5a28' : '#466f2e', '#8fae68'); f.position.y = 0.006 + 0.006 * (i % 4); f.rotation.set(0.25 * Math.sin(i * 2.1), (i / 9) * Math.PI * 2, 0.42 + 0.1 * (i % 2)); f.translateX(0.055); if (i % 3 !== 2) this.bocconi.push(f); r.add(f); }
      for (let i = 0; i < 4; i++) { const f = pezzo(new THREE.SphereGeometry(0.012, 7, 5).translate(Math.cos(i * 1.7) * 0.03, 0.052 + 0.006 * (i % 2), Math.sin(i * 1.7) * 0.03), (_x, y) => q.set(y > 0.056 ? '#fff3c4' : '#d98fc0')); this.bocconi.push(f); r.add(f); }
    } else {
      const V = (n: [number, number][]) => n.map(([x, y]) => new THREE.Vector2(x, y)); r.add(pezzo(new THREE.LatheGeometry(V([[0, 0.004], [0.055, 0.002], [0.062, 0.012], [0.092, 0.05], [0.097, 0.052], [0.093, 0.056], [0.086, 0.05], [0.055, 0.016], [0, 0.014]]), 20), (x, y, z) => q.set('#8a5a30').lerp(C('#c08a52'), 0.5 + 0.5 * Math.sin(Math.atan2(z, x) * 3 + y * 260))));
      const zuppa = pezzo(new THREE.CircleGeometry(0.083, 20).rotateX(-Math.PI / 2).translate(0, 0.044, 0), (x, _y, z) => q.set('#a4521e').lerp(C('#d9843a'), 0.5 + 0.5 * Math.sin(x * 120) * Math.cos(z * 130))); r.add(zuppa); this.bocconi.push(zuppa);
      const col = ['#d9682a', '#e8c07a', '#7a3d20', '#6f9a3e']; for (let i = 0; i < 9; i++) { const a = i * 2.4, d = 0.022 + 0.0056 * i; const b = pezzo(new THREE.IcosahedronGeometry(0.0125 + 0.003 * (i % 3), 0).translate(Math.cos(a) * d, 0.046, Math.sin(a) * d), () => q.set(col[i % 4]!)); this.bocconi.push(b); r.add(b); }
    }
    r.scale.setScalar(misura);
  }
  /** del pesce restano testa e lisca, dell'erba qualche foglia, del piatto la ciotola vuota */ morso(quanto: number) { const n = this.bocconi.length; this.bocconi.forEach((b, i) => { b.visible = quanto < (i + 1) / n; }); }
  libera() { this.radice.removeFromParent(); this.radice.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); }
}
