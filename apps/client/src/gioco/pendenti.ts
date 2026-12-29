// Le cose che pendono da chi muore (29/12): mantelli, falde, stendardi, catene, code. Ognuna ha il suo peso, resta un attimo indietro, scivola giù dalla schiena e si posa per terra. Con loro la bocca che si apre, le palpebre che si chiudono e la luce nel petto del Re che si spegne.
import * as THREE from 'three';

const v = () => new THREE.Vector3(), q = () => new THREE.Quaternion(), a1 = v(), a2 = v(), a3 = v(), a4 = v(), k1 = q(), k2 = q(), k3 = q(), lim = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x), dolce = (x: number) => { const u = lim(x, 0, 1); return u * u * (3 - 2 * u); };
/** chi pende, e quanto segue il corpo: 1 è rigido come un'asta, 0 è uno straccio */
const COSE: [RegExp, number][] = [[/^(mantello[1-4]|velo\d_[sd])$/, 0.02], [/^manto\d\d$/, 0.1], [/^(stoffa[AP]\d|telo\d|sc[ab]\d)$/, 0.04], [/^falda[AP]_[sd]$/, 0.3], [/^(maglia|capo|rete|cat)\d$/, 0], [/^coda\d$/, 0.16], [/^(campana|lanterna)$/, 0.02], [/^(asta|palo)$/, 0.9]];
/** le palpebre di ogni bestia, chiuse: giro del lato sinistro; il destro è allo specchio */
const PALPEBRE: Record<string, [number, number, number, number]> = { lupo: [0.31, 0.26, -0.31, 0.86], volpe: [0.3, 0.29, -0.29, 0.86], cinghiale: [0.23, 0.34, -0.31, 0.86], orso: [0.39, 0.17, -0.28, 0.86], iena: [0.3, 0.22, -0.34, 0.86] };
interface Cosa { o: THREE.Object3D; padre?: Cosa; /** verso e lunghezza, visti dall'osso a riposo */ u: THREE.Vector3; lungo: number; riposo: THREE.Quaternion; segue: number; largo: number; punta: THREE.Vector3; prima: THREE.Vector3; base: THREE.Vector3 }
/** un pezzo di corpo da cui la stoffa scivola via */ export interface Tubo { a: THREE.Object3D; b: THREE.Object3D; r: number }

export class Pendenti {
  private cose: Cosa[] = []; private gira: { o: THREE.Object3D; da: THREE.Quaternion; a: THREE.Quaternion; t0: number; t1: number }[] = []; private mezzo: { o: THREE.Object3D; braccio: THREE.Object3D; da: THREE.Quaternion; rel: THREE.Quaternion }[] = []; private t = 0;
  constructor(nomi: Map<string, THREE.Object3D>, modello: string, private tubi: Tubo[], private suolo: (x: number, z: number) => number, private k: number) {
    const mie = new Map<THREE.Object3D, Cosa>(); for (const [n, o] of [...nomi].sort(([a], [b]) => (a < b ? -1 : 1))) { const c = COSE.find(([re]) => re.test(n)); if (!c || !o.parent) continue; const figlio = o.children.find((f) => f.name.replace(/\d.*$/, '') === n.replace(/\d.*$/, '') && f.position.lengthSq() > 1e-6), u = figlio ? figlio.position.clone() : /\d/.test(n) && mie.has(o.parent) ? mie.get(o.parent)!.u.clone() : new THREE.Vector3(0, n === 'asta' || n === 'palo' ? 1.1 : -0.2, 0); mie.set(o, { o, padre: mie.get(o.parent), u, lungo: 0, riposo: o.quaternion.clone(), segue: c[1], largo: 0, punta: v(), prima: v(), base: v() }); }
    for (const c of mie.values()) { o2(c.o, c.base); c.punta.copy(c.u).applyMatrix4(c.o.matrixWorld); c.prima.copy(c.punta); c.lungo = c.punta.distanceTo(c.base); c.largo = Math.min(...this.tubi.map((x) => this.fuori(x, c.punta, a1) + x.r)); if (c.lungo > 1e-4) this.cose.push(c); }
    const pal = PALPEBRE[modello], m = nomi.get('mandibola'), cu = nomi.get('cuore'); if (pal) for (const [l, s] of [['s', 1], ['d', -1]] as const) { const o = nomi.get('palpebra_' + l); if (o) this.gira.push({ o, da: o.quaternion.clone(), a: new THREE.Quaternion(pal[0], pal[1] * s, pal[2] * s, pal[3]).normalize(), t0: 0.12, t1: 0.6 }); }
    if (m) this.gira.push({ o: m, da: m.quaternion.clone(), a: new THREE.Quaternion(pal ? -0.1 : 0.12, 0, 0, 1).normalize(), t0: 0.05, t1: 0.4 }); if (cu) this.gira.push({ o: cu, da: cu.quaternion.clone(), a: new THREE.Quaternion(0, 1, 0, 0), t0: 0.5, t1: 2 });
    for (const [n, o] of nomi) if (/^(spallaccio|guscio|lama[AB])_[sd]$/.test(n)) { const b = nomi.get('omero_' + n.at(-1)); if (b && o.parent) this.mezzo.push({ o, braccio: b, da: o.quaternion.clone(), rel: relativo(o.parent, b, q()).invert() }); }
  }
  /** quanto un punto sta fuori da un tubo (meno di zero: è dentro), e verso dove uscire */
  private fuori(x: Tubo, p: THREE.Vector3, via: THREE.Vector3) { o2(x.a, a2); o2(x.b, a3).sub(a2); const u = lim(via.subVectors(p, a2).dot(a3) / (a3.lengthSq() || 1), 0, 1); via.copy(p).sub(a2).addScaledVector(a3, -u); const l = via.length(); via.multiplyScalar(1 / (l || 1)); return l - x.r; }
  passo(dt: number) {
    this.t += dt; for (const g of this.gira) g.o.quaternion.copy(g.da).slerp(g.a, dolce((this.t - g.t0) / (g.t1 - g.t0)));
    for (const m of this.mezzo) { relativo(m.o.parent!, m.braccio, k1).multiply(m.rel); m.o.quaternion.copy(k2.identity().slerp(k1, 0.5)).multiply(m.da); m.o.updateMatrixWorld(true); }
    const n = Math.max(1, Math.min(4, Math.round(dt * 120))), h = Math.min(dt, 0.05) / n; for (const c of this.cose) if (!c.padre) o2(c.o, c.base);
    for (let g = 0; g < n; g++) for (const c of this.cose) { const p = c.punta; if (c.padre) c.base.copy(c.padre.punta); a4.copy(p).sub(c.prima).multiplyScalar(Math.exp(-h * 2.2)); const m = 0.05 * this.k; if (a4.length() > m) a4.setLength(m); c.prima.copy(p); p.add(a4); p.y -= 9.8 * h * h;
      if (c.segue) { /* la punta torna dove la vorrebbe l'osso */ c.o.parent!.getWorldQuaternion(k1).multiply(c.riposo); a4.copy(c.u).applyQuaternion(k1).setLength(c.lungo).add(c.base); p.lerp(a4, 1 - Math.exp(-h * 60 * c.segue * c.segue * 3)); }
      for (let r = 0; r < 2; r++) { p.sub(c.base).setLength(c.lungo).add(c.base); for (const x of this.tubi) { const d = this.fuori({ ...x, r: Math.min(x.r, c.largo * 0.95) }, p, a1); if (d < 0) p.addScaledVector(a1, -d); } const y = this.suolo(p.x, p.z) + 0.018 * this.k; if (p.y < y) { p.y = y; const f = Math.exp(-h * 14); c.prima.x = p.x - (p.x - c.prima.x) * f; c.prima.z = p.z - (p.z - c.prima.z) * f; } } }
    for (const c of this.cose) { c.o.parent!.updateWorldMatrix(false, false); c.o.quaternion.copy(c.riposo); c.o.updateWorldMatrix(false, false); a1.copy(c.u).applyMatrix4(c.o.matrixWorld); o2(c.o, a2); a1.sub(a2).normalize(); a3.copy(c.punta).sub(a2).normalize(); c.o.getWorldQuaternion(k1).premultiply(k2.setFromUnitVectors(a1, a3)); c.o.quaternion.copy(c.o.parent!.getWorldQuaternion(k3).invert().multiply(k1)); c.o.updateWorldMatrix(false, true); }
  }
}
const o2 = (o: THREE.Object3D, a: THREE.Vector3) => a.setFromMatrixPosition(o.matrixWorld), relativo = (padre: THREE.Object3D, o: THREE.Object3D, a: THREE.Quaternion) => padre.getWorldQuaternion(a).invert().multiply(o.getWorldQuaternion(k3));
