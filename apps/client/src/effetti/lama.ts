// Energia sulla lama: un alone di fiamma dall'elsa alla punta, sempre rivolto a chi guarda, e un filo di luce che corre sul taglio.
// Resta accesa finché dura un potenziamento; si accende per un attimo quando si carica un'abilità.
import * as THREE from 'three';
import { copre, FUSIONE } from './fusione.ts';
import { GLSL_VESTE, tingi, uniformiVeste, VESTI, vestiUniformi } from './grado.ts';

const N = 18;
const VERT = `attribute float lato; attribute float u; uniform vec3 base; uniform vec3 punta; uniform float largo; uniform float tempo; uniform float oltre; varying float vU; varying float vL; varying vec3 vW;
void main(){ vec3 asse=punta-base; vec3 p=base+asse*(u*(1.06+oltre)-.02); vec3 occhio=normalize(cameraPosition-p); vec3 fianco=normalize(cross(normalize(asse),occhio)); if(fianco.y<0.) fianco=-fianco;
 float panc=sin(3.1416*clamp(u*.86+.10,0.,1.)); p+=fianco*lato*largo*(.35+.65*panc)*(lato>0.?1.55:.8)+occhio*.05; vU=u; vL=lato; vW=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const FRAG = `varying float vU; varying float vL; varying vec3 vW; uniform vec3 colore; uniform vec3 colore2; uniform float forza; uniform float tempo; uniform float corre;
${GLSL_VESTE}float h(vec2 q){ return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5); } float n(vec2 q){ vec2 i=floor(q),f=fract(q); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){ float d=abs(vL); float su=max(0.,vL); float r=n(vec2(vU*9.-tempo*1.6,su*2.6-tempo*4.4))*.62+n(vec2(vU*21.-tempo*3.,su*5.-tempo*8.))*.38;
 float lingue=smoothstep(su*.95+.10,su*.95+.42,r+.22)*(1.-su*su); float giu=vL<0.?exp(-d*5.5)*.6:0.; float alone=exp(-d*4.2)*.34; float filo=smoothstep(.13,.0,d)*(.55+.45*n(vec2(vU*6.-tempo*7.,3.)));
 float scossa=exp(-pow((vU-corre)*7.,2.))*step(0.,corre)*step(corre,1.2); float punte=smoothstep(0.,.10,vU)*smoothstep(1.,.93,vU);
 float a=((vL>0.?lingue*.62:0.)+giu*.4+alone+filo*.5+scossa*exp(-d*3.)*.9)*punte*forza; float guaina=exp(-d*d*9.)*smoothstep(0.,.18,vU)*smoothstep(1.,.70,vU); a+=guaina*nucleo*.95*forza*(.72+.28*r); if(a<.004) discard;
 vec3 c=mix(colore2,colore,clamp(filo*.9+scossa+(1.-d)*(1.-d)*.55*r,0.,1.)); c=veste(c,max(a*.6,guaina*(.6+nucleo*.7)),vU*8.+d*5.-tempo*4.5); gl_FragColor=vec4(c,min(a,1.));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 ${copre(0.7)} }`;

interface Fuoco { colore: THREE.Color; colore2: THREE.Color; forza: number; grado?: number }
export class LamaViva {
  readonly mesh: THREE.Mesh; private u: Record<string, THREE.IUniform>; private fissa: Fuoco | null = null; private colpo: (Fuoco & { da: number; durata: number }) | null = null; private ora = 0; private t = 0; private scossa = -9; private c1 = new THREE.Color(); private c2 = new THREE.Color(); private largo = 1;
  constructor(scena: THREE.Object3D) {
    const g = new THREE.BufferGeometry(), lato: number[] = [], u: number[] = [], idx: number[] = []; const L = [-1, -0.5, 0, 0.35, 0.7, 1], m = L.length;
    for (let i = 0; i <= N; i++) for (const l of L) { lato.push(l); u.push(i / N); }
    for (let i = 0; i < N; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(lato.length * 3), 3)); g.setAttribute('lato', new THREE.Float32BufferAttribute(lato, 1)); g.setAttribute('u', new THREE.Float32BufferAttribute(u, 1)); g.setIndex(idx);
    this.u = { base: { value: new THREE.Vector3() }, punta: { value: new THREE.Vector3() }, largo: { value: 0.17 }, tempo: { value: 0 }, oltre: { value: 0 }, colore: { value: new THREE.Color() }, colore2: { value: new THREE.Color() }, forza: { value: 0 }, corre: { value: -1 }, ...uniformiVeste() };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG, ...FUSIONE, side: THREE.DoubleSide })); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 9; scena.add(this.mesh);
  }
  /** resta accesa finché non si spegne: il potenziamento */
  tieni(f: Fuoco | null) { this.fissa = f; if (f) this.scossa = this.t; }
  /** si accende per una mossa sola e una scossa di luce corre dall'elsa alla punta */
  accendi(colore: THREE.Color, colore2: THREE.Color, durata: number, forza = 1, grado = 0) { this.colpo = { colore, colore2, forza, grado, da: this.t, durata }; this.scossa = this.t; }
  /** quanto brucia adesso, 0..1: serve alle braci che cadono dal taglio */
  get viva() { return this.ora; }
  get tinta() { return (this.colpo && this.t < this.colpo.da + this.colpo.durata ? this.colpo : this.fissa)?.colore ?? null; }
  aggiorna(t: number, dt: number, punta: THREE.Vector3, base: THREE.Vector3) {
    this.t = t; const c = this.colpo && t < this.colpo.da + this.colpo.durata ? this.colpo : null, f = c ?? this.fissa; const vuole = c ? Math.max(c.forza, this.fissa?.forza ?? 0) : this.fissa ? this.fissa.forza * (0.9 + 0.1 * Math.sin(t * 5.3)) : 0;
    this.ora += (vuole - this.ora) * (1 - Math.exp(-(vuole > this.ora ? 22 : 7) * dt)); this.mesh.visible = this.ora > 0.02; if (!this.mesh.visible) return;
    if (f) { const k = 1 - Math.exp(-12 * dt); const g = Math.max(f.grado ?? 0, this.fissa?.grado ?? 0), v = VESTI[g]; tingi(g, f.colore, f.colore2, this.c1, this.c2); (this.u.colore.value as THREE.Color).lerp(this.c1, k); (this.u.colore2.value as THREE.Color).lerp(this.c2, k); this.largo += (v.largo - this.largo) * k; vestiUniformi(this.u, g); }
    this.u.forza.value = this.ora; this.u.tempo.value = t; this.u.corre.value = (t - this.scossa) / 0.28 < 1.3 ? (t - this.scossa) / 0.28 : -1; this.u.largo.value = (0.13 + 0.07 * this.ora) * this.largo; this.u.oltre.value = 0.10 * (this.largo - 0.8); (this.u.base.value as THREE.Vector3).copy(base); (this.u.punta.value as THREE.Vector3).copy(punta);
  }
}
