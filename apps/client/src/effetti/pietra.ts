// Pietra Mistica: annuncio, scia nel cielo, impatto, cratere, ondate, rottura (docs/05).
// Il momento chiave è la caduta: si vede da tutta la mappa (lezione ME4).
import * as THREE from 'three';
import { copre, FUSIONE } from './fusione.ts';
import { rumore } from '@vaelora/mappe';
import type { Effetti } from './abilita.ts';
import { BRACE, POLVERE, SCINTILLA } from './particelle.ts';

/** Colore di ogni legge: energia accesa e ombra della stessa tinta. */
export const TINTE: Record<string, [number, number, number]> = {
  branco: [0.30, 1.25, 0.28], zanna: [1.6, 0.66, 0.08], osso: [1.05, 0.95, 0.62],
};
const caso = (a: number, b: number) => a + Math.random() * (b - a);
const r3 = (x: number, y: number, z: number) => rumore(x + y * 0.71 + 40, z - y * 0.53 + 17);

/** Una scheggia di roccia a piani spezzati: ottaedro allungato, tagliato e scheggiato. */
const schegge = new Map<number, THREE.BufferGeometry>(); // tutte le Pietre hanno le stesse sei schegge: si scolpiscono una volta, non mentre la Pietra cade
function scheggia(alta: number, larga: number, seme: number): THREE.BufferGeometry { let g = schegge.get(seme); if (!g) schegge.set(seme, g = scolpisci(alta, larga, seme)); return g; }
function scolpisci(alta: number, larga: number, seme: number): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(1, 9), p = g.attributes.position, v = new THREE.Vector3();
  const piani: THREE.Vector4[] = []; // tagli netti: danno le facce grandi della roccia vera
  for (let i = 0; i < 15; i++) { const a = i * 2.399 + seme, q = Math.sin(i * 1.7 + seme * 3) * 0.75; piani.push(new THREE.Vector4(Math.cos(a), q, Math.sin(a), 0.60 + 0.26 * r3(i * 1.3 + seme, 0, i * 2.1)).normalize()); }
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize(); let r = 1.25;
    for (const w of piani) { const d = v.x * w.x + v.y * w.y + v.z * w.z; if (d > 0.02) r = Math.min(r, (w.w * 1.02) / d); }
    r *= 1 + (r3(v.x * 3 + seme, v.y * 3, v.z * 3) - 0.5) * 0.14 + (r3(v.x * 9, v.y * 9 + seme, v.z * 9) - 0.5) * 0.07;
    const t = v.y * r * 0.5 + 0.5, stretta = 1 - 0.58 * Math.pow(Math.max(0, t), 1.6);
    p.setXYZ(i, v.x * r * larga * stretta + Math.pow(Math.max(0, t), 2) * larga * 0.25 * Math.sin(seme * 5), (t - 0.12) * alta, v.z * r * larga * stretta);
  }
  g.deleteAttribute('uv'); g.computeVertexNormals(); return g;
}

const vene = { tempo: { value: 0 } };
function materialePietra(tinta: THREE.Color) {
  const u = { tinta: { value: tinta }, carica: { value: 0 }, crepe: { value: 0 }, tempo: vene.tempo };
  const m = new THREE.MeshStandardMaterial({ color: 0x2a2730, roughness: 0.62, metalness: 0.15, flatShading: true });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL; varying vec3 vNL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position; vNL=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vL; varying vec3 vNL; uniform vec3 tinta; uniform float carica; uniform float crepe; uniform float tempo;
float hh(vec3 q){ return fract(sin(dot(q,vec3(12.98,78.23,37.7)))*43758.5); } float nn(vec3 q){ vec3 i=floor(q),f=fract(q); f=f*f*(3.-2.*f); return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z); }
float vena(vec3 q){ float a=nn(q*1.5+nn(q*3.)*.8); return abs(a-.5); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
 float g1=nn(vL*5.), g2=nn(vL*23.); diffuseColor.rgb*=.55+.75*g1+.35*g2; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.28,.21),smoothstep(.55,.95,vNL.y)*.55*g1+smoothstep(.55,.0,vL.y)*.5);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=clamp(roughnessFactor+(g2-.5)*.5,.25,1.);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
 float ve=vena(vL), larga=.010+.012*crepe; float filo=smoothstep(larga,larga*.25,ve); float alone=exp(-ve*26.)*.35; float onda=.55+.45*sin(vL.y*3.-tempo*2.6+nn(vL*2.)*4.); 
 totalEmissiveRadiance+=tinta*(filo*1.35+alone)*onda*(.8+carica*1.6)*smoothstep(-.1,.5,vL.y);`);
  };
  return { m, u };
}

const FRAG_CODA = `varying vec2 vUv; varying float vBordo; uniform vec3 colore; uniform float tempo; uniform float forza;
float h(vec2 q){ return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5); } float n(vec2 q){ vec2 i=floor(q),f=fract(q); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){ float v=vUv.y; float f=n(vec2(vUv.x*12.,v*5.+tempo*9.))*.6+n(vec2(vUv.x*26.,v*9.+tempo*16.))*.4; float a=smoothstep(.25+v*.55,.75+v*.3,f)*pow(1.-v,.9)*smoothstep(0.,.03,v)*smoothstep(.0,.6,1.-vBordo)*1.6*forza;
 vec3 c=mix(vec3(1.9,.48,.05),colore,smoothstep(.0,.45,v)); if(a<.004) discard; gl_FragColor=vec4(c,min(a,1.));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 ${copre(.8)}
}`;
const FRAG_CRATERE = `varying vec2 vUv; uniform vec3 colore; uniform float tempo; uniform float forza; uniform float acceso;
float h(vec2 q){ return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5); } float n(vec2 q){ vec2 i=floor(q),f=fract(q); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){ vec2 q=vUv*2.-1.; float r=length(q),an=atan(q.y,q.x); float bruc=n(q*5.)*.6+n(q*13.)*.4; float nero=smoothstep(.98,.25,r+bruc*.42-.12)*.82;
 float rag=abs(fract(an/6.2832*9.+(n(vec2(r*4.,1.))-.5)*1.1)-.5); float crepa=smoothstep(.10*(1.-r),.0,rag)*smoothstep(1.,.35,r)*smoothstep(.12,.3,r)*step(.42,n(vec2(floor(an/6.2832*9.+(n(vec2(r*4.,1.))-.5)*1.1)*7.,3.))+.25*(1.-r));
 vec3 c=mix(vec3(.045,.036,.03),colore,crepa*acceso); float a=max(nero,crepa*.9)*forza; if(a<.01) discard; gl_FragColor=vec4(c,a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

export class PietraMistica {
  readonly radice = new THREE.Group(); private corpo = new THREE.Group(); private coda: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; private cratere: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private mat; private da = -1; private cadutaDa = 0; private tinta: THREE.Color; fase: 'nascosta' | 'cade' | 'terra' | 'rotta' = 'nascosta'; private battito = 0; private ultima = 0;
  /** da dove arriva: alta e di lato, così la scia attraversa il cielo */
  private origine = new THREE.Vector3(-85, 62, -110); readonly posto: THREE.Vector3;
  constructor(scena: THREE.Object3D, private effetti: Effetti, private altezza: (x: number, z: number) => number, x: number, z: number, legge = 'branco', private scuoti: (f: number) => void = () => {}) {
    this.tinta = new THREE.Color(...(TINTE[legge] ?? TINTE.branco)); this.mat = materialePietra(this.tinta); this.posto = new THREE.Vector3(x, altezza(x, z), z);
    const pezzi: [number, number, number, number, number, number][] = [[5.2, 1.35, 0, 0, 0.08, 1], [3.3, 0.8, 1.25, 0.3, -0.40, 2.3], [2.7, 0.74, -1.15, 0.5, 0.48, 4.1], [2, 0.62, 0.2, -1.25, 0.3, 5.7], [1.5, 0.6, -0.5, 1.45, -0.4, 7.9], [1, 0.5, 1.2, 1.4, -0.7, 9.4]];
    for (const [alta, larga, px, pz, inclina, seme] of pezzi) { const m = new THREE.Mesh(scheggia(alta, larga, seme), this.mat.m); m.position.set(px, -0.25, pz); m.rotation.set(pz * 0.28, seme, inclina); m.castShadow = m.receiveShadow = true; this.corpo.add(m); }
    const u = () => ({ colore: { value: this.tinta }, tempo: vene.tempo, forza: { value: 1 }, acceso: { value: 1 } });
    const bordo = 'varying vec2 vUv; varying float vBordo; void main(){ vUv=uv; vec3 nn=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); vBordo=1.-abs(dot(nn,normalize(-mv.xyz))); gl_Position=projectionMatrix*mv; }';
    this.coda = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 2, 46, 28, 20, true).translate(0, 20, 0), new THREE.ShaderMaterial({ vertexShader: bordo, fragmentShader: FRAG_CODA, uniforms: u(), ...FUSIONE, side: THREE.DoubleSide }));
    const gc = new THREE.PlaneGeometry(13, 13, 26, 26).rotateX(-Math.PI / 2), pc = gc.attributes.position; for (let i = 0; i < pc.count; i++) pc.setY(i, altezza(x + pc.getX(i), z + pc.getZ(i)) - this.posto.y + 0.04);
    this.cratere = new THREE.Mesh(gc, new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; vec4 q=projectionMatrix*vec4(mv.xyz*(1.-.2/length(mv.xyz)),1.); gl_Position.z=q.z/q.w*gl_Position.w; }', fragmentShader: FRAG_CRATERE, uniforms: u(), transparent: true, depthWrite: false }));
    this.cratere.renderOrder = 2; this.coda.renderOrder = 11; this.coda.frustumCulled = false; this.cratere.position.copy(this.posto); this.radice.add(this.corpo, this.coda, this.cratere); this.radice.visible = false; scena.add(this.radice);
  }
  /** t0 = tempo in cui tocca terra */
  cade(t: number, tra = 2.6) { this.fase = 'cade'; this.cadutaDa = t; this.da = t + tra; this.radice.visible = true; this.cratere.visible = false; this.coda.visible = true; }
  colpita() { this.battito = 1; }
  ondata(n: number) {
    const p = this.posto; this.battito = 1.6; this.mat.u.crepe.value = n / 7; const c2 = this.tinta.clone().multiplyScalar(0.4);
    this.effetti.forme.nasce('onda', { x: p.x, y: p.y, z: p.z, raggio: 8, durata: 0.9, colore: this.tinta, colore2: c2 }); this.effetti.forme.nasce('colonna', { x: p.x, y: p.y, z: p.z, raggio: 1.6, raggioFinale: 2.4, alto: 9, durata: 1, colore: this.tinta, colore2: c2 }); this.effetti.polvere(p.x, p.z, 16, 5, 1.2); this.scuoti(0.6);
  }
  rompi() {
    const p = this.posto; this.fase = 'rotta'; this.corpo.visible = false; this.mat.u.carica.value = 0; this.cratere.material.uniforms.acceso.value = 0.25; this.ondata(7); this.scuoti(1.4); this.effetti.lampo(p.x, p.y + 2, p.z, this.tinta, 160, 0.7);
    for (let i = 0; i < 70; i++) { const a = caso(0, 6.28), v = caso(3, 13); this.effetti.particelle.nasce({ x: p.x, y: p.y + caso(0.3, 3.4), z: p.z, vx: Math.sin(a) * v, vy: caso(2, 10), vz: Math.cos(a) * v, durata: caso(0.6, 1.5), colore: this.tinta, tipo: i % 3 ? SCINTILLA : BRACE, grandezza: caso(0.03, 0.09), peso: 12, freno: 0.8 }); }
  }
  private impatto() {
    const p = this.posto, e = this.effetti; this.fase = 'terra'; this.corpo.position.copy(p); this.corpo.rotation.set(0, 0, 0); this.coda.visible = false; this.cratere.visible = true; this.battito = 3; const fuoco = new THREE.Color(1.6, 0.36, 0.04), c2 = this.tinta.clone().multiplyScalar(0.4);
    e.forme.nasce('onda', { x: p.x, y: p.y, z: p.z, raggio: 13, durata: 1.0, colore: fuoco, colore2: this.tinta }); e.forme.nasce('onda', { x: p.x, y: p.y, z: p.z, raggio: 7, durata: 0.7, ritardo: 0.12, colore: this.tinta, colore2: c2 }); e.forme.nasce('colonna', { x: p.x, y: p.y, z: p.z, raggio: 2, raggioFinale: 3.4, alto: 14, durata: 1.1, colore: this.tinta, colore2: c2 });
    for (let i = 0; i < 60; i++) { const a = caso(0, 6.28), v = caso(3, 12); e.particelle.nasce({ x: p.x + Math.sin(a), y: p.y + 0.2, z: p.z + Math.cos(a), vx: Math.sin(a) * v, vy: caso(0.5, 5), vz: Math.cos(a) * v, durata: caso(1.2, 3), colore: new THREE.Color(0.5, 0.36, 0.22), tipo: POLVERE, grandezza: caso(0.8, 2.1), freno: 2.6 }); }
    for (let i = 0; i < 60; i++) { const a = caso(0, 6.28), v = caso(4, 15); e.particelle.nasce({ x: p.x, y: p.y + 0.4, z: p.z, vx: Math.sin(a) * v, vy: caso(3, 13), vz: Math.cos(a) * v, durata: caso(0.7, 1.7), colore: i % 3 ? fuoco : this.tinta, tipo: SCINTILLA, grandezza: caso(0.03, 0.06), peso: 15, freno: 0.7 }); }
    e.lampo(p.x, p.y + 2, p.z, fuoco, 260, 0.8); this.scuoti(2.2);
  }
  aggiorna(dt: number, t: number) {
    vene.tempo.value = t; if (this.fase === 'nascosta') return;
    if (this.fase === 'cade') {
      const e = Math.min(1, (t - this.cadutaDa) / (this.da - this.cadutaDa)), k = 1 - Math.pow(e, 1.55); const c = this.corpo.position.copy(this.origine).multiplyScalar(k).add(this.posto); c.y += k * 4;
      this.corpo.rotation.set(t * 1.7 * k, t * 1.1 * k, 0); this.coda.position.copy(c); this.coda.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), this.origine.clone().normalize());
      if (t - this.ultima > 0.025) { this.ultima = t; const o = this.origine; for (let i = 0; i < 2; i++) this.effetti.particelle.nasce({ x: c.x + caso(-0.8, 0.8), y: c.y + caso(1, 2.5), z: c.z + caso(-0.8, 0.8), vx: o.x * 0.03 + caso(-1, 1), vy: o.y * 0.03 + caso(-1, 1), vz: o.z * 0.03 + caso(-1, 1), durata: caso(1.6, 3), colore: i ? new THREE.Color(0.16, 0.12, 0.1) : new THREE.Color(1.6, 0.36, 0.04), tipo: i ? POLVERE : BRACE, grandezza: i ? caso(1.4, 2.8) : caso(0.15, 0.45), freno: 0.5 }); }
      if (e >= 1) this.impatto();
    }
    this.battito *= Math.exp(-3.2 * dt); this.mat.u.carica.value = this.battito + 0.25 + 0.2 * Math.sin(t * 2.2);
    if (this.fase === 'terra' && Math.random() < dt * 9) { const p = this.posto, a = caso(0, 6.28), r = caso(1, 3); this.effetti.particelle.nasce({ x: p.x + Math.sin(a) * r, y: p.y + 0.1, z: p.z + Math.cos(a) * r, vx: 0, vy: caso(0.5, 1.4), vz: 0, durata: caso(1.2, 2.6), colore: this.tinta, tipo: BRACE, grandezza: caso(0.03, 0.08) }); }
  }
}
