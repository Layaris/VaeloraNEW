// Pochi materiali per tutto il mondo. Le texture ripetibili stanno in due pile (colore e rilievo): ogni vertice dice quale strato usare,
// così un villaggio intero si disegna con un materiale solo.
import * as THREE from 'three';
import { caricaTexture } from '../grafica/carica.ts';
import type { Qualita } from '../grafica/qualita.ts';

/** Stesso ordine di art/sorgenti/comune/kit.py */
export const STRATI = ['legno', 'assi', 'tegola', 'pietra', 'intonaco', 'dettagli', 'stoffe', 'corteccia', 'roccia', 'terra', 'erba', 'lastre', 'colmo', 'sasso'] as const;

export const DIR_SOLE = new THREE.Vector3(0.64, 0.86, 0.36).normalize();

export const uniformi = {
  uTempo: { value: 0 }, uCol: { value: null as THREE.Texture | null }, uRil: { value: null as THREE.Texture | null },
  uVento: { value: new THREE.Vector4(0.8, 0, 0.55, 1) },                 // direzione xz (x,z), forza (w)
  uGiocatore: { value: new THREE.Vector3() }, uCam: { value: new THREE.Vector3() }, uAlt: { value: null as THREE.Texture | null },   // uAlt: quote del terreno, le mette index.ts
  uSole: { value: DIR_SOLE },
  uFoschia: { value: new THREE.Color(0.074, 0.150, 0.315) }, uFoschiaSole: { value: new THREE.Color(0.205, 0.275, 0.385) }, uDensita: { value: 0.0066 },
  /** foschia che sta bassa sul terreno: colore, forza, e la quota da cui sale (quella dell'eroe). La muove l'aria di ogni zona. */
  uBruma: { value: new THREE.Vector4(0.3, 0.34, 0.4, 0) }, uPiano: { value: 0 }, /** cielo velato (Tumuli) */ uVelo: { value: 0 },
  // ora e tempo (atmosfera.ts). uLuce moltiplica le luci scritte a mano nei materiali: 1 di giorno, blu e basso di notte
  uLuce: { value: new THREE.Color(1, 1, 1) }, uNotte: { value: 0 }, uCrep: { value: 0 }, uCoperto: { value: 0 }, uPioggia: { value: 0 }, uBagnato: { value: 0 }, /** nebbia: colore e fittezza */ uNebbia: { value: new THREE.Vector4(0.5, 0.55, 0.6, 0) },
};

/** Foschia nostra: aria pulita vicino, azzurra lontano, più densa in basso. I pinnacoli restano più scuri del cielo. */
export const GLSL_FOSCHIA = /* glsl */`
#define MONDO
uniform vec3 uCam; uniform vec3 uFoschia; uniform vec3 uFoschiaSole; uniform vec3 uSole; uniform float uDensita; uniform vec4 uBruma; uniform float uPiano; uniform vec3 uLuce; uniform vec4 uNebbia; uniform float uBagnato; uniform float uPioggia; uniform float uNotte; uniform float uCrep;
vec3 foschia(vec3 c, vec3 p){
  float bor=1.-smoothstep(34.,58.,length(uCam.xz+vec2(0.,6.))), lu=dot(c,vec3(.2126,.7152,.0722)); c*=mix(mix(mix(.66,.88,uNotte),1.,bor),1.,smoothstep(.0,.13,lu)); c+=bor*uLuce*vec3(.0108,.0088,.0074)*(1.-smoothstep(.0,.12,lu)); // valle: neri pieni; Borgo: ombre aperte come nella bozza. I mezzi toni restano dove sono
  vec3 v=p-uCam; float d=length(v); float h=max(p.y,0.); vec3 r=v/max(d,.001);
  float q=max(0.,d-78.); float f=1.-exp(-pow(q*uDensita*(.46+.58*exp(-h*.024)),1.2)); f=min(f,.66); f=max(f,.46*(1.-exp(-max(0.,d-24.)*.028))*bor); // nel Borgo un velo azzurro che comincia prima del portale stacca i piani, come nella bozza
 
  float s=max(0.,dot(normalize(vec3(r.x,0.,r.z)),normalize(vec3(uSole.x,0.,uSole.z)))); vec3 a=mix(uFoschia,uFoschiaSole,.25+.35*s*s);
  a=mix(a,a*vec3(1.28,1.18,1.06),exp(-h*.03)); a=mix(vec3(.135,.205,.300)*uLuce,a,smoothstep(30.,170.,d)); c=mix(c,vec3(.185,.190,.205)*uLuce,.05*smoothstep(70.,150.,d)); c=mix(c,a,f);
  if(uBruma.a>.01){ float on=.5+.28*sin(p.x*.061+sin(p.z*.043)*1.7)+.22*sin(p.z*.083-p.x*.031+2.); float al=max(p.y-uPiano+1.7-2.2*on,0.); c=mix(c,uBruma.rgb,min(.97,uBruma.a*smoothstep(6.,46.,d)*(.72*exp(-al*.42)+.46*exp(-al*.17))*(.60+.40*on)*1.12)); } // banchi bassi: velano i piedi delle cose, le cime restano nette
  if(uNebbia.a>.0001){ float n=d*uNebbia.a; c=mix(c,uNebbia.rgb,1.-exp(-n*n)); }
  return c;
}`;
export const GLSL_RUMORE = /* glsl */`
float cas(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float rum(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(cas(i),cas(i+vec2(1,0)),f.x),mix(cas(i+vec2(0,1)),cas(i+vec2(1,1)),f.x),f.y); }
// erba alta: macchie larghe fuori dal borgo, uguali per i ciuffi vicini e per il colore del prato lontano
float erbaAlta(vec2 b){ return smoothstep(.45,.80,rum(b*.085+2.)*.68+rum(b*.41)*.32)*smoothstep(34.,58.,length(b+vec2(0.,6.))); }
// dove la pietra e la terra sono bruciate (Gola delle Braci) e dove il suolo è coperto d'aghi (Cedrombra)
float braci(vec2 p){ return smoothstep(318.,350.,p.x)*smoothstep(-268.,-226.,p.y+16.*rum(p*.05))*(1.-smoothstep(118.,176.,p.y+20.*rum(p*.04))); }
// distanza dal bordo tra due zolle: crepe spezzate, ad angoli
float crepa(vec2 p){ vec2 i=floor(p),f=fract(p); float d=9.,e=9.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(float(x),float(y)), r=g+vec2(cas(i+g),cas(i+g+57.))-f; float D=dot(r,r); if(D<d){ e=d; d=D; } else if(D<e) e=D; } return sqrt(e)-sqrt(d); }
// la Piana dei Tumuli: erba secca e grigia
float antichi(vec2 p){ return smoothstep(34.,-20.,distance(p,vec2(372.,-376.))-134.+16.*(rum(p*.045)-.5)); }
float cedri(vec2 p){ vec3 d=vec3(distance(p,vec2(-104.,-392.))-118.,distance(p,vec2(-245.,-312.))-70.,distance(p,vec2(-384.,-334.))-130.); return smoothstep(10.,-22.,min(d.x,min(d.y,d.z))); }`;
export const GLSL_VENTO = /* glsl */`
uniform float uTempo; uniform vec4 uVento;
vec3 vento(vec3 p, float peso){
  float t=uTempo; vec2 d=uVento.xz; float onda=sin(dot(p.xz,d)*.35-t*1.5)*.5+sin(dot(p.xz,d.yx)*.9-t*2.7)*.25+.35; float fine=sin(t*5.1+p.x*3.1+p.y*2.3+p.z*2.7)*.22;
  return vec3(d.x*(onda+fine),-.12*abs(onda),d.y*(onda+fine))*peso*uVento.w;
}`;
const GLSL_NORMALE = /* glsl */`
vec3 piega(vec3 N, vec3 P, vec2 uv, vec2 xy, float forza){ // rilievo senza tangenti nel modello
  vec3 q0=dFdx(P), q1=dFdy(P); vec2 s0=dFdx(uv), s1=dFdy(uv); vec3 a=cross(q1,N), b=cross(N,q0); vec3 T=a*s0.x+b*s1.x, B=a*s0.y+b*s1.y; float m=max(dot(T,T),dot(B,B)); float k=m==0.?0.:inversesqrt(m);
  vec2 n=(xy*2.-1.)*forza; n.y=-n.y; float z=sqrt(max(.05,1.-min(dot(n,n),.95))); return normalize(T*k*n.x+B*k*n.y+N*z); }`;

/** Roccia senza coordinate nel modello: la trama arriva dai due lati più esposti, a due scale scelte con la distanza. Mai stirata, mai a scaglie uguali. */
const roccia = (q: Qualita) => /* glsl */`
float rum3(vec3 p){ float i=floor(p.z), f=fract(p.z); f=f*f*(3.-2.*f); return mix(rum(p.xy+i*vec2(17.3,31.7)),rum(p.xy+(i+1.)*vec2(17.3,31.7)),f); }
float mas=1.; // 1 = parete, meno = masso piccolo: gli strati larghi sono della montagna
void lato(vec3 p, int ax, float sc, out vec4 c, out vec4 r){ vec2 u=(ax==0?vec2(p.z,-p.y):ax==1?p.xz:vec2(p.x,-p.y))*sc+float(ax)*.37; c=texture(uCol,vec3(u,8.)); r=texture(uRil,vec3(u,8.)); }
void roccia(vec3 P, vec3 nw, out vec3 col, out vec4 ril, out vec3 nf){
  // i piani di proiezione seguono la normale morbida e si fondono: scelti faccia per faccia, ogni triangolo diventava una piega di carta
  float dl=distance(P,uCam); vec3 p=P+.35*vec3(rum(P.zy*.33),rum(P.xz*.33+5.),rum(P.xy*.33+9.)); vec3 a=abs(normalize(nw+1.5*normalize(cross(dFdx(P),dFdy(P))+1e-7)*sign(dot(cross(dFdx(P),dFdy(P)),nw)+1e-9)));
  int A=a.x>a.y?(a.x>a.z?0:2):(a.y>a.z?1:2); int B=A==0?(a.y>a.z?1:2):A==1?(a.x>a.z?0:2):(a.x>a.y?0:1);
  float wa=A==0?a.x:A==1?a.y:a.z, wb=B==0?a.x:B==1?a.y:a.z; wa=max(wa-.56,.001); wb=max(wb-.56,0.); wa*=wa; wb*=wb; float m=wb/(wa+wb);
  float vic=1.-smoothstep(16.,52.,dl), lon=smoothstep(60.,150.,dl), s2=dl<56.?.235:.030; vec4 c1,r1,c2,r2; lato(p,A,.105,c1,r1); lato(p,A,s2,c2,r2); vec3 g=vec3(dot(c1.rgb,vec3(.333)),dot(c2.rgb,vec3(.333)),0.); vec2 k=vec2(1.-.55*max(vic,lon),max(vic,lon));
  col=c1.rgb*mix(1.,g.y*4.4,k.y*mix(.75,.42,vic)); vec2 n=(r1.xy*2.-1.)*(.9-.3*k.y)+(r2.xy*2.-1.)*k.y; ril=vec4(0.,0.,min(r1.z,r2.z),r1.a*mix(1.,r2.a,k.y));
  nf=A==0?vec3(0.,n.y,n.x):A==1?vec3(n.x,0.,-n.y):vec3(n.x,n.y,0.);
  if(m>.02){ vec4 c3,r3; lato(p,B,.105,c3,r3); ${q === 'bassa' ? 'vec3 cb=c3.rgb; vec2 h=r3.xy*2.-1.; vec4 rb=r3;' : 'vec4 c4,r4; lato(p,B,s2,c4,r4); vec3 cb=c3.rgb*mix(1.,dot(c4.rgb,vec3(1.465)),k.y*mix(.75,.42,vic)); vec2 h=(r3.xy*2.-1.)*(.9-.3*k.y)+(r4.xy*2.-1.)*k.y; vec4 rb=vec4(0.,0.,min(r3.z,r4.z),r3.a*mix(1.,r4.a,k.y));'} col=mix(col,cb,m); nf=mix(nf,B==0?vec3(0.,h.y,h.x):B==1?vec3(h.x,0.,-h.y):vec3(h.x,h.y,0.),m); ril=mix(ril,vec4(0.,0.,rb.z,rb.a),m); }
  { float me=dot(col,vec3(.333)), fr=smoothstep(.36,.64,rum(P.xz*.16+P.y*.13+21.)); col=mix(vec3(.262,.246,.215)*.72,col,mix(.38,.82,fr)+.18*lon); ril.a=mix(1.,ril.a,mix(.35,.9,fr)); nf*=mix(.45,1.,fr); float vg=1.-smoothstep(10.,45.,dl);
  if(vg>.01){ float n1=rum3(P*4.6+3.), n2=rum3(P.zxy*15.); col*=1.+vg*((n1-.5)*.30+(n2-.5)*.38); nf+=vg*vec3(n1-.5,n2-.5,n1-n2)*.42; }
  ${q === 'bassa' ? '' : 'float vn=(1.-smoothstep(7.,20.,dl))*(1.-m*.8); if(vn>.01){ vec4 c5,r5; lato(p,A,.79,c5,r5); vec2 h5=(r5.xy*2.-1.)*vn*.85; col*=mix(1.,clamp(dot(c5.rgb,vec3(1.52)),.45,1.7),vn*.62); nf+=A==0?vec3(0.,h5.y,h5.x):A==1?vec3(h5.x,0.,-h5.y):vec3(h5.x,h5.y,0.); ril.a*=mix(1.,r5.a,vn*.6); }'} } // sotto i venti metri la pietra ha crepe e scaglie da mano, non una macchia sfocata; la grana sta nello spazio: mai pennellate
  col*=mix(vec3(.92,.96,1.04),vec3(1.10,1.0,.86),rum(P.xz*.09+P.y*.05))*(.82+.36*rum(P.xz*.45+P.y*.4)); // pietra fredda e pietra calda a zone
  { // strati e blocchi stanno solo nel colore e nella luce: tagli dritti e netti da vicino, a chiazze e fusi da lontano
  float lontana=smoothstep(42.,95.,dl), on=rum(P.xz*.045+3.)*1.9+rum(P.xz*.19)*.35, y=P.y*.36+dot(P.xz,vec2(.085,-.060))+on+2.6*rum(vec2(P.y*.13,P.x*.02+P.z*.02))+.10*(rum(P.xz*.9+P.y*.4)-.5), fa=fract(y), id=floor(y), iv=floor(y+.5), so=smoothstep(.0,mix(.07,.40,lontana),fa);
  float st=mix(cas(vec2(id-1.,7.))*.6+.4*mod(id-1.,2.),cas(vec2(id,7.))*.6+.4*mod(id,2.),so), am=smoothstep(2.,9.,dl)*(1.-smoothstep(.66,.94,a.y))*mas*mix(1.,.20+.80*smoothstep(.38,.62,rum(P.xz*.055+P.y*.06+17.)),lontana)*(1.-.90*braci(P.xz));
  float lun=(A==0?P.z:P.x)*.24+cas(vec2(id,19.))*7.+.16*(rum(vec2(P.y*.7,id+P.x*.3))-.5), ks=floor(lun+.5), blo=cas(vec2(floor(lun),id*3.+1.)), gn=rum(P.xy*2.3+P.z*1.9), vb=am*(1.-smoothstep(34.,75.,dl)), tr=vb<.01?0.:smoothstep(.44,.70,rum3(P*.62+5.)*.72+rum3(P*2.1)*.28), lar=tr*(.35+1.5*gn*gn);
  col*=mix(1.,.66+.62*st,am); col=mix(col,col*mix(vec3(1.20,.97,.72),vec3(.85,.95,1.10),mix(cas(vec2(id-1.,3.)),cas(vec2(id,3.)),so)),am); col*=mix(1.,.80+.40*blo,vb);
  float letto=(1.-smoothstep(.0,.004+.13*lar,min(fa,1.-fa)*2.8+.10*(rum3(P*3.7)-.5)*(1.-tr*.6)))*min(tr*2.2,1.)*smoothstep(.34,.50,rum(P.xz*.21+iv*3.)), giunto=(1.-smoothstep(.0,.004+.12*lar,abs(lun-ks+.05*(rum3(P*2.3+7.)-.5))*4.2))*min(tr*2.2,1.)*step(.52,cas(vec2(ks,id+5.))); col*=1.-.66*max(letto,giunto*.9)*vb; col*=1.+.30*vb*smoothstep(.0,.02,fa)*smoothstep(.16,.03,fa)*tr*smoothstep(.3,.6,gn);
  nf+=(vec3(cas(vec2(floor(lun),id+31.)),cas(vec2(id,floor(lun)+47.)),cas(vec2(floor(lun)+7.,id)))-.5)*.62*vb; nf.y+=(smoothstep(.0,.07,fa)*smoothstep(.26,.07,fa)-smoothstep(.62,.88,fa)*smoothstep(1.,.88,fa)*1.3)*vb*smoothstep(.30,.62,rum(P.xz*.17+iv*5.))*.55; // ogni blocco è girato un poco a modo suo
  float ma=rum(P.xz*.030+P.y*.022+11.); col=mix(col,col*mix(vec3(.70,.73,.78),vec3(1.04,.95,.83),smoothstep(.30,.70,ma)),.85); } // macchie larghe: mai la stessa parete due volte
}`;

function pila(tt: THREE.Texture[], srgb: boolean, filtro: number): THREE.CompressedArrayTexture {
  const a = tt[0] as THREE.CompressedTexture; const livelli = (a.mipmaps as { data: Uint8Array; width: number; height: number }[]).map((m, i) => {
    const l = m.data.byteLength, d = new Uint8Array(l * tt.length); tt.forEach((t, k) => d.set((t.mipmaps as any)[i].data, k * l)); return { data: d, width: m.width, height: m.height };
  });
  const t = new THREE.CompressedArrayTexture(livelli as any, livelli[0].width, livelli[0].height, tt.length, a.format as any, a.type);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = filtro; t.needsUpdate = true;
  tt.forEach((x) => x.dispose()); return t;
}

/** Per entrare bastano i colori e i rilievi piccoli; `rilieviFini` li cambia con quelli grandi quando si sta già giocando. */
export async function caricaStrati(filtro: number) {
  const c = Promise.all(STRATI.map((n) => caricaTexture(`/texture/mondo/${n}_bc.ktx2`, true))), r = Promise.all(STRATI.map((n) => caricaTexture(`/texture/mondo/${n}_n1.ktx2`, false)));
  uniformi.uCol.value = pila(await c, true, filtro); uniformi.uRil.value = pila(await r, false, filtro);
}
export async function rilieviFini(filtro: number, ancora: () => boolean) {
  const tt: THREE.Texture[] = []; for (const n of STRATI) { tt.push(await caricaTexture(`/texture/mondo/${n}_n.ktx2`, false)); if (!ancora()) { tt.forEach((t) => t.dispose()); return; } } // uno alla volta: non rubano la rete al gioco
  const prima = uniformi.uRil.value; uniformi.uRil.value = pila(tt, false, filtro); prima?.dispose();
}

const comuni = (s: { uniforms: Record<string, THREE.IUniform> }) => { for (const [k, v] of Object.entries(uniformi)) s.uniforms[k] = v; };

/** Legno, tegole, pietra, stoffe, roccia: tutto ciò che è solido e fermo. */
/** `sfuma`: per gli oggetti sottili, che si aprono a retino quando stanno tra la camera e l'eroe. */
export function materialeMondo(q: Qualita, sfuma = false): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ fog: false, roughness: 1, metalness: 0, envMapIntensity: 1 });
  m.onBeforeCompile = (s) => {
    comuni(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 color; varying vec2 vU; varying vec4 vD; varying vec3 vP; flat varying int vS; varying vec2 vI; ${GLSL_VENTO}`)
      .replace('#include <begin_vertex>', `vec3 transformed=position; vU=uv*32.; vD=color; vS=int(color.a*255.+.5); vec4 pm=vec4(transformed,1.); vI=vec2(.5,9.);
#ifdef USE_INSTANCING
pm=instanceMatrix*pm; vI=vec2(fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*437.5),position.y);
#endif
pm=modelMatrix*pm; if(vS==8&&color.b>.010&&color.b<.014) vI.y=9.; if(color.b>.015&&color.b<.47) transformed+=vento(pm.xyz,color.b*.55); vP=pm.xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
precision highp sampler2DArray; uniform sampler2DArray uCol; uniform sampler2DArray uRil; uniform float uTempo; uniform vec3 uGiocatore; uniform sampler2D uAlt; varying vec2 vU; varying vec4 vD; varying vec3 vP; flat varying int vS; varying vec2 vI; float occ; float caldo=0.; float metallo=0.; ${GLSL_FOSCHIA}${GLSL_RUMORE}${GLSL_NORMALE}${roccia(q)} vec3 nRoc;`)
      .replace('#include <clipping_planes_fragment>', sfuma ? `{ vec3 e=uGiocatore+vec3(0.,1.05,0.), ab=uCam-e; float t=dot(vP.xz-e.xz,ab.xz)/max(dot(ab.xz,ab.xz),.01); float d=length(vP.xz-e.xz-ab.xz*clamp(t,0.,1.)), lim=mix(1.30,2.90,smoothstep(.18,.62,t)); float vis=t>.07?smoothstep(lim*.90,lim,d):1.; /* in pianta: tetto e palo spariscono insieme; più è vicino alla camera, più copre il quadro */ vis=min(vis,smoothstep(1.75,2.0,distance(vP.xz,uCam.xz)));
ivec2 b=ivec2(gl_FragCoord.xy)&3; int m=(b.x^b.y)*4+b.y*2; m=((b.x^b.y)&1)*8+(b.y&1)*4+(((b.x^b.y)>>1)&1)*2+((b.y>>1)&1); if(vis<(float(m)+.5)/16.) discard; }` : '')
      .replace('#include <map_fragment>', `vec3 k=vec3(vU,float(vS));
if(vS==7){ float h=vI.x; k.y=vU.y*mix(.72,1.15,fract(h*7.31))+h*5.; k.x=vU.x*2.+k.y*(h-.5)*.55+.34*(rum(vP.xz*1.1+vP.y*.42)-.5); k.y+=.42*(rum(vP.zx*.8+vP.y*.7+7.)-.5); } // ogni albero ha scala, torsione e disegno suoi: il giro resta intero, quindi niente cucitura
vec4 ril=texture(uRil,k); vec3 cc=texture(uCol,k).rgb; if(vS==7){ vec3 k2=vec3(k.x*3.+.21,k.y*2.3,7.); cc=mix(cc,texture(uCol,k2).rgb,.55); ril=mix(ril,texture(uRil,k2),.55); } // sopra il disegno grande la grana fine: mai legno intagliato
 float gr=rum(vP.xz*.7+vP.y*.9);
if(vS==8){ vec3 nw=normalize((vec4(normalize(vNormal),0.)*viewMatrix).xyz); mas=vI.y<8.5?.22:1.; roccia(vP,nw,cc,ril,nRoc); cc+=vec3(.046,.045,.042)*exp(-dot(cc,vec3(6.))); ril.a=mix(1.,ril.a,.7); nRoc=normalize(nw+nRoc*(.82-.12*smoothstep(60.,160.,distance(vP,uCam))));
{ float l0=dot(cc,vec3(.333)), cn=1.-smoothstep(45.,95.,distance(vP,uCam)); cc*=mix(1.,clamp(pow(l0/.135,.55),.50,1.55)*mix(.62,1.12,smoothstep(.25,.85,vD.r)),cn*(1.-antichi(vP.xz))); } // solchi più scuri, spigoli più chiari
float g=dot(cc,vec3(.33)); float su=nRoc.y*.70+nw.y*.50-.6*smoothstep(.58,.30,nw.y), sfr=rum(vP.xz*6.7+vP.y*5.)*.5+rum(vP.zx*17.+vP.y*13.)*.32+rum(vP.xz*41.+vP.y*31.)*.18; float acq=smoothstep(3.7,2.7,abs(vP.z+72.-6.*sin(vP.x*.05+1.)-3.*sin(vP.x*.021)))*step(abs(vP.x-2.),94.); float piede=1.; float mu=vD.g>.985?smoothstep(.76,1.12,su+(gr-.5)*.95+(rum(vP.xz*2.6)-.5)*.5-.35*g)*.85:smoothstep(.40,.70,vD.g+(rum(vP.xz*.21+vP.y*.17)-.5)*.55+(rum(vP.zx*.62+vP.y*.5)-.5)*.35+(nRoc.y-.35)*.35+(g-.15)*.5-smoothstep(.72,.40,nw.y)*.75*(1.-smoothstep(45.,130.,distance(vP,uCam)))); { float lr=dot(cc,vec3(.333)); cc=mix(vec3(lr)*vec3(.80,.86,.80),cc*vec3(.76,.80,.80),.42); cc*=mix(vI.y<8.5||vD.g>.985?vec3(.88,.89,.83):mix(vec3(.57,.71,.73),vec3(.80,.82,.77),smoothstep(190.,250.,max(abs(vP.x),abs(vP.z)))),vec3(1.),smoothstep(30.,130.,distance(vP,uCam))); } { float ht=mix(vP.y-textureLod(uAlt,vP.xz/512.+.5,0.).r,9.,step(185.,distance(vP.xz,uCam.xz))), rv=smoothstep(5.2,4.,abs(vP.z+72.-6.*sin(vP.x*.05+1.)-3.*sin(vP.x*.021)))*step(abs(vP.x-2.),94.)*step(vI.y,8.5); acq=max(acq*.5,rv*smoothstep(.42,.20,ht+(gr-.5)*.16)); piede=smoothstep(-.06,.42,ht+(gr-.5)*.22); cc*=mix(vec3(.42,.38,.32),vec3(1.),piede); } /* dove il masso entra in terra è buio, umido e sporco */ mu*=1.-acq; cc*=1.-.62*acq; ril.b=mix(ril.b,.62,acq); mu-=.80*(1.-smoothstep(.0,.95,mu))*sfr+.18*smoothstep(.55,.2,sfr); if(mu>.02){ vec2 ue=abs(normalize(cross(dFdx(vP),dFdy(vP))+1e-7).y)<.45?vec2(vP.x+vP.z,vP.y):vP.xz+vP.y*vec2(.16,.12); float lo=smoothstep(12.,60.,distance(vP,uCam)); vec3 er=mix(vec3(.050,.064,.020)*(.35+.75*rum(ue*9.)+.55*rum(ue*31.))*mix(vec3(1.),vec3(1.30,1.08,.80),rum(ue*1.3+5.)),vec3(.080,.092,.030),lo)*(.75+.5*rum(ue*.9))*mix(1.,.45+g*3.2,lo); // sui ripiani cresce erba vera, non una velatura verde
float me=smoothstep(.24,.60,mu+((dot(er,vec3(2.2))-.22)*1.5+(sfr-.5)*.75)*(1.-lo)); cc=mix(cc*mix(1.,.62,smoothstep(.02,.30,mu)*(1.-me)),er,me); nRoc=normalize(mix(nRoc,nw,me*.75)); ril.a=mix(ril.a,.9,me); } }
else { cc*=(.42+1.16*vD.g)*(.86+.28*gr); if(vS<2) cc*=vec3(.98,.88,.78); else if(vS==2||vS==12) cc=mix(mix(vec3(dot(cc,vec3(.333))),cc,.45)*vec3(.99,.97,.96),vec3(.054,.051,.048)*(.55+.9*vD.g),.50); else if(vS==3||vS==13){ // pietra vissuta: umida e scura al piede, terra dove l'aria non arriva e a chiazze sugli spigoli bassi
 float ht=mix(vP.y-textureLod(uAlt,vP.xz/512.+.5,0.).r,9.,step(185.,distance(vP.xz,uCam.xz))), gf=rum(vP.xz*5.3+vP.y*4.1)*.6+rum(vP.zx*13.+vP.y*11.)*.4; cc*=mix(vec3(.27,.25,.22),vec3(.80,.78,.75),smoothstep(.10,1.55,ht+(gr-.5)*.5)); float cu=length(fwidth(vNormal))/max(length(fwidth(vP)),1e-4);
 float te=clamp(1.1*smoothstep(.42,-.04,ht+(gf-.5)*.42)+1.25*(1.-vD.r)+.45*smoothstep(7.,22.,cu)*smoothstep(1.3,.2,ht),0.,1.)*smoothstep(.22,.62,gf+.28*(1.-ril.a)+.22*smoothstep(.5,.0,ht)); cc=mix(cc,vec3(.125,.088,.054)*(.55+3.*dot(cc,vec3(.333))),te*.82); { float an=antichi(vP.xz); if(an>.01){ float l=dot(cc,vec3(.333)), li=smoothstep(.56,.74,gf*.5+.5*rum(vP.xz*.9+vP.y*1.3)); cc=mix(cc,l*mix(vec3(.98,.90,.80),vec3(.80,.92,.72),li)*mix(.42,.88,smoothstep(.2,3.4,ht+(gr-.5)*1.2)),an*.85); } } /* pietra degli antichi: fredda, lichene, buia in basso */ }
 else if(vS==7){ ril.a=mix(1.,ril.a,.28); float h1=fract(vI.x*5.13), h2=fract(vI.x*11.7); cc=mix(cc,vec3(.080,.068,.055),.60+.20*rum(vP.zx*.5+vP.y*.31+h1*7.)+.08*smoothstep(6.,30.,distance(vP,uCam)))*mix(vec3(.66,.63,.60),vec3(1.30,1.28,1.24),h1)*mix(vec3(1.10,.97,.82),vec3(.90,1.,1.05),h2)*(.80+.40*rum(vec2(vP.x+vP.z,vP.y*.35)*1.3+h1*9.)); { vec2 sb=vP.xz*(7.4+3.*h2)+vP.y*vec2(.20,.15); float r1=abs(rum(sb+.45*rum(vP.zx*2.3+vP.y*1.6)+.22*rum(vP.zx*9.+vP.y*6.))-.5)*2., r2=abs(rum(sb*2.3+vP.y*.9+5.)-.5)*2., pl=rum(vP.xz*3.1+vP.y*3.7+h1*5.), vi=1.-smoothstep(9.,34.,distance(vP,uCam)); float so=(smoothstep(.42,.02,r1)*(.25+.85*pl)+smoothstep(.30,.02,r2)*.45*vi)*mix(.35,1.,rum(vP.zx*.6+vP.y*.4+h1*3.)); cc*=(1.-.50*min(so,1.))*(.84+.36*pl)*(1.+vi*(rum(vP.xz*23.+vP.y*7.)-.5)*.5); ril.a*=1.-.45*min(so,1.); if(vI.y>8.5) cc*=vec3(.60,.545,.50); } // solchi che si aprono e si chiudono tra le placche: mai legno piallato
 float pi=smoothstep(1.7,.0,vI.y+(rum(vP.xz*2.1+vP.y*1.7)-.5)*1.6), mu=max(max(pi*.85,smoothstep(.62,.36,vD.r+(gr-.5)*.25)*smoothstep(1.2,2.6,vI.y)*.70),smoothstep(.70,.95,rum(vP.zx*.9+vP.y*.45+vI.x*9.))*.45)*smoothstep(.10,.55,ril.a); cc=mix(cc,vec3(.058,.070,.022)*(.6+dot(cc,vec3(3.))),mu); if(vI.y<8.5) cc*=mix(vec3(.46,.44,.40),vec3(1.),smoothstep(.02,.55,vI.y+(gr-.5)*.25)); } else if(vS==5) cc*=vec3(.86,.80,.72); else if(vS==6) cc=mix(vec3(dot(cc,vec3(.333))),cc,.90)*.96; else if(vS==10) cc=mix(vec3(.085,.105,.030),mix(vec3(.23,.25,.075),vec3(.34,.29,.13),gr),vD.g)*(.7+.6*dot(cc,vec3(3.)))*mix(vec3(1.),vec3(1.05,.86,.92),antichi(vP.xz)); }
bool segno=vS==3||vS==5||vS==11||vS==13; if(segno&&vD.b>.006&&vD.b<.014){ float l=dot(cc,vec3(.333)); bool alba=vD.b<.010; if(vS==5){ metallo=.85; cc=alba?mix(vec3(.62,.36,.10),vec3(1.,.74,.32),clamp(l*2.2,0.,1.)):mix(vec3(.16,.19,.25),vec3(.70,.77,.88),clamp(l*2.2,0.,1.)); ril.b=.36; } // oro dell'Alba, argento del Vespro
 else cc=alba?mix(cc,l*vec3(1.90,1.80,1.58),.80):mix(cc,l*vec3(.50,.57,.72),.92); } else if(vS==5&&vD.b>.002&&vD.b<.006){ metallo=.6; ril.b=.42; }
if(vD.b>.002&&vD.b<.006) cc=mix(cc,vec3(.235,.165,.095)*(.55+3.*dot(cc,vec3(.333))),.72); if(vS==8){ cc*=mix(.10,1.,smoothstep(.02,.12,vD.r)); float br=vD.b>.006&&vD.b<.010?1.:braci(vP.xz); cc=mix(cc,dot(cc,vec3(.36))*vec3(.60,.52,.50)+vec3(.004),br*.86);
 if(br>.01){ float ht=vP.y-mix(textureLod(uAlt,vP.xz/512.+.5,0.).r,uPiano,step(185.,distance(vP.xz,uCam.xz))), zo=smoothstep(.34,.60,rum(vP.xz*.055+13.)*.75+rum(vP.xz*.4)*.25); caldo=br*exp(-max(max(ht,vP.y-uPiano-2.5),0.)*(vI.y<8.5?3.4:.50))*(.10+.90*zo)*(.25+4.*dot(cc,vec3(.333)))*(vI.y<8.5?.32:.8)*(.6+.8*rum(vP.xz*.8+vP.y*1.1)); // il calore delle crepe tinge il piede delle pareti
  if(vD.b>.006&&vD.b<.010){ float ve=abs(rum3(vP*vec3(.55,.20,.55)+vec3(0.,rum(vP.xz*.8),0.))-.5), al=exp(-max(ht,0.)*.075); caldo+=((1.-smoothstep(.0,.030,ve))*4.2+exp(-ve*26.)*.55)*al*smoothstep(.38,.62,rum(vP.xz*.35+vP.y*.16+5.)); } } } diffuseColor.rgb=cc; occ=ril.a*(.25+.75*pow(vD.r,.75));`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=metallo;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(ril.b,.25,1.); { float ba=uBagnato*(.35+.65*smoothstep(.1,.8,(vec4(normalize(vNormal),0.)*viewMatrix).y)); diffuseColor.rgb*=1.-.34*ba; roughnessFactor=mix(roughnessFactor,.30,ba*.75); }')
      .replace('#include <normal_fragment_maps>', `if(vS==8) normal=normalize((viewMatrix*vec4(nRoc,0.)).xyz); else normal=piega(normal,-vViewPosition,k.xy,ril.rg,(vS==7?.55:1.)*${q === 'bassa' ? '.8' : '1.15'});`)
      .replace('#include <emissivemap_fragment>', `if(vD.b>.5){ float e=(vD.b-.5)*2.; float p=.86+.14*sin(uTempo*7.+vP.x*3.)*sin(uTempo*11.3+vP.z*5.); float g=dot(cc,vec3(.33)); totalEmissiveRadiance+=vec3(2.0,.80,.20)*(1.+uNotte*.6)*e*p*smoothstep(.0,.14,g+.02); } if(uNotte>.01&&vS==5&&k.x<.25&&k.y<.25){ float ca=smoothstep(.09,.44,dot(texture(uCol,k).rgb,vec3(.333))), st=smoothstep(.36,.60,rum(vP.xz*.17+floor(vP.y/2.9)*7.3+3.)); totalEmissiveRadiance+=vec3(1.30,.56,.16)*ca*uNotte*mix(.05,.80,st)*(.75+.5*rum(vP.xz*.9+vP.y*.7)); } /* carta delle finestre: dietro qualcuno ha acceso il lume */ if(caldo>.002) totalEmissiveRadiance+=mix(vec3(.60,.11,.018),vec3(1.35,.33,.045),smoothstep(.8,3.,caldo))*caldo*(.84+.16*sin(uTempo*1.3+vP.x*.4+vP.z*.3));`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse=reflectedLight.indirectDiffuse*occ+diffuseColor.rgb*uLuce*vec3(.17,.23,.33)*(1.-vD.r)*smoothstep(.03,.30,vD.r)*ril.a; reflectedLight.indirectSpecular*=occ*occ; reflectedLight.directDiffuse*=mix(1.,occ,.35); if(vS==8) reflectedLight.indirectDiffuse=mix(reflectedLight.indirectDiffuse,vec3(dot(reflectedLight.indirectDiffuse,vec3(.333)))*vec3(.98,1.,.98),.6)*.80; reflectedLight.directSpecular*=(vS==2||vS==12)?occ*.07:occ; if(vS==2||vS==12){ reflectedLight.indirectSpecular*=.15; reflectedLight.indirectDiffuse=reflectedLight.indirectDiffuse*vec3(.98,.98,.94)+diffuseColor.rgb*uLuce*vec3(.62,.62,.66)*(.35+.65*occ); }')
      .replace('#include <opaque_fragment>', 'outgoingLight=foschia(outgoingLight,vP);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'mondo-' + q + sfuma; return m;
}

/** Foglie (addosso alla camera spariscono una per una, i cespugli si ritirano interi; alfa del vertice 1 = cespuglio, verde oliva): ritaglio netto, luce morbida dalle normali a guscio, sole che attraversa. */
/** `scura`: aghi di cedro, verde cupo e freddo. Stesso programma delle altre chiome, cambia solo un numero. */
export function materialeFoglie(q: Qualita, tex: THREE.Texture, scura = false): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ fog: false, roughness: 0.85, metalness: 0, side: THREE.DoubleSide, map: tex, alphaTest: 0.42 }); m.shadowSide = THREE.DoubleSide;
  m.onBeforeCompile = (s) => {
    comuni(s); s.uniforms.uScura = { value: scura ? 1 : 0 };
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 color; varying vec4 vD; varying vec3 vP; varying vec3 vT; flat varying float vF; uniform vec3 uCam; ${GLSL_VENTO}`)
      .replace('#include <uv_vertex>', 'vMapUv=uv*32.;')
      .replace('#include <begin_vertex>', `vec3 transformed=position; vD=color; vec4 pm=vec4(transformed,1.); vT=vec3(1.); vF=fract(sin(float(gl_VertexID/4)*12.9898)*4375.85); // ogni scheda di foglie ha quattro vertici di fila: il suo caso
if((gl_VertexID&1)==1&&!(vMapUv.x<.5&&vMapUv.y>.5)) transformed+=normal*(color.a>.5?.05:.13)*(vF>.5?1.:-1.); // ogni scheda è piegata lungo la diagonale, chi in dentro e chi in fuori: di taglio non è più una riga dritta
#ifdef USE_INSTANCING
{ float h=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*437.5); if(color.a>.5) vT=h<.38?vec3(.92,.94,.90):h<.72?vec3(.80,.88,.90):vec3(1.,.95,.84); else vT=h<.38?vec3(1.,1.,.96):h<.72?vec3(.80,.93,.98):vec3(1.20,1.08,.80); }
vec4 bs=instanceMatrix*vec4(0.,0.,0.,1.); if(color.a>.5) transformed*=smoothstep(3.5,4.6,distance(bs.xz,uCam.xz)); pm=instanceMatrix*vec4(transformed,1.);
#endif
pm=modelMatrix*pm; vP=pm.xyz; transformed+=vento(pm.xyz,color.b*.42);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vD; varying vec3 vP; varying vec3 vT; flat varying float vF; uniform float uScura; uniform vec3 uGiocatore; ${GLSL_FOSCHIA}${GLSL_RUMORE}`)
      .replace('#include <map_fragment>', `float dc=distance(vP,uCam); if(vD.b<.002&&dc<70.&&dc<45.+25.*cas(floor(vMapUv))) discard; vec4 tx=texture2D(map,vMapUv,-.9); tx.rgb=mix(tx.rgb,vec3(.098,.120,.042),.30*smoothstep(18.,62.,dc))*(1.-.20*smoothstep(14.,45.,dc)); vec3 fv=normalize(cross(dFdx(vP),dFdy(vP))); float tg=abs(dot(fv,normalize(uCam-vP)));
if(vD.a>.5) tx.rgb=(1.+1.2*smoothstep(1.15,1.45,tx.r/max(tx.g,.001)))*mix(vec3(dot(tx.rgb,vec3(.3,.6,.1))),tx.rgb,.78)*vec3(.88,.80,.78)*mix(mix(.40,.74,smoothstep(16.,60.,dc)),1.04,smoothstep(.08,.58,vD.r)); // cespugli: verde spento come l'erba, scuri dove toccano terra; i fusti bruni schiariti, altrimenti sembrano pali neri
 if(vD.a<.5&&dc<60.) tx.a-=.62*smoothstep(.56,.80,rum(vMapUv*46.+vF*61.))*(1.-smoothstep(38.,60.,dc)); // qualche fogliolina manca, in ogni scheda in un punto diverso: orlo rotto e cielo che passa
 if(vD.a>.5&&dc>9.) tx.a-=.60*smoothstep(.50,.68,rum(vP.xz*2.7+vP.y*3.9))*smoothstep(9.,18.,dc)*smoothstep(.22,.55,vD.r); /* cespugli da lontano: buchi e punte, non una palla */
 tx.a*=smoothstep(.12,.34,tg); if(dc<16.&&vD.a<.5){ vec3 e=uGiocatore+vec3(0.,1.1,0.), ab=uCam-e; float t=dot(vP-e,ab)/max(dot(ab,ab),.01); if(t>.04){ float d=length(vP-e-ab*clamp(t,0.,1.)), vis=smoothstep(1.1,2.3,d+.5*(1.-min(t,1.))); if(vis<cas(floor(vMapUv*26.)+.5)) discard; } } /* le fronde fra la camera e l'eroe si aprono */ if(dc<2.6&&vD.a<.5){ vec2 fo=floor(vMapUv*22.)+.5; if(smoothstep(1.1,2.6,dc)<cas(fo)) discard; } { float lf=dot(tx.rgb,vec3(.30,.60,.10)), ver=1.-smoothstep(1.10,1.35,tx.r/max(tx.g,.001)); bool fel=vMapUv.x<.5&&vMapUv.y>.5; tx.rgb=mix(tx.rgb,lf*(uScura>.5?vec3(.66,.98,.70):fel?vec3(1.62,1.80,.80):vec3(1.01,1.22,.62)),uScura>.5?.75:ver*.82); } // verde oliva della bozza, uguale per chiome, cespugli e felci
 vec3 sch=vD.a>.5?vec3(1.):mix(.74,1.22,vF)*mix(vec3(.90,1.,.98),vec3(1.16,1.04,.70),smoothstep(.55,.95,fract(vF*7.31))); // ogni fronda ha la sua età: nuove chiare e gialle, vecchie scure
 diffuseColor=vec4(tx.rgb*vec3(1.02,.94,1.08)*(.42+1.16*vD.g)*sch*mix(vec3(1.),vT,.85)*mix(vec3(.90,.98,1.),vec3(1.12,1.10,.92),smoothstep(-.25,.75,dot(normalize((vec4(normalize(vNormal),0.)*viewMatrix).xyz),uSole)))*mix(vec3(1.),vec3(1.06,1.,.88),rum(vP.xz*.35)),tx.a); { float an=antichi(vP.xz); diffuseColor.rgb=mix(diffuseColor.rgb,dot(diffuseColor.rgb,vec3(.3,.6,.1))*vec3(1.12,.98,.70),an*.7); }`)
      .replace('#include <alphatest_fragment>', 'if(diffuseColor.a<alphaTest) discard; diffuseColor.a=1.;')
      // le due facce si illuminano come il guscio: niente schede piatte
      .replace('#include <normal_fragment_begin>', `vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal; float faceDirection=1.;${q === 'alta' || q === 'ultra' ? ' if(dc<30.){ vec2 fg=vMapUv*52.+vF*37.; normal=normalize(normal+(1.-smoothstep(12.,30.,dc))*1.15*(vec3(rum(fg),rum(fg+19.),rum(fg+43.))-.5)); } /* ogni mazzetto guarda da una parte sua: con una luce sola per scheda si vedeva il cartoncino */' : ''}`)
      .replace('#include <aomap_fragment>', `float o=vD.r; reflectedLight.indirectDiffuse*=mix(o,1.,.12)*1.32; reflectedLight.indirectSpecular*=o*o*.35; reflectedLight.directSpecular*=o*.16;
{ vec3 L=normalize((viewMatrix*vec4(uSole,0.)).xyz); float w=max(0.,-dot(normal,L)*.6+.25); reflectedLight.directDiffuse=reflectedLight.directDiffuse*mix(.55,1.,o)+diffuseColor.rgb*uLuce*vec3(.98,1.,.70)*w*o*.46; float cv=max(0.,-dot(normalize(vViewPosition),L)); cv*=cv; reflectedLight.directDiffuse+=diffuseColor.rgb*uLuce*vec3(1.25,1.15,.50)*cv*cv*(.25+.75*o)*1.1; } // guardando verso il sole le foglie si accendono`)
      .replace('#include <opaque_fragment>', 'outgoingLight=foschia(outgoingLight,vP);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'foglie-' + q; return m;
}

/** Ombre che seguono vento e ritaglio. */
export function ombraFoglie(tex: THREE.Texture): THREE.MeshDepthMaterial {
  const m = new THREE.MeshDepthMaterial({ map: tex, alphaTest: 0.42, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => { s.uniforms.uTempo = uniformi.uTempo; s.uniforms.uVento = uniformi.uVento;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 color; ${GLSL_VENTO}`).replace('#include <uv_vertex>', 'vMapUv=uv*32.;')
      .replace('#include <begin_vertex>', `vec3 transformed=position; vec4 pm=vec4(transformed,1.);
#ifdef USE_INSTANCING
pm=instanceMatrix*pm;
#endif
transformed+=vento((modelMatrix*pm).xyz,color.b*.42);`); };
  m.customProgramCacheKey = () => 'ombra-foglie'; return m;
}

/** Il suolo sotto i venti metri, solo in alta: la materia si scrive come un'altezza sola (metri) e la luce la legge da lì. */
const SUOLO_VICINO = /* glsl */`
// steli: tre piani di fili lunghi e sottili uno sopra l'altro. x = altezza 0..1 (0 = si vede il fondo), y = caso del filo che sta sopra
vec2 steli(vec2 u,vec2 m,float quanti){ vec2 o=vec2(0.); for(int k=0;k<3;k++){ float fk=float(k), a=cas(floor(u*(2.3+.5*fk)+fk*.37)+fk*19.)*6.283, s=sin(a), c=cos(a); /* ogni ciuffo cade per conto suo: con tre versi soli il prato sembrava una stuoia */ vec2 g=(mat2(c,s,-s,c)*u+fk*13.7)*m; float r=floor(g.y); g.x+=cas(vec2(r,3.+fk))*9.; float t=cas(vec2(floor(g.x),r)+fk*31.); if(t>quanti) continue; vec2 f=fract(g); float v=(1.-smoothstep(.05,.5*(1.-.6*f.x),abs(f.y-.5)))*smoothstep(0.,.10,f.x)*smoothstep(1.,.90,f.x)*(.40+.30*fk); if(v>o.x) o=vec2(v,fract(t*17.3)); } return o; }
// foglia caduta, al massimo una per casella. x = quanto copre, y = ombra attorno, z = caso, w = dorso (la nervatura è il fondo)
vec4 foglia(vec2 p,float quante){ vec2 i=floor(p); if(cas(i+71.)>quante) return vec4(0.); float h=cas(i+41.), a=cas(i+29.)*6.283, s=sin(a), c=cos(a); vec2 f=mat2(c,s,-s,c)*(fract(p)-.5-(vec2(cas(i+5.),cas(i+13.))-.5)*.40)/(.17+.10*h); f.y+=(h-.5)*1.1*f.x*f.x; float l=(1.-f.x*f.x)*(.46+.20*f.x)-abs(f.y)+.05*sin(f.x*21.)*(1.-abs(f.x)); return vec4(smoothstep(.0,.09,l),smoothstep(-.34,.02,l),h,smoothstep(.0,.12,abs(f.y))); }
vec3 gobba(vec3 P,vec3 N,float h){ vec3 a=dFdx(P), b=dFdy(P), r1=cross(b,N), r2=cross(N,a); float d=dot(a,r1); vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2)/max(abs(d),1e-9); return normalize(N-g*min(1.,.85/max(length(g),1e-4))); } // la pendenza ha un tetto: sui bordi netti la normale si rovesciava e faceva puntini neri`;

/** Terreno: terra, erba, roccia e lastre mescolate con l'altezza della grana. */
export function materialeTerreno(q: Qualita, pesi: THREE.Texture, lato: number, pesi2: THREE.Texture, pelo: THREE.Texture): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ fog: false, roughness: 1, metalness: 0 }), fine = q === 'alta' || q === 'ultra';
  m.onBeforeCompile = (s) => {
    comuni(s); s.uniforms.uPesi = { value: pesi }; s.uniforms.uPesi2 = { value: pesi2 }; s.uniforms.uPelo = { value: pelo };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 pes; varying vec3 vP; varying vec3 vNm; varying vec4 vPes;').replace('#include <begin_vertex>', 'vec3 transformed=position; vP=(modelMatrix*vec4(position,1.)).xyz; vNm=normal; vPes=pes;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
precision highp sampler2DArray; uniform sampler2DArray uCol; uniform sampler2DArray uRil; uniform sampler2D uPesi; uniform sampler2D uPesi2; uniform sampler2D uPelo; uniform vec3 uGiocatore; uniform float uTempo; varying vec3 vP; varying vec3 vNm; varying vec4 vPes; float occ, pozza=0.; vec4 ril; vec4 nTer=vec4(0.); ${GLSL_FOSCHIA}${GLSL_RUMORE}${GLSL_NORMALE}${roccia(q)}
float pistaX(float z){ return z>-40.?5.4*smoothstep(2.,-20.,z):5.4+sin((z+40.)*.025)*14.; }
// solchi di carro: x = -1 in fondo al solco, + sul bordo di terra smossa; y = pendenza di lato. Larghi e stretti a tratti, spariscono dove la terra è dura
vec2 solchi(vec2 u){ float w=(rum(u*.21)-.5)*1.1, g=0., p=0.; for(int k=0;k<2;k++){ float c=pistaX(u.y)+(k==1?-4.2*smoothstep(-22.,4.,u.y):.35*smoothstep(-14.,6.,u.y)*4.)+w, fk=float(k)*9.; float s=u.x-c, la=s>0.?1.:-1.; vec2 v=u+la*17.;
 float gr=mix(.72,1.75,rum(v*.62+fk)*.65+rum(v*2.1+3.)*.35), a=(abs(s)-.74+(rum(u*vec2(1.,2.3)+4.)-.5)*.20+(rum(u*5.1)-.5)*.13+(rum(u*13.)-.5)*.06)*gr, m=smoothstep(.36,.60,rum(v*vec2(1.1,.42)+fk)*.72+rum(u*2.7)*.28)*smoothstep(k==1?8.:11.,2.,u.y)*smoothstep(-212.,-194.,u.y); if(abs(a)>.62) continue;
 float b=abs(a)-.27, f=exp(-a*a*a*a/.0009), o=exp(-b*b/.0075)*(.25+1.1*rum(u*3.3+la*5.)); float h=(.55*o-f)*m; if(abs(h)>abs(g)){ g=h; p=(f*4.*a*a*a/.0009-.55*o*b/.0037*sign(a))*m*la*.021; } } return vec2(g,p); }
// impronte: conche ovali sparse dove si passa, x e y = pendenza, z = quanto
vec3 impronte(vec2 u){ vec2 c=u*1.55, i=floor(c), f=fract(c)-.5; float h=cas(i+3.); if(h>.46) return vec3(0.); vec2 o=(vec2(cas(i+11.),cas(i+23.))-.5)*.5, d=f-o; float a=(cas(i+31.)-.5)*1.5, s=sin(a), k=cos(a); d=mat2(k,s,-s,k)*d; vec2 e=d/vec2(.085,.19); e.x/=1.-.28*e.y*step(0.,e.y); float r=length(e); float b=exp(-pow(r-1.,2.)*9.); return vec3(mat2(k,-s,s,k)*(e/max(r,.1))*b*(r<1.?1.:-.45),smoothstep(1.1,.55,r)); }
// ciottoli: xy = pendenza, z = tinta, w = quanto il sasso copre (0 = terra). quanti 0..1 = quante caselle hanno un sasso
vec4 ciottoli(vec2 p,float quanti){ vec2 i=floor(p),f=fract(p),b=vec2(0.); float d=9.,e=9.,h=0.,c=1.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(float(x),float(y)), r=g+.12+.76*vec2(cas(i+g),cas(i+g+57.))-f; float D=dot(r,r); if(D<d){ e=d; d=D; b=r; h=cas(i+g+91.); c=cas(i+g+33.); } else if(D<e) e=D; } float m=mix(.20,.60,cas(vec2(h*91.,c*57.))), q=sqrt(d)+(rum(p*3.1)-.5)*.16; float o=smoothstep(.02,.16,sqrt(e)-q)*smoothstep(m,m*.72,q)*step(c,quanti); return vec4(-b*.95*o,h,o); }${fine ? SUOLO_VICINO : ''}`)
      .replace('#include <map_fragment>', `vec2 u=vP.xz; float oltre=smoothstep(168.,192.,distance(u,uGiocatore.xz)); /* le carte coprono i dintorni dell'eroe: più in là il suolo è scritto nei vertici */ vec4 w=mix(texture2D(uPesi,u/${lato.toFixed(1)}+.5),vec4(vPes.rg,1.,vPes.a),oltre); float gr=rum(u*1.7)*.6+rum(u*5.3)*.4, la=rum(u*.11), me=rum(u*.43+7.);
vec2 uT=u*.25, uE=u*.36; vec3 cT=texture(uCol,vec3(uT,9.)).rgb; vec4 rT=texture(uRil,vec3(uT,9.));
${q === 'bassa' ? '' : 'float mk=smoothstep(.35,.65,me); vec2 uT2=mat2(.80,.60,-.60,.80)*u*.17+.37; cT=mix(cT,texture(uCol,vec3(uT2,9.)).rgb,mk); vec4 rT2=texture(uRil,vec3(uT2,9.)); rT=mix(rT,rT2,mk);'}
float zb=0., ripido=0., dl=distance(vP,uCam), lon=smoothstep(14.,55.,dl); vec2 orma=fwidth(u); // orma: quanto terreno sta in un pixel
${q === 'bassa' ? '' : `if(dl<16.){ float k=1.-smoothstep(5.,16.,dl); vec2 uF=mat2(.28,.96,-.96,.28)*u*1.15; vec3 gF=texture(uCol,vec3(uF,9.)).rgb; vec4 rF=texture(uRil,vec3(uF,9.)); cT*=mix(1.,clamp(dot(gF,vec3(1.76)),${fine ? '.35' : '.45'},1.7),k*${fine ? '.85' : '.52'}); rT.rg+=(rF.rg-.5)*.80*k; } // grana fine vicino alla camera`}
float zo=rum(u*.021)*.6+rum(u*.063+3.)*.4; cT*=(.88+.20*la)*(.94+.12*me)*vec3(1.40,1.27,1.08); float um=smoothstep(.60,.80,rum(u*.31+11.)*.72+rum(u*1.5)*.28); cT*=mix(vec3(1.),vec3(.70,.69,.70),um*.75);
vec2 so=solchi(u)*mix(1.,.10,smoothstep(11.,24.,dl)); cT*=(1.+.30*min(so.x,0.)+.16*max(so.x,0.))*clamp(1.-1.5*so.y*(1.-smoothstep(25.,60.,dl)),.62,1.42); /* sponda al sole chiara, sponda opposta scura */ ${q === 'bassa' ? '' : 'float vp=(1.-smoothstep(9.,20.,dl))*smoothstep(.30,.52,rum(u*.23+17.))*(1.-smoothstep(10.,34.,length(u-vec2(3.,-6.)))); vec3 im=impronte(u)*vp; cT*=1.-.34*im.z;'}
vec2 uL=mat2(.6,.8,-.8,.6)*u*.043; vec3 cE=mix(texture(uCol,vec3(uE,10.)).rgb,textureLod(uCol,vec3(uL,10.),9.).rgb*.55+vec3(.085,.090,.036)*(.7+.6*me),lon)*mix(vec3(1.10,1.02,.78),vec3(.82,.98,.86),smoothstep(.30,.68,zo))*(.86+.28*rum(u*.17))*mix(vec3(1.18,1.24,1.02),vec3(1.62,1.58,1.22),la); vec4 rE=texture(uRil,vec3(uE,10.)); rE=mix(rE,vec4(.5,.5,.92,.86),lon*.85); rT.rg=mix(rT.rg,vec2(.5),lon*.6);
float fi=rum(u*3.1)*.42+rum(u*8.3)*.33+rum(u*23.)*.25; float hE=dot(texture(uCol,vec3(uE,10.)).rgb,vec3(.33)); // il bordo del prato è fatto di fili, non di una sfumatura
${fine ? 'float cu=rum(u*1.7+3.)*.58+rum(u*4.3)*.42, nudo=smoothstep(.36,.22,cu)*(1.-lon);' : ''} // cuscini d'erba e conche fra l'uno e l'altro: lì la terra entra nel prato
float eb=w.r-.44${fine ? '-nudo*.34+(rum(u*.83+27.)-.5)*.55*(1.-abs(w.r*2.-1.))*(1.-lon)' : ''}+(fi-.5)*.95*(1.-abs(w.r*2.-1.)*.35)+(hE-.085)*4.4*(1.-lon)-(rT.a-.8)*.95*(1.-lon)+(dot(cT,vec3(.333))-.20)*-.8*(1.-lon); float e=smoothstep(-mix(.045,.36,lon),mix(.065,.36,lon),eb); cE=mix(cE,cT*vec3(.86,.94,.62),.42*(1.-smoothstep(.0,.42,eb))+.20*smoothstep(.45,.75,rum(u*.8+3.))*(1.-lon));
float selv=smoothstep(34.,60.,length(u+vec2(0.,6.))); cE*=mix(vec3(1.),mix(vec3(.74,1.,1.06),vec3(1.02,1.05,.92),smoothstep(.30,.70,rum(u*.13+41.)*.6+rum(u*.52+5.)*.4)),selv*smoothstep(.985,.90,normalize(vNm).y)); // pendii: verde fresco a zone, mai una tinta senape sola
 cT=mix(cT,vec3(dot(cT,vec3(.333)))*vec3(1.16,.99,.75),.45*selv)*mix(1.,.86,selv); cT=mix(cT,vec3(.150,.142,.062)*(.8+.5*me),.70*selv*lon); cT*=1.-.32*(1.-smoothstep(.0,.16,abs(eb+.12)))*(1.-lon); // terra dei pendii grigia, più scura sotto il bordo dell'erba
float al=erbaAlta(u)*smoothstep(.5,.9,w.r); cE*=mix(vec3(1.),vec3(.92,.80,.62),al); vec2 w2=mix(texture2D(uPesi2,u/${lato.toFixed(1)}+.5).rg,vec2(0.,vPes.b),oltre); cE*=mix(vec3(1.),mix(vec3(.74,.79,.76),vec3(1.14,1.11,1.02),clamp((rum(u*.05+9.)*.62+rum(u*.14+2.)*.38-.25)*2.,0.,1.)),lon); { float ci=rum(u*.75+31.)*.45+rum(u*1.9)*.33+rum(u*4.3+7.)*.22, ch=smoothstep(.42,.60,ci+.22*(al-.4)); cE*=mix(1.,mix(1.10,.60,ch)+.55*smoothstep(.60,.72,ci),lon*.55*smoothstep(.42,.62,rum(u*.055+13.))*(1.-smoothstep(24.,48.,dl))); }
 ${fine ? 'if(lon>.02&&oltre<.99){ zb=rum(u*.31+5.)*.50+rum(u*.83+11.)*.32+rum(u*2.1+3.)*.18; ripido=smoothstep(.97,.80,normalize(vNm).y); }' : ''}
 cE=mix(cE,dot(cE,vec3(.3,.6,.1))*mix(vec3(1.16,1.10,.40),vec3(.98,1.12,.42),smoothstep(.3,.7,rum(u*.035+4.))),.85*lon)*(1.+lon*(1.-smoothstep(70.,150.,dl))*((rum(u*1.3)-.5)*.24+(rum(u*3.9)-.5)*.34${fine ? '+(rum(u*3.9+40.)-.5)*.22+(rum(u*9.7+3.)-.5)*.75*(1.-smoothstep(.25,.8,orma.y*9.7))' : ''})); cE*=mix(vec3(1.01,.905,1.17),vec3(.95,.975,1.08),lon); /* da lontano la terra che traspare tirava al bruno: qui il verde resta verde. Vicino: verde oliva come nella bozza: rosso e verde quasi pari */ ${fine ? 'if(zb>0.){ float fv=lon*(1.-oltre)*(1.-smoothstep(110.,170.,dl)); cE*=mix(vec3(1.),mix(vec3(.66,.76,.70),vec3(1.12,1.12,1.06),smoothstep(.30,.68,zb)),fv); e*=1.-fv*.85*smoothstep(.25,.9,ripido)*smoothstep(.40,.30,rum(u*vec2(.55,.55)+71.)*.6+rum(u*1.7+9.)*.4+.10*(1.-ripido)); }' : ''} // da lontano una tinta sola a macchie larghe, con la grana dell'erba: niente sbavature gialle e verdi. Sui pendii l'erba sta a cuscini e dove è ripido spunta la terra
 // da lontano l'erba alta resta a ciuffi: base scura e punte chiare
 float bo=max((1.-smoothstep(.0,.12,w.a)),smoothstep(.35,.85,w2.g+(rum(u*.9+5.)-.5)*.5)*smoothstep(26.,40.,length(u+vec2(0.,6.))))*(1.-w.g); if(bo>.02){ float fs=rum(u*17.)*.45+rum(mat2(.8,.6,-.6,.8)*u*39.+3.)*.55; vec3 cf=mix(vec3(.120,.074,.032),vec3(.235,.160,.075),rum(u*27.)); float kf=bo*smoothstep(.60,.70,fs+.30*(rum(u*.7)-.5))*(1.-.6*lon); cE=mix(cE*mix(1.,.84,bo),cf,kf*.8); cT=mix(cT*mix(1.,.80,bo),cf,kf*.6); } { float an=antichi(u); if(an>.01){ float l=dot(cE,vec3(.3,.6,.1)), z=smoothstep(.34,.66,rum(u*.07+3.)*.6+rum(u*.31)*.4); cE=mix(cE,l*mix(vec3(1.36,1.10,.66),vec3(.96,.98,.84),z)*mix(1.,.72,smoothstep(.55,.75,rum(u*.52+19.))),an*.86); cT=mix(cT,vec3(dot(cT,vec3(.34)))*vec3(1.10,.96,.78)*.84,an*.8); } } // prato vecchio: paglia e grigio, mai verde vivo
 ${fine ? `float alto=0., vn=1.-smoothstep(10.,26.,dl); if(vn>.01){ float px=.5*(orma.x+orma.y), k1=(1.-smoothstep(.22,.62,px*20.))*vn, k2=(1.-smoothstep(.22,.62,px*40.))*vn, an=antichi(u), zoL=smoothstep(.34,.66,rum(u*5.1+9.)*.6+rum(u*2.2)*.4); vec2 wu=u+vec2(rum(u*1.9),rum(u*1.9+17.))*.09;
  cE*=mix(vec3(1.),mix(.56,1.06,smoothstep(.22,.66,cu))*vec3(.80,.90,.88),vn); cT*=mix(1.,.60,smoothstep(.40,.85,w.r)*vn); /* la terra sotto il prato è umida e scura, non polvere */ { float ep=smoothstep(-.30,.25,w.r-.44-nudo*.34); alto+=(cu*.07+.035)*ep+(zoL*.012+.055*rum(u*1.15+7.)+.022*rum(u*3.1+21.))*(1.-ep); } // solo forme larghe: con la grana fine la luce si rovesciava punto per punto
  if(e>.01){ vec2 a=k1>.01?steli(wu,vec2(3.4,20.),.80):vec2(.5), b=k2>.01?steli(wu*mat2(.6,.8,-.8,.6)+7.,vec2(5.5,40.),.85):vec2(.5); float h=mix(mix(.55,a.x,k1),b.x,k2*.55); vec3 fo=mix(cE*.34,vec3(.050,.040,.020),.35); // sotto i fili c'è buio e terra, non altro verde
   vec3 fi1=cE*mix(.86,1.42,h)*mix(vec3(.90,1.02,.86),vec3(1.12,1.04,.86),a.y); fi1=mix(fi1,vec3(.262,.205,.098)*(.55+.75*h),step(.80,mix(a.y,b.y,step(.5,b.x)))*.70); cE=mix(cE,mix(fo,fi1,smoothstep(.06,.42,h)),max(k1,k2)*.74); }
  if(e<.99){ float g1=rum(u*11.)*.5+rum(u*27.)*.5, zo1=zoL; cT*=mix(vec3(1.),(.48+.96*g1)*mix(.88,1.05,zo1)*mix(vec3(.76,.77,.80),vec3(1.09,1.05,.98),smoothstep(.30,.68,rum(u*.62+13.)*.7+rum(u*2.6)*.3)),vn*.85); float k3=(1.-smoothstep(.22,.62,px*85.))*vn; vec2 p=k3>.01?steli(wu+3.+.12*vec2(rum(u*5.),rum(u*5.+9.)),vec2(6.5,85.),.05+.24*smoothstep(-.55,.05,eb)):vec2(0.); cT=mix(cT*mix(1.,.80,k3*smoothstep(.0,.2,p.x)),mix(vec3(.225,.170,.095),vec3(.120,.085,.050),p.y),k3*smoothstep(.12,.40,p.x)*.62); } } // zolle, paglia e radichette che dal prato scendono sulla terra` : ''}
 vec3 c=mix(cT,cE,e); ril=mix(rT,rE,e);
 ${fine ? `if(vn>.01){ float sk=(1.-braci(u))*(1.-.8*antichi(u))*(1.-smoothstep(.2,.6,w2.r))*vn, q1=(.035+.42*w2.g+.09*smoothstep(.55,.72,rum(u*.29+51.)))*step(.001,sk); vec4 f1=foglia(u*6.3+cu*.3,q1), f2=foglia(mat2(.8,.6,-.6,.8)*u*9.7+5.,q1*1.25); vec4 ff=f1.x>f2.x?f1:f2; c*=1.-.46*max(f1.y,f2.y)*sk; vec3 cf=mix(mix(vec3(.125,.072,.030),vec3(.270,.180,.072),fract(ff.z*7.3)),vec3(.185,.175,.062),step(.72,fract(ff.z*13.1)))*(.62+.38*ff.w)*(.75+.5*rum(u*61.)); c=mix(c,cf,ff.x*sk*.94); alto+=ff.x*.008*sk*(.4+.6*ff.w); }` : ''}
float gola=0.; { float zr=-72.+6.*sin(u.x*.05+1.)+3.*sin(u.x*.021), fx=max(smoothstep(-33.,-37.,u.x)*step(-95.,u.x),smoothstep(45.,49.,u.x)*step(u.x,99.)); gola=fx*smoothstep(4.2,2.6,abs(u.y-zr)+(gr-.5)*1.6); } /* la sponda scavata dal ruscello è roccia, non terra liscia */ float pz=smoothstep(.70,.52,normalize(vNm).y+(gr-.5)*.10-.24*gola); if(pz>.01){ vec3 cr,nr; vec4 rr; roccia(vP,normalize(vNm),cr,rr,nr); nTer=vec4(nr*(1.05-.35*smoothstep(60.,160.,dl)),pz); float lr=dot(cr,vec3(.333)); cr=mix(vec3(lr)*vec3(.80,.86,.80),cr*vec3(.76,.80,.80),.42)*mix(mix(vec3(.62,.74,.75),vec3(.80,.84,.85),smoothstep(190.,250.,max(abs(vP.x),abs(vP.z)))),vec3(1.),smoothstep(30.,130.,dl))*mix(.55,1.,smoothstep(.02,.11,lr));
vec3 fb=vec3(rum(vP.zy*vec2(.17,.23)+vP.x*.06),rum(vP.xz*.13+5.),rum(vP.xy*vec2(.17,.23)+vP.z*.06+11.))*5.+vec3(rum(vP.zy*.9),rum(vP.xz*.9),rum(vP.xy*.9))*.55, fz=fract(fb); // il terreno non ha blocchi modellati: li fa la luce, a facce piane con la fessura in mezzo, come la parete accanto
nTer.xyz+=(clamp(floor(fb),1.,3.4)-vec3(2.6,2.6,2.6))*vec3(.62,.34,.62); nTer.xyz*=min(1.,.95/max(length(nTer.xyz),.01)); /* mai tanto storta da guardare dall'altra parte: sulle pareti in ombra faceva macchie chiare */ float fes=min(min(min(fz.x,1.-fz.x),min(fz.y,1.-fz.y)),min(fz.z,1.-fz.z)); cr*=mix(mix(.42,.86,smoothstep(20.,50.,dl)),1.,smoothstep(.0,.13,fes))*(.62+.55*cas(floor(fb.xy)+floor(fb.z)*7.)); c=mix(c,cr,pz); ril=mix(ril,vec4(.5,.5,rr.z,rr.a),pz); }
if(w.g>.02){ vec2 ul=u*.33; vec4 rl=texture(uRil,vec3(ul,11.)); float l=smoothstep(.35,.6,w.g+(gr-.5)*.5); vec3 cl=texture(uCol,vec3(ul,11.)).rgb; { float an=antichi(u); if(an>.01){ float lu=dot(cl,vec3(.333)), us=rum(u*.8+4.)*.6+rum(u*3.1)*.4; cl=mix(cl,lu*vec3(.92,.90,.84)*mix(.42,.74,us),an); cl=mix(cl,c,an*smoothstep(.52,.70,rum(u*.55+61.)*.65+rum(u*2.2)*.35+(.16-lu)*.9)); } } c=mix(c,cl,l); /* le lastre degli antichi: consumate, a tratti sotto la terra */ ril=mix(ril,rl,l); }
c*=1.-.40*w2.g*smoothstep(26.,52.,dl); // oltre le ombre vere, sotto le chiome resta scuro
vec2 ciot=vec2(0.); { float zc=-72.+6.*sin(u.x*.05+1.)+3.*sin(u.x*.021), rv=1.-smoothstep(4.2,6.5,abs(u.y-zc)+max(0.,abs(u.x-2.)-90.)), nb=rum(u*2.3)*.6+rum(u*7.)*.4; float bagna=0., gh=0., umr=0.;
if(rv>.01){ float hw=vP.y-texture2D(uPelo,vec2((u.x+88.)/180.,.5)).r+(nb-.5)*.10; bagna=rv*(1.-smoothstep(.15,.25,hw))*(1.-.85*lon); gh=rv*(1.-smoothstep(.12,.42,hw))*smoothstep(.25,.55,rum(u*.35+3.)*.6+nb*.5); }
gh=max(gh,smoothstep(.30,.75,w2.r+(nb-.5)*.7)*(1.-pz)); ${q === 'bassa' ? 'c=mix(c,vec3(.165,.150,.125)*(.6+.8*nb),gh*.7);' : `float sp=(1.-w.g)*(1.-e)*${fine ? '(1.-.35*smoothstep(30.,46.,length(u+vec2(0.,6.))))' : '(1.-smoothstep(30.,46.,length(u+vec2(0.,6.))))'}*(.035+.20*smoothstep(.50,.72,rum(u*.37+21.))+.40*max(so.x,0.)), tn=max(gh*.85,sp); float vi=1.-smoothstep(12.,26.,dl);
if(gh>.03&&vi<.99){ vec4 kb=ciottoli(u*.62+nb*.55,.72), kc=ciottoli(u*1.6+nb*.5+7.,.85); vec3 fr=mix(vec3(.115,.118,.052),vec3(.105,.098,.086),smoothstep(.35,.62,rum(u*.19+3.)))*(.6+.7*nb); // ghiaione visto da lontano: massi e sassi veri con le ombre in mezzo ed erba tra l'uno e l'altro, non una macchia grigia
fr=mix(fr,mix(vec3(.080,.080,.076),vec3(.150,.144,.128),kc.z)*(.55+.45*kc.w)*(.7+.6*nb),kc.w*.75); fr=mix(fr,mix(vec3(.078,.080,.080),vec3(.150,.146,.134),kb.z)*(.55+.45*kb.w)*(.6+.8*nb),kb.w*.85); float qg=gh*(1.-vi); c=mix(c,fr,qg*.92); ciot-=mix(kc.xy,kb.xy*1.4,kb.w)*max(kb.w,kc.w)*qg; } if(tn>.03&&vi>.01){ ${fine ? 'bool pic=gh<=sp&&length(u+vec2(0.,6.))<34.; float sck=gh>sp?9.5:pic?19.:7.5; vi*=1.-smoothstep(.10,.34,.5*(orma.x+orma.y)*sck); if(!pic&&gh<=sp) tn=min(tn*2.+.05,.55);' : ''} vec4 k=ciottoli(u*${fine ? 'sck' : '(gh>sp?9.5:19.)'}+rum(u*3.)*.4,tn); vec3 cs=mix(c,mix(vec3(.105,.092,.074),vec3(.27,.228,.170),k.z*k.z),.72)*(.60+.40*k.w); c=mix(c*(1.-.22*gh*vi),cs,k.w*vi*.9); ciot+=k.xy*vi; ril.b=mix(ril.b,.82,k.w*vi); }`}
{ float ps=.3*cos(u.x*.05+1.)+.063*cos(u.x*.021), dr=(abs(u.y-zc)+max(0.,abs(u.x-2.)-90.)*3.)/sqrt(1.+ps*ps), lb=rum(u*.85+3.)*.60+rum(u*2.9)*.28+rum(u*9.)*.12; umr=1.-smoothstep(.0,.20,dr-2.0-2.3*smoothstep(.28,.70,lb)); umr*=1.-.75*lon; c*=mix(vec3(1.),vec3(.58,.55,.53),umr*(1.-e*.6)*(1.-w.g)); } // la terra bagnata sale oltre l'orlo a lingue irregolari
c*=mix(vec3(1.),vec3(.47,.45,.44),bagna*(1.-.45*umr)); ril.b=mix(ril.b,.42,max(bagna,umr*.55)); c=max(c,rv*lon*vec3(.150,.146,.088)*(.65+.7*nb)); /* da lontano la sponda bagnata era una fessura nera fra acqua e prato */ }
if(u.x<-320.&&abs(u.y)<128.){ float hl=vP.y-2.3+(rum(u*1.3)-.5)*.10+(rum(u*.23)-.5)*.22, bg=1.-smoothstep(.02,.34,hl), or2=exp(-pow((hl-.36)/.045,2.))*smoothstep(.4,.6,rum(u*.6)); c*=mix(vec3(1.),vec3(.40,.385,.385),bg*(1.-pz)); c*=1.-.25*or2; ril.b=mix(ril.b,.30,bg*(1.-e)); } // sabbia bagnata: scura e lucida, con l'orlo che l'onda ha lasciato
float brace=0.; { float br=braci(u), ce=cedri(u)*(1.-pz); { float ag=rum(u*17.)*.45+rum(mat2(.8,.6,-.6,.8)*u*39.+3.)*.55, ma=smoothstep(.30,.62,rum(u*.33+5.)*.7+rum(u*1.4)*.3); if(ce>.01){ // aghi secchi, muschio a macchie larghe con l'orlo sfrangiato, e il sole che passa tra i palchi
 vec3 ago=mix(vec3(.058,.034,.017),vec3(.165,.088,.036),ag*ag*1.5)*(.75+.5*me); float mb=rum(u*.16+23.)*.55+rum(u*.62+3.)*.30+rum(u*3.7)*.15, mu=smoothstep(.545,.655,mb+(ag-.5)*.22), so2=smoothstep(.50,.70,rum(u*.23+vec2(41.,7.))*.65+rum(u*.8+12.)*.35); vec3 mus=mix(vec3(.024,.034,.012),vec3(.088,.098,.030),ag*.65+.35*rum(u*7.))*(.8+.5*me);
 float vv=1.-smoothstep(7.,17.,dl); if(vv>.01){ float ne=0., og=1.; vec2 uw=u+vec2(rum(u*1.9),rum(u*1.9+17.))*.09; for(int k=0;k<4;k++){ float a=float(k)*.81+.35, s0=sin(a), k0=cos(a); vec2 q=mat2(k0,s0,-s0,k0)*uw+float(k)*13.7; vec2 g=vec2(q.x*5.5,q.y*46.); g.x+=cas(vec2(floor(g.y),3.))*9.; float t=cas(floor(g)+float(k)*31.); vec2 f=fract(g); float f1=step(.62,t)*smoothstep(.5,.28,abs(f.y-.5))*smoothstep(.02,.12,f.x)*smoothstep(.98,.80,f.x); if(f1>ne){ ne=f1; og=t; } } ago=mix(ago*mix(1.,.62,vv),mix(vec3(.085,.043,.018),vec3(.205,.118,.052),fract(og*17.)),ne*vv*.80); mus=mix(mus,mus*(.55+1.1*cas(floor(u*46.)))*(.7+.6*rum(u*31.)),vv*.8); }
 c=mix(c,ago,ce*(1.-e*.55)*mix(.70,.97,ma)); c=mix(c,mus,ce*mu*.82); { vec2 v0=u-vec2(-371.5,-326.), v1=vec2(-10.,31.); float pz1=length(v0-v1*clamp(dot(v0,v1)/dot(v1,v1),0.,1.)); float ca=max(1.-smoothstep(5.5,10.5,distance(u,vec2(-382.5,-291.5))+(rum(u*.45)-.5)*5.),1.-smoothstep(1.5,3.6,pz1+(rum(u*.6)-.5)*1.8))*ce; c=mix(c,mix(cT,vec3(.115,.083,.055),.45)*(.72+.5*ag)*mix(.45,1.,smoothstep(.9,2.6,distance(u,vec2(-382.5,-291.5)))),ca*.92); } /* terra calpestata attorno al fuoco dei predoni */ c*=mix(1.,mix(.68,1.42,so2),ce); } }
if(br>.01){ vec2 ud=u+vec2(rum(u*.9),rum(u*.9+31.))*.65; float vi=1.-smoothstep(24.,66.,dl), ing=exp(-dot(u-vec2(394.,-196.),u-vec2(394.,-196.))/1500.)+exp(-dot(u-vec2(392.,118.),u-vec2(392.,118.))/1300.)+2.4*exp(-dot(u-vec2(403.,-82.),u-vec2(405.,-84.))/210.), z1=smoothstep(.47,.62,rum(u*.062+13.)*.72+rum(u*.19)*.28+.20*ing), k1=min(crepa(ud*.30),crepa(ud*.098+4.)*2.1+.020-.050*smoothstep(.4,.7,rum(u*.12+6.))), k2=${q === 'bassa' ? '1.' : 'vi>.01?crepa(ud*1.05+rum(u*2.6)*.35+9.):1.'}, la1=mix(.022,.085,rum(u*.7+2.))*mix(1.8,1.,vi), cen=smoothstep(.56,.70,rum(u*.060+51.)*.7+rum(u*.23+9.)*.3)*(1.-z1), f1=(1.-smoothstep(la1*.35,la1+.30*max(orma.x,orma.y),k1))*(1.-.45*cen), f2=(1.-smoothstep(.02,.09,k2))*vi*smoothstep(.35,.6,rum(u*.5+8.)); vec3 ce1=vec3(dot(c,vec3(.34)))*vec3(.46,.385,.35)+vec3(.012,.009,.007)*gr; // cenere e pietra cotta a zolle, crepe scure (orma: quanto terreno sta in un pixel, così lontano la riga si allarga e sbiadisce invece di spezzarsi in puntini); dove la terra è più calda la crepa arde
ce1*=(1.-.80*max(f1,f2*.55))*mix(1.,.55,z1)*(.74+.55*cas(floor(ud*.30)+3.)*.3+.30*rum(u*.21+9.))*(1.+vi*(rum(u*13.)-.5)*.30); ce1=mix(ce1,vec3(.110,.100,.094)*(.62+.5*rum(u*.9+3.)+.35*(rum(u*11.)-.5)),cen*.50); /* letti di cenere tra una zona di crepe e la seguente */ c=mix(c,mix(ce1,vec3(dot(c,vec3(.36)))*vec3(.62,.53,.50)*(.75+.5*rum(vec2(u.x+u.y,vP.y*2.6)*.35)),pz),br*.94); float lc=la1*.45, pc=.30*max(orma.x,orma.y)*.9, cuore=(1.-smoothstep(.0,lc+pc,k1))*mix(1.,lc/(lc+pc),.75), alone=exp(-k1*9.); brace=br*z1*(1.-pz)*smoothstep(.25,.62,rum(u*.55+7.))*(cuore*1.1+alone*.10)*mix(.30,1.,vi); } }
diffuseColor.rgb=c; occ=ril.a*w.b;`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=mix(vec3(.95,.11,.012),vec3(1.75,.37,.045),smoothstep(.25,.95,brace))*brace*(.80+.20*sin(uTempo*1.7+vP.x*.6+vP.z*.4));')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(ril.b,.5,1.); if(uBagnato>.01){ float pi=smoothstep(.90,.985,normalize(vNm).y); pozza=uBagnato*pi*(1.-.7*e)*smoothstep(.55,.69,rum(vP.xz*.31+19.)*.62+rum(vP.xz*1.13)*.28+rum(vP.xz*4.7)*.10+.10*(uBagnato-1.))*(1.-.6*pz); diffuseColor.rgb*=mix(vec3(1.),vec3(.52,.53,.56),uBagnato*(1.-.45*e))*(1.-.35*pozza); roughnessFactor=mix(mix(roughnessFactor,.46,uBagnato*.7*(1.-.5*e)),.13,pozza); }')
      .replace('#include <normal_fragment_maps>', `if(nTer.w>.01){ vec3 nt=normalize((viewMatrix*vec4(normalize(vNm)+nTer.xyz,0.)).xyz); normal=normalize(mix(normal,nt,nTer.w)); } normal=piega(normal,-vViewPosition,vP.xz*.25,ril.rg,1.12); { vec2 so=solchi(vP.xz)*(1.-smoothstep(11.,24.,distance(vP,uCam))); normal=normalize(normal-(viewMatrix*vec4(so.y,0.,0.,0.)).xyz${q === 'bassa' ? '' : '-(viewMatrix*vec4(im.x*.62,0.,im.y*.62,0.)).xyz*(1.-e)+(viewMatrix*vec4(ciot.x,0.,ciot.y,0.)).xyz'}); ${fine ? 'if(vn>.01) normal=normalize(mix(normal,gobba(-vViewPosition,normal,alto),vn*(1.-nTer.w)*(1.-w.g)*(1.-.8*pozza))); if(zb>0.) normal=normalize(mix(normal,gobba(-vViewPosition,normal,zb*.62),lon*(1.-oltre)*(1.-smoothstep(80.,140.,dl))*(1.-nTer.w)));' : ''} } if(pozza>.01){ vec2 go=vP.xz*5.; float gt=uTempo*1.7; vec2 ce=floor(go), fr=fract(go)-.5; float hh=cas(ce+floor(gt+cas(ce)*7.)), ra=fract(gt+cas(ce)*7.)*.55, dd=length(fr); vec2 cerchi=normalize(fr+1e-4)*exp(-pow((dd-ra)/.05,2.))*(1.-ra/.55)*step(.45,hh)*uPioggia; normal=normalize(mix(normal,normalize((viewMatrix*vec4(cerchi.x*.7,1.,cerchi.y*.7,0.)).xyz),pozza)); }`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=occ*mix(mix(vec3(1.04,1.24,1.40),vec3(.96,1.03,.98),selv),vec3(.96,1.,1.06),nTer.w*smoothstep(190.,250.,max(abs(vP.x),abs(vP.z)))); reflectedLight.indirectSpecular*=occ*mix(.4,.24,pozza); reflectedLight.directSpecular*=.4; reflectedLight.directDiffuse*=mix(1.,occ,.58)*smoothstep(.02,.16,w.b);')
      .replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*occ*vec3(.050,.066,.092)*uNotte; outgoingLight=foschia(outgoingLight,vP);\n#include <opaque_fragment>'); // di notte il suolo tiene un filo di luce di cielo: mai un buco nero sotto i piedi
  };
  m.customProgramCacheKey = () => 'terreno-' + q; return m;
}
