// Fuoco, fumo e spine delle magie (docs/39, 27/12/2026: Daniele ha bocciato le forme piatte). Lo scoppio e il fuoco che sale sono due simulazioni vere di un fluido,
// fatte da art/sorgenti/effetti/fluido.py: 32 quadri in una tavola, rosso = calore, verde = fumo. Qui diventano colore: fumo scuro, tinta della Via, cuore quasi bianco.
import * as THREE from 'three';

/** scoppio di fuoco e fumo: grandezza = raggio, peso = quanto è scuro il fumo (0-1; 2 = polvere e terra, senza fuoco), freno = 1 steso a terra, 2 dietro il corpo; giro = inclinazione; la velocità lo sposta e rallenta */ export const BOATO = 22;
/** fuoco che sale da terra: grandezza = altezza, peso = fumo, freno = da che quadro parte (0-1), giro = largo/alto (negativo = specchiato) */ export const PENNACCHIO = 23;
/** ago lungo: velocità = verso, grandezza = mezza larghezza, giro = lunghezza, peso = 1 corre verso il punto invece di uscirne, freno = 1 nero con l'orlo acceso */ export const AGO = 24;
/** palla: peso = 0 stella bianca con la nube, 1 vetro nero in un fumo di aghi; freno = quanto cresce (1 = nasce grande) */ export const PALLA = 25;
/** guscio di luce strappata attorno al corpo: grandezza = raggio, peso = quanto è fitto, freno = 1 scuro */ export const VELAME = 26;
/** striscia di fuoco stesa lungo una strada, ferma: il punto è la testa, velocità = verso, giro = lunghezza in metri, grandezza = mezza larghezza, freno = metri già fatti (il fuoco continua da un pezzo al successivo), peso = 1 si assottiglia ai due capi */ export const NASTRO = 27;

/** la tavola del fluido, una sola per tutto il gioco. Finché non arriva è nera: gli effetti partono lo stesso */
export const FLUIDO = { value: new THREE.DataTexture(new Uint8Array(4), 1, 1) as THREE.Texture }; FLUIDO.value.needsUpdate = true; let chiesta = false;
export function caricaFluido() {
  if (chiesta || typeof document === 'undefined' || typeof window === 'undefined') return; chiesta = true;
  new THREE.TextureLoader().load('/texture/effetti/fuoco.webp', (t) => { t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; FLUIDO.value = t; }, undefined, () => { chiesta = false; });
}

/** nel vertice, dentro il ramo delle sagome */
export const MAGIA_VERT = `
 if(TY>21.5){
  vSuolo=1.; float T=eta*aVel.w, u=q.y*.5+.5, L=aDati.w; vCol=vec4(aCol.rgb,1.); vec3 occhio=normalize(cameraPosition-PO), alto=vec3(0.,1.,0.), destra=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0])); vSeme=fract(PO.x*3.7+PO.z*5.3+aPos.w*7.1)*20.;
  if(TY<22.5){ vec3 r=PO+aVel.xyz*(1.-exp(-T*3.))/3.; float dove=floor(aDati.z+.001); vMis=vec3(aDati.y,dove,L); vSuolo=dove>.5&&dove<1.5?1.:(fract(aDati.z+.001)*10.+r.y-PO.y+(q.x*sin(L)+q.y*cos(L))*g)/(.18+g*.42); float c=cos(L), n=sin(L); vec2 e=vec2(q.x*c-q.y*n,q.x*n+q.y*c)*g;
   if(dove>.5&&dove<1.5){ gl_Position=projectionMatrix*viewMatrix*vec4(r+vec3(e.x,.06,e.y),1.); return; } vec4 m2=viewMatrix*vec4(r,1.); if(dove>1.5||aDati.y>1.5) m2.xyz*=1.+.8/max(-m2.z,1.); /* la polvere sta sempre un passo dietro: non copre mai chi la solleva */ else m2.xyz*=1.-min(.35,g*.25)/max(-m2.z,1.); m2.xy+=e; gl_Position=projectionMatrix*m2; return; }
  if(TY<23.5){ vMis=vec3(aDati.y,aDati.z,abs(L)); vec3 r=PO+aVel.xyz*T+destra*q.x*g*.5*L+alto*(u-.10)*g; gl_Position=projectionMatrix*viewMatrix*vec4(r,1.); return; }
  if(TY<24.5){ vec3 d=normalize(aVel.xyz); float dentro=aDati.y, esce=1.-exp(-T*(dentro>.5?9.:20.)), via=smoothstep(.25,1.,eta); float da=dentro>.5?L*1.7*(1.-esce)+.1*L:L*(.05+.55*via*via), lung=L*(dentro>.5?1.-.55*esce:esce*(1.-.55*via)); vec3 r=PO+d*(da+lung*u), lato=cross(d,normalize(cameraPosition-r)); lato/=max(length(lato),.2); vMis=vec3(aDati.z,lung/g,0.); gl_Position=projectionMatrix*viewMatrix*vec4(r+lato*q.x*g,1.); return; }
  if(TY<25.5){ vMis=vec3(aDati.y,0.,0.); vec4 m2=viewMatrix*vec4(PO+aVel.xyz*T,1.); float nasce=mix(smoothstep(0.,1.,min(1.,T*9.)),1.,aDati.z*step(aDati.y,.5)); m2.xy+=q*g*(.25+.75*nasce); if(aDati.y>.5) vSuolo=(L+aVel.y*T+q.y*g*(.25+.75*nasce))/(.12+.3*g); /* sfuma prima di toccare terra */ gl_Position=projectionMatrix*m2; return; }
  if(TY>26.5){ vec3 d=normalize(aVel.xyz); float lib=aDati.y, m=lib>.5?0.:min(.22,L*.35); /* i pezzi si sormontano, così non si vede la giunta */ vec3 r=PO+d*mix(-L-m,m,u)+alto*T*(.35+T*.9), lato=cross(d,occhio); lato/=max(length(lato),.35); vMis=vec3(aDati.z+(L+2.*m)*u-m,lib,m/(L+2.*m)); gl_Position=projectionMatrix*viewMatrix*vec4(r+lato*q.x*g*(1.+.5*eta),1.); return; }
  { vMis=vec3(aDati.y,aDati.z,0.); vec4 m2=viewMatrix*vec4(PO+aVel.xyz*T,1.); vSuolo=(1.+q.y*1.12*g)/.35; m2.z+=.3; m2.xy+=q*vec2(.86,1.12)*g*(.55+.45*(1.-exp(-T*10.))); gl_Position=projectionMatrix*m2; return; }
 }`;

/** nel frammento: prima di tutte le altre sagome */
export const MAGIA_FRAG_FUNZIONI = `uniform sampler2D fluido;
/** un quadro della tavola, sfumato nel seguente: x calore, y quanto copre, z luce del sole. riga 0 = scoppio, 2 = fiamma, che ricomincia senza salto */
vec3 quadro(float k,float riga,vec2 p){ float gira=step(1.,riga), f=mix(clamp(k,0.,14.99),mod(k,16.),gira), i=floor(f), m=f-i, j=mod(i+1.,16.); p=clamp(p,.004,.996); p.y=1.-p.y; vec2 a=vec2(mod(i,8.),floor(i/8.)+riga), b=vec2(mod(j,8.),floor(j/8.)+riga); vec3 v=mix(texture2D(fluido,(a+p)/vec2(8.,4.)).rgb,texture2D(fluido,(b+p)/vec2(8.,4.)).rgb,m); v.x=-log(max(1.-v.x,.012)); return v; }
/** la luce di quello che brucia. Il fuoco ha i colori del ferro rovente: rosso scuro, arancio, giallo, quasi bianco. Le magie fredde seguono la stessa scala nella loro tinta, mai un colore pieno e piatto */
vec3 rovente(vec3 c,float t){ float k=max(c.r,max(c.g,c.b))+.001, caldo=smoothstep(.35,.8,(c.r-c.b)/k); vec3 f=mix(vec3(.10,.012,.002),vec3(.62,.115,.014),smoothstep(.10,.34,t)); f=mix(f,vec3(1.35,.40,.05),smoothstep(.30,.62,t)); f=mix(f,vec3(2.2,1.05,.24),smoothstep(.58,1.05,t)); f=mix(f,vec3(2.7,2.0,.95),smoothstep(1.,2.,t)); f*=smoothstep(0.,.12,t);
 vec3 h=c/k, q=mix(h*h*.16,h*.75,smoothstep(.08,.45,t)); q=mix(q,mix(h,vec3(1.),.45)*1.5,smoothstep(.45,1.05,t)); q=mix(q,vec3(2.1)+h*.4,smoothstep(1.,2.,t)); q*=smoothstep(0.,.12,t); return mix(q,f,caldo); }
float filacce(vec2 p){ float a=0., f=.55; for(int i=0;i<3;i++){ a+=f*(1.-abs(2.*n(p)-1.)); p=p*2.03+vec2(3.7,1.9); f*=.5; } return a; }`;
export const MAGIA_FRAG = `
 if(vTipo>21.5){ float ombra=min(vMis.x,1.), polvere=step(1.5,vMis.x);
  if(vTipo<22.5){ /* scoppio: prima solo fuoco, poi il fumo lo chiude e resta la luce nelle pieghe */ vec2 p=UV; if(vSeme>10.) p.x=1.-p.x; float terra=step(.5,vMis.y)*step(vMis.y,1.5), kk=max(c.r,max(c.g,c.b))+.001, vivo=smoothstep(.06,.30,kk)*(1.-polvere), k=mix(4.+11.*pow(vEta,.62),1.6+13.4*pow(vEta,.80),vivo); vec3 v=quadro(k,0.,p); float t=mix(pow(min(v.x,2.2)*.4545,1.75)*.98,min(v.x,2.2)*.50,smoothstep(.05,.35,vEta))*vivo*(1.-.35*vEta); /* appena scoppia si devono vedere le pieghe del fuoco, non un pallone chiaro */ /* fumo nero e polvere non hanno fuoco dentro: cominciano già aperti */
   vec3 pelle=mix(mix(vec3(.105,.092,.084),c/kk*.12,.30),vec3(.046,.039,.034),step(.95,ombra)*.65); pelle=mix(pelle,c*1.15,polvere); vec3 fumo=pelle*(.16+1.75*v.z)*aria, luce=rovente(c,t);
   float A=v.y*mix(mix(.52,.90,ombra),.62*(1.-.4*vEta),polvere), F=smoothstep(.02,.55,t); a=max(A,F*.9); c=(fumo*A+luce)/max(a,.05); a*=(1.-smoothstep(mix(.50,.30,polvere),1.,vEta))*mix(1.,.62,terra)*smoothstep(0.,1.,vSuolo); }
  else if(vTipo<23.5){ /* fiamma che sale, la stessa simulazione: nasce bassa, si alza, si consuma dall'alto */
   float nasce=smoothstep(0.,.22,vT), via=smoothstep(.45,1.,vEta), largo=clamp(vMis.z,.7,2.); vec2 p=vec2(.5+q.x*largo*.30*mix(1.,1.25,via)*(vSeme>10.?-1.:1.),.055+UV.y*.90/mix(.45,1.,nasce)); vec3 v=quadro(vSeme*.8+vT*22.,2.,p); float dentro=step(p.y,.985)*step(0.,p.x)*step(p.x,1.);
   float piede=smoothstep(.0,.30,UV.y-.20*n(vec2(q.x*3.2+vSeme,vT*2.2))*(.35+abs(q.x))-.42*q.x*q.x); /* il piede si perde fra l'erba: mai una riga dritta */ float t=max(0.,min(v.x,1.8)*.60*(.45+.55*piede)-via*(.12+.55*UV.y)), F=smoothstep(.03,.50,t), A=pow(F,.62)*.95; /* la fiamma copre quello che ha dietro: sul cielo azzurro diventava rosa */ a=A*dentro*piede*(1.-smoothstep(.80,1.,vEta))*smoothstep(0.,.06,vT); c=rovente(c,t)/max(A,.10); }
  else if(vTipo<24.5){ /* ago */ float u=UV.y, w=pow(u,.30)*pow(1.-u,.85)*1.55+.001, x=abs(q.x)/w, px=fwidth(q.x)/w, vivo=smoothstep(0.,.04,vT)*(1.-smoothstep(.55,1.,vEta)); float corpo=smoothstep(1.+px*.5,max(0.,.55-px),x), nucleo=smoothstep(.55,.0,x)*(1.-.75*u); float k=max(c.r,max(c.g,c.b))+.001;
   vec3 luce=mix(c,c*.3+vec3(.85)*max(k,.85),clamp(nucleo*1.35,0.,1.)), nero=mix(vec3(.004,.003,.010),c*.95,smoothstep(.40,.95,x)*(.35+.65*(1.-u))); a=corpo*vivo*mix(1.-.55*u,1.,vMis.x); c=mix(rovente(c,(1.15-u)*(.5+nucleo)*(1.-.5*vEta)+.12),nero,vMis.x); a*=mix(.85,1.,vMis.x); }
  else if(vTipo<25.5){ /* palla */ float r=length(q), an=atan(q.y,q.x), spegne=1.-smoothstep(.62,1.,vEta), nube=n(q*3.4+vec2(vSeme,-vT*1.8))*.6+n(q*7.5+vec2(-vT*2.6,vSeme))*.4; float sc=floor(vT*14.), kk=(an/6.2832+.5)*46., id=floor(kk), pelo=smoothstep(.34,.05,abs(fract(kk)-.5))*step(r,.50+.50*pow(h(vec2(id,sc+floor(vSeme))),1.5));
   float cuore=smoothstep(.40,.10,r), alone=smoothstep(1.,.12,r+(nube-.45)*.75); float k=max(c.r,max(c.g,c.b))+.001; vec3 luce=mix(mix(c*.9,c*.45+vec3(.65)*k,smoothstep(.25,.75,alone*(.6+.8*nube))),vec3(1.30)*max(k,.85),clamp(cuore*1.3,0.,1.)); float aL=clamp(max(alone*alone*.95,cuore),0.,1.);
   /* un buco nel mondo, non una bolla di vetro: niente riflesso, l'orlo brucia e si strappa, dentro gira un vortice */ vec2 dirz=vec2(cos(an),sin(an)); float orl=n(dirz*2.2+vec2(vSeme,-vT*2.1))*.6+n(dirz*5.5+vec2(vT*2.9,vSeme))*.4, rr=r*(1.+(orl-.5)*.46), vetro=smoothstep(.345,.300,rr); float av=an+4.2*(.36-r)*6.-vT*7.; vec2 vv=vec2(cos(av),sin(av))*r; float vort=smoothstep(.62,.93,filacce(vv*6.+vSeme)); vec3 palla=vec3(.006,.004,.012)+c*.75*vort*smoothstep(.04,.30,r)+c*1.1*smoothstep(.20,.33,rr)*(.35+.9*orl)+vec3(.9)*smoothstep(.285,.325,rr)*smoothstep(.52,.72,orl), buio=vec3(.006,.004,.012); vec3 nero=mix(mix(buio,c*.55,smoothstep(.30,.62,r)*nube*.8),palla,vetro); float aN=clamp(max(vetro*.97,max(smoothstep(.95,.30,r+(nube-.5)*.55)*.95,pelo*smoothstep(1.,.35,r)))*smoothstep(1.,.78,r)*mix(smoothstep(0.,1.,vSuolo),1.,vetro*.8),0.,1.);
   a=mix(aL*.40*(1.-vEta),aN,ombra)*spegne; c=mix(rovente(c,aL*1.1*(1.-.6*vEta)),nero,ombra); }
  else if(vTipo>26.5){ /* striscia di fuoco: la strada della lama che brucia, un pezzo solo, con l'orlo a lingue */
   float s=vMis.x, x=abs(q.x), via=smoothstep(.25,1.,vEta), capi=mix(smoothstep(0.,.02+vMis.z*1.6,UV.y)*smoothstep(1.,.98-vMis.z*1.6,UV.y),1.,vMis.y), punte=mix(1.,pow(max(0.,sin(3.1416*pow(UV.y,.8))),.6),vMis.y), lato=step(0.,q.x)*7.;
   float orlo=(.34+.80*n(vec2(s*2.7+lato,vT*3.1+vSeme*vMis.y))*(.55+.75*n(vec2(s*7.+lato,vT*5.))))*punte*(1.-.45*via), h=x/max(orlo,.03);
   float f=filacce(vec2(s*2.3-vT*1.6,q.x*1.5+vT*.8)+(n(vec2(s*4.+vT*2.,q.x*3.))-.5)*.7), t=(1.02-h)*(.10+1.18*f)+.26*smoothstep(.30,0.,h)*pow(1.-vEta,3.)-via*(.25+.65*n(vec2(s*5.,q.x*4.-vT*4.)));
   a=smoothstep(.04,.42,t)*capi*(1.-smoothstep(.72,1.,vEta)); float caldo=smoothstep(.35,.8,(c.r-c.b)/(max(c.r,max(c.g,c.b))+.001)); a=pow(a,.8)*mix(.80,.93,caldo)*smoothstep(.06,.48,f+.35*(1.-vEta)); c=rovente(c,max(0.,t)*.68*(.40+.95*f)); }
  else { /* guscio strappato: fili che salgono e si spezzano, più fitti sull'orlo; il bordo non è mai un cerchio pulito */ float an=atan(q.x,q.y), k=max(c.r,max(c.g,c.b))+.001; vec2 giro=vec2(cos(an),sin(an)); float mosso=n(giro*2.3+vec2(vSeme,-vT*1.3))*.6+n(giro*6.+vec2(-vT*2.,vSeme))*.4, r=length(q)*(1.+(mosso-.45)*.42), palla=sqrt(max(0.,1.-min(1.,r*r))), orlo=smoothstep(.40,.86,r)*smoothstep(1.02,.84,r);
   vec2 p=q/(.55+palla)*2.1+vec2(vSeme,-vT*1.5); float f=filacce(p+vec2(n(p*1.7+vT),n(p*1.7-vT))*.8), strappo=smoothstep(.70,.93,f+orlo*.17*vMis.x-smoothstep(.40,1.,vEta)*.40); float vivo=smoothstep(0.,.07,vT)*(1.-smoothstep(.50,1.,vEta)); a=clamp(strappo*(.16+orlo*1.05)+orlo*.16*mosso*vMis.x,0.,1.)*vivo*smoothstep(0.,1.,vSuolo); c=mix(mix(c,c*.4+vec3(.85)*max(k,.8),smoothstep(.84,1.02,f)*orlo),mix(vec3(.006,.004,.012),c*.9,smoothstep(.84,1.,f)),vMis.y); }
 }
 else`;
