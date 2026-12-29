// La materia degli arredi della sala: lacca, legno, bronzo, pietra, paglia, stoffa, carta. Niente immagini: ogni vertice porta colore, specie, ruvidità, metallo o luce propria (li scrive art/sorgenti/edifici/ricetta_sala.py), l'usura la mette il disegno.
import * as THREE from 'three';
import { GLSL_RUMORE, uniformi } from '../mondo/materiali.ts';

export const SPECIE = ['lacca', 'legno', 'bronzo', 'pietra', 'paglia', 'stoffa', 'carta', 'lastroni'] as const;
export interface Materia { tinta: string; specie: (typeof SPECIE)[number]; ruvido: number; /** 0..1 */ metallo?: number }
const c = new THREE.Color();
/** gli stessi dati della ricetta, per i pezzi semplici fatti qui: colore di vertice (radice) e uv divise per 32 */
export function datiMateria(m: Materia, ombra = 1): { colore: [number, number, number, number]; uv: [number, number] } { c.set(m.tinta).multiplyScalar(ombra); return { colore: [Math.sqrt(c.r), Math.sqrt(c.g), Math.sqrt(c.b), (SPECIE.indexOf(m.specie) + 0.5) / 8], uv: [m.ruvido / 32, ((m.metallo ?? 0) * 0.5) / 32] }; }

/** apre: quello che sta tra la camera e l'eroe si apre a retino, come le travi del borgo */
export function materialeLaccato(apre = false): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ fog: false, envMapIntensity: 1.7 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uGiocatore: uniformi.uGiocatore, uCam: uniformi.uCam, uTempo: uniformi.uTempo });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 color; varying vec4 vC; varying vec2 vM; varying vec3 vP;').replace('#include <begin_vertex>', 'vec3 transformed=position; vC=color; vM=uv*32.; vP=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vC; varying vec2 vM; varying vec3 vP; uniform vec3 uGiocatore; uniform vec3 uCam; uniform float uTempo; ${GLSL_RUMORE} float ruv; float met; float ombra=1.;`)
      .replace('#include <clipping_planes_fragment>', apre ? `{ vec3 e=uGiocatore+vec3(0.,1.05,0.), ab=uCam-e; float t=dot(vP.xz-e.xz,ab.xz)/max(dot(ab.xz,ab.xz),.01), d=length(vP.xz-e.xz-ab.xz*clamp(t,0.,1.)), lim=mix(1.05,1.9,smoothstep(.18,.62,t)), vis=t>.07?smoothstep(lim*.8,lim,d):1.; vis=min(vis,smoothstep(1.3,1.7,distance(vP.xz,uCam.xz)));
ivec2 b=ivec2(gl_FragCoord.xy)&3; int k=((b.x^b.y)&1)*8+(b.y&1)*4+(((b.x^b.y)>>1)&1)*2+((b.y>>1)&1); if(vis<(float(k)+.5)/16.) discard; }` : '')
      .replace('#include <map_fragment>', `vec3 k=vC.rgb*vC.rgb; int sp=int(vC.a*8.); ruv=vM.x; met=min(vM.y*2.,1.); if(vM.y>.5) met=0.; float dist=distance(vP,uCam), vic=1.-smoothstep(5.,16.,dist);
float n1=rum(vP.xz*2.1+vP.y*1.7), n2=rum(vP.xz*9.+vP.yx*7.), n3=rum(vP.xz*37.+vP.y*31.); float cu=length(fwidth(vNormal))/max(length(fwidth(vP)),1e-4), spig=smoothstep(14.,60.,cu)*vic;
if(sp==0){ k*=(.56+.24*n1+.12*(n2-.5))*mix(vec3(1.),vec3(1.04,.92,.86),n1); float us=spig*smoothstep(.40,.75,n2*.6+n3*.4)*.75+smoothstep(.70,.84,n2*.55+n3*.45)*.30*vic; k=mix(k,k*.35+vec3(.060,.032,.016),us); ruv=mix(ruv+.16*(n1-.5)+.10*(n3-.5)*vic,.72,us); } // lacca stesa a mano: dove si tocca si consuma e si vede il legno
else if(sp==1){ float ve=rum(vec2((vP.x+vP.z)*46.+n1*3.,vP.y*3.5))*.6+rum(vec2((vP.x-vP.z)*21.,vP.y*1.8))*.4; k*=.62+.70*ve; k*=1.+.35*spig; ruv+=.14*(ve-.5); }
else if(sp==2){ float ve=smoothstep(.40,.72,n1*.45+n2*.35+n3*.2)*smoothstep(.40,.60,ruv); float cavo=1.-smoothstep(.10,.34,dot(vC.rgb,vec3(.333))); ve=max(ve*.62,cavo*smoothstep(.40,.60,ruv)*.8); k*=.70+.55*n2; k=mix(k,vec3(.050,.105,.082)*(.6+.8*n3),ve); met=mix(met,.10,ve); ruv=mix(ruv+.18*(n3-.5),.88,ve); k+=k*spig*.9; ruv-=spig*.12; } // il bronzo vecchio è verde nei cavi e lucido dove passa la mano
else if(sp==3){ k*=.72+.36*n2+.24*(n3-.5); k*=1.+.25*spig; }
else if(sp==4){ float f1=rum(vec2(vP.z*9.+vP.x*7.,vP.y*78.+n2*9.)), f2=rum(vec2(vP.y*13.+vP.x*88.,vP.z*17.+n2*6.)), f3=rum(vec2(vP.z*92.+vP.y*21.,vP.x*13.)); float f=max(f1,max(f2,f3)); k*=mix(.72,.22+1.15*pow(f,1.6),.65+.35*vic)*1.2; k=mix(k,k*vec3(.84,.90,.66),smoothstep(.60,.80,n1)*.4); }
else if(sp==5){ float tr=sin((vP.x+vP.z)*620.)*sin(vP.y*620.); k*=.88+.18*n2+.12*tr*(1.-smoothstep(1.5,5.,dist)); }
else if(sp==6){ float fr=rum(vP.xy*vec2(9.,41.)+vP.z*23.); k*=(vC.b>vC.r?1.:.42)*(.86+.12*n2+.10*(fr-.5)+.08*(n3-.5)*vic); }
else { // lastroni squadrati, levigati dai passi: file sfalsate, fughe scure, ogni pietra il suo tono
 vec2 g=vP.xz/vec2(1.30,.86); float fi=floor(g.y); g.x+=fract(fi*.5)+.13*sin(fi*3.1); vec2 id=vec2(floor(g.x),fi), q=fract(g); vec2 bo=min(q,1.-q)*vec2(1.30,.86); float w=max(length(fwidth(vP.xz)),.002), b=min(bo.x,bo.y)+.006*(n3-.5), fu=1.-smoothstep(.006,.012+w,b), h=fract(sin(dot(id,vec2(12.99,78.23)))*437.58), h2=fract(h*57.3);
 k*=(.66+.62*h)*mix(vec3(1.05,.98,.90),vec3(.90,.99,1.08),h2)*(.80+.26*n1+.22*(n2-.5)+.16*(n3-.5)); float ve=abs(rum(vP.xz*1.7+h*9.+.5*n2)-.5); k=mix(k,k*1.5,smoothstep(.030,.0,ve)*.35); k*=1.-.30*smoothstep(.10,.0,b); k=mix(k,vec3(.012,.010,.008),fu*.9); ruv=mix(ruv+.22*(h2-.5)+.20*(n2-.5),.95,fu); }
diffuseColor.rgb=k;`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=met;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(ruv,.16,1.);')
      .replace('#include <normal_fragment_maps>', '{ float a=sp==0||sp==7?.035:sp==2?.09:sp==4?.55:.10; vec3 r=vec3(rum(vP.xz*(sp==4?60.:13.)+vP.y*17.),rum(vP.zy*(sp==4?60.:13.)+vP.x*17.),rum(vP.yx*(sp==4?60.:13.)+vP.z*17.))-.5; normal=normalize(normal+(viewMatrix*vec4(r,0.)).xyz*a*(.3+.7*vic)); }')
      .replace('#include <emissivemap_fragment>', 'if(vM.y>.5){ float e=(vM.y-.5)*2.; vec3 nv=normalize(vNormal); float fr=abs(dot(nv,normalize(vViewPosition))); totalEmissiveRadiance+=sp==5?vec3(0.):diffuseColor.rgb*e*(diffuseColor.r>diffuseColor.b*3.?(vC.g>.5?1.5:mix(1.1,3.7,fr*fr)):2.3); }');
  };
  m.customProgramCacheKey = () => 'laccato-' + apre; return m;
}
