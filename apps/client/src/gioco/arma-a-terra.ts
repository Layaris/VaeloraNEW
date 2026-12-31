// Le armi di chi cade (30/12, quattordicesimo giro). Tenute in pugno restavano ritte in aria (un arco anche a novanta gradi, per sempre) o finivano sotto l'erba con la mano.
// Adesso la mano si apre dopo due decimi: ogni arma cade col suo peso, si corica come starebbe davvero un oggetto con quella forma (testa del martello e fine del manico toccano terra tutte e due), accanto al corpo e mai sotto.
import * as THREE from 'three';

/** come sta coricata un'arma: vista dal suo osso */
export interface FormaArma { /** lungo l'arma, e che cosa guarda in su quando è coricata: due modi, su una faccia o sull'altra */ facce: { lungo: THREE.Vector3; su: THREE.Vector3; /** quanto sta alto l'osso, e dove toccano terra i due capi, lungo l'arma */ alto: number; da: number; a: number }[]; /** i punti più in fuori: bastano a non farla entrare nell'erba */ orlo: THREE.Vector3[]; /** da un capo all'altro */ capi: [number, number] }
/** le ossa e i pezzi rigidi che sono un'arma */ export const ARMI = /^(arma|arco|arma_[plm]|acc_(spada|ancora|arco))$/;
const v = () => new THREE.Vector3(), q = () => new THREE.Quaternion(), a1 = v(), a2 = v(), a3 = v(), a4 = v(), k1 = q(), k2 = q(), m1 = new THREE.Matrix4(), SU = new THREE.Vector3(0, 1, 0);
const lim = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x), dolce = (x: number) => { const u = lim(x, 0, 1); return u * u * (3 - 2 * u); };

/** Dai vertici veri: dov'è lunga, dov'è sottile, su che cosa si appoggia. undefined se è troppo corta per essere un'arma (il nodo di una rete) */
export function formaDi(punti: THREE.Vector3[]): FormaArma | undefined {
  if (punti.length < 8) return undefined; const c = punti.reduce((s, p) => s.add(p), v()).multiplyScalar(1 / punti.length); let a = punti[0]!, b = a;
  for (let g = 0; g < 4; g++) { let d = -1; for (const p of punti) { const l = p.distanceTo(a); if (l > d) { d = l; b = p; } } [a, b] = [b, a]; } if (a.distanceTo(b) < 0.25) return undefined;
  /* il manico: la direzione in cui i punti sono più sparsi */ const lungo = b.clone().sub(a).normalize(); for (let g = 0; g < 12; g++) { a1.set(0, 0, 0); for (const p of punti) { a2.copy(p).sub(c); a1.addScaledVector(a2, a2.dot(lungo)); } lungo.copy(a1).normalize(); }
  /* e la faccia: di traverso al manico, dove è più sottile */ const x = v().crossVectors(lungo, Math.abs(lungo.y) < 0.9 ? SU : a3.set(1, 0, 0)).normalize(), z = v().crossVectors(lungo, x); let su = x, meno = Infinity; for (let g = 0; g < 24; g++) { const r = (g / 24) * Math.PI, d = v().copy(x).multiplyScalar(Math.cos(r)).addScaledVector(z, Math.sin(r)); let min = Infinity, max = -Infinity; for (const p of punti) { const s = p.dot(d); min = Math.min(min, s); max = Math.max(max, s); } if (max - min < meno - 1e-4) { meno = max - min; su = d; } }
  const terzo = v().crossVectors(lungo, su), t = punti.map((p) => p.dot(lungo)), da = Math.min(...t), a_ = Math.max(...t), N = 14, m = c.dot(lungo), orlo = new Set<THREE.Vector3>(), facce: FormaArma['facce'] = [];
  for (let i = 0; i < N; i++) for (const d of [su, terzo]) for (const s of [1, -1]) { let p: THREE.Vector3 | undefined, max = -Infinity; punti.forEach((x, n) => { if (Math.min(N - 1, Math.floor(((t[n]! - da) / (a_ - da)) * N)) === i && x.dot(d) * s > max) { max = x.dot(d) * s; p = x; } }); if (p) orlo.add(p); }
  for (const s of [1, -1]) { /* in piedi su un lato del profilo: i due appoggi che stanno uno di qua e uno di là del peso */ const P = [...orlo].map((p) => [p.dot(lungo), p.dot(su) * s] as const); let meglio: [number, number, number, number] | undefined; for (const molle of /* un nodo in mezzo al manico affonda nell'erba: non ci sta in bilico */ [1e-6, 0.003, 0.006, 0.01, 0.02, 0.04]) if (!meglio) for (const p of P) for (const r of P) { if (p[0] > m || r[0] <= m || r[0] - p[0] < 0.4 * (a_ - da)) continue; const k = (r[1] - p[1]) / (r[0] - p[0]), h = p[1] - k * p[0]; if (P.every((o) => o[1] >= h + k * o[0] - molle)) meglio = [k, h, p[0], r[0]]; } if (!meglio) continue; const [k, h, p, r] = meglio, l = Math.hypot(1, k); facce.push({ lungo: lungo.clone().addScaledVector(su, k * s).normalize(), su: su.clone().multiplyScalar(s).addScaledVector(lungo, -k).normalize(), alto: -h / l, da: p * l, a: r * l }); }
  return facce.length ? { facce, orlo: [...orlo], capi: [da, a_] } : undefined;
}
/** le armi di una maglia già unita: per ogni osso che è un'arma, la sua forma */
export function formeDi(maglie: readonly THREE.BufferGeometry[], ossa: readonly string[], inversi: readonly THREE.Matrix4[]): Map<string, FormaArma> {
  const per = new Map<number, THREE.Vector3[]>(); for (const [i, n] of ossa.entries()) if (ARMI.test(n)) per.set(i, []); if (per.size) for (const g of maglie) { const P = g.attributes.position!, J = g.attributes.skinIndex!, W = g.attributes.skinWeight!; for (let i = 0; i < P.count; i++) { let k = 0; for (let j = 1; j < 4; j++) if (W.getComponent(i, j) > W.getComponent(i, k)) k = j; const s = J.getComponent(i, k); per.get(s)?.push(v().fromBufferAttribute(P, i).applyMatrix4(inversi[s]!)); } }
  const r = new Map<string, FormaArma>(); for (const [i, p] of per) { const f = formaDi(p); if (f) r.set(ossa[i]!, f); } return r;
}
/** un pezzo di corpo da cui stare lontani: due punti in piano e quanto è grosso */ export type Ingombro = readonly [number, number, number, number, number];

/** Un'arma che cade di mano */
export class ArmaLibera {
  private p = v(); private w = q(); private fine = q(); private x = 0; private z = 0; private alto = 0; private pos = v(); private rot = q(); /** dove si posa, in piano: per l'arma dell'altra mano */ ingombro: Ingombro = [0, 0, 0, 0, 0];
  /** ora: quando la mano si apre */
  constructor(private o: THREE.Object3D, private f: FormaArma, private ora: number, private suolo: (x: number, z: number) => number, corpo: readonly Ingombro[], yaw: number, private k: number, occhio?: { x: number; z: number }) {
    o.updateWorldMatrix(true, false); this.pos.copy(o.position); this.rot.copy(o.quaternion); o.getWorldPosition(this.p); o.getWorldQuaternion(this.w); const s = (this.scala = o.getWorldScale(a1).y); this.orlo = f.orlo.map((p) => p.clone().multiplyScalar(s));
    this.mira(corpo, yaw, occhio);
  }
  private prima?: { x: number; z: number; alto: number; fine: THREE.Quaternion; t: number };
  /** Dove si posa. Se la mano si è aperta quando ancora non si sapeva dove sarebbe finito il corpo, si rifà appena si sa e l'arma ci va piano (`ora`): se no gli restava addosso (31/12). yaw: verso del corpo a terra; occhio: da dove si guarda, perché vista di punta un'arma coricata pare ancora ritta */
  mira(corpo: readonly Ingombro[], yaw: number, occhio?: { x: number; z: number }, ora?: number) {
    const f = this.f, s = this.scala, k = this.k; if (ora !== undefined) this.prima = { x: this.x, z: this.z, alto: this.alto, fine: this.fine.clone(), t: ora };
    /* si corica sulla faccia che ha già più in basso */ const F = f.facce.reduce((a, b) => (a3.copy(b.su).applyQuaternion(this.w).y > a4.copy(a.su).applyQuaternion(this.w).y ? b : a)); a1.copy(F.lungo).applyQuaternion(this.w); const dir = Math.atan2(a1.x, a1.z), piano = Math.hypot(a1.x, a1.z);
    /* e nel posto più vicino dove non c'è il corpo, un po' di traverso: dritta accanto alle gambe pareva una terza gamba, ad angolo retto un palo */ const c0 = f.capi[0] * s, c1 = f.capi[1] * s, terzo = v().crossVectors(F.lungo, F.su); /* quanto è larga in ogni tratto: la testa di una mazza occupa più posto del manico (31/12) */ const larga = [0, 1, 2, 3, 4, 5, 6, 7].map((n) => { const l = f.capi[0] + ((f.capi[1] - f.capi[0]) * n) / 7; return Math.max(0, ...f.orlo.filter((p) => Math.abs(p.dot(F.lungo) - l) <= (f.capi[1] - f.capi[0]) / 12).map((p) => Math.abs(p.dot(terzo)))) * s; }); const mira = occhio ? Math.atan2(occhio.x - this.p.x, occhio.z - this.p.z) : undefined; let meglio = Infinity, h = dir; for (const r of [0.06, 0.25, 0.45, 0.7, 0.95]) for (let i = 0; i < 12; i++) for (let j = 0; j < 16; j++) {
      const g = (i / 12) * Math.PI * 2, y = dir + (j / 16) * Math.PI * 2, X = this.p.x + Math.sin(g) * r * k, Z = this.p.z + Math.cos(g) * r * k, sx = Math.sin(y), cx = Math.cos(y), giro = Math.abs(Math.atan2(Math.sin(y - dir), Math.cos(y - dir))), storta = Math.abs(((((y - yaw) / Math.PI) % 1) + 1.5) % 1 - 0.5) * 180; let voto = r * 0.8 + giro * 0.3 * lim(piano * 1.5, 0.15, 1) + Math.abs(storta - 45) * 0.006 + (mira === undefined ? 0 : Math.max(0, Math.abs(Math.cos(y - mira)) - 0.5) * 1.6); if (voto >= meglio) continue;
      let vicino = Infinity; for (const [ax, az, bx, bz, R] of corpo) for (let n = 0; n <= 7; n++) { const l = c0 + ((c1 - c0) * n) / 7, px = X + sx * l, pz = Z + cx * l, dx = bx - ax, dz = bz - az, u = lim(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); vicino = Math.min(vicino, Math.hypot(px - ax - dx * u, pz - az - dz * u) - R - larga[n]!); } voto += Math.max(0, 0.24 * k - vicino) * 10; if (voto < meglio) { meglio = voto; this.x = X; this.z = Z; h = y; } }
    /* sul pendio i due capi toccano tutti e due */ const sx = Math.sin(h), cx = Math.cos(h), da = F.da * s, a = F.a * s, y0 = this.suolo(this.x + sx * da, this.z + cx * da), y1 = this.suolo(this.x + sx * a, this.z + cx * a), pende = (y1 - y0) / (a - da), l = Math.hypot(1, pende); a1.set(sx / l, pende / l, cx / l); a2.set((-sx * pende) / l, 1 / l, (-cx * pende) / l); this.alto = y0 - pende * da + F.alto * s - 0.006;
    m1.makeBasis(a1, a2, a3.crossVectors(a1, a2)); this.fine.setFromRotationMatrix(m1).multiply(k1.setFromRotationMatrix(m1.makeBasis(F.lungo, F.su, a3.crossVectors(F.lungo, F.su))).invert()); this.ingombro = [this.x + sx * c0, this.z + cx * c0, this.x + sx * c1, this.z + cx * c1, 0.05 * k];
  }
  private scala: number; private orlo: THREE.Vector3[]; private giu = false; /** quanto era già dentro la terra quando la mano si è aperta: ne esce piano */ private dentro = 0;
  passa(ora: number) {
    const o = this.o, t = ora - this.ora, u = dolce(t / 0.36), r = 1 - (1 - lim(t / 0.42, 0, 1)) ** 2; const P = this.prima, m = P ? dolce((ora - P.t) / 0.22) : 1, X = P ? P.x + (this.x - P.x) * m : this.x, Z = P ? P.z + (this.z - P.z) * m : this.z; k2.copy(this.fine); if (P && m < 1) k2.copy(P.fine).slerp(this.fine, m); k1.copy(this.w).slerp(k2, u); a1.set(this.p.x + (X - this.p.x) * r, 0, this.p.z + (Z - this.p.z) * r);
    let min = -Infinity; if (u < 1 || m < 1) for (const p of this.orlo) { a2.copy(p).applyQuaternion(k1); min = Math.max(min, this.suolo(a1.x + a2.x, a1.z + a2.z) - a2.y); } else min = this.alto; if (t <= 0) this.dentro = Math.max(0, min - this.p.y); min -= this.dentro * (1 - dolce(t / 0.12)); const cade = this.p.y - (0.25 + 1.2 * Math.max(0, this.p.y - this.suolo(this.p.x, this.p.z) - 0.7)) * t * this.k - 4.9 * t * t; if (cade <= min) this.giu = true; a1.y = this.giu ? min : cade; /* il peso della testa dà un colpetto solo */
    o.parent!.updateWorldMatrix(true, false); o.position.copy(o.parent!.worldToLocal(a1)); o.parent!.getWorldQuaternion(a4q); o.quaternion.copy(a4q.invert().multiply(k1)); o.updateMatrixWorld(true);
  }
  /** torna in pugno */ torna() { this.o.position.copy(this.pos); this.o.quaternion.copy(this.rot); }
}
const a4q = q();
