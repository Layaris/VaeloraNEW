// Quello che un corpo fa anche quando non fa niente: respira, sposta il peso da un piede all'altro, riprende fiato dopo la lotta, tiene gli occhi su chi affronta.
// Tutto si somma alla mossa disegnata, dopo di lei: i piedi restano dove sono (li tiene `appoggia` in index.ts), le armi seguono le mani. Solo da vicino.
import * as THREE from 'three';
import { giro, Morbido } from '../gioco/continuo.ts';

const G = Math.PI / 180, SU = new THREE.Vector3(0, 1, 0);
const v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Quaternion(), r = new THREE.Quaternion();
/** respiri al secondo da calmi e senza fiato; gradi di cui si apre il petto; secondi per riprendere fiato */ const RITMO = [0.27, 0.78], PETTO = [1.5, 5.2], FIATO = 9;
/** fin dove gira la testa rispetto al petto, radianti: di lato, in alto, in basso */ const LATO = 1.15, ALTO = 0.5, BASSO = 0.55;

export class Vita {
  /** 0 riposato, 1 senza fiato */ affanno = 0; /** con un ferro grosso accanto alla spalla il peso va solo verso quel lato: di qua la lama verrebbe davanti al viso (spadone.test.ts) */ pesante = false; private fase = 0; private t = 0; private suo: number; private quanto = new Morbido(9); private stanca = 0;
  private giro = new Morbido(13); private alzo = new Morbido(13); private tiene = new Morbido(7);
  constructor(private ossa: Map<string, THREE.Bone>, /** ognuno ha il suo ritmo, così due vicini non respirano insieme */ numero: number) { this.suo = 0.88 + 0.24 * ((numero * 0.618) % 1); }
  /** un colpo dato, uno preso, una schivata: costa fiato. Chi corre lo spende piano (vedi respira) */
  sforzo(k: number) { this.stanca = Math.min(1.15, this.stanca + k); }
  private gira(n: string, x: number, y: number, z: number) { const o = this.ossa.get(n); if (o) o.quaternion.multiply(q.setFromEuler(e.set(x * G, y * G, z * G))); }

  /** Dopo la posa: petto, spalle e bacino. libero: 1 quando il corpo non sta facendo una mossa; guardia: 1 in guardia; corre: metri al secondo. Torna di quanto si è mosso il bacino, nel verso del corpo (x a sinistra, y in alto, z avanti) */
  respira(dt: number, libero: number, guardia: number, corre: number, fuori: THREE.Vector3): THREE.Vector3 {
    this.stanca = Math.max(0, this.stanca - dt / FIATO); if (corre > 4) this.stanca = Math.max(this.stanca, Math.min(0.45, this.stanca + dt * 0.16)); this.affanno += (Math.min(1, this.stanca) - this.affanno) * (1 - Math.exp(-2.2 * dt)); const a = this.affanno;
    this.t += dt * this.suo; this.fase = (this.fase + dt * this.suo * (RITMO[0] + (RITMO[1] - RITMO[0]) * a)) % 1; const k = this.quanto.passo(libero, dt); if (k < 0.004) return fuori.set(0, 0, 0);
    // si inspira più svelti di quanto si espira, e fra un respiro e l'altro c'è una sosta che sparisce quando manca il fiato
    const u = this.fase, su = 0.38 + 0.06 * a, giu = 0.80 + 0.20 * a, s = THREE.MathUtils.smootherstep, aria = u < su ? s(u, 0, su) : 1 - s(u, su, giu), fermo = 1 - THREE.MathUtils.smoothstep(corre, 0.2, 1.5), m = (PETTO[0] + (PETTO[1] - PETTO[0]) * a) * k * (0.45 + 0.55 * fermo), x = aria - 0.4, t = this.t;
    this.gira('spine_02', -0.45 * m * x + 2.2 * a * k * fermo, 0, 0); this.gira('spine_03', -0.7 * m * x, 0, 0); this.gira('neck_01', 0.75 * m * x - 1.2 * a * k * fermo, 0, 0); this.gira('head', 0.25 * m * x, 0, 0);
    this.spalle(0.85 * m * x); this.scosta(this.falde * k * fermo * (1 - guardia));
    // il peso passa piano da un piede all'altro; in guardia le ginocchia molleggiano, pronte a scattare
    const g = k * fermo, onda = (f: number, z: number) => Math.sin(t * f + z) * 0.65 + Math.sin(t * f * 0.43 + z * 2.3) * 0.35, l = this.pesante ? onda(0.93, 0) * 0.35 - 0.38 : onda(0.93, 0), av = onda(0.71, 2), largo = 0.014 + 0.021 * guardia;
    this.gira('spine_01', -0.7 * av * g * guardia, (this.pesante ? 1.4 : 4.6) * onda(0.57, 4) * g * guardia, -1.9 * l * g * (0.5 + 0.5 * guardia)); this.gira('spine_03', 0, -2.2 * onda(0.57, 4) * g * guardia, 1.0 * l * g * guardia);
    if (this.pesante && guardia > 0) { /* con il ferro accanto alla spalla la testa se ne scosta un poco */ this.gira('neck_01', 0, 0, -6 * guardia * k); this.gira('head', 0, 0, 3 * guardia * k); }
    if (guardia > 0) { /* le braccia non sono di legno: molleggiano un attimo dopo il corpo */ const z = Math.sin(t * 2.9 - 0.9 + 0.6 * Math.sin(t * 0.8 - 0.3)); this.lancia('upperarm_l', (2.6 * z + 2.2 * onda(0.8, 1)) * g * guardia); this.lancia('lowerarm_l', (2.4 * z - 1.8 * onda(0.66, 5)) * g * guardia); if (!this.pesante) this.lancia('upperarm_r', (1.5 * z - 1.6 * onda(0.74, 3)) * g * guardia); if (!this.pesante) this.lancia('lowerarm_r', (1.8 * z + 1.7 * onda(0.61, 0.5)) * g * guardia); }
    return fuori.set(l * largo, -0.004 * guardia - (0.0035 + 0.006 * a) * (1 - aria) - 0.019 * guardia * (0.5 + 0.5 * Math.sin(t * 2.9 + 0.6 * Math.sin(t * 0.8))), av * 0.021 * guardia).multiplyScalar(g);
  }
  /** busto e braccio libero sono appesi al bacino: quando parte restano indietro, quando si ferma vanno oltre e tornano. [angolo, velocità] avanti e di lato, per il busto, la testa e il braccio */
  private busto = [0, 0, 0, 0]; private capo = [0, 0]; private braccio = [0, 0]; private vf = 0; private vl = 0; private mossa = false;
  /** vf, vl: velocità vera del corpo, avanti e verso sinistra. Solo i cambi contano: a velocità costante non fa niente */
  dondola(dt: number, vf: number, vl: number, k: number) {
    if (dt <= 0) return; const df = this.mossa ? THREE.MathUtils.clamp(vf - this.vf, -3, 3) : 0, dl = this.mossa ? THREE.MathUtils.clamp(vl - this.vl, -3, 3) : 0; this.vf = vf; this.vl = vl; this.mossa = true; const b = this.busto, c = this.capo, a = this.braccio; b[1] -= df * (df > 0 ? 0.03 : 0.30) * k; /* chi parte si butta avanti: lo fa già il disegno, qui non lo si tira indietro */ b[3] -= dl * 0.16 * k; a[1] -= df * 0.55 * k;
    if ([...b, ...c, ...a].every((x) => Math.abs(x) < 1e-4)) return; const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; for (let i = 0; i < n; i++) { for (const j of [0, 2]) { b[j + 1] += (-88 * b[j]! - 7.6 * b[j + 1]!) * h; b[j] += b[j + 1]! * h; } c[1] += (-110 * (c[0]! - b[0]!) - 9 * c[1]!) * h; c[0] += c[1]! * h; a[1] += (-62 * a[0]! - 5.2 * a[1]!) * h; a[0] += a[1]! * h; }
    const f = 12 * Math.tanh(b[0]! / G / 12), l = 7 * Math.tanh(b[2]! / G / 7), t = 9 * Math.tanh((c[0]! - b[0]!) / G / 9), m = 20 * Math.tanh(a[0]! / G / 20); this.gira('spine_01', f * 0.3, 0, -l * 0.3); this.gira('spine_02', f * 0.35, 0, -l * 0.35); this.gira('spine_03', f * 0.35, 0, -l * 0.35); this.gira('neck_01', t * 0.5, 0, 0); this.gira('head', t * 0.5, 0, 0); this.lancia('upperarm_l', m); this.lancia('lowerarm_l', m * 0.4);
  }
  /** il braccio che oscilla avanti e indietro: attorno all'asse di traverso del petto, qualunque siano gli assi del braccio */
  private lancia(n: string, gradi: number) { const o = this.ossa.get(n), petto = this.ossa.get('spine_03'); if (!o?.parent || !petto || Math.abs(gradi) < 0.05) return; r.identity(); for (let x: THREE.Object3D | null = o.parent; x && x !== petto; x = x.parent) r.premultiply(x.quaternion); w.set(1, 0, 0).applyQuaternion(r.invert()); o.quaternion.premultiply(q.setFromAxisAngle(w, -gradi * G)); }
  /** il braccio libero si scosta dal fianco, attorno all'asse davanti-dietro del petto: con le falde della pesante la mano ci passava attraverso */ falde = 0;
  private scosta(gradi: number) { const o = this.ossa.get('upperarm_l'), petto = this.ossa.get('spine_03'); if (!o?.parent || !petto || Math.abs(gradi) < 0.05) return; r.identity(); for (let x: THREE.Object3D | null = o.parent; x && x !== petto; x = x.parent) r.premultiply(x.quaternion); w.set(0, 0, 1).applyQuaternion(r.invert()); o.quaternion.premultiply(q.setFromAxisAngle(w, gradi * G)); }
  /** le clavicole si alzano con il petto */
  private spalle(gradi: number) { for (const [n, l] of [['clavicle_l', 1], ['clavicle_r', -1]] as const) { const o = this.ossa.get(n), b = this.ossa.get(l > 0 ? 'upperarm_l' : 'upperarm_r'); if (!o?.parent || !b) continue; /* asse: avanti rispetto al petto. La direzione della clavicola è quella del suo osso figlio */ v.copy(b.position).applyQuaternion(o.quaternion).normalize(); w.set(0, 1, 0); const petto = this.alto(o.parent as THREE.Bone); w.copy(petto).cross(v).normalize(); o.quaternion.premultiply(q.setFromAxisAngle(w, -gradi * G)); } }
  private su = new Map<THREE.Object3D, THREE.Vector3>();
  /** verso del collo visto dal petto: l'alto del busto, qualunque siano gli assi dell'osso */
  private alto(o: THREE.Bone) { let a = this.su.get(o); if (!a) { const c = this.ossa.get('neck_01'); this.su.set(o, (a = c && c.parent === o ? c.position.clone().normalize() : new THREE.Vector3(0, 1, 0))); } return a; }

  /**
   * La testa resta su chi si affronta, anche mentre il busto gira con il colpo: gli occhi arrivano prima della lama. Da chiamare con le matrici aggiornate.
   * dove: il punto da guardare, nel mondo; k: quanto (0 lascia la testa al disegno); corpo: da che parte è girato il personaggio.
   */
  guarda(dt: number, dove: { x: number; y: number; z: number } | null, k: number, corpo: number) {
    const testa = this.ossa.get('head'), collo = this.ossa.get('neck_01'), petto = this.ossa.get('spine_03'); if (!testa || !collo || !petto) return;
    v.setFromMatrixColumn(testa.matrixWorld, 2).normalize(); const giroOra = Math.atan2(v.x, v.z), alzoOra = Math.asin(THREE.MathUtils.clamp(v.y, -1, 1)); let vuole = 0;
    if (dove && k > 0) {
      w.setFromMatrixPosition(testa.matrixWorld); const dx = dove.x - w.x, dy = dove.y - w.y, dz = dove.z - w.z, l = Math.hypot(dx, dz);
      if (l > 0.35) { const voluto = Math.atan2(dx, dz); /* alle spalle non si guarda: prima si gira il corpo */ vuole = k * (1 - THREE.MathUtils.smoothstep(Math.abs(giro(voluto - corpo)), 1.7, 2.3)); w.setFromMatrixColumn(petto.matrixWorld, 2); const busto = Math.atan2(w.x, w.z), g = busto + THREE.MathUtils.clamp(giro(voluto - busto), -LATO, LATO), a = THREE.MathUtils.clamp(Math.atan2(dy, l), -BASSO, ALTO); if (this.tiene.x < 0.01) { this.giro.metti(g); this.alzo.metti(a); } else { this.giro.gira(g, dt); this.alzo.passo(a, dt); } }
    }
    const tiene = this.tiene.passo(vuole, dt); if (tiene < 0.004) return; /* si gira quanto manca al disegno di adesso: il busto ruota, la testa no */ const x = giro(this.giro.x - giroOra) * tiene, y = THREE.MathUtils.clamp(this.alzo.x - alzoOra, -0.7, 0.7) * tiene; const asse = w.set(Math.cos(giroOra), 0, -Math.sin(giroOra));
    for (const [o, c] of [[collo, 0.4], [testa, 0.6]] as const) { o.parent!.getWorldQuaternion(p); o.getWorldQuaternion(r).premultiply(q.setFromAxisAngle(asse, -y * c)).premultiply(q.setFromAxisAngle(SU, x * c)); o.quaternion.copy(p.invert()).multiply(r); o.updateMatrixWorld(true); }
  }
}
