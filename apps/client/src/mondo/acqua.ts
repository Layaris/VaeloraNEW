// Il ruscello: un nastro che segue il suo corso, con increspature disegnate dal codice, fondo che si intravede e schiuma sulle rive.
import * as THREE from 'three';
import { centroRuscello, quotaRuscello, RUSCELLO } from '@vaelora/mappe';
import { GLSL_FOSCHIA, GLSL_RUMORE, uniformi } from './materiali.ts';
import type { Qualita } from '../grafica/qualita.ts';

export function creaAcqua(q: Qualita): THREE.Mesh {
  const n = 110, p: number[] = [], u: number[] = [], ix: number[] = [], L = RUSCELLO.a - RUSCELLO.da; let lung = 0, px = 0, pz = 0;
  for (let i = 0; i <= n; i++) { const x = RUSCELLO.da + (L * i) / n, z = centroRuscello(x), dz = centroRuscello(x + 0.1) - centroRuscello(x - 0.1), l = Math.hypot(0.2, dz), nx = -dz / l, nz = 0.2 / l; if (i) lung += Math.hypot(x - px, z - pz); px = x; pz = z;
    for (const s of [-1, 0, 1]) { p.push(x + nx * s * 2.7, quotaRuscello(x) - 0.13, z + nz * s * 2.7); u.push(s, lung); } if (i < n) { const k = i * 3; ix.push(k, k + 1, k + 3, k + 3, k + 1, k + 4, k + 1, k + 2, k + 4, k + 4, k + 2, k + 5); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, k) => (k % 3 === 1 ? 1 : 0)), 3)); g.setIndex(ix); g.computeBoundingSphere();
  const m = new THREE.MeshStandardMaterial({ roughness: 0.09, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 0.55 });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, uniformi);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; varying vec2 vR;').replace('#include <begin_vertex>', 'vec3 transformed=position; vP=position; vR=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP; varying vec2 vR; uniform float uTempo; ${GLSL_FOSCHIA}${GLSL_RUMORE} float ond(vec2 q){ float t=uTempo; q+=.35*vec2(rum(q*.9-vec2(0.,t*.5)),rum(q*.8+7.)); return rum(vec2(q.x*2.6,q.y*1.0-t*1.1))*.42+rum(mat2(.8,.6,-.6,.8)*vec2(q.x*5.7,q.y*3.1-t*2.2))*.33+rum(mat2(.6,-.8,.8,.6)*vec2(q.x*12.,q.y*9.-t*4.))*.25; }`)
      .replace('#include <map_fragment>', `float riva=1.-abs(vR.x); vec2 q=vec2(vR.x*2.7,vR.y); float w0=ond(q), wx=ond(q+vec2(.06,0.)), wy=ond(q+vec2(0.,.06)); float sch=smoothstep(.72,1.02,w0+.42*smoothstep(.40,.12,riva))*(.35+.65*smoothstep(.5,.15,riva)); diffuseColor=vec4(mix(vec3(.026,.060,.052),vec3(.42,.48,.48),sch*.6),smoothstep(.02,.34,riva)*(.70+.25*sch));`)
      .replace('#include <normal_fragment_maps>', 'float k1=1.4/(1.+distance(vP,uCam)*.10); normal=normalize((viewMatrix*vec4(normalize(vec3((w0-wx)*k1,1.,(w0-wy)*k1)),0.)).xyz);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.09,.7,sch);')
      .replace('#include <opaque_fragment>', 'outgoingLight=foschia(outgoingLight,vP);\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'acqua'; const e = new THREE.Mesh(g, m); e.name = 'acqua'; e.receiveShadow = q !== 'bassa'; e.matrixAutoUpdate = false; e.renderOrder = 5; return e;
}
