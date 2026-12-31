// Il lampo sul filo (30/12, decimo giro): quando un pugnale prende velocità la luce gli corre addosso dal manico alla punta, un colpo di sole di meno di un decimo. Lama corta e veloce: senza, da dietro non si capiva quando tagliava.
import * as THREE from 'three';
import { copre, FUSIONE } from './fusione.ts';
/** secondi che dura; mezza larghezza in metri; parte della lama da cui comincia, misurata dal punto che gli si dà */
const DURA = 0.1, LARGO = 0.034;
export class Lampo {
  readonly mesh: THREE.Mesh; private da = -9; private corre = { value: 0 }; private forte = { value: 0 }; private pos: THREE.BufferAttribute; private asse: THREE.BufferAttribute;
  constructor(scena: THREE.Object3D) {
    const g = new THREE.BufferGeometry(); this.pos = new THREE.BufferAttribute(new Float32Array(12), 3).setUsage(THREE.DynamicDrawUsage) as THREE.BufferAttribute; this.asse = new THREE.BufferAttribute(new Float32Array(12), 3).setUsage(THREE.DynamicDrawUsage) as THREE.BufferAttribute;
    g.setAttribute('position', this.pos); g.setAttribute('asse', this.asse); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([-1, 0, 1, 0, -1, 1, 1, 1]), 2)); g.setIndex([0, 1, 2, 1, 3, 2]);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { corre: this.corre, forte: this.forte }, ...FUSIONE, side: THREE.DoubleSide,
      vertexShader: `attribute vec3 asse; varying vec2 vUv; void main(){ vUv=uv; vec3 l=normalize(cross(asse,cameraPosition-position)+vec3(1e-6)); gl_Position=projectionMatrix*viewMatrix*vec4(position+l*uv.x*${LARGO.toFixed(3)},1.); gl_Position.z-=.0006*gl_Position.w; }`,
      fragmentShader: `varying vec2 vUv; uniform float corre; uniform float forte; void main(){ float x=abs(vUv.x), y=vUv.y, capi=smoothstep(0.,.18,y)*smoothstep(1.,.86,y), punto=exp(-pow((y-corre)*3.2,2.)); float a=(smoothstep(.30,.0,x)*(.45+.55*punto)+exp(-x*x*7.)*punto*.45)*capi*forte; gl_FragColor=vec4(vec3(1.9,1.98,2.1),min(a,1.));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        ${copre(0.6)} }` }));
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 12; scena.add(this.mesh);
  }
  accendi(t: number) { if (t - this.da > DURA * 1.6) this.da = t; }
  /** da: dove comincia la lama (l'elsa); punta: dove finisce */
  passo(t: number, da: THREE.Vector3, punta: THREE.Vector3) {
    const u = (t - this.da) / DURA; this.mesh.visible = u >= 0 && u < 1; if (!this.mesh.visible) return; this.corre.value = 0.1 + 1.0 * u; this.forte.value = Math.min(1, u * 5 + 0.35) * Math.min(1, (1 - u) * 3);
    for (let i = 0; i < 4; i++) { const p = i < 2 ? da : punta; this.pos.setXYZ(i, p.x, p.y, p.z); this.asse.setXYZ(i, punta.x - da.x, punta.y - da.y, punta.z - da.z); } this.pos.needsUpdate = this.asse.needsUpdate = true;
  }
}
