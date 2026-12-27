// L'accampamento della scelta dei personaggi: notte, un fuoco, le nostre tende e i nostri alberi. Usa i modelli e le trame del mondo, che si stanno caricando comunque:
// qui non si scarica quasi niente di suo. Le cose ferme sono un disegno solo; la luce del fuoco è una luce vera, con la sua ombra.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { caricaModello, caricaTexture } from '../grafica/carica.ts';
import type { Qualita } from '../grafica/qualita.ts';
import { creaFuocoCampo } from '../mondo/fuoco-campo.ts';
import { GLSL_RUMORE, STRATI, uniformi } from '../mondo/materiali.ts';

const strato = (n: (typeof STRATI)[number]) => STRATI.indexOf(n);
const caso = (k: number) => { const s = Math.sin(k * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/** il terreno: piano dove si sta, appena mosso fuori dal cerchio */
export const suoloCampo = (x: number, z: number) => { const r = Math.hypot(x, z), k = THREE.MathUtils.smoothstep(r, 3.6, 9); return k * (0.22 * Math.sin(x * 0.42 + 1.3) * Math.cos(z * 0.37) + 0.10 * Math.sin(x * 1.1 + z * 0.8)) + 0.9 * THREE.MathUtils.smoothstep(r, 9, 24); };

// ------------------------------------------------ materiali: le trame sono quelle del mondo, la luce è quella della notte
const RILIEVO = /* glsl */`vec3 piega(vec3 N, vec3 P, vec2 uv, vec2 xy, float forza){ vec3 q0=dFdx(P), q1=dFdy(P); vec2 s0=dFdx(uv), s1=dFdy(uv); vec3 a=cross(q1,N), b=cross(N,q0); vec3 T=a*s0.x+b*s1.x, B=a*s0.y+b*s1.y; float m=max(dot(T,T),dot(B,B)), k=m==0.?0.:inversesqrt(m); vec2 n=(xy*2.-1.)*forza; n.y=-n.y; return normalize(T*k*n.x+B*k*n.y+N*sqrt(max(.05,1.-min(dot(n,n),.95)))); }`;
/** l'aria della notte: le cose lontane affondano in un azzurro scuro, mai nel nero pieno */
const ARIA = /* glsl */`vec3 notte(vec3 c, vec3 p){ float d=distance(p.xz,cameraPosition.xz); return mix(c,vec3(.0075,.0125,.026),1.-exp(-max(0.,d-7.)*.040)); }`;
/** le guglie della valle dietro il campo: azzurre nella foschia, la base ci affonda, il fianco verso la luna prende luce */
const LONTANO = /* glsl */`vec3 lontano(vec3 c, vec3 p){ float d=distance(p.xz,cameraPosition.xz), a=1.-exp(-max(0.,d-16.)*.0052), b=exp(-max(0.,p.y-1.)*.15)*smoothstep(18.,60.,d); c=mix(vec3(dot(c,vec3(.3,.5,.2))),c,.2)*vec3(1.0,1.45,2.35); return mix(c,vec3(.0125,.0215,.0460),max(a,b*.92)); }`;
const comune = (s: { uniforms: Record<string, THREE.IUniform> }) => { for (const k of ['uTempo', 'uCol', 'uRil'] as const) s.uniforms[k] = uniformi[k]; };

/** legno, tela, sasso, corteccia, coccio: lo strato sta nel vertice, come nel resto del mondo */
function materialeCose(via = false) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  m.onBeforeCompile = (s) => {
    comune(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 color; varying vec2 vU; varying vec4 vD; varying vec3 vP; flat varying int vS;')
      .replace('#include <begin_vertex>', 'vec3 transformed=position; vU=uv*32.; vD=color; vS=int(color.a*255.+.5); vP=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray uCol, uRil; varying vec2 vU; varying vec4 vD; varying vec3 vP; flat varying int vS; ${GLSL_RUMORE}${RILIEVO}${via ? LONTANO : ARIA}`)
      .replace('#include <map_fragment>', `vec3 k=vec3(vU,float(vS)); if(vS==${strato('roccia')}){ vec3 w=abs(cross(dFdx(vP),dFdy(vP))); k.xy=(w.x>w.y&&w.x>w.z?vP.zy:w.y>w.z?vP.xz:vP.xy)*.55; } vec4 ril=texture(uRil,k); vec3 cc=texture(uCol,k).rgb*(.42+1.16*vD.g)*(.80+.40*rum(vP.xz*1.3+vP.y*1.7));
 if(vS==${strato('intonaco')}) cc=mix(cc,cc*vec3(.80,.66,.50),.75)*(.72+.4*rum(vP.xy*2.1+vP.z)); // la tela: greggia e segnata dal tempo, non bianca
 if(vS==${strato('corteccia')}) cc=mix(cc,vec3(.080,.066,.050),.45); if(vS==${strato('sasso')}||vS==${strato('roccia')}) cc*=vec3(.74,.70,.68);
 cc*=mix(.45,1.,smoothstep(-.02,.22,vP.y)); diffuseColor.rgb=cc; float occ=ril.a*(.25+.75*vD.r);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(ril.b,.45,1.);')
      .replace('#include <normal_fragment_maps>', 'normal=piega(normal,-vViewPosition,k.xy,ril.rg,1.1);')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=occ; reflectedLight.indirectSpecular*=occ*occ; reflectedLight.directDiffuse*=mix(1.,occ,.45);')
      .replace('#include <opaque_fragment>', (via ? 'outgoingLight=lontano(outgoingLight,vP);' : 'outgoingLight=notte(outgoingLight,vP);') + '\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'campo-cose' + via; return m;
}
/** terra battuta attorno al fuoco, prato fuori, cenere e braci sotto la legna */
function materialeSuolo(quieto: { value: number }) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  m.onBeforeCompile = (s) => {
    comune(s); s.uniforms.uQuieto = quieto;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', 'vec3 transformed=position; vP=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray uCol, uRil; uniform float uTempo, uQuieto; varying vec3 vP; ${GLSL_RUMORE}${RILIEVO}${ARIA}`)
      .replace('#include <map_fragment>', `float r=length(vP.xz), n=rum(vP.xz*.9)*.6+rum(vP.xz*2.7+4.)*.4; vec2 a=vP.xz*.42, b=vP.xz*.55+.3;
 vec4 r1=texture(uRil,vec3(a,${strato('terra')}.)), r2=texture(uRil,vec3(b,${strato('erba')}.)); vec3 terra=texture(uCol,vec3(a,${strato('terra')}.)).rgb*vec3(.86,.76,.66), erba=texture(uCol,vec3(b,${strato('erba')}.)).rgb*vec3(.60,.72,.46);
 float ve=smoothstep(.0,.42,(r-3.1)*.34+(n-.5)*1.3+(1.-r1.a)*.25); vec4 ril=mix(r1,r2,ve); vec3 cc=mix(terra*(.70+.6*n),erba*(.7+.6*n),ve);
 float ce=smoothstep(1.02,.42,r+(n-.5)*.5); cc=mix(cc,vec3(.040,.036,.034)*(.6+.9*rum(vP.xz*17.)),ce*.9); diffuseColor.rgb=cc; float occ=ril.a;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(ril.b,.55,1.);')
      .replace('#include <normal_fragment_maps>', 'normal=piega(normal,-vViewPosition,vP.xz,ril.rg,.95);')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=occ; reflectedLight.indirectSpecular*=occ*occ; reflectedLight.directDiffuse*=mix(1.,occ,.5)*(1.-.5*uQuieto);')
      .replace('#include <opaque_fragment>', 'outgoingLight=notte(outgoingLight,vP);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'campo-suolo'; return m;
}
/** chiome e ciuffi d'erba: ritaglio netto, si muovono appena, e la luce del fuoco li attraversa */
function materialeFronde(tex: THREE.Texture | null, via = false) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, side: THREE.DoubleSide, ...(tex && { map: tex, alphaTest: 0.42 }) });
  m.onBeforeCompile = (s) => {
    comune(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 color; varying vec4 vD; varying vec3 vP; uniform float uTempo;').replace('#include <uv_vertex>', tex ? 'vMapUv=uv*32.;' : '')
      .replace('#include <begin_vertex>', `vec3 transformed=position; vD=color; vec4 pm=vec4(transformed,1.);
#ifdef USE_INSTANCING
pm=instanceMatrix*pm;
#endif
pm=modelMatrix*pm; transformed.xz+=vec2(sin(uTempo*1.1+pm.x*.7+pm.y),cos(uTempo*.9+pm.z*.8))*.035*color.b; vP=pm.xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vD; varying vec3 vP; ${GLSL_RUMORE}${via ? LONTANO : ARIA}`)
      .replace('#include <map_fragment>', tex ? 'vec4 tx=texture2D(map,vMapUv,-.7); diffuseColor=vec4(mix(vec3(dot(tx.rgb,vec3(.3,.6,.1))),tx.rgb,.8)*vec3(.80,.95,.62)*(.42+1.1*vD.g),tx.a);' : 'diffuseColor.rgb=mix(vec3(.050,.062,.020),vec3(.17,.18,.060),vD.g)*(.6+.8*rum(vP.xz*1.7));')
      .replace('#include <alphatest_fragment>', tex ? 'if(diffuseColor.a<.42) discard; diffuseColor.a=1.;' : '')
      .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal; float faceDirection=1.;')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=.35+.65*vD.r; reflectedLight.directSpecular*=.12; reflectedLight.indirectSpecular*=.2;')
      .replace('#include <opaque_fragment>', (via ? 'outgoingLight=lontano(outgoingLight,vP);' : 'outgoingLight=notte(outgoingLight,vP);') + '\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'campo-fronde' + !!tex + via; return m;
}
/** il cielo: blu profondo, luna velata dietro le tende, stelle, e le guglie della nostra valle in controluce */
const cielo = () => new THREE.Mesh(new THREE.SphereGeometry(120, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uTempo: uniformi.uTempo }, vertexShader: 'varying vec3 v; void main(){ v=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec3 v; uniform float uTempo; ${GLSL_RUMORE}
/** l'altezza dell'orizzonte a questo angolo: guglie dai fianchi ripidi, rotte a gradoni, con la cima smussata */
float profilo(float a, float h, float K){ float x=a*(5.2-1.7*K)+K*3.7, g=floor(x), f=fract(x)-.5, alt=0.;
 for(int j=-1;j<=1;j++){ float e=cas(vec2(g+float(j),K*9.+2.)), lar=mix(.17,.36,cas(vec2(g+float(j),5.))), dx=abs(f-float(j)-.5*(e-.5)+.05*(rum(vec2(h*34.,g+float(j)))-.5)); alt=max(alt,(.05+.13*e*e)*(1.-.35*K)*pow(max(0.,1.-dx/lar),.42)*(.90+.10*rum(vec2(dx*40.,g)))); }
 return max(alt,.055-.02*K+.03*rum(vec2(a*6.+K*5.,1.)))+.010*rum(vec2(a*42.,K))+.005*rum(vec2(a*120.,K)); }
void main(){ vec3 d=normalize(v); float a=atan(d.x,-d.z), h=d.y; vec3 luna=normalize(vec3(-.42,.40,-.82)); float q=max(0.,dot(d,luna));
 vec3 c=mix(vec3(.022,.040,.088),vec3(.0042,.0085,.026),smoothstep(-.02,.55,h)); c+=vec3(.075,.105,.170)*pow(q,14.)*.55+vec3(.30,.36,.46)*pow(q,240.)*.5;
 float nu=rum(vec2(a*3.+uTempo*.004,h*9.))*.55+rum(vec2(a*8.-uTempo*.006,h*22.))*.3+rum(vec2(a*19.,h*50.))*.15; c=mix(c,c*1.55+vec3(.008,.012,.020),smoothstep(.45,.80,nu)*smoothstep(.62,.05,h)*(.3+2.*pow(q,5.)));
 float di=smoothstep(.99955,.99972,dot(d,luna)); c+=di*vec3(1.05,1.02,.92)*(.72+.35*rum(d.xy*60.));
 { vec2 g=vec2(a*46.,h*52.), i=floor(g); float s=cas(i), t=.55+.45*sin(uTempo*(1.+2.*s)+s*40.); vec2 f=fract(g)-.5-.6*(vec2(cas(i+7.),cas(i+13.))-.5); c+=step(.80,s)*smoothstep(.10,.0,length(f*vec2(max(.3,cos(asin(h))),1.)))*vec3(.60,.70,.95)*t*(s-.78)*4.*smoothstep(.04,.25,h)*(1.-pow(q,6.)); }
 c=mix(c,vec3(.0165,.0285,.0600),smoothstep(.16,.0,h)*.8); // la foschia dove il cielo tocca terra: davanti ci stanno le guglie vere
 if(h<-9.) for(int k=0;k<2;k++){ // due file di guglie, quella lontana più chiara; il fianco verso la luna prende luce, la base affonda nella foschia
  float K=float(k), cr=profilo(a,h,K), v1=profilo(a-.010,h,K), v2=profilo(a+.010,h,K), pende=clamp((v2-v1)*22.,-1.,1.)*sign(a+.47), den=cr-h;
  float vena=rum(vec2(a*70.+K*9.,h*16.))*.6+rum(vec2(a*150.,h*50.))*.4; vec3 t=mix(vec3(.0165,.0275,.056),vec3(.0085,.0145,.031),K); t*=.70+.55*vena; t+=vec3(.012,.018,.028)*pow(q,5.);
  float lato=max(0.,-pende); t+=vec3(.050,.066,.098)*lato*(.45+.8*vena)*mix(.55,.8,K)*smoothstep(.0,.05,cr-.06); t+=vec3(.10,.13,.18)*exp(-max(0.,den)*mix(520.,420.,K))*(.18+.82*lato)*smoothstep(.06,.10,cr); // orlo
  float fo=smoothstep(mix(.150,.085,K),mix(.030,.012,K),h+.018*(rum(vec2(a*5.+uTempo*.01+K*7.,h*14.))-.5)); t=mix(t,mix(vec3(.030,.045,.082),vec3(.017,.027,.052),K),fo*.85); c=mix(c,t,smoothstep(-.0016,.0016,den)); }
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` }));

// ------------------------------------------------ geometrie: un pezzo per nome, in metri, da unire in un disegno solo
type Pezzi = Map<string, THREE.BufferGeometry>;
function pezzi(radice: THREE.Object3D, quali: RegExp, dove: Pezzi) {
  radice.updateMatrixWorld(true); radice.traverse((o) => { const m = o as THREE.Mesh, nome = m.name || o.parent?.name || ''; if (!m.isMesh || !quali.test(nome)) return; const s = m.geometry, n = s.attributes.position.count, g = new THREE.BufferGeometry(), v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m.matrixWorld);
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(s.attributes.position, i).applyMatrix4(m.matrixWorld).toArray(pos, i * 3); v.fromBufferAttribute(s.attributes.normal, i).applyMatrix3(nm).normalize().toArray(nor, i * 3); uv[i * 2] = s.attributes.uv.getX(i); uv[i * 2 + 1] = s.attributes.uv.getY(i); const c = s.attributes.color; col[i * 4] = c.getX(i); col[i * 4 + 1] = c.getY(i); col[i * 4 + 2] = c.getZ(i); col[i * 4 + 3] = c.getW(i); }
    for (const [k, a, t] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 4]] as const) g.setAttribute(k, new THREE.BufferAttribute(a, t)); g.setIndex([...s.index!.array]); dove.set(nome, g); });
}
interface Posa { m: string; x: number; z: number; giro?: number; s?: number; y?: number; piega?: number }
function unisci(tutti: Pezzi, pose: Posa[]): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = [], ix: number[] = [], M = new THREE.Matrix4(), v = new THREE.Vector3(), q = new THREE.Quaternion(), S = new THREE.Vector3(); let base = 0;
  for (const p of pose) { const g = tutti.get(p.m); if (!g) { console.warn('accampamento: manca', p.m); continue; } const k = p.s ?? 1; q.setFromEuler(new THREE.Euler(p.piega ?? 0, p.giro ?? 0, 0, 'YXZ')); M.compose(new THREE.Vector3(p.x, suoloCampo(p.x, p.z) + (p.y ?? 0), p.z), q, S.setScalar(k)); const a = g.attributes, n = a.position.count;
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(M); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, i).applyQuaternion(q); nor.push(v.x, v.y, v.z); uv.push(a.uv.getX(i), a.uv.getY(i)); col.push(a.color.getX(i), a.color.getY(i), a.color.getZ(i), a.color.getW(i)); }
    for (const i of g.index!.array) ix.push(i + base); base += n; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(ix); g.computeBoundingSphere(); return g;
}
/** le parti staccate di un pezzo: si tiene solo quello che dice `si` */
function sfoltisci(g: THREE.BufferGeometry, si: (b: THREE.Box3, strato: number) => boolean) {
  const P = g.attributes.position, C = g.attributes.color, I = g.index!, su = Array.from({ length: P.count }, (_, i) => i), qui = new Map<string, number>(), v = new THREE.Vector3(), capo = (x: number) => { while (su[x] !== x) x = su[x] = su[su[x]!]!; return x; };
  for (let i = 0; i < P.count; i++) { const k = `${P.getX(i).toFixed(3)},${P.getY(i).toFixed(3)},${P.getZ(i).toFixed(3)}`, q = qui.get(k); if (q === undefined) qui.set(k, i); else su[capo(i)] = capo(q); }
  for (let i = 0; i < I.count; i += 3) { const a = capo(I.getX(i)); su[capo(I.getX(i + 1))] = a; su[capo(I.getX(i + 2))] = a; }
  const parti = new Map<number, { b: THREE.Box3; s: number }>(); for (let i = 0; i < P.count; i++) { const k = capo(i); let p = parti.get(k); if (!p) parti.set(k, (p = { b: new THREE.Box3(), s: Math.round(C.getW(i) * 255) })); p.b.expandByPoint(v.fromBufferAttribute(P, i)); }
  const tieni = new Set([...parti].filter(([, p]) => si(p.b, p.s)).map(([k]) => k)), ix: number[] = []; for (let i = 0; i < I.count; i += 3) if (tieni.has(capo(I.getX(i)))) ix.push(I.getX(i), I.getX(i + 1), I.getX(i + 2)); g.setIndex(ix); return g;
}
/** una forma fatta qui, con lo strato e la luce scritti nei vertici come i modelli del mondo */
function vesti(g: THREE.BufferGeometry, s: (typeof STRATI)[number], luce: number, metri = 1) { const n = g.attributes.position.count, c = new Float32Array(n * 4), u = g.attributes.uv; for (let i = 0; i < n; i++) { c.set([1, luce, 0, strato(s) / 255], i * 4); u.setXY(i, u.getX(i) * metri / 32, u.getY(i) * metri / 32); } g.setAttribute('color', new THREE.BufferAttribute(c, 4)); return g; }
/** sasso di fiume: una palla schiacciata e mossa, dagli spigoli consumati */
function sasso(k: number) { const g = mergeVertices(new THREE.IcosahedronGeometry(1, 3).deleteAttribute('normal').deleteAttribute('uv'), 1e-4), P = g.attributes.position, v = new THREE.Vector3(), a = [caso(k), caso(k + 0.3), caso(k + 0.6)] as const; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const f = 1 + 0.13 * Math.sin(v.x * 2.3 + a[0] * 9) * Math.cos(v.z * 2.1 + a[1] * 9) + 0.07 * Math.sin(v.y * 4.1 + v.x * 3.3 + a[2] * 9); P.setXYZ(i, v.x * f * (0.95 + 0.35 * a[0]), v.y * f * (0.62 + 0.16 * a[1]), v.z * f * (0.82 + 0.2 * a[2])); } g.computeVertexNormals(); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(P.count * 2), 2)); return vesti(g, 'roccia', 0.42 + 0.22 * a[1]); }
/** scheggia d'accetta: lunga, a cuneo, mai due uguali */
function scheggia(k: number) { const g = new THREE.BoxGeometry(1, 0.34, 0.5, 1, 1, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), q = caso(k + Math.round(P.getX(i) * 2) * 1.7 + Math.round(P.getY(i) * 6) * 3.1 + Math.round(P.getZ(i) * 4) * 5.3) - 0.5; P.setXYZ(i, x + q * 0.35, P.getY(i) * (x > 0 ? 0.25 : 1) + q * 0.08, P.getZ(i) * (x > 0 ? 0.45 : 1) + q * 0.22); } const f = g.toNonIndexed(); f.computeVertexNormals(); f.setIndex([...Array(f.attributes.position.count).keys()]); g.dispose(); return vesti(f, 'legno', 0.62 + 0.2 * caso(k + 0.2), 0.3); }
function palo(da: [number, number, number], a: [number, number, number], r: number, r2 = r) { const A = new THREE.Vector3(...da), B = new THREE.Vector3(...a), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r2, r, d.length(), 10, 1).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())).translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); return vesti(g, 'legno', 0.36, d.length() * 0.6); }

/** candele del lume davanti al viso */ const LUME_VISO = 2.6;
const SOLE = { x: -3.05, z: -5.3, giro: 0.16 };
/** lo stendardo di Solenne: il sole a otto raggi del regno (lo stesso della scelta del regno, interfaccia/accesso/accesso.css) su panno rosso, davanti al palo */
function stendardo() {
  const W = 384, H = 640, q = document.createElement('canvas'); q.width = W; q.height = H; const x = q.getContext('2d')!;
  x.beginPath(); x.moveTo(0, 0); x.lineTo(W, 0); x.lineTo(W, H * 0.86); x.lineTo(W / 2, H); x.lineTo(0, H * 0.86); x.closePath(); x.clip(); x.fillStyle = '#5c1410'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < W; i += 3) { x.fillStyle = `rgba(${caso(i) > 0.5 ? '255,190,140' : '0,0,0'},${0.05 * caso(i + 0.4)})`; x.fillRect(i, 0, 2, H); } for (let i = 0; i < H; i += 3) { x.fillStyle = `rgba(0,0,0,${0.10 * caso(i + 0.8)})`; x.fillRect(0, i, W, 1.5); }
  const oro = '#d9a441'; x.strokeStyle = oro; x.lineWidth = 9; x.beginPath(); x.moveTo(20, 0); x.lineTo(20, H * 0.86 - 16); x.lineTo(W / 2, H - 24); x.lineTo(W - 20, H * 0.86 - 16); x.lineTo(W - 20, 0); x.stroke(); x.lineWidth = 3; x.beginPath(); x.moveTo(36, 0); x.lineTo(36, H * 0.86 - 28); x.lineTo(W / 2, H - 44); x.lineTo(W - 36, H * 0.86 - 28); x.lineTo(W - 36, 0); x.stroke();
  x.save(); x.translate(W / 2, H * 0.42); x.scale(2.75, 2.75); x.fillStyle = oro; x.beginPath(); x.arc(0, 0, 19, 0, 7); x.fill(); for (let k = 0; k < 8; k++) { x.save(); x.rotate(k * Math.PI / 4); x.beginPath(); x.moveTo(-7, -25); x.lineTo(0, -48); x.lineTo(7, -25); x.closePath(); x.fill(); x.restore(); } x.restore();
  const sporco = x.createLinearGradient(0, 0, 0, H); sporco.addColorStop(0, 'rgba(0,0,0,.28)'); sporco.addColorStop(0.2, 'rgba(0,0,0,0)'); sporco.addColorStop(0.7, 'rgba(20,8,0,0)'); sporco.addColorStop(1, 'rgba(20,8,0,.4)'); x.fillStyle = sporco; x.fillRect(0, 0, W, H);
  const t = new THREE.CanvasTexture(q); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const g = new THREE.PlaneGeometry(1.2, 2, 10, 16).translate(0, -1, 0), m = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, roughness: 0.95, metalness: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => { s.uniforms.uTempo = uniformi.uTempo; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTempo; float onda(vec2 p){ float k=clamp(-p.y*.6,0.,1.); return k*(.045*sin(p.x*5.+p.y*2.6+uTempo*1.15)+.030*sin(p.x*2.+p.y*4.-uTempo*.8))+.018*sin(p.x*16.)*(1.-.5*k); }').replace('#include <beginnormal_vertex>', 'float o0=onda(position.xy); vec3 objectNormal=normalize(vec3(o0-onda(position.xy+vec2(.02,0.)),o0-onda(position.xy+vec2(0.,.02)),.02));').replace('#include <begin_vertex>', 'vec3 transformed=position+vec3(0.,0.,o0);'); };
  m.customProgramCacheKey = () => 'campo-stendardo'; const o = new THREE.Mesh(g, m); o.position.set(SOLE.x + Math.sin(SOLE.giro) * 0.16, suoloCampo(SOLE.x, SOLE.z) + 3.68, SOLE.z + Math.cos(SOLE.giro) * 0.16); o.rotation.y = SOLE.giro; o.scale.setScalar(0.8); /* sotto ci stanno i nomi di chi siede */ o.castShadow = false; o.receiveShadow = true; return { o, via: [g, m, t] };
}
const COSE: Posa[] = [
  { m: 'falo', x: 0, z: 0, giro: 0.4 },
  { m: 'tenda', x: -4.3, z: -4.6, giro: 0.62 }, { m: 'tenda', x: 3.9, z: -5.3, giro: -0.7, s: 0.94 /* girata così il palo non spunta dietro la testa del terzo posto */ }, { m: 'asta', ...SOLE },
  { m: 'sacco', x: -2.35, z: -3.55, giro: 0.8 }, { m: 'sacchi', x: 1.8, z: -4.1, giro: 2.1 }, { m: 'casse', x: 5.5, z: -3.1, giro: -0.4 }, { m: 'giare', x: -5.7, z: -2.35, giro: 0.5 }, { m: 'tronco_caduto', x: -3.9, z: -2.5, giro: 0.5, s: 0.5 },
  { m: 'tronco_caduto', x: 5.4, z: -0.6, giro: 1.15, s: 0.8 }, { m: 'roccia_a', x: 6.6, z: -4.9, s: 1.5, giro: 1 }, { m: 'roccia_b', x: -7.4, z: -4.6, s: 1.7 }, { m: 'roccia_c', x: 1.1, z: -7.6, s: 1.4 },
];
const ALBERI: (Posa & { m: 'albero_a' | 'albero_b' })[] = [{ m: 'albero_a', x: -8.2, z: -7.2, giro: 0.4 }, { m: 'albero_b', x: 7.4, z: -8.4, giro: 2.2 }, { m: 'albero_a', x: 11.5, z: -4.2, giro: 1.4, s: 0.95 }, { m: 'albero_b', x: -12, z: -2.6, giro: 5.2 }];

/** il filo di fumo passa di fianco a chi siede in fondo: davanti gli coprirebbe il viso */
function sfuma(gruppo: THREE.Object3D, buttare: { dispose(): void }[], /** solo le lingue: niente fumo, faville e alone doppi */ lingue = false) {
  const m = gruppo.children[0] as THREE.Mesh, g = m.geometry.clone() as THREE.InstancedBufferGeometry, dove = (m.geometry.getAttribute('dove') as THREE.InstancedBufferAttribute).clone(); for (let i = 0; i < dove.count; i++) if (dove.getW(i) === 1) dove.setX(i, 0.5);
  if (lingue) { const come = (m.geometry.getAttribute('come') as THREE.InstancedBufferAttribute).clone(); for (let i = 0; i < dove.count; i++) if (dove.getW(i) !== 0) come.setXYZ(i, 0, 0, 0); g.setAttribute('come', come); for (let i = 0; i < dove.count; i++) if (dove.getW(i) !== 0) dove.setXYZW(i, 0, -50, 0, 0); }
  g.setAttribute('dove', dove); g.instanceCount = dove.count; m.geometry = g; buttare.push(g);
}
export interface Accampamento { gruppo: THREE.Group; stendardo: THREE.Object3D; /** il chiarore del fuoco: chi è guardato da vicino ne prende di più sul viso */ chiarore: THREE.Vector3; /** il lume davanti al viso di chi si guarda da vicino: dove, e quanto (0..1) */ viso: { p: THREE.Vector3; forza: number }; /** chi è scelto: dove sta, e se lo si guarda da vicino */ scelto(p: THREE.Vector3 | null, vicino: boolean): void; ambiente: THREE.Texture; /** dove manca qualcuno: i ceppi vuoti */ posti(quali: { x: number; z: number; giro: number }[]): void; aggiorna(dt: number, t: number, camera: THREE.Camera): void; libera(): void }

/** `strati`: quando le trame del mondo (uniformi.uCol e uRil) sono arrivate */
export async function creaAccampamento(renderer: THREE.WebGLRenderer, qualita: Qualita, strati: () => Promise<void>, sobrio = false): Promise<Accampamento> {
  const [terre, natura, borgo, foglie] = await Promise.all([caricaModello('/modelli/edifici/terre.glb'), caricaModello('/modelli/natura/natura.glb'), caricaModello('/modelli/edifici/borgo_l1.glb'), caricaTexture('/texture/mondo/foglie_bc.ktx2', true, false), strati()]);
  const P: Pezzi = new Map(), povero = qualita === 'bassa', L = povero ? '_l1' : ''; pezzi(terre.scene, /^(tenda|falo|sacco)$/, P); pezzi(borgo.scene, /^(sacchi|casse|giare|ceppo)$/, P); pezzi(natura.scene, /^(tronco_caduto|roccia_[abc]|ciuffo|albero_[ab]_(foglie|legno)(_l1)?|albero_[ab]_(foglie|legno)_l2|pinnacolo_[abc](_l3|_foglie_l2))$/, P); pezzi(borgo.scene, /^pagoda$/, P);
  const ROCCE = [strato('roccia'), strato('sasso'), strato('pietra')], lati = new THREE.Vector3();
  { let grosso = 0; const vol = (b: THREE.Box3) => { b.getSize(lati); return lati.x * lati.y * lati.z; }, ceppo = P.get('ceppo')!; sfoltisci(ceppo, (b) => { grosso = Math.max(grosso, vol(b)); return true; }); sfoltisci(ceppo, (b) => vol(b) >= grosso * 0.999); sfoltisci(P.get('falo')!, (_, s) => !ROCCE.includes(s)); } // del ceppo resta il ceppo, del falò la legna: sassi e schegge si fanno qui
  { // la stuoia dentro la tenda ha una trama a cannette grandi, che di notte diventa una fila di righe nere: qui per terra c'è un telo
    const A = P.get('tenda')!.attributes, y = A.position; for (let i = 0; i < y.count; i++) if (y.getY(i) > 0.045 && y.getY(i) < 0.065 && Math.round(A.color.getW(i) * 255) === strato('dettagli')) { A.color.setW(i, strato('intonaco') / 255); A.color.setY(i, 0.16); A.uv.setXY(i, y.getX(i) * 0.45 / 32 + 0.5, y.getZ(i) * 0.45 / 32 + 0.5); } }
  for (let k = 0; k < 4; k++) P.set('sasso' + k, sasso(k + 1)); for (let k = 0; k < 5; k++) P.set('scheggia' + k, scheggia(k + 1));
  P.set('asta', unisci(new Map([['a', palo([0, 0, 0], [0.03, 3.76, 0], 0.055, 0.042)], ['b', palo([-0.58, 3.42, 0.09], [0.58, 3.44, 0.09], 0.032)], ['c', palo([0.03, 3.74, 0], [0.03, 3.96, 0], 0.07, 0.004)]]), ['a', 'b', 'c'].map((m) => ({ m, x: 0, z: 0 }))));
  const CERCHIO: Posa[] = Array.from({ length: 13 }, (_, k) => { const a = (k + 0.3 * caso(k + 0.2)) / 13 * Math.PI * 2, d = 0.80 + 0.07 * caso(k + 0.5), s = 0.135 + 0.05 * caso(k + 0.7); return { m: 'sasso' + k % 4, x: Math.sin(a) * d, z: Math.cos(a) * d, y: s * 0.38, giro: caso(k) * 6.28, s }; });
  const SCHEGGE: Posa[] = Array.from({ length: 11 }, (_, k) => { const a = (k + caso(k + 0.1)) / 11 * 6.28, d = 1.35 + 2.1 * caso(k + 0.9); return { m: 'scheggia' + k % 5, x: Math.sin(a) * d, z: -Math.abs(Math.cos(a)) * d * 0.95 - 0.1, y: 0.012, giro: caso(k + 0.4) * 6.28, s: 0.06 + 0.08 * caso(k + 0.6) }; });
  const quieto = { value: 0 }, gruppo = new THREE.Group(), cose = materialeCose(), suolo = materialeSuolo(quieto), fronde = materialeFronde(foglie), erba = materialeFronde(null), buttare: { dispose(): void }[] = [cose, suolo, fronde, erba, foglie];
  const metti = (g: THREE.BufferGeometry, m: THREE.Material, fa: boolean, prende: boolean) => { const o = new THREE.Mesh(g, m); o.castShadow = fa; o.receiveShadow = prende; o.matrixAutoUpdate = false; gruppo.add(o); buttare.push(g); return o; };
  metti(unisci(P, [...COSE.filter((p) => p.m !== 'falo'), ...SCHEGGE]), cose, true, true); metti(unisci(P, [...COSE.filter((p) => p.m === 'falo'), ...CERCHIO]), cose, false, false); // la legna sta dentro la luce: farebbe un'ombra enorme
  metti(unisci(P, ALBERI.map((a) => ({ ...a, m: a.m + '_legno' + L }))), cose, false, true); metti(unisci(P, ALBERI.map((a) => ({ ...a, m: a.m + '_foglie' + L }))), fronde, false, false);
  // dietro le tende: il bosco a gruppi e le guglie della valle, quelle vere, con una pagoda lontana e la sua finestra accesa
  { const bosco: (Posa & { m: string })[] = [], monti: Posa[] = [], verdi: Posa[] = [], n = povero ? 10 : 18; for (let k = 0; k < n; k++) { /* in mezzo resta aperto: lì si vedono le guglie */ const a = (k % 2 ? 1 : -1) * (0.27 + 0.85 * ((k + 0.7 * caso(k + 60)) / n)), d = 15 + 13 * caso(k + 61.3), s = [0.75, 1, 1.3][k % 3]! * (0.85 + 0.3 * caso(k + 62)); bosco.push({ m: caso(k + 63) > 0.5 ? 'albero_a' : 'albero_b', x: Math.sin(a) * d, z: -Math.cos(a) * d, y: -0.35, giro: caso(k + 64) * 6.28, s }); }
    for (let k = 0; k < (povero ? 7 : 13); k++) { const a = -0.34 + 0.68 * ((k + 0.8 * caso(k + 70)) / 13), d = 26 + 3 * caso(k + 71); bosco.push({ m: k % 2 ? 'albero_a' : 'albero_b', x: Math.sin(a) * d, z: -Math.cos(a) * d, y: -0.5, giro: k * 1.9, s: 0.26 + 0.22 * caso(k + 72) }); } // piccoli, dove finisce il prato: coprono il piede delle guglie
    for (const [m, a, d, s] of [['a', -0.46, 150, 0.21], ['c', -0.30, 190, 0.40], ['b', -0.17, 135, 0.150], ['a', -0.045, 205, 0.27], ['c', 0.085, 165, 0.30], ['b', 0.20, 215, 0.31], ['a', 0.33, 140, 0.165], ['b', 0.47, 175, 0.26], ['c', 0.62, 150, 0.30], ['b', -0.62, 170, 0.27]] as const) { const p = { x: Math.sin(a) * d, z: -Math.cos(a) * d, y: -1.5, giro: a * 9 + d, s }; monti.push({ m: 'pinnacolo_' + m + '_l3', ...p }); verdi.push({ m: 'pinnacolo_' + m + '_foglie_l2', ...p }); }
    const t = monti[4]!, g = P.get(t.m)!.attributes.position, c = new THREE.Vector3(0, -9, 0); /* la guglia con la pagoda */ for (let i = 0; i < g.count; i++) if (g.getY(i) > c.y) c.set(g.getX(i), g.getY(i), g.getZ(i)); c.multiplyScalar(t.s!).applyAxisAngle(new THREE.Vector3(0, 1, 0), t.giro!); if (P.has('pagoda')) monti.push({ m: 'pagoda', x: t.x + c.x, z: t.z + c.z, y: t.y! + c.y - 0.5, giro: 0.3, s: 0.42 });
    const roccia = materialeCose(true), chiome = materialeFronde(foglie, true); buttare.push(roccia, chiome); for (const o of [metti(unisci(P, [...monti, ...bosco.map((b) => ({ ...b, m: b.m + '_legno_l2' }))]), roccia, false, false), metti(unisci(P, [...verdi, ...bosco.map((b) => ({ ...b, m: b.m + '_foglie_l2' }))]), chiome, false, false)]) o.name = 'lontano';
    const luci = [[t.x + c.x, t.y! + c.y + 1.7, t.z + c.z + 2, 2.6], [-9.5, 2.0, -21, 0.42], [10.5, 1.8, -19, 0.38]] as const, lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(luci.flatMap((l) => [l[0], l[1], l[2]]), 3)); lg.setAttribute('misura', new THREE.Float32BufferAttribute(luci.map((l) => l[3]), 1));
    const lm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTempo: uniformi.uTempo }, vertexShader: 'attribute float misura; varying float f; uniform float uTempo; void main(){ f=.86+.14*sin(uTempo*2.1+position.x); vec4 p=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=clamp(misura*projectionMatrix[1][1]*620./-p.z,3.,70.); }', fragmentShader: 'varying float f; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=exp(-r*r*34.)*1.6+exp(-r*r*6.)*.24; a*=smoothstep(1.,.7,r); gl_FragColor=vec4(vec3(1.,.56,.20)*a*f,1.);\n#include <colorspace_fragment>\n}' }); const lp = new THREE.Points(lg, lm); lp.name = 'lontano'; lp.frustumCulled = false; gruppo.add(lp); buttare.push(lg, lm); }
  { const g = new THREE.CircleGeometry(30, 72, 0, Math.PI * 2).rotateX(-Math.PI / 2), anelli = new THREE.RingGeometry(0.001, 30, 72, 40).rotateX(-Math.PI / 2); g.dispose(); const p = anelli.attributes.position; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getZ(i)), k = r > 0.01 ? Math.pow(r / 30, 1.5) * 30 / r : 1; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); p.setY(i, suoloCampo(p.getX(i), p.getZ(i))); } anelli.computeVertexNormals(); metti(anelli, suolo, false, true); }
  { // ciuffi d'erba: fitti fuori dal cerchio, pochi ai bordi della terra battuta
    const quanti = povero ? 260 : 900, g = P.get('ciuffo')!, o = new THREE.InstancedMesh(g, erba, quanti), M = new THREE.Matrix4(); let n = 0; for (let k = 0; n < quanti && k < quanti * 4; k++) { const a = caso(k) * 6.283, r = 3.0 + 9.5 * Math.pow(caso(k + 0.37), 0.8), x = Math.sin(a) * r, z = Math.cos(a) * r; if (z > 3.2 || (r < 3.9 && caso(k + 0.71) > 0.3) || COSE.some((c) => Math.hypot(c.x - x, c.z - z) < (c.m === 'tenda' ? 2.1 : 0.55))) continue; const s = 0.45 + 0.65 * caso(k + 0.13); M.compose(new THREE.Vector3(x, suoloCampo(x, z) - 0.02, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), caso(k + 0.5) * 6.283), new THREE.Vector3(s, s * (0.8 + 0.5 * caso(k + 0.9)), s)); o.setMatrixAt(n++, M); }
    o.count = n; o.frustumCulled = false; o.receiveShadow = !povero; gruppo.add(o); buttare.push(g, o); }
  const volta = cielo(); volta.renderOrder = -10; volta.frustumCulled = false; gruppo.add(volta); buttare.push(volta.geometry, volta.material);
  const ceppi = new THREE.InstancedMesh(P.get('ceppo')!, cose, 5); ceppi.count = 0; ceppi.castShadow = ceppi.receiveShadow = true; ceppi.frustumCulled = false; gruppo.add(ceppi); buttare.push(ceppi);

  const panno = stendardo(); gruppo.add(panno.o); buttare.push(...panno.via);
  // luci: il fuoco (con l'ombra), il suo rimbalzo dalla terra, la luna di taglio che stacca le figure dal buio
  const fuoco = new THREE.SpotLight(0xffa45a, 0, 26, 1.36, 0.34, 1.35); fuoco.position.set(0, 0.95, 0.8); fuoco.target.position.set(0, 0.62, -3); fuoco.castShadow = true; fuoco.shadow.mapSize.setScalar(povero ? 1024 : 2048); fuoco.shadow.bias = -0.0012; fuoco.shadow.normalBias = 0.05; fuoco.shadow.radius = 5; fuoco.shadow.camera.near = 0.35; gruppo.add(fuoco, fuoco.target);
  const intorno = new THREE.PointLight(0xff8a3c, 0, 12, 1.6); intorno.position.set(0, 0.55, 0); const chiarore = new THREE.Vector3(0, 0.55, 0); gruppo.add(intorno);
  // chi sta in piedi ai lati è quasi fuori dalla luce del fuoco: una luna tenue gli stacca spalle e capelli dal buio
  const orli = [-1, 1].map((l) => { const p = new THREE.PointLight(0xa9bfe8, l < 0 ? 8.5 : 5, 4.6, 1.4); p.position.set(l * 3.75, 2.2, -1.75); gruppo.add(p); return p; });
  // e un velo di luce calda all'altezza del viso per chi sta di lato: il fuoco lo prende di taglio e la fronte resterebbe nera
  const visi = [-1, 1].map((l) => { const p = new THREE.PointLight(0xffb27a, 0, 3.2, 1.3); p.position.set(l * 1.35, l < 0 ? 0.95 : 1.35, 0.35); gruppo.add(p); return p; }); // a sinistra siede chi veste di nero: più forte e più basso, così si leggono braccia e mani
  // chi è scelto: un alone caldo a terra e un po' di luce in più addosso
  const alone = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uF: { value: 0 }, uTempo: uniformi.uTempo }, vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 u; uniform float uF,uTempo; ${GLSL_RUMORE}
void main(){ float r=length(u)*1.3, n=rum(u*5.+uTempo*.15); float a=.34*exp(-r*r*2.6)+.55*exp(-pow((r-.60)/.045,2.))*(.72+.45*n)+.24*exp(-pow((r-.60)/.13,2.)); a*=smoothstep(1.3,.95,r)*uF*(.94+.06*sin(uTempo*2.)); gl_FragColor=vec4(vec3(1.,.60,.20)*a,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` })); alone.position.y = 0.02; alone.renderOrder = 3; gruppo.add(alone); buttare.push(alone.geometry, alone.material as THREE.Material);
  const lume = new THREE.PointLight(0xffc68a, 0, 3.4, 1.4); lume.position.set(0, 1.7, -1.5); gruppo.add(lume); let prescelto: THREE.Vector3 | null = null, daVicino = false, forza = 0;
  const luna = new THREE.DirectionalLight(0x9db8ee, 1.15); luna.position.set(-5, 6.5, -8); gruppo.add(luna, luna.target);
  const cima = new THREE.HemisphereLight(0x33456e, 0x2a1a10, 0.85); gruppo.add(cima);
  const fiamma = creaFuocoCampo(qualita); sfuma(fiamma.gruppo, buttare); fiamma.gruppo.position.y = 0.10; fiamma.gruppo.scale.set(1.05, 0.50, 1.05); gruppo.add(fiamma.gruppo);
  const sotto = creaFuocoCampo(qualita); sfuma(sotto.gruppo, buttare, true); sotto.gruppo.position.set(0.05, 0.14, 0.09); sotto.gruppo.scale.set(1.0, 0.48, 1.0); gruppo.add(sotto.gruppo); // una seconda fiamma con un altro respiro: quando una si abbassa l'altra è alta
  // quello che si specchia nel metallo: una notte con un fuoco davanti
  const pm = new THREE.PMREMGenerator(renderer), stanza = new THREE.Scene(), palla = new THREE.Mesh(new THREE.SphereGeometry(5, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 v; void main(){ v=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 v; void main(){ vec3 d=normalize(v); vec3 c=mix(vec3(.050,.032,.020),vec3(.030,.048,.095),smoothstep(-.35,.35,d.y)); float f=max(0.,dot(d,normalize(vec3(0.,-.10,1.)))); c+=vec3(1.9,.72,.20)*pow(f,9.)*1.5+vec3(.45,.17,.05)*pow(f,2.); float l=max(0.,dot(d,normalize(vec3(-.45,.5,-.75)))); c+=vec3(.35,.45,.70)*pow(l,10.); gl_FragColor=vec4(c,1.); }' })); stanza.add(palla); const rt = pm.fromScene(stanza, 0.03); pm.dispose(); palla.geometry.dispose(); (palla.material as THREE.Material).dispose(); buttare.push(rt);
  gruppo.updateMatrixWorld(true); let vivo = 0;
  const viso = { p: new THREE.Vector3(), forza: 0 }, posa = lume.position.clone(); let pieno = 0;
  return { chiarore, viso, stendardo: panno.o, scelto(p, v) { prescelto = p; daVicino = v; },
    gruppo, ambiente: rt.texture,
    posti(quali) { const M = new THREE.Matrix4(), q = new THREE.Quaternion(), su = new THREE.Vector3(0, 1, 0); ceppi.count = quali.length; quali.forEach((p, i) => ceppi.setMatrixAt(i, M.compose(new THREE.Vector3(p.x, 0, p.z), q.setFromAxisAngle(su, p.giro), new THREE.Vector3(0.8, 0.72, 0.8)))); ceppi.instanceMatrix.needsUpdate = true; },
    aggiorna(dt, t, camera) {
      vivo = Math.min(1, vivo + dt * 0.8); uniformi.uTempo.value = t; const s = sobrio ? 0 : 1, f = 1 + s * (0.055 * Math.sin(t * 8.3) + 0.045 * Math.sin(t * 13.7 + 1) + 0.05 * Math.sin(t * 3.1 + 2)); // la fiamma respira, non lampeggia
      /* i bianchi non devono bruciarsi: da vicino la fiamma e la luna calano */ fuoco.intensity = 18.5 * f * vivo * (0.86 - 0.28 * quieto.value); luna.intensity = 1.15 * (1 - 0.35 * quieto.value); intorno.intensity = 4.2 * f * vivo * (1 - 0.45 * quieto.value); visi.forEach((v, i) => { v.intensity = (i ? 4.3 : 5.4) * f * vivo * (1 - 0.85 * quieto.value); /* da vicino basta il chiarore: le vesti bianche si brucerebbero */ }); intorno.position.lerp(chiarore, sobrio ? 1 : 1 - Math.exp(-3 * dt)); fuoco.position.x = s * 0.022 * Math.sin(t * 5.1); fuoco.position.y = 0.95 + s * 0.02 * Math.sin(t * 7.3); fiamma.aggiorna(t, camera.position as THREE.Vector3); const l = sobrio ? 1 : 1 - Math.exp(-5 * dt), al = (alone.material as THREE.ShaderMaterial).uniforms.uF!; quieto.value += ((daVicino ? 1 : 0) - quieto.value) * l;
      if (prescelto && Math.hypot(alone.position.x - prescelto.x, alone.position.z - prescelto.z) > 0.01) { forza -= forza * l * 1.6; if (forza < 0.06 || sobrio) { alone.position.set(prescelto.x, 0.02, prescelto.z); posa.set(prescelto.x * 0.66, 1.95, prescelto.z * 0.66); } } else forza += ((prescelto ? 1 : 0) - forza) * l; al.value = forza * (daVicino ? 0.22 : 1) * vivo; pieno += ((daVicino ? viso.forza : 0) - pieno) * l; if (daVicino) { lume.position.copy(viso.p); lume.decay = 2; lume.distance = 1.5; } else { lume.position.copy(posa); lume.decay = 1.4; lume.distance = 3.4; } lume.intensity = (daVicino ? LUME_VISO * pieno * forza : forza * (1.2 + 7.8 * THREE.MathUtils.smoothstep(Math.abs(posa.x), 0.25, 0.9))) * f * vivo; // in mezzo il fuoco illumina già in pieno
    },
    libera() { gruppo.removeFromParent(); for (const b of buttare) b.dispose(); for (const g of P.values()) g.dispose(); fuoco.dispose(); intorno.dispose(); lume.dispose(); for (const o of [...orli, ...visi]) o.dispose(); luna.dispose(); cima.dispose(); },
  };
}
