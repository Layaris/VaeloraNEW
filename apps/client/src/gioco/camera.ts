// Camera da dietro: si aggiorna a ogni fotogramma sulla posizione interpolata (lezione CO6).
import * as THREE from 'three';

export class CameraGioco {
  giro = Math.PI; alza = 0.075; distanza = 6.6; distanzaVoluta = 6.6; altezzaSguardo = 1.95;
  private vera = 6.4; private fuoco = new THREE.Vector3(); private primo = true; private da = new THREE.Vector3(); private a = new THREE.Vector3();
  private scossaForza = 0; private scossaT = 0; campo = 52; private campoOra = 52; /** nemici intorno: con tanti la camera si allarga da sola, poi torna */ folla = 0; private largo = 0; private basso = 0;
  /** aiuto in combattimento: se chi affrontiamo esce dal centro la camera gira piano verso di lui. Si spegne dalle opzioni e tace appena la mano tocca la visuale. */
  aiuto = true; affronto: { x: number; z: number } | null = null; private mano = 9; /** chi affrontiamo è al bordo o dietro: si arretra un poco */ private fuori = false; private svolta = 0;
  /** in combattimento l'inquadratura si sposta verso chi affrontiamo: restano nel quadro tutti e due, senza girare la visuale */ private verso = new THREE.Vector3(); private occhio = new THREE.Vector3();
  /** prova automatica: in quanti fotogrammi di combattimento il bersaglio era fuori dal 70% centrale del quadro */ readonly quadro = { visti: 0, fuori: 0 };
  constructor(readonly camera: THREE.PerspectiveCamera, private libera: (da: THREE.Vector3, a: THREE.Vector3) => number, private suolo: (x: number, z: number) => number) {}

  trascina(dx: number, dy: number) { this.mano = 0; this.giro -= dx * 0.0042; this.alza = Math.max(-0.25, Math.min(1.25, this.alza + dy * 0.0034)); }
  zoom(d: number) { this.distanzaVoluta = Math.max(4, Math.min(14, this.distanzaVoluta * (1 + d))); }
  scuoti(forza: number) { this.scossaForza = Math.max(this.scossaForza, forza); }
  taglia() { this.primo = true; }

  aggiorna(dt: number, x: number, y: number, z: number, corre: boolean) {
    const k = (v: number) => (this.primo ? 1 : 1 - Math.exp(-v * dt));
    // di lato segue quasi rigida, in alto morbida: i dislivelli non fanno saltare l'immagine
    this.fuoco.x += (x - this.fuoco.x) * k(26); this.fuoco.z += (z - this.fuoco.z) * k(26); this.basso += ((this.aiuto && this.affronto ? 0.42 : 0) - this.basso) * k(2.5); this.fuoco.y += (y + this.altezzaSguardo - this.basso - this.fuoco.y) * k(12); // girando si guarda alto, verso le cime; combattendo si guarda il combattimento
    { const fuori = this.fuori; this.fuori = false; const vuole = Math.max(Math.min(1, Math.max(0, this.folla - 2) / 5) * 1.9, fuori ? 1.8 : 0); this.largo += (vuole - this.largo) * k(vuole > this.largo ? 4 : 0.5); } this.distanza += (this.distanzaVoluta + this.largo - this.distanza) * k(9);
    this.campoOra += ((corre ? this.campo + 3 : this.campo) - this.campoOra) * k(4);
    this.mano += dt; { const b = this.affronto; let v = 0; if (this.aiuto && b && this.mano > 1.2) { const px = this.camera.position.x, pz = this.camera.position.z; let g = Math.atan2(b.x - px, b.z - pz) - this.giro; g = Math.atan2(Math.sin(g), Math.cos(g)); const bordo = Math.atan(Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.aspect) * 0.5; if (Math.abs(g) > bordo) { this.fuori = true; v = Math.sign(g) * Math.min(1, (Math.abs(g) - bordo) * 4); }
      // chi sta tra noi e l'obiettivo copre l'eroe o esce dal basso: si gira finché passa di fianco
      let q = Math.atan2(b.x - x, b.z - z) - this.giro; q = Math.atan2(Math.sin(q), Math.cos(q)); if (Math.abs(q) > 1.4) { this.fuori = true; v = Math.sign(q) * Math.min(1, (Math.abs(q) - 1.4) * 3); } }
      this.svolta += (v - this.svolta) * k(4); this.giro += this.svolta * dt; }
    { const b = this.aiuto ? this.affronto : null; let vx = 0, vz = 0; if (b) { vx = b.x - x; vz = b.z - z; const l = Math.hypot(vx, vz), q = l > 0.01 ? Math.min(1.7, l * 0.45) / l : 0; vx *= q; vz *= q; } const m = k(b ? 5 : 1.6); this.verso.x += (vx - this.verso.x) * m; this.verso.z += (vz - this.verso.z) * m; }
    const c = Math.cos(this.alza); // giro = direzione in cui guarda la camera
    this.da.copy(this.fuoco).add(this.verso);
    this.a.set(this.da.x - Math.sin(this.giro) * c * this.distanza, this.da.y + Math.sin(this.alza) * this.distanza, this.da.z - Math.cos(this.giro) * c * this.distanza);
    const spazio = Math.min(this.distanza, this.libera(this.da, this.a));
    this.vera = spazio < this.vera || this.primo ? spazio : this.vera + (spazio - this.vera) * k(5); // entra subito, torna piano
    this.a.sub(this.da).multiplyScalar(this.vera / this.distanza).add(this.da);
    this.a.y = Math.max(this.a.y, this.suolo(this.a.x, this.a.z) + 0.35);
    this.camera.position.copy(this.a);
    if (this.scossaForza > 0.001) {
      this.scossaT += dt * 38; const f = this.scossaForza * 0.09; this.scossaForza *= Math.exp(-9 * dt);
      this.camera.position.x += Math.sin(this.scossaT * 1.3) * f; this.camera.position.y += Math.sin(this.scossaT * 1.9 + 1) * f;
    }
    this.camera.lookAt(this.da);
    if (Math.abs(this.camera.fov - this.campoOra) > 0.01) { this.camera.fov = this.campoOra; this.camera.updateProjectionMatrix(); }
    this.primo = false;
    if (this.affronto) { this.camera.updateMatrixWorld(); this.occhio.set(this.affronto.x, y + 0.6, this.affronto.z).project(this.camera); const via = this.occhio.z > 1 || Math.abs(this.occhio.x) > 0.7 || Math.abs(this.occhio.y) > 0.8; this.quadro.visti++; if (via) { this.quadro.fuori++; this.fuori = true; } }
  }
}
