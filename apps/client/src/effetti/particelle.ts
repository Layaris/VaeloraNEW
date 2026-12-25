// Particelle senza stato: posizione calcolata nello shader da nascita, velocità e tempo.
// Due soli disegni in tutto: "luce" (si somma) e "polvere" (copre). Niente si crea durante il gioco (docs/20.15).
import * as THREE from 'three';
import { copre, FUSIONE } from './fusione.ts';

const VERT = `attribute vec4 aPos; attribute vec4 aVel; attribute vec4 aCol; attribute vec4 aDati; // aPos.w nascita, aVel.w durata, aCol.a tipo, aDati: grandezza, peso, freno, giro (per FILO e LAMA: metri di coda)
uniform float tempo; varying vec2 vUv; varying vec4 vCol; varying float vTipo; varying float vEta; varying float vSeme;
void main(){ vSeme=aDati.w*7.; float eta=(tempo-aPos.w)/aVel.w; vUv=uv; vTipo=aCol.a; vEta=eta;
 if(eta<0.||eta>1.){ gl_Position=vec4(2.,2.,2.,1.); return; }
 float t=eta*aVel.w; float f=aDati.z; float s=f>0.?(1.-exp(-f*t))/f:t; vec3 p=aPos.xyz+aVel.xyz*s; p.y-=.5*aDati.y*t*t;
 vec3 v=aVel.xyz*exp(-f*t); v.y-=aDati.y*t; vec4 mv=viewMatrix*vec4(p,1.); vec2 q=position.xy; float g=aDati.x;
 if(aCol.a>3.5&&aCol.a<4.5||aCol.a>5.5){ /* FILO e LAMA: stesi nel mondo lungo la strada. Coda negativa = ferma, si ritira verso la testa */ vec3 d=normalize(aVel.xyz); float lama=step(5.5,aCol.a), L=lama>.5?g*8.:aDati.w<0.?-aDati.w*(1.-eta*eta):min(aDati.w,s*length(aVel.xyz)+.02); vec3 capo=aDati.w<0.?aPos.xyz:p; vec3 r=capo-d*L*(.5-.5*q.y), lato=cross(d,normalize(cameraPosition-r)); r+=lato/max(length(lato),.15)*q.x*g; vCol=vec4(aCol.rgb,1.); gl_Position=projectionMatrix*viewMatrix*vec4(r,1.); return; }
 if(aCol.a>4.5){ float c=cos(aDati.w), n=sin(aDati.w); mv.xy+=vec2(q.x*c-q.y*n,q.x*n+q.y*c)*g; vCol=vec4(aCol.rgb,1.); gl_Position=projectionMatrix*mv; return; }
 if(aCol.a<.5){ vec3 vv=(viewMatrix*vec4(v,0.)).xyz; float l=length(vv.xy); vec2 d=l>.001?vv.xy/l:vec2(0.,1.); g*=1.-eta*.7; mv.xy+=(d*q.y*(1.+min(l*.55,7.))+vec2(-d.y,d.x)*q.x)*g; }
 else { float a=aDati.w+t*(aCol.a>1.5&&aCol.a<2.5?6.:.7); if(aCol.a>.5&&aCol.a<1.5) g*=.35+eta*1.3; float c=cos(a),n=sin(a); vec2 r=vec2(q.x*c-q.y*n,q.x*n+q.y*c); if(aCol.a>1.5&&aCol.a<2.5) r.x*=.25+.75*abs(sin(a*1.7)); mv.xy+=r*g; }
 vCol=vec4(aCol.rgb,1.); gl_Position=projectionMatrix*mv; }`;
const FRAG = `varying vec2 vUv; varying vec4 vCol; varying float vTipo; varying float vEta; varying float vSeme;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
vec3 cuoreDi(vec3 c){ float m=max(c.r,max(c.g,c.b))+.001, rosso=smoothstep(.45,.85,(c.r-max(c.g,c.b))/m); return (c/m*.38+mix(vec3(.045,.12,.16),vec3(.13,.085,.01),rosso))*min(1.,m*1.05); } /* il centro resta nella sua tinta: il rosso si scalda verso l'arancio, mai rosa */
void main(){ vec2 q=vUv*2.-1.; float a; vec3 c=vCol.rgb;
 if(vTipo<.5){ a=smoothstep(1.,.0,abs(q.x))*smoothstep(1.,.2,abs(q.y)); a*=1.-vEta*vEta; }
 else if(vTipo<1.5){ float r=length(q*vec2(1.,1.25)); float m=n(q*2.2+vSeme)*.55+n(q*5.+vSeme*2.)*.45; a=smoothstep(1.,.15,r+m*.95-.36)*.52*smoothstep(0.,.03,vEta)*(1.-vEta); c*=.62+.75*(q.y*.5+.5)*(.7+.6*m); }
 else if(vTipo<2.5){ float r=abs(q.x)-(1.-q.y*q.y)*.62; a=smoothstep(.06,-.02,r)*smoothstep(1.,.8,vEta); c*=.75+.4*smoothstep(-.6,.6,q.x); }
 else if(vTipo>5.5){ /* pugnale da lancio: acciaio a due piani, uno chiaro e uno in ombra, costola, guardia e manico scuro fasciato. Il colore del grado sta solo sul filo */ float u=q.y*.5+.5, lam=step(.34,u), gua=step(.29,u)*step(u,.34), w=lam*mix(.62,1.,smoothstep(.34,.52,u))*pow(max(0.,(1.-u)/.66),.62)*1.25+gua*.95+(1.-lam-gua)*(.24+.08*step(u,.05)), x=abs(q.x)/max(min(w,1.),.02); a=smoothstep(1.,.86,x)*smoothstep(0.,.03,u)*(1.-smoothstep(.92,1.,vEta)); vec3 acciaio=mix(vec3(.13,.17,.22),vec3(.78,.86,.93),smoothstep(-.06,.06,q.x)); acciaio=mix(acciaio,vec3(1.),smoothstep(.12,.0,abs(q.x))*.6); acciaio=mix(acciaio,c*.9+.12,smoothstep(.66,.88,x)); c=mix(gua>.5?vec3(.55,.60,.66):vec3(.035,.05,.06)*(1.+1.6*step(.5,fract(u*22.))),acciaio,lam); }
 else if(vTipo>4.5){ /* taglio curvo: arco con le punte affilate, orlo saturo, filo chiaro sottile, dentro scuro e sfilacciato. Si apre da un capo all'altro e si spegne dallo stesso lato */ float lento=step(50.,abs(vSeme)); float g=.985-length(q-vec2(0.,-.445)), u=q.x*.5+.5, W=.36*pow(max(0.,1.-q.x*q.x),.85)+.001, h1=g/W, k=mix(3.4,2.6,lento), testa=vEta*k*1.1, coda=mix((vEta-.32)*2.,(vEta-.6)*2.6,lento); float fili=n(vec2(g*34.+vSeme,u*5.-vEta*3.)); float m=smoothstep(0.,.02,g)*smoothstep(1.,.55-.5*fili,h1)*smoothstep(-.44,-.08,q.y)*smoothstep(testa,testa-.22,u)*smoothstep(coda-.12,coda+.16,u); float dentro=smoothstep(.22,.75,h1); a=m*mix(.94,.10+.22*fili,dentro); vec3 lume=cuoreDi(c); c*=mix(.92,.14+.35*fili,dentro); float cuore=smoothstep(.10,.18,h1)*smoothstep(.34,.20,h1); c+=lume*cuore; }
 else if(vTipo>3.5){ /* riga: due orli sottili, dentro trasparente e scuro, punta ad ago e coda sfilacciata. Quando sullo schermo è larga pochi punti resta un filo pieno */ float u=q.y*.5+.5, w=pow(u,.8)*pow(max(0.,1.-u)*4.,.75)*.62+.02, x=abs(q.x)/w, px=fwidth(q.x)/w, largo=smoothstep(.55,.16,px), fili=n(vec2(q.x*4.5+vSeme,u*6.-vEta*5.)); float orlo=smoothstep(.50,.86,x), testa=smoothstep(.55,.95,u);
  a=smoothstep(1.+px*.5,1.-max(px,.10),x)*mix(1.,mix(.10+.26*fili,.92,orlo),largo)*(.10+.90*smoothstep(0.,.55,u))*(.55+.45*max(fili,testa))*(1.-smoothstep(.5,1.,vEta)); vec3 lume=cuoreDi(c); c*=mix(.22,.85,smoothstep(.10,.8,u))*mix(1.,mix(.30,1.,orlo),largo); c+=lume*testa*mix(.5,orlo*.8,largo); }
 else { float r=length(q); a=pow(max(0.,1.-r),2.2)*(1.-vEta)*(.75+.25*sin(vEta*40.)); }
 if(a<.01) discard; gl_FragColor=vec4(c,a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 if(vTipo>3.5) ${copre(.95)} /* righe, tagli e lame coprono: così il blu notte resta blu anche sulla sabbia chiara */ else if(vTipo<.5||vTipo>2.5) ${copre(.6)} }`;

export const SCINTILLA = 0, POLVERE = 1, FOGLIA = 2, BRACE = 3, /** riga di luce lungo la velocità */ FILO = 4, /** taglio curvo e sottile, girato verso chi guarda */ CURVA = 5, /** lama da lancio */ LAMA = 6;
export interface Spruzzo { x: number; y: number; z: number; vx: number; vy: number; vz: number; durata: number; colore: THREE.Color; tipo: number; grandezza: number; peso?: number; freno?: number; ritardo?: number; /** FILO: metri di coda (negativi = ferma); CURVA: inclinazione sullo schermo. Se manca è a caso */ giro?: number }

class Riserva {
  readonly mesh: THREE.Mesh; private i = 0; private pos; private vel; private col; private dati; private sporco = false; readonly tempo = { value: 0 };
  constructor(readonly n: number, luce: boolean) {
    const g = new THREE.InstancedBufferGeometry(); const q = new THREE.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    const a = (nome: string) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(nome, b); return b; };
    this.pos = a('aPos'); this.vel = a('aVel'); this.col = a('aCol'); this.dati = a('aDati'); for (let k = 0; k < n; k++) { this.pos.setW(k, -1e3); this.vel.setW(k, 0.01); }
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { tempo: this.tempo }, ...(luce ? FUSIONE : { transparent: true, depthWrite: false }) }));
    this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.mesh.renderOrder = luce ? 12 : 9;
  }
  nasce(s: Spruzzo) {
    const k = this.i = (this.i + 1) % this.n;
    this.pos.setXYZW(k, s.x, s.y, s.z, this.tempo.value + (s.ritardo ?? 0)); this.vel.setXYZW(k, s.vx, s.vy, s.vz, s.durata);
    this.col.setXYZW(k, s.colore.r, s.colore.g, s.colore.b, s.tipo); this.dati.setXYZW(k, s.grandezza, s.peso ?? 0, s.freno ?? 0, s.giro ?? Math.random() * 6.28); this.sporco = true;
  }
  aggiorna(t: number) { this.tempo.value = t; if (this.sporco) { for (const a of [this.pos, this.vel, this.col, this.dati]) a.needsUpdate = true; this.sporco = false; } }
}

export class Particelle {
  /** quante luci possono stare accese insieme: chi ne chiede molte si regola su questo */ readonly massimo: number;
  private luce: Riserva; private copre: Riserva;
  constructor(scena: THREE.Object3D, massimo: number) { this.massimo = massimo; this.luce = new Riserva(massimo, true); this.copre = new Riserva(Math.ceil(massimo / 2), false); scena.add(this.luce.mesh, this.copre.mesh); }
  nasce(s: Spruzzo) { (s.tipo === SCINTILLA || s.tipo >= BRACE ? this.luce : this.copre).nasce(s); }
  aggiorna(t: number) { this.luce.aggiorna(t); this.copre.aggiorna(t); }
}
