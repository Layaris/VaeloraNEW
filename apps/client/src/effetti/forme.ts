// Forme di energia: archi di lama, segni a terra, colonna di luce, muso di leone. Tutte prese da una riserva.
// Regola: bordo acceso, centro trasparente, colore saturo, mai bianco (lezioni CO1, CO2).
import * as THREE from 'three';
import { disegnaLeone } from './leone.ts';
import { FRAG_LEONE, geometriaLeone, VERT_LEONE } from './testa-leone.ts';
import { copre, FUSIONE } from './fusione.ts';
import { GLSL_VESTE, tingi, uniformiVeste, vestiUniformi } from './grado.ts';

const COMUNE = `varying vec2 vUv; uniform vec3 colore; uniform vec3 colore2; uniform float p; uniform float tempo; uniform float seme; uniform vec3 eroe;
float h(vec2 q){ return fract(sin(dot(q,vec2(12.98,78.23))+seme)*43758.5); } float n(vec2 q){ vec2 i=floor(q),f=fract(q); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 q){ return n(q)*.55+n(q*2.1)*.3+n(q*4.3)*.15; }
const float PI=3.14159;
${GLSL_VESTE}`;
const FINE = `a*=OCCHIO; if(a<.004) discard; c=veste(c,a,vUv.x*13.+vUv.y*7.-tempo*5.); gl_FragColor=vec4(c,min(a,1.));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 ${copre(.85)} }`;
/** quello che passa fra la camera e chi attacca si apre: resta solo `quanto` davanti al suo corpo */
const LIBERA = (quanto: number) => `{ vec3 ev=(viewMatrix*vec4(eroe+vec3(0.,1.,0.),1.)).xyz; vec2 dl=(vM.xy/-vM.z-ev.xy/-ev.z)*-ev.z; float corpo=1.-smoothstep(.55,1.25,length(dl*vec2(1.35,.95))); a*=mix(1.,${quanto.toFixed(2)},corpo*smoothstep(.05,.35,vM.z-ev.z)); }`;
const APERTE: Partial<Record<string, number>> = { colonna: 0.16, lastra: 0.3, artigli: 0.35, ruggito: 0.4, arco: 0.5, aura: 0.22, testa: 0.17 };

// p = avanzamento 0..1. Nei segni a terra uv centrato, v verso "avanti".
const FRAG = {
  // mezzaluna che spazza: u = angolo 0..1, v = dal centro al bordo
  arco: `void main(){ float testa=smoothstep(0.,.45,p)*1.25; float u=vUv.x; float dietro=testa-u-(1.-vUv.y)*.30-pow(vUv.y,14.)*.10; float coda=smoothstep(0.,.20,dietro)*(1.-smoothstep(.1,.85,dietro+p*.35)); float fascia=pow(max(0.,sin(3.1416*u)),.7);
   float r=fbm(vec2(u*9.-p*3.,vUv.y*3.)); float filo=smoothstep(.80,.95,vUv.y)*smoothstep(1.,.965,vUv.y); float velo=pow(vUv.y,3.)*.42*(.35+r); float striature=smoothstep(.55,.8,n(vec2(u*3.,vUv.y*26.)))*pow(vUv.y,2.)*.4;
   float punte=smoothstep(0.,.14,u)*smoothstep(1.,.90,u); float a=(filo*1.15+velo+striature)*coda*punte*(1.-smoothstep(.55,1.,p)); vec3 c=mix(colore2,colore,filo+.4*r);`,
  // vento a spirale per la Ruota della Tempesta
  ruota: `void main(){ vec2 q=vUv*2.-1.; float r=length(q), an=atan(q.y,q.x); float s=an*3.+r*7.-tempo*13.; float braccio=pow(.5+.5*sin(s),6.); float bordo=smoothstep(.88,.94,r)*smoothstep(1.,.955,r); float tratti=smoothstep(.5,.75,fbm(vec2(an*4./PI*2.-tempo*4.,r*9.)));
   float a=(bordo*(.45+.75*tratti)+braccio*tratti*.5*smoothstep(.18,.6,r)*smoothstep(1.,.85,r))*smoothstep(0.,.12,p)*(1.-smoothstep(.78,1.,p)); vec3 c=mix(colore2,colore,bordo+braccio*.5);`,
  // spaccatura con luce dentro: cono verso l'alto dell'immagine
  crepa: `void main(){ vec2 q=vec2(vUv.x*2.-1.,vUv.y); float avanza=smoothstep(0.,.16,p); float larg=.05+q.y*.75; float dentro=smoothstep(larg,larg-.22,abs(q.x)); float w=(n(vec2(q.y*7.,1.))-.5)*.30+(n(vec2(q.y*21.,3.))-.5)*.10;
   float c1=abs(q.x-w*q.y); float c2=abs(q.x-q.y*.42-w*.6); float c3=abs(q.x+q.y*.46+w*.7); float cr=min(c1,min(c2+.012,c3+.012)); float sp=.030*(1.-q.y*.55); float linea=smoothstep(sp,sp*.15,cr); float alone=exp(-cr*15.)*.42;
   float m=smoothstep(avanza+.02,avanza-.08,q.y)*smoothstep(0.,.05,q.y)*smoothstep(1.,.85,q.y)*dentro; float raggi=pow(max(0.,sin(atan(q.x,q.y+.02)*22.)),8.)*.16*smoothstep(.1,.5,q.y);
   float spento=1.-smoothstep(.35,1.,p+fbm(q*6.)*.25); float presto=1.-smoothstep(.12,.5,p); float a=(linea*1.25+(alone*1.3+raggi)*presto)*m*spento*(1.-.5*smoothstep(.1,.4,p)); vec3 c=mix(colore2,colore,(linea+alone*.6)*(1.-.75*smoothstep(.15,.55,p)));`,
  // radici dello Spirito: tralci curvi che crescono da un punto, con foglie ai lati; stessa geometria a cono della crepa
  radice: `float foglia(vec2 q,float l){ float t=clamp(q.x/l,0.,1.); float w=l*.30*sin(3.1416*pow(t,.75)); return smoothstep(.012,.0,abs(abs(q.y)-w))*step(0.,q.x)*step(q.x,l)+smoothstep(w,w-.02,abs(q.y))*step(0.,q.x)*step(q.x,l)*(.30+.5*smoothstep(.010,.0,abs(q.y))); }
  float curva(float y,float s){ return sin(y*5.2+s*6.)*.20*y+sin(y*12.+s*11.)*.035*y; }
  void main(){ vec2 q=vec2(vUv.x*2.-1.,vUv.y); float cresce=smoothstep(0.,.38,p)*1.05; float a=0.; float vivo=0.;
   for(int k=0;k<2;k++){ float f=float(k); float s=fract(seme*.37+f*.41); float lungo=1.-.38*f; float y=q.y/lungo; float x0=curva(y,s)+(f>.5?(s>.5?.34:-.34)*y*y:0.); float sp=(.042-.030*y)*lungo; float d=abs(q.x-x0); float su=smoothstep(cresce+.01,cresce-.05,y)*step(y,1.); float linea=smoothstep(sp,sp*.3,d); a+=(linea*.95+exp(-d*18.)*.30)*su; vivo+=linea*su; { float polso=pow(.5+.5*sin(y*9.+tempo*7.+s*20.),8.); a+=polso*(linea*.9+exp(-d*14.)*.55)*su; vivo+=polso*su*linea; }
     for(int i=0;i<5;i++){ float fi=float(i); float yy=.22+fi*.155; float ap=smoothstep(yy,yy+.16,cresce); float lat=mod(fi,2.)<.5?1.:-1.; vec2 o=vec2(curva(yy,s)+(f>.5?(s>.5?.34:-.34)*yy*yy:0.),yy); vec2 r=vec2(q.x,y)-o; float an=lat*.95; vec2 dr=vec2(sin(an),cos(an)); vec2 l=vec2(dot(r,dr),dot(r,vec2(dr.y,-dr.x))); a+=foglia(l,max(.001,.20*ap))*ap*.75; } }
   a*=smoothstep(0.,.03,q.y)*(1.-smoothstep(.62,1.,p+.12*q.y)); vec3 c=mix(colore2,colore,clamp(vivo+.25,0.,1.));`,
  // onda che si allarga con fiammelle di criniera
  onda: `uniform float largo; void main(){ vec2 q=vUv*2.-1.; float r=length(q), an=atan(q.y,q.x); float R=.12+.85*(1.-pow(1.-p,3.)); float fi=fbm(vec2(an*5.,p*3.))*.13+pow(abs(sin(an*9.)),3.)*.05; float d=r-R; float la=clamp(.17/largo,.010,.030), rotto=.45+.55*smoothstep(.30,.62,fbm(vec2(an*11.,p*2.+3.))); float filo=smoothstep(la*(.55+.6*rotto),.0,abs(d))*rotto; float dentro=smoothstep(-.30-fi,0.,d)*smoothstep(.02,-.02,d)*.17; float fiamme=smoothstep(fi,.0,d)*step(0.,d)*.55;
   float a=(filo+dentro+fiamme)*pow(1.-p,1.25); vec3 c=mix(colore2,colore,filo+fiamme*.4);`,
  // sole con criniera: simbolo di Solenne, disegnato da noi
  sole: `void main(){ vec2 q=vUv*2.-1.; float r=length(q), an=atan(q.y,q.x)+tempo*.5; float k=16.; float s=fract(an/(2.*PI)*k)-.5; float lama=abs(s+sin(r*9.)*.10)-.36*(1.-smoothstep(.55,.98,r)); float raggi=smoothstep(.05,-.02,lama)*smoothstep(.54,.60,r)*smoothstep(1.,.9,r); float orlo=smoothstep(.07,.0,abs(lama))*smoothstep(.54,.60,r)*smoothstep(1.,.9,r);
   float an2=smoothstep(.018,.0,abs(r-.52))+smoothstep(.012,.0,abs(r-.44))*.7; float giro=an-tempo*1.1; float nodo=smoothstep(.03,.0,abs(r-.30-.055*sin(giro*6.)))+smoothstep(.03,.0,abs(r-.30+.055*sin(giro*6.)));
   float cresce=smoothstep(r-.1,r+.1,p*5.); float a=(orlo*.85+raggi*.16+an2+nodo*.65)*cresce*(1.-smoothstep(.55,1.,p)); vec3 c=mix(colore2,colore,clamp(orlo+an2,0.,1.));`,
  // colonna: u attorno, v in alto
  colonna: `void main(){ float x=vUv.x*2.*PI; float t=tempo; float g1=fbm(vec2(sin(x)*1.5+3.,vUv.y*2.2-t*3.6)+cos(x)); float g2=n(vec2(sin(x)*3.7,vUv.y*4.6-t*6.)+cos(x)*2.6); float f=g1*.62+g2*.38; float sale=smoothstep(0.,.22,p)*1.15; float soglia=.40+vUv.y*.40+smoothstep(.30,1.,p)*.5; float lingue=smoothstep(soglia,soglia+.14,f)*smoothstep(sale,sale-.25,vUv.y); float cuore=smoothstep(soglia+.12,soglia+.34,f);
   float fili=pow(max(0.,sin(x*7.+g2*5.)),6.)*.5+.5; float a=(lingue*.9*fili*(1.-.35*vUv.y)+cuore*.62)*smoothstep(0.,.10,vUv.y)*(1.-smoothstep(.7,1.,p)); float lame=smoothstep(.38,.86,.5+.5*cos(x*3.+.5*sin(vUv.y*2.4+seme)+seme)); a*=.10+.98*lame*(1.-.25*vUv.y); a+=(1.-smoothstep(.0,.16,vUv.y))*.35*lingue*(1.-smoothstep(.5,1.,p)); vec3 c=mix(mix(colore2,colore,.35)*vec3(1.,.95,.4),colore,cuore*.85*lame);`,
  // scudo d'aria della Carica: u attorno, v dalla punta alla coda
  leone: `void main(){ float v=vUv.y; float ci=fbm(vec2(vUv.x*14.+sin(v*7.)*.5,v*3.-tempo*7.)); float ciocche=smoothstep(.46,.72,ci); float orlo=smoothstep(.0,.07,v)*smoothstep(.30,.1,v); float a=(ciocche*.8*smoothstep(1.,.2,v)+orlo*.55)*smoothstep(0.,.05,v)*smoothstep(0.,.1,p)*(1.-smoothstep(.7,1.,p)); a*=.85; vec3 c=mix(colore2,colore,orlo+ciocche*.55);`,
  // ruggito: anello verticale con punte di criniera che corre in avanti
  ruggito: `void main(){ vec2 q=vUv*2.-1.; float r=length(q), an=atan(q.x,q.y); float onde=n(vec2(an*2.6+seme,p*2.))*.10; float R=.60-onde*.5; float k=an*18./(2.*PI); float dente=pow(1.-abs(fract(k+.18*sin(r*14.-p*5.))*2.-1.),1.6); float lung=.10+.24*n(vec2(floor(k)*1.7+seme,1.)); float criniera=smoothstep(.0,.05,r-R)*smoothstep(R+lung*dente+.02,R+lung*dente-.07,r); float filo=smoothstep(.035,.0,abs(r-R)); float dentro=smoothstep(R-.34,R,r)*step(r,R)*.30*(.5+n(vec2(an*7.,r*9.-p*6.)));
   float sotto=smoothstep(-1.,-.35,q.y); float a=(filo*1.05+criniera*.62+dentro)*sotto*smoothstep(0.,.10,p)*pow(1.-p,1.3); vec3 c=mix(colore2,colore,clamp(filo+criniera*(1.-(r-R)*3.),0.,1.));`,
  // raggi: fili di luce verticali che salgono attorno al corpo, ognuno con la sua altezza
  raggi: `void main(){ float k=vUv.x*26.; float id=floor(k), x=abs(fract(k)-.5)*2.; float q=h(vec2(id,1.)); float alto=.35+.65*h(vec2(id,2.)); float sale=smoothstep(q*.35,q*.35+.22,p)*alto; float larg=.16+.32*h(vec2(id,3.)); float filo=smoothstep(larg,larg*.15,x); float corre=.6+.4*sin(vUv.y*9.-tempo*(10.+q*9.)+id);
   float a=filo*step(.35,h(vec2(id,4.)))*smoothstep(sale,sale-.35,vUv.y)*smoothstep(0.,.03,vUv.y)*corre*.7*(1.-smoothstep(.62,1.,p-q*.12)); vec3 c=mix(colore2,colore,filo*filo*(1.-vUv.y*.6));`,
  // raggiera a terra: ogni abilità ha il suo disegno. fiore = quante punte, 0 petalo..1 lama, quanto si avvita, metà apertura in radianti (4 = tutto il cerchio)
  // disco di luce: si apre in un decimo di secondo; il centro è il colore della Via più chiaro per un terzo di secondo, mai bianco pieno (CO1, CO2), poi resta il colore con l'orlo acceso
  disco: `uniform float sec; void main(){ vec2 q=vUv*2.-1.; float r=length(q), an=atan(q.y,q.x), T=p*sec, apre=.35+.65*(1.-exp(-T*16.)), k=r/apre, lampo=1.-smoothstep(.20,.40,T); float lingue=n(vec2(an*5.5,k*2.2-T*4.))*.6+n(vec2(an*13.,k*4.-T*7.))*.4; float luce=pow(max(0.,1.-k),1.25), orlo=smoothstep(.13,.0,abs(k-.86+(lingue-.5)*.10)), raggi=smoothstep(.42,.85,lingue)*smoothstep(1.,.45,k)*smoothstep(.0,.3,k);
   float a=min(luce*(.50+.30*lampo)+orlo*.62*(1.-.4*p)+raggi*.55,.95)*step(k,1.)*(1.-smoothstep(.42,1.,p)); vec3 c=mix(colore2,colore,clamp(luce*1.6+orlo+raggi*.6,0.,1.)); c=mix(c,colore*.92+.20,clamp(luce*1.9-.6,0.,1.)*lampo);`,
  raggiera: `uniform float largo; uniform vec4 fiore; void main(){ vec2 q=vUv*2.-1.; float r=length(q), dal=abs(atan(q.x,q.y)), an=atan(q.y,q.x)+fiore.z*r; float apre=1.-pow(1.-min(1.,p*1.6),3.); float a=0.; float orlo=0.; for(int i=0;i<2;i++){ float f=float(i); float k=(an/(2.*PI)+f*.5/fiore.x)*fiore.x; float x=abs(fract(k)-.5)*2.; float l=(.96-.30*f)*apre; float u=clamp(r/max(l,.01),0.,1.); float w=mix(.74*sin(3.1416*pow(u,.8)),.62*(1.-u)*smoothstep(0.,.22,u),fiore.y); float d=x-w; float dentro=smoothstep(.04,-.12,d)*step(r,l); orlo=max(orlo,smoothstep(.13*clamp(5./largo,.45,1.),.0,abs(d))*step(r,l)*smoothstep(.02,.2,u)); a=max(a,dentro*(.05+.20*u*u)*(.5+.7*n(vec2(an*8.,r*7.-p*3.)))); }
   float grana=smoothstep(.22,.62,fbm(vec2(an*6.,r*8.))+.28*(1.-p)); float cuore=exp(-r*7.)*(1.-smoothstep(.0,.5,p))*.6; a=(a+orlo*(.22+.55*grana)*smoothstep(.08,.5,r)+cuore)*(1.-smoothstep(.35,1.,p+.15*r))*(fiore.w>3.?1.:smoothstep(fiore.w+.10,fiore.w-.04,dal+.12*(1.-r))); vec3 c=mix(colore2,colore,clamp(orlo+cuore,0.,1.));`,
  // orbita: cerchi sottili come tracce di lama, orientati liberamente
  orbita: `void main(){ vec2 q=vUv*2.-1.; float r=length(q), an=atan(q.y,q.x); float giro=fract(an/(2.*PI)-p*1.7+seme); float coda=pow(giro,1.6)*smoothstep(1.,.90,giro); float testa=smoothstep(.80,.92,giro)*smoothstep(1.,.95,giro); float a=0.; for(int i=0;i<4;i++){ float f=float(i); float R=.93-f*.055-.02*sin(an*2.+f*2.+seme); a+=smoothstep((.016+.006*f)*(.35+.65*smoothstep(1.,.8,giro)),.0,abs(r-R))*(1.-f*.2)*smoothstep(.0,.08,1.-giro-f*.018); } float grana=.55+.45*n(vec2(an*30.,r*40.)); float velo=smoothstep(.62,.95,r)*step(r,.95)*.16;
   a=(a*(grana+testa*.8)+velo)*coda*smoothstep(0.,.08,p)*(1.-smoothstep(.45,1.,p)); vec3 c=mix(colore2,colore,coda);`,
  // globo: scudo di luce attorno al petto, solo il bordo e una rete di squame
  globo: `void main(){ vec2 k=vec2(vUv.x*16.,vUv.y*11.); k.x+=mod(floor(k.y),2.)*.5; vec2 f=fract(k)-vec2(.5,.0); float sq=smoothstep(.09,.0,abs(length(f*vec2(1.,.85))-.62)); float onda=smoothstep(.16,.0,abs(vUv.y-p*1.5+.1)); float a=(.55+sq*(.35+onda*1.4)+onda*.35)*smoothstep(0.,.10,p)*(1.-smoothstep(.55,1.,p)); vec3 c=mix(colore2,colore,clamp(sq*.6+onda,0.,1.));`,
  // testa di leone della Carica: volume vero, vedi testa-leone.ts
  testa: FRAG_LEONE,
  // lastra di guardia che si frantuma: schegge che si staccano e scappano, bordo acceso
  lastra: `varying vec3 vN; varying vec3 vS; varying float vVita; void main(){ vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N; float orlo=smoothstep(.62,.98,vUv.x), bordo=pow(1.-abs(dot(N,vS)),2.4); float luce=.30+.70*max(0.,dot(N,normalize(vec3(.35,.80,.45)))); float lustro=pow(max(0.,dot(reflect(-vS,N),normalize(vec3(.35,.80,.45)))),18.); float colpo=1.-smoothstep(.0,.12,p); float vene=smoothstep(.62,.80,n(vUv.xx*3.+vN.xy*4.+seme))*.25;
   float cerchio=step(1.5,vUv.y); float acc=clamp(orlo*.45+min(vUv.y,1.)*.70+lustro*.8+bordo*.30+vene+colpo*.45,0.,1.); float a=min(.70+.22*acc*acc,1.)*vVita*smoothstep(0.,.03,p)*mix(1.,.52+.48*max(orlo,min(vUv.y,1.)*.6),smoothstep(.1,.6,vFronte)); vec3 c=mix(colore2*(.10+.55*luce*luce),colore*vec3(1.,.86,1.)*(.50+.38*luce),acc*acc*acc); a=mix(a,.94*smoothstep(0.,.03,p)*vVita,cerchio); c=mix(c,max(c,vec3(.40,.19,.055)),cerchio);`,
  // artigli: quattro graffi paralleli nell'aria, larghi in mezzo e sottili in punta, che si aprono e restano un attimo
  artigli: `void main(){ vec2 q=vUv*2.-1.; float corre=p*4.6; float a=0.; float cuore=0.; for(int k=0;k<4;k++){ float f=float(k); float x0=(f-1.5)*.36; float lung=1.-.16*abs(f-1.5); float t=(1.-q.y)*.5; float cu=x0+(q.y*q.y-.35)*.26+q.y*.10; float dx=abs(q.x-cu); float u=clamp((t-.5)/(.5*lung),-1.,1.); float w=.085*pow(max(0.,1.-u*u),.75)*(1.-smoothstep(.25,1.,p)*.85); float passa=smoothstep(t-.02,t+.22,corre-f*.16); float lama=smoothstep(w,w*.35,dx)*step(.0005,w); float bordo=lama*smoothstep(w*.15,w*.75,dx); a+=(lama*.45+bordo*.75+exp(-dx*13.)*.22*max(0.,1.-u*u))*passa; cuore+=lama*passa; }
   float brucia=smoothstep(.0,.3,1.12-p*1.2-n(q*7.+seme)*.45); a*=brucia; vec3 c=mix(colore2,colore,clamp(cuore,0.,1.));`,
  // bordo dell'aura attorno al corpo
  aura: `varying vec3 vD; varying vec2 vCapo; void main(){ float x=vUv.x*2.-1., v=vUv.y; if(vD.z>.42+.62*nucleo+.30*iride+.10*step(.05,nucleo)) discard; float r=n(vec2(x*1.7+vD.y*9.,v*2.6*vD.x-tempo*4.2+vD.y*7.))*.60+n(vec2(x*4.2-vD.y*5.,v*6.*vD.x-tempo*7.5))*.40; float curva=x+(n(vec2(v*2.2-tempo*2.1,vD.y*13.))-.5)*1.1*v; float w=pow(max(0.,1.-v),.62)*smoothstep(0.,.16,v+.03); float d=abs(curva)/max(w,.001);
   float corpo=smoothstep(1.,.62,d+(r-.5)*(.25+.8*v)); float strappi=smoothstep(.34,.52,n(vec2(x*2.6+vD.y*23.,v*3.6*vD.x-tempo*3.6+vD.y*3.))+.42*(1.-v)); float brucia=smoothstep(v*.70-.10,v*.70+.14,r)*mix(1.,strappi,smoothstep(.25,.6,v)); float cuore=smoothstep(.80,.12,d+v*.55+(.5-r)*.45);
   float a=corpo*brucia*(.62+.22*cuore)*smoothstep(0.,.10,p)*(1.-smoothstep(.60,1.,p+.25*v)); vec3 c=mix(colore2*(1.05+.35*r),mix(colore2,colore,.80)*vec3(1.,1.25,1.),cuore); c*=.82+.36*smoothstep(.35,.65,r); a*=mix(.10,1.,smoothstep(.13,.36,length(vCapo*vec2(1.,.85))));`,
  // impronta: la zampa del leone accesa nella terra, quattro dita con le unghie
  impronta: `float ov(vec2 q,vec2 c,vec2 r,float g){ q-=c; float s=sin(g),o=cos(g); q=vec2(q.x*o-q.y*s,q.x*s+q.y*o)/r; return (length(q)-1.)*min(r.x,r.y); }
  void main(){ vec2 q=vUv*2.-1.; float d=min(ov(q,vec2(-.17,-.36),vec2(.25,.27),.35),min(ov(q,vec2(.17,-.36),vec2(.25,.27),-.35),ov(q,vec2(0.,-.20),vec2(.27,.27),0.))); float u=9.;
   d=min(d,ov(q,vec2(-.56,.02),vec2(.14,.20),-.45)); d=min(d,ov(q,vec2(-.21,.30),vec2(.15,.23),-.12)); d=min(d,ov(q,vec2(.21,.30),vec2(.15,.23),.12)); d=min(d,ov(q,vec2(.56,.02),vec2(.14,.20),.45));
   u=min(u,ov(q,vec2(-.70,.36),vec2(.035,.14),-.40)); u=min(u,ov(q,vec2(-.25,.70),vec2(.04,.17),-.10)); u=min(u,ov(q,vec2(.25,.70),vec2(.04,.17),.10)); u=min(u,ov(q,vec2(.70,.36),vec2(.035,.14),.40));
   float g=n(q*6.+seme)*.6+n(q*14.)*.4; d+=(g-.5)*.06; float dentro=smoothstep(.02,-.03,d), orlo=smoothstep(.075,.0,abs(d+.02)), unghia=smoothstep(.03,-.02,u); float vene=smoothstep(.16,.02,abs(n(q*7.+seme+3.)-.5))*dentro; float resta=1.-smoothstep(.25,1.,p+.25*(g-.5)); float a=(orlo*(.35+.5*g)+dentro*.24+vene*.75+unghia*.95+exp(-max(d,0.)*13.)*.20)*smoothstep(0.,.05,p)*resta; vec3 c=mix(colore2,colore,clamp((orlo*.6+vene+unghia)*(1.-p*.9),0.,1.));`,
  // lampo d'impatto rivolto alla camera: punte irregolari e un nucleo caldo
  stella: `void main(){ vec2 q=vUv*2.-1.; float r=length(q), an=atan(q.y,q.x); float punte=pow(n(vec2(an*3.2+seme,seme)),2.2)*.9+pow(n(vec2(an*9.+seme,2.)),5.)*.8; float lungo=.16+punte*.84*smoothstep(0.,.25,p); float raggi=smoothstep(lungo,lungo*.15,r)*smoothstep(.10,.34,punte+.12); float nucleo=pow(max(0.,1.-r*(2.6+p*5.)),2.);
   float a=(raggi*.95+nucleo*.9)*pow(1.-p,2.); vec3 c=mix(colore2,colore,clamp(raggi*(1.-r)+nucleo,0.,1.));`,
  // segno del taglio sul bersaglio: una riga sottile che si apre e si spegne
  taglio: `void main(){ vec2 q=vUv*2.-1.; float corre=smoothstep(-1.1,1.,-q.x+p*6.-1.); float cu=q.y+(q.x*q.x-.3)*.16; float sp=.075*(1.-q.x*q.x)*(1.-p*.75)+.002; float filo=smoothstep(sp,sp*.1,abs(cu)); float alone=exp(-abs(cu)*16.)*.4*(1.-q.x*q.x); float a=(filo*1.2+alone)*corre*(1.-smoothstep(.35,1.,p))*smoothstep(1.,.8,abs(q.x)); vec3 c=mix(colore2,colore,filo);`,
  // aria spostata: due anelli sottili che scappano via
  soffio: `void main(){ vec2 q=vUv*2.-1.; float r=length(q), an=atan(q.y,q.x); float R=1.-pow(1.-p,2.6); float f=n(vec2(an*4.,p*4.+seme)); float d=r-R*.94; float a=(smoothstep(.05,.0,abs(d))*.5+smoothstep(-.22,0.,d)*step(d,0.)*.2)*(.4+f)*pow(1.-p,1.4); vec3 c=mix(colore2,colore,.5+f*.5);`,
} as const;
export type Forma = keyof typeof FRAG;

const VERT_PIANO = 'varying vec2 vUv; varying vec3 vM; varying float vOcchio; varying float vFronte; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vM=mv.xyz; vOcchio=-mv.z; vFronte=dot(normalize(cameraPosition-(modelMatrix*vec4(0.,0.,0.,1.)).xyz),normalize((modelMatrix*vec4(0.,0.,1.,0.)).xyz)); gl_Position=projectionMatrix*mv; }';
// superfici chiuse: visibile solo il bordo visto di taglio, il centro resta libero
// i segni a terra si avvicinano di 45 cm alla camera solo in profondità: terreno ed erba bassa non li mangiano
/** `asciutto`: un segno a terra si ferma alla riva, non passa sopra l'acqua */
const VERT_TERRA = 'attribute float asciutto; varying float vA; varying vec2 vUv; void main(){ vUv=uv; vA=asciutto; vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; vec4 q=projectionMatrix*vec4(mv.xyz*(1.-.45/length(mv.xyz)),1.); gl_Position.z=q.z/q.w*gl_Position.w; }';
// rivolta alla camera e avvicinata di mezzo metro: il corpo colpito non la nasconde
const VERT_FACCIA = 'varying vec2 vUv; uniform float giro; void main(){ vUv=uv; vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.); float k=length(modelMatrix[0].xyz); vec2 q=(uv*2.-1.)*k; float s=sin(giro),o=cos(giro); c.xyz*=1.-.5/length(c.xyz); c.xy+=vec2(q.x*o-q.y*s,q.x*s+q.y*o); gl_Position=projectionMatrix*c; }';
const VERT_BORDO = 'varying vec2 vUv; varying vec3 vM; varying float vBordo; varying float vOcchio; void main(){ vUv=uv; vec3 nn=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); vM=mv.xyz; vOcchio=-mv.z; vBordo=1.-abs(dot(nn,normalize(-mv.xyz))); gl_Position=projectionMatrix*mv; }';

// Fiamme che nascono dal corpo: ogni lingua ha la sua radice (spalle, braccia, schiena, fianchi, polpacci) e fra l'una e l'altra si vede l'eroe.
const RADICI = [[0.05, 1.40, -0.24, 1.38, 0.17], [-0.13, 1.30, -0.34, 1.12, 0.16], [0.20, 1.36, -0.12, 0.98, 0.14], [-0.28, 1.42, 0.03, 0.62, 0.11], [0.30, 1.40, 0.04, 0.80, 0.12], [0.02, 1.02, -0.36, 0.92, 0.14], [-0.20, 0.98, -0.18, 0.70, 0.09], [0.21, 0.92, -0.17, 0.52, 0.08], [0.45, 1.20, -0.03, 0.42, 0.06], [-0.47, 1.16, -0.03, 0.55, 0.065], [0.64, 1.10, 0.02, 0.36, 0.05], [-0.63, 1.08, 0.02, 0.30, 0.05], [0.24, 0.32, -0.08, 0.44, 0.08], [-0.26, 0.30, -0.06, 0.58, 0.08], [-0.06, 1.46, -0.10, 1.05, 0.13], [0.14, 0.60, -0.16, 0.66, 0.09]] as const;
function lingueDelCorpo(): THREE.BufferGeometry {
  const n = 9, pos: number[] = [], uv: number[] = [], dati: number[] = [], largo: number[] = [], idx: number[] = [];
  RADICI.forEach(([x, y, z, h, w], k) => { const b = k * (n + 1) * 2; for (let i = 0; i <= n; i++) for (const l of [0, 1]) { pos.push(x, y, z); uv.push(l, i / n); dati.push(h, (k * 0.618) % 1, k / RADICI.length); largo.push(w); } for (let i = 0; i < n; i++) { const a = b + i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('dati', new THREE.Float32BufferAttribute(dati, 3)); g.setAttribute('largo', new THREE.Float32BufferAttribute(largo, 1)); g.setIndex(idx); return g;
}
const VERT_LINGUE = `attribute vec3 dati; attribute float largo; uniform float tempo; uniform float giro; uniform float p; varying vec2 vUv; varying vec3 vD; varying vec2 vCapo; varying vec3 vM;
void main(){ vUv=uv; vD=dati; float v=uv.y, h=dati.x*giro*smoothstep(-.05,.22,p)*(.82+.18*sin(tempo*9.+dati.y*40.)); vec2 fuori=normalize(position.xz+vec2(.0001,-.02)); vec3 q=position+vec3(fuori.x*(.10*v+.16*v*v)*giro,h*v,fuori.y*(.10*v+.16*v*v)*giro); float o=tempo*6.5+dati.y*31.; q.z-=(.05+.20*fract(dati.y*7.3))*smoothstep(1.35,1.85,q.y); q.x+=sin(o-v*4.6)*.10*v*giro; q.z+=cos(o*.83-v*4.1)*.08*v*giro; vec4 mv=modelViewMatrix*vec4(q,1.); mv.x+=(uv.x-.5)*2.*largo*(1.+.35*giro)*(1.+.25*v); mv.xyz*=1.-.06/length(mv.xyz); vec3 te=(modelViewMatrix*vec4(0.,1.58,.02,1.)).xyz; vCapo=(mv.xy/-mv.z-te.xy/-te.z)*-te.z; vM=mv.xyz; gl_Position=projectionMatrix*mv; }`;

/** scudo a mandorla tagliato in schegge vere, di tre misure, con spessore. centro = dove sta la scheggia, dati = caso, misura, faccia (0 piatto, 1 taglio) */
function scudoInPezzi(): THREE.BufferGeometry {
  let s = 23; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); type P = [number, number]; const orlo: P[] = []; for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2, x = Math.sin(a), y = Math.cos(a); orlo.push([x * (0.62 - 0.30 * Math.max(0, -y) ** 1.6), y > 0 ? y * 0.70 + 0.05 * Math.cos(a * 2) : y * 0.95]); }
  const semi: P[] = []; for (let k = 0; k < 400 && semi.length < 26; k++) { const p: P = [(r() - 0.5) * 1.25, (r() - 0.55) * 1.7], vicino = Math.hypot(p[0], p[1]) < 0.34 ? 0.13 : r() < 0.4 ? 0.20 : 0.33; if (semi.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > vicino)) semi.push(p); }
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], cen: number[] = [], dati: number[] = [];
  semi.forEach((a, i) => { let poli = orlo.slice(); semi.forEach((b, j) => { if (i === j || !poli.length) return; const nx = b[0] - a[0], ny = b[1] - a[1], c = (b[0] ** 2 + b[1] ** 2 - a[0] ** 2 - a[1] ** 2) / 2, fuori: P[] = []; poli.forEach((p, k) => { const q = poli[(k + 1) % poli.length], dp = p[0] * nx + p[1] * ny - c, dq = q[0] * nx + q[1] * ny - c; if (dp <= 0) fuori.push(p); if (dp * dq < 0) { const t = dp / (dp - dq); fuori.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); poli = fuori; });
    if (poli.length < 3) return; const cx = poli.reduce((t, p) => t + p[0], 0) / poli.length, cy = poli.reduce((t, p) => t + p[1], 0) / poli.length, raggio = Math.max(...poli.map((p) => Math.hypot(p[0] - cx, p[1] - cy))), sp = 0.035 + r() * 0.035, caso = r(); const conca = (x: number, y: number) => 0.16 * (1 - (x * x + y * y));
    const v = (x: number, y: number, z: number, n: number[], bordo: number, taglio: number) => { pos.push(x, y, z + conca(x, y)); nor.push(...n); uv.push(bordo, 0); cen.push(cx, cy, conca(cx, cy)); dati.push(caso, raggio, taglio); };
    for (let k = 0; k < poli.length; k++) { const p = poli[k], q = poli[(k + 1) % poli.length]; for (const l of [1, -1]) { v(cx, cy, l * sp * 1.5, [0, 0, l], 0, 0); v(p[0], p[1], l * sp, [p[0] - cx, p[1] - cy, l * 0.6], 1, 0); v(q[0], q[1], l * sp, [q[0] - cx, q[1] - cy, l * 0.6], 1, 0); }
      const n = [-(p[1] - q[1]), p[0] - q[0], 0]; v(p[0], p[1], sp, n, 1, 1); v(q[0], q[1], sp, n, 1, 1); v(q[0], q[1], -sp, n, 1, 1); v(p[0], p[1], sp, n, 1, 1); v(q[0], q[1], -sp, n, 1, 1); v(p[0], p[1], -sp, n, 1, 1); } });
  for (let k = 0; k < orlo.length; k++) { const p = orlo[k], q = orlo[(k + 1) % orlo.length], z = (o: P) => 0.16 * (1 - (o[0] * o[0] + o[1] * o[1])); const e = (o: P, f: number, u: number) => { pos.push(o[0] * f, o[1] * f, z(o)); nor.push(o[0], o[1], 0.5); uv.push(u, 0); cen.push(0, 0, 0); dati.push(0, 1, 2); }; e(p, 1.0, 1); e(q, 1.0, 1); e(q, 1.085, 1); e(p, 1.0, 1); e(q, 1.085, 1); e(p, 1.085, 1); }
  const g = new THREE.BufferGeometry(); for (const [nome, d, n] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['centro', cen, 3], ['dati', dati, 3]] as const) g.setAttribute(nome, new THREE.Float32BufferAttribute(d, n)); return g;
}
// un attimo intero, poi si spacca: le schegge scappano in avanti e di lato, girano su se stesse e cadono; le piccole vanno più lontano
const VERT_LASTRA = `attribute vec3 centro; attribute vec3 dati; uniform float p; uniform float seme; varying vec2 vUv; varying float vOcchio; varying float vFronte; varying vec3 vM; varying vec3 vN; varying vec3 vS; varying float vVita;
float c1(float x){ return fract(sin(x*78.233)*43758.5); }
void main(){ vUv=uv; float rotto=max(0.,p-.07)/.93; float corsa=1.-exp(-rotto*3.6); float q1=c1(dati.x+seme), q2=c1(dati.x*3.7+seme), q3=c1(dati.x*9.1+seme); float lieve=1.25-smoothstep(.12,.45,dati.y)*.75; vVita=smoothstep(.34+.22*q1,.14+.20*q1,rotto);
 vec3 asse=normalize(vec3(q1-.5,q2-.5,q3-.5)+.001); float an=corsa*(2.+5.*q2)*lieve; vec3 l=position-centro; float s=sin(an),o=cos(an); l=l*o+cross(asse,l)*s+asse*dot(asse,l)*(1.-o); vec3 n=normalize(normal); n=n*o+cross(asse,n)*s+asse*dot(asse,n)*(1.-o); l*=mix(.62,1.,step(p,.07));
 vec3 via=vec3(centro.x*1.5+(q1-.5)*.7,centro.y*.9+(q2-.25)*.8,1.2+2.0*q3)*lieve; vec3 w=centro+l+via*corsa*1.05; w.y-=2.1*rotto*rotto; if(dati.z>1.5){ w=position*(1.+.22*corsa); n=normalize(normal); vVita=1.-smoothstep(.10,.42,rotto); } w.z-=.10*smoothstep(0.,.07,p)*(1.-smoothstep(.07,.12,p));
 vec4 mv=modelViewMatrix*vec4(w,1.); vN=normalize(normalMatrix*n); vS=normalize(-mv.xyz); { vec3 cm=(modelViewMatrix*vec4(centro+via*corsa*1.05,1.)).xyz; float vicino=smoothstep(1.6,3.6,length(cm)); mv.xyz=mix(cm,mv.xyz,vicino); } vM=mv.xyz; vOcchio=max(-mv.z,4.); vFronte=dot(normalize(cameraPosition-(modelMatrix*vec4(0.,0.,0.,1.)).xyz),normalize((modelMatrix*vec4(0.,0.,1.,0.)).xyz)); vUv.y=dati.z; gl_Position=projectionMatrix*mv; }`;

function geometria(f: Forma): THREE.BufferGeometry {
  if (f === 'arco') { // settore di 200 gradi, raggio 1, leggermente a conca
    const n = 40, m = 6, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const a = (i / n - 0.5) * 3.5, r = 0.35 + 0.65 * (j / m); pos.push(Math.sin(a) * r, -0.10 * (1 - j / m), Math.cos(a) * r); uv.push(i / n, j / m); }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
  }
  if (FACCIA.has(f)) return new THREE.PlaneGeometry(2, 2);
  if (f === 'colonna') return new THREE.CylinderGeometry(1, 0.8, 1, 40, 1, true).translate(0, 0.5, 0);
  if (f === 'aura') return lingueDelCorpo();
  if (f === 'leone') { const p = []; for (let i = 0; i <= 14; i++) { const t = i / 14; p.push(new THREE.Vector2(0.06 + 1.15 * Math.pow(t, 0.55), 1.3 - 2.9 * t)); } return new THREE.LatheGeometry(p, 44).rotateX(Math.PI / 2); }
  if (f === 'raggi') return new THREE.CylinderGeometry(1, 1, 1, 52, 1, true).translate(0, 0.5, 0);
  if (f === 'globo') return new THREE.SphereGeometry(1, 40, 24);
  if (f === 'orbita') return new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  if (f === 'testa') return geometriaLeone();
  if (f === 'lastra') return scudoInPezzi();
  if (f === 'ruggito' || f === 'artigli') return new THREE.PlaneGeometry(2, 2);
  return new THREE.PlaneGeometry(2, 2, 18, 18).rotateX(-Math.PI / 2).rotateY(Math.PI); // a terra, v verso +Z
}
const A_TERRA = new Set<Forma>(['ruota', 'crepa', 'radice', 'onda', 'sole', 'soffio', 'raggiera', 'impronta', 'disco']); const FACCIA = new Set<Forma>(['stella', 'taglio']);
const QUANTE: Partial<Record<Forma, number>> = { arco: 6, crepa: 14, radice: 6, stella: 6, taglio: 6, colonna: 7, onda: 5, soffio: 3, ruota: 2, sole: 2, leone: 2, ruggito: 8, testa: 2, lastra: 3, artigli: 3, aura: 5, impronta: 8, raggi: 2, raggiera: 2, disco: 3, orbita: 12, globo: 2 };

interface Pezzo { mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; forma: Forma; da: number; durata: number; segui: (() => THREE.Vector3) | null; giraAl: number; raggioDa: number; raggioA: number; alto: number; vola: THREE.Vector3 }
export interface OpzForma { x: number; y: number; z: number; dir?: number; raggio?: number; raggioFinale?: number; alto?: number; durata: number; colore: THREE.Color; colore2: THREE.Color; inclina?: number; rolla?: number; ritardo?: number; segui?: () => THREE.Vector3; giraAl?: number; /** orientamento completo, al posto di dir/inclina/rolla */ verso?: THREE.Quaternion; /** rotazione sullo schermo di stella e taglio */ giro?: number; /** disegno della raggiera: punte, 0 petalo..1 lama, avvitamento, metà apertura */ fiore?: readonly [number, number, number, number]; /** stesso seme = stesso disegno */ seme?: number; /** metri al secondo */ vola?: THREE.Vector3 }

const LONTANO = new THREE.Vector3(0, -999, 0);
let LEONE: THREE.Texture | undefined;
export class Forme {
  /** con quale grado nascono le prossime forme */ grado = 0; /** chi le fa nascere: le forme davanti al suo corpo si aprono */ chi: THREE.Vector3 | null = null;
  private riserva = new Map<Forma, Pezzo[]>(); private attivi: Pezzo[] = []; private tempo = { value: 0 };
  constructor(private scena: THREE.Object3D, private altezza: (x: number, z: number) => number, /** 1 sulla terra, 0 nell'acqua */ private riva: (x: number, z: number) => number = () => 1) {
    // tutto pronto da subito: nessun materiale nasce durante il combattimento (lezione PR4)
    for (const f of Object.keys(FRAG) as Forma[]) { const geo = geometria(f); this.riserva.set(f, Array.from({ length: QUANTE[f] ?? 3 }, () => this.crea(f, geo))); }
  }
  private crea(f: Forma, geo: THREE.BufferGeometry): Pezzo {
    const chiusa = f === 'colonna' || f === 'leone' || f === 'globo';
    const corpo = f === 'raggi' ? FRAG[f] + 'a*=gl_FrontFacing?.10:1.;' : f === 'colonna' ? FRAG[f] + 'a*=(1.-smoothstep(.45,.98,vBordo))*(gl_FrontFacing?.40:1.);' : chiusa ? FRAG[f] + 'a*=smoothstep(.25,.95,vBordo);' : f === 'crepa' ? FRAG[f] + 'a*=.74;' : FRAG[f];
    const piano = !chiusa && f !== 'aura' && !FACCIA.has(f) && !A_TERRA.has(f); // chi guarda da vicino o di fronte deve vedere chi attacca: la forma si apre al centro e si dissolve vicino all'occhio
    const occhio = piano || f === 'colonna' ? `(smoothstep(.9,${f === 'colonna' || f === 'artigli' ? '5.5' : '4.0'},vOcchio)${f === 'artigli' || f === 'ruggito' ? '*mix(1.,.22+.78*smoothstep(.30,.95,length(vUv*2.-1.)),smoothstep(.0,.6,vFronte))' : ''})` : '1.';
    const mat = new THREE.ShaderMaterial({
      vertexShader: f === 'lastra' ? VERT_LASTRA : f === 'testa' ? VERT_LEONE : f === 'aura' ? VERT_LINGUE : chiusa ? VERT_BORDO : FACCIA.has(f) ? VERT_FACCIA : A_TERRA.has(f) ? VERT_TERRA : VERT_PIANO, fragmentShader: COMUNE + (chiusa ? 'varying vec3 vM; varying float vBordo; varying float vOcchio;' : piano ? 'varying vec3 vM; varying float vOcchio; varying float vFronte;' : f === 'aura' ? 'varying vec3 vM;' : A_TERRA.has(f) ? 'varying float vA;' : '') + corpo + (A_TERRA.has(f) ? 'a*=vA;' : '') + (APERTE[f] ? LIBERA(APERTE[f]!) : '') + (f === 'lastra' ? FINE.replace('veste(c,a,', 'veste(c,a*.62,') : FINE).replace('OCCHIO', occhio),
      uniforms: { colore: { value: new THREE.Color() }, colore2: { value: new THREE.Color() }, p: { value: 0 }, tempo: this.tempo, seme: { value: 0 }, eroe: { value: LONTANO }, giro: { value: 0 }, sec: { value: 1 }, largo: { value: 5 }, fiore: { value: new THREE.Vector4(9, 0, 0, 4) }, ...uniformiVeste(), ...(f === 'testa' ? { disegno: { value: LEONE ??= disegnaLeone() } } : {}) },
      ...FUSIONE, side: THREE.DoubleSide, ...(f === 'testa' ? { depthWrite: true } : {}),
    });
    const mia = A_TERRA.has(f) ? geo.clone() : geo; if (mia !== geo) mia.setAttribute('asciutto', new THREE.BufferAttribute(new Float32Array(mia.attributes.position.count).fill(1), 1)); const mesh = new THREE.Mesh(mia, mat); mesh.visible = false; mesh.frustumCulled = false; mesh.renderOrder = 10; this.scena.add(mesh);
    return { mesh, forma: f, da: 0, durata: 1, segui: null, giraAl: 0, raggioDa: 1, raggioA: 1, alto: 1, vola: new THREE.Vector3() };
  }
  /** per la preparazione iniziale: rende tutto visibile un attimo */
  mostraTutto(si: boolean) { for (const r of this.riserva.values()) for (const p of r) p.mesh.visible = si; }
  nasce(f: Forma, o: OpzForma) {
    const r = this.riserva.get(f)!; let p = r.pop(); if (!p) { const i = this.attivi.findIndex((q) => q.forma === f); if (i < 0) return; p = this.attivi.splice(i, 1)[0]; }
    const u = p.mesh.material.uniforms; const spenta = Math.max(o.colore.r, o.colore.g, o.colore.b) < 0.08, grado = spenta ? 0 : this.grado; /* terra bruciata: il grado non la accende */ tingi(grado, o.colore, o.colore2, u.colore.value, u.colore2.value, spenta ? 0 : f === 'testa' || f === 'aura' ? [1, 1, 1.1, 0.35, 0.3][this.grado] : 1); if (this.grado === 1 && (f === 'testa' || f === 'aura')) (u.colore2.value as THREE.Color).multiplyScalar(0.55); if (this.grado === 2 && f === 'testa') (u.colore2.value as THREE.Color).setRGB(0.05, 0.2, 0.72); vestiUniformi(u, grado); u.eroe.value = this.chi ?? LONTANO; u.seme.value = o.seme ?? Math.random() * 10; u.giro.value = o.giro ?? 0; u.sec.value = o.durata; if (o.fiore) u.fiore.value.fromArray(o.fiore); u.p.value = 0;
    p.da = this.tempo.value + (o.ritardo ?? 0); p.durata = o.durata; p.segui = o.segui ?? null; p.giraAl = o.giraAl ?? 0; p.raggioDa = o.raggio ?? 1; p.raggioA = o.raggioFinale ?? p.raggioDa; p.alto = o.alto ?? p.raggioDa;
    p.mesh.position.set(o.x, o.y, o.z); p.mesh.rotation.set(o.inclina ?? 0, o.dir ?? 0, o.rolla ?? 0, 'YXZ'); if (o.verso) p.mesh.quaternion.copy(o.verso); if (o.vola) p.vola.copy(o.vola); else p.vola.set(0, 0, 0); p.mesh.visible = false;
    if (A_TERRA.has(f)) this.adagia(p, o);
    this.attivi.push(p);
  }
  /** il segno segue il terreno, vertice per vertice */
  private adagia(p: Pezzo, o: OpzForma) {
    const a = p.mesh.geometry.attributes.position as THREE.BufferAttribute, uv = p.mesh.geometry.attributes.uv, c = Math.cos(o.dir ?? 0), s = Math.sin(o.dir ?? 0), R = p.raggioA;
    const su = p.mesh.geometry.attributes.asciutto as THREE.BufferAttribute; p.mesh.material.uniforms.largo.value = R;
    const cono = p.forma === 'crepa' || p.forma === 'radice';
    for (let i = 0; i < a.count; i++) { const lx = -(uv.getX(i) * 2 - 1) * (cono ? R * 0.8 : R), lz = cono ? uv.getY(i) * R : (uv.getY(i) * 2 - 1) * R; const wx = o.x + lx * c + lz * s, wz = o.z - lx * s + lz * c; a.setXYZ(i, lx, this.altezza(wx, wz) + 0.05 - o.y, lz); su.setX(i, this.riva(wx, wz)); }
    a.needsUpdate = su.needsUpdate = true; p.raggioDa = p.raggioA = p.alto = 1;
  }
  aggiorna(t: number) {
    const dt = Math.min(0.05, Math.max(0, t - this.tempo.value)); this.tempo.value = t;
    for (let i = this.attivi.length - 1; i >= 0; i--) {
      const p = this.attivi[i], e = (t - p.da) / p.durata;
      if (e >= 1) { p.mesh.visible = false; this.riserva.get(p.forma)!.push(p); this.attivi.splice(i, 1); continue; }
      p.mesh.visible = e >= 0; if (e < 0) continue;
      p.mesh.material.uniforms.p.value = e; const r = p.raggioDa + (p.raggioA - p.raggioDa) * (1 - (1 - e) * (1 - e)); p.mesh.scale.set(r, p.alto, r);
      if (p.forma === 'leone' || p.forma === 'ruggito' || p.forma === 'globo' || p.forma === 'testa' || p.forma === 'lastra' || p.forma === 'artigli') p.mesh.scale.setScalar(r);
      if (p.segui) { const q = p.segui(); p.mesh.position.set(q.x, p.mesh.position.y + (q.y - p.mesh.position.y) * 0.5, q.z); }
      if (p.giraAl) p.mesh.rotation.y += p.giraAl * dt; p.mesh.position.addScaledVector(p.vola, dt * (1 - e));
    }
  }
}
