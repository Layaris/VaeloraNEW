// Segnaposto grigi, solo finché mondo e personaggio veri non ci sono. Mai da mostrare (lezione GR2).
import * as THREE from 'three';
import type { MappaSim } from '@vaelora/protocol';
export function mondoProvvisorio(scena: THREE.Scene, mappa: MappaSim) {
  scena.background = new THREE.Color(0x7aa7d8); scena.fog = new THREE.Fog(0x9dbbe0, 60, 400);
  const g = new THREE.PlaneGeometry(400, 400, 200, 200).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, mappa.altezza(p.getX(i), p.getZ(i))); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x9c7a50, roughness: 0.95 })); m.receiveShadow = true;
  const sole = new THREE.DirectionalLight(0xffe6c4, 3.2); sole.position.set(25, 45, 25); sole.castShadow = true; scena.add(m, sole, sole.target, new THREE.HemisphereLight(0x9cc4ff, 0x6b5030, 1.3));
  return { sole, puntiFuoco: [] as THREE.Vector3[], collisioniCamera: (da: THREE.Vector3, a: THREE.Vector3) => da.distanceTo(a), libera() {}, aggiorna(_dt: number, _t: number, _c: THREE.Camera, q: { x: number; y: number; z: number }) { sole.position.set(q.x + 25, q.y + 45, q.z + 25); sole.target.position.set(q.x, q.y, q.z); } };
}
export class PersonaggioProvvisorio {
  radice = new THREE.Group(); puntaLama = new THREE.Object3D(); baseLama = new THREE.Object3D(); evento?: (n: 'passo' | 'scia_inizio' | 'scia_fine' | 'colpo') => void;
  private braccio = new THREE.Group(); private t = 9; private d = 1;
  constructor() {
    const mat = new THREE.MeshStandardMaterial({ color: 0x888888 }); const c = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 1.2), mat); c.position.y = 0.9; c.castShadow = true;
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 1.1), mat); l.position.z = 0.8; this.braccio.position.y = 1.25; this.baseLama.position.z = 0.35; this.puntaLama.position.z = 1.35; this.braccio.add(l, this.puntaLama, this.baseLama); this.radice.add(c, this.braccio);
  }
  stato() {} libera() {}
  mossa(_id: string, durata: number) { this.t = 0; this.d = durata; this.evento?.('scia_inizio'); }
  aggiorna(dt: number) { const prima = this.t / this.d; this.t += dt; const e = this.t / this.d; if (e < 1) this.braccio.rotation.y = 1.7 - 3.4 * Math.min(1, Math.max(0, (e - 0.2) * 2.2)); else if (prima < 1) this.evento?.('scia_fine'); }
}
