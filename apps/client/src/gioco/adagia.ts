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
interface Osso { o: THREE.Object3D; a: THREE.Quaternion; /** chi non è mosso dal crollo parte da com'era */ da?: THREE.Quaternion; parte: readonly [RegExp, number, number, number] }

export class Adagia {
  private ossa: Osso[] = []; private bacino!: THREE.Object3D; private torace!: THREE.Object3D; private vuole = q(); private alto = 0; private dir = 0; private T: Tempi = { da: 0, giu: 1 }; private pende = q(); private yaw = 0;
  /** posa: quella scelta; altra e quanto: un po' di un'altra, perché due non siano mai uguali. mossi: le ossa che il crollo riscrive a ogni fotogramma */
  constructor(nomi: Map<string, THREE.Object3D>, posa: Adagiata, altra: Adagiata, quanto: number, tempi: Tempi, mossi: (o: THREE.Object3D) => boolean, private scala: number, private k: number, private suolo: (x: number, z: number) => number, /** verso fisso del corpo, se il crollo non ne ha uno suo */ private verso?: () => number, /** ossa da lasciare stare: il teschio che rotola via */ salvo?: RegExp) {
    this.T = tempi; this.bacino = nomi.get('bacino')!; this.torace = nomi.get('torace')!; this.alto = posa.alto + (altra.alto - posa.alto) * quanto; this.dir = posa.dir + Math.atan2(Math.sin(altra.dir - posa.dir), Math.cos(altra.dir - posa.dir)) * quanto;
    for (const [n, g] of Object.entries(posa.q)) { const o = nomi.get(n); if (!o || salvo?.test(n)) continue; const a = q().set(g[0]!, g[1]!, g[2]!, g[3]!), b = altra.q[n]; if (b) a.slerp(k1.set(b[0]!, b[1]!, b[2]!, b[3]!), quanto); a.normalize(); if (o === this.bacino) this.vuole.copy(a); else this.ossa.push({ o, a, da: mossi(o) ? undefined : o.quaternion.clone(), parte: PARTI.find((p) => p[0].test(n))! }); }
    const prof = (o: THREE.Object3D) => { let n = 0; for (let p: THREE.Object3D | null = o; p; p = p.parent) n++; return n; }; this.ossa.sort((x, y) => prof(x.o) - prof(y.o));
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
    const giu = this.T.giu, su = this.suolo(x, z) + e[13]! + this.alto * this.scala + 0.022 * k * colpetto(ora - giu, 0.2) + 0.14 * k * (this.T.assesta ?? 0) * (1 - dolce((ora - giu - 0.1) / 0.6)); k2.copy(this.pende).multiply(k3.setFromAxisAngle(SU, this.yaw - this.dir)).multiply(this.vuole); k1.slerp(k2, w); a1.y += (su - a1.y) * w;
    b.parent!.getWorldQuaternion(k3); b.quaternion.copy(k3.invert().multiply(k1)); b.position.copy(b.parent!.worldToLocal(a1)); b.updateMatrixWorld(true);
    for (const o of this.ossa) { const p = this.peso(ora, o.parte); if (o.da) o.o.quaternion.copy(o.da).slerp(o.a, p); else o.o.quaternion.slerp(o.a, p); } b.updateMatrixWorld(true);
  }
}

