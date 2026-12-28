// Il manichino d'allenamento: lo stesso del cortile, ma incassa. Si piega dalla parte del colpo e torna su oscillando, come un palo piantato bene.
import * as THREE from 'three';
import type { Azione } from '@vaelora/protocol';
import type { Corpo } from '../gioco/creatura.ts';
import { caricaModello } from '../grafica/carica.ts';

/** quanto tira la molla e quanto si smorza: circa due oscillazioni e mezza al secondo, ferme in meno di un secondo */ const MOLLA = 260, FRENO = 7, MASSIMO = 0.38;
class Manichino implements Corpo {
  readonly radice = new THREE.Group(); readonly altezza = 1.86; readonly lungo = 0.35; /** cede da solo: nessuno lo inclini tutto intero */ readonly molle = true; private palo = new THREE.Group(); private x = 0; private z = 0; private vx = 0; private vz = 0;
  constructor(modello: THREE.Object3D) { this.radice.name = 'manichino_prova'; const c = modello.clone(true); c.traverse((n) => { const m = n as THREE.Mesh; if (m.isMesh) m.castShadow = m.receiveShadow = true; }); this.palo.add(c); this.radice.add(this.palo); }
  stato(_a: Azione, _v: number) {} mossa() {} readonly sa = () => false;
  colpito(forte?: boolean, _giu?: boolean, pesante?: boolean) { this.vx -= pesante ? 1.6 : forte ? 1 : 0.5; }
  frusta(dir: number, lato: number, forza: number) { const d = dir - this.radice.rotation.y, q = 2.4 * Math.min(1.6, Math.abs(forza) || 0.6); this.vx += Math.cos(d) * q; this.vz -= Math.sin(d) * q + lato * 0.6; }
  aggiorna(dt: number, distanza: number) {
    if (distanza > 60) return; for (let resto = Math.min(dt, 0.1); resto > 0; resto -= 1 / 120) { const h = Math.min(resto, 1 / 120); this.vx += (-MOLLA * this.x - FRENO * this.vx) * h; this.vz += (-MOLLA * this.z - FRENO * this.vz) * h; this.x = THREE.MathUtils.clamp(this.x + this.vx * h, -MASSIMO, MASSIMO); this.z = THREE.MathUtils.clamp(this.z + this.vz * h, -MASSIMO, MASSIMO); }
    this.palo.rotation.set(this.x, 0, this.z);
  }
  libera() {}
}
/** Pronto da mettere in scena. Fronte +Z, base a y = 0. */
export async function creaManichino(): Promise<Corpo> { return new Manichino((await caricaModello('/modelli/cose/manichino.glb')).scene); }
