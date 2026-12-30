// Erba a ciuffi: una sola chiamata di disegno. I ciuffi stanno in un tappeto che si ripete attorno al giocatore, diviso in caselle:
// a ogni fotogramma si mandano alla scheda video solo le caselle in vista dove l'erba c'è davvero. Altezza e densità arrivano dal terreno.
import * as THREE from 'three';
import { GLSL_FOSCHIA, GLSL_MACCHIE, GLSL_RUMORE, GLSL_VENTO, uniformi } from './materiali.ts';
import { POSTI, uPesta } from './pesta.ts';
import type { Qualita } from '../grafica/qualita.ts';

/** [ciuffi nel tappeto, raggio in metri, fili per ciuffo, larghezza del filo] */
const QUANTI: Record<Qualita, [number, number, number, number]> = { bassa: [0, 0, 0, 0], media: [30000, 18, 8, 1.3], alta: [84000, 30, 7, 1.35], ultra: [180000, 42, 9, 1.05] };
const CASELLE = 16;

export interface Erba { rete: THREE.Mesh; rileggi(qi: number, qj: number): void; aggiorna(fr: THREE.Frustum, g: { x: number; y: number; z: number }): void }

/** In alta e ultra i tappeti sono due: quello largo ha ciuffi semplici, quello stretto sta sotto gli occhi di chi gioca, è più fitto e ha fili piegati, spighe e fiori. */
const VICINO: Partial<Record<Qualita, [number, number, number, number]>> = { alta: [26000, 12, 9, 0.72], ultra: [52000, 16, 11, 0.62] };

/** Il tappeto di mezzo: dove finiscono i fili comincia questo, ciuffi larghi e radi fino a settanta metri. Senza, il prato finiva di colpo e più in là restava un tappeto da biliardo. */
const MEDIO: Partial<Record<Qualita, [number, number, number, number]>> = { alta: [38000, 64, 6, 4.0], ultra: [52000, 84, 7, 3.6] };

export function creaErba(q: Qualita, pesi: THREE.DataTexture, altezze: THREE.Texture, lato: number): Erba[] {
  return [QUANTI[q], VICINO[q], MEDIO[q]].flatMap((m, i) => (m && m[0] ? [tappeto(q, m, i === 1, i === 2, pesi, altezze, lato)] : []));
}
function tappeto(q: Qualita, [n, raggio, fili, largo]: readonly [number, number, number, number], ricco: boolean, medio: boolean, pesi: THREE.DataTexture, altezze: THREE.Texture, lato: number): Erba {
  let s = medio ? 4177 : ricco ? 1913 : 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  // un ciuffo basso e fitto: ogni filo è un triangolo sottile inclinato, uno su tre è piegato
  const p: number[] = [], t: number[] = [], ix: number[] = [];
  for (let f = 0; f < fili; f++) { const a = f * 2.4 + r(), d = (0.02 + r() * 0.15) * (medio ? 2.6 : 1), l = (0.042 + r() * 0.058) * (medio ? 3.1 : ricco ? 1.9 : q === 'media' ? 1.1 : 1.25), w = (0.0042 + r() * 0.0032) * largo, pg = (0.03 + r() * 0.08) * (medio ? 2 : 1), cx = Math.cos(a) * d, cz = Math.sin(a) * d, o = a + (r() - 0.5) * 1.8, dx = Math.cos(o), dz = Math.sin(o), k = p.length / 3, curvo = ricco ? f % 2 === 0 : false;
    for (const [h, b, g] of (curvo ? [[0, 1, 0], [0.62, 0.8, 0.3], [1, 0, 1]] : [[0, 1, 0], [1, 0, 0.8]]) as [number, number, number][]) for (const sg of b ? [-1, 1] : [0]) { p.push(cx + dx * pg * g - dz * w * b * sg, l * h, cz + dz * pg * g + dx * w * b * sg); t.push(h, f / fili); }
    if (curvo) ix.push(k, k + 1, k + 2, k + 2, k + 1, k + 3, k + 2, k + 3, k + 4); else ix.push(k, k + 1, k + 2); }
  if (!medio) { const k = p.length / 3; const una = !ricco && q !== 'media'; for (let i = 0; i < (una ? 3 : 4); i++) { const a = i * (una ? 2.0944 : 1.5708), l = una ? 0.025 : 0.0125; p.push(0.03 + Math.cos(a) * l, 0.115 + Math.sin(a) * 0.006, Math.sin(a) * l); t.push(0.9, 2); } ix.push(k, k + 2, k + 1); if (ricco) ix.push(k, k + 3, k + 2); }
  if (ricco) { const k = p.length / 3; for (const [x, y, u] of [[-0.0016, 0, 0], [0.0016, 0, 0], [0.012, 0.205, 1], [0.006, 0.185, 1], [0.0185, 0.215, 1], [0.021, 0.272, 1]]) { p.push(x, y, 0.02); t.push(u, x > 0.004 && y > 0.18 && x !== 0.012 ? 4 : 3); } ix.push(k, k + 1, k + 2, k + 3, k + 4, k + 5); } // stelo con la spiga: si alza solo in qualche ciuffo // corolla: si apre solo in qualche ciuffo
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, k) => (k % 3 === 1 ? 1 : 0)), 3)); g.setIndex(ix);
  // ciuffi già in ordine di casella
  const C2 = CASELLE * CASELLE, per = Math.floor(n / C2), passo = raggio * 2 / CASELLE, tutti = new Float32Array(per * C2 * 4);
  for (let c = 0; c < C2; c++) for (let k = 0; k < per; k++) { const i = (c * per + k) * 4; tutti[i] = ((c % CASELLE) + r()) * passo; tutti[i + 1] = (Math.floor(c / CASELLE) + r()) * passo; tutti[i + 2] = r() * 6.283; tutti[i + 3] = r(); }
  const ist = new THREE.InstancedBufferAttribute(new Float32Array(tutti.length), 4); ist.setUsage(THREE.DynamicDrawUsage); g.setAttribute('ist', ist); g.instanceCount = 0;
  let prima = '';
  // dove può esserci erba: griglia grossa (4 m) ricavata dai pesi del suolo
  const N = pesi.image.width, G = 128, passoG = N / G, ce = new Uint8Array(G * G), d = pesi.image.data as Uint8Array;
  /** Rilegge un quadrato della carta (ce ne sono 8 per lato). */
  const rileggi = (qi: number, qj: number) => { const l = N / 8, g = G / 8; for (let j = 0; j < g; j++) ce.fill(0, (qj * g + j) * G + qi * g, (qj * g + j) * G + (qi + 1) * g); for (let j = qj * l; j < (qj + 1) * l; j++) for (let i = qi * l; i < (qi + 1) * l; i++) if (d[(j * N + i) * 4] > 70 && d[(j * N + i) * 4 + 1] < 60) ce[Math.floor(j / passoG) * G + Math.floor(i / passoG)] = 1; prima = ''; };
  const giro = (v: number, n: number) => ((v % n) + n) % n; // la carta scorre con l'eroe: oltre il bordo si ricomincia dall'altra parte
  const erbaIn = (x0: number, z0: number, l: number) => { const k = G / lato, a = Math.floor((x0 + lato / 2) * k), b = Math.floor((x0 + l + lato / 2) * k), c = Math.floor((z0 + lato / 2) * k), e = Math.floor((z0 + l + lato / 2) * k); for (let j = c; j <= e; j++) for (let i = a; i <= b; i++) if (ce[giro(j, G) * G + giro(i, G)]) return true; return false; };

  const m = new THREE.MeshLambertMaterial({ fog: false, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, uniformi, { uPesi: { value: pesi }, uAlt: { value: altezze }, uPesta });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 ist; uniform sampler2D uPesi,uAlt; uniform vec4 uPesta[${POSTI}]; uniform vec3 uGiocatore; uniform vec3 uCam; uniform vec3 uSole; varying vec3 vP; varying vec4 vE; varying vec2 vL; varying vec2 vAn; ${GLSL_VENTO}${GLSL_RUMORE}`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(vec3(sin(ist.z*3.)*.42,1.,cos(ist.z*3.)*.42));')
      .replace('#include <begin_vertex>', `vAn=vec2(0.); float R=${raggio.toFixed(1)}; vec2 c=uGiocatore.xz; vec2 q=mod(ist.xy-c,2.*R)-R; vec2 b=c+q; vec4 w=texture2D(uPesi,b/${lato.toFixed(1)}+.5); float mac=rum(b*.55)*.6+rum(b*1.9)*.4, fine=rum(b*4.3);
float cu=${VICINO[q] ? 'rum(b*1.7+3.)*.58+rum(b*4.3)*.42' : 'mac'}, ai=smoothstep(.985,.80,w.b)*smoothstep(.22,.50,w.b)*step(.08,w.r)*mix(.25,1.,smoothstep(26.,38.,length(b+vec2(0.,6.)))); // cu: gli stessi cuscini del suolo; ai: attorno a tronchi, massi e casse l'erba non si calpesta
float viva=smoothstep(.06,.58,w.r+(mac-.5)*.36+(fine-.5)*.36+ai*.45)*smoothstep(.16,.36,cu+ai*.3)*step(w.g,.2); float dd=length(q)/R; float sc=(1.-smoothstep(${ricco ? '.60' : medio ? '.50' : '.42'},1.,dd))*(.50+.65*ist.w)*(.55+.45*viva)*(.62+.95*mac)*(1.+.75*smoothstep(.56,.84,mac)*smoothstep(.5,.9,w.r))*(1.12+.55*ai); if(ist.w>viva*(1.-.72*smoothstep(${ricco ? '.62' : medio ? '.45' : '.40'},.98,dd))) sc=0.; /* verso il bordo i ciuffi sono sempre più radi e bassi: il prato folto non finisce di colpo */${medio ? ' sc*=smoothstep(9.,19.,length(q))*(.62+.6*fine); ' : !ricco && VICINO[q] ? ' sc*=max(smoothstep(5.,11.,length(q)),step(fract(ist.w*31.7),.25)); /* sotto gli occhi c\'è il tappeto fitto: i fili larghi di questo restano lontani */' : ''}
float ca=cos(ist.z),sa=sin(ist.z); float gf=smoothstep(.55,.64,rum(b*.17+9.)*.75+rum(b*.6)*.25); float fi=step(1.-.66*gf*(1.-.72*antichi(b)),fract(ist.w*41.7+ist.z))*step(.6,w.r)*step(.02,w.a); vL=(position.xz-vec2(.03,0.))/.0125; float hc=fract(ist.w*13.7), al=max(erbaAlta(b)*smoothstep(.55,.95,w.r),.42*ai)*(.45+.9*fract(ist.w*17.3))${medio ? '*.5' : ''}; vAn.x=antichi(b); vec2 vs=normalize(b-uCam.xz+1e-4); vAn.y=pow(max(0.,dot(vs,normalize(uSole.xz+1e-4))),2.)*(1.05-uSole.y)*uv.x; bool co=uv.y>1.5&&uv.y<2.5, sp=uv.y>2.5; vec3 transformed=position*vec3(1.+.8*dd+.25*al,(1.+3.1*al)*mix(.78,1.75,hc*hc*hc),1.+.8*dd+.25*al)*sc; transformed.xz+=normalize(position.xz+1e-4)*uv.x*uv.x*al*.15; if(sp) transformed=sc>0.?position*vec3(1.,.75+.6*hc+.9*al,1.)*step(.86,fract(ist.w*61.3))*step(.35,w.r)+vec3(uv.x*uv.x*.05,0.,0.):vec3(0.); if(co){ transformed=sc>0.?position*(1.2+.8*ist.w)*fi:vec3(0.); float l_=1.75+1.9*dd*dd; transformed.xz=(transformed.xz-vec2(.03,0.))*l_+vec2(.03,0.); transformed.y+=(vL.x*(fract(ist.w*57.3)-.5)+vL.y*(fract(ist.w*91.7)-.5))*.022*l_-.012*dot(vL,vL)*l_*step(.5,fract(ist.w*13.1)); } transformed.xz=mat2(ca,sa,-sa,ca)*transformed.xz;
float dc=distance(b,uCam.xz), L=min(mix(.23,1.3,smoothstep(4.5,10.,length(q))),mix(.20,1.3,smoothstep(5.5,11.,dc))), pe=0.; vec2 fuori=vec2(0.); for(int i=0;i<${POSTI};i++){ vec4 t=uPesta[i]; if(t.w>0.){ vec2 v_=b-t.xy; float m_=length(v_), k_=t.w*(1.-smoothstep(t.z*.65,t.z*1.25,m_)); if(k_>pe){ pe=k_; fuori=v_/max(m_,.1); } } } // dove si combatte e davanti alla camera l'erba non passa la caviglia; sotto i corpi è schiacciata
transformed.y=L*(1.-exp(-max(transformed.y,0.)/L))*(1.-.76*pe)*smoothstep(1.3,2.4,dc); transformed.xz+=fuori*uv.x*pe*.09;
transformed.xz+=b; transformed.y+=texture2D(uAlt,b/${lato.toFixed(1)}+.5).r-.012;
vec2 vg=transformed.xz-uGiocatore.xz; float pie=(1.-smoothstep(.25,.75,length(vg)))*uv.x; transformed.xz+=normalize(vg+1e-4)*pie*.18; transformed.y-=pie*.10*(1.+al); transformed+=vento(transformed,uv.x*uv.x*(.10+.16*al)); vP=transformed; vE=vec4(sp?(uv.y>3.5?6.:5.+.5*uv.x):co?2.+floor(fract(rum(b*.09+4.)*1.9+ist.w*.25)*3.):uv.x,min(1.,fract(ist.w*7.3)*(1.-.25*al)+.40*al*step(.45,fract(ist.w*29.1))),${VICINO[q] ? 'smoothstep(.30,.70,rum(b*.42+71.)*.7+rum(b*1.6)*.3)' : 'smoothstep(.3,.7,mac)'},w.b);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP; varying vec4 vE; varying vec2 vL; varying vec2 vAn; ${GLSL_FOSCHIA}${GLSL_RUMORE}${GLSL_MACCHIE}`)
      .replace('#include <map_fragment>', `bool co=vE.x>1.5&&vE.x<4.5; if(co&&length(vL)>.42+.36*abs(cos(atan(vL.y,vL.x)*2.5))) discard; vec3 a=mix(vec3(.108,.138,.038),vec3(.205,.235,.066),vE.y); a=mix(a,vec3(.235,.222,.108),smoothstep(.86,1.,vE.y)); a=mix(a,mix(vec3(.150,.132,.078),vec3(.265,.235,.150),vE.y),vAn.x*.85); a*=mix(mix(vec3(.80,1.,.86),vec3(1.20,1.06,.78),vE.z),vec3(1.),vAn.x); a*=vec3(1.01,.905,1.17); { float dv=distance(vP,uCam), k=smoothstep(14.,34.,dv); a*=mix(vec3(1.),macchie(vP.xz),k); ${medio ? 'float lu=dot(a,vec3(.3,.6,.1)); a=mix(a,lu*vec3(1.02,1.03,.46),.6)*mix(.86,1.02,smoothstep(20.,60.,dv)); ' : ''}} float ombra=mix(.30,1.,smoothstep(.15,.92,vE.w)); /* accanto a tronchi e sassi la luce del cielo arriva meno */ diffuseColor.rgb=vE.x>4.5?mix(vec3(.17,.17,.06),vec3(.36,.29,.15),step(5.8,vE.x))*(.75+.5*vE.y):co?(vE.x<2.5?vec3(.43,.41,.33) /* al sole diventava bianco puro: pezzetti di carta sparsi sul prato (29/12) */:vE.x<3.5?vec3(.80,.50,.05):vec3(.36,.24,.62)):a*${medio ? 'mix(.62+.48*vE.x,.95,smoothstep(26.,64.,distance(vP,uCam)))' : '(.24+.86*vE.x)'}*ombra*(1.+vec3(1.9,1.65,.75)*vAn.y); if(co){ float d_=length(vL), g_=atan(vL.y,vL.x)*2.5, p_=abs(cos(g_)); diffuseColor.rgb*=mix(.52,1.08,smoothstep(.20,.75,d_))*mix(.70,1.,smoothstep(.12,.60,p_))*(.90+.10*cos(g_*8.)); if(d_<.20) diffuseColor.rgb=mix(vec3(.30,.17,.02),vec3(.60,.40,.06),smoothstep(.20,.05,d_)); } /* petali con la base in ombra e la nervatura, larghi 4-7 centimetri: tinta unita e il doppio larghi parevano adesivi */`)
      .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal; float faceDirection=1.;')
      .replace('#include <opaque_fragment>', 'outgoingLight=foschia(outgoingLight,vP);\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => `erba-${q}-${raggio}-${ricco}-${medio}`; // i due tappeti hanno numeri diversi scritti nel programma: senza questo three ne farebbe uno solo per tutti e due
  const e = new THREE.Mesh(g, m); e.frustumCulled = false; e.receiveShadow = true; e.matrixAutoUpdate = false; e.name = 'erba';
  const sf = new THREE.Sphere(), viste = new Uint8Array(C2);
  return { rete: e, rileggi, aggiorna(fr, gio) {
    let k = 0, chiave = Math.floor(gio.x / 2) + ',' + Math.floor(gio.z / 2) + ' '; const D = 2 * raggio, da = (ricco ? 0.62 : medio ? 0.45 : 0.4) * raggio, fino = 0.98 * raggio, buco = medio ? 7.5 : 0;
    for (let c = 0; c < C2; c++) { // la casella può stare a cavallo del bordo del tappeto: si guarda dove cade il suo centro
      const x0 = (c % CASELLE) * passo, z0 = Math.floor(c / CASELLE) * passo, qx = ((x0 + passo / 2 - gio.x) % D + D) % D - raggio, qz = ((z0 + passo / 2 - gio.z) % D + D) % D - raggio, cx = gio.x + qx, cz = gio.z + qz;
      const bordo = Math.max(Math.abs(qx), Math.abs(qz)) > raggio - passo / 2; let v = 0;
      if (!bordo && Math.hypot(qx, qz) - passo * 0.71 < raggio && erbaIn(cx - passo / 2, cz - passo / 2, passo)) { sf.center.set(cx, gio.y, cz); sf.radius = passo * 0.8 + 1.5; if (fr.intersectsSphere(sf)) v = 1; } viste[c] = v; chiave += v; }
    if (chiave === prima) return; prima = chiave; const arr = ist.array as Float32Array;
    for (let c = 0; c < C2; c++) if (viste[c]) { // ciuffo per ciuffo: dove il suolo è terra o pietra non si manda niente
      const x0 = (c % CASELLE) * passo, z0 = Math.floor(c / CASELLE) * passo, ox = gio.x + ((x0 + passo / 2 - gio.x) % D + D) % D - raggio - passo / 2 - x0, oz = gio.z + ((z0 + passo / 2 - gio.z) % D + D) % D - raggio - passo / 2 - z0;
      for (let j = c * per * 4, f = j + per * 4; j < f; j += 4) { const i = giro(Math.floor((tutti[j] + ox + lato / 2) * N / lato), N), h = giro(Math.floor((tutti[j + 1] + oz + lato / 2) * N / lato), N); const q4 = (h * N + i) * 4; if (d[q4] < 26 || d[q4 + 1] > 60) continue; const dg = Math.hypot(tutti[j] + ox - gio.x, tutti[j + 1] + oz - gio.z); if (dg < buco) continue; const m = (dg - 3 - da) / (fino - da); if (m > 0 && tutti[j + 3] > (m >= 1 ? 0.28 : 1 - 0.72 * m * m * (3 - 2 * m))) continue; /* lo stesso diradarsi del programma: chi lì sarebbe alto zero non parte nemmeno (3 m di margine: l'elenco si rifà ogni 2 m di strada) */ arr[k * 4] = tutti[j]; arr[k * 4 + 1] = tutti[j + 1]; arr[k * 4 + 2] = tutti[j + 2]; arr[k * 4 + 3] = tutti[j + 3]; k++; } }
    ist.clearUpdateRanges(); ist.addUpdateRange(0, k * 4); ist.needsUpdate = true; g.instanceCount = k; e.visible = k > 0; } };
}
