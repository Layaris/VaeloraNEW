// Il fuoco da campo: lingue di altezze diverse con il cuore giallo che nascono dai ceppi, faville, un filo di fumo e la macchia calda sul terreno. Un solo disegno per fuoco, nessuna luce vera.
import * as THREE from 'three';
import { FUSIONE } from '../effetti/fusione.ts';
import type { Qualita } from '../grafica/qualita.ts';
import { GLSL_RUMORE, uniformi } from './materiali.ts';

let forma: THREE.BufferGeometry | null = null, corta: THREE.BufferGeometry | null = null, tinta: THREE.ShaderMaterial | null = null;
/** foglietti: [che cosa (0 lingua, 1 fumo, 2 favilla, 3 macchia a terra, 4 alone), x, y, z, largo, alto, fase]; chi sta dietro si disegna prima */
function foglietti(povero: boolean) {
  const g = new THREE.InstancedBufferGeometry(), f: number[][] = [[3, 0, 0, 0, 3.3, 3.3, 0]], caso = (k: number) => { const s = Math.sin(k * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
  for (let k = 0; k < (povero ? 2 : 6); k++) f.push([1, 0, 0.75, 0, 0.42, 0.42, k / (povero ? 2 : 6)]);
  f.push([4, 0, 0.34, 0, 2.3, 1.9, 0]);
  const alte = povero ? [0.98, 0.62, 0.7, 0.5] : [0.8, 0.66, 0.92, 0.5, 0.74, 0.42, 0.56, 0.32, 0.38]; // la più alta in mezzo, le basse ai bordi
  alte.forEach((h, k) => { const a = k * 2.4, r = k ? 0.10 + 0.034 * k : 0; f.push([0, Math.sin(a) * r, 0.02, Math.cos(a) * r, 0.30 + 0.20 * h, h, caso(k) * 9]); });
  for (let k = 0; k < (povero ? 5 : 16); k++) f.push([2, (caso(k + 20) - 0.5) * 0.5, 0.2, (caso(k + 40) - 0.5) * 0.5, 0.03 + 0.03 * caso(k + 60), 0.03, caso(k + 80)]);
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('dove', new THREE.InstancedBufferAttribute(new Float32Array(f.flatMap((q) => [q[1], q[2], q[3], q[0]])), 4)); g.setAttribute('come', new THREE.InstancedBufferAttribute(new Float32Array(f.flatMap((q) => [q[4], q[5], q[6]])), 3)); g.instanceCount = f.length; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.8, 0), 2.6); return g;
}
const materiale = () => new THREE.ShaderMaterial({ ...FUSIONE, side: THREE.DoubleSide, uniforms: { uTempo: uniformi.uTempo },
  vertexShader: /* glsl */`attribute vec4 dove; attribute vec3 come; varying vec2 u; varying vec4 v; uniform float uTempo;
void main(){ u=vec2(position.x,position.y); vec4 c=modelMatrix*vec4(0.,0.,0.,1.); float k=length(modelMatrix[0].xyz), luogo=c.x*3.7+c.z*5.1, t=uTempo+luogo, e=0.; vec3 p=dove.xyz; vec2 s=vec2(come.x*.5,come.y);
 vec3 d=cameraPosition-c.xyz, lato=normalize(vec3(d.z,0.,-d.x)), su=vec3(0.,1.,0.);
 if(dove.w<.5){ // lingua: si allunga e si accorcia a scatti morbidi, e pende dove tira l'aria
  float w=come.z; s.y*=.78+.22*sin(t*5.3+w*3.)+.12*sin(t*11.7+w*7.); s.x*=1.+.10*sin(t*7.1+w*5.); e=w; }
 else if(dove.w<1.5){ e=fract(t*.16+come.z); float a=e*2.6; p+=vec3(.10*sin(a*2.2+t*.5)+.30*e*e,a,.08*cos(a*1.7+t*.4)); s=vec2(.16+.62*e)*vec2(1.,2.); p.y-=s.x; }
 else if(dove.w<2.5){ e=fract(t*(.32+.35*come.z)+come.z*7.); p+=vec3(sin(t*2.6+come.z*20.)*.16*e+.24*e*e,e*(1.1+1.1*come.z),cos(t*2.1+come.z*31.)*.16*e); s*=1.-.6*e; }
 else if(dove.w<3.5){ e=.86+.09*sin(t*8.3)+.06*sin(t*14.1); vec4 q=modelViewMatrix*vec4(position.x*s.x,.03,(position.y-.5)*come.y,1.); gl_Position=projectionMatrix*q; vec4 z=projectionMatrix*vec4(q.xyz*(1.-.06/length(q.xyz)),1.); gl_Position.z=z.z/z.w*gl_Position.w; v=vec4(dove.w,e,luogo,t); return; }
 else { e=.86+.09*sin(t*8.3)+.06*sin(t*14.1); p.y-=s.y*.5; }
 if(dove.w>.5) su=normalize(cross(normalize(d),lato))*sign(cross(normalize(d),lato).y);
 vec3 m=c.xyz+(p+lato*position.x*s.x/1.+su*position.y*s.y)*k; if(dove.w>3.5) m-=normalize(d)*.15; v=vec4(dove.w,e,luogo,t); gl_Position=projectionMatrix*viewMatrix*vec4(m,1.); }`,
  fragmentShader: /* glsl */`varying vec2 u; varying vec4 v; ${GLSL_RUMORE}
void main(){ float t=v.w; vec3 c=vec3(0.); float a=0.; vec2 q=vec2(u.x,u.y*2.-1.); float r=length(q);
 if(v.x<.5){ // goccia che si assottiglia in alto; il bordo è mangiato da un rumore che sale
  float f=v.y*3.+v.z, y=u.y, on=(rum(vec2(y*1.7+f,t*1.5))-.5)*.95*y+sin(y*5.-t*6.+f)*.10*y; float x=u.x-on, n=rum(vec2(x*2.6+f,y*3.4-t*3.1))*.62+rum(vec2(x*6.-f,y*7.-t*5.2))*.38;
  float w=pow(smoothstep(-.10,.26,y),.7)*pow(max(0.,1.-y),.82)*.78, dentro=(w-abs(x))+(n-.55)*(.16+.55*y); float bordo=smoothstep(1.,.82,abs(u.x))*smoothstep(0.,.10,y);
  a=smoothstep(.0,.13,dentro)*bordo; float cuore=smoothstep(.16,.58,dentro+.20*(1.-y)-.10)*smoothstep(.86,.20,y);
  c=mix(vec3(.95,.10,.008),vec3(1.75,.48,.035),smoothstep(.02,.24,dentro)); c=mix(c,vec3(1.95,1.02,.19),cuore); gl_FragColor=vec4(c*a*.66,a*mix(.34,.70,cuore)); }
 else if(v.x<1.5){ float e=v.y, n=rum(q*1.6+vec2(v.z+e*3.,-t*.5))*.6+rum(q*3.7+e*5.)*.4; a=smoothstep(1.,.15,r+(n-.5)*.7)*smoothstep(.02,.22,e)*smoothstep(1.,.45,e)*.17; c=mix(vec3(.30,.20,.14),vec3(.30,.31,.33),smoothstep(0.,.35,e)); gl_FragColor=vec4(c*a,a); }
 else if(v.x<2.5){ a=smoothstep(1.,.1,r)*(1.-v.y)*smoothstep(0.,.08,v.y); gl_FragColor=vec4(vec3(2.6,.95,.16)*a,a*.4); }
 else if(v.x<3.5){ float g=exp(-r*r*5.2)*smoothstep(.95,.45,r); g*=.82+.36*(rum(q*2.4+vec2(t*.6,-t*.4))-.5); float nero=smoothstep(.74,.36,r+(rum(q*4.5+v.z)-.5)*.34)*.50; gl_FragColor=vec4(vec3(.34,.112,.022)*g*v.y*.50,nero); }
 else { float g=exp(-r*r*3.6)*smoothstep(1.,.5,r); gl_FragColor=vec4(vec3(.15,.045,.007)*g*v.y,0.); }
 if(dot(gl_FragColor,vec4(1.))<.004) discard;
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` });
/** Un fuoco da campo con la base in (0,0,0) = il terreno al centro dei ceppi. Stessa forma di creaFuochi: { gruppo, aggiorna }. suolo = altezza del terreno a (dx, dz) dal centro: la macchia calda segue la pendenza. */
export function creaFuocoCampo(q: Qualita, suolo?: (dx: number, dz: number) => number) {
  const g = q === 'bassa' ? (corta ??= foglietti(true)) : (forma ??= foglietti(false)), m = new THREE.Mesh(g, (tinta ??= materiale())), gruppo = new THREE.Group(), qui = new THREE.Vector3(); m.name = 'fuoco'; if (suolo) m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3((suolo(-1.2, 0) - suolo(1.2, 0)) / 2.4, 1, (suolo(0, -1.2) - suolo(0, 1.2)) / 2.4).normalize()); m.renderOrder = 20; m.castShadow = m.receiveShadow = false; gruppo.add(m);
  return { gruppo, aggiorna(_t: number, cam: THREE.Vector3) { m.visible = cam.distanceTo(m.getWorldPosition(qui)) < 90; } };
}
