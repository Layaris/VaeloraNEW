// L'ultima posa di chi muore (30/12, decimo giro). Il crollo dà la spinta e il peso dei primi decimi, ma dove finivano zampe e testa lo decideva il caso, e un corpo su tre restava rigido come un tavolo.
// Adesso le pose finali sono scolpite una per una e guardate in creta da tutti i lati (art/sorgenti/mostri/pose_a_terra.py): il corpo cade come prima e, mentre arriva a terra, ci si adagia: prima il tronco, poi le zampe, la testa per ultima.
import * as THREE from 'three';

/** alto: quanto sta sollevato il bacino (metri del modello); dir: da che parte guarda il petto visto dal bacino; q: com'è girato ogni osso rispetto a chi lo porta. Il bacino è l'unico girato rispetto al mondo */
export interface Adagiata { alto: number; dir: number; q: Record<string, readonly number[]> }
/** quando il tronco comincia ad adagiarsi e quando è giù: secondi dalla morte */
export interface Tempi { da: number; giu: number; /** quanta parte della posa resta da fare quando il corpo è già giù: zampe, testa e petto cedono piano ancora per sette decimi (0 = niente) */ assesta?: number }
const v = () => new THREE.Vector3(), q = () => new THREE.Quaternion(), a1 = v(), a2 = v(), a3 = v(), k1 = q(), k2 = q(), k3 = q(), SU = new THREE.Vector3(0, 1, 0);
const lim = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x), dolce = (x: number) => { const u = lim(x, 0, 1); return u * u * (3 - 2 * u); };
/** un colpetto e un sussulto: 0..1 */ const colpetto = (t: number, dura: number) => (t <= 0 ? 0 : t < dura ? Math.sin((Math.PI * t) / dura) ** 1.2 : t < dura * 1.7 ? 0.22 * Math.sin((Math.PI * (t - dura)) / (dura * 0.7)) : 0);
/** ritardo di ogni parte rispetto al tronco, in secondi: quanto dopo comincia e quanto dopo arriva; scuote: di quanto rimbalza (parte del giro) */
const PARTI: readonly (readonly [RegExp, number, number, number])[] = [[/^testa|^mandibola/, 0.12, 0.24, 0.05], [/^collo/, 0.08, 0.18, 0.05], [/^coda/, 0.1, 0.34, 0.08], [/^(mano|dita|piede|punta)/, 0.1, 0.26, 0.07], [/^(tibia|avambraccio)/, 0.08, 0.2, 0.05], [/^(femore|omero|scapola)/, 0.04, 0.14, 0.04], [/./, 0, 0, 0]];
/** porta `da` verso `a` di una parte, sempre dallo stesso lato: con la posa quasi dalla parte opposta la strada più corta cambiava lato da un fotogramma all'altro, e petto e testa si ribaltavano in un lampo (30/12) */
const v1 = v(), g1 = q(), g2 = q(), verso = (da: THREE.Quaternion, a: THREE.Quaternion, u: number, prima?: THREE.Quaternion) => {
  g1.copy(da).invert().premultiply(a); if (prima && u > 0.12 ? g1.dot(prima) < 0 : g1.w < 0) g1.set(-g1.x, -g1.y, -g1.z, -g1.w); const m = Math.hypot(g1.x, g1.y, g1.z); if (m > 1e-6) da.premultiply(g2.setFromAxisAngle(v1.set(g1.x / m, g1.y / m, g1.z / m), 2 * Math.atan2(m, g1.w) * u)); return (prima ?? q()).copy(g1);
};
/** Un osso lungo va dov'è nella posa girando in piano: verso, altezza e giro su se stesso ognuno per conto suo. Per la strada più corta una gamba passava dritta per aria. Restituisce di quanto gira in piano */
const d1 = v(), d2 = v(), d3 = v(), g3 = q(), posa = (da: THREE.Quaternion, a: THREE.Quaternion, asse: THREE.Vector3, u: number, prima?: number, chi?: { gira?: number }) => {
  d1.copy(asse).applyQuaternion(da); d2.copy(asse).applyQuaternion(a); const G = Math.PI * 2, h1 = Math.asin(lim(d1.y, -1, 1)), h2 = Math.asin(lim(d2.y, -1, 1)), va = Math.atan2(d1.x, d1.z), era = chi?.gira, /* un avambraccio a piombo non ha un verso in piano: tiene quello di prima e lo cambia piano, se no la mano saltava dall'altra parte (30/12, quattordicesimo giro) */ z1 = era === undefined || u <= 0.12 ? va : era + lim(Math.atan2(Math.sin(va - era), Math.cos(va - era)) * lim((Math.cos(h1) - 0.1) / 0.35, 0, 1), -0.2, 0.2); if (chi) chi.gira = z1; let giro = Math.atan2(d2.x, d2.z) - z1; giro -= G * Math.round((giro - (prima !== undefined && u > 0.12 ? prima : 0)) / G);
  const h = h1 + (h2 - h1) * u, z = z1 + giro * u; d3.set(Math.sin(z) * Math.cos(h), Math.sin(h), Math.cos(z) * Math.cos(h)); da.premultiply(g1.setFromUnitVectors(d1, d3)); g3.copy(a).premultiply(g2.setFromUnitVectors(d2, d3)); da.slerp(g3, u); return giro;
};
interface Osso { /** da che lato va verso la posa */ strada?: THREE.Quaternion; /** com'è girato nel mondo secondo il crollo */ ora?: THREE.Quaternion; /** braccia e gambe: da che parte è lungo, e di quanto gira in orizzontale */ asse?: THREE.Vector3; giro?: number; gira?: number; o: THREE.Object3D; a: THREE.Quaternion; /** chi non è mosso dal crollo parte da com'era */ da?: THREE.Quaternion; parte: readonly [RegExp, number, number, number] }

export class Adagia {
  private ossa: Osso[] = []; private bacino!: THREE.Object3D; private torace!: THREE.Object3D; private vuole = q(); private alto = 0; private dir = 0; private T: Tempi = { da: 0, giu: 1 }; private pende = q(); private yaw = 0; private verso1?: THREE.Quaternion;
  /** posa: quella scelta; altra e quanto: un po' di un'altra, perché due non siano mai uguali. mossi: le ossa che il crollo riscrive a ogni fotogramma */
  constructor(nomi: Map<string, THREE.Object3D>, posa: Adagiata, altra: Adagiata, quanto: number, tempi: Tempi, mossi: (o: THREE.Object3D) => boolean, private scala: number, private k: number, private suolo: (x: number, z: number) => number, /** verso fisso del corpo, se il crollo non ne ha uno suo */ private verso?: () => number, /** ossa da lasciare stare: il teschio che rotola via */ salvo?: RegExp) {
    this.T = tempi; this.bacino = nomi.get('bacino')!; this.torace = nomi.get('torace')!; this.alto = posa.alto + (altra.alto - posa.alto) * quanto; this.dir = posa.dir + Math.atan2(Math.sin(altra.dir - posa.dir), Math.cos(altra.dir - posa.dir)) * quanto;
    for (const [n, g] of Object.entries(posa.q)) { const o = nomi.get(n); if (!o || salvo?.test(n)) continue; const a = q().set(g[0]!, g[1]!, g[2]!, g[3]!), b = altra.q[n]; if (b) a.slerp(k1.set(b[0]!, b[1]!, b[2]!, b[3]!), quanto); a.normalize(); if (o === this.bacino) this.vuole.copy(a); else this.ossa.push({ o, a, da: mossi(o) ? undefined : o.quaternion.clone(), parte: PARTI.find((p) => p[0].test(n))! }); }
    const prof = (o: THREE.Object3D) => { let n = 0; for (let p: THREE.Object3D | null = o; p; p = p.parent) n++; return n; }; this.ossa.sort((x, y) => prof(x.o) - prof(y.o)); this.persona = !!verso; if (verso) for (const o of this.ossa) if (/^(omero|avambraccio|mano|femore|tibia|piede)_/.test(o.o.name)) { const f = o.o.children.find((c) => /^(avambraccio|mano|dita|tibia|piede|punta)/.test(c.name)); o.asse = f && f.position.length() > 1e-4 ? f.position.clone().normalize() : v().set(0, 1, 0); } for (const o of this.ossa) this.finali.set(o.o, o.a);
  }
  /** 0..1: quanto è già nella posa finale una parte */
  private peso(t: number, p: readonly [RegExp, number, number, number]) { const { da, giu } = this.T, u = lim((t - da - p[1]) / (giu + p[2] - da - p[1]), 0, 1); const resta = p[1] ? (this.T.assesta ?? 0) * (1 - dolce((t - giu - p[2] + 0.08) / (0.78 - p[2]))) : 0; return (0.55 * dolce(u) + 0.45 * u * u) * (1 - p[3] * colpetto(t - giu - p[2], 0.22)) * (1 - resta); }
  /** quando il tronco è giù */ get arriva() { return this.T.giu; }
  /** quando è tutto finito */ get fine() { return this.T.giu + 0.8; } get tronco() { return this.w; } private w = 0;
  /** ora: secondi dalla morte. mondo: dove sta la radice */
  applica(ora: number, radice: THREE.Matrix4) {
    const w = (this.w = this.peso(ora, PARTI.at(-1)!)); if (w <= 0) return; const e = radice.elements, b = this.bacino, k = this.k;
    b.updateWorldMatrix(true, false); a1.setFromMatrixPosition(b.matrixWorld); b.getWorldQuaternion(k1); a2.setFromMatrixPosition(this.torace.matrixWorld).sub(a1);
    /* il verso è quello che ha preso cadendo */ this.yaw = this.verso ? this.verso() : Math.atan2(a2.x, a2.z);
    /* su un pendio il corpo segue il terreno */ const x = a1.x - e[12]!, z = a1.z - e[14]!, m = 0.42 * k, s = (i: number, j: number) => this.suolo(x + i * m, z + j * m); a3.set(-(s(1, 0) - s(-1, 0)) / (2 * m), 1, -(s(0, 1) - s(0, -1)) / (2 * m)).normalize(); this.pende.setFromUnitVectors(SU, a3);
    const giu = this.T.giu, su = this.suolo(x, z) + e[13]! + this.alto * this.scala + 0.022 * k * colpetto(ora - giu, 0.2) + 0.14 * k * (this.T.assesta ?? 0) * (1 - dolce((ora - giu - 0.1) / 0.6)); k2.copy(this.pende).multiply(k3.setFromAxisAngle(SU, this.yaw - this.dir)).multiply(this.vuole); if (this.persona) { this.meta.set(b, (this.meta.get(b) ?? q()).copy(k2)); for (const o of this.ossa) if (!o.da) o.o.getWorldQuaternion((o.ora ??= q())); } this.verso1 = verso(k1, k2, w, this.verso1); a1.y += (su - a1.y) * w;
    b.parent!.getWorldQuaternion(k3); b.quaternion.copy(k3.invert().multiply(k1)); b.position.copy(b.parent!.worldToLocal(a1)); b.updateMatrixWorld(true);
    if (this.persona) { this.insieme(ora); return; }
    for (const o of this.ossa) { const p = this.peso(ora, o.parte); if (o.da) o.o.quaternion.copy(o.da).slerp(o.a, p); else o.strada = verso(o.o.quaternion, o.a, p, o.strada); } b.updateMatrixWorld(true);
  }
  /** Persone: ogni osso va da dov'è nel mondo a dove sarà nel mondo. Girato rispetto al bacino, che intanto si rovescia, una gamba passava dritta per aria (30/12) */
  private meta = new Map<THREE.Object3D, THREE.Quaternion>(); private insieme(ora: number) {
    const meta = (o: THREE.Object3D): THREE.Quaternion => { let m = this.meta.get(o); if (!m) { m = q(); this.meta.set(o, m); } return m; }, fine = (o: THREE.Object3D): THREE.Quaternion => (o === this.bacino ? meta(o) : meta(o).copy(o.parent ? fine(o.parent) : k3.identity()).multiply(this.finali.get(o) ?? o.quaternion));
    for (const o of this.ossa) { const p = this.peso(ora, o.parte), m = fine(o.o); if (!o.ora) { o.o.quaternion.copy(o.da!).slerp(o.a, p); o.o.updateMatrixWorld(true); continue; } if (o.asse) o.giro = posa(o.ora, m, o.asse, p, o.giro, o); else o.strada = verso(o.ora, m, p, o.strada); o.o.parent!.getWorldQuaternion(k3); o.o.quaternion.copy(k3.invert().multiply(o.ora)); o.o.updateMatrixWorld(true); }
  }
  /** dove finisce ogni osso, in piano, visto dal bacino */
  steso(scala: number) {
    const r = new Map<string, THREE.Vector3>(), giu = (o: THREE.Object3D, w: THREE.Quaternion, p: THREE.Vector3) => { r.set(o.name, p); for (const c of o.children) giu(c, w.clone().multiply(this.finali.get(c) ?? c.quaternion), c.position.clone().multiplyScalar(scala).applyQuaternion(w).add(p)); };
    giu(this.bacino, q().setFromAxisAngle(SU, (this.verso ? this.verso() : this.yaw) - this.dir).multiply(this.vuole), v()); return r;
  }
  private persona = false; private finali = new Map<THREE.Object3D, THREE.Quaternion>();
}

