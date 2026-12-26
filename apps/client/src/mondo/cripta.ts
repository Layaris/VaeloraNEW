// La Cripta di Lumeria vista da dentro. Stesso contratto del mondo aperto (Mondo), ma niente cielo né terreno: tre sale di pietra, sedici bracieri e una lama di luce.
// La luce del fuoco sulla pietra non costa luci vere: ogni vertice somma i bracieri della sua sala e la direzione da cui arrivano, il rilievo la usa punto per punto. Le luci vere (poche) servono solo a personaggi e mostri.
import * as THREE from 'three';
import { altezzaCripta, BRACIERI_CRIPTA, CENTRO_CUSTODE, PORTE_CRIPTA, SALE_CRIPTA, soffittoCripta, TRONO } from '@vaelora/mappe';
import { caricaModello } from '../grafica/carica.ts';
import { LIVELLI, type Qualita } from '../grafica/qualita.ts';
import { creaFuocoCampo } from './fuoco-campo.ts';
import { caricaStrati, DIR_SOLE, GLSL_RUMORE, materialeMondo, rilieviFini, uniformi } from './materiali.ts';
import { scomponi, type Mondo } from './index.ts';

const N = BRACIERI_CRIPTA.length, LUCI: Record<Qualita, number> = { bassa: 1, media: 2, alta: 3, ultra: 4 };
/** la sala di ogni braciere: la sua luce esce appena dai portali, mai attraverso i muri */
const STANZE = BRACIERI_CRIPTA.map(([x, , z]) => { const s = SALE_CRIPTA.find((q) => x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1)!; return new THREE.Vector4(s.z0, s.z1, 0, 0); });

function pietraCripta(q: Qualita, fuochi: { value: THREE.Vector4[] }) {
  const m = materialeMondo(q), base = m.onBeforeCompile, THREEC = THREE.ShaderChunk;
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r); s.uniforms.uFuochi = fuochi; s.uniforms.uStanze = { value: STANZE };
    s.vertexShader = s.vertexShader.replace('varying vec2 vU;', `uniform vec4 uFuochi[${N}]; uniform vec4 uStanze[${N}]; varying vec3 vDaF; varying float vF; varying float vPil; varying vec2 vU;`)
      .replace('vP=pm.xyz;', `vP=pm.xyz; { float su=step(0.,vP.z), r=mix(1.25,.85,su); vec2 c=vec2(sign(vP.x)*mix(8.6,6.,su),su>.5?17.+8.*clamp(floor((vP.z-17.)/8.+.5),0.,2.):-43.5+7.5*clamp(floor((vP.z+43.5)/7.5+.5),0.,2.)); vPil=step(distance(vP.xz,c),r*1.5)*step(.06,vP.y)*step(vP.y,mix(7.4,4.55,su)); } /* fa parte di un pilastro (PILASTRI_CRIPTA) */ vDaF=vec3(0.); vF=0.; { vec3 nm=normalize(mat3(modelMatrix)*normal); for(int i=0;i<${N};i++){ vec3 d=uFuochi[i].xyz+vec3(0.,.55,0.)-vP; float l=length(d), st=smoothstep(uStanze[i].x-4.5,uStanze[i].x+.5,vP.z)*smoothstep(uStanze[i].y+4.5,uStanze[i].y-.5,vP.z); if(st<=0.||l>17.) continue; d/=l; float a=uFuochi[i].w*st*(1.-smoothstep(9.,17.,l))/(1.+.13*l*l)*(.30+.70*max(dot(nm,d),0.)); vF+=a; vDaF+=d*a; } }`);
    s.fragmentShader = s.fragmentShader.replace('varying vec2 vU;', 'varying vec3 vDaF; varying float vF; varying float vPil; varying vec2 vU;')
      .replace('diffuseColor.rgb=cc; occ=', `if(vPil>.5){ /* il pilastro tra la camera e chi gioca si apre: la camera non deve saltare in avanti a ogni pilastro */ vec3 e=uGiocatore+vec3(0.,1.05,0.), ab=uCam-e; float t=dot(vP.xz-e.xz,ab.xz)/max(dot(ab.xz,ab.xz),.01), d=length(vP.xz-e.xz-ab.xz*clamp(t,0.,1.)), lim=mix(1.4,3.2,smoothstep(.18,.62,t)), vis=t>.05?smoothstep(lim*.82,lim,d):1.; vis=min(vis,smoothstep(1.8,2.3,distance(vP.xz,uCam.xz))); if(vis<.998&&vis<fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))+.002) discard; } if(vS==13||vS==3){ float l=dot(cc,vec3(.30,.55,.15)), li=smoothstep(.56,.74,rum(vP.xz*.55+vP.y*.8)*.6+rum(vP.zx*2.7+vP.y*2.1)*.4); cc=mix(cc,l*mix(vec3(.90,.97,1.08),vec3(.74,.96,.80),li*.7),.80)*mix(.92,.70,li); } diffuseColor.rgb=cc; occ=`) // pietra di sotterraneo: grigia e fredda, con chiazze di lichene. Il caldo lo porta solo il fuoco
      .replace('#include <lights_fragment_begin>', THREEC.lights_fragment_begin.replaceAll('NUM_POINT_LIGHTS > 0', '0 > 1')) // le luci vere qui conterebbero due volte
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{ vec3 L=normalize((viewMatrix*vec4(vDaF+vec3(0.,1e-4,0.),0.)).xyz), V=normalize(vViewPosition), H=normalize(L+V); float dr=clamp(length(vDaF)/max(vF,1e-4),0.,1.), nl=max(dot(normal,L),0.), k=vF*mix(.62,.26+1.05*nl,dr)*mix(.35,1.,occ), tr=.93+.07*sin(uTempo*6.1+vP.x*.7)*sin(uTempo*9.7+vP.z*.6);
vec3 caldoF=mix(vec3(1.,.36,.095),vec3(1.,.60,.27),smoothstep(.15,1.6,vF)); reflectedLight.directDiffuse+=diffuseColor.rgb*caldoF*k*5.2*tr; reflectedLight.directSpecular+=caldoF*vF*(pow(max(dot(normal,H),0.),14.)*.16+pow(max(dot(normal,H),0.),60.)*.55*max((vec4(normal,0.)*viewMatrix).y,0.))*nl*occ*(1.-roughnessFactor*.6);
// la lama di luce che scende dall'occhio della cupola
float rc=length(vP.xz-vec2(${CENTRO_CUSTODE.x.toFixed(1)},${CENTRO_CUSTODE.z.toFixed(1)})), nu=max((vec4(normal,0.)*viewMatrix).y,0.), oc=smoothstep(3.1,1.5,rc+.7*(rum(vP.xz*1.7)-.5)); reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.62,.80,1.)*(oc*nu*3.4+.34*exp(-max(rc-1.5,0.)*.22)*step(rc,12.)*(.4+.6*max(dot(normal,normalize((viewMatrix*vec4(${CENTRO_CUSTODE.x.toFixed(1)}-vP.x,1.2-vP.y,${CENTRO_CUSTODE.z.toFixed(1)}-vP.z,0.)).xyz)),0.)))*mix(.3,1.,occ); }`);
  };
  m.customProgramCacheKey = () => 'cripta2-' + q; return m;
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
  for (const [x, z, r0, r1, quanti, colore] of [[CENTRO_CUSTODE.x, CENTRO_CUSTODE.z, 3.35, 4.7, 24, '.20,.62,1.'], [TRONO.x, -39.2, 3.0, 4.4, 20, '1.,.30,.06']] as const) {
    const ge = new THREE.RingGeometry(r0, r1, 64, 1).rotateX(-Math.PI / 2).translate(x, altezzaCripta(x, z) + 0.035, z), m = velo('varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', `varying vec3 vP; uniform float uTempo; ${GLSL_RUMORE}
float seg(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,e=b-a; return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.)); }
void main(){ vec2 p=vP.xz-vec2(${x.toFixed(1)},${z.toFixed(1)}); float r=length(p), a=atan(p.x,p.y)/6.28318*${quanti}., id=floor(a); vec2 u=vec2((fract(a)-.5)*6.28318*r/${quanti}.,(r-${((r0 + r1) / 2).toFixed(2)})); float h=${((r1 - r0) / 2 * 0.62).toFixed(3)}, w=h*.52, d=9.;
 d=min(d,seg(u,vec2(-w*(cas(vec2(id,1.))-.3),-h),vec2(w*(cas(vec2(id,2.))-.5),h))); for(int k=0;k<3;k++){ float f=float(k), y=mix(-h,h,(f+.5)/3.+.12*(cas(vec2(id,f+9.))-.5)); if(cas(vec2(id,f+20.))>.28) d=min(d,seg(u,vec2(-w*step(.4,cas(vec2(id,f+3.))),y),vec2(w*step(.35,cas(vec2(id,f+5.))),y+h*.55*(cas(vec2(id,f+7.))-.5)))); }
 d=min(d,min(abs(r-${(r0 + 0.10).toFixed(2)}),abs(r-${(r1 - 0.10).toFixed(2)}))); float vi=.45+.55*sin(uTempo*.9-id*.52)*.5+.25, co=smoothstep(.030,.008,d), al=exp(-d*15.)*.34, ro=smoothstep(.22,.55,rum(vP.xz*3.1)*.7+rum(vP.xz*11.)*.3); gl_FragColor=vec4(vec3(${colore})*(co*1.5*ro+al)*vi*.62,1.);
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
    gruppo, /** chi tiene i suoni si mette qui */ avvisa: undefined as undefined | ((x: number, y: number, z: number) => void), chiuso: (id: string) => (tutti.get(id)?.t ?? 9) < 1.6,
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

/** Riflessi: una stanza buia con il pavimento fioco e qualche fuoco intorno, così metallo e cuoio non diventano neri. */
function ambiente(renderer: THREE.WebGLRenderer) {
  const s = new THREE.Scene(), usati: { dispose(): void }[] = [], pezzo = (g: THREE.BufferGeometry, r: number, v: number, b: number, x = 0, y = 0, z = 0) => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(r, v, b), side: THREE.DoubleSide }), o = new THREE.Mesh(g, m); o.position.set(x, y, z); s.add(o); usati.push(g, m); };
  pezzo(new THREE.SphereGeometry(60, 24, 16), 0.040, 0.046, 0.062); pezzo(new THREE.CircleGeometry(40, 24).rotateX(-Math.PI / 2), 0.085, 0.055, 0.036, 0, -8); for (let k = 0; k < 6; k++) pezzo(new THREE.SphereGeometry(2.2, 10, 8), 6.5, 2.4, 0.62, Math.sin(k * 1.047) * 24, -1 + (k % 2) * 3, Math.cos(k * 1.047) * 24); pezzo(new THREE.SphereGeometry(5, 12, 8), 0.7, 0.9, 1.3, 0, 34, 0);
  const p = new THREE.PMREMGenerator(renderer), tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; const t = p.fromScene(s, 0.03, 0.1, 200).texture; renderer.toneMapping = tm; p.dispose(); for (const u of usati) u.dispose(); return t;
}

export type Sigilli = ReturnType<typeof creaSigilli>;

export async function creaCripta(scena: THREE.Scene, opz: { qualita: Qualita; renderer: THREE.WebGLRenderer; avanzamento?: (f: number) => void; /** sigilli ancora chiusi */ chiuse?: readonly string[] }): Promise<Mondo & { sigilli: Sigilli }> {
  const { qualita: q, renderer } = opz, filtro = Math.min(LIVELLI[q].anisotropia, renderer.capabilities.getMaxAnisotropy()), file = `cripta_l${q === 'bassa' ? 1 : 0}.glb`; let fatti = 0; const avanza = <T>(p: Promise<T>) => p.then((v) => { opz.avanzamento?.(++fatti / 2); return v; });
  const [, mod] = await Promise.all([avanza(caricaStrati(filtro)), avanza(caricaModello('/modelli/edifici/' + file))]); const pezzi = scomponi(mod.scene, file), radice = new THREE.Group(); radice.name = 'cripta'; scena.add(radice);
  const L = 128, quote = new Float32Array(L * L); for (let j = 0; j < L; j++) for (let i = 0; i < L; i++) quote[j * L + i] = altezzaCripta(((i + 0.5) / L - 0.5) * 512, ((j + 0.5) / L - 0.5) * 512); // il piede dei muri si scurisce da questa quota
  const alt = new THREE.DataTexture(quote, L, L, THREE.RedFormat, THREE.FloatType); alt.needsUpdate = true; uniformi.uAlt.value = alt;
  // buio di sotterraneo: le luci scritte a mano nei materiali quasi si spengono, la foschia è nera e azzurra, una bruma bassa copre i piedi delle cose
  uniformi.uLuce.value.setRGB(0.13, 0.165, 0.24); uniformi.uNotte.value = 0; uniformi.uCrep.value = 0; uniformi.uCoperto.value = 0; uniformi.uPioggia.value = 0; uniformi.uBagnato.value = 0.55; uniformi.uNebbia.value.set(0.020, 0.024, 0.034, 0.013); uniformi.uFoschia.value.setRGB(0.012, 0.016, 0.026); uniformi.uFoschiaSole.value.setRGB(0.014, 0.017, 0.026); uniformi.uBruma.value.set(0.040, 0.046, 0.060, 0.42); uniformi.uVento.value.w = 0; DIR_SOLE.set(0.16, 0.97, 0.18).normalize();
  scena.background = new THREE.Color(0, 0, 0); scena.fog = new THREE.FogExp2(new THREE.Color(0.020, 0.024, 0.034), 0.013); const amb = ambiente(renderer); scena.environment = amb; scena.environmentIntensity = 1;
  const fuochi = { value: BRACIERI_CRIPTA.map(([x, y, z]) => new THREE.Vector4(x, y, z, 1)) }, pietra = pietraCripta(q, fuochi), sale: THREE.Mesh[] = []; for (const [nome, g] of pezzi) { if (nome === 'cripta_sigillo') continue; const m = new THREE.Mesh(g, pietra); m.name = nome; m.receiveShadow = true; m.matrixAutoUpdate = false; radice.add(m); sale.push(m); }
  const fiamme = BRACIERI_CRIPTA.map(([x, y, z], k) => { const f = creaFuocoCampo(q); f.gruppo.position.set(x, y - 0.10, z); f.gruppo.rotation.y = k * 1.7; f.gruppo.scale.setScalar(k >= 14 ? 1.25 : 1.02); radice.add(f.gruppo); return f; });
  const lama = creaLama(q), segni = creaSegni(), sigilli = creaSigilli(pezzi.prendi('cripta_sigillo'), pietra); radice.add(lama.gruppo, segni.gruppo, sigilli.gruppo); for (const p of PORTE_CRIPTA) if (!opz.chiuse?.includes(p.id)) sigilli.apri(p.id, true);
  // luce dall'alto, fioca: serve solo a dare un'ombra sotto i piedi. Dentro la lama di luce diventa forte e fredda
  const sole = new THREE.DirectionalLight(new THREE.Color(0.62, 0.74, 1), 0.5); sole.castShadow = true; const chiarore = new THREE.AmbientLight(new THREE.Color(0.25, 0.47, 0.90), 0.86); radice.add(sole, sole.target, chiarore);
  const vive = Array.from({ length: LUCI[q] }, () => { const l = new THREE.PointLight(new THREE.Color(1, 0.50, 0.19), 0, 16, 1.35); l.position.set(0, -50, 0); radice.add(l); return { l, di: -1, k: 0 }; });
  const cam = new THREE.Vector3(), cen = new THREE.Vector3(), dx = new THREE.Vector3(1, 0, 0).cross(DIR_SOLE).normalize(), dy = new THREE.Vector3().crossVectors(DIR_SOLE, dx).normalize(); let vivo = true;
  const libero = (x: number, y: number, z: number) => { const s = soffittoCripta(x, z); return s > 0 && !PORTE_CRIPTA.some((p) => Math.abs(z - p.z) < 0.45 && Math.abs(x - p.x) < 2.2 && sigilli.chiuso(p.id)) && !(z < -48.7 && Math.abs(x) < 2.4 && y < 7.5) && y < s - 0.25 && y > altezzaCripta(x, z) + 0.25; };
  return {
    sole, sigilli, puntiFuoco: BRACIERI_CRIPTA.map(([x, y, z]) => new THREE.Vector3(x, y, z)), pronto: async () => { if (q !== 'bassa') await rilieviFini(filtro, () => vivo); },
    aggiorna(dt, tempo, camera, g) {
      uniformi.uTempo.value = tempo; uniformi.uGiocatore.value.set(g.x, g.y, g.z); camera.updateMatrixWorld(); cam.setFromMatrixPosition(camera.matrixWorld); uniformi.uCam.value.copy(cam); uniformi.uPiano.value = altezzaCripta(g.x, g.z) * 0.9;
      BRACIERI_CRIPTA.forEach((_, k) => { fuochi.value[k].w = (k >= 14 ? 1.25 : 1) * (0.92 + 0.06 * Math.sin(tempo * 7.7 + k * 2.1) + 0.05 * Math.sin(tempo * 12.9 + k * 4.7)); });
      const lontano = (k: number) => Math.hypot(BRACIERI_CRIPTA[k][0] - g.x, BRACIERI_CRIPTA[k][2] - g.z) + (g.z < STANZE[k].x - 1 || g.z > STANZE[k].y + 1 ? 30 : 0), vicini = BRACIERI_CRIPTA.map((_, k) => k).filter((k) => lontano(k) < 22).sort((a, b) => lontano(a) - lontano(b)).slice(0, vive.length);
      for (const v of vive) { const tiene = vicini.includes(v.di); v.k = Math.max(0, Math.min(1, v.k + (tiene ? dt : -dt) / 0.6)); if (v.k === 0 && !tiene) { v.di = vicini.find((k) => !vive.some((w) => w.di === k)) ?? -1; if (v.di >= 0) { const [x, y, z] = BRACIERI_CRIPTA[v.di]; v.l.position.set(x, y + 0.8, z); } } v.l.intensity = v.di < 0 ? 0 : 42 * v.k * fuochi.value[v.di].w; }
      const nella = 1 - THREE.MathUtils.smoothstep(Math.hypot(g.x - CENTRO_CUSTODE.x, g.z - CENTRO_CUSTODE.z), 1.4, 3.4); sole.intensity = 0.55 + 2.3 * nella;
      const c = sole.shadow.camera, texel = (c.right - c.left) / sole.shadow.mapSize.x || 0.04; cen.set(g.x, g.y, g.z); const a = Math.round(cen.dot(dx) / texel) * texel - cen.dot(dx), b = Math.round(cen.dot(dy) / texel) * texel - cen.dot(dy); cen.addScaledVector(dx, a).addScaledVector(dy, b); sole.target.position.copy(cen); sole.position.copy(cen).addScaledVector(DIR_SOLE, 60); sole.updateMatrixWorld(); sole.target.updateMatrixWorld();
      // si disegnano la sala dove sta la camera e quelle che si vedono dai portali: le altre due non servono
      for (const m of sale) { const s = m.geometry.boundingBox!; m.visible = cam.z > s.min.z - 52 && cam.z < s.max.z + 52; } for (const f of fiamme) f.aggiorna(tempo, cam); sigilli.aggiorna(dt); lama.gruppo.visible = Math.abs(cam.z - CENTRO_CUSTODE.z) < 34;
    },
    collisioniCamera(da, a) {
      const tot = da.distanceTo(a), n = Math.max(6, Math.ceil(tot / 0.22)); for (let i = 1; i <= n; i++) { const k = i / n; if (!libero(da.x + (a.x - da.x) * k, da.y + (a.y - da.y) * k, da.z + (a.z - da.z) * k)) return Math.max(1.0, tot * (i - 1) / n - 0.12); } return tot;
    },
    libera() { vivo = false; for (const m of sale) m.geometry.dispose(); pietra.dispose(); lama.libera(); segni.libera(); sigilli.libera(); amb.dispose(); alt.dispose(); uniformi.uCol.value?.dispose(); uniformi.uRil.value?.dispose(); scena.environment = null; scena.background = null; scena.fog = null; scena.remove(radice); },
  };
}
