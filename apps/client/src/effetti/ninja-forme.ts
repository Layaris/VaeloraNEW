// Le sagome del Ninja: falce, girandola e lancia in un programma solo, spento quando nessun Ninja usa un'abilità.
// Regola (docs/39): grandi e brevi. Cuore bianco per circa un terzo di secondo, poi resta il colore della Via e si spegne in fretta. L'orlo prende il colore del grado.
import * as THREE from 'three';
import { copre, FUSIONE } from './fusione.ts';

/** falce di taglio: [spessore, raggio dell'arco, mezza apertura, secondi per aprirsi] */ export const FALCE = 0;
/** girandola di lame: [quante lame, quanto si avvitano, buco al centro, scia dietro ogni lama] */ export const GIRANDOLA = 1;
/** freccia di luce: [metri di punta, mezzo spessore dell'asta 0..1, 1 = senza punta, 1 = ferma]. Vola lungo la velocità, `alto` = metri di coda */ export const LANCIA = 2;
export type Disegno = 0 | 1 | 2;

const VERT = `attribute vec4 aPos; attribute vec4 aVel; attribute vec4 aCol; attribute vec4 aGra; attribute vec4 aDati; attribute vec4 aForma; attribute vec4 aVerso; // aPos.w nascita, aVel.w durata, aCol.w disegno, aGra.w seme, aDati: largo, alto, giro, giri al secondo
uniform float tempo; varying vec2 vUv; varying vec3 vCol; varying vec3 vGra; varying vec4 vForma; varying vec4 vT; varying vec3 vMis; // vT: disegno, eta 0..1, secondi, seme. vMis: largo, alto, fronte
vec3 gira(vec3 v,vec4 q){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
void main(){ float t=tempo-aPos.w, e=t/aVel.w, k=aCol.w; vUv=uv; vCol=aCol.rgb; vGra=aGra.rgb; vForma=aForma; vT=vec4(k,e,t,aGra.w); vMis=vec3(aDati.xy,0.);
 if(e<0.||e>1.){ gl_Position=vec4(2.,2.,2.,1.); return; }
 vec2 q=uv*2.-1.; float an=aDati.z+aDati.w*t, c=cos(an), s=sin(an); vec3 p=aPos.xyz+aVel.xyz*t; bool ferma=aForma.w>.5;
 if(k>1.5&&k<2.5){ /* stesa nel mondo, girata verso chi guarda */ vec3 d=normalize(aVel.xyz); float L=ferma?aDati.y:min(aDati.y,length(aVel.xyz)*t+.05); vMis.y=L; vec3 r=(ferma?aPos.xyz:p)-d*L*(1.-uv.y), lato=cross(d,normalize(cameraPosition-r)); r+=lato/max(length(lato),.12)*q.x*aDati.x; gl_Position=projectionMatrix*viewMatrix*vec4(r,1.); return; }
 vec2 m=k>.5&&k<1.5||k>7.5?vec2(q.x*c-q.y*s,q.x*s+q.y*c)*aDati.xy:q*aDati.xy;
 if(dot(aVerso,aVerso)<.5){ /* verso chi guarda, mezzo metro più vicino: il corpo colpito non la nasconde */ vec4 b=viewMatrix*vec4(p,1.); b.xyz*=1.-(k>5.5&&k<6.5?.0:k>4.5&&k<5.5?.5-aForma.z:.5)/max(length(b.xyz),1.); if(!(k>.5&&k<1.5)) m=vec2(m.x*c-m.y*s,m.x*s+m.y*c); b.xy+=m; gl_Position=projectionMatrix*b; return; }
 if(!(k>.5&&k<1.5)&&k<7.5) m=vec2(m.x*c-m.y*s,m.x*s+m.y*c); vec4 b=viewMatrix*vec4(p+gira(vec3(m,0.),aVerso),1.); gl_Position=projectionMatrix*b;
 if(k>7.5||aForma.w<-.5){ /* a terra: più vicino solo in profondità, così erba bassa e gobbe non lo mangiano */ vec4 z=projectionMatrix*vec4(b.xyz*(1.-.45/length(b.xyz)),1.); gl_Position.z=z.z/z.w*gl_Position.w; } }`;

const FRAG = `varying vec2 vUv; varying vec3 vCol; varying vec3 vGra; varying vec4 vForma; varying vec4 vT; varying vec3 vMis;
const float PI=3.14159; float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23))+vT.w)*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float riga(float d,float w){ return smoothstep(w+fwidth(d)*1.2,w*.25,abs(d)); }
void main(){ float k=vT.x, e=vT.y, t=vT.z, a=0.; vec2 q=vUv*2.-1.; vec3 c=pow(vCol,vec3(1.5))*.78; c.g+=c.b*.12; float bianco=1.-smoothstep(.20,.36,t), via=1.-smoothstep(.62,1.,e); vec3 LUCE=vec3(1.)+vCol*.25, CUPO=c*c*.50+c*.10;
 if(k<.5){ /* falce: l'orlo del grado taglia, dietro corre il bianco, poi il colore a fili */ q*=1.10; float R=vForma.y, A=vForma.z; vec2 d=q-vec2(0.,(A<1.5?.34:.94)-R); float r=length(d), u=atan(d.x,d.y)/A, W=vForma.x*pow(max(0.,cos(clamp(u,-1.,1.)*PI*.5)),.75)+.002, g=(R-r)/W;
  float apre=t/vForma.w*2.5-1.15, chiude=mix(-1.4,1.25,smoothstep(.45,1.,e)); float m=smoothstep(1.,.97,abs(u))*smoothstep(apre+.02,apre-.25,u)*smoothstep(chiude-.05,chiude+.4,u);
  float fili=n(vec2(g*9.,u*2.2-t*6.))*.6+n(vec2(g*24.,u*4.-t*9.))*.4, filo=smoothstep(-.03,.03,g)*smoothstep(.27,.13,g), corpo=smoothstep(0.,.06,g)*pow(clamp(1.-g,0.,1.),.8)*(.45+.90*fili), cuore=smoothstep(.09,.20,g)*smoothstep(.62,.18,g)*bianco, alone=exp(min(0.,g)*7.)*step(g,0.)*.30;
  a=(max(max(filo,corpo),cuore)+alone)*m*via; c=mix(CUPO,c*1.1,clamp(fili*1.5-.25-g*.5,0.,1.)); c=mix(c,vGra,filo*.85); c=mix(c,LUCE,cuore); }
 else if(k<1.5){ /* girandola: lame ricurve, chiare davanti, con la scia di colore dietro */ float r=length(q), an=atan(q.y,q.x)-r*vForma.y, z=an/6.28319*vForma.x, cel=fract(z), r0=vForma.z, dentro=smoothstep(r0,r0+.08,r); float w=(vForma.w<0.?.20:.29*(1.+2.4/vForma.x))*pow(max(0.,1.-r),.75)*(.30+r)+.012, px=fwidth(r)*vForma.x*.3; float lama=smoothstep(w+.03,w-.02,cel)*step(r,1.)*dentro, orlo=smoothstep(.055,.0,cel)*step(r,.97)*dentro, scia=exp(-cel*2.6)*dentro*smoothstep(1.,.80,r)*(.35+.8*n(vec2(r*22.,z*2.)))*abs(vForma.w); float giro=riga(r-.94,.022)*(.35+.65*cel)*smoothstep(3.5,5.,vForma.x);
  float nasce=smoothstep(0.,.10,e), chiaro=max(orlo,lama*(1.-.6*cel/max(w,.01))); a=max(max(lama*.95,orlo),max(scia*.9,giro*.7))*nasce*via*(vForma.w<0.?.80:1.); c=mix(CUPO,c,clamp(scia+lama,0.,1.)); c=mix(c,vGra,max(orlo*.8,giro*.6)); c=mix(c,LUCE,chiaro*mix(.30,1.,bianco)*(1.-.5*orlo)); }
 else if(k<2.5){ /* freccia: punta larga con le alette, asta che si assottiglia, aria che striscia ai lati */ float s=(1.-vUv.y)*vMis.y, L=max(vMis.y,.01), x=abs(q.x), H=vForma.x, coda=1.-s/L, nuda=vForma.z; float testa=nuda>.5?0.:smoothstep(.0,.06,pow(clamp(s/H,0.,1.),.85)-x)*smoothstep(0.,.10,H*(.62+.38*x)-s), as=vForma.y*(nuda>.5?pow(clamp(s*2.2,0.,1.),.6):1.)*pow(max(coda,0.),.55), asta=smoothstep(as+fwidth(x),as*.35,x)*step(nuda>.5?0.:H*.4,s);
  float orlo=nuda>.5?0.:testa*smoothstep(.30,.06,pow(clamp(s/H,0.,1.),.85)-x), alone=exp(-x*x*7.)*pow(max(coda,0.),1.1)*mix(.85,.50,nuda)*smoothstep(0.,.3,s+.1), fili=smoothstep(.62,.80,n(vec2(q.x*7.,s*1.1+t*22.)))*(1.-x)*pow(max(coda,0.),1.2)*.8;
  float fine=vForma.w>.5?1.-smoothstep(.25,1.,e):1.-smoothstep(.86,1.,e), ritira=vForma.w>.5?smoothstep(e*1.1-.15,e*1.1+.15,1.-s/L+.15):1.; a=max(max(testa,asta*(.60+.40*coda)),max(alone,fili))*fine*ritira; c=mix(mix(CUPO,c,.55),c*1.15,clamp(fili+asta,0.,1.)); c=mix(c,vGra,max(max(orlo,fili*.30),(1.-nuda)*asta*exp(-s/(H*2.5))*.9)); /* dietro la punta l'asta è del grado, la coda è della Via */ c=mix(c,LUCE,max(testa*(1.-orlo)*.92,smoothstep(as*.65,as*.10,x)*step(H*.4*(1.-nuda),s)*pow(max(coda,0.),nuda>.5?.8:.7)*.95)*(vForma.w>.5?bianco:1.)); }
 a=clamp(a,0.,1.)*mix(.15,1.,smoothstep(1.6,4.4,1./gl_FragCoord.w)); /* quello che passa davanti alla telecamera si fa trasparente */ if(a<.008) discard; gl_FragColor=vec4(c,a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 ${copre(1)} }`;

export interface Segno { tipo: Disegno; x: number; y: number; z: number; vx?: number; vy?: number; vz?: number; durata: number; ritardo?: number; via: THREE.Color; grado: THREE.Color; /** mezza larghezza, in metri */ largo: number; /** mezza altezza; per LANCIA la coda, per FILI e NASTRO l'altezza. Se manca è come largo */ alto?: number; giro?: number; /** radianti al secondo */ gira?: number; /** orientamento nel mondo. Se manca guarda sempre la camera */ verso?: THREE.Quaternion; forma?: readonly [number, number, number, number]; seme?: number }
const NOMI = ['aPos', 'aVel', 'aCol', 'aGra', 'aDati', 'aForma', 'aVerso'] as const; const NIENTE = [0, 0, 0, 0] as const;

/** una riserva: gli stessi posti sempre, si disegnano solo quelli accesi */
class Riserva {
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>; private b: THREE.InstancedBufferAttribute[]; private vivi: { fine: number; v: Float32Array }[] = []; private liberi: { fine: number; v: Float32Array }[]; private sporco = false; private scaldata = false;
  constructor(n: number, forma: THREE.PlaneGeometry, mat: THREE.ShaderMaterial) {
    const g = new THREE.InstancedBufferGeometry(); g.index = forma.index; g.setAttribute('position', forma.attributes.position); g.setAttribute('uv', forma.attributes.uv);
    this.b = NOMI.map((nome) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(nome, a); return a; }); this.b[0].setW(0, -1e3); this.b[1].setW(0, 0.01); g.instanceCount = 1;
    this.liberi = Array.from({ length: n }, () => ({ fine: 0, v: new Float32Array(28) })); this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.mesh.renderOrder = 11; this.mesh.onAfterRender = () => { this.scaldata = true; }; // resta visibile finché non è stata disegnata una volta: il programma si prepara al caricamento, non in combattimento
  }
  nasce(s: Segno, t: number) {
    const p = this.liberi.pop() ?? this.vivi.shift()!, v = p.v, da = t + (s.ritardo ?? 0), f = s.forma ?? NIENTE, q = s.verso; p.fine = da + s.durata; v.set([s.x, s.y, s.z, da, s.vx ?? 0, s.vy ?? 0, s.vz ?? 0, s.durata, s.via.r, s.via.g, s.via.b, s.tipo, s.grado.r, s.grado.g, s.grado.b, s.seme ?? Math.random() * 40, s.largo, s.alto ?? s.largo, s.giro ?? 0, s.gira ?? 0, f[0], f[1], f[2], f[3], q?.x ?? 0, q?.y ?? 0, q?.z ?? 0, q?.w ?? 0]); this.vivi.push(p); this.sporco = true;
  }
  aggiorna(t: number) {
    for (let i = this.vivi.length - 1; i >= 0; i--) if (t >= this.vivi[i].fine) { this.liberi.push(this.vivi[i]); this.vivi.splice(i, 1); this.sporco = true; }
    if (this.sporco) { this.sporco = false; this.vivi.forEach((p, i) => { this.b.forEach((a, k) => { (a.array as Float32Array).set(p.v.subarray(k * 4, k * 4 + 4), i * 4); }); }); for (const a of this.b) a.needsUpdate = true; this.mesh.geometry.instanceCount = Math.max(1, this.vivi.length); }
    this.mesh.visible = this.vivi.length > 0 || !this.scaldata;
  }
  get accesi() { return this.vivi.length; }
}

export class SegniNinja {
  private tempo = { value: 0 }; /** il fotogramma di prima: le particelle nascono da lì, e una punta di freccia deve stare insieme alla sua luce */ private prima = 0; private piatti: Riserva;
  constructor(scena: THREE.Object3D) {
    const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { tempo: this.tempo }, ...FUSIONE, side: THREE.DoubleSide, forceSinglePass: true });
    this.piatti = new Riserva(56, new THREE.PlaneGeometry(2, 2), mat); scena.add(this.piatti.mesh);
  }
  nasce(s: Segno) { this.piatti.nasce(s, this.prima); }
  aggiorna(t: number) { this.prima = this.tempo.value && t > this.tempo.value && t - this.tempo.value < 0.1 ? this.tempo.value : t; this.tempo.value = t; this.piatti.aggiorna(t); }
  get accesi() { return this.piatti.accesi; }
}
