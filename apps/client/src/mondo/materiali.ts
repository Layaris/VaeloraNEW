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
  uGiocatore: { value: new THREE.Vector3() }, uCam: { value: new THREE.Vector3() },
  uSole: { value: DIR_SOLE },
  uFoschia: { value: new THREE.Color(0.072, 0.178, 0.45) }, uFoschiaSole: { value: new THREE.Color(0.22, 0.33, 0.53) }, uDensita: { value: 0.0066 },
};

/** Foschia nostra: aria pulita vicino, azzurra lontano, più densa in basso. I pinnacoli restano più scuri del cielo. */
export const GLSL_FOSCHIA = /* glsl */`
uniform vec3 uCam; uniform vec3 uFoschia; uniform vec3 uFoschiaSole; uniform vec3 uSole; uniform float uDensita;
vec3 foschia(vec3 c, vec3 p){
  float lu=dot(c,vec3(.2126,.7152,.0722)); c*=mix(.80,1.,smoothstep(.0,.10,lu)); // neri pieni: i mezzi toni restano dove sono
  vec3 v=p-uCam; float d=length(v); float h=max(p.y,0.); vec3 r=v/max(d,.001);
  float q=max(0.,d-32.); float f=1.-exp(-pow(q*uDensita*(.46+.58*exp(-h*.024)),1.2)); f=min(f,.84);
  float s=max(0.,dot(normalize(vec3(r.x,0.,r.z)),normalize(vec3(uSole.x,0.,uSole.z)))); vec3 a=mix(uFoschia,uFoschiaSole,.25+.35*s*s);
  a=mix(a,a*vec3(1.28,1.18,1.06),exp(-h*.03)); a=mix(vec3(.135,.205,.300),a,smoothstep(30.,170.,d)); c=mix(c,vec3(.185,.190,.205),.17*smoothstep(12.,42.,d)); return mix(c,a,f);
}`;
export const GLSL_RUMORE = /* glsl */`
float cas(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float rum(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(cas(i),cas(i+vec2(1,0)),f.x),mix(cas(i+vec2(0,1)),cas(i+vec2(1,1)),f.x),f.y); }`;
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

function pila(tt: THREE.Texture[], srgb: boolean, filtro: number): THREE.CompressedArrayTexture {
  const a = tt[0] as THREE.CompressedTexture; const livelli = (a.mipmaps as { data: Uint8Array; width: number; height: number }[]).map((m, i) => {
    const l = m.data.byteLength, d = new Uint8Array(l * tt.length); tt.forEach((t, k) => d.set((t.mipmaps as any)[i].data, k * l)); return { data: d, width: m.width, height: m.height };
  });
  const t = new THREE.CompressedArrayTexture(livelli as any, livelli[0].width, livelli[0].height, tt.length, a.format as any, a.type);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = filtro; t.needsUpdate = true;
  tt.forEach((x) => x.dispose()); return t;
}

export async function caricaStrati(filtro: number) {
  const c = Promise.all(STRATI.map((n) => caricaTexture(`/texture/mondo/${n}_bc.ktx2`, true))), r = Promise.all(STRATI.map((n) => caricaTexture(`/texture/mondo/${n}_n.ktx2`, false)));
  uniformi.uCol.value = pila(await c, true, filtro); uniformi.uRil.value = pila(await r, false, filtro);
}

const comuni = (s: { uniforms: Record<string, THREE.IUniform> }) => { for (const [k, v] of Object.entries(uniformi)) s.uniforms[k] = v; };

/** Legno, tegole, pietra, stoffe, roccia: tutto ciò che è solido e fermo. */
/** `sfuma`: per gli oggetti sottili, che si aprono a retino quando stanno tra la camera e l'eroe. */
export function materialeMondo(q: Qualita, sfuma = false): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: 1 });
  m.onBeforeCompile = (s) => {
    comuni(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 color; varying vec2 vU; varying vec4 vD; varying vec3 vP; flat varying int vS; ${GLSL_VENTO}`)
      .replace('#include <begin_vertex>', `vec3 transformed=position; vU=uv*32.; vD=color; vS=int(color.a*255.+.5); vec4 pm=vec4(transformed,1.);
#ifdef USE_INSTANCING
pm=instanceMatrix*pm;
#endif
pm=modelMatrix*pm; if(color.b>.004&&color.b<.47) transformed+=vento(pm.xyz,color.b*.55); vP=pm.xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
precision highp sampler2DArray; uniform sampler2DArray uCol; uniform sampler2DArray uRil; uniform float uTempo; uniform vec3 uGiocatore; varying vec2 vU; varying vec4 vD; varying vec3 vP; flat varying int vS; float occ; ${GLSL_FOSCHIA}${GLSL_RUMORE}${GLSL_NORMALE}`)
      
      .replace('#include <clipping_planes_fragment>', sfuma ? `{ vec3 e=uGiocatore+vec3(0.,1.05,0.), ab=uCam-e; float t=dot(vP-e,ab)/dot(ab,ab); float d=length(vP-e-ab*clamp(t,0.,1.)); float vis=t>.07?smoothstep(.45,1.30,d):1.; vis=min(vis,smoothstep(.5,1.8,distance(vP,uCam)));
ivec2 b=ivec2(gl_FragCoord.xy)&3; int m=(b.x^b.y)*4+b.y*2; m=((b.x^b.y)&1)*8+(b.y&1)*4+(((b.x^b.y)>>1)&1)*2+((b.y>>1)&1); if(vis<(float(m)+.5)/16.) discard; }` : '')
      .replace('#include <map_fragment>', `vec3 k=vec3(vU,float(vS)); vec4 ril=texture(uRil,k); vec3 cc=texture(uCol,k).rgb; float gr=rum(vP.xz*.7+vP.y*.9);
if(vS==8){ vec3 fn=abs(normalize(cross(dFdx(vP),dFdy(vP)))); fn=pow(fn,vec3(4.)); fn/=fn.x+fn.y+fn.z; vec3 fi=texture(uCol,vec3(vP.zy*.38,8.)).rgb*fn.x+texture(uCol,vec3(vP.xz*.38,8.)).rgb*fn.y+texture(uCol,vec3(vP.xy*.38,8.)).rgb*fn.z; cc*=mix(vec3(1.),fi*3.4+.12,.85*(1.-smoothstep(15.,90.,distance(vP,uCam)))); float g=dot(cc,vec3(.33)); cc=mix(cc*vec3(.80,.80,.78),vec3(.050,.066,.018)*(.55+g*3.2),smoothstep(.38,.72,vD.g+(gr-.5)*.25+(g-.15)*.6)); }
else { cc*=(.42+1.16*vD.g)*(.86+.28*gr); if(vS<2) cc*=vec3(.98,.88,.78); else if(vS==2||vS==12) cc*=vec3(.64,.72,.84); else if(vS==3||vS==13) cc*=vec3(.84,.82,.78); else if(vS==5) cc*=vec3(.86,.80,.72); else if(vS==6) cc*=1.22; else if(vS==10) cc=mix(vec3(.085,.105,.030),mix(vec3(.23,.25,.075),vec3(.34,.29,.13),gr),vD.g)*(.7+.6*dot(cc,vec3(3.))); }
diffuseColor.rgb=cc; occ=ril.a*(.25+.75*pow(vD.r,.75));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(ril.b,.25,1.);')
      .replace('#include <normal_fragment_maps>', `normal=piega(normal,-vViewPosition,vU,ril.rg,${q === 'bassa' ? '.8' : '1.15'});`)
      .replace('#include <emissivemap_fragment>', `if(vD.b>.5){ float e=(vD.b-.5)*2.; float p=.86+.14*sin(uTempo*7.+vP.x*3.)*sin(uTempo*11.3+vP.z*5.); float g=dot(cc,vec3(.33)); totalEmissiveRadiance+=vec3(2.0,.80,.20)*e*p*smoothstep(.0,.14,g+.02); }`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=occ; reflectedLight.indirectSpecular*=occ*occ; reflectedLight.directDiffuse*=mix(1.,occ,.35); reflectedLight.directSpecular*=occ;')
      .replace('#include <opaque_fragment>', 'outgoingLight=foschia(outgoingLight,vP);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'mondo-' + q + sfuma; return m;
}

/** Foglie: ritaglio netto, luce morbida dalle normali a guscio, sole che attraversa. */
export function materialeFoglie(q: Qualita, tex: THREE.Texture): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0, side: THREE.DoubleSide, map: tex, alphaTest: 0.42 }); m.shadowSide = THREE.DoubleSide;
  m.onBeforeCompile = (s) => {
    comuni(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 color; varying vec4 vD; varying vec3 vP; varying float vSp; ${GLSL_VENTO}`)
      .replace('#include <uv_vertex>', 'vMapUv=uv*32.;')
      .replace('#include <begin_vertex>', `vec3 transformed=position; vD=color; vec4 pm=vec4(transformed,1.); vec4 bs=vec4(0.,0.,0.,1.);
#ifdef USE_INSTANCING
pm=instanceMatrix*pm; bs=instanceMatrix*bs;
#endif
pm=modelMatrix*pm; vP=pm.xyz; transformed+=vento(pm.xyz,color.b*.42);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vD; varying vec3 vP; ${GLSL_FOSCHIA}${GLSL_RUMORE}`)
      .replace('#include <map_fragment>', `float dc=distance(vP,uCam); if(vD.b<.002&&dc<70.&&dc<45.+25.*cas(floor(vMapUv))) discard; vec4 tx=texture2D(map,vMapUv,-.9); tx.rgb=mix(tx.rgb,vec3(.098,.120,.042),.30*smoothstep(18.,62.,dc))*(1.-.20*smoothstep(14.,45.,dc)); vec3 fv=normalize(cross(dFdx(vP),dFdy(vP))); float tg=abs(dot(fv,normalize(uCam-vP)));
tx.a*=smoothstep(.12,.34,tg); diffuseColor=vec4(tx.rgb*vec3(.80,.90,.80)*(.30+1.40*vD.g)*mix(vec3(1.),vec3(1.10,1.,.72),rum(vP.xz*.35)),tx.a);`)
      .replace('#include <alphatest_fragment>', 'if(diffuseColor.a<alphaTest) discard; diffuseColor.a=1.;')
      // le due facce si illuminano come il guscio: niente schede piatte
      .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal; float faceDirection=1.;')
      .replace('#include <aomap_fragment>', `float o=vD.r; reflectedLight.indirectDiffuse*=o*o; reflectedLight.indirectSpecular*=o*o*.35; reflectedLight.directSpecular*=o*.16;
{ vec3 L=normalize((viewMatrix*vec4(uSole,0.)).xyz); float w=max(0.,-dot(normal,L)*.6+.25); reflectedLight.directDiffuse=reflectedLight.directDiffuse*mix(.55,1.,o)+diffuseColor.rgb*vec3(1.25,1.15,.35)*w*o*.55; }`)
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

/** Terreno: terra, erba, roccia e lastre mescolate con l'altezza della grana. */
export function materialeTerreno(q: Qualita, pesi: THREE.Texture, lato: number): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  m.onBeforeCompile = (s) => {
    comuni(s); s.uniforms.uPesi = { value: pesi };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; varying vec3 vNm;').replace('#include <begin_vertex>', 'vec3 transformed=position; vP=(modelMatrix*vec4(position,1.)).xyz; vNm=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
precision highp sampler2DArray; uniform sampler2DArray uCol; uniform sampler2DArray uRil; uniform sampler2D uPesi; varying vec3 vP; varying vec3 vNm; float occ; vec4 ril; ${GLSL_FOSCHIA}${GLSL_RUMORE}${GLSL_NORMALE}
float pistaX(float z){ return z>-40.?5.4*smoothstep(2.,-20.,z):5.4+sin((z+40.)*.025)*14.; }
// solchi di carro: x = profondità 0..1, y = pendenza di lato
vec2 solchi(vec2 u){ float w=(rum(u*.21)-.5)*1.1, g=0., p=0.; for(int k=0;k<2;k++){ float c=pistaX(u.y)+(k==1?-4.2*smoothstep(-22.,4.,u.y):.35*smoothstep(-14.,6.,u.y)*4.)+w; float s=u.x-c, a=abs(s)-.74, f=exp(-a*a/.020)*(.45+.55*rum(u*vec2(1.7,.6)+float(k)*9.))*smoothstep(k==1?8.:11.,2.,u.y); if(f>g){ g=f; p=a/.10*f*sign(s); } } return vec2(g,p); }`)
      .replace('#include <map_fragment>', `vec2 u=vP.xz; vec4 w=texture2D(uPesi,u/${lato.toFixed(1)}+.5); float gr=rum(u*1.7)*.6+rum(u*5.3)*.4, la=rum(u*.11), me=rum(u*.43+7.);
vec2 uT=u*.25, uE=u*.36; vec3 cT=texture(uCol,vec3(uT,9.)).rgb; vec4 rT=texture(uRil,vec3(uT,9.));
${q === 'bassa' ? '' : 'float mk=smoothstep(.35,.65,me); vec2 uT2=mat2(.80,.60,-.60,.80)*u*.17+.37; cT=mix(cT,texture(uCol,vec3(uT2,9.)).rgb,mk); vec4 rT2=texture(uRil,vec3(uT2,9.)); rT=mix(rT,rT2,mk);'}
float dl=distance(vP,uCam), lon=smoothstep(14.,55.,dl), zo=rum(u*.021)*.6+rum(u*.063+3.)*.4; cT*=(.88+.20*la)*(.94+.12*me)*vec3(.97,.905,.835); float um=smoothstep(.60,.80,rum(u*.31+11.)*.72+rum(u*1.5)*.28); cT*=mix(vec3(1.),vec3(.70,.69,.70),um*.75);
vec2 so=solchi(u); cT*=1.-.30*so.x; 
vec2 uL=mat2(.6,.8,-.8,.6)*u*.043; vec3 cE=mix(texture(uCol,vec3(uE,10.)).rgb,texture(uCol,vec3(uL,10.)).rgb*.55+vec3(.085,.090,.036)*(.7+.6*me),lon)*mix(vec3(1.10,1.02,.78),vec3(.82,.98,.86),smoothstep(.30,.68,zo))*(.86+.28*rum(u*.17))*mix(vec3(1.18,1.24,1.02),vec3(1.62,1.58,1.22),la); vec4 rE=texture(uRil,vec3(uE,10.)); rE=mix(rE,vec4(.5,.5,.92,.86),lon*.85); rT.rg=mix(rT.rg,vec2(.5),lon*.6);
float fi=rum(u*3.1)*.5+rum(u*9.)*.3+rum(u*21.)*.2; cE=mix(cE,cT*vec3(.92,.96,.66),(1.-w.r)*.55+.22*smoothstep(.45,.75,rum(u*.8+3.))*(1.-lon)); float e=smoothstep(-.46,.46,w.r-.5+(fi-.5)*1.15*(1.-abs(w.r*2.-1.)*.45)+(dot(cE,vec3(.33))-.14)*2.2*w.r);
vec3 c=mix(cT,cE,e); ril=mix(rT,rE,e);
float pz=smoothstep(.70,.52,normalize(vNm).y+(gr-.5)*.10); if(pz>.01){ vec2 ur=abs(vNm.x)>abs(vNm.z)?vP.zy:vP.xy; ur*=vec2(.12,-.12); c=mix(c,texture(uCol,vec3(ur,8.)).rgb*.8,pz); ril=mix(ril,texture(uRil,vec3(ur,8.)),pz); }
if(w.g>.02){ vec2 ul=u*.33; vec4 rl=texture(uRil,vec3(ul,11.)); float l=smoothstep(.35,.6,w.g+(gr-.5)*.5); c=mix(c,texture(uCol,vec3(ul,11.)).rgb,l); ril=mix(ril,rl,l); }
diffuseColor.rgb=c; occ=ril.a*w.b;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(ril.b,.5,1.);')
      .replace('#include <normal_fragment_maps>', 'normal=piega(normal,-vViewPosition,vP.xz*.25,ril.rg,1.35); { vec2 so=solchi(vP.xz)*(1.-smoothstep(25.,60.,distance(vP,uCam))); normal=normalize(normal-(viewMatrix*vec4(so.y*.42,0.,0.,0.)).xyz); }')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=occ; reflectedLight.indirectSpecular*=occ*.4; reflectedLight.directSpecular*=.4; reflectedLight.directDiffuse*=mix(1.,occ,.45);')
      .replace('#include <opaque_fragment>', 'outgoingLight=foschia(outgoingLight,vP);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'terreno-' + q; return m;
}
