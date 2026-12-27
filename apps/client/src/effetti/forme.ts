// Forme disegnate rimaste: archi di lama, crepe, graffi, schegge. Tutte prese da una riserva. Il resto delle magie è fuoco e fumo simulati (magia.ts); dal 27/12 le forme piatte (cerchi, onde, raggiere, teste) non esistono più
// Regola: bordo acceso, centro trasparente, colore saturo, mai bianco (lezioni CO1, CO2).
import * as THREE from 'three';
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
const APERTE: Partial<Record<string, number>> = { lastra: 0.3, artigli: 0.35, arco: 0.5, aura: 0.22 };

// p = avanzamento 0..1. Nei segni a terra uv centrato, v verso "avanti".
const FRAG = {
  // mezzaluna che spazza: u = angolo 0..1, v = dal centro al bordo
  arco: `void main(){ float testa=smoothstep(0.,.45,p)*1.25; float u=vUv.x; float dietro=testa-u-(1.-vUv.y)*.30-pow(vUv.y,14.)*.10; float coda=smoothstep(0.,.20,dietro)*(1.-smoothstep(.1,.85,dietro+p*.35)); float fascia=pow(max(0.,sin(3.1416*u)),.7);
   float r=fbm(vec2(u*9.-p*3.,vUv.y*3.)); float filo=smoothstep(.80,.95,vUv.y)*smoothstep(1.,.965,vUv.y); float velo=pow(vUv.y,3.)*.42*(.35+r); float striature=smoothstep(.55,.8,n(vec2(u*3.,vUv.y*26.)))*pow(vUv.y,2.)*.4;
   float punte=smoothstep(0.,.14,u)*smoothstep(1.,.90,u); float a=(filo*1.15+velo+striature)*coda*punte*(1.-smoothstep(.55,1.,p)); vec3 c=mix(colore2,colore,filo+.4*r);`,
  // spaccatura con luce dentro: cono verso l'alto dell'immagine
  crepa: `void main(){ vec2 q=vec2(vUv.x*2.-1.,vUv.y); float avanza=smoothstep(0.,.16,p); float larg=.05+q.y*.75; float dentro=smoothstep(larg,larg-.22,abs(q.x)); float w=(n(vec2(q.y*7.,1.))-.5)*.30+(n(vec2(q.y*21.,3.))-.5)*.10;
   float c1=abs(q.x-w*q.y); float c2=abs(q.x-q.y*.42-w*.6); float c3=abs(q.x+q.y*.46+w*.7); float cr=min(c1,min(c2+.012,c3+.012)); float sp=.030*(1.-q.y*.55); float linea=smoothstep(sp,sp*.15,cr); float alone=exp(-cr*15.)*.42;
   float m=smoothstep(avanza+.02,avanza-.08,q.y)*smoothstep(0.,.05,q.y)*smoothstep(1.,.85,q.y)*dentro; float raggi=pow(max(0.,sin(atan(q.x,q.y+.02)*22.)),8.)*.16*smoothstep(.1,.5,q.y);
   float spento=1.-smoothstep(.35,1.,p+fbm(q*6.)*.25); float presto=1.-smoothstep(.12,.5,p); float a=(linea*1.25+(alone*1.3+raggi)*presto)*m*spento*(1.-.5*smoothstep(.1,.4,p)); vec3 c=mix(colore2,colore,(linea+alone*.6)*(1.-.75*smoothstep(.15,.55,p)));`,
  // orbita: cerchi sottili come tracce di lama, orientati liberamente
  orbita: `void main(){ vec2 q=vUv*2.-1.; float r=length(q), an=atan(q.y,q.x); float giro=fract(an/(2.*PI)-p*1.7+seme); float coda=pow(giro,1.6)*smoothstep(1.,.90,giro); float testa=smoothstep(.80,.92,giro)*smoothstep(1.,.95,giro); float a=0.; for(int i=0;i<4;i++){ float f=float(i); float R=.93-f*.055-.02*sin(an*2.+f*2.+seme); a+=smoothstep((.016+.006*f)*(.35+.65*smoothstep(1.,.8,giro)),.0,abs(r-R))*(1.-f*.2)*smoothstep(.0,.08,1.-giro-f*.018); } float grana=.55+.45*n(vec2(an*30.,r*40.)); float velo=smoothstep(.62,.95,r)*step(r,.95)*.16;
   a=(a*(grana+testa*.8)+velo)*coda*smoothstep(0.,.08,p)*(1.-smoothstep(.45,1.,p)); vec3 c=mix(colore2,colore,coda);`,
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
  // lampo d'impatto rivolto alla camera: punte irregolari e un nucleo caldo
  stella: `void main(){ vec2 q=vUv*2.-1.; float r=length(q), an=atan(q.y,q.x); float punte=pow(n(vec2(an*3.2+seme,seme)),2.2)*.9+pow(n(vec2(an*9.+seme,2.)),5.)*.8; float lungo=.16+punte*.84*smoothstep(0.,.25,p); float raggi=smoothstep(lungo,lungo*.15,r)*smoothstep(.10,.34,punte+.12); float nucleo=pow(max(0.,1.-r*(2.6+p*5.)),2.);
   float a=(raggi*.95+nucleo*.9)*pow(1.-p,2.); vec3 c=mix(colore2,colore,clamp(raggi*(1.-r)+nucleo,0.,1.));`,
  // segno del taglio sul bersaglio: una riga sottile che si apre e si spegne
  taglio: `void main(){ vec2 q=vUv*2.-1.; float corre=smoothstep(-1.1,1.,-q.x+p*6.-1.); float cu=q.y+(q.x*q.x-.3)*.16; float sp=.075*(1.-q.x*q.x)*(1.-p*.75)+.002; float filo=smoothstep(sp,sp*.1,abs(cu)); float alone=exp(-abs(cu)*16.)*.4*(1.-q.x*q.x); float a=(filo*1.2+alone)*corre*(1.-smoothstep(.35,1.,p))*smoothstep(1.,.8,abs(q.x)); vec3 c=mix(colore2,colore,filo);`,} as const;
export type Forma = keyof typeof FRAG;

const VERT_PIANO = 'varying vec2 vUv; varying vec3 vM; varying float vOcchio; varying float vFronte; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vM=mv.xyz; vOcchio=-mv.z; vFronte=dot(normalize(cameraPosition-(modelMatrix*vec4(0.,0.,0.,1.)).xyz),normalize((modelMatrix*vec4(0.,0.,1.,0.)).xyz)); gl_Position=projectionMatrix*mv; }';
// superfici chiuse: visibile solo il bordo visto di taglio, il centro resta libero
// i segni a terra si avvicinano di 45 cm alla camera solo in profondità: terreno ed erba bassa non li mangiano
/** `asciutto`: un segno a terra si ferma alla riva, non passa sopra l'acqua */
const VERT_TERRA = 'attribute float asciutto; varying float vA; varying vec2 vUv; void main(){ vUv=uv; vA=asciutto; vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; vec4 q=projectionMatrix*vec4(mv.xyz*(1.-.45/length(mv.xyz)),1.); gl_Position.z=q.z/q.w*gl_Position.w; }';
// rivolta alla camera e avvicinata di mezzo metro: il corpo colpito non la nasconde
const VERT_FACCIA = 'varying vec2 vUv; uniform float giro; void main(){ vUv=uv; vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.); float k=length(modelMatrix[0].xyz); vec2 q=(uv*2.-1.)*k; float s=sin(giro),o=cos(giro); c.xyz*=1.-.5/length(c.xyz); c.xy+=vec2(q.x*o-q.y*s,q.x*s+q.y*o); gl_Position=projectionMatrix*c; }';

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
  if (f === 'aura') return lingueDelCorpo();
  if (f === 'orbita') return new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  if (f === 'lastra') return scudoInPezzi();
  if (f === 'artigli') return new THREE.PlaneGeometry(2, 2);
  return new THREE.PlaneGeometry(2, 2, 18, 18).rotateX(-Math.PI / 2).rotateY(Math.PI); // a terra, v verso +Z
}
const A_TERRA = new Set<Forma>(['crepa']); const FACCIA = new Set<Forma>(['stella', 'taglio']);
const QUANTE: Partial<Record<Forma, number>> = { arco: 6, crepa: 14, stella: 6, taglio: 6, lastra: 3, artigli: 3, aura: 5, orbita: 2 };

interface Pezzo { mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; forma: Forma; da: number; durata: number; segui: (() => THREE.Vector3) | null; giraAl: number; raggioDa: number; raggioA: number; alto: number; vola: THREE.Vector3 }
export interface OpzForma { x: number; y: number; z: number; dir?: number; raggio?: number; raggioFinale?: number; alto?: number; durata: number; colore: THREE.Color; colore2: THREE.Color; inclina?: number; rolla?: number; ritardo?: number; segui?: () => THREE.Vector3; giraAl?: number; /** orientamento completo, al posto di dir/inclina/rolla */ verso?: THREE.Quaternion; /** rotazione sullo schermo di stella e taglio */ giro?: number; /** disegno della raggiera: punte, 0 petalo..1 lama, avvitamento, metà apertura */ fiore?: readonly [number, number, number, number]; /** stesso seme = stesso disegno */ seme?: number; /** metri al secondo */ vola?: THREE.Vector3 }

const LONTANO = new THREE.Vector3(0, -999, 0);
const SPENTE = new Set<Forma>(['arco', 'stella', 'artigli', 'orbita', 'aura']);
export class Forme {
  /** con quale grado nascono le prossime forme */ grado = 0; /** 0 = sono di un altro giocatore e chi guarda le ha spente */ mia = 1; /** chi le fa nascere: le forme davanti al suo corpo si aprono */ chi: THREE.Vector3 | null = null;
  private riserva = new Map<Forma, Pezzo[]>(); private attivi: Pezzo[] = []; private tempo = { value: 0 };
  constructor(private scena: THREE.Object3D, private altezza: (x: number, z: number) => number, /** 1 sulla terra, 0 nell'acqua */ private riva: (x: number, z: number) => number = () => 1) {
    // tutto pronto da subito: nessun materiale nasce durante il combattimento (lezione PR4)
    for (const f of Object.keys(FRAG) as Forma[]) { const geo = geometria(f); this.riserva.set(f, Array.from({ length: QUANTE[f] ?? 3 }, () => this.crea(f, geo))); }
  }
  private crea(f: Forma, geo: THREE.BufferGeometry): Pezzo {
    const corpo = f === 'crepa' ? FRAG[f] + 'a*=.74;' : FRAG[f];
    const piano = f !== 'aura' && !FACCIA.has(f) && !A_TERRA.has(f); // chi guarda da vicino o di fronte deve vedere chi attacca: la forma si apre al centro e si dissolve vicino all'occhio
    const occhio = piano ? `(smoothstep(.9,${f === 'artigli' ? '5.5' : '4.0'},vOcchio)${f === 'artigli' ? '*mix(1.,.22+.78*smoothstep(.30,.95,length(vUv*2.-1.)),smoothstep(.0,.6,vFronte))' : ''})` : '1.';
    const mat = new THREE.ShaderMaterial({
      vertexShader: f === 'lastra' ? VERT_LASTRA : f === 'aura' ? VERT_LINGUE : FACCIA.has(f) ? VERT_FACCIA : A_TERRA.has(f) ? VERT_TERRA : VERT_PIANO, fragmentShader: COMUNE + (piano ? 'varying vec3 vM; varying float vOcchio; varying float vFronte;' : f === 'aura' ? 'varying vec3 vM;' : A_TERRA.has(f) ? 'varying float vA;' : '') + corpo + (A_TERRA.has(f) ? 'a*=vA;' : '') + (APERTE[f] ? LIBERA(APERTE[f]!) : '') + (f === 'lastra' ? FINE.replace('veste(c,a,', 'veste(c,a*.62,') : FINE).replace('OCCHIO', occhio),
      uniforms: { colore: { value: new THREE.Color() }, colore2: { value: new THREE.Color() }, p: { value: 0 }, tempo: this.tempo, seme: { value: 0 }, eroe: { value: LONTANO }, giro: { value: 0 }, sec: { value: 1 }, largo: { value: 5 }, fiore: { value: new THREE.Vector4(9, 0, 0, 4) }, ...uniformiVeste() },
      ...FUSIONE, side: THREE.DoubleSide,
    });
    const mia = A_TERRA.has(f) ? geo.clone() : geo; if (mia !== geo) mia.setAttribute('asciutto', new THREE.BufferAttribute(new Float32Array(mia.attributes.position.count).fill(1), 1)); const mesh = new THREE.Mesh(mia, mat); mesh.visible = false; mesh.frustumCulled = false; mesh.renderOrder = 10; this.scena.add(mesh);
    return { mesh, forma: f, da: 0, durata: 1, segui: null, giraAl: 0, raggioDa: 1, raggioA: 1, alto: 1, vola: new THREE.Vector3() };
  }
  /** per la preparazione iniziale: rende tutto visibile un attimo */
  mostraTutto(si: boolean) { for (const r of this.riserva.values()) for (const p of r) p.mesh.visible = si; }
  /** le sagome disegnate (mezzelune, stelle, artigli, anelli di luce) facevano fumetto: non si accendono più (Daniele, 27/12). Restano la terra spaccata e la lastra, che sono materia */
  nasce(f: Forma, o: OpzForma) { if (SPENTE.has(f) || this.mia <= 0) return;
    const r = this.riserva.get(f)!; let p = r.pop(); if (!p) { const i = this.attivi.findIndex((q) => q.forma === f); if (i < 0) return; p = this.attivi.splice(i, 1)[0]; }
    const u = p.mesh.material.uniforms; const spenta = Math.max(o.colore.r, o.colore.g, o.colore.b) < 0.08, grado = spenta ? 0 : this.grado; /* terra bruciata: il grado non la accende */ tingi(grado, o.colore, o.colore2, u.colore.value, u.colore2.value, spenta ? 0 : f === 'aura' ? [1, 1, 1.1, 0.35, 0.3][this.grado] : 1); if (this.grado === 1 && f === 'aura') (u.colore2.value as THREE.Color).multiplyScalar(0.55); vestiUniformi(u, grado); u.eroe.value = this.chi ?? LONTANO; u.seme.value = o.seme ?? Math.random() * 10; u.giro.value = o.giro ?? 0; u.sec.value = o.durata; if (o.fiore) u.fiore.value.fromArray(o.fiore); u.p.value = 0;
    p.da = this.tempo.value + (o.ritardo ?? 0); p.durata = o.durata; p.segui = o.segui ?? null; p.giraAl = o.giraAl ?? 0; p.raggioDa = o.raggio ?? 1; p.raggioA = o.raggioFinale ?? p.raggioDa; p.alto = o.alto ?? p.raggioDa;
    p.mesh.position.set(o.x, o.y, o.z); p.mesh.rotation.set(o.inclina ?? 0, o.dir ?? 0, o.rolla ?? 0, 'YXZ'); if (o.verso) p.mesh.quaternion.copy(o.verso); if (o.vola) p.vola.copy(o.vola); else p.vola.set(0, 0, 0); p.mesh.visible = false;
    if (A_TERRA.has(f)) this.adagia(p, o);
    this.attivi.push(p);
  }
  /** il segno segue il terreno, vertice per vertice */
  private adagia(p: Pezzo, o: OpzForma) {
    const a = p.mesh.geometry.attributes.position as THREE.BufferAttribute, uv = p.mesh.geometry.attributes.uv, c = Math.cos(o.dir ?? 0), s = Math.sin(o.dir ?? 0), R = p.raggioA;
    const su = p.mesh.geometry.attributes.asciutto as THREE.BufferAttribute; p.mesh.material.uniforms.largo.value = R;
    const cono = p.forma === 'crepa';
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
      if (p.forma === 'lastra' || p.forma === 'artigli') p.mesh.scale.setScalar(r);
      if (p.segui) { const q = p.segui(); p.mesh.position.set(q.x, p.mesh.position.y + (q.y - p.mesh.position.y) * 0.5, q.z); }
      if (p.giraAl) p.mesh.rotation.y += p.giraAl * dt; p.mesh.position.addScaledVector(p.vola, dt * (1 - e));
    }
  }
}
