// Quello che nel campo delle Tre Torri si muove: il segno della squadra sotto i piedi di ognuno, il cerchio di ogni torre che si riempie, le fiamme. Tutto a copie: pochi disegni anche in centosessanta.
import * as THREE from 'three';
import type { Squadra } from '@vaelora/protocol';
import { GLSL_RUMORE, uniformi } from '../mondo/materiali.ts';
import { COLORE_SQUADRA, LIBERA } from './squadra.ts';

const FINE = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
/** colori un po' più accesi che nell'interfaccia: qui passano dalla luce */ const LUCE = (h: string, k = 1.25) => new THREE.Color(h).multiplyScalar(k);
const COL = [LUCE(COLORE_SQUADRA[0]), LUCE(COLORE_SQUADRA[1])], NESSUNO = LUCE(LIBERA, 0.7);

/** triangolo per i Falchi, quadrato per gli Orsi, sotto i piedi di ogni giocatore; il mio ha la riga doppia */
export function segniAiPiedi(quanti: number) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3)); g.setIndex([0, 2, 1, 0, 3, 2]); const dove = new THREE.InstancedBufferAttribute(new Float32Array(quanti * 4), 4); dove.setUsage(THREE.DynamicDrawUsage); g.setAttribute('dove', dove); const pende = new THREE.InstancedBufferAttribute(new Float32Array(quanti * 2), 2); pende.setUsage(THREE.DynamicDrawUsage); g.setAttribute('pende', pende); g.instanceCount = 0;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, uniforms: { a: { value: COL[0] }, b: { value: COL[1] } },
    // dove.w: 0 e 1 le squadre, +2 = sono io
    vertexShader: 'attribute vec4 dove; attribute vec2 pende; varying vec2 u; varying vec2 g; flat varying float q; void main(){ u=position.xz*1.3; q=dove.w; g=dove.xz+position.xz; vec3 p=position*1.05; p.y=dot(p.xz,pende); gl_Position=projectionMatrix*viewMatrix*vec4(dove.xyz+p,1.); }',
    fragmentShader: `varying vec2 u; varying vec2 g; flat varying float q; uniform vec3 a; uniform vec3 b;
float tri(vec2 p){ return max(p.y-.62,max(dot(p,vec2(.866,-.5)),dot(p,vec2(-.866,-.5)))-.62); } float qua(vec2 p){ vec2 d=abs(p)-.82; return max(d.x,d.y); }
${GLSL_RUMORE}
void main(){ float io=step(1.5,q), s=q-2.*io, d=s<.5?tri(u):qua(u), w=fwidth(d)+.003; // non un adesivo: un filo di luce posato sull'erba, consumato qua e là, con un alone tenue. La forma dice la squadra anche senza colori
 float n=rum(g*6.)*.6+rum(g*17.)*.4, vivo=mix(.45,1.,smoothstep(.30,.62,n)), r0=abs(d+.07), riga=smoothstep(.030+w,.030,r0)*vivo, alone=exp(-r0*13.)*.42, due=io*smoothstep(.016+w,.016,abs(d+.20))*.75*vivo, nero=smoothstep(.10+w*2.,.045,r0)*.42; vec3 c=s<.5?a:b; float dentro=smoothstep(0.,-.35,d)*.05, luce=max(riga,due), al=max(max(luce,alone),max(nero,dentro)); if(al<.01) discard; gl_FragColor=vec4(mix(c*.18,c*(1.+.35*riga),clamp(max(luce,alone*1.5)/(al+.001),0.,1.)),al*.92);${FINE}}` });
  const rete = new THREE.Mesh(g, m); rete.frustumCulled = false; rete.renderOrder = 6; rete.name = 'segni_squadra'; let n = 0;
  return { rete, ricomincia() { n = 0; }, /** dx, dz: quanto sale il terreno per metro, così il segno resta appoggiato anche sui pendii */ metti(x: number, y: number, z: number, s: Squadra, mio: boolean, dx = 0, dz = 0) { if (n < quanti) pende.setXY(n, dx, dz), dove.setXYZW(n++, x, y + 0.07, z, s + (mio ? 2 : 0)); }, chiudi() { g.instanceCount = n; rete.visible = n > 0; dove.clearUpdateRanges(); dove.addUpdateRange(0, n * 4); dove.needsUpdate = true; pende.clearUpdateRanges(); pende.addUpdateRange(0, n * 2); pende.needsUpdate = true; } };
}

/** il cerchio di una torre, steso sul terreno: si riempie in giro con il colore di chi la sta prendendo */
export function cerchioTorre(x: number, z: number, raggio: number, altezza: (x: number, z: number) => number, /** dove passa l'acqua la riga si interrompe */ acqua: (x: number, z: number) => boolean = () => false) {
  const N = 144, p: number[] = [], u: number[] = [], ix: number[] = []; for (let i = 0; i <= N; i++) for (const [k, r] of [raggio - 1.15, raggio].entries()) { const a = (i / N) * Math.PI * 2, X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r; p.push(X, altezza(X, Z) + 0.09, Z); u.push(i / N, k); if (i < N && !k && ![0, 0.5, 1].some((m) => { const b = ((i + m) / N) * Math.PI * 2, R = raggio - 0.5; return acqua(x + Math.sin(b) * R, z + Math.cos(b) * R); })) { const o = i * 2; ix.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, uniforms: { uTempo: uniformi.uTempo, c: { value: NESSUNO.clone() }, pieno: { value: 0 }, lite: { value: 0 }, forma: { value: 0 } },
    vertexShader: 'varying vec2 u; varying float lontano; void main(){ u=uv; lontano=smoothstep(13.,28.,distance(position,cameraPosition)); /* di lontano se ne vedevano solo pezzi bianchi fra le gobbe */ gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }',
    // la parte non ancora presa è una riga sottile; dove si litiga pulsa. La trama dice la squadra anche senza colore: punte per i Falchi, tacche dritte per gli Orsi
    fragmentShader: `varying vec2 u; varying float lontano; uniform vec3 c; uniform float pieno,lite,forma,uTempo; void main(){ float si=step(u.x,pieno+.0005), orlo=smoothstep(.70,.76,u.y), t=fract(u.x*72.), tr=forma<.5?1.:forma<1.5?step(abs(t-.5)*1.7,1.-u.y+.05):step(.22,t); float a=max(orlo*.8,si*max(tr*.85,.30)); a*=1.-lite*.35*(.5+.5*sin(uTempo*7.)); a*=1.-.90*lontano; vec3 k=mix(vec3(.62,.58,.50),c,si); gl_FragColor=vec4(k,a);${FINE}}` });
  const rete = new THREE.Mesh(g, m); rete.renderOrder = 5; rete.name = 'cerchio_torre';
  return { rete, mostra(v: number, contesa: boolean) { const s = v < 0 ? 1 : 0, U = m.uniforms; U.pieno!.value = Math.min(1, Math.abs(v)); U.forma!.value = v ? s + 1 : 0; U.lite!.value = contesa ? 1 : 0; (U.c!.value as THREE.Color).copy(v ? COL[s]! : NESSUNO); } };
}

/** fiamme a foglietto, girate verso chi guarda: bracieri e fiaccole. misura 0 = spenta */
export function fiamme(quante: number) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const dove = new THREE.InstancedBufferAttribute(new Float32Array(quante * 4), 4); dove.setUsage(THREE.DynamicDrawUsage); g.setAttribute('dove', dove); const tinta = new THREE.InstancedBufferAttribute(new Float32Array(quante * 3).fill(-1), 3); g.setAttribute('tinta', tinta); g.instanceCount = quante;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, /* copre un po' quello che ha dietro: di giorno, contro il cielo, una fiamma solo sommata sparisce */ blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, uniforms: { uTempo: uniformi.uTempo },
    vertexShader: 'attribute vec4 dove; attribute vec3 tinta; varying vec3 vT; varying vec2 u; varying float f; void main(){ vT=tinta; u=position.xy; f=float(gl_InstanceID)*3.7; vec3 d=normalize(cameraPosition-dove.xyz), s=normalize(vec3(d.z,0.,-d.x)); gl_Position=projectionMatrix*viewMatrix*vec4(dove.xyz+(s*position.x*.62+vec3(0.,position.y*1.7-.12,0.))*dove.w,1.); }',
    fragmentShader: `varying vec2 u; varying vec3 vT; varying float f; uniform float uTempo; ${GLSL_RUMORE}
void main(){ float t=uTempo*2.; vec2 p=u; p.x+=(rum(vec2(p.y*2.6+f,t*.9))-.5)*.6*p.y; float n=rum(vec2(p.x*3.+f,p.y*3.-t*1.6))*.6+rum(vec2(p.x*7.-f,p.y*6.-t*2.7))*.4; float lar=.72*mix(.50,1.,smoothstep(0.,.34,p.y)); float x=((1.-pow(min(abs(p.x)/lar,1.),2.))*.95-p.y)*2.+(n-.5)*2.3*smoothstep(0.,.4,p.y); x*=smoothstep(1.,.8,abs(p.x))*smoothstep(0.,.06,p.y)*smoothstep(1.,.8,p.y); float a=smoothstep(.05,.5,x);
 vec3 c=mix(vec3(.60,.07,.006),vec3(1.4,.42,.04),smoothstep(.1,.8,x)); c=mix(c,vec3(1.75,.95,.22),smoothstep(.95,1.9,x)); if(vT.x>=0.) c=vT*(.25+1.5*smoothstep(.1,.9,x))+vec3(1.3)*smoothstep(1.0,1.9,x); /* fuoco della squadra: il suo colore fuori, il cuore bianco */ gl_FragColor=vec4(c*a,1.);${FINE} gl_FragColor.a=a*.8;}` });
  const rete = new THREE.Mesh(g, m); rete.frustumCulled = false; rete.renderOrder = 20; rete.name = 'fiamme_guerra';
  return { rete, metti(i: number, x: number, y: number, z: number, misura: number) { dove.setXYZW(i, x, y, z, misura); dove.needsUpdate = true; }, /** del colore di una squadra; null = fuoco vero */ colora(i: number, s: Squadra | null) { if (s === null) tinta.setXYZ(i, -1, -1, -1); else tinta.setXYZ(i, COL[s]!.r, COL[s]!.g, COL[s]!.b); tinta.needsUpdate = true; } };
}
