// Fuoco della forgia: tre strati di lingue a profondità diverse, letto di braci che respira, faville che volano su e una luce calda che trema.
import * as THREE from 'three';
import { GLSL_RUMORE, uniformi } from './materiali.ts';
import type { Qualita } from '../grafica/qualita.ts';

export function creaFuochi(punti: THREE.Vector3[], q: Qualita) {
  const gruppo = new THREE.Group(); const g = new THREE.PlaneGeometry(1.08, 1.22, 1, 6).translate(0, 0.45, 0), strati = q === 'bassa' ? 1 : 3;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uTempo: uniformi.uTempo, fase: { value: 0 } },
    vertexShader: 'varying vec2 u; varying float f; void main(){ u=uv; vec4 c=modelMatrix*vec4(0.,0.,0.,1.); f=c.x*3.7+c.z*5.1; vec3 d=normalize(cameraPosition-c.xyz); vec3 s=normalize(vec3(d.z,0.,-d.x)); float k=length(modelMatrix[0].xyz); vec3 p=c.xyz+s*position.x*k+vec3(0.,position.y*k,0.)+vec3(d.x,0.,d.z)*.25; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
    fragmentShader: /* glsl */`varying vec2 u; varying float f; uniform float uTempo; ${GLSL_RUMORE}
void main(){ vec2 p=vec2(u.x*2.-1.,u.y); float t=uTempo*1.9; float n=rum(vec2(p.x*3.2+f,p.y*2.6-t*1.5))*.6+rum(vec2(p.x*7.-f,p.y*5.5-t*2.6))*.4; float lin=smoothstep(.12,.88,rum(vec2(p.x*5.4+9.+f,t*.8))); p.x+=(rum(vec2(p.y*2.3+f,t*.9))-.5)*.55*p.y;
 float alt=(1.-pow(abs(p.x)/.86,2.))*(.18+.80*lin); float x=(alt-p.y)*2.1+(n-.52)*1.9*smoothstep(.0,.35,p.y+.1)+.12; x*=smoothstep(1.,.75,abs(p.x))*smoothstep(0.,.05,p.y)*smoothstep(1.,.70,p.y); float a=smoothstep(.05,.42,x);
 vec3 c=mix(vec3(.34,.022,.002),vec3(.80,.125,.008),smoothstep(.12,.70,x)); c=mix(c,vec3(1.10,.40,.045),smoothstep(.70,1.45,x)); gl_FragColor=vec4(c*a*${strati > 1 ? '.62' : '1.'},1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` });
  // faville: un punto ciascuna, il moto è tutto nello shader
  const n = q === 'bassa' ? 10 : 34, semi = new Float32Array(n * 3).map(() => Math.random()), gf = new THREE.BufferGeometry(); gf.setAttribute('position', new THREE.BufferAttribute(semi, 3));
  const mf = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTempo: uniformi.uTempo },
    vertexShader: 'uniform float uTempo; varying float v; void main(){ vec3 s=position; float e=fract(uTempo*(.35+.45*s.y)+s.z*7.); vec3 p=vec3((s.x-.5)*.75,.1+e*(1.0+1.3*s.z),(s.z-.5)*.45); p.x+=sin(uTempo*3.1+s.y*20.)*.16*e+.25*e*e; p.z+=cos(uTempo*2.3+s.x*20.)*.16*e; v=(1.-e)*smoothstep(0.,.08,e); vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=(14.+16.*s.x)/max(.6,-m.z)*(.5+.5*v); }',
    fragmentShader: `varying float v; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.1,d)*v; gl_FragColor=vec4(vec3(1.6,.55,.08)*a,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  // letto di braci: crepe incandescenti che respirano
  const mb = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTempo: uniformi.uTempo }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 u; uniform float uTempo; ${GLSL_RUMORE}\nvoid main(){ vec2 p=u*2.-1.; float r=length(p); float c=abs(rum(p*5.)-.5)+.5*abs(rum(p*11.+3.)-.5); float b=smoothstep(.30,.02,c)*(.55+.45*rum(p*2.+uTempo*.7)); vec3 k=mix(vec3(.55,.05,.004),vec3(1.7,.62,.10),b)*(b*1.2+.25)*smoothstep(1.,.45,r); gl_FragColor=vec4(k,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  const luci: THREE.PointLight[] = [], gb = new THREE.PlaneGeometry(1.15, 0.95).rotateX(-Math.PI / 2);
  for (const p of punti) {
    for (let k = 0; k < strati; k++) { const a = new THREE.Mesh(g, m); a.position.copy(p); a.position.y -= 0.18; a.position.x += [0, -0.2, 0.22][k]; a.position.z += [0, 0.12, -0.12][k]; a.scale.setScalar([1, 0.72, 0.62][k]); a.frustumCulled = false; a.renderOrder = 20 + k; gruppo.add(a); }
    const fa = new THREE.Points(gf, mf); fa.position.copy(p); fa.frustumCulled = false; fa.renderOrder = 23; const br = new THREE.Mesh(gb, mb); br.position.copy(p); br.position.y -= 0.12; br.renderOrder = 19; gruppo.add(fa, br);
    if (q !== 'bassa') { const l = new THREE.PointLight(new THREE.Color(1, 0.46, 0.14), 4.5, 8, 1.8); l.position.copy(p); l.position.y += 0.55; gruppo.add(l); luci.push(l); }
  }
  return { gruppo, aggiorna(t: number, cam: THREE.Vector3) { luci.forEach((l, i) => { l.intensity = 6.5 * (0.84 + 0.10 * Math.sin(t * 9.1 + i) + 0.08 * Math.sin(t * 15.7) + 0.05 * Math.sin(t * 27.3)); }); gruppo.visible = cam.distanceTo(punti[0]) < 90; } };
}
