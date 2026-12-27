// Energia addosso ai corpi: fiamma che segue ogni muscolo, copie di luce lasciate negli scatti, lampo quando si è colpiti.
// Riusa le ossa e la geometria leggera del personaggio: niente animazione in più da calcolare.
import * as THREE from 'three';
import { copre, FUSIONE } from './fusione.ts';
import { GLSL_VESTE, tingi, uniformiVeste, vestiUniformi } from './grado.ts';

const VERT = `varying vec3 vP; varying vec3 vN; uniform vec2 capo; uniform float scaglie; varying float vC; varying float vB; varying vec3 vW; uniform float gonfia; uniform float tempo; uniform float seme;
#include <common>
#include <skinning_pars_vertex>
float h3(vec3 p){ return fract(sin(dot(p,vec3(12.98,78.23,37.71))+seme)*43758.5); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
void main(){
 #include <beginnormal_vertex>
 #include <skinbase_vertex>
 #include <skinnormal_vertex>
 #include <begin_vertex>
 #include <skinning_vertex>
 vec3 n=normalize(normalMatrix*objectNormal); vN=n; { float H=(capo.y-capo.x)/.06; vP=vec3(position.x/H,(position.y-capo.x)/H+.85,position.z/H); } vC=1.-.82*smoothstep(capo.x,capo.y,position.y); vec4 w=modelMatrix*vec4(transformed,1.); vec3 nw=inverseTransformDirection(n,viewMatrix);
 float r=n3(vec3(w.x*3.5,w.y*2.6-tempo*4.2,w.z*3.5)); w.xyz+=nw*gonfia*vC*(.35+r)+vec3(0.,vC*gonfia*2.2*r*max(0.,nw.y*.5+.5),0.);
 vec4 mv=viewMatrix*w; vB=1.-abs(dot(n,normalize(-mv.xyz))); vW=w.xyz; gl_Position=projectionMatrix*mv; if(scaglie>0.){ vec4 q=projectionMatrix*vec4(mv.xyz*(1.-.13/length(mv.xyz)),1.); gl_Position.z=q.z/q.w*gl_Position.w; } }`;
const FRAG = `varying vec3 vP; varying vec3 vN; uniform float scaglie; uniform float fronte; varying float vC; varying float vB; varying vec3 vW; uniform vec3 colore; uniform vec3 colore2; uniform float forza; uniform float pieno; uniform float tempo; uniform float fiamma;
${GLSL_VESTE}float h(vec2 q){ return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5); } float n(vec2 q){ vec2 i=floor(q),f=fract(q); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){ float r=n(vec2((vW.x+vW.z)*7.,vW.y*4.-tempo*6.))*.6+n(vec2((vW.x-vW.z)*13.,vW.y*8.-tempo*9.))*.4; float bordo=pow(vB,2.2); float f=mix(1.,smoothstep(.28,.72,r+bordo*.35),fiamma);
 float a=(pow(vB,3.6)*.86+pieno*.22)*f*forza*vC; if(scaglie>0.){ // bronzo vero: coprente, con luce sua, a scaglie; il fronte che sale è rovente
  vec2 k=vec2(atan(vP.x,vP.z)*7.+vP.x*30.,vP.y*36.); k.x+=mod(floor(k.y),2.)*.5; vec2 sf=fract(k)-vec2(.5,0.); float sd=length(sf*vec2(1.,.8)); float orlo=smoothstep(.13,.02,abs(sd-.56)); float su=smoothstep(fronte+.012,fronte-.02,vP.y); float luce=smoothstep(.032,.0,abs(vP.y-fronte))*smoothstep(.84,.76,vP.y);
  vec3 N=normalize(vN+vec3(sf.x*.35,(sd-.35)*.55,0.)); float dif=.5+.5*dot(N,normalize(vec3(.35,.85,.4))); float lustro=pow(max(0.,dot(N,normalize(vec3(.30,.62,.72)))),26.); float co=clamp(su*forza*scaglie*1.15,0.,1.);
  vec3 tinta=colore/max(max(colore.r,colore.g),.01); vec3 m=mix(vec3(.016,.008,.004),vec3(.34,.185,.072),dif*dif*dif)*mix(vec3(1.),tinta*1.2,.10)*(1.-orlo*.80)+vec3(1.15,.82,.50)*lustro*lustro*.95+colore*pow(vB,4.)*.30;
  gl_FragColor=vec4(m*co*.93+colore*luce*1.5*forza,1.); if(co+luce<.01) discard; float cop=co*.93;
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.a=cop; return; }
 if(a<.004) discard; gl_FragColor=vec4(veste(mix(colore2,colore,clamp(bordo*1.1+r*.5-.45,0.,1.)),a*.45,vW.y*6.+vB*3.-tempo*4.),min(a,1.));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 ${copre(0.85)} }`;

/** da dove cominciano i capelli nella posa di partenza: lì la luce si abbassa, altrimenti la testa diventa una palla accesa */
const CAPO = { value: new THREE.Vector2(1e3, 1e3 + 1) };
function materiale(tempo: THREE.IUniform) {
  return new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { tempo, capo: CAPO, colore: { value: new THREE.Color() }, colore2: { value: new THREE.Color() }, forza: { value: 0 }, pieno: { value: 0 }, gonfia: { value: 0 }, fiamma: { value: 1 }, scaglie: { value: 0 }, fronte: { value: 2 }, seme: { value: Math.random() * 9 }, ...uniformiVeste() }, ...FUSIONE, side: THREE.FrontSide });
}
const TEMPO = { value: 0 };
export class EnergiaCorpo {
  /** con quale grado nasce la prossima luce addosso */ grado = 0; /** 0 = è di un altro giocatore e chi guarda ha spento le magie degli altri */ mia = 1;
  private parti: THREE.SkinnedMesh[] = []; private guscio: { mesh: THREE.SkinnedMesh; mat: THREE.ShaderMaterial }[] = []; private copie: { mesh: THREE.SkinnedMesh; mat: THREE.ShaderMaterial; da: number; durata: number; forza: number }[] = []; private da = -9; private durata = 1; private picco = 1; private prossima = 0; private finoA = -9; private ogni = 0.05; private cC = new THREE.Color(); private c2 = new THREE.Color();
  constructor(private scena: THREE.Object3D, parti: THREE.SkinnedMesh[], private quante = 5) { this.cambia(parti); }
  /** il corpo ha maglie nuove (un'altra armatura): la luce ne prende la forma */
  cambia(parti: THREE.SkinnedMesh[]) {
    const quante = this.quante; this.libera(); this.guscio = []; this.copie = []; this.parti = parti; if (parti.length) { const b = new THREE.Box3(); for (const p of parti) { p.geometry.computeBoundingBox(); b.union(p.geometry.boundingBox!); } const h = b.max.y - b.min.y; CAPO.value.set(b.min.y + h * 0.85, b.min.y + h * 0.91); } // il livello di dettaglio più leggero: per una sagoma di luce basta
    for (const p of this.parti) {
      const mat = materiale(TEMPO), m = new THREE.SkinnedMesh(p.geometry, mat); m.userData.energia = true; m.bind(p.skeleton, p.bindMatrix); m.position.copy(p.position); m.quaternion.copy(p.quaternion); m.scale.copy(p.scale); m.frustumCulled = false; m.visible = false; m.renderOrder = 6; m.castShadow = false; p.parent!.add(m); this.guscio.push({ mesh: m, mat });
      for (let i = 0; i < quante; i++) {
        const q = materiale(TEMPO); q.uniforms.fiamma.value = 0.35; const s = new THREE.Skeleton(p.skeleton.bones, p.skeleton.boneInverses); s.computeBoneTexture(); s.update = () => {}; // posa ferma: la decide solo scatta()
        const g = new THREE.SkinnedMesh(p.geometry, q); g.userData.energia = true; g.bind(s, p.bindMatrix); g.frustumCulled = false; g.visible = false; g.renderOrder = 5; this.scena.add(g); this.copie.push({ mesh: g, mat: q, da: -9, durata: 0.4, forza: 1 });
      }
    }
  }
  /** fiamma attorno al corpo: sale, resta, si spegne */
  avvolgi(colore: THREE.Color, colore2: THREE.Color, durata: number, picco = 1, gonfia = 0.05, pieno = 0.05) { if (this.mia <= 0) return; this.da = TEMPO.value; this.durata = durata; this.picco = picco; for (const g of this.guscio) { const u = g.mat.uniforms; tingi(this.grado, colore, colore2, u.colore.value, u.colore2.value); vestiUniformi(u, this.grado); u.gonfia.value = gonfia; u.pieno.value = pieno; u.fiamma.value = 1; u.scaglie.value = 0; } }
  /** il metallo sale dai piedi alla testa e copre la pelle a scaglie */
  private sale = 0.7; metallo(colore: THREE.Color, colore2: THREE.Color, durata: number, sale = 0.7) { this.sale = sale; this.avvolgi(colore, colore2, durata, 1, 0.004, 0.1); for (const g of this.guscio) { g.mat.uniforms.scaglie.value = 1; g.mat.uniforms.fronte.value = 0; } }
  private resta: { colore: THREE.Color; colore2: THREE.Color; forza: number; gonfia: number; pieno: number; fiamma: number; scaglie: number; grado: number } | null = null; private dolce = 0;
  /** energia che resta finché dura un potenziamento: un orlo leggero, il personaggio si vede bene */
  tieni(q: { colore: THREE.Color; colore2: THREE.Color; forza: number; gonfia?: number; pieno?: number; fiamma?: number; scaglie?: number; grado?: number } | null) { this.resta = q && { gonfia: 0.02, pieno: 0.02, fiamma: 1, scaglie: 0, grado: this.grado, ...q }; }
  /** un lampo pieno e breve: colpito, oppure la carica che si libera */
  lampo(colore: THREE.Color, durata = 0.16) { if (this.durata > 1 && TEMPO.value - this.da < this.durata) return; this.avvolgi(colore, colore, durata, 0.8, 0.012, 0.28); for (const g of this.guscio) g.mat.uniforms.fiamma.value = 0; }
  /** lascia una copia di luce nella posa di adesso */
  scatta(colore: THREE.Color, colore2: THREE.Color, durata = 0.4, forza = 0.8) {
    if (this.mia <= 0) return;
    for (const p of this.parti) { const n = this.copie.findIndex((q) => q.mesh.geometry === p.geometry); if (n < 0) continue; const c = this.copie.splice(n, 1)[0]; p.skeleton.update(); c.mesh.position.copy(p.position); const s = c.mesh.skeleton; s.boneMatrices!.set(p.skeleton.boneMatrices!.subarray(0, Math.min(s.boneMatrices!.length, p.skeleton.boneMatrices!.length))); s.boneTexture!.needsUpdate = true; const u = c.mat.uniforms; tingi(this.grado, colore, colore2, u.colore.value, u.colore2.value); vestiUniformi(u, this.grado); u.pieno.value = 0.1; u.gonfia.value = 0; c.da = TEMPO.value; c.durata = durata; c.forza = forza; this.copie.push(c); }
  }
  /** copie a ripetizione per un tempo: scatti e schivate */
  striscia(colore: THREE.Color, colore2: THREE.Color, durata: number, ogni = 0.05) { if (this.mia <= 0) return; this.finoA = TEMPO.value + durata; this.prossima = TEMPO.value; this.ogni = ogni; this.cC.copy(colore); this.c2.copy(colore2); }
  /** quanto è accesa adesso l'energia di un potenziamento, 0..1 */ get accesa() { return Math.min(1, this.dolce * 1.6); }
  aggiorna() {
    const t = TEMPO.value, e = (t - this.da) / this.durata, vivo = e >= 0 && e < 1, f = vivo ? Math.min(1, e * this.durata / 0.1) * (1 - Math.max(0, (e - 0.6) / 0.4)) * this.picco : 0; const q = vivo ? null : this.resta; this.dolce += ((q ? q.forza : 0) - this.dolce) * 0.12; const w = vivo ? f : this.dolce;
    for (const g of this.guscio) { g.mesh.visible = w > 0.01; const u = g.mat.uniforms; if (vivo && u.scaglie.value) u.fronte.value = -0.05 + Math.min(1, e * this.durata / this.sale) * 1.15; u.forza.value = vivo ? f * (u.scaglie.value ? 1 : 0.42) : w * 0.6 * (0.86 + 0.14 * Math.sin(t * 4.1)); if (q) { tingi(q.grado, q.colore, q.colore2, u.colore.value, u.colore2.value); vestiUniformi(u, q.grado); u.gonfia.value = q.gonfia; u.pieno.value = q.pieno; u.fiamma.value = q.fiamma; u.scaglie.value = q.scaglie; u.fronte.value = 2; } }
    if (t < this.finoA && t >= this.prossima) { this.prossima = t + this.ogni; this.scatta(this.cC, this.c2, 0.34, 0.75); }
    for (const c of this.copie) { const k = (t - c.da) / c.durata; c.mesh.visible = k >= 0 && k < 1; if (c.mesh.visible) c.mat.uniforms.forza.value = 0.3 * c.forza * (1 - k) * (1 - k); }
  }
  /** per la preparazione iniziale */ mostra(si: boolean) { for (const g of this.guscio) g.mesh.visible = si; for (const c of this.copie) c.mesh.visible = si; }
  libera() { for (const c of this.copie) { this.scena.remove(c.mesh); c.mesh.skeleton.dispose(); c.mat.dispose(); } for (const g of this.guscio) { g.mesh.removeFromParent(); g.mat.dispose(); } }
}
export const tempoEnergia = (t: number) => { TEMPO.value = t; };
