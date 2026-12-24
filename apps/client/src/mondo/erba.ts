// Erba a ciuffi: una sola chiamata di disegno. I ciuffi stanno in un tappeto che si ripete attorno al giocatore; altezza e densità arrivano dal terreno.
import * as THREE from 'three';
import { GLSL_FOSCHIA, GLSL_RUMORE, GLSL_VENTO, uniformi } from './materiali.ts';
import type { Qualita } from '../grafica/qualita.ts';

const QUANTI: Record<Qualita, [number, number]> = { bassa: [0, 0], media: [13000, 20], alta: [42000, 30], ultra: [80000, 42] };

export function creaErba(q: Qualita, pesi: THREE.Texture, altezze: THREE.Texture, lato: number): THREE.Mesh | null {
  const [n, raggio] = QUANTI[q]; if (!n) return null;
  let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  // un ciuffo = 6 fili, ogni filo 3 triangoli piegati verso fuori
  const p: number[] = [], t: number[] = [], ix: number[] = [];
  for (let f = 0; f < 6; f++) { const a = r() * 6.283, d = 0.02 + r() * 0.10, l = 0.07 + r() * 0.12, w = 0.006 + r() * 0.005, pg = 0.04 + r() * 0.10, cx = Math.cos(a) * d, cz = Math.sin(a) * d, o = a + (r() - 0.5) * 1.6, dx = Math.cos(o), dz = Math.sin(o), k = p.length / 3;
    for (const [h, b, g] of [[0, 1, 0], [0.55, 0.8, 0.35], [1, 0, 1]] as const) for (const sg of b ? [-1, 1] : [0]) { p.push(cx + dx * pg * g - dz * w * b * sg, l * h * (1 - 0.15 * g), cz + dz * pg * g + dx * w * b * sg); t.push(h, f / 6); }
    ix.push(k, k + 1, k + 2, k + 2, k + 1, k + 3, k + 2, k + 3, k + 4); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, k) => (k % 3 === 1 ? 1 : 0)), 3)); g.setIndex(ix);
  const i = new Float32Array(n * 4); for (let k = 0; k < n; k++) { i[k * 4] = r() * raggio * 2; i[k * 4 + 1] = r() * raggio * 2; i[k * 4 + 2] = r() * 6.283; i[k * 4 + 3] = r(); } g.setAttribute('ist', new THREE.InstancedBufferAttribute(i, 4)); g.instanceCount = n;
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, uniformi, { uPesi: { value: pesi }, uAlt: { value: altezze } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 ist; uniform sampler2D uPesi,uAlt; uniform vec3 uGiocatore; uniform vec3 uCam; varying vec3 vP; varying vec4 vE; ${GLSL_VENTO}${GLSL_RUMORE}`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);')
      .replace('#include <begin_vertex>', `float R=${raggio.toFixed(1)}; vec2 c=uGiocatore.xz; vec2 q=mod(ist.xy-c,2.*R)-R; vec2 b=c+q; vec4 w=texture2D(uPesi,b/${lato.toFixed(1)}+.5); float mac=rum(b*.55)*.6+rum(b*1.9)*.4;
float viva=smoothstep(.38,.72,w.r+(mac-.5)*.55)*step(w.g,.2); float dd=length(q)/R; float sc=viva*(1.-smoothstep(.72,1.,dd))*(.55+.85*ist.w)*(.7+.75*mac); if(ist.w>viva+.12) sc=0.;
float ca=cos(ist.z),sa=sin(ist.z); vec3 transformed=position*vec3(1.+.5*dd,1.,1.+.5*dd)*sc; transformed.xz=mat2(ca,sa,-sa,ca)*transformed.xz; transformed.xz+=b; transformed.y+=texture2D(uAlt,b/${lato.toFixed(1)}+.5).r-.015;
vec2 vg=transformed.xz-uGiocatore.xz; float pie=(1.-smoothstep(.25,.75,length(vg)))*uv.x; transformed.xz+=normalize(vg+1e-4)*pie*.18; transformed.y-=pie*.10; transformed+=vento(transformed,uv.x*uv.x*.13); vP=transformed; vE=vec4(uv.x,ist.w,mac,w.r);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP; varying vec4 vE; ${GLSL_FOSCHIA}`)
      .replace('#include <map_fragment>', 'vec3 a=mix(vec3(.120,.135,.022),vec3(.215,.215,.042),vE.y); a=mix(a,vec3(.30,.24,.09),smoothstep(.74,.95,vE.y)); diffuseColor.rgb=a*(.42+1.05*vE.x)*(.8+.4*vE.z);')
      .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal; float faceDirection=1.;')
      .replace('#include <opaque_fragment>', 'outgoingLight=foschia(outgoingLight,vP);\n#include <opaque_fragment>'); };
  const e = new THREE.Mesh(g, m); e.frustumCulled = false; e.receiveShadow = true; e.matrixAutoUpdate = false; e.name = 'erba'; return e;
}
