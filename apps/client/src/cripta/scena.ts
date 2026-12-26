// L'INTERNO DELLA CRIPTA, provvisorio ma che sta in piedi da solo: tre sale che si riconoscono da lontano (ossa e verde, guardiani e blu, trono e viola) ai posti di packages/mappe/src/cripta.ts.
// L'arte definitiva è della parte A: basta che tenga la stessa interfaccia (Mondo) e le funzioni in più qui sotto. Niente da scaricare di nuovo: le trame e i modelli del mondo, le forme di arredo.ts.
import * as THREE from 'three';
import { cripta as L } from '@vaelora/mappe';
import { caricaModello } from '../grafica/carica.ts';
import type { Qualita } from '../grafica/qualita.ts';
import type { Mondo } from '../mondo/index.ts';
import { GLSL_RUMORE, uniformi } from '../mondo/materiali.ts';
import * as A from './arredo.ts';
import { Impasto, materiale, rad, S, type V3 } from './impasto.ts';

export interface ScenaCripta extends Mondo {
  radice: THREE.Group;
  /** quante porte sono aperte. subito = senza vederle scendere */ porte(aperte: number, subito?: boolean): void;
  /** quali dei tre ossari sono spezzati: la loro fiamma si spegne */ ossari(fatti: boolean[]): void;
  /** il forziere c'è dopo il Re; aperto = già preso */ forziere(c: 'no' | 'chiuso' | 'aperto'): void;
  /** dov'è il capo della sala: una luce lo segue da dietro e lo stacca dal fondo */ capo(dove: (() => { x: number; z: number } | null) | null): void;
}
const ALTO = L.MURO.alto, ALTA_FIACCOLA = 2.75;
/** la luce di ogni luogo: fondo freddo e colore delle fiamme */
const CALDA: V3 = [1, 0.5, 0.19], ARIA: Record<L.IdStanza, { fondo: V3; fiamma: V3; /** in che pezzo di Cripta sta: si disegna solo quello che si può vedere */ zona: 0 | 1 | 2 }> = {
  scala: { fondo: [0.07, 0.09, 0.13], fiamma: CALDA, zona: 0 }, arco: { fondo: [0.05, 0.065, 0.08], fiamma: CALDA, zona: 0 }, ossari: { fondo: [0.036, 0.062, 0.054], fiamma: [1, 0.56, 0.2], zona: 0 },
  passaggio1: { fondo: [0.035, 0.055, 0.09], fiamma: CALDA, zona: 0 }, custode: { fondo: [0.03, 0.05, 0.10], fiamma: [0.24, 0.56, 1], zona: 1 }, passaggio2: { fondo: [0.045, 0.04, 0.08], fiamma: [1, 0.36, 0.12], zona: 1 }, trono: { fondo: [0.055, 0.036, 0.085], fiamma: [1, 0.34, 0.1], zona: 2 },
};
const STANZE = Object.entries(L.STANZE) as [L.IdStanza, L.Rettangolo][];
const fuoriDi = (r: L.Rettangolo, x: number, z: number) => Math.max(r.x0 - x, x - r.x1, r.z0 - z, z - r.z1, 0), stanzaDi = (x: number, z: number): L.IdStanza => STANZE.reduce((a, b) => (fuoriDi(b[1], x, z) < fuoriDi(a[1], x, z) - 1e-6 ? b : a))[0];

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
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.renderOrder = 18; o.name = 'lama_di_luce'; Object.assign(o.userData, { forza, raggio }); return o;
}
/** il segno scolpito sulle porte: una tela sola, accesa */
function runa(): THREE.Texture {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d')!; x.scale(2, 2); x.translate(128, 128); x.strokeStyle = '#fff'; x.lineCap = 'round'; x.shadowColor = '#fff'; x.shadowBlur = 9; x.lineWidth = 5;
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
/** un alone tondo che guarda sempre chi gioca */
let tonda: THREE.Texture | null = null;
function alone(x: number, y: number, z: number, misura: number, c: V3, forza: number) {
  if (!tonda) { const k = document.createElement('canvas'); k.width = k.height = 128; const d = k.getContext('2d')!, g = d.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [p, a] of [[0, 1], [0.18, 0.62], [0.42, 0.24], [0.7, 0.06], [1, 0]] as const) g.addColorStop(p, `rgba(255,255,255,${a})`); d.fillStyle = g; d.fillRect(0, 0, 128, 128); tonda = new THREE.CanvasTexture(k); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tonda, color: new THREE.Color(...c).multiplyScalar(forza), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.position.set(x, y, z); s.scale.setScalar(misura); s.renderOrder = 17; s.name = 'alone'; return s;
}
/** la polvere che passa nella luce: puntini lenti dentro colonne d'aria. Un disegno solo */
function polvere(dove: { x: number; y: number; z: number; r: number; h: number; c: V3; n: number }[], densita: number) {
  const r = A.dado(41), p: number[] = [], c: number[] = []; for (const d of dove) for (let i = 0; i < d.n; i++) { const a = r() * 6.283, k = Math.sqrt(r()) * d.r; p.push(d.x + Math.sin(a) * k, d.y + r() * d.h, d.z + Math.cos(a) * k); c.push(...d.c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('tinta', new THREE.Float32BufferAttribute(c, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTempo: uniformi.uTempo, px: { value: densita } },
    vertexShader: 'attribute vec3 tinta; varying vec3 c; uniform float uTempo; uniform float px; void main(){ vec3 p=position; float f=p.x*7.1+p.z*3.3; p+=vec3(sin(uTempo*.21+f),sin(uTempo*.13+f*1.7)*.8,cos(uTempo*.17+f))*.45; vec4 q=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; gl_PointSize=clamp(px*(34.+22.*fract(f))/-q.z,1.5,9.*px); c=tinta*(.35+.65*pow(.5+.5*sin(uTempo*.9+f*2.3),3.))*smoothstep(.8,2.5,-q.z)*smoothstep(34.,12.,-q.z); }',
    fragmentShader: `varying vec3 c; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(c*pow(max(0.,1.-d),1.8),1.);${FINE}}` });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 19; o.name = 'polvere_cripta'; return o;
}

export async function creaScenaCripta(scena: THREE.Scene, opz: { qualita: Qualita; ombre: number; raggioOmbre: number }): Promise<ScenaCripta> {
  const q = opz.qualita, H = L.altezzaCripta, radice = new THREE.Group(), ricco = q === 'alta' || q === 'ultra'; radice.name = 'cripta';
  A.alleggerisci(!ricco); const [T, N] = await Promise.all([pezzi('/modelli/edifici/terre.glb', ['colonna_alta', 'colonna_giu']), pezzi('/modelli/natura/natura.glb', ['ossa'])]);
  // ---------------------------------------------------------------- le luci cotte
  const OSSARIO: V3 = [0.22, 0.95, 0.5], GELO: V3 = [0.25, 0.55, 1], VIOLA: V3 = [0.56, 0.3, 1], luci: { x: number; y: number; z: number; c: V3; f: number; st: L.IdStanza }[] = [], voci: { x: number; y: number; z: number; s: number; c: V3 }[] = [];
  const lume = (x: number, z: number, y: number, c: V3, f: number) => luci.push({ x, y: H(x, z) + y, z, c, f, st: stanzaDi(x, z) }), fiamma = (x: number, y: number, z: number, s: number, c: V3) => voci.push({ x, y, z, s, c });
  // gli ossari stanno per primi fra le fiamme: si spengono uno alla volta
  for (const o of L.SALE[0].ossari) { lume(o.x, o.z, 1.9, OSSARIO, 4.4); fiamma(o.x, H(o.x, o.z) + 1.42, o.z, 1.15, OSSARIO); }
  for (const t of L.FIACCOLE) { const c = ARIA[stanzaDi(t.x, t.z)].fiamma; lume(t.x, t.z, ALTA_FIACCOLA + 0.25, c, c[2] > 0.5 ? 4 : 5.6); fiamma(t.x, H(t.x, t.z) + ALTA_FIACCOLA + 0.1, t.z, 0.62, c); }
  lume(0, 78, 2.6, [0.55, 0.75, 1], 5); lume(0, 21, 5.2, OSSARIO, 2.2); lume(0, -19, 4.5, GELO, 8); lume(0, -79, 4.2, VIOLA, 13); lume(0, -66, 5.6, [0.62, 0.5, 1], 9);
  // ---------------------------------------------------------------- pietra: per ogni pezzo di Cripta la struttura (ferma, non fa ombra) e gli arredi
  const strutture = [new Impasto(), new Impasto(), new Impasto()] as const, arredi = [new Impasto(), new Impasto(), new Impasto()] as const, LASTRE = S('lastre'), PIETRA = S('pietra'), SASSO = S('sasso'), r = A.dado(20), suolo = (x: number, z: number, g = 0, s = 1) => A.posa(x, H(x, z), z, g, s);
  for (const [id, k] of STANZE) { const w = k.x1 - k.x0, d = k.z1 - k.z0, soffitto = Math.max(H(0, k.z0), H(0, k.z1)) + ALTO, I = strutture[ARIA[id].zona];
    I.tono = 'pavimento'; I.piano([k.x0 - 1, 0, k.z1], [w + 2, 0, 0], [0, 0, -d], Math.round(w / 1) + 2, Math.round(d / 1), LASTRE, 0.4, 0.42, (v) => { v.y = H(v.x, v.z); }); I.tono = 'pietra';
    I.piano([k.x0 - 1, soffitto, k.z0], [w + 2, 0, 0], [0, 0, d], Math.round(w / 2) + 1, Math.round(d / 2), SASSO, 0.1, 0.3); }
  // muri: parete a quadretti con i suoi buchi (loculi, nicchie), zoccolo e cornice. La faccia guarda dentro
  type Buco = { u0: number; u1: number; v0: number; v1: number; fondo: number };
  const VUOTE = L.FIACCOLE.map((t) => ({ x: t.x, z: t.z, r: 1.95 })), libero = (x: number, z: number) => VUOTE.every((t) => Math.hypot(t.x - x, t.z - z) > t.r);
  for (const o of L.MURI) {
    const s = Math.sin(o.giro * rad), c = Math.cos(o.giro * rad), P = L.MURO.pezzo, m = P / 2, f = { x: o.x + s * 0.5, z: o.z + c * 0.5 }, st = stanzaDi(f.x + s * 0.7, f.z + c * 0.7), I = strutture[ARIA[st].zona], B = arredi[ARIA[st].zona], y = H(f.x, f.z), lato = Math.abs(o.giro) === 90, buchi: Buco[] = [], base = A.posa(f.x, y, f.z, o.giro);
    const pt = (u: number, v: number, w = 0): V3 => [f.x + c * u + s * w, y + v, f.z - s * u + c * w];
    if (st === 'ossari' && libero(f.x, f.z) && Math.abs(f.x) > 6) for (let k = 0; k < 3; k++) buchi.push({ u0: -1.55, u1: 1.55, v0: 0.72 + k * 1.24, v1: 1.62 + k * 1.24, fondo: 0.85 });
    const guardiano = st === 'custode' && (lato ? [-2, -14, -18, -30].includes(o.z) : Math.abs(f.x) === 10), re = st === 'trono' && (lato ? [-50, -66, -78].includes(o.z) : Math.abs(f.x) === 14 && o.z < -80); if (guardiano || re) buchi.push({ u0: -0.95, u1: 0.95, v0: 0.5, v1: 3.9, fondo: 0.95 });
    const us = [...new Set([-m, -1, 0, 1, m, ...buchi.flatMap((b) => [b.u0, b.u1])])].sort((a, b) => a - b), vs = [...new Set([-1.6, 0, 1, 2, 3, 4, 5, 6, 7, 9.6, ...buchi.flatMap((b) => [b.v0, b.v1])])].sort((a, b) => a - b);
    const tela = (o2: V3, a: V3, b: V3, na: number, nb: number) => I.piano(o2, a, b, na, nb, PIETRA, 0.42, 0.36), via = (d: V3, k: number): V3 => [d[0] * k, d[1] * k, d[2] * k], ax: V3 = [c, 0, -s], su: V3 = [0, 1, 0], n: V3 = [s, 0, c];
    for (let i = 0; i + 1 < us.length; i++) for (let j = 0; j + 1 < vs.length; j++) { const [a, b, v0, v1] = [us[i]!, us[i + 1]!, vs[j]!, vs[j + 1]!]; if (buchi.some((k) => a >= k.u0 - 1e-6 && b <= k.u1 + 1e-6 && v0 >= k.v0 - 1e-6 && v1 <= k.v1 + 1e-6)) continue; tela(pt(a, v0), via(ax, b - a), via(su, v1 - v0), 1, 1); }
    for (const b of buchi) { const w = b.u1 - b.u0, h = b.v1 - b.v0, d = b.fondo; I.aria = 0.5; tela(pt(b.u0, b.v0, -d), via(su, h), via(n, d), 2, 2); tela(pt(b.u1, b.v0, -d), via(n, d), via(su, h), 2, 2); tela(pt(b.u0, b.v0, -d), via(n, d), via(ax, w), 2, 3); tela(pt(b.u0, b.v1, -d), via(ax, w), via(n, d), 3, 2); I.aria = 0.3; tela(pt(b.u0, b.v0, -d), via(ax, w), via(su, h), 3, 3); I.aria = 1; }
    if (st === 'ossari' && buchi.length) {   // loculi: file di teschi, cataste di ossa viste di punta, un corpo disteso, qualche ripiano vuoto
      for (const [k, b] of buchi.entries()) { const cosa = (r() * 3.6) | 0, posto = (u: number, v: number, w: number, g = 0, m2 = 1) => base.clone().multiply(A.pezzo(u, b.v0 + v, w, 0, g, 0, m2)); B.aria = 0.85; I.scatola(...pt(0, b.v0 - 0.2, 0.07), 3.5, 0.2, 0.3, o.giro, PIETRA, 0.46);
        if (cosa === 0 || (k === 1 && cosa === 3)) for (let i = 0; i < 7; i++) { if (r() < 0.12) continue; A.teschio(B, posto(-1.28 + i * 0.43 + r() * 0.05, 0, -0.32 - r() * 0.12, r() * 26 - 13, 0.4), 0.42 + r() * 0.2); }
        else if (cosa === 1) { for (let i = 0; i < 17; i++) for (let j = 0; j < 4; j++) { if (j === 3 && r() < 0.5) continue; A.metti(B, posto(-1.42 + i * 0.178 + (j % 2) * 0.085, 0.09 + j * 0.155, -0.36 - r() * 0.07), new THREE.ConeGeometry(0.088, 0.09, 6, 1, true).rotateX(Math.PI / 2), new THREE.Matrix4(), 'osso', S('intonaco'), 0.26 + r() * 0.34); } if (r() < 0.6) A.teschio(B, posto(r() - 0.5, 0.56, -0.36, r() * 30 - 15, 0.38), 0.55); }
        else if (cosa === 2 && N.get('ossa')) { B.modello(N.get('ossa')!, posto(0, 0.04, -0.42, 90, 0.62), 0.8); A.teschio(B, posto(1.1, 0, -0.35, -50, 0.38), 0.5); } B.aria = 1; }
      for (const l of [-1, 1]) I.scatola(...pt(l * 1.76, 0, 0.06), 0.34, 4.5, 0.34, o.giro, PIETRA, 0.4); I.scatola(...pt(0, 4.32, 0.06), 4, 0.26, 0.42, o.giro, PIETRA, 0.46); }
    if (guardiano || re) { A.cornice(I, base.clone().multiply(A.pezzo(0, 0.5, 0)), 0.95, 3.4); I.scatola(...pt(0, 0.1, 0.1), 2.7, 0.42, 0.6, o.giro, PIETRA, 0.42); B.aria = 0.9; A.statua(B, base.clone().multiply(A.pezzo(0, 0.5, -0.42, 0, 0, 0, 1.08)), re ? 'viola' : 'gelo', re, 0.5); B.aria = 1; lume(f.x + s * 0.9, f.z + c * 0.9, 1.1, re ? VIOLA : GELO, 1.5); }
    if (st === 'custode' && (lato ? [-10, -22].includes(o.z) : Math.abs(f.x) === 14)) A.stendardo(B, base.clone().multiply(A.pezzo(0, 5.3, 0.34)), 1.5, 3.4, 'blu', r, true, false);
    if (st === 'trono' && (lato ? [-46, -62, -82].includes(o.z) : Math.abs(f.x) === 10 || Math.abs(f.x) === 18)) A.stendardo(B, base.clone().multiply(A.pezzo(0, 5.3, 0.34)), 1.9, 3.9, 'rosso', r, true, false);
    const piede = Math.min(H(f.x - c * m, f.z + s * m), H(f.x + c * m, f.z - s * m)); I.scatola(f.x + s * 0.09, piede - 0.3, f.z + c * 0.09, P, 0.95, 0.34, o.giro, PIETRA, 0.3); if (st !== 'arco' && st !== 'passaggio1' && st !== 'passaggio2') I.scatola(f.x + s * 0.1, H(o.x, o.z) + ALTO - 1.25, f.z + c * 0.1, P, 0.4, 0.4, o.giro, PIETRA, 0.36);
  }
  // stipiti e architravi dove le sale si stringono
  for (const z of [63.6, 55.6, 12.5, -0.5, -31.6, -44.4]) { const y = H(0, z), I = strutture[ARIA[stanzaDi(0, z)].zona]; for (const l of [-1, 1]) { I.scatola(l * 4.3, y - 0.6, z, 1.1, ALTO - 1, 1.5, 0, PIETRA, 0.4); I.scatola(l * 4.3, y + 4.5, z, 1.35, 0.34, 1.75, 0, PIETRA, 0.48); I.scatola(l * 4.3, y - 0.2, z, 1.35, 0.75, 1.75, 0, PIETRA, 0.36); } I.scatola(0, y + ALTO - 1.7, z, 9.8, 4.4, 1.6, 0, PIETRA, 0.36); A.arcata(I, { x: -4, z }, { x: 4, z }, y + 4.4, y + 5.2, 1.5, 0.42); }
  // colonne, con gli archi che le legano
  const col = T.get('colonna_alta')!; col.computeBoundingBox(); const kc = (ALTO + 0.4) / (col.boundingBox!.max.y - col.boundingBox!.min.y);
  for (const [i, c] of L.COLONNE.entries()) { const y = H(c.x, c.z), B = arredi[L.salaDi(c.z) as 0 | 1 | 2]; B.scatola(c.x, y - 0.3, c.z, 1.75, 0.62, 1.75, 0, PIETRA, 0.32); B.modello(col, A.posa(c.x, y - 0.1 - col.boundingBox!.min.y * kc, c.z, i * 67, 1.22, kc)); B.scatola(c.x, y + ALTO - 1.75, c.z, 1.5, 0.3, 1.5, 0, PIETRA, 0.42); B.scatola(c.x, y + ALTO - 1.45, c.z, 1.9, 1.2, 1.9, 0, PIETRA, 0.34); }
  { const arco = (zona: 0 | 1 | 2, x0: number, z0: number, x1: number, z1: number) => { const y = H((x0 + x1) / 2, (z0 + z1) / 2) + ALTO; A.arcata(strutture[zona], { x: x0, z: z0 }, { x: x1, z: z1 }, y - 1.5, y - 0.42); };
    for (const z of [50, 38, 26]) { arco(0, -6.5, z, 6.5, z); for (const l of [-1, 1]) arco(0, l * 6.5, z, l * 20, z); } for (const l of [-1, 1]) { arco(0, l * 6.5, 50, l * 6.5, 38); arco(0, l * 6.5, 38, l * 6.5, 26); arco(1, l * 10, -6, l * 10, -26); } for (const z of [-6, -26]) { arco(1, -10, z, 10, z); for (const l of [-1, 1]) arco(1, l * 10, z, l * 16, z); }
    for (const z of [-50, -60, -70, -79]) { arco(2, -13, z, 13, z); for (const l of [-1, 1]) arco(2, l * 13, z, l * 20, z); } }
  // fiaccole: mensola e tazza
  for (const t of L.FIACCOLE) { const y = H(t.x, t.z), s = Math.sin(t.giro * rad), c = Math.cos(t.giro * rad), B = strutture[ARIA[stanzaDi(t.x, t.z)].zona]; B.tono = 'ferro'; B.scatola(t.x - s * 0.25, y + ALTA_FIACCOLA - 0.5, t.z - c * 0.25, 0.12, 0.12, 0.6, t.giro, S('dettagli'), 0.5); B.scatola(t.x - s * 0.55, y + ALTA_FIACCOLA - 0.85, t.z - c * 0.55, 0.3, 0.8, 0.1, t.giro, S('dettagli'), 0.5); B.forma(new THREE.CylinderGeometry(0.26, 0.09, 0.38, 8, 1), A.posa(t.x, y + ALTA_FIACCOLA - 0.12, t.z), S('dettagli'), 0.6); B.tono = 'pietra'; }
  const lumini = (B: Impasto, x: number, z: number, y: number, n: number, c: V3 = [1, 0.62, 0.28], f = 1.3) => { for (const v of A.candele(B, A.posa(x, H(x, z) + y, z), n, r)) fiamma(v[0], v[1] + 0.05, v[2], 0.2, c); lume(x, z, y + 0.7, c, f); };
  // ---- Sala degli Ossari: vasche di pietra piene di teschi, mucchi d'ossa negli angoli, candele
  { const B = arredi[0]; for (const [i, o] of L.SALE[0].ossari.entries()) { const y = H(o.x, o.z), ott = (g: THREE.CylinderGeometry, yy: number, t: number) => B.forma(g, A.posa(o.x, y + yy, o.z, 22.5), PIETRA, t, 0.7); ott(new THREE.CylinderGeometry(1.05, 1.15, 0.3, 8), 0.1, 0.32); ott(new THREE.CylinderGeometry(0.72, 0.9, 0.6, 8), 0.5, 0.42); ott(new THREE.CylinderGeometry(0.98, 0.74, 0.26, 8), 0.9, 0.46);
      for (let k = 0; k < 9; k++) { const a = (k / 9) * 360 + i * 20; A.teschio(B, A.posa(o.x + Math.sin(a * rad) * 0.72, y + 1.0, o.z + Math.cos(a * rad) * 0.72, a, 0.4), 0.5); } for (let k = 0; k < 4; k++) A.teschio(B, A.posa(o.x + Math.sin(k * 1.57 + i) * 0.34, y + 1.2, o.z + Math.cos(k * 1.57 + i) * 0.34, k * 90 + i * 57, 0.38), 0.58); A.mucchio(B, suolo(o.x * 0.93, o.z + (o.x > -10 ? 1.5 : 0)), 1.1, 9, r); }
    for (const [x, z, k, n] of [[-18, 54.2, 1.9, 24], [18, 53.8, 1.6, 18], [18.2, 14, 2, 24], [-18.4, 14.4, 1.7, 18], [-6.6, 48.4, 0.9, 6], [6.9, 27.8, 0.9, 6], [-8.2, 27, 0.8, 5], [8.4, 39.6, 0.8, 5]] as const) A.mucchio(B, suolo(x, z), k, n, r);
    for (const [x, z, n] of [[-5.2, 50.6, 5], [5.3, 37.2, 5], [-5.4, 26.4, 4], [18.4, 42, 6], [-18.6, 28, 6], [5.6, 14, 5], [-5, 57.2 - 2.6, 4]] as const) lumini(B, x, z, 0, n);
    for (const [x, z, k, n] of [[13.6, 49, 1.3, 9], [-14, 17.8, 1.2, 9], [-7.8, 39.4, 1, 6]] as const) A.macerie(B, suolo(x, z), k, n, r); if (N.get('ossa')) for (const [x, z, g] of [[-9, 31, 90], [9.5, 46, 310], [3, 17, 30]] as const) B.modello(N.get('ossa')!, suolo(x, z, g, 0.9), 0.75); }
  // ---- Sala del Custode: guardiani nelle nicchie, sarcofagi in fila, bracieri di gelo
  { const B = arredi[1]; for (const [i, s] of L.SARCOFAGI.entries()) { A.sarcofago(B, suolo(s.x, s.z, s.giro), [0, 0.9, 0, 0, 0.55, 1][i % 6]!, r); lumini(B, s.x - Math.sign(s.x) * 1.5, s.z + 0.5, 0, 3, [0.45, 0.72, 1], 0.9); }
    if (T.get('colonna_giu')) B.modello(T.get('colonna_giu')!, suolo(12.6, -28.6, 24, 0.62)); for (const [x, z, k, n] of [[12.2, -27.6, 1.8, 14], [-13.6, -4, 1.3, 9], [-12.6, -28.6, 1.4, 10]] as const) A.macerie(B, suolo(x, z), k, n, r); }
  for (const b of L.BRACIERI) { const zona = L.salaDi(b.z) as 1 | 2, c = ARIA[zona === 1 ? 'custode' : 'trono'].fiamma; A.braciere(arredi[zona], suolo(b.x, b.z, b.x * 40)); fiamma(b.x, H(b.x, b.z) + 1.12, b.z, 0.95, c); lume(b.x, b.z, 1.9, c, 4.6); }
  // ---- Sala del Trono: tappeto strappato, gradini, stendardi alle colonne, rosone di cristallo dietro il trono
  { const B = arredi[2], I = strutture[2], yt = H(0, L.TRONO.z);
    const orlo = (v: number, l: number) => 1.75 + 0.22 * Math.sin(v * 1.7 + l) * Math.sin(v * 0.61 + l * 2) - (Math.sin(v * 2.9 + l * 4) > 0.86 ? 0.34 : 0), righe = 74, da = -44, a = -78.2; for (const parte of [0, 1, 2] as const) { const us = parte === 0 ? [-1, -0.5, 0, 0.5, 1] : [0.74, 0.84], p: number[] = [], ix: number[] = []; for (let j = 0; j <= righe; j++) { const z = da + ((a - da) * j) / righe; for (const u of us) { const l = parte === 1 ? -1 : 1, x = parte === 0 ? u * orlo(z, Math.sign(u)) : l * u * 1.75; p.push(x, H(x, z) + (z < -72 ? 0.2 * Math.min(1, (-72 - z) * 1.6) * (z > -74.4 ? 1 : Math.max(0, 1 - (-74.4 - z))) : 0) + 0.022 + (parte ? 0.008 : 0) + 0.014 * Math.max(0, Math.sin(z * 2.3 + x)), z); } } const w = us.length; for (let j = 0; j < righe; j++) for (let i = 0; i + 1 < w; i++) { const k = j * w + i; if (parte === 1) ix.push(k, k + w, k + 1, k + 1, k + w, k + w + 1); else ix.push(k, k + 1, k + w, k + 1, k + w + 1, k + w); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); A.metti(I, new THREE.Matrix4(), g, new THREE.Matrix4(), parte ? 'oro' : 'rosso', S('intonaco'), parte ? 0.14 : 0.62, 0.6); }
    for (let k = 0; k < 3; k++) { I.scatola(0, H(0, -72.4) - 0.45 + k * 0.17, -72.7 - k * 0.42, 39, 0.3, 0.6, 0, PIETRA, 0.4); I.tono = 'oro'; I.scatola(0, H(0, -72.4) - 0.18 + k * 0.17, -72.4 - k * 0.42, 39, 0.022, 0.02, 0, S('dettagli'), 0.3); I.tono = 'pietra'; }
    for (let z = -46.5; z > -71; z -= 4) for (const [g, k] of [[new THREE.RingGeometry(0.52, 0.6, 4), 0.16], [new THREE.RingGeometry(0.1, 0.24, 4), 0.16]] as const) A.metti(I, new THREE.Matrix4(), g.rotateX(-Math.PI / 2), A.posa(0, H(0, z) + 0.045, z), 'oro', S('intonaco'), k);
    A.trono(B, A.posa(0, yt, L.TRONO.z)); A.rosone(I, A.posa(0, yt + 3.75, -83.25), 2.75);
    for (const [i, z] of [-50, -60, -70, -79].entries()) for (const l of [-1, 1]) { const y = H(0, z); A.stendardo(B, A.posa(l * 10.9, y + 5.15, z + 0.35, 0), 1.7, 3.5 - (i % 2) * 0.3, 'rosso', r); arredi[2].tono = 'ferro'; B.scatola(l * 11.6, y + 5.13, z + 0.2, 1.8, 0.09, 0.09, 0, S('dettagli'), 0.6); B.tono = 'pietra'; }
    for (const [x, z, n] of [[-2.9, -78.4, 7], [2.9, -78.4, 7], [-11.4, -61.4, 5], [11.4, -51.2, 5], [-18, -74.6, 6], [18, -58.6, 6], [-3.4, -82.4, 5], [3.4, -82.4, 5]] as const) lumini(B, x, z, 0, n, [1, 0.6, 0.3], 1.2);
    for (const [x, z, k, n] of [[-17.6, -81.6, 1.6, 16], [17.8, -81.8, 1.5, 15], [18, -47, 1.3, 11], [-4.6, -82, 0.8, 6]] as const) A.mucchio(B, suolo(x, z), k, n, r); for (const [x, z, k, n] of [[-17.4, -46.6, 1.5, 11], [14.4, -71.6, 1.2, 8], [-14.6, -58.4, 1, 7]] as const) A.macerie(B, suolo(x, z), k, n, r); }
  // la scala da cui si è scesi, in fondo all'ingresso
  { const I = strutture[0]; for (let k = 0; k < 7; k++) I.scatola(0, H(0, 79) - 0.1 + k * 0.28, 78.9 + k * 0.17, 5.4, 0.3, 0.5, 0, PIETRA, 0.4); for (const l of [-1, 1]) I.scatola(l * 3.1, H(0, 79) - 0.2, 79, 0.9, 5.6, 1.4, 0, PIETRA, 0.36); I.scatola(0, H(0, 79) + 5, 79, 7.1, 1, 1.5, 0, PIETRA, 0.34); }
  // ---- la cottura: a ogni vertice arriva la luce della sua sala e di quelle accanto
  const vicine: Partial<Record<L.IdStanza, L.IdStanza[]>> = { scala: ['arco'], arco: ['scala', 'ossari'], ossari: ['arco'], passaggio1: ['custode'], custode: ['passaggio1'], passaggio2: ['trono'], trono: ['passaggio2'] }, perStanza = Object.fromEntries(STANZE.map(([id]) => [id, luci.filter((l) => l.st === id || vicine[id]?.includes(l.st))])) as Record<L.IdStanza, typeof luci>;
  const luce = (x: number, y: number, z: number, n: V3): V3 => { const st = stanzaDi(x, z), a = ARIA[st].fondo, k0 = 0.8 + 0.3 * n[1], v: V3 = [a[0] * k0, a[1] * k0, a[2] * k0]; for (const l of perStanza[st]) { const dx = l.x - x, dy = l.y - y, dz = l.z - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > 200) continue; const d = Math.sqrt(d2) || 1, k = (l.f * Math.max(0.06, 0.3 + 0.7 * ((dx * n[0] + dy * n[1] + dz * n[2]) / d)) * (l.st === st ? 1 : 0.5) * (1 - d2 / 200)) / (2.2 + d2 * 0.6); v[0] += l.c[0] * k; v[1] += l.c[1] * k; v[2] += l.c[2] * k; } const giu = n[1] < -0.4 ? 0.5 : 1; return [v[0] * giu, v[1] * giu, v[2] * giu]; };
  const pietra = materiale(q), zone = [0, 1, 2].map((k) => { const g = new THREE.Group(); for (const [I, ombra] of [[strutture[k]!, false], [arredi[k]!, ricco]] as const) { const o = new THREE.Mesh(I.chiudi(luce), pietra); o.receiveShadow = true; o.castShadow = ombra; o.matrixAutoUpdate = false; o.name = 'pietra_cripta'; g.add(o); } radice.add(g); return g; });
  // ---------------------------------------------------------------- quello che si muove
  const segno = runa(), acceso = new THREE.MeshBasicMaterial({ map: segno, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(0.35, 0.9, 1.5) });
  const porte = L.PORTE.map((p) => { const G = new Impasto(); G.scatola(0, 0, 0, 7.9, ALTO - 1.2, 0.85, 0, PIETRA, 0.4); for (const l of [-1, 1]) G.scatola(l * 2.9, 0, 0, 0.5, ALTO - 1.2, 1.05, 0, PIETRA, 0.28); G.scatola(0, 0.2, 0, 7.9, 0.5, 1.05, 0, PIETRA, 0.28); const y = H(p.x, p.z) - 0.35, o = new THREE.Mesh(G.chiudi((x, yy, z, n) => luce(x + p.x, yy + y, z + p.z + n[2] * 1.4, n)), pietra), g = new THREE.Group(); o.receiveShadow = true; g.add(o); for (const l of [1, -1]) { const r = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), acceso); r.position.set(0, 2.9, l * 0.47); r.rotation.y = l > 0 ? 0 : Math.PI; g.add(r); } g.position.set(p.x, y, p.z); radice.add(g); return { g, y, k: 0, vuole: 0 }; });
  const fuoco = fiamme(voci); radice.add(fuoco.r); const yt = H(0, L.TRONO.z), yr = H(0, L.SALE[2].capo.z);
  const lame = [lama(0, H(0, -19), -19, 3.4, ALTO, [0.25, 0.5, 1], 0.2), lama(0, yr, L.SALE[2].capo.z, 3.2, ALTO, [0.6, 0.42, 1], 0.3), lama(0, H(0, 78), 78, 2.1, 5, [0.45, 0.7, 1], 0.5), lama(0, H(0, 21), 21, 2.6, ALTO, OSSARIO, 0.13)]; radice.add(...lame);
  const cerchio = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 9.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: segno, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(0.16, 0.42, 0.9) })); cerchio.position.set(0, H(0, -19) + 0.03, -19); cerchio.renderOrder = 2; radice.add(cerchio);
  const aloni = [alone(0, yt + 3.75, -82.6, 12, VIOLA, 0.34), alone(0, yt + 3.2, -82, 5, [0.8, 0.6, 1], 0.16), ...L.SALE[0].ossari.map((o) => alone(o.x, H(o.x, o.z) + 1.8, o.z, 5, OSSARIO, 0.3))]; radice.add(...aloni);
  const polv = polvere([{ x: 0, y: H(0, -19), z: -19, r: 5, h: 6, c: [0.4, 0.65, 1], n: ricco ? 90 : 40 }, { x: 0, y: yr, z: -66, r: 6, h: 6, c: [0.75, 0.6, 1], n: ricco ? 130 : 55 }, { x: 0, y: yt, z: -78, r: 5, h: 6, c: [0.9, 0.6, 0.8], n: ricco ? 60 : 24 }, { x: 0, y: H(0, 34), z: 34, r: 16, h: 6, c: [0.6, 0.85, 0.6], n: ricco ? 130 : 50 }], Math.min(2, devicePixelRatio || 1)); radice.add(polv);
  // il forziere: cassa, coperchio che si alza, oro acceso
  const cassa = new THREE.Group(), base = new Impasto(), sopra = new Impasto(), F = L.FORZIERE, yf = H(F.x, F.z); A.forziere(base, sopra); const luceF = (_x: number, y: number, _z: number, n: V3): V3 => { const k = 0.62 + 0.38 * n[2] + 0.42 * n[1] + 0.18 * y; return [k * 1.05, k * 0.74, k * 0.48]; };
  const corpo = new THREE.Mesh(base.chiudi(luceF), pietra), coperchio = new THREE.Group(), sotto = new THREE.Mesh(sopra.chiudi(luceF), pietra); coperchio.position.set(0, 0.79, -0.525); coperchio.add(sotto);
  const bagliore = lama(0, 0.5, 0, 1, 4.2, [1, 0.62, 0.18], 0.42); corpo.castShadow = sotto.castShadow = q !== 'bassa'; cassa.add(corpo, coperchio, bagliore); cassa.scale.setScalar(1.12); cassa.position.set(F.x, yf, F.z); cassa.visible = false; radice.add(cassa); let alzato = 0, vuoleAlzato = 0;
  // ---------------------------------------------------------------- luci vere: una dall'alto per le ombre, e le fiaccole più vicine per i personaggi. Il numero non cambia mai, così niente si ricompila
  const sole = new THREE.DirectionalLight(new THREE.Color(0.62, 0.72, 1), q === 'bassa' ? 1.5 : 1.25); sole.castShadow = true; const R = opz.raggioOmbre * 0.6; sole.shadow.mapSize.set(opz.ombre, opz.ombre); Object.assign(sole.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 60 }); sole.shadow.camera.updateProjectionMatrix(); sole.shadow.bias = -0.0004; sole.shadow.normalBias = 0.02;
  const fondo = new THREE.HemisphereLight(new THREE.Color(0.42, 0.5, 0.72), new THREE.Color(0.32, 0.22, 0.16), 0.85); radice.add(sole, sole.target, fondo); const vere = Array.from({ length: { bassa: 2, media: 3, alta: 5, ultra: 6 }[q] }, () => { const l = new THREE.PointLight(0xffffff, 0, 15, 1.6); radice.add(l); return l; }); let scelte = luci.slice(0, vere.length), rivedi = 0, seguito: (() => { x: number; z: number } | null) | null = null; /* quelle accanto a un passaggio illuminerebbero il suo muro da dietro */ const attraverso = (l: { x: number; z: number }) => Math.abs(l.x) < 8 && Math.abs(l.x) > 4 && [12, 56, 0, -32, -44].some((z) => Math.abs(l.z - z) < 2.5); const PER_CAPO = q === 'bassa' ? 1 : 2;
  const cam = new THREE.Vector3(); scena.add(radice);

  return {
    radice, sole, puntiFuoco: [], pronto: async () => {},
    porte(n, subito) { porte.forEach((p, i) => { p.vuole = i < n ? 1 : 0; if (subito) p.k = p.vuole; }); },
    ossari(fatti) { const a = fuoco.dove; fatti.forEach((f, i) => a.setW(i, f ? 0 : 1.15)); a.needsUpdate = true; fatti.forEach((f, i) => { aloni[2 + i]!.visible = !f; }); },
    capo(d) { seguito = d; },
    forziere(c) { if (c === 'no') alzato = 0; cassa.visible = c !== 'no'; vuoleAlzato = c === 'aperto' ? 1 : 0; bagliore.visible = c === 'chiuso'; },
    aggiorna(dt, tempo, camera, g) {
      uniformi.uTempo.value = tempo; uniformi.uGiocatore.value.set(g.x, g.y, g.z); camera.updateMatrixWorld(); cam.setFromMatrixPosition(camera.matrixWorld); uniformi.uCam.value.copy(cam);
      for (const p of porte) { p.k += Math.sign(p.vuole - p.k) * Math.min(Math.abs(p.vuole - p.k), dt / 2.6); p.g.position.y = p.y - (ALTO - 1) * p.k * p.k * (3 - 2 * p.k); p.g.position.x = p.k > 0 && p.k < 1 ? Math.sin(tempo * 47) * 0.012 : 0; p.g.visible = p.k < 0.999; } acceso.color.setRGB(0.35, 0.9, 1.5).multiplyScalar(0.62 + 0.22 * Math.sin(tempo * 1.7));
      alzato += (vuoleAlzato - alzato) * (1 - Math.exp(-5 * dt)); coperchio.rotation.x = -1.9 * alzato;
      sole.target.position.set(g.x, g.y, g.z); sole.position.set(g.x + 4, g.y + 26, g.z + 7); sole.target.updateMatrixWorld();
      // chi guarda da dentro una lama di luce non deve vedere bianco
      for (const l of [...lame, ...(cassa.visible ? [bagliore] : [])]) { const m = l.material as THREE.ShaderMaterial, w = l === bagliore ? cassa.position : l.position, k = Math.hypot(cam.x - w.x, cam.z - w.z); m.uniforms.forza!.value = l.userData.forza * THREE.MathUtils.smoothstep(k, l.userData.raggio * 1.1, l.userData.raggio * 2.3); }
      if ((rivedi -= dt) <= 0) { rivedi = 0.25; scelte = [...luci].filter((l) => l.f > 2 && !attraverso(l)).sort((a, b) => Math.hypot(a.x - g.x, a.z - g.z) - Math.hypot(b.x - g.x, b.z - g.z)).slice(0, vere.length); }
      // le prime luci sono del capo, se c'è: una dietro e in alto che gli accende il contorno, una davanti dalla parte di chi guarda
      const c = seguito?.() ?? null, sala = L.salaDi(g.z), suo = c && L.salaDi(c.z) === sala && sala > 0 ? c : null;
      vere.forEach((l, i) => { if (suo && i < PER_CAPO) { const y = H(suo.x, suo.z), dx = cam.x - suo.x, dz = cam.z - suo.z, d = Math.hypot(dx, dz) || 1; l.position.set(suo.x + (dx / d) * (i ? 3.4 : -2.3), y + (i ? 3.1 : 4.3), suo.z + (dz / d) * (i ? 3.4 : -2.3)); if (i) l.color.setRGB(1, 0.86, 0.74); else if (sala === 2) l.color.setRGB(0.72, 0.5, 1); else l.color.setRGB(0.42, 0.7, 1); l.intensity += ((i ? 15 : 60) - l.intensity) * (1 - Math.exp(-4 * dt)); return; }
        const v = scelte[suo ? i - PER_CAPO : i]!, stessa = l.position.x === v.x && l.position.z === v.z, meta = v.f * 2.6 * (0.9 + 0.1 * Math.sin(tempo * 9 + v.x)); if (!stessa) { l.intensity -= dt * 40; if (l.intensity <= 0) { l.intensity = 0; l.position.set(v.x, v.y, v.z); l.color.setRGB(...v.c); } } else l.intensity += (meta - l.intensity) * (1 - Math.exp(-6 * dt)); });
      // quello che sta dietro una porta chiusa, o due sale più in là, non si disegna
      const vedo = (k: number) => k === sala || (Math.abs(k - sala) === 1 ? porte[Math.min(k, sala)]!.k > 0.001 : porte.every((p) => p.k > 0.001) && (sala === 0 ? g.z < 26 : g.z > -52)); zone.forEach((o, k) => { o.visible = vedo(k); }); lame[0]!.visible = cerchio.visible = vedo(1); lame[1]!.visible = aloni[0]!.visible = aloni[1]!.visible = vedo(2);
    },
    collisioniCamera(da, a) {
      // staccata dai muri quanto sporgono fiaccole e cornici; dentro una colonna o un ossario non ci si ferma mai: si va un po' più avanti
      const tot = da.distanceTo(a), passi = Math.ceil(tot / 0.2), pieno = (x: number, z: number) => L.COLONNE.some((c) => Math.hypot(c.x - x, c.z - z) < 1.35) || L.SALE[0].ossari.some((c) => Math.hypot(c.x - x, c.z - z) < 1.7), qui = (k: number) => { for (let d = tot * k; d > 1.2; d -= 0.2) { const q = d / tot; if (!pieno(da.x + (a.x - da.x) * q, da.z + (a.z - da.z) * q)) return d; } return 1.2; };
      for (let i = 1; i <= passi; i++) { const k = i / passi, x = da.x + (a.x - da.x) * k, y = da.y + (a.y - da.y) * k, z = da.z + (a.z - da.z) * k, h = H(x, z);
        if (y < h + 0.3 || y > h + ALTO - 1.75 || !STANZE.some(([, r]) => { const b = Math.abs(x) < 2.9 ? -0.45 : 1.15; return x > r.x0 + 1.15 && x < r.x1 - 1.15 && z > r.z0 + b && z < r.z1 - b; }) || L.PORTE.some((p, j) => porte[j]!.k < 0.5 && Math.abs(z - p.z) < 0.8)) return qui((i - 1) / passi); } return qui(1);
    },
    libera() { radice.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh || (o as THREE.Points).isPoints) m.geometry.dispose(); }); pietra.dispose(); segno.dispose(); acceso.dispose(); sole.shadow.map?.dispose(); scena.remove(radice); },
  };
}
