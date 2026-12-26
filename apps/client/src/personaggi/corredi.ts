// Il corredo di un'arma: il suo ferro, le sue mosse e come si impugna. La sciabola viene con il personaggio; gli altri si scaricano la prima volta che servono.
import * as THREE from 'three';
import { caricaModello } from '../grafica/carica';
import { smonta, type PezziArco } from './arco.ts';
import { opaco } from './opaco';
import type { DatiMossa } from './mosse-guerriero';

const DOVE = '/modelli/personaggi/';
const SOPRA = /^(spine|clavicle|upperarm|lowerarm|hand|index|middle|ring|pinky|thumb|neck|head|presa)/;
/** spada_ninja: la sciabola del Ninja, stretta e d'argento brunito (art/sorgenti/armi/spada_ninja), con le sue movenze */
/** ventaglio e campana della Sciamana, spada_luna dell'Eclissario (art/sorgenti/armi/maghi): la destra porta il ferro, la sinistra è libera per la magia. Ventaglio e campana hanno le stesse mosse (ventaglio.py), la spada le sue (eclissario.py) */
export type NomeCorredo = 'sciabola' | 'spadone' | 'pugnali' | 'spada_ninja' | 'arco' | 'ventaglio' | 'campana' | 'spada_luna';
const IN_PRESTITO: Partial<Record<NomeCorredo, NomeCorredo>> = { campana: 'ventaglio' };
export type Coppie = Map<string, { sotto: THREE.AnimationClip; sopra: THREE.AnimationClip }>;
export interface Corredo {
  nome: NomeCorredo; arma: THREE.Object3D; clip: Coppie; mosse: Record<string, DatiMossa>;
  /** ferri con più livelli di dettaglio: le forme, dalla più ricca, sempre sulla stessa maglia (così il bagliore non si perde) */ forme?: THREE.BufferGeometry[];
  /** arma a due mani: metri fra il pugno destro e il sinistro, lungo l'elsa */ elsa?: number;
  /** un ferro per mano, tutti e due con la presa in avanti: la lama esce dal lato del pollice e continua il braccio */ coppia?: boolean;
  /** l'arco: sta nella sinistra, la destra tira la corda (vedi arco.ts) */ tira?: PezziArco;
  /** metri di cui il ferro scende nella presa, così il pugno destro sta appena sotto la guardia */ scorre?: number;
  /** quanto il ferro gira nella presa: a riposo, camminando, correndo, in guardia. Radianti. Nelle mosse che hanno `gira` vale quello */ piatto: [number, number, number, number];
  /** mosse in cui la punta tocca terra apposta */ tocca: RegExp;
}

/** Ogni movimento diviso in due: gambe e bacino, busto e braccia. */
export function dividi(animazioni: THREE.AnimationClip[]): Coppie {
  const clip: Coppie = new Map();
  for (const c of animazioni) { const alto = c.tracks.filter((t) => SOPRA.test(t.name)), basso = c.tracks.filter((t) => !SOPRA.test(t.name)); clip.set(c.name, { sopra: new THREE.AnimationClip(c.name + '_sopra', c.duration, alto), sotto: new THREE.AnimationClip(c.name + '_sotto', c.duration, basso) }); }
  return clip;
}
/** materiali e ombre uguali per corpo e ferro */
export function rifinisci(scena: THREE.Object3D) {
  scena.traverse((o) => {
    const k = o as THREE.Mesh; if (!k.isMesh) return; k.castShadow = k.receiveShadow = true;
    const mt = k.material as THREE.MeshStandardMaterial; mt.envMapIntensity = 1; if (mt.normalMap) mt.normalScale.set(1, 1); if (mt.aoMap) mt.aoMapIntensity = 1; if (mt.alphaTest > 0) { mt.alphaToCoverage = false; mt.shadowSide = THREE.DoubleSide; }
    opaco(mt);
  });
}

/** dal nome dell'arma nella scheda (spada_…, spadone_…, pugnali_…, arco_…) al corredo che la porta */
export const corredoDi = (id: string | undefined): NomeCorredo => (id?.startsWith('spadone') ? 'spadone' : id?.startsWith('pugnal') ? 'pugnali' : id?.startsWith('arco') ? 'arco' : id?.startsWith('ventaglio') ? 'ventaglio' : id?.startsWith('campana') ? 'campana' : 'sciabola');
/** lo stesso, per chi nasce con un altro corredo: il Ninja prende la spada con le movenze sue, l'Eclissario tiene la propria, e senza un'arma detta (o a mani vuote) tiene le proprie */
export const corredoPer = (mio: NomeCorredo, id: string | undefined): NomeCorredo => { const c = corredoDi(id); return c !== 'sciabola' || mio === 'sciabola' ? c : id && mio !== 'spada_luna' ? 'spada_ninja' : mio; };

const pronti = new Map<NomeCorredo, Promise<Corredo>>();
/** Scarica una volta sola; tutte le copie condividono geometria, materiali e movimenti. */
export function caricaCorredo(nome: Exclude<NomeCorredo, 'sciabola'>): Promise<Corredo> {
  let p = pronti.get(nome); const passi = IN_PRESTITO[nome] ?? nome;
  if (!p) {
    p = Promise.all([caricaModello(`${DOVE}${nome}.glb`), caricaModello(`${DOVE}guerriero_mosse_${passi === 'spada_luna' ? 'eclissario' : passi}.glb`), passi === 'spadone' ? import('./mosse-spadone').then((d) => d.MOSSE_SPADONE) : passi === 'spada_ninja' ? import('./mosse-spada_ninja').then((d) => d.MOSSE_SPADA_NINJA) : passi === 'ventaglio' ? import('./mosse-ventaglio').then((d) => d.MOSSE_VENTAGLIO) : passi === 'spada_luna' ? import('./mosse-eclissario').then((d) => d.MOSSE_ECLISSARIO) : passi === 'arco' ? import('./mosse-arco').then((d) => d.MOSSE_ARCO) : import('./mosse-pugnali').then((d) => d.MOSSE_PUGNALI)]).then(([ferro, m, mosse]) => monta(ferro.scene, m.animations, mosse, nome));
    pronti.set(nome, p); p.catch(() => pronti.delete(nome));
  }
  return p;
}
/** Mette insieme lo spadone, i pugnali o l'arco: una maglia sola che cambia forma con la distanza. */
export function monta(scena: THREE.Object3D, animazioni: THREE.AnimationClip[], mosse: Record<string, DatiMossa>, nome: Exclude<NomeCorredo, 'sciabola'> = 'spadone'): Corredo {
  if (nome === 'spada_ninja') { rifinisci(scena); return { nome, arma: scena, clip: dividi(animazioni), mosse, piatto: [0.52, 0.52, 0, 1.4], tocca: /^(caduta|morte)$/ }; }
  if (nome === 'arco') { const tira = smonta(scena); rifinisci(tira.arco); return { nome, arma: tira.arco, clip: dividi(animazioni), mosse, forme: tira.formeArco, tira, piatto: [0, 0, 0, 0], tocca: /./ }; }
  const forme: THREE.BufferGeometry[] = [], via: THREE.Object3D[] = [];
  scena.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const l = /_l([12])$/.exec(m.name); forme[l ? +l[1] : 0] = m.geometry; if (l) via.push(m); }); for (const o of via) o.removeFromParent();
  rifinisci(scena); if (nome === 'pugnali') return { nome, arma: scena, clip: dividi(animazioni), mosse, forme, coppia: true, piatto: [0, 0, 0, 0], tocca: /^(caduta|morte)$/ };
  // il ventaglio aperto mostra sempre la faccia: gira nella presa a riposo e al passo quanto serve perché da dietro non si veda di taglio
  if (nome === 'ventaglio' || nome === 'campana') return { nome, arma: scena, clip: dividi(animazioni), mosse, forme, scorre: nome === 'campana' ? 0.1 : 0, piatto: nome === 'campana' ? [0, 0, 0, 0] : [0.4, 0.4, 0.8, 0.5], tocca: /^(caduta|morte)$/ };
  if (nome === 'spada_luna') return { nome, arma: scena, clip: dividi(animazioni), mosse, forme, piatto: [0.52, 0.52, 0, 1.2], tocca: /^(balzo_infernale|attacco5|caduta|morte)$/ };
  scena.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m) { m.roughness *= SATINATO; m.envMapIntensity = 0.8; } }); return { nome: 'spadone', arma: scena, clip: dividi(animazioni), mosse, forme, elsa: 0.195, scorre: 0.004, piatto: [SDRAIATO, SDRAIATO, SDRAIATO, IN_GUARDIA], tocca: /^(attacco5|fendente_sole|spirito_indomito|caduta|morte)$/ };
}
/** acciaio satinato: un piatto così largo a specchio, in pieno sole, diventava una striscia bianca */
const SATINATO = 1.45;
/** sulla spalla la lama sta quasi sdraiata, girata di un terzo: larga da dietro e da davanti, e mai di taglio dai fianchi */
const SDRAIATO = -2.8;
/** in guardia il ferro gira quanto basta perché si veda largo da davanti, da dietro e dai due fianchi: il taglio cade sulle diagonali */
const IN_GUARDIA = -1.92;
