// Il Mantello del Viandante Senza Nome, addosso. Un foglio di stoffa vero (punti legati fra loro, peso, vento, urti con schiena, gambe e braccia), una mantellina e un cappuccio abbassato.
// Niente modello: la forma si prende addosso al corpo che lo porta, quindi va bene per ogni classe, per tutti e due i corpi e sopra ogni armatura. Un disegno solo per persona.
import * as THREE from 'three';
import { opaco } from './opaco.ts';

const DOVE = '/modelli/personaggi/', TAU = Math.PI * 2;
/** punti della stoffa che si simulano: colonne da spalla a spalla, righe dall'alto in basso */ const C = 13, R = 12;
/** quante volte si infittisce il foglio per disegnarlo */ const FINE = 3, CF = (C - 1) * FINE + 1, RF = (R - 1) * FINE + 1;
/** mantellina e cappuccio: giri e fasce */ const G = 48, F = 8, H = 10; /** olivella del fermaglio */ const OG = 8, OL = 8;
/** quanto può stringersi una piega larga quattro punti */ const APERTO = 0.9;
/** le pieghe del telo, da -1 (valle) a 1 (cresta) */ const piegaDi = (u: number, v: number) => (Math.sin(u * 44 + 1.2 * Math.sin(v * 3)) * 0.7 + 0.4 * Math.sin(u * 71 + 2)) / 1.1;
/** la mantellina pende da spalle e petto: del giro del braccio ne prende solo una parte */ const COL_BRACCIO = 0.6; /** pendenza massima della stoffa attorno a un braccio che la solleva, e quanto al massimo la solleva (metri) */ const TENDA = 1.15, SOLLEVA = 0.24;
/** quanto si sposta al massimo un bordo del telo per far posto a un braccio, metri */ const SPOSTA = 0.30;
const PASSO = 1 / 60, SVELTA = 0.066;

// ------------------------------------------------------------------ la sagoma del corpo, a riposo
/** dove sta un punto a riposo rispetto alle ossa che lo portano */
interface Legato { ossa: THREE.Bone[]; w: number[]; l: THREE.Vector3[] }
export interface Riposo { /** ossa del modello mai animato */ ossa: Map<string, THREE.Object3D>; maglie: THREE.SkinnedMesh[] }
const CONTA = /^(spine_0[123]|schiena|clavicle_|upperarm_|neck_01)/, ESCLUSE = /^(faretra|foderi|pugnale)/;
const p = new THREE.Vector3(), q = new THREE.Vector3(), d = new THREE.Vector3(), n = new THREE.Vector3(), M = new THREE.Matrix4();
interface Punti { pos: Float32Array; ossa: [string, number][][]; n: number }
/** i punti di busto, spalle e braccia, in metri, con le ossa che li portano e quanto */
function punti(r: Riposo): Punti {
  const pos: number[] = [], ossa: [string, number][][] = [];
  for (const m of r.maglie) {
    if (ESCLUSE.test(m.name)) continue; const nomi = m.skeleton.bones.map((o) => o.name), k = nomi.findIndex((o) => r.ossa.has(o)); if (k < 0) continue; const P = m.geometry.attributes.position, si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight;
    M.copy(r.ossa.get(nomi[k])!.matrixWorld).multiply(m.skeleton.boneInverses[k]).multiply(m.bindMatrix);
    for (let i = 0; i < P.count; i++) { let b = 0, w = 0; for (let c = 0; c < 4; c++) if (sw.getComponent(i, c) > w) { w = sw.getComponent(i, c); b = si.getComponent(i, c); } if (!CONTA.test(nomi[b])) continue; p.fromBufferAttribute(P, i).applyMatrix4(M); pos.push(p.x, p.y, p.z); const l: [string, number][] = []; for (let c = 0; c < 4; c++) if (sw.getComponent(i, c) > 0.01) l.push([nomi[si.getComponent(i, c)], sw.getComponent(i, c)]); ossa.push(l); }
  }
  return { pos: new Float32Array(pos), ossa, n: ossa.length };
}
const verso = (a: number, e: number, v: THREE.Vector3) => v.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));

/** Le forme di partenza, in metri, a riposo: x a sinistra, y in alto, z davanti. */
export interface Taglio { telo: THREE.Vector3[]; mantellina: THREE.Vector3[]; cappuccio: THREE.Vector3[]; fermaglio: THREE.Vector3[]; pesi: (v: THREE.Vector3) => [string, number][]; alto: number; schiena: number; /** quanto è grosso il braccio alto dalla spalla al gomito, sei misure */ braccio: number[]; /** il mezzo del petto: da lì si misura quanto sporge la stoffa */ centro: THREE.Vector3; /** metri in più attorno a fianchi e gambe: le falde dell'armatura pesante */ falde: number }
export function taglia(r: Riposo): Taglio {
  const P = punti(r), y = (o: string) => r.ossa.get(o)!.getWorldPosition(new THREE.Vector3()), spalla = y('upperarm_l'), collo = y('neck_01'), O = new THREE.Vector3(0, spalla.y - 0.09, (spalla.z + collo.z) / 2), alto = y('head').y;
  // quanto sporge il corpo in ogni direzione vista dal petto: il massimo dentro un cono stretto, poi lisciato. È la forma di un panno appoggiato sopra
  const E0 = 1.02, E1 = -0.62, righe = 18, raggio = new Float32Array(G * righe), e = (j: number) => E0 + (E1 - E0) * j / (righe - 1);
  for (let j = 0; j < righe; j++) for (let i = 0; i < G; i++) { verso(i / G * TAU, e(j), d); let m = 0.08; for (let k = 0; k < P.n; k++) { const x = P.pos[k * 3], Y = P.pos[k * 3 + 1] - O.y, z = P.pos[k * 3 + 2] - O.z, t = x * d.x + Y * d.y + z * d.z; if (t > m && t * t > 0.984 * (x * x + Y * Y + z * z)) m = t; } raggio[j * G + i] = m; }
  for (let v = 0; v < 3; v++) { const s = raggio.slice(); for (let j = 0; j < righe; j++) for (let i = 0; i < G; i++) { let t = 0, w = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const jj = Math.min(righe - 1, Math.max(0, j + a)), k = (a ? 1 : 2) * (b ? 1 : 2); t += s[jj * G + (i + b + G) % G] * k; w += k; } raggio[j * G + i] = Math.max(t / w, s[j * G + i] * 0.94); } }
  const su = (a: number, el: number, fuori: number) => { const x = ((a / TAU * G) % G + G) % G, i = Math.floor(x), j = THREE.MathUtils.clamp((el - E0) / (E1 - E0) * (righe - 1), 0, righe - 1.001), k = Math.floor(j), fx = x - i, fy = j - k, g = (b: number, c: number) => raggio[c * G + b % G]; return verso(a, el, new THREE.Vector3()).multiplyScalar((g(i, k) * (1 - fx) + g(i + 1, k) * fx) * (1 - fy) + (g(i, k + 1) * (1 - fx) + g(i + 1, k + 1) * fx) * fy + fuori).add(O); };
  const dietro = (a: number) => (1 - Math.cos(a)) / 2; // 0 davanti, 1 dietro
  // mantellina: dal collo alla spalla; davanti è corta e aperta a V, dietro copre l'attacco del telo
  const mantellina: THREE.Vector3[] = []; for (let j = 0; j <= F; j++) for (let i = 0; i <= G; i++) { const t = j / F, apre = 0.03 + 0.62 * t ** 1.4, a = apre + i / G * (TAU - 2 * apre), b = dietro(a), giu = THREE.MathUtils.lerp(0.16, -0.17, Math.min(1, b * 2.4)) - 0.38 * Math.exp(-(((b - 0.60) / 0.25) ** 2)) /* sul fianco scende lungo il braccio: quando il braccio va indietro la spalla resta coperta */, piega = (0.0075 * Math.sin(a * 11 + 1.3) + 0.0045 * Math.sin(a * 19)) * t * (0.35 + 0.65 * b); mantellina.push(su(a, THREE.MathUtils.lerp(0.98, giu, t), 0.007 + 0.008 * t + 0.002 * t * Math.exp(-(((b - 0.52) / 0.24) ** 2)) + piega)); }
  // cappuccio abbassato: un rotolo attorno al collo, sottile davanti e gonfio dietro, che cade fra le spalle
  const cappuccio: THREE.Vector3[] = []; for (let j = 0; j <= H; j++) for (let i = 0; i <= G; i++) {
    const a = i / G * TAU, b = dietro(a), s = j / H * TAU, g = b * b * (3 - 2 * b), c = new THREE.Vector3(), largo = THREE.MathUtils.lerp(0.010, 0.026, g), lungo = THREE.MathUtils.lerp(0.014, 0.046, g), sotto = Math.max(0, -Math.sin(s)); /* il giro si appoggia alla media di un bel pezzo di spalla: niente spigoli dove comincia il trapezio */ for (let k = -5; k <= 5; k++) c.addScaledVector(su(a + k * 0.13, THREE.MathUtils.lerp(0.80, 0.86, b), 0.008 + 0.012 * g), 1 / 11); { const v = su(a, THREE.MathUtils.lerp(0.80, 0.86, b), 0), r = Math.hypot(v.x - O.x, v.z - O.z), r1 = Math.hypot(c.x - O.x, c.z - O.z); if (r1 < r + 0.006) { c.x = O.x + (c.x - O.x) * (r + 0.006) / r1; c.z = O.z + (c.z - O.z) * (r + 0.006) / r1; } } d.set(Math.sin(a), 0, Math.cos(a));
    const ruga = 1 + 0.15 * Math.sin(a * 7 + s * 2) * g + 0.07 * Math.sin(a * 13 - s * 3); c.addScaledVector(d, Math.cos(s) * largo * ruga + sotto * 0.020 * g).setY(c.y + Math.sin(s) * lungo * ruga - sotto * sotto * 0.085 * g ** 3 - 0.012 * g); cappuccio.push(c); }
  // fermaglio: un'olivella di corno, messa di traverso dove le due falde si toccano
  const fermaglio: THREE.Vector3[] = [], centro = su(0, 0.80, 0.030); for (let j = 0; j <= OL; j++) for (let i = 0; i <= OG; i++) { const t = j / OL, a = i / OG * TAU, g = 0.0095 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 4)) * (1 - 0.22 * Math.exp(-(((t - 0.5) / 0.09) ** 2))); fermaglio.push(new THREE.Vector3((t - 0.5) * 0.062, Math.sin(a) * g + (t - 0.5) * 0.012, Math.cos(a) * g).add(centro)); }
  // telo: parte sotto la mantellina e scende fin quasi alle caviglie, più largo in basso
  const telo: THREE.Vector3[] = [], L = alto * 0.70, A0 = 1.90, A1 = TAU - 1.90; let schiena = 0;
  for (let i = 0; i < R; i++) for (let c = 0; c < C; c++) { const u = c / (C - 1), a = THREE.MathUtils.lerp(A0, A1, u), t = i / (R - 1), v = su(a, 0.10, 0.004); if (i === 0) schiena = Math.max(schiena, O.z - v.z);
    v.x *= 1 + 0.58 * t; v.z = THREE.MathUtils.lerp(v.z, O.z - 0.17 - 0.10 * Math.cos((u - 0.5) * Math.PI), Math.min(1, t * 2.2)) - 0.09 * t; v.y -= L * t; telo.push(v); }
  // ogni punto segue la pelle che ha più vicina, con gli stessi pesi: se la spalla si alza o va indietro, la stoffa sopra fa la stessa strada
  const pesi = (v: THREE.Vector3): [string, number][] => { const m = new Map<string, number>(); let tot = 0; for (let k = 0; k < P.n; k++) { const x = P.pos[k * 3] - v.x, Y = P.pos[k * 3 + 1] - v.y, z = P.pos[k * 3 + 2] - v.z, D = x * x + Y * Y + z * z; if (D > 0.03) continue; const w = Math.exp(-D / 0.0012); for (const [o, f] of P.ossa[k]) m.set(o, (m.get(o) ?? 0) + w * f); tot += w; }
    const l = [...m].map(([o, w]) => [o, w / tot] as [string, number]).filter(([o, w]) => w > 0.02 && r.ossa.has(o)).sort((a, b) => b[1] - a[1]).slice(0, 4), s = l.reduce((a, b) => a + b[1], 0); return l.length && s > 0 ? l.map(([o, w]) => [o, w / s]) : [['spine_03', 1]]; };
  const braccio = [0, 0, 0, 0, 0, 0]; for (const l of ['l', 'r']) { const A = y('upperarm_' + l), B = y('lowerarm_' + l).sub(A), L2 = B.lengthSq(); for (let k = 0; k < P.n; k++) { if (!P.ossa[k].some(([o, w]) => o === 'upperarm_' + l && w > 0.5)) continue; p.fromArray(P.pos, k * 3).sub(A); const u = p.dot(B) / L2, i = Math.round(u * 5); if (i < 0 || i > 5) continue; braccio[i] = Math.max(braccio[i], Math.min(0.13, p.addScaledVector(B, -u).length() * 0.86)); } }
  return { telo, mantellina, cappuccio, fermaglio, pesi, alto, schiena, braccio, centro: O, falde: r.maglie.some((m) => m.name.startsWith('pesante')) ? 0.045 : 0 };
}

// ------------------------------------------------------------------ materiale, uno per tutti
let stoffa: THREE.MeshStandardMaterial | null = null;
function materiale() {
  if (stoffa) return stoffa; const c = new THREE.TextureLoader(), t = (f: string, colore: boolean) => { const x = c.load(DOVE + f); x.flipY = false; x.wrapS = THREE.RepeatWrapping; x.anisotropy = 4; if (colore) x.colorSpace = THREE.SRGBColorSpace; return x; };
  stoffa = new THREE.MeshStandardMaterial({ name: 'mantello', map: t('mantello_colore.webp', true), normalMap: t('mantello_rilievo.webp', false), roughness: 0.94, metalness: 0, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide, alphaTest: 0.5, vertexColors: true }); opaco(stoffa); const prima = stoffa.onBeforeCompile;
  // La fodera è più scura e senza toppe: si vede quando il vento lo alza. Le sue valli sono le creste di fuori, e in alto, contro la schiena, arriva poca luce.
  // Il dritto del mantello si disegna qualche centimetro più vicino a chi guarda: una spalla, una cintura o un fodero che gli stanno appena sotto non lo bucano mai.
  stoffa.onBeforeCompile = (s, r) => { prima.call(stoffa!, s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 posto; varying vec3 vPosto;').replace('#include <project_vertex>', `#include <project_vertex>
vPosto = posto; { float fuori = posto.x * smoothstep(.02, .30, dot(normalize(transformedNormal), normalize(-mvPosition.xyz))); vec4 qui = projectionMatrix * vec4(mvPosition.xyz * (1. - min(.5, fuori / max(.1, length(mvPosition.xyz)))), 1.); gl_Position.z = qui.z / qui.w * gl_Position.w; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPosto;').replace('#include <color_fragment>', `#include <color_fragment>
if (gl_FrontFacing) diffuseColor.rgb *= .74 + .36 * smoothstep(-.8, .6, vPosto.y); else { float trama = dot(diffuseColor.rgb, vec3(.33)) / .1; diffuseColor.rgb = vec3(.046, .044, .052) * (.55 + .5 * trama) * mix(.30, 1.45, smoothstep(-.75, .75, -vPosto.y)) * mix(.45, 1.1, smoothstep(0., .7, vPosto.z)); }`); };
  stoffa.customProgramCacheKey = () => 'mantello-opaco-2'; return stoffa;
}
/** quello che non cambia mai: facce, trama, ombre dipinte */
let comune: { indice: THREE.BufferAttribute; uv: THREE.BufferAttribute; colore: THREE.BufferAttribute; /** quanto sta sopra a quello che copre (metri), piega, altezza */ posto: THREE.BufferAttribute; n: number } | null = null;
function fissi() {
  if (comune) return comune; const I: number[] = [], uv: number[] = [], col: number[] = [], posto: number[] = []; let da = 0;
  const foglio = (cc: number, rr: number, U: (u: number, v: number) => [number, number], ombra: (u: number, v: number) => number, gira: boolean, dove: (u: number, v: number) => [number, number, number]) => { for (let j = 0; j < rr; j++) for (let i = 0; i < cc; i++) { const u = i / (cc - 1), v = j / (rr - 1), o = ombra(u, v); uv.push(...U(u, v)); col.push(o, o, o); posto.push(...dove(u, v)); if (i < cc - 1 && j < rr - 1) { const a = da + j * cc + i, b = a + 1, c = a + cc, e = c + 1; if (gira) I.push(a, c, b, b, c, e); else I.push(a, b, c, b, e, c); } } da += cc * rr; };
  foglio(CF, RF, (u, v) => [u, v * 0.7495], (u, v) => 0.62 + 0.38 * Math.min(1, v * 7), true, (u, v) => [0.06 * Math.min(1, Math.min(u, 1 - u) * 8) * dolce(0.08, 0.30, v), /* in alto sta sotto la mantellina: lì non si avvicina a chi guarda */ piegaDi(u, v) * Math.min(1, v * 4), v]);
  foglio(G + 1, F + 1, (u, v) => [u * 1.0, 0.755 + v * 0.243], (_u, v) => 0.55 + 0.45 * Math.min(1, v * 2.2), true, (u, v) => [0.07 * (1 - 0.4 * v) * Math.min(1, Math.min(u, 1 - u) * 10), 0.5, v]);
  foglio(G + 1, H + 1, (u, v) => [u * 1.0, 0.76 + 0.13 * (0.5 - 0.5 * Math.cos(v * TAU))], (_u, v) => 0.50 + 0.50 * (0.5 + 0.5 * Math.sin(v * TAU + 0.6)), false, () => [0.02, 0.5, 1]);
  foglio(OG + 1, OL + 1, (u, v) => [0.262 + u * 0.05, 0.395 + v * 0.04], (_u, v) => 1.0 + 0.9 * Math.sin(v * Math.PI), true, () => [0.075, 0.5, 1]);
  comune = { indice: new THREE.BufferAttribute(new Uint16Array(I), 1), uv: new THREE.BufferAttribute(new Float32Array(uv), 2), colore: new THREE.BufferAttribute(new Float32Array(col), 3), posto: new THREE.BufferAttribute(new Float32Array(posto), 3), n: da }; return comune;
}

// ------------------------------------------------------------------ addosso
/** Palle lungo una gamba o un telo: visto da dietro, nessun punto del mantello può stare più avanti della loro pelle */
interface Fila { a: THREE.Object3D; b: THREE.Object3D; /** punta di un osso senza figli, vista da lui */ punta: THREE.Vector3 | null; r: number[]; /** profondità su larghezza: un telo è largo e piatto */ piatto: number }
/** quanto un punto può stare davanti alla pelle che lo spinge, metri: oltre, è già dall'altra parte del corpo (gli orli sui fianchi) */ const DAVANTI = 0.34;
interface Capsula { a: THREE.Object3D; b: THREE.Object3D; ra: number; rb: number; pa: THREE.Vector3; pb: THREE.Vector3; /** oltre questa distanza doppia dal mezzo, al quadrato, non si tocca di sicuro */ lontano: number }
/** Un pezzo di braccio: il mantello gli passa dietro e dalla parte del corpo, mai sopra. Così la mano e l'arma restano sempre fuori dalla stoffa */
interface Braccio { a: THREE.Object3D; b: THREE.Object3D; da: number; fino: number; n: number; r: number; lato: number }
const dolce = (a: number, b: number, x: number) => { const t = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a); return t * t * (3 - 2 * t); };
export class Mantello {
  readonly maglia: THREE.Mesh; private pos: Float32Array; private nor: Float32Array; private x = new Float32Array(C * R * 3); private x0 = new Float32Array(C * R * 3); private fermo = true; private resto = 0; private t = Math.random() * 30;
  private fissati: Legato[] = []; private seguono: Legato[] = []; private rigido: Legato[] = []; private legami: { a: number; b: number; l: number; k: number }[] = []; private lungo = new Float32Array(C * R); private capsule: Capsula[] = []; private file: Fila[] = []; /** palle del fotogramma: di lato, in alto, verso dietro, raggio, piatto */ private palle: Float32Array; private busto = 0;
  private spalle: { a: THREE.Object3D; b: THREE.Object3D }[] = []; private grosso: number[]; private centro: Legato; private spostato = new Float32Array(RF * 2); private tempo = 0; private alza = new Float32Array((G + 1) * (F + 1)); private sfere: number[] = [];
  private braccia: Braccio[] = []; /** le armi in mano, dal gioco: base e punta della lama, e la mano (1 sinistra, -1 destra) */ ferri: (() => { base: THREE.Object3D; punta: THREE.Object3D; lato: number }[]) | null = null; /** punti di braccia e armi del fotogramma: lato, quanto sta di lato dal mezzo del corpo, in alto, verso dietro, raggio */ private bordi: number[] = []; private mezzo = 0;
  private prima = new THREE.Vector3(); private ora = new THREE.Vector3(); private corsa = new THREE.Vector3(); private inv = new THREE.Matrix4(); private dietro = new THREE.Vector3(); /** sotto i piedi non ci va */ suolo = -1e9;
  constructor(private radice: THREE.Object3D, private ossa: Map<string, THREE.Bone>, riposo: Riposo, t: Taglio = taglia(riposo)) {
    const lega = (v: THREE.Vector3, w: [string, number][]): Legato => ({ ossa: w.map(([o]) => ossa.get(o)!), w: w.map(([, k]) => k), l: w.map(([o]) => v.clone().applyMatrix4(M.copy(riposo.ossa.get(o)!.matrixWorld).invert())) });
    // quello che la pelle prende dal braccio qui passa in parte alla clavicola: la stoffa pende dalle spalle, il braccio le gira sotto
    const calma = (v: THREE.Vector3, quanto: number) => { const m = new Map<string, number>(), somma = (o: string, w: number) => m.set(o, (m.get(o) ?? 0) + w); for (const [o, w] of t.pesi(v)) { const lato = /^(?:upper|lower)arm_(.*)([lr])$/.exec(o), su = lato && 'clavicle_' + lato[2]; if (su && riposo.ossa.has(su) && ossa.has(su)) { somma(o, w * quanto); somma(su, w * (1 - quanto)); } else somma(o, w); } return m; };
    this.fissati = t.telo.slice(0, C).map((v) => lega(v, [...calma(v, 0)])); // i pesi della mantellina si sfumano da un punto all'altro: dove il petto finisce e comincia il braccio la stoffa si tende, non si strappa
    let pesi = t.mantellina.map((v) => calma(v, COL_BRACCIO)); for (let giro = 0; giro < 4; giro++) pesi = pesi.map((_, k) => { const i = k % (G + 1), j = (k - i) / (G + 1), m = new Map<string, number>(), vicini = [k, k, i ? k - 1 : k, i < G ? k + 1 : k, j ? k - G - 1 : k, j < F ? k + G + 1 : k]; for (const q of vicini) for (const [o, w] of pesi[q]) m.set(o, (m.get(o) ?? 0) + w / 6); return m; });
    const migliori = (m: Map<string, number>) => { const l = [...m].sort((a, b) => b[1] - a[1]).slice(0, 5), s = l.reduce((a, b) => a + b[1], 0); return l.map(([o, w]) => [o, w / s] as [string, number]); };
    this.seguono = [...t.mantellina, ...t.cappuccio, ...t.fermaglio].map((v, i) => lega(v, i < t.mantellina.length ? migliori(pesi[i]) : [['spine_03', 1]])); this.rigido = t.telo.map((v) => lega(v, [['spine_03', 1]]));
    const T = t.telo, lega2 = (a: number, b: number, k: number) => this.legami.push({ a, b, l: T[a].distanceTo(T[b]), k }); for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) { const a = j * C + i; if (i < C - 1) lega2(a, a + 1, 0.9); if (j < R - 1) lega2(a, a + C, 1); if (i < C - 1 && j < R - 1) { lega2(a, a + C + 1, 0.35); lega2(a + 1, a + C, 0.35); } if (j < R - 2) lega2(a, a + 2 * C, 0.16); if (j < R - 3) lega2(a, a + 3 * C, -0.3); if (i < C - 2) { lega2(a, a + 2, 0.05); lega2(a, a + 2, -0.5); } if (i < C - 3) lega2(a, a + 3, -0.5); /* negativo: spinge soltanto, quando due punti si avvicinano troppo. Così l'orlo non si rovescia sulla schiena */ if (i < C - 4) lega2(a, a + 4, -0.5); this.lungo[a] = j ? this.lungo[a - C] + T[a].distanceTo(T[a - C]) : 0; }
    const c = (a: string, b: string, ra: number, rb: number) => { const x = ossa.get(a), y = ossa.get(b); if (x && y) this.capsule.push({ a: x, b: y, ra, rb, pa: new THREE.Vector3(), pb: new THREE.Vector3(), lontano: (2 * Math.max(ra, rb) + riposo.ossa.get(a)!.getWorldPosition(p).distanceTo(riposo.ossa.get(b)!.getWorldPosition(q)) * 1.15) ** 2 }); }; const s = t.schiena, f0 = t.falde;
    c('pelvis', 'spine_02', 0.165 + f0, 0.15); c('spine_02', 'spine_03', 0.15, Math.max(0.13, s)); for (const l of ['l', 'r']) { c('thigh_' + l, 'calf_' + l, 0.135 + f0, 0.10 + f0); c('calf_' + l, 'foot_' + l, 0.105, 0.07); }
    // spalle, gambe e teli di dietro del vestito, fino alla punta: il mantello ci sta sopra anche quando il tallone sale o una falda si alza nella corsa
    const fila = (a: string, b: string | null, r: number[], piatto: number) => { const x = ossa.get(a), y = b ? ossa.get(b) : x; if (x && y) this.file.push({ a: x, b: y, punta: b ? null : x.position.clone(), r, piatto }); };
    for (const l of ['l', 'r']) { fila('thigh_' + l, 'calf_' + l, [0.12 + f0, 0.125 + f0, 0.125 + f0, 0.115 + f0], 1); fila('calf_' + l, 'foot_' + l, [0.13 + f0, 0.13, 0.12, 0.10], 1); }
    for (const [k, o] of ossa) if (/^(blu|rosso)_/.test(k)) { const g = o.children.find((q) => (q as THREE.Bone).isBone && ossa.has(q.name)), largo = 0.10; fila(k, g ? g.name : null, [largo, largo, largo], 0.42 + f0 * 4); }
    this.busto = this.file.reduce((n, l) => n + l.r.length, 0) * 5; for (const l of ['l', 'r']) fila('spine_03', 'upperarm_' + l, [0.10, 0.092, 0.076], 1); /* le spalle solo sul disegno: nella simulazione accartoccerebbero il bordo */
    for (const l of ['l', 'r']) for (const [a, b, da, fino, n] of [['upperarm_', 'lowerarm_', 0.45, 1, 3], ['lowerarm_', 'hand_', 0.3, 1, 3], ['hand_', 'middle_01_', 0.5, 1.3, 2]] as const) { const x = ossa.get(a + l), y = ossa.get(b + l); if (x && y) this.braccia.push({ a: x, b: y, da, fino, n, r: 0.085, lato: l === 'l' ? 1 : -1 }); }
    this.grosso = t.braccio; this.centro = lega(t.centro, [['spine_03', 1]]); for (const l of ['l', 'r']) { const a = ossa.get('upperarm_' + l), b = ossa.get('lowerarm_' + l); if (a && b) this.spalle.push({ a, b }); }
    this.palle = new Float32Array(this.file.reduce((n, l) => n + l.r.length, 0) * 5);
    const f = fissi(), g = new THREE.BufferGeometry(); this.pos = new Float32Array(f.n * 3); this.nor = new Float32Array(f.n * 3); g.setIndex(f.indice); g.setAttribute('uv', f.uv); g.setAttribute('color', f.colore); g.setAttribute('posto', f.posto);
    for (const [k, v] of [['position', this.pos], ['normal', this.nor]] as const) { const a = new THREE.BufferAttribute(v, 3); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.2);
    this.maglia = new THREE.Mesh(g, materiale()); this.maglia.name = 'mantello'; this.maglia.castShadow = this.maglia.receiveShadow = true; radice.add(this.maglia);
  }
  /** dopo un teletrasporto, o quando torna vicino */ azzera() { this.fermo = true; }
  /** lontano la stoffa è ferma sulla schiena */
  aggiorna(dt: number, vicino = true) {
    const r = this.radice; r.updateWorldMatrix(true, false); this.inv.copy(r.matrixWorld).invert(); this.ossa.get('pelvis')?.updateWorldMatrix(true, true);
    if (!vicino) { this.rigido.forEach((l, i) => this.metti(l, i)); this.fermo = true; } else {
      this.ora.setFromMatrixPosition(r.matrixWorld); if (this.ora.distanceToSquared(this.prima) > 4) this.fermo = true; const era = this.fermo; if (era) { this.rigido.forEach((l, i) => this.metti(l, i)); this.x0.set(this.x); this.corsa.set(0, 0, 0); this.prima.copy(this.ora); this.fermo = false; }
      for (const c of this.capsule) { c.pa.setFromMatrixPosition(c.a.matrixWorld); c.pb.setFromMatrixPosition(c.b.matrixWorld); } this.dietro.set(-Math.sin(r.rotation.y), 0, -Math.cos(r.rotation.y)); this.gonfia(); this.scosta();
      this.resto = Math.min(this.resto + dt, 4 * PASSO); let k = era ? 24 : 0; while (this.resto >= PASSO) { this.resto -= PASSO; k++; } if (k && !era) this.corsa.lerp(d.copy(this.ora).sub(this.prima).divideScalar(k).clampLength(0, 0.2), 0.3); if (k) this.prima.copy(this.ora);
      for (let i = 0; i < Math.max(1, k); i++) this.passo(k > 0);
    }
    this.tempo = this.fermo ? 1 : dt; this.disegna(vicino);
  }
  /** dove stanno, in questo fotogramma, le palle di gambe e teli */
  private gonfia() {
    const B = this.palle, D = this.dietro; let o = 0; for (const f of this.file) { p.setFromMatrixPosition(f.a.matrixWorld); if (f.punta) q.copy(f.punta).applyMatrix4(f.b.matrixWorld); else q.setFromMatrixPosition(f.b.matrixWorld);
      for (let i = 0; i < f.r.length; i++) { n.copy(p).lerp(q, i / (f.r.length - 1)); B[o++] = n.x * D.z - n.z * D.x; B[o++] = n.y; B[o++] = n.x * D.x + n.z * D.z; B[o++] = f.r[i]; B[o++] = f.piatto; } }
  }
  /** dove stanno, in questo fotogramma, braccia e armi rispetto al mezzo del corpo */
  private scosta() {
    const D = this.dietro, B = this.bordi; B.length = 0; const petto = this.capsule[1].pb; this.mezzo = petto.x * D.z - petto.z * D.x; const davanti = petto.x * D.x + petto.z * D.z - 0.12; const metti = (v: THREE.Vector3, lato: number, r: number) => { const s = v.x * D.x + v.z * D.z; const peso = dolce(davanti, davanti + 0.12, s); if (!peso) return; /* un braccio davanti al petto non tocca il mantello */ B.push(lato, (v.x * D.z - v.z * D.x - this.mezzo) * -lato, v.y, s, r, peso); };
    for (const f of this.braccia) { p.setFromMatrixPosition(f.a.matrixWorld); q.setFromMatrixPosition(f.b.matrixWorld); for (let i = 0; i < f.n; i++) metti(n.copy(p).lerp(q, f.da + (f.fino - f.da) * i / (f.n - 1)), f.lato, f.r); }
    if (this.ferri) for (const f of this.ferri()) { f.base.getWorldPosition(p); f.punta.getWorldPosition(q); for (let i = 0; i < 5; i++) metti(n.copy(p).lerp(q, i * 0.15), f.lato, 0.05); }
  }
  /** di quanto un punto va portato verso il mezzo del corpo per stare dalla parte interna di braccia e armi (metri, col segno di `dietro` girato di lato) */
  private dentro(x: number, y: number, z: number) {
    const B = this.bordi, D = this.dietro, l = x * D.z - z * D.x - this.mezzo, s = x * D.x + z * D.z, lato = l > 0 ? -1 : 1, fuori = Math.abs(l); let m = 0;
    for (let o = 0; o < B.length; o += 6) { if (B[o] !== lato) continue; const dy = Math.abs(y - B[o + 2]); if (dy > 0.20) continue; const fine = Math.max(0.15, B[o + 1] - B[o + 4]), su = fuori - fine + 0.05; if (su <= 0) continue; /* il bordo si raccoglie in pieghe, non si schiaccia su una riga */ const v = (su - 0.05 * (1 - Math.exp(-su / 0.05))) * (1 - dolce(0.08, 0.20, dy)) * (1 - dolce(0.20, 0.42, s - B[o + 3])) * B[o + 5]; if (v > m) m = v; }
    return l > 0 ? -m : m;
  }
  /** Ogni riga del telo si sposta tutta insieme, tanto sul bordo che dà fastidio e niente su quello opposto, quanto serve a lasciar fuori braccio, mano e arma: i punti restano in fila e la stoffa non si arrotola */
  private raccogli(x: Float32Array, cc: number, rr: number, da: number, simula: boolean) {
    const D = this.dietro, x0 = this.x0, K = STRETTA, E = ESTREMI, cala = 1 / (rr - 1); for (let j = 0; j < rr; j++) { K[j * 2] = K[j * 2 + 1] = 0; if (j < da) continue; let m = 1e9, M = -1e9; for (let i = 0; i < cc; i++) { const o = (j * cc + i) * 3, l = x[o] * D.z - x[o + 2] * D.x; if (l < m) m = l; if (l > M) M = l; } E[j * 2] = m; E[j * 2 + 1] = M = Math.max(M, m + 0.05);
      for (let i = 0; i < cc; i++) { const o = (j * cc + i) * 3, w = this.dentro(x[o], x[o + 1], x[o + 2]); if (!w) continue; const u = (x[o] * D.z - x[o + 2] * D.x - m) / (M - m), s = w < 0 ? 1 : 0, k = Math.min(SPOSTA, j * cala * 1.2, Math.abs(w) / Math.max(0.3, s ? u : 1 - u)); if (k > K[j * 2 + s]) K[j * 2 + s] = k; } }
    for (let s = 0; s < 2; s++) { for (let j = da + 1; j < rr; j++) K[j * 2 + s] = Math.max(K[j * 2 + s], K[j * 2 - 2 + s] - cala * 0.6); for (let j = rr - 2; j >= da; j--) K[j * 2 + s] = Math.max(K[j * 2 + s], K[j * 2 + 2 + s] - cala); }
    // si sposta con calma: in un colpo veloce il braccio passa e il telo quasi non se ne accorge, invece di essere lanciato via
    if (!simula) { const V = this.spostato, su = this.tempo * 1.6, giu = this.tempo * 1.6; for (let i = da * 2; i < rr * 2; i++) V[i] = K[i] = Math.min(V[i] + su, Math.max(V[i] - giu, K[i])); }
    for (let j = da; j < rr; j++) { let a = K[j * 2], b = K[j * 2 + 1]; if (!a && !b) continue; if (simula) { a = Math.min(0.006, a * 0.35); b = Math.min(0.006, b * 0.35); } const m = E[j * 2], L = E[j * 2 + 1] - m; for (let i = 0; i < cc; i++) { const o = (j * cc + i) * 3, u = (x[o] * D.z - x[o + 2] * D.x - m) / L, w = a * (1 - u) - b * u; x[o] += D.z * w; x[o + 2] -= D.x * w; if (simula) { x0[o] += D.z * w; x0[o + 2] -= D.x * w; } } }
  }
  /** di quanto un punto va portato indietro per stare sopra gambe e teli, metri; `orlo` = aria fra la pelle e la stoffa */
  private indietro(x: number, y: number, z: number, orlo: number, fino = this.palle.length) {
    const B = this.palle, D = this.dietro, l = x * D.z - z * D.x, s = x * D.x + z * D.z; let m = 0; for (let o = 0; o < fino; o += 5) { const a = l - B[o], b = y - B[o + 1], r = B[o + 3] + orlo, q2 = a * a + b * b; if (q2 > r * r * 2) continue; /* fuori dalla palla la stoffa scende a tenda, non a gradino: se no il bordo si ripiega */ const v = B[o + 2] + orlo - s + (q2 < r * r ? Math.sqrt(r * r - q2) * B[o + 4] : -(Math.sqrt(q2) - r) * 2); if (v > m && v < DAVANTI) m = v; } return m;
  }
  private metti(l: Legato, i: number) { p.set(0, 0, 0); for (let k = 0; k < l.ossa.length; k++) p.addScaledVector(q.copy(l.l[k]).applyMatrix4(l.ossa[k].matrixWorld), l.w[k]); this.x[i * 3] = p.x; this.x[i * 3 + 1] = p.y; this.x[i * 3 + 2] = p.z; }
  private passo(muovi: boolean) {
    const x = this.x, x0 = this.x0, W = this.corsa; if (muovi) { this.t += PASSO; const raffica = 0.5 + 0.5 * Math.sin(this.t * 0.7) * Math.sin(this.t * 0.31 + 1), g = 12 * PASSO * PASSO;
      for (let j = 1; j < R; j++) for (let i = 0; i < C; i++) { const k = (j * C + i) * 3, f = 0.94; let vx = (x[k] - x0[k]) * f + W.x * (1 - f) * 0.62, vy = (x[k + 1] - x0[k + 1]) * f, vz = (x[k + 2] - x0[k + 2]) * f + W.z * (1 - f) * 0.62; /* lana pesante: rispetto a chi la porta non va mai oltre i quattro metri al secondo, così in una giravolta non finisce sopra la testa */ { const a = vx - W.x, b = vz - W.z, m = Math.sqrt(a * a + vy * vy + b * b); if (m > SVELTA) { const s = SVELTA / m; vx = W.x + a * s; vy *= s; vz = W.z + b * s; } } x0[k] = x[k]; x0[k + 1] = x[k + 1]; x0[k + 2] = x[k + 2];
        const w = 0.00050 * raffica * (j / R), o = Math.sin(this.t * 2.6 + i * 0.7 - j * 0.45), h = Math.hypot(W.x, W.z) * 0.012 * Math.sin(this.t * 13 - j * 1.1 + i * 0.9); x[k] += vx + w * o + this.dietro.z * h; x[k + 1] += vy - g; x[k + 2] += vz + w * Math.cos(this.t * 1.9 + i * 0.5) - this.dietro.x * h; } }
    for (let i = 0; i < C; i++) { this.metti(this.fissati[i], i); }
    const petto = this.capsule[1].pb;
    for (let giro = 0; giro < 5; giro++) { if (giro) this.raccogli(x, C, R, 1, true);
      for (const l of this.legami) { const a = l.a * 3, b = l.b * 3, dx = x[b] - x[a], dy = x[b + 1] - x[a + 1], dz = x[b + 2] - x[a + 2], D = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, wa = l.a < C ? 0 : 1, wb = l.b < C ? 0 : 1, s = wa + wb; if (!s || (l.k < 0 && D > l.l * APERTO)) continue; const k = (D - (l.k < 0 ? l.l * APERTO : l.l)) / D * Math.abs(l.k) / s; x[a] += dx * k * wa; x[a + 1] += dy * k * wa; x[a + 2] += dz * k * wa; x[b] -= dx * k * wb; x[b + 1] -= dy * k * wb; x[b + 2] -= dz * k * wb; }
      for (let j = 1; j < R; j++) for (let i = 0; i < C; i++) { const k = (j * C + i) * 3;
        // mai più lungo di quanto è cucito
        { const a = i * 3, dx = x[k] - x[a], dy = x[k + 1] - x[a + 1], dz = x[k + 2] - x[a + 2], D = Math.sqrt(dx * dx + dy * dy + dz * dz), m = this.lungo[j * C + i] * 1.02; if (D > m) { const s = m / D; x[k] = x[a] + dx * s; x[k + 1] = x[a + 1] + dy * s; x[k + 2] = x[a + 2] + dz * s; } }
        if (giro > 2) for (const c of this.capsule) { const m = c.pa.x + c.pb.x - 2 * x[k], h = c.pa.y + c.pb.y - 2 * x[k + 1], w = c.pa.z + c.pb.z - 2 * x[k + 2]; if (m * m + h * h + w * w > c.lontano) continue; p.set(x[k], x[k + 1], x[k + 2]); d.copy(c.pb).sub(c.pa); const u = THREE.MathUtils.clamp(q.copy(p).sub(c.pa).dot(d) / d.lengthSq(), 0, 1), r = c.ra + (c.rb - c.ra) * u; q.copy(c.pa).addScaledVector(d, u); n.copy(p).sub(q); const D = n.length(); if (D >= r) continue;
          // si esce sempre verso dietro: un panno sulla schiena non passa mai davanti attraverso il corpo
          n.divideScalar(D || 1).addScaledVector(this.dietro, 0.9).normalize(); const bb = n.dot(p.sub(q)), t = -bb + Math.sqrt(Math.max(0, bb * bb - D * D + r * r)); x[k] += n.x * t; x[k + 1] += n.y * t * 0.4; x[k + 2] += n.z * t; }
        if (giro > 0) { const v = this.indietro(x[k], x[k + 1], x[k + 2], 0.022, this.busto); if (v > 0) { x[k] += this.dietro.x * v * 0.4; x[k + 2] += this.dietro.z * v * 0.4; } } // un po' per giro: i fili si portano dietro i vicini
        if (giro === 4) { const a = k - C * 3, dx = x[k] - x[a], dy = x[k + 1] - x[a + 1], dz = x[k + 2] - x[a + 2], D = Math.sqrt(dx * dx + dy * dy + dz * dz), m = (this.lungo[j * C + i] - this.lungo[(j - 1) * C + i]) * 1.3; if (D > m) { const s = m / D; x[k] = x[a] + dx * s; x[k + 1] = x[a + 1] + dy * s; x[k + 2] = x[a + 2] + dz * s; } }
        { const s = (x[k] - petto.x) * this.dietro.x + (x[k + 2] - petto.z) * this.dietro.z, m = -0.13; if (s < m && x[k + 1] > petto.y - 0.9) { x[k] += this.dietro.x * (m - s) * 0.5; x[k + 2] += this.dietro.z * (m - s) * 0.5; } }
        if (x[k + 1] < this.suolo + 0.03) { x[k + 1] = this.suolo + 0.03; x0[k] += (x[k] - x0[k]) * 0.5; x0[k + 2] += (x[k + 2] - x0[k + 2]) * 0.5; } }
    }
  }
  /** La mantellina è una tenda: dove sotto c'è un braccio si allontana dal petto quanto basta a passargli sopra, e scende piano tutto attorno. Niente punti spinti ognuno per conto suo: si strapperebbe in schegge */
  private tenda() {
    const V = MANT, A = this.alza, S = this.sfere, n1 = G + 1; S.length = 0; const O = p.copy(this.centro.l[0]).applyMatrix4(this.centro.ossa[0].matrixWorld);
    for (const s of this.spalle) { q.setFromMatrixPosition(s.a.matrixWorld); d.setFromMatrixPosition(s.b.matrixWorld); for (let k = 0; k < 10; k++) { const u = k / 10, i = Math.min(4, Math.floor(u * 5)); n.copy(q).lerp(d, u).sub(O); S.push(n.x, n.y, n.z, n.lengthSq(), (this.grosso[i] + (this.grosso[i + 1] - this.grosso[i]) * (u * 5 - i) + 0.010) ** 2); } }
    for (let k = 0; k < A.length; k++) { const x = V[k * 3] - O.x, y = V[k * 3 + 1] - O.y, z = V[k * 3 + 2] - O.z, D = Math.sqrt(x * x + y * y + z * z) || 1e-6; let m = 0; for (let o = 0; o < S.length; o += 5) { const b = (x * S[o] + y * S[o + 1] + z * S[o + 2]) / D, h = S[o + 4] - S[o + 3] + b * b; if (b > 0 && h > 0) m = Math.max(m, b + Math.sqrt(h) - D); } A[k] = Math.min(SOLLEVA, m); }
    const lungi = (a: number, b: number) => Math.hypot(V[a * 3] - V[b * 3], V[a * 3 + 1] - V[b * 3 + 1], V[a * 3 + 2] - V[b * 3 + 2]) * TENDA, tira = (a: number, b: number) => { const v = A[b] - lungi(a, b); if (v > A[a]) A[a] = v; };
    for (let g = 0; g < 2; g++) { for (let k = 0; k < A.length; k++) { if (k % n1) tira(k, k - 1); if (k >= n1) tira(k, k - n1); } for (let k = A.length - 1; k >= 0; k--) { if (k % n1 < G) tira(k, k + 1); if (k + n1 < A.length) tira(k, k + n1); } }
    /* la cima della tenda è tonda, non a punta */ for (let g = 0; g < 4; g++) for (let k = 0; k < A.length; k++) { const i = k % n1, a = A[i ? k - 1 : k], b = A[i < G ? k + 1 : k], c = A[k >= n1 ? k - n1 : k], e = A[k + n1 < A.length ? k + n1 : k]; A[k] = A[k] * 0.4 + (a + b + c + e) * 0.15; }
    for (let k = 0; k < A.length; k++) { const m = A[k] * Math.min(1, Math.floor(k / n1) / 2); if (m <= 0) continue; const x = V[k * 3] - O.x, y = V[k * 3 + 1] - O.y, z = V[k * 3 + 2] - O.z, s = 1 + m / (Math.sqrt(x * x + y * y + z * z) || 1); V[k * 3] = O.x + x * s; V[k * 3 + 1] = O.y + y * s; V[k * 3 + 2] = O.z + z * s; }
  }
  /** L'attacco del telo non passa mai sopra la mantellina: ogni punto delle prime righe resta un centimetro più vicino al petto di lei */
  private sotto(T: Float32Array) {
    const V = MANT, n1 = G + 1, N = SOTTO, O = p.copy(this.centro.l[0]).applyMatrix4(this.centro.ossa[0].matrixWorld); let m = 0; for (let k = 0; k < n1 * (F + 1); k++) { const i = k % n1; if (i < 8 || i > G - 8) continue; const x = V[k * 3] - O.x, y = V[k * 3 + 1] - O.y, z = V[k * 3 + 2] - O.z, D = Math.sqrt(x * x + y * y + z * z) || 1e-6; N[m++] = x / D; N[m++] = y / D; N[m++] = z / D; N[m++] = k >= n1 * F ? -D : D; }
    /* appena esce dall'orlo si riallarga piano: niente spigolo */ for (let f = 0; f < CF; f++) { let prima = 1; for (let g = 0; g < 17; g++) { const o = (g * CF + f) * 3, x = T[o] - O.x, y = T[o + 1] - O.y, z = T[o + 2] - O.z, D = Math.sqrt(x * x + y * y + z * z) || 1e-6; let c = -1, r = 0; if (g < 10) for (let k = 0; k < m; k += 4) { const v = x * N[k] + y * N[k + 1] + z * N[k + 2]; if (v > c) { c = v; r = N[k + 3]; } } const s = prima = Math.min(1, r > 0 ? (r - 0.012) / D : 1, g ? prima + 0.05 : 1); if (s >= 1) continue; T[o] = O.x + x * s; T[o + 1] = O.y + y * s; T[o + 2] = O.z + z * s; } }
  }
  /** infittisce il foglio con curve morbide, aggiunge le pieghe e calcola le luci */
  private disegna(sopra: boolean) {
    const P = this.pos, x = this.x, e = this.inv.elements, a = (i: number, m: number) => (i < 0 ? 0 : i > m ? m : i), B = [0, 1, 2, 3].map(() => 0), S = RIGA, T = TELO;
    const cr = (t: number) => { const t2 = t * t, t3 = t2 * t; B[0] = -0.5 * t3 + t2 - 0.5 * t; B[1] = 1.5 * t3 - 2.5 * t2 + 1; B[2] = -1.5 * t3 + 2 * t2 + 0.5 * t; B[3] = 0.5 * t3 - 0.5 * t2; };
    for (let j = 0; j < R; j++) for (let f = 0; f < CF; f++) { const i = Math.min(C - 2, Math.floor(f / FINE)); cr(f / FINE - i); for (let c = 0; c < 3; c++) { let v = 0; for (let k = 0; k < 4; k++) v += B[k] * x[(j * C + a(i + k - 1, C - 1)) * 3 + c]; S[(j * CF + f) * 3 + c] = v; } }
    for (let g = 0; g < RF; g++) { const j = Math.min(R - 2, Math.floor(g / FINE)); cr(g / FINE - j); for (let f = 0; f < CF; f++) { let X = 0, Y = 0, Z = 0; for (let k = 0; k < 4; k++) { const o = (a(j + k - 1, R - 1) * CF + f) * 3; X += B[k] * S[o]; Y += B[k] * S[o + 1]; Z += B[k] * S[o + 2]; } const o = (g * CF + f) * 3; if (g > 1 && sopra) { const v = this.indietro(X, Y, Z, 0.018); if (v > 0) { X += this.dietro.x * v; Z += this.dietro.z * v; } } T[o] = X; T[o + 1] = Y; T[o + 2] = Z; } }
    for (let i = 0; i < (G + 1) * (F + 1); i++) { const l = this.seguono[i]; p.set(0, 0, 0); for (let k = 0; k < l.ossa.length; k++) p.addScaledVector(q.copy(l.l[k]).applyMatrix4(l.ossa[k].matrixWorld), l.w[k]); p.toArray(MANT, i * 3); } if (sopra) this.tenda();
    if (sopra) { this.raccogli(T, CF, RF, 2, false); this.sotto(T); }
    for (let o = 0; o < T.length; o += 3) { const X = T[o], Y = T[o + 1], Z = T[o + 2]; P[o] = e[0] * X + e[4] * Y + e[8] * Z + e[12]; P[o + 1] = e[1] * X + e[5] * Y + e[9] * Z + e[13]; P[o + 2] = e[2] * X + e[6] * Y + e[10] * Z + e[14]; }
    let o = CF * RF * 3; const nm = (G + 1) * (F + 1); for (let i = 0; i < nm; i++) { p.fromArray(MANT, i * 3).applyMatrix4(this.inv); P[o++] = p.x; P[o++] = p.y; P[o++] = p.z; }
    for (let i = nm; i < this.seguono.length; i++) { const l = this.seguono[i]; p.set(0, 0, 0); for (let k = 0; k < l.ossa.length; k++) p.addScaledVector(q.copy(l.l[k]).applyMatrix4(l.ossa[k].matrixWorld), l.w[k]); p.applyMatrix4(this.inv); P[o++] = p.x; P[o++] = p.y; P[o++] = p.z; }
    this.luci(0, CF, RF, false, -1); // le pieghe: canne che nascono sotto la mantellina e si aprono scendendo
    const N = this.nor; for (let g = 1; g < RF; g++) for (let f = 0; f < CF; f++) { const k = (g * CF + f) * 3, v = g / (RF - 1), u = f / (CF - 1), s = (0.021 * Math.min(1, v * 4) * (0.7 + 0.5 * v)) * piegaDi(u, v) * Math.min(1, Math.min(u, 1 - u) * 14); P[k] += N[k] * s; P[k + 1] += N[k + 1] * s; P[k + 2] += N[k + 2] * s; }
    this.luci(0, CF, RF, false, -1); this.luci(CF * RF, G + 1, F + 1, false, -1); this.luci(CF * RF + (G + 1) * (F + 1), G + 1, H + 1, true, 1, true); this.luci(CF * RF + (G + 1) * (F + H + 2), OG + 1, OL + 1, true, -1); const A = this.maglia.geometry.attributes; A.position.needsUpdate = A.normal.needsUpdate = true;
  }
  private luci(da: number, cc: number, rr: number, giro: boolean, segno: number, anello = false) {
    const P = this.pos, N = this.nor; for (let j = 0; j < rr; j++) for (let i = 0; i < cc; i++) {
      const l = i > 0 ? i - 1 : giro ? cc - 2 : 0, r = i < cc - 1 ? i + 1 : giro ? 1 : cc - 1, s = j > 0 ? j - 1 : anello ? rr - 2 : 0, g = j < rr - 1 ? j + 1 : anello ? 1 : rr - 1, a = (da + j * cc + l) * 3, b = (da + j * cc + r) * 3, c = (da + s * cc + i) * 3, e = (da + g * cc + i) * 3;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[e] - P[c], vy = P[e + 1] - P[c + 1], vz = P[e + 2] - P[c + 2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const L = segno / (Math.sqrt(x * x + y * y + z * z) || 1); x *= L; y *= L; z *= L; const k = (da + j * cc + i) * 3; N[k] = x; N[k + 1] = y; N[k + 2] = z; }
  }
  libera() { this.maglia.removeFromParent(); this.maglia.geometry.dispose(); }
}
const RIGA = new Float32Array(R * CF * 3), MANT = new Float32Array((G + 1) * (F + 1) * 3), TELO = new Float32Array(CF * RF * 3), STRETTA = new Float32Array(RF * 2), ESTREMI = new Float32Array(RF * 2), SOTTO = new Float32Array((G + 1) * (F + 1) * 4);
