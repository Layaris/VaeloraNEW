// Fuoco, fumo e spine delle magie (docs/39, 27/12/2026: Daniele ha bocciato le forme piatte). Lo scoppio e il fuoco che sale sono due simulazioni vere di un fluido,
// fatte da art/sorgenti/effetti/fluido.py: 32 quadri in una tavola, rosso = calore, verde = fumo. Qui diventano colore: fumo scuro, tinta della Via, cuore quasi bianco.
import * as THREE from 'three';

/** scoppio di fuoco e fumo: grandezza = raggio, peso = quanto è scuro il fumo (0-1), freno = 1 steso a terra, 2 dietro il corpo; giro = inclinazione; la velocità lo sposta e rallenta */ export const BOATO = 22;
/** fuoco che sale da terra: grandezza = altezza, peso = fumo, freno = da che quadro parte (0-1), giro = largo/alto (negativo = specchiato) */ export const PENNACCHIO = 23;
/** ago lungo: velocità = verso, grandezza = mezza larghezza, giro = lunghezza, peso = 1 corre verso il punto invece di uscirne, freno = 1 nero con l'orlo acceso */ export const AGO = 24;
/** palla: peso = 0 stella bianca con la nube, 1 vetro nero in un fumo di aghi; freno = quanto cresce (1 = nasce grande) */ export const PALLA = 25;
/** guscio di luce strappata attorno al corpo: grandezza = raggio, peso = quanto è fitto, freno = 1 scuro */ export const VELAME = 26;
/** tenda di luce dal suolo: grandezza = mezza larghezza, giro = altezza */ export const TENDA = 27;

/** la tavola del fluido, una sola per tutto il gioco. Finché non arriva è nera: gli effetti partono lo stesso */
export const FLUIDO = { value: new THREE.DataTexture(new Uint8Array(4), 1, 1) as THREE.Texture }; FLUIDO.value.needsUpdate = true; let chiesta = false;
export function caricaFluido() {
  if (chiesta || typeof document === 'undefined' || typeof window === 'undefined') return; chiesta = true;
  new THREE.TextureLoader().load('/texture/effetti/fluido.webp', (t) => { t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; FLUIDO.value = t; }, undefined, () => { chiesta = false; });
}

/** nel vertice, dentro il ramo delle sagome */
export const MAGIA_VERT = `
 if(TY>21.5){
  vSuolo=1.; float T=eta*aVel.w, u=q.y*.5+.5, L=aDati.w; vCol=vec4(aCol.rgb,1.); vec3 occhio=normalize(cameraPosition-PO), alto=vec3(0.,1.,0.), destra=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0])); vSeme=fract(PO.x*3.7+PO.z*5.3+aPos.w*7.1)*20.;
  if(TY<22.5){ vec3 r=PO+aVel.xyz*(1.-exp(-T*3.))/3.; float dove=floor(aDati.z+.001); vMis=vec3(aDati.y,dove,0.); vSuolo=dove>.5&&dove<1.5?1.:(fract(aDati.z+.001)*10.+r.y-PO.y+(q.x*sin(L)+q.y*cos(L))*g)/(.18+g*.42); float c=cos(L), n=sin(L); vec2 e=vec2(q.x*c-q.y*n,q.x*n+q.y*c)*g;
   if(dove>.5&&dove<1.5){ gl_Position=projectionMatrix*viewMatrix*vec4(r+vec3(e.x,.06,e.y),1.); return; } vec4 m2=viewMatrix*vec4(r,1.); if(dove>1.5) m2.xyz*=1.+.8/max(-m2.z,1.); else m2.xyz*=1.-min(.35,g*.25)/max(-m2.z,1.); m2.xy+=e; gl_Position=projectionMatrix*m2; return; }
  if(TY<23.5){ vMis=vec3(aDati.y,aDati.z,0.); vec3 r=PO+aVel.xyz*T+destra*q.x*g*.5*L+alto*(u-.10)*g; gl_Position=projectionMatrix*viewMatrix*vec4(r,1.); return; }
  if(TY<24.5){ vec3 d=normalize(aVel.xyz); float dentro=aDati.y, esce=1.-exp(-T*(dentro>.5?9.:20.)), via=smoothstep(.25,1.,eta); float da=dentro>.5?L*1.7*(1.-esce)+.1*L:L*(.05+.55*via*via), lung=L*(dentro>.5?1.-.55*esce:esce*(1.-.55*via)); vec3 r=PO+d*(da+lung*u), lato=cross(d,normalize(cameraPosition-r)); lato/=max(length(lato),.2); vMis=vec3(aDati.z,lung/g,0.); gl_Position=projectionMatrix*viewMatrix*vec4(r+lato*q.x*g,1.); return; }
  if(TY<25.5){ vMis=vec3(aDati.y,0.,0.); vec4 m2=viewMatrix*vec4(PO+aVel.xyz*T,1.); float nasce=mix(smoothstep(0.,1.,min(1.,T*9.)),1.,aDati.z*step(aDati.y,.5)); m2.xy+=q*g*(.25+.75*nasce); gl_Position=projectionMatrix*m2; return; }
  if(TY<26.5){ vMis=vec3(aDati.y,aDati.z,0.); vec4 m2=viewMatrix*vec4(PO+aVel.xyz*T,1.); vSuolo=(1.+q.y*1.12*g)/.35; m2.z+=.3; m2.xy+=q*vec2(.86,1.12)*g*(.55+.45*(1.-exp(-T*10.))); gl_Position=projectionMatrix*m2; return; }
  { float sale=1.-exp(-T*13.), stringe=1.-.55*smoothstep(.40,1.,eta); vMis=vec3(aDati.w/g,0.,0.); vec3 r=PO+aVel.xyz*T+alto*u*L*sale+destra*q.x*g*stringe; gl_Position=projectionMatrix*viewMatrix*vec4(r,1.); return; }
 }`;

/** nel frammento: prima di tutte le altre sagome */
export const MAGIA_FRAG_FUNZIONI = `uniform sampler2D fluido;
vec2 quadro(float k,float riga,vec2 p){ float f=clamp(k,0.,14.99), i=floor(f), m=f-i; p=clamp(p,.004,.996); vec2 a=vec2(mod(i,8.),floor(i/8.)+riga), b=vec2(mod(i+1.,8.),floor((i+1.)/8.)+riga); p.y=1.-p.y; return mix(texture2D(fluido,(a+p)/vec2(8.,4.)).rg,texture2D(fluido,(b+p)/vec2(8.,4.)).rg,m); }
float filacce(vec2 p){ float a=0., f=.55; for(int i=0;i<3;i++){ a+=f*(1.-abs(2.*n(p)-1.)); p=p*2.03+vec2(3.7,1.9); f*=.5; } return a; }
/** dal calore al colore: fumo, tinta, cuore. Il rosso si scalda verso l'oro, il freddo verso il bianco */
vec3 brucia(vec3 c,float t,float ombra){ float k=max(c.r,max(c.g,c.b))+.001, caldo=smoothstep(.35,.8,(c.r-c.b)/k); vec3 f=mix(c*.42+vec3(.10)*k,c*.05+vec3(.004,.003,.008),ombra), vivo=mix(vec3(k)*.62+c*.55,vec3(1.15,.62,.14)*k,caldo), cuore=mix(vec3(1.18)*max(k,.8)+c*.15,vec3(1.35,1.02,.50)*min(1.,k*1.1),caldo);
 return mix(mix(mix(f,c*1.05,smoothstep(.06,.34,t)),vivo,smoothstep(mix(.46,.36,caldo),mix(.80,.66,caldo),t)),cuore,smoothstep(mix(.76,.62,caldo),mix(1.04,.95,caldo),t)); }`;
export const MAGIA_FRAG = `
 if(vTipo>21.5){ float ombra=vMis.x;
  if(vTipo<22.5){ /* scoppio */ vec2 p=UV+(vec2(n(UV*9.+vSeme),n(UV*9.+vSeme+7.))-.5)*.018; float terra=step(.5,vMis.y)*step(vMis.y,1.5); /* la nuvola si mangia dai bordi: la simulazione riempie un quadrato, e il quadrato si vedeva */ vec2 v=quadro(1.+pow(vEta,.72)*14.,0.,p); float fuori=length(UV-.5)*2.+(n(UV*3.3+vSeme*2.1)-.5)*.62+(n(UV*8.+vSeme)-.5)*.22; v-=smoothstep(.52,1.,fuori)*(.45+.55*vEta); v=max(v,0.); float t=v.r*(1.06-.72*vEta)*mix(1.,.62,terra)*(1.-smoothstep(.9,1.,ombra)), d=v.g; d*=.80+.35*n(UV*22.+vSeme); a=clamp(max(smoothstep(.03,.30,t),smoothstep(.04,.42,d)*mix(.55,.88,ombra)),0.,1.)*(1.-smoothstep(mix(.50,.18,terra)-.18*step(.95,ombra),1.,vEta))*mix(1.,.62,terra)*smoothstep(0.,1.,vSuolo); c=brucia(c,t+.10*(v.g-.5)*step(.2,t),ombra)*(.78+.40*smoothstep(.25,.8,v.g+.25*(UV.y-.5))); c+=vCol.rgb/max(vCol.b,max(vCol.r,.001))*.24*step(.95,ombra)*(.10+.90*pow(clamp(1.-abs(v.g-.38)*2.2,0.,1.),2.)*n(UV*7.+vSeme)); /* il fumo nero non è un ritaglio: l'orlo prende la tinta della magia */ }
  else if(vTipo<23.5){ /* fuoco che sale */ vec2 p=vec2(vSeme>10.?UV.x:1.-UV.x,UV.y); p.x+=(n(vec2(UV.y*4.-vT*5.,vSeme))-.5)*.16*UV.y+(n(vec2(UV.x*9.+vSeme,UV.y*8.-vT*7.))-.5)*.05; vec2 v=quadro(min(15.,vMis.y*8.+vEta*(15.-vMis.y*8.)),2.,p); v=max(v-smoothstep(.55,1.,max(abs(q.x),q.y*.9)+(n(vec2(UV.x*4.+vSeme,UV.y*4.-vT*2.))-.5)*.5)*.8,0.); float muore=smoothstep(.45,1.,vEta), t=v.r*(1.05-.62*UV.y)-muore*(.35+.5*n(vec2(UV.x*7.+vSeme,UV.y*7.-vT*5.)))-.16*n(vec2(UV.x*14.+vSeme,UV.y*9.-vT*9.)); a=clamp(max(smoothstep(.03,.26,t),v.g*mix(.35,.85,ombra)),0.,1.)*(1.-smoothstep(.72,1.,vEta))*smoothstep(0.,.05,vT)*smoothstep(.09,.30,UV.y); c=brucia(c,t,ombra); }
  else if(vTipo<24.5){ /* ago */ float u=UV.y, w=pow(u,.30)*pow(1.-u,.85)*1.55+.001, x=abs(q.x)/w, px=fwidth(q.x)/w, vivo=smoothstep(0.,.04,vT)*(1.-smoothstep(.55,1.,vEta)); float corpo=smoothstep(1.+px*.5,max(0.,.55-px),x), nucleo=smoothstep(.55,.0,x)*(1.-.75*u); float k=max(c.r,max(c.g,c.b))+.001;
   vec3 luce=mix(c,c*.3+vec3(.85)*max(k,.85),clamp(nucleo*1.35,0.,1.)), nero=mix(vec3(.004,.003,.010),c*.95,smoothstep(.40,.95,x)*(.35+.65*(1.-u))); a=corpo*vivo*mix(1.-.55*u,1.,vMis.x); c=mix(luce,nero,vMis.x); }
  else if(vTipo<25.5){ /* palla */ float r=length(q), an=atan(q.y,q.x), spegne=1.-smoothstep(.62,1.,vEta), nube=n(q*3.4+vec2(vSeme,-vT*1.8))*.6+n(q*7.5+vec2(-vT*2.6,vSeme))*.4; float sc=floor(vT*14.), kk=(an/6.2832+.5)*46., id=floor(kk), pelo=smoothstep(.34,.05,abs(fract(kk)-.5))*step(r,.50+.50*pow(h(vec2(id,sc+floor(vSeme))),1.5));
   float cuore=smoothstep(.40,.10,r), alone=smoothstep(1.,.12,r+(nube-.45)*.75); float k=max(c.r,max(c.g,c.b))+.001; vec3 luce=mix(mix(c*.9,c*.45+vec3(.65)*k,smoothstep(.25,.75,alone*(.6+.8*nube))),vec3(1.30)*max(k,.85),clamp(cuore*1.3+pelo*.5*smoothstep(.7,.2,r),0.,1.)); float aL=clamp(max(alone*alone*.95,max(cuore,pelo*.7*(1.-r))),0.,1.);
   float vetro=smoothstep(.335,.315,r), rif=smoothstep(.13,.02,length((q-vec2(-.09,.13))*vec2(1.,1.5))), crepe=smoothstep(.80,.93,filacce(q*5.+vSeme)); vec3 buio=vec3(.006,.004,.012), palla=mix(vec3(.02,.018,.03)+c*.10*smoothstep(.10,.33,r),vec3(.55,.55,.62),rif*.6)+c*.8*crepe*(1.-rif)+c*.9*smoothstep(.27,.33,r); vec3 nero=mix(mix(buio,c*.55,smoothstep(.30,.62,r)*nube*.8),palla,vetro); float aN=clamp(max(vetro*.97,max(smoothstep(.95,.30,r+(nube-.5)*.55)*.95,pelo*smoothstep(1.,.35,r))),0.,1.);
   a=mix(aL,aN,ombra)*spegne; c=mix(luce,nero,ombra); }
  else if(vTipo<26.5){ /* guscio strappato: fili che salgono e si spezzano, più fitti sull'orlo; il bordo non è mai un cerchio pulito */ float an=atan(q.x,q.y), k=max(c.r,max(c.g,c.b))+.001; vec2 giro=vec2(cos(an),sin(an)); float mosso=n(giro*2.3+vec2(vSeme,-vT*1.3))*.6+n(giro*6.+vec2(-vT*2.,vSeme))*.4, r=length(q)*(1.+(mosso-.45)*.42), palla=sqrt(max(0.,1.-min(1.,r*r))), orlo=smoothstep(.40,.86,r)*smoothstep(1.02,.84,r);
   vec2 p=q/(.55+palla)*2.1+vec2(vSeme,-vT*1.5); float f=filacce(p+vec2(n(p*1.7+vT),n(p*1.7-vT))*.8), strappo=smoothstep(.70,.93,f+orlo*.17*vMis.x-smoothstep(.40,1.,vEta)*.40); float vivo=smoothstep(0.,.07,vT)*(1.-smoothstep(.50,1.,vEta)); a=clamp(strappo*(.16+orlo*1.05)+orlo*.16*mosso*vMis.x,0.,1.)*vivo*smoothstep(0.,1.,vSuolo); c=mix(mix(c,c*.4+vec3(.85)*max(k,.8),smoothstep(.84,1.02,f)*orlo),mix(vec3(.006,.004,.012),c*.9,smoothstep(.84,1.,f)),vMis.y); }
  else { /* tenda di luce: righe verticali che corrono in su, piena in basso, si sfila in alto e ai lati */ float u=UV.y, x=abs(q.x), a1=n(vec2(q.x*5.+vSeme,u*1.1-vT*4.5)), a2=n(vec2(q.x*9.+vSeme*2.,u*.9-vT*6.)), lati=smoothstep(1.,.25,x+(a1-.5)*.35), cima=1.-smoothstep(.18,1.,u+(a2-.5)*.6), k=max(c.r,max(c.g,c.b))+.001; float forza=lati*cima*(.30+.45*a1+.55*a2*a2), base=smoothstep(.42,.0,u)*smoothstep(.95,.1,x); a=clamp(forza*1.05+base*.75,0.,1.)*smoothstep(0.,.05,vT)*(1.-smoothstep(.42,1.,vEta))*smoothstep(0.,.03,u); c=brucia(c,.26+.50*base+.34*forza*lati*smoothstep(.75,.1,x),0.); }
 }
 else`;
