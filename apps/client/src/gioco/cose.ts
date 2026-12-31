// Le cose del mondo che non sono né persone né mostri: ciò che cade a terra, i punti di pesca, le vene, le erbe, i falò, le bancarelle, gli oggetti delle missioni.
// Ogni cosa ha il suo modello in modelli/cose/<nome>.glb se è scritto in elenco.json; finché manca si vede lo stesso un segno: niente resta invisibile.
import * as THREE from 'three';
import type { IdEntita, Rarita, SchedaEntita } from '@vaelora/protocol';
import { PERSONE_BORGO } from '@vaelora/mappe';
import commercio from '../../../../dati/commercio.json';
import { copre, FUSIONE } from '../effetti/fusione.ts';
import { caricaModello } from '../grafica/carica.ts';
import { appenaDentro } from '../grafica/dopo.ts';
import { MOSSE_PAESANI } from '../personaggi/mosse-paesani.ts';

const DOVE = 'modelli/cose/', VOLO = 0.62, LONTANO = 70, STOFFE = /^bancarella_stoffe_(\d+)$/;
/** vene ed erbe hanno una copia leggera accanto (<nome>_lontano.glb): si usa oltre VICINO metri, e quella intera si scarica solo quando ci si avvicina */
const LEGGERE = /^(vena|erba)_/, VICINO = 25;
const LACCIO: Record<Rarita, number> = { comune: 0x8a7a5c, fine: 0x2f7de0, raro: 0x9a4be0, leggendario: 0xf08a1c };
/** il modello di una cosa: il suo nome intero, o la famiglia (vena_ferro_nero -> vena_ferro -> vena); null se non c'è ancora */
export function modelloDi(nome: string, elenco: readonly string[]): string | null { for (let n = nome; n; n = n.slice(0, Math.max(0, n.lastIndexOf('_')))) if (elenco.includes(n)) return n; return null; }
/** altezza del salto di ciò che cade: un arco e un rimbalzo piccolo */
export const salto = (k: number) => (k >= 1 ? 0 : k < 0.72 ? 1.15 * 4 * (k / 0.72) * (1 - k / 0.72) + 0.9 * (1 - k / 0.72) : 0.16 * 4 * ((k - 0.72) / 0.28) * (1 - (k - 0.72) / 0.28));

const attesa = (id: IdEntita, da: { alto?: number } | null) => (da?.alto ? 0.12 + 0.45 * ((id * 0.618) % 1) : 0), durata = (da: { alto?: number }) => VOLO * (da.alto ? 1.7 : 1);
const GRANA = /* glsl */`varying vec3 vOg; float cg(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float ng(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(cg(i),cg(i+vec3(1,0,0)),f.x),mix(cg(i+vec3(0,1,0)),cg(i+vec3(1,1,0)),f.x),f.y),mix(mix(cg(i+vec3(0,0,1)),cg(i+vec3(1,0,1)),f.x),mix(cg(i+vec3(0,1,1)),cg(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
/** Vene: la carta del modello è piccola e da vicino la pietra pareva plastica. La grana nasce qui, in metri veri: strati e crepe sulla roccia, graffi e ombra negli incavi sul metallo */
const vestite = new WeakMap<THREE.Material, [THREE.Material, THREE.Material]>();
function daVena(q: THREE.MeshStandardMaterial, metallo: boolean): THREE.Material {
  let v = vestite.get(q); if (!v) { const fai = (me: boolean) => { const m = q.clone(); if (me) m.envMapIntensity = 0.5; m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOg;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOg=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GRANA).replace('#include <map_fragment>', `#include <map_fragment>
float vic=1.-smoothstep(5.,16.,length(vViewPosition)), g1=ng(vOg*vec3(6.,11.,6.)), g2=ng(vOg*19.+4.), g3=mix(.5,ng(vOg*61.),vic), crepa=smoothstep(.055,.0,abs(ng(vOg*vec3(5.,3.2,5.)+g1*.6)-.5))*smoothstep(.35,.6,ng(vOg*2.3+9.)), alta=${me ? 'g2*.35+g3*.65' : 'g1*.45+g2*.33+g3*.22-crepa*.55'};
diffuseColor.rgb*=${me ? 'mix(.22,.66,smoothstep(.15,.8,g2*.6+g3*.4))' : '(.22+1.45*(g1*.38+g2*.34+g3*.28))*(1.-.62*crepa)'};${me ? '' : ' diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.80,.92,.62),smoothstep(.55,.78,ng(vOg*3.1+2.))*.55); /* un filo di lichene */'}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor=${me ? 'clamp(roughnessFactor*.6+.20+.30*g3,.28,1.)' : 'clamp(roughnessFactor+.12,.6,1.)'};`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), rx=cross(sy,normal), ry=cross(normal,sx); float de=dot(sx,rx); vec3 gr=sign(de)*(dFdx(alta)*rx+dFdy(alta)*ry); normal=normalize(abs(de)*normal-gr*${me ? '.006' : '.018'}); }`); }; m.customProgramCacheKey = () => 'vena' + me; return m; }; vestite.set(q, (v = [fai(false), fai(true)])); }
  return v[metallo ? 1 : 0];
}
interface Cosa { nodo: THREE.Object3D; s: SchedaEntita; y: number; da: { x: number; z: number; alto?: number } | null; nata: number; segno?: THREE.Object3D; via?: boolean; /** le due copie del modello, appena arrivano */ forme?: { intera?: THREE.Object3D; lontano?: THREE.Object3D; chiesta?: boolean } }

export class Cose {
  private vive = new Map<IdEntita, Cosa>(); private elenco: Promise<string[]> | null = null; private t = 0; private tempo = { value: 0 };
  private sacco: THREE.BufferGeometry | null = null; private cuoio: THREE.MeshStandardMaterial | null = null; private lacci = new Map<Rarita, THREE.MeshStandardMaterial>(); private laccio: THREE.BufferGeometry | null = null;
  private gemma = new THREE.OctahedronGeometry(0.13).scale(0.72, 1.25, 0.72); private oro = new THREE.MeshStandardMaterial({ color: 0xffc862, emissive: 0xc87a1a, emissiveIntensity: 0.9, roughness: 0.3, metalness: 0.4 });
  private piano = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); private anello: THREE.ShaderMaterial; private onde: THREE.ShaderMaterial;
  constructor(private scena: THREE.Object3D, private altezza: (x: number, z: number) => number, private spruzzo?: (x: number, y: number, z: number) => void, /** quota dell'acqua in quel punto; null = all'asciutto */ private acqua: (x: number, z: number) => number | null = () => null) {
    const mat = (frag: string) => new THREE.ShaderMaterial({ uniforms: { tempo: this.tempo }, ...FUSIONE, vertexShader: 'varying vec2 vP; varying float vS; void main(){ vP=uv*2.-1.; vec4 c=modelMatrix*vec4(0.,0.,0.,1.); vS=fract(c.x*.37+c.z*.61); vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; vec4 q=projectionMatrix*vec4(mv.xyz*(1.-.2/length(mv.xyz)),1.); gl_Position.z=q.z/q.w*gl_Position.w; }', fragmentShader: `varying vec2 vP; varying float vS; uniform float tempo; void main(){ float r=length(vP); if(r>1.) discard; ${frag} if(a<.01) discard; gl_FragColor=vec4(c,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n${copre(0.7)} }` });
    this.anello = mat('float g=.80+.06*sin(tempo*2.2+vS*6.); float a=smoothstep(.10,.0,abs(r-g))*.75+smoothstep(.8,.0,r)*.12; vec3 c=vec3(1.15,.72,.24);');
    // tre cerchi che si allargano, e ogni tanto il pesce rompe l'acqua
    // l'acqua mossa non fa cerchi da compasso: ogni onda è storta a modo suo, si rompe a tratti e svanisce presto
    this.onde = mat('float g=atan(vP.y,vP.x), a=0.; for(int i=0;i<3;i++){ float fi=float(i), k=fract(tempo*.24+vS+fi/3.), n=floor(tempo*.24+vS+fi/3.)*2.4+fi*1.7+vS*9.; float s=r*(1.+.09*sin(g*2.+n)+.05*sin(g*5.-n*1.7+tempo*.5)+.025*sin(g*11.+n*3.)), ro=smoothstep(-.35,.75,sin(g*3.+n*2.1+.8*sin(g*2.-n))+.45*sin(g*7.-n)); a+=smoothstep(.030+.030*k,.0,abs(s-k*.86))*(1.-k)*(1.-k)*smoothstep(0.,.14,k)*ro; } a*=.55; vec3 c=vec3(.56,.70,.70);');
  }
  /** quanto manca perché tocchi terra */ volo(id: IdEntita, da: { alto?: number }) { return attesa(id, da) + durata(da) * 0.72; }
  /** da: il corpo da cui è caduta, se c'è */
  nasce(s: SchedaEntita, da: { x: number; z: number; /** esce da questa altezza, a pioggia: Pietra rotta */ alto?: number } | null) {
    if (this.vive.has(s.id) || (s.tipo === 'png' && PERSONE_BORGO.some((p) => p.id === s.modello && MOSSE_PAESANI[p.modello]))) return; const nodo = new THREE.Group(), pesca = s.modello.startsWith('acqua_');
    const banco = STOFFE.exec(s.modello), x = s.x + (banco ? Math.sin(s.dir) * 1.05 : 0), z = s.z + (banco ? Math.cos(s.dir) * 1.05 : 0), y = pesca ? Math.max(this.altezza(x, z), this.acqua(x, z) ?? -99) + 0.03 : this.altezza(x, z);
    const c: Cosa = { nodo, s, y, da: s.tipo === 'bottino' ? da : null, nata: this.t + attesa(s.id, da) }; nodo.position.set(x, y, z); nodo.rotation.y = s.tipo === 'bottino' ? s.id * 2.4 : s.dir; this.scena.add(nodo); this.vive.set(s.id, c);
    if (s.tipo === 'bottino') { nodo.add(this.fagotto(s.rarita ?? 'comune')); nodo.scale.setScalar(s.rarita === 'leggendario' ? 1.3 : s.rarita === 'raro' ? 1.15 : 1); return; }
    if (pesca) { const m = new THREE.Mesh(this.piano, this.onde); m.scale.setScalar(3); m.renderOrder = 6; nodo.add(m); return; }
    if (LEGGERE.test(s.modello)) { c.forme = {}; this.segna(c); appenaDentro(() => this.leggera(c)); return; }
    this.segna(c); void this.vesti(c, banco ? commercio.bancarella.colori[+banco[1]] : undefined);
  }
  via(id: IdEntita) { const c = this.vive.get(id); if (!c) return; c.via = true; this.vive.delete(id); if (LEGGERE.test(c.s.modello)) this.svanite.push({ n: c.nodo, da: this.t }); else this.scena.remove(c.nodo); } /** pianta colta o vena finita: si ritira in mezzo secondo invece di sparire di colpo */ private svanite: { n: THREE.Object3D; da: number }[] = [];
  svuota() { for (const id of [...this.vive.keys()]) this.via(id); for (const q of this.svanite) this.scena.remove(q.n); this.svanite = []; }
  aggiorna(t: number, occhio: THREE.Vector3) {
    this.t = t; this.tempo.value = t; if (this.svanite.length) this.svanite = this.svanite.filter((q) => { const k = 1 - (t - q.da) / 0.5; if (k <= 0) { this.scena.remove(q.n); return false; } q.n.scale.set(k, k * k, k); return true; }); for (const c of this.vive.values()) {
      const n = c.nodo, d = Math.hypot(n.position.x - occhio.x, n.position.z - occhio.z); n.visible = d < LONTANO; if (c.forme && n.visible) this.scegli(c, d); if (!n.visible) { c.da = null; if (c.s.tipo === 'bottino') n.position.set(c.s.x, c.y, c.s.z); continue; }
      if (c.da) { const su = c.da.alto ?? 0, k = Math.max(0, (t - c.nata) / durata(c.da)), q = Math.min(1, k / 0.72), y0 = this.altezza(c.da.x, c.da.z) + su; n.visible = k > 0 || !su; n.position.set(c.da.x + (c.s.x - c.da.x) * q, y0 + (c.y - y0) * q + salto(k) * (su ? 2.6 : 1), c.da.z + (c.s.z - c.da.z) * q); n.rotation.x = k < 1 ? Math.sin((1 - q) * 5) * 0.55 : 0; /* dondola, non si rovescia: capovolto pareva un fungo */ { /* in volo nasce piccolo e davanti alla camera non copre chi combatte */ const G = c.s.rarita === 'leggendario' ? 1.3 : c.s.rarita === 'raro' ? 1.15 : 1, vicino = Math.min(1, Math.max(0.3, (n.position.distanceTo(occhio) - 0.8) / 4.2)); n.scale.setScalar(k < 1 ? G * vicino * Math.min(1, 0.45 + k) : G); } if (k >= 1) { c.da = null; this.spruzzo?.(n.position.x, n.position.y, n.position.z); } }
      if (c.segno) { c.segno.rotation.y = t * 1.6 + c.s.id; c.segno.position.y = 1.15 + Math.sin(t * 2.1 + c.s.id) * 0.06; }
    }
  }
  /** finché il modello non c'è: una gemma d'oro sospesa sopra un cerchio di luce */
  private segna(c: Cosa) { const g = new THREE.Mesh(this.gemma, this.oro), a = new THREE.Mesh(this.piano, this.anello); a.scale.setScalar(1.3); a.position.y = 0.06; a.renderOrder = 6; c.segno = g; c.nodo.add(g, a); }
  /** da lontano la copia leggera; se manca si carica subito quella intera */
  private async leggera(c: Cosa) {
    try { const g = (await caricaModello(DOVE + c.s.modello + '_lontano.glb')).scene.clone(true); if (c.via || c.forme!.intera) return; g.traverse((o) => { o.receiveShadow = true; const m = o as THREE.Mesh; if (m.isMesh && c.s.modello.startsWith('vena_')) m.material = daVena(m.material as THREE.MeshStandardMaterial, /metallo/.test(m.name + (m.parent?.name ?? ''))); }); c.forme!.lontano = g; c.nodo.clear(); c.segno = undefined; c.nodo.add(g); }
    catch { this.intera(c); }
  }
  private intera(c: Cosa) { const f = c.forme!; if (f.chiesta) return; f.chiesta = true; void this.vesti(c).then(() => { if (!c.via && !c.segno) { f.intera = c.nodo.children[0]; if (f.lontano) { c.nodo.add(f.lontano); f.lontano.visible = false; } } }); }
  private scegli(c: Cosa, d: number) { const f = c.forme!; if (d < VICINO) this.intera(c); if (f.intera && f.lontano) { const via = f.intera.visible ? d > VICINO + 3 : d > VICINO; f.intera.visible = !via; f.lontano.visible = via; } }
  private async vesti(c: Cosa, stoffa?: string) {
    this.elenco ??= fetch(DOVE + 'elenco.json').then((r) => (r.ok ? r.json() : [])).catch(() => []); const nome = modelloDi(c.s.modello, await this.elenco); if (!nome || c.via) return;
    try {
      const g = (await caricaModello(DOVE + nome + '.glb')).scene.clone(true); if (c.via) return; g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; const q = m.material as THREE.MeshStandardMaterial; if (stoffa && /stoff/i.test(q.name)) { m.material = q.clone(); (m.material as THREE.MeshStandardMaterial).color.set(stoffa); } else if (nome.startsWith('vena_')) m.material = daVena(q, /metallo/.test(m.name + (m.parent?.name ?? ''))); });
      c.nodo.clear(); c.segno = undefined; c.nodo.add(g);
    } catch (e) { console.error('cosa', nome, e); }
  }
  /** il fagotto di cuoio che lascia chi cade, legato con un laccio del colore della rarità */
  private fagotto(r: Rarita) {
    if (!this.sacco) {
      const p = [[0, 0], [0.13, 0.004], [0.195, 0.05], [0.208, 0.12], [0.178, 0.2], [0.112, 0.262], [0.05, 0.297], [0.066, 0.334], [0.102, 0.378], [0.086, 0.374], [0.03, 0.315], [0, 0.31]].map(([a, b]) => new THREE.Vector2(a, b)), g = new THREE.LatheGeometry(p, 22), a = g.attributes.position as THREE.BufferAttribute, tinte: number[] = [];
      // pieghe che partono dal laccio, bocca sfrangiata, pancia che si adagia da un lato
      for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), w = Math.atan2(x, z), su = y > 0.305 ? 1 : 0, piega = Math.sin(w * 9 + Math.sin(w * 2)) * (su ? 0.2 : 0.13 * Math.min(1, y * 7)), k = 1 + piega + 0.08 * Math.sin(w * 2 + 1); a.setXYZ(i, x * k + (0.14 - y) * 0.12, y + (su ? 0.03 * Math.sin(w * 5) : 0), z * k * 0.88); const c = (0.72 + piega * 1.7) * (0.55 + Math.min(1, y * 5) * 0.45); tinte.push(c, c * 0.97, c * 0.92); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(tinte, 3)); g.computeVertexNormals(); this.sacco = g; this.laccio = new THREE.TorusGeometry(0.066, 0.02, 7, 16).rotateX(Math.PI / 2).translate(0.0, 0.295, 0); this.cuoio = new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.9, vertexColors: true, side: THREE.DoubleSide });
    }
    let m = this.lacci.get(r); if (!m) { m = new THREE.MeshStandardMaterial({ color: LACCIO[r], roughness: 0.55, emissive: LACCIO[r], emissiveIntensity: r === 'comune' ? 0 : 0.35 }); this.lacci.set(r, m); }
    const s = new THREE.Mesh(this.sacco, this.cuoio!), l = new THREE.Mesh(this.laccio!, m); s.castShadow = true; const g = new THREE.Group(); g.add(s, l); g.scale.setScalar(1.05); return g;
  }
}
