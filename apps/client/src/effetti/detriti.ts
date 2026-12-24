// Sassi veri che saltano, rimbalzano e si posano; lastre di terreno che si alzano lungo le spaccature. Un solo disegno per tutti.
import * as THREE from 'three';
const N = 72; const caso = (a: number, b: number) => a + Math.random() * (b - a);
interface Sasso { p: THREE.Vector3; v: THREE.Vector3; q: THREE.Quaternion; asse: THREE.Vector3; giro: number; s: THREE.Vector3; da: number; durata: number; lastra: boolean; alto: number; fermo: boolean }

export class Detriti {
  private mesh: THREE.InstancedMesh; private s: Sasso[] = []; private i = 0; private m = new THREE.Matrix4(); private dq = new THREE.Quaternion(); private k = new THREE.Vector3(); private pp = new THREE.Vector3(); private t = 0; private vivi = false;
  constructor(scena: THREE.Object3D, private altezza: (x: number, z: number) => number, quanti = N) {
    const g = new THREE.IcosahedronGeometry(1, 1), a = g.attributes.position; const spinta = new Map<string, number>(); const v = new THREE.Vector3();
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); const c = `${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}`; let f = spinta.get(c); if (f === undefined) spinta.set(c, (f = 0.62 + ((spinta.size * 7919) % 97) / 97 * 0.55)); v.multiplyScalar(f); a.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); this.mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }), quanti); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.visible = false; scena.add(this.mesh);
    const c = new THREE.Color(); for (let i = 0; i < quanti; i++) { this.s.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), asse: new THREE.Vector3(0, 1, 0), giro: 0, s: new THREE.Vector3(1, 1, 1), da: -99, durata: 1, lastra: false, alto: 0, fermo: false }); this.mesh.setColorAt(i, c.setRGB(0.115, 0.082, 0.052).multiplyScalar(0.7 + (i % 7) * 0.09)); }
  }
  private nuovo() { this.vivi = true; return this.s[(this.i = (this.i + 1) % this.s.length)]; }
  /** sassi lanciati da un punto; dir e apertura in radianti (apertura PI = tutto attorno) */
  lancia(x: number, z: number, quanti: number, forza: number, su: number, grande = 0.12, dir = 0, apertura = Math.PI, raggio = 0.4) {
    for (let i = 0; i < quanti; i++) { const o = this.nuovo(), b = dir + caso(-apertura, apertura), r = caso(0, raggio), px = x + Math.sin(b) * r, pz = z + Math.cos(b) * r, f = caso(0.35, 1) * forza, g = grande * caso(0.35, 1.15); o.p.set(px, this.altezza(px, pz) + 0.08, pz); o.v.set(Math.sin(b) * f, caso(0.45, 1) * su, Math.cos(b) * f); o.q.setFromAxisAngle(o.asse.set(caso(-1, 1), caso(-1, 1), caso(-1, 1)).normalize(), caso(0, 6)); o.asse.set(caso(-1, 1), caso(-0.4, 0.4), caso(-1, 1)).normalize(); o.giro = caso(5, 16); o.s.set(g, g * caso(0.5, 0.9), g * caso(0.6, 1)); o.da = this.t; o.durata = caso(1.4, 2.4); o.lastra = false; o.fermo = false; }
  }
  /** lastra che esce dal terreno inclinata verso fuori e poi riaffonda */
  alza(x: number, z: number, dir: number, grande: number, ritardo = 0, durata = 1.8) { const o = this.nuovo(); o.p.set(x, this.altezza(x, z), z); o.v.set(0, 0, 0); this.dq.setFromAxisAngle(this.k.set(0, 1, 0), dir + caso(-0.3, 0.3)); o.q.setFromAxisAngle(this.k.set(1, 0, 0), caso(0.35, 0.8)).premultiply(this.dq); o.s.set(grande * caso(0.6, 1), grande * caso(0.9, 1.6), grande * caso(0.3, 0.5)); o.giro = 0; o.da = this.t + ritardo; o.durata = durata * caso(0.85, 1.15); o.lastra = true; o.alto = grande * 0.45; o.fermo = true; }
  aggiorna(t: number, dt: number) {
    this.t = t; if (!this.vivi) return; let vivi = 0; dt = Math.min(dt, 0.05);
    this.s.forEach((o, i) => {
      const e = (t - o.da) / o.durata; if (e >= 1 || o.da < -90) { this.m.makeScale(0, 0, 0); this.mesh.setMatrixAt(i, this.m); return; } vivi++; if (e < 0) { this.m.makeScale(0, 0, 0); this.mesh.setMatrixAt(i, this.m); return; }
      let k = 1 - Math.max(0, (e - 0.8) / 0.2); this.pp.copy(o.p);
      if (o.lastra) { const su = 1 - Math.pow(1 - Math.min(1, e * o.durata / 0.13), 3), giu = Math.max(0, (e - 0.65) / 0.35); this.pp.y += -o.s.y + (o.s.y * 0.75 + o.alto) * su - (o.s.y + o.alto) * giu * giu; k = 1; }
      else if (!o.fermo) { o.v.y -= 15 * dt; o.p.addScaledVector(o.v, dt); const y = this.altezza(o.p.x, o.p.z) + o.s.y * 0.4; if (o.p.y < y) { o.p.y = y; if (Math.abs(o.v.y) < 1.4) { o.fermo = true; } else { o.v.y *= -0.32; o.v.x *= 0.55; o.v.z *= 0.55; o.giro *= 0.5; } } o.q.premultiply(this.dq.setFromAxisAngle(o.asse, o.giro * dt)); this.pp.copy(o.p); }
      this.m.compose(this.pp, o.q, this.k.copy(o.s).multiplyScalar(k)); this.mesh.setMatrixAt(i, this.m);
    });
    this.mesh.instanceMatrix.needsUpdate = true; this.mesh.visible = vivi > 0; this.vivi = vivi > 0;
  }
  mostra(si: boolean) { this.mesh.visible = si; }
}
