// Le persone del Borgo: modelli condivisi, movimenti propri, meno lavoro quando sono lontane.
import * as THREE from 'three';
import { clone as clonaScheletro } from 'three/addons/utils/SkeletonUtils.js';
import { caricaMappa, puntoDi, FORGIA, POSTI_PERSONE } from '@vaelora/mappe';
import { caricaModello } from '../grafica/carica.ts';
import { MOSSE_PAESANI } from './mosse-paesani.ts';

export interface OpzioniPaesani { qualita?: string; evento?: (nome: string, posizione: THREE.Vector3) => void }
export interface Paesani {
  aggiorna(dt: number, tempo: number, camera: THREE.Camera): void;
  /** Gesto di saluto; torna da sola al suo lavoro. */
  saluta(id: string): void;
  /** Punto nel mondo sopra la testa, per il nome. */
  testa(id: string): THREE.Vector3;
  /** Chiamata nell'istante giusto: 'martello' quando il ferro tocca l'incudine. */
  evento?: (nome: string, posizione: THREE.Vector3) => void;
}

const DOVE = '/modelli/personaggi/paesani_';
/** Fino a dove (metri) si usa il modello ricco, si muovono a ogni fotogramma, si muovono, si vedono. */
const VICINO = 13, SCIOLTI = 22, VIVI = 75, VISIBILI = 150;
/** L'incudine nel sistema della forgia e quanto il fabbro ne sta lontano: il martello deve cadere sul ferro. */
const INCUDINE = { x: 3.95, z: 3.62 }, PASSO_INCUDINE = 0.86;

/** Stoffa, capelli e cuoio non brillano come plastica: più sono ruvidi, meno riflettono (di taglio, al sole, sembravano d'argento). */
const OPACO = `#include <lights_physical_fragment>
float opaco = smoothstep(.66, .95, roughnessFactor) * (1. - metalnessFactor);
material.specularColor *= 1. - .8 * opaco; material.specularColorBlended = mix(material.specularColor, diffuseColor.rgb, metalnessFactor); material.specularF90 = mix(material.specularF90, .12, opaco);`;
type Materiali = Record<'v' | 'vm' | 'a' | 'am', THREE.MeshStandardMaterial>;
function preparaMateriali(trame: THREE.Object3D, tinta = 0xffffff): Materiali {
  const base: Record<string, THREE.MeshStandardMaterial> = {};
  trame.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m) base[m.name] = m; });
  const fai = (nome: string, ritaglio: boolean) => { const m = base[nome].clone(); m.name = nome + (ritaglio ? '_ritaglio' : ''); m.alphaTest = ritaglio ? 0.5 : 0; m.transparent = false; if (nome === 'paesani_a') m.color.set(tinta); m.side = ritaglio ? THREE.DoubleSide : THREE.FrontSide; m.shadowSide = THREE.DoubleSide; m.aoMapIntensity = 1; m.onBeforeCompile = (x) => { x.fragmentShader = x.fragmentShader.replace('#include <lights_physical_fragment>', OPACO); }; m.customProgramCacheKey = () => 'paesani-opaco'; return m; };
  return { v: fai('paesani_v', false), vm: fai('paesani_v', true), a: fai('paesani_a', false), am: fai('paesani_a', true) };
}

class Paesano {
  radice = new THREE.Group(); private misto: THREE.AnimationMixer; private fermo: THREE.AnimationAction; private ciao: THREE.AnimationAction; private livelli: THREE.SkinnedMesh[][] = [[], []];
  private tCiao = -1; private sospeso = 0; private capo: THREE.Object3D; private alto: number; private prima = 0; private livello = -1; private mano?: THREE.Object3D;
  constructor(public id: string, private tipo: string, modello: { scene: THREE.Object3D; animations: THREE.AnimationClip[] }, mat: Materiali, fase: number) {
    const corpo = modello.scene; this.radice.add(corpo); this.radice.name = `paesano_${id}`; const dati = MOSSE_PAESANI[tipo];
    corpo.traverse((o) => {
      const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh) return;
      const liv = m.name.startsWith('l1') || m.parent?.name === 'l1' ? 1 : 0; m.material = mat[(m.material as THREE.Material).name.replace('paesani_', '') as keyof Materiali]; m.castShadow = m.receiveShadow = true;
      m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.6); this.livelli[liv].push(m);
    });
    this.capo = corpo.getObjectByName('head')!; this.mano = corpo.getObjectByName('hand_r'); this.radice.updateMatrixWorld(true);
    this.alto = dati.testa - this.capo.getWorldPosition(new THREE.Vector3()).y;
    this.misto = new THREE.AnimationMixer(corpo); const clip = (n: string) => THREE.AnimationClip.findByName(modello.animations, n)!;
    this.fermo = this.misto.clipAction(clip('fermo')); this.fermo.play(); this.fermo.time = fase * dati.mosse.fermo.durata; this.prima = this.fermo.time;
    this.ciao = this.misto.clipAction(clip('saluto')); this.ciao.setLoop(THREE.LoopOnce, 1); this.ciao.clampWhenFinished = true; this.misto.update(0); this.mostra(0);
  }
  private mostra(n: number) { if (n === this.livello) return; this.livello = n; this.livelli.forEach((l, i) => l.forEach((m) => (m.visible = i === n))); }
  saluta() { if (this.tCiao >= 0) return; this.tCiao = 0; this.ciao.reset().play(); this.fermo.crossFadeTo(this.ciao, 0.35, false); }
  testa(v: THREE.Vector3) { this.capo.getWorldPosition(v); v.y += this.alto + 0.06; return v; }
  aggiorna(dt: number, d: number, giro: number, evento?: Paesani['evento']) {
    this.radice.visible = d < VISIBILI; if (d > VIVI) return; this.mostra(d < (this.livello === 0 ? VICINO + 1.5 : VICINO) ? 0 : 1);
    this.sospeso += dt; if (d > SCIOLTI && giro % (d > 45 ? 4 : 2)) return; const passo = Math.min(this.sospeso, 0.25); this.sospeso = 0; const m = MOSSE_PAESANI[this.tipo].mosse;
    if (this.tCiao >= 0) { this.tCiao += passo; if (this.tCiao > m.saluto.durata - 0.4) { this.tCiao = -1; this.fermo.reset().play(); this.fermo.time = 0; this.prima = 0; this.ciao.crossFadeTo(this.fermo, 0.4, false); } }
    this.misto.update(passo);
    if (this.tCiao < 0) { const t = this.fermo.time; for (const [q, nome] of m.fermo.eventi) if (evento && (this.prima <= t ? q > this.prima && q <= t : q > this.prima || q <= t)) evento(nome, (this.mano ?? this.radice).getWorldPosition(new THREE.Vector3())); this.prima = t; }
  }
}

/** Chi riempie la piazza oltre alle cinque persone della mappa: quale modello sta in quale posto (POSTI_PERSONE). La tinta scalda o raffredda l'abito di chi compare due volte. */
interface Presenza { id: string; modello: string; x: number; z: number; dir: number; tinta?: number }
const IN_PIAZZA: [posto: string, modello: string, tinta?: number][] = [
  ['vecchio', 'mercante_armi'], ['viandante', 'passante_a'], ['guardia_sinistra', 'guardia'], ['guardia_destra', 'guardia', 0xd8dcf0], ['cliente', 'passante_a', 0xf0c8a8], ['massaia', 'passante_b', 0xd0d8c0],
];
/** Chi si ferma a parlare con il viandante, tra la piazza e il portale. */
const ACCANTO: Presenza[] = [{ id: 'comare', modello: 'passante_b', x: 2.1, z: -11.3, dir: 1.15 }];
function presenze(png: { id: string; x: number; z: number; dir: number }[]): Presenza[] {
  const l: Presenza[] = png.map((p) => ({ ...p, modello: p.id, ...(p.id === 'fabbro' ? postoFabbro(VERSO_FABBRO) : {}) }));
  for (const [id, modello, tinta] of IN_PIAZZA) { const p = POSTI_PERSONE.find((q) => q.id === id); if (p) l.push({ id, modello, x: p.x, z: p.z, dir: id === 'viandante' ? -1.95 : Math.atan2(p.guarda[0] - p.x, p.guarda[1] - p.z), tinta }); }
  return [...l, ...ACCANTO];
}
/** Di tre quarti di schiena rispetto alla piazza, come nella bozza: si vedono la schiena, il braccio e l'incudine. */
const VERSO_FABBRO = 2.3;
/** Dove lavora il fabbro: davanti all'incudine vera, girato verso di lei. */
export function postoFabbro(dir: number) { const i = puntoDi(FORGIA, INCUDINE.x, INCUDINE.z); return { x: i.x - Math.sin(dir) * PASSO_INCUDINE, z: i.z - Math.cos(dir) * PASSO_INCUDINE, dir }; }

export async function creaPaesani(scena: THREE.Scene, opzioni: OpzioniPaesani = {}): Promise<Paesani> {
  const mappa = caricaMappa('valle_lumeria'); const trame = await caricaModello(DOVE + 'trame.glb'); const mat = preparaMateriali(trame.scene); const tutti = new Map<string, Paesano>(); const V = new THREE.Vector3(), Z = new THREE.Vector3(); let giro = 0;
  const tinte = new Map<number, Materiali>(); const materiali = (t?: number) => { if (t === undefined) return mat; let m = tinte.get(t); if (!m) { m = preparaMateriali(trame.scene, t); tinte.set(t, m); } return m; };
  await Promise.all(presenze(mappa.png).map(async (p, i) => {
    if (!MOSSE_PAESANI[p.modello]) return;
    try {
      const modello = await caricaModello(`${DOVE}${p.modello}.glb`), a = new Paesano(p.id, p.modello, { scene: clonaScheletro(modello.scene), animations: modello.animations }, materiali(p.tinta), (i * 0.37) % 1);
      a.radice.position.set(p.x, mappa.altezza(p.x, p.z), p.z); a.radice.rotation.y = p.dir; scena.add(a.radice); a.radice.updateMatrixWorld(true); tutti.set(p.id, a);
    } catch (e) { console.error('paesano', p.id, e); }
  }));
  const r: Paesani = {
    evento: opzioni.evento,
    aggiorna(dt, _tempo, camera) { giro++; camera.getWorldPosition(Z); let k = 0; for (const a of tutti.values()) a.aggiorna(dt, a.radice.position.distanceTo(Z), giro + k++, r.evento); },
    saluta(id) { tutti.get(id)?.saluta(); },
    testa(id) { const a = tutti.get(id); return a ? a.testa(new THREE.Vector3()) : V.set(0, 0, 0).clone(); },
  };
  return r;
}
