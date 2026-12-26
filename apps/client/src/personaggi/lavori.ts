// Pesca, piccone, raccolta, gesti fra giocatori e cavallo: mosse, attrezzi, lenza e cavaliere. Tutto si scarica la prima volta che serve, chi combatte e basta non lo paga.
// Le mosse nascono in art/sorgenti/personaggi/guerriero/mestieri.py. Chi le suona è il Personaggio: qui si decide che cosa viene dopo, che cosa c'è in mano e dove sta il cavallo.
import * as THREE from 'three';
import { caricaModello } from '../grafica/carica.ts';
import { dividi, rifinisci, type Coppie, type Corredo } from './corredi.ts';
import type { DatiMossa } from './mosse-guerriero.ts';
import type { Cavallo } from './cavallo.ts';

export type Fase = 'attesa' | 'abbocca' | 'lotta';
export type Mestiere = 'pesca' | 'scava' | 'coglie';
export type Gesto = 'saluto' | 'ballo' | 'abbraccio' | 'sfida' | 'seduto' | 'ceppo' | 'rialza' | 'raccolto' | 'chiama';
/** le cose che si fanno stando fermi cinque secondi -> che cosa fa il corpo */
export const CANTI: Record<string, Gesto> = { ritorno: 'raccolto', segnalibro: 'raccolto', rialza: 'rialza', richiamo: 'chiama' };
export interface Punto { x: number; y: number; z: number }
/** cose che succedono lavorando e che meritano un suono o uno sbuffo; il punto è nel mondo */
export type FattoLavoro = 'piccone' | 'lancio' | 'tuffo' | 'abbocca' | 'strappo' | 'raccolto' | 'cavallo_arriva' | 'cavallo_parte' | 'zoccolo';
export interface Kit { clip: Coppie; mosse: Record<string, DatiMossa> }
interface Attrezzi { canna: THREE.Object3D | null; piccone: THREE.Object3D | null; galleggiante: THREE.Object3D | null }

let kit: Promise<Kit> | null = null, attrezzi: Promise<Attrezzi> | null = null;
export function caricaLavori(): Promise<Kit> { return (kit ??= Promise.all([caricaModello('/modelli/personaggi/guerriero_mosse_mestieri.glb'), import('./mosse-mestieri.ts')]).then(([m, d]) => ({ clip: dividi(m.animations), mosse: d.MOSSE_MESTIERI })).catch((e) => { kit = null; throw e; })); }
/** Un manico pensato per essere visto da lontano è più grosso del pugno: nel tratto che si impugna si assottiglia, e torna largo piano piano. */
export function snello(o: THREE.Object3D, k: number, fino: number) {
  o.traverse((n) => { const m = n as THREE.Mesh; if (!m.isMesh) return; m.updateMatrix(); const g = (m.geometry = m.geometry.clone()), q = g.attributes.position as THREE.BufferAttribute, p = (g.attributes.position = new THREE.BufferAttribute(new Float32Array(q.count * 3), 3)), v = new THREE.Vector3(), inv = m.matrix.clone().invert();
    for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i).applyMatrix4(m.matrix); const s = THREE.MathUtils.lerp(k, 1, THREE.MathUtils.smoothstep(v.y, fino, fino + 0.12)); v.x *= s; v.z *= s; v.applyMatrix4(inv); p.setXYZ(i, v.x, v.y, v.z); } });
  return o;
}
/** le due punte del ferro, prese dalla forma: polvere e scintille nascono da quella che batte */
function punte(o: THREE.Object3D) {
  const v = new THREE.Vector3(), min = new THREE.Vector3(9, 0, 0), max = new THREE.Vector3(-9, 0, 0); o.updateMatrixWorld(true); const giu = o.matrixWorld.clone().invert();
  o.traverse((n) => { const m = n as THREE.Mesh; if (!m.isMesh) return; const q = m.geometry.attributes.position; for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q as THREE.BufferAttribute, i).applyMatrix4(m.matrixWorld).applyMatrix4(giu); if (v.x < min.x) min.copy(v); if (v.x > max.x) max.copy(v); } });
  for (const [n, q] of [['punta', min], ['punta2', max]] as const) { const e = new THREE.Object3D(); e.name = n; e.position.copy(q); o.add(e); } return o;
}
function caricaAttrezzi(): Promise<Attrezzi> {      // se un modello manca si lavora a mani vuote, senza errori a schermo
  const uno = (n: string) => caricaModello(`/modelli/mestieri/${n}.glb`).then((g) => { rifinisci(g.scene); return g.scene as THREE.Object3D; }).catch(() => null);
  return (attrezzi ??= Promise.all([uno('canna'), uno('piccone'), uno('galleggiante')]).then(([c, p, g]) => ({ canna: c && snello(c, 0.66, 0.14), piccone: p && punte(snello(p, 0.62, 0.36)), galleggiante: g })));
}
/** il pesce che esce dall'acqua appeso alla lenza: due palmi, schiena verde e pancia chiara. La testa è l'origine, il corpo pende sotto */
let pesceTipo: THREE.Mesh | null = null;
function faiPesce() {
  if (!pesceTipo) {
    const L = 0.34, giri = 10, passi = 12, p: number[] = [], c: number[] = [], ix: number[] = [], alto = (q: number) => 0.062 * Math.sin(Math.PI * Math.min(1, q * 0.92 + 0.05) ** 0.72) + 0.006, dorso = new THREE.Color(0x3f5a44), fianco = new THREE.Color(0xb9bfa8), pancia = new THREE.Color(0xf0ead6), k = new THREE.Color();
    for (let i = 0; i <= passi; i++) { const q = i / passi, h = alto(q); for (let j = 0; j < giri; j++) { const g = (j / giri) * 2 * Math.PI, su = Math.cos(g); p.push(Math.sin(g) * h * 0.46, -q * L, su * h); k.copy(fianco).lerp(su > 0 ? dorso : pancia, Math.abs(su) ** 0.8); c.push(k.r, k.g, k.b); } }
    for (let i = 0; i < passi; i++) for (let j = 0; j < giri; j++) { const x = i * giri + j, y = i * giri + (j + 1) % giri; ix.push(x, y, x + giri, y, y + giri, x + giri); }
    const lama = (...v: [number, number, number][]) => { const n = p.length / 3; for (const q of v) { p.push(...q); k.copy(dorso).lerp(fianco, 0.35); c.push(k.r, k.g, k.b); } ix.push(n, n + 1, n + 2); };
    lama([0, -L * 0.96, 0], [0, -L * 1.26, 0.075], [0, -L * 1.12, 0]); lama([0, -L * 0.96, 0], [0, -L * 1.12, 0], [0, -L * 1.26, -0.075]); lama([0, -L * 0.30, 0.055], [0, -L * 0.52, 0.098], [0, -L * 0.66, 0.045]); lama([0, -L * 0.55, -0.05], [0, -L * 0.72, -0.085], [0, -L * 0.76, -0.035]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals();
    pesceTipo = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.25, side: THREE.DoubleSide })); pesceTipo.castShadow = true;
  }
  return pesceTipo.clone();
}
/** il ciuffo che resta in mano: lo stelo e sette foglie, tenuto dal pugno finché non va nella borsa */
let ciuffoTipo: THREE.Mesh | null = null;
function faiCiuffo() {
  if (!ciuffoTipo) {
    const p: number[] = [], c: number[] = [], ix: number[] = [], verde = new THREE.Color(0x4f7a34), chiaro = new THREE.Color(0x9cbb5c), radice = new THREE.Color(0x7a5a3a), k = new THREE.Color();
    const foglia = (giro: number, lungo: number, apre: number, da: number, largo: number) => { const N = 5, s = Math.sin(giro), z = Math.cos(giro); for (let i = 0; i <= N; i++) { const q = i / N, r = apre * lungo * q ** 1.6, y = da + lungo * q * (1 - 0.35 * apre * q), w = largo * Math.sin(Math.PI * Math.min(1, 0.12 + q * 0.88)); for (const l of [-1, 1]) { p.push(s * r + z * w * l, y, z * r - s * w * l); k.copy(verde).lerp(chiaro, q * 0.8 + 0.1 * l); c.push(k.r, k.g, k.b); } if (i < N) { const n = p.length / 3 - 2; ix.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); } } };
    for (let i = 0; i < 7; i++) foglia(i * 2.4, 0.15 + 0.05 * ((i * 0.618) % 1), 0.45 + 0.4 * ((i * 0.382) % 1), 0.01 * (i % 3), 0.013); const n0 = p.length / 3; foglia(0.4, -0.10, 0.2, 0, 0.007); foglia(2.6, -0.08, -0.5, 0, 0.005); for (let i = n0; i < p.length / 3; i++) { c[i * 3] = radice.r; c[i * 3 + 1] = radice.g; c[i * 3 + 2] = radice.b; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); ciuffoTipo = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide })); ciuffoTipo.castShadow = true;
  }
  return ciuffoTipo.clone();
}
/** il pezzo con quel nome della cosa del mondo che sta in quel punto: il minerale di una vena, la pianta di un'erba */
function vicina(mondo: THREE.Object3D, dove: Punto, nome: string): { cosa: THREE.Object3D; m: THREE.Mesh } | null {
  for (const o of mondo.children) { if (!o.visible || Math.abs(o.position.x - dove.x) > 0.15 || Math.abs(o.position.z - dove.z) > 0.15) continue; const m = o.getObjectByName(nome) as THREE.Mesh | undefined; if (m?.isMesh) return { cosa: o, m }; } return null;
}
/** Il rametto da cogliere: una cima della pianta con le sue foglie, staccata dalla stessa forma. presa: dove si chiude il pugno, misurato dal piede della pianta. senza: la pianta a cui manca. */
interface Rametto { presa: THREE.Vector3; ramo: THREE.BufferGeometry; senza: THREE.BufferGeometry }
interface Analisi { v: Float32Array; pezzi: { t: number[]; x: number; y: number; z: number; su: number; giu: number }[]; alta: number; fatti: Map<number, Rametto> }
const piante = new WeakMap<THREE.BufferGeometry, Analisi>();
function analizza(g: THREE.BufferGeometry, m: THREE.Matrix4): Analisi {
  let q = piante.get(g); if (q) return q; const P = g.attributes.position as THREE.BufferAttribute, I = g.index!, v = new Float32Array(P.count * 3), su = Array.from({ length: P.count }, (_, i) => i), capo = (i: number) => { while (su[i] !== i) i = su[i] = su[su[i]]; return i; }, uguali = new Map<string, number>(); let alta = 0;
  for (let i = 0; i < P.count; i++) { a.fromBufferAttribute(P, i).applyMatrix4(m).toArray(v, i * 3); alta = Math.max(alta, a.y); const k = `${Math.round(a.x * 2000)},${Math.round(a.y * 2000)},${Math.round(a.z * 2000)}`, j = uguali.get(k); if (j === undefined) uguali.set(k, i); else su[capo(i)] = capo(j); }
  for (let t = 0; t < I.count; t += 3) { su[capo(I.getX(t))] = capo(I.getX(t + 1)); su[capo(I.getX(t + 1))] = capo(I.getX(t + 2)); }
  const per = new Map<number, Analisi['pezzi'][number]>(); for (let t = 0; t < I.count; t += 3) { const k = capo(I.getX(t)); let e = per.get(k); if (!e) per.set(k, (e = { t: [], x: 0, y: 0, z: 0, su: -9, giu: 9 })); e.t.push(t); for (let j = 0; j < 3; j++) { const i = I.getX(t + j) * 3; e.x += v[i]; e.y += v[i + 1]; e.z += v[i + 2]; e.su = Math.max(e.su, v[i + 1]); e.giu = Math.min(e.giu, v[i + 1]); } }
  for (const e of per.values()) { const n = e.t.length * 3; e.x /= n; e.y /= n; e.z /= n; } q = { v, pezzi: [...per.values()], alta, fatti: new Map() }; piante.set(g, q); return q;
}
/** la cima più vicina a (x, z), viste dal piede della pianta: si tiene al 45% dell'altezza, con il gambo fino a lì e le foglie attorno */
export function staccaRametto(g: THREE.BufferGeometry, m: THREE.Matrix4, x: number, z: number): Rametto {
  const q = analizza(g, m), { v, pezzi, alta } = q; let cima = 0, meglio = 9; for (const [i, e] of pezzi.entries()) { if (e.su < alta * 0.72) continue; const d = Math.hypot(e.x - x, e.z - z); if (d < meglio) { meglio = d; cima = i; } } const gia = q.fatti.get(cima); if (gia) return gia;
  const C = pezzi[cima], y = alta * 0.45, I = g.index!, mezzo = (t: number, o: THREE.Vector3) => { o.set(0, 0, 0); for (let j = 0; j < 3; j++) { const i = I.getX(t + j) * 3; o.x += v[i] / 3; o.y += v[i + 1] / 3; o.z += v[i + 2] / 3; } return o; };
  // il gambo: il pezzo alto che passa dalla presa e arriva più vicino alla cima; se non c'è, si scende dritti
  const cy = (y + C.su) / 2; let bx = C.x, bz = C.z, vicino = 0.12; for (const e of pezzi) { if (e.giu > y || e.su < y + (C.su - y) * 0.5) continue; let sx = 0, sz = 0, n = 0, ux = 0, uz = 0, un = 0; for (const t of e.t) { mezzo(t, a); if (Math.abs(a.y - y) < alta * 0.1) { sx += a.x; sz += a.z; n++; } if (a.y > cy) { ux += a.x; uz += a.z; un++; } } if (!n) continue; const d = un ? Math.hypot(ux / un - C.x, uz / un - C.z) : Math.hypot(sx / n - C.x, sz / n - C.z); if (d < vicino) { vicino = d; bx = sx / n; bz = sz / n; } }
  const largo = alta * 0.2, asse = (o: { x: number; y: number; z: number }) => { const k = Math.max(0, Math.min(1.2, (o.y - y) / Math.max(0.05, C.y - y))); return Math.hypot(o.x - bx - (C.x - bx) * k, o.z - bz - (C.z - bz) * k); }, presi: number[] = [], resto: number[] = [];
  for (const [i, e] of pezzi.entries()) { const tutto = i === cima || (e.giu > y - 0.03 && e.y > y && asse(e) < largo); for (const t of e.t) { const si = tutto || (e.giu <= y - 0.03 && e.su - e.giu > alta * 0.35 && mezzo(t, a).y > y - 0.05 && asse(a) < 0.03); (si ? presi : resto).push(I.getX(t), I.getX(t + 1), I.getX(t + 2)); } }
  const senza = new THREE.BufferGeometry(); for (const [k, w] of Object.entries(g.attributes)) senza.setAttribute(k, w); senza.setIndex(resto); senza.boundingSphere = g.boundingSphere; senza.boundingBox = g.boundingBox;
  const nuovi = new Map<number, number>(), p: number[] = [], nn: number[] = [], uv: number[] = [], N = g.attributes.normal, U = g.attributes.uv, gira = new THREE.Matrix3().getNormalMatrix(m), ix = presi.map((i) => { let k = nuovi.get(i); if (k === undefined) { nuovi.set(i, (k = p.length / 3)); p.push(v[i * 3] - bx, v[i * 3 + 1] - y, v[i * 3 + 2] - bz); b.fromBufferAttribute(N as THREE.BufferAttribute, i).applyMatrix3(gira).normalize(); nn.push(b.x, b.y, b.z); if (U) uv.push(U.getX(i), U.getY(i)); } return k; });
  const ramo = new THREE.BufferGeometry(); ramo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); ramo.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); if (U) ramo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); ramo.setIndex(ix); const f = { presa: new THREE.Vector3(bx, y, bz), ramo, senza }; q.fatti.set(cima, f); return f;
}
/** Dove batte il piccone: si guarda la vena lungo la strada della punta e si sceglie il minerale scoperto più vicino all'altezza e alla linea del colpo. Quanto sta davanti e a sinistra del centro della vena, e a che quota. */
export function cercaMinerale(mondo: THREE.Object3D, dove: Punto, sx: number, sz: number, quota: number): { avanti: number; lato: number; y: number; punto: THREE.Vector3 } | null {
  const q = vicina(mondo, dove, 'metallo'); if (!q) return null; const roccia = q.cosa.getObjectByName('roccia'), tutti = roccia ? [q.m, roccia] : [q.m]; q.cosa.updateMatrixWorld(true); let costo = 9, esce: { avanti: number; lato: number; y: number; punto: THREE.Vector3 } | null = null;
  const giu = b.set(sx * CADE[0], CADE[1], sz * CADE[0]).normalize().clone(), l = 1.2; for (let i = -6; i <= 6; i++) for (let j = -7; j <= 4; j++) {
    const lato = i * 0.065, av = j * 0.09; raggio.set(a.set(dove.x + sx * av + sz * lato - giu.x * l, quota - giu.y * l, dove.z + sz * av - sx * lato - giu.z * l), giu); const h = raggio.intersectObjects(tutti, false)[0]; if (!h || h.object !== q.m) continue;
    const dx = h.point.x - dove.x, dz = h.point.z - dove.z, dy = h.point.y - quota, k = Math.abs(dy) * 2 + Math.abs(lato) * 0.4 + Math.max(0, dx * sx + dz * sz + 0.15) * 0.8; if (Math.abs(dy) < 0.24 && k < costo) { costo = k; esce = { avanti: dx * sx + dz * sz, lato: dx * sz - dz * sx, y: h.point.y, punto: h.point.clone() }; } } return esce;
}
/** la strada della punta nell'ultimo tratto prima di battere: avanti e in giù */ const CADE = [0.08, -1] as const, raggio = new THREE.Raycaster();
/** le schegge di pietra che saltano dalla vena a ogni colpo di piccone: cadono, rimbalzano una volta e svaniscono */
const QUANTE = 14, sassoForma = new THREE.TetrahedronGeometry(1), sassoTinta = new THREE.MeshStandardMaterial({ roughness: 0.9 });
class Schegge {
  private m = new THREE.InstancedMesh(sassoForma, sassoTinta, QUANTE); private v: { p: THREE.Vector3; v: THREE.Vector3; g: THREE.Vector3; s: number; dura: number }[] = []; private t = 9; private terra = 0;
  constructor() { this.m.castShadow = true; this.m.frustumCulled = false; const c = new THREE.Color(); for (let i = 0; i < QUANTE; i++) this.m.setColorAt(i, i % 4 === 0 ? c.set(0xb06a3a) : c.set(0x77706a).multiplyScalar(0.75 + 0.5 * ((i * 0.618) % 1))); }
  /** verso: da che parte sta chi picchia, la pietra salta soprattutto verso di lui */
  salta(mondo: THREE.Object3D, x: number, y: number, z: number, terra: number, sx: number, sz: number) {
    mondo.add(this.m); this.t = 0; this.terra = terra; const R = () => Math.random() * 2 - 1; this.v = Array.from({ length: QUANTE }, () => { const f = 0.4 + Math.random() * 1.7, l = R() * 1.6; return { p: new THREE.Vector3(x, y, z), v: new THREE.Vector3(sx * f + sz * l, 1.3 + Math.random() * 2.3, sz * f - sx * l), g: new THREE.Vector3(R() * 14, R() * 14, R() * 14), s: 0.02 + 0.045 * Math.random() ** 2, dura: 0.55 + Math.random() * 0.45 }; }); this.passo(0);
  }
  passo(dt: number) {
    if (this.t > 1.1) { if (this.m.parent) this.m.removeFromParent(); return; } this.t += dt; for (const [i, q] of this.v.entries()) { q.v.y -= 9.8 * dt; q.p.addScaledVector(q.v, dt); if (q.p.y < this.terra + q.s && q.v.y < 0) { q.p.y = this.terra + q.s; q.v.set(q.v.x * 0.45, -q.v.y * 0.3, q.v.z * 0.45); q.g.multiplyScalar(0.5); }
      const k = q.s * (1 - THREE.MathUtils.smoothstep(this.t, q.dura * 0.7, q.dura)); m4.compose(q.p, q0.setFromEuler(giri.set(q.g.x * this.t, q.g.y * this.t, q.g.z * this.t)), s0.setScalar(Math.max(k, 1e-5))); this.m.setMatrixAt(i, m4); } this.m.instanceMatrix.needsUpdate = true;
  }
  libera() { this.m.removeFromParent(); this.m.dispose(); }
}
/** Il cavallo compare e se ne va sfumando. Finché sfuma ha materiali suoi, trasparenti: prima si disegna la sola profondità, così non si vede attraverso il suo stesso corpo. Appena è tutto lì tornano quelli veri: in viaggio non c'è niente di diverso.
 * L'ombra sfuma con lui: la sua trama si dirada, e i bordi morbidi dell'ombra la fondono. Le copie si tengono da parte e si riusano: niente lavoro nuovo per la scheda video a ogni salita. */
interface Sfuma { v: THREE.Material; w: THREE.Material; d: THREE.MeshDepthMaterial; velo: { value: number } } const riposti = new Map<THREE.Material, Sfuma[]>();
function sfumato(q: THREE.Material): Sfuma {
  const velo = { value: 0 }, copia = () => { const c = q.clone(); c.transparent = true; c.onBeforeCompile = (sh, rr) => { q.onBeforeCompile(sh, rr); sh.uniforms.velo = velo; sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform float velo;\nvoid main() {').replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a*=velo;'); }; c.customProgramCacheKey = () => q.customProgramCacheKey() + 'velo'; return c; };
  const v = copia(), w = copia(), m = q as THREE.MeshStandardMaterial, d = new THREE.MeshDepthMaterial({ map: m.alphaTest > 0 ? m.map : null, alphaTest: m.alphaTest, side: m.side }); w.colorWrite = false;
  d.onBeforeCompile = (sh) => { sh.uniforms.velo = velo; sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform float velo;\nvoid main() { if (fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) >= velo) discard;'); }; d.customProgramCacheKey = () => 'velo'; return { v, w, d, velo };
}
function vela(o: THREE.Object3D) {
  let quanto = 0; const presi: [THREE.Material, Sfuma][] = [], maglie: { m: THREE.SkinnedMesh; q: THREE.Material; s: Sfuma; fondo: THREE.SkinnedMesh }[] = [];
  o.traverse((n) => { const m = n as THREE.SkinnedMesh, q = m.material as THREE.Material | undefined; if (!m.isMesh || !q || Array.isArray(q)) return; let s = presi.find((x) => x[0] === q)?.[1]; if (!s) presi.push([q, (s = riposti.get(q)?.pop() ?? sfumato(q))]); maglie.push({ m, q, s, fondo: null! }); });
  for (const x of maglie) { const { m, s } = x, f = (x.fondo = (m.isSkinnedMesh ? new THREE.SkinnedMesh(m.geometry, s.w) : new THREE.Mesh(m.geometry, s.w)) as THREE.SkinnedMesh); if (m.isSkinnedMesh) { f.bind(m.skeleton, m.bindMatrix); f.boundingSphere = m.boundingSphere; } f.onBeforeRender = m.onBeforeRender; f.renderOrder = 1; f.name = 'fondo'; f.position.copy(m.position); f.quaternion.copy(m.quaternion); f.scale.copy(m.scale); }
  const metti = (x: number) => { const via = x < 1, prima = maglie[0]?.fondo.parent != null; quanto = x; for (const [, s] of presi) s.velo.value = x; if (via === prima) return;
    for (const { m, q, s, fondo } of maglie) { m.material = via ? s.v : q; m.renderOrder = via ? 2 : 0; if (via) { m.customDepthMaterial = s.d; m.parent!.add(fondo); } else { (m as { customDepthMaterial?: THREE.Material }).customDepthMaterial = undefined; fondo.removeFromParent(); } } };
  metti(0); return { metti, get quanto() { return quanto; }, riponi() { metti(1); for (const [q, s] of presi) riposti.set(q, [...(riposti.get(q) ?? []), s]); presi.length = 0; } };
}
const uniti = new WeakMap<Corredo, Corredo>();
/** lo stesso corredo con in più le mosse di mestieri, gesti e sella: valgono con qualunque arma */
export function conLavori(c: Corredo, k: Kit): Corredo { if (c.mosse.seduto) return c; let u = uniti.get(c); if (!u) { u = { ...c, mosse: { ...c.mosse, ...k.mosse } }; uniti.set(c, u); } return u; }

/** che cosa viene dopo ogni mossa di un lavoro, finché nessuno dice altro */
const POI: Record<string, string> = { pesca_lancio: 'pesca_attesa', pesca_strappo: 'pesca_lotta', coglie_giu: 'coglie', seduto_giu: 'seduto', ceppo_giu: 'ceppo', rialza_giu: 'rialza', raccolto_giu: 'raccolto', chiama_giu: 'chiama' };
const CICLI = /^(pesca_attesa|pesca_lotta|scava|coglie|seduto|ceppo|ceppo_m|rialza|raccolto|chiama)$/;
export const ciclico = (n: string) => CICLI.test(n), seguente = (n: string): string | null => POI[n] ?? null;
const GESTI: Record<Gesto, string> = { saluto: 'saluta', ballo: 'ballo', abbraccio: 'abbraccio', sfida: 'sfida', seduto: 'seduto_giu', ceppo: 'ceppo_giu', rialza: 'rialza_giu', raccolto: 'raccolto_giu', chiama: 'chiama_giu' };
/** Dalla mossa in corso a quella che serve adesso. null = niente da cambiare, '' = smettere. */
export function prossima(ora: string, fa: Mestiere | null, fase?: Fase, preso?: boolean): string | null {
  const p = ora.startsWith('pesca_');
  if (fa === 'pesca') { if (fase === 'lotta') return /^pesca_(strappo|lotta)$/.test(ora) ? null : 'pesca_strappo'; return !p || ora === 'pesca_presa' ? 'pesca_lancio' : /^pesca_(strappo|lotta)$/.test(ora) ? 'pesca_attesa' : null; }
  if (fa === 'scava') return ora === 'scava' ? null : 'scava'; if (fa === 'coglie') return /^coglie(_giu)?$/.test(ora) ? null : 'coglie_giu';
  if (p) return ora === 'pesca_presa' ? null : preso ? 'pesca_presa' : ''; if (ora === 'scava') return ''; return /^coglie(_giu)?$/.test(ora) ? 'coglie_su' : null;
}
export const mossaDi = (g: Gesto) => GESTI[g];
/** a cavallo: un colpo per lato, poi il giro largo; il quinto è di nuovo quello largo */
/** lato: di quanto il nemico sta a sinistra (+) o a destra (-) del muso, radianti: di fianco si colpisce da quella parte, davanti si alternano */
export const inSella = (id: string, lato = 0) => (id.startsWith('colpito') ? 'sella_colpito' : Math.abs(lato) > 0.5 && Math.abs(lato) < 2.6 && id !== 'attacco3' && id !== 'attacco5' ? (lato > 0 ? 'sella_colpo2' : 'sella_colpo1') : id === 'attacco1' || id === 'attacco4' ? 'sella_colpo1' : id === 'attacco2' ? 'sella_colpo2' : 'sella_colpo3');

const giri = new THREE.Euler(), S = THREE.MathUtils.smoothstep, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), LATO = new THREE.Vector3(1, 0, 0), s0 = new THREE.Vector3(), TRATTI = 20;

/** grandezza del galleggiante; metri minimi e massimi a cui cade l'esca */ const GALLA = 0.9, LANCIO = [6.5, 9] as const;
/** Quello che sta attorno al corpo mentre lavora o cavalca. Il Personaggio lo crea la prima volta che gli serve. */
export class Lavori {
  /** gli attrezzi veri, uno per personaggio */ private miei: Attrezzi | null = null; private chiesti = false; private lenza: THREE.Line | null = null; private pesce: THREE.Mesh | null = null;
  /** dove galleggia l'esca, nel mondo */ private acqua = new THREE.Vector3(); private esca = new THREE.Vector3(); private volo = -1; private t = 0; fase: Fase = 'attesa'; private tuffata = false; private da = new THREE.Vector3(); private giuEsca = 0; private era = new THREE.Vector3();
  cavallo: Cavallo | null = null; private stadio = 0; private vuole = 0; /** il corpo sta di lato al cavallo quando sale e quando scende, metri lungo il fianco */ scarto = 0; /** 0 a terra, 1 seduto */ su = 0; private pende = 0; private alto = 0; private piega = 0; private china = 0;
  constructor(private radice: THREE.Object3D, private presa: THREE.Object3D, private fatto: (f: FattoLavoro, x: number, y: number, z: number, forza: number) => void) {}
  /** gli attrezzi si preparano prima che servano: la canna deve essere in mano al primo fotogramma del lancio */
  prepara() { if (this.chiesti) return; this.chiesti = true; void caricaAttrezzi().then((k) => { const u = (o: THREE.Object3D | null) => (o ? o.clone() : null); this.miei = { canna: u(k.canna), piccone: u(k.piccone), galleggiante: u(k.galleggiante) }; this.miei.galleggiante?.scale.setScalar(GALLA); }); }
  bersaglio(p: Punto | undefined) { const o = this.radice.position; if (p) { a.set(p.x - o.x, 0, p.z - o.z); const l = a.length(); if (l < 0.3) this.radice.getWorldDirection(a); else a.divideScalar(l); this.acqua.copy(o).addScaledVector(a, THREE.MathUtils.clamp(l, ...LANCIO)); this.acqua.y = p.y; } else { this.radice.getWorldDirection(a); this.acqua.copy(o).addScaledVector(a, 7); this.acqua.y -= 0.25; } }
  /** a ogni fotogramma, dopo che le ossa sono al loro posto. nome: la mossa in corso se è di un lavoro, u: a che punto è */
  attrezzo(nome: string, u: number, dt: number, sfila: number) {
    const k = this.miei, canna = nome.startsWith('pesca_') ? k?.canna ?? null : null, picco = nome === 'scava' ? k?.piccone ?? null : null; if (!k) return;
    for (const o of [k.canna, k.piccone]) {      // né la canna né il piccone compaiono o spariscono di colpo: prendono corpo e si sciolgono in mano
      if (!o) continue; let v = this.veli.get(o); if (o === canna || o === picco) { if (o.parent !== this.presa) { this.presa.add(o); o.position.set(0, 0, sfila); if (o === k.piccone) o.rotation.y = Math.PI / 2; /* il becco d'acciaio guarda in giù quando batte, non di lato */ } if (!v) this.veli.set(o, (v = vela(o))); v.metti(Math.min(1, v.quanto + dt / 0.13)); }
      else if (v) { if (v.quanto > 0.02) v.metti(Math.max(0, Math.min(0.999, v.quanto - dt / 0.3))); else { o.removeFromParent(); v.riponi(); this.veli.delete(o); } }
    }
    if (nome === 'coglie' && u < 0.03 && this.colto) { this.colto = false; this.ciuffo?.removeFromParent(); this.ciuffo = null; this.ramo = null; } /* un altro giro: un'altra cima */
    this.schegge?.passo(dt); { const u1 = nome === 'coglie' && u > 0.262 && u < 0.68, u2 = nome === 'coglie_su' && u < 0.45; if (this.colto && !u1 && !u2 && nome !== 'coglie') this.colto = false; const si = this.colto && (u1 || u2); if (si && !this.ciuffo) { const f = this.ramo; if (f) { this.ciuffo = new THREE.Mesh(f.taglio.ramo, f.m.material); this.ciuffo.castShadow = true; f.cosa.getWorldQuaternion(this.dritto); this.preso = 0; } else { this.ciuffo = faiCiuffo(); this.ciuffo.scale.setScalar(1.7); this.preso = 9; } this.ciuffo.name = 'rametto'; this.presa.add(this.ciuffo); this.ciuffo.position.set(0, 0, sfila); }
      if (this.ciuffo) { this.ciuffo.visible = si; if (si && this.preso < 1) { this.preso += dt / 0.3; q0.identity().slerp(this.presa.getWorldQuaternion(q1).invert().multiply(this.dritto), 1 - S(this.preso, 0, 1)); this.ciuffo.quaternion.copy(q0); } /* strappato sta ancora dritto come nella pianta, poi segue il pugno */ if (!si && nome !== 'coglie' && nome !== 'coglie_su') { this.ciuffo.removeFromParent(); this.ciuffo = null; this.ramo = null; } } }
    this.pesca(nome, u, dt, canna, k.canna?.parent ? this.veli.get(k.canna)?.quanto ?? 0 : 0);
  }
  /** il minerale che si sta picchiando, nel mondo: le schegge saltano da lì */ segno: THREE.Vector3 | null = null;
  private veli = new Map<THREE.Object3D, ReturnType<typeof vela>>(); private schegge: Schegge | null = null; private ciuffo: THREE.Mesh | null = null; private colto = false; private preso = 9; private dritto = new THREE.Quaternion(); private ramo: { cosa: THREE.Object3D; m: THREE.Mesh; taglio: Rametto } | null = null;
  /** dove si chiude la mano sulla pianta: sul gambo della cima più vicina a chi raccoglie; null se la pianta non si trova */
  stelo(dove: Punto): THREE.Vector3 | null {
    if (!this.ramo) { const mondo = this.radice.parent, q = mondo && vicina(mondo, dove, 'pianta'); if (!q || !q.m.geometry.index) return null; q.cosa.updateMatrixWorld(true); m4.copy(q.cosa.matrixWorld).invert(); a.copy(this.radice.position).applyMatrix4(m4); const l = Math.hypot(a.x, a.z) || 1; this.ramo = { cosa: q.cosa, m: q.m, taglio: staccaRametto(q.m.geometry, new THREE.Matrix4().multiplyMatrices(m4, q.m.matrixWorld), (a.x / l) * 0.07, (a.z / l) * 0.07) }; }
    return this.ramo.cosa.localToWorld(c.copy(this.ramo.taglio.presa));
  }
  /** un attrezzo si vede ancora bene: l'arma aspetta */ get inMano() { for (const v of this.veli.values()) if (v.quanto > 0.4) return true; return false; }
  /** picchia, afferra, tocca: gli istanti disegnati nella mossa */
  colpo(nome: string) {
    const k = this.miei; if (nome === 'scava') { (k?.piccone?.getObjectByName('punta') ?? this.presa).getWorldPosition(a); k?.piccone?.getObjectByName('punta2')?.getWorldPosition(b); if (k?.piccone && b.y < a.y) a.copy(b); if (this.segno && this.segno.distanceTo(a) < 0.35) a.copy(this.segno); this.fatto('piccone', a.x, a.y, a.z, 1); const o = this.radice.position, l = Math.hypot(o.x - a.x, o.z - a.z) || 1; if (this.radice.parent) (this.schegge ??= new Schegge()).salta(this.radice.parent, a.x, a.y, a.z, o.y, (o.x - a.x) / l, (o.z - a.z) / l); } else if (nome === 'coglie') { this.colto = true; if (this.ramo) this.ramo.m.geometry = this.ramo.taglio.senza; this.presa.getWorldPosition(a); this.fatto('raccolto', a.x, a.y, a.z, 0.5); }
    else if (nome === 'pesca_lancio') { this.volo = 0; (k?.canna?.getObjectByName('punta') ?? this.presa).getWorldPosition(this.da); this.fatto('lancio', this.da.x, this.da.y, this.da.z, 0.6); } else if (nome === 'pesca_strappo') this.fatto('strappo', this.esca.x, this.acqua.y, this.esca.z, 1); else if (nome === 'pesca_presa') { this.presa.getWorldPosition(a); this.fatto('raccolto', a.x, a.y, a.z, 1); }
  }
  /** La lenza: dalla punta della canna all'esca, molle quando si aspetta e tesa quando il pesce tira. L'esca vola con il lancio, poi galleggia. */
  private pesca(nome: string, u: number, dt: number, inUso: THREE.Object3D | null, resta: number) {
    const g = this.miei?.galleggiante ?? null, canna = inUso ?? (resta > 0.02 && this.lenza?.parent ? this.miei!.canna : null); if (!canna) { this.lenza?.removeFromParent(); this.pesce?.removeFromParent(); g?.removeFromParent(); this.volo = -1; this.tuffata = false; return; }
    const mondo = this.radice.parent; if (!mondo) return; canna.updateMatrixWorld(true); const punta = (canna.getObjectByName('punta') ?? canna).getWorldPosition(a); this.t += dt; const t = this.t, w = this.acqua;
    if (!this.lenza) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((TRATTI + 1) * 3), 3)); this.lenza = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xe9e6da, transparent: true, opacity: 0.62, depthWrite: false })); this.lenza.frustumCulled = false; this.lenza.name = 'lenza'; this.lenza.renderOrder = 6; /* dopo l'acqua, che è al 5: o la lenza sparirebbe davanti al lago */ }
    if (this.lenza.parent !== mondo) mondo.add(this.lenza); if (g && g.parent !== mondo) mondo.add(g);
    let molle = 0.10; const e = this.esca;
    if (nome === 'pesca_lancio' && this.volo < 0) { e.copy(punta); e.y -= 0.42; e.addScaledVector(b.set(Math.sin(t * 5), 0, Math.cos(t * 4)), 0.03); molle = 0; }      // prima del lancio l'esca pende dalla punta
    else if (nome === 'pesca_presa') { const s = S(u, 0, 0.42); this.presa.getWorldPosition(c); e.lerpVectors(w, c, s); e.y += Math.sin(Math.PI * s) * 1.1; molle = 0.05; }      // il pesce esce dall'acqua ad arco e arriva alla mano
    else {
      if (this.volo < 0) { this.volo = 1; this.tuffata = true; } this.volo = Math.min(1, this.volo + dt / 0.58); const s = this.volo; if (s < 1) { e.lerpVectors(this.da, w, s); e.y += Math.sin(Math.PI * s) * 1.5; molle = 0.35 * s; }
      else {
        if (!this.tuffata) { this.tuffata = true; this.fatto('tuffo', w.x, w.y, w.z, 0.7); } const tira = /^pesca_(strappo|lotta)$/.test(nome), giu = tira ? 0.13 : this.fase === 'abbocca' ? 0.045 + 0.075 * Math.max(0, Math.sin(t * 13)) : 0; this.giuEsca += (giu - this.giuEsca) * (1 - Math.exp(-(tira ? 9 : 22) * dt));
        e.copy(w); e.y += 0.012 * Math.sin(t * 2.1) + 0.006 * Math.sin(t * 5.3) - this.giuEsca; if (tira) { this.radice.getWorldDirection(b); const l = 0.55 * Math.sin(t * 2.3) + 0.25 * Math.sin(t * 5.1); e.x += b.z * l; e.z -= b.x * l; e.addScaledVector(b, 0.3 * Math.sin(t * 3.4)); } molle = tira ? 0.015 : 0.16;
      }
    }
    if (!inUso) { e.lerpVectors(this.era, punta, 1 - resta); molle = 0.1 * resta; } else this.era.copy(e); (this.lenza.material as THREE.LineBasicMaterial).opacity = 0.62 * (inUso ? 1 : resta); g?.scale.setScalar(GALLA * (inUso ? 1 : resta));      // finito, la lenza rientra nella canna mentre si sciolgono insieme
    if (g) { g.position.copy(e); if (this.volo >= 1 && inUso) g.position.y += 0.03 * GALLA; g.rotation.set(0.10 * Math.sin(t * 1.7), 0, 0.12 * Math.sin(t * 2.3)); g.visible = nome !== 'pesca_presa'; }
    { const viene = nome === 'pesca_presa' && u > 0.06; if (viene && !this.pesce) this.pesce = faiPesce(); const f = this.pesce; if (f) { if (viene && f.parent !== mondo) mondo.add(f); f.visible = viene; f.position.copy(e); const forza = 1 - 0.6 * S(u, 0.4, 0.9); f.rotation.set(0.45 * Math.sin(t * 21) * forza, t * 1.3, 0.35 * Math.sin(t * 17 + 1) * forza); } }
    const p = this.lenza.geometry.attributes.position as THREE.BufferAttribute, lungo = punta.distanceTo(e); for (let i = 0; i <= TRATTI; i++) { const s = i / TRATTI; b.lerpVectors(punta, e, s); b.y -= 4 * s * (1 - s) * molle * lungo * 0.5; if (this.volo >= 1 && nome !== 'pesca_presa') b.y = Math.max(b.y, Math.min(w.y + 0.01, e.y + (1 - s) * lungo)); p.setXYZ(i, b.x, b.y, b.z); } p.needsUpdate = true;
  }

  // ------------------------------------------------------------ IN SELLA
  get inSella() { return !!this.cavallo; }
  /** il cavallo dello stadio chiesto, pronto o in arrivo. pronto: chiamata quando è sotto il cavaliere */
  chiama(stadio: number, pronto: () => void) {
    this.vuole = stadio; if (this.cavallo && this.stadio === stadio) { pronto(); return; }
    void import('./cavallo.ts').then((d) => d.creaCavallo(stadio)).then((v) => { if (this.vuole !== stadio) { v.libera(); return; } this.via(false); this.cavallo = v; this.velo = vela(v.radice); this.stadio = stadio; this.radice.add(v.radice); v.zoccolo = (p, f) => this.fatto('zoccolo', p.x, p.y, p.z, f); v.stato('fermo', 0); v.aggiorna(0, 0); pronto(); }).catch((e) => console.error('cavallo', e));
  }
  sbuffo(f: 'cavallo_arriva' | 'cavallo_parte') { if (!this.cavallo) return; this.cavallo.radice.getWorldPosition(a); this.fatto(f, a.x, a.y, a.z, 1); }
  /** sfuma: il cavallo non sparisce, fa due passi via e si scioglie nella polvere in meno di mezzo secondo */
  via(davvero = true, sfuma = false) {
    if (davvero) this.vuole = 0; const v = this.cavallo; if (!v) return; const mondo = this.radice.parent, velo = this.velo!; this.cavallo = this.velo = null; this.stadio = 0; this.scarto = 0;
    if (!sfuma || !mondo) { v.radice.removeFromParent(); v.libera(); velo.riponi(); return; }
    mondo.attach(v.radice); v.zoccolo = undefined; v.stato('cammina', 1.9); this.congeda(); this.partente = { v, velo, t: 0 };
  }
  private velo: ReturnType<typeof vela> | null = null; private partente: { v: Cavallo; velo: ReturnType<typeof vela>; t: number } | null = null;
  private congeda() { const p = this.partente; if (!p) return; this.partente = null; p.v.radice.removeFromParent(); p.v.libera(); p.velo.riponi(); }
  /** a ogni fotogramma, a piedi e in sella: chi arriva prende corpo, chi parte si scioglie */
  sfumature(dt: number, distanza: number) {
    if (this.velo && this.velo.quanto < 1) this.velo.metti(Math.min(1, this.velo.quanto + dt / 0.22)); const p = this.partente; if (!p) return; p.t += dt; const q = p.v.radice, k = Math.min(1, p.t / 0.12), g = q.rotation.y - 0.35 * k; q.position.x += Math.sin(g) * 1.7 * k * dt; q.position.z += Math.cos(g) * 1.7 * k * dt; q.rotation.y -= 0.8 * dt; p.v.aggiorna(dt, distanza);
    p.velo.metti(Math.min(0.999, 1 - S(p.t, 0.04, 0.45))); if (p.t >= 0.45) this.congeda();
  }
  /** Muove il cavallo sotto il personaggio e mette il corpo sulla sella: il busto prende metà di ogni beccheggio, l'altra metà la assorbono le gambe. gira: quanto si sta girando, radianti al secondo. colpisce: al galoppo anche i colpi si danno col busto buttato avanti */
  cavalca(dt: number, v: number, gira: number, corpo: THREE.Object3D, suolo: ((x: number, z: number) => number) | undefined, distanza: number, colpisce = false) {
    const h = this.cavallo; if (!h) return; const R = this.radice, r = h.radice, k = (l: number) => 1 - Math.exp(-l * dt); if (v > 1 && this.su >= 1) this.scarto *= Math.exp(-2.6 * dt);
    if (suolo) { const s = Math.sin(R.rotation.y) * 0.62, z = Math.cos(R.rotation.y) * 0.62, p = R.position, d = suolo(p.x + s, p.z + z), e = suolo(p.x - s, p.z - z), terra = p.y - suolo(p.x, p.z) < 0.15; this.pende += ((terra ? THREE.MathUtils.clamp(-Math.atan2(d - e, 1.24), -0.5, 0.5) : 0) - this.pende) * k(9); this.alto += ((terra ? THREE.MathUtils.clamp((d + e) / 2 - p.y, -0.3, 0.3) : 0) - this.alto) * k(12); }
    this.piega += (THREE.MathUtils.clamp(-gira * v * 0.014, -0.20, 0.20) - this.piega) * k(6); r.position.set(this.scarto, this.alto, 0); r.rotation.set(this.pende, 0, this.piega); this.arrivo(dt, v, colpisce); h.stato(v < 0.2 ? 'fermo' : v < 2.2 ? 'cammina' : 'corre', v < 0.2 ? 0 : v); h.aggiorna(this.impennato > 0 && v > 0.6 ? dt * 2.4 : dt, distanza); /* se riparte mentre è impennato, gli zoccoli tornano giù in fretta */
    r.updateMatrixWorld(true); R.updateWorldMatrix(true, false); m4.copy(R.matrixWorld).invert().multiply(h.sella.matrixWorld).decompose(a, q0, s0); const su = this.su; const ritto = Math.max(0, -2 * q0.x - 0.12); this.china += ((colpisce ? 0.30 * h.andatura.galoppo : 0) + 0.85 * ritto - this.china) * k(9); corpo.quaternion.identity().slerp(q0, 0.5 * su).multiply(q1.setFromAxisAngle(LATO, this.china)); b.set(0, SEGGIO, 0.06).applyQuaternion(corpo.quaternion); corpo.position.set(a.x - b.x, (a.y - b.y) * su, (a.z - b.z) * su);
  }
  private slancio = 0; private fermato = 0; private colpiva = 9; private impennato = 0;
  /** L'arrivo di carica (docs/37): lanciato al galoppo, si ferma sul nemico e colpisce. Il cavallo si impenna e gli zoccoli cadono: l'anello a terra nasce da lì ('zoccolo' con forza 2) */
  private arrivo(dt: number, v: number, colpisce: boolean) {
    this.impennato = Math.max(0, this.impennato - dt); this.colpiva = colpisce ? 0 : this.colpiva + dt; if (v > 7.5) { this.slancio += dt; this.fermato = 0; } else if (v < 1.6) { this.fermato += dt; if (this.slancio > 0.7 && this.colpiva < 0.45) this.impenna(); else if (this.fermato > 0.5) this.slancio = 0; }
  }
  impenna() { if (!this.cavallo || this.impennato > 0) return; this.slancio = 0; this.impennato = 1.05; this.cavallo.mossa('impennata', 1.05); }
  libera() { this.via(); this.congeda(); this.lenza?.removeFromParent(); this.pesce?.removeFromParent(); this.lenza?.geometry.dispose(); this.schegge?.libera(); for (const v of this.veli.values()) v.riponi(); this.veli.clear(); this.miei?.galleggiante?.removeFromParent(); }
}
/** altezza del seggio per cui sono disegnate le mosse in sella, metri */
export const SEGGIO = 1.5;
