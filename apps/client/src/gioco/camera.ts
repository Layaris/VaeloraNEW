// Camera da dietro: si aggiorna a ogni fotogramma sulla posizione interpolata (lezione CO6).
import * as THREE from 'three';

export class CameraGioco {
  giro = Math.PI; alza = 0.13; distanza = 6.4; distanzaVoluta = 6.4; altezzaSguardo = 1.62;
  private vera = 6.4; private fuoco = new THREE.Vector3(); private primo = true; private da = new THREE.Vector3(); private a = new THREE.Vector3();
  private scossaForza = 0; private scossaT = 0; campo = 50; private campoOra = 50; /** nemici intorno: con tanti la camera si allarga da sola, poi torna */ folla = 0; private largo = 0;
  constructor(readonly camera: THREE.PerspectiveCamera, private libera: (da: THREE.Vector3, a: THREE.Vector3) => number, private suolo: (x: number, z: number) => number) {}

  trascina(dx: number, dy: number) { this.giro -= dx * 0.0042; this.alza = Math.max(-0.25, Math.min(1.25, this.alza + dy * 0.0034)); }
  zoom(d: number) { this.distanzaVoluta = Math.max(4, Math.min(14, this.distanzaVoluta * (1 + d))); }
  scuoti(forza: number) { this.scossaForza = Math.max(this.scossaForza, forza); }
  taglia() { this.primo = true; }

  aggiorna(dt: number, x: number, y: number, z: number, corre: boolean) {
    const k = (v: number) => (this.primo ? 1 : 1 - Math.exp(-v * dt));
    // di lato segue quasi rigida, in alto morbida: i dislivelli non fanno saltare l'immagine
    this.fuoco.x += (x - this.fuoco.x) * k(26); this.fuoco.z += (z - this.fuoco.z) * k(26); this.fuoco.y += (y + this.altezzaSguardo - this.fuoco.y) * k(12);
    this.largo += (Math.min(1, Math.max(0, this.folla - 2) / 5) * 1.9 - this.largo) * k(this.folla > 2 ? 1.6 : 0.6); this.distanza += (this.distanzaVoluta + this.largo - this.distanza) * k(9);
    this.campoOra += ((corre ? this.campo + 3 : this.campo) - this.campoOra) * k(4);
    const c = Math.cos(this.alza); // giro = direzione in cui guarda la camera
    this.da.copy(this.fuoco);
    this.a.set(this.fuoco.x - Math.sin(this.giro) * c * this.distanza, this.fuoco.y + Math.sin(this.alza) * this.distanza, this.fuoco.z - Math.cos(this.giro) * c * this.distanza);
    const spazio = Math.min(this.distanza, this.libera(this.da, this.a));
    this.vera = spazio < this.vera || this.primo ? spazio : this.vera + (spazio - this.vera) * k(5); // entra subito, torna piano
    this.a.sub(this.da).multiplyScalar(this.vera / this.distanza).add(this.da);
    this.a.y = Math.max(this.a.y, this.suolo(this.a.x, this.a.z) + 0.35);
    this.camera.position.copy(this.a);
    if (this.scossaForza > 0.001) {
      this.scossaT += dt * 38; const f = this.scossaForza * 0.09; this.scossaForza *= Math.exp(-9 * dt);
      this.camera.position.x += Math.sin(this.scossaT * 1.3) * f; this.camera.position.y += Math.sin(this.scossaT * 1.9 + 1) * f;
    }
    this.camera.lookAt(this.fuoco);
    if (Math.abs(this.camera.fov - this.campoOra) > 0.01) { this.camera.fov = this.campoOra; this.camera.updateProjectionMatrix(); }
    this.primo = false;
  }
}
