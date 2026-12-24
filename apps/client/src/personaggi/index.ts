// Personaggi: modello condiviso, tre livelli di dettaglio, strati di animazione, movimento secondario.
import * as THREE from 'three';
import { opaco } from './opaco';
import { clone as clonaScheletro } from 'three/addons/utils/SkeletonUtils.js';
import type { Azione } from '@vaelora/protocol';
import { caricaModello } from '../grafica/carica';
import { MOSSE, type NomeEvento } from './mosse-guerriero';
import { Molle } from './molle';

const DOVE = '/modelli/personaggi/';
const VEL_CORSA = MOSSE.corre.vel ?? 6.2, VEL_PASSO = MOSSE.cammina.vel ?? 1.5;      // velocità per cui sono disegnate corsa e camminata, metri al secondo
const SOPRA = /^(spine|clavicle|upperarm|lowerarm|hand|index|middle|ring|pinky|thumb|neck|head|presa)/;

export interface ModelloPersonaggio { id: string; livelli: THREE.Object3D[]; arma: THREE.Object3D; clip: Map<string, { sotto: THREE.AnimationClip; sopra: THREE.AnimationClip }> }
const pronti = new Map<string, Promise<ModelloPersonaggio>>();

/** Scarica una volta sola; tutte le copie condividono geometria, materiali e texture. */
export function caricaPersonaggio(id: 'guerriero'): Promise<ModelloPersonaggio> {
  let p = pronti.get(id);
  if (!p) {
    p = Promise.all([caricaModello(`${DOVE}${id}_l0.glb`), caricaModello(`${DOVE}${id}_l1.glb`), caricaModello(`${DOVE}${id}_l2.glb`), caricaModello(`${DOVE}${id}_mosse.glb`), caricaModello(`${DOVE}sciabola.glb`)]).then(([l0, l1, l2, m, arma]) => {
      const clip = new Map<string, { sotto: THREE.AnimationClip; sopra: THREE.AnimationClip }>();
      for (const c of m.animations) {
        const alto = c.tracks.filter((t) => SOPRA.test(t.name)), basso = c.tracks.filter((t) => !SOPRA.test(t.name));
        clip.set(c.name, { sopra: new THREE.AnimationClip(c.name + '_sopra', c.duration, alto), sotto: new THREE.AnimationClip(c.name + '_sotto', c.duration, basso) });
      }
      for (const g of [l0, l1, l2, arma]) g.scene.traverse((o) => {
        const k = o as THREE.Mesh; if (!k.isMesh) return; k.castShadow = k.receiveShadow = true;
        const mt = k.material as THREE.MeshStandardMaterial; mt.envMapIntensity = 1; if (mt.normalMap) mt.normalScale.set(1, 1); if (mt.aoMap) mt.aoMapIntensity = 1; if (mt.alphaTest > 0) { mt.alphaToCoverage = false; mt.shadowSide = THREE.DoubleSide; }
        opaco(mt);
      });
      return { id, livelli: [l0.scene, l1.scene, l2.scene], arma: arma.scene, clip };
    });
    pronti.set(id, p); p.catch(() => pronti.delete(id));
  }
  return p;
}

interface Voce { sotto: THREE.AnimationAction; sopra: THREE.AnimationAction; durata: number; bacino: THREE.Interpolant | null }
/** La mossa in corso: una sola alla volta. Quello che c'era prima si spegne per inerzia (vedi Inerzia), senza sovrapporre due animazioni. */
interface Corso { nome: string; t: number; durata: number; scala: number; fine: number; soloSopra: boolean; k: number; libera: number }
interface Piede { coscia: THREE.Bone; stinco: THREE.Bone; piede: THREE.Bone; pianta: THREE.Bone; fermo: boolean; dove: THREE.Vector3; scarto: THREE.Vector3; passo: number; dura: number; alto: number; da: THREE.Vector3; pende: THREE.Quaternion; gira: THREE.Quaternion; tacco: number; carico: number; scivola: boolean; perno: boolean; via: number; resto: THREE.Vector3 }
const AVVIO = 0.18, PASSETTO = 0.22, RILASCIO = 0.16, SUOLA = 0.007;      // durata di un passo di assestamento, secondi; altezza a cui l'avampiede tocca terra, metri
let sfasa = 0;
const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), v5 = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion(), qd = new THREE.Quaternion(), eul = new THREE.Euler();
const logaritmo = (q: THREE.Quaternion, v: THREE.Vector3) => { const s = q.w < 0 ? -1 : 1, l = Math.hypot(q.x, q.y, q.z); return l < 1e-7 ? v.set(0, 0, 0) : v.set(q.x, q.y, q.z).multiplyScalar((s * 2 * Math.atan2(l, Math.abs(q.w))) / l); };
const esponente = (v: THREE.Vector3, q: THREE.Quaternion) => { const a = v.length(); if (a < 1e-7) return q.identity(); const s = Math.sin(a / 2) / a; return q.set(v.x * s, v.y * s, v.z * s, Math.cos(a / 2)); };

/**
 * Passaggi per inerzia: quando cambia mossa si parte subito dalla posa nuova e si tiene da parte la differenza con quella vecchia (posizione e velocità
 * di ogni osso), che si spegne in un decimo di secondo. Risposta immediata, nessuno scatto e nessuna media fra due pose lontane.
 */
class Inerzia {
  private q: THREE.Quaternion[]; private uscita: THREE.Quaternion[]; private giro: THREE.Vector3[]; private x: THREE.Vector3[]; private v: THREE.Vector3[]; private p = new THREE.Vector3(); private pu = new THREE.Vector3(); private pv = new THREE.Vector3(); private px = new THREE.Vector3(); private pxv = new THREE.Vector3(); private vivo = false; private pronta = false; rapidita = 30;
  constructor(private ossa: THREE.Bone[], private bacino: THREE.Bone) { const n = ossa.map(() => new THREE.Quaternion()), z = () => ossa.map(() => new THREE.Vector3()); this.q = n; this.uscita = ossa.map(() => new THREE.Quaternion()); this.giro = z(); this.x = z(); this.v = z(); this.leggi(); }
  /** posa voluta, letta dalle ossa appena mosse dalle animazioni */
  leggi() { this.ossa.forEach((o, i) => this.q[i].copy(o.quaternion)); this.p.copy(this.bacino.position); }
  /** rimette la posa voluta sulle ossa: il miscelatore di three scrive solo i valori che cambiano */
  rimetti() { this.ossa.forEach((o, i) => o.quaternion.copy(this.q[i])); this.bacino.position.copy(this.p); }
  /** cambio di mossa: sulle ossa c'è la posa nuova all'istante di prima; dt serve per la sua velocità, letta poi in applica */
  taglia(rapidita: number) {
    if (!this.pronta) return; this.rapidita = rapidita; this.vivo = true;
    this.ossa.forEach((o, i) => { logaritmo(qa.copy(this.uscita[i]).multiply(qb.copy(o.quaternion).invert()), this.x[i]); this.v[i].copy(this.giro[i]).clampLength(0, 14); this.q[i].copy(o.quaternion); }); this.px.copy(this.pu).sub(this.bacino.position); this.pxv.copy(this.pv).clampLength(0, 5); this.p.copy(this.bacino.position); this.primo = true;
  }
  private primo = false;
  applica(dt: number) {
    if (this.primo && dt > 0) { this.primo = false; this.ossa.forEach((o, i) => { logaritmo(qa.copy(o.quaternion).multiply(qb.copy(this.q[i]).invert()), v0); this.v[i].addScaledVector(v0, -1 / dt).clampLength(0, 14); }); this.pxv.addScaledVector(v0.copy(this.bacino.position).sub(this.p), -1 / dt).clampLength(0, 5); }
    this.leggi(); const l = this.rapidita, e = Math.exp(-l * dt); let resto = 0;
    const molla = (x: THREE.Vector3, v: THREE.Vector3) => { v0.copy(v).addScaledVector(x, l).multiplyScalar(dt); v1.copy(v0).multiplyScalar(-l).add(v); x.add(v0).multiplyScalar(e); v.copy(v1).multiplyScalar(e); resto = Math.max(resto, x.lengthSq()); };
    this.ossa.forEach((o, i) => { if (this.vivo) { molla(this.x[i], this.v[i]); o.quaternion.premultiply(esponente(this.x[i], qa)); } if (dt > 0) { logaritmo(qa.copy(o.quaternion).multiply(qb.copy(this.uscita[i]).invert()), this.giro[i]).divideScalar(dt); } this.uscita[i].copy(o.quaternion); });
    if (this.vivo) { molla(this.px, this.pxv); this.bacino.position.add(this.px); } if (dt > 0) this.pv.copy(this.bacino.position).sub(this.pu).divideScalar(dt); this.pu.copy(this.bacino.position); if (resto < 1e-7) this.vivo = false; this.pronta = true;
  }
}

/** Porta la caviglia in un punto muovendo solo anca e ginocchio; il piede tiene il suo orientamento. */
function gamba(p: Piede, meta: THREE.Vector3) {
  const a = v1.setFromMatrixPosition(p.coscia.matrixWorld), b = v2.setFromMatrixPosition(p.stinco.matrixWorld), c = v3.setFromMatrixPosition(p.piede.matrixWorld); p.piede.getWorldQuaternion(qc);
  const l1 = a.distanceTo(b), l2 = b.distanceTo(c), ac = v4.copy(c).sub(a), ab = v5.copy(b).sub(a), lac = ac.length(), lat = THREE.MathUtils.clamp(meta.distanceTo(a), Math.abs(l1 - l2) + 0.05, (l1 + l2) * 0.999); const asse = v0.crossVectors(ac, ab); if (asse.lengthSq() < 1e-9) return; asse.normalize();
  const ang = (x: number, y: number, z: number) => Math.acos(THREE.MathUtils.clamp((x * x + y * y - z * z) / (2 * x * y), -1, 1)); const da = ang(l1, lat, l2) - ang(l1, lac, l2), db = ang(l1, l2, lat) - ang(l1, l2, lac);
  const ruota = (o: THREE.Bone, asseMondo: THREE.Vector3, angolo: number) => { o.parent!.getWorldQuaternion(qa); o.getWorldQuaternion(qb); qb.premultiply(new THREE.Quaternion().setFromAxisAngle(asseMondo, angolo)); o.quaternion.copy(qa.invert()).multiply(qb); o.updateMatrixWorld(true); };
  ruota(p.coscia, asse, da); ruota(p.stinco, asse, db);
  a.setFromMatrixPosition(p.coscia.matrixWorld); c.setFromMatrixPosition(p.piede.matrixWorld).sub(a).normalize(); v4.copy(meta).sub(a).normalize(); const g = new THREE.Quaternion().setFromUnitVectors(c, v4); p.coscia.parent!.getWorldQuaternion(qa); p.coscia.getWorldQuaternion(qb).premultiply(g); p.coscia.quaternion.copy(qa.invert()).multiply(qb); p.coscia.updateMatrixWorld(true);
  p.stinco.getWorldQuaternion(qa); p.piede.quaternion.copy(qa.invert()).multiply(qc); p.piede.updateMatrixWorld(true);
}

export class Personaggio {
  readonly radice = new THREE.Group(); readonly puntaLama = new THREE.Object3D(); readonly baseLama = new THREE.Object3D();
  evento?: (nome: NomeEvento) => void;
  /** altezza del terreno: se c'è, i piedi si posano sui pendii e sui gradini */
  suolo?: (x: number, z: number) => number;
  /** livello di dettaglio più pesante ammesso: 0 tutti, 1 mai il più pesante (qualità bassa) */
  vicino = 0;
  readonly ossa = new Map<string, THREE.Bone>();
  private misto: THREE.AnimationMixer; private voci = new Map<string, Voce>(); private corso: Corso | null = null; private inerzia: Inerzia; private taglio = 0; private livelli: THREE.SkinnedMesh[][] = [[], [], []]; private ombra: THREE.SkinnedMesh[] = []; private molle: Molle; private piedi: Piede[] = [];
  private azione: Azione = 'fermo'; private vel = 0; private velMorbida = 0; private pesi = { fermo: 1, guardia: 0, cammina: 0, corre: 0 }; private fase = 0; private t = Math.random() * 4; private guardia = 0; private accumulo = 0; private conta = sfasa++; private livello = -1; private dirPrima = 0; private piega = 0; private spinta = 0; private velPrima = 0; private corpo: THREE.Object3D;

  constructor(private modello: ModelloPersonaggio) {
    this.corpo = clonaScheletro(modello.livelli[0]); this.radice.add(this.corpo);
    this.corpo.traverse((o) => { if ((o as THREE.Bone).isBone) this.ossa.set(o.name, o as THREE.Bone); if ((o as THREE.SkinnedMesh).isSkinnedMesh) this.livelli[0].push(o as THREE.SkinnedMesh); });
    const dove = this.livelli[0][0].parent!;
    // gli altri livelli usano le stesse ossa: si animano una volta sola
    for (const i of [1, 2]) modello.livelli[i].traverse((o) => {
      const s = o as THREE.SkinnedMesh; if (!s.isSkinnedMesh) return;
      const n = new THREE.SkinnedMesh(s.geometry, s.material); n.position.copy(s.position); n.quaternion.copy(s.quaternion); n.scale.copy(s.scale); n.castShadow = i < 2; n.receiveShadow = i < 2;
      n.bind(new THREE.Skeleton(s.skeleton.bones.map((b) => this.ossa.get(b.name)!), s.skeleton.boneInverses), s.bindMatrix); dove.add(n); this.livelli[i].push(n);
    });
    // l'ombra la fa sempre il livello più leggero: una copia che non si vede, con le stesse ossa
    for (const m of [...this.livelli[2]]) {
      const o = m.material as THREE.MeshStandardMaterial, n = new THREE.SkinnedMesh(m.geometry, new THREE.MeshBasicMaterial({ map: o.map, alphaTest: o.alphaTest, colorWrite: false, depthWrite: false, side: o.side, shadowSide: THREE.DoubleSide }));
      n.position.copy(m.position); n.quaternion.copy(m.quaternion); n.scale.copy(m.scale); n.castShadow = true; n.receiveShadow = false; n.bind(m.skeleton, m.bindMatrix); dove.add(n); this.ombra.push(n);
    }
    for (const l of this.livelli) for (const m of l) m.castShadow = false;
    for (const l of [...this.livelli, this.ombra]) for (const m of l) { m.frustumCulled = true; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 2.4); }
    const arma = modello.arma.clone(); this.ossa.get('presa_r')?.add(arma);
    for (const [n, o] of [['base_lama', this.baseLama], ['punta_lama', this.puntaLama]] as const) { const p = arma.getObjectByName(n); (p ?? arma).add(o); }
    this.misto = new THREE.AnimationMixer(this.corpo); const mosse = new Set<string>();
    for (const [n, c] of modello.clip) {
      const f = (k: THREE.AnimationClip) => { const a = this.misto.clipAction(k); a.setLoop(THREE.LoopRepeat, Infinity); a.timeScale = 0; a.enabled = true; a.setEffectiveWeight(0); a.play(); return a; }; for (const k of [...c.sotto.tracks, ...c.sopra.tracks]) mosse.add(k.name.split('.')[0]);
      const giro = c.sotto.tracks.find((k) => k.name === 'pelvis.quaternion') as (THREE.KeyframeTrack & { createInterpolant?: () => THREE.Interpolant }) | undefined; this.voci.set(n, { sotto: f(c.sotto), sopra: f(c.sopra), durata: c.sopra.duration, bacino: giro?.createInterpolant?.() ?? null });
    }
    this.inerzia = new Inerzia([...mosse].map((n) => this.ossa.get(n)!).filter(Boolean), this.ossa.get('pelvis')!);
    for (const l of ['l', 'r']) this.piedi.push({ coscia: this.ossa.get('thigh_' + l)!, stinco: this.ossa.get('calf_' + l)!, piede: this.ossa.get('foot_' + l)!, pianta: this.ossa.get('ball_' + l)!, fermo: false, dove: new THREE.Vector3(), scarto: new THREE.Vector3(), passo: 0, dura: PASSETTO, alto: 0, da: new THREE.Vector3(), pende: new THREE.Quaternion(), gira: new THREE.Quaternion(), tacco: 0, carico: 1, scivola: false, perno: false, via: 0, resto: new THREE.Vector3() });
    this.molle = new Molle(this.corpo, this.ossa); this.mostra(0); this.componi(0); this.corpo.updateMatrixWorld(true); for (const p of this.piedi) p.tacco = v0.setFromMatrixPosition(p.piede.matrixWorld).y - v1.setFromMatrixPosition(p.pianta.matrixWorld).y;
  }

  /** Stato continuo, a ogni fotogramma o quando cambia. Gli stati a colpo singolo partono da soli al cambio. */
  stato(azione: Azione, velocita: number) {
    const prima = this.azione; this.azione = azione; this.vel = velocita; if (azione === prima) return;
    if (azione === 'morto' || azione === 'a_terra') this.mossa('morte', MOSSE.morte.durata);
    else if ((prima === 'morto' || prima === 'a_terra') && this.corso?.nome === 'morte') this.smetti(7);
    if (azione === 'colpito') this.mossa('colpito', MOSSE.colpito.durata); else if (azione === 'schiva') this.mossa('schivata', MOSSE.schivata.durata);
  }

  /**
   * Suona un attacco o un'abilità nella durata voluta, a partire da questo fotogramma. Oltre la durata continua la coda (il rientro in guardia), che ogni comando
   * o il movimento interrompono. k: quanta della strada disegnata il gioco percorre davvero (0..1); i piedi si correggono da soli.
   */
  mossa(id: string, durata: number, k = 1) {
    const nome = this.voci.has(id) ? id : id === 'schiva' ? 'schivata' : 'attacco1', dati = MOSSE[nome], d = durata > 0 ? durata : dati.durata, c = this.corso;
    if (c && c.nome === nome && c.t < 0.06) return;      // stesso ordine arrivato due volte
    const scala = d / dati.durata; this.chiudiScia(); let libera = 0.66; for (const [u, n] of dati.eventi) if (n === 'colpo') libera = Math.max(libera, u + 0.1); if (nome === 'carica_leone' || nome === 'schivata') libera = 1;
    this.spinge = 0; this.corso = { nome, t: 0, durata: d, scala, fine: d + (dati.coda ?? 0) * scala, soloSopra: this.vel > 2.6 && /^attacco|^colpito$/.test(nome), k, libera };
    this.taglio = nome === 'morte' ? 18 : nome === 'saluto' ? 10 : 34; if (nome !== 'morte' && nome !== 'saluto' && nome !== 'salto') this.guardia = 5;
  }
  private spinge = 0; private velVista = 0; private scia = false;
  private chiudiScia() { if (this.scia) { this.scia = false; this.evento?.('scia_fine'); } }
  private smetti(rapidita: number) { this.chiudiScia(); this.corso = null; this.taglio = rapidita; }
  get mossaInCorso() { const c = this.corso; return c && c.t < c.durata ? c.nome : null; }

  aggiorna(dt: number, distanzaCamera: number) {
    // livello di dettaglio con un margine, così non balla sul confine
    const l = this.livello, m = distanzaCamera; const nuovo = Math.max(this.vicino, m < (l === 0 ? 13.5 : 12) ? 0 : m < (l <= 1 ? 34 : 31) ? 1 : 2); if (nuovo !== l) this.mostra(nuovo);
    // più è lontano, meno spesso si ricalcola (docs/20.11); il tempo saltato non va perso
    this.accumulo += dt; this.conta++; const ogni = m < 15 ? 0 : m < 30 ? 1 / 30 : m < 60 ? 1 / 15 : 1 / 6; if (this.accumulo < ogni * (0.92 + (this.conta % 3) * 0.05)) return;
    const h = this.accumulo; this.accumulo = 0; this.componi(h);
    if (m < 25) { this.radice.updateMatrixWorld(true); if (h > 0) this.appoggia(h); this.molle.aggiorna(h); this.dettaglio = true; } else if (this.dettaglio) { this.dettaglio = false; this.molle.azzera(); for (const p of this.piedi) { p.fermo = false; p.scarto.set(0, 0, 0); p.alto = 0; } }
  }
  private dettaglio = false; private arresto = false; private cala = 0; private calaV = 0; private spintaV = 0; private avvio = 0; private muove = 0; private corsa = 0;
  private mostra(n: number) { this.livello = n; this.livelli.forEach((l, i) => l.forEach((m) => (m.visible = i === n))); for (const m of this.ombra) m.visible = n < 2; }

  /** Mette sulle ossa la posa voluta in questo istante: base (fermo, guardia, camminata, corsa) e sopra la mossa in corso. */
  private posa() {
    const w = this.pesi, c = this.corso; for (const a of this.voci.values()) { a.sotto.weight = 0; a.sopra.weight = 0; }
    const sotto = c && !c.soloSopra ? 0 : 1, sopra = c ? 0 : 1;
    for (const n of ['fermo', 'guardia', 'cammina', 'corre'] as const) { const a = this.voci.get(n)!; const u = n === 'fermo' || n === 'guardia' ? (this.t / a.durata) % 1 : this.fase; a.sotto.time = a.sopra.time = u * a.durata; const s = n === 'cammina' || n === 'corre' ? this.salita : 0, q = w[n] * (1 - Math.abs(s)); a.sotto.weight = q * sotto; a.sopra.weight = q * sopra;
      if (s !== 0) { const b = this.voci.get(n + (s > 0 ? '_su' : '_giu'))!; b.sotto.time = b.sopra.time = u * b.durata; b.sotto.weight = w[n] * Math.abs(s) * sotto; b.sopra.weight = w[n] * Math.abs(s) * sopra; } }
    const v = c && this.voci.get(c.nome)!; const tempo = c && v ? Math.min(c.t / c.scala, v.durata * 0.9995) : 0; if (c && v) { v.sotto.time = v.sopra.time = tempo; v.sopra.weight = 1; v.sotto.weight = 1 - sotto; }
    for (const a of this.voci.values()) { a.sotto.enabled = a.sotto.weight > 1e-4; a.sopra.enabled = a.sopra.weight > 1e-4; a.sotto.setEffectiveWeight(a.sotto.weight); a.sopra.setEffectiveWeight(a.sopra.weight); }
    this.inerzia.rimetti(); this.misto.update(0);
    // colpo in corsa: le gambe corrono, il busto tiene il più possibile la direzione disegnata nel colpo
    if (c?.soloSopra && v?.bacino) {
      const r = v.bacino.evaluate(tempo) as unknown as number[]; const b = this.ossa.get('pelvis')!, s = this.ossa.get('spine_01')!; qa.copy(b.quaternion).invert().multiply(qb.set(r[0], r[1], r[2], r[3]).normalize());
      const y = 2 * Math.atan2(qa.y, qa.w), giro = Math.atan2(Math.sin(y), Math.cos(y)), resta = 0.6 * Math.tanh(giro / 0.6); qb.setFromAxisAngle(v0.set(0, 1, 0), -giro); qa.multiply(qb).slerp(qc.identity(), 0.35).multiply(qb.setFromAxisAngle(v0, resta)); s.quaternion.premultiply(qa);
    }
  }
  private componi(dt: number) {
    const k = (v: number) => 1 - Math.exp(-v * dt); if (this.taglio > 0) { this.posa(); this.inerzia.taglia(this.taglio); this.taglio = 0; }
    this.t += dt; this.guardia = Math.max(0, this.guardia - dt); const c = this.corso;
    if (c) {
      const a = c.t / c.durata; c.t += dt; const b = c.t / c.durata; for (const [u, n] of MOSSE[c.nome].eventi) if (u > a && u <= b) { if (n === 'scia_inizio') this.scia = true; else if (n === 'scia_fine') this.scia = false; this.evento?.(n); }
      // il giocatore vuole muoversi: velocità che tiene, non quella che resta dopo uno scatto
      this.spinge = this.vel > (c.t < c.durata ? 1.5 : 0.6) && this.vel < 9 && this.vel > this.velVista - 0.15 ? this.spinge + dt : 0; this.velVista = this.vel;
      const via = c.soloSopra ? c.t > c.durata * 0.86 : this.spinge > 0.045 && c.t > c.durata * c.libera;
      if (c.nome === 'morte') { if (c.t > c.fine) c.t = c.fine; } else if (c.t >= c.fine || via) { this.smetti(c.t >= c.fine && !via ? 9 : 20); this.pesi.guardia = 1; this.pesi.fermo = 0; }
    }
    // si ferma di colpo: niente sfumatura tra corsa e sosta (i piedi pattinerebbero). Si taglia sulla posa ferma, il piede più basso resta dov'è e l'altro lo raggiunge con un passo
    this.arresto = !c && dt > 0 && this.vel < 0.25 && this.velMorbida > 0.9; if (this.arresto) { this.velMorbida = 0; this.taglio = Math.max(this.taglio, 14); this.pesi.guardia = this.guardia > 0 ? 1 : 0; this.calaV = 0.85; }      // il peso arriva: le ginocchia cedono un attimo e tornano su
    if (dt > 0) { this.calaV += (-170 * this.cala - 19 * this.calaV) * Math.min(dt, 1 / 30); this.cala = THREE.MathUtils.clamp(this.cala + this.calaV * Math.min(dt, 1 / 30), -0.02, 0.09); if (c && !c.soloSopra) this.cala *= Math.exp(-14 * dt); }
    const primaVel = this.velMorbida; this.velMorbida += (this.vel - this.velMorbida) * k(this.vel > this.velMorbida ? 16 : 13); const v = this.velMorbida;
    // base: fermo o guardia, camminata, corsa. Camminata e corsa condividono la fase, così i piedi restano d'accordo
    const parte = primaVel < 0.08 && v >= 0.08; if (this.arresto) this.muove = this.corsa = 0; if (parte) { this.muove = 1; this.corsa = 0; this.taglio = Math.max(this.taglio, 13); }
    this.corsa += (THREE.MathUtils.smoothstep(v, 2.0, 3.6) - this.corsa) * k(15); if (this.avvio <= 0 && !parte) this.muove += (THREE.MathUtils.smoothstep(v, 0.08, 0.9) - this.muove) * k(15); if (v < 0.02) this.muove = Math.min(this.muove, v < 0.004 ? 0 : this.muove);
    const corre = this.corsa, muove = this.muove, g = THREE.MathUtils.smoothstep(this.guardia, 0, 0.5); const w = this.pesi;
    if (parte) { this.fase = 0.07; this.avvio = AVVIO; }       // si parte sempre dalla spinta: piede sinistro piantato, il destro che va avanti
    w.corre = corre; w.cammina = muove * (1 - corre); const f = 1 - muove; w.guardia += (f * g - w.guardia) * Math.max(k(9), 1 - f); w.guardia = Math.min(w.guardia, f); w.fermo = f - w.guardia;
    // la pendenza lungo la strada sceglie il modo di andare: in salita busto al monte, passi corti e ginocchia alte; in discesa busto dritto, passi corti che frenano
    if (this.suolo && dt > 0) { const x = this.radice.position.x, z = this.radice.position.z, a = this.radice.rotation.y, sx = Math.sin(a) * 0.55, sz = Math.cos(a) * 0.55, p = this.livello < 2 ? (this.suolo(x + sx, z + sz) - this.suolo(x - sx, z - sz)) / 1.1 : 0; this.salita += (Math.sign(p) * THREE.MathUtils.clamp((Math.abs(p) - 0.04) / 0.26, 0, 1) - this.salita) * k(7); if (Math.abs(this.salita) < 1e-3) this.salita = 0; }
    const cicli = THREE.MathUtils.lerp(Math.max(0.5, v / VEL_PASSO) / this.misura('cammina', (m) => m.durata), Math.max(0.55, v / VEL_CORSA) / this.misura('corre', (m) => m.durata), corre); const prima = this.fase; this.fase = (this.fase + dt * cicli) % 1;
    if (muove > 0.5 && (!this.corso || this.corso.soloSopra)) for (const [u, n] of MOSSE[corre > 0.5 ? 'corre' : 'cammina'].eventi) if ((prima < u && this.fase >= u) || (this.fase < prima && (u > prima || u <= this.fase))) this.evento?.(n);
    if (this.taglio > 0) { this.posa(); this.inerzia.taglia(this.taglio); this.taglio = 0; }
    this.posa(); this.inerzia.applica(dt); this.varia(muove);
    // si inclina in curva; in partenza si butta avanti, in frenata si siede indietro
    const dir = this.radice.rotation.y; let dd = dir - this.dirPrima; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); this.dirPrima = dir; const libero = !this.corso || this.corso.soloSopra; const vuole = dt > 0 && libero ? THREE.MathUtils.clamp((-dd / dt) * v * 0.021, -0.22, 0.22) : 0; this.piega += (vuole - this.piega) * k(9);
    const acc = dt > 0 && libero ? THREE.MathUtils.clamp((this.vel - this.velPrima) / dt / 50, -1, 1) : 0; this.velPrima = this.vel; // molla: in frenata si siede indietro, poi il peso passa avanti e torna
    const meta = (acc > 0 ? 0.20 : 0.17) * acc, r = Math.abs(acc) > 0.1 ? 24 : 11, h = Math.min(dt, 1 / 30); this.spintaV += (r * r * (meta - this.spinta) - (Math.abs(acc) > 0.1 ? 1.9 : 1.0) * r * this.spintaV) * h; this.spinta += this.spintaV * h; this.corpo.rotation.set(this.spinta, 0, this.piega);
  }

  /** Vivo anche nella ripetizione: respiro e piccole differenze fra un passo e l'altro, con onde lente che non tornano mai insieme. I piedi non ne risentono: si muovono solo busto e testa. */
  private varia(muove: number) {
    if (this.livello > 0 || (this.corso && !this.corso.soloSopra)) return; const t = this.t, f = this.velMorbida > 3 ? 11 : 4.2, g = Math.PI / 180, s = Math.sin; const gira = (n: string, x: number, y: number, z: number) => { const o = this.ossa.get(n); if (o) o.quaternion.multiply(qa.setFromEuler(eul.set(x * g, y * g, z * g))); };
    const x = muove * (0.9 * s(t * 1.31) + 0.6 * s(t * 2.17 + 1)) + 0.8 * s(t * f * 0.5), y = muove * (1.3 * s(t * 0.83 + 2) + 0.9 * s(t * 1.93)), z = muove * (0.8 * s(t * 1.07 + 4) + 0.5 * s(t * 2.41));
    gira('spine_02', x, y, z); gira('neck_01', -0.6 * x, -0.7 * y, -0.6 * z); gira('head', 0.5 * muove * s(t * 0.71 + 3), 1.6 * muove * s(t * 0.47 + 1), 0); gira('upperarm_l', 1.4 * muove * s(t * 1.57), 0, 1.4 * muove * s(t * 1.13 + 2)); gira('upperarm_r', 0.8 * muove * s(t * 1.41 + 1), 0, 0.8 * muove * s(t * 0.97));
  }

  /** Piedi a terra: quando il disegno dice che un piede è fermo, resta fermo nel mondo anche se il personaggio fa più o meno strada, gira sul posto o sta su un pendio. */
  private quota = 0; private giuOra = 0;
  /** pendenza lungo la strada: 1 salita piena, -1 discesa piena, 0 piano */
  private salita = 0;
  /** un numero della camminata o della corsa, mescolato con la versione da salita o da discesa */
  private misura(n: 'cammina' | 'corre', f: (m: (typeof MOSSE)[string]) => number) { const a = f(MOSSE[n]), s = this.salita; return s === 0 ? a : a + (f(MOSSE[n + (s > 0 ? '_su' : '_giu')]) - a) * Math.abs(s); }
  private appoggia(dt: number) {
    const c = this.corso, pieno = c && !c.soloSopra, sosta = !pieno && this.velMorbida < 0.08, corsa = this.pesi.corre / Math.max(1e-3, this.pesi.corre + this.pesi.cammina), ta0 = MOSSE.cammina.terra![0], tb0 = MOSSE.corre.terra![0], ta1 = this.misura('cammina', (m) => m.terra![1]), tb1 = this.misura('corre', (m) => m.terra![1]), da = ta0 + (tb0 - ta0) * corsa + 0.02 - 0.012 * corsa, per = ta1 + (tb1 - ta1) * corsa - 0.015 + 0.010 * corsa - da, ap = pieno ? MOSSE[c.nome].appoggi : null, tempo = pieno ? c.t / c.scala : 0; const y0 = this.radice.position.y, su = this.suolo, aTerra = !su || y0 - su(this.radice.position.x, this.radice.position.z) < 0.1; let giu = 0; const sale = Math.abs(y0 - this.quota) < 0.3 ? y0 - this.quota : 0; this.quota = y0;
    this.avvio = pieno ? 0 : Math.max(0, this.avvio - dt);
    if (this.arresto) { const h = this.piedi.map((p) => v0.setFromMatrixPosition(p.pianta.matrixWorld).y), alto = h[0] > h[1] ? 0 : 1; this.piedi.forEach((p, i) => { if (i === alto) this.passetto(p, 0.32); else p.passo = 0; }); }      // il piede alto arriva quando la posa si è già calmata, quello a terra non si muove
    this.piedi.forEach((p, i) => {
      const lato = i ? 'r' : 'l'; const giusto = aTerra && (pieno ? !!ap && ap[lato].some(([a, b]) => tempo >= a - 0.012 && tempo <= b) : sosta || (this.avvio > 0 && !i) || (this.avvio <= 0 && ((((this.fase + (i ? 0.5 : 0) - da) % 1) + 1) % 1) < per)) && c?.nome !== 'salto'; const ora = v0.setFromMatrixPosition(p.pianta.matrixWorld);
      if (p.passo > 0 && !sosta && !p.perno) p.passo = 0;
      if (p.passo > 0) { p.passo = Math.max(0, p.passo - dt); const u = Math.min(1, (1 - p.passo / p.dura) / 0.8);      // nell'ultimo tratto il piede scende dritto: il punto d'arrivo è già scelto
        if (u < 1) p.scarto.set(p.da.x - ora.x, 0, p.da.z - ora.z).multiplyScalar(1 - u * u * (3 - 2 * u)); else { if (!p.fermo) { p.fermo = true; p.scivola = false; p.dove.copy(ora); } p.scarto.set(p.dove.x - ora.x, 0, p.dove.z - ora.z); } if (p.passo <= 0) { p.via = 0; p.resto.set(0, 0, 0); } }
      else if (giusto) {
        if (!p.fermo) { p.fermo = true; p.scivola = false; p.dove.copy(ora).add(p.scarto); } if (p.scivola) { p.scarto.multiplyScalar(Math.exp(-13 * dt)); if (p.scarto.lengthSq() < 1e-4) { p.scivola = false; p.dove.copy(ora).add(p.scarto); } } else p.scarto.set(p.dove.x - ora.x, 0, p.dove.z - ora.z); const l = p.scarto.length();
        // troppo lontano per restare incollato: da fermo fa un passo; trascinato da uno slancio, scivola con il corpo
        if (l > 1.2) { p.scarto.set(0, 0, 0); p.dove.copy(ora); } else if (sosta && l > 0.17 && !this.piedi[1 - i].passo) this.passetto(p); else if (l > 0.45) { if (pieno) p.scivola = true; else { this.passetto(p, 0.17); p.perno = true; } }      // girandosi di colpo il piede rimasto indietro fa un passo, non striscia
      } else {      // si stacca: la distanza rimasta si recupera in aria, alzando il piede quanto serve
        if (p.fermo) { p.fermo = false; p.via = RILASCIO; p.resto.copy(p.scarto); } p.via = Math.max(0, p.via - dt); const u = 1 - p.via / RILASCIO; p.scarto.copy(p.resto).multiplyScalar(1 - u * u * (3 - 2 * u)); if (p.via <= 0) p.resto.set(0, 0, 0);
      }
      // il peso si prepara poco prima dell'appoggio
      const alza = su && aTerra ? THREE.MathUtils.clamp(su(ora.x + p.scarto.x, ora.z + p.scarto.z) - y0, -0.35, 0.35) : 0; if (p.fermo) p.alto -= sale;      // il piede a terra resta alla sua quota nel mondo mentre il corpo sale o scende
      p.alto += (alza - p.alto) * (1 - Math.exp(-(alza > p.alto || p.fermo ? 45 : 28) * dt)); const arriva = !pieno && (((da - this.fase - (i ? 0.5 : 0)) % 1) + 2) % 1 < 0.13; p.carico += ((p.fermo || p.passo > 0 || arriva ? 1 : 0.15) - p.carico) * (1 - Math.exp(-(p.fermo || arriva ? 26 : 12) * dt)); this.pianta(p, ora, dt, !!su && aTerra); if (p.alto < -0.004) {      // il bacino scende solo quanto serve perché la gamba che porta peso arrivi a terra: in salita quella dietro si distende e spinge, in discesa quella davanti resta morbida
        const a = v1.setFromMatrixPosition(p.coscia.matrixWorld), g = v2.setFromMatrixPosition(p.stinco.matrixWorld), c2 = v3.setFromMatrixPosition(p.piede.matrixWorld), L = a.distanceTo(g) + g.distanceTo(c2), lim = Math.max(Math.min(a.distanceTo(c2), L * 0.998), L * (this.salita >= 0 ? 0.985 : 0.965)), m = v4.copy(c2).sub(ora).applyQuaternion(p.gira).add(ora).add(p.scarto);
        giu = Math.min(giu, Math.max(p.alto - 0.12, m.y + p.alto + Math.sqrt(Math.max(0.05, lim * lim - (m.x - a.x) ** 2 - (m.z - a.z) ** 2)) - a.y) * p.carico);
      }
    });
    this.giuOra = giu < this.giuOra ? giu : this.giuOra + (giu - this.giuOra) * (1 - Math.exp(-20 * dt)); giu = this.giuOra - Math.max(0, this.cala);
    if (giu < -0.004) { const b = this.ossa.get('pelvis')!; b.parent!.getWorldQuaternion(qa); b.position.add(v0.set(0, giu, 0).applyQuaternion(qa.invert())); b.updateMatrixWorld(true); }
    for (const p of this.piedi) {
      const salto = (this.avvio > 0 && p === this.piedi[1] ? Math.sin(Math.PI * (1 - this.avvio / AVVIO)) * 0.07 : 0) + (p.passo > 0 ? Math.sin(Math.PI * (1 - p.passo / p.dura)) ** 0.7 * (0.05 + 0.10 * Math.min(0.5, p.scarto.length())) : !p.fermo && p.via > 0 ? Math.sin(Math.PI * (1 - p.via / RILASCIO)) ** 0.6 * Math.min(0.05, Math.max(pieno && tempo < 0.2 ? 0.03 : 0, p.resto.length() * 0.3)) : 0) + Math.max(0, aTerra && c?.nome !== 'morte' ? SUOLA + y0 + giu - v0.setFromMatrixPosition(p.pianta.matrixWorld).y : 0); if (p.scarto.lengthSq() < 1e-6 && Math.abs(p.alto) < 0.004 && giu > -0.004 && salto === 0 && Math.abs(p.pende.w) > 0.99996) continue;
      // la suola segue la pendenza: il piede gira attorno alla pianta, che resta dov'è
      const meta = new THREE.Vector3().setFromMatrixPosition(p.piede.matrixWorld), perno = v1.setFromMatrixPosition(p.pianta.matrixWorld); meta.sub(perno).applyQuaternion(p.gira).add(perno).add(p.scarto); meta.y += p.alto - giu + salto; gamba(p, meta);
      if (Math.abs(p.pende.w) < 0.99999) { p.piede.getWorldQuaternion(qb); p.pianta.getWorldQuaternion(qd).premultiply(p.pende); qb.premultiply(p.gira); p.stinco.getWorldQuaternion(qa); p.piede.quaternion.copy(qa.invert()).multiply(qb); p.pianta.quaternion.copy(qb.invert()).multiply(qd); p.piede.updateMatrixWorld(true); }
    }
  }
  /** quanto è inclinato il terreno sotto il piede, lisciato: serve a girare la suola */
  private pianta(p: Piede, dove: THREE.Vector3, dt: number, si: boolean) {
    qd.identity(); if (si && this.livello <= 0) { const su = this.suolo!, x = dove.x + p.scarto.x, z = dove.z + p.scarto.z, r = 0.11, gx = (su(x + r, z) - su(x - r, z)) / (2 * r), gz = (su(x, z + r) - su(x, z - r)) / (2 * r); v1.set(-gx, 1, -gz).normalize(); v1.y = Math.max(v1.y, 0.82); v1.normalize(); qd.setFromUnitVectors(v2.set(0, 1, 0), v1); }
    p.pende.slerp(qd, 1 - Math.exp(-16 * dt)); p.gira.identity().slerp(p.pende, 1 - THREE.MathUtils.smoothstep(v1.setFromMatrixPosition(p.piede.matrixWorld).y - v2.setFromMatrixPosition(p.pianta.matrixWorld).y - p.tacco, 0.015, 0.075));      // quando il tallone si stacca resta inclinata solo la punta: il piede spinge
  }
  /** un passo breve: il piede lascia il punto dov'è e va dove lo vuole la posa */
  private passetto(p: Piede, dura = PASSETTO) { p.passo = p.dura = dura; p.perno = p.fermo = false; p.da.setFromMatrixPosition(p.pianta.matrixWorld).add(p.scarto); }
  libera() { this.misto.stopAllAction(); this.misto.uncacheRoot(this.corpo); this.radice.removeFromParent(); for (const l of this.livelli) for (const m of l) m.skeleton.dispose(); }
}
