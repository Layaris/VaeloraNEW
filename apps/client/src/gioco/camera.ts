// Camera da dietro: si aggiorna a ogni fotogramma sulla posizione interpolata (lezione CO6).
import * as THREE from 'three';
import { Morbido } from './continuo.ts';

/** radianti: quanto di fianco all'eroe deve stare chi si affronta */ const DI_FIANCO = 0.5;

/** l'occhio sta almeno tanti metri sopra la terra; la strada fra lui e l'eroe si tiene un poco più alta, così quando la terra sale c'è il tempo di alzarsi */ const SOPRA = 0.35, SOPRA_STRADA = 0.6;
/** oltre questa pendenza (radianti) la camera non si alza più: davanti a una parete si avvicina */ const ALZATA = 0.95;
/** chi scende da un dosso resta intero nel quadro: la vista dall'occhio alla caviglia sta sopra la terra, e quella dall'occhio al petto le passa sopra di trenta centimetri (metri: quota sull'eroe, aria sotto la vista, e quanta in più per ogni metro di distanza fino a due: l'erba è alta un palmo e il terreno disegnato taglia le curve) */ const VISTE = [[0.18, 0.1, 0.1], [1.3, 0.3, 0]] as const;
/** per non perdere di vista l'eroe ci si alza al massimo fin qui (radianti): oltre si guarderebbe a picco */ const ALZATA_VISTA = 0.86, /** e si guarda dove l'eroe sarà fra tanti secondi (e quanto conta): ci si alza prima che la terra lo copra, piano e su più metri */ ANTEPRIMA = [[0, 1], [0.16, 1], [0.32, 1], [0.5, 0.8], [0.7, 0.55], [0.95, 0.3], [1.2, 0.12]] as const;
/** alzandosi per la terra lo sguardo non la segue: scende solo quanto serve a tenere i piedi sopra il bordo di sotto (parti di mezzo quadro), e mai tanto da far uscire l'orizzonte da quello di sopra. Prima il cielo spariva in un attimo (revisore, 31/12) */ const PIEDI = 0.56, CIELO = 1.3, /** più ci si alza e più in basso si guarda (metri) */ ABBASSA = 0.9;
/** Visto dall'alto un corpo si accorcia: ci si avvicina di quanto si accorcia, così l'eroe resta alto un quarto del quadro, e il campo non si apre. Prima la camera saliva e basta: diventava un puntino (revisore, 31/12) */ const ACCOSTA = 0.06, SCORCIO = 0.8;
/** davanti a un ciglio la camera si sposta di fianco, dove la terra copre meno, invece di alzarsi: al massimo di tanti radianti. Venti gradi: di più il cammino sullo schermo diventa diagonale e chi gioca si sente girato da un altro */ const DI_LATO = 0.35, /** comincia quando servirebbe alzarsi di tanto, ed è tutto fatto a tanto */ DA_LATO = [0.17, 0.42];
/** di quanti radianti si guarda ai lati per accorgersi in anticipo di un muro, e quanti metri di spazio in più si lasciano per ogni radiante che manca ad arrivarci */ const LATI = [0.1, 0.2, 0.3, 0.42, 0.55, 0.68], ANTICIPO = 13, /** entro tanti radianti il muro conta come se fosse già qui: la camera ha il tempo di arrivare */ SUBITO = 0.28;
/** Fin dove è libera la strada da `da` ad `a`, in metri: si cerca a passi e poi si stringe sul punto preciso. Fermarsi al passo intero farebbe andare la camera a gradini. */
export function primoUrto(da: THREE.Vector3, a: THREE.Vector3, passo: number, pieno: (x: number, y: number, z: number) => boolean): number {
  const tot = da.distanceTo(a), n = Math.max(1, Math.ceil(tot / passo)), qui = (k: number) => pieno(da.x + (a.x - da.x) * k, da.y + (a.y - da.y) * k, da.z + (a.z - da.z) * k);
  for (let i = 1; i <= n; i++) if (qui(i / n)) { let l = (i - 1) / n, h = i / n; for (let j = 0; j < 7; j++) { const m = (l + h) / 2; if (qui(m)) h = m; else l = m; } return tot * l; }
  return tot; }

export class CameraGioco {
  giro = Math.PI; alza = 0.075; distanza = 6.1; distanzaVoluta = 6.1; altezzaSguardo = 1.73;
  private vera = 6.4; /** la distanza di adesso, accorciata di quanto ci si è alzati */ private lunga = 6.1; /** la distanza ha una velocità: né entrando né uscendo cambia di colpo */ private vicina = new Morbido(13); /** quanto ci si alza per passare sopra la terra che sta dietro */ private monte = new Morbido(13); /** quanto si sta di fianco all'eroe per guardare oltre un ciglio (radianti), e quanto servirebbe alzarsi di qua e di là */ private lato_ = new Morbido(3.4); private diqua = [0, 0]; private turno = 0; private fianco = 1; /** quanto servirebbe alzarsi restando dritti dietro l'eroe */ private dritto = 0; /** da dove guarda la camera: la visuale scelta da chi gioca più lo spostamento di fianco */ private da_ = Math.PI; private fuoco = new THREE.Vector3(); /** di lato segue l'eroe quasi rigida ma senza strappi: uno slancio non la fa partire di colpo */ private fx = new Morbido(42); private fz = new Morbido(42); private primo = true; private da = new THREE.Vector3(); private a = new THREE.Vector3();
  private scossaForza = 0; /** la scossa cresce in due fotogrammi: accesa di colpo sarebbe uno scatto dell'immagine */ private scossa = new Morbido(38); private scossaT = 0; campo = 52; private campoOra = 52; /** nemici intorno: con tanti la camera si allarga da sola, poi torna */ folla = 0; private largo = 0; private basso = 0;
  /** aiuto in combattimento: se chi affrontiamo esce dal centro la camera gira piano verso di lui. Si spegne dalle opzioni e tace appena la mano tocca la visuale. */
  aiuto = true; affronto: { x: number; z: number } | null = null; private mano = 9; /** chi affrontiamo è al bordo o dietro: si arretra un poco */ private fuori = false; private svolta = 0; /** da che parte dell'eroe si tiene chi si affronta, e quanto si guarda più dall'alto combattendo */ private parte = 1; private rialzo = 0;
  /** in combattimento l'inquadratura si sposta verso chi affrontiamo: restano nel quadro tutti e due, senza girare la visuale */ private verso = new THREE.Vector3(); private vx = new Morbido(14); private vz = new Morbido(14); /** la meta stessa si sposta piano: cambiando nemico salta di tre metri */ private mx = new Morbido(14); private mz = new Morbido(14); private occhio = new THREE.Vector3(); /** dove va l'eroe, metri al secondo, senza gli strappi */ private andaX = 0; private andaZ = 0; private ieriX = 0; private ieriZ = 0;
  /** prova automatica: in quanti fotogrammi di combattimento il bersaglio era fuori dal 70% centrale del quadro */ readonly quadro = { visti: 0, fuori: 0 };
  constructor(readonly camera: THREE.PerspectiveCamera, private libera: (da: THREE.Vector3, a: THREE.Vector3) => number, private suolo: (x: number, z: number) => number) {}

  /** si parla con qualcuno: resta nel quadro sopra la finestra. `cima`: a che altezza dello schermo comincia la finestra, 0 in alto, 1 in basso */
  parla: { x: number; z: number; y: number; cima: number } | null = null; private conChi: object | null = null; private giroParla = 0; private quanto = 0; private meta = new THREE.Vector3(); private prova = new THREE.Vector3();
  /** da che parte guardare chi parla: di tre quarti alle spalle dell'eroe, dove né alberi né case coprono e si gira di meno */
  private lato(x: number, y: number, z: number, p: { x: number; z: number; y: number }) {
    const verso = Math.atan2(p.x - x, p.z - z); let meglio = verso + 0.8, costo = 99; for (const s of [0.8, -0.8, 0.65, -0.65, 1.1, -1.1, 1.5, -1.5]) { const g = verso + s, da = this.prova.set((x + p.x) / 2, y + 1.5, (z + p.z) / 2), a = new THREE.Vector3(da.x - Math.sin(g) * 4.6, y + 2.1, da.z - Math.cos(g) * 4.6), dietro = this.strada(da, a), volto = new THREE.Vector3(p.x, p.y + 1.6, p.z), d = a.distanceTo(volto), vede = this.strada(volto, a); const gira = Math.abs(Math.atan2(Math.sin(g - this.giro), Math.cos(g - this.giro))), c = (4.6 - Math.min(4.6, dietro)) * 1.5 + (d - Math.min(d, vede)) * 2 + gira * 0.35 + Math.abs(s) * 0.4; if (c < costo) { costo = c; meglio = g; } }
    return meglio;
  }

  trascina(dx: number, dy: number) { this.mano = 0; this.giro -= dx * 0.0042; this.alza = Math.max(-0.25, Math.min(1.25, this.alza + dy * 0.0034)); }
  zoom(d: number) { this.distanzaVoluta = Math.max(4, Math.min(14, this.distanzaVoluta * (1 + d))); }
  scuoti(forza: number) { this.scossaForza = Math.max(this.scossaForza, forza); }
  taglia() { this.primo = true; }

  /** di quanto bisogna alzarsi (radianti) perché la terra tra l'occhio e chi si guarda resti sotto. Segue la forma del suolo, quindi cambia senza gradini */
  private sopra(da: THREE.Vector3, lungo: number) {
    let m = -9; const n = 14; /* anche un poco ai lati: una gobba che sta per passare dietro si sale da prima */ for (const l of [0, 0.12, -0.12, 0.26, -0.26]) { const sx = -Math.sin(this.da_ + l), sz = -Math.cos(this.da_ + l), meno = Math.max(0, Math.abs(l) - 0.12) * 0.6; for (let i = 2; i <= n; i++) { const d = (lungo * i) / n; m = Math.max(m, (this.suolo(da.x + sx * d, da.z + sz * d) + SOPRA_STRADA - da.y) / d - meno); } }
    return Math.atan(m); }
  /** di quanto bisogna alzarsi perché la terra dietro l'eroe non gli copra il corpo, adesso e fra un attimo. Si conta dal suo corpo, non dal punto che si guarda: quello sta sopra la testa */
  private vista(x: number, y: number, z: number, lungo: number, alza: number, g = this.da_, salta = 1, /** per spostarsi di fianco conta anche quello che verrà fra un secondo, tutto intero */ presto = false) {
    let serve = 0; const n = 11, sx = Math.sin(g), sz = Math.cos(g), qy = this.da.y - y;
    for (let a = 0; a < ANTEPRIMA.length; a += salta) { const [s, peso] = ANTEPRIMA[a]; let m = -9; const px = x + this.andaX * s, pz = z + this.andaZ * s, py = s ? this.suolo(px, pz) : y;
      let vx = this.da.x - x - sx * lungo, vz = this.da.z - z - sz * lungo; const D = Math.hypot(vx, vz); if (D < 1) continue; vx /= D; vz /= D;
      for (let i = 1; i <= n; i++) { const d = (D * i) / n, h = this.suolo(px + vx * d, pz + vz * d); for (const [q, aria, erba] of VISTE) m = Math.max(m, (h + aria + erba * Math.min(d, 2) - py - q) / d - (qy - q) / D); }
      serve = Math.max(serve, (Math.min(ALZATA_VISTA, Math.atan(m)) - alza) * (presto ? 1 : peso)); }
    return serve; }
  /** muri e terra insieme. `libera` conosce solo i muri: alla terra si pensa qui */
  private strada(da: THREE.Vector3, a: THREE.Vector3) { return Math.min(this.libera(da, a), Math.max(1.2, this.terra(da, a))); }
  private terra(da: THREE.Vector3, a: THREE.Vector3) { return primoUrto(da, a, 0.45, (x, y, z) => y < this.suolo(x, z) + SOPRA); }
  /** Quanto spazio c'è dietro. Un muro che sta per finire tra l'occhio e l'eroe si sente da prima, guardando ai lati: ci si avvicina mentre arriva, non quando è già lì. */
  private spazio(alza: number, /** dove si arriverà alzandosi: solo una parete più ripida ferma la camera */ meta: number) {
    const c = Math.cos(alza), y = this.da.y + Math.sin(alza) * this.lunga, prova = (g: number) => this.libera(this.da, this.prova.set(this.da.x - Math.sin(g) * c * this.lunga, y, this.da.z - Math.cos(g) * c * this.lunga));
    let presto = this.lunga; for (const l of LATI) presto = Math.min(presto, prova(this.da_ + l) + Math.max(0, l - SUBITO) * ANTICIPO, prova(this.da_ - l) + Math.max(0, l - SUBITO) * ANTICIPO); const qui = Math.min(this.lunga, this.libera(this.da, this.a)); const k = Math.cos(meta); presto = Math.min(presto, Math.max(1.2, this.terra(this.da, this.prova.set(this.da.x - Math.sin(this.da_) * k * this.lunga, this.da.y + Math.sin(meta) * this.lunga, this.da.z - Math.cos(this.da_) * k * this.lunga)))); presto = Math.min(qui, presto); return { qui, presto: Math.max(1.1, presto - Math.min(0.3, this.lunga - presto)) }; /* un palmo più avanti del muro: lo spazio per rallentare */ }

  aggiorna(dt: number, x: number, y: number, z: number, corre: boolean) {
    const k = (v: number) => (this.primo ? 1 : 1 - Math.exp(-v * dt));
    if (this.primo || dt <= 0) this.andaX = this.andaZ = 0; else { let vx = (x - this.ieriX) / dt, vz = (z - this.ieriZ) / dt; const f = Math.min(1, 9 / Math.max(9, Math.hypot(vx, vz))); vx *= f; vz *= f; /* un trasporto non è una corsa */ this.andaX += (vx - this.andaX) * k(9); this.andaZ += (vz - this.andaZ) * k(9); } this.ieriX = x; this.ieriZ = z;
    // di lato segue quasi rigida, in alto morbida: i dislivelli non fanno saltare l'immagine
    this.fuoco.x = this.primo ? this.fx.metti(x) : this.fx.passo(x, dt); this.fuoco.z = this.primo ? this.fz.metti(z) : this.fz.passo(z, dt); this.basso += ((this.aiuto && this.affronto ? 0.42 : 0) - this.basso) * k(2.5); this.fuoco.y += (y + this.altezzaSguardo - this.basso - this.fuoco.y) * k(12); // girando si guarda alto, verso le cime; combattendo si guarda il combattimento
    { const fuori = this.fuori; this.fuori = false; const vuole = Math.max(Math.min(1, Math.max(0, this.folla - 2) / 5) * 1.9, fuori ? 1.8 : 0); this.largo += (vuole - this.largo) * k(vuole > this.largo ? 4 : 0.5); } this.distanza += (this.distanzaVoluta + this.largo - this.distanza) * k(9);
    this.campoOra += ((corre ? this.campo + 1.5 : this.campo) - this.campoOra) * k(6);
    this.mano += dt; { const b = this.affronto; let v = 0; if (this.aiuto && b && this.mano > 1.2) { const px = this.camera.position.x, pz = this.camera.position.z; let g = Math.atan2(b.x - px, b.z - pz) - this.giro; g = Math.atan2(Math.sin(g), Math.cos(g)); const bordo = Math.atan(Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.aspect) * 0.5; if (Math.abs(g) > bordo) { this.fuori = true; v = Math.sign(g) * Math.min(1, (Math.abs(g) - bordo) * 4); }
      // chi sta tra noi e l'obiettivo copre l'eroe o esce dal basso: si gira finché passa di fianco
      let q = Math.atan2(b.x - x, b.z - z) - this.giro; q = Math.atan2(Math.sin(q), Math.cos(q)); if (Math.abs(q) > 1.4) { this.fuori = true; v = Math.sign(q) * Math.min(1, (Math.abs(q) - 1.4) * 3); }
      // chi si affronta non resta nascosto dietro la schiena dell'eroe: si gira piano finché spunta di fianco, così il colpo sul suo corpo si vede
      else if (v === 0 && Math.abs(q) < DI_FIANCO && Math.hypot(b.x - x, b.z - z) < 4.5) { if (Math.abs(q) > 0.06) this.parte = Math.sign(q); v = -this.parte * Math.min(0.75, (DI_FIANCO - Math.abs(q)) * 2.6); } }
      this.svolta += (v - this.svolta) * k(4); this.giro += this.svolta * dt; }
    { const b = this.aiuto ? this.affronto : null; let vx = 0, vz = 0; if (b) { vx = b.x - x; vz = b.z - z; const l = Math.hypot(vx, vz), q = l > 0.01 ? Math.min(1.7, l * 0.45) / l : 0; vx *= q; vz *= q; } const w = b ? 14 : 5; this.vx.w = this.vz.w = this.mx.w = this.mz.w = w; /* cambiando nemico l'inquadratura parte e arriva piano */ if (this.primo) { this.verso.x = this.vx.metti(this.mx.metti(vx)); this.verso.z = this.vz.metti(this.mz.metti(vz)); } else { this.verso.x = this.vx.passo(this.mx.passo(vx, dt), dt); this.verso.z = this.vz.passo(this.mz.passo(vz, dt), dt); } }
    const q = this.parla; if (q && this.conChi !== q) { this.conChi = q; this.giroParla = this.lato(x, y, z, q); } if (!q) this.conChi = null; this.quanto += ((q ? 1 : 0) - this.quanto) * k(q ? 4.5 : 6);
    if (q && this.mano > 0.6) { const g = Math.atan2(Math.sin(this.giroParla - this.giro), Math.cos(this.giroParla - this.giro)); this.giro += g * k(4.5); }
    this.rialzo += ((this.aiuto && this.affronto ? 0.11 : 0) - this.rialzo) * k(2.5); let alza = Math.min(1.25, this.alza + this.rialzo), meta = alza, /** quanto si guardava in giù prima di alzarsi per la terra */ piano = alza; // giro = direzione in cui guarda la camera
    this.da.copy(this.fuoco).add(this.verso); { const su = this.primo ? 0 : THREE.MathUtils.smoothstep(this.monte.x, 0, 0.75); this.da.y -= ABBASSA * su * (1 - this.quanto); this.lunga = this.distanza * (1 - ACCOSTA * su) * (this.primo ? 1 : Math.pow(Math.cos(Math.min(1.2, alza + Math.max(0, this.monte.x))) / Math.cos(alza), SCORCIO)); } this.da.y = Math.max(this.da.y, this.suolo(this.da.x, this.da.z) + 0.8);
    // se dietro la terra sale la camera le passa sopra: avvicinandosi di colpo si vedeva un salto di metri
    { const lungo = this.lunga * Math.cos(alza), i = (this.turno ^= 1); this.diqua[i] = this.vista(x, y, z, lungo, alza, this.giro + (i ? DI_LATO : -DI_LATO), 2, true); if (i) this.dritto = this.vista(x, y, z, lungo, alza, this.giro, 2, true); // un lato per fotogramma: costa poco
      const [m, p] = this.diqua, bene = Math.min(m, p), l = this.lato_; if (Math.abs(l.x) < 0.02 || Math.abs(m - p) > 0.25) this.fianco = p < m ? 1 : -1; /* si sceglie una parte e la si tiene */ if (this.primo) l.metti(0);
      l.passo(this.affronto ? 0 : this.fianco * DI_LATO * THREE.MathUtils.smoothstep(this.dritto, DA_LATO[0], DA_LATO[1]) * THREE.MathUtils.smoothstep(this.dritto - bene, 0.01, 0.06) * (1 - this.quanto), dt); this.da_ = this.giro + l.x; }
    { const lungo = this.lunga * Math.cos(alza), serve = Math.max(0, Math.min(ALZATA, this.sopra(this.da, lungo)) - alza, this.vista(x, y, z, lungo, alza)); meta = alza + serve; this.monte.w = serve > this.monte.x ? 10 : 4; /* sale svelta quanto basta, scende con calma */ const su = this.primo ? this.monte.metti(serve) : this.monte.passo(serve, dt); alza += su; } const c = Math.cos(alza);
    this.a.set(this.da.x - Math.sin(this.da_) * c * this.lunga, this.da.y + Math.sin(alza) * this.lunga, this.da.z - Math.cos(this.da_) * c * this.lunga);
    { const { qui, presto } = this.spazio(alza, meta), v = this.vicina; if (this.primo) v.metti(presto); else { v.w = presto < v.x ? 13 : 4; /* si avvicina svelta, torna piano */ v.passo(presto, dt); } if (v.x > qui) { v.x = qui; v.v = Math.min(0, v.v); } /* mai dentro un muro, nemmeno se la mano gira la visuale di scatto */ this.vera = v.x; }
    this.a.sub(this.da).multiplyScalar(this.vera / this.lunga).add(this.da);
    if (this.quanto > 0.002) { // ci si avvicina e si guarda il punto che porta il volto di chi parla al centro di quello che la finestra lascia libero
      if (q) this.meta.set(x + (q.x - x) * 0.6, q.y + 1.6 - (1 - q.cima) * 4.4 * Math.tan((this.camera.fov * Math.PI) / 360), z + (q.z - z) * 0.6); const w = this.quanto; this.prova.set(this.meta.x, y + 1.5, this.meta.z); const oc = this.occhio.set(this.meta.x - Math.sin(this.giro) * 4.4, y + 1.95, this.meta.z - Math.cos(this.giro) * 4.4), l = Math.min(4.42, this.strada(this.prova, oc)); oc.sub(this.prova).multiplyScalar(l / 4.42).add(this.prova); this.a.lerp(oc, w); this.da.lerp(this.meta, w);
    }
    this.a.y = Math.max(this.a.y, this.suolo(this.a.x, this.a.z) + SOPRA);
    this.camera.position.copy(this.a);
    if (this.scossaForza > 0.001 || this.scossa.x > 0.001) {
      /* un colpo si sente come un tonfo, non come un tremolio: poche onde larghe (quattro al secondo), e i colpi più forti non vanno oltre un palmo. Prima erano otto-undici onde al secondo alte 14 cm: a ogni fotogramma l'immagine saltava */
      this.scossaT += dt * 24; const f = 0.13 * Math.tanh(this.scossa.passo(this.scossaForza, dt) * 0.7); this.scossaForza *= Math.exp(-8 * dt);
      this.camera.position.x += Math.sin(this.scossaT * 0.83) * f * 0.7; this.camera.position.y += Math.sin(this.scossaT + 1) * f;
    } else this.scossaT = 0;
    this.camera.lookAt(this.da); if (this.monte.x > 1e-4 && this.quanto < 0.999) {
      const p = this.camera.position, m = Math.tan((this.camera.fov * Math.PI) / 360), ora = Math.atan2(p.y - this.da.y, Math.hypot(p.x - this.da.x, p.z - this.da.z)), piedi = Math.atan2(p.y - y, Math.hypot(p.x - x, p.z - z)) - Math.atan(PIEDI * m), base = Math.min(ora, piano), d = piedi - base;
      const vuole = Math.min(ora, base + (d + Math.sqrt(d * d + 0.004)) / 2, Math.max(base, Math.atan(CIELO * m))); this.camera.rotateX((ora - vuole) * (1 - this.quanto)); }
    if (Math.abs(this.camera.fov - this.campoOra) > 0.01) { this.camera.fov = this.campoOra; this.camera.updateProjectionMatrix(); }
    this.primo = false;
    if (this.affronto) { this.camera.updateMatrixWorld(); this.occhio.set(this.affronto.x, y + 0.6, this.affronto.z).project(this.camera); const via = this.occhio.z > 1 || Math.abs(this.occhio.x) > 0.7 || Math.abs(this.occhio.y) > 0.8; this.quadro.visti++; if (via) { this.quadro.fuori++; this.fuori = true; } }
  }
}
