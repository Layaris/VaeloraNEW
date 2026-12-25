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
 if(aCol.a>3.5&&aCol.a<4.5||aCol.a>5.5&&aCol.a<6.5||aCol.a>9.5&&aCol.a<10.5){ /* FILO e LAMA: stesi nel mondo lungo la strada. Coda negativa = ferma, si ritira verso la testa */ vec3 d=normalize(aVel.xyz); float lama=step(5.5,aCol.a), L=aCol.a>9.5?aDati.w:lama>.5?g*8.:aDati.w<0.?-aDati.w*(1.-eta*eta):min(aDati.w,s*length(aVel.xyz)+.02); vec3 capo=aDati.w<0.?aPos.xyz:p; vec3 r=capo-d*L*(.5-.5*q.y), lato=cross(d,normalize(cameraPosition-r)); r+=lato/max(length(lato),.15)*q.x*g; vCol=vec4(aCol.rgb,1.); gl_Position=projectionMatrix*viewMatrix*vec4(r,1.); return; }
 if(aCol.a>6.5&&aCol.a<7.5){ /* FIAMMA: il piede sta fermo, la punta sale e ondeggia */ float nasce=smoothstep(0.,.16,eta), u=q.y*.5+.5; mv.xy+=vec2(q.x*g*(.8+.2*nasce),u*g*3.6*nasce*(1.+.2*eta)); vCol=vec4(aCol.rgb,1.); gl_Position=projectionMatrix*mv; return; }
 if(aCol.a>8.5&&aCol.a<9.5&&aDati.w>7.) g*=1.-.78*(1.-eta)*(1.-eta); /* l'anello dello scoppio si allarga e rallenta */
 if(aCol.a>10.5){ mv.xy+=vec2(q.x*1.5,q.y)*g; vCol=vec4(aCol.rgb,1.); gl_Position=projectionMatrix*mv; return; }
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
 else if(vTipo>10.5){ /* conchiglia di madreperla: coste a ventaglio dal piede, orlo a onde, azzurro che vira al rosa. Si apre, respira e si richiude. giro oltre 7 = solo l'orlo */ float solo=step(50.,abs(vSeme)), apre=smoothstep(0.,.26,vEta)*(1.-smoothstep(.80,1.,vEta)); vec2 p=vec2(q.x*1.5,q.y+.92); float th=atan(p.x,p.y)/(.15+1.02*apre), r=length(p)/1.86, k=th*4.5, cella=fract(k+.5)-.5; float R=(.84+.085*cos(cella*3.1416))*(1.-.10*th*th), d=R-r, px=fwidth(r)*1.5, dentro=smoothstep(0.,px,d)*step(abs(th),1.)*smoothstep(.0,.10,r); float valle=smoothstep(.36,.50,abs(cella)), costa=smoothstep(.20,.0,abs(cella)), orlo=1.-smoothstep(.012,.055+px,d), anni=.5+.5*sin(r*46.+cella*cella*9.); vec3 rosa=vec3(c.b*.95,c.g*.55,c.b*.62), perla=mix(c,rosa,.5+.5*sin(th*4.2+r*5.5-vEta*3.)); float v=smoothstep(0.,.12,vEta)*(1.-smoothstep(.72,1.,vEta)); a=dentro*mix(mix(.30+.16*anni*r+.34*costa*r,.70,valle)+orlo*.9,orlo,solo)*v; c=solo>.5?c:mix(perla*(.62+.30*anni)+vec3(.20)*costa*r,perla*.30,valle*(1.-orlo)); c+=vec3(.35)*orlo*(1.-solo); a=min(a,.96); }
 else if(vTipo>9.5){ /* cristallo: scheggia a tre facce, spigoli accesi, una faccia chiara e una in ombra */ float u=q.y*.5+.5, w=u<.62?mix(.12,1.,pow(u/.62,.8)):pow((1.-u)/.38,.75), x=q.x/max(w,.02), px=fwidth(x); a=smoothstep(1.,1.-max(px,.12),abs(x))*smoothstep(0.,.05,u)*(1.-smoothstep(.8,1.,vEta)); float k=max(c.r,max(c.g,c.b))+.001, piano=x<-.28?.55:x<.34?1.05:.80, spigolo=max(smoothstep(.12,.0,abs(x+.28)),smoothstep(.70,.95,abs(x))); c=mix(c*piano*.75+vec3(.26)*step(-.28,x)*step(x,.34)*k,c*1.25,spigolo); a*=mix(.86,1.,spigolo); }
 else if(vTipo>8.5){ /* anello di luce inclinato: riga fine, un arco più acceso che gira. Quello attorno alla sfera passa dietro */ float scoppia=step(50.,abs(vSeme)); vec2 e=vec2(q.x,q.y/.36); float r=length(e), d=abs(r-.88)*r/max(length(vec2(e.x,e.y/.36)),.001), px=fwidth(q.x), testa=fract(atan(e.y,e.x)/6.2832+vEta*mix(3.,1.4,scoppia)); a=(smoothstep(.055+px,.012,d)+smoothstep(.17,.0,d)*.30)*mix(.40,1.,testa*testa)*smoothstep(0.,.06,vEta)*(1.-smoothstep(mix(.85,.35,scoppia),1.,vEta)); if(scoppia<.5&&e.y>0.&&length(q)<.50) a=0.; float k=max(c.r,max(c.g,c.b))+.001; c=mix(c,c*.7+vec3(.45)*k,smoothstep(.03,.0,d)*testa); }
 else if(vTipo>7.5){ /* disco: bordo netto e acceso, dentro una luce piu piena verso il basso, mai un lampo bianco */ float r=length(q), bordo=smoothstep(.80,.93,r)*smoothstep(1.,.965,r), pieno=smoothstep(.97,.90,r); a=(bordo*.95+pieno*(.50+.34*smoothstep(.7,-.7,q.y)))*smoothstep(0.,.10,vEta)*(1.-smoothstep(.62,1.,vEta)); float m=max(c.r,max(c.g,c.b))+.001; c=mix(c*.80+vec3(.30)*pieno*(1.-r)*min(m,1.),c*1.15,bordo); }
 else if(vTipo>6.5){ /* lingua di fuoco: alta e sottile, si piega a S, il piede sfuma nella terra e la punta si stacca. Bordo nel colore pieno, cuore chiaro */ float u=q.y*.5+.5, x=q.x+sin(u*5.2-vEta*9.+vSeme)*.30*u+(n(vec2(u*4.-vEta*9.,vSeme))-.5)*.55*u, w=(.30+.42*sin(min(1.,u*1.9)*1.75))*pow(max(0.,1.-u),.62)*(.78+.44*n(vec2(u*7.-vEta*14.,vSeme*2.)))+.001, d=1.-abs(x)/w; float strappo=smoothstep(.62,.80,n(vec2(x*3.+vSeme,u*6.-vEta*16.)))*smoothstep(.35,.8,u); float viva=1.-smoothstep(.55,1.,vEta+.25*u); a=smoothstep(0.,.32,d)*smoothstep(0.,.22,u)*(1.-strappo)*viva; float cuore=smoothstep(.30,.85,d)*(1.-smoothstep(.25,.75,u)); float k=max(c.r,max(c.g,c.b))+.001; c=mix(c*(.80+.45*u),c*.65+vec3(.50,.45,.36)*min(k,1.),cuore); a*=mix(.80,1.,cuore); }
 else if(vTipo>5.5){ /* pugnale da lancio: acciaio a due piani, uno chiaro e uno in ombra, costola, guardia e manico scuro fasciato. Il colore del grado sta solo sul filo */ float u=q.y*.5+.5, lam=step(.34,u), gua=step(.29,u)*step(u,.34), w=lam*mix(.62,1.,smoothstep(.34,.52,u))*pow(max(0.,(1.-u)/.66),.62)*1.25+gua*.95+(1.-lam-gua)*(.24+.08*step(u,.05)), x=abs(q.x)/max(min(w,1.),.02); a=smoothstep(1.,.86,x)*smoothstep(0.,.03,u)*(1.-smoothstep(.92,1.,vEta)); vec3 acciaio=mix(vec3(.13,.17,.22),vec3(.78,.86,.93),smoothstep(-.06,.06,q.x)); acciaio=mix(acciaio,vec3(1.),smoothstep(.12,.0,abs(q.x))*.6); acciaio=mix(acciaio,c*.9+.12,smoothstep(.66,.88,x)); c=mix(gua>.5?vec3(.55,.60,.66):vec3(.035,.05,.06)*(1.+1.6*step(.5,fract(u*22.))),acciaio,lam); }
 else if(vTipo>4.5){ /* taglio curvo: arco con le punte affilate, orlo saturo, filo chiaro sottile, dentro scuro e sfilacciato. Si apre da un capo all'altro e si spegne dallo stesso lato */ float lento=step(50.,abs(vSeme)); float g=.985-length(q-vec2(0.,-.445)), u=q.x*.5+.5, W=.36*pow(max(0.,1.-q.x*q.x),.85)+.001, h1=g/W, k=mix(3.4,2.6,lento), testa=vEta*k*1.1, coda=mix((vEta-.32)*2.,(vEta-.6)*2.6,lento); float fili=n(vec2(g*34.+vSeme,u*5.-vEta*3.)); float m=smoothstep(0.,.02,g)*smoothstep(1.,.55-.5*fili,h1)*smoothstep(-.44,-.08,q.y)*smoothstep(testa,testa-.22,u)*smoothstep(coda-.12,coda+.16,u); float dentro=smoothstep(.22,.75,h1); a=m*mix(.94,.10+.22*fili,dentro); vec3 lume=cuoreDi(c); c*=mix(.92,.14+.35*fili,dentro); float cuore=smoothstep(.10,.18,h1)*smoothstep(.34,.20,h1); c+=lume*cuore; }
 else if(vTipo>3.5){ /* riga: due orli sottili, dentro trasparente e scuro, punta ad ago e coda sfilacciata. Quando sullo schermo è larga pochi punti resta un filo pieno */ float u=q.y*.5+.5, w=pow(u,.8)*pow(max(0.,1.-u)*4.,.75)*.62+.02, x=abs(q.x)/w, px=fwidth(q.x)/w, largo=smoothstep(.55,.16,px), fili=n(vec2(q.x*4.5+vSeme,u*6.-vEta*5.)); float orlo=smoothstep(.50,.86,x), testa=smoothstep(.55,.95,u);
  a=smoothstep(1.+px*.5,1.-max(px,.10),x)*mix(1.,mix(.10+.26*fili,.92,orlo),largo)*(.10+.90*smoothstep(0.,.55,u))*(.55+.45*max(fili,testa))*(1.-smoothstep(.5,1.,vEta)); vec3 lume=cuoreDi(c); c*=mix(.22,.85,smoothstep(.10,.8,u))*mix(1.,mix(.30,1.,orlo),largo); c+=lume*testa*mix(.5,orlo*.8,largo); }
 else { float r=length(q); a=pow(max(0.,1.-r),2.2)*(1.-vEta)*(.75+.25*sin(vEta*40.)); }
 if(a<.01) discard; gl_FragColor=vec4(c,a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 if(vTipo>3.5) ${copre(.95)} /* righe, tagli e lame coprono: così il blu notte resta blu anche sulla sabbia chiara */ else if(vTipo<.5||vTipo>2.5) ${copre(.6)} }`;

export const SCINTILLA = 0, POLVERE = 1, FOGLIA = 2, BRACE = 3, /** riga di luce lungo la velocità */ FILO = 4, /** taglio curvo e sottile, girato verso chi guarda */ CURVA = 5, /** lama da lancio */ LAMA = 6, /** lingua di fuoco: grandezza = mezza larghezza, alta quasi quattro volte tanto */ FIAMMA = 7, /** cerchio pieno col bordo acceso, girato verso chi guarda */ DISCO = 8, /** anello inclinato: giro = inclinazione; con 4π in più si allarga come uno scoppio */ ANELLO = 9, /** scheggia di cristallo lungo la velocità; giro = lunghezza in metri */ CRISTALLO = 10, /** ventaglio di madreperla che si apre dal piede; giro 8 = solo l'orlo */ CONCHIGLIA = 11;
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
