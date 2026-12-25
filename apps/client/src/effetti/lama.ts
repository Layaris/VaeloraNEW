// Energia sulla lama: un alone di fiamma dall'elsa alla punta, sempre rivolto a chi guarda, e un filo di luce che corre sul taglio.
// Resta accesa finché dura un potenziamento; si accende per un attimo quando si carica un'abilità.
import * as THREE from 'three';
import { copre, FUSIONE } from './fusione.ts';
import { GLSL_VESTE, tingi, uniformiVeste, VESTI, vestiUniformi } from './grado.ts';

const N = 18, LINGUE = 18, /** in più, solo sulle lame lunghe: con le stesse lingue la fiamma dello spadone era un pettine */ FITTE = 16, PEZZI = 7;
// kind (li.z) 0 = nastro lungo la lama: alone, filo, vene. 1 = lingua di fuoco: nasce sul metallo, sale, si piega dove tira il vento, si stacca e muore.
const VERT = `attribute float lato; attribute float u; attribute vec3 li; uniform vec3 base; uniform vec3 punta; uniform float largo; uniform float tempo; uniform float oltre; uniform vec3 vento; uniform float nucleo; /** dal mezzo della lama al filo, nel mondo: il fuoco nasce lì e la lama resta scura e intera */ uniform vec3 taglio; varying float vD; varying float vH; varying float vU; varying float vL; varying vec3 vLi; varying float vVita;
float c1(float x){ return fract(sin(x*78.233)*43758.5); }
void main(){ vec3 asse=punta-base; vec3 an=normalize(asse); vLi=li; vL=lato; vU=u; vVita=1.;
 if(li.z<.5){ vec3 p=base+asse*(u*(1.06+oltre)-.02); vec3 occhio=normalize(cameraPosition-p); vec3 fianco=normalize(cross(an,occhio)); float panc=sin(3.1416*clamp(u*.86+.10,0.,1.)); vH=dot(taglio,fianco); vD=lato*(abs(vH)+largo*(.20+.30*panc)); p+=fianco*vD+occhio*.05; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); return; }
 float giro=tempo*(1.15+.95*li.y)+li.y*9.; float vita=fract(giro), s1=c1(li.y+floor(giro)*.37), s2=c1(li.y*3.1+floor(giro)*.71); vVita=vita; float v=li.x;
 float conta=step(li.y,.46+.9*nucleo+.12*step(.05,nucleo)); /* lama di punta verso chi guarda: le lingue si accavallano, quindi meno e più basse */ float scorcio=length(cross(an,normalize(cameraPosition-(base+asse*.5)))); conta*=step(li.y,.18+1.05*scorcio); float lungo=smoothstep(.95,1.15,length(asse)); conta*=li.z>1.5?lungo:1.; float ciuffo=.5+.5*sin(u*7.3-tempo*3.1+sin(u*15.-tempo*5.3)*1.3); ciuffo=.26+1.15*ciuffo*ciuffo; ciuffo*=.45+.55*smoothstep(.0,.34,u); float cresce=smoothstep(0.,.42,vita), stacca=smoothstep(.52,1.,vita); float h=mix(stacca*.62,1.,v);
 float L=largo*ciuffo*(.9+2.5*s1*s1)*(.30+.70*cresce)*(1.+.35*stacca)*mix(.30,1.,smoothstep(.10,.85,scorcio))*mix(.42,1.,smoothstep(-.85,-.05,an.y)); L*=mix(1.,.72,lungo); /* sulla lama lunga le lingue restano più basse del ferro */ L/=1.+L/(largo*5.5); vec3 p=base+asse*clamp(u+(s2-.5)*mix(.24,.34,lungo),.04,1.)+taglio*(s1>.86?-.9:.95); vec3 occhio=normalize(cameraPosition-p); vec3 fianco=normalize(cross(an,occhio)); float verso=s2>.5?1.:-1.;
 float onda=sin(h*4.2-tempo*9.5+li.y*30.); float corsa=length(vento); vec3 su=vec3(0.,1.,0.)*L*h*(1.+.25*stacca)/(1.+2.6*corsa); vec3 q=p+su+vento*mix(h*h,h,min(1.,corsa*1.4))*(.40+.65*u)*(.55+.6*s1)+an*(L*(.75*(s1-.5)+.45*sin(tempo*2.3+u*5.))*h*h*(1.-.7*abs(an.y))+onda*.20*L*h)+fianco*verso*(L*.16*h*(1.-abs(an.y))*.3+abs(an.y)*L*.30*sqrt(h)+onda*.05*L*h)+occhio*.06;
 vec3 t=normalize(vec3(0.,L*1.2/(1.+2.6*corsa),0.)+vento*mix(h*1.3,1.,min(1.,corsa*1.4))+an*(cos(h*4.2-tempo*9.5+li.y*30.)*.34*L)+vec3(.0001)); vec3 fuori=normalize(cross(t,occhio)); float grosso=largo*(.24+.52*s2*s2)*(.6+.5*ciuffo)*(.6+.4*cresce)*(1.-.35*stacca)*(1.+.85*lungo); float sagoma=(li.x<.999?pow(max(0.,1.-v),.62):0.)*mix(1.,smoothstep(0.,.30,v),stacca)*(.75+.45*smoothstep(0.,.25,v));
 q+=fuori*lato*grosso*sagoma*conta; { vec3 f0=normalize(cross(an,normalize(cameraPosition-(base+asse*u)))); vH=dot(taglio,f0); vD=dot(q-base,f0); } gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }`;
const FRAG = `varying float vD; varying float vH; varying float vU; varying float vL; varying vec3 vLi; varying float vVita; uniform vec3 colore; uniform vec3 colore2; uniform float forza; uniform float tempo; uniform float corre;
${GLSL_VESTE}float h(vec2 q){ return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5); } float n(vec2 q){ vec2 i=floor(q),f=fract(q); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){ float d=abs(vL), a; vec3 c;
 if(vLi.z>.5){ float v=vLi.x; float r=n(vec2(vL*1.6+vLi.y*40.,v*2.4-tempo*4.8))*.62+n(vec2(vL*3.8-vLi.y*17.,v*5.5-tempo*8.))*.38; float corpo=smoothstep(1.,.42,d+(r-.5)*.55*v); float brucia=smoothstep(v*.55-.12,v*.55+.16,r); float caldo=smoothstep(.85,.10,d*1.1+v*.95+(.5-r)*.4);
  a=corpo*brucia*(.80-.30*v)*smoothstep(0.,.10,vVita)*(1.-smoothstep(.78,1.,vVita))*forza; c=mix(colore2*vec3(1.05,.72,.55),colore,caldo); c=veste(c,caldo*(.55+.55*nucleo),vU*8.+v*4.-tempo*4.5); }
 else { float alone=exp(-d*3.4)*.20*(1.-d); float fuori=max(0.,abs(vD)-abs(vH)); alone=exp(-fuori*26.)*.34*(1.-d)*step(.0005,fuori+1.-step(.012,abs(vH))); float filo=(exp(-pow((vD-vH)/.011,2.))+.30*exp(-pow((vD+vH)/.009,2.)))*(.6+.4*n(vec2(vU*7.-tempo*7.,3.))); float vena=smoothstep(.62,.80,n(vec2(vU*14.-tempo*2.6,vL*5.+tempo*.7)))*exp(-fuori*40.)*.35; float scossa=exp(-pow((vU-corre)*7.,2.))*step(0.,corre)*step(corre,1.2); float punte=smoothstep(0.,.08,vU)*smoothstep(1.,.90,vU);
  a=(alone+filo*(.45+nucleo*.45)+vena*(.35+nucleo*.4)+scossa*exp(-fuori*20.)*.9)*punte*forza; float caldo=clamp(filo*.9+vena*.7+scossa,0.,1.); c=mix(colore2*vec3(1.,.75,.6),colore,caldo); c=veste(c,filo*(.7+nucleo*.5)+vena*.55+scossa*.8,vU*8.+d*5.-tempo*4.5); }
 /* la sagoma della lama non si copre mai: dentro resta un velo, il filo no */ { float dentro=smoothstep(abs(vH)-.004,abs(vH)-.022,abs(vD))*step(.014,abs(vH)); a*=1.-(vLi.z>.5?.90:.80)*dentro; }
 if(a<.004) discard; gl_FragColor=vec4(c,min(a,1.));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 ${copre(0.55)} }`;

interface Fuoco { colore: THREE.Color; colore2: THREE.Color; forza: number; grado?: number }
export class LamaViva {
  readonly mesh: THREE.Mesh; private u: Record<string, THREE.IUniform>; private fissa: Fuoco | null = null; private colpo: (Fuoco & { da: number; durata: number }) | null = null; private ora = 0; private t = 0; private scossa = -9; private c1 = new THREE.Color(); private c2 = new THREE.Color(); private largo = 1; private tmp = new THREE.Vector3();
  constructor(scena: THREE.Object3D) {
    const g = new THREE.BufferGeometry(), lato: number[] = [], u: number[] = [], li: number[] = [], idx: number[] = []; const L = [-1, -0.5, 0, 0.5, 1], m = L.length;
    for (let i = 0; i <= N; i++) for (const l of L) { lato.push(l); u.push(i / N); li.push(0, 0, 0); }
    for (let i = 0; i < N; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    for (let k = 0; k < LINGUE + FITTE; k++) { const extra = k >= LINGUE, j0 = extra ? k - LINGUE : k, quante = extra ? FITTE : LINGUE; const b = lato.length; for (let i = 0; i <= PEZZI; i++) for (const l of [-1, 0, 1]) { lato.push(l); u.push(0.05 + (0.93 * (j0 + 0.5)) / quante); li.push(i / PEZZI, (k * 0.618034 + 0.11) % 1, extra ? 2 : 1); } for (let i = 0; i < PEZZI; i++) for (let j = 0; j < 2; j++) { const a = b + i * 3 + j; idx.push(a, a + 3, a + 1, a + 3, a + 4, a + 1); } }
    g.setAttribute('li', new THREE.Float32BufferAttribute(li, 3)); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(lato.length * 3), 3)); g.setAttribute('lato', new THREE.Float32BufferAttribute(lato, 1)); g.setAttribute('u', new THREE.Float32BufferAttribute(u, 1)); g.setIndex(idx);
    this.u = { base: { value: new THREE.Vector3() }, punta: { value: new THREE.Vector3() }, largo: { value: 0.17 }, tempo: { value: 0 }, oltre: { value: 0 }, taglio: { value: new THREE.Vector3() }, vento: { value: new THREE.Vector3() }, colore: { value: new THREE.Color() }, colore2: { value: new THREE.Color() }, forza: { value: 0 }, corre: { value: -1 }, ...uniformiVeste() };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG, ...FUSIONE, side: THREE.DoubleSide })); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 9; scena.add(this.mesh);
  }
  /** il ferro in mano: la sua prima direzione è quella del filo */ ferro: THREE.Object3D | null = null; /** chi guarda: serve solo se il ferro non si conosce */ readonly occhio = new THREE.Vector3(); private m = new THREE.Vector3(); private o = new THREE.Vector3();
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
    this.u.forza.value = this.ora; this.u.tempo.value = t; this.u.corre.value = (t - this.scossa) / 0.28 < 1.3 ? (t - this.scossa) / 0.28 : -1; this.u.largo.value = (0.13 + 0.07 * this.ora) * this.largo; this.u.oltre.value = 0.10 * (this.largo - 0.8); { const w = this.u.vento.value as THREE.Vector3; if (dt > 0) w.lerp(this.tmp.copy(this.u.punta.value as THREE.Vector3).sub(punta).multiplyScalar(0.06 / dt).clampLength(0, 1.05), 1 - Math.exp(-14 * dt)); } { const f = this.u.taglio.value as THREE.Vector3, l = this.m.copy(punta).sub(base), lungo = l.length(), mezza = lungo < 0.5 ? 0.02 : 0.078; if (this.ferro) f.setFromMatrixColumn(this.ferro.matrixWorld, 0); else f.crossVectors(l, this.o.subVectors(this.occhio, base)); f.normalize().multiplyScalar(mezza); } (this.u.base.value as THREE.Vector3).copy(base); (this.u.punta.value as THREE.Vector3).copy(punta);
  }
}
