// Un mostro sullo schermo: modello GLB condiviso, tinta e taglia della specie, tre livelli di dettaglio sulle stesse ossa, animazione più rara da lontano (docs/20.11).
import { soloOmbra } from '../grafica/ombra.ts';
import { posaNuova, rendiPigro } from '../grafica/pigro.ts';
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { Azione, SchedaEntita } from '@vaelora/protocol';
import { caricaModello } from '../grafica/carica.ts';
import { AL_CHIUSO, fondi, nomePezzo, restituisci, svanito, type Fusa, type Svanito, type Tinta } from './fusa.ts';
import { morde } from './morso.ts';
import { Reazione } from './reazione.ts';
import { Vivo } from './vivo.ts';
import { Crollo } from './crollo.ts';
import { ARMI, formeDi } from './arma-a-terra.ts';
import { dirada } from './dirada.ts';
import { rifletti } from './riflesso.ts';
import { mescola, type Andatura } from './trotto.ts';
import { PosaContinua } from './posa.ts';

/** Quello che il regista sa fare con chiunque si muova: mostri e altri giocatori. */
export interface Corpo { /** solo giocatori: con chi si sta battendo adesso; la testa resta su di lui finché il colpo è fresco */ fissa?(chi: { x: number; y: number; z: number; corpo?: { altezza: number } | null }): void; /** solo giocatori: grado di arma e armatura, anche quando cambia in gioco */ aspetto?(a: SchedaEntita['aspetto']): void; /** solo mostri: il Lupo d'Ombra prima di attaccare */ nascondi?(si: boolean): void; /** solo giocatori: è diventato, o non è più, un bersaglio */ nemico?(si: boolean): void; /** solo chi porta un'arma: la lama sta tagliando, e dove sono punta ed elsa */ taglia?: boolean; lama?(punta: THREE.Vector3, base: THREE.Vector3): boolean; readonly radice: THREE.Object3D; readonly altezza: number; stato(a: Azione, v: number): void; mossa(id: string, durata: number, impatto?: number): void; /** solo mostri: è un capo */ grande?: boolean; /** solo mostri: appena nato davanti agli occhi */ nasce?(): void; /** solo giocatori: dove ha il petto, nel mondo */ steso?(): { x: number; z: number } | null; /** solo giocatori: fermo cinque secondi a tornare, rialzare, chiamare */ canta?(id: string, acceso: boolean, con?: { x: number; z: number }): void; colpito(forte?: boolean, aTerra?: boolean, pesante?: boolean): void; /** colpo di frusta su schiena e testa, sopra qualunque animazione: verso della spinta nel mondo, lato della lama (-1..1), forza */ frusta?(dir: number, lato: number, forza: number): void; /** solo mostri, appena morti: tra quanti secondi il corpo sbatte a terra */ readonly schianto?: number; /** quanto lo porta via il colpo che lo uccide: metri e secondi */ readonly scorre?: { metri: number; dura: number }; readonly mole?: number; /** solo mostri: il corpo a terra si dissolve, 0..1 */ svanisce?(k: number): void; /** cede da solo ai colpi (gioco/reazione.ts): non va inclinato tutto intero */ readonly molle?: boolean; /** dal centro al muso, in metri */ readonly lungo?: number; /** la specie ha la sua animazione di caduta */ readonly sa?: (clip: string) => boolean; aggiorna(dt: number, distanza: number): void; libera(): void; /** solo giocatori: in sella, seduto */ scheda?(s: SchedaEntita): void; /** solo giocatori: pesca, piccone, raccolta */ lavora?(fa: 'pesca' | 'scava' | 'coglie' | null, dati?: { fase?: string; dove?: { x: number; y: number; z: number }; preso?: boolean }): void; gesto?(id: string, con?: { x: number; z: number }): void }
let tinte: Promise<Record<string, Tinta>> | null = null;
const leggiTinte = () => (tinte ??= fetch('/modelli/mostri/tinte.json').then((r) => r.json()).catch(() => ({})));
const materiali = new Map<string, THREE.Material>();
/** un materiale per specie, condiviso da tutto il branco */
/** in ombra le bestie si perdevano nel prato: un filo di cielo sul contorno le stacca sempre dal fondo */
function contorno(m: THREE.MeshStandardMaterial) { if (m.userData.contorno || m.name === 'bagliore' || m.name === 'occhi') return dirada(m); m.userData.contorno = true; const prima = m.onBeforeCompile, chiave = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => { prima.call(m, s, r); s.uniforms.uChiuso = AL_CHIUSO; s.fragmentShader = ('uniform float uChiuso;\n' + s.fragmentShader).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float orlo = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition))); totalEmissiveRadiance += vec3(.50, .60, .74) * (.09 * pow(orlo, 2.8)) + uChiuso * (pow(dot(diffuseColor.rgb, vec3(.35, .5, .15)), .8) * vec3(.54, .52, .48) * .40 + vec3(.46, .56, .70) * .34 * pow(orlo, 2.8)); }'); }; m.customProgramCacheKey = () => chiave + 'contorno'; m.needsUpdate = true; return dirada(m); }
/** Il pelo trasparente visto da vicino, tenuto fuori dalla maglia unica: prima si spegne il colore della trama, poi si tinge. Moltiplicare un pelo rosso per l'argento darebbe ancora rosso (la stessa cosa per il resto del corpo sta in fusa.ts). */
function spegni(n: THREE.MeshStandardMaterial, g: number, c: number) {
  n.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '').replace('#include <color_fragment>', `vec4 tinta = diffuseColor; diffuseColor = vec4(1.);\n#include <map_fragment>\n#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.35, .5, .15))), ${g.toFixed(3)}) * ${c.toFixed(3)}; diffuseColor *= tinta;`); };
  const chiave = `spento${g}|${c}`; n.customProgramCacheKey = () => chiave;
}
/** Il Lupo d'Ombra prima di attaccare: quasi trasparente, ma senza vedergli dentro le zampe di là. */
const velati = new Map<string, THREE.Material>();
function velato(m: THREE.Material) { let n = velati.get(m.uuid); if (!n) { n = m.clone(); n.onBeforeCompile = m.onBeforeCompile; const k = m.customProgramCacheKey(); n.customProgramCacheKey = () => k + 'velo'; n.transparent = true; n.opacity = 0.2; n.depthWrite = true; velati.set(m.uuid, n); } return n; }
function vesti(m: THREE.MeshStandardMaterial, specie: string, t?: Tinta) {
  if (!t || m.name === 'bagliore' || m.name === 'occhi') return contorno(m); const k = specie + '|' + m.uuid; let n = materiali.get(k) as THREE.MeshStandardMaterial | undefined;
  if (!n) { n = m.clone(); n.color.set(t.colore); if (t.luce) n.emissive.set(t.luce); if ((t.opacita ?? 1) < 1) { n.transparent = true; n.opacity = t.opacita!; } if (t.grigio || t.chiaro) spegni(n, t.grigio ?? 0, t.chiaro ?? 1); contorno(n); materiali.set(k, n); } return n;
}

/** La simulazione dice attacca1 (il morso) o attacca2 (quello annunciato): la specie dice con quale animazione. Con tre attacchi il primo si alterna con il terzo; la parata non è un attacco. */
export function mossaDi(id: string, attacchi: string[] | undefined, quante: number) {
  const v = attacchi?.filter((a) => a !== 'parata'); if (!v?.length || (id !== 'attacca1' && id !== 'attacca2')) return id;
  return id === 'attacca2' ? v[Math.min(1, v.length - 1)] : v.length > 2 && quante % 2 ? v[2] : v[0];
}

/** quanto corre la clip di passo o corsa per andare alla velocità vera; oltre un certo punto meglio scivolare un poco che sembrare un film accelerato */
export const ritmo = (v: number, suo: number) => Math.max(0.6, Math.min(1.6, v / suo));
/** una clip in due tempi: fino al colpo e dopo il colpo. undefined se verrebbe troppo lenta o troppo svelta: allora va tutta uguale */
export function dueTempi(clip: number, colpo: number | undefined, durata: number, impatto: number | undefined): [number, number] | undefined {
  if (!colpo || !impatto || impatto < 0.08 || durata - impatto < 0.1 || colpo > clip - 0.05) return undefined; const a = colpo / impatto, b = (clip - colpo) / (durata - impatto); return a > 0.35 && a < 3 && b > 0.35 && b < 3 ? [a, b] : undefined;
}
/** quanto sono lente a girarsi le bestie grosse */ const PESANTI: Record<string, number> = { orso: 1.5, cinghiale: 1.15, bruto: 1.2, bruto_b: 1.2, re_scheletro: 1.5 };
const ANDATURE = ['cammina', 'trotta', 'corre', 'lato_s', 'lato_d'];
/** in queste animazioni i piedi stanno piantati */ const FERMI = new Set(['fermo', 'fermo2', 'colpito', 'ululato', 'parata']);
const accesi = new Map<string, THREE.MeshStandardMaterial>();
/** la versione accesa per il colpo. I bagliori (occhi di brace, rune) sono già luce pura e non hanno emissione: restano come sono, altrimenti il disegno si ferma con un errore */
export function lucente(m: THREE.MeshStandardMaterial) { if (m.userData.spento || !m.emissive) return m; let n = accesi.get(m.uuid); if (!n) { n = m.clone(); n.userData = {}; n.emissive = new THREE.Color(1, 0.62, 0.28); n.emissiveIntensity = m.name === 'pelo' ? 0.35 : 1.5; n.emissiveMap = null;
  // solo il contorno si accende: dentro si vedono ancora pelo e muscoli
  n.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '{ float orlo = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition))); float lontano = length(vViewPosition); totalEmissiveRadiance *= .003 + pow(orlo, 6. + 1.7 * max(0., lontano - 4.)) * min(1., 25. / (lontano * lontano)); }'); }; n.customProgramCacheKey = () => 'colpito'; n.userData = { spento: m }; dirada(n); accesi.set(m.uuid, n); } return n; }

/** Quanto è alta e quanto sporge davanti una specie: si misura una volta sola, su un vertice ogni tanto. Misurare ogni bestia che compare fermava il gioco per decine di millisecondi. */
const misure = new Map<string, [number, number]>();
function misura(specie: string, maglie: THREE.Mesh[]) {
  let r = misure.get(specie); if (r) return r; const v = new THREE.Vector3(); r = [-1e9, -1e9];
  for (const m of maglie) { const n = m.geometry.attributes.position.count, passo = Math.max(1, Math.floor(n / 1500)); for (let i = 0; i < n; i += passo) { m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld); if (v.y > r[0]) r[0] = v.y; if (v.z > r[1]) r[1] = v.z; } }
  misure.set(specie, r); return r;
}

/** Le maglie uniche di una specie: si fanno una volta e le usa tutto il branco (gioco/fusa.ts). */
/** quello che il modello dice delle sue mosse: metri al secondo di passo e corsa, e in che istante della clip arriva ogni colpo */ interface Passi { modello: string; passo: number; /** metri al secondo del trotto: 0 se la specie non ce l'ha */ trotto: number; corsa: number; /** metri al secondo del passo di lato, col petto verso il nemico: 0 se non ce l'ha */ lato: number; colpo: Record<string, number>; /** andature: a che punto della clip la zampa davanti sinistra tocca terra (0..1) e quanti passi interi contiene */ giro: Record<string, [number, number]> }
const fuse = new Map<string, Promise<Fusa & { clip: THREE.AnimationClip[]; tinta?: Tinta; passi: Passi; armi: ReturnType<typeof formeDi> }>>();
/** Le mosse allo specchio di un modello (nome + ALTRO), una volta per tutte le sue specie: cade, incassa e morde da una parte o dall'altra. Un respiro tra l'una e l'altra: si fanno mentre si gioca. Chi porta un'arma non colpisce con la mano sbagliata */
const ALTRO = '|', specchi = new WeakMap<THREE.AnimationClip[], Promise<THREE.AnimationClip[]>>();
function conSpecchio(clip: THREE.AnimationClip[], scena: THREE.Object3D) { let q = specchi.get(clip); if (!q) { const bestia = !!scena.getObjectByName('scapola_s'); specchi.set(clip, (q = (async () => { const nuove = [...clip]; if (bestia) for (const n of ['attacca1', 'attacca3']) { const i = nuove.findIndex((x) => x.name === n); if (i < 0) continue; await new Promise((f) => setTimeout(f, 0)); nuove[i] = morde(nuove[i]!, clone(scena)); } for (const n of ['colpito', 'caduto', ...(bestia ? ['attacca1', 'attacca3'] : [])]) { const c = nuove.find((x) => x.name === n); if (!c) continue; await new Promise((f) => setTimeout(f, 0)); nuove.push(rifletti(c, scena, n + ALTRO)); } const [p, v] = ['cammina', 'corre'].map((n) => clip.find((x) => x.name === n)); if (!bestia && p && v && !clip.some((x) => x.name === 'trotta')) { await new Promise((f) => setTimeout(f, 0)); const m = mescola(p, v, clone(scena), 0.45); if (m) { nuove.push(m.clip); svelti.set(nuove, m.dati); } } return nuove; })())); } return q; }
/** il passo svelto di chi va su due gambe, nato dal passo e dalla corsa (trotto.ts) */ const svelti = new WeakMap<THREE.AnimationClip[], Andatura>();
async function fusa(specie: string, base: string) {
  // il corpo lo dice `modello` delle tinte (predone, predona, bruto): `base` viene dai dati, che per tutte le persone dicono "umano"
  const t = (await leggiTinte())[specie] as Tinta | undefined, apri = (m: string) => caricaModello(`/modelli/mostri/${m}.glb`).then((g) => [`/modelli/mostri/${m}`, g] as const), [strada, g] = await (t?.modello && t.modello !== base ? apri(t.modello).catch(() => apri(base)) : apri(base));
  const [g1, g2] = await Promise.all([caricaModello(`${strada}_l1.glb`).catch(() => null), caricaModello(`${strada}_l2.glb`).catch(() => null)]);
  const veste = (m: THREE.MeshStandardMaterial) => { const v = vesti(m, specie, t); return [v, lucente(v)] as [THREE.Material, THREE.Material]; }, f = fondi([g.scene, g1?.scene ?? null, g2?.scene ?? null], g.animations, t, veste), sagoma = clone(g.scene), via: THREE.Object3D[] = [];
  // nella copia restano le ossa e i nodi animati; delle maglie solo quelle che si deformano da sole (la corda dell'arco), se la specie le porta
  sagoma.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const n = nomePezzo(m); if (!m.geometry.morphAttributes.position || (n.startsWith('acc_') && !t?.accessori?.includes(n))) via.push(m); }); for (const o of via) { if (ARMI.test(o.name) && o.parent) { /* al posto della maglia di un'arma resta il suo nodo */ const n = new THREE.Object3D(); n.name = o.name; n.position.copy(o.position); n.quaternion.copy(o.quaternion); n.scale.copy(o.scale); o.parent.add(n); for (const f of [...o.children]) n.add(f); } o.removeFromParent(); }
  const passi: Passi = { modello: strada.replace(/.*\//, ''), passo: 0, trotto: 0, corsa: 0, lato: 0, colpo: {}, giro: {} }, scala = t?.scala ?? 1, b = strada.endsWith('_b'); g.scene.traverse((o) => { const u = o.userData as { velocitaPasso?: number; velocitaTrotto?: number; velocitaCorsa?: number; velocitaLato?: number; colpo?: Record<string, number>; appoggi?: Record<string, { As?: string }> }; for (const n of ANDATURE) { const a = u.appoggi?.[n]?.As?.slice(0, -1); if (!a) continue; const t: number[] = []; for (let i = 0; i < a.length; i++) if (a[i] === '1' && a[(i + a.length - 1) % a.length] === '0') t.push(i); if (t.length) passi.giro[n] = [t[0]! / a.length, t.length]; } if (u.velocitaPasso) passi.passo = u.velocitaPasso * scala; if (u.velocitaTrotto) passi.trotto = u.velocitaTrotto * scala; if (u.velocitaCorsa) passi.corsa = u.velocitaCorsa * scala; if (u.velocitaLato) passi.lato = u.velocitaLato * scala; if (u.colpo) for (const [n, s] of Object.entries(u.colpo)) { const [m, gemello] = n.split('~'); if (b === !!gemello || !(m in passi.colpo)) passi.colpo[m] = s; } });
  const clip = await conSpecchio(g.animations, g.scene), m = svelti.get(clip); if (m) { passi.trotto = m.v * scala; for (const n of ['cammina', 'trotta', 'corre'] as const) passi.giro[n] = [m.fase[n], 1]; }
  return { ...f, sagoma, clip, tinta: t, passi, armi: formeDi(f.livelli[0]!.map((x) => x.geometria), f.ossa, f.inversi) };
}
export class Creatura implements Corpo {
  readonly radice = new THREE.Group(); private mixer!: THREE.AnimationMixer; /** da una mossa all'altra senza salti */ private posa!: PosaContinua; private clip = new Map<string, THREE.AnimationAction>(); private ora = ''; private resto = 0; altezza = 1; lungo = 0.6; morto = false; private una = 0;
  private livelli: THREE.Mesh[][] = [[], [], []]; private ombra: THREE.Mesh[] = []; private vivo = -1; private ossa: [THREE.Object3D, number][] = [];
  static async crea(specie: string, base: string, vicino = 0): Promise<Creatura> {
    const k = specie + '|' + base; let attesa = fuse.get(k); if (!attesa) { fuse.set(k, (attesa = fusa(specie, base))); attesa.catch(() => fuse.delete(k)); } const f = await attesa, t = f.tinta;
    const c = new Creatura(), corpo = clone(f.sagoma), perNome = new Map<string, THREE.Object3D>(); corpo.traverse((o) => { if (!perNome.has(o.name)) perNome.set(o.name, o); });
    const scheletro = (c.scheletro = new THREE.Skeleton(f.ossa.map((n) => perNome.get(n) as THREE.Bone), f.inversi)), lega = (g: THREE.BufferGeometry, m: THREE.Material) => { const n = new THREE.SkinnedMesh(g, m); n.bind(scheletro, new THREE.Matrix4()); corpo.add(n); return n; };
    corpo.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.material = vesti(m.material as THREE.MeshStandardMaterial, specie, t); m.userData.coppia = [m.material, lucente(m.material as THREE.MeshStandardMaterial)]; m.castShadow = false; m.receiveShadow = true; c.livelli[0].push(m); });
    f.livelli.forEach((l, i) => { for (const q of l) { const n = lega(q.geometria, q.mat); n.name = 'fusa_' + i; n.userData.coppia = [q.mat, q.acceso, q.spento ?? q.mat]; n.castShadow = !f.ombra; n.receiveShadow = true; c.livelli[i].push(n); } });
    if (f.ombra) { const n = soloOmbra(lega(f.ombra, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, /* le facce di sotto di un corpo coricato stanno già nell'erba: solo con quelle l'ombra cominciava un palmo più in là, e pareva sospeso */ shadowSide: THREE.DoubleSide }))); n.name = 'fusa_ombra'; c.ombra.push(n); }
    for (const [n, k] of Object.entries(t?.ossa ?? {})) { const b = perNome.get(n); if (b) c.ossa.push([b, k]); }
    corpo.scale.multiplyScalar(t?.scala ?? 1); c.radice.add(corpo); c.vicino = vicino; c.mostra(vicino);
    corpo.updateMatrixWorld(true); const [alto, lungo] = misura(specie, c.livelli[0]); c.altezza = Math.max(0.5, alto); c.lungo = Math.max(0.4, lungo); /* in un branco nessuno è grande uguale: qualche centimetro in più o in meno, col passo in proporzione */ const stazza = 0.95 + Math.random() * 0.1; corpo.scale.multiplyScalar(stazza); corpo.updateMatrixWorld(true); c.reazione = new Reazione(c.radice, perNome, Math.min(1.9, c.altezza), corpo); c.corpo = corpo; c.crollo = new Crollo(c.radice, corpo, perNome, f.passi.modello, f.armi); c.vita = new Vivo(corpo, perNome, PESANTI[f.passi.modello] ?? 1); c.bestia = perNome.has('scapola_s'); { // fuori dal quadro non si disegna: una sfera larga che contiene anche salti e cadute
      const r = c.altezza + c.lungo + 0.8, su = new THREE.Vector3(), g = new THREE.Vector3(); for (const m of [...c.livelli.flat(), ...c.ombra]) { m.getWorldScale(g); (m as THREE.SkinnedMesh).boundingSphere = new THREE.Sphere(m.worldToLocal(su.set(0, c.altezza * 0.5, 0)).clone(), r / Math.max(1e-4, Math.min(g.x, g.y, g.z))); m.frustumCulled = (m as THREE.SkinnedMesh).isSkinnedMesh === true; } }
    c.mixer = new THREE.AnimationMixer(corpo); c.posa = new PosaContinua(f.clip, perNome); for (const a of f.clip) c.clip.set(a.name, c.mixer.clipAction(a)); c.attacchi = t?.attacchi; if (specie === 'iena_ridente') c.risata = 4 + Math.random() * 14; c.passi = { ...f.passi, passo: f.passi.passo * stazza, trotto: f.passi.trotto * stazza, corsa: f.passi.corsa * stazza, lato: f.passi.lato * stazza }; c.stato('fermo', 0); c.mixer.update(Math.random() * (c.clip.get('fermo')?.getClip().duration ?? 3)); /* un gruppo appena nato non sta tutto nella stessa posa */ rendiPigro(c.radice); return c;
  }
  private vicino = 0; /** cammina su quattro zampe */ private bestia = false;
  private mostra(l: number) { while (l > 0 && !this.livelli[l].length) l--; if (l === this.vivo) return; this.vivo = l; this.livelli.forEach((q, i) => { for (const m of q) m.visible = i === l; }); }
  /** la mossa che va adesso è quella allo specchio */ private riflesso = false; private azione?: THREE.AnimationAction; private vai(nome: string, unaVolta: boolean, durata?: number, passaggio = 0.12) {
    const a = (this.riflesso && this.clip.get(nome + ALTRO)) || this.clip.get(nome); if (!a || (this.ora === nome && !unaVolta)) return; const prima = this.azione; this.azione = a;
    this.reazione.ripristina(); this.vita.ripristina(); this.posa.cambia(passaggio && passaggio * 1.4 + 0.04); a.reset(); a.setLoop(unaVolta ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = unaVolta; a.timeScale = durata ? a.getClip().duration / durata : 1; a.play(); if (prima && prima !== a) prima.stop(); this.ora = nome; this.cambio = undefined;
  }
  stato(a: Azione, v: number) {
    if (a === 'morto') { if (!this.morto) { this.morto = true; this.muore(); this.acceso = true; this.lampo = Math.max(this.lampo, 0.02); } return; }
    if (this.morto) { this.morto = false; this.crollo.basta(); this.posto(this.grezzo); this.corpo.rotation.x = this.corpo.rotation.z = 0; this.acceso = true; this.accendi(false); } if (a === 'a_terra' && this.cade()) { this.una = Math.max(this.una, 0.1); return; } if (this.una > 0) return; const p = this.passi, /* chi gira attorno al nemico, su due gambe, non gli mostra il fianco: passi incrociati di lato, petto e arma verso di lui */ lato = p.lato && v > p.lato * 0.4 && v < p.lato * 1.45 ? this.vita.traverso : 0, nome = lato ? (lato > 0 ? 'lato_s' : 'lato_d') : p.trotto && v > p.passo * (this.ora === 'trotta' ? 1.4 : 1.6) && v < p.corsa * ((this.ora === 'trotta' ? 0.76 : 0.7) + (this.bestia ? 0 : 0.1)) ? 'trotta' : a === 'corre' || v > 3 ? 'corre' : a === 'cammina' || v > 0.3 ? 'cammina' : 'fermo'; this.v = v;
    if (nome === 'fermo' && this.ora === 'fermo2' && this.clip.get('fermo2')!.isRunning()) return; this.riflesso = false; const da = this.ora, prima = this.azione, tp = prima ? prima.time / prima.getClip().duration : 0; this.vai(nome, false, undefined, 0.2); if (this.ora !== da && (nome !== 'fermo' || ANDATURE.includes(da))) this.innesta(nome, da, tp);
    const suo = lato ? p.lato : nome === 'corre' ? p.corsa : nome === 'trotta' ? p.trotto : nome === 'cammina' ? p.passo : 0; if (suo && v > 0.1) this.clip.get(nome)?.setEffectiveTimeScale(ritmo(v, suo) * (this.vita.indietro ? -1 : 1)); // le zampe vanno alla velocità vera: non scivolano
  }
  /** Dal passo al trotto alla corsa la zampa che stava per toccare tocca; chi parte da fermo, o si ferma, comincia ognuno da un punto suo: un branco che scatta insieme galoppava all'unisono */
  private innesta(nome: string, da: string, tp: number) { const a = this.azione!, d = a.getClip().duration, g = this.passi.giro[nome] ?? [0, 1], h = ANDATURE.includes(nome) && ANDATURE.includes(da) ? this.passi.giro[da] ?? [0, 1] : null; if (!h) { a.time = Math.random() * d * (nome === 'fermo' && !this.bestia ? 0.3 : 0.999); return; } const f = (tp - h[0]) * h[1]; a.time = ((((g[0] + (f - Math.floor(f)) / g[1]) % 1) + 1) % 1) * d; }
  /** impatto: quando arriva il danno. La clip corre o aspetta fino a lì, così il morso si chiude nell'istante in cui fa male */
  mossa(id: string, durata: number, impatto?: number) { if (this.morto) return; id = mossaDi(id, this.attacchi, this.colpi++); if (!this.clip.has(id)) id = 'attacca1'; this.riflesso = this.clip.has(id + ALTRO) && Math.random() < 0.5; this.vai(id, true, durata, 0.06); this.una = durata; const a = this.azione, r = a && dueTempi(a.getClip().duration, this.passi.colpo[id], durata, impatto); if (a && r) { a.timeScale = r[0]; this.cambio = { a, t: this.passi.colpo[id], k: r[1] }; } }
  private passi: Passi = { modello: '', passo: 0, trotto: 0, corsa: 0, lato: 0, colpo: {}, giro: {} }; private cambio?: { a: THREE.AnimationAction; t: number; k: number }; private aGesto = 5 + Math.random() * 20; /** un capo pesa: le abilità lo scuotono, non lo sbalzano */ set grande(si: boolean) { this.reazione.peso = si ? 0.45 : 1; }
  /** appena nato sotto gli occhi di chi gioca: chi ha la mossa si ricompone e si alza da terra */ nasce() { const a = this.clip.get('rialza'); if (!a || this.morto || this.una > 0) return; this.riflesso = false; this.vai('rialza', true, 2.6, 0); this.una = 2.5; }
  private attacchi: string[] | undefined; private colpi = 0; /** solo la Iena Ridente: secondi alla prossima risata, da ferma */ private risata = Infinity;
  /** nascosta: quasi trasparente finché non attacca */
  nascondi(si: boolean) { if (si === this.nascosta) return; this.nascosta = si; this.acceso = true; this.accendi(false); for (const o of this.ombra) o.visible = !si; } private nascosta = false;
  readonly sa = (clip: string) => this.clip.has(clip);
  /** buttato a terra: vola sul fianco, scalcia, si rimette in piedi */
  cade(durata = 1.55) { if (!this.clip.has('caduto') || this.morto) return false; if (this.ora !== 'caduto' || !this.azione?.isRunning()) { this.riflesso = this.verso(); this.vai('caduto', true, durata, 0.05); this.una = durata - 0.05; } return true; }
  /** L'animazione del colpo parte solo da ferma e non ricomincia se sta già andando: il resto lo fa la reazione, che si somma a tutto (gioco/reazione.ts) */
  colpito(forte = false, aTerra = false, pesante = false) { if (this.morto) return; this.lampo = forte ? 0.07 : 0.045; this.accendi(true); if (aTerra && this.cade()) return; const c = this.azione; /* chi ha già dato il suo colpo e sta tornando in guardia incassa con tutto il corpo: prima finiva il gesto come se niente fosse */ const scoperto = this.attacca && !!c && c.time > (this.passi.colpo[this.ora] ?? 9) + 0.12; if (this.una > 0 && !scoperto && (!pesante || this.ora === 'caduto')) return; if (this.ora === 'colpito' && !pesante && c && c.isRunning() && c.time < c.getClip().duration * 0.7) return; this.riflesso = !this.riflesso; this.vai('colpito', true, forte ? 0.62 : 0.5, 0.09); this.una = forte ? 0.4 : 0.3; this.fermo = pesante ? 0.07 : 0; }
  private reazione!: Reazione; private vita!: Vivo; private v = 0; private presa = 1; private cede = 1; /** cede da sola ai colpi: chi la sposta non deve inclinarla tutta intera */ readonly molle = true;
  set terra(f: (x: number, z: number) => number) { this.reazione.terra = f; }
  /** chi ha davanti: lo guarda */ set davanti(f: () => { x: number; z: number } | undefined) { this.vita.nemico = f; } /** quanto è pronto a girarsi */ get agile() { return 13 / (PESANTI[this.passi.modello] ?? 1); }
  frusta(dir: number, lato: number, forza: number) { if (this.morto) return; this.botta = { dir, forza }; this.reazione.colpo(dir, lato, forza * (!this.bestia && this.attacca ? 1.45 /* a metà del colpo la mossa non si ferma: si deve vedere dalle spalle */ : 1)); }
  private get attacca() { return this.una > 0 && this.ora.startsWith('attacca'); }
  /** l'ultimo colpo preso: da che parte spinge e quanto */ private botta = { dir: 0, forza: 0.75 };
  /** le cadute dei modelli vanno sul fianco destro: allo specchio se il colpo spinge a sinistra. Da davanti o da dietro capita */
  private verso() { const s = Math.sin(this.botta.dir - this.radice.rotation.y - this.vita.giro); return Math.abs(s) < 0.35 ? Math.random() < 0.5 : s > 0; }
  /** Muore (29/12, terzo giro): nessuna caduta già disegnata. Il corpo ha un peso e cade davvero, dalla posa in cui è e dalla parte dove lo spinge il colpo (gioco/crollo.ts): nessuno muore uguale a chi gli sta accanto */
  private muore() {
    this.reazione.gira = false; this.crollo.terra = this.reazione.terra; this.radice.updateMatrixWorld(true); /* se torna vivo le ossa ripartono da come le aveva lasciate l'animazione: il mixer riscrive solo quelle che cambiano */ const disegnato = this.pose(); this.reazione.ripristina(); this.vita.ripristina(); this.posa.ripristina(); this.grezzo = this.pose(); this.posto(disegnato); this.crollo.parte(this.botta.dir, this.botta.forza);
  }
  private grezzo: [THREE.Object3D, THREE.Vector3, THREE.Quaternion][] = []; private pose() { const r: Creatura['grezzo'] = []; this.corpo.traverse((o) => { if (o !== this.corpo && !(o as THREE.Mesh).isMesh) r.push([o, o.position.clone(), o.quaternion.clone()]); }); return r; }
  private posto(p: Creatura['grezzo']) { for (const [o, a, q] of p) { o.position.copy(a); o.quaternion.copy(q); } }
  private crollo!: Crollo;
  /** appena morto: tra quanti secondi il corpo sbatte a terra, e quanto pesa (1 = una persona) */ get schianto() { return this.crollo.tonfo; } /** quanto lo porta via il colpo che lo uccide: metri e secondi */ get scorre() { return this.crollo.scorre; } get mole() { return PESANTI[this.passi.modello] ?? 1; }
  /** il corpo colpito sbianca per un attimo: due materiali pronti per specie, nessuno nasce durante il combattimento */
  /** solo al caricamento: tutto visibile, spento o colpito */ provino(acceso: boolean) { for (const l of this.livelli) for (const m of l) m.visible = true; this.accendi(acceso); }
  private lampo = 0; private acceso = false; /** il corpo si blocca sulla posa più storta, poi riparte: il colpo si legge */ private fermo = 0;
  private accendi(si: boolean) { if (si === this.acceso) return; this.acceso = si; for (const l of this.livelli) for (const m of l) { const q = (m.userData.coppia as THREE.Material[])[si ? 1 : this.morto ? 2 : 0] ?? (m.userData.coppia as THREE.Material[])[0]; m.material = this.nascosta && !si ? velato(q) : q; } }
  aggiorna(dt: number, distanza: number) {
    if (this.acceso && (this.lampo -= dt) <= 0) this.accendi(false);
    if (this.ora === 'fermo' && (this.risata -= dt) <= 0) { this.risata = 14 + Math.random() * 16; if (this.clip.has('ululato')) { const q = this.clip.get('ululato')!.getClip().duration; this.vai('ululato', true, q, 0.25); this.una = q - 0.1; } } /* ogni tanto, da calmi, un gesto diverso: annusa, si gratta, si guarda attorno */ if (this.ora === 'fermo' && this.reazione.allerta < 0.05 && (this.aGesto -= dt) <= 0) { this.aGesto = 14 + Math.random() * 16; this.vai('fermo2', true, undefined, 0.35); } this.una -= dt; this.resto += dt; const v = this.vivo; if (!this.svaniti.length) /* chi parte dal modello leggero (qualità bassa) passa prima al terzo: con tre branchi per specie se ne vedono molti insieme */ this.mostra(Math.max(this.vicino, distanza < (v > 0 ? 12 : 14) ? 0 : distanza < (v > 1 ? 28 : 32) * (this.vicino > 0 ? 0.4 : 1) ? 1 : 2));
    if (this.morto) { this.crollo.passa(dt); this.resto = 0; posaNuova(this.radice); return; }
    if (this.resto < (distanza < 24 /* erano 18: chi ti corre addosso da dieci metri si muoveva a mezzi fotogrammi */ ? 0 : distanza < 35 ? 0.033 : 0.066)) return; const c = this.fermo > 0 && this.ora === 'colpito' ? this.azione : undefined; if (c && c.time > c.getClip().duration * 0.22) this.fermo -= this.resto; else { this.reazione.ripristina(); this.vita.ripristina(); this.posa.ripristina(); this.clip.get('fermo')?.setEffectiveTimeScale(1 + 0.55 * this.reazione.allerta); this.mixer.update(this.resto); if (this.cambio && this.cambio.a.time >= this.cambio.t) { this.cambio.a.setEffectiveTimeScale(this.cambio.k); this.cambio = undefined; } }
    this.reazione.ripristina(); this.vita.ripristina(); this.posa.ripristina(); this.posa.applica(this.resto); for (const [o, k] of this.ossa) o.scale.setScalar(k); if (this.ora === 'caduto' || this.ora === 'rialza') this.vita.lascia(this.resto); else { const q = this.radice; this.vita.applica(this.resto, q.position.x, q.position.z, q.rotation.y, this.v, this.ora, distanza < 26); this.reazione.gira = this.vita.gira; } { const giu = this.ora === 'caduto'; this.presa += ((giu ? 0 : 1) - this.presa) * (1 - Math.exp(-(giu ? 22 : 9) * this.resto)); /* a terra la reazione si spegne e poi torna, senza scatti */ if (distanza < 30 && this.presa > 0.03) this.reazione.applica(this.resto, FERMI.has(this.ora), (this.cede += ((/^attacca|tiro/.test(this.ora) ? 0.7 : 1) - this.cede) * (1 - Math.exp(-12 * this.resto))) * this.presa, this.presa); else this.reazione.dimentica(); } this.resto = 0; posaNuova(this.radice);
  }
  private svaniti: Svanito[] = [];
  /** si scioglie in cenere dai bordi, dov'è: prima sprofondava nel prato tutto intero. I ciuffi e gli occhi trasparenti se ne vanno per primi */
  svanisce(k: number) {
    if (!this.svaniti.length) { this.accendi(false); this.lampo = 9; for (const m of this.livelli[this.vivo]) { const spento = (m.userData.coppia as THREE.Material[])[2]; if (!spento || (m.material as THREE.Material).name !== 'fusa') { m.userData.primo = true; continue; } const s = svanito(m.material as THREE.Material); m.material = s.mat; this.svaniti.push(s); } this.vicino = this.vivo; }
    for (const s of this.svaniti) s.via.value = k; if (k > 0.12) for (const m of this.livelli[this.vivo]) if (m.userData.primo) m.visible = false; if (k > 0.45) for (const o of this.ombra) o.visible = false;
  }
  private scheletro!: THREE.Skeleton; private corpo!: THREE.Object3D;
  libera() { for (const s of this.svaniti) restituisci(s); this.svaniti.length = 0; this.mixer.stopAllAction(); this.scheletro.dispose(); }
}
