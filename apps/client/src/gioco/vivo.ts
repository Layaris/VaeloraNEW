// Quello che un mostro fa col corpo tra una mossa e l'altra, sopra le sue animazioni: guarda chi ha davanti, va dalla parte in cui si muove davvero (con la testa ancora sul nemico),
// si piega nelle curve, spinge quando parte e si siede quando frena. Prima chi girava attorno all'eroe galoppava dritto scivolando di lato. Solo disegno: posizioni e tempi restano della simulazione.
import * as THREE from 'three';
import { Morbido, giro } from './continuo.ts';

/** quanto prende ogni osso dello sguardo (g), della curva della schiena (c) e della spinta avanti e indietro (s) */
interface Parte { o: THREE.Object3D; q: THREE.Quaternion; g: number; c: number; s: number }
const DI_4: [string, number, number, number][] = [['lombi', 0, 0.3, 0.5], ['dorso', 0.04, 0.34, 0.5], ['torace', 0.1, 0.3, 0.2], ['collo1', 0.32, 0.12, -0.5], ['collo2', 0.24, 0.06, -0.3], ['testa', 0.3, 0, -0.2]];
const DI_2: [string, number, number, number][] = [['lombi', 0.1, 0.2, 0.5], ['dorso', 0.16, 0.2, 0.5], ['torace', 0.24, 0.2, 0.3], ['collo', 0.22, 0, -0.4], ['testa', 0.28, 0, -0.5]];
const SU = new THREE.Vector3(0, 1, 0), asse = new THREE.Vector3(), p1 = new THREE.Vector3(), s1 = new THREE.Vector3(), padre = new THREE.Quaternion(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
const stringi = (x: number, m: number) => Math.max(-m, Math.min(m, x));
/** quanto ogni animazione lascia girare la testa: chi morde guarda già dove morde, chi ulula guarda il cielo */
const LASCIA: Record<string, number> = { fermo: 0.85, cammina: 1, lato_s: 1, lato_d: 1, trotta: 1, corre: 0.6, colpito: 0.3, fermo2: 0.25, attacca1: 0.3, attacca2: 0.2, attacca3: 0.3, tiro: 0, parata: 0.2 }, PASSI = /^(cammina|trotta|corre|lato_[sd])$/;

export class Vivo {
  private parti: Parte[] = []; private sopra = false; private px = NaN; private pz = 0; private vx = 0; private vz = 0; private vel = 0; private dir = NaN;
  /** di quanto il corpo è girato rispetto a dove guarda: va dove si muove */ private fianco = new Morbido(9); private occhi = new Morbido(8); private curva = new Morbido(10); private spinta = new Morbido(9); private piega = new Morbido(7);
  /** ognuno a modo suo: la testa un po' più alta o più di lato, lo sguardo più pronto o più pigro */ private suo = (Math.random() - 0.5) * 2; private distratto = Math.random() * 6; private quattro: boolean;
  /** dov'è chi ha davanti */ nemico?: () => { x: number; z: number } | undefined;
  /** si muove di traverso rispetto a dove guarda: 1 verso la sua sinistra, -1 verso la destra, 0 no */ traverso = 0; private obliquo = 0; private parte = true;
  /** cammina all'indietro: le zampe vanno al contrario */ indietro = false; /** gira da fermo: le zampe devono fare dei passi */ gira = false;
  constructor(private corpo: THREE.Object3D, perNome: Map<string, THREE.Object3D>, /** le bestie pesanti fanno tutto più piano */ private peso = 1) {
    this.quattro = perNome.has('scapola_s'); for (const [n, g, c, s] of this.quattro ? DI_4 : DI_2) { const o = perNome.get(n); if (o) this.parti.push({ o, q: new THREE.Quaternion(), g, c, s }); }
    corpo.rotation.order = 'YXZ'; this.occhi.w = 7 + this.suo * 1.5; this.fianco.w = 10 / peso;
  }
  /** rimette le ossa come le ha lasciate l'animazione */
  ripristina() { if (!this.sopra) return; this.sopra = false; for (const p of this.parti) p.o.quaternion.copy(p.q); }
  get giro() { return this.corpo.rotation.y; }
  /** è caduto: si scioglie e, con `terra`, si adagia sul pendio dove è finito */
  lascia(dt: number, terra?: (x: number, z: number) => number, radice?: THREE.Object3D) {
    this.gira = this.indietro = false; const c = this.corpo.rotation; let a = 0, b = 0; if (terra && radice) { const { x, z } = radice.position, r = 0.5, nx = (terra(x - r, z) - terra(x + r, z)) / (2 * r), nz = (terra(x, z - r) - terra(x, z + r)) / (2 * r), l = Math.hypot(nx, 1, nz), g = radice.rotation.y + c.y, co = Math.cos(g), se = Math.sin(g); b = Math.asin(stringi((-(nx * co - nz * se)) / l, 0.6)); a = Math.atan2((nx * se + nz * co) / l, 1 / l); }
    const k = 1 - Math.exp(-(terra ? 6 : 9) * dt); c.set(c.x + (a - c.x) * k, terra ? c.y : this.fianco.passo(0, dt), c.z + (b - c.z) * k);
  }
  /** dopo l'animazione e prima della reazione ai colpi. x, z, dir: dove sta e dove guarda; v: quanto va (0 da fermo); ora: che cosa sta facendo; quanto: 0..1, da lontano niente */
  applica(dt: number, x: number, z: number, dir: number, v: number, ora: string, vicino: boolean) {
    if (dt <= 0) return; const k = 1 - Math.exp(-13 * dt); if (Math.hypot(x - this.px, z - this.pz) < 4 && !Number.isNaN(this.px)) { this.vx += ((x - this.px) / dt - this.vx) * k; this.vz += ((z - this.pz) / dt - this.vz) * k; } else { this.vx = this.vz = 0; this.dir = dir; } this.px = x; this.pz = z;
    // dove va davvero, rispetto a dove guarda
    const passo = PASSI.test(ora) && v > 0.4, vero = Math.hypot(this.vx, this.vz); let meta = 0; if (vero > 0.5) { const ora = giro(Math.atan2(this.vx, this.vz) - dir); /* chi riparte da fermo non passa per il verso di prima */ this.obliquo = this.parte ? ora : giro(this.obliquo + giro(ora - this.obliquo) * (1 - Math.exp(-10 * dt))); this.parte = false; const r = Math.abs(this.obliquo), s = Math.sign(this.obliquo), gia = this.traverso === s; this.traverso = r > (gia ? 0.75 : 0.95) && r < (gia ? 2.4 : 2.2) ? s : 0; } else { this.traverso = 0; this.parte = true; }
    if (passo && vero > 0.5 && ora.startsWith('lato')) { this.indietro = false; meta = stringi(giro(Math.atan2(this.vx, this.vz) - dir - (ora === 'lato_s' ? 1 : -1) * Math.PI / 2), 0.7); } else if (passo && vero > 0.5) { let r = giro(Math.atan2(this.vx, this.vz) - dir); const dietro = this.indietro ? 1.75 : 2.2; this.indietro = Math.abs(r) > dietro; if (this.indietro) r = giro(r + Math.PI); meta = stringi(r, 1.35) * Math.min(1, vero / 1.2); } else if (!passo) this.indietro = false;
    const era = this.fianco.x; this.fianco.w = (passo ? 9 : 14) / this.peso; const f = this.fianco.passo(meta, dt); const omega = stringi((giro(dir - this.dir) + (f - era)) / dt, 12); this.dir = dir; this.gira = !passo && Math.abs(omega) > 0.7;
    // la schiena segue la curva, il corpo si inclina verso l'interno, avanti quando frena e indietro quando parte
    const acc = stringi((v - this.vel) / dt, 30); this.vel = v; const curva = this.curva.passo(stringi(omega * 0.085, 0.42), dt), spinta = this.spinta.passo(stringi(acc * -0.012, 0.13), dt), piega = this.piega.passo(passo ? stringi((-vero * omega) / 9.8, 0.2) : 0, dt);
    this.corpo.rotation.set(this.quattro ? spinta * 0.35 : 0, f, piega * (this.quattro ? 0.8 : 1)); if (!vicino) return;
    let cerca = this.suo * 0.06, quanto = 0; const n = this.nemico?.(); if (n) { const dx = n.x - x, dz = n.z - z, d = Math.hypot(dx, dz); quanto = (LASCIA[ora] ?? 0) * Math.max(0, Math.min(1, (13 - d) / 4)); if (d > 0.3) { const a = giro(Math.atan2(dx, dz) - dir - f), tetto = this.quattro ? 1.25 : 1.15; /* di spalle non si torce il collo: guarda avanti */ cerca += Math.abs(a) > 2.5 ? 0 : stringi(a, tetto) * quanto; } }
    // da calmo gli occhi si posano ogni tanto altrove
    if (quanto < 0.5 && ora === 'fermo') { this.distratto += dt; cerca += (1 - quanto) * 0.3 * Math.sin(this.distratto * 0.53) * Math.sin(this.distratto * 0.21 + 1); }
    const occhi = this.occhi.passo(cerca, dt); if (Math.abs(occhi) + Math.abs(curva) + Math.abs(spinta) < 0.002) return;
    this.corpo.updateWorldMatrix(true, true); this.sopra = true; const d = dir + f, ax = Math.sin(d), az = Math.cos(d);
    for (const p of this.parti) { p.q.copy(p.o.quaternion); const g = occhi * p.g + curva * p.c, s = -spinta * p.s; qa.setFromAxisAngle(SU, g); if (Math.abs(s) > 1e-3) qa.multiply(qb.setFromAxisAngle(asse.set(az, 0, -ax), s)); p.o.parent!.matrixWorld.decompose(p1, padre, s1); qb.copy(padre).invert().multiply(qa).multiply(padre); p.o.quaternion.premultiply(qb); }
  }
}
