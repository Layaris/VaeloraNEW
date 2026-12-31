// Il corredo di un'arma: il suo ferro, le sue mosse e come si impugna. La sciabola viene con il personaggio; gli altri si scaricano la prima volta che servono.
import * as THREE from 'three';
import { arricchisci, caricaModello } from '../grafica/carica';
import { dopo } from '../grafica/dopo.ts';
import { smonta, type PezziArco } from './arco.ts';
import { opaco } from './opaco';
import { tinge } from './tinte.ts';
import type { DatiMossa } from './mosse-guerriero';

const DOVE = '/modelli/personaggi/';
const SOPRA = /^(spine|clavicle|upperarm|lowerarm|hand|index|middle|ring|pinky|thumb|neck|head|presa)/;
/** spada_ninja: la sciabola del Ninja, stretta e d'argento brunito (art/sorgenti/armi/spada_ninja), con le sue movenze */
/** ventaglio e campana della Sciamana, spada_luna dell'Eclissario (art/sorgenti/armi/maghi): la destra porta il ferro, la sinistra è libera per la magia. Ventaglio e campana hanno le stesse mosse (ventaglio.py), la spada le sue (eclissario.py) */
export type NomeCorredo = 'sciabola' | 'spadone' | 'pugnali' | 'spada_ninja' | 'arco' | 'ventaglio' | 'campana' | 'spada_luna';
const IN_PRESTITO: Partial<Record<NomeCorredo, NomeCorredo>> = { campana: 'ventaglio' };
export type Coppie = Map<string, { sotto: THREE.AnimationClip; sopra: THREE.AnimationClip }>;
export interface Corredo {
  nome: NomeCorredo; /** quale ferro si vede (aspettoArma); niente = quello con cui il corredo è nato */ aspetto?: string; arma: THREE.Object3D; clip: Coppie; mosse: Record<string, DatiMossa>;
  /** ferri con più livelli di dettaglio: le forme, dalla più ricca, sempre sulla stessa maglia (così il bagliore non si perde) */ forme?: THREE.BufferGeometry[];
  /** arma a due mani: metri fra il pugno destro e il sinistro, lungo l'elsa */ elsa?: number;
  /** un ferro per mano, tutti e due con la presa in avanti: la lama esce dal lato del pollice e continua il braccio */ coppia?: boolean;
  /** l'arco: sta nella sinistra, la destra tira la corda (vedi arco.ts) */ tira?: PezziArco;
  /** metri di cui il ferro scende nella presa, così il pugno destro sta appena sotto la guardia */ scorre?: number;
  /** quanto il ferro gira nella presa: a riposo, camminando, correndo, in guardia. Radianti. Nelle mosse che hanno `gira` vale quello */ piatto: [number, number, number, number];
  /** mosse in cui la punta tocca terra apposta */ tocca: RegExp;
}

/** Ogni movimento diviso in due: gambe e bacino, busto e braccia. */
const divise = new WeakMap<THREE.AnimationClip[], Coppie>();
export function dividi(animazioni: THREE.AnimationClip[]): Coppie {
  const gia = divise.get(animazioni); if (gia) return gia; const clip: Coppie = new Map(); divise.set(animazioni, clip);
  for (const c of animazioni) { const alto = c.tracks.filter((t) => SOPRA.test(t.name)), basso = c.tracks.filter((t) => !SOPRA.test(t.name)); clip.set(c.name, { sopra: new THREE.AnimationClip(c.name + '_sopra', c.duration, alto), sotto: new THREE.AnimationClip(c.name + '_sotto', c.duration, basso) }); }
  return clip;
}
/** materiali e ombre uguali per corpo e ferro */
export function rifinisci(scena: THREE.Object3D) {
  scena.traverse((o) => {
    const k = o as THREE.Mesh; if (!k.isMesh) return; k.castShadow = k.receiveShadow = true;
    const mt = k.material as THREE.MeshStandardMaterial; mt.envMapIntensity = 1; if (mt.normalMap) mt.normalScale.set(1, 1); if (mt.aoMap) mt.aoMapIntensity = 1; if (mt.alphaTest > 0) { mt.alphaToCoverage = false; mt.shadowSide = THREE.DoubleSide; }
    if (/^sciamana(_f)?$/.test(mt.name)) { mt.side = THREE.DoubleSide; mt.shadowSide = THREE.BackSide; } /* sotto l'ascella la manica larga si apre: dentro si vede la fodera, non il cielo */
    opaco(mt, k);
  });
}

/** dal nome dell'arma nella scheda (spada_…, spadone_…, pugnali_…, arco_…) al corredo che la porta */
export const corredoDi = (id: string | undefined): NomeCorredo => (id?.startsWith('spadone') ? 'spadone' : id?.startsWith('pugnal') ? 'pugnali' : id?.startsWith('arco') ? 'arco' : id?.startsWith('ventaglio') ? 'ventaglio' : id?.startsWith('campana') ? 'campana' : 'sciabola');
/** lo stesso, per chi nasce con un altro corredo: il Ninja prende la spada con le movenze sue, l'Eclissario tiene la propria, e senza un'arma detta (o a mani vuote) tiene le proprie */
export const corredoPer = (mio: NomeCorredo, id: string | undefined): NomeCorredo => { const c = corredoDi(id); return c !== 'sciabola' || mio === 'sciabola' ? c : id && mio !== 'spada_luna' ? 'spada_ninja' : mio; };

// ------------------------------------------------ l'aspetto dell'arma, serie per serie (dati/oggetti.json: spada_1, spada_5, …)
/** Le prime sei serie hanno un modello loro (art/sorgenti/armi/serie), in /modelli/armi/<tipo>_<serie>.glb. Dalla 32 in su: l'arma ricca di sempre, con la tinta della serie. */
export const SERIE_ARMI = [1, 5, 10, 15, 20, 26] as const;
/** file: il modello della serie. tinta: la serie che colora l'arma ricca. chiave: due aspetti uguali hanno la stessa */
export interface AspettoArma { chiave: string; file?: string; tinta?: number }
export function aspettoArma(id: string | undefined): AspettoArma | null {
  if (/^(spada|spadone|pugnali|arco|campana)_20_cripta$/.test(id ?? '')) return { chiave: id!, file: id! }; /* i rari della Cripta (art/sorgenti/armi/serie/cripta.py) */ const q = /^(spada|spadone|pugnali|arco|ventaglio|campana)_(\d+)/.exec(id ?? ''); if (!q) return null; const liv = +q[2]; if (liv >= 32) return { chiave: 'serie' + liv, tinta: liv };
  let s: number = SERIE_ARMI[0]; for (const n of SERIE_ARMI) if (n <= liv) s = n; const file = `${q[1]}_${s}`; return { chiave: file, file };
}
/** Il Ninja e l'Eclissario portano le stesse spade fatte per una mano più piccola: strette e sottili, lunghe uguali */
const STRETTA: Partial<Record<NomeCorredo, readonly [number, number, number]>> = { spada_ninja: [0.8, 1, 0.84], spada_luna: [0.72, 1, 0.78] };
const vestiti = new WeakMap<Coppie, Map<string, Promise<Corredo>>>();
/** Lo stesso corredo con il ferro di quella serie in mano: mosse e presa non cambiano. Si scarica la prima volta che serve. */
export function conAspetto(c: Corredo, id: string | undefined): Promise<Corredo> {
  const a = aspettoArma(id); if (!a || a.tinta === 38) return Promise.resolve(c); let m = vestiti.get(c.clip); if (!m) vestiti.set(c.clip, (m = new Map())); const k = `${c.nome}/${a.chiave}`; let p = m.get(k);
  if (!p) { p = a.file ? caricaModello(`/modelli/armi/${a.file}.glb`).then((g) => conFerro(c, g.scene, a.chiave)) : Promise.resolve(tinto(c, a)); m.set(k, p); p.catch(() => m!.delete(k)); } return p;
}
/** il ferro appena letto, pronto da impugnare: una maglia sola che cambia forma con la distanza */
export function conFerro(c: Corredo, letta: THREE.Object3D, aspetto: string): Corredo {
  const scena = letta.clone(); if (c.nome === 'arco') { const tira = smonta(scena); rifinisci(tira.arco); brace(tira.arco); return { ...c, aspetto, arma: tira.arco, forme: tira.formeArco, tira }; }
  const forme: THREE.BufferGeometry[] = [], via: THREE.Object3D[] = []; scena.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const l = /_l([12])$/.exec(m.name); forme[l ? +l[1] : 0] = m.geometry; if (l) via.push(m); }); for (const o of via) o.removeFromParent();
  rifinisci(scena); brace(scena); const s = STRETTA[c.nome]; if (!s) return { ...c, aspetto, arma: scena, forme }; const arma = new THREE.Group(); arma.scale.set(...s); arma.add(scena); return { ...c, aspetto, arma, forme };
}
/** le crepe della serie delle Braci fanno luce loro */
const brace = (o: THREE.Object3D) => o.traverse((q) => { const m = (q as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m?.emissiveMap) m.emissiveIntensity = 1.6; });
/** l'arma ricca con la tinta della serie: stessa forma, un materiale in più */
function tinto(c: Corredo, a: AspettoArma): Corredo {
  const arma = c.arma.clone(); arma.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.material = tinge(m.material as THREE.MeshStandardMaterial, a.tinta!, 0.5); }); if (!c.tira) return { ...c, aspetto: a.chiave, arma }; const m = arma.getObjectByName('arco_l0') as THREE.Mesh; m.morphTargetInfluences = [0]; return { ...c, aspetto: a.chiave, arma, tira: { ...c.tira, arco: arma, materiale: m.material as THREE.Material } };
}

const pronti = new Map<string, Promise<Corredo>>();
/** Scarica una volta sola; tutte le copie condividono geometria, materiali e movimenti. */
export function caricaCorredo(nome: Exclude<NomeCorredo, 'sciabola'>, /** l'arma che si porterà: se la sua serie ha un modello suo, l'arma ricca non si scarica nemmeno (docs/36). Chi la passa chiama poi `conAspetto` */ id?: string): Promise<Corredo> {
  const file = pronti.has(nome) ? undefined : aspettoArma(id)?.file, chi = file ? `${nome}/serie` : nome; let p = pronti.get(chi); const passi = IN_PRESTITO[nome] ?? nome;
  if (!p) {
    p = Promise.all([caricaModello(file ? `/modelli/armi/${file}.glb` : `${DOVE.replace('/modelli/', '/modelli/leggeri/')}${nome}.glb`) /* con il rilievo a metà: quello intero arriva a gioco avviato */, caricaModello(`${DOVE}guerriero_mosse_${passi === 'spada_luna' ? 'eclissario' : passi}.glb`), passi === 'spadone' ? import('./mosse-spadone').then((d) => d.MOSSE_SPADONE) : passi === 'spada_ninja' ? import('./mosse-spada_ninja').then((d) => d.MOSSE_SPADA_NINJA) : passi === 'ventaglio' ? import('./mosse-ventaglio').then((d) => d.MOSSE_VENTAGLIO) : passi === 'spada_luna' ? import('./mosse-eclissario').then((d) => d.MOSSE_ECLISSARIO) : passi === 'arco' ? import('./mosse-arco').then((d) => d.MOSSE_ARCO) : import('./mosse-pugnali').then((d) => d.MOSSE_PUGNALI)]).then(([ferro, m, mosse]) => { if (file) return monta(copia(ferro.scene), m.animations, mosse, nome); dopo(async () => arricchisci(ferro.scene, (await caricaModello(`${DOVE}${nome}.glb`)).scene)); return monta(ferro.scene, m.animations, mosse, nome); });
    pronti.set(chi, p); p.catch(() => pronti.delete(chi));
  }
  return p;
}
/** una copia con i materiali suoi: chi la monta li può cambiare senza toccare l'originale */
function copia(o: THREE.Object3D) { const c = o.clone(); c.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh) m.material = (m.material as THREE.Material).clone(); }); return c; }
/** Mette insieme lo spadone, i pugnali o l'arco: una maglia sola che cambia forma con la distanza. */
export function monta(scena: THREE.Object3D, animazioni: THREE.AnimationClip[], mosse: Record<string, DatiMossa>, nome: Exclude<NomeCorredo, 'sciabola'> = 'spadone'): Corredo {
  if (nome === 'spada_ninja') { rifinisci(scena); return { nome, arma: scena, clip: dividi(animazioni), mosse, piatto: [0.52, 0.52, 0, 0.5], tocca: /^(caduta|morte2?)$/ }; }
  if (nome === 'arco') { const tira = smonta(scena); rifinisci(tira.arco); return { nome, arma: tira.arco, clip: dividi(animazioni), mosse, forme: tira.formeArco, tira, piatto: [0, 0, 0, 0], tocca: /./ }; }
  const forme: THREE.BufferGeometry[] = [], via: THREE.Object3D[] = [];
  scena.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const l = /_l([12])$/.exec(m.name); forme[l ? +l[1] : 0] = m.geometry; if (l) via.push(m); }); for (const o of via) o.removeFromParent();
  rifinisci(scena); if (nome === 'pugnali') return { nome, arma: scena, clip: dividi(animazioni), mosse, forme, coppia: true, piatto: [0, 0, 0, 0], tocca: /^(caduta|morte2?)$/ };
  // il ventaglio aperto mostra sempre la faccia: gira nella presa a riposo e al passo quanto serve perché da dietro non si veda di taglio
  if (nome === 'ventaglio' || nome === 'campana') return { nome, arma: scena, clip: dividi(animazioni), mosse, forme, scorre: nome === 'campana' ? 0.1 : 0, piatto: nome === 'campana' ? [0, 0, 0, 0] : [0.4, 0.4, 0.8, 0.5], tocca: /^(caduta|morte2?)$/ };
  if (nome === 'spada_luna') return { nome, arma: scena, clip: dividi(animazioni), mosse, forme, piatto: [0.52, 0.35, -0.65, 0.5], tocca: /^(balzo_infernale|attacco5|caduta|morte(_b)?)$/ };
  scena.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m) { m.roughness *= SATINATO; m.envMapIntensity = 0.8; } }); return { nome: 'spadone', arma: scena, clip: dividi(animazioni), mosse, forme, elsa: 0.195, scorre: 0.004, piatto: [SDRAIATO, IN_CAMMINO, IN_CAMMINO, IN_GUARDIA], tocca: /^(fendente_sole|spirito_indomito|caduta|morte(_b)?)$/ };
}
/** acciaio satinato: un piatto così largo a specchio, in pieno sole, diventava una striscia bianca */
const SATINATO = 1.45;
/** sulla spalla la lama è girata di venti gradi: larga da dietro e da davanti, col filo dalla parte delle nocche. Prima era -2,8: lo stesso piatto, ma con il filo verso chi la porta (Daniele, 28/12: "mantenute al contrario") */
const SDRAIATO = 0.34;
/** camminando e correndo la lama va davanti alla spalla e da dietro si vedeva quasi di taglio (30/12): gira ancora, sempre col filo dalla parte delle nocche */
const IN_CAMMINO = 0.96;
/** in guardia il filo guarda il nemico, girato quel tanto che fa vedere il piatto */
const IN_GUARDIA = 0.5;
