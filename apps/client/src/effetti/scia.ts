// Scia della lama: un nastro solo, filo acceso e corpo trasparente (lezione CO1).
import * as THREE from 'three';
const N = 22;
export class Scia {
  readonly mesh: THREE.Mesh; private punti: { a: THREE.Vector3; b: THREE.Vector3; t: number }[] = []; private pos: THREE.BufferAttribute; private eta: THREE.BufferAttribute;
  attiva = false; durata = 0.2; readonly colore = { value: new THREE.Color(1.7, 0.95, 0.28) }; private fuoco = { value: 0 }; private tempo = { value: 0 };
  constructor(scena: THREE.Object3D) {
    const g = new THREE.BufferGeometry(); this.pos = new THREE.BufferAttribute(new Float32Array(N * 6), 3).setUsage(THREE.DynamicDrawUsage) as THREE.BufferAttribute; this.eta = new THREE.BufferAttribute(new Float32Array(N * 4), 2).setUsage(THREE.DynamicDrawUsage) as THREE.BufferAttribute;
    const idx: number[] = []; for (let i = 0; i < N - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setAttribute('position', this.pos); g.setAttribute('uv', this.eta); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { colore: this.colore, fuoco: this.fuoco, tempo: this.tempo }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 vUv; uniform vec3 colore; uniform float fuoco; uniform float tempo;
       float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
       void main(){ float e=vUv.x, y=vUv.y; float filo=smoothstep(.72,.97,y)*smoothstep(1.02,.985,y); float corpo=smoothstep(.1,1.,y)*.2; float r=n(vec2(e*7.-tempo*5.,y*5.)); 
        float a=(filo*1.1+corpo*(.5+r))*pow(1.-e,1.5); a+=fuoco*smoothstep(.35,.8,r+y*.45-e*.6)*(1.-e)*.6; gl_FragColor=vec4(mix(colore,colore*vec3(1.,.45,.2),fuoco*(1.-r)),a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
       }` }));
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 11; scena.add(this.mesh);
  }
  brucia(si: boolean) { this.fuoco.value = si ? 1 : 0; }
  aggiorna(t: number, punta: THREE.Vector3, base: THREE.Vector3) {
    this.tempo.value = t;
    if (this.attiva) { const riuso = this.punti.length >= N ? this.punti.pop()! : { a: new THREE.Vector3(), b: new THREE.Vector3(), t: 0 }; riuso.a.copy(base); riuso.b.copy(punta); riuso.t = t; this.punti.unshift(riuso); }
    while (this.punti.length && t - this.punti[this.punti.length - 1].t > this.durata) this.punti.pop();
    this.mesh.visible = this.punti.length > 1; if (!this.mesh.visible) return;
    for (let i = 0; i < N; i++) { const p = this.punti[Math.min(i, this.punti.length - 1)], e = Math.min(1, (t - p.t) / this.durata); this.pos.setXYZ(i * 2, p.a.x, p.a.y, p.a.z); this.pos.setXYZ(i * 2 + 1, p.b.x, p.b.y, p.b.z); this.eta.setXY(i * 2, e, 0); this.eta.setXY(i * 2 + 1, e, 1); }
    this.pos.needsUpdate = this.eta.needsUpdate = true;
  }
}
