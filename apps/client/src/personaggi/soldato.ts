// I soldati del Borgo che camminano e combattono: corpo e colori della guardia, mosse loro in un file a parte (paesani_soldato_mosse.glb).
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { Azione } from '@vaelora/protocol';
import type { Corpo } from '../gioco/creatura.ts';
import { caricaModello } from '../grafica/carica.ts';
import { DOVE, preparaMateriale } from './paesani.ts';

/** Colore degli abiti delle due varianti: il primo tiene il blu della guardia, il secondo è di panno più caldo. */
const TINTE = [0xffffff, 0xe2b48c], SCALE = [1, 0.965];
/** Fin dove arriva ogni livello di dettaglio, in metri dalla camera. */
const LIVELLI = [8, 17, 34], CICLI = new Set(['fermo', 'cammina', 'corre']);
/** A che velocità (metri al secondo) il passo di ogni ciclo tocca terra senza scivolare. */
const PASSO: Record<string, number> = { cammina: 1.3, corre: 4.2 };
const DISTESO = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -1.5), DRITTO = new THREE.Quaternion();

/** Quanto ogni lembo della gonna segue la coscia che gli sta sotto: davanti quella più avanti, dietro quella più indietro, ai lati la sua. */
const SEGUE = { gonna_f: 1.0, gonna_l: 0.92, gonna_d: 0.75, gonna_r: 0.92 } as const;
/** La stoffa della gonna accompagna le cosce: nell'affondo il lembo davanti sale col ginocchio e non viene bucato. */
class Gonna {
  private lembi: { o: THREE.Object3D; puro: THREE.Quaternion; nome: keyof typeof SEGUE; toccato: boolean }[] = []; private gambe: { coscia: THREE.Object3D; polpaccio: THREE.Object3D; riposo: THREE.Vector3; q: THREE.Quaternion; avanti: number }[] = []; private fronte = new THREE.Vector3();
  private static v = new THREE.Vector3(); private static q = new THREE.Quaternion(); private static i = new THREE.Quaternion();
  constructor(m: THREE.SkinnedMesh) {
    const ossa = m.skeleton.bones, nato = (n: string) => m.skeleton.boneInverses[ossa.findIndex((o) => o.name === n)]?.clone().invert(), trova = (n: string) => ossa.find((o) => o.name === n), bacino = nato('pelvis'); if (!bacino) return; const dentro = bacino.clone().invert();
    this.fronte.set(0, 0, 1).transformDirection(dentro); const posto = (n: string) => new THREE.Vector3().setFromMatrixPosition(nato(n)!).applyMatrix4(dentro);
    for (const l of ['l', 'r']) { const coscia = trova(`thigh_${l}`), polpaccio = trova(`calf_${l}`); if (!coscia || !polpaccio || coscia.parent?.name !== 'pelvis') return; this.gambe.push({ coscia, polpaccio, riposo: posto(`calf_${l}`).sub(posto(`thigh_${l}`)).normalize(), q: new THREE.Quaternion(), avanti: 0 }); }
    for (const nome of Object.keys(SEGUE) as (keyof typeof SEGUE)[]) { const o = trova(nome); if (o?.parent?.name === 'pelvis') this.lembi.push({ o, puro: new THREE.Quaternion(), nome, toccato: false }); }
  }
  /** La stoffa nasce per ondeggiare appena, legata al bacino quasi fino all'orlo: qui si scioglie subito sotto la cintura, così copre la coscia anche in alto. Una volta sola per modello. */
  static sciogli(m: THREE.SkinnedMesh) {
    const g = m.geometry, si = g.getAttribute('skinIndex'), sw = g.getAttribute('skinWeight'); if (g.userData.sciolta || !si || !sw) return; g.userData.sciolta = true; const lembi = new Set(m.skeleton.bones.flatMap((o, i) => (o.name in SEGUE ? [i] : []))), bacino = m.skeleton.bones.findIndex((o) => o.name === 'pelvis');
    for (let v = 0; v < sw.count; v++) {
      let s = 0, p = -1; for (let k = 0; k < 4; k++) { const i = si.getComponent(v, k); if (sw.getComponent(v, k) <= 0) continue; if (lembi.has(i)) s += sw.getComponent(v, k); else if (i === bacino) p = k; }
      if (s < 0.01 || p < 0) continue; const b = sw.getComponent(v, p), t = s + b, n = Math.min(t, t * (1 - Math.pow(1 - Math.min(1, s / t / 0.86), 3))); for (let k = 0; k < 4; k++) if (lembi.has(si.getComponent(v, k))) sw.setComponent(v, k, (sw.getComponent(v, k) * n) / s); sw.setComponent(v, p, t - n);
    }
    sw.needsUpdate = true;
  }
  /** Prima delle mosse: la gonna torna come la vuole l'animazione. */
  rimetti() { for (const l of this.lembi) if (l.toccato) { l.o.quaternion.copy(l.puro); l.toccato = false; } }
  segui() {
    if (this.gambe.length < 2) return; const { v, q, i } = Gonna;
    for (const g of this.gambe) { v.copy(g.polpaccio.position).applyQuaternion(g.coscia.quaternion).normalize(); g.q.setFromUnitVectors(g.riposo, v); g.avanti = v.dot(this.fronte) - g.riposo.dot(this.fronte); }
    const [s, d] = this.gambe, k = THREE.MathUtils.smoothstep(d.avanti - s.avanti, -0.25, 0.25);
    for (const l of this.lembi) {
      if (l.nome === 'gonna_l') q.copy(s.q); else if (l.nome === 'gonna_r') q.copy(d.q); else q.copy(s.q).slerp(d.q, l.nome === 'gonna_f' ? k : 1 - k);
      l.puro.copy(l.o.quaternion); l.toccato = true; l.o.quaternion.premultiply(i.identity().slerp(q, SEGUE[l.nome]));
    }
  }
}

class Soldato implements Corpo {
  readonly radice = new THREE.Group(); readonly altezza: number; readonly lungo = 0.75;
  private corpo: THREE.Object3D; private gonna: Gonna; private misto: THREE.AnimationMixer; private clip = new Map<string, THREE.AnimationAction>(); private maglia!: THREE.SkinnedMesh; private mat: THREE.MeshStandardMaterial;
  private ora = ''; private una = 0; private resto = 0; private livello = 0; private lampo = 0; private morto = false; private giu = 0; private colpi = 0;
  constructor(modello: THREE.Object3D, mosse: THREE.AnimationClip[], trame: THREE.Object3D, variante: number) {
    const v = ((variante % TINTE.length) + TINTE.length) % TINTE.length; this.corpo = clone(modello); this.corpo.scale.multiplyScalar(SCALE[v]); this.altezza = 1.86 * SCALE[v]; this.radice.name = 'soldato_borgo'; this.radice.add(this.corpo); this.mat = preparaMateriale(trame, TINTE[v]);
    this.corpo.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) this.maglia = o as THREE.SkinnedMesh; }); Gonna.sciogli(this.maglia); this.gonna = new Gonna(this.maglia); const m = this.maglia, livelli = m.userData.livelli as [number, number][];
    m.material = this.mat; m.castShadow = m.receiveShadow = true; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 2.6);
    // stessi vertici, altri triangoli: il livello è un pezzo dell'indice, l'ombra ne usa uno più leggero
    const usa = (g: THREE.BufferGeometry, l: number) => g.setDrawRange(livelli[l][0], livelli[l][1]); m.onBeforeRender = (_r, _s, _c, g) => usa(g, this.livello); m.onBeforeShadow = (_r, _o, _c, _q, g) => usa(g, Math.max(this.livello, 2));
    this.misto = new THREE.AnimationMixer(this.corpo); for (const a of mosse) this.clip.set(a.name, this.misto.clipAction(a)); this.vai('fermo'); this.misto.update(Math.random() * 2.6);
  }
  private vai(nome: string, durata?: number, passaggio = 0.18) {
    const a = this.clip.get(nome), ciclo = CICLI.has(nome); if (!a || (ciclo && this.ora === nome)) return; const prima = this.clip.get(this.ora);
    a.reset(); a.setLoop(ciclo ? THREE.LoopRepeat : THREE.LoopOnce, Infinity); a.clampWhenFinished = !ciclo; a.timeScale = durata ? a.getClip().duration / durata : 1; a.play(); if (prima && prima !== a) prima.crossFadeTo(a, passaggio, false); this.ora = nome;
  }
  stato(a: Azione, v: number) {
    this.morto = a === 'morto'; if (this.morto || this.una > 0) return; const n = a === 'corre' || v > 3 ? 'corre' : a === 'cammina' || v > 0.3 ? 'cammina' : 'fermo';
    this.vai(n); if (PASSO[n] && v > 0.3) this.clip.get(n)!.timeScale = Math.min(1.5, Math.max(0.7, v / PASSO[n]));
  }
  readonly sa = (clip: string) => this.clip.has(clip);
  /** Mosse che conosce per nome; per tutte le altre alterna affondo e spazzata. */
  mossa(id: string, durata: number) { if (this.morto) return; this.vai(this.clip.has(id) ? id : `attacca${1 + (this.colpi++ % 2)}`, durata, 0.08); this.una = durata; }
  colpito(forte = false) { if (this.morto) return; this.lampo = forte ? 0.16 : 0.11; if (this.una > 0 && !forte) return; const d = forte ? 0.6 : 0.42; this.vai('colpito', d, 0.05); this.una = d - 0.06; }
  aggiorna(dt: number, distanza: number) {
    let l = 0; while (l < 3 && distanza > LIVELLI[l] + (this.livello <= l ? 0.8 : 0)) l++; this.livello = l; this.una -= dt; this.lampo -= dt; this.mat.userData.lampo.value = Math.max(0, Math.min(1, this.lampo / 0.09));
    // chi cade va giù sulla schiena con un piccolo rimbalzo; se torna in piedi si raddrizza
    if (this.morto ? this.giu < 1 : this.giu > 0) { this.giu = Math.max(0, Math.min(1, this.giu + (this.morto ? dt / 0.75 : -dt / 0.5))); const k = this.giu, c = k < 0.7 ? (k / 0.7) ** 2.2 : 1 - 0.05 * Math.sin(((k - 0.7) / 0.3) * Math.PI); this.corpo.quaternion.slerpQuaternions(DRITTO, DISTESO, c); this.corpo.position.y = 0.13 * c; }
    this.resto += dt; if (this.resto < (distanza < 22 ? 0 : distanza < 45 ? 0.033 : 0.066)) return; this.gonna.rimetti(); this.misto.update(this.resto); this.gonna.segui(); this.resto = 0;
  }
  libera() { this.misto.stopAllAction(); this.maglia.skeleton.dispose(); this.mat.dispose(); }
}
/** Un soldato del Borgo pronto da mettere in scena: variante 0 blu, 1 bruno. Fronte +Z, piedi a y = 0. */
export async function creaSoldato(variante = 0): Promise<Corpo> {
  const [corpo, mosse, trame] = await Promise.all(['guardia', 'soldato_mosse', 'trame'].map((n) => caricaModello(`${DOVE}${n}.glb`))); return new Soldato(corpo.scene, mosse.animations, trame.scene, variante);
}
