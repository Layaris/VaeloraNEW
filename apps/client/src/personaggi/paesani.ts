// Le persone del Borgo: modelli condivisi, movimenti propri, meno lavoro quando sono lontane.
import * as THREE from 'three';
import { clone as clonaScheletro } from 'three/addons/utils/SkeletonUtils.js';
import { caricaMappa, puntoDi, FORGIA, POSTI_PERSONE } from '@vaelora/mappe';
import { caricaModello } from '../grafica/carica.ts';
import { MOSSE_PAESANI } from './mosse-paesani.ts';

export interface OpzioniPaesani { qualita?: string; evento?: (nome: string, posizione: THREE.Vector3) => void }
export interface Paesani {
  /** eroe: dove sta il giocatore, per decidere chi fa ombra vera. Se manca si usa il punto guardato dalla camera. */
  aggiorna(dt: number, tempo: number, camera: THREE.Camera, eroe?: { x: number; z: number }): void;
  /** Gesto di saluto; torna da sola al suo lavoro. */
  saluta(id: string): void;
  /** Punto nel mondo sopra la testa, per il nome. */
  testa(id: string): THREE.Vector3;
  /** Chiamata nell'istante giusto: 'martello' quando il ferro tocca l'incudine. */
  evento?: (nome: string, posizione: THREE.Vector3) => void;
}

const DOVE = '/modelli/personaggi/paesani_';
/** Si muovono a ogni fotogramma, si muovono, si vedono: fin dove, in metri. */
const SCIOLTI = 22, VIVI = 75, VISIBILI = 150;
/** Per qualità: fin dove arriva ogni livello di dettaglio (metri dalla camera), fin dove dall'eroe l'ombra è vera, con quale livello si disegna l'ombra. Oltre c'è la macchia morbida sotto i piedi. */
const REGOLE = {
  bassa: { livelli: [4, 8, 17], ombra: 0, formaOmbra: 3 }, media: { livelli: [6, 12, 26], ombra: 12, formaOmbra: 3 },
  alta: { livelli: [10, 20, 38], ombra: 60, formaOmbra: 2 }, ultra: { livelli: [14, 28, 50], ombra: 80, formaOmbra: 1 },
};
type Regola = (typeof REGOLE)['alta'];
/** L'incudine nel sistema della forgia e quanto il fabbro ne sta lontano: il martello deve cadere sul ferro. */
const INCUDINE = { x: 3.95, z: 3.62 }, PASSO_INCUDINE = 0.86;

/** Stoffa, capelli e cuoio non brillano come plastica: più sono ruvidi, meno riflettono (di taglio, al sole, sembravano d'argento). */
const OPACO = `#include <lights_physical_fragment>
float opaco = smoothstep(.66, .95, roughnessFactor) * (1. - metalnessFactor);
material.specularColor *= 1. - .8 * opaco; material.specularColorBlended = mix(material.specularColor, diffuseColor.rgb, metalnessFactor); material.specularF90 = mix(material.specularF90, .12, opaco);`;
/** La trama della stoffa da vicino: fili incrociati in un quadratino che si ripete, uguale per tutti. In r il chiaro, in g e b l'inclinazione. Da lontano sfuma da sola. */
let tela: THREE.DataTexture | undefined;
function tramaTela(): THREE.DataTexture {
  if (tela) return tela; const L = 64, h = new Float32Array(L * L), d = new Uint8Array(L * L * 4), P = Math.PI * 2, c = (v: number) => (v + L) % L;
  for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) { const i = Math.floor(x / 8), j = Math.floor(y / 8), sopra = (i + j) % 2 === 0, u = Math.abs(Math.sin((x / 8) * P / 2)), v = Math.abs(Math.sin((y / 8) * P / 2)), storto = 0.12 * Math.sin((i * 5 + j * 3) * 1.7); h[y * L + x] = (sopra ? u * (0.45 + 0.55 * v) : v * (0.45 + 0.55 * u) * 0.86) + storto; }
  for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) { const k = (y * L + x) * 4, q = (X: number, Y: number) => h[c(Y) * L + c(X)]; d[k] = Math.max(0, Math.min(255, q(x, y) * 215)); d[k + 1] = Math.max(0, Math.min(255, 128 - (q(x + 1, y) - q(x - 1, y)) * 150)); d[k + 2] = Math.max(0, Math.min(255, 128 - (q(x, y + 1) - q(x, y - 1)) * 150)); d[k + 3] = 255; }
  tela = new THREE.DataTexture(d, L, L); tela.wrapS = tela.wrapT = THREE.RepeatWrapping; tela.magFilter = THREE.LinearFilter; tela.minFilter = THREE.LinearMipmapLinearFilter; tela.generateMipmaps = true; tela.anisotropy = 4; tela.needsUpdate = true; return tela;
}
/** Quante volte la trama si ripete sul quadro: otto fili ogni quadratino, circa un filo ogni due millimetri e mezzo. */
const FILI = new THREE.Vector2(2 * 320, 320);
const FILATO = `#include <normal_fragment_maps>
{ float stoffa = step(.5, vMapUv.x) * smoothstep(.80, .92, roughnessFactor) * (1. - metalnessFactor); vec3 filo = texture2D(tramaTela, vMapUv * FILI).rgb; diffuseColor.rgb *= 1. + stoffa * (filo.r - .52) * .42;
#ifdef USE_NORMALMAP_TANGENTSPACE
normal = normalize(normal + tbn * vec3((filo.gb - .5) * .55 * stoffa, 0.));
#endif
}`;
/** Un solo materiale per tutta la persona: volto a sinistra, abiti a destra nello stesso quadro. La tinta tocca solo gli abiti. */
function preparaMateriale(trame: THREE.Object3D, tinta = 0xffffff): THREE.MeshStandardMaterial {
  let base!: THREE.MeshStandardMaterial; trame.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m) base = m; });
  const m = base.clone(); m.name = 'paesani'; m.alphaTest = 0.5; m.transparent = false; m.side = THREE.DoubleSide; m.shadowSide = THREE.DoubleSide; m.aoMapIntensity = 1; const tintaAbiti = { value: new THREE.Color(tinta) };
  m.onBeforeCompile = (x) => { x.uniforms.tintaAbiti = tintaAbiti; x.uniforms.tramaTela = { value: tramaTela() }; x.uniforms.FILI = { value: FILI }; x.fragmentShader = 'uniform vec3 tintaAbiti; uniform sampler2D tramaTela; uniform vec2 FILI;\n' + x.fragmentShader.replace('#include <normal_fragment_maps>', FILATO).replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= mix(vec3(1.), tintaAbiti, step(.5, vMapUv.x));').replace('#include <lights_physical_fragment>', OPACO); };
  m.customProgramCacheKey = () => 'paesani-due'; return m;
}

/** Macchie d'ombra morbide sotto i piedi: una sola mesh per tutti. */
class Macchie {
  mesh: THREE.InstancedMesh; private m = new THREE.Matrix4(); private n = 0;
  constructor(quanti: number) {
    const L = 64, d = new Uint8Array(L * L * 4); for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) { const r = Math.min(1, Math.hypot(x - 31.5, y - 31.5) / 31.5), a = (1 - r) ** 2 * (1 + 2 * r); d[(y * L + x) * 4 + 3] = Math.round(a * 255); }
    const t = new THREE.DataTexture(d, L, L); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
    const g = new THREE.PlaneGeometry(1.25, 1.05); g.rotateX(-Math.PI / 2); this.mesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ map: t, color: 0x000000, transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), quanti);
    this.mesh.name = 'paesani_macchie'; this.mesh.frustumCulled = false; this.mesh.renderOrder = 1;
  }
  inizia() { this.n = 0; }
  metti(o: THREE.Object3D) { this.m.copy(o.matrixWorld); this.m.elements[13] += 0.025; this.mesh.setMatrixAt(this.n++, this.m); }
  finisci() { this.mesh.count = this.n; this.mesh.visible = this.n > 0; this.mesh.instanceMatrix.needsUpdate = true; }
}

/** Scintille del martello: pochi punti accesi che schizzano dal ferro, rimbalzano e si spengono. Si disegnano solo mentre volano. */
class Scintille {
  punti: THREE.Points; private N = 54; private p = new Float32Array(this.N * 3); private c = new Float32Array(this.N * 3); private v = new Float32Array(this.N * 3); private eta = new Float32Array(this.N).fill(9); private vita = new Float32Array(this.N).fill(1); private k = 0;
  constructor() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.c, 3)); this.p.fill(-999);
    this.punti = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.034, vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); this.punti.frustumCulled = false; this.punti.visible = false; this.punti.name = 'paesani_scintille';
  }
  colpo(o: THREE.Vector3, dir: number) {
    for (let i = 0; i < 18; i++) { const j = this.k++ % this.N, a = dir + (Math.random() - 0.5) * 5.4, f = 0.9 + Math.random() * 2.3; this.p.set([o.x, o.y, o.z], j * 3); this.v.set([Math.sin(a) * f, 0.7 + Math.random() * 2.1, Math.cos(a) * f], j * 3); this.eta[j] = 0; this.vita[j] = 0.25 + Math.random() * 0.45; } this.terra = o.y - 0.9;
  }
  private terra = 0;
  aggiorna(dt: number) {
    let vive = 0; for (let j = 0; j < this.N; j++) { const q = j * 3; this.eta[j] += dt; const u = 1 - this.eta[j] / this.vita[j]; if (u <= 0) { this.p[q + 1] = -999; this.c.fill(0, q, q + 3); continue; } vive++; this.v[q + 1] -= 7.5 * dt; for (let i = 0; i < 3; i++) this.p[q + i] += this.v[q + i] * dt; if (this.p[q + 1] < this.terra) { this.p[q + 1] = this.terra; this.v[q + 1] *= -0.4; } this.c[q] = 3.6 * u; this.c[q + 1] = 1.25 * u * u; this.c[q + 2] = 0.22 * u * u * u; }
    this.punti.visible = vive > 0; if (vive) { this.punti.geometry.attributes.position.needsUpdate = true; this.punti.geometry.attributes.color.needsUpdate = true; }
  }
}

class Paesano {
  radice = new THREE.Group(); private misto: THREE.AnimationMixer; private fermo: THREE.AnimationAction; private ciao: THREE.AnimationAction; private maglia!: THREE.SkinnedMesh;
  private tCiao = -1; private sospeso = 0; private capo: THREE.Object3D; private alto: number; private prima = 0; private livello = 0; private ferro?: THREE.Mesh; private colpo?: THREE.Vector3;
  constructor(public id: string, private tipo: string, modello: { scene: THREE.Object3D; animations: THREE.AnimationClip[] }, mat: THREE.Material, fase: number, private regola: Regola) {
    const corpo = modello.scene; this.radice.add(corpo); this.radice.name = `paesano_${id}`; const dati = MOSSE_PAESANI[tipo];
    corpo.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) this.maglia = o as THREE.SkinnedMesh; });
    const m = this.maglia, livelli = m.userData.livelli as [number, number][]; m.material = mat; m.receiveShadow = true; m.castShadow = false; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.6);
    // stessi vertici, altri triangoli: il livello è solo un pezzo dell'indice, e l'ombra può usarne uno più leggero
    const usa = (g: THREE.BufferGeometry, l: number) => g.setDrawRange(livelli[l][0], livelli[l][1]);
    m.onBeforeRender = (_r, _s, _c, g) => usa(g, this.livello); m.onBeforeShadow = (_r, _o, _c, _sc, g) => usa(g, Math.max(this.livello, regola.formaOmbra));
    this.capo = corpo.getObjectByName('head')!; this.radice.updateMatrixWorld(true);
    this.alto = dati.testa - this.capo.getWorldPosition(new THREE.Vector3()).y;
    if (dati.ferro && dati.colpo) {      // il pezzo rovente stretto nelle tenaglie
      const [q, a] = dati.ferro, g = new THREE.BoxGeometry(0.036, 0.016, 0.17, 1, 1, 4), c = new Float32Array(g.attributes.position.count * 3), z = g.attributes.position; for (let i = 0; i < z.count; i++) { const u = THREE.MathUtils.clamp(z.getZ(i) / 0.17 + 0.5, 0, 1); c.set([0.35 + 2.6 * u, 0.05 + 0.75 * u * u, 0.02 + 0.12 * u * u], i * 3); }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3)); this.ferro = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true })); this.ferro.position.set(q[0], q[1], q[2]); this.ferro.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(a[0], a[1], a[2])); corpo.getObjectByName('hand_l')?.add(this.ferro); this.colpo = new THREE.Vector3(...(dati.colpo as [number, number, number]));
    }
    this.misto = new THREE.AnimationMixer(corpo); const clip = (n: string) => THREE.AnimationClip.findByName(modello.animations, n)!;
    this.fermo = this.misto.clipAction(clip('fermo')); this.fermo.play(); this.fermo.time = fase * dati.mosse.fermo.durata; this.prima = this.fermo.time;
    this.ciao = this.misto.clipAction(clip('saluto')); this.ciao.setLoop(THREE.LoopOnce, 1); this.ciao.clampWhenFinished = true; this.misto.update(0);
  }
  saluta() { if (this.tCiao >= 0) return; this.tCiao = 0; this.ciao.reset().play(); this.fermo.crossFadeTo(this.ciao, 0.35, false); }
  testa(v: THREE.Vector3) { this.capo.getWorldPosition(v); v.y += this.alto + 0.06; return v; }
  /** d: metri dalla camera; dEroe: metri dal giocatore. */
  aggiorna(dt: number, d: number, dEroe: number, giro: number, macchie: Macchie, scintille: Scintille, evento?: Paesani['evento']) {
    this.radice.visible = d < VISIBILI; if (!this.radice.visible) return;
    const R = this.regola.livelli; let l = 0; while (l < 3 && d > R[l] + (this.livello <= l ? 0.8 : 0)) l++; this.livello = l; if (this.ferro) this.ferro.visible = d < 32;
    const vera = dEroe < this.regola.ombra + (this.maglia.castShadow ? 0.8 : 0); this.maglia.castShadow = vera; if (!vera && d < 60) macchie.metti(this.radice);
    if (d > VIVI) return; this.sospeso += dt; if (d > SCIOLTI && giro % (d > 45 ? 4 : 2)) return; const passo = Math.min(this.sospeso, 0.25); this.sospeso = 0; const m = MOSSE_PAESANI[this.tipo].mosse;
    if (this.tCiao >= 0) { this.tCiao += passo; if (this.tCiao > m.saluto.durata - 0.4) { this.tCiao = -1; this.fermo.reset().play(); this.fermo.time = 0; this.prima = 0; this.ciao.crossFadeTo(this.fermo, 0.4, false); } }
    this.misto.update(passo);
    if (this.tCiao < 0) { const t = this.fermo.time; for (const [q, nome] of m.fermo.eventi) if (this.prima <= t ? q > this.prima && q <= t : q > this.prima || q <= t) { const o = this.radice.localToWorld((this.colpo ?? new THREE.Vector3(0, 1, 0)).clone()); if (nome === 'martello' && d < 32) scintille.colpo(o, this.radice.rotation.y); evento?.(nome, o); } this.prima = t; }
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
  const mappa = caricaMappa('valle_lumeria'); const trame = await caricaModello(DOVE + 'trame.glb'); const tutti = new Map<string, Paesano>(); const V = new THREE.Vector3(), Z = new THREE.Vector3(); let giro = 0;
  const regola: Regola = REGOLE[(opzioni.qualita ?? 'alta') as keyof typeof REGOLE] ?? REGOLE.alta, gente = presenze(mappa.png), macchie = new Macchie(gente.length), scintille = new Scintille(); scena.add(macchie.mesh, scintille.punti);
  const tinte = new Map<number, THREE.Material>(), materiale = (t = 0xffffff) => { let m = tinte.get(t); if (!m) { m = preparaMateriale(trame.scene, t); tinte.set(t, m); } return m; };
  await Promise.all(gente.map(async (p, i) => {
    if (!MOSSE_PAESANI[p.modello]) return;
    try {
      const modello = await caricaModello(`${DOVE}${p.modello}.glb`), a = new Paesano(p.id, p.modello, { scene: clonaScheletro(modello.scene), animations: modello.animations }, materiale(p.tinta), (i * 0.37) % 1, regola);
      a.radice.position.set(p.x, mappa.altezza(p.x, p.z), p.z); a.radice.rotation.y = p.dir; scena.add(a.radice); a.radice.updateMatrixWorld(true); tutti.set(p.id, a);
    } catch (e) { console.error('paesano', p.id, e); }
  }));
  const r: Paesani = {
    evento: opzioni.evento,
    aggiorna(dt, _tempo, camera, eroe) {
      giro++; camera.getWorldPosition(Z); if (!eroe) { camera.getWorldDirection(V).setY(0).normalize().multiplyScalar(6.5).add(Z); eroe = V; } let k = 0; macchie.inizia();
      for (const a of tutti.values()) { const p = a.radice.position; a.aggiorna(dt, p.distanceTo(Z), Math.hypot(p.x - eroe.x, p.z - eroe.z), giro + k++, macchie, scintille, r.evento); } macchie.finisci(); scintille.aggiorna(Math.min(dt, 0.05));
    },
    saluta(id) { tutti.get(id)?.saluta(); },
    testa(id) { const a = tutti.get(id); return a ? a.testa(new THREE.Vector3()) : new THREE.Vector3(); },
  };
  return r;
}
