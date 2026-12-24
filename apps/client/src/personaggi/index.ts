// Personaggi: modello condiviso, tre livelli di dettaglio, strati di animazione, movimento secondario.
import * as THREE from 'three';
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
interface Piede { coscia: THREE.Bone; stinco: THREE.Bone; piede: THREE.Bone; pianta: THREE.Bone; fermo: boolean; dove: THREE.Vector3; scarto: THREE.Vector3; passo: number; alto: number }
let sfasa = 0;
const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), v5 = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion();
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
  private misto: THREE.AnimationMixer; private voci = new Map<string, Voce>(); private corso: Corso | null = null; private inerzia: Inerzia; private taglio = 0; private livelli: THREE.SkinnedMesh[][] = [[], [], []]; private molle: Molle; private piedi: Piede[] = [];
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
    for (const l of this.livelli) for (const m of l) { m.frustumCulled = true; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 2.4); }
    const arma = modello.arma.clone(); this.ossa.get('presa_r')?.add(arma);
    for (const [n, o] of [['base_lama', this.baseLama], ['punta_lama', this.puntaLama]] as const) { const p = arma.getObjectByName(n); (p ?? arma).add(o); }
    this.misto = new THREE.AnimationMixer(this.corpo); const mosse = new Set<string>();
    for (const [n, c] of modello.clip) {
      const f = (k: THREE.AnimationClip) => { const a = this.misto.clipAction(k); a.setLoop(THREE.LoopRepeat, Infinity); a.timeScale = 0; a.enabled = true; a.setEffectiveWeight(0); a.play(); return a; }; for (const k of [...c.sotto.tracks, ...c.sopra.tracks]) mosse.add(k.name.split('.')[0]);
      const giro = c.sotto.tracks.find((k) => k.name === 'pelvis.quaternion') as (THREE.KeyframeTrack & { createInterpolant?: () => THREE.Interpolant }) | undefined; this.voci.set(n, { sotto: f(c.sotto), sopra: f(c.sopra), durata: c.sopra.duration, bacino: giro?.createInterpolant?.() ?? null });
    }
    this.inerzia = new Inerzia([...mosse].map((n) => this.ossa.get(n)!).filter(Boolean), this.ossa.get('pelvis')!);
    for (const l of ['l', 'r']) this.piedi.push({ coscia: this.ossa.get('thigh_' + l)!, stinco: this.ossa.get('calf_' + l)!, piede: this.ossa.get('foot_' + l)!, pianta: this.ossa.get('ball_' + l)!, fermo: false, dove: new THREE.Vector3(), scarto: new THREE.Vector3(), passo: 0, alto: 0 });
    this.molle = new Molle(this.corpo, this.ossa); this.mostra(0); this.componi(0); this.corpo.updateMatrixWorld(true);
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
    if (m < 25) { this.corpo.updateMatrixWorld(true); if (h > 0) this.appoggia(h); this.molle.aggiorna(h); this.dettaglio = true; } else if (this.dettaglio) { this.dettaglio = false; this.molle.azzera(); for (const p of this.piedi) { p.fermo = false; p.scarto.set(0, 0, 0); p.alto = 0; } }
  }
  private dettaglio = false;
  private mostra(n: number) { this.livello = n; this.livelli.forEach((l, i) => l.forEach((m) => (m.visible = i === n))); }

  /** Mette sulle ossa la posa voluta in questo istante: base (fermo, guardia, camminata, corsa) e sopra la mossa in corso. */
  private posa() {
    const w = this.pesi, c = this.corso; for (const a of this.voci.values()) { a.sotto.weight = 0; a.sopra.weight = 0; }
    const sotto = c && !c.soloSopra ? 0 : 1, sopra = c ? 0 : 1;
    for (const n of ['fermo', 'guardia', 'cammina', 'corre'] as const) { const a = this.voci.get(n)!; const u = n === 'fermo' || n === 'guardia' ? (this.t / a.durata) % 1 : this.fase; a.sotto.time = a.sopra.time = u * a.durata; a.sotto.weight = w[n] * sotto; a.sopra.weight = w[n] * sopra; }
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
    const primaVel = this.velMorbida; this.velMorbida += (this.vel - this.velMorbida) * k(this.vel > this.velMorbida ? 16 : 13); const v = this.velMorbida;
    // base: fermo o guardia, camminata, corsa. Camminata e corsa condividono la fase, così i piedi restano d'accordo
    const corre = THREE.MathUtils.smoothstep(v, 2.0, 3.6), muove = THREE.MathUtils.smoothstep(v, 0.08, 0.9), g = THREE.MathUtils.smoothstep(this.guardia, 0, 0.5); const w = this.pesi;
    if (primaVel < 0.08 && v >= 0.08) this.fase = 0.2;       // si parte sempre con il piede sinistro a terra e il destro che va avanti
    w.corre = corre; w.cammina = muove * (1 - corre); const f = 1 - muove; w.guardia += (f * g - w.guardia) * Math.max(k(9), 1 - f); w.guardia = Math.min(w.guardia, f); w.fermo = f - w.guardia;
    const cicli = THREE.MathUtils.lerp(Math.max(0.5, v / VEL_PASSO) / MOSSE.cammina.durata, Math.max(0.55, v / VEL_CORSA) / MOSSE.corre.durata, corre); const prima = this.fase; this.fase = (this.fase + dt * cicli) % 1;
    if (muove > 0.5 && (!this.corso || this.corso.soloSopra)) for (const [u, n] of MOSSE[corre > 0.5 ? 'corre' : 'cammina'].eventi) if ((prima < u && this.fase >= u) || (this.fase < prima && (u > prima || u <= this.fase))) this.evento?.(n);
    if (this.taglio > 0) { this.posa(); this.inerzia.taglia(this.taglio); this.taglio = 0; }
    this.posa(); this.inerzia.applica(dt);
    // si inclina in curva; in partenza si butta avanti, in frenata si siede indietro
    const dir = this.radice.rotation.y; let dd = dir - this.dirPrima; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); this.dirPrima = dir; const libero = !this.corso || this.corso.soloSopra; const vuole = dt > 0 && libero ? THREE.MathUtils.clamp((-dd / dt) * v * 0.010, -0.22, 0.22) : 0; this.piega += (vuole - this.piega) * k(9);
    const acc = dt > 0 && libero ? THREE.MathUtils.clamp((this.vel - this.velPrima) / dt / 50, -1, 1) : 0; this.velPrima = this.vel; this.spinta += ((acc > 0 ? 0.20 : 0.16) * acc - this.spinta) * k(Math.abs(acc) > 0.1 ? 22 : 8); this.corpo.rotation.set(this.spinta, 0, this.piega);
  }

  /** Piedi a terra: quando il disegno dice che un piede è fermo, resta fermo nel mondo anche se il personaggio fa più o meno strada, gira sul posto o sta su un pendio. */
  private appoggia(dt: number) {
    const c = this.corso, pieno = c && !c.soloSopra, sosta = !pieno && this.velMorbida < 0.08, ap = pieno ? MOSSE[c.nome].appoggi : null, tempo = pieno ? c.t / c.scala : 0; const y0 = this.radice.position.y, su = this.suolo, aTerra = !su || y0 - su(this.radice.position.x, this.radice.position.z) < 0.1; let giu = 0;
    this.piedi.forEach((p, i) => {
      const lato = i ? 'r' : 'l'; const giusto = aTerra && (pieno ? !!ap && ap[lato].some(([a, b]) => tempo >= a - 0.012 && tempo <= b) : sosta) && c?.nome !== 'salto'; const ora = v0.setFromMatrixPosition(p.pianta.matrixWorld);
      if (p.passo > 0) { p.passo -= dt; p.scarto.multiplyScalar(Math.exp(-16 * dt)); if (p.passo <= 0) p.fermo = false; }
      else if (giusto) {
        if (!p.fermo) { p.fermo = true; p.dove.copy(ora).add(p.scarto); } p.scarto.set(p.dove.x - ora.x, 0, p.dove.z - ora.z); const l = p.scarto.length();
        if (l > 1.2) { p.scarto.set(0, 0, 0); p.dove.copy(ora); } else if (sosta && l > 0.17 && !this.piedi[1 - i].passo) p.passo = 0.2; else if (l > 0.42) { p.scarto.multiplyScalar(0.42 / l); p.dove.copy(ora).add(p.scarto); }
      } else { p.fermo = false; p.scarto.multiplyScalar(Math.exp(-13 * dt)); }
      const alza = su && aTerra ? THREE.MathUtils.clamp(su(ora.x + p.scarto.x, ora.z + p.scarto.z) - y0, -0.35, 0.35) : 0; p.alto += (alza - p.alto) * (1 - Math.exp(-18 * dt)); giu = Math.min(giu, p.alto);
    });
    if (giu < -0.004) { const b = this.ossa.get('pelvis')!; b.parent!.getWorldQuaternion(qa); b.position.add(v0.set(0, giu, 0).applyQuaternion(qa.invert())); b.updateMatrixWorld(true); }
    for (const p of this.piedi) {
      const salto = p.passo > 0 ? Math.sin(Math.PI * (1 - p.passo / 0.2)) * 0.05 : 0; if (p.scarto.lengthSq() < 1e-6 && Math.abs(p.alto) < 0.004 && giu > -0.004 && salto === 0) continue;
      const meta = new THREE.Vector3().setFromMatrixPosition(p.piede.matrixWorld).add(p.scarto); meta.y += p.alto - giu + salto; gamba(p, meta);
    }
  }
  libera() { this.misto.stopAllAction(); this.misto.uncacheRoot(this.corpo); this.radice.removeFromParent(); for (const l of this.livelli) for (const m of l) m.skeleton.dispose(); }
}
