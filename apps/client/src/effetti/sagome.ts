// Le sagome grandi delle magie: colonna di luce, cometa, scoppio a raggi, petalo, sole di spine, vortice di lampi, anello sopra la testa.
// Sono tipi di particella come gli altri: stesso disegno a istanze, nessun costo in più quando sono spente.
// Regola di tutte (docs/39): cuore bianco per circa un terzo di secondo, poi resta il colore e si spegne in fretta. vT = secondi dalla nascita.

/** colonna di luce dal suolo: grandezza = mezza larghezza, giro = altezza in metri, peso = seme */ export const COLONNA = 15;
/** proiettile grande con la coda che ondeggia: grandezza = raggio della testa, giro = metri di coda, peso = secondi di volo (poi la coda lo raggiunge) */ export const COMETA = 16;
/** scoppio a raggi: grandezza = raggio, peso = quanti raggi (4 = una croce dritta), freno = 1 senza la palla al centro, 2 anche dietro il corpo */ export const SCOPPIO = 17;
/** petalo che si apre dal suolo: velocità = verso finale, grandezza = mezza larghezza, giro = lunghezza, peso = quanto si piega in fuori, freno = 1 di cristallo */ export const PETALO = 18;
/** sole scuro di spine, dietro il corpo: grandezza = raggio, peso = quante spine, freno = quanto sta dietro */ export const SPINE = 19;
/** vortice di lampi attorno al corpo, vuoto nel mezzo: grandezza = raggio, giro = verso (1 o -1) */ export const VORTICE = 20;
/** anello sdraiato: grandezza = raggio, peso = quanto si allarga (1 = niente), freno = spessore */ export const AUREOLA = 21;
/** sommato al tipo: segue chi ha il potenziamento (vedi Particelle.ancore). 100 = io, 200, 300... = i giocatori vicini */ export const LEGATO = 100; export const POSTI_AURA = 8;

/** nel vertice. Ci sono già: TY tipo, PO nascita (con l'ancora), eta, g grandezza, q angolo del quadrato, vT, vMis */
export const SAGOME_VERT = `
 if(TY>14.5){
  float T=eta*aVel.w, u=q.y*.5+.5; vCol=vec4(aCol.rgb,1.); vec3 occhio=normalize(cameraPosition-PO), alto=vec3(0.,1.,0.), destra=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));
  if(TY<15.5){ vSeme=aDati.y*7.+PO.x; float sale=1.-exp(-T*(11.)), stringe=1.-.72*smoothstep(.45,1.,eta); vec3 r=PO+aVel.xyz*T+alto*u*aDati.w*sale+destra*q.x*g*stringe; vMis=vec3(g,aDati.w,0.); gl_Position=projectionMatrix*viewMatrix*vec4(r,1.); return; }
  if(TY<16.5){ float volo=aDati.y, sv=length(aVel.xyz), fatta=sv*min(T,volo), resto=sv*max(0.,T-volo), L=max(min(aDati.w,fatta+g)-resto,.01); vec3 d=aVel.xyz/max(sv,.001), testa=PO+aVel.xyz*min(T,volo)+d*g; vec3 lato=cross(d,normalize(cameraPosition-testa)); lato/=max(length(lato),.2);
   /* vista da dietro la coda si accorcia, ma la testa resta tonda: le si dà sempre il suo spazio sullo schermo */ vec3 vista=normalize(cameraPosition-testa), piano=d-vista*dot(d,vista); float seno=max(length(piano),.02), P=(L+g)*seno+2.*g*(1.-seno);
   vMis=vec3(g,L+g,P); vSeme=aDati.w*7.; vec3 r=testa-(1.-u)*(d*(L+g)+piano/seno*2.*g*(1.-seno))+lato*q.x*g*1.7; gl_Position=projectionMatrix*viewMatrix*vec4(r,1.); return; }
  if(TY<17.5){ vec4 m2=viewMatrix*vec4(PO+aVel.xyz*T,1.); m2.xy+=q*g*(.30+.70*(1.-exp(-T*13.))); if(aDati.z>1.5) m2.xyz*=1.-.7/min(m2.z,-1.); else m2.z+=.25; vMis=vec3(aDati.y,aDati.z,0.); gl_Position=projectionMatrix*m2; return; }
  if(TY<18.5){ vec3 fuori=normalize(aVel.xyz); float apre=smoothstep(0.,.16,T), L=aDati.w*(.25+.75*smoothstep(0.,.13,T)); vec3 d=normalize(mix(normalize(alto*1.6+fuori*.4),fuori,apre)), piega=normalize(vec3(fuori.x,-.35,fuori.z));
   vec3 lato=cross(d,occhio); lato/=max(length(lato),.35); vec3 r=PO+d*u*L+piega*u*u*aDati.y*L*apre+lato*q.x*g*(.5+.5*apre); vMis=vec3(aDati.z,L,0.); vSeme=fuori.x*31.+fuori.z*17.; gl_Position=projectionMatrix*viewMatrix*vec4(r,1.); return; }
  if(TY<19.5){ vec4 m2=viewMatrix*vec4(PO+aVel.xyz*T,1.); m2.xyz*=1.+aDati.z/max(-m2.z,1.); m2.xy+=q*g*(.45+.55*(1.-exp(-T*9.))); vMis=vec3(aDati.y,aDati.w,0.); gl_Position=projectionMatrix*m2; return; }
  if(TY<20.5){ vec4 m2=viewMatrix*vec4(PO+aVel.xyz*T,1.); m2.xy+=q*g*(.45+.55*smoothstep(0.,.18,T)); vMis=vec3(aDati.w,q.y*g+1.1,0.); gl_Position=projectionMatrix*m2; return; }
  { float R=g*mix(1.,aDati.y,1.-exp(-T*7.)); vec3 su=normalize(alto+occhio*.42*step(.5,aDati.w)), x=normalize(cross(su,occhio)), z=cross(x,su); vMis=vec3(aDati.z,aDati.w,0.); vec3 r=PO+aVel.xyz*T+(x*q.x+z*q.y)*R; gl_Position=projectionMatrix*viewMatrix*vec4(r,1.); return; }
 }`;

/** nel frammento: q da -1 a 1, c il colore, a la trasparenza. h e n = rumore */
export const SAGOME_FRAG = `
 if(vTipo>14.5){
  float k=max(c.r,max(c.g,c.b))+.001, lampo=(1.-smoothstep(.20,.38,vT))*smoothstep(.26,.50,k) /* i colori scuri restano scuri */, u=UV.y; vec3 chiaro=c*.78+vec3(.34,.33,.30)*k*smoothstep(.10,.50,k), bianco=mix(chiaro,c*.70+vec3(.50)*k,lampo) /* il lampo resta nel colore della Via: più chiaro, mai bianco pieno */;
  if(vTipo<15.5){ /* colonna: base accesa, cima che si sfila in lingue sottili, righe che salgono */
   float x=abs(q.x), f=n(vec2(q.x*3.6+vSeme,u*2.2-vT*3.2)), fili=n(vec2(q.x*9.+vSeme*1.7,u*1.4-vT*4.)), cima=1.-smoothstep(.30,1.,u+(fili-.5)*.55), largo=mix(.92,.55,u);
   float corpo=smoothstep(largo,largo*.25,x), cuore=smoothstep(.46*largo,.0,x)*(1.-.75*u); a=corpo*cima*(.34+.34*f+.34*fili)+cuore*cima*.75; float piede=u*vMis.y/vMis.x; a*=smoothstep(.0,.55,piede-.95*q.x*q.x)*smoothstep(0.,.05,vT)*(1.-smoothstep(.40,1.,vEta)); c=mix(c*(.75+.5*fili),bianco,clamp(cuore*1.15+.25*lampo*corpo*(1.-u),0.,1.)); a=min(a,.96); }
  else if(vTipo<16.5){ /* cometa: testa tonda, coda che si assottiglia e ondeggia, strappata come una fiamma */
   float L=vMis.y/vMis.x, m=(1.-u)*vMis.z/vMis.x; if(m>2.) m=2.+(m-2.)*max(L-2.,.01)/max(vMis.z/vMis.x-2.,.01); float y=q.x*1.7, w=clamp((m-1.)/max(L-1.,.1),0.,1.); float onda=(sin(m*1.05-vT*19.)*.42+sin(m*.47-vT*11.+1.)*.30)*smoothstep(.6,4.,m)*(.6+.4*w), yy=y-onda; float mezza=mix(.86,.10,pow(w,.75));
   float r=length(vec2(y,m-1.)), testa=smoothstep(1.,.62,r), rum=n(vec2(yy*2.4+vSeme,m*1.1+vT*16.))*.6+n(vec2(yy*5.5,m*2.3+vT*26.))*.4, coda=smoothstep(1.,.35,abs(yy)/mezza+(rum-.45)*(.35+.9*w))*step(1.,m)*(1.-smoothstep(.72,1.,w)); float cuore=max(smoothstep(.80,.30,r),smoothstep(.55,.0,abs(yy)/mezza)*(1.-smoothstep(.0,.55,w))*step(1.,m));
   float lascia=max(testa*smoothstep(1.9,1.2,L),testa); a=max(lascia,coda*mix(.95,.55,w))*(1.-smoothstep(.86,1.,vEta)); c=mix(mix(c*c/k*.8,c,smoothstep(.2,.8,max(testa,coda))),mix(chiaro,vec3(1.22),.8*(1.-w)),cuore); }
  else if(vTipo<17.5){ /* scoppio: raggi lunghi e corti, palla bianca che si consuma */
   float croce=step(vMis.x,4.5), r=length(q), an=atan(q.y,q.x)/6.2832+.5+mix(vSeme*.13,.125,croce), kk=an*vMis.x, id=mod(floor(kk),vMis.x), lung=mix(.42+.58*h(vec2(id,vSeme)),mix(.62,1.,mod(id,2.)),croce), sp=mix(.10+.34*h(vec2(id+3.,vSeme)),.20,croce)*(1.-.45*smoothstep(.1,1.,vEta)), x=abs(fract(kk)-.5), punta=clamp(1.-r/lung,0.,1.);
   float parte=smoothstep(.0,.35,vT*5.-r*.6+.35), raggio=smoothstep(sp*pow(punta,.7)+.02,sp*pow(punta,.7)*.35,x)*step(r,lung)*smoothstep(vEta*.75-.12,vEta*.75+.10,r)*(1.-.5*r), palla=(smoothstep(.29,.05,r)*lampo*.92+pow(smoothstep(.60,.0,r),2.)*.42*(1.-vEta))*(1.-min(vMis.y,1.));
   a=min(max(raggio*parte,palla),.96)*(1.-smoothstep(.45,1.,vEta)); c=mix(c*(.8+.4*punta),bianco,clamp(max(palla*1.2,raggio*smoothstep(.55,.05,r)),0.,1.)); }
  else if(vTipo<18.5){ /* petalo: largo a due terzi, orlo netto, venature lunghe. Il fuoco lo mangia dalla punta */
   float w=pow(u,.62)*pow(1.-u,.50)*1.86+.004, x=abs(q.x)/max(w,.02), px=fwidth(x), rum=n(vec2(q.x*2.6+vSeme,u*4.-vT*5.))*.6+n(vec2(q.x*6.+vSeme,u*9.-vT*8.))*.4, mangia=smoothstep(.30,1.,vEta)*1.25; float vivo=smoothstep(mangia-.06,mangia+.16,rum*.55+.62*(1.-u)+.12);
   float vena=smoothstep(.55,.85,n(vec2(q.x/max(w,.05)*5.+vSeme,u*1.6))), orlo=smoothstep(.62,.95,x), cuore=(1.-smoothstep(.02,.50,u))*(1.-.7*x); a=smoothstep(1.,1.-max(px,.10),x)*vivo*smoothstep(0.,.06,1.-u)*mix(.42,.92,max(max(orlo,cuore),vena*.8))*(1.-smoothstep(.80,1.,vEta)); vec3 fondo=mix(c*c/k*.75,c,smoothstep(.0,.7,rum+.25*(1.-u)));
   c=mix(fondo,chiaro,max(orlo*.55,vena*.35)); c=mix(c,bianco,clamp(cuore*(.35+.65*lampo)+.22*lampo*vena,0.,1.)); }
  else if(vTipo<19.5){ /* sole di spine: aghi neri lunghissimi che tremano, un cuore di fumo, un filo di colore sull'orlo */
   float r=length(q), sc=floor(vT*15.), an=atan(q.y,q.x)/6.2832+.5, kk=an*vMis.x, id=mod(floor(kk),vMis.x), lung=.40+.60*pow(h(vec2(id,sc)),1.6), punta=clamp(1.-r/lung,0.,1.), x=abs(fract(kk)-.5+(h(vec2(id,sc+5.))-.5)*.5), sp=.30*punta+.012, px=fwidth(kk);
   float ago=smoothstep(sp+px,sp*.5,x)*step(r,lung), fumo=smoothstep(.52,.10,r+(n(q*4.+vec2(vSeme,-vT*2.))-.5)*.34), alone=smoothstep(.60,.30,r)*smoothstep(.12,.34,r); float v=smoothstep(0.,.06,vT)*(1.-smoothstep(.62,1.,vEta)); a=max(ago*.96,fumo*.90)*v; vec3 nero=vec3(.006,.004,.012); c=mix(nero,c*.8,clamp(alone*.42*n(q*7.-vT*3.)+smoothstep(sp*.3,sp+px,x)*ago*.55,0.,1.)); }
  else if(vTipo<20.5){ /* vortice: tre bracci di lampo spezzato che si avvolgono, vuoto dove sta il corpo */
   float r=length(q*vec2(1.,1.08)), an=atan(q.y,q.x)*vMis.x, sc=floor(vT*16.)*2.3; float zig=(n(vec2(an*2.6+sc,r*3.))-.5)*1.3+(n(vec2(an*8.+sc*1.7,r*9.))-.5)*.7; float s=an*3./6.2832+r*1.9-vT*4.2+zig*.24, x=abs(fract(s)-.5), s2=an*5./6.2832-r*2.6-vT*6.4+zig*.34, x2=abs(fract(s2)-.5), px=fwidth(r)*2.; float corona=smoothstep(.34,.50,r)*smoothstep(1.,.80,r);
   float filo=smoothstep(.075+px,.012,x), alone=smoothstep(.34,.0,x), sott=smoothstep(.045+px,.008,x2)*.75; a=min((max(filo,sott)+alone*alone*.62)*corona+smoothstep(.10,.0,abs(r-.84+zig*.05))*.55,.96)*smoothstep(-.05,.55,vMis.y) /* verso terra si dissolve: niente taglio dritto */*smoothstep(0.,.05,vT)*(1.-smoothstep(.55,1.,vEta)); c=mix(c,bianco,clamp(filo*.95+sott*.4,0.,1.)); }
  else { /* anello sdraiato: grosso, pieno di luce, un arco più acceso che gira */
   float r=length(q), sp=max(vMis.x,.02), d=abs(r-(1.-sp*1.6)), px=fwidth(r), giro=fract(atan(q.y,q.x)/6.2832+vEta*1.6); float filo=smoothstep(sp*.45+px,sp*.12,d), alone=smoothstep(sp*1.6,.0,d); a=min(filo+alone*alone*.6,1.)*mix(.62,1.,giro)*smoothstep(0.,.05,vT)*(1.-smoothstep(.62,1.,vEta)); c=mix(c,bianco,filo*(.55+.45*lampo)); }
 }
 else `;
