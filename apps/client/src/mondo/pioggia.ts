// Pioggia e lucciole: un volume di particelle che segue la camera, tutto il moto è nello shader. Una goccia su quattro è lo schizzo per terra.
import * as THREE from 'three';
import type { Qualita } from '../grafica/qualita.ts';
import { GLSL_RUMORE, uniformi } from './materiali.ts';

const GOCCE: Record<Qualita, number> = { bassa: 320, media: 1000, alta: 2200, ultra: 4000 }, LUCCIOLE: Record<Qualita, number> = { bassa: 24, media: 50, alta: 90, ultra: 130 };
const semi = (n: number) => { let s = 77; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; return new THREE.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, r), 4); };
const quadri = (n: number) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3]); g.setAttribute('seme', semi(n)); g.instanceCount = 0; return g; };

export function creaPioggia(q: Qualita, altezze: THREE.Texture, lato: number, pesi: THREE.Texture) {
  const gruppo = new THREE.Group(), gp = quadri(GOCCE[q]), gl = quadri(LUCCIOLE[q]), L = lato.toFixed(1);
  const mp = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTempo: uniformi.uTempo, uCam: uniformi.uCam, uAlt: { value: altezze }, uLuce: uniformi.uLuce, uPioggia: uniformi.uPioggia, uNotte: uniformi.uNotte },
    vertexShader: `attribute vec4 seme; uniform float uTempo,uPioggia; uniform vec3 uCam; uniform sampler2D uAlt; varying vec3 vG; varying float vT;
void main(){ vec3 B=vec3(26.,15.,26.), ven=vec3(1.7,-15.5-4.*seme.w,1.1); vec2 av=-vec2(viewMatrix[0][2],viewMatrix[2][2])*7.; vec3 c=uCam+vec3(av.x,0.,av.y); vec3 p; vG=vec3(position.xy,1.);
if(seme.w<.25){ float t=uTempo*(2.6+seme.y)+seme.x*17., giro=floor(t); vT=1.; vec2 s=fract(seme.xz+vec2(giro*.618,giro*.414)); p.xz=c.xz+mod(s*B.xz-c.xz,B.xz)-B.xz*.5; p.y=texture2D(uAlt,p.xz/${L}+.5).r+.03; float e=fract(t); vG.z=e; vec3 dx=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]); p+=dx*position.x*(.015+.045*e)+vec3(0.,1.,0.)*position.y*(.03+.05*e); }
else { vT=0.; p=seme.xyz*B+ven*uTempo; p=c+mod(p-c,B)-B*.5; vec3 vi=normalize(uCam-p), la=normalize(cross(ven,vi)); float d=distance(p,uCam); p+=la*position.x*(.0034+.0009*d)-normalize(ven)*position.y*(.55+.45*seme.w); vG.z=smoothstep(1.2,3.,d)*(1.-smoothstep(9.,16.,d)*.6)*step(texture2D(uAlt,p.xz/${L}+.5).r,p.y); }
gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `varying vec3 vG; varying float vT; uniform vec3 uLuce; uniform float uPioggia,uNotte; void main(){ float a; if(vT>.5){ float x=abs(vG.x); a=(1.-vG.z)*smoothstep(.22,.0,abs(vG.y-(.15+.75*(1.-x*x)*0.+.75*x*x)))*.34*(1.-smoothstep(.8,1.,x)); } else a=smoothstep(1.,.2,abs(vG.x))*smoothstep(0.,.35,vG.y)*(1.-vG.y*.75)*.30*vG.z; a*=smoothstep(0.,.5,uPioggia); if(a<.004) discard; gl_FragColor=vec4(vec3(.62,.70,.80)*(uLuce+.035*uNotte)*1.05,a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  const ml = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTempo: uniformi.uTempo, uGiocatore: uniformi.uGiocatore, uAlt: { value: altezze }, uPesi: { value: pesi }, forza: { value: 0 } },
    vertexShader: `attribute vec4 seme; uniform float uTempo; uniform vec3 uGiocatore; uniform sampler2D uAlt,uPesi; varying vec2 vG; varying float vF; ${GLSL_RUMORE}
void main(){ float t=uTempo*(.10+.08*seme.w); vec2 B=vec2(44.), s=seme.xy*B+vec2(sin(t*2.1+seme.z*40.)+.6*sin(t*5.3+seme.x*31.),cos(t*1.7+seme.w*37.)+.6*cos(t*4.1+seme.y*29.))*1.4; vec2 c=uGiocatore.xz, p=c+mod(s-c,B)-B*.5; float er=texture2D(uPesi,p/${L}+.5).r, h=texture2D(uAlt,p/${L}+.5).r; vec3 w=vec3(p.x,h+.35+1.5*seme.z+.3*sin(t*6.+seme.x*9.),p.y);
float bosco=smoothstep(.45,.62,rum(p*.05+8.)); vF=smoothstep(.45,.75,er)*bosco*pow(.5+.5*sin(uTempo*(1.1+.9*seme.z)+seme.y*63.),3.)*(1.-smoothstep(14.,21.,distance(p,c))); vG=vec2(position.x,position.y*2.-1.); vec4 v=viewMatrix*vec4(w,1.); vF*=smoothstep(3.5,6.,-v.z); v.xy+=vG*(vF>.01?.075:0.); gl_Position=projectionMatrix*v; }`,
    fragmentShader: 'varying vec2 vG; varying float vF; uniform float forza; void main(){ float r=length(vG), a=max(0.,1.-r); gl_FragColor=vec4((vec3(.62,.95,.16)*a*a*.6+vec3(1.5,1.7,.6)*pow(a,9.))*vF*forza,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const rp = new THREE.Mesh(gp, mp), rl = new THREE.Mesh(gl, ml); for (const [r, n, o] of [[rp, 'pioggia', 30], [rl, 'lucciole', 8]] as const) { r.name = n; r.frustumCulled = false; r.matrixAutoUpdate = false; r.renderOrder = o; r.visible = false; gruppo.add(r); }
  return {
    gruppo,
    aggiorna(pioggia: number, notte: number) { rp.visible = pioggia > 0.02; gp.instanceCount = Math.ceil(GOCCE[q] * Math.min(1, 0.25 + 0.75 * pioggia)); const f = notte * Math.max(0, 1 - pioggia * 4); rl.visible = f > 0.02; gl.instanceCount = LUCCIOLE[q]; ml.uniforms.forza.value = f; },
    libera() { gp.dispose(); gl.dispose(); mp.dispose(); ml.dispose(); },
  };
}
