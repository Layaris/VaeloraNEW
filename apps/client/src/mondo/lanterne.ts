// Le luci della notte: alone attorno a lanterne e falò, chiazza calda per terra (un disegno solo per tutte), e poche luci vere che seguono l'eroe da una lanterna all'altra.
import * as THREE from 'three';
import { POSE, POSE_TERRE } from '@vaelora/mappe';
import type { Qualita } from '../grafica/qualita.ts';
import { GLSL_RUMORE, uniformi } from './materiali.ts';

interface Lume { x: number; y: number; z: number; /** altezza della fiamma da terra */ h: number; r: number; fuoco: boolean }
/** telefoni: niente luci vere, bastano alone e chiazza (docs/20: al massimo tre luci vive) */ const LUCI: Record<Qualita, number> = { bassa: 0, media: 1, alta: 2, ultra: 3 };

export function creaLanterne(q: Qualita, altezza: (x: number, z: number) => number) {
  const lumi: Lume[] = []; for (const p of [...POSE, ...POSE_TERRE]) { const s = p.s ?? 1; if (p.m === 'lanterna') lumi.push({ x: p.x, z: p.z, y: altezza(p.x, p.z), h: 2.18 * s, r: 5.2, fuoco: false }); else if (p.m === 'falo') lumi.push({ x: p.x, z: p.z, y: altezza(p.x, p.z), h: 0.55, r: 7, fuoco: true }); }
  // di notte le case abitate e la fucina scaldano la terra attorno: solo la chiazza, senza alone e senza luce viva
  const CALDE: Record<string, number> = { casa_alta: 11, padiglione: 9.5, casa_bassa: 8 }, case_: Lume[] = POSE.filter((p) => CALDE[p.m]).map((p) => ({ x: p.x, z: p.z, y: 0, h: 0, r: CALDE[p.m] * (p.s ?? 1), fuoco: false }));
  const P: number[] = [], A: number[] = [], I: number[] = [], L = 6;
  for (const l of [...lumi, ...case_]) { let o = P.length / 3; const fase = (l.x * 3.1 + l.z * 1.7) % 6.28;
    for (let j = 0; j <= L; j++) for (let i = 0; i <= L; i++) { const u = i / L * 2 - 1, v = j / L * 2 - 1, x = l.x + u * l.r, z = l.z + v * l.r; P.push(x, altezza(x, z) + 0.05, z); A.push(u, v, 0, fase); } for (let j = 0; j < L; j++) for (let i = 0; i < L; i++) { const a = o + j * (L + 1) + i; I.push(a, a + L + 1, a + 1, a + 1, a + L + 1, a + L + 2); }
    if (!l.h) continue; o = P.length / 3; const g = l.fuoco ? 2.3 : 1.25; for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { P.push(l.x, l.y + l.h + (l.fuoco ? 0.35 : 0), l.z); A.push(u, v, g, fase); } I.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('lume', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(I);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { uTempo: uniformi.uTempo, uNotte: uniformi.uNotte, uCoperto: uniformi.uCoperto, uNebbia: uniformi.uNebbia, terra: { value: LUCI[q] ? 0.40 : 1 } },
    vertexShader: 'attribute vec4 lume; varying vec4 vL; varying vec3 vP; varying float vD; void main(){ vL=lume; vP=position; vec4 v=viewMatrix*vec4(position,1.); if(lume.z>.01){ v.xy+=lume.xy*lume.z; v.z+=.35; } vD=-v.z; gl_Position=projectionMatrix*v; }',
    fragmentShader: `varying vec4 vL; varying vec3 vP; varying float vD; uniform float uTempo,uNotte,uCoperto,terra; uniform vec4 uNebbia; ${GLSL_RUMORE}
void main(){ float r=length(vL.xy), a=max(0.,1.-r), tr=.90+.07*sin(uTempo*7.3+vL.w)+.05*sin(uTempo*12.7+vL.w*2.3), k=max(uNotte,.35*uCoperto*step(.01,vL.z)); vec3 c;
if(vL.z<.01){ float gr=rum(vP.xz*2.2)*.5+rum(vP.xz*7.)*.5; a=max(0.,1.-r*(1.+gr*.30)); c=vec3(.50,.215,.058)*a*a*a*(4.-3.*a)*(.55+.75*gr)*terra; /* cala dolce fino a zero: sul telefono il colore si somma già corretto, e con una curva più ripida si vedeva l'orlo */ } else { float n=vD*uNebbia.a; c=vec3(.95,.44,.13)*(pow(a,2.2)*.34+pow(a,7.)*.55)*(1.+n*1.5)*exp(-n*n*.35); }
gl_FragColor=vec4(c*tr*k,1.); // niente curva dei toni: su una luce che si somma darebbe un velo anche dove è nera, e si vede il quadrato
#include <colorspace_fragment>
}` });
  const rete = new THREE.Mesh(g, m); rete.name = 'lumi'; rete.frustumCulled = false; rete.matrixAutoUpdate = false; rete.renderOrder = 7; rete.visible = false; const gruppo = new THREE.Group(); gruppo.add(rete);
  const vive = Array.from({ length: LUCI[q] }, () => { const luce = new THREE.PointLight(new THREE.Color(1, 0.52, 0.19), 0, 15, 1.5); luce.position.set(0, -50, 0); gruppo.add(luce); return { luce, di: null as Lume | null, k: 0 }; });
  return {
    gruppo,
    /** accende con la notte; ogni luce viva resta alla sua lanterna finché serve, poi si spegne piano e passa a un'altra */
    aggiorna(dt: number, tempo: number, notte: number, x: number, z: number) {
      rete.visible = notte > 0.01 || uniformi.uCoperto.value > 0.1; if (!vive.length) return;
      const d = (l: Lume) => Math.hypot(l.x - x, l.z - z), vicini = notte > 0.02 ? lumi.filter((l) => d(l) < 30).sort((a, b) => d(a) - d(b)).slice(0, vive.length) : [];
      for (const v of vive) { const tiene = v.di !== null && vicini.includes(v.di); v.k = Math.max(0, Math.min(1, v.k + (tiene ? dt : -dt) / 0.7)); if (v.k === 0 && !tiene) { v.di = vicini.find((l) => !vive.some((w) => w.di === l)) ?? null; if (v.di) v.luce.position.set(v.di.x, v.di.y + v.di.h + (v.di.fuoco ? 0.5 : 0.1), v.di.z); }
        v.luce.intensity = v.di ? (v.di.fuoco ? 26 : 17) * v.k * notte * (0.92 + 0.05 * Math.sin(tempo * 7.3) + 0.04 * Math.sin(tempo * 13.1)) : 0; }
    },
    libera() { g.dispose(); m.dispose(); },
  };
}
