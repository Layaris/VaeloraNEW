// Pietra Mistica: annuncio, scia nel cielo, impatto, cratere, ondate, rottura (docs/05).
// Il momento chiave è la caduta: si vede da tutta la mappa (lezione ME4). Ogni legge ha forma, materia, incisioni e luce sue (pietra-forme.ts); caduta e rottura crescono col livello della Pietra.
import * as THREE from 'three';
import { copre, FUSIONE } from './fusione.ts';
import { rumore } from '@vaelora/mappe';
import type { Effetti } from './abilita.ts';
import { BRACE, POLVERE, SCINTILLA } from './particelle.ts';
import { frammento, LEGGI, scolpisciConCalma, scolpita, type Legge } from './pietra-forme.ts';

/** Colore di ogni legge: energia accesa. */
export const TINTE: Record<string, [number, number, number]> = Object.fromEntries(Object.entries(LEGGI).map(([id, l]) => [id, l.tinta]));
const caso = (a: number, b: number) => a + Math.random() * (b - a);
/** Quante macerie volano al massimo. */
const MACERIE = 56, /** secondi in cui restano il cratere e i pezzi grossi dopo la rottura */ RESTI = 24;

const vene = { tempo: { value: 0 } };
const V3 = (a: readonly number[]) => new THREE.Vector3(a[0], a[1], a[2]), V4 = (a: readonly number[]) => new THREE.Vector4(a[0], a[1], a[2], a[3]);
/** La materia delle Pietre: un programma solo per tutte le leggi, cambiano i numeri. */
function materialePietra(l: Legge, tinta: THREE.Color) {
  const u = { tinta: { value: tinta }, tinta2: { value: V3(l.tinta2 ?? l.tinta) }, carica: { value: 0 }, crepe: { value: 0 }, tempo: vene.tempo, uA: { value: V3(l.A) }, uB: { value: V3(l.B) }, uSup: { value: V4(l.sup) }, uSegni: { value: V4(l.segni) }, uPosa: { value: V4(l.posa ?? [0, 0, 0, 0]) }, uPori: { value: l.pori ?? 0 }, uGrande: { value: l.grandi ?? 0.58 }, uCurva: { value: l.che === 'veleno' ? 1 : 0 }, uSegno: { value: new THREE.Vector3(...(l.segno ?? SEGNO[l.che]), l.radi ?? 0.42) } };
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, metalness: 0.1, side: THREE.DoubleSide, shadowSide: THREE.BackSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 dato; varying vec3 vL; varying vec3 vNL; varying vec4 vD;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position; vNL=normal; vD=dato;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vL; varying vec3 vNL; varying vec4 vD; uniform vec3 tinta,tinta2,uA,uB; uniform vec4 uSup,uSegni,uPosa; uniform vec3 uSegno; uniform float uGrande, uCurva,uPori,carica,crepe,tempo;
float hh(vec3 q){ return fract(sin(dot(q,vec3(12.98,78.23,37.7)))*43758.5); } const mat3 STO=mat3(.36,.48,-.80,-.80,.60,0.,.48,.64,.60); float nn(vec3 q){ q=STO*q; vec3 i=floor(q),f=fract(q); f=f*f*(3.-2.*f); return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z); }
float vena(vec3 q){ float a=nn(q*1.5+nn(q*3.)*.8); return abs(a-.5); }
// crepe a spigoli: rumore a tetraedri, le sue linee di livello sono rette spezzate e non vermi
float tt(vec3 p){ p+=dot(p,vec3(1./3.)); vec3 i=floor(p), f=p-i, e=step(vec3(0.),f-f.yzx), a=e*(1.-e.zxy), b=1.-e.zxy*(1.-e); float mx=max(f.x,max(f.y,f.z)), mn=min(f.x,min(f.y,f.z)), md=f.x+f.y+f.z-mx-mn; return hh(i)*(1.-mx)+hh(i+a)*(mx-md)+hh(i+b)*(md-mn)+hh(i+1.)*mn; }
float crepa(vec3 q){ float a=tt(q*1.9), b=tt(q*1.9+31.7); return min(abs(a-.5),abs(b-.5)+.035*step(.5,a)*2.); }
float sg(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,d=b-a; return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.)); }
// incisioni: disegni nostri, mai lettere (docs/26). 0 nuvola a ricciolo, 1 onde, 2 sole a raggi, 3 falce di luna, 4 fiammella. x = quanto è dentro il solco, y = vicino al solco
float arco(vec2 q,float r,float da,float a){ float w=atan(q.y,q.x)/6.28318; w-=floor(w-da); return w<a?abs(length(q)-r):min(length(q-r*vec2(cos(da*6.28318),sin(da*6.28318))),length(q-r*vec2(cos(a*6.28318),sin(a*6.28318)))); }
float disegno(vec2 f,float k){ vec2 q=f-.5; float l=length(q);
 if(k<.5){ float d=arco(q,.30,.55,1.40); d=min(d,arco(q-vec2(.055,.03),.17,.30,1.05)); d=min(d,arco(q-vec2(.02,.02),.065,.0,.62)); return min(d,sg(q,vec2(-.30,-.10),vec2(-.42,-.26))); }
 if(k<1.5){ float y=q.y+.055*sin(q.x*13.), d=1.; for(int i=-1;i<2;i++){ float c=float(i)*.20, m=.36-.09*abs(float(i)); d=min(d,max(abs(y-c),abs(q.x)-m)); } return d; }
 if(k<2.5){ float w=atan(q.y,q.x)/6.28318*8., g=abs(fract(w)-.5)*6.28318/8.*l; float corto=mod(floor(w),2.); return min(abs(l-.15),max(g*1.0,max(.22-l,l-(.40-.10*corto)))); }
 if(k<3.5){ vec2 b=q-vec2(.13,.07); float lb=length(b); return min(max(abs(l-.33),.24-lb),max(abs(lb-.255),l-.33)); }
 float t=clamp((q.y+.38)/.76,0.,1.), x=q.x-.10*sin(t*6.); return min(abs(abs(x)-.24*sin(3.1416*pow(t,.62))*(1.-.25*t))+step(1.,t)+step(t,0.),max(abs(q.x-.05*sin(t*8.)),abs(q.y+.16)-.13)); }
vec2 rune(vec3 q,vec3 n){ vec2 p=(abs(n.x)>abs(n.z)?vec2(q.z,q.y):vec2(q.x+7.3,q.y))/uGrande; p.y+=.5*mod(floor(p.x),2.); vec2 i=floor(p), f=fract(p); if(hh(vec3(i,9.))<uSegno.z) return vec2(0.); float r=hh(vec3(i,5.)), k=r<.72?uSegno.x:uSegno.y; f=(f-.5)/(.80+.20*fract(r*17.))+.5; if(fract(r*31.)>.5) f.x=1.-f.x;
 float d=disegno(f,k), dolce=1.-smoothstep(.55,.92,abs(n.y)); float w=clamp(fwidth(d),.014,.07); return vec2(smoothstep(.036+w,.036-w,d),smoothstep(.20,.0,d))*dolce; }
// rilievo da un'altezza scritta nello shader: scheggiature, pori e solchi prendono luce davvero
vec3 rilievo(vec3 P,vec3 N,float h){ vec3 sx=dFdx(P), sy=dFdy(P), a=cross(sy,N), b=cross(N,sx); float det=dot(sx,a); vec3 g=sign(det)*(dFdx(h)*a+dFdy(h)*b); return normalize(abs(det)*N-g); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
 float due=step(.5,mod(vD.w+.25,2.)-.25), alto=vL.y+9.*step(1.5,vD.w), g1=nn(vL*2.6+vD.z*9.), g2=nn(vL*12.7+4.)*.55+nn(vL.zxy*29.)*.45, g3=nn(vL*7.+3.), vic=1.-smoothstep(9.,26.,length(vViewPosition)); vec2 ru=uSegni.y>.01?rune(vL,normalize(vNL))*(uPori>.01?due*step(vL.y,3.0):1.)*step(vD.w,3.5):vec2(0.); vec3 base=mix(uA,uB,due);
 base*=(.42+.95*g1+.42*(g2-.5))*(.80+.40*g3)*(.82+.36*vD.z); float poro=0.;
 if(uPori>.01&&due<.5){ float st=nn(vL*vec3(17.,3.2,17.)); poro=smoothstep(.66,.80,nn(vL*vec3(15.,9.,15.)+5.))*smoothstep(.35,.7,g3); base=mix(base,base*vec3(.50,.40,.30),uPori*max(poro*.85,smoothstep(.55,.25,st)*.45)); base*=mix(vec3(1.),vec3(1.14,1.08,.98),uPori*smoothstep(.5,.9,g1)); float fes=smoothstep(.022,.004,vena(vL*vec3(1.7,.9,1.7)+21.)); poro=max(poro,fes); base*=1.-.72*fes*uPori; } // osso: striature lungo la fibra e pori scuri
 float su=smoothstep(.45,.92,normalize(vNL).y+(g3-.5)*.5); base=mix(base,uPosa.rgb*(.7+.6*g2),clamp(su*uPosa.a,0.,.95)*(.55+.45*g1)); base=mix(base,vec3(.115,.088,.060)*(.6+.8*g3),smoothstep(.55,.0,alto+(g3-.5)*.5)*.62); // terra al piede
 float rotto=crepe>.02?smoothstep(.004+.020*crepe,.0,crepa(vL*.62+9.)):0.; base*=(1.-.80*ru.x*min(1.,uSegni.y))*(1.-.85*rotto); diffuseColor.rgb=base*vD.x;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(mix(uSup.x,uSup.z,due)+(g2-.5)*.34*(.3+.7*mix(uSup.x,uSup.z,due))+su*uPosa.a*.4,.05,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mix(uSup.y,uSup.w,due)*(1.-.8*su*min(1.,uPosa.a));')
      .replace('#include <normal_fragment_maps>', '{ vec3 lisca=normal; float fronte=smoothstep(.12,.45,abs(dot(normal,normalize(vViewPosition)))); normal=rilievo(-vViewPosition,normal,vic*fronte*((g2-.5)*.019*mix(1.,.0,max(step(mix(uSup.x,uSup.z,due),.3),step(.5,mix(uSup.y,uSup.w,due))))+(g3-.5)*.045*mix(1.,.30,step(mix(uSup.x,uSup.z,due),.3))-poro*.03*uPori-ru.x*.030-rotto*.08)); vec3 sg=fwidth(normal-lisca); roughnessFactor=min(1.,roughnessFactor+min(.60,dot(sg,sg)*9.)); } // di taglio il rilievo si spegne e dove cambia da un punto all\'altro la pietra è più opaca: niente granelli bianchi')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=vD.x; reflectedLight.indirectSpecular*=vD.x;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
 vec3 tin=mix(tinta,tinta2,smoothstep(-.25,.25,vL.x*.8+(g1-.5))); float forza=.8+carica*1.6, su2=smoothstep(-.1,.5,alto), onda=.55+.45*sin(vL.y*3.-tempo*2.6+nn(vL*2.)*4.); vec3 luce=vec3(0.);
 if(uSegni.x>.01){ float ve=uPosa.a>.6||uCurva>.5?vena(vL):crepa(vL*.9), la=.010+.012*crepe; float wv=clamp(fwidth(ve),.001,.09); luce+=tin*(smoothstep(la+wv,la*.25-wv*.5,ve)*1.35*min(1.,.03/wv)+exp(-ve*26.)*.35)*onda*uSegni.x; }
 if(uSegni.y>.01){ float ro=.35+.65*pow(.5+.5*sin(vL.y*1.7-tempo*1.9+vD.z*6.),2.); luce+=tin*(ru.x*1.55+ru.y*.10)*ro*uSegni.y; } // le rune respirano dal basso in alto
 if(uSegni.z>.01){ float c1=crepa(vL*vec3(.80,.52,.80)+3.+vD.z*7.), c2=crepa(vL*1.9+vD.z*5.), sf=.55+.45*nn(vL*1.4+vec3(0.,-tempo*.35,0.)), giu=mix(1.,.45,smoothstep(.3,4.,alto)); float w1=clamp(fwidth(c1),.002,.09), w2=clamp(fwidth(c2),.002,.09), f1=smoothstep(.030+w1,.004-w1*.5,c1)*min(1.,.05/w1)+smoothstep(.014+w2,-w2*.5,c2)*.55*min(1.,.03/w2); luce+=mix(tinta,tinta2,smoothstep(.45,1.2,f1*sf))*(f1*1.25+exp(-c1*22.)*.07)*sf*giu*uSegni.z; } // crosta che si spacca sulla lava
 if(uSegni.w>.01){ vec3 q=vL*5.2, i=floor(q), o=vec3(hh(i),hh(i+7.),hh(i+13.))*.6+.2; float k=hh(i+21.); luce+=mix(tin,vec3(1.3,1.35,1.6),.55)*smoothstep(.17,.0,length(fract(q)-o))*step(.80,k)*(.45+.55*sin(tempo*(1.2+k*2.)+k*40.))*1.5*uSegni.w; } // cielo dentro la pietra
 luce+=tin*rotto*(1.2+.8*onda)*(1.-.55*step(3.5,vD.w))*step(.02,crepe); float ca=vD.y; luce+=mix(tin,tinta2,smoothstep(.5,1.,ca))*ca*(.55+.75*nn(vL*3.+vec3(0.,-tempo*.8,0.)))*1.45; vec3 vis=normalize(vViewPosition); luce+=tin*pow(1.-abs(dot(normal,vis)),3.)*.10*(1.+carica);
 totalEmissiveRadiance+=luce*forza*su2;`);
  };
  m.customProgramCacheKey = () => 'pietra-mistica'; return { m, u };
}

const FRAG_CODA = `varying vec2 vUv; varying float vBordo; uniform vec3 colore; uniform vec3 testa; uniform float tempo; uniform float forza;
float h(vec2 q){ return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5); } float n(vec2 q){ vec2 i=floor(q),f=fract(q); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){ float v=vUv.y; float f=n(vec2(vUv.x*14.,v*3.2+tempo*7.))*.62+n(vec2(vUv.x*34.,v*6.+tempo*13.))*.38; float a=smoothstep(.20+v*.50,.74+v*.40,f)*pow(1.-v,1.1)*smoothstep(0.,.05,v)*smoothstep(.05,.75,1.-vBordo)*.95*forza;
 vec3 c=mix(testa,mix(testa,colore,.7),smoothstep(.0,.35,v))*(.45+.75*f*f*2.); if(a<.004) discard; gl_FragColor=vec4(c,min(a,1.));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 ${copre(.8)}
}`;
const FRAG_CRATERE = `varying vec2 vUv; uniform vec3 colore; uniform float tempo; uniform float forza; uniform float acceso; uniform float ombra; uniform float piede; uniform vec3 trama;
float h(vec2 q){ return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5); } float n(vec2 q){ vec2 i=floor(q),f=fract(q); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){ vec2 q=vUv*2.-1.; float r=length(q),an=atan(q.y,q.x); float bruc=n(q*5.)*.6+n(q*13.)*.4; float nero=(1.-smoothstep(.30,.95,r+bruc*.42-.12))*.92; float bordo=smoothstep(.36,.44,r+bruc*.16)*(1.-smoothstep(.46,.60,r+bruc*.16))*smoothstep(.35,.75,n(vec2(an*5.,r*9.)));
 float ra=an/6.2832*trama.x+(n(vec2(r*trama.y,trama.z))-.5)*(1.1+trama.y*.12)+(n(q*9.+trama.z)-.5)*.22, spi=floor(ra), lun=.28+.50*n(vec2(spi*7.+trama.z,3.)); float rag=abs(fract(ra)-.5); float crepa=smoothstep(.10*(1.-r)*(1.-r/lun),.0,rag)*smoothstep(lun,lun*.45,r)*smoothstep(.10,.24,r)*step(.34,n(vec2(spi*5.,trama.z+8.)));
 float alone=exp(-r*r*7.)*.42*acceso; vec3 c=mix(mix(vec3(.020,.015,.012),vec3(.20,.145,.095),bordo)*(1.-.8*crepa)+colore*alone*.55,colore,crepa*acceso); float a=max(nero,crepa*.9)*forza; if(piede>0.) a*=smoothstep(piede*.70,piede*1.0,r+(bruc-.5)*.10); /* sotto il cumulo di terra non si disegna: dove le due forme si incrociano il bordo sarebbe un taglio dritto */
 if(ombra>0.){ c=vec3(.012,.010,.014); a=.62*ombra*smoothstep(.30+.42*ombra,.10+.12*ombra,r); } /* mentre cade: solo la sua ombra, che si allarga */ if(a<.01) discard; gl_FragColor=vec4(c,a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

/** disegni inciso e secondario di ogni spettacolo (0 nuvola, 1 onde, 2 sole, 3 luna, 4 fiammella) */
const SEGNO: Record<Legge['che'], [number, number]> = { terra: [0, 2], anime: [0, 3], notte: [3, 2], eruzione: [4, 0], ferro: [2, 4], fulmine: [2, 1], gelo: [1, 0], veleno: [1, 4], foglie: [0, 1] };
/** le crepe del terreno: quante e quanto storte */ const CREPE: [number, number][] = [[7, 3], [12, 6], [9, 10]];
interface Maceria { x: number; y: number; z: number; vx: number; vy: number; vz: number; g: number; gv: number; asse: THREE.Vector3; s: number; da: number; vita: number; /** insegue la Pietra mentre cade e tocca terra per conto suo */ scorta?: [number, number, number] }
const SU = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion(), P0 = new THREE.Vector3(), S0 = new THREE.Vector3(), M0 = new THREE.Matrix4();

/** Terra rovesciata: grumi, sassolini e luce della Pietra che filtra dal piede. */
function materialeTerra(tinta: THREE.Color, forza: { value: number }) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }); m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { tinta: { value: tinta }, luce: forza }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL; attribute float piede; varying float vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position; vP=piede;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vL; varying float vP; uniform vec3 tinta; uniform float luce; float hh(vec3 q){ return fract(sin(dot(q,vec3(12.98,78.23,37.7)))*43758.5); } float nn(vec3 q){ vec3 i=floor(q),f=fract(q); f=f*f*(3.-2.*f); return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z); }
float zolle(vec2 p){ vec2 i=floor(p), f=fract(p); float d=1.; for(int a=-1;a<2;a++) for(int b=-1;b<2;b++){ vec2 g=vec2(a,b), o=vec2(hh(vec3(i+g,1.)),hh(vec3(i+g,2.))); float s=.6+.8*hh(vec3(i+g,3.)); d=min(d,length(g+o-f)/s); } return d; }
vec3 rilievo(vec3 P,vec3 N,float h){ vec3 sx=dFdx(P), sy=dFdy(P), a=cross(sy,N), b=cross(N,sx); float det=dot(sx,a); vec3 g=sign(det)*(dFdx(h)*a+dFdy(h)*b); return normalize(abs(det)*N-g); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
 vec3 piega=abs(normalize(cross(dFdx(vL),dFdy(vL)))); float ripido=1.-smoothstep(.45,.75,piega.y); vec2 pz=vL.xz, pl=piega.x>piega.z?vL.zy:vL.xy; float z1=zolle(pz*3.1+nn(vL*4.)*.7), z2=zolle(pz*8.7+3.); if(ripido>.01){ z1=mix(z1,zolle(pl*3.1+nn(vL*4.)*.7),ripido); z2=mix(z2,zolle(pl*8.7+3.),ripido); } /* sui fianchi le zolle si leggono di lato: niente righe tirate */ float g1=nn(vL*2.2), g2=nn(vL*31.), alt=max(0.,1.-z1)*.075+max(0.,1.-z2)*.028+g2*.008; diffuseColor.rgb*=(.50+.55*smoothstep(1.,.25,z1))*(.62+.5*smoothstep(.95,.3,z2))*(.75+.5*g1)*(.8+.4*g2); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.125,.115)*(.7+.6*g2),step(.86,hh(vec3(floor(pz*8.7+3.),7.)))*smoothstep(.5,.35,z2));`)
      .replace('#include <normal_fragment_maps>', 'normal=rilievo(-vViewPosition,normal,alt*(1.-smoothstep(10.,30.,length(vViewPosition))));')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=tinta*luce*vP*vP*smoothstep(.55,1.05,z1)*.55;');
  }; m.customProgramCacheKey = () => 'terra-pietra'; return m; }
/** La terra che la Pietra solleva piantandosi: un anello di zolle attorno al piede, che dopo la rottura resta come orlo del cratere. `cava`: le quote quando la Pietra non c'è più. */
function zolla(R: number, altezza: (x: number, z: number) => number, x0: number, z0: number, y0: number): { g: THREE.BufferGeometry; cava: Float32Array } {
  const pos: number[] = [], cava: number[] = [], col: number[] = [], pie: number[] = [], ix: number[] = [], G = 56, F = [0, 0.45, 0.78, 0.92, 1.02, 1.14, 1.30, 1.52, 1.85], sbalzi = [0.10, 0.12, 0.18, 0.27, 0.30, 0.24, 0.13, 0.02, -0.12], buchi = [-0.3, -0.25, -0.06, 0.22, 0.42, 0.34, 0.18, 0.02, -0.12], n = (a: number, b: number) => rumore(a + 40, b + 17);
  F.forEach((f, j) => { for (let i = 0; i < G; i++) { const a = (i / G) * 6.2832, r = R * f * (1 + (0.16 + 0.05 * j) * (n(Math.sin(a) * 1.7 + x0, Math.cos(a) * 1.7 + z0) - 0.5)), x = Math.sin(a) * r, z = Math.cos(a) * r, t = altezza(x0 + x, z0 + z) - y0, b = 0.25 + 1.5 * n(x * 1.9 + x0, z * 1.9 + z0), q = 0.24 * (n(x * 5.3, z * 5.3 + x0) - 0.5) * (j < 7 ? 1 : 0.3); pos.push(x, t + sbalzi[j] * b + q, z); cava.push(x, t + (buchi[j] > 0 ? buchi[j] * b + q : buchi[j]), z); const c = (j < 3 ? 0.42 : j < 6 ? 0.8 : 1.05) * (0.72 + 0.6 * n(x * 3.1 + 9, z * 3.1)); col.push(0.150 * c, 0.104 * c, 0.062 * c); pie.push(Math.max(0, 1.15 - j * 0.16)); if (j < F.length - 1) { const k = j * G + i, h = j * G + ((i + 1) % G); ix.push(k, k + G, h, h, k + G, h + G); } } });
  // zolle staccate, sparse attorno
  for (let k = 0; k < 22; k++) { const a = k * 2.399, r = R * (1.12 + 0.75 * n(k * 3.3, x0)), s = 0.09 + 0.20 * n(k * 5.1 + 3, z0), x = Math.sin(a) * r, z = Math.cos(a) * r, t = altezza(x0 + x, z0 + z) - y0 + 0.10 * (1.9 - r / R), g = new THREE.IcosahedronGeometry(s, 1), p = g.attributes.position, c = 0.7 + 0.5 * n(k * 1.7, 4); for (let i = 0; i < p.count; i += 3) { const b = pos.length / 3; for (let j = 0; j < 3; j++) { const u = p.getX(i + j), v = p.getY(i + j), w = p.getZ(i + j), e = 1 + 0.7 * (n(u * 9 / s * 0.2 + k, w * 9 / s * 0.2 + v / s) - 0.5); pos.push(x + u * e * 1.2, t + v * e * 0.75, z + w * e); cava.push(x + u * e * 1.2, t + v * e * 0.75, z + w * e); col.push(0.155 * c, 0.108 * c, 0.066 * c); pie.push(0); } ix.push(b, b + 1, b + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('piede', new THREE.Float32BufferAttribute(pie, 1)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals(); return { g, cava: new Float32Array(cava) };
}

export class PietraMistica {
  private orlo: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>; private cava: Float32Array; /** di quanto affonda perché il piede non resti sospeso sul pendio */ private affonda = 0;
  private largoPiede = 0; readonly radice = new THREE.Group(); private corpo = new THREE.Group(); private coda: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; private cratere: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private mat; private da = -1; private cadutaDa = 0; private tinta: THREE.Color; private tinta2: THREE.Color; private scia: THREE.Color; fase: 'nascosta' | 'cade' | 'terra' | 'rotta' = 'nascosta'; private battito = 0; private ultima = 0;
  private legge: Legge; /** 0 per la prima Pietra, 1 per l'ultima: quanto sono grandi caduta e rottura */ private potenza: number; private stacca: (THREE.Mesh | null)[]; private vola: THREE.Mesh | null; private macerie: THREE.InstancedMesh; private pezzi: Maceria[] = []; private volo = 0;
  /** da dove arriva: alta e di lato, così la scia attraversa il cielo */
  private origine = new THREE.Vector3(-85, 62, -110); readonly posto: THREE.Vector3; /** la faccia è rivolta al Borgo: di solito si arriva da lì */ private verso: number;
  constructor(scena: THREE.Object3D, private effetti: Effetti, private altezza: (x: number, z: number) => number, x: number, z: number, legge = 'branco', private scuoti: (f: number) => void = () => {}) {
    const id = LEGGI[legge] ? legge : 'branco', l = (this.legge = LEGGI[id]), forma = scolpita(id); scolpisciConCalma(); this.potenza = (l.livello - 5) / 90;
    this.tinta = new THREE.Color(...l.tinta); this.tinta2 = new THREE.Color(...(l.tinta2 ?? l.tinta)); this.scia = new THREE.Color(...l.scia); this.mat = materialePietra(l, this.tinta); this.posto = new THREE.Vector3(x, altezza(x, z), z); this.verso = Math.atan2(-x, -z);
    const rete = (g: THREE.BufferGeometry | null) => { if (!g) return null; const m = new THREE.Mesh(g, this.mat.m); m.castShadow = m.receiveShadow = true; this.corpo.add(m); return m; };
    rete(forma.base); this.stacca = forma.stacca.map(rete); this.vola = rete(forma.vola); if (this.vola) this.vola.position.y = l.asse?.[0] ?? 2.5;
    this.macerie = new THREE.InstancedMesh(frammento(!!l.pori), this.mat.m, MACERIE); this.macerie.frustumCulled = false; this.macerie.count = 0; this.macerie.receiveShadow = false;
    const u = () => ({ colore: { value: this.tinta }, testa: { value: this.scia }, tempo: vene.tempo, forza: { value: 1 }, acceso: { value: 1 }, ombra: { value: 0 }, trama: { value: new THREE.Vector3(...CREPE[l.livello % 3], l.livello) } }), k = this.potenza;
    const bordo = 'varying vec2 vUv; varying float vBordo; void main(){ vUv=uv; vec3 nn=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); vBordo=1.-abs(dot(nn,normalize(-mv.xyz))); gl_Position=projectionMatrix*mv; }';
    this.coda = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 1.9 + 1.4 * k, 46 + 26 * k, 28, 20, true).translate(0, 20 + 13 * k, 0), new THREE.ShaderMaterial({ vertexShader: bordo, fragmentShader: FRAG_CODA, uniforms: u(), ...FUSIONE, side: THREE.DoubleSide }));
    const lato = 13 + 4 * k, gc = new THREE.PlaneGeometry(lato, lato, 26, 26).rotateX(-Math.PI / 2), pc = gc.attributes.position; for (let i = 0; i < pc.count; i++) pc.setY(i, altezza(x + pc.getX(i), z + pc.getZ(i)) - this.posto.y + 0.04);
    this.cratere = new THREE.Mesh(gc, new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; vec4 q=projectionMatrix*vec4(mv.xyz*(1.-.2/length(mv.xyz)),1.); gl_Position.z=q.z/q.w*gl_Position.w; }', fragmentShader: FRAG_CRATERE, uniforms: u(), transparent: true, depthWrite: false }));
    let R = 1.2; { const q = forma.base.attributes.position; for (let i = 0; i < q.count; i += 3) if (q.getY(i) < 0.35) R = Math.max(R, Math.hypot(q.getX(i), q.getZ(i))); } R = Math.min(2.5, R * 0.94); const z0 = zolla(R, altezza, x, z, this.posto.y); this.cava = z0.cava; this.orlo = new THREE.Mesh(z0.g, materialeTerra(this.tinta, this.mat.u.carica)); this.orlo.position.copy(this.posto); this.orlo.receiveShadow = this.orlo.castShadow = true; this.orlo.visible = false; this.radice.add(this.orlo);
    for (let i = 0; i < 8; i++) { const a = i * 0.785; this.affonda = Math.max(this.affonda, this.posto.y - altezza(x + Math.sin(a) * R * 0.8, z + Math.cos(a) * R * 0.8)); } this.affonda = Math.min(0.5, this.affonda);
    this.cratere.material.uniforms.piede = { value: 0 }; this.largoPiede = (R * 1.72) / (lato / 2); this.cratere.renderOrder = 2; this.coda.renderOrder = 11; this.coda.frustumCulled = false; this.cratere.position.copy(this.posto); this.radice.add(this.corpo, this.coda, this.cratere, this.macerie); this.radice.visible = false; scena.add(this.radice);
  }
  /** t0 = tempo in cui tocca terra */
  cade(t: number, tra = 2.6) {
    this.fase = 'cade'; this.cadutaDa = t; this.da = t + tra; this.radice.visible = true; this.cratere.visible = tra > 0.3; this.coda.visible = true; if (tra < 0.3) return;
    const quante = Math.round(3 + 13 * this.potenza); this.pezzi.length = 0; for (let i = 0; i < quante; i++) { const a = (i / quante) * 6.283 + caso(-0.3, 0.3), r = caso(3.2, 5.2 + 4 * this.potenza); this.pezzi.push({ x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, g: caso(0, 6), gv: caso(-9, 9), asse: new THREE.Vector3(caso(-1, 1), caso(-1, 1), caso(-1, 1)).normalize(), s: caso(0.35, 0.8), da: this.da + caso(-0.25, 0.30), vita: 7, scorta: [Math.sin(a) * r, 0, Math.cos(a) * r] }); }
    if (this.potenza > 0.1) { const p = this.posto; this.effetti.lampo(p.x + this.origine.x * 0.4, p.y + 30, p.z + this.origine.z * 0.4, this.scia, 300, 0.5); this.effetti.forme.nasce('colonna', { x: p.x, y: p.y, z: p.z, raggio: 0.5, raggioFinale: 1.2, alto: 26, durata: Math.min(tra, 2.2), colore: this.tinta, colore2: this.tinta2 }); } // annuncio: un filo di luce dice dove cadrà
  }
  colpita() { this.battito = 1; }
  /** Lancia `n` macerie dalla Pietra. */
  private sparge(n: number, forza: number, dove: THREE.Vector3, vita = 2.8, grandi = 1) {
    const ora = vene.tempo.value; for (let i = 0; i < n; i++) { if (this.pezzi.length >= MACERIE) this.pezzi.shift(); const a = caso(0, 6.28), v = caso(0.35, 1) * forza; this.pezzi.push({ x: dove.x + Math.sin(a) * caso(0.2, 0.9), y: dove.y + caso(-0.6, 0.9), z: dove.z + Math.cos(a) * caso(0.2, 0.9), vx: Math.sin(a) * v, vy: caso(grandi > 1 ? 0.15 : 0.35, 1.15) * forza, vz: Math.cos(a) * v, g: caso(0, 6), gv: caso(-11, 11), asse: new THREE.Vector3(caso(-1, 1), caso(-1, 1), caso(-1, 1)).normalize(), s: caso(0.22, 0.75) * grandi, da: ora, vita: vita * caso(0.75, 1.15) }); }
  }
  private onda(raggio: number, durata: number, colore: THREE.Color, colore2: THREE.Color, ritardo = 0) { const p = this.posto; this.effetti.forme.nasce('onda', { x: p.x, y: p.y, z: p.z, raggio, durata, ritardo, colore, colore2 }); }
  private colonna(raggio: number, fine: number, alto: number, durata: number, colore: THREE.Color, ritardo = 0) { const p = this.posto; this.effetti.forme.nasce('colonna', { x: p.x, y: p.y, z: p.z, raggio, raggioFinale: fine, alto, durata, ritardo, colore, colore2: this.tinta.clone().multiplyScalar(0.4) }); }
  ondata(n: number) {
    const p = this.posto, k = this.potenza; this.battito = 1.6; this.mat.u.crepe.value = n / 7; const c2 = this.tinta.clone().multiplyScalar(0.4);
    this.onda(8 + 3 * k, 0.9, this.tinta, c2); this.colonna(1.6, 2.4, 9 + 6 * k, 1, this.tinta); this.effetti.polvere(p.x, p.z, 16, 5, 1.2); this.scuoti(0.6 + 0.4 * k); if (n < 7) this.sparge(3 + Math.round(4 * k), 5, new THREE.Vector3(p.x, p.y + 2.2, p.z), 2.2);
    const i = n >= 5 ? 1 : n >= 3 ? 0 : -1; for (let j = 0; j <= i; j++) { const m = this.stacca[j]; if (!m?.visible) continue; m.visible = false; m.geometry.boundingSphere ?? m.geometry.computeBoundingSphere(); this.sparge(8, 6.5, m.geometry.boundingSphere!.center.clone().applyAxisAngle(SU, this.verso).add(p), 3); this.effetti.lampo(p.x, p.y + 2, p.z, this.tinta, 60, 0.35); } // un pezzo si stacca davvero
  }
  rompi() {
    const p = this.posto, k = this.potenza; this.fase = 'rotta'; this.cratere.material.uniforms.piede!.value = 0; this.corpo.visible = false; { const g = this.orlo.geometry; (g.attributes.position.array as Float32Array).set(this.cava); g.attributes.position.needsUpdate = true; g.computeVertexNormals(); this.orlo.visible = true; } this.mat.u.carica.value = 0; this.cratere.material.uniforms.acceso.value = 0.25; this.ondata(7); this.scuoti(1.4 + 0.9 * k); this.effetti.lampo(p.x, p.y + 2, p.z, this.tinta, 160 + 160 * k, 0.7 + 0.3 * k);
    // esplode da dentro: le schegge, i pezzi grossi che restano a terra attorno al cratere e la polvere che nasconde il posto vuoto
    this.rottaDa = vene.tempo.value; this.sparge(Math.round(18 + 16 * k), 9 + 4 * k, new THREE.Vector3(p.x, p.y + 1.8, p.z), 4.5); this.sparge(9 + Math.round(4 * k), 5.5 + 2 * k, new THREE.Vector3(p.x, p.y + 2.2, p.z), RESTI * 0.85, this.legge.pori ? 1.9 : 2.5); this.polverone(60 + Math.round(40 * k)); this.effetti.lampo(p.x, p.y + 1.6, p.z, this.scia, 420 + 200 * k, 0.22); this.schizzi(Math.round(70 + 90 * k), 3, 13 + 5 * k, this.tinta, 0.09); this.finale();
  }
  /** la polvere che esce bassa e larga, più una colonna corta al centro */
  private polverone(n: number) { const p = this.posto, terra = new THREE.Color(...this.legge.A).lerp(new THREE.Color(0.50, 0.38, 0.25), 0.78); for (let i = 0; i < n; i++) { const w = caso(0, 6.28), alto = i % 3 === 0, v = alto ? caso(0.5, 2) : caso(4, 10); this.effetti.particelle.nasce({ x: p.x + Math.sin(w) * 0.8, y: p.y + caso(0.2, alto ? 2.6 : 0.8), z: p.z + Math.cos(w) * 0.8, vx: Math.sin(w) * v, vy: alto ? caso(2, 5) : caso(0.3, 1.6), vz: Math.cos(w) * v, durata: caso(1.6, 3.6), colore: terra, tipo: POLVERE, grandezza: caso(1.4, 3.3), freno: 2.4 }); } }
  private schizzi(quanti: number, da: number, a: number, colore: THREE.Color, grande: number, su = 10) { const p = this.posto; for (let i = 0; i < quanti; i++) { const w = caso(0, 6.28), v = caso(da, a); this.effetti.particelle.nasce({ x: p.x, y: p.y + caso(0.3, 3.4), z: p.z, vx: Math.sin(w) * v, vy: caso(2, su), vz: Math.cos(w) * v, durata: caso(0.6, 1.5), colore, tipo: i % 3 ? SCINTILLA : BRACE, grandezza: caso(0.03, grande), peso: 12, freno: 0.8 }); } }
  private fumo(quanti: number, colore: THREE.Color, su: number, largo: number, durata = 3) { const p = this.posto; for (let i = 0; i < quanti; i++) { const w = caso(0, 6.28), r = caso(0, largo); this.effetti.particelle.nasce({ x: p.x + Math.sin(w) * r, y: p.y + caso(0.2, 2.5), z: p.z + Math.cos(w) * r, vx: Math.sin(w) * 0.7, vy: caso(0.4, 1) * su, vz: Math.cos(w) * 0.7, durata: caso(0.6, 1) * durata, colore, tipo: POLVERE, grandezza: caso(0.9, 2.2), freno: 0.9 }); } }
  /** La fine di ogni legge: quello che resta negli occhi. */
  private finale() {
    const p = this.posto, e = this.effetti, k = this.potenza, c2 = this.tinta.clone().multiplyScalar(0.4), su = (n: number, colore: THREE.Color, v: number, g: number, durata: number, largo: number) => { for (let i = 0; i < n; i++) { const w = caso(0, 6.28), r = Math.sqrt(Math.random()) * largo; e.particelle.nasce({ x: p.x + Math.sin(w) * r, y: p.y + caso(0, 1.6), z: p.z + Math.cos(w) * r, vx: Math.cos(w) * 0.9, vy: caso(0.5, 1) * v, vz: -Math.sin(w) * 0.9, durata: durata * caso(0.6, 1), colore, tipo: SCINTILLA, grandezza: caso(0.5, 1) * g, freno: 0.35, ritardo: caso(0, 0.5) }); } };
    const forma = (f: 'globo' | 'sole' | 'ruota' | 'raggi' | 'soffio', raggioA: number, raggioB: number, alto: number, durata: number, colore: THREE.Color, y = 0, ritardo = 0) => e.forme.nasce(f, { x: p.x, y: p.y + y, z: p.z, raggio: raggioA, raggioFinale: raggioB, alto, durata, ritardo, colore, colore2: c2 });
    switch (this.legge.che) {
      case 'anime': forma('raggi', 1.6, 3.4, 9, 1.3, this.tinta); this.onda(11, 1.1, this.tinta2, c2, 0.15); su(46, new THREE.Color(1.15, 0.72, 0.26), 5.5, 0.06, 2.4, 2.6); this.fumo(16, new THREE.Color(0.50, 0.46, 0.38), 1.6, 2.6); break; // gli spiriti legati alle ossa se ne vanno verso l'alto
      case 'notte': forma('raggi', 1.2, 4.2, 7, 0.8, this.tinta2, 0.6); forma('ruota', 1, 7.5, 1, 1.5, this.tinta, 0.05); this.onda(13, 1.3, this.tinta2, c2, 0.25); su(60, new THREE.Color(0.62, 0.42, 1.5), 4.2, 0.055, 2.6, 5.5); this.fumo(20, new THREE.Color(0.035, 0.030, 0.075), 2.2, 3); break; // il buio si apre e lascia cadere le stelle
      case 'eruzione': this.colonna(1.5, 3.6, 17 + 6 * k, 1.5, this.scia); this.colonna(0.8, 1.9, 24 + 6 * k, 1.1, this.tinta2, 0.12); this.onda(14, 1.2, this.scia, this.tinta, 0.18); this.schizzi(90, 2, 9, this.scia, 0.16, 19); this.schizzi(30, 1, 5, this.tinta2, 0.30, 16); this.fumo(34, new THREE.Color(0.075, 0.060, 0.055), 6.5, 2, 4.2); this.scuoti(1.1); break; // una bocca di vulcano
      case 'ferro': forma('sole', 1, 8, 1, 1.0, this.tinta, 0.05); this.onda(12, 0.9, this.tinta, c2, 0.1); this.schizzi(80, 6, 19, new THREE.Color(1.8, 1.5, 0.9), 0.05, 9); this.fumo(14, new THREE.Color(0.20, 0.18, 0.16), 2, 3); break;
      case 'fulmine': for (let i = 0; i < 3; i++) this.colonna(0.35, 0.7, 30, 0.28, i % 2 ? this.tinta2 : this.tinta, i * 0.16); forma('ruota', 1, 9, 1, 1.0, this.tinta, 0.05); this.onda(14, 0.8, this.tinta, this.tinta2, 0.1); this.schizzi(110, 6, 20, this.tinta, 0.05, 14); this.scuoti(0.8); break;
      case 'gelo': forma('raggi', 1, 4, 6, 0.7, this.tinta, 0.5); forma('soffio', 1, 9, 1, 1.4, this.tinta, 0.05); this.onda(13, 1.1, this.tinta, c2, 0.15); su(60, new THREE.Color(0.5, 0.85, 1.3), 3.4, 0.055, 2.6, 6); this.fumo(28, new THREE.Color(0.62, 0.70, 0.78), 1.8, 4, 3.4); break;
      case 'veleno': forma('soffio', 1, 9, 1, 1.6, this.tinta, 0.05); this.onda(11, 1.2, this.tinta, c2, 0.1); this.schizzi(70, 2, 8, this.tinta, 0.18, 9); this.fumo(36, new THREE.Color(0.20, 0.34, 0.05), 1.6, 3.6, 4); break;
      case 'foglie': this.onda(12, 1.1, this.tinta, c2, 0.1); su(60, this.tinta, 4, 0.06, 2.6, 3.5); this.fumo(20, new THREE.Color(0.16, 0.13, 0.08), 2, 3.4); break;
      default: this.fumo(14 + Math.round(20 * k), new THREE.Color(0.32, 0.25, 0.17), 1.8, 2.6);
    }
  }
  private impatto() {
    const p = this.posto, e = this.effetti, k = this.potenza; this.fase = 'terra'; this.cratere.material.uniforms.piede!.value = this.largoPiede; this.corpo.position.copy(p); this.corpo.position.y -= this.affonda; this.orlo.visible = true; this.corpo.rotation.set(0, this.verso, 0); this.coda.visible = false; this.cratere.visible = true; this.cratere.material.uniforms.ombra.value = 0; this.battito = 3; const fuoco = this.scia, c2 = this.tinta.clone().multiplyScalar(0.4), n = 1 + k;
    this.onda(13 + 5 * k, 1.0, fuoco, this.tinta); this.onda(7 + 3 * k, 0.7, this.tinta, c2, 0.12); this.colonna(2, 3.4 + k, 14 + 10 * k, 1.1, this.tinta); if (k > 0.1) { this.onda(19 + 5 * k, 1.5, this.tinta2, c2, 0.28); this.colonna(0.9, 1.4, 26, 0.8, this.scia, 0.06); } this.sparge(Math.round(8 + 14 * k), 7 + 3 * k, new THREE.Vector3(p.x, p.y + 0.6, p.z), 2.6);
    for (let i = 0; i < 60 * n; i++) { const a = caso(0, 6.28), v = caso(3, 12); e.particelle.nasce({ x: p.x + Math.sin(a), y: p.y + 0.2, z: p.z + Math.cos(a), vx: Math.sin(a) * v, vy: caso(0.5, 5), vz: Math.cos(a) * v, durata: caso(1.2, 3), colore: new THREE.Color(0.5, 0.36, 0.22), tipo: POLVERE, grandezza: caso(0.8, 2.1), freno: 2.6 }); }
    for (let i = 0; i < 60 * n; i++) { const a = caso(0, 6.28), v = caso(4, 15); e.particelle.nasce({ x: p.x, y: p.y + 0.4, z: p.z, vx: Math.sin(a) * v, vy: caso(3, 13), vz: Math.cos(a) * v, durata: caso(0.7, 1.7), colore: i % 3 ? fuoco : this.tinta, tipo: SCINTILLA, grandezza: caso(0.03, 0.06), peso: 15, freno: 0.7 }); }
    e.lampo(p.x, p.y + 2, p.z, fuoco, 260 + 200 * k, 0.8); this.scuoti(2.2 + 0.8 * k);
  }
  private muoviMacerie(dt: number, t: number) {
    const m = this.macerie; if (!this.pezzi.length) { m.count = 0; return; } let n = 0;
    this.pezzi = this.pezzi.filter((q) => {
      let e = 1; const eta = t - q.da;
      if (q.scorta) { // sassi minori che arrivano con lei e piovono attorno
        const a = 1 - Math.pow(Math.min(1, Math.max(0, (t - this.cadutaDa) / (q.da - this.cadutaDa))), 1.55), [sx, , sz] = q.scorta; q.x = this.posto.x + sx + this.origine.x * a; q.z = this.posto.z + sz + this.origine.z * a; const terra = this.altezza(this.posto.x + sx, this.posto.z + sz); q.y = terra + 0.1 + (this.origine.y + 3) * a; q.g += q.gv * dt * (a > 0 ? 1 : 0);
        if (eta >= 0) { q.scorta = undefined; q.vx = q.vz = 0; q.vy = 0; this.effetti.polvere(q.x, q.z, 5, 3, 0.8); this.effetti.particelle.nasce({ x: q.x, y: q.y + 0.3, z: q.z, vx: 0, vy: 0.4, vz: 0, durata: 0.6, colore: this.scia, tipo: BRACE, grandezza: 1.1 }); }
      } else {
        if (eta > q.vita) return false; const terra = this.altezza(q.x, q.z) + 0.12 * q.s; q.vy -= 19 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.g += q.gv * dt; if (q.y < terra) { q.y = terra; if (q.vy < -2.2) { q.vy *= -0.34; q.vx *= 0.55; q.vz *= 0.55; q.gv *= 0.5; } else { q.vy = 0; q.vx *= Math.exp(-7 * dt); q.vz *= Math.exp(-7 * dt); q.gv *= Math.exp(-9 * dt); } } e = Math.min(1, (q.vita - eta) / 0.7);
      }
      M0.compose(P0.set(q.x, q.y, q.z), Q.setFromAxisAngle(q.asse, q.g), S0.set(1 + 0.32 * Math.sin(q.gv * 3), 1, 1 + 0.32 * Math.cos(q.gv * 5)).multiplyScalar(q.s * e)); if (n < MACERIE) m.setMatrixAt(n++, M0); return true;
    });
    m.count = n; m.instanceMatrix.needsUpdate = true;
  }
  private rottaDa = 0; /** rotta da un pezzo: non resta più niente da vedere */ get finita() { return this.fase === 'rotta' && vene.tempo.value > this.rottaDa + RESTI; }
  libera() { this.radice.removeFromParent(); this.radice.visible = false; this.fase = 'nascosta'; for (const m of [this.coda, this.cratere]) { m.geometry.dispose(); m.material.dispose(); } this.orlo.geometry.dispose(); this.orlo.material.dispose(); this.macerie.dispose(); this.mat.m.dispose(); }
  aggiorna(dt: number, t: number) {
    vene.tempo.value = t; if (this.fase === 'nascosta') return; if (this.fase === 'rotta') { const q = t - this.rottaDa; this.cratere.material.uniforms.acceso.value = 0.9 * Math.exp(-q * 0.45); this.mat.u.crepe.value = Math.exp(-q * 0.35); this.cratere.material.uniforms.forza.value = Math.min(1, Math.max(0, (RESTI - q) / 5)); this.orlo.position.y = this.posto.y - 0.9 * Math.max(0, 1 - (RESTI - q) / 5); if (q < 11 && Math.random() < dt * 7) { const w = caso(0, 6.28), v = caso(0.2, 1.6); this.effetti.particelle.nasce({ x: this.posto.x + Math.sin(w) * v, y: this.posto.y + 0.25, z: this.posto.z + Math.cos(w) * v, vx: Math.cos(w) * 0.25 + 0.2, vy: caso(0.25, 0.7), vz: 0.1, durata: caso(1.8, 3.4), colore: new THREE.Color(0.16, 0.135, 0.115), tipo: POLVERE, grandezza: caso(0.5, 1.1), freno: 0.5 }); } } this.muoviMacerie(dt, t); const l = this.legge;
    if (this.vola && this.corpo.visible) { this.volo += dt * (l.asse?.[1] ?? 0.1) * 6.283 * (1 + this.battito * 1.5); this.vola.rotation.y = this.volo; this.vola.position.y = (l.asse?.[0] ?? 2.5) + Math.sin(t * 1.3) * 0.10; }
    if (this.fase === 'cade') {
      const e = Math.min(1, (t - this.cadutaDa) / (this.da - this.cadutaDa)), k = 1 - Math.pow(e, 1.55); const c = this.corpo.position.copy(this.origine).multiplyScalar(k).add(this.posto); c.y += k * 4; this.cratere.material.uniforms.ombra.value = Math.max(0.001, e * e);
      this.corpo.rotation.set(t * 1.7 * k, this.verso + t * 1.1 * k, 0); this.coda.position.copy(c); this.coda.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), this.origine.clone().normalize());
      this.battito = 1.5 + e; if (t - this.ultima > 0.025) { this.ultima = t; const o = this.origine; for (let i = 0; i < 2 + Math.round(2 * this.potenza); i++) { const brace = i % 2 === 0; this.effetti.particelle.nasce({ x: c.x + caso(-0.8, 0.8), y: c.y + caso(1, 2.5), z: c.z + caso(-0.8, 0.8), vx: o.x * 0.03 + caso(-1, 1), vy: o.y * 0.03 + caso(-1, 1), vz: o.z * 0.03 + caso(-1, 1), durata: caso(1.6, 3), colore: brace ? this.scia : new THREE.Color(0.16, 0.12, 0.1), tipo: brace ? BRACE : POLVERE, grandezza: brace ? caso(0.20, 0.55) : caso(1.6, 3.2), freno: 0.5 }); } const q = this.pezzi[Math.floor(Math.random() * this.pezzi.length)]; if (q?.scorta && q.y > this.posto.y + 1) for (let i = 0; i < 2; i++) this.effetti.particelle.nasce({ x: q.x, y: q.y + 0.4, z: q.z, vx: o.x * 0.02, vy: o.y * 0.02, vz: o.z * 0.02, durata: caso(0.6, 1.2), colore: i ? this.tinta : this.scia, tipo: BRACE, grandezza: caso(0.18, 0.42), freno: 0.6 }); }
      if (e >= 1) this.impatto();
    }
    this.battito *= Math.exp(-3.2 * dt); this.mat.u.carica.value = this.battito + 0.25 + 0.2 * Math.sin(t * 2.2);
    if (this.fase === 'terra' && Math.random() < dt * (l.che === 'eruzione' ? 26 : 9)) this.respira();
  }
  /** Quello che la Pietra lascia nell'aria mentre sta lì. */
  private respira() {
    const p = this.posto, e = this.effetti.particelle, a = caso(0, 6.28), r = caso(1, 3), x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r;
    if (this.legge.che === 'eruzione') { const q = caso(0, 0.55); if (Math.random() < 0.16) e.nasce({ x: p.x + Math.sin(a) * 0.4, y: p.y + 3.9, z: p.z + Math.cos(a) * 0.4, vx: 0.35, vy: caso(1.2, 2), vz: 0.15, durata: caso(2, 3.4), colore: new THREE.Color(0.085, 0.072, 0.066), tipo: POLVERE, grandezza: caso(0.6, 1.2), freno: 0.3 }); else e.nasce({ x: p.x + Math.sin(a) * q, y: p.y + caso(2.6, 3.7), z: p.z + Math.cos(a) * q, vx: Math.sin(a) * 0.9, vy: caso(1.8, 5.2), vz: Math.cos(a) * 0.9, durata: caso(0.7, 1.7), colore: Math.random() < 0.4 ? this.tinta2 : this.tinta, tipo: Math.random() < 0.5 ? SCINTILLA : BRACE, grandezza: caso(0.03, 0.12), peso: 3.5, freno: 0.4 }); }
    else if (this.legge.che === 'notte') e.nasce({ x: p.x + Math.sin(a) * r * 1.5, y: p.y + caso(0.8, 4.6), z: p.z + Math.cos(a) * r * 1.5, vx: -Math.sin(a) * r * 0.85 + Math.cos(a) * 1.1, vy: 0, vz: -Math.cos(a) * r * 0.85 - Math.sin(a) * 1.1, durata: 1.5, colore: Math.random() < 0.5 ? this.tinta : this.tinta2, tipo: BRACE, grandezza: caso(0.05, 0.13) }); // il cuore tira a sé la luce
    else if (this.legge.che === 'anime') e.nasce({ x, y: p.y + 0.1, z, vx: Math.cos(a) * 0.5, vy: caso(0.6, 1.3), vz: -Math.sin(a) * 0.5, durata: caso(2.2, 3.6), colore: this.tinta, tipo: BRACE, grandezza: caso(0.03, 0.08), freno: 0.15 });
    else e.nasce({ x, y: p.y + 0.1, z, vx: 0, vy: caso(0.5, 1.4), vz: 0, durata: caso(1.2, 2.6), colore: this.tinta, tipo: BRACE, grandezza: caso(0.03, 0.08) });
  }
}
