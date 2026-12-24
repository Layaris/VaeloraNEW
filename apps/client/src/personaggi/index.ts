// Personaggi: modello condiviso, tre livelli di dettaglio, strati di animazione, movimento secondario.
import * as THREE from 'three';
import { clone as clonaScheletro } from 'three/addons/utils/SkeletonUtils.js';
import type { Azione } from '@vaelora/protocol';
import { caricaModello } from '../grafica/carica';
import { MOSSE, type NomeEvento } from './mosse-guerriero';
import { Molle } from './molle';

const DOVE = '/modelli/personaggi/';
const VEL_CORSA = 6.2, VEL_PASSO = 1.3;                   // velocità per cui sono disegnate corsa e camminata, metri al secondo
const SOPRA = /^(spine|clavicle|upperarm|lowerarm|hand|index|middle|ring|pinky|thumb|neck|head)/;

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

interface Voce { sotto: THREE.AnimationAction; sopra: THREE.AnimationAction; durata: number }
interface Strato { nome: string; t: number; durata: number; peso: number; entra: number; esce: number; via: boolean; soloSopra: boolean; dopo: number }
let sfasa = 0;

export class Personaggio {
  readonly radice = new THREE.Group(); readonly puntaLama = new THREE.Object3D(); readonly baseLama = new THREE.Object3D();
  evento?: (nome: NomeEvento) => void;
  readonly ossa = new Map<string, THREE.Bone>();
  private misto: THREE.AnimationMixer; private voci = new Map<string, Voce>(); private strati: Strato[] = []; private livelli: THREE.SkinnedMesh[][] = [[], [], []]; private molle: Molle;
  private azione: Azione = 'fermo'; private vel = 0; private velMorbida = 0; private pesi = { fermo: 1, guardia: 0, cammina: 0, corre: 0 }; private fase = 0; private t = Math.random() * 4; private guardia = 0; private accumulo = 0; private conta = sfasa++; private livello = -1; private dirPrima = 0; private piega = 0; private corpo: THREE.Object3D;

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
    this.misto = new THREE.AnimationMixer(this.corpo);
    for (const [n, c] of modello.clip) {
      const f = (k: THREE.AnimationClip) => { const a = this.misto.clipAction(k); a.setLoop(THREE.LoopRepeat, Infinity); a.timeScale = 0; a.enabled = true; a.setEffectiveWeight(0); a.play(); return a; };
      this.voci.set(n, { sotto: f(c.sotto), sopra: f(c.sopra), durata: c.sopra.duration });
    }
    this.molle = new Molle(this.corpo, this.ossa); this.mostra(0); this.componi(0); this.corpo.updateMatrixWorld(true);
  }

  /** Stato continuo, a ogni fotogramma o quando cambia. Gli stati a colpo singolo partono da soli al cambio. */
  stato(azione: Azione, velocita: number) {
    const prima = this.azione; this.azione = azione; this.vel = velocita; if (azione === prima) return;
    if (azione === 'morto' || azione === 'a_terra') this.mossa('morte', MOSSE.morte.durata);
    else if (prima === 'morto' || prima === 'a_terra') { for (const s of this.strati) if (s.nome === 'morte') { s.via = true; s.esce = 0.45; } }
    if (azione === 'colpito') this.mossa('colpito', MOSSE.colpito.durata); else if (azione === 'schiva') this.mossa('schivata', MOSSE.schivata.durata);
  }

  /** Suona un attacco o un'abilità nella durata voluta. Si può interrompere: la nuova mossa entra in 50 ms. */
  mossa(id: string, durata: number) {
    const nome = this.voci.has(id) ? id : id === 'schiva' ? 'schivata' : 'attacco1'; const d = durata > 0 ? durata : MOSSE[nome].durata;
    const u = this.strati[this.strati.length - 1]; if (u && u.nome === nome && !u.via && u.t < 0.06) return;      // stesso ordine arrivato due volte
    const corre = this.vel > 2.6 && /^attacco[1-4]$|^colpito$/.test(nome);
    this.strati.push({ nome, t: 0, durata: d, peso: 0, entra: 0.05, esce: corre ? 0.10 : 0.16, via: false, soloSopra: corre, dopo: 0 }); if (this.strati.length > 4) this.strati.shift();
    if (nome !== 'morte' && nome !== 'saluto' && nome !== 'salto') this.guardia = 5;
  }
  get mossaInCorso() { const s = this.strati[this.strati.length - 1]; return s && !s.via && s.t < s.durata ? s.nome : null; }

  aggiorna(dt: number, distanzaCamera: number) {
    // livello di dettaglio con un margine, così non balla sul confine
    const l = this.livello, m = distanzaCamera; const nuovo = m < (l === 0 ? 13.5 : 12) ? 0 : m < (l <= 1 ? 34 : 31) ? 1 : 2; if (nuovo !== l) this.mostra(nuovo);
    for (const s of this.strati) this.eventi(s, dt);
    // più è lontano, meno spesso si ricalcola (docs/20.11); il tempo saltato non va perso
    this.accumulo += dt; this.conta++; const ogni = m < 15 ? 0 : m < 30 ? 1 / 30 : m < 60 ? 1 / 15 : 1 / 6; if (this.accumulo < ogni * (0.92 + (this.conta % 3) * 0.05)) return;
    const h = this.accumulo; this.accumulo = 0; this.componi(h);
    if (m < 25) { this.corpo.updateMatrixWorld(true); this.molle.aggiorna(h); this.vicino = true; } else if (this.vicino) { this.vicino = false; this.molle.azzera(); }
  }
  private vicino = false;
  private mostra(n: number) { this.livello = n; this.livelli.forEach((l, i) => l.forEach((m) => (m.visible = i === n))); }
  private eventi(s: Strato, dt: number) {
    if (s.t > s.durata) return; const a = s.t / s.durata; s.t += dt; const b = s.t / s.durata; if (s.via && s.peso < 0.5) return;
    for (const [u, n] of MOSSE[s.nome].eventi) if (u > a && u <= b) this.evento?.(n);
  }
  private componi(dt: number) {
    const k = (v: number) => 1 - Math.exp(-v * dt); this.t += dt; this.guardia = Math.max(0, this.guardia - dt);
    this.velMorbida += (this.vel - this.velMorbida) * k(this.vel > this.velMorbida ? 14 : 11); const v = this.velMorbida;
    // base: fermo o guardia, camminata, corsa. Camminata e corsa condividono la fase, così i piedi restano d'accordo
    const corre = THREE.MathUtils.smoothstep(v, 2.0, 3.6), muove = THREE.MathUtils.smoothstep(v, 0.08, 0.9), g = THREE.MathUtils.smoothstep(this.guardia, 0, 0.5); const w = this.pesi;
    w.corre = corre; w.cammina = muove * (1 - corre); const f = (1 - muove); w.guardia += (f * g - w.guardia) * Math.max(k(9), 1 - f); w.guardia = Math.min(w.guardia, f); w.fermo = f - w.guardia;
    const cicli = THREE.MathUtils.lerp(Math.max(0.5, v / VEL_PASSO) / MOSSE.cammina.durata, Math.max(0.55, v / VEL_CORSA) / MOSSE.corre.durata, corre); const prima = this.fase; this.fase = (this.fase + dt * cicli) % 1;
    if (muove > 0.5 && !this.strati.some((s) => !s.via && !s.soloSopra && s.t < s.durata)) for (const [u, n] of MOSSE[corre > 0.5 ? 'corre' : 'cammina'].eventi) if ((prima < u && this.fase >= u) || (this.fase < prima && (u > prima || u <= this.fase))) this.evento?.(n);
    for (const a of this.voci.values()) { a.sotto.weight = 0; a.sopra.weight = 0; }
    let restaSotto = 1, restaSopra = 1;
    for (let i = this.strati.length - 1; i >= 0; i--) {
      const s = this.strati[i]; const resta = s.nome === 'morte' && !s.via; if (s.t >= s.durata && !resta) s.via = true;
      if (this.vel > 1.5 && !s.soloSopra && s.t > s.durata * 0.62 && !resta) { s.via = true; s.esce = 0.12; }
      s.peso = s.via ? Math.max(0, s.peso - dt / s.esce) : Math.min(1, s.peso + (s.entra > 0 ? dt / s.entra : 1)); const p = s.peso * s.peso * (3 - 2 * s.peso); const a = this.voci.get(s.nome)!; const tempo = Math.min(s.t / s.durata, 0.9995) * a.durata;
      if (p <= 0 && s.via) { this.strati.splice(i, 1); continue; }
      const su = p * restaSopra, giu = s.soloSopra ? 0 : p * restaSotto; if (a.sopra.weight < su) { a.sopra.time = tempo; a.sotto.time = tempo; } a.sopra.weight += su; a.sotto.weight += giu; restaSopra -= su; restaSotto -= giu;
    }
    for (const n of ['fermo', 'guardia', 'cammina', 'corre'] as const) { const a = this.voci.get(n)!; const u = n === 'fermo' || n === 'guardia' ? (this.t / a.durata) % 1 : this.fase; a.sotto.time = a.sopra.time = u * a.durata; a.sotto.weight = w[n] * restaSotto; a.sopra.weight = w[n] * restaSopra; }
    for (const a of this.voci.values()) { a.sotto.enabled = a.sotto.weight > 1e-4; a.sopra.enabled = a.sopra.weight > 1e-4; a.sotto.setEffectiveWeight(a.sotto.weight); a.sopra.setEffectiveWeight(a.sopra.weight); }
    this.misto.update(0);
    // si inclina in curva
    const dir = this.radice.rotation.y; let dd = dir - this.dirPrima; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); this.dirPrima = dir; const vuole = dt > 0 ? THREE.MathUtils.clamp((-dd / dt) * v * 0.010, -0.20, 0.20) : 0; this.piega += (vuole - this.piega) * k(9); this.corpo.rotation.z = this.piega;
  }
  libera() { this.misto.stopAllAction(); this.misto.uncacheRoot(this.corpo); this.radice.removeFromParent(); for (const l of this.livelli) for (const m of l) m.skeleton.dispose(); }
}
