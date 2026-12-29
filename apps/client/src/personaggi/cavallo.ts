// Il Destriero del Sole: un corpo solo per i tre stadi, bardatura a parte. Le mosse si calcolano qui: gli zoccoli toccano terra dove devono a qualunque velocità, così non scivolano mai.
// Chi cavalca si aggancia all'osso `sella` (figlio del tronco: segue galoppo e impennata). `passo` e `andatura` dicono al cavaliere a che punto è la falcata.
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { Azione } from '@vaelora/protocol';
import type { Corpo } from '../gioco/creatura.ts';
import { caricaModello } from '../grafica/carica.ts';

const DOVE = '/modelli/cavalli/', S = THREE.MathUtils.smoothstep, L = THREE.MathUtils.lerp, TAU = Math.PI * 2, dolce = (a: number, b: number, dt: number, t: number) => a + (b - a) * (1 - Math.exp(-dt / t));
/** Fin dove arriva ogni livello di dettaglio, in metri dalla camera. */
const LIVELLI = [11, 26];
/** Taglia per stadio: il puledro è più minuto. */
const TAGLIA = [0.92, 1, 1.03];
/** Le tre andature: falcata (m), quanto a lungo ogni piede resta a terra, quando tocca (dietro sx, dietro dx, davanti sx, davanti dx), quanto si alza. */
interface Andatura { falcata: number; terra: number; tocca: [number, number, number, number]; alza: [number, number] }
const PASSO: Andatura = { falcata: 1.72, terra: 0.62, tocca: [0, 0.5, 0.25, 0.75], alza: [0.1, 0.14] }, TROTTO: Andatura = { falcata: 2.95, terra: 0.37, tocca: [0, 0.5, 0.5, 1], alza: [0.2, 0.27] }, GALOPPO: Andatura = { falcata: 5.5, terra: 0.215, tocca: [0, 0.13, 0.44, 0.58], alza: [0.34, 0.36] };
type V2 = [number, number]; // [avanti, su]
/** ruota attorno all'asse di lato: positivo = il davanti scende */
const ruota = ([z, y]: V2, a: number): V2 => { const c = Math.cos(a), s = Math.sin(a); return [y * s + z * c, y * c - z * s]; }, angolo = ([z, y]: V2) => Math.atan2(z, y), lungo = (v: V2) => Math.hypot(v[0], v[1]);
/** Due segmenti U e W che, girati, arrivano in D. verso: da che parte si piega. Restituisce i due angoli rispetto alla posa di riposo. */
function piega(U: V2, W: V2, D: V2, verso: number): [number, number] {
  const u = lungo(U), w = lungo(W), d = THREE.MathUtils.clamp(lungo(D), Math.abs(u - w) + 0.01, (u + w) * 0.9995), g = verso * Math.acos(THREE.MathUtils.clamp((d * d - u * u - w * w) / (2 * u * w), -1, 1)), a = angolo(D) - Math.atan2(w * Math.sin(g), u + w * Math.cos(g)); return [a - angolo(U), a + g - angolo(W)];
}
interface Zampa { davanti: boolean; lato: 's' | 'd'; i: number; ossa: string[]; perno: V2[]; giu: boolean; riposo: V2 }

export class Cavallo implements Corpo {
  readonly radice = new THREE.Group(); readonly altezza: number; readonly lungo: number; /** Osso dove siede il cavaliere: fronte +Z, il punto è la superficie del seggio. */ readonly sella: THREE.Object3D;
  /** Punto della falcata, 0..1: 0 = tocca il posteriore sinistro. */ passo = 0; /** Quanto pesa ogni andatura (somma 1; tutte 0 da fermo). */ readonly andatura = { passo: 0, trotto: 0, galoppo: 0 };
  /** Ogni zoccolo che tocca terra: punto nel mondo e forza (0..1; 1 = galoppo, 2 = ricaduta dell'impennata). Per la polvere e i suoni. */ zoccolo?: (dove: THREE.Vector3, forza: number) => void;
  private corpo: THREE.Object3D; private o: Record<string, THREE.Bone> = {}; private base: Record<string, THREE.Vector3> = {}; private p: Record<string, THREE.Vector3> = {}; private maglie: THREE.SkinnedMesh[] = []; private livello = 0; private k: number; private zampe: Zampa[] = []; private uniti = { value: 0 };
  private v = 0; private meta = 0; private t = Math.random() * 50; private va = 0; private resto = 0; private scatto = 0; private una = { nome: '', t: 0, durata: 1 }; private prossima = 3 + Math.random() * 5; private codata = 0; private sguardo = 0; private punta = 0; private cambia = 2; private orecchie = [0, 0]; private peso = 0; private pesoA = 1; private colpo = 9; /** coda: quattro pendoli in fila, angolo e velocità in alzata e di lato */ private pendoli = [0, 1, 2, 3].map(() => ({ a: 0, va: 0, l: 0, vl: 0 })); private verso = NaN; private vPrima = 0;
  private static E = new THREE.Euler(0, 0, 0, 'YXZ'); private static W = new THREE.Vector3();
  constructor(modello: THREE.Object3D, bardatura: THREE.Object3D | null, stadio: number) {
    this.k = TAGLIA[stadio - 1] ?? 1; const c = (this.corpo = clone(modello)); c.scale.multiplyScalar(this.k); this.altezza = 2.3 * this.k; this.lungo = 1.35 * this.k; this.radice.name = 'cavallo'; this.radice.add(c);
    let dove: THREE.Object3D = c; c.traverse((n) => { if ((n as THREE.Bone).isBone) { this.o[n.name] = n as THREE.Bone; this.base[n.name] = n.position.clone(); } if ((n as THREE.SkinnedMesh).isSkinnedMesh) { this.maglie.push(n as THREE.SkinnedMesh); dove = n.parent ?? c; } });
    bardatura?.traverse((n) => { const s = n as THREE.SkinnedMesh; if (!s.isSkinnedMesh || s.skeleton.bones.some((b) => !this.o[b.name])) return; const m = new THREE.SkinnedMesh(s.geometry, s.material); m.name = 'sella'; m.userData = s.userData; m.bind(new THREE.Skeleton(s.skeleton.bones.map((b) => this.o[b.name]), s.skeleton.boneInverses), s.bindMatrix); this.maglie.push(m); dove.add(m); });
    for (const m of this.maglie) {
      const g = m.geometry, liv = (g.userData.livelli ?? m.userData.livelli) as [number, number][] | undefined; m.castShadow = m.receiveShadow = true; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.2, 0), 2.4); if (!liv) continue;
      const usa = (x: THREE.BufferGeometry, l: number) => x.setDrawRange(liv[Math.min(l, liv.length - 1)][0], liv[Math.min(l, liv.length - 1)][1]); m.onBeforeRender = (_r, _s, _c, x) => usa(x, this.livello); m.onBeforeShadow = (_r, _o, _c, _q, x) => usa(x, Math.max(1, this.livello));
    }
    for (const m of this.maglie) { const s = (m.geometry.userData.staffe ?? m.userData.staffe) as Record<'l' | 'r', { p: [number, number, number]; o: [string, number][] }> | undefined; if (s) for (const l of ['l', 'r'] as const) this.pedane[l] = s[l].o.map(([n, w]) => { const i = m.skeleton.bones.findIndex((b) => b.name === n); return { osso: m.skeleton.bones[i], w, dove: new THREE.Vector3(...s[l].p).applyMatrix4(m.skeleton.boneInverses[i]) }; }); }
    // posizioni a riposo di ogni osso, nello spazio del cavallo
    for (const [n, b] of Object.entries(this.o)) { const v = new THREE.Vector3(); for (let q: THREE.Object3D | null = b; q && this.base[q.name]; q = q.parent) v.add(this.base[q.name]); this.p[n] = v; }
    const p2 = (n: string): V2 => [this.p[n].z, this.p[n].y];
    for (const [i, davanti, lato] of [[0, false, 's'], [1, false, 'd'], [2, true, 's'], [3, true, 'd']] as const) { const ossa = (davanti ? ['spalla', 'braccio', 'avambraccio', 'canna', 'pastoia', 'unghia'] : ['coscia', 'gamba', 'stinco', 'piede', 'zoccolo']).map((n) => `${n}_${lato}`), perno = ossa.map(p2); this.zampe.push({ davanti, lato, i, ossa, perno, giu: true, riposo: perno[perno.length - 1] }); }
    this.sella = this.o.sella; this.posa(0);
  }
  /** dove appoggia la pianta del piede: il centro della pedana della staffa, nel mondo (art/sorgenti/animali/staffe.mjs). Falso se la sella non ha staffe */
  staffa(lato: 'l' | 'r', dove: THREE.Vector3): boolean { const o = this.pedane[lato]; if (!o) return false; dove.set(0, 0, 0); for (const q of o) dove.addScaledVector(Cavallo.W.copy(q.dove).applyMatrix4(q.osso.matrixWorld), q.w); return true; }
  private pedane: Partial<Record<'l' | 'r', { osso: THREE.Bone; w: number; dove: THREE.Vector3 }[]>> = {};
  /** velocità in metri al secondo: decide lei l'andatura */
  stato(a: Azione, v: number) { this.meta = a === 'fermo' ? 0 : Math.max(0, v); if (a === 'corre' && v < 2) this.meta = 9.5; }
  /** 'impennata' | 'frenata' | 'scuote' (testa) | 'raspa' | 'sale' | 'scende'; un nome che non conosce non fa niente */
  mossa(id: string, durata = 0) { const d = DURATE[id]; if (!d) return; this.una = { nome: id, t: 0, durata: durata || d }; }
  readonly sa = (id: string) => id in DURATE; colpito() { this.colpo = 0; }
  private gira(n: string, x: number, y = 0, z = 0) { const b = this.o[n]; if (b) b.quaternion.setFromEuler(Cavallo.E.set(x, y, z)); }
  aggiorna(dt: number, distanza: number) {
    dt = Math.min(dt, 0.1); this.livello = distanza < LIVELLI[0] ? 0 : distanza < LIVELLI[1] ? 1 : 2; this.resto += dt; if (this.resto < (distanza < 22 ? 0 : distanza < 40 ? 0.033 : 0.066) || distanza > 110) return; this.posa(this.resto); this.resto = 0;
  }
  private posa(dt: number) {
    const u = this.una; if (u.nome) { u.t += dt; if (u.t >= u.durata) { if (u.nome === 'impennata') this.tonfo(2); u.nome = ''; } } this.t += dt; const T = this.t; this.colpo += dt;
    // la velocità vera passa in fretta alla posa; se crolla da sola il cavallo frena sulle anche
    const acc = dt > 0 ? (this.meta - this.vPrima) / dt : 0; if (this.vPrima > 6.5 && this.meta < 1.2 && !u.nome) this.mossa('frenata'); this.vPrima = this.meta; void acc; this.v = dolce(this.v, this.meta, dt, 0.1); const v = this.v / this.k; this.va = dolce(this.va, this.meta > 0.12 ? 1 : 0, dt, 0.13);
    const q = S(v, 6.4, 8), tr = S(v, 2.7, 3.7) * (1 - q), pa = 1 - q - tr, A = this.andatura; A.passo = pa * this.va; A.trotto = tr * this.va; A.galoppo = q * this.va; const mix = (f: (a: Andatura) => number) => pa * f(PASSO) + tr * f(TROTTO) + q * f(GALOPPO);
    const falcata = mix((a) => a.falcata) * (pa * L(0.72, 1.04, S(v, 0.4, 2.2)) + tr * L(0.8, 1.08, S(v, 3, 6.5)) + q * (0.74 + 0.0265 * v)), terra = mix((a) => a.terra), prima = this.passo; if (v > 0.05) this.passo = (this.passo + (v * dt) / falcata) % 1; const f = this.passo, va = this.va, c1 = (x: number) => Math.cos(TAU * (f - x)), c2 = (x: number) => Math.cos(2 * TAU * (f - x));
    const g = (n: string) => (u.nome === n ? u.t / u.durata : -1), arco = (x: number, a: number, b: number) => (x < 0 ? 0 : S(x, 0, a) * (1 - S(x, b, 1)));
    const imp = g('impennata'), su = arco(imp, 0.3, 0.6), fr = arco(g('frenata'), 0.22, 0.6), sale = g('sale'), scende = g('scende'), monta = sale >= 0 ? Math.sin(Math.PI * Math.min(1, sale * 1.15)) : scende >= 0 ? -0.6 * Math.sin(Math.PI * scende) : 0, botta = this.colpo < 0.4 ? Math.sin((this.colpo / 0.4) * Math.PI) : 0;
    // da fermo: respira, sposta il peso da un'anca all'altra, si guarda attorno, ogni tanto scuote la testa o raspa
    const fermo = (1 - va) * (1 - su) * (1 - fr); if (!u.nome && fermo > 0.9) { if ((this.prossima -= dt) < 0) { this.mossa(Math.random() < 0.58 ? 'scuote' : 'raspa'); this.prossima = 6 + Math.random() * 7; } } else this.prossima = Math.max(this.prossima, 2.5);
    if ((this.cambia -= dt) < 0) { this.cambia = 1.6 + Math.random() * 3.4; this.punta = (Math.random() - 0.5) * 0.9; if (Math.random() < 0.45) this.pesoA = -this.pesoA; this.orecchie = [Math.random() * 0.9 - 0.3, Math.random() * 0.9 - 0.3]; if (Math.random() < 0.5) this.codata = 1; } this.sguardo = dolce(this.sguardo, this.punta * fermo, dt, 0.45); this.peso = dolce(this.peso, this.pesoA * fermo, dt, 0.5); this.codata = Math.max(0, this.codata - dt / 0.9);
    const sc = g('scuote'), scuoti = sc < 0 ? 0 : Math.sin(sc * TAU * 3.5) * Math.sin(Math.PI * sc), ra = g('raspa'), raspa = arco(ra, 0.15, 0.85), fiato = Math.sin(T * 1.9);
    // tronco: nel trotto rimbalza due volte per falcata, nel galoppo dondola una volta sola e la schiena si chiude quando i piedi si raccolgono
    const alto = va * (pa * 0.014 * c2(0.06) + tr * -0.042 * c2(0.185) + q * 0.075 * c1(0.86)) - 0.10 * fr - 0.035 * va * q - 0.030 * monta - 0.02 * botta, beccheggio = va * (pa * 0.014 * c2(0.2) + q * 0.115 * -c1(0.12) + tr * 0.012 * c2(0.1)) - 0.70 * su - 0.13 * fr + 0.02 * botta, rollio = va * (pa * 0.028 * c1(0.3) + tr * 0.016 * c1(0.2)) + 0.020 * this.peso + 0.03 * monta, schiena = va * q * -0.17 * c1(0.93) - 0.24 * fr - 0.10 * su, fianco = va * (pa * 0.05 * c1(0.05) + tr * 0.03 * c1(0));
    const corpo = this.o.corpo, P = this.p.corpo; // si impenna girando attorno alle anche
    const anca: V2 = [-0.5, 1.12], rel: V2 = [P.z - anca[0], P.y - anca[1]], gir = ruota(rel, beccheggio * su), cz = (gir[0] - rel[0]) * 1 - 0.16 * su, cy = gir[1] - rel[1] - 0.16 * su; corpo.position.set(0.012 * this.peso, P.y + alto + cy + fiato * 0.0015, P.z + cz - 0.06 * fr); this.gira('corpo', beccheggio, 0, rollio);
    this.gira('bacino', schiena, fianco, 0.025 * this.peso); this.gira('torace', -schiena * 0.42 + 0.004 * fiato, -fianco * 0.7);
    // collo e testa: compensano il tronco, si allungano al galoppo, si raccolgono nell'impennata
    const annuisce = va * (pa * 0.055 * c2(0.13) + tr * 0.018 * c2(0.1) + q * 0.13 * c1(0.58)), collo = 0.02 * fiato + annuisce + va * (0.05 * pa + 0.10 * tr + 0.36 * q) + 0.30 * raspa - 0.10 * scuoti * 0 - 0.24 * fr + 0.30 * su + (sc >= 0 ? 0.16 * Math.sin(Math.PI * sc) : 0) - 0.10 * botta, G = this.sguardo;
    this.gira('collo1', collo * 0.62, G * 0.30, 0); this.gira('collo2', collo * 0.30 + 0.10 * su, G * 0.35 + scuoti * 0.05, scuoti * 0.10); this.gira('collo3', collo * 0.05 + 0.12 * su + 0.08 * fr, G * 0.30 + scuoti * 0.08, scuoti * 0.22); this.gira('testa', -collo * 0.75 - va * 0.05 * tr - beccheggio * 0.35 + 0.16 * su + 0.22 * fr + (sc >= 0 ? 0.12 * Math.sin(Math.PI * sc) : 0), G * 0.25 + scuoti * 0.10, scuoti * 0.46 + G * 0.10); this.gira('mascella', 0.10 * su + 0.05 * Math.max(0, Math.sin(T * 0.7) - 0.9) * 8 + 0.10 * fr);
    const dietro = Math.max(0.75 * q * va, su * 0.9, fr * 0.8); this.gira('orecchio_s', -dietro * 0.7, L(this.orecchie[0], 0.1, dietro), 0.10 * scuoti); this.gira('orecchio_d', -dietro * 0.7, L(this.orecchie[1], -0.1, dietro), 0.10 * scuoti);
    // crini: li muove l'aria della corsa, con un'onda che arriva in ritardo verso la punta
    const vento = Math.min(1, v / 10.5), on = (r: number, k: number) => Math.sin(TAU * (f * (q > 0.5 ? 1 : 2) - r)) * va * k + Math.sin(T * 1.3 - r * 5) * 0.035; for (const [i, n] of ['crine1', 'crine2', 'crine3'].entries()) this.gira(n, 0.10 * vento + 0.34 * vento * vento + on(0.1 * i, 0.12 + 0.05 * q) - 0.4 * su - beccheggio * 0.5, scuoti * 0.3, scuoti * 0.55); this.gira('ciuffo', 0.10 * on(0.2, 1) - 0.5 * vento, 0, scuoti * 0.6);
    const col = Math.sin((1 - this.codata) * TAU * 1.0) * Math.sin(Math.PI * this.codata); this.coda(dt, [0.06 * va + 0.30 * vento + 0.45 * su, 0.10 * va + 0.44 * vento + 0.25 * su, 0.08 * va + 0.50 * vento + 0.1 * su, 0.04 * va + 0.42 * vento], (i) => on(0.13 * i + 0.2, 0.05 + 0.035 * i + 0.03 * i * q), beccheggio * 0.8 + schiena, (i) => col * (0.20 + 0.34 * i) + Math.sin(T * 0.9 - i * 0.7) * 0.05 * (1 + i * 0.5) + va * (0.05 + 0.035 * i) * Math.sin(TAU * (f - 0.1 - 0.16 * i)) + scuoti * 0.05 * (i + 1));
    // zampe
    for (const z of this.zampe) {
      const b = z.davanti, tocca = pa * PASSO.tocca[z.i] + tr * TROTTO.tocca[z.i] + q * GALOPPO.tocca[z.i], fase = (((f - tocca) % 1) + 1) % 1, corsa = terra * falcata, alza = mix((a) => a.alza[b ? 1 : 0]) * va, a_terra = fase < terra, R = z.riposo, centro = b ? 0.02 * tr + 0.10 * q : 0.05 * tr + 0.16 * q; let pz: number, py: number, unghia: number, past: number;
      if (a_terra) { const s = fase / terra; pz = corsa * (0.5 - s); py = 0; unghia = 0; const carico = Math.sin(Math.PI * Math.min(1, s * 1.05)); past = -carico * (0.10 * pa + 0.26 * tr + 0.42 * q); const via = S(s, 0.80, 1) * va; unghia = 0.55 * via; py = 0.055 * via; past += 0.32 * via; }
      else { const s = (fase - terra) / (1 - terra), e = s * s * (3 - 2 * s); pz = corsa * (L(-0.5, 0.5, e) + 0.06 * Math.sin(TAU * s) * -1); const arcoSu = Math.sin(Math.PI * Math.pow(s, b ? 0.72 : 0.80)); py = alza * arcoSu + 0.055 * (1 - S(s, 0, 0.25)); const ripiega = Math.sin(Math.PI * Math.pow(s, 0.62)); unghia = (b ? 1.35 : 0.95) * ripiega * (0.45 * pa + 0.8 * tr + q) + 0.55 * (1 - S(s, 0, 0.2)) - 0.22 * S(s, 0.72, 0.95) * (1 - S(s, 0.95, 1)) * (q + tr); past = 0.32 * (1 - S(s, 0, 0.3)) + 0.45 * ripiega * (tr + q); }
      pz = (pz + centro) * va; py *= va; unghia *= va; past *= va; if (!b) { const r = Math.max(0, z.lato === 's' ? this.peso : -this.peso); py += 0.030 * r; unghia += 0.42 * r; past += 0.10 * r; pz += 0.05 * r; pz += 0.24 * fr + 0.10 * su; } else { pz += 0.26 * fr; if (z.lato === 's' && raspa > 0) { const w = ra * TAU * 3; pz += raspa * (0.10 + 0.17 * Math.cos(w)); py += raspa * Math.max(0, 0.13 * Math.sin(w) + 0.05); unghia += raspa * (0.45 - 0.35 * Math.cos(w)); past += 0.2 * raspa; } }
      let H: V2 = [R[0] + pz, R[1] + py];
      if (b && su > 0) { const w = Math.sin(T * 9 + (z.lato === 's' ? 0 : 1.9)) * 0.5 + 0.5, petto = ruota([this.p.torace.z + 0.62 + 0.24 * w - P.z, 1.02 - 0.05 * w - P.y], beccheggio); H = [L(H[0], P.z + cz + petto[0], su), L(H[1], P.y + cy + petto[1] - 0.12, su)]; unghia = L(unghia, 1.1 + 0.4 * w, su); past = L(past, 0.6, su); }
      this.metti(z, H, unghia, past, corpo.position.z, corpo.position.y, beccheggio, b ? beccheggio - schiena * 0.42 : beccheggio + schiena, va * (q + 0.55 * tr + 0.25 * pa) * (b ? THREE.MathUtils.clamp(pz / 0.6, -1, 1) : 0) + (b ? 0.4 * su : 0));
      if (a_terra && !z.giu && va > 0.5 && su < 0.1 && prima !== f) this.batte(z, 0.15 * pa + 0.45 * tr + q); z.giu = a_terra;
    }
  }
  /** La coda cade dalla groppa e ogni pezzo segue in ritardo quello che lo regge: la corsa la porta indietro ad arco, non dritta; nelle curve va in fuori. Angoli assoluti rispetto a come pende a riposo. */
  private coda(dt: number, alza: number[], onda: (i: number) => number, tronco: number, lato: (i: number) => number) {
    const m = this.radice.matrixWorld.elements, dir = Math.atan2(m[8], m[10]), gira = dt > 0 && dt < 0.09 && !Number.isNaN(this.verso) ? THREE.MathUtils.clamp(Math.atan2(Math.sin(dir - this.verso), Math.cos(dir - this.verso)) / dt, -4, 4) : 0; this.verso = dir; const n = Math.max(1, Math.ceil(dt * 60)), h = dt / n;
    for (let i = 0; i < 4; i++) {
      const k = this.pendoli[i], w = RIGIDA[i], A = alza[i] + onda(i), Z = lato(i) - gira * (0.05 + 0.06 * i), su = i ? this.pendoli[i - 1] : null; if (!dt) { k.a = A; k.l = Z; k.va = k.vl = 0; }
      else for (let q = 0; q < n; q++) { const ma = su ? A * 0.75 + (su.a - alza[i - 1] + alza[i]) * 0.25 : A, ml = su ? Z * 0.75 + su.l * 0.25 : Z; k.va += ((ma - k.a) * w * w - k.va * w * 1.1) * h; k.a += k.va * h; k.vl += ((ml - k.l) * w * w - k.vl * w * 1.0) * h; k.l += k.vl * h; }
      this.gira(`coda${i + 1}`, k.a - (su ? su.a : tronco), 0, THREE.MathUtils.clamp(k.l - (su ? su.l : 0), -0.6, 0.6));
    }
  }
  /** dal posto dello zoccolo a tutti gli angoli della zampa */
  private metti(z: Zampa, H: V2, unghia: number, past: number, cz: number, cy: number, tronco: number, padre: number, avanti: number) {
    const q = z.perno, n = q.length, d = (a: V2, b: V2): V2 => [b[0] - a[0], b[1] - a[1]], sotto = this.p[z.davanti ? 'torace' : 'bacino'], pc = this.p.corpo, giro = past + unghia * 0.55, f = d(q[n - 1], q[n - 2]), fu = ruota(f, giro), nodo: V2 = [H[0] + fu[0], H[1] + fu[1]];
    const a0 = ruota([sotto.z - pc.z, sotto.y - pc.y], tronco), a1 = ruota([q[0][0] - sotto.z, q[0][1] - sotto.y], padre), su: V2 = [cz + a0[0] + a1[0], cy + a0[1] + a1[1]];
    if (z.davanti) {
      const sp = padre - 0.16 * avanti, br = padre - 0.42 * avanti, e1 = ruota(d(q[0], q[1]), sp), e2 = ruota(d(q[1], q[2]), br), E: V2 = [su[0] + e1[0] + e2[0], su[1] + e1[1] + e2[1]], [t1, t2] = piega(d(q[2], q[3]), d(q[3], q[4]), d(E, nodo), 1);
      this.gira(z.ossa[0], sp - padre); this.gira(z.ossa[1], br - sp); this.gira(z.ossa[2], t1 - br); this.gira(z.ossa[3], t2 - t1); this.gira(z.ossa[4], giro - t2); this.gira(z.ossa[5], unghia - giro);
    } else { // coscia e stinco restano paralleli, come nei cavalli veri: ginocchio e garretto si piegano insieme
      const A = d(q[0], q[1]), B = d(q[1], q[2]), C = d(q[2], q[3]), AC: V2 = [A[0] + C[0], A[1] + C[1]], [t1, t2] = piega(AC, B, d(su, nodo), 1); this.gira(z.ossa[0], t1 - padre); this.gira(z.ossa[1], t2 - t1); this.gira(z.ossa[2], t1 - t2); this.gira(z.ossa[3], giro - t1); this.gira(z.ossa[4], unghia - giro);
    }
  }
  private batte(z: Zampa, forza: number) { if (!this.zoccolo) return; this.zoccolo(this.radice.localToWorld(Cavallo.W.set((z.lato === 's' ? 0.15 : -0.15) * this.k, 0.02, (z.riposo[0] + (z.davanti ? 0.5 : 0.45) * this.andatura.galoppo) * this.k)), forza); }
  private tonfo(forza: number) { for (const z of this.zampe) if (z.davanti) this.batte(z, forza); }
  libera() { for (const m of this.maglie) m.skeleton.dispose(); }
}
/** prontezza di ogni pezzo della coda, dall'attacco alla punta */ const RIGIDA = [17, 13, 10.5, 9];
const DURATE: Record<string, number> = { impennata: 1.15, frenata: 0.62, scuote: 1.25, raspa: 2.1, sale: 0.6, scende: 0.6 };
/** Il cavallo dello stadio chiesto (1 puledro, 2 da viaggio, 3 da guerra: finché manca la sua bardatura usa quella da viaggio). Fronte +Z, zoccoli a y = 0. */
export async function creaCavallo(stadio = 1): Promise<Cavallo> {
  const s = Math.min(3, Math.max(1, Math.round(stadio))), [c, b] = await Promise.all([caricaModello(DOVE + 'cavallo.glb'), caricaModello(`${DOVE}sella_${Math.min(s, 2)}.glb`)]); return new Cavallo(c.scene, b.scene, s);
}
