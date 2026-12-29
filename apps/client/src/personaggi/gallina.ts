// La gallina nera della missione: un modello solo con poche ossa, mosse calcolate qui (becca, si guarda attorno, cammina, scappa sbattendo le ali, si accovaccia quando la prendono).
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { Azione } from '@vaelora/protocol';
import type { Corpo } from '../gioco/creatura.ts';
import { caricaModello } from '../grafica/carica.ts';

const dolce = (a: number, b: number, dt: number, t: number) => a + (b - a) * (1 - Math.exp(-dt / t)), liscio = THREE.MathUtils.smoothstep;
/** Metri per ogni passo intero (due zampe): il passo segue la velocità vera, così le zampe non scivolano. */
const FALCATA = { cammina: 0.2, corre: 0.46 };

class Gallina implements Corpo {
  readonly radice = new THREE.Group(); readonly altezza = 0.46; readonly lungo = 0.24; private o: Record<string, THREE.Object3D> = {}; private base = new Map<THREE.Object3D, { p: THREE.Vector3; q: THREE.Quaternion }>();
  private v = 0; private corre = 0; private va = 0; private passo = 0; private t = Math.random() * 9; private presa = 0; private giu = false; private salto = 9; private becca = -1; private attesa = 1 + Math.random() * 2; private sguardo = 0; private punta = 0; private prossimo = 0;
  private static E = new THREE.Euler(0, 0, 0, 'YXZ'); private static Q = new THREE.Quaternion();
  constructor(modello: THREE.Object3D) {
    const c = clone(modello); this.radice.name = 'gallina_nera'; this.radice.add(c);
    c.traverse((n) => { if ((n as THREE.Bone).isBone) { this.o[n.name] = n; this.base.set(n, { p: n.position.clone(), q: n.quaternion.clone() }); } const m = n as THREE.SkinnedMesh; if (m.isSkinnedMesh) { m.castShadow = m.receiveShadow = true; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.25, 0), 0.8); } });
  }
  stato(a: Azione, v: number) { this.v = a === 'corre' ? Math.max(v, 1.5) : v > 0.08 || a === 'cammina' ? Math.max(v, 0.3) : 0; this.giu = a === 'morto' || a === 'a_terra' || a === 'stordito'; }
  /** Qualunque mossa: uno svolazzo sul posto. */
  mossa() { this.salto = 0; } colpito() { this.salto = 0; } readonly sa = () => false;
  private gira(nome: string, x: number, y = 0, z = 0) { const o = this.o[nome]; if (o) o.quaternion.copy(this.base.get(o)!.q).multiply(Gallina.Q.setFromEuler(Gallina.E.set(x, y, z))); }
  aggiorna(dt: number, distanza: number) {
    if (distanza > 60) return; dt = Math.min(dt, 0.1); this.t += dt; const fuga = this.v > 1.2 ? 1 : 0, muove = this.v > 0 ? 1 : 0; this.corre = dolce(this.corre, fuga, dt, 0.1); this.va = dolce(this.va, muove, dt, 0.08); this.presa = dolce(this.presa, this.giu ? 1 : 0, dt, 0.14);
    this.passo += (dt * this.v) / THREE.MathUtils.lerp(FALCATA.cammina, FALCATA.corre, this.corre); const w = this.passo * Math.PI * 2, s = Math.sin(w), c = Math.cos(w), T = this.t; this.salto += dt; const u = this.salto / 0.7, aria = u < 1 ? Math.sin(Math.PI * u) : 0;
    // da ferma: scatti della testa, ogni tanto due o tre beccate a terra
    if (muove || this.giu) { this.becca = -1; this.attesa = 0.8 + Math.random(); } else if (this.becca >= 0) { this.becca += dt; if (this.becca > 1.5) { this.becca = -1; this.attesa = 1.2 + Math.random() * 3; } } else if ((this.attesa -= dt) < 0) this.becca = 0;
    this.prossimo -= dt; if (this.prossimo < 0) { this.prossimo = 0.35 + Math.random() * 1.1; this.punta = muove ? 0 : (Math.random() - 0.5) * 1.5; } this.sguardo = dolce(this.sguardo, this.becca >= 0 || this.giu ? 0 : this.punta, dt, 0.035);
    const b = this.becca, chino = b < 0 ? 0 : liscio(b, 0, 0.28) * (1 - liscio(b, 1.2, 1.5)), colpi = b < 0 ? 0 : chino * Math.max(0, Math.sin((b - 0.25) * 6.28 * 3.2)) * (b > 0.3 && b < 1.2 ? 1 : 0), ali = Math.max(this.corre * 0.75, aria, this.presa * 0.25 * (Math.sin(T * 2.1) > 0.55 ? 1 : 0)), sbatte = Math.sin(T * 38) * ali;
    // la testa resta ferma nell'aria mentre il corpo avanza, poi scatta avanti: il passo della gallina
    const testa = this.va * (1 - this.corre) * Math.sin(w * 2) * 0.34, corpo = this.o.corpo, bp = this.base.get(corpo)!;
    corpo.position.copy(bp.p); corpo.position.y += -0.105 * this.presa + 0.24 * aria - 0.018 * chino + this.va * (0.006 + 0.012 * this.corre) * Math.abs(c); this.gira('corpo', 0.62 * chino + 0.16 * colpi - 0.12 * this.corre + 0.03 * Math.sin(T * 1.7) - 0.25 * aria, 0, this.va * (0.05 + 0.05 * this.corre) * s);
    this.gira('collo', 1.15 * chino + 0.30 * colpi + testa + 0.62 * this.corre + 0.22 * this.presa, this.sguardo * 0.35); this.gira('testa', -0.35 * chino + 0.25 * colpi - testa - 0.50 * this.corre - 0.10 * this.presa, this.sguardo * 0.75, b >= 0 ? 0 : this.sguardo * 0.12); this.gira('coda', -0.30 * chino + 0.07 * Math.sin(T * 1.3) + 0.30 * this.corre + 0.06 * this.va * c);
    for (const [l, k, f] of [['l', 1, s], ['r', -1, -s]] as const) {
      const alza = Math.max(0, k * c) * this.va, z = f * THREE.MathUtils.lerp(0.42, 0.85, this.corre) * this.va; this.gira('ala_' + l, 0.25 * ali, k * (0.35 * ali), k * (1.05 * ali + 0.75 * sbatte));
      this.gira('zampa_' + l, -z - alza * 0.45 - 0.62 * chino * (1 - this.va) - 1.15 * this.presa + 0.7 * aria); this.gira('stinco_' + l, alza * THREE.MathUtils.lerp(0.9, 1.5, this.corre) + 1.15 * this.presa - 0.16 * colpi * (1 - this.va) + 0.5 * aria);
    }
  }
  libera() { this.radice.traverse((o) => (o as THREE.SkinnedMesh).skeleton?.dispose()); }
}
/** La gallina nera pronta da mettere in scena. Fronte +Z, zampe a y = 0. Presa = stato 'a_terra' (si accovaccia); una mossa qualunque la fa svolazzare. */
export async function creaGallina(): Promise<Corpo> { return new Gallina((await caricaModello('/modelli/cose/gallina_nera.glb')).scene); }
