// L'INTERNO DELLA CRIPTA, provvisorio ma dignitoso: pavimento, muri, colonne e luci ai posti di packages/mappe/src/cripta.ts, con la pietra e i modelli che ci sono già.
// L'arte definitiva è della parte A: basta che tenga la stessa interfaccia (Mondo) e le quattro funzioni in più qui sotto. Tutto fermo in un disegno solo, con la luce delle fiaccole già cotta nei vertici.
import * as THREE from 'three';
import { cripta as L } from '@vaelora/mappe';
import { caricaModello } from '../grafica/carica.ts';
import type { Qualita } from '../grafica/qualita.ts';
import type { Mondo } from '../mondo/index.ts';
import { GLSL_RUMORE, STRATI, uniformi } from '../mondo/materiali.ts';

export interface ScenaCripta extends Mondo {
  radice: THREE.Group;
  /** quante porte sono aperte. subito = senza vederle scendere */ porte(aperte: number, subito?: boolean): void;
  /** quali dei tre ossari sono spezzati: la loro fiamma si spegne */ ossari(fatti: boolean[]): void;
  /** il forziere c'è dopo il Re; aperto = già preso */ forziere(c: 'no' | 'chiuso' | 'aperto'): void;
}
const S = (n: (typeof STRATI)[number]) => STRATI.indexOf(n), ALTO = L.MURO.alto, rad = Math.PI / 180, ALTA_FIACCOLA = 2.75;
type V3 = [number, number, number];
/** la luce di ogni luogo: fondo freddo e colore delle fiamme */
const ARIA: Record<L.IdStanza, { fondo: V3; fiamma: V3 }> = {
  scala: { fondo: [0.10, 0.12, 0.16], fiamma: [1, 0.5, 0.19] }, arco: { fondo: [0.07, 0.085, 0.11], fiamma: [1, 0.5, 0.19] }, ossari: { fondo: [0.055, 0.078, 0.085], fiamma: [1, 0.5, 0.19] },
  passaggio1: { fondo: [0.05, 0.07, 0.10], fiamma: [1, 0.5, 0.19] }, custode: { fondo: [0.05, 0.075, 0.13], fiamma: [0.85, 0.55, 0.32] }, passaggio2: { fondo: [0.06, 0.055, 0.095], fiamma: [1, 0.42, 0.16] }, trono: { fondo: [0.075, 0.055, 0.115], fiamma: [1, 0.38, 0.13] },
};
const STANZE = Object.entries(L.STANZE) as [L.IdStanza, L.Rettangolo][];
const stanzaDi = (x: number, z: number): L.IdStanza => (STANZE.find(([, r]) => x >= r.x0 - 0.6 && x <= r.x1 + 0.6 && z >= r.z0 && z <= r.z1) ?? STANZE[0]!)[0];

/** tutto quello che sta fermo: vertici in metri, disegno, strato della pietra, tinta e luce */
class Impasto {
  p: number[] = []; n: number[] = []; u: number[] = []; s: number[] = []; ix: number[] = [];
  /** quadrato da un angolo, con due lati, diviso in pezzi: la luce cotta ha bisogno di vertici */
  piano(o: V3, a: V3, b: V3, na: number, nb: number, strato: number, tinta: number, scala = 0.5, muovi?: (v: THREE.Vector3) => void) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), N = A.clone().cross(B).normalize(), la = A.length(), lb = B.length(), base = this.p.length / 3, v = new THREE.Vector3(), O = new THREE.Vector3(...o);
    // il disegno segue i metri del mondo: due pezzi vicini continuano la stessa pietra
    const piatto = Math.abs(N.y) > 0.5, corre = (q: THREE.Vector3): [number, number] => (piatto ? [q.x, q.z] : Math.abs(N.x) > 0.5 ? [q.z, -q.y] : [q.x, -q.y]);
    for (let j = 0; j <= nb; j++) for (let i = 0; i <= na; i++) { v.copy(O).addScaledVector(A, i / na).addScaledVector(B, j / nb); const [u, w] = corre(v); muovi?.(v); this.p.push(v.x, v.y, v.z); this.n.push(N.x, N.y, N.z); this.u.push(u * scala, w * scala); this.s.push(strato, tinta, 1); }
    for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) { const k = base + j * (na + 1) + i; this.ix.push(k, k + 1, k + na + 2, k, k + na + 2, k + na + 1); } void la; void lb;
  }
  /** scatola con la base in basso al centro, girata attorno a y */
  scatola(x: number, y: number, z: number, w: number, h: number, d: number, giro: number, strato: number, tinta: number, scala = 0.5) {
    const g = new THREE.BoxGeometry(w, h, d, Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), Math.max(1, Math.round(d))).translate(0, h / 2, 0); this.forma(g, new THREE.Matrix4().makeRotationY(giro * rad).setPosition(x, y, z), strato, tinta, scala);
  }
  forma(g: THREE.BufferGeometry, m: THREE.Matrix4, strato: number, tinta: number, scala = 0.5) {
    const base = this.p.length / 3, p = g.attributes.position!, n = g.attributes.normal!, v = new THREE.Vector3(), w = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); w.fromBufferAttribute(n, i); const a = Math.abs(w.x), b = Math.abs(w.y), c = Math.abs(w.z), [u, q] = b > a && b > c ? [v.x, v.z] : a > c ? [v.z, -v.y] : [v.x, -v.y]; v.applyMatrix4(m); w.applyMatrix3(nm).normalize(); this.p.push(v.x, v.y, v.z); this.n.push(w.x, w.y, w.z); this.u.push(u * scala + m.elements[12]! * 0.31, q * scala + m.elements[14]! * 0.17); this.s.push(strato, tinta, 1); }
    const ix = g.index!; for (let i = 0; i < ix.count; i++) this.ix.push(base + ix.getX(i)); g.dispose();
  }
  /** un pezzo dei nostri modelli: disegno, strato, tinta e ombra stanno già nei suoi vertici */
  modello(g: THREE.BufferGeometry, m: THREE.Matrix4, tinta?: number) {
    const base = this.p.length / 3, p = g.attributes.position!, n = g.attributes.normal!, u = g.attributes.uv!, c = g.attributes.color!, v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); this.u.push(u.getX(i) * 32, u.getY(i) * 32); this.s.push(Math.round(c.getW(i) * 255), tinta ?? c.getY(i), c.getX(i)); }
    const ix = g.index!; for (let i = 0; i < ix.count; i++) this.ix.push(base + ix.getX(i));
  }
  chiudi(luce: (x: number, y: number, z: number, n: V3) => V3): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), q = this.p.length / 3, l = new Float32Array(q * 3); for (let i = 0; i < q; i++) l.set(luce(this.p[i * 3]!, this.p[i * 3 + 1]!, this.p[i * 3 + 2]!, [this.n[i * 3]!, this.n[i * 3 + 1]!, this.n[i * 3 + 2]!]), i * 3);
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('pietra', new THREE.Float32BufferAttribute(this.s, 3)); g.setAttribute('luce', new THREE.BufferAttribute(l, 3)); g.setIndex(this.ix); g.computeBoundingSphere(); return g;
  }
}
/** la pietra della Cripta: le stesse trame del mondo, più la luce cotta e il buio in fondo */
function materiale(q: Qualita): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: 0.35 });
  m.onBeforeCompile = (s) => {
    for (const k of ['uCol', 'uRil', 'uTempo'] as const) s.uniforms[k] = uniformi[k];
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 pietra; attribute vec3 luce; varying vec2 vU; varying vec3 vLuce; varying vec3 vQ; varying vec2 vT; flat varying float vS;')
      .replace('#include <begin_vertex>', 'vec3 transformed=position; vU=uv; vLuce=luce; vS=pietra.x; vT=pietra.yz; vQ=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
precision highp sampler2DArray; uniform sampler2DArray uCol; uniform sampler2DArray uRil; uniform float uTempo; varying vec2 vU; varying vec3 vLuce; varying vec3 vQ; varying vec2 vT; flat varying float vS; float occ; ${GLSL_RUMORE}
vec3 piega(vec3 N, vec3 P, vec2 uv, vec2 xy, float forza){ vec3 q0=dFdx(P), q1=dFdy(P); vec2 s0=dFdx(uv), s1=dFdy(uv); vec3 a=cross(q1,N), b=cross(N,q0); vec3 T=a*s0.x+b*s1.x, B=a*s0.y+b*s1.y; float m=max(dot(T,T),dot(B,B)); float k=m==0.?0.:inversesqrt(m); vec2 n=(xy*2.-1.)*forza; n.y=-n.y; float z=sqrt(max(.05,1.-min(dot(n,n),.95))); return normalize(T*k*n.x+B*k*n.y+N*z); }`)
      .replace('#include <map_fragment>', `vec3 k=vec3(vU,vS); vec4 ril=texture(uRil,k); vec3 cc=texture(uCol,k).rgb*(.42+1.16*vT.x); float g1=rum(vQ.xz*.55+vQ.y*.7), g2=rum(vQ.zx*2.7+vQ.y*2.1);
cc=mix(vec3(dot(cc,vec3(.333))),cc,.55)*mix(vec3(.80,.84,.92),vec3(1.02,.98,.92),g1)*(.72+.42*g1+.16*g2); cc=mix(cc,cc*vec3(.55,.66,.52),smoothstep(.55,.8,g2*.5+g1*.6)*.55); diffuseColor.rgb=cc; occ=ril.a*(.35+.65*vT.y);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(ril.b,.3,1.);')
      .replace('#include <normal_fragment_maps>', `normal=piega(normal,-vViewPosition,k.xy,ril.rg,${q === 'bassa' ? '.8' : '1.2'});`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=cc*vLuce*(.35+.65*occ)*(.94+.06*sin(uTempo*7.3+vQ.x*.6)*sin(uTempo*4.1+vQ.z*.5))*(.62+.55*clamp(dot(normal,normalize((viewMatrix*vec4(.25,.8,.3,0.)).xyz))*.5+.5,0.,1.));')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=occ; reflectedLight.indirectSpecular*=occ*occ;')
      .replace('#include <opaque_fragment>', 'outgoingLight=mix(outgoingLight,vec3(.0035,.0048,.0085),1.-exp(-pow(length(vViewPosition)*.0165,1.6)));\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'cripta-' + q; return m;
}
const FINE = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
/** tutte le fiamme in un disegno solo: foglietti girati verso chi guarda. misura 0 = spenta */
function fiamme(voci: { x: number; y: number; z: number; s: number; c: V3 }[]) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const dove = new THREE.InstancedBufferAttribute(new Float32Array(voci.flatMap((v) => [v.x, v.y, v.z, v.s])), 4); dove.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('dove', dove); g.setAttribute('tinta', new THREE.InstancedBufferAttribute(new Float32Array(voci.flatMap((v) => v.c)), 3)); g.instanceCount = voci.length;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uTempo: uniformi.uTempo },
    vertexShader: 'attribute vec4 dove; attribute vec3 tinta; varying vec2 u; varying vec3 c; varying float f; void main(){ u=position.xy; c=tinta; f=dove.x*3.7+dove.z*5.1; vec3 d=normalize(cameraPosition-dove.xyz), s=normalize(vec3(d.z,0.,-d.x)); vec3 p=dove.xyz+(s*position.x*.95+vec3(0.,(position.y-.28)*1.9,0.))*dove.w+d*.12; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
    fragmentShader: `varying vec2 u; varying vec3 c; varying float f; uniform float uTempo; ${GLSL_RUMORE}
void main(){ vec2 p=vec2(u.x,(u.y-.28)*1.9); float al=exp(-dot(p*vec2(1.5,1.2)-vec2(0.,.2),p*vec2(1.5,1.2)-vec2(0.,.2))*2.6)*.20*smoothstep(1.,.55,abs(u.x))*smoothstep(0.,.22,u.y)*smoothstep(1.,.7,u.y);
 float t=uTempo*1.9; vec2 q=vec2(p.x*2.6,p.y*1.05); q.x+=(rum(vec2(q.y*2.3+f,t*.9))-.5)*.7*max(q.y,0.); float n=rum(vec2(q.x*2.6+f,q.y*2.6-t*1.5))*.6+rum(vec2(q.x*6.-f,q.y*5.5-t*2.6))*.4;
 float alt=(1.-pow(min(abs(q.x)/.82,1.),2.))*.98; float x=(alt-q.y)*1.9+(n-.5)*1.7*smoothstep(0.,.35,q.y+.1); x*=step(0.,q.y+.04)*smoothstep(1.,.8,abs(q.x)); float a=smoothstep(.05,.5,x);
 vec3 k=mix(c*.55,c*1.5,smoothstep(.1,.8,x)); k=mix(k,mix(c,vec3(1.),.62)*1.9,smoothstep(.85,1.7,x)); gl_FragColor=vec4(k*a+c*al,1.);${FINE}}` });
  const r = new THREE.Mesh(g, m); r.frustumCulled = false; r.renderOrder = 20; r.name = 'fiamme_cripta'; return { r, dove };
}
/** una lama di luce che scende: due foglietti incrociati */
function lama(x: number, y: number, z: number, raggio: number, alto: number, c: V3, forza: number) {
  const g = new THREE.CylinderGeometry(raggio * 0.55, raggio, alto, 20, 1, true).translate(0, alto / 2, 0), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uTempo: uniformi.uTempo, c: { value: new THREE.Vector3(...c) }, forza: { value: forza } },
    vertexShader: 'varying vec2 u; varying vec3 n; varying vec3 v; void main(){ u=uv; n=normalize(normalMatrix*normal); vec4 q=modelViewMatrix*vec4(position,1.); v=normalize(-q.xyz); gl_Position=projectionMatrix*q; }',
    fragmentShader: `varying vec2 u; varying vec3 n; varying vec3 v; uniform vec3 c; uniform float forza; uniform float uTempo; ${GLSL_RUMORE}\nvoid main(){ float b=pow(abs(dot(normalize(n),normalize(v))),2.2), h=smoothstep(0.,.12,u.y)*pow(u.y,.7)*smoothstep(1.,.86,u.y); float d=.6+.6*rum(vec2(u.x*18.,u.y*3.-uTempo*.12)); gl_FragColor=vec4(c*b*h*d*forza,1.);${FINE}}` });
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.renderOrder = 18; o.name = 'lama_di_luce'; return o;
}
/** il segno scolpito sulle porte: una tela sola, accesa */
function runa(): THREE.Texture {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!; x.translate(128, 128); x.strokeStyle = '#fff'; x.lineCap = 'round'; x.shadowColor = '#fff'; x.shadowBlur = 9; x.lineWidth = 5;
  for (const r of [112, 88, 38]) { x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); } x.lineWidth = 6;
  for (let i = 0; i < 12; i++) { x.save(); x.rotate((i / 12) * Math.PI * 2); x.beginPath(); x.moveTo(0, -107); x.lineTo(0, -94); if (i % 2) { x.moveTo(-6, -104); x.lineTo(6, -96); } x.stroke(); x.restore(); }
  for (let i = 0; i < 6; i++) { x.save(); x.rotate((i / 6) * Math.PI * 2); x.beginPath(); x.moveTo(0, -82); x.lineTo(0, -44); x.moveTo(-11, -68); x.lineTo(0, -56); x.lineTo(11, -68); x.stroke(); x.restore(); }
  x.beginPath(); x.moveTo(0, -24); x.lineTo(20, 12); x.lineTo(-20, 12); x.closePath(); x.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** geometrie dei modelli del mondo per nome, con le posizioni in metri */
async function pezzi(file: string, nomi: string[]): Promise<Map<string, THREE.BufferGeometry>> {
  const { scene } = await caricaModello(file), m = new Map<string, THREE.BufferGeometry>(); scene.updateMatrixWorld(true);
  scene.traverse((o) => { const k = o as THREE.Mesh; if (!k.isMesh) return; const n = [k.name, k.parent?.name ?? ''].map((s) => s.replace(/\.?\d{3}$/, '')).find((s) => nomi.includes(s)); if (!n || m.has(n)) return; const g = new THREE.BufferGeometry(), p = k.geometry.attributes.position!, q = k.geometry.attributes.normal!, pos = new Float32Array(p.count * 3), nor = new Float32Array(p.count * 3), v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(k.matrixWorld);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(k.matrixWorld).toArray(pos, i * 3); v.fromBufferAttribute(q, i).applyMatrix3(nm).normalize().toArray(nor, i * 3); } g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', k.geometry.attributes.uv!); g.setAttribute('color', k.geometry.attributes.color!); g.setIndex(k.geometry.index); m.set(n, g); });
  return m;
}
const posa = (x: number, y: number, z: number, giro = 0, s = 1, sy = s) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), giro * rad), new THREE.Vector3(s, sy, s));

export async function creaScenaCripta(scena: THREE.Scene, opz: { qualita: Qualita; ombre: number; raggioOmbre: number }): Promise<ScenaCripta> {
  const q = opz.qualita, H = L.altezzaCripta, radice = new THREE.Group(); radice.name = 'cripta';
  const [T, N] = await Promise.all([pezzi('/modelli/edifici/terre.glb', ['colonna_alta', 'lastra']), pezzi('/modelli/natura/natura.glb', ['ossa'])]);
  // ---------------------------------------------------------------- le luci cotte
  const OSSARIO: V3 = [0.22, 0.95, 0.62], luci: { x: number; y: number; z: number; c: V3; f: number; st: L.IdStanza }[] = L.FIACCOLE.map((t) => ({ x: t.x - Math.sin(t.giro * rad) * 0 + Math.sin(-t.giro * rad) * 0, y: H(t.x, t.z) + ALTA_FIACCOLA + 0.25, z: t.z, c: ARIA[stanzaDi(t.x, t.z)].fiamma, f: 5.2, st: stanzaDi(t.x, t.z) }));
  for (const o of L.SALE[0].ossari) luci.push({ x: o.x, y: H(o.x, o.z) + 1.7, z: o.z, c: OSSARIO, f: 1.6, st: 'ossari' });
  luci.push({ x: 0, y: H(0, 78) + 2.6, z: 78, c: [0.55, 0.75, 1], f: 5, st: 'scala' }, { x: 0, y: H(0, -80) + 4.4, z: -78, c: [0.52, 0.3, 1], f: 7, st: 'trono' }, { x: 0, y: H(0, -19) + 4.5, z: -19, c: [0.3, 0.5, 1], f: 6, st: 'custode' });
  const vicine: Partial<Record<L.IdStanza, L.IdStanza[]>> = { scala: ['arco'], arco: ['scala', 'ossari'], ossari: ['arco'], passaggio1: ['custode'], custode: ['passaggio1'], passaggio2: ['trono'], trono: ['passaggio2'] };
  const luce = (x: number, y: number, z: number, n: V3): V3 => { const st = stanzaDi(x, z), a = ARIA[st].fondo, r: V3 = [a[0] * (0.8 + 0.3 * n[1]), a[1] * (0.8 + 0.3 * n[1]), a[2] * (0.8 + 0.3 * n[1])]; for (const l of luci) { if (l.st !== st && !vicine[st]?.includes(l.st)) continue; const dx = l.x - x, dy = l.y - y, dz = l.z - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > 260) continue; const d = Math.sqrt(d2) || 1, k = (l.f * Math.max(0.08, 0.35 + 0.65 * ((dx * n[0] + dy * n[1] + dz * n[2]) / d)) * (l.st === st ? 1 : 0.5) * (1 - d2 / 260)) / (2.4 + d2 * 0.55); r[0] += l.c[0] * k; r[1] += l.c[1] * k; r[2] += l.c[2] * k; } return r; };
  // ---------------------------------------------------------------- pietra
  const I = new Impasto(), LASTRE = S('lastre'), PIETRA = S('pietra'), SASSO = S('sasso');
  for (const [id, r] of STANZE) { const w = r.x1 - r.x0, d = r.z1 - r.z0, soffitto = Math.max(H(0, r.z0), H(0, r.z1)) + ALTO;
    I.piano([r.x0 - 1, 0, r.z1], [w + 2, 0, 0], [0, 0, -d], Math.round(w / 1) + 2, Math.round(d / 1), LASTRE, id === 'trono' ? 0.3 : 0.36, 0.42, (v) => { v.y = H(v.x, v.z); });
    I.piano([r.x0 - 1, soffitto, r.z0], [w + 2, 0, 0], [0, 0, d], Math.round(w / 2) + 1, Math.round(d / 2), SASSO, 0.13, 0.3);
    if (d > 20) for (let z = r.z0 + 6; z < r.z1 - 2; z += 12) I.scatola((r.x0 + r.x1) / 2, soffitto - 0.75, z, w + 1, 0.8, 1.1, 0, PIETRA, 0.34); }
  // muri: parete, zoccolo e cornice. La faccia guarda dentro
  for (const o of L.MURI) { const s = Math.sin(o.giro * rad), c = Math.cos(o.giro * rad), P = L.MURO.pezzo, m = P / 2, y0 = H(o.x, o.z) - 1.6, alto = ALTO + 4.2;   // dal pavimento più basso a sopra il soffitto
    const f = { x: o.x + s * 0.5, z: o.z + c * 0.5 }, ax: V3 = [c * P, 0, -s * P]; I.piano([f.x - c * m, y0, f.z + s * m], ax, [0, alto, 0], 4, 9, PIETRA, 0.42, 0.36);
    const st = stanzaDi(f.x + s * 0.7, f.z + c * 0.7), piede = Math.min(H(f.x - c * m, f.z + s * m), H(f.x + c * m, f.z - s * m)); I.scatola(f.x + s * 0.09, piede - 0.3, f.z + c * 0.09, P, 0.95, 0.34, o.giro, PIETRA, 0.3); if (st !== 'arco' && st !== 'passaggio1' && st !== 'passaggio2') I.scatola(f.x + s * 0.1, H(o.x, o.z) + ALTO - 1.25, f.z + c * 0.1, P, 0.4, 0.4, o.giro, PIETRA, 0.36); }
  // stipiti e architravi dove le sale si stringono
  for (const [z, d] of [[63.6, 1], [55.6, 1], [12.5, 1], [-0.5, 1], [-31.6, 1], [-44.4, 1]] as const) { const y = H(0, z); for (const l of [-1, 1]) I.scatola(l * 4.3, y - 0.6, z, 1.1, ALTO - 1, 1.5 * d, 0, PIETRA, 0.4); I.scatola(0, y + ALTO - 1.7, z, 9.8, 2.2, 1.6, 0, PIETRA, 0.36); }
  const col = T.get('colonna_alta')!; col.computeBoundingBox(); const kc = (ALTO + 0.4) / (col.boundingBox!.max.y - col.boundingBox!.min.y);
  for (const [i, c] of L.COLONNE.entries()) { const y = H(c.x, c.z); I.scatola(c.x, y - 0.3, c.z, 1.75, 0.62, 1.75, 0, PIETRA, 0.32); I.modello(col, posa(c.x, y - 0.1 - col.boundingBox!.min.y * kc, c.z, i * 67, 1.22, kc)); I.scatola(c.x, y + ALTO - 0.95, c.z, 1.9, 0.6, 1.9, 0, PIETRA, 0.34); }
  // fiaccole: mensola e tazza
  for (const t of L.FIACCOLE) { const y = H(t.x, t.z), g = -t.giro, s = Math.sin(t.giro * rad), c = Math.cos(t.giro * rad); void g; I.scatola(t.x - s * 0.25, y + ALTA_FIACCOLA - 0.5, t.z - c * 0.25, 0.16, 0.16, 0.6, t.giro, S('legno'), 0.12); I.forma(new THREE.CylinderGeometry(0.24, 0.1, 0.34, 8, 1), posa(t.x, y + ALTA_FIACCOLA - 0.12, t.z), S('dettagli'), 0.12); }
  // ossari: un altare con le ossa
  const ossa = N.get('ossa'); for (const [i, o] of L.SALE[0].ossari.entries()) { const y = H(o.x, o.z); I.scatola(o.x, y - 0.2, o.z, 1.9, 0.5, 1.9, o.giro, PIETRA, 0.3); I.scatola(o.x, y + 0.3, o.z, 1.45, 0.75, 1.45, o.giro + 4, PIETRA, 0.42); if (ossa) for (let k = 0; k < 3; k++) I.modello(ossa, posa(o.x + Math.sin(k * 2.1 + i) * 0.3, y + 1.02 + k * 0.07, o.z + Math.cos(k * 2.1 + i) * 0.3, k * 120 + i * 40, 0.55), 0.85); }
  if (ossa) for (const [x, z, g, s] of [[-17, 53, 20, 1], [16.5, 18, 200, 1.1], [-9, 30, 90, 0.8], [9, 47, 310, 0.9], [-13.5, -29, 140, 0.9], [14, -3, 60, 0.8], [-17, -48, 30, 1.1], [17, -64, 250, 1], [-16.5, -77, 100, 1]] as const) I.modello(ossa, posa(x, H(x, z), z, g, s), 0.7);
  // tombe lungo i lati del Custode, monoliti e trono in fondo
  for (const z of [-14, -20]) for (const l of [-1, 1]) { I.scatola(l * 14.2, H(0, z) - 0.2, z, 2.2, 1, 1.1 * 2, 0, PIETRA, 0.34); I.modello(T.get('lastra')!, posa(l * 14.2, H(0, z) + 0.78, z, 90 + l * 7, 0.92)); }
  const yt = H(0, L.TRONO.z); I.scatola(0, yt - 0.3, L.TRONO.z, 3.4, 0.65, 3, 0, PIETRA, 0.3); I.scatola(0, yt + 0.35, L.TRONO.z + 0.15, 1.9, 0.85, 1.7, 0, PIETRA, 0.22); I.scatola(0, yt + 0.35, L.TRONO.z - 0.95, 2.3, 4.3, 0.6, 0, PIETRA, 0.24); for (const l of [-1, 1]) { I.scatola(l * 1.12, yt + 0.35, L.TRONO.z + 0.15, 0.42, 1.5, 1.8, 0, PIETRA, 0.28); I.scatola(l * 1.12, yt + 0.35, L.TRONO.z - 0.95, 0.5, 5.1, 0.8, 0, PIETRA, 0.26); for (const [y, w, h] of [[-0.2, 1.7, 0.7], [0.5, 1.15, 3.5], [4, 1.5, 0.35], [4.35, 0.85, 0.5]] as const) I.scatola(l * 4.4, yt + y, L.TRONO.z - 1.2, w, h, w, 0, PIETRA, 0.3); }
  I.scatola(0, yt + 4.5, L.TRONO.z - 0.95, 3, 0.5, 0.9, 0, PIETRA, 0.3); for (let k = 0; k < 3; k++) I.scatola(0, H(0, -72.4) - 0.45 + k * 0.16, -72.7 - k * 0.42, 39, 0.3, 0.6, 0, PIETRA, 0.34);
  // la scala da cui si è scesi, in fondo all'ingresso
  for (let k = 0; k < 7; k++) I.scatola(0, H(0, 79) - 0.1 + k * 0.28, 78.9 + k * 0.17, 5.4, 0.3, 0.5, 0, PIETRA, 0.4); for (const l of [-1, 1]) I.scatola(l * 3.1, H(0, 79) - 0.2, 79, 0.9, 5.6, 1.4, 0, PIETRA, 0.36); I.scatola(0, H(0, 79) + 5, 79, 7.1, 1, 1.5, 0, PIETRA, 0.34);
  const pietra = materiale(q), solido = new THREE.Mesh(I.chiudi(luce), pietra); solido.receiveShadow = true; solido.matrixAutoUpdate = false; solido.name = 'pietra_cripta'; radice.add(solido);
  // ---------------------------------------------------------------- quello che si muove
  const segno = runa(), acceso = new THREE.MeshBasicMaterial({ map: segno, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(0.35, 0.9, 1.5) });
  const porte = L.PORTE.map((p) => { const G = new Impasto(); G.scatola(0, 0, 0, 7.9, ALTO - 1.2, 0.85, 0, PIETRA, 0.4); for (const l of [-1, 1]) G.scatola(l * 2.9, 0, 0, 0.5, ALTO - 1.2, 1.05, 0, PIETRA, 0.28); G.scatola(0, 0.2, 0, 7.9, 0.5, 1.05, 0, PIETRA, 0.28); const y = H(p.x, p.z) - 0.35, o = new THREE.Mesh(G.chiudi((x, yy, z, n) => luce(x + p.x, yy + y, z + p.z + n[2] * 1.4, n)), pietra), g = new THREE.Group(); o.receiveShadow = true; g.add(o); for (const l of [1, -1]) { const r = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), acceso); r.position.set(0, 2.9, l * 0.47); r.rotation.y = l > 0 ? 0 : Math.PI; g.add(r); } g.position.set(p.x, y, p.z); radice.add(g); return { g, y, k: 0, vuole: 0 }; });
  const voci = [...L.FIACCOLE.map((t) => ({ x: t.x, y: H(t.x, t.z) + ALTA_FIACCOLA + 0.1, z: t.z, s: 0.62, c: ARIA[stanzaDi(t.x, t.z)].fiamma })), ...L.SALE[0].ossari.map((o) => ({ x: o.x, y: H(o.x, o.z) + 1.25, z: o.z, s: 1.05, c: OSSARIO }))], fuoco = fiamme(voci); radice.add(fuoco.r);
  radice.add(lama(0, H(0, -19), -19, 3.2, ALTO, [0.25, 0.45, 1], 0.16), lama(0, yt, L.TRONO.z + 0.4, 3, ALTO, [0.5, 0.28, 1], 0.24), lama(0, H(0, 78), 78, 2.1, 5, [0.45, 0.7, 1], 0.5));
  // il forziere: cassa, coperchio che si alza, oro acceso
  const cassa = new THREE.Group(), base = new Impasto(), sopra = new Impasto(), LEGNO = S('assi'), ORO = new THREE.MeshStandardMaterial({ color: 0xc9902e, roughness: 0.32, metalness: 0.85, emissive: 0x4a2c06 }), F = L.FORZIERE, yf = H(F.x, F.z); base.scatola(0, 0, 0, 1.7, 0.75, 1.05, 0, LEGNO, 0.35); sopra.scatola(0, 0, 0.52, 1.74, 0.34, 1.09, 0, LEGNO, 0.4);
  const luceF = (_x: number, _y: number, _z: number, n: V3): V3 => [0.75 + 0.3 * n[1], 0.5 + 0.2 * n[1], 0.28]; const corpo = new THREE.Mesh(base.chiudi(luceF), pietra), coperchio = new THREE.Group(), sotto = new THREE.Mesh(sopra.chiudi(luceF), pietra); coperchio.position.set(0, 0.75, -0.52); coperchio.add(sotto);
  const oro = (w: number, h: number, d: number, x: number, y: number, z: number, a: THREE.Object3D) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), ORO); o.position.set(x, y, z); o.castShadow = q !== 'bassa'; a.add(o); }; for (const x of [-0.72, 0, 0.72]) { oro(0.12, 0.79, 1.1, x, 0.385, 0, cassa); oro(0.12, 0.38, 1.13, x, 0.17, 0.52, coperchio); } oro(1.76, 0.07, 1.1, 0, 0.74, 0, cassa); oro(0.3, 0.32, 0.08, 0, 0.02, 1.08, coperchio);
  const bagliore = lama(0, 0.5, 0, 1, 4.2, [1, 0.62, 0.18], 0.7); corpo.castShadow = sotto.castShadow = q !== 'bassa'; cassa.add(corpo, coperchio, bagliore); cassa.position.set(F.x, yf, F.z); cassa.visible = false; radice.add(cassa); let alzato = 0, vuoleAlzato = 0;
  // ---------------------------------------------------------------- luci vere: una dall'alto per le ombre, e le fiaccole più vicine per i personaggi. Il numero non cambia mai, così niente si ricompila
  const sole = new THREE.DirectionalLight(new THREE.Color(0.62, 0.72, 1), q === 'bassa' ? 1.5 : 1.25); sole.castShadow = true; const R = opz.raggioOmbre * 0.6; sole.shadow.mapSize.set(opz.ombre, opz.ombre); Object.assign(sole.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 60 }); sole.shadow.camera.updateProjectionMatrix(); sole.shadow.bias = -0.0004; sole.shadow.normalBias = 0.02;
  const fondo = new THREE.HemisphereLight(new THREE.Color(0.42, 0.5, 0.72), new THREE.Color(0.32, 0.22, 0.16), 0.85); radice.add(sole, sole.target, fondo); const vere = Array.from({ length: { bassa: 2, media: 3, alta: 5, ultra: 6 }[q] }, () => { const l = new THREE.PointLight(0xffffff, 0, 15, 1.6); radice.add(l); return l; }); let scelte = luci.slice(0, vere.length), rivedi = 0;
  const cam = new THREE.Vector3(); scena.add(radice);

  return {
    radice, sole, puntiFuoco: [], pronto: async () => {},
    porte(n, subito) { porte.forEach((p, i) => { p.vuole = i < n ? 1 : 0; if (subito) p.k = p.vuole; }); },
    ossari(fatti) { const a = fuoco.dove; fatti.forEach((f, i) => a.setW(L.FIACCOLE.length + i, f ? 0 : 1.05)); a.needsUpdate = true; },
    forziere(c) { if (c === 'no') alzato = 0; cassa.visible = c !== 'no'; vuoleAlzato = c === 'aperto' ? 1 : 0; bagliore.visible = c === 'chiuso'; },
    aggiorna(dt, tempo, camera, g) {
      uniformi.uTempo.value = tempo; uniformi.uGiocatore.value.set(g.x, g.y, g.z); camera.updateMatrixWorld(); cam.setFromMatrixPosition(camera.matrixWorld); uniformi.uCam.value.copy(cam);
      for (const p of porte) { p.k += Math.sign(p.vuole - p.k) * Math.min(Math.abs(p.vuole - p.k), dt / 2.6); p.g.position.y = p.y - (ALTO - 1) * p.k * p.k * (3 - 2 * p.k); p.g.position.x = p.k > 0 && p.k < 1 ? Math.sin(tempo * 47) * 0.012 : 0; p.g.visible = p.k < 0.999; } acceso.color.setRGB(0.35, 0.9, 1.5).multiplyScalar(0.62 + 0.22 * Math.sin(tempo * 1.7));
      alzato += (vuoleAlzato - alzato) * (1 - Math.exp(-5 * dt)); coperchio.rotation.x = -1.9 * alzato;
      sole.target.position.set(g.x, g.y, g.z); sole.position.set(g.x + 4, g.y + 26, g.z + 7); sole.target.updateMatrixWorld();
      if ((rivedi -= dt) <= 0) { rivedi = 0.25; scelte = [...luci].sort((a, b) => Math.hypot(a.x - g.x, a.z - g.z) - Math.hypot(b.x - g.x, b.z - g.z)).slice(0, vere.length); }
      vere.forEach((l, i) => { const v = scelte[i]!, stessa = l.position.x === v.x && l.position.z === v.z, meta = v.f * 2.6 * (0.9 + 0.1 * Math.sin(tempo * 9 + v.x)); if (!stessa) { l.intensity -= dt * 40; if (l.intensity <= 0) { l.intensity = 0; l.position.set(v.x, v.y, v.z); l.color.setRGB(...v.c); } } else l.intensity += (meta - l.intensity) * (1 - Math.exp(-6 * dt)); });
    },
    collisioniCamera(da, a) {
      // staccata dai muri quanto sporgono fiaccole e cornici; dentro una colonna o un ossario non ci si ferma mai: si va un po' più avanti
      const tot = da.distanceTo(a), passi = Math.ceil(tot / 0.2), pieno = (x: number, z: number) => L.COLONNE.some((c) => Math.hypot(c.x - x, c.z - z) < 1.35) || L.SALE[0].ossari.some((c) => Math.hypot(c.x - x, c.z - z) < 1.7), qui = (k: number) => { for (let d = tot * k; d > 1.2; d -= 0.2) { const q = d / tot; if (!pieno(da.x + (a.x - da.x) * q, da.z + (a.z - da.z) * q)) return d; } return 1.2; };
      for (let i = 1; i <= passi; i++) { const k = i / passi, x = da.x + (a.x - da.x) * k, y = da.y + (a.y - da.y) * k, z = da.z + (a.z - da.z) * k, h = H(x, z);
        if (y < h + 0.3 || y > h + ALTO - 0.9 || !STANZE.some(([, r]) => { const b = Math.abs(x) < 2.9 ? -0.45 : 1.15; return x > r.x0 + 1.15 && x < r.x1 - 1.15 && z > r.z0 + b && z < r.z1 - b; }) || L.PORTE.some((p, j) => porte[j]!.k < 0.5 && Math.abs(z - p.z) < 0.8)) return qui((i - 1) / passi); } return qui(1);
    },
    libera() { radice.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); }); pietra.dispose(); segno.dispose(); acceso.dispose(); ORO.dispose(); sole.shadow.map?.dispose(); scena.remove(radice); },
  };
}
