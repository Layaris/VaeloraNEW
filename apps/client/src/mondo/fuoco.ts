// Fuoco della forgia: lingue che salgono, disegnate dal codice, più una luce calda che trema.
import * as THREE from 'three';
import { GLSL_RUMORE, uniformi } from './materiali.ts';
import type { Qualita } from '../grafica/qualita.ts';

export function creaFuochi(punti: THREE.Vector3[], q: Qualita) {
  const gruppo = new THREE.Group(); const g = new THREE.PlaneGeometry(1.08, 1.22, 1, 6).translate(0, 0.45, 0);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uTempo: uniformi.uTempo, fase: { value: 0 } },
    vertexShader: 'varying vec2 u; varying float f; void main(){ u=uv; vec4 c=modelMatrix*vec4(0.,0.,0.,1.); f=c.x*3.7+position.x*0.; vec3 d=normalize(cameraPosition-c.xyz); vec3 s=normalize(vec3(d.z,0.,-d.x)); vec3 p=c.xyz+s*position.x+vec3(0.,position.y,0.)+vec3(d.x,0.,d.z)*.25; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
    fragmentShader: /* glsl */`varying vec2 u; varying float f; uniform float uTempo; ${GLSL_RUMORE}
void main(){ vec2 p=vec2(u.x*2.-1.,u.y); float t=uTempo*1.9; float n=rum(vec2(p.x*3.2+f,p.y*2.6-t*1.5))*.6+rum(vec2(p.x*7.-f,p.y*5.5-t*2.6))*.4; float lin=rum(vec2(p.x*4.6+9.,t*.8)); 
 float alt=(1.-pow(abs(p.x)/.86,2.))*(.42+.62*lin); float x=(alt-p.y)*2.1+(n-.52)*1.9*smoothstep(.0,.35,p.y+.1)+.12; x*=smoothstep(1.,.75,abs(p.x))*smoothstep(0.,.05,p.y); float a=smoothstep(.05,.42,x);
 vec3 c=mix(vec3(.34,.022,.002),vec3(.80,.125,.008),smoothstep(.12,.70,x)); c=mix(c,vec3(1.10,.40,.045),smoothstep(.70,1.45,x)); gl_FragColor=vec4(c*a,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` });
  const luci: THREE.PointLight[] = [];
  for (const p of punti) { const a = new THREE.Mesh(g, m); a.position.copy(p); a.position.y -= 0.18; a.frustumCulled = false; a.renderOrder = 20; gruppo.add(a); if (q !== 'bassa') { const l = new THREE.PointLight(new THREE.Color(1, 0.46, 0.14), 4.5, 8, 1.8); l.position.copy(p); l.position.y += 0.55; gruppo.add(l); luci.push(l); } }
  return { gruppo, aggiorna(t: number, cam: THREE.Vector3) { luci.forEach((l, i) => { l.intensity = 4.5 * (0.84 + 0.10 * Math.sin(t * 9.1 + i) + 0.08 * Math.sin(t * 15.7) + 0.05 * Math.sin(t * 27.3)); }); gruppo.visible = cam.distanceTo(punti[0]) < 90; } };
}
