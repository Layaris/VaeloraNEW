// La Cripta di Lumeria vista da dentro. Stesso contratto del mondo aperto (Mondo), ma niente cielo né terreno: tre sale di pietra, sedici bracieri e una lama di luce.
// La luce del fuoco sulla pietra non costa luci vere: ogni vertice somma i bracieri della sua sala e la direzione da cui arrivano, il rilievo la usa punto per punto. Le luci vere (poche) servono solo a personaggi e mostri.
import { primoUrto } from '../gioco/camera.ts';
import * as THREE from 'three';
import { altezzaCripta, BRACIERI_CRIPTA, CENTRO_CUSTODE, PORTE_CRIPTA, SALE_CRIPTA, soffittoCripta, TRONO } from '@vaelora/mappe';
import { caricaModello, caricaTexture } from '../grafica/carica.ts';
import { LIVELLI, type Qualita } from '../grafica/qualita.ts';
import { creaFuocoCampo } from './fuoco-campo.ts';
import { caricaStrati, DIR_SOLE, GLSL_RUMORE, materialeMondo, rilieviFini, uniformi } from './materiali.ts';
import { aFette, creaArredi, FETTE, LUCI_CANDELE, type NomeSala } from './cripta-arredi.ts';
import { scomponi, snella, type Mondo } from './index.ts';

const LUCE_CUSTODE = new THREE.Color(0.05, 0.345, 0.70), LUCE_TRONO = new THREE.Color(0.06, 0.42, 0.44);
const LUCI: Record<Qualita, number> = { bassa: 1, media: 2, alta: 3, ultra: 4 }, B0 = BRACIERI_CRIPTA.length;
/** tutto quello che brucia: i sedici bracieri (uguali alla simulazione) e, per la sola vista, i grappoli di candele */
const FUOCHI = [...BRACIERI_CRIPTA.map(([x, y, z], k) => ({ x, y, z, forza: k >= 14 ? 1.25 : 1 })), ...LUCI_CANDELE.map(([, x, y, z]) => ({ x, y: y - 0.35, z, forza: 0.30 })), { x: 0, y: 3.4, z: -52.5, forza: 1.5 } /* i lumi dietro il trono: le spade si staccano dal muro */], N = FUOCHI.length;
/** la sala di ogni fuoco: la sua luce esce appena dai portali, mai attraverso i muri */
const STANZE = FUOCHI.map(({ x, z }, k) => { const s = SALE_CRIPTA.find((q) => (k < B0 ? x >= q.x0 && x <= q.x1 : true) && z >= q.z0 - (q.id === 'trono' ? 2 : 0) && z <= q.z1 + (q.id === 'custode' ? 1 : 0))!; return new THREE.Vector4(s.z0 - (k < B0 ? 0 : 2), s.z1, 0, 0); });

/** La pietra della Cripta. Ogni concio sa quanto è largo (attributo lastra): il materiale ci mangia gli spigoli, ci fa correre le crepe e ci posa la polvere, e nessuno è uguale all'altro.
 * Le sculture (strato 14) prendono il rilievo cotto da sculture_n e la grana dalla stessa pietra. */
const GLSL_PIETRA = (q: Qualita) => /* glsl */`
uniform sampler2D uPc, uPn, uSc; varying vec2 vLa; flat varying vec2 vMe; flat varying vec2 vId;
vec3 sbalzo(vec3 n, vec3 p, float h){ vec3 a=dFdx(p), b=dFdy(p), r1=cross(b,n), r2=cross(n,a); float d=dot(a,r1); vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(d)*n-g*clamp(1.35-dot(p,p)*.0045,0.,1.)); }
bool cr_pietra, cr_scolpito; vec2 cr_uv; vec3 cr_rn; float cr_h, cr_ruv;
void cripta(inout vec3 cc, inout float occ, vec3 nw){
  cr_pietra=(vS==3||vS==13)&&(vD.b<.006||vD.b>.010); cr_scolpito=vS==14; cr_h=0.; cr_ruv=.86; cr_uv=vU; cr_rn=vec3(.5,.5,1.);
  if(vS==13&&!cr_pietra){ float rg=rum(vP.xy*31.+vP.z*27.); cc=mix(vec3(.040,.038,.040),vec3(.135,.062,.028),smoothstep(.42,.75,rg))*(.7+.6*rum(vP.zy*57.)); cr_ruv=mix(.42,.85,rg); return; }                       // ferro battuto con la ruggine
  if(vS==7){ cc=dot(cc,vec3(.4))*vec3(1.02,.86,.70)*1.15; return; }
  if(vS==6){ float gi=clamp((vU.y-.02)/.44,0.,1.), bu=rum(vU*vec2(74.,33.)+vP.xz*.3)*.65+rum(vU*vec2(190.,90.))*.35; if(bu>mix(1.05,.60,pow(gi,1.4))) discard; cc=mix(cc,vec3(dot(cc,vec3(.33)))*vec3(1.1,1.,.9),.25)*mix(.55,1.1,rum(vP.xy*2.3+vP.z)); return; } // stendardi mangiati dal tempo
  if(vS==11){ cc=mix(cc,dot(cc,vec3(.3,.5,.2))*vec3(.96,1.,1.06),.75)*.78*(.7+.6*rum(vP.xz*1.7)); return; }
  if(!cr_pietra&&!cr_scolpito) return;
  float su=smoothstep(.35,.85,nw.y), ht=vP.y-textureLod(uAlt,vP.xz/512.+.5,0.).r, g1=rum(vP.xz*.9+vP.y*1.1), g2=rum(vP.zx*3.7+vP.y*3.1), g3=rum(vP.xz*13.+vP.y*11.), id=.5, id2=.5, giunto=1., lonta=distance(vP,uCam);
  if(cr_scolpito){ vec3 a=abs(nw); cr_uv=(a.y>max(a.x,a.z)?vP.xz:a.x>a.z?vP.zy:vP.xy)*.72; cr_rn=texture(uSc,vU/32.).rgb; }
  else if(vMe.x>.001){ id=vId.x; id2=vId.y; }
  vec3 pc=texture(uPc,cr_uv).rgb; pc=mix(pc,max(pc,textureLod(uPc,cr_uv,5.).rgb*.72),.8); /* i buchi neri della pietra non diventano macchie di leopardo */ vec3 pn=texture(uPn,cr_uv).rgb; float grana=dot(pc,vec3(.333)); occ=pn.b*(.34+.66*vD.r);
  if(cr_pietra){
    cc=mix(vec3(grana),pc,.62)*vec3(.90,.93,1.)*(.42+1.16*vD.g)*.88; cr_ruv=.90-.22*smoothstep(.25,.45,grana);
    if(vMe.x>.001){ // concio: tono suo, spigoli consumati, angoli saltati, qualcuno spaccato
      cc*=mix(.62,1.26,id2)*mix(vec3(1.10,1.,.88),vec3(.88,.98,1.10),id); vec2 q=vMe-abs(vLa); float b=min(q.x,q.y), n=rum(cr_uv*11.+id*31.)*.62+rum(cr_uv*29.)*.38, cons=.011+.055*pow(rum(cr_uv*2.3+id*17.),2.4), an=length(max(vec2(.20)-q,0.)), sch=smoothstep(.05,.0,an-.180-.10*(n-.5)-.035*step(.6,id2));
      float dentro=smoothstep(-.15,1.,(b-.006)/cons-n*.55); giunto=min(dentro,mix(.35,1.,sch)); float bordo=smoothstep(.10,.55,dentro)*smoothstep(1.,.70,dentro);
      ${q === 'bassa' ? '' : `if(id>.74){ float w=id2*6.28, l=dot(vLa+vec2(id2-.5,.5-id)*vMe*.7,vec2(cos(w),sin(w)))+(rum(cr_uv*3.1+id*9.)-.5)*.34+(n-.5)*.045, cre=smoothstep(.013,.003,abs(l)); cc*=mix(1.,.34,cre); occ*=1.-.5*cre; cr_h-=.006*cre; cc*=.93+.14*step(0.,l); }`}
      cr_h+=giunto*.026+(n-.5)*.004; float mal=smoothstep(.35,.7,rum(cr_uv*.8+5.)); /* a tratti la malta è rimasta: le fughe non fanno più una griglia nera uguale dappertutto */ cc=mix(mix(cc*.55,vec3(.30,.285,.26)*(.55+.5*g3),mal*.8),cc,giunto)*(1.+.42*bordo*(.4+n)); occ*=mix(mix(.6,.88,mal),1.,giunto); cr_h-=(1.-giunto)*-.012*mal;
    }
    // umido a macchie, colature sui muri, lichene secco in basso, polvere negli angoli
    float um=smoothstep(.56,.80,rum(vP.xz*.33+vP.y*.25+3.)*.62+g2*.38); cc*=mix(1.,.56,um*mix(.55,.85,su)); cr_ruv=mix(cr_ruv,.34,um*(.25+.60*su)*giunto);
    if(nw.y<.3&&nw.y>-.3){ float co=rum(vec2((vP.x+vP.z)*3.1,vP.y*.21)), c2=rum(vec2((vP.x-vP.z)*11.,vP.y*.7)); cc*=1.-.42*smoothstep(.58,.82,co*.7+c2*.3)*smoothstep(-.2,2.5,ht); }
    float li=smoothstep(.62,.80,g1*.55+g3*.25+rum(vP.zx*.41+vP.y*.5)*.35)*smoothstep(3.4,.2,ht); cc=mix(cc,grana*vec3(.46,.55,.36),li*.40);
  } else {
    float o=cr_rn.b, mat=vD.g; occ=mix(.18,1.,o)*mix(.75,1.,pn.b); cr_ruv=.80;
    if(mat<.3){ cc=mix(vec3(.165,.080,.045),vec3(.275,.170,.110),grana*1.3)*(.35+.6*g2); cr_ruv=.70; }
    else if(mat<.46){ // il trono: basalto nero lucidato dalle mani, col sole ancora dorato
      cc=mix(vec3(.060,.063,.074),vec3(.125,.128,.140),grana*.9+.5*(g2-.5)); cr_ruv=.46+.25*g3; vec2 ps=vec2(vP.x,vP.y-4.92); float oro=smoothstep(1.10,1.02,length(ps))*step(-50.52,vP.z)*step(.3,nw.z)*smoothstep(.50,.80,o+.25*(g3-.5))*smoothstep(.25,.55,g2*.6+g1*.4); cc=mix(cc,vec3(.62,.36,.095)*(.7+.6*g3),oro); cr_ruv=mix(cr_ruv,.34,oro); float bs=smoothstep(.86,1.,o)*smoothstep(.40,.7,g3); cc+=vec3(.055,.052,.050)*bs; }
    else if(mat<.65){ cc=mix(vec3(grana),pc,.45)*vec3(.95,1.,1.04)*mix(.74,1.02,g1); float li=smoothstep(.52,.78,g1*.45+g2*.30+g3*.25+.22*su-.10*smoothstep(1.,4.,ht)); cc=mix(cc,(.35+grana)*mix(vec3(.150,.175,.085),vec3(.300,.300,.215),g3),li*.80); } // muschio secco e licheni: dove l'acqua si ferma
    else if(mat<.88){ cc=mix(vec3(.33,.275,.19),vec3(.53,.47,.36),g3*.5+grana*.7)*(.55+.75*g2); cr_ruv=.62; }
    else { cc=vec3(.70,.60,.44)*(.75+.4*g3); cr_ruv=.38; }
    cc*=mix(.20,1.,smoothstep(.0,.85,o)); float bo=smoothstep(.80,1.,o)*smoothstep(.45,.8,g3); cc*=1.+.22*bo;
  }
  float po=clamp(su*(.18+1.5*smoothstep(.72,.25,vD.r)+.45*(1.-giunto))+.9*smoothstep(.30,.0,ht)*(1.-su)*.8,0.,1.)*smoothstep(.25,.70,g2*.55+g3*.45+.25*smoothstep(.7,.3,vD.r)); cc=mix(cc,vec3(.255,.232,.205)*(.7+.6*g3),po*(cr_scolpito?.55:.72)); cr_ruv=mix(cr_ruv,.95,po); cr_h+=po*.004;
}
`;
function pietraCripta(q: Qualita, fuochi: { value: THREE.Vector4[] }, tex: { uPc: THREE.Texture; uPn: THREE.Texture; uSc: THREE.Texture }) {
  const m = materialeMondo(q), base = m.onBeforeCompile, THREEC = THREE.ShaderChunk, una = (s: string, a: string, b: string) => { if (!s.includes(a)) throw new Error('Cripta: il materiale del mondo è cambiato, non trovo ' + a.slice(0, 50)); return s.replace(a, b); };
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r); s.uniforms.uFuochi = fuochi; s.uniforms.uStanze = { value: STANZE }; for (const [k, v] of Object.entries(tex)) s.uniforms[k] = { value: v };
    s.vertexShader = s.vertexShader.replace('varying vec2 vU;', `uniform vec4 uFuochi[${N}]; uniform vec4 uStanze[${N}]; attribute vec2 lastra; varying vec2 vLa; flat varying vec2 vMe; flat varying vec2 vId; varying vec3 vDaF; varying float vF; varying float vPil; varying vec2 vU;`)
      .replace('vP=pm.xyz;', `vP=pm.xyz; vLa=lastra*4.; vMe=abs(vLa); { float t=floor(color.g*255.+.5)*.1737+floor(vMe.x*200.+.5)*.0931+floor(vMe.y*200.+.5)*.0573; vId=vec2(fract(t),fract(t*13.7+.31)); } /* il carattere di ogni concio */ { float su=step(0.,vP.z), r=mix(1.25,.85,su); vec2 c=vec2(sign(vP.x)*mix(8.6,6.,su),su>.5?17.+8.*clamp(floor((vP.z-17.)/8.+.5),0.,2.):-43.5+7.5*clamp(floor((vP.z+43.5)/7.5+.5),0.,2.)); vPil=step(distance(vP.xz,c),r*1.5)*step(.06,vP.y)*step(vP.y,mix(7.4,4.55,su)); } /* fa parte di un pilastro (PILASTRI_CRIPTA) */ vDaF=vec3(0.); vF=0.; { vec3 nm=normalize(mat3(modelMatrix)*normal); for(int i=0;i<${N};i++){ float raggio=i<${B0}?15.:6.5; vec3 d=uFuochi[i].xyz+vec3(0.,.55,0.)-vP; float l=length(d); if(l>raggio) continue; float st=smoothstep(uStanze[i].x-4.5,uStanze[i].x+.5,vP.z)*smoothstep(uStanze[i].y+4.5,uStanze[i].y-.5,vP.z); if(st<=0.) continue; d/=l; float a=uFuochi[i].w*st*smoothstep(raggio,raggio*.45,l)/(.55+.30*l*l)*(.16+.84*max(dot(nm,d),0.)); vF+=a; vDaF+=d*a; } float mo=1./(1.+.62*vF); vF*=mo; vDaF*=mo; }`);
    let f = s.fragmentShader; f = una(f, 'varying vec2 vU;', 'varying vec3 vDaF; varying float vF; varying float vPil; varying vec2 vU;'); f = una(f, 'vec3 nRoc;', `vec3 nRoc; ${GLSL_PIETRA(q)}`);
    f = una(f, 'else if(vS==3||vS==13){', 'else if(vS==99){'); // la pietra di fuori (terra calda al piede) qui non serve: c'è la sua
    f = una(f, 'diffuseColor.rgb=cc; occ=', `{ /* quello che sta addosso alla camera si apre: i drappi appesi e gli stipiti delle porte non coprono chi gioca */ float vc=distance(vP,uCam), v=vS==6?smoothstep(1.3,2.8,vc):(abs(vP.z-9.3)<3.3||abs(vP.z+17.9)<3.9||abs(vP.z-38.)<1.2)&&vP.y>textureLod(uAlt,vP.xz/512.+.5,0.).r+.15?smoothstep(.9,2.7,vc):1.; if(v<.998&&v<fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))+.002) discard; }
if(vPil>.5){ /* il pilastro tra la camera e chi gioca si apre: la camera non deve saltare in avanti a ogni pilastro */ vec3 e=uGiocatore+vec3(0.,1.05,0.), ab=uCam-e; float t=dot(vP.xz-e.xz,ab.xz)/max(dot(ab.xz,ab.xz),.01), d=length(vP.xz-e.xz-ab.xz*clamp(t,0.,1.)), lim=mix(1.4,3.2,smoothstep(.18,.62,t)), vis=t>.05?smoothstep(lim*.82,lim,d):1.; vis=min(vis,smoothstep(1.8,2.3,distance(vP.xz,uCam.xz))); if(vis<.998&&vis<fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))+.002) discard; } float occC=-1.; cripta(cc,occC,normalize((vec4(normalize(vNormal),0.)*viewMatrix).xyz)); diffuseColor.rgb=cc; occ=occC>=0.?occC:`);
    f = una(f, 'float roughnessFactor=clamp(ril.b,.25,1.);', 'float roughnessFactor=cr_pietra||cr_scolpito||vS==13?cr_ruv:clamp(ril.b,.25,1.);'); f = una(f, 'float ba=uBagnato*(', 'float ba=cr_pietra||cr_scolpito?0.:uBagnato*(');
    f = una(f, 'if(vS==8) normal=', `if(cr_scolpito){ normal=piega(normal,-vViewPosition,vU/32.,cr_rn.rg,1.05); normal=piega(normal,-vViewPosition,cr_uv,texture(uPn,cr_uv).rg,.42); } else if(cr_pietra){ normal=piega(normal,-vViewPosition,cr_uv,texture(uPn,cr_uv).rg,${q === 'bassa' ? '.9' : '1.35'}); ${q === 'bassa' ? '' : 'if(vMe.x>.001) normal=sbalzo(normal,-vViewPosition,cr_h);'} } else if(vS==8) normal=`);
    f = una(f, '#include <lights_fragment_begin>', 'float sotto=1.;\n'+THREEC.lights_fragment_begin.replaceAll('NUM_POINT_LIGHTS > 0', '0 > 1').replace('directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap', 'if(receiveShadow) sotto=getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ); directLight.color *= sotto;\n#if 0\n( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap').replace(/(#if 0\n[^\n]+\n)/, '$1#endif\n')); // le luci vere qui conterebbero due volte
    s.fragmentShader = f.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
/* ogni sala ha la sua luce: ambra dove dormono gli ossari, azzurro di luna dal Custode, verde di acqua ferma attorno al trono */ float s1=smoothstep(11.9,6.7,vP.z), s2=smoothstep(-14.7,-21.1,vP.z), fuocoS=mix(mix(.94,.66,s1),.92,s2); reflectedLight.indirectDiffuse*=mix(mix(vec3(1.58,1.0,.68),vec3(.62,1.04,1.62),s1),vec3(.52,1.42,.92),s2);
{ vec3 L=normalize((viewMatrix*vec4(vDaF+vec3(0.,1e-4,0.),0.)).xyz), V=normalize(vViewPosition), H=normalize(L+V); float dr=clamp(length(vDaF)/max(vF,1e-4),0.,1.), nl=max(dot(normal,L),0.), k=vF*fuocoS*mix(.50,.10+1.25*nl,dr)*mix(.25,1.,occ), tr=.93+.07*sin(uTempo*6.1+vP.x*.7)*sin(uTempo*9.7+vP.z*.6);
vec3 caldoF=mix(vec3(1.,.345,.030),vec3(1.,.565,.225),smoothstep(.03,.75,vF)); if(cr_scolpito) k*=mix(.45,1.,occ); if(k>.15) k=.15+(k-.15)/(1.+(k-.15)*3.6); /* a un passo dal fuoco la pietra resta pietra: non diventa una lampada gialla */ if(cr_scolpito&&vD.g>.9) k=k*1.2+.10*vF; reflectedLight.directDiffuse+=diffuseColor.rgb*caldoF*k*10.5*tr; float lu=1.-roughnessFactor; reflectedLight.directSpecular+=caldoF*vF*nl*occ*(pow(max(dot(normal,H),0.),mix(8.,90.,lu*lu))*mix(.05,1.9,lu*lu));
// la lama di luce che scende dall'occhio della cupola
float rc=length(vP.xz-vec2(${CENTRO_CUSTODE.x.toFixed(1)},${CENTRO_CUSTODE.z.toFixed(1)})), nu=max((vec4(normal,0.)*viewMatrix).y,0.), oc=smoothstep(3.1,1.5,rc+.7*(rum(vP.xz*1.7)-.5)); reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.50,.76,1.)*(oc*nu*3.6+.40*exp(-max(rc-1.5,0.)*.20)*step(rc,13.5)*(.3+.7*max(dot(normal,normalize((viewMatrix*vec4(${CENTRO_CUSTODE.x.toFixed(1)}-vP.x,1.2-vP.y,${CENTRO_CUSTODE.z.toFixed(1)}-vP.z,0.)).xyz)),0.)))*mix(.3,1.,occ);
reflectedLight.directDiffuse*=mix(.42,1.,sotto); reflectedLight.indirectDiffuse*=mix(.62,1.,sotto); /* chi cammina toglie luce alla pietra sotto di sé: senza, eroi e scheletri sembravano sospesi */ }`);
  };
  m.customProgramCacheKey = () => 'cripta3-' + q; return m;
}

const velo = (vertice: string, colore: string, uniforms: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uTempo: uniformi.uTempo, uCam: uniformi.uCam, ...uniforms }, vertexShader: vertice, fragmentShader: `${colore}` });

/** Lama di luce dall'occhio della cupola, con il pulviscolo che ci gira dentro. */
function creaLama(q: Qualita) {
  const g = new THREE.Group(), cono = new THREE.CylinderGeometry(2.0, 2.9, 10.6, q === 'bassa' ? 20 : 40, 1, true).translate(CENTRO_CUSTODE.x, 5.3, CENTRO_CUSTODE.z);
  const m = velo('varying vec3 vP; varying vec3 vN; void main(){ vP=position; vN=normal; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', `varying vec3 vP; varying vec3 vN; uniform float uTempo; uniform vec3 uCam; ${GLSL_RUMORE}
void main(){ vec3 v=normalize(uCam-vP); float f=abs(dot(normalize(vN),v)); float a=atan(vP.x,vP.z+4.), ra=rum(vec2(a*3.2,uTempo*.07))*.6+rum(vec2(a*8.5+3.,-uTempo*.05))*.4; float k=pow(f,1.7)*(.25+1.1*smoothstep(.30,.75,ra))*smoothstep(0.,2.6,vP.y)*mix(.55,1.,vP.y/10.6)*smoothstep(1.2,4.,distance(uCam,vP)); gl_FragColor=vec4(vec3(.30,.42,.56)*k*.34,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`, {}); const c = new THREE.Mesh(cono, m); c.renderOrder = 18; c.frustumCulled = true; g.add(c);
  const n = q === 'bassa' ? 40 : 150, s = new Float32Array(n * 3).map((_, i) => { const x = Math.sin(i * 127.1 + 3.3) * 43758.5; return x - Math.floor(x); }), gp = new THREE.BufferGeometry(); gp.setAttribute('position', new THREE.BufferAttribute(s, 3));
  const mp = velo(`uniform float uTempo; varying float v; void main(){ vec3 s=position; float t=uTempo*.05, e=fract(s.y-t*(.3+.5*s.x)), a=s.x*44.+t*(1.+s.z*2.), r=2.5*sqrt(s.z); vec3 p=vec3(${CENTRO_CUSTODE.x.toFixed(1)}+sin(a)*r+.2*sin(t*21.+s.y*9.),e*8.,${CENTRO_CUSTODE.z.toFixed(1)}+cos(a)*r); vec4 m=viewMatrix*vec4(p,1.); v=smoothstep(0.,.1,e)*smoothstep(1.,.8,e)*(.4+.6*sin(uTempo*1.3+s.x*60.)*sin(uTempo*.7+s.z*40.)); gl_Position=projectionMatrix*m; gl_PointSize=clamp(26./-m.z,1.,7.)*(.6+.8*s.x); }`, `varying float v; void main(){ float a=smoothstep(1.,.2,length(gl_PointCoord-.5)*2.)*max(v,0.); gl_FragColor=vec4(vec3(.75,.88,1.)*a*.8,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`, {});
  const p = new THREE.Points(gp, mp); p.frustumCulled = false; p.renderOrder = 19; g.add(p); return { gruppo: g, libera() { cono.dispose(); gp.dispose(); m.dispose(); mp.dispose(); } };
}

/** Due cerchi di segni antichi incisi nel pavimento: sotto il Custode (azzurro) e davanti al trono (brace). Segni inventati: tratti dritti in una griglia, come intagli nella pietra. */
function creaSegni() {
  const g = new THREE.Group(), fatti: { d(): void }[] = [];
  for (const [x, z, r0, r1, quanti, colore] of [[CENTRO_CUSTODE.x, CENTRO_CUSTODE.z, 3.35, 4.7, 24, '.22,.54,.88'], [TRONO.x, -39.2, 3.0, 4.4, 20, '1.,.27,.05']] as const) {
    const ge = new THREE.RingGeometry(r0, r1, 64, 1).rotateX(-Math.PI / 2).translate(x, altezzaCripta(x, z) + 0.035, z), m = velo('varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', `varying vec3 vP; uniform float uTempo; ${GLSL_RUMORE}
float seg(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,e=b-a; return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.)); }
void main(){ vec2 p=vP.xz-vec2(${x.toFixed(1)},${z.toFixed(1)}); float r=length(p), a=atan(p.x,p.y)/6.28318*${quanti}., id=floor(a); vec2 u=vec2((fract(a)-.5)*6.28318*r/${quanti}.,(r-${((r0 + r1) / 2).toFixed(2)})); u+=(vec2(rum(vP.xz*5.3),rum(vP.zx*5.3+7.))-.5)*.075; float h=${((r1 - r0) / 2 * 0.62).toFixed(3)}, w=h*.52, d=9.;
 d=min(d,seg(u,vec2(-w*(cas(vec2(id,1.))-.3),-h),vec2(w*(cas(vec2(id,2.))-.5),h))); for(int k=0;k<3;k++){ float f=float(k), y=mix(-h,h,(f+.5)/3.+.12*(cas(vec2(id,f+9.))-.5)); if(cas(vec2(id,f+20.))>.28) d=min(d,seg(u,vec2(-w*step(.4,cas(vec2(id,f+3.))),y),vec2(w*step(.35,cas(vec2(id,f+5.))),y+h*.55*(cas(vec2(id,f+7.))-.5)))); }
 d=min(d,min(abs(r-${(r0 + 0.10).toFixed(2)}),abs(r-${(r1 - 0.10).toFixed(2)}))); d+=(rum(vP.xz*17.)-.5)*.020; float vi=.70+.30*sin(uTempo*.9-id*.52), ro=smoothstep(.36,.62,rum(vP.xz*2.3+uTempo*.03)*.6+rum(vP.xz*9.)*.4), largo=mix(.010,.030,rum(vP.xz*6.)), co=smoothstep(largo,.0,d), al=exp(-max(d,0.)*13.)*.20*(.35+.65*ro); /* brace in fondo a un'incisione rosa dal tempo: a tratti spenta, più chiara dove arde. Righe tutte uguali e piene sembravano disegnate col pennarello */ gl_FragColor=vec4(mix(vec3(${colore}),vec3(1.,.93,.84),co*ro*ro*.10)*(co*1.15*ro+al*1.5)*vi*.58,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`, {}); m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; const o = new THREE.Mesh(ge, m); o.renderOrder = 6; g.add(o); fatti.push({ d() { ge.dispose(); m.dispose(); } });
  }
  return { gruppo: g, libera() { for (const f of fatti) f.d(); } };
}

/** I sigilli dei passaggi: la lastra di pietra e, davanti e dietro, un velo di segni accesi. Aperto: i segni si accendono di colpo e bruciano, la lastra trema e scende nel pavimento in tre secondi, con la polvere. */
function creaSigilli(g: THREE.BufferGeometry, pietra: THREE.Material) {
  const gruppo = new THREE.Group(), piano = new THREE.PlaneGeometry(4, 4).translate(0, 2, 0), polvere = new THREE.PlaneGeometry(6.4, 2.2).translate(0, 1.0, 0), tutti = new Map<string, { lastra: THREE.Mesh; segni: THREE.Mesh[]; nube: THREE.Mesh[]; m: THREE.ShaderMaterial; mp: THREE.ShaderMaterial; t: number; verso: number }>();
  for (const p of PORTE_CRIPTA) {
    const lastra = new THREE.Mesh(g, pietra); lastra.position.set(p.x, 0, p.z); lastra.receiveShadow = true; lastra.name = p.id; gruppo.add(lastra);
    const m = velo('varying vec2 u; void main(){ u=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', `varying vec2 u; uniform float uTempo,brucia,vivo; ${GLSL_RUMORE}
void main(){ vec2 p=u-vec2(0.,2.05); float r=length(p), a=atan(p.x,p.y), dentro=u.y<2.?step(abs(u.x),1.85):step(length(u-vec2(0.,2.)),1.85); float gi=exp(-abs(r-1.10)*26.)+.8*exp(-abs(r-.52)*30.), ra=exp(-abs(cos(a*4.))*r*9.)*smoothstep(1.12,1.25,r)*smoothstep(1.80,1.62,r), on=.5+.5*sin(uTempo*1.1-r*3.); float n=rum(p*4.+uTempo*.25)*.6+rum(p*11.)*.4;
 float f=(gi+ra)*(.45+.55*on)*smoothstep(.18,.55,n)*.75+(exp(-abs(r-1.10)*5.)+.6*exp(-r*2.2))*.11; f+=brucia*(gi*2.4+ra*2.6+.55*exp(-abs(r-1.10-brucia*.3)*3.)); gl_FragColor=vec4(mix(vec3(.20,.62,1.),vec3(.72,.90,1.),clamp(f*.6,0.,1.))*f*vivo*dentro,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`, { brucia: { value: 0 }, vivo: { value: 1 } });
    const segni = [0.33, -0.33].map((z) => { const s = new THREE.Mesh(piano, m); s.position.set(p.x, 0, p.z + z); s.renderOrder = 17; gruppo.add(s); return s; });
    const mp = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTempo: uniformi.uTempo, e: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 u; uniform float uTempo,e; ${GLSL_RUMORE}
void main(){ float n=rum(u*vec2(3.,1.6)+vec2(0.,-e*2.4))*.6+rum(u*vec2(7.,4.)+vec2(2.,-e*4.))*.4, a=smoothstep(1.,.35,length(u*vec2(1.,.8)+vec2(0.,.55-e*.35)))*smoothstep(.28,.72,n)*smoothstep(0.,.12,e)*smoothstep(1.,.45,e)*.62; gl_FragColor=vec4(vec3(.105,.092,.080),a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
    const nube = [0.55, 0.95, -0.55, -0.95].map((z) => { const s = new THREE.Mesh(polvere, mp); s.position.set(p.x, 0, p.z + z); s.renderOrder = 21; s.visible = false; gruppo.add(s); return s; }); tutti.set(p.id, { lastra, segni, nube, m, mp, t: -1, verso: 0 });
  }
  return {
    gruppo, /** chi tiene i suoni si mette qui */ avvisa: undefined as undefined | ((x: number, y: number, z: number) => void), chiuso: (id: string) => (tutti.get(id)?.t ?? 9) < 1.6, /** la lastra non si è ancora mossa: dietro non si vede niente */ murato: (id: string) => (tutti.get(id)?.t ?? 9) < 0,
    /** subito = senza spettacolo (chi entra quando la strada è già aperta) */
    apri(id: string, subito = false) { const s = tutti.get(id); if (s && s.t < 0) { s.t = subito ? 9 : 0; if (!subito) this.avvisa?.(s.lastra.position.x, 1.5, s.lastra.position.z); } }, chiudi(id: string) { const s = tutti.get(id); if (s) s.t = -1; },
    aggiorna(dt: number) {
      for (const s of tutti.values()) {
        if (s.t >= 0) s.t += dt; const t = Math.max(0, s.t), giu = THREE.MathUtils.smootherstep(t, 0.75, 3.3), trema = t > 0.5 && t < 3.2 ? 1 : 0; s.lastra.position.y = -4.3 * giu; s.lastra.position.x = trema * 0.012 * Math.sin(t * 71); s.lastra.rotation.z = trema * 0.0025 * Math.sin(t * 53); s.lastra.visible = giu < 1;
        s.m.uniforms.brucia.value = s.t < 0 ? 0 : THREE.MathUtils.smoothstep(t, 0, 0.45) * (1 - THREE.MathUtils.smoothstep(t, 0.7, 1.7)); s.m.uniforms.vivo.value = 1 - THREE.MathUtils.smoothstep(t, 0.9, 2.0); for (const q of s.segni) { q.visible = t < 2; q.position.y = s.lastra.position.y; } s.mp.uniforms.e.value = THREE.MathUtils.clamp((t - 0.6) / 3.8, 0, 1); for (const q of s.nube) q.visible = t > 0.6 && t < 4.4;
      }
    },
    libera() { piano.dispose(); polvere.dispose(); for (const s of tutti.values()) { s.m.dispose(); s.mp.dispose(); } },
  };
}

/** I conci visti da lontano: resta la faccia davanti, via i quattro smussi (dieci triangoli diventano due). Negli smussi i tre vertici stanno su due soli angoli del concio. */
function senzaSmussi(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const la = g.attributes.lastra, ix = g.index!; if (!la) return g; const buoni: number[] = [];
  for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2); if (la.getX(a) !== 0 && Math.abs((la.getX(b) - la.getX(a)) * (la.getY(c) - la.getY(a)) - (la.getX(c) - la.getX(a)) * (la.getY(b) - la.getY(a))) < 1e-6) continue; buoni.push(a, b, c); }
  const o = g.clone(); o.setIndex(buoni); return o;
}

/** Riflessi: una stanza buia con il pavimento fioco e qualche fuoco intorno, così metallo e cuoio non diventano neri. */
function ambiente(renderer: THREE.WebGLRenderer) {
  const s = new THREE.Scene(), usati: { dispose(): void }[] = [], pezzo = (g: THREE.BufferGeometry, r: number, v: number, b: number, x = 0, y = 0, z = 0) => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(r, v, b), side: THREE.DoubleSide }), o = new THREE.Mesh(g, m); o.position.set(x, y, z); s.add(o); usati.push(g, m); };
  pezzo(new THREE.SphereGeometry(60, 24, 16), 0.020, 0.050, 0.078); pezzo(new THREE.CircleGeometry(40, 24).rotateX(-Math.PI / 2), 0.026, 0.050, 0.062, 0, -8); for (let k = 0; k < 6; k++) pezzo(new THREE.SphereGeometry(2.2, 10, 8), 6.5, 2.4, 0.62, Math.sin(k * 1.047) * 24, -1 + (k % 2) * 3, Math.cos(k * 1.047) * 24); pezzo(new THREE.SphereGeometry(5, 12, 8), 0.7, 0.9, 1.3, 0, 34, 0);
  const p = new THREE.PMREMGenerator(renderer), tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; const t = p.fromScene(s, 0.03, 0.1, 200).texture; renderer.toneMapping = tm; p.dispose(); for (const u of usati) u.dispose(); return t;
}

const SALE4: NomeSala[] = ['scala', 'ossari', 'custode', 'trono'];
/** tra una sala e la seguente: i riquadri da cui deve passare lo sguardo e il sigillo che lo ferma */
const PORTALI = ([[[38], ''], [[11.9, 6.7], 'sigillo_ossari'], [[-14.7, -21.1], 'sigillo_custode']] as [number[], string][]).map(([zz, sigillo]) => ({ sigillo, riquadri: zz.map((z) => new THREE.Box3(new THREE.Vector3(-2.1, 0, z - 0.4), new THREE.Vector3(2.1, z === 38 ? 6 : 4.1, z + 0.4))) }));
export type Sigilli = ReturnType<typeof creaSigilli>;

export async function creaCripta(scena: THREE.Scene, opz: { qualita: Qualita; renderer: THREE.WebGLRenderer; avanzamento?: (f: number) => void; /** sigilli ancora chiusi */ chiuse?: readonly string[] }): Promise<Mondo & { sigilli: Sigilli }> {
  const { qualita: q, renderer } = opz, filtro = Math.min(LIVELLI[q].anisotropia, renderer.capabilities.getMaxAnisotropy()), file = `cripta_l${q === 'bassa' || (q === 'media' && matchMedia('(pointer: coarse)').matches) ? 1 : 0}.glb`; let fatti = 0; const avanza = <T>(p: Promise<T>) => p.then((v) => { opz.avanzamento?.(++fatti / 6); return v; });
  const nuda = async (n: string) => { const t = await caricaTexture(`/texture/cripta/${n}.webp`, false); t.flipY = false; t.needsUpdate = true; return t; };
  const [, mod, scu, uPc, uPn, uSc] = await Promise.all([avanza(caricaStrati(filtro)), avanza(caricaModello('/modelli/edifici/' + file)), avanza(caricaModello('/modelli/edifici/sculture_cripta.glb')), avanza(caricaTexture('/texture/cripta/pietra_bc.ktx2', true)), avanza(nuda('pietra_n')), avanza(nuda(q === 'alta' || q === 'ultra' ? 'sculture_n' : 'sculture_n1'))]);
  const pezzi = scomponi(mod.scene, file); mod.scene.traverse((o) => { const m = o as THREE.Mesh, a = m.isMesh && m.geometry.attributes._lastra; if (a) pezzi.get(m.name || o.parent!.name)?.setAttribute('lastra', a); }); // la misura di ogni concio
  const radice = new THREE.Group(); radice.name = 'cripta'; scena.add(radice);
  const L = 128, quote = new Float32Array(L * L); for (let j = 0; j < L; j++) for (let i = 0; i < L; i++) quote[j * L + i] = altezzaCripta(((i + 0.5) / L - 0.5) * 512, ((j + 0.5) / L - 0.5) * 512); // il piede dei muri si scurisce da questa quota
  const alt = new THREE.DataTexture(quote, L, L, THREE.RedFormat, THREE.FloatType); alt.needsUpdate = true; uniformi.uAlt.value = alt;
  // buio di sotterraneo: le luci scritte a mano nei materiali quasi si spengono, la foschia è nera e azzurra, una bruma bassa copre i piedi delle cose
  uniformi.uLuce.value.setRGB(0.13, 0.165, 0.24); uniformi.uNotte.value = 0; uniformi.uCrep.value = 0; uniformi.uCoperto.value = 0; uniformi.uPioggia.value = 0; uniformi.uBagnato.value = 0.55; uniformi.uNebbia.value.set(0.012, 0.018, 0.034, 0.013); uniformi.uFoschia.value.setRGB(0.008, 0.013, 0.028); uniformi.uFoschiaSole.value.setRGB(0.014, 0.017, 0.026); uniformi.uBruma.value.set(0.040, 0.046, 0.060, 0.42); uniformi.uVento.value.w = 0; DIR_SOLE.set(0.16, 0.97, 0.18).normalize();
  scena.background = new THREE.Color(0, 0, 0); scena.fog = new THREE.FogExp2(new THREE.Color(0.012, 0.018, 0.034), 0.013); const amb = ambiente(renderer); scena.environment = amb; scena.environmentIntensity = 1;
  const fuochi = { value: FUOCHI.map(({ x, y, z, forza }) => new THREE.Vector4(x, y, z, forza)) }, pietra = pietraCripta(q, fuochi, { uPc, uPn, uSc }), arredi = creaArredi(q, scomponi(scu.scene, 'sculture_cripta.glb'), pietra), sale: { nome: string; vicino: THREE.Mesh[]; lontano: THREE.Mesh }[] = [];
  for (const [nome, g] of pezzi) { if (nome === 'cripta_sigillo') continue; const una = (h: THREE.BufferGeometry) => { const m = new THREE.Mesh(h, pietra); m.name = nome; m.receiveShadow = true; m.matrixAutoUpdate = false; m.visible = false; radice.add(m); return m; }; sale.push({ nome, vicino: aFette(g, FETTE[nome.slice(7) as NomeSala] ?? 1).map(una), lontano: una(q === 'bassa' || nome === 'cripta_passaggi' ? g : nome === 'cripta_trono' ? snella(senzaSmussi(g), 0.25, 0.002, true) : senzaSmussi(g)) }); }
  const fiamme = BRACIERI_CRIPTA.map(([x, y, z], k) => { const f = creaFuocoCampo(q); f.gruppo.position.set(x, y - 0.10, z); f.gruppo.rotation.y = k * 1.7; f.gruppo.scale.setScalar(k >= 14 ? 1.25 : 1.02); radice.add(f.gruppo); return f; });
  const lama = creaLama(q), segni = creaSegni(), sigilli = creaSigilli(pezzi.prendi('cripta_sigillo'), pietra); radice.add(arredi.gruppo, lama.gruppo, segni.gruppo, sigilli.gruppo); for (const p of PORTE_CRIPTA) if (!opz.chiuse?.includes(p.id)) sigilli.apri(p.id, true);
  // luce dall'alto, fioca: serve solo a dare un'ombra sotto i piedi. Dentro la lama di luce diventa forte e fredda
  const sole = new THREE.DirectionalLight(new THREE.Color(0.62, 0.74, 1), 0.5); sole.castShadow = true; const chiarore = new THREE.AmbientLight(new THREE.Color(0.050, 0.345, 0.64), 1.2); radice.add(sole, sole.target, chiarore);
  const vive = Array.from({ length: LUCI[q] }, () => { const l = new THREE.PointLight(new THREE.Color(1, 0.50, 0.19), 0, 16, 1.35); l.position.set(0, -50, 0); radice.add(l); return { l, di: -1, k: 0 }; });
  const cam = new THREE.Vector3(), cen = new THREE.Vector3(), dx = new THREE.Vector3(1, 0, 0).cross(DIR_SOLE).normalize(), dy = new THREE.Vector3().crossVectors(DIR_SOLE, dx).normalize(); let vivo = true;
  const vista = new THREE.Frustum(), PV = new THREE.Matrix4();
  const libero = (x: number, y: number, z: number) => { const s = soffittoCripta(x, z); return s > 0 && !PORTE_CRIPTA.some((p) => Math.abs(z - p.z) < 0.45 && Math.abs(x - p.x) < 2.2 && sigilli.chiuso(p.id)) && !(z < -48.7 && Math.abs(x) < 2.4 && y < 7.5) && y < s - 0.25 && y > altezzaCripta(x, z) + 0.25; };
  return {
    sole, sigilli, puntiFuoco: BRACIERI_CRIPTA.map(([x, y, z]) => new THREE.Vector3(x, y, z)), pronto: async () => { if (q !== 'bassa') await rilieviFini(filtro, () => vivo); },
    aggiorna(dt, tempo, camera, g) {
      uniformi.uTempo.value = tempo; uniformi.uGiocatore.value.set(g.x, g.y, g.z); camera.updateMatrixWorld(); cam.setFromMatrixPosition(camera.matrixWorld); uniformi.uCam.value.copy(cam); uniformi.uPiano.value = altezzaCripta(g.x, g.z) * 0.9;
      FUOCHI.forEach(({ forza }, k) => { fuochi.value[k].w = forza * (0.92 + 0.06 * Math.sin(tempo * 7.7 + k * 2.1) + 0.05 * Math.sin(tempo * 12.9 + k * 4.7)); });
      const lontano = (k: number) => Math.hypot(BRACIERI_CRIPTA[k][0] - g.x, BRACIERI_CRIPTA[k][2] - g.z) + (g.z < STANZE[k].x - 1 || g.z > STANZE[k].y + 1 ? 30 : 0), vicini = BRACIERI_CRIPTA.map((_, k) => k).filter((k) => lontano(k) < 22).sort((a, b) => lontano(a) - lontano(b)).slice(0, vive.length);
      for (const v of vive) { const tiene = vicini.includes(v.di); v.k = Math.max(0, Math.min(1, v.k + (tiene ? dt : -dt) / 0.6)); if (v.k === 0 && !tiene) { v.di = vicini.find((k) => !vive.some((w) => w.di === k)) ?? -1; if (v.di >= 0) { const [x, y, z] = BRACIERI_CRIPTA[v.di]; v.l.position.set(x, y + 0.8, z); } } v.l.intensity = v.di < 0 ? 0 : 42 * v.k * fuochi.value[v.di].w; }
      const nella = 1 - THREE.MathUtils.smoothstep(Math.hypot(g.x - CENTRO_CUSTODE.x, g.z - CENTRO_CUSTODE.z), 1.4, 3.4); sole.intensity = 0.55 + 2.3 * nella; { const a = THREE.MathUtils.smoothstep(-g.z, -11.9, -6.7), b = THREE.MathUtils.smoothstep(-g.z, 14.7, 21.1); chiarore.color.setRGB(0.25, 0.28, 0.31).lerp(LUCE_CUSTODE, a).lerp(LUCE_TRONO, b); }
      const c = sole.shadow.camera, texel = (c.right - c.left) / sole.shadow.mapSize.x || 0.04; cen.set(g.x, g.y, g.z); const a = Math.round(cen.dot(dx) / texel) * texel - cen.dot(dx), b = Math.round(cen.dot(dy) / texel) * texel - cen.dot(dy); cen.addScaledVector(dx, a).addScaledVector(dy, b); sole.target.position.copy(cen); sole.position.copy(cen).addScaledVector(DIR_SOLE, 60); sole.updateMatrixWorld(); sole.target.updateMatrixWorld();
      // si disegna la sala dove sta la camera; le altre solo se il loro portale è aperto ed entra nel quadro
      vista.setFromProjectionMatrix(PV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const qui = cam.z > 38 ? 0 : cam.z > 9 ? 1 : cam.z > -18 ? 2 : 3, eroe = g.z > 38 ? 0 : g.z > 9 ? 1 : g.z > -18 ? 2 : 3 /* la sala di chi gioca resta sempre intera */, si = [false, false, false, false]; si[qui] = si[eroe] = true;
      for (const verso of [-1, 1]) for (let k = qui; k + verso >= 0 && k + verso < 4; k += verso) { const p = PORTALI[Math.min(k, k + verso)]; if ((p.sigillo && sigilli.murato(p.sigillo)) || (q === 'bassa' && Math.abs(k + verso - eroe) > 1) /* sui telefoni solo le sale accanto a chi gioca */ || !p.riquadri.every((b) => vista.intersectsBox(b))) break; si[k + verso] = true; }
      for (const { nome, vicino, lontano } of sale) { const k = SALE4.indexOf(nome.slice(7) as NomeSala); const v = k < 0 ? si[2] || (cam.z > 5 && cam.z < 13) : k === qui || k === eroe; for (const m of vicino) m.visible = v; lontano.visible = k >= 0 && k !== qui && k !== eroe && si[k]; } SALE4.forEach((n, k) => arredi.mostra(n, k === qui || k === eroe ? 2 : si[k] && Math.min(Math.abs(k - qui), Math.abs(k - eroe)) < 2 ? 1 : 0)); fiamme.forEach((f, k) => { f.gruppo.visible = si[k < 6 ? 1 : k < 10 ? 2 : 3]; });
      for (const f of fiamme) f.aggiorna(tempo, cam); sigilli.aggiorna(dt); lama.gruppo.visible = Math.abs(cam.z - CENTRO_CUSTODE.z) < 34;
    },
    collisioniCamera(da, a) {
      const tot = da.distanceTo(a), l = primoUrto(da, a, 0.22, (x, y, z) => !libero(x, y, z)); return l < tot ? Math.max(1.0, l - 0.12) : tot;
    },
    libera() { vivo = false; for (const { vicino, lontano } of sale) { for (const m of vicino) m.geometry.dispose(); lontano.geometry.dispose(); } pietra.dispose(); arredi.libera(); uPc.dispose(); uPn.dispose(); uSc.dispose(); lama.libera(); segni.libera(); sigilli.libera(); amb.dispose(); alt.dispose(); uniformi.uCol.value?.dispose(); uniformi.uRil.value?.dispose(); scena.environment = null; scena.background = null; scena.fog = null; scena.remove(radice); },
  };
}
