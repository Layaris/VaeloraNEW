// Un mostro sullo schermo: modello GLB condiviso, tinta e taglia della specie, tre livelli di dettaglio sulle stesse ossa, animazione più rara da lontano (docs/20.11).
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { Azione } from '@vaelora/protocol';
import { caricaModello } from '../grafica/carica.ts';

/** Quello che il regista sa fare con chiunque si muova: mostri e altri giocatori. */
export interface Corpo { readonly radice: THREE.Object3D; readonly altezza: number; stato(a: Azione, v: number): void; mossa(id: string, durata: number): void; colpito(forte?: boolean, aTerra?: boolean): void; /** la specie ha la sua animazione di caduta */ readonly sa?: (clip: string) => boolean; aggiorna(dt: number, distanza: number): void; libera(): void }
interface Tinta { modello: string; colore: string; scala: number; ossa?: Record<string, number>; luce?: string; opacita?: number; accessori?: string[] }
let tinte: Promise<Record<string, Tinta>> | null = null;
const leggiTinte = () => (tinte ??= fetch('/modelli/mostri/tinte.json').then((r) => r.json()).catch(() => ({})));
const materiali = new Map<string, THREE.Material>();
/** un materiale per specie, condiviso da tutto il branco */
function vesti(m: THREE.MeshStandardMaterial, specie: string, t?: Tinta) {
  if (!t || m.name === 'bagliore' || m.name === 'occhi') return m; const k = specie + '|' + m.uuid; let n = materiali.get(k) as THREE.MeshStandardMaterial | undefined;
  if (!n) { n = m.clone(); n.color.set(t.colore); if (t.luce) n.emissive.set(t.luce); if ((t.opacita ?? 1) < 1) { n.transparent = true; n.opacity = t.opacita!; } materiali.set(k, n); } return n;
}

const accesi = new Map<string, THREE.MeshStandardMaterial>();
function lucente(m: THREE.MeshStandardMaterial) { if (m.userData.spento) return m; let n = accesi.get(m.uuid); if (!n) { n = m.clone(); n.emissive = new THREE.Color(1, 0.62, 0.28); n.emissiveIntensity = m.name === 'pelo' ? 0.35 : 1.5; n.emissiveMap = null;
  // solo il contorno si accende: dentro si vedono ancora pelo e muscoli
  n.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '{ float orlo = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition))); float lontano = length(vViewPosition); totalEmissiveRadiance *= .003 + pow(orlo, 6. + 1.7 * max(0., lontano - 4.)) * min(1., 25. / (lontano * lontano)); }'); }; n.customProgramCacheKey = () => 'colpito'; n.userData = { spento: m }; accesi.set(m.uuid, n); } return n; }

export class Creatura implements Corpo {
  readonly radice = new THREE.Group(); private mixer!: THREE.AnimationMixer; private clip = new Map<string, THREE.AnimationAction>(); private ora = ''; private resto = 0; altezza = 1; morto = false; private una = 0;
  private livelli: THREE.Mesh[][] = [[], [], []]; private vivo = -1; private ossa: [THREE.Object3D, number][] = [];
  static async crea(specie: string, base: string, vicino = 0): Promise<Creatura> {
    const strada = `/modelli/mostri/${base}`; const [t, g, g1, g2] = await Promise.all([leggiTinte().then((x) => x[specie] as Tinta | undefined), caricaModello(`${strada}.glb`), caricaModello(`${strada}_l1.glb`).catch(() => null), caricaModello(`${strada}_l2.glb`).catch(() => null)]);
    const c = new Creatura(), corpo = clone(g.scene); const perNome = new Map<string, THREE.Bone>(); let dove: THREE.Object3D = corpo;
    corpo.traverse((o) => { if ((o as THREE.Bone).isBone) perNome.set(o.name, o as THREE.Bone); const m = o as THREE.Mesh; if (m.isMesh) { c.livelli[0].push(m); dove = m.parent ?? corpo; } });
    [g1, g2].forEach((q, i) => q?.scene.traverse((o) => {
      const s = o as THREE.SkinnedMesh; if (!s.isSkinnedMesh || s.skeleton.bones.some((b) => !perNome.has(b.name))) return;
      const n = new THREE.SkinnedMesh(s.geometry, s.material); n.name = s.name; n.position.copy(s.position); n.quaternion.copy(s.quaternion); n.scale.copy(s.scale); n.bind(new THREE.Skeleton(s.skeleton.bones.map((b) => perNome.get(b.name)!), s.skeleton.boneInverses), s.bindMatrix); dove.add(n); c.livelli[i + 1].push(n);
    }));
    for (const l of c.livelli) for (const m of l) { const mt = m.material as THREE.MeshStandardMaterial; m.castShadow = mt.name !== 'pelo'; m.receiveShadow = true; m.frustumCulled = false; if (m.name.startsWith('acc_')) m.userData.via = !t?.accessori?.includes(m.name); m.material = vesti(mt, specie, t); lucente(m.material as THREE.MeshStandardMaterial); }
    for (const [n, k] of Object.entries(t?.ossa ?? {})) { const b = perNome.get(n); if (b) c.ossa.push([b, k]); }
    corpo.scale.multiplyScalar(t?.scala ?? 1); c.radice.add(corpo); c.vicino = vicino; c.mostra(vicino);
    corpo.updateMatrixWorld(true); c.altezza = Math.max(0.5, new THREE.Box3().setFromObject(corpo).max.y); c.mixer = new THREE.AnimationMixer(corpo); for (const a of g.animations) c.clip.set(a.name, c.mixer.clipAction(a)); c.stato('fermo', 0); c.mixer.update(Math.random() * 3); return c;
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
  /** il corpo colpito sbianca per un attimo: due materiali pronti per specie, nessuno nasce durante il combattimento */
  private lampo = 0; private acceso = false; /** il corpo si blocca sulla posa più storta, poi riparte: il colpo si legge */ private fermo = 0;
  private accendi(si: boolean) { if (si === this.acceso) return; this.acceso = si; for (const l of this.livelli) for (const m of l) m.material = si ? lucente(m.material as THREE.MeshStandardMaterial) : ((m.material as THREE.Material).userData.spento as THREE.Material) ?? m.material; }
  aggiorna(dt: number, distanza: number) {
    if (this.acceso && (this.lampo -= dt) <= 0) this.accendi(false);
    this.una -= dt; this.resto += dt; const v = this.vivo; this.mostra(Math.max(this.vicino, distanza < (v > 0 ? 12 : 14) ? 0 : distanza < (v > 1 ? 28 : 32) ? 1 : 2));
    if (this.resto < (distanza < 18 ? 0 : distanza < 35 ? 0.033 : 0.066)) return; const c = this.fermo > 0 && this.ora === 'colpito' ? this.clip.get('colpito') : undefined; if (c && c.time > c.getClip().duration * 0.22) this.fermo -= this.resto; else this.mixer.update(this.resto); this.resto = 0; for (const [o, k] of this.ossa) o.scale.setScalar(k);
  }
  libera() { this.mixer.stopAllAction(); }
}
