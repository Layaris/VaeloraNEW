// Sassi veri che saltano, rimbalzano e si posano; lastre di terreno che si alzano lungo le spaccature. Un solo disegno per tutti.
import * as THREE from 'three';
import { OMBRA_COPIE } from '../grafica/ombra.ts';
import { pesiSuolo } from '@vaelora/mappe';
/** zolla: una lastra di terreno strappata, con l'erba sopra, gli strati di terra sul taglio e i bordi rotti */
function zolla(seme: number): THREE.BufferGeometry {
  let s = seme; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); const giri = 6, bordo = Array.from({ length: giri }, (_, i) => { const a = ((i + (r() - 0.5) * 0.55) / giri) * Math.PI * 2, q = 0.34 + r() * 0.26; return [Math.sin(a) * q * (1.05 + r() * 0.2), Math.cos(a) * q] as const; });
  const pos: number[] = [], idx: number[] = []; const anelli = [[0.5, 1, 0.05], [0.42, 1.06, 0.10], [0.05, 0.97, 0.12], [-0.28, 0.74, 0.12], [-0.5, 0.38, 0.10]]; pos.push(0, 0.5 + r() * 0.05, 0);
  for (const [y, k, sporco] of anelli) for (const [x, z] of bordo) pos.push(x * (k + (r() - 0.5) * sporco * 2), y + (r() - 0.5) * sporco, z * (k + (r() - 0.5) * sporco * 2)); pos.push((r() - 0.5) * 0.3, -0.62, (r() - 0.5) * 0.3);
  for (let i = 0; i < giri; i++) { const j = (i + 1) % giri; idx.push(0, 1 + i, 1 + j); for (let k = 0; k < anelli.length - 1; k++) { const a = 1 + k * giri + i, b = 1 + k * giri + j, c = a + giri, d = b + giri; if ((i + k) % 2) idx.push(a, c, b, b, c, d); else idx.push(a, c, d, a, d, b); } const f = 1 + (anelli.length - 1) * giri; idx.push(f + i, pos.length / 3 - 1, f + j); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const piatta = g.toNonIndexed(); piatta.computeVertexNormals(); return piatta;
}
/** terra e pietra disegnate dallo shader: erba in cima, humus scuro, argilla con sassi chiari sotto */
function terraRotta(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vZolla; varying float vCaso;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vZolla=position; vCaso=fract(sin(dot(instanceMatrix[3].xz,vec2(12.98,78.23)))*437.5);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vZolla; varying float vCaso; float hz(vec3 q){ return fract(sin(dot(q,vec3(12.98,78.23,37.71)))*43758.5); }
float nz(vec3 q){ vec3 i=floor(q),f=fract(q); f=f*f*(3.-2.*f); return mix(mix(mix(hz(i),hz(i+vec3(1,0,0)),f.x),mix(hz(i+vec3(0,1,0)),hz(i+vec3(1,1,0)),f.x),f.y),mix(mix(hz(i+vec3(0,0,1)),hz(i+vec3(1,0,1)),f.x),mix(hz(i+vec3(0,1,1)),hz(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
      .replace('#include <color_fragment>', `vec3 q=vZolla*vec3(1.,.8,1.)+vCaso*17.; float g1=nz(q*5.), g2=nz(q*13.), g3=nz(q*31.); float quota=vZolla.y+(g1-.5)*.26;
 vec3 argilla=mix(vec3(.125,.080,.045),vec3(.24,.165,.095),g1*.6+g2*.4); argilla*=.78+.44*step(.5,fract(vZolla.y*4.5+g1*1.6)); vec3 sasso=vec3(.30,.27,.22)*(.7+.6*g3); vec3 terra=mix(argilla,sasso,smoothstep(.66,.74,g2)); vec3 humus=vec3(.055,.036,.022)*(.7+.7*g3); vec3 erba=mix(vec3(.060,.085,.018),vec3(.16,.17,.045),g2*.55+g3*.45);
 vec3 tinta=mix(terra,humus,smoothstep(.10,.26,quota)); tinta=mix(tinta,erba,smoothstep(.38,.46,quota)*smoothstep(.24,.40,length(vZolla.xz)+(g2-.5)*.40)*vColor.r*.85); tinta*=(.72+.5*g3)*mix(1.45,1.,vColor.r); diffuseColor.rgb=tinta;`);
  }; m.customProgramCacheKey = () => 'zolla'; return m;
}
const N = 72; const caso = (a: number, b: number) => a + Math.random() * (b - a);
const VERDE = new THREE.Color();
interface Zolla { x: number; z: number; dir: number; piega: number; posa: number; salto: number; storta: number; s: THREE.Vector3; da: number; durata: number }
interface Sasso { p: THREE.Vector3; v: THREE.Vector3; q: THREE.Quaternion; asse: THREE.Vector3; giro: number; s: THREE.Vector3; da: number; durata: number; fermo: boolean }

export class Detriti {
  readonly occhio = new THREE.Vector3(1e6, 0, 0);
  private mesh: THREE.InstancedMesh; private zolle: THREE.InstancedMesh[] = []; private z: Zolla[] = []; private iz = 0; private qz = new THREE.Quaternion(); private s: Sasso[] = []; private i = 0; private m = new THREE.Matrix4(); private dq = new THREE.Quaternion(); private k = new THREE.Vector3(); private pp = new THREE.Vector3(); private t = 0; private vivi = false;
  constructor(scena: THREE.Object3D, private altezza: (x: number, z: number) => number, quanti = N) {
    const g = new THREE.IcosahedronGeometry(1, 1), a = g.attributes.position; const spinta = new Map<string, number>(); const v = new THREE.Vector3();
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); const c = `${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}`; let f = spinta.get(c); if (f === undefined) spinta.set(c, (f = 0.62 + ((spinta.size * 7919) % 97) / 97 * 0.55)); v.multiplyScalar(f); a.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); this.mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }), quanti); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.customDepthMaterial = OMBRA_COPIE; this.mesh.receiveShadow = true; this.mesh.visible = false; scena.add(this.mesh);
    const c = new THREE.Color(); for (let i = 0; i < quanti; i++) { this.s.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), asse: new THREE.Vector3(0, 1, 0), giro: 0, s: new THREE.Vector3(1, 1, 1), da: -99, durata: 1, fermo: false }); this.mesh.setColorAt(i, c.setRGB(0.115, 0.082, 0.052).multiplyScalar(0.7 + (i % 7) * 0.09)); }
    const mat = terraRotta(), per = quanti > 40 ? Math.ceil(quanti / 4) : 14; for (const seme of quanti > 40 ? [11, 57, 203] : [11]) { const m = new THREE.InstancedMesh(zolla(seme), mat, per); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.customDepthMaterial = OMBRA_COPIE; m.visible = false; scena.add(m); this.zolle.push(m); for (let i = 0; i < per; i++) m.setColorAt(i, new THREE.Color(1, 1, 1)); }
    for (let i = 0; i < per * this.zolle.length; i++) this.z.push({ x: 0, z: 0, dir: 0, piega: 0, posa: 0, salto: 0, storta: 0, s: new THREE.Vector3(1, 1, 1), da: -99, durata: 1 });
  }
  private nuovo() { this.vivi = true; return this.s[(this.i = (this.i + 1) % this.s.length)]; }
  /** meno di 1 = li alza un altro giocatore: meno sassi, a 0 nessuno */ mia = 1;
  /** sassi lanciati da un punto; dir e apertura in radianti (apertura PI = tutto attorno) */
  lancia(x: number, z: number, quanti: number, forza: number, su: number, grande = 0.12, dir = 0, apertura = Math.PI, raggio = 0.4) {
    quanti = this.mia < 1 ? Math.round(quanti * this.mia) : quanti; for (let i = 0; i < quanti; i++) { const o = this.nuovo(), b = dir + caso(-apertura, apertura), r = caso(0, raggio), px = x + Math.sin(b) * r, pz = z + Math.cos(b) * r, f = caso(0.35, 1) * forza, g = grande * caso(0.35, 1.15); o.p.set(px, this.altezza(px, pz) + 0.08, pz); o.v.set(Math.sin(b) * f, caso(0.45, 1) * su, Math.cos(b) * f); o.q.setFromAxisAngle(o.asse.set(caso(-1, 1), caso(-1, 1), caso(-1, 1)).normalize(), caso(0, 6)); o.asse.set(caso(-1, 1), caso(-0.4, 0.4), caso(-1, 1)).normalize(); o.giro = caso(5, 16); o.s.set(g, g * caso(0.5, 0.9), g * caso(0.6, 1)); o.da = this.t; o.durata = caso(1.4, 2.4); o.fermo = false; }
  }
  /** zolla che si apre lungo una spaccatura; dir = verso l'esterno */
  alza(x: number, z: number, dir: number, grande: number, ritardo = 0, durata = 1.8) { if (this.mia < 1 && Math.random() >= this.mia) return; const lontano = Math.hypot(x - this.occhio.x, z - this.occhio.z); if (lontano < 3.2) return; grande *= Math.min(1, 0.45 + (lontano - 3.2) / 3.5); this.vivi = true; const o = this.z[(this.iz = (this.iz + 1) % this.z.length)]; o.x = x; o.z = z; o.dir = dir + caso(-0.28, 0.28); const k = [0.62, 1, 1.45][Math.floor(caso(0, 2.99))]; o.piega = caso(0.45, 1.25); o.posa = caso(0.03, 0.17); o.salto = caso(0.12, 0.42) / Math.sqrt(k); o.storta = caso(-0.9, 0.9); o.s.set(grande * k * caso(1.2, 2.1), grande * k * caso(0.40, 0.68), grande * k * caso(1.0, 1.7)); { const n = this.zolle.length, q = this.zolle[this.iz % n]; q.setColorAt(Math.floor(this.iz / n), VERDE.setScalar(Math.min(1, Math.max(0, (pesiSuolo(x, z)[0] - 0.45) / 0.3)))); q.instanceColor!.needsUpdate = true; } o.da = this.t + ritardo; o.durata = durata * caso(0.85, 1.15); }
  aggiorna(t: number, dt: number) {
    this.t = t; if (!this.vivi) return; let vivi = 0; dt = Math.min(dt, 0.05);
    this.s.forEach((o, i) => {
      const e = (t - o.da) / o.durata; if (e >= 1 || o.da < -90) { this.m.makeScale(0, 0, 0); this.mesh.setMatrixAt(i, this.m); return; } vivi++; if (e < 0) { this.m.makeScale(0, 0, 0); this.mesh.setMatrixAt(i, this.m); return; }
      const k = 1 - Math.max(0, (e - 0.8) / 0.2); this.pp.copy(o.p);
      if (!o.fermo) { o.v.y -= 15 * dt; o.p.addScaledVector(o.v, dt); const y = this.altezza(o.p.x, o.p.z) + o.s.y * 0.4; if (o.p.y < y) { o.p.y = y; if (Math.abs(o.v.y) < 1.4) { o.fermo = true; } else { o.v.y *= -0.32; o.v.x *= 0.55; o.v.z *= 0.55; o.giro *= 0.5; } } o.q.premultiply(this.dq.setFromAxisAngle(o.asse, o.giro * dt)); this.pp.copy(o.p); }
      this.m.compose(this.pp, o.q, this.k.copy(o.s).multiplyScalar(k)); this.mesh.setMatrixAt(i, this.m);
    });
    this.mesh.instanceMatrix.needsUpdate = true; this.mesh.visible = vivi > 0; const z = this.muoviZolle(t); this.vivi = vivi > 0 || z;
  }
  /** la zolla salta in 0,15 s, ricade entro 0,45 s con un piccolo rimbalzo e resta storta nel terreno finché rientra */
  private muoviZolle(t: number) {
    const m = this.zolle.length; let vive = 0; const conta = this.zolle.map(() => 0);
    this.z.forEach((o, i) => { const e = (t - o.da) / o.durata, me = this.zolle[i % m], q = Math.floor(i / m); if (e < 0 || e >= 1 || o.da < -90) { this.m.makeScale(0, 0, 0); me.setMatrixAt(q, this.m); if (e < 0) { vive++; conta[i % m]++; } return; } vive++; conta[i % m]++;
      const sec = e * o.durata, u = Math.min(1, sec / 0.15), su = 1 - (1 - u) * (1 - u), giu = Math.min(1, Math.max(0, (sec - 0.15) / 0.28)), cade = giu * giu, rim = Math.max(0, Math.sin(Math.min(1, Math.max(0, (sec - 0.43) / 0.16)) * Math.PI)) * 0.14, via = Math.max(0, (e - 0.8) / 0.2), alto = su * (1 - cade) + rim, an = o.piega * su * (1 - cade) + o.posa * cade;
      this.qz.setFromAxisAngle(this.k.set(0, 1, 0), o.dir); this.dq.setFromAxisAngle(this.k.set(1, 0, 0), an); this.qz.multiply(this.dq); this.dq.setFromAxisAngle(this.k.set(0, 1, 0), o.storta); this.qz.multiply(this.dq);
      this.pp.set(0, o.s.y * -0.42, -o.s.z * 0.5).applyQuaternion(this.dq.setFromAxisAngle(this.k.set(1, 0, 0), an)); const l = this.pp.z, sx = Math.sin(o.dir), cz = Math.cos(o.dir), hx = o.x + sx * o.s.z * 0.5, hz = o.z + cz * o.s.z * 0.5;
      this.pp.set(hx + sx * l, this.altezza(hx, hz) + this.pp.y + 0.05 + alto * o.salto - cade * o.s.y * 0.42 - via * o.s.y * 0.9, hz + cz * l); this.m.compose(this.pp, this.qz, o.s); me.setMatrixAt(q, this.m); });
    this.zolle.forEach((q, i) => { q.visible = conta[i] > 0; q.instanceMatrix.needsUpdate = true; }); return vive > 0;
  }
  mostra(si: boolean) { this.mesh.visible = si; for (const q of this.zolle) q.visible = si; }
}
