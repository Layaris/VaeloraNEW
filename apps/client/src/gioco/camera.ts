// Camera da dietro: si aggiorna a ogni fotogramma sulla posizione interpolata (lezione CO6).
import * as THREE from 'three';
import { Morbido } from './continuo.ts';

/** radianti: quanto di fianco all'eroe deve stare chi si affronta */ const DI_FIANCO = 0.5;

export class CameraGioco {
  giro = Math.PI; alza = 0.075; distanza = 6.6; distanzaVoluta = 6.6; altezzaSguardo = 1.95;
  private vera = 6.4; private fuoco = new THREE.Vector3(); /** di lato segue l'eroe quasi rigida ma senza strappi: uno slancio non la fa partire di colpo */ private fx = new Morbido(42); private fz = new Morbido(42); private primo = true; private da = new THREE.Vector3(); private a = new THREE.Vector3();
  private scossaForza = 0; /** la scossa cresce in due fotogrammi: accesa di colpo sarebbe uno scatto dell'immagine */ private scossa = new Morbido(70); private scossaT = 0; campo = 52; private campoOra = 52; /** nemici intorno: con tanti la camera si allarga da sola, poi torna */ folla = 0; private largo = 0; private basso = 0;
  /** aiuto in combattimento: se chi affrontiamo esce dal centro la camera gira piano verso di lui. Si spegne dalle opzioni e tace appena la mano tocca la visuale. */
  aiuto = true; affronto: { x: number; z: number } | null = null; private mano = 9; /** chi affrontiamo è al bordo o dietro: si arretra un poco */ private fuori = false; private svolta = 0; /** da che parte dell'eroe si tiene chi si affronta, e quanto si guarda più dall'alto combattendo */ private parte = 1; private rialzo = 0;
  /** in combattimento l'inquadratura si sposta verso chi affrontiamo: restano nel quadro tutti e due, senza girare la visuale */ private verso = new THREE.Vector3(); private vx = new Morbido(8); private vz = new Morbido(8); private occhio = new THREE.Vector3();
  /** prova automatica: in quanti fotogrammi di combattimento il bersaglio era fuori dal 70% centrale del quadro */ readonly quadro = { visti: 0, fuori: 0 };
  constructor(readonly camera: THREE.PerspectiveCamera, private libera: (da: THREE.Vector3, a: THREE.Vector3) => number, private suolo: (x: number, z: number) => number) {}

  /** si parla con qualcuno: resta nel quadro sopra la finestra. `cima`: a che altezza dello schermo comincia la finestra, 0 in alto, 1 in basso */
  parla: { x: number; z: number; y: number; cima: number } | null = null; private conChi: object | null = null; private giroParla = 0; private quanto = 0; private meta = new THREE.Vector3(); private prova = new THREE.Vector3();
  /** da che parte guardare chi parla: di tre quarti alle spalle dell'eroe, dove né alberi né case coprono e si gira di meno */
  private lato(x: number, y: number, z: number, p: { x: number; z: number; y: number }) {
    const verso = Math.atan2(p.x - x, p.z - z); let meglio = verso + 0.8, costo = 99; for (const s of [0.8, -0.8, 0.65, -0.65, 1.1, -1.1, 1.5, -1.5]) { const g = verso + s, da = this.prova.set((x + p.x) / 2, y + 1.5, (z + p.z) / 2), a = new THREE.Vector3(da.x - Math.sin(g) * 4.6, y + 2.1, da.z - Math.cos(g) * 4.6), dietro = this.libera(da, a), volto = new THREE.Vector3(p.x, p.y + 1.6, p.z), d = a.distanceTo(volto), vede = this.libera(volto, a); const gira = Math.abs(Math.atan2(Math.sin(g - this.giro), Math.cos(g - this.giro))), c = (4.6 - Math.min(4.6, dietro)) * 1.5 + (d - Math.min(d, vede)) * 2 + gira * 0.35 + Math.abs(s) * 0.4; if (c < costo) { costo = c; meglio = g; } }
    return meglio;
  }

  trascina(dx: number, dy: number) { this.mano = 0; this.giro -= dx * 0.0042; this.alza = Math.max(-0.25, Math.min(1.25, this.alza + dy * 0.0034)); }
  zoom(d: number) { this.distanzaVoluta = Math.max(4, Math.min(14, this.distanzaVoluta * (1 + d))); }
  scuoti(forza: number) { this.scossaForza = Math.max(this.scossaForza, forza); }
  taglia() { this.primo = true; }

  aggiorna(dt: number, x: number, y: number, z: number, corre: boolean) {
    const k = (v: number) => (this.primo ? 1 : 1 - Math.exp(-v * dt));
    // di lato segue quasi rigida, in alto morbida: i dislivelli non fanno saltare l'immagine
    this.fuoco.x = this.primo ? this.fx.metti(x) : this.fx.passo(x, dt); this.fuoco.z = this.primo ? this.fz.metti(z) : this.fz.passo(z, dt); this.basso += ((this.aiuto && this.affronto ? 0.42 : 0) - this.basso) * k(2.5); this.fuoco.y += (y + this.altezzaSguardo - this.basso - this.fuoco.y) * k(12); // girando si guarda alto, verso le cime; combattendo si guarda il combattimento
    { const fuori = this.fuori; this.fuori = false; const vuole = Math.max(Math.min(1, Math.max(0, this.folla - 2) / 5) * 1.9, fuori ? 1.8 : 0); this.largo += (vuole - this.largo) * k(vuole > this.largo ? 4 : 0.5); } this.distanza += (this.distanzaVoluta + this.largo - this.distanza) * k(9);
    this.campoOra += ((corre ? this.campo + 3 : this.campo) - this.campoOra) * k(4);
    this.mano += dt; { const b = this.affronto; let v = 0; if (this.aiuto && b && this.mano > 1.2) { const px = this.camera.position.x, pz = this.camera.position.z; let g = Math.atan2(b.x - px, b.z - pz) - this.giro; g = Math.atan2(Math.sin(g), Math.cos(g)); const bordo = Math.atan(Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.aspect) * 0.5; if (Math.abs(g) > bordo) { this.fuori = true; v = Math.sign(g) * Math.min(1, (Math.abs(g) - bordo) * 4); }
      // chi sta tra noi e l'obiettivo copre l'eroe o esce dal basso: si gira finché passa di fianco
      let q = Math.atan2(b.x - x, b.z - z) - this.giro; q = Math.atan2(Math.sin(q), Math.cos(q)); if (Math.abs(q) > 1.4) { this.fuori = true; v = Math.sign(q) * Math.min(1, (Math.abs(q) - 1.4) * 3); }
      // chi si affronta non resta nascosto dietro la schiena dell'eroe: si gira piano finché spunta di fianco, così il colpo sul suo corpo si vede
      else if (v === 0 && Math.abs(q) < DI_FIANCO && Math.hypot(b.x - x, b.z - z) < 4.5) { if (Math.abs(q) > 0.06) this.parte = Math.sign(q); v = -this.parte * Math.min(0.75, (DI_FIANCO - Math.abs(q)) * 2.6); } }
      this.svolta += (v - this.svolta) * k(4); this.giro += this.svolta * dt; }
    { const b = this.aiuto ? this.affronto : null; let vx = 0, vz = 0; if (b) { vx = b.x - x; vz = b.z - z; const l = Math.hypot(vx, vz), q = l > 0.01 ? Math.min(1.7, l * 0.45) / l : 0; vx *= q; vz *= q; } this.vx.w = this.vz.w = b ? 8 : 3; /* cambiando nemico l'inquadratura parte e arriva piano */ this.verso.x = this.primo ? this.vx.metti(vx) : this.vx.passo(vx, dt); this.verso.z = this.primo ? this.vz.metti(vz) : this.vz.passo(vz, dt); }
    const q = this.parla; if (q && this.conChi !== q) { this.conChi = q; this.giroParla = this.lato(x, y, z, q); } if (!q) this.conChi = null; this.quanto += ((q ? 1 : 0) - this.quanto) * k(q ? 4.5 : 6);
    if (q && this.mano > 0.6) { const g = Math.atan2(Math.sin(this.giroParla - this.giro), Math.cos(this.giroParla - this.giro)); this.giro += g * k(4.5); }
    this.rialzo += ((this.aiuto && this.affronto ? 0.11 : 0) - this.rialzo) * k(2.5); const alza = Math.min(1.25, this.alza + this.rialzo), c = Math.cos(alza); // giro = direzione in cui guarda la camera
    this.da.copy(this.fuoco).add(this.verso);
    this.a.set(this.da.x - Math.sin(this.giro) * c * this.distanza, this.da.y + Math.sin(alza) * this.distanza, this.da.z - Math.cos(this.giro) * c * this.distanza);
    const spazio = Math.min(this.distanza, this.libera(this.da, this.a));
    this.vera = spazio < this.vera || this.primo ? spazio : this.vera + (spazio - this.vera) * k(5); // entra subito, torna piano
    this.a.sub(this.da).multiplyScalar(this.vera / this.distanza).add(this.da);
    if (this.quanto > 0.002) { // ci si avvicina e si guarda il punto che porta il volto di chi parla al centro di quello che la finestra lascia libero
      if (q) this.meta.set(x + (q.x - x) * 0.6, q.y + 1.6 - (1 - q.cima) * 4.4 * Math.tan((this.camera.fov * Math.PI) / 360), z + (q.z - z) * 0.6); const w = this.quanto; this.prova.set(this.meta.x, y + 1.5, this.meta.z); const oc = this.occhio.set(this.meta.x - Math.sin(this.giro) * 4.4, y + 1.95, this.meta.z - Math.cos(this.giro) * 4.4), l = Math.min(4.42, this.libera(this.prova, oc)); oc.sub(this.prova).multiplyScalar(l / 4.42).add(this.prova); this.a.lerp(oc, w); this.da.lerp(this.meta, w);
    }
    this.a.y = Math.max(this.a.y, this.suolo(this.a.x, this.a.z) + 0.35);
    this.camera.position.copy(this.a);
    if (this.scossaForza > 0.001 || this.scossa.x > 0.001) {
      this.scossaT += Math.min(dt, 1 / 50) * 38; /* con pochi fotogrammi oscilla più piano: sotto tre immagini per onda sarebbe solo un tremolio a caso */ const f = this.scossa.passo(this.scossaForza, dt) * 0.09; this.scossaForza *= Math.exp(-9 * dt);
      this.camera.position.x += Math.sin(this.scossaT * 1.3) * f; this.camera.position.y += Math.sin(this.scossaT * 1.9 + 1) * f;
    }
    this.camera.lookAt(this.da);
    if (Math.abs(this.camera.fov - this.campoOra) > 0.01) { this.camera.fov = this.campoOra; this.camera.updateProjectionMatrix(); }
    this.primo = false;
    if (this.affronto) { this.camera.updateMatrixWorld(); this.occhio.set(this.affronto.x, y + 0.6, this.affronto.z).project(this.camera); const via = this.occhio.z > 1 || Math.abs(this.occhio.x) > 0.7 || Math.abs(this.occhio.y) > 0.8; this.quadro.visti++; if (via) { this.quadro.fuori++; this.fuori = true; } }
  }
}
