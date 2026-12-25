// Un mostro sullo schermo: modello GLB condiviso, tinta e taglia della specie, tre livelli di dettaglio sulle stesse ossa, animazione più rara da lontano (docs/20.11).
import { soloOmbra } from '../grafica/ombra.ts';
import { posaNuova, rendiPigro, unisciScheletri } from '../grafica/pigro.ts';
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { Azione, SchedaEntita } from '@vaelora/protocol';
import { caricaModello } from '../grafica/carica.ts';

/** Quello che il regista sa fare con chiunque si muova: mostri e altri giocatori. */
export interface Corpo { /** solo giocatori: grado di arma e armatura, anche quando cambia in gioco */ aspetto?(a: SchedaEntita['aspetto']): void; /** solo giocatori: è diventato, o non è più, un bersaglio */ nemico?(si: boolean): void; /** solo chi porta un'arma: la lama sta tagliando, e dove sono punta ed elsa */ taglia?: boolean; lama?(punta: THREE.Vector3, base: THREE.Vector3): boolean; readonly radice: THREE.Object3D; readonly altezza: number; stato(a: Azione, v: number): void; mossa(id: string, durata: number): void; colpito(forte?: boolean, aTerra?: boolean, pesante?: boolean): void; /** colpo di frusta su schiena e testa, sopra qualunque animazione: verso della spinta nel mondo, lato della lama (-1..1), forza */ frusta?(dir: number, lato: number, forza: number): void; /** dal centro al muso, in metri */ readonly lungo?: number; /** la specie ha la sua animazione di caduta */ readonly sa?: (clip: string) => boolean; aggiorna(dt: number, distanza: number): void; libera(): void }
interface Tinta { modello: string; colore: string; scala: number; ossa?: Record<string, number>; luce?: string; opacita?: number; accessori?: string[] }
let tinte: Promise<Record<string, Tinta>> | null = null;
const leggiTinte = () => (tinte ??= fetch('/modelli/mostri/tinte.json').then((r) => r.json()).catch(() => ({})));
const materiali = new Map<string, THREE.Material>();
/** un materiale per specie, condiviso da tutto il branco */
/** in ombra le bestie si perdevano nel prato: un filo di cielo sul contorno le stacca sempre dal fondo */
function contorno(m: THREE.MeshStandardMaterial) { if (m.userData.contorno || m.name === 'bagliore' || m.name === 'occhi') return m; m.userData.contorno = true; const prima = m.onBeforeCompile, chiave = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => { prima.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float orlo = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition))); totalEmissiveRadiance += vec3(.50, .60, .74) * (.09 * pow(orlo, 2.8)); }'); }; m.customProgramCacheKey = () => chiave + 'contorno'; m.needsUpdate = true; return m; }
function vesti(m: THREE.MeshStandardMaterial, specie: string, t?: Tinta) {
  if (!t || m.name === 'bagliore' || m.name === 'occhi') return contorno(m); const k = specie + '|' + m.uuid; let n = materiali.get(k) as THREE.MeshStandardMaterial | undefined;
  if (!n) { n = m.clone(); n.color.set(t.colore); if (t.luce) n.emissive.set(t.luce); if ((t.opacita ?? 1) < 1) { n.transparent = true; n.opacity = t.opacita!; } contorno(n); materiali.set(k, n); } return n;
}

/** quanto si piega ogni osso quando arriva un colpo: poco il torace, molto collo e testa */
const SCHIENA: Record<string, number> = { dorso: 0.1, torace: 0.22, collo: 0.34, collo1: 0.3, collo2: 0.26, testa: 0.3 }, SU = new THREE.Vector3(0, 1, 0), asse = new THREE.Vector3(), padre = new THREE.Quaternion(), gira = new THREE.Quaternion(), q1 = new THREE.Quaternion();
const accesi = new Map<string, THREE.MeshStandardMaterial>();
function lucente(m: THREE.MeshStandardMaterial) { if (m.userData.spento) return m; let n = accesi.get(m.uuid); if (!n) { n = m.clone(); n.userData = {}; n.emissive = new THREE.Color(1, 0.62, 0.28); n.emissiveIntensity = m.name === 'pelo' ? 0.35 : 1.5; n.emissiveMap = null;
  // solo il contorno si accende: dentro si vedono ancora pelo e muscoli
  n.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '{ float orlo = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition))); float lontano = length(vViewPosition); totalEmissiveRadiance *= .003 + pow(orlo, 6. + 1.7 * max(0., lontano - 4.)) * min(1., 25. / (lontano * lontano)); }'); }; n.customProgramCacheKey = () => 'colpito'; n.userData = { spento: m }; accesi.set(m.uuid, n); } return n; }

/** Quanto è alta e quanto sporge davanti una specie: si misura una volta sola, su un vertice ogni tanto. Misurare ogni bestia che compare fermava il gioco per decine di millisecondi. */
const misure = new Map<string, [number, number]>();
function misura(specie: string, maglie: THREE.Mesh[]) {
  let r = misure.get(specie); if (r) return r; const v = new THREE.Vector3(); r = [-1e9, -1e9];
  for (const m of maglie) { const n = m.geometry.attributes.position.count, passo = Math.max(1, Math.floor(n / 1500)); for (let i = 0; i < n; i += passo) { m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld); if (v.y > r[0]) r[0] = v.y; if (v.z > r[1]) r[1] = v.z; } }
  misure.set(specie, r); return r;
}

/** Un accessorio con due materiali arriva come gruppo (`acc_campana`) con dentro maglie chiamate in un altro modo: il nome che conta è quello del gruppo, se no resta addosso a tutti. */
const pezzo = (m: THREE.Object3D) => (m.parent?.name.startsWith('acc_') ? m.parent.name : m.name);
export class Creatura implements Corpo {
  readonly radice = new THREE.Group(); private mixer!: THREE.AnimationMixer; private clip = new Map<string, THREE.AnimationAction>(); private ora = ''; private resto = 0; altezza = 1; lungo = 0.6; morto = false; private una = 0;
  private livelli: THREE.Mesh[][] = [[], [], []]; private ombra: THREE.Mesh[] = []; private vivo = -1; private ossa: [THREE.Object3D, number][] = [];
  static async crea(specie: string, base: string, vicino = 0): Promise<Creatura> {
    const strada = `/modelli/mostri/${base}`; const [t, g, g1, g2] = await Promise.all([leggiTinte().then((x) => x[specie] as Tinta | undefined), caricaModello(`${strada}.glb`), caricaModello(`${strada}_l1.glb`).catch(() => null), caricaModello(`${strada}_l2.glb`).catch(() => null)]);
    const c = new Creatura(), corpo = clone(g.scene); const perNome = new Map<string, THREE.Bone>(); let dove: THREE.Object3D = corpo;
    corpo.traverse((o) => { if ((o as THREE.Bone).isBone) perNome.set(o.name, o as THREE.Bone); const m = o as THREE.Mesh; if (m.isMesh) { m.name = pezzo(m); c.livelli[0].push(m); dove = m.parent ?? corpo; } });
    [g1, g2].forEach((q, i) => q?.scene.traverse((o) => {
      const s = o as THREE.SkinnedMesh; if (!s.isSkinnedMesh || s.skeleton.bones.some((b) => !perNome.has(b.name))) return;
      const n = new THREE.SkinnedMesh(s.geometry, s.material); n.name = pezzo(s); n.position.copy(s.position); n.quaternion.copy(s.quaternion); n.scale.copy(s.scale); n.bind(new THREE.Skeleton(s.skeleton.bones.map((b) => perNome.get(b.name)!), s.skeleton.boneInverses), s.bindMatrix); dove.add(n); c.livelli[i + 1].push(n);
    }));
    for (const l of c.livelli) for (const m of l) { const mt = m.material as THREE.MeshStandardMaterial; m.castShadow = mt.name !== 'pelo'; m.receiveShadow = true; if (m.name.startsWith('acc_')) m.userData.via = !t?.accessori?.includes(m.name); m.material = vesti(mt, specie, t); lucente(m.material as THREE.MeshStandardMaterial); }
    // l'ombra la fa il livello più leggero che c'è: da vicino costa un diciottesimo e a terra è uguale
    const lieve = c.livelli[2].length ? c.livelli[2] : c.livelli[1]; if (lieve.length && lieve[0] instanceof THREE.SkinnedMesh) {
      for (const l of c.livelli) for (const m of l) m.castShadow = false;
      for (const m of lieve as THREE.SkinnedMesh[]) { if ((m.material as THREE.Material).name === 'pelo' || m.userData.via) continue; const n = soloOmbra(new THREE.SkinnedMesh(m.geometry, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }))); n.position.copy(m.position); n.quaternion.copy(m.quaternion); n.scale.copy(m.scale); n.bind(m.skeleton, m.bindMatrix); dove.add(n); c.ombra.push(n); }
    }
    for (const [n, k] of Object.entries(t?.ossa ?? {})) { const b = perNome.get(n); if (b) c.ossa.push([b, k]); }
    corpo.scale.multiplyScalar(t?.scala ?? 1); c.radice.add(corpo); c.vicino = vicino; c.mostra(vicino);
    for (const [n, k] of Object.entries(SCHIENA)) { const b = perNome.get(n); if (b) c.schiena.push({ o: b, k, prima: new THREE.Quaternion() }); }
    corpo.updateMatrixWorld(true); const [alto, lungo] = misura(specie, c.livelli[0]); c.altezza = Math.max(0.5, alto); c.lungo = Math.max(0.4, lungo); { // fuori dal quadro non si disegna: una sfera larga che contiene anche salti e cadute
      const r = c.altezza + c.lungo + 0.8, su = new THREE.Vector3(), g = new THREE.Vector3(); for (const m of [...c.livelli.flat(), ...c.ombra]) { m.getWorldScale(g); (m as THREE.SkinnedMesh).boundingSphere = new THREE.Sphere(m.worldToLocal(su.set(0, c.altezza * 0.5, 0)).clone(), r / Math.max(1e-4, Math.min(g.x, g.y, g.z))); m.frustumCulled = (m as THREE.SkinnedMesh).isSkinnedMesh === true; } }
    c.mixer = new THREE.AnimationMixer(corpo); for (const a of g.animations) c.clip.set(a.name, c.mixer.clipAction(a)); c.stato('fermo', 0); c.mixer.update(Math.random() * 3); unisciScheletri(c.radice); rendiPigro(c.radice); return c;
  }
  private vicino = 0;
  private mostra(l: number) { while (l > 0 && !this.livelli[l].length) l--; if (l === this.vivo) return; this.vivo = l; this.livelli.forEach((q, i) => { for (const m of q) m.visible = i === l && !m.userData.via; }); }
  private vai(nome: string, unaVolta: boolean, durata?: number, passaggio = 0.12) {
    const a = this.clip.get(nome); if (!a || (this.ora === nome && !unaVolta)) return; const prima = this.clip.get(this.ora);
    a.reset(); a.setLoop(unaVolta ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = unaVolta; a.timeScale = durata ? a.getClip().duration / durata : 1; a.play(); if (prima && prima !== a) prima.crossFadeTo(a, passaggio, false); this.ora = nome;
  }
  stato(a: Azione, v: number) {
    if (a === 'morto') { if (!this.morto) { this.morto = true; this.vai('morte', true); } return; }
    this.morto = false; if (a === 'a_terra' && this.cade()) { this.una = Math.max(this.una, 0.1); return; } if (this.una > 0) return; this.vai(a === 'corre' || v > 3 ? 'corre' : a === 'cammina' || v > 0.3 ? 'cammina' : 'fermo', false, undefined, 0.2);
  }
  mossa(id: string, durata: number) { if (this.morto) return; this.vai(this.clip.has(id) ? id : 'attacca1', true, durata, 0.06); this.una = durata; }
  readonly sa = (clip: string) => this.clip.has(clip);
  /** buttato a terra: vola sul fianco, scalcia, si rimette in piedi */
  cade(durata = 1.55) { const c = this.clip.get('caduto'); if (!c || this.morto) return false; if (this.ora !== 'caduto' || !c.isRunning()) { this.vai('caduto', true, durata, 0.05); this.una = durata - 0.05; } return true; }
  colpito(forte = false, aTerra = false) { if (this.morto) return; this.lampo = forte ? 0.07 : 0.045; this.accendi(true); if (aTerra && this.cade()) return; if (this.una > 0 && (!forte || this.ora === 'caduto')) return; this.vai('colpito', true, forte ? 0.6 : 0.42, 0.04); this.una = forte ? 0.55 : 0.36; this.fermo = forte ? 0.12 : 0.05; }
  private schiena: { o: THREE.Object3D; k: number; prima: THREE.Quaternion }[] = []; private colpo = { t: 9, dir: 0, lato: 0, forza: 0 }; private piegata = false;
  frusta(dir: number, lato: number, forza: number) { if (!this.morto) Object.assign(this.colpo, { t: 0.03, dir, lato, forza }); } // parte già piegato: il fermo immagine mostra il corpo che ha preso il colpo
  /** la testa scatta indietro e nel verso della lama in mezzo decimo, poi torna con un piccolo contraccolpo */
  private piega(dt: number) {
    const c = this.colpo; if (c.t > 0.6) return; c.t += dt; const e = c.t < 0.05 ? Math.sin((c.t / 0.05) * 1.571) : Math.exp((c.forza > 1.2 ? -4.6 : -6.5) * (c.t - 0.05)) * Math.cos((c.forza > 1.2 ? 6 : 8.5) * (c.t - 0.05)); if (c.t > 0.6) return;
    this.radice.updateMatrixWorld(true); for (const s of this.schiena) {
      s.prima.copy(s.o.quaternion); s.o.parent!.getWorldQuaternion(padre); const f = c.forza * e * s.k; gira.setFromAxisAngle(asse.set(Math.cos(c.dir), 0, -Math.sin(c.dir)), f * 0.95).premultiply(q1.setFromAxisAngle(SU, f * c.lato * 1.15)).multiply(q1.setFromAxisAngle(asse.set(Math.sin(c.dir), 0, Math.cos(c.dir)), f * c.lato * 0.6));
      s.o.quaternion.premultiply(padre).premultiply(gira).premultiply(padre.invert()); s.o.updateMatrixWorld(true);
    } this.piegata = true;
  }
  /** il corpo colpito sbianca per un attimo: due materiali pronti per specie, nessuno nasce durante il combattimento */
  /** solo al caricamento: tutto visibile, spento o colpito */ provino(acceso: boolean) { for (const l of this.livelli) for (const m of l) m.visible = !m.userData.via; this.accendi(acceso); }
  private lampo = 0; private acceso = false; /** il corpo si blocca sulla posa più storta, poi riparte: il colpo si legge */ private fermo = 0;
  private accendi(si: boolean) { if (si === this.acceso) return; this.acceso = si; for (const l of this.livelli) for (const m of l) m.material = si ? lucente(m.material as THREE.MeshStandardMaterial) : ((m.material as THREE.Material).userData.spento as THREE.Material) ?? m.material; }
  aggiorna(dt: number, distanza: number) {
    if (this.acceso && (this.lampo -= dt) <= 0) this.accendi(false);
    this.una -= dt; this.resto += dt; const v = this.vivo; this.mostra(Math.max(this.vicino, distanza < (v > 0 ? 12 : 14) ? 0 : distanza < (v > 1 ? 28 : 32) ? 1 : 2));
    if (this.resto < (distanza < 18 ? 0 : distanza < 35 ? 0.033 : 0.066)) return; const c = this.fermo > 0 && this.ora === 'colpito' ? this.clip.get('colpito') : undefined; if (c && c.time > c.getClip().duration * 0.22) this.fermo -= this.resto; else { if (this.piegata) for (const s of this.schiena) s.o.quaternion.copy(s.prima); this.mixer.update(this.resto); this.piegata = false; }
    if (this.piegata) { for (const s of this.schiena) s.o.quaternion.copy(s.prima); this.piegata = false; } this.piega(this.resto); this.resto = 0; for (const [o, k] of this.ossa) o.scale.setScalar(k); posaNuova(this.radice);
  }
  libera() { this.mixer.stopAllAction(); }
}
