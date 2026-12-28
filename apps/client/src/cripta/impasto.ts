// Di che cosa è fatto il forziere: forme fuse in un disegno solo, con la luce già cotta nei vertici. Nessun file nuovo da scaricare: trame del mondo, tinte da qui.
import * as THREE from 'three';
import type { Qualita } from '../grafica/qualita.ts';
import { GLSL_RUMORE, STRATI, uniformi } from '../mondo/materiali.ts';

export type V3 = [number, number, number];
export const S = (n: (typeof STRATI)[number]) => STRATI.indexOf(n), rad = Math.PI / 180;
/** di che cosa è fatto un pezzo, oltre alla trama. Gli ultimi fanno luce da soli */
export const TONI = { pietra: 0, rosso: 1, osso: 2, oro: 3, ferro: 4, nero: 5, cera: 6, blu: 7, viola: 8, gelo: 9, verde: 10 } as const;
export type Tono = keyof typeof TONI;
/** tutto quello che sta fermo: vertici in metri, disegno, strato della pietra, tinta e luce */
export class Impasto {
  /** da qui in avanti i pezzi sono fatti di questo */ tono: Tono = 'pietra';
  /** 1 = in piena luce, 0 = in fondo a una nicchia */ aria = 1;
  p: number[] = []; n: number[] = []; u: number[] = []; s: number[] = []; ix: number[] = [];
  forma(g: THREE.BufferGeometry, m: THREE.Matrix4, strato: number, tinta: number, scala = 0.5) {
    const base = this.p.length / 3, p = g.attributes.position!, n = g.attributes.normal!, v = new THREE.Vector3(), w = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); w.fromBufferAttribute(n, i); const a = Math.abs(w.x), b = Math.abs(w.y), c = Math.abs(w.z), [u, q] = b > a && b > c ? [v.x, v.z] : a > c ? [v.z, -v.y] : [v.x, -v.y]; v.applyMatrix4(m); w.applyMatrix3(nm).normalize(); this.p.push(v.x, v.y, v.z); this.n.push(w.x, w.y, w.z); this.u.push(u * scala + m.elements[12]! * 0.31, q * scala + m.elements[14]! * 0.17); this.s.push(strato, tinta, this.aria, TONI[this.tono]); }
    const ix = g.index; if (ix) for (let i = 0; i < ix.count; i++) this.ix.push(base + ix.getX(i)); else for (let i = 0; i < p.count; i++) this.ix.push(base + i); g.dispose();
  }
  chiudi(luce: (x: number, y: number, z: number, n: V3) => V3): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), q = this.p.length / 3, l = new Float32Array(q * 3); for (let i = 0; i < q; i++) { const c = luce(this.p[i * 3]!, this.p[i * 3 + 1]!, this.p[i * 3 + 2]!, [this.n[i * 3]!, this.n[i * 3 + 1]!, this.n[i * 3 + 2]!]), o = this.s[i * 4 + 2]!; l.set([c[0] * o, c[1] * o, c[2] * o], i * 3); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('pietra', new THREE.Float32BufferAttribute(this.s, 4)); g.setAttribute('luce', new THREE.BufferAttribute(l, 3)); g.setIndex(this.ix); g.computeBoundingSphere(); return g;
  }
}
/** le stesse trame del mondo, più la luce cotta e il buio in fondo */
export function materiale(q: Qualita): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: 0.35 });
  m.onBeforeCompile = (s) => {
    for (const k of ['uCol', 'uRil', 'uTempo'] as const) s.uniforms[k] = uniformi[k];
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 pietra; flat varying float vT0; attribute vec3 luce; varying vec2 vU; varying vec3 vLuce; varying vec3 vQ; varying vec2 vT; flat varying float vS;')
      .replace('#include <begin_vertex>', 'vec3 transformed=position; vU=uv; vLuce=luce; vS=pietra.x; vT0=pietra.w; vT=pietra.yz; vQ=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
precision highp sampler2DArray; uniform sampler2DArray uCol; uniform sampler2DArray uRil; uniform float uTempo; varying vec2 vU; varying vec3 vLuce; varying vec3 vQ; varying vec2 vT; flat varying float vS; flat varying float vT0; float occ, lustro; vec3 acceso; ${GLSL_RUMORE}
vec3 piega(vec3 N, vec3 P, vec2 uv, vec2 xy, float forza){ vec3 q0=dFdx(P), q1=dFdy(P); vec2 s0=dFdx(uv), s1=dFdy(uv); vec3 a=cross(q1,N), b=cross(N,q0); vec3 T=a*s0.x+b*s1.x, B=a*s0.y+b*s1.y; float m=max(dot(T,T),dot(B,B)); float k=m==0.?0.:inversesqrt(m); vec2 n=(xy*2.-1.)*forza; n.y=-n.y; float z=sqrt(max(.05,1.-min(dot(n,n),.95))); return normalize(T*k*n.x+B*k*n.y+N*z); }`)
      .replace('#include <map_fragment>', `vec3 k=vec3(vU,vS); vec4 ril=texture(uRil,k); vec3 cc=texture(uCol,k).rgb*(.42+1.16*vT.x); float g1=rum(vQ.xz*.55+vQ.y*.7), g2=rum(vQ.zx*2.7+vQ.y*2.1);
cc=mix(vec3(dot(cc,vec3(.333))),cc,.55)*mix(vec3(.80,.84,.92),vec3(1.02,.98,.92),g1)*(.72+.42*g1+.16*g2); cc=mix(cc,cc*vec3(.55,.66,.52),smoothstep(.55,.8,g2*.5+g1*.6)*.55); diffuseColor.rgb=cc; occ=ril.a*(.35+.65*vT.y); lustro=0.; acceso=vec3(0.);
if(vT0>.5){ float l=dot(texture(uCol,k).rgb,vec3(.333)); int i=int(vT0+.5); if(i==1||i==7) l=.13+.15*rum(vQ.xz*1.3+vQ.y*1.9)+.05*sin((vU.x+vU.y)*95.)*sin((vU.x-vU.y)*95.); vec3 t=i==1?vec3(.17,.012,.018):i==2?vec3(.60,.49,.32):i==3?vec3(.72,.40,.11):i==4?vec3(.13,.14,.17):i==5?vec3(.012):i==6?vec3(.82,.70,.50):i==7?vec3(.05,.11,.30):i==8?vec3(.62,.30,1.):i==9?vec3(.25,.62,1.):vec3(.25,1.,.62);
 cc=t*(.42+1.7*l)*(.5+1.*vT.x)*(.75+.35*g1); if(i>7){ acceso=t*(.45+1.5*vT.x)*(.86+.14*sin(uTempo*1.3+vQ.x)); cc*=.2; } if(i==3&&abs(vS-${S('intonaco')}.)>.5) lustro=1.; /* l'oro ricamato sul telo non luccica */ if(i==4) lustro=.6; } diffuseColor.rgb=cc;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(ril.b*(1.-.62*lustro),.24,1.);')
      .replace('#include <normal_fragment_maps>', `normal=piega(normal,-vViewPosition,k.xy,ril.rg,${q === 'bassa' ? '.8' : '1.2'});`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=acceso+cc*vLuce*(.35+.65*occ)*(.94+.06*sin(uTempo*7.3+vQ.x*.6)*sin(uTempo*4.1+vQ.z*.5))*(.62+.55*clamp(dot(normal,normalize((viewMatrix*vec4(.25,.8,.3,0.)).xyz))*.5+.5,0.,1.));')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=occ; reflectedLight.indirectSpecular*=occ*occ;')
      .replace('#include <opaque_fragment>', 'outgoingLight=mix(outgoingLight,vec3(.0035,.0048,.0085),1.-exp(-pow(length(vViewPosition)*.0165,1.6)));\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'cripta-' + q; return m;
}
