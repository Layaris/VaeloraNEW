// Personaggi: modello condiviso, tre livelli di dettaglio, strati di animazione, movimento secondario.
import { soloOmbra } from '../grafica/ombra.ts';
import * as THREE from 'three';
import { legaOssa, posaNuova, rendiPigro, unisciScheletri } from '../grafica/pigro.ts';
import { armaAccanto, type Posato } from './arma-accanto.ts';
import { Arco } from './arco.ts';
import { Voci } from './voci.ts';
import { clone as clonaScheletro } from 'three/addons/utils/SkeletonUtils.js';
import type { Azione } from '@vaelora/protocol';
import { arrivaCorpo, arrivaFerro, cambiaForma } from './arrivo.ts';
import { dopo } from '../grafica/dopo.ts';
import { MOSSE, type NomeEvento } from './mosse-guerriero';
import { siediGonna } from './grembo';
import { cuciTeli, Molle } from './molle';
import { cuciVeste, seguiGambe } from './veste.ts';
import { Ginocchia } from './ginocchia.ts';
import { Mantello, taglia, type Taglio } from './mantello.ts';
import { Passaggio } from './passaggio.ts';
import { Vita } from './vita.ts';
export { conFattezze } from './fattezze.ts';
import { caricaTagli } from './tagli.ts';
import type { Fattezze } from '@vaelora/protocol';
import { regnoDi } from './regno.ts';
import { Guardaroba, haPesante, serieDi } from './vesti.ts';
import { CANTI, caricaLavori, cercaMinerale, ciclico, conLavori, inSella, Lavori, mossaDi, prossima, SEGGIO, seguente, type FattoLavoro, type Fase, type Gesto, type Kit, type Mestiere, type Punto } from './lavori.ts';
import { aspettoArma, caricaCorredo, conAspetto, corredoPer, dividi, monta, rifinisci, type Coppie, type Corredo, type NomeCorredo } from './corredi';

const DOVE = '/modelli/personaggi/';
const VEL_CORSA = MOSSE.corre.vel ?? 6.2, VEL_PASSO = MOSSE.cammina.vel ?? 1.5;      // velocità per cui sono disegnate corsa e camminata, metri al secondo

export interface ModelloPersonaggio { id: string; /** le fattezze scelte, se non sono le prime */ viso?: Fattezze; livelli: THREE.Object3D[]; /** il corredo con cui si comincia: quello di nascita o, se si entra con un'altra arma, il suo */ base: Corredo; /** con che cosa nasce questo corpo, e come averlo: se non serve per entrare arriva a gioco avviato */ nato?: NomeCorredo; nascita?(): Promise<Corredo>; /** da chiamare quando arriva il livello da vicino (arrivo.ts) */ attende?: Set<() => void>; /** scarica subito il livello da vicino */ subito?(): Promise<void> }
const pronti = new Map<string, Promise<ModelloPersonaggio>>();

/** i corpi pronti: stesse 93 ossa e stessi riposi, quindi le mosse valgono per tutti (la Guerriera ha tre ossa in più per la coda; le donne hanno clavicole e braccia più corte, le mosse sono solo rotazioni). L'Eclissario nasce con la sua spada, la Sciamana con il ventaglio (arma in NASCE). Il Ninja, uomo o donna, nasce con i due pugnali e con le loro mosse: guardia, passo e corsa bassa sono i suoi. */
export const CORPI = ['guerriero', 'guerriera', 'ninja', 'ninja_f', 'eclissario', 'eclissario_f', 'sciamana', 'sciamana_f'] as const; export type Corpo = (typeof CORPI)[number];
/** chi non nasce con la sciabola: ferro, file e tabella delle mosse */
const PUGNALI = { ferro: 'pugnali', corredo: 'pugnali', mosse: 'guerriero_mosse_pugnali', dati: () => import('./mosse-pugnali').then((d) => d.MOSSE_PUGNALI) } as const,
  LUNA = { ferro: 'spada_luna', corredo: 'spada_luna', mosse: 'guerriero_mosse_eclissario', dati: () => import('./mosse-eclissario').then((d) => d.MOSSE_ECLISSARIO) } as const, VENTAGLIO = { ferro: 'ventaglio', corredo: 'ventaglio', mosse: 'guerriero_mosse_ventaglio', dati: () => import('./mosse-ventaglio').then((d) => d.MOSSE_VENTAGLIO) } as const;
const NASCE: Partial<Record<Corpo, typeof PUGNALI | typeof LUNA | typeof VENTAGLIO>> = { ninja: PUGNALI, ninja_f: PUGNALI, eclissario: LUNA, eclissario_f: LUNA, sciamana: VENTAGLIO, sciamana_f: VENTAGLIO };
/** pezzi del corpo che si tolgono e si rimettono: nel file del modello sono nodi con questi nomi, uno per livello di dettaglio */
/** col mantello addosso i foderi dei pugnali, di traverso sui reni, restano sotto e non si disegnano: i manici lo bucherebbero */ const SOTTO_IL_PANNO = /^(foderi|pugnale)/, /** e senza l'arco in mano nemmeno la faretra */ SOTTO_SENZA_ARCO = /^(foderi|pugnale|faretra)/;
export type Pezzo = 'faretra' | 'foderi' | 'pugnale_l' | 'pugnale_r';

/** Scarica una volta sola; tutte le copie condividono geometria, materiali e texture. */
export function caricaPersonaggio(id: Corpo, /** scarica anche il livello da vicino: no in qualità bassa */ vicino = true, /** l'arma che ha già in mano: se non è quella di nascita si scarica prima lei */ arma?: string): Promise<ModelloPersonaggio> {
  let p = pronti.get(id);
  if (!p) {
    const n = NASCE[id];
    const nato: NomeCorredo = n?.corredo ?? 'sciabola'; let sua: Promise<Corredo> | null = null; const nascita = () => { if (!sua) { sua = Promise.all([arrivaFerro(DOVE, n?.mosse ?? 'guerriero_mosse', n?.ferro ?? 'sciabola', rifinisci), n?.dati()]).then(([f, mosse]): Corredo => (mosse ? monta(f.arma, f.mosse, mosse, n!.corredo) : { nome: 'sciabola', arma: f.arma, clip: dividi(f.mosse), mosse: MOSSE, piatto: [0, 0, -0.65, 0], tocca: TOCCA_TERRA })); sua.catch(() => { sua = null; }); } return sua; };
    const nome = arma && arma !== MANO ? corredoPer(nato, arma) : nato, altra = nome !== nato && nome !== 'sciabola', prima = altra ? caricaCorredo(nome, arma).catch(() => nascita()) : nascita();
    p = Promise.all([arrivaCorpo(DOVE, id, vicino, rifinisci), prima, caricaTagli(id, DOVE)]).then(([a, base]) => { if (altra) dopo(nascita); return { id, livelli: a.livelli, base, nato, nascita, attende: a.attende, subito: a.subito }; });
    pronti.set(id, p); p.catch(() => pronti.delete(id));
  }
  return p;
}

interface Voce { sotto: THREE.AnimationAction; sopra: THREE.AnimationAction; durata: number; bacino: THREE.Interpolant | null }
/** La mossa in corso: una sola alla volta. Quello che c'era prima si spegne per inerzia (vedi Inerzia), senza sovrapporre due animazioni. */
interface Corso { nome: string; t: number; durata: number; scala: number; fine: number; soloSopra: boolean; k: number; libera: number; /** colpo cominciato in corsa e finito da fermo: il corpo smaltisce la velocità mentre la lama va avanti */ frenato?: boolean; /** pesca, piccone, raccolta, gesti: mani vuote o con l'attrezzo, il movimento li interrompe subito */ lavoro?: boolean; ciclo?: boolean }
interface Piede { coscia: THREE.Bone; stinco: THREE.Bone; piede: THREE.Bone; pianta: THREE.Bone; fermo: boolean; dove: THREE.Vector3; scarto: THREE.Vector3; passo: number; dura: number; alto: number; da: THREE.Vector3; pende: THREE.Quaternion; gira: THREE.Quaternion; tacco: number; carico: number; scivola: boolean; /** velocità del piede che scivola, e dov'era il suo posto un fotogramma fa */ sv: THREE.Vector3; so: THREE.Vector3 | null; perno: boolean; via: number; resto: THREE.Vector3; verso: number; giro: number; giroV: number; altoDa: number; /** la gamba non arriva più dove il piede si era piantato: è ora di staccarlo */ teso: boolean; /** quanto si alza in più mentre cambia posto */ volo: number; /** dov'era la pianta nell'ultimo fotogramma disegnato, già portata a terra */ qui: THREE.Vector3; /** quanto andava svelta in quel fotogramma, e quanto andava quando ha cominciato il passetto */ vq: THREE.Vector3; lancio: THREE.Vector3; /** dove il disegno lo voleva un fotogramma fa */ po: THREE.Vector3; dritto: number; base: THREE.Vector3; /** in aria: dove lo vuole il disegno (y = 1 se vale) e di quanto il piede vero gli resta indietro */ era: THREE.Vector3; lento: THREE.Vector3; /** velocità vera, senza strappi */ piano: THREE.Vector3 }
const AVVIO = 0.18, PRIMO = 0.30, ARCO = 0.24, TIENE = 0.62, PASSETTO = 0.22, RILASCIO = 0.16, SUOLA = 0.007, TETTO = 0.9;      // durata di un passo di assestamento, secondi; altezza a cui l'avampiede tocca terra, metri
/** metri: il manico sta un dito fuori dal palmo, dove le dita si chiudono davvero (art/sorgenti/personaggi/guerriero/presa_vera.py) */
const FUORI = 0.007, UNO = new THREE.Vector3(1, 1, 1);
/** l'arco a tracolla mentre si cavalca, nel corpo a riposo: di traverso sulla schiena, dall'altra parte della faretra, la corda verso il corpo */
const TRACOLLA = new THREE.Matrix4().compose(new THREE.Vector3(-0.02, 1.47, -0.235), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.06, Math.PI, 0.72, 'ZYX')), new THREE.Vector3(1, 1, 1));
/** gradi: di quanto il braccio libero si apre da fermo con le falde della pesante, lui e lei: con meno le dita attraversano la falda */ const FALDE = { guerriero: 17, guerriera: 11 } as Record<string, number>;
/** verso del fondo della faretra, nel corpo a riposo */ const FARETRA = new THREE.Vector3(0.32, -0.95, 0.02);
/** metri fra i due che si abbracciano; e quanto di lato al cavallo si sale e si scende */
const ABBRACCIO = 0.46, BALLO = 0.92, SFIDA = 2.2, /** dal petto di chi si rialza */ ACCANTO = 0.6, DI_LATO = 0.6;
/** dove deve stare la cosa su cui si lavora, vista dal corpo: metri davanti e verso sinistra, misurati sulle mosse (dove si chiude la mano, dove batte il ferro). Il corpo ci si accosta, solo a vedersi */
const POSTO: Record<string, [number, number]> = { coglie: [0.71, -0.07], scava: [1.76, -0.04] };
/** dove batte la punta del piccone, vista dal corpo: metri avanti, in alto e verso sinistra. La quota è quattro dita sopra la punta vera: il ferro affonda due centimetri nel minerale */ const BATTE = [1.385, 0.67, -0.085] as const;
const ARRESTO = /^(arresto|ferma)_/, SCARTO = 0.36;
/** frenata: velocità, strada minima del corpo dopo il comando, strada e rapidità con cui è disegnata, istanti in cui si piantano i due piedi. Vedi frenata() in movimenti.py */
/** quanto la sciabola gira nella presa a riposo e al passo, radianti (30 gradi) */
const PIATTO = 0.52;
/** mosse in cui la lama tocca terra apposta */
const BASSA = 0.34;
/** In quanto tempo il corpo passa da dov'è alla mossa nuova: tutto quello che c'è prima del colpo, non i primi tre fotogrammi. Se il colpo è lontano ha più tempo, se è vicino si sbriga (Daniele, 27/12: "a scatti") */
export const passaggio = (eventi: readonly (readonly [number, string])[], durata: number, forza = 3.3): Ritmi => { const u = eventi.find(([, n]) => n === 'colpo')?.[0] ?? 0.4, l = Math.min(30, Math.max(15, forza / Math.max(0.05, Math.min(u, 0.5) * durata))); return [34, l * 1.15, l, l]; };
/** giro massimo della mano fuori dal taglio, radianti al secondo: trenta gradi per fotogramma */
const GIRO_MANO = 31.4;
/** dopo un colpo pesante l'attacco ripreso può arrivare in ritardo di tanto, secondi (fino a 0,3 se così riparte dall'inizio): meglio un gesto intero che uno scatto */
const RITARDO = 0.2;
const TOCCA_TERRA = /^(fendente_sole|spirito_indomito|caduta|morte(_b|2)?)$/;
const FRENATA = { arresto: { vel: 6.2, minima: 0.37, strada: 0.66, spegni: 9.4, pianta: 0.16, secondo: 0.285 }, ferma: { vel: 1.55, minima: 0.10, strada: 0.20, spegni: 7.75, pianta: 0.15, secondo: 0.295 } };
let sfasa = 0;
/** quanta fatica costa ogni cosa: con quattro o cinque colpi di fila si resta senza fiato */ const FATICA = { colpo: 0.16, preso: 0.12, abilita: 0.24 }, sposta = new THREE.Vector3();
const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), v5 = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion(), qd = new THREE.Quaternion(), eul = new THREE.Euler();
const logaritmo = (q: THREE.Quaternion, v: THREE.Vector3) => { const s = q.w < 0 ? -1 : 1, l = Math.hypot(q.x, q.y, q.z); return l < 1e-7 ? v.set(0, 0, 0) : v.set(q.x, q.y, q.z).multiplyScalar((s * 2 * Math.atan2(l, Math.abs(q.w))) / l); };
const esponente = (v: THREE.Vector3, q: THREE.Quaternion) => { const a = v.length(); if (a < 1e-7) return q.identity(); const s = Math.sin(a / 2) / a; return q.set(v.x * s, v.y * s, v.z * s, Math.cos(a / 2)); };

/**
 * Passaggi per inerzia: quando cambia mossa si parte subito dalla posa nuova e si tiene da parte la differenza con quella vecchia (posizione e velocità
 * di ogni osso), che si spegne in un decimo di secondo. Risposta immediata, nessuno scatto e nessuna media fra due pose lontane.
 */
const SOPRA_VITA = /^(spine|clavicle|upperarm|lowerarm|hand|index|middle|ring|pinky|thumb|neck|head)/; type Ritmi = readonly [number, number, number, number];      // gambe e bacino, busto e testa, braccia, mano con la sciabola
class Inerzia {
  private q: THREE.Quaternion[]; private uscita: THREE.Quaternion[]; private giro: THREE.Vector3[]; private x: THREE.Vector3[]; private v: THREE.Vector3[]; private p = new THREE.Vector3(); private pu = new THREE.Vector3(); private pv = new THREE.Vector3(); private px = new THREE.Vector3(); private pxv = new THREE.Vector3(); private vivo = false; private pronta = false; private ritmi = [30, 30, 30, 30]; private parte: number[];
  constructor(private ossa: THREE.Bone[], private bacino: THREE.Bone) { const n = ossa.map(() => new THREE.Quaternion()), z = () => ossa.map(() => new THREE.Vector3()); this.q = n; this.uscita = ossa.map(() => new THREE.Quaternion()); this.parte = ossa.map((o) => (/^(hand|presa)_r$/.test(o.name) ? 3 : /^(clavicle|upperarm|lowerarm|hand|index|middle|ring|pinky|thumb)/.test(o.name) ? 2 : SOPRA_VITA.test(o.name) ? 1 : 0)); this.giro = z(); this.x = z(); this.v = z(); this.leggi(); }
  /** posa voluta, letta dalle ossa appena mosse dalle animazioni */
  leggi() { this.ossa.forEach((o, i) => this.q[i].copy(o.quaternion)); this.p.copy(this.bacino.position); }
  /** rimette la posa voluta sulle ossa: il miscelatore di three scrive solo i valori che cambiano */
  rimetti() { this.ossa.forEach((o, i) => o.quaternion.copy(this.q[i])); this.bacino.position.copy(this.p); }
  /** un osso ritoccato dopo il disegno: la prossima mossa parte da lì */
  ricorda(o: THREE.Bone) { const i = this.ossa.indexOf(o); if (i >= 0) this.uscita[i].copy(o.quaternion); }
  /** cambio di mossa: sulle ossa c'è la posa nuova all'istante di prima; dt serve per la sua velocità, letta poi in applica */
  taglia(ritmi: Ritmi, /** le gambe continuano la stessa corsa (comincia o finisce un colpo dato correndo): non c'è niente da raccordare, e raccordandole rallentavano di scatto */ gambe = true) {      // le gambe rispondono, poi il busto, poi le braccia; la sciabola arriva per ultima e disegna un arco
    if (!this.pronta) return; this.ritmi = [gambe ? ritmi[0] : this.ritmi[0], ritmi[1], ritmi[2], ritmi[3]]; const spento = !this.vivo; this.vivo = true; if (!gambe && spento) { this.ossa.forEach((_, i) => { if (!this.parte[i]) { this.x[i].set(0, 0, 0); this.v[i].set(0, 0, 0); } }); this.px.set(0, 0, 0); this.pxv.set(0, 0, 0); }
    this.gambe = gambe; this.ossa.forEach((o, i) => { this.q[i].copy(o.quaternion); if (!gambe && !this.parte[i]) return; logaritmo(qa.copy(this.uscita[i]).multiply(qb.copy(o.quaternion).invert()), this.x[i]); this.v[i].copy(this.giro[i]).clampLength(0, 14); }); this.p.copy(this.bacino.position); this.primo = true; if (!gambe) return; this.px.copy(this.pu).sub(this.bacino.position); this.pxv.copy(this.pv).clampLength(0, 5);
  }
  /** il corpo intero è stato spostato: il bacino riparte da dov'era davvero, senza scatto */
  riparti(p: THREE.Vector3) { this.pu.copy(p); this.pv.set(0, 0, 0); }
  private primo = false; private gambe = true;
  applica(dt: number) {
    if (this.primo && dt > 0) { this.primo = false; this.ossa.forEach((o, i) => { if (!this.gambe && !this.parte[i]) return; logaritmo(qa.copy(o.quaternion).multiply(qb.copy(this.q[i]).invert()), v0); this.v[i].addScaledVector(v0, -1 / dt).clampLength(0, 14); }); if (this.gambe) this.pxv.addScaledVector(v0.copy(this.bacino.position).sub(this.p), -1 / dt).clampLength(0, 5); }
    this.leggi(); let resto = 0;
    const molla = (x: THREE.Vector3, v: THREE.Vector3, l = this.ritmi[0]) => { const e = Math.exp(-l * dt); v0.copy(v).addScaledVector(x, l).multiplyScalar(dt); v1.copy(v0).multiplyScalar(-l).add(v); x.add(v0).multiplyScalar(e); v.copy(v1).multiplyScalar(e); resto = Math.max(resto, x.lengthSq()); };
    this.ossa.forEach((o, i) => { if (this.vivo) { molla(this.x[i], this.v[i], this.ritmi[this.parte[i]]); o.quaternion.premultiply(esponente(this.x[i], qa)); } if (dt > 0) { logaritmo(qa.copy(o.quaternion).multiply(qb.copy(this.uscita[i]).invert()), this.giro[i]).divideScalar(dt); } this.uscita[i].copy(o.quaternion); });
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

/** colpi in sella: da quando a quando taglia, e quanto gira il ferro nella presa */ const TAGLI_SELLA: Record<string, [number, number, number]> = { sella_colpo1: [0.12, 0.6, -0.95], sella_colpo2: [0.14, 0.52, 0.3], sella_colpo3: [0.2, 0.61, -1.2] };
/** dove finiscono le redini, dalla sella: appena sopra il pomo */ const REDINI = new THREE.Vector3(0, 0.115, 0.25);
/** due corredi con la stessa chiave si vedono e si muovono uguali */ const chiaveDi = (c: Corredo) => (c.aspetto ? c.nome + '/' + c.aspetto : c.nome);
/** da dare a impugna() quando in mano non c'è niente */
export const MANO = 'mano';

/** tagli del mantello già fatti, uno per corpo e per armatura */ const tagliati = new Map<string, Taglio>();
export class Personaggio {
  readonly radice = new THREE.Group(); readonly puntaLama = new THREE.Object3D(); readonly baseLama = new THREE.Object3D();
  evento?: (nome: NomeEvento) => void;
  /** altezza del terreno: se c'è, i piedi si posano sui pendii e sui gradini */
  suolo?: (x: number, z: number) => number;
  /** livello di dettaglio più pesante ammesso: 0 tutti, 1 mai il più pesante (qualità bassa) */
  vicino = 0;
  readonly ossa = new Map<string, THREE.Bone>();
  /** che cosa vuole chi comanda: velocità voluta (0 = fermarsi) e direzione. Se c'è, arresti, partenze e giri si preparano subito; altrimenti si deducono dalla velocità. */
  intento: { vel: number; dir: number } | null = null;
  /** nemici vicini: chi sta fermo resta in guardia da combattimento, altrimenti si rilassa */
  allerta = false;
  /** metri in più di ritardo permessi mentre parte un colpo: si richiudono piano, mai in un fotogramma */ private agio = 0;
  /** scarto solo visivo dalla posizione del gioco: il corpo ha peso, parte e si ferma più piano della simulazione. Metri nel mondo, mai oltre SCARTO. */
  private massa = { x: 0, z: 0, vx: 0, vz: 0, px: 0, pz: 0, qx: 0, qz: 0, pronta: false }; private frena: { t: number; x: number; z: number; dx: number; dz: number; strada: number; spegni: number } | null = null; private vista = 0; private largo = false; private perno = 0; private corsaSu = 0; private corsaSuV = 0; private giroResto = 0; private giroV = 0; private testaGiro = 0; private bustoGiro = 0; private testaV = 0; private bustoV = 0; private base = new THREE.Vector3(); private traverso = 0; private cicli = 1; private corri = 1; private ritmi: Ritmi | null = null; private manca = 0;
  private misto: THREE.AnimationMixer; private voci = new Voci<Voce>(); private corso: Corso | null = null; private inerzia: Inerzia; private taglio = 0; private livelli: THREE.SkinnedMesh[][] = [[], [], []]; private ombra: THREE.SkinnedMesh[] = []; private molle: Molle; private ginocchia: Ginocchia; private vita: Vita; /** chi si affronta, all'altezza del petto, nel mondo: la testa resta su di lui */ sguardo: { x: number; y: number; z: number } | null = null; private piedi: Piede[] = [];
  private azione: Azione = 'fermo'; private vel = 0; private velMorbida = 0; private pesi = { fermo: 1, guardia: 0, cammina: 0, corre: 0 }; private guardiaV = 0; private fase = 0; private t = Math.random() * 4; private guardia = 0; private accumulo = 0; private conta = sfasa++; private livello = -1; private dirPrima = 0; private piega = 0; private voltato = 0; private virata = 0; private banco = 0; private bancoV = 0; /** quanto si sta girando, radianti al secondo, ammorbidito */ private curva = 0; private spinta = 0; private velPrima = 0; private corpo: THREE.Object3D;

  constructor(private modello: ModelloPersonaggio) {
    this.corpo = clonaScheletro(modello.livelli[0]); this.base.copy(this.corpo.position); this.corpo.rotation.order = 'YXZ'; this.radice.add(this.corpo);
    this.corpo.traverse((o) => { if ((o as THREE.Bone).isBone) this.ossa.set(o.name, o as THREE.Bone); if ((o as THREE.SkinnedMesh).isSkinnedMesh) this.livelli[0].push(o as THREE.SkinnedMesh); });
    this.corpo.updateMatrixWorld(true); this.ginocchia = new Ginocchia(this.ossa, this.modello.id === 'guerriera'); this.vita = new Vita(this.ossa, this.conta); const dove = this.livelli[0][0].parent!;
    // gli altri livelli usano le stesse ossa: si animano una volta sola
    for (const i of [1, 2]) modello.livelli[i].traverse((o) => {
      const s = o as THREE.SkinnedMesh; if (!s.isSkinnedMesh) return;
      const n = new THREE.SkinnedMesh(s.geometry, s.material); n.position.copy(s.position); n.quaternion.copy(s.quaternion); n.scale.copy(s.scale); n.name = s.name; n.castShadow = i < 2; n.receiveShadow = i < 2;
      n.bind(new THREE.Skeleton(s.skeleton.bones.map((b) => this.ossa.get(b.name)!), s.skeleton.boneInverses), s.bindMatrix); dove.add(n); this.livelli[i].push(n);
    });
    // l'ombra la fa sempre il livello più leggero: una copia che non si vede, con le stesse ossa
    for (const m of [...this.livelli[2]]) {
      const o = m.material as THREE.MeshStandardMaterial, n = new THREE.SkinnedMesh(m.geometry, new THREE.MeshBasicMaterial({ map: o.map, alphaTest: o.alphaTest, colorWrite: false, depthWrite: false, side: o.side, shadowSide: THREE.DoubleSide }));
      n.position.copy(m.position); n.quaternion.copy(m.quaternion); n.scale.copy(m.scale); soloOmbra(n); n.name = m.name; n.bind(m.skeleton, m.bindMatrix); dove.add(n); this.ombra.push(n);
    }
    for (const l of this.livelli) for (const m of l) { m.castShadow = false; cuciTeli(m); }
    for (const l of [...this.livelli, this.ombra]) for (const m of l) { m.frustumCulled = true; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 2.4); }
    this.corredo = modello.base; this.nato = modello.nato ?? this.corredo.nome; this.voluto = this.corredo.nome; this.metti();
    this.misto = new THREE.AnimationMixer(this.corpo); const mosse = this.prepara();
    this.inerzia = new Inerzia([...mosse].map((n) => this.ossa.get(n)!).filter(Boolean), this.ossa.get('pelvis')!);
    for (const l of ['l', 'r']) this.piedi.push({ coscia: this.ossa.get('thigh_' + l)!, stinco: this.ossa.get('calf_' + l)!, piede: this.ossa.get('foot_' + l)!, pianta: this.ossa.get('ball_' + l)!, fermo: false, dove: new THREE.Vector3(), scarto: new THREE.Vector3(), passo: 0, dura: PASSETTO, alto: 0, da: new THREE.Vector3(), pende: new THREE.Quaternion(), gira: new THREE.Quaternion(), tacco: 0, carico: 1, scivola: false, sv: new THREE.Vector3(), so: null, vq: new THREE.Vector3(), lancio: new THREE.Vector3(), po: new THREE.Vector3(), perno: false, via: 0, resto: new THREE.Vector3(), verso: 0, giro: 0, giroV: 0, altoDa: 0, teso: false, volo: 0, qui: new THREE.Vector3(), dritto: 0, base: new THREE.Vector3(), era: new THREE.Vector3(), lento: new THREE.Vector3(), piano: new THREE.Vector3() });
    this.molle = new Molle(this.corpo, this.ossa, this.modello.id.startsWith('eclissario')); this.mostra(0); this.componi(0); this.corpo.updateMatrixWorld(true); for (const p of this.piedi) p.tacco = v0.setFromMatrixPosition(p.piede.matrixWorld).y - v1.setFromMatrixPosition(p.pianta.matrixWorld).y; unisciScheletri(this.radice); rendiPigro(this.radice); this.allargaVeste(); modello.attende?.add(this.daVicino);
  }
  /** il livello da vicino è arrivato a gioco avviato: stessa posa, forma più fine */
  private daVicino = () => { cambiaForma(this.armadio?.nude[0] ?? this.livelli[0], this.modello.livelli[0], (n) => this.ossa.get(n)!); for (const m of this.armadio?.nude[0] ?? this.livelli[0]) cuciTeli(m); this.allargaVeste(); legaOssa(this.radice); this.armadio?.rifinito(); this.armaCambiata?.(); };

  private corredo: Corredo; private tutte = new Map<NomeCorredo, Voci<Voce>>(); /** corredo e serie voluti (chiave): quello che c'è in mano o che sta arrivando */ private voluto = 'sciabola'; private ferroVero: THREE.Object3D | null = null; private maglia: THREE.Mesh | null = null; private ferroS: THREE.Object3D | null = null; private magliaS: THREE.Mesh | null = null;
  /** con due armi: punta e base della lama sinistra, e quale delle due sta tagliando adesso. La scia ne disegna una per lama */ coppia: { punta: THREE.Object3D; base: THREE.Object3D; taglia: (k: 'l' | 'r') => boolean } | null = null;
  /** chiamata quando il ferro in mano è cambiato davvero: chi ci ha acceso sopra un bagliore lo rifà */
  armaCambiata?: () => void;
  /** L'arma della scheda (id del catalogo: spada_…, spadone_…, pugnali_…). Si può chiamare quando si vuole, anche a metà di una mossa: se serve un altro corredo lo scarica e poi cambia ferro e movenze. */
  impugna(id: string | undefined) {
    if (this.armaId === id) return; const era = this.armaId, detto = this.armaDetta; this.armaId = id; this.armaDetta = true; const via = id === MANO, prima = era !== MANO;
    // lo scambio passa per la luce solo se si vede e non è la prima volta che si sa che arma ha
    const passa = (f: () => void) => { const g = () => { f(); this.disarma(via); }; if (detto && (prima || !via) && this.inVista()) this.passaggio.arma(prima, !via, g); else g(); };
    const mio = this.nato, nome = corredoPer(mio, id === MANO ? undefined : id), aspetto = via ? null : aspettoArma(id), serie = aspetto?.tinta === 38 ? null : aspetto, /* la 38 è l'arma ricca com'è nata */ voluto = serie ? nome + '/' + serie.chiave : nome; if (voluto === this.voluto) return passa(() => {}); this.voluto = voluto;
    const metti = (c: Corredo) => { if (this.voluto === voluto) passa(() => { if (this.voluto === voluto) this.cambia(c); }); }, base = nome !== mio ? null : this.base0 ?? (this.corredo.nome === mio ? this.corredo : null); if (base && !serie) return metti(base);
    if (!base && nome === mio && this.modello.nascita) { this.modello.nascita().then((c) => { this.base0 ??= c; return conAspetto(c, serie ? id : undefined); }).then(metti).catch((e) => this.senza(voluto, e)); return; }
    if (base || nome !== 'sciabola') (base ? Promise.resolve(base) : caricaCorredo(nome as Exclude<NomeCorredo, 'sciabola'>, serie?.file ? id : undefined)).then((c) => conAspetto(c, serie ? id : undefined)).then(metti).catch((e) => this.senza(voluto, e));
  }
  private senza(voluto: string, e: unknown) { if (this.voluto === voluto) { this.voluto = chiaveDi(this.corredo); this.armaDetta = false; this.armaId = undefined; } console.error('arma', e); }
  private armaId: string | undefined; private armaDetta = false; private vesteId: string | undefined; private vesteTinta: string | undefined; private vesteDetta = false; private luceVeste = false; private eta = 0; private disarmato = false;
  private inVista() { return this.eta > 0.5 && this.livello >= 0 && this.livello < 2 && !!this.radice.parent; }
  /** questo corpo adesso è di un altro: il prossimo aspetto si mette senza luce */ daCapo() { this.pass?.chiudi(); this.armaDetta = this.vesteDetta = false; }
  /** la luce con cui arma e armatura si mettono e si tolgono */
  private pass: Passaggio | null = null;
  private get passaggio() { return (this.pass ??= new Passaggio({ radice: this.radice, maglie: () => this.livelli[this.livello].filter((m) => m.visible), regno: () => regnoDi(this.radice), mostra: (si) => this.mostraFerro(si && !this.disarmato),
    ferri: () => [...(this.ferroVero ? [{ o: this.ferroVero, base: this.baseLama, punta: this.puntaLama }] : []), ...(this.ferroS && this.coppia ? [{ o: this.ferroS, base: this.coppia.base, punta: this.coppia.punta }] : [])] })); }
  private mostraFerro(si: boolean) { for (const f of [this.ferroVero, this.ferroS]) if (f) f.visible = si; }
  /** niente in mano: il ferro non si vede e la scia non parte da una lama che non c'è */
  private disarma(si: boolean) { if (si === this.disarmato) return; this.disarmato = si; if (si) { const m = this.ossa.get('presa_r'); m?.add(this.baseLama, this.puntaLama); this.puntaLama.position.set(0, -0.12, 0); } else { this.puntaLama.position.set(0, 0, 0); for (const [n, o] of [['base_lama', this.baseLama], ['punta_lama', this.puntaLama]] as const) (this.ferroVero?.getObjectByName(n) ?? this.ferroVero)?.add(o); } this.mostraFerro(!si); this.armaCambiata?.(); }
  private armadio: Guardaroba | null = null; /** le maglie del corpo sono cambiate: chi ci ha disegnato sopra un effetto lo rifà */ vestito?: () => void;
  /** L'armatura della scheda (id del catalogo: corazza_…; in prova anche `pesante`). Come impugna: si chiama quando si vuole, scarica se serve e cambia a caldo. */
  indossa(id: string | undefined, tinta?: string) {
    if (this.vesteDetta && this.vesteId === id && this.vesteTinta === tinta) return; this.vesteTinta = tinta; const luce = this.vesteDetta && this.inVista(), uguale = serieDi(this.vesteId) === serieDi(id); this.vesteId = id; this.vesteDetta = true; this.luceVeste = luce;
    if (luce && (uguale || !haPesante(this.modello.id))) this.passaggio.armatura(() => {}); // la forma non cambia: resta il gesto di luce
    if (!haPesante(this.modello.id) || (!id && !this.armadio)) return; this.armadio ??= new Guardaroba({ chi: this.modello.id, viso: this.modello.viso, radice: this.radice, ossa: this.ossa, livelli: this.livelli, ombra: this.ombra, corpo: () => this.modello.livelli, vicino: () => this.vicino === 0, passa: (f) => { if (this.luceVeste && this.inVista()) this.passaggio.armatura(f); else f(); }, cambiato: () => { this.ginocchia.pesante = this.livelli[0].some((m) => m.name.startsWith('pesante')); this.molle.sulleCosce = this.ginocchia.pesante && this.modello.id.startsWith('guerrier'); if (this.mantello) { this.mantello.libera(); this.mantello = this.cuciMantello(); } this.allargaVeste(); this.mostra(this.livello); posaNuova(this.radice); this.armaCambiata?.(); this.vestito?.(); } }); this.armadio.indossa(id, tinta);
  }
  /** il corredo di nascita, appena c'è */ private base0: Corredo | null = null; private nato: NomeCorredo;
  /** ossa e mosse di nascita: la folla ci fa muovere tutti */ async manichino() { return { corredo: this.base0 ?? (this.corredo.nome === this.nato || !this.modello.nascita ? this.corredo : await this.modello.nascita()), corpo: this.modello.livelli[0] }; }
  /** il Mantello del Viandante Senza Nome (SchedaEntita.coperto): un panno vero sopra quello che si porta. Se cambia l'armatura si ritaglia addosso a quella nuova */
  private mantello: Mantello | null = null;
  coperto = false;
  copri(si: boolean) { if (si === this.coperto) return; this.coperto = si; const f = () => { if (this.coperto === !!this.mantello) return; this.mantello?.libera(); this.mantello = this.coperto ? this.cuciMantello() : null; this.mostra(this.livello); }; if (this.inVista()) this.passaggio.armatura(f); else f(); }
  private cuciMantello() {
    const m = this.modello.livelli[0]; m.updateWorldMatrix(true, true); const ossa = new Map<string, THREE.Object3D>(); m.traverse((o) => { if ((o as THREE.Bone).isBone) ossa.set(o.name, o); }); const riposo = { ossa, maglie: this.livelli[1] }, k = this.livelli[1].map((q) => q.geometry.uuid).join(); let t = tagliati.get(k); if (!t) tagliati.set(k, (t = taglia(riposo))); const x = new Mantello(this.radice, this.ossa, riposo, t); x.ferri = () => [...(this.ferroVero?.visible && !this.disarmato ? [{ base: this.baseLama, punta: this.puntaLama, lato: this.corredo.tira ? 1 : -1 }] : []), ...(this.ferroS?.visible && this.coppia ? [{ base: this.coppia.base, punta: this.coppia.punta, lato: 1 }] : [])]; return x;
  }
  private tieniNascita() { if (this.corredo.nome === this.nato) this.base0 ??= this.corredo; }
  /** il corredo è pronto: nuovo ferro nella presa, nuove movenze dalla stessa posa */
  cambia(c: Corredo) {
    if (c.nome === this.corredo.nome) {      // stesse mosse, un altro ferro: cambia solo quello che si vede
      if (c.aspetto === this.corredo.aspetto) return; this.tieniNascita(); this.voluto = chiaveDi(c); this.corredo = c; this.unisciLavori(); this.metti(); this.mostra(this.livello); this.armaCambiata?.(); return;
    }
    this.voluto = chiaveDi(c); const posa = [...this.ossa.values()].map((o) => [o, o.quaternion.clone(), o.position.clone()] as const); for (const v of this.voci.values()) { v.sotto.stop(); v.sopra.stop(); } for (const [o, q, p] of posa) { o.quaternion.copy(q); o.position.copy(p); }      // three, fermando una mossa, rimette le ossa in posa di partenza: qui no
    this.tieniNascita(); this.corredo = c; this.metti(); this.prepara(); this.unisciLavori(); this.arco = 0; this.tiene = 0;      // la mano sinistra raggiunge l'elsa, non ci salta
    /* si guarda il corredo già unito ai lavori: chi è seduto e riceve l'arma resta seduto */ if (this.corso) { const m = this.corredo.mosse[this.corso.nome]; if (m) this.corso.scala = this.corso.durata / m.durata; else this.corso = null; } this.taglio = Math.max(this.taglio, 13); this.mostra(this.livello); this.armaCambiata?.();
  }
  /** i movimenti del corredo sul nostro scheletro; si preparano una volta sola */
  private prepara() {
    const mosse = new Set<string>(), c = this.corredo; let voci = this.tutte.get(c.nome); if (voci) { for (const v of voci.values()) for (const a of [v.sotto, v.sopra]) { a.reset(); a.timeScale = 0; a.setEffectiveWeight(0); a.play(); } this.voci = voci; return mosse; }
    this.tutte.set(c.nome, (voci = this.voci = new Voci()));
    this.affida(c.clip, mosse); return mosse;
  }
  private affida(clip: Coppie, mosse = new Set<string>()) {
    const voci = this.voci; for (const [n, k] of clip) {
      const f = (k: THREE.AnimationClip) => { const a = this.misto.clipAction(k); a.setLoop(THREE.LoopRepeat, Infinity); a.timeScale = 0; a.enabled = true; a.setEffectiveWeight(0); a.play(); return a; }; for (const q of [...k.sotto.tracks, ...k.sopra.tracks]) mosse.add(q.name.split('.')[0]);
      voci.affida(n, [...k.sotto.tracks, ...k.sopra.tracks].map((t) => t.name), /^(fermo|guardia|cammina|corre)$/.test(n), () => { const giro = k.sotto.tracks.find((q) => q.name === 'pelvis.quaternion') as (THREE.KeyframeTrack & { createInterpolant?: () => THREE.Interpolant }) | undefined; return { sotto: f(k.sotto), sopra: f(k.sopra), durata: k.sopra.duration, bacino: giro?.createInterpolant?.() ?? null }; });
    }
  }
  /** il ferro nella presa destra; base e punta della lama seguono quello nuovo */
  private metti() {
    this.ferroVero?.removeFromParent(); this.ferro.removeFromParent(); this.ferro.clear(); const arma = this.ferroVero = this.corredo.arma.clone(); const tira = this.corredo.tira; this.tiro?.via(); this.tiro = null; this.tesa = false; this.ossa.get(tira ? 'presa_l' : 'presa_r')?.add(arma); arma.position.set(0, -(this.corredo.scorre ?? 0), tira ? FUORI : -FUORI); if (tira) arma.rotation.y = Math.PI / 2;
    for (const [n, o] of [['base_lama', this.baseLama], ['punta_lama', this.puntaLama]] as const) { const p = arma.getObjectByName(n); (p ?? arma).add(o); }
    { const s = arma.getObjectByName('base_lama')?.parent; if (s) { for (const o of s.children.filter((o) => o.name !== 'base_lama' && o.name !== 'punta_lama')) this.ferro.add(o); s.add(this.ferro); } }
    this.maglia = null; if (this.corredo.forme) arma.traverse((o) => { if ((o as THREE.Mesh).isMesh) this.maglia ??= o as THREE.Mesh; }); if (tira) this.tiro = new Arco(arma, tira); this.presa = this.corredo.piatto[0]; this.mettiSinistra();
  }

  /** il secondo pugnale nella mano sinistra: tutti e due con la presa in avanti, la lama esce dal pollice e continua il braccio; i manici nei foderi spariscono finché i pugnali sono in mano */
  private mettiSinistra() {
    this.ferroS?.removeFromParent(); this.ferroS = this.magliaS = null; this.coppia = null; const due = !!this.corredo.coppia; for (const p of ['pugnale_l', 'pugnale_r']) if (due) this.nascosti.add(p); else this.nascosti.delete(p); if (!due) return;
    const s = this.ferroS = this.corredo.arma.clone(); s.position.set(0, -(this.corredo.scorre ?? 0), FUORI); this.ossa.get('presa_l')?.add(s); s.traverse((o) => { if ((o as THREE.Mesh).isMesh) this.magliaS ??= o as THREE.Mesh; });
    this.coppia = { punta: s.getObjectByName('punta_lama') ?? s, base: s.getObjectByName('base_lama') ?? s, taglia: (k) => { const c = this.corso, q = c && this.corredo.mosse[c.nome]?.lame; if (!c || !q) return k === 'r'; const u = c.t / c.durata; return !!q[k]?.some(([a, b]) => u >= a && u <= b); } };
  }

  /** Stato continuo, a ogni fotogramma o quando cambia. Gli stati a colpo singolo partono da soli al cambio. */
  stato(azione: Azione, velocita: number) {
    const prima = this.azione; this.azione = azione; this.vel = velocita; if (azione === prima) return;
    const giu = this.corso?.nome === 'caduta' && this.corso.t < this.corso.durata * 0.7;      // chi muore mentre è già a terra ci resta
    if ((azione === 'a_terra' || azione === 'morto') && this.lavori?.inSella) this.scendi(false);
    if (azione === 'a_terra') this.mossa('caduta', this.corredo.mosse.caduta.durata); else if (azione === 'morto') { if (!giu) { const n = this.cade && this.corredo.mosse.morte_b && this.corredo.clip.has('morte_b') ? 'morte_b' : this.voci.has('morte2') && (this.morti++ & 1) ? 'morte2' : 'morte'; /* chi ne ha due senza verso le alterna */ this.mossa(n, this.corredo.mosse[n].durata); } this.cade = false; }
    else if ((prima === 'morto' || prima === 'a_terra') && this.corso?.nome.startsWith('morte')) this.smetti(7);
    if (azione === 'colpito') this.mossa('colpito', this.corredo.mosse.colpito.durata); else if (azione === 'schiva') this.mossa('schivata', this.corredo.mosse.schivata.durata);
  }

  /** quanti colpi ha la sequenza di questo personaggio: si impara guardandolo. L'ultimo riporta l'arma dove il primo la carica (attacco3f), e il primo riparte da lì (attacco1c) invece che dalla guardia */
  sequenza = 3; private morti = 0; /** chi ha tre colpi li ripete per ore: un giro sì e uno no la chiusura è un'altra (attacco3v), con lo stesso tempo e lo stesso istante */ private altra = true;
  /**
   * Suona un attacco o un'abilità nella durata voluta, a partire da questo fotogramma. Oltre la durata continua la coda (il rientro in guardia), che ogni comando
   * o il movimento interrompono. k: quanta della strada disegnata il gioco percorre davvero (0..1); i piedi si correggono da soli.
   */
  mossa(id: string, durata: number, k = 1) {
    if (id === 'sale' || id === 'scende') { this.deciso = performance.now() + 1500; if (id === 'sale') this.sali(this.stadio, true); else this.scendi(true); return; }
    if (this.lavori?.inSella) { if (id === 'impennata') return this.lavori.impenna(); id = inSella(id, this.lato); }
    const c0 = this.corso, prima = c0 && !c0.soloSopra && c0.t > c0.durata * 0.5 && c0.t < c0.durata * 1.3 ? +(/^attacco(\d)/.exec(c0.nome)?.[1] ?? 0) : 0;      // il colpo che sta finendo adesso
    if (prima > 2 && id === 'attacco1') this.sequenza = prima; else if (prima === 3 && id === 'attacco4') this.sequenza = Math.max(4, this.sequenza);
    const v = id === 'attacco1' && prima > 2 ? id + 'c' : id === 'attacco3' && this.sequenza === 3 ? id + ((this.altra = !this.altra) && this.voci.has('attacco3v') ? 'v' : 'f') : id; if (this.voci.has(v)) id = v;
    const nome = this.voci.has(id) ? id : id === 'schiva' ? 'schivata' : 'attacco1', dati = this.corredo.mosse[nome], d = durata > 0 ? durata : dati.durata, c = this.corso;
    if (c && c.nome === nome && c.t < 0.06 && !c.lavoro) return;      // stesso ordine arrivato due volte
    if (c?.nome === 'colpito_forte' && c.t < BASSA && /^(attacco|colpito)/.test(nome)) {      // dopo un colpo pesante la spada resta giù per tre decimi: l'attacco ordinato intanto parte dopo, già in pari col suo tempo
      if (nome.startsWith('attacco')) this.attesa = { id: nome, durata: d, k, t: 0 }; return;
    }
    if (nome !== 'colpito_forte' || !this.attesa) this.attesa = null;
    const scala = d / dati.durata; this.chiudiScia(); let libera = 0.66; for (const [u, n] of dati.eventi) if (n === 'colpo') libera = Math.max(libera, u + 0.1); if (nome === 'carica_leone' || nome === 'schivata') libera = 1;
    this.spinge = 0; this.corso = { nome, t: 0, durata: d, scala, fine: d + (dati.coda ?? 0) * scala, soloSopra: this.vel > 2.6 && /^attacco|^colpito/.test(nome), k, libera }; this.corso.frenato = !this.corso.soloSopra && this.vista > 1 && /^attacco|^colpito/.test(nome); this.reggi = -1; if (this.corso.frenato || (!dati.vera && /^attacco[12]$/.test(nome) && !this.corso.soloSopra)) this.posaPiedi(this.corso.frenato ? 0.13 : 0.15);
    if (!/^(morte|caduta|saluto|colpito)/.test(nome)) this.vita.sforzo(/^attacco/.test(nome) ? FATICA.colpo : FATICA.abilita);
    const muore = nome.startsWith('morte'); this.taglio = muore ? 18 : nome === 'saluto' ? 10 : 34; this.ritmi = this.taglio === 34 ? (/^colpito/.test(nome) ? [22, 20, 20, 15] : /^attacco/.test(nome) && !prima ? passaggio(dati.eventi, d, 2.7) /* un colpo che parte dalla guardia o da un'abilità, non dal colpo prima: l'arma arriva da più lontano, ci mette tutto il tempo che c'è */ : passaggio(dati.eventi, d)) : null; if (!muore && nome !== 'saluto' && nome !== 'salto') this.guardia = 5;
  }
  /** Come cadrà se muore adesso. Un colpo forte da davanti lo rovescia indietro; preso alle spalle, o finito da un colpo leggero (una volta sì e una no), gli cede un ginocchio e va giù in avanti. */ private cade = false; private presi = 0;
  /** Colpito: la reazione dipende da dove arriva il colpo (da: chi ha colpito, nel mondo) e da quanto è forte. */
  colpitoDa(da: { x: number; z: number } | null, forte = false, pesante = false) { // pesante: un'abilità in pieno interrompe anche l'attacco base
    let nome = 'colpito'; if (da) { const p = this.radice.position, a = Math.atan2(da.x - p.x, da.z - p.z) - this.radice.rotation.y, d = Math.atan2(Math.sin(a), Math.cos(a)); nome = Math.abs(d) < 0.8 ? 'colpito' : Math.abs(d) > 2.3 ? 'colpito_dietro' : d > 0 ? 'colpito_sinistra' : 'colpito_destra'; }
    this.cade = nome === 'colpito_dietro' || (!!da && !forte && !pesante && ++this.presi % 2 === 0);
    const c = this.corso; if (c && /^(morte|caduta)/.test(c.nome)) return; const inMossa = !!c && !c.lavoro && !/^(colpito|saluto)/.test(c.nome) && !ARRESTO.test(c.nome) && c.t < c.durata && !(pesante && /^attacco/.test(c.nome));
    { const f = this.frusta, p = this.radice.position, x = da ? p.x - da.x : -Math.sin(this.radice.rotation.y), z = da ? p.z - da.z : -Math.cos(this.radice.rotation.y), l = Math.hypot(x, z); if (l > 0.01) { f.x = x / l; f.z = z / l; const verso = f.v[0] * f.x + f.v[1] * f.z, manca = Math.max(verso, (forte ? 0.42 : 0.28) * (inMossa ? 0.35 : c && /^attacco/.test(c.nome) ? 0.66 : 0.38) * 33) - verso; f.u[0] = f.x * manca; f.u[1] = f.z * manca; } }
    this.vita.sforzo(FATICA.preso);
    if (inMossa) { const b = this.botta; if (b.t > 0.14 && b.e < 0.06) { const a = this.radice.rotation.y, f = this.frusta, l = f.x * Math.cos(a) - f.z * Math.sin(a); b.t = 0; b.x = f.x; b.z = f.z; b.avanti = f.x * Math.sin(a) + f.z * Math.cos(a) >= 0 ? 1 : -1; b.k = forte ? 1.25 : 1; b.lato = Math.abs(l) > 0.4 ? (l > 0 ? -1 : 1) : Math.random() < 0.5 ? -1 : 1; } return; }      // la mossa continua: si vede solo la scossa
    if (forte && (nome === 'colpito' || nome === 'colpito_sinistra' || nome === 'colpito_destra')) nome = 'colpito_forte'; if (c && /^colpito/.test(c.nome) && c.t < 0.16 && nome !== 'colpito_forte') return;      // colpi fitti: la reazione in corso si finisce di leggere
    const rompe = !!c && /^attacco/.test(c.nome) && c.t < c.durata; this.mossa(nome, this.corredo.mosse[nome].durata); if (rompe) this.ritmi = [30, 21, 18, 14.5];      // dall'attacco interrotto il corpo passa per una strada più lunga: un poco più morbido, mai a scatto
  }
  /** attacco ordinato mentre il colpo forte tiene ancora giù la spada */
  private attesa: { id: string; durata: number; k: number; t: number } | null = null;
  private riprendi(dt: number) {
    const a = this.attesa, c = this.corso; if (!a) return; a.t += dt; if (c?.nome === 'colpito_forte' && c.t < BASSA) return; this.attesa = null;
    if (!c || c.nome !== 'colpito_forte' || a.t > a.durata * 0.62) return; this.mossa(a.id, a.durata, a.k); if (this.corso?.nome.startsWith(a.id)) { let da = Math.max(0, a.t - RITARDO); if (da < 0.1) da = 0; this.corso.t = da; this.ritmi = [18, 12, 11, 11]; let scia = false; for (const [u, n] of this.corredo.mosse[a.id].eventi) if (u <= da / a.durata && n !== 'colpo') scia = n === 'scia_inizio' ? true : n === 'scia_fine' ? false : scia; if (scia) { this.scia = true; this.evento?.('scia_inizio'); } }
  }
  private spinge = 0; private velVista = 0; private scia = false;
  private chiudiScia() { if (this.scia) { this.scia = false; this.evento?.('scia_fine'); } }
  private smetti(rapidita: number, ritmi: Ritmi | null = null) { this.chiudiScia(); this.corso = null; this.taglio = rapidita; this.ritmi = ritmi; }
  get mossaInCorso() { const c = this.corso; return c && c.t < c.durata ? c.nome : null; }

  aggiorna(dt: number, distanzaCamera: number) {
    this.eta += dt; this.pass?.aggiorna(dt); this.groppa(); this.tiro?.vola(dt);
    this.lavori?.sfumature(dt, distanzaCamera);
    // livello di dettaglio con un margine, così non balla sul confine
    const l = this.livello, m = distanzaCamera; const nuovo = Math.max(this.vicino, m < (l === 0 ? 13.5 : 12) ? 0 : m < (l <= 1 ? 34 : 31) ? 1 : 2); if (nuovo !== l) this.mostra(nuovo);
    // più è lontano, meno spesso si ricalcola (docs/20.11); il tempo saltato non va perso
    this.accumulo += dt; this.conta++; const ogni = m < 15 ? 0 : m < 30 ? 1 / 30 : m < 60 ? 1 / 15 : 1 / 6; if (this.accumulo < ogni * (0.92 + (this.conta % 3) * 0.05)) return;
    const h = this.accumulo; this.accumulo = 0; posaNuova(this.radice); if (this.lavori?.inSella) this.componiInSella(h, m); else this.componi(h); this.giraFerro(h); const mani = !this.lavori?.inSella && !this.corso?.lavoro;
    if (!mani) this.tiene = 0;      // finito il lavoro la sinistra raggiunge l'elsa, non ci salta
    if (m < 25 && !mani) { this.radice.updateMatrixWorld(true); if (h > 0) { this.scossa(h); this.schiocco(h); if (this.lavori?.inSella) this.staffe(); else { this.appoggia(h); this.maniUnite(); } } this.frenaMano(0); this.molle.aggiorna(h); this.dettaglio = true; } else if (m < 25) { this.radice.updateMatrixWorld(true); if (h > 0) { this.scossa(h); this.schiocco(h); this.guardaNemico(h); this.inAria(h); this.apriBraccia(); this.pesoLama(); this.appoggia(h); this.arcoLama(h); this.salvaPunta(h); this.frenaMano(h); this.salvaPunta(0); this.manoSinistra(h); } else this.frenaMano(0); this.molle.aggiorna(h); this.dettaglio = true; } else if (this.dettaglio) { this.dettaglio = false; this.molle.azzera(); for (const p of this.piedi) { p.fermo = false; p.scarto.set(0, 0, 0); p.alto = 0; } }
    this.ginocchia.aggiorna(); if (this.mantello) { this.mantello.suolo = this.suolo ? this.suolo(this.radice.position.x, this.radice.position.z) : this.radice.position.y; this.mantello.aggiorna(h, m < 25); }
    this.largaVeste.v = (1 - this.inGrembo) * THREE.MathUtils.clamp((25 - m) / 4, 0, 1); if (this.lavori) this.maniDelLavoro(h); if (this.tiro) this.tendi(h); if (this.disarmato) this.mostraFerro(false); if (this.portaTorcia) this.reggiTorcia(h);
  }
  /** testa sul nemico: piena in guardia e correndogli incontro, quasi piena mentre si colpisce, niente mentre si è a terra o si schiva */
  private guardaNemico(dt: number) { const c = this.corso, k = !this.sguardo || (c && (c.lavoro || /^(morte|caduta|a_terra|rialza|schivata|saluto|salto|urlo)/.test(c.nome))) ? 0 : c && !ARRESTO.test(c.nome) ? (/^colpito/.test(c.nome) ? 0.35 : 0.75) : 1; this.vita.guarda(dt, this.sguardo, k, this.radice.rotation.y); }
  /** il punto del nemico a cui si tira, nel mondo (all'altezza del petto): la freccia dell'arco ci va. Senza, vola dritta davanti */
  bersaglio: { x: number; y: number; z: number } | null = null;
  private tiro: Arco | null = null; private tesa = false; private giuFaretra: THREE.Vector3 | null = null;
  /** L'arco segue la mano destra: dove la mossa dice che le dita sono sulla corda, corda e freccia le seguono; dove il tratto finisce, la freccia parte. */
  private tendi(dt: number) {
    const c = this.corso, dx = this.ossa.get('presa_r')!, petto = this.ossa.get('spine_03')!; let tiene = false, dardo = false;
    if (!this.disarmato && !c?.lavoro && this.livello < 2) { const q = c ? this.corredo.mosse[c.nome]?.corda : undefined, u = c ? c.t / c.durata : 0; if (c) for (const [a, b, sfila] of q ?? []) { tiene ||= u >= a && u < b; dardo ||= sfila !== undefined && u >= sfila; } else tiene = this.pesi.guardia > 0.6; }
    if (this.tesa && !tiene && c && /^attacco/.test(c.nome) && c.t < c.durata) { const a = this.radice.rotation.y; let p = this.radice.parent; while (p?.parent) p = p.parent; if (p) this.tiro!.scocca(p, this.bersaglio, v0.set(Math.sin(a), 0, Math.cos(a)).clone()); } this.tesa = tiene;
    this.giuFaretra ??= FARETRA.clone().transformDirection(this.pettoARiposo());
    dx.updateWorldMatrix(true, false); petto.updateWorldMatrix(true, false); this.tiro!.aggiorna(dt, new THREE.Vector3(0, 0, -FUORI).applyMatrix4(dx.matrixWorld), tiene, dardo, this.giuFaretra.clone().transformDirection(petto.matrixWorld));
  }
  /** dal corpo in piedi a riposo (il modello, mai animato) allo spazio del petto */
  private pettoARiposo() { const l = this.modello.livelli[0]; l.updateWorldMatrix(true, true); const o = l.getObjectByName('spine_03')!; return o.matrixWorld.clone().invert().multiply(l.matrixWorld); }
  /** A cavallo non si tira: l'arco va a tracolla e la destra impugna un pugnale; scesi, torna in mano. */
  private inGroppa: Corredo | null = null; private aTracolla: THREE.Object3D | null = null;
  private groppa() {
    const su = !!this.lavori?.inSella; if (su && this.corredo.tira && !this.base0) void this.modello.nascita?.().then((c) => { this.base0 ??= c; }).catch(() => {}); if (su && this.corredo.tira && this.base0) { this.inGroppa = this.corredo; this.cambia(this.base0); }
    const arco = this.inGroppa; if (!arco) return; const suo = !!this.armaId?.startsWith('arco'); if (!su || !suo) { this.inGroppa = null; this.aTracolla?.removeFromParent(); this.aTracolla = null; if (!su && suo) this.cambia(arco); return; }
    if (this.aTracolla) return; const o = (this.aTracolla = arco.arma.clone()); new Arco(o, arco.tira!); this.pettoARiposo().multiply(TRACOLLA).decompose(o.position, o.quaternion, o.scale); this.ossa.get('spine_03')!.add(o);
  }
  /** gira un osso attorno a un asse del mondo */
  private ruota(o: THREE.Bone | undefined, asse: THREE.Vector3, angolo: number) { if (!o || Math.abs(angolo) < 1e-4) return; o.parent!.getWorldQuaternion(qa); o.getWorldQuaternion(qb).premultiply(qc.setFromAxisAngle(asse, angolo)); o.quaternion.copy(qa.invert()).multiply(qb); o.updateMatrixWorld(true); }
  /** Partendo, la sciabola passa da davanti a dietro girando all'esterno della gamba, non in mezzo. */
  private frusta = { /** piega del busto e della testa nel mondo, con le loro velocità: due assi, perché due botte da parti diverse si sommano invece di girare di colpo il corpo */ a: [0, 0], v: [0, 0], t: [0, 0], tv: [0, 0], /** la spinta che deve ancora arrivare: entra nel corpo in tre fotogrammi, non in uno */ u: [0, 0], x: 0, z: 1 };
  /** colpito mentre attacca: uno scatto secco di spalla e testa, un decimo di secondo, solo sul busto. lato: la spalla presa (1 sinistra) */
  private botta = { t: 9, k: 1, x: 0, z: 1, lato: 1, /** colpito da dietro o da davanti: si decide quando arriva la botta, se no girandosi il busto passava di colpo dall'altra parte */ avanti: 1, /** quanto è piegato adesso, e con che velocità ci va */ e: 0, v: 0 };
  private schiocco(dt: number) {
    const b = this.botta; if (b.t > 0.5) return; b.t += dt; { const m = b.t < 0.1 ? b.k : 0, l = m ? 31 : 24, h = Math.min(dt, 1 / 20), q = Math.exp(-l * h), x = b.e - m, w = (b.v + x * l) * h; b.v = (b.v - w * l) * q; b.e = m + (x + w) * q; } /* la mano è in fondo al braccio: con il busto piegato in due fotogrammi saltava di venti centimetri. Ora la botta ha la sua inerzia */ const e = b.e, g = Math.PI / 180, asse = v2.set(b.z, 0, -b.x), su = v3.set(0, 1, 0), avanti = b.avanti;
    // la spalla presa va nel verso del colpo e tutte e due salgono; il petto si piega di lato e gira; la testa schiocca all'indietro e sul fianco. Si legge di lato e da dietro
    const lungo = v5.set(Math.sin(this.radice.rotation.y), 0, Math.cos(this.radice.rotation.y));
    for (const [n, k] of [['spine_02', 0.4], ['spine_03', 0.6]] as const) { const o = this.ossa.get(n); this.ruota(o, asse, 8 * g * e * k); this.ruota(o, su, -b.lato * avanti * 9 * g * e * k); this.ruota(o, lungo, b.lato * 15 * g * e * k); }
    for (const [n, l] of [['clavicle_l', 1], ['clavicle_r', -1]] as const) this.ruota(this.ossa.get(n), lungo, l * 13 * g * e);
    for (const [n, k] of [['neck_01', 0.45], ['head', 0.55]] as const) { const o = this.ossa.get(n); this.ruota(o, asse, -34 * g * e * k); this.ruota(o, su, b.lato * avanti * 8 * g * e * k); this.ruota(o, lungo, b.lato * 12 * g * e * k); }
  }
  /** La botta passa nel corpo anche mentre si colpisce o si corre: il busto cede nel verso del colpo, la testa resta indietro e poi lo segue. Si somma alla mossa, non la interrompe. */
  private scossa(dt: number) {
    const f = this.frusta; if ([f.a, f.v, f.t, f.tv, f.u].every((q) => Math.abs(q[0]) + Math.abs(q[1]) < 1e-3)) return; const passi = Math.max(1, Math.ceil(dt * 120)), h = dt / passi;
    for (let i = 0; i < passi; i++) for (const k of [0, 1]) { const w = f.u[k] * (1 - Math.exp(-45 * h)); f.u[k] -= w; f.v[k] += w * 1.12 + (-324 * f.a[k] - 18 * f.v[k]) * h; f.a[k] += f.v[k] * h; f.tv[k] += (-225 * (f.t[k] - f.a[k]) - 16 * f.tv[k]) * h; f.t[k] += f.tv[k] * h; }
    const piega = (n: string, x: number, z: number, k: number) => { const o = this.ossa.get(n), g = Math.hypot(x, z); if (o && g > 1e-5) this.ruota(o, v2.set(z / g, 0, -x / g), g * k); };
    for (const [n, k] of [['spine_01', 0.3], ['spine_02', 0.35], ['spine_03', 0.35]] as const) piega(n, f.a[0], f.a[1], k); for (const n of ['neck_01', 'head']) piega(n, f.t[0] - f.a[0], f.t[1] - f.a[1], 0.6);
  }
  /** Il ferro pesa: quando il corpo si butta avanti la lama non sale con lui, e scendendo la punta resta bassa. */
  private pesoLama() { if (this.corredo.elsa || this.corredo.coppia || this.tiro) return; const a = this.radice.rotation.y + this.giroResto, g = this.corso ? 0 : this.muove * (Math.max(0, this.spinta) + 0.10 * Math.max(0, -this.salita)); if (g > 0.004) this.ruota(this.ossa.get('hand_r'), v2.set(Math.cos(a), 0, -Math.sin(a)), -g); }
  private arcoLama(dt: number) { if (this.corredo.elsa || this.corredo.coppia || this.tiro) this.arco = 0; if (this.arco <= 0) return; this.arco = Math.max(0, this.arco - dt); const u = 1 - this.arco / this.arcoDura, a = this.radice.rotation.y + this.giroResto, mano = this.ossa.get('hand_r'); if (!mano) return;
    const l = this.puntaLama.getWorldPosition(v1).sub(v2.setFromMatrixPosition(mano.matrixWorld)).normalize(), fuori = v3.set(-Math.cos(a), -0.55, Math.sin(a)).normalize();
    if (this.arcoDura > ARCO) {      // dalla guardia la lama è alta davanti: scende passando dal fianco, mai fra le gambe
      const s = u * u * (3 - 2 * u), g = this.arcoDa[0] + (this.arcoA[0] - this.arcoDa[0]) * s, e = this.arcoDa[1] + (this.arcoA[1] - this.arcoDa[1]) * s, f = Math.cos(e) * Math.cos(g), o = Math.cos(e) * Math.sin(g);
      v0.set(Math.sin(a) * f - Math.cos(a) * o, Math.sin(e), Math.cos(a) * f + Math.sin(a) * o).lerp(l, THREE.MathUtils.smoothstep(u, 0.55, 1)).normalize(); const n = v2.crossVectors(l, v0).length(); if (n > 1e-4) this.ruota(mano, v2.divideScalar(n), Math.atan2(n, l.dot(v0))); return;
    }
    const asse = v0.crossVectors(l, fuori), n = asse.length(); if (n > 0.05) this.ruota(mano, asse.divideScalar(n), Math.min(Math.acos(THREE.MathUtils.clamp(l.dot(fuori), -1, 1)), 0.8) * Math.sin(Math.PI * u) ** 2); }
  /** Una mossa interrompe l'arco: si riparte dalla mano com'era disegnata. */
  private lasciaArco() { if (this.arco <= 0 || this.arco >= this.arcoDura) return; const m = this.ossa.get('hand_r'); if (m) this.inerzia.ricorda(m); this.arco = 0; }
  /** Solo l'acciaio, non i punti da cui nascono scie e colpi: a riposo e al passo gira nella presa, così da dietro si vede il piatto della lama e non il filo. In ogni mossa torna dritto. */
  private ferro = new THREE.Group(); private presa = PIATTO; /** lo stesso per il pugnale della sinistra */ private presaS = 0;
/** in sella anche i colpi: il polso da solo non porta il filo dove va la lama, il manico gira nel pugno quanto manca (misurato sulle mosse) */
  private piattoInSella() { if (this.corredo.coppia || this.tiro) return 0; const c = this.corso, u = c ? c.t / c.durata : 0, t = c && TAGLI_SELLA[c.nome]; return t && u > t[0] && u < t[1] ? t[2] : c?.nome === 'sella_sale' || c?.nome === 'sella_scende' ? 0 : 0.7; }
  private giraFerro(dt: number) {
    const w = this.pesi, c = this.corso, sella = !!this.lavori?.inSella, mossa = sella || (!!c && !ARRESTO.test(c.nome)), p = this.corredo.piatto, g = c && !sella && c.t < c.durata ? this.corredo.mosse[c.nome]?.gira : undefined;
    let meta = 0, svelto = mossa ? (this.corredo.elsa ? 17 : 32) : 6; if (g) { const x = (c!.t / c!.durata) * (g.length - 1), i = Math.min(g.length - 2, Math.floor(x)); meta = g[i] + (g[i + 1] - g[i]) * (x - i); svelto = 60; } else if (sella) meta = this.piattoInSella(); else if (!mossa) meta = p[0] * w.fermo + p[1] * w.cammina + p[2] * w.corre + p[3] * w.guardia;
    this.presa += (meta - this.presa) * (1 - Math.exp(-dt * svelto)); this.ferro.rotation.y = this.presa;
    if (this.ferroS) { const l = c && !sella && c.t < c.durata ? this.corredo.mosse[c.nome]?.gira_l : undefined, x = l ? (c!.t / c!.durata) * (l.length - 1) : 0, i = l ? Math.min(l.length - 2, Math.floor(x)) : 0; this.presaS += ((l ? l[i] + (l[i + 1] - l[i]) * (x - i) : 0) - this.presaS) * (1 - Math.exp(-dt * (l ? 60 : 6))); this.ferroS.rotation.y = this.presaS; }
  }
  /** Direzione della lama vista dal corpo: giro (0 davanti, 90 fuori dal fianco della spada, 180 dietro) e alzo. */
  private versoLama(l: THREE.Vector3, a: number): [number, number] { const f = l.x * Math.sin(a) + l.z * Math.cos(a), o = -l.x * Math.cos(a) + l.z * Math.sin(a), g = Math.atan2(o, f); return [g < -Math.PI / 2 ? g + 2 * Math.PI : g, Math.asin(THREE.MathUtils.clamp(l.y, -1, 1))]; }
  private arco = 0; private arcoDura = ARCO; private arcoDa: [number, number] = [0, 0]; /** dove finisce l'arco: di solito dietro e bassa */ private arcoA: [number, number] = [2.45, -0.52];
  /** La punta della lama non entra mai nel terreno: vicino a terra il polso cede quanto basta. Solo dove la lama tocca terra apposta decide il disegno. */
  private guardaPunta = 0.06;
  private salvaPunta(dt: number) {
    if (this.tiro) return; const c = this.corso, fermo = c ? /^colpito/.test(c.nome) || ARRESTO.test(c.nome) : this.velMorbida < 0.3; this.guardaPunta += ((fermo ? 0.115 : 0.06) - this.guardaPunta) * (1 - Math.exp(-(fermo ? 30 : 25) * dt)); const mano = this.ossa.get('hand_r'); if (!mano || (c && this.corredo.tocca.test(c.nome))) return; for (let giro = 0; giro < 3; giro++) {      // sui pendii la punta si sposta e trova un'altra quota: si ripete
    const punta = this.puntaLama.getWorldPosition(v0), y = this.suolo ? this.suolo(punta.x, punta.z) : this.radice.position.y, h = punta.y - y, basso = this.guardaPunta; if (h > basso + 0.06) return;
    const m = v1.setFromMatrixPosition(mano.matrixWorld), l = punta.distanceTo(m), piano = Math.hypot(punta.x - m.x, punta.z - m.z); if (l < 0.2 || piano < 0.02) return; const su = basso + 0.06 * Math.exp((h - basso - 0.06) / 0.06) - h; if (su < 0.002) return;
    const ora = Math.asin(THREE.MathUtils.clamp((punta.y - m.y) / l, -1, 1)), poi = Math.asin(THREE.MathUtils.clamp((punta.y + su - m.y) / l, -1, 1)); v2.set(-(punta.z - m.z) / piano, 0, (punta.x - m.x) / piano); mano.parent!.getWorldQuaternion(qa); mano.getWorldQuaternion(qb); qb.premultiply(qc.setFromAxisAngle(v2, poi - ora)); mano.quaternion.copy(qa.invert()).multiply(qb); mano.updateMatrixWorld(true); }
  }
  /** La sciabola pesa: caricando un colpo o prendendone uno la mano non gira mai più di trenta gradi in un sessantesimo. Nel taglio il limite si apre, così la lama arriva in tempo. */
  private manoPrima = new THREE.Quaternion(); private taglia = 0;
  private frenaMano(dt: number) {
    const m = this.ossa.get('hand_r'), c = this.corso; if (!m) return; qa.setFromAxisAngle(v0.set(0, 1, 0), this.radice.rotation.y); const ora = m.getWorldQuaternion(qb).premultiply(qc.copy(qa).invert());
    this.taglia = this.scia ? this.taglia + dt : 0;
    if (dt > 0 && c && !this.tiro && !this.corredo.mosse[c.nome]?.vera && /^(attacco|colpito)/.test(c.nome) && c.t < c.durata) { const a = this.manoPrima.angleTo(ora), cede = (GIRO_MANO + 900 * this.taglia) * dt; if (a > cede) { this.manoPrima.slerp(ora, cede / a); m.parent!.getWorldQuaternion(qc); m.quaternion.copy(qc.invert()).multiply(qa).multiply(this.manoPrima); m.updateMatrixWorld(true); return; } }
    this.manoPrima.copy(ora);
  }
  /** Arma a due mani: qualunque cosa sia successa al disegno (inerzia, scosse, piani in pendenza) il pugno sinistro finisce sull'elsa, sotto il destro. Si muovono solo braccio e avambraccio; la mano gira quel poco che serve per stringerla. */
  private tiene = 1; private braccio: Piede | null = null;
  private manoSinistra(dt: number) {
    const e = this.corredo.elsa, c = this.corso, dx = this.ossa.get('presa_r'), sx = this.ossa.get('presa_l'), mano = this.ossa.get('hand_l'); if (!e || !dx || !sx || !mano) return; const dati = c && this.corredo.mosse[c.nome], u = c && dati ? c.t / c.durata * dati.durata : 0, sola = dati?.sola && u > dati.sola[0] && u < dati.sola[1]; this.tiene += ((sola ? 0 : 1) - this.tiene) * (1 - Math.exp(-(sola ? 14 : 4) * dt)); if (!sola && this.tiene > 0.98) this.tiene = 1; if (this.tiene < 0.01) return;
    const asse = v2.set(0, 1, 0).applyQuaternion(dx.getWorldQuaternion(qa)), suo = v3.set(0, 1, 0).applyQuaternion(sx.getWorldQuaternion(qb)); qd.setFromUnitVectors(suo, asse); if (this.tiene < 1) qd.slerp(qc.identity(), 1 - this.tiene);
    mano.getWorldQuaternion(qb).premultiply(qd); mano.parent!.getWorldQuaternion(qa); mano.quaternion.copy(qa.invert()).multiply(qb); mano.updateMatrixWorld(true);
    const m = new THREE.Vector3().setFromMatrixPosition(mano.matrixWorld), pugno = v4.set(0, 0, FUORI).applyMatrix4(sx.matrixWorld), meta = v5.set(0, 0, -FUORI).applyMatrix4(dx.matrixWorld).addScaledVector(asse, -e).sub(pugno).multiplyScalar(this.tiene).add(m);
    this.braccio ??= { coscia: this.ossa.get('upperarm_l')!, stinco: this.ossa.get('lowerarm_l')!, piede: mano } as Piede; gamba(this.braccio, m.copy(meta));
  }
  // ---------------------------------------------------------------- la fiaccola delle Tre Torri
  private torcia: { o: THREE.Mesh; m: typeof import('./fiaccola.ts'); dietro: boolean | null } | null = null; private portaTorcia = false; private torciaSu = 0;
  /** Porta o lascia la fiaccola. Il fuoco lo mette chi la accende, nel punto di `puntaFiaccola`. */
  fiaccola(si: boolean) { if (si === this.portaTorcia) return; this.portaTorcia = si; if (si) void import('./fiaccola.ts').then((m) => { this.torcia ??= { o: m.faiFiaccola(), m, dietro: null }; }); else if (this.torcia) { this.torcia.o.removeFromParent(); this.torcia.dietro = null; } }
  /** da dove esce la fiamma, nel mondo; false = niente fiaccola */
  puntaFiaccola(dove: THREE.Vector3): boolean { const t = this.torcia; if (!t || !this.portaTorcia || t.dietro === null) return false; t.o.updateWorldMatrix(true, false); dove.set(0, t.m.BRACE, 0).applyMatrix4(t.o.matrixWorld); return true; }
  private reggiTorcia(dt: number) {
    const t = this.torcia; if (!t || !this.portaTorcia) return; const sx = this.ossa.get('presa_l'), schiena = this.ossa.get('spine_03'), dietro = !!(this.corredo.elsa || this.corredo.tira || this.corredo.coppia); if (!sx || !schiena) return;
    if (t.dietro !== dietro) { t.dietro = dietro; t.o.scale.setScalar(1); if (!dietro) { t.o.position.set(0, 0, FUORI); t.o.quaternion.identity(); sx.add(t.o); this.torciaSu = 0; } else { const a = this.radice.rotation.y, s = Math.sin(a), c = Math.cos(a), su = v0.set(c * 0.80 - s * 0.22, 1, -s * 0.80 - c * 0.22).normalize(); this.radice.updateMatrixWorld(true); const p = v1.setFromMatrixPosition(schiena.matrixWorld); t.o.removeFromParent(); t.o.position.set(p.x - s * 0.21 + c * 0.02, p.y + 0.06, p.z - c * 0.21 - s * 0.02); t.o.quaternion.setFromUnitVectors(v2.set(0, 1, 0), su); t.o.updateMatrixWorld(true); schiena.attach(t.o); } }
    if (dietro) return; const c = this.corso, giu = !!c && /^(colpito_forte|caduta|morte|a_terra|rialza)/.test(c.nome), mossa = !!c && !ARRESTO.test(c.nome) && !/^colpito/.test(c.nome) && c.t < c.durata; this.torciaSu += ((giu || this.lavori?.inSella ? 0 : mossa ? 0.72 : 1) - this.torciaSu) * (1 - Math.exp(-(giu ? 16 : 8) * dt)); if (this.torciaSu < 0.01) return;
    this.radice.updateMatrixWorld(true); t.m.braccioAlto({ omero: this.ossa.get('upperarm_l')!, avambraccio: this.ossa.get('lowerarm_l')!, mano: this.ossa.get('hand_l')!, presa: sx }, this.radice.rotation.y, this.eta * 2.1 + (this.vel > 0.5 ? this.eta * 7 : 0), this.torciaSu);
  }
  private dettaglio = false; private arresto = false; private reggi = -1; /** dalla partenza al primo appoggio */ private primo = false; /** in partenza il corpo resta buttato avanti e si raddrizza piano */ private slancio = 0; /** tempo da un giro brusco, e quando deve arrivare il prossimo piede */ private svolta = 0; private arriva = 0; private poi = 0; private cala = 0; private calaV = 0; private spintaV = 0; private avvio = 0; private avvioDura = AVVIO; private muove = 0; private corsa = 0;
  private nascosti = new Set<string>();
  /** Toglie o rimette un pezzo del corpo (i pugnali dal fodero, la faretra) in tutti i livelli di dettaglio e nell'ombra. Chi non ha quel pezzo non se ne accorge. */
  mostraPezzo(nome: Pezzo, si: boolean) { if (this.nascosti.has(nome) === !si) return; if (si) this.nascosti.delete(nome); else this.nascosti.add(nome); this.mostra(this.livello); }
  private mostra(n: number) { this.livello = n; const via = this.nascosti, sotto = this.mantello ? (this.corredo.tira ? SOTTO_IL_PANNO : SOTTO_SENZA_ARCO) : null; this.livelli.forEach((l, i) => l.forEach((m) => (m.visible = i === n && !via.has(m.name) && !sotto?.test(m.name)))); for (const m of this.ombra) m.visible = n < 2 && !via.has(m.name) && !sotto?.test(m.name); const f = this.corredo.forme; if (f) for (const q of [this.maglia, this.magliaS]) if (q) q.geometry = f[Math.max(0, n)] ?? f[0]; this.tiro?.livello(n); }

  /** Il corpo ha peso: la simulazione parte e si ferma in un decimo di secondo, il disegno ci mette un poco di più. Lo scarto è solo visivo e rientra da solo. */
  /** secondi da quando è finita una mossa a corpo intero */ private affondo = 0;
  private peso(dt: number) {
    const m = this.massa, p = this.radice.position; if (dt <= 0) return; const dx = p.x - m.px, dz = p.z - m.pz, vx = dx / dt, vz = dz / dt, v = Math.hypot(vx, vz), prima = Math.hypot(m.qx, m.qz); m.px = p.x; m.pz = p.z;
    if (!m.pronta || this.livello > 1 || Math.hypot(dx, dz) > 1.2) { m.pronta = this.livello <= 1; m.x = m.z = m.vx = m.vz = m.qx = m.qz = 0; this.frena = null; this.vista = this.vel; return; }
    { /* dopo un affondo il bacino è mezzo metro davanti al centro: girandosi si gira sul bacino, non attorno a un centro che è rimasto indietro. Prima il corpo spazzava di lato a sette metri al secondo */ let g = this.radice.rotation.y - this.dirPrima; g = Math.atan2(Math.sin(g), Math.cos(g)); this.affondo = this.corso && !this.corso.soloSopra ? 0.3 : Math.max(0, this.affondo - dt); if (this.affondo > 0 && Math.abs(g) > 0.01 && !this.frena) { const q = v0.setFromMatrixPosition(this.ossa.get('pelvis')!.matrixWorld), x = q.x - p.x + dx - m.x, z = q.z - p.z + dz - m.z, d = Math.hypot(x, z), k = d < 1.2 ? Math.max(0, d - 0.12) / Math.max(d, 1e-3) : 0, C = Math.cos(g) - 1, S = Math.sin(g); m.x -= k * (x * C + z * S); m.z -= k * (z * C - x * S); } }
    const c = this.corso, libero = !c || c.soloSopra || !!c.frenato, f = this.frena;
    if (f && c && ARRESTO.test(c.nome)) { f.t += dt; const [a, b] = this.piedi; if (a.fermo && b.fermo) { const s = ((a.scarto.x + b.scarto.x) * f.dx + (a.scarto.z + b.scarto.z) * f.dz) * 0.5 * (1 - Math.exp(-7 * dt)); f.x += f.dx * s; f.z += f.dz * s; }      // il peso si sistema a metà fra i due piedi
      const e = Math.exp(-f.spegni * f.t), s = f.strada * (1 - e); m.x = f.x + f.dx * s - p.x; m.z = f.z + f.dz * s - p.z; m.vx = f.dx * f.strada * f.spegni * e - vx; m.vz = f.dz * f.strada * f.spegni * e - vz; }
    else {
      this.frena = null; const ax = vx - m.qx, az = vz - m.qz; if (this.intento && libero && Math.hypot(ax, az) > 30 * dt && v < 16 && prima < 16) { m.vx -= ax; m.vz -= az; }
      if (libero && v < 0.05 && !(this.intento && this.intento.vel > 0.05)) { const e = Math.exp(-(c ? 17 : 14) * dt); m.vx *= e; m.vz *= e; m.x += m.vx * dt; m.z += m.vz * dt; }      // da fermo resta dov'è: rientra al prossimo passo
      else { const colpo = libero && !!c, d = Math.hypot(m.x, m.z) / SCARTO, l = libero ? 7.5 * (colpo ? 1 + 0.8 * d * d : 1) : 16, e = Math.exp(-l * dt); /* più il corpo resta indietro dallo slancio di un colpo, più forte lo raggiunge: arrivando al limite di netto passava da fermo a dieci metri al secondo in un fotogramma */ for (const [a, b] of [['x', 'vx'], ['z', 'vz']] as const) { const q = (m[b] + m[a] * l) * dt; m[b] = (m[b] - q * l) * e; m[a] = (m[a] + q) * e; } }
    }
    const l = Math.hypot(m.x, m.z), limite = SCARTO + (this.agio += ((libero && c ? 0.12 : 0) - this.agio) * Math.min(1, dt * (libero && c ? 30 : 4))); if (l > limite) { m.x *= limite / l; m.z *= limite / l; } m.qx = vx; m.qz = vz; this.vista = Math.min(Math.hypot(vx + m.vx, vz + m.vz), Math.max(v, prima, this.vista, v > 1 ? v * 1.25 : 0));
  }
  /** Colpo cominciato in corsa e tasti lasciati: la mossa non si perde, prosegue a corpo intero dallo stesso istante e i piedi si piantano uno dopo l'altro. */
  private piantaColpo() {
    const c = this.corso, i = this.intento; if (!c?.soloSopra || (i ? i.vel > 0.05 : this.vel > 0.25)) return; c.soloSopra = false; c.frenato = true; this.taglio = 20; this.avvio = 0; this.velMorbida = this.muove = 0; this.posaPiedi(.10);
  }
  /** Apertura di un colpo: un piede regge e spinge, l'altro fa il passo e arriva prima del fendente; poi il primo lo raggiunge. Mai tutti e due staccati. */
  private posaPiedi(dura = 0.13) {
    this.reggi = -1; if (this.livello > 1) return; const a = this.radice.rotation.y, q = this.piedi.map((p) => { v0.setFromMatrixPosition(p.pianta.matrixWorld); return [v0.x * Math.sin(a) + v0.z * Math.cos(a), v0.y]; }), [s, d] = this.piedi; const regge = s.fermo !== d.fermo ? (s.fermo ? 0 : 1) : s.fermo ? (q[0][0] < q[1][0] ? 0 : 1) : q[0][1] < q[1][1] ? 0 : 1;
    const r = this.piedi[regge], altro = this.piedi[1 - regge]; if (r.fermo) { this.reggi = regge; r.passo = 0; } else { this.passetto(r, 0.08, true); r.perno = true; } this.passetto(altro, r.fermo ? dura : dura + 0.05, true); altro.perno = true;
  }
  /** Chi comanda lascia i tasti: il piede che sta arrivando diventa il passo di frenata. */
  private provaArresto() {
    const c = this.corso, i = this.intento, v = Math.max(this.velMorbida, 0); if (!i || i.vel > 0.05 || c || this.livello > 1 || v < 0.7 || this.avvio > 0.1 || Math.hypot(this.massa.qx, this.massa.qz) < 0.15) return;
    const tipo = v > 2.6 ? 'arresto' : 'ferma', d = FRENATA[tipo], u = this.fase, n = Math.max(this.cicli, 0.4), tra = [(1 - u) / n, ((1.5 - u) % 1) / n]; let lato = tra[0] < tra[1] ? 0 : 1; if (tra[lato] < 0.095) lato = 1 - lato; const stacca = this.misura(v > 2.6 ? 'corre' : 'cammina', (m) => m.terra![1]), inVolo = !this.piedi.some((p, i) => p.fermo && this.altezzaPiede(p) < 0.02 && (stacca - ((u + (i ? 0.5 : 0)) % 1)) / n > 0.05), manca = Math.min(tra[lato], d.pianta, inVolo ? 0.10 : 9);      // il piede che sta per toccare tocca e basta: frena l'altro; se quello a terra sta per staccarsi si pianta prima
    const g = this.guardia > 0, nome = `${tipo}_${lato ? 'r' : 'l'}${g ? 'g' : ''}`, dati = this.corredo.mosse[nome], m = this.massa, p = this.radice.position, q = Math.hypot(m.qx, m.qz), resta = (m.qx * m.qx + m.qz * m.qz) / 124, avanti = (m.x * m.qx + m.z * m.qz) / q, strada = THREE.MathUtils.clamp(Math.min(1, v / d.vel) * Math.max(d.minima, d.strada * Math.exp(-d.spegni * (d.pianta - manca))), 0.05, Math.max(0.06, resta + SCARTO - 0.02 - avanti)); this.chiudiScia(); this.spinge = 0;
    this.frena = { t: 0, x: p.x + m.x, z: p.z + m.z, dx: m.qx / q, dz: m.qz / q, strada, spegni: v / strada }; this.corso = { nome, t: d.pianta - manca, durata: dati.durata, scala: 1, fine: dati.durata + (dati.coda ?? 0), soloSopra: false, k: 1, libera: 0 }; this.taglio = 24; this.ritmi = [30, Math.abs(this.salita) > 0.3 ? 11 : 17, 14, 12]; this.largo = true;
    // frenando la spada torna davanti girando all'esterno della gamba, in un quarto di secondo: pesa, e il rimbalzo finale è già nel disegno
    { const h = this.ossa.get('hand_r'); if (h) { this.arco = this.arcoDura = 0.32; this.arcoA = g ? [-0.26, 0.60] : [0.42, -0.74]; this.arcoDa = this.versoLama(this.puntaLama.getWorldPosition(v0).sub(v1.setFromMatrixPosition(h.matrixWorld)).normalize(), this.radice.rotation.y + this.giroResto); } }
  }

  /** quanto l'avampiede è alto sul terreno, com'è disegnato adesso */
  private altezzaPiede(p: Piede) { const q = v0.setFromMatrixPosition(p.pianta.matrixWorld); return q.y - (this.suolo ? this.suolo(q.x, q.z) : this.radice.position.y); }
  /** Mette sulle ossa la posa voluta in questo istante: base (fermo, guardia, camminata, corsa) e sopra la mossa in corso. */
  private posa() {
    const w = this.pesi, c = this.corso; for (const a of this.voci.values()) { a.sotto.weight = 0; a.sopra.weight = 0; }
    const sotto = c && !c.soloSopra ? 0 : 1, sopra = c ? 0 : 1, h = this.lavori?.cavallo;
    if (h) { const A = h.andatura, f = Math.max(0, 1 - A.passo - A.trotto - A.galoppo); for (const [n, w] of [['fermo', f], ['passo', A.passo], ['trotto', A.trotto], ['galoppo', A.galoppo]] as const) { const a = this.voci.get('sella_' + n)!, u = n === 'fermo' ? (this.t / a.durata) % 1 : h.passo; a.sotto.time = a.sopra.time = u * a.durata * 0.9995; a.sotto.weight = a.sopra.weight = w * sopra; } } else for (const n of ['fermo', 'guardia', 'cammina', 'corre'] as const) { const a = this.voci.get(n)!; const u = n === 'fermo' || n === 'guardia' ? (this.t / a.durata) % 1 : this.fase; a.sotto.time = a.sopra.time = u * a.durata; const s = n === 'cammina' || n === 'corre' ? this.salita : 0, q = 1 - Math.abs(s), su = n === 'corre' ? (w.cammina + w.corre) * this.corsaSu : n === 'cammina' ? (w.cammina + w.corre) * (1 - this.corsaSu) : w[n]; a.sotto.weight = w[n] * q * sotto; a.sopra.weight = su * q * sopra;
      if (s !== 0) { const b = this.voci.get(n + (s > 0 ? '_su' : '_giu'))!; b.sotto.time = b.sopra.time = u * b.durata; b.sotto.weight = w[n] * Math.abs(s) * sotto; b.sopra.weight = su * Math.abs(s) * sopra; } }
    const v = c && this.voci.get(c.nome)!; /* la botta entra in cinque fotogrammi e non in due: nel disegno la testa scattava di mezzo metro in quattro centesimi */ const adagio = c && /^colpito/.test(c.nome) && c.t < 0.3 ? 1 - 0.42 * Math.min(1, (0.3 - c.t) / 0.2) : 1; const tempo = c && v ? Math.min((c.t * adagio) / c.scala, v.durata * 0.9995) : 0; if (c && v) { v.sotto.time = v.sopra.time = tempo; v.sopra.weight = 1; v.sotto.weight = 1 - sotto; }
    for (const a of this.voci.values()) { a.sotto.enabled = a.sotto.weight > 1e-4; a.sopra.enabled = a.sopra.weight > 1e-4; a.sotto.setEffectiveWeight(a.sotto.weight); a.sopra.setEffectiveWeight(a.sopra.weight); }
    this.inerzia.rimetti(); if (this.torta) { this.torta = false; this.ossa.get('spine_01')!.quaternion.copy(this.schiena); } /* il miscelatore riscrive solo ciò che cambia: la schiena torna com'è nel disegno, o la torsione dei colpi in corsa le resterebbe addosso */ this.misto.update(0);
    // colpo in corsa: le gambe corrono, il busto tiene il più possibile la direzione disegnata nel colpo
    if (c?.soloSopra && v?.bacino) {
      const r = v.bacino.evaluate(tempo) as unknown as number[]; const b = this.ossa.get('pelvis')!, s = this.ossa.get('spine_01')!; qa.copy(b.quaternion).invert().multiply(qb.set(r[0], r[1], r[2], r[3]).normalize());
      const y = 2 * Math.atan2(qa.y, qa.w), giro = Math.atan2(Math.sin(y), Math.cos(y)), resta = 0.6 * Math.tanh(giro / 0.6) * (1 - THREE.MathUtils.smoothstep(Math.abs(giro), 1.5, 3.1)) /* i colpi che fanno il giro intero passano per la schiena: lì destra e sinistra sono lo stesso punto, e il busto saltava da una all'altra di settanta gradi */; qb.setFromAxisAngle(v0.set(0, 1, 0), -giro); qa.multiply(qb).slerp(qc.identity(), 0.35).multiply(qb.setFromAxisAngle(v0, resta)); this.schiena.copy(s.quaternion); this.torta = true; s.quaternion.premultiply(qa);
    }
  }
  /** le gambe sono quelle della corsa o della camminata piena, con o senza un colpo sopra */ private get corrono() { return (!this.corso || this.corso.soloSopra) && this.pesi.cammina + this.pesi.corre > 0.95; } private gambeCorse = false; /** la spinta sentita dal busto: arriva in due centesimi, non in un fotogramma */ private accM = 0; private torta = false; private schiena = new THREE.Quaternion();
  private componi(dt: number) {
    const k = (v: number) => 1 - Math.exp(-v * dt); if (this.taglio > 0) { this.lasciaArco(); this.posa(); this.inerzia.taglia(this.ritmi ?? [this.taglio, this.taglio, this.taglio, this.taglio], !(this.gambeCorse && this.corrono)); this.taglio = 0; this.ritmi = null; }
    this.t += dt; this.guardia = Math.max(this.allerta ? 1.5 : 0, this.guardia - dt); this.peso(dt); this.riprendi(dt); this.piantaColpo(); this.provaArresto(); const c = this.corso, chiede = !!this.intento && this.intento.vel > 0.05, ferma = !!c && ARRESTO.test(c.nome);
    if (c) {
      const a = c.t / c.durata; c.t += dt; let b = c.t / c.durata; const giro = !!c.ciclo && b >= 1; if (giro) { c.t %= c.durata; b = c.t / c.durata; } for (const [u, n] of this.corredo.mosse[c.nome].eventi) if (giro ? u > a || u <= b : u > a && u <= b) { if (c.lavoro && n === 'colpo') { this.lavori?.colpo(c.nome); continue; } if (n === 'scia_inizio') this.scia = true; else if (n === 'scia_fine') this.scia = false; this.evento?.(n); }
      // il giocatore vuole muoversi: velocità che tiene, non quella che resta dopo uno scatto
      this.spinge = this.vel > (c.t < c.durata ? 1.5 : 0.6) && this.vel < 9 && this.vel > this.velVista - 0.15 ? this.spinge + dt : 0; this.velVista = this.vel;
      const via = c.soloSopra ? c.t > c.durata * 0.86 : this.spinge > 0.045 && c.t > c.durata * c.libera;
      if (c.t >= c.fine && !c.nome.startsWith('morte')) this.t = 0; const poi = c.lavoro && c.t >= c.fine && !via ? (c.nome === 'ceppo_giu' && this.composta ? 'ceppo_m' : seguente(c.nome)) : null;      // il respiro della sosta comincia dalla posa in cui la mossa finisce
      if (poi) this.lavoro(poi, [16, 14, 13, 13]); else if (c.lavoro) { if (via || (c.t >= c.fine && !c.ciclo)) { if (via) this.velMorbida = 0; this.smetti(via ? 14 : 8, via ? [15, 11, 10, 9] : [8, 7, 7, 7]); this.guardia = 0; this.pesi.guardia = 0; this.pesi.fermo = 1; } }
      else if (ferma) { if (chiede || c.t >= c.fine) { this.smetti(chiede ? 20 : 9); this.pesi.guardia = this.guardia > 0 ? 1 : 0; this.pesi.fermo = 1 - this.pesi.guardia; } }
      else if (c.nome === 'caduta' && c.t < c.durata * 0.62 && (this.azione === 'a_terra' || this.azione === 'morto')) c.t = Math.min(c.t, c.durata * 0.55);      // resta disteso finché il gioco non lo rialza
      else if (c.nome.startsWith('morte')) { if (c.t > c.fine) c.t = c.fine; } else if (c.t >= c.fine || via) { if (c.t >= c.fine && !via) this.smetti(9); else { if (!c.soloSopra) this.velMorbida = 0; this.smetti(24, c.soloSopra ? [24, 18, 14, 11] : c.nome === 'salto' ? [22, 14, 8, 7] : [24, 16, 13, 10]); } this.pesi.guardia = 1; this.pesi.fermo = 0; }
    }
    // si ferma di colpo: niente sfumatura tra corsa e sosta (i piedi pattinerebbero). Si taglia sulla posa ferma, il piede più basso resta dov'è e l'altro lo raggiunge con un passo
    this.arresto = !c && dt > 0 && !chiede && this.vel < 0.25 && this.velMorbida > 0.9; if (this.arresto) { this.velMorbida = 0; this.taglio = Math.max(this.taglio, 14); this.pesi.guardia = this.guardia > 0 ? 1 : 0; this.calaV = 0.85; }      // il peso arriva: le ginocchia cedono un attimo e tornano su
    if (dt > 0) { this.calaV += (-170 * this.cala - 19 * this.calaV) * Math.min(dt, 1 / 30); this.cala = THREE.MathUtils.clamp(this.cala + this.calaV * Math.min(dt, 1 / 30), -0.02, this.aria.tonfo > 0 ? 0.19 : 0.09); if (c && !c.soloSopra && c.nome !== 'salto') this.cala *= Math.exp(-14 * dt); }
    const primaVel = this.velMorbida; const segue = this.intento && this.livello <= 1 && !ferma; if (ferma) this.velMorbida = 0; else { const primaVel = this.velMorbida, m = segue ? Math.max(this.vista, Math.min(primaVel > 1.5 ? 2.4 : 1, this.intento!.vel)) : this.vel; this.velMorbida += (m - this.velMorbida) * k(segue ? 30 : m > this.velMorbida ? 16 : 13); } const v = this.velMorbida; if (v > 0.3) this.largo = false;
    // base: fermo o guardia, camminata, corsa. Camminata e corsa condividono la fase, così i piedi restano d'accordo
    const parte = primaVel < 0.08 && v >= 0.08 && !ferma; if (this.arresto || ferma) this.muove = this.corsa = this.corsaSu = 0; if (parte) { this.muove = 1; this.corsa = 0; this.corsaSuV = 0; this.corsaSu = this.intento && this.intento.vel > 3 ? 1 : 0; if (this.taglio < 13) { this.taglio = 20; this.ritmi = this.guardia > 0 ? [20, 26, 16, 22] : [20, 26, 17, 12]; } if (this.intento && dt > 0) this.slancio = this.intento.vel > 3 ? 1 : 0; }
    // dal passo alla corsa in due decimi: prima si inclina il busto, poi si aprono le gambe, sullo stesso piede d'appoggio
    const co = THREE.MathUtils.smoothstep(v, 1.9, 3.4); const voluta = this.primo && chiede ? Math.max(co, THREE.MathUtils.smoothstep(this.intento!.vel, 1.9, 3.4)) : co; { const l = 24, h = Math.min(dt, 1 / 30), e = Math.exp(-l * h), x = this.corsaSu - voluta, q = (this.corsaSuV + x * l) * h; this.corsaSuV = (this.corsaSuV - q * l) * e; this.corsaSu = THREE.MathUtils.clamp(voluta + (x + q) * e, 0, 1); } this.corsa += ((this.primo ? Math.min(co, 0.35) : co) - this.corsa) * k(13); if (this.avvio <= 0 && !parte) this.muove += (THREE.MathUtils.smoothstep(v, 0.08, 0.9) - this.muove) * k(15); if (v < 0.02) this.muove = Math.min(this.muove, v < 0.004 ? 0 : this.muove);
    const corre = this.corsa, muove = this.muove, g = THREE.MathUtils.smoothstep(this.guardia, 0, 0.5); const w = this.pesi;
    if (parte) {       // si parte dalla spinta: resta piantato il piede più avanti e va quello dietro; girandosi fa perno il piede esterno, quello che poi spinge
      const a = this.radice.rotation.y, d = this.intento && chiede ? Math.atan2(Math.sin(this.intento.dir - a), Math.cos(this.intento.dir - a)) : 0; if (Math.abs(d) > 1) this.perno = d > 0 ? 1 : 0;
      else { const q = this.piedi.map((p) => { v0.setFromMatrixPosition(p.pianta.matrixWorld); return v0.x * Math.sin(a + d) + v0.z * Math.cos(a + d); }); this.perno = q[1] > q[0] ? 1 : 0; }
      this.fase = this.perno ? 0.70 : 0.20; this.avvio = this.avvioDura = AVVIO; this.primo = true; if (chiede && this.intento!.vel > 3 && !this.corso) this.arco = this.arcoDura = this.guardia > 0 ? 0.36 : ARCO; if (this.arco > ARCO) { this.arcoA = [2.45, -0.52]; const m = this.ossa.get('hand_r'); if (m) this.arcoDa = this.versoLama(this.puntaLama.getWorldPosition(v0).sub(v1.setFromMatrixPosition(m.matrixWorld)).normalize(), this.radice.rotation.y + this.giroResto); } if (Math.abs(d) > 1) this.svolta = 0.45;
    }
    w.corre = corre; w.cammina = muove * (1 - corre); const f = 1 - muove; if (f > 0.999 && f * g > w.guardia && dt > 0) { /* da riposo a guardia il corpo prende velocità e poi la perde: con una sfumatura semplice partiva in un fotogramma già a un metro e mezzo al secondo */ const h = Math.min(dt, 1 / 30), l = 13, e = Math.exp(-l * h), x = w.guardia - f * g, q = (this.guardiaV + x * l) * h; this.guardiaV = (this.guardiaV - q * l) * e; w.guardia = f * g + (x + q) * e; } else { this.guardiaV = 0; w.guardia += (f * g - w.guardia) * Math.max(k(9), 1 - f); } w.guardia = Math.min(w.guardia, f); w.fermo = f - w.guardia;
    // la pendenza lungo la strada sceglie il modo di andare: in salita busto al monte, passi corti e ginocchia alte; in discesa busto dritto, passi corti che frenano
    if (this.suolo && dt > 0) { const x = this.radice.position.x, z = this.radice.position.z, a = this.radice.rotation.y, sx = Math.sin(a) * 0.55, sz = Math.cos(a) * 0.55, p = this.livello < 2 ? (this.suolo(x + sx, z + sz) - this.suolo(x - sx, z - sz)) / 1.1 : 0; this.salita += (Math.sign(p) * THREE.MathUtils.clamp((Math.abs(p) - 0.04) / 0.26, 0, 1) - this.salita) * k(7); if (Math.abs(this.salita) < 1e-3) this.salita = 0;
      const lx = Math.cos(a) * 0.4, lz = -Math.sin(a) * 0.4, q = this.livello < 2 ? (this.suolo(x + lx, z + lz) - this.suolo(x - lx, z - lz)) / 0.8 : 0; this.traverso += (THREE.MathUtils.clamp(q * 0.22, -0.09, 0.09) * muove - this.traverso) * k(7); }      // di traverso il busto va appena verso il monte
    const cicli = THREE.MathUtils.lerp(Math.max(0.5, v / VEL_PASSO) / this.misura('cammina', (m) => m.durata), Math.max(0.55, v / VEL_CORSA) / this.misura('corre', (m) => m.durata), corre); this.cicli = cicli; const prima = this.fase;
    // inversione in corsa: il piede che arriva si pianta subito, e il giro si fa su quello
    let corri = cicli; const resta = Math.min((1 - this.fase) % 1, (1.5 - this.fase) % 1) + 0.01, sotto = this.piedi[0].fermo || this.piedi[1].fermo; this.svolta = Math.max(0, this.svolta - dt);
    if (!this.primo && chiede && muove > 0.5 && Math.abs(this.manca) > 0.9 && this.svolta <= 0) { const k = corre > 0.5 ? 1 : 1.7; this.svolta = 0.45; const C = 3.6 /* giri al secondo: di più e la gamba non corre, scatta */; this.arriva = Math.max((sotto ? 0.10 : 0.07) * k, resta / C); this.poi = Math.max((sotto ? 0.18 : 0.17) * (k > 1 ? 0.65 : 1), 0.5 / C); }
    if (this.primo) corri = Math.max(cicli, PRIMO / (chiede && this.intento!.vel > 3 ? 0.19 : 0.30)); else if (this.arriva > 0) { corri = Math.max(cicli, Math.min(4, resta / Math.max(this.arriva, dt))); this.arriva -= dt; const g = this.fase + dt * corri; if (this.arriva <= 0 || (this.fase < 0.5 && g >= 0.5) || g >= 1) { this.arriva = this.poi; this.poi = 0; } }
    const meta2 = this.fase < 0.5 ? 0.5 : 1; if (this.primo && this.fase + dt * corri >= meta2) { this.primo = false; this.avvio = 0; } if (v < 0.05) this.primo = false; { const m = (this.corso ? 75 : 75) * dt; this.corri = this.primo ? corri : corri < this.corri ? Math.max(corri, Math.min(this.corri, 4.5) - 45 * dt) : Math.min(corri, Math.max(this.corri, cicli) + m); corri = this.corri; } /* le gambe accelerano, non scattano al passo veloce in un fotogramma */ this.fase = (this.fase + dt * corri) % 1;
    if (muove > 0.5 && (!this.corso || this.corso.soloSopra)) for (const [u, n] of this.corredo.mosse[corre > 0.5 ? 'corre' : 'cammina'].eventi) if ((prima < u && this.fase >= u) || (this.fase < prima && (u > prima || u <= this.fase))) this.evento?.(n);
    if (this.taglio > 0) { /* la posa nuova com'era un fotogramma fa: così l'inerzia sa quanto va già svelta. Letta all'istante di adesso sembrava ferma, e finendo un colpo in corsa le braccia prendevano di scatto il passo della corsa */ const ora = this.fase, n = this.corso, tn = n?.t ?? 0; this.fase = prima; this.t -= dt; if (n) n.t = Math.max(0, tn - dt); this.lasciaArco(); this.posa(); this.inerzia.taglia(this.ritmi ?? [this.taglio, this.taglio, this.taglio, this.taglio], !(this.gambeCorse && this.corrono)); this.taglio = 0; this.ritmi = null; this.fase = ora; this.t += dt; if (n) n.t = tn; }
    this.posa(); this.inerzia.applica(dt); this.gambeCorse = this.corrono; this.varia(muove); if (this.livello <= 1 && dt > 0) { this.vita.pesante = !!this.corredo.elsa; this.vita.falde = this.molle.sulleCosce ? FALDE[this.modello.id] ?? 0 : 0; const o = this.vita.respira(dt, !this.corso || this.corso.soloSopra ? 1 : ferma ? THREE.MathUtils.smoothstep(this.corso.t, 0.28, 0.7) : 0, w.guardia, v, sposta); if (o.x || o.y || o.z) { const b = this.ossa.get('pelvis')!; b.parent!.updateWorldMatrix(true, false); b.parent!.getWorldQuaternion(qa).invert(); b.position.add(o.applyQuaternion(qa.multiply(qb.setFromAxisAngle(v0.set(0, 1, 0), this.radice.rotation.y)))); } { const m = this.massa, a = this.radice.rotation.y, x = m.pronta ? m.qx + m.vx : 0, z = m.pronta ? m.qz + m.vz : 0; this.vita.dondola(dt, x * Math.sin(a) + z * Math.cos(a), x * Math.cos(a) - z * Math.sin(a), this.corso && !ferma && !this.corso.soloSopra ? 0.4 : 1); } }
    // si inclina in curva; in partenza si butta avanti, in frenata si siede indietro
    const dir = this.radice.rotation.y; let dd = dir - this.dirPrima; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); this.dirPrima = dir; this.curva += ((dt > 0 ? dd / dt : 0) - this.curva) * k(12); const libero = !this.corso || this.corso.soloSopra; const vuole = dt > 0 && libero ? THREE.MathUtils.clamp((-dd / dt) * v * 0.032, -0.32, 0.32) : 0; this.piega += (vuole - this.piega) * k(9);
    // la svolta secca dura un decimo ma il peso ci mette di più: il corpo resta buttato verso l'interno finché la nuova direzione non è presa. Nel mezzo giro no: lì si frena
    if (dt > 0) { this.voltato = (this.voltato + dd) * Math.exp(-3.6 * dt); const g = Math.abs(this.voltato), t = libero ? -Math.sign(this.voltato) * 0.32 * Math.min(1, g / 0.9) * (1 - THREE.MathUtils.smoothstep(g, 1.75, 2.5)) * THREE.MathUtils.smoothstep(v, 1.2, 5) : 0; this.virata += (t - this.virata) * k(17); } { /* svolta e curva dalla stessa parte: vale la più forte. Da parti opposte si sommano: scegliendone una, chi correva a zig zag si coricava dall'altro lato di dieci gradi in un fotogramma */ const meta = this.virata * this.piega < 0 ? this.virata + this.piega : Math.abs(this.virata) > Math.abs(this.piega) ? this.virata : this.piega, l = 30, e = Math.exp(-l * dt), d = this.banco - meta, w = (this.bancoV + d * l) * dt; if (dt > 0) { this.banco = meta + (d + w) * e; this.bancoV = (this.bancoV - w * l) * e; } }
    this.accM += ((dt > 0 && libero ? THREE.MathUtils.clamp((this.vel - this.velPrima) / dt / 50, -1, 1) : 0) - this.accM) * k(45); const acc = this.accM, tira = THREE.MathUtils.smoothstep(Math.abs(acc), 0.05, 0.25); this.velPrima = this.vel; // molla: in frenata si siede indietro, poi il peso passa avanti e torna
    this.slancio = libero && chiede && !ferma ? Math.max(0, this.slancio - dt / 0.6) : 0; const resta2 = 0.16 * this.slancio * (2 - this.slancio), meta = acc > 0 || (resta2 > 0 && acc > -0.1) ? Math.max(0.20 * acc, resta2) : 0.17 * acc, r = 11 + 13 * tira, h = Math.min(dt, 1 / 30); { /* a passi corti: a 30 fotogrammi al secondo la molla rimbalzava, e a ogni partenza il busto andava avanti e indietro di quindici gradi */ const n = Math.max(1, Math.ceil(h * 60 - 0.01)), q = h / n; for (let i = 0; i < n; i++) { this.spintaV += (r * r * (meta - this.spinta) - (1 + 0.9 * tira) * r * this.spintaV) * q; this.spinta += this.spintaV * q; } } 
    // giri: testa, spalle, bacino. La testa guarda subito dove si vuole andare, il busto la segue, il bacino arriva per ultimo
    const giraResto = dt > 0 && libero && this.livello <= 1 ? dd - THREE.MathUtils.clamp(dd, -7 * dt, 7 * dt) : 0; this.giroResto = THREE.MathUtils.clamp(this.giroResto - giraResto, -0.6, 0.6); { const l = 13, e = Math.exp(-l * h), q = (this.giroV + this.giroResto * l) * h; this.giroV = (this.giroV - q * l) * e; this.giroResto = (this.giroResto + q) * e; }
    // vicino ai 180 gradi vale il verso in cui il corpo sta già girando
    let manca = 0; if (this.intento && chiede && libero) { const a = this.intento.dir - this.radice.rotation.y - this.giroResto; manca = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(this.curva) > 0.8 ? Math.abs(manca) > 1.8 && this.curva * manca < 0 : Math.abs(manca) > 2.6 && this.testaGiro * manca < 0) manca -= Math.sign(manca) * 2 * Math.PI; } this.manca = manca; { /* testa e busto hanno un peso: se la strada cambia da un lato all'altro partono piano, prima la mano saltava di venti centimetri */ const segui = (x: number, v: number, m: number, l: number): [number, number] => { const e = Math.exp(-l * dt), d = x - m, w = (v + d * l) * dt; return [m + (d + w) * e, (v - w * l) * e]; }; [this.testaGiro, this.testaV] = segui(this.testaGiro, this.testaV, THREE.MathUtils.clamp(manca * 0.6, -0.85, 0.85), 34); [this.bustoGiro, this.bustoV] = segui(this.bustoGiro, this.bustoV, THREE.MathUtils.clamp(manca * 0.4, -0.5, 0.5), 23); }
    /* quando comincia un colpo il busto torna dritto in un decimo, non in un fotogramma */ if ((Math.abs(this.testaGiro) > 0.004 || Math.abs(this.bustoGiro) > 0.004)) for (const [n, a] of [['spine_02', this.bustoGiro], ['neck_01', this.testaGiro * 0.4], ['head', this.testaGiro * 0.6]] as const) this.ossa.get(n)?.quaternion.multiply(qa.setFromAxisAngle(v0.set(0, 1, 0), a));
    { const m = this.massa, a = this.radice.rotation.y, x = Math.cos(a), z = Math.sin(a); const X = m.x + this.verso.x, Z = m.z + this.verso.z; this.corpo.position.set(this.base.x + X * x - Z * z, this.base.y, this.base.z + X * z + Z * x); }
    this.corpo.rotation.set(this.spinta, this.giroResto + this.verso.g, this.banco - this.traverso);
  }

  // ------------------------------------------------------------ MESTIERI, GESTI, CAVALLO (lavori.ts)
  private lavori: Lavori | null = null; private kit: Kit | null = null; private stadio = 1; private mestiere: { fa: Mestiere | null; fase?: Fase; preso?: boolean } | null = null;
  /** scarto del corpo verso chi si abbraccia o la cosa su cui si lavora: metri nel mondo e radianti. dove: il punto; avanti, lato: dove deve finire davanti al corpo; meta: 1 = ci si incontra a mezza strada */
  private verso = { x: 0, z: 0, g: 0, mosso: false, dove: null as Punto | null, avanti: 0, lato: 0, meta: false, /** il piccone: ha trovato il minerale (fra quanto riprova), e di quanto alza o abbassa il colpo */ vena: 0, su: 0 };
  /** quello che succede lavorando (il piccone che batte, l'esca che cade in acqua, gli zoccoli) con il punto nel mondo: per suoni e sbuffi */
  fatto?: (f: FattoLavoro, x: number, y: number, z: number, forza: number) => void;
  private conKit(fai: () => void) {
    this.lavori ??= new Lavori(this.radice, this.ossa.get('presa_r')!, (f, x, y, z, k) => this.fatto?.(f, x, y, z, k)); if (this.kit) { fai(); return; }
    caricaLavori().then((k) => { this.kit ??= k; this.unisciLavori(); fai(); }).catch((e) => console.error('lavori', e));
  }
  private unisciLavori() { if (!this.kit) return; this.corredo = conLavori(this.corredo, this.kit); if (!this.voci.has('seduto')) this.affida(this.kit.clip); }
  /** Scarica in anticipo mosse e attrezzi: da chiamare quando ci si avvicina all'acqua o a una vena, così il primo gesto parte subito. */
  preparaLavori() { this.conKit(() => this.lavori!.prepara()); }
  private lavoro(nome: string, ritmi: Ritmi = [15, 12, 11, 11]) {
    const d = this.corredo.mosse[nome]; if (!d) return; this.chiudiScia(); this.attesa = null; this.spinge = 0; const ciclo = ciclico(nome); this.corso = { nome, t: 0, durata: d.durata, scala: 1, fine: ciclo ? Infinity : d.durata + (seguente(nome) ? 0 : d.coda ?? 0), soloSopra: false, k: 0, libera: 0, lavoro: true, ciclo }; this.taglio = 15; this.ritmi = ritmi;
  }
  /**
   * Pescare, scavare, raccogliere. Si chiama con quello che dice la simulazione, anche più volte: la mossa giusta la sceglie lui (lancio, attesa, strappo, lotta, presa).
   * dove: il punto dell'acqua o della cosa da raccogliere, nel mondo. preso: alla fine, se qualcosa è venuto su.
   */
  lavora(fa: Mestiere | null, dati: { fase?: Fase; dove?: Punto; preso?: boolean } = {}) {
    if (!fa && !this.mestiere) return; this.mestiere = fa ? { fa, ...dati } : null; const voluto = this.mestiere;
    this.conKit(() => { if (this.mestiere !== voluto || this.lavori!.inSella) return; const L = this.lavori!; L.prepara(); L.fase = dati.fase ?? 'attesa'; if (fa) { const q = dati.dove && POSTO[fa]; Object.assign(this.verso, { dove: q ? { ...dati.dove } : null, avanti: q ? q[0] : 0, lato: q ? q[1] : 0, meta: false, vena: 0, su: 0 }); L.segno = null; } if (fa === 'pesca' && (dati.dove || !this.corso?.nome.startsWith('pesca_'))) L.bersaglio(dati.dove);
      if (/^(morte|caduta)/.test(this.corso?.nome ?? '')) return; const ora = this.corso?.lavoro ? this.corso.nome : '', n = prossima(ora, fa, dati.fase, dati.preso); if (n) this.lavoro(n, n === 'pesca_strappo' ? [24, 22, 20, 20] : undefined); else if (n === '' && ora) { this.smetti(9, [10, 8, 8, 8]); this.pesi.fermo = 1; this.pesi.guardia = 0; } });
  }
  /** Un gesto fra giocatori. con: dove sta l'altro (l'abbraccio si avvicina quanto serve, solo a vedersi). 'seduto' (a terra) e 'ceppo' (su un sedile alto 42 cm messo 24 cm dietro il punto dove sta il corpo, con l'arma piantata accanto) restano finché non si chiama alzati() o ci si muove. */
  gesto(id: string, con?: { x: number; z: number }) {
    const g = mossaDi(id as Gesto); if (!g) return; this.conKit(() => { if (this.lavori!.inSella || /^(morte|caduta)/.test(this.corso?.nome ?? '') || ((id === 'seduto' || id === 'ceppo') && this.seduto)) return; const p = this.radice.position; let n = g;
      if (con && id === 'ballo' && Math.hypot(con.x - p.x, con.z - p.z) < 3.4) n = (Math.abs(p.x - con.x) > 0.01 ? p.x > con.x : p.z > con.z) ? 'ballo_due' : 'ballo_due_s';      // uno guida e l'altro ha le stesse pose allo specchio: chi è chi lo dice il posto, uguale per tutti
      Object.assign(this.verso, { dove: con ? { x: con.x, y: p.y, z: con.z } : null, avanti: id === 'abbraccio' ? ABBRACCIO : id === 'sfida' ? SFIDA : id === 'rialza' ? ACCANTO : BALLO, lato: 0, meta: id !== 'rialza' }); this.lavoro(n); });
  }
  /** Stare fermi a fare una cosa: tornare al Borgo, rialzare un compagno, chiamare il gruppo (packages/sim/src/giocatore/canto.ts). acceso falso: finito o interrotto. con: chi si rialza */
  canta(id: string, acceso: boolean, con?: { x: number; z: number }) { const g = CANTI[id]; if (!g) return; if (acceso) { this.canto = g; this.gesto(g, con); } else if (this.canto === g) { this.canto = null; if (this.corso?.nome === g || this.corso?.nome === g + '_giu') this.lavoro(g + '_su'); } }
  private canto: string | null = null;
  get seduto() { return !!this.corso && /^(seduto|ceppo|ceppo_m)(_giu)?$/.test(this.corso.nome); }
  alzati() { if (this.seduto) this.lavoro(this.corso!.nome.startsWith('ceppo') ? 'ceppo_su' : 'seduto_su'); }
  /** Quello che dice la scheda: 0 a piedi, 1-3 lo stadio del cavallo. Chi entra in vista già in sella appare in sella; chi sale lo fa con la mossa 'sale'. */
  cavalca(stadio: number) { if (stadio) this.stadio = stadio; if (performance.now() < this.deciso) return; if (stadio) { if (!this.lavori?.inSella) this.sali(stadio, false); else this.lavori.chiama(stadio, () => {}); } else if (this.lavori && !(this.corso?.nome === 'sella_scende')) this.scendi(false); }
  /** ha l'arco in mano: tirando non si avanza */ get conArco() { return !!this.tiro && !this.disarmato; }
  /** c'è una mossa disegnata apposta con questo nome, con l'arma che ha in mano? Così un'abilità dell'arco usa la sua e non un colpo generico */
  sa(nome: string) { return !this.disarmato && !!this.corredo.mosse[nome] && !this.lavori?.inSella; }
  /** in sella: angolo del bersaglio rispetto al muso del cavallo, radianti (+ sinistra). Si imposta prima di mossa() */ lato = 0;
  get aCavallo() { return !!this.lavori?.inSella; }
  /** quanto la testa sta più in alto che a piedi, metri: la visuale sale insieme */
  get rialzo() { return this.lavori?.inSella ? 0.72 * this.lavori.su : 0; }
  private bacinoNelMondo = new THREE.Vector3(); private girata = 0; private dirSella = 0;
  /** il corpo cambia appoggio (terra o sella): si sposta tutto, ma il bacino riparte da dov'era */
  private trasloca(fai: () => void) { const b = this.ossa.get('pelvis')!; this.radice.updateMatrixWorld(true); this.bacinoNelMondo.setFromMatrixPosition(b.matrixWorld); fai(); this.radice.updateMatrixWorld(true); this.inerzia.riparti(b.parent!.worldToLocal(this.bacinoNelMondo)); }
  private montaDa = 0; /** appena salito o sceso la scheda può essere ancora quella di prima: per un secondo e mezzo vale la mossa */ private deciso = 0;
  private sali(stadio: number, mossa: boolean) {
    this.montaDa = performance.now(); this.conKit(() => this.lavori!.chiama(stadio, () => { const L = this.lavori!; if (L.su > 0) return; this.mestiere = null; this.dirSella = this.radice.rotation.y; const tardi = (performance.now() - this.montaDa) / 1000; legaOssa(this.radice);
      this.trasloca(() => { L.scarto = mossa ? -DI_LATO : 0; L.su = mossa ? 0.0001 : 1; L.cavalca(0, 0, 0, this.corpo, this.suolo, 0); }); this.massa.pronta = false; for (const p of this.piedi) { p.fermo = false; p.scarto.set(0, 0, 0); p.alto = 0; p.passo = 0; } this.lavoro(mossa ? 'sella_sale' : 'sella_fermo'); this.taglio = 18; if (mossa) { this.corso!.t = Math.min(0.2, tardi); L.cavallo!.mossa('sale'); L.sbuffo('cavallo_arriva'); } else this.corso = null; }));
  }
  private scendi(mossa: boolean) { const L = this.lavori; if (!L) return; if (!L.inSella) { L.via(); return; } if (mossa) { this.lavoro('sella_scende'); this.taglio = 20; L.cavallo!.mossa('scende'); } else this.aTerra(); }
  private aTerra() {      // dal cavallo si scende di lato: quel poco che resta fra il corpo e il suo posto rientra al primo passo
    const L = this.lavori!, x = this.corso?.nome === 'sella_scende' ? L.scarto + DI_LATO : 0; L.sbuffo('cavallo_parte'); this.trasloca(() => { L.via(true, true); L.su = 0; const a = this.radice.rotation.y, m = this.massa, k = Math.min(x, SCARTO); m.x = Math.cos(a) * k; m.z = -Math.sin(a) * k; this.corpo.rotation.set(0, 0, 0); this.corpo.position.copy(this.base); this.corpo.position.x += k; });
    { const m = this.massa, p = this.radice.position; m.px = p.x; m.pz = p.z; m.vx = m.vz = m.qx = m.qz = 0; m.pronta = true; } this.velMorbida = this.muove = this.corsa = this.corsaSu = 0; this.pesi.fermo = 1; this.pesi.guardia = this.pesi.cammina = this.pesi.corre = 0; this.corso = null; this.taglio = 11;
  }
  /** La posa a cavallo: gambe e bacino seguono l'andatura, i colpi si sporgono dalla sella, e tutto il corpo sta sul seggio. */
  private componiInSella(dt: number, distanza: number) {
    const L = this.lavori!, stacca = () => { if (this.taglio <= 0) return; this.posa(); this.inerzia.taglia(this.ritmi ?? [this.taglio, this.taglio, this.taglio, this.taglio]); this.taglio = 0; this.ritmi = null; }; stacca(); this.t += dt; this.guardia = Math.max(0, this.guardia - dt); const c = this.corso;
    const dir = this.radice.rotation.y, d = Math.atan2(Math.sin(dir - this.dirSella), Math.cos(dir - this.dirSella)); this.dirSella = dir; if (dt > 0) this.girata += (d / dt - this.girata) * (1 - Math.exp(-10 * dt));
    if (c) {
      const a = c.t / c.durata; c.t += dt; const b = c.t / c.durata; for (const [u, n] of this.corredo.mosse[c.nome].eventi) if (u > a && u <= b) { if (n === 'scia_inizio') this.scia = true; else if (n === 'scia_fine') this.scia = false; this.evento?.(n); }
      if (c.nome === 'sella_sale') L.su = Math.max(0.0001, THREE.MathUtils.smoothstep(b, 0.35, 0.95)); else if (c.nome === 'sella_scende') { L.su = Math.max(0.0001, 1 - THREE.MathUtils.smoothstep(b, 0.25, 0.85)); L.scarto += (-0.3 - L.scarto) * (1 - Math.exp(-7 * dt)); }
      if (c.t >= c.fine) { if (c.nome === 'sella_scende') { this.aTerra(); this.componi(0); return; } this.smetti(9, [9, 8, 8, 9]); }
    } else L.su = 1;
    this.velMorbida = 0; this.massa.pronta = false; stacca(); L.cavalca(dt, this.vel, this.girata, this.corpo, this.suolo, distanza, !!c && !/^sella_(sale|scende)/.test(c.nome)); this.posa(); this.inerzia.applica(dt);
  }
  /** il busto prende metà dei movimenti del cavallo, i piedi tutti: restano nelle staffe */
  private staffe() {
    const L = this.lavori!, k = THREE.MathUtils.smoothstep(L.su, 0.8, 1), sella = L.cavallo!.sella; if (k <= 0) return; sella.updateWorldMatrix(true, false);
    for (const p of this.piedi) { const ora = new THREE.Vector3().setFromMatrixPosition(p.piede.matrixWorld), meta = this.corpo.worldToLocal(ora.clone()); meta.y -= SEGGIO; meta.z -= 0.06; meta.applyMatrix4(sella.matrixWorld);
      if (L.cavallo!.staffa(p === this.piedi[0] ? 'l' : 'r', v5)) { const suola = v0.setFromMatrixPosition(p.pianta.matrixWorld); meta.copy(v5).add(ora).sub(suola); meta.y += SUOLA; } /* la pianta sta sulla pedana, il ferro attorno alla punta */ gamba(p, ora.lerp(meta, k)); }
    // la sinistra non lascia mai le redini: il pugno sta dove finiscono, al pomo della sella
    const r = (this.redini ??= { coscia: this.ossa.get('upperarm_l')!, stinco: this.ossa.get('lowerarm_l')!, piede: this.ossa.get('hand_l')! } as Piede), mano = new THREE.Vector3().setFromMatrixPosition(r.piede.matrixWorld), presa = new THREE.Vector3().setFromMatrixPosition((this.ossa.get('presa_l') ?? r.piede).matrixWorld), pomo = REDINI.clone().applyMatrix4(sella.matrixWorld); gamba(r, mano.add(pomo.sub(presa).multiplyScalar(k)));
  }
  private redini: Piede | null = null;
  /** attrezzo in mano, arma via; abbracciandosi ci si avvicina */
  private ferroVia = 0;
  private accanto: { g: THREE.Group; di: THREE.Object3D } | null = null;
  /** porta la gonna lunga: siede con le ginocchia vicine e le mani in grembo, e i teli davanti si stendono sulle cosce */
  /** la gonna lunga: 0 in piedi, 1 distesa sulle ginocchia */ private inGrembo = 0;
  /** quanto la veste lunga sta fuori dalle gambe (veste.ts): piena da vicino e in piedi, niente da lontano e da seduti */ private largaVeste = { v: 1 };
  private allargaVeste() { if (this.composta) for (const m of [...this.livelli.flat(), ...this.ombra]) if (cuciVeste(m)) { seguiGambe(m, this.largaVeste, this.corpo); this.molle.alza = 0.3; } }
  private get composta() { return this.modello.id.startsWith('sciamana'); }
  /** 0 = l'arma è in mano, 1 = è posata accanto al ceppo; in mezzo passa dall'una all'altra parte */ private aTerraArma = 0; private manoVa = 0;
  /** chi siede sul ceppo posa l'arma al suo fianco e la riprende con la mano: la mano va all'impugnatura, il ferro la segue */
  private posata(n: string, u: number, dt: number) {
    const ceppo = n.startsWith('ceppo'), giu = ceppo && !(n === 'ceppo_giu' && u < 0.34) && !(n === 'ceppo_su' && u > 0.30), si = this.ferroVero && !this.disarmato && this.livello < 2;
    this.aTerraArma = !si ? 0 : THREE.MathUtils.clamp(this.aTerraArma + (giu ? 1 : -1) * dt / (ceppo ? 0.40 : 0.22), 0, 1);
    if (!si || !this.aTerraArma) { this.manoVa = 0; if (this.accanto) { this.accanto.g.removeFromParent(); this.accanto = null; } return; }
    const ferri = [this.ferroVero!, this.ferroS ?? this.ferroVero!], tira = !!this.corredo.tira; if (this.accanto?.di !== this.ferroVero) { this.accanto?.g.removeFromParent(); const g = armaAccanto(this.corredo.arma, tira ? 'arco' : /ventaglio|campana/.test(this.corredo.nome) ? 'piatta' : 'lama', !!this.corredo.coppia); this.radice.add(g); this.accanto = { g, di: this.ferroVero! }; }
    const { g } = this.accanto; (g.userData.posati as Posato[]).forEach((p, i) => { /* posata brilla del suo grado come in mano */ const suoi = new Map<string, THREE.Mesh>(); ferri[i]!.traverse((o) => { if ((o as THREE.Mesh).isMesh) suoi.set(o.name, o as THREE.Mesh); }); p.o.traverse((o) => { const m = suoi.get(o.name); if (m && (o as THREE.Mesh).isMesh) (o as THREE.Mesh).material = m.material; }); }); if (this.suolo) { const p = v0.copy(g.position).setY(0).applyAxisAngle(v1.set(0, 1, 0), this.radice.rotation.y).add(this.radice.position); g.position.y = this.suolo(p.x, p.z) - this.radice.position.y; }
    const S = THREE.MathUtils.smoothstep, a = S(this.aTerraArma, 0, 1), fermo = this.aTerraArma >= 1; this.manoVa = n === 'ceppo_su' && fermo ? S(u, 0.02, 0.28) : !fermo ? (giu ? S(this.aTerraArma, 0.35, 1) : Math.min(this.manoVa || 1, a)) : Math.max(0, this.manoVa - dt / 0.35);
    if (fermo && !this.manoVa) { for (const p of g.userData.posati as Posato[]) { p.o.position.copy(p.p); p.o.quaternion.copy(p.q); if (p.zolla) p.zolla.scale.setScalar(1); } return; }
    g.updateWorldMatrix(true, true); (g.userData.posati as Posato[]).forEach((p, i) => {
      const f = ferri[i]!, lato = (i === 1) !== tira ? 'l' : 'r'; if (p.zolla) p.zolla.scale.setScalar(Math.max(0.01, S(a, 0.6, 1))); const terra = new THREE.Matrix4().compose(p.p, p.q, UNO).premultiply(p.o.parent!.matrixWorld);
      { const v = this.manoVa, dove = new THREE.Vector3(-f.position.x, -f.position.y, -f.position.z).applyQuaternion(qc.copy(f.quaternion).invert()).applyMatrix4(terra), spalla = new THREE.Vector3().setFromMatrixPosition(this.ossa.get('upperarm_' + lato)!.matrixWorld), lontano = dove.distanceTo(spalla); if (v > 0) this.portaMano(lato, dove, v * (1 - 0.6 * S(lontano, 0.62, 1.1)), 1.2); }
      const mano = new THREE.Matrix4().compose(f.position, f.quaternion, UNO).premultiply(f.parent!.matrixWorld), p0 = new THREE.Vector3(), q0 = new THREE.Quaternion(), p1 = new THREE.Vector3(), q1 = new THREE.Quaternion(), s = new THREE.Vector3(); mano.decompose(p0, q0, s); terra.decompose(p1, q1, s); p0.lerp(p1, a); q0.slerp(q1, a);
      new THREE.Matrix4().compose(p0, q0, s).premultiply(terra.copy(p.o.parent!.matrixWorld).invert()).decompose(p.o.position, p.o.quaternion, s); p.o.updateMatrixWorld(true); });
  }
  private maniDelLavoro(dt: number) {
    const L = this.lavori!, c = this.corso, n = c?.lavoro && !L.inSella ? c.nome : '', u = c ? c.t / c.durata : 0, ceppo = n.startsWith('ceppo'), posa = ceppo && !(n === 'ceppo_giu' && u < 0.3) && !(n === 'ceppo_su' && u > 0.4), via = (!!n && !(c!.ciclo === undefined) && (!ceppo || (posa && this.livello > 1))) || L.inMano; this.ferroVia += ((via ? 1 : 0) - this.ferroVia) * (1 - Math.exp(-(via ? 26 : 14) * dt)); this.posata(n, u, dt); const k = this.accanto ? 0 : via ? (this.ferroVia > 0.9 ? 0 : 1 - this.ferroVia) : this.ferroVia < 0.02 ? 1 : 1 - this.ferroVia; if (this.accanto) this.ferroVia = 0;
    if (this.ferroVero) { this.ferroVero.visible = k > 0.02; this.ferroVero.scale.setScalar(Math.max(k, 0.02)); } if (this.ferroS) { const s = L.inSella ? 0 : k; this.ferroS.visible = s > 0.02; this.ferroS.scale.setScalar(Math.max(s, 0.02)); }
    if (this.corredo.coppia) for (const [p, si] of [['pugnale_r', k < 0.5], ['pugnale_l', k < 0.5 || L.inSella]] as const) this.mostraPezzo(p, si);
    if (this.composta) { const seduta = ceppo && !(n === 'ceppo_giu' && u < 0.18) && !(n === 'ceppo_su' && u > 0.12) ? 1 : 0; if (seduta || this.inGrembo) { /* anche da fermi: chi cambia veste da seduto resta composto */ this.inGrembo = THREE.MathUtils.clamp(this.inGrembo + Math.sign(seduta - this.inGrembo) * dt * 3.2, 0, 1); siediGonna([...this.livelli.flat(), ...this.ombra], this.inGrembo); } } this.molle.siede(posa && this.composta, dt);
    this.accosta(n, u, dt); L.attrezzo(n, u, dt, -FUORI);
  }

  /** Il corpo va incontro a chi abbraccia o balla, o si mette davanti alla pianta e alla vena alla distanza per cui la mossa è disegnata. Solo a vedersi: il posto vero non cambia. */
  private accosta(n: string, u: number, dt: number) {
    const v = this.verso, S = THREE.MathUtils.smoothstep, d = v.dove, due = n.startsWith('ballo_due'); let a = -1;
    if (d) { if (n === 'abbraccio') a = S(u, 0.02, 0.24) * (1 - S(u, 0.80, 1)); else if (n === 'sfida') a = S(u, 0.02, 0.5) * (1 - S(u, 0.86, 1)); else if (due) a = S(u, 0.01, 0.13) * (1 - S(u, 0.95, 1)); else if (n === 'coglie_giu' || n === 'rialza_giu') a = S(u, 0, 0.75); else if (n === 'rialza') a = 1; else if (n === 'rialza_su') a = 1 - S(u, 0.2, 0.95); else if (n === 'coglie') a = 1; else if (n === 'coglie_su') a = 1 - S(u, 0.2, 0.95); }
    if (d && n === 'scava' && v.vena >= 0 && (v.vena -= dt) <= 0) {      // il minerale scoperto più a portata della punta: il corpo si sposta e il colpo cambia quota perché il ferro batta lì
      const p = this.radice.position, l = Math.hypot(d.x - p.x, d.z - p.z) || 1, q = this.radice.parent && cercaMinerale(this.radice.parent, d, (d.x - p.x) / l, (d.z - p.z) / l, p.y + BATTE[1]); v.vena = 0.4; if (q) { v.vena = -1; v.avanti = BATTE[0] - q.avanti; v.lato = BATTE[2] - q.lato; v.su = THREE.MathUtils.clamp(q.y - p.y - BATTE[1], -0.24, 0.24); this.lavori!.segno = q.punto; } }
    let x = 0, z = 0, g = 0; if (d && (a >= 0 || n === 'scava')) { const p = this.radice.position, dx = d.x - p.x, dz = d.z - p.z, l = Math.hypot(dx, dz);
      if (l > 0.05) { const b = Math.atan2(dx, dz), s = dx / l, c = dz / l, k = v.meta ? THREE.MathUtils.clamp((l - v.avanti) / 2, -0.35, n === 'sfida' ? 0 : 1.2) : THREE.MathUtils.clamp(l - v.avanti, -0.9, n.startsWith('rialza') ? 1.6 : 0.9); x = s * k - c * v.lato; z = c * k + s * v.lato; g = THREE.MathUtils.clamp(Math.atan2(Math.sin(b - this.radice.rotation.y), Math.cos(b - this.radice.rotation.y)), -(n.startsWith('rialza') ? 3.2 : 0.9), n.startsWith('rialza') ? 3.2 : 0.9); } }
    const px = v.x, pz = v.z, pg = v.g; if (a >= 0) { v.x = x * a; v.z = z * a; v.g = g * a; } else { const e = 1 - Math.exp(-8 * dt); v.x += (x - v.x) * e; v.z += (z - v.z) * e; v.g += (g - v.g) * e; } if (!n && Math.abs(v.x) + Math.abs(v.z) < 0.002) v.dove = null;
    v.mosso = dt > 0 && Math.hypot(v.x - px, v.z - pz) + 0.4 * Math.abs(v.g - pg) > 0.12 * dt;
  }
  private braccia: Record<'l' | 'r', Piede> | null = null;
  /** porta il pugno verso un punto del mondo: k quanto, 0..1 */
  private portaMano(k: 'l' | 'r', dove: THREE.Vector3, quanto: number, lontano = 0.45) {
    const b = (this.braccia ??= Object.fromEntries((['l', 'r'] as const).map((q) => [q, { coscia: this.ossa.get('upperarm_' + q)!, stinco: this.ossa.get('lowerarm_' + q)!, piede: this.ossa.get('hand_' + q)! } as Piede])) as Record<'l' | 'r', Piede>)[k], mano = new THREE.Vector3().setFromMatrixPosition(b.piede.matrixWorld), pugno = new THREE.Vector3().setFromMatrixPosition((this.ossa.get('presa_' + k) ?? b.piede).matrixWorld), via = dove.clone().sub(pugno); if (via.length() > lontano) return; gamba(b, mano.add(via.multiplyScalar(quanto)));
  }
  /** raccogliendo la destra si chiude sullo stelo; ballando in due le mani stanno unite, esattamente a metà strada */
  private maniUnite() {
    const c = this.corso, d = this.verso.dove; if (!c?.lavoro || !d) return; const u = c.t / c.durata, S = THREE.MathUtils.smoothstep;
    if (c.nome === 'coglie') { const w = S(u, 0.05, 0.11) * (1 - S(u, 0.232, 0.262)); if (w > 0) this.portaMano('r', this.lavori!.stelo(d) ?? new THREE.Vector3(d.x, d.y + 0.17, d.z), w); return; }
    if (c.nome === 'scava') { const w = this.verso.su * S(u, 0.42, 0.56) * (1 - S(u, 0.84, 1)); if (Math.abs(w) > 0.001) for (const k of ['r', 'l'] as const) { const o = new THREE.Vector3().setFromMatrixPosition((this.ossa.get('presa_' + k) ?? this.ossa.get('hand_' + k)!).matrixWorld); o.y += w; this.portaMano(k, o, 1); } return; }      // la punta scende o sale quanto serve per battere sul minerale
    if (!c.nome.startsWith('ballo_due')) return; const w = S(u, 0.10, 0.155) * (1 - S(u, 0.95, 0.985)); if (w <= 0) return; const libera = 1 - S(u, 0.695, 0.735) * (1 - S(u, 0.87, 0.905)), sola = c.nome === 'ballo_due' ? 'r' : 'l', p = this.radice.position, n = new THREE.Vector3(d.x - p.x, 0, d.z - p.z), l = n.length(); if (l < 0.05) return; n.divideScalar(l);
    const mx = (d.x + p.x) / 2, mz = (d.z + p.z) / 2, su = this.suolo ? (this.suolo(d.x, d.z) - this.suolo(p.x, p.z)) / 2 : 0;
    for (const k of ['l', 'r'] as const) { const q = w * (k === sola ? libera : 1); if (q <= 0) continue; const o = new THREE.Vector3().setFromMatrixPosition((this.ossa.get('presa_' + k) ?? this.ossa.get('hand_' + k)!).matrixWorld), via = (mx - o.x) * n.x + (mz - o.z) * n.z - 0.012; o.addScaledVector(n, via); o.y += su; this.portaMano(k, o, q); }
  }

  /** Vivo anche nella ripetizione: respiro e piccole differenze fra un passo e l'altro, con onde lente che non tornano mai insieme. I piedi non ne risentono: si muovono solo busto e testa. */
  private varia(muove: number) {
    if (this.livello > 0 || (this.corso && !this.corso.soloSopra)) return; const t = this.t, f = this.velMorbida > 3 ? 11 : 4.2, g = Math.PI / 180, s = Math.sin; const gira = (n: string, x: number, y: number, z: number) => { const o = this.ossa.get(n); if (o) o.quaternion.multiply(qa.setFromEuler(eul.set(x * g, y * g, z * g))); };
    const x = muove * (0.9 * s(t * 1.31) + 0.6 * s(t * 2.17 + 1)) + 0.8 * s(t * f * 0.5), y = muove * (1.3 * s(t * 0.83 + 2) + 0.9 * s(t * 1.93)), z = muove * (0.8 * s(t * 1.07 + 4) + 0.5 * s(t * 2.41));
    gira('spine_02', x, y, z); gira('neck_01', -0.6 * x, -0.7 * y, -0.6 * z); gira('head', 0.5 * muove * s(t * 0.71 + 3), 1.6 * muove * s(t * 0.47 + 1), 0); gira('upperarm_l', 1.4 * muove * s(t * 1.57), 0, 1.4 * muove * s(t * 1.13 + 2)); gira('upperarm_r', 0.8 * muove * s(t * 1.41 + 1), 0, 0.8 * muove * s(t * 0.97));
  }

  /** Piedi a terra: quando il disegno dice che un piede è fermo, resta fermo nel mondo anche se il personaggio fa più o meno strada, gira sul posto o sta su un pendio. */
  /** mezzo giro in corsa: 0..1, e la sua velocità */ private fondo = 0; private fondoV = 0;
  private quota = 0; private giuOra = 0; private giuV = 0; /** arresto in discesa: quanto il corpo è seduto indietro */ private siede = 0; /** e quanto sono aperte le braccia: un attimo per reggersi, poi tornano giù */ private apre = 0;
  /** in aria il corpo non è una statua: salendo si distende, cadendo le gambe cercano terra e le braccia si aprono; atterrando le ginocchia cedono e il busto va avanti, tanto quanto la caduta */
  private aria = { k: 0, y: 0, vy: 0, t: 0, tonfo: 0 };
  private inAria(dt: number) {
    const s = this.aria, p = this.radice.position, alto = this.suolo ? p.y - this.suolo(p.x, p.z) : 0, vola = alto > 0.1 && alto < 9 && !/^(morte|caduta)/.test(this.corso?.nome ?? ''), vy = THREE.MathUtils.clamp((p.y - s.y) / dt, -12, 12); s.y = p.y;
    if (vola) { s.vy = s.t > 0 ? s.vy + (vy - s.vy) * (1 - Math.exp(-25 * dt)) : vy; s.t += dt; } else { if (s.t > 0.15 && s.vy < -1) { this.calaV = Math.max(this.calaV, Math.min(3.2, -s.vy * 0.46) * (this.corso?.nome === 'salto' && this.corredo.mosse.salto.vera ? 0.12 : 1) /* il salto recitato molleggia già da sé: sommati, le ginocchia cedevano due volte e il bacino andava giù di 35 centimetri */); s.tonfo = 1; } s.t = 0; } s.tonfo = Math.max(0, s.tonfo - dt / 0.7); s.k += ((vola ? 1 : 0) - s.k) * (1 - Math.exp(-(vola ? 12 : 18) * dt)); const cede = s.tonfo > 0 ? Math.max(0, this.cala) : 0; if (s.k < 0.01 && cede < 0.005) return;
    const a = this.radice.rotation.y, fx = Math.sin(a), fz = Math.cos(a), g = Math.PI / 180, x = THREE.MathUtils.clamp(-s.vy / 6, -1, 1), giu = s.k * Math.max(0, x) * Math.min(1, 0.25 + alto / 0.3), su = s.k * Math.max(0, -x), di = (n: string, quanto: number) => this.ruota(this.ossa.get(n), v2.set(fz, 0, -fx), quanto * g), fuori = (n: string, quanto: number) => this.ruota(this.ossa.get(n), v2.set(fx, 0, fz), quanto * g);
    const busto = 7 * giu - 6 * su + 95 * cede; di('spine_01', busto * 0.35); di('spine_02', busto * 0.35); di('spine_03', busto * 0.3); di('neck_01', -busto * 0.45); if (s.k < 0.01) return;
    for (const l of ['l', 'r']) { di('thigh_' + l, 9 * giu - 6 * su); di('calf_' + l, -17 * giu + 10 * su); di('foot_' + l, 9 * giu + 12 * su); } fuori('upperarm_l', 24 * giu - 8 * su); fuori('upperarm_r', -14 * giu + 5 * su);
  }
  /** in discesa chi frena apre le braccia per l'equilibrio, il sinistro di più */
  private apriBraccia() {
    if (this.apre < 0.02 || this.corredo.elsa || this.tiro) return; const a = this.radice.rotation.y, k = this.apre * this.apre * (3 - 2 * this.apre), /* parte piano: seguendo il peso che si siede la mano scattava di dodici centimetri */ g = Math.PI / 180, fx = Math.sin(a), fz = Math.cos(a), braccio = this.ossa.get('upperarm_l')!, avambraccio = this.ossa.get('lowerarm_l')!, mano = this.ossa.get('hand_l')!;
    const A = v0.setFromMatrixPosition(braccio.matrixWorld), B = v1.setFromMatrixPosition(avambraccio.matrixWorld), C = v3.setFromMatrixPosition(mano.matrixWorld); C.sub(B).normalize(); B.sub(A).normalize(); const vuole = v4.set(fz * 0.86 + fx * 0.36, -0.72, -fx * 0.86 + fz * 0.36).normalize(); /* il braccio si stacca dal fianco di mezzo angolo retto e il gomito resta piegato: dritto all'altezza della spalla, e fermo lì, sembrava un cartello stradale (30/12) */
    const verso = (o: THREE.Bone, da: THREE.Vector3, verso: THREE.Vector3, q: number) => { const n = v2.crossVectors(da, verso), l = n.length(); if (l > 1e-4) this.ruota(o, n.divideScalar(l), Math.atan2(l, da.dot(verso)) * q); };
    verso(braccio, B, vuole, 0.4 * k); /* la metà: il gesto è quello di ogni classe, disegnato nella mossa; qui si apre solo quanto serve a reggersi. Prima tre classi su tre facevano la stessa ala (31/12) */ v3.setFromMatrixPosition(mano.matrixWorld).sub(v1.setFromMatrixPosition(avambraccio.matrixWorld)).normalize(); v4.x += fx * 0.7; v4.z += fz * 0.7; v4.y = -0.25; v4.normalize(); verso(avambraccio, v3, v4, 0.3 * k);
    this.ruota(this.ossa.get('upperarm_r'), v2.set(fx, 0, fz), -13 * g * k);
  }
  /** pendenza lungo la strada: 1 salita piena, -1 discesa piena, 0 piano */
  private salita = 0;
  /** un numero della camminata o della corsa, mescolato con la versione da salita o da discesa */
  private misura(n: 'cammina' | 'corre', f: (m: (typeof MOSSE)[string]) => number) { const a = f(this.corredo.mosse[n]), s = this.salita; return s === 0 ? a : a + (f(this.corredo.mosse[n + (s > 0 ? '_su' : '_giu')]) - a) * Math.abs(s); }
  private appoggia(dt: number) {
    const c = this.corso, pieno = c && !c.soloSopra && !this.verso.mosso, sosta = !pieno && this.velMorbida < 0.08, corsa = this.pesi.corre / Math.max(1e-3, this.pesi.corre + this.pesi.cammina), ta0 = this.corredo.mosse.cammina.terra![0], tb0 = this.corredo.mosse.corre.terra![0], ta1 = this.misura('cammina', (m) => m.terra![1]), tb1 = this.misura('corre', (m) => m.terra![1]), da = ta0 + (tb0 - ta0) * corsa + 0.02 - 0.012 * corsa, per = ta1 + (tb1 - ta1) * corsa - 0.015 + 0.010 * corsa - da, ap = pieno ? this.corredo.mosse[c.nome].appoggi : null, tempo = pieno ? c.t / c.scala : 0, tipo = c && ARRESTO.exec(c.nome), piantato = tipo ? { ...FRENATA[tipo[1] as 'arresto' | 'ferma'], lato: /_r/.test(c!.nome) ? 1 : 0 } : null; /* nelle frenate recitate i piedi scivolano sul posto per arrivare alla guardia: qui invece restano dove hanno toccato, tutti e due */ const vera = !!piantato && !!this.corredo.mosse[c!.nome].vera; const y0 = this.radice.position.y, su = this.suolo, aTerra = !su || y0 - su(this.radice.position.x, this.radice.position.z) < 0.1; let giu = 0; const sale = Math.abs(y0 - this.quota) < 0.3 ? y0 - this.quota : 0; this.quota = y0;
    const resta = Math.min((1 - this.fase) % 1, (1.5 - this.fase) % 1), apre = pieno && (c.frenato || (!this.corredo.mosse[c.nome].vera && /^attacco[12]$/.test(c.nome))); if (!apre) this.reggi = -1;
    this.avvio = pieno ? 0 : Math.max(0, this.avvio - dt);
    if (this.arresto) { const h = this.piedi.map((p) => v0.setFromMatrixPosition(p.pianta.matrixWorld).y), alto = h[0] > h[1] ? 0 : 1; this.piedi.forEach((p, i) => { if (i === alto) this.passetto(p, 0.32); else p.passo = 0; }); }      // il piede alto arriva quando la posa si è già calmata, quello a terra non si muove
    this.piedi.forEach((p, i) => {
      const lato = i ? 'r' : 'l'; const tocca = aTerra && (piantato ? (i !== piantato.lato && p.fermo && tempo < piantato.pianta && p.scarto.length() < 0.34 && this.altezzaPiede(p) < 0.06) || (i === piantato.lato ? tempo >= piantato.pianta && tempo < (c!.nome.endsWith('_rg') && !vera ? piantato.secondo + 0.03 : 9) : vera && tempo >= piantato.secondo) || (!!ap && ap[lato].some(([a, b]) => tempo >= Math.min(a, i === piantato.lato || a > piantato.secondo + 0.12 ? a : piantato.secondo) - 0.012 && tempo <= b + 0.03)) : pieno ? !!ap && ap[lato].some(([a, b]) => tempo >= a - 0.012 && tempo <= b) : sosta || (this.avvio > 0 && i === this.perno) || (this.svolta > 0.22 && p.fermo && !this.piedi[1 - i].fermo) || (this.primo && i !== this.perno && resta < 0.05) || (this.slancio > 0 && !this.primo && this.avvio <= 0 && (((da - this.fase - (i ? 0.5 : 0)) % 1) + 2) % 1 < 0.07 && (p.fermo || this.altezzaPiede(p) < 0.036)) || (this.avvio <= 0 && ((((this.fase + (i ? 0.5 : 0) - da) % 1) + 1) % 1) < per)) && c?.nome !== 'salto' || (!!apre && aTerra && p.fermo && (i === this.reggi || tempo < (ap![lato].find(([a]) => a > 0.1)?.[0] ?? 0) || this.piedi[1 - i].passo > 0)); if (!tocca || pieno || sosta) p.teso = false; const giusto = tocca && !p.teso; const ora = v0.setFromMatrixPosition(p.pianta.matrixWorld);
      if (p.passo > 0 && !sosta && (!p.perno || (!giusto && !apre && p.passo < p.dura * 0.35))) { p.passo = 0; p.via = RILASCIO; p.resto.copy(p.scarto); p.altoDa = p.alto; p.lancio.copy(ora).sub(p.po).divideScalar(-Math.max(dt, 1e-3)).add(p.vq).setY(0).clampLength(0, this.svolta > 0 ? 7 : 14); }
      if (p.passo > 0) { p.passo = Math.max(0, p.passo - dt); const u = Math.min(1, (1 - p.passo / p.dura) / 0.8);      // nell'ultimo tratto il piede scende dritto: il punto d'arrivo è già scelto
        if (u < 1) { const d = 0.045 * (1 - Math.exp((p.passo - p.dura) / 0.045)); /* si mira a dove sarà il corpo quando il piede tocca, non a dov'è adesso: così arriva fermo. Prima inseguiva il corpo e si piantava da quindici metri al secondo a zero in un fotogramma */ const s = 1 - u * u * (3 - 2 * u), m = this.massa, q = sosta || !m.pronta ? 0 : Math.max(0, p.passo - p.dura * 0.2), X = (m.qx + m.vx) * q, Z = (m.qz + m.vz) * q; p.scarto.set(X + (p.da.x + p.lancio.x * d - ora.x - X) * s, 0, Z + (p.da.z + p.lancio.z * d - ora.z - Z) * s); } /* il piede che era già in volo prosegue e devia: non si ferma di netto per ripartire */ else { if (!p.fermo) { p.fermo = true; p.scivola = false; p.dove.copy(ora).sub(p.lento); } p.scarto.set(p.dove.x - ora.x, 0, p.dove.z - ora.z); } if (p.passo <= 0) { p.via = 0; p.resto.set(0, 0, 0); } }
      else if (giusto) {
        if (!p.fermo) { p.fermo = true; p.scivola = false; p.verso = 0; p.base.copy(p.scarto); p.dove.copy(ora).add(p.scarto); } if (p.scivola && pieno && !piantato && this.piedi[1 - i].fermo && !this.piedi[1 - i].scivola && this.piedi[1 - i].passo <= 0) p.scivola = false; /* l'altro piede ora regge: chi strisciava si ferma dov'è, e se resta lontano fa un passo. Prima inseguiva il disegno rasoterra per tutto il colpo */ if (p.scivola) { /* il piede trascinato parte piano e raggiunge il suo posto: prima ci saltava, trentacinque centimetri in un fotogramma */ const l = 22 + 16 * Math.max(0, p.scarto.length() - 0.6), h = Math.min(dt, 1 / 30), F = p.dove, V = p.sv; if (!p.so) { p.so = ora.clone(); V.set(0, 0, 0); } if (h > 0) for (const a of ['x', 'z'] as const) { const vo = (ora[a] - p.so[a]) / h * 0.5; V[a] = (V[a] + (l * l * (ora[a] - F[a]) + 2 * l * vo) * h) / (1 + 2 * l * h); F[a] += V[a] * h; } p.so.copy(ora); p.scarto.set(F.x - ora.x, 0, F.z - ora.z); if (p.scarto.lengthSq() < 1e-4) { p.scivola = false; p.dove.copy(ora).add(p.scarto); } } else { p.so = null; p.scarto.set(p.dove.x - ora.x, 0, p.dove.z - ora.z); } const l = !pieno && (this.avvio > 0 || this.svolta > 0) ? Math.min(p.scarto.length(), p.scarto.distanceTo(p.base)) : p.scarto.length();
        // troppo lontano per restare incollato: da fermo fa un passo; trascinato da uno slancio, scivola con il corpo
        if (l > (pieno ? 2.2 : 1.2)) { p.scarto.set(0, 0, 0); p.dove.copy(ora); } else if (sosta && l > (this.largo ? 0.58 : 0.17) && !this.piedi[1 - i].passo) this.passetto(p); else if (i === this.reggi) { const q = this.piedi[1 - i]; if (l > 0.44 || q.fermo) { this.reggi = -1; if (l > 0.12) { this.passetto(p, 0.15); p.perno = true; } } } else if (!sosta && l > (pieno ? (this.piedi[1 - i].passo > 0 && !this.piedi[1 - i].fermo ? 0.95 : 0.45) : this.avvio > 0 || this.svolta > 0 || (Math.abs(this.curva) > 0.5 && !this.piedi[1 - i].fermo) ? TIENE : 0.30)) { if (pieno && (l > 1.05 || !this.piedi[1 - i].fermo)) { if (!p.scivola) p.so = null; p.scivola = true; } else { this.passetto(p, 0.17); p.perno = true; } }      // girandosi di colpo il piede rimasto indietro fa un passo, non striscia
        // il corpo è andato più lontano di quanto la gamba arrivi: il piede di dietro striscia in punta con lui invece di restare appeso a dieci centimetri da terra
        if (pieno && tempo > 0.12 && p.fermo && !p.scivola && !(piantato && i !== piantato.lato) /* il secondo piede dell'arresto è quello davanti: ci va incontro il bacino, non torna indietro lui */ && l > 0.12 && p.passo <= 0 && (this.piedi[1 - i].fermo || this.piedi[1 - i].passo > 0)) { const a = v1.setFromMatrixPosition(p.coscia.matrixWorld), L = a.distanceTo(v2.setFromMatrixPosition(p.stinco.matrixWorld)) + v2.distanceTo(v3.setFromMatrixPosition(p.piede.matrixWorld)); if (v3.add(p.scarto).distanceTo(a) > L * 1.03) { /* se l'altro regge e la strada è lunga fa un passo vero: colpendo appena fermi strisciava rasoterra per più di mezzo metro */ if (l > 0.25 && this.piedi[1 - i].fermo && !this.piedi[1 - i].scivola) { this.passetto(p, 0.14); p.perno = true; } else { p.scivola = true; p.so = null; } } }
      } else {      // si stacca: la distanza rimasta si recupera in aria, alzando il piede quanto serve
        if (p.fermo) { p.fermo = false; p.via = RILASCIO; p.resto.copy(p.scarto); p.altoDa = p.alto; /* chi si stacca parte da fermo e raggiunge la gamba, che nel disegno sta già correndo avanti */ p.lancio.copy(ora).sub(p.po).divideScalar(-Math.max(dt, 1e-3)).add(p.vq).setY(0).clampLength(0, this.svolta > 0 ? 7 : 14); } p.via = Math.max(0, p.via - dt); const u = 1 - p.via / RILASCIO; p.scarto.copy(p.resto).multiplyScalar(1 - u * u * (3 - 2 * u)).addScaledVector(p.lancio, u * RILASCIO * (1 - u) ** 3); if (p.via <= 0) p.resto.set(0, 0, 0);
        // il secondo piede dell'arresto tiene la distanza dal primo, che è già piantato: uno resta avanti
        if (piantato && i !== piantato.lato && this.piedi[1 - i].fermo) p.scarto.lerp(this.piedi[1 - i].scarto, THREE.MathUtils.smoothstep(tempo, piantato.pianta, piantato.secondo - 0.03));
        // girandosi il passo va dove si sta andando, non dove guarda ancora il bacino
        const gira = !pieno && (this.svolta > 0 || this.primo) && Math.abs(this.manca) > 0.25, arco = pieno || sosta ? 0 : THREE.MathUtils.clamp((this.curva * per * 0.5) / Math.max(this.cicli, 0.5), -0.7, 0.7); { const m = gira || Math.abs(arco) > 0.08 ? 1 : 0; p.verso += (m - p.verso) * (1 - Math.exp(-(m ? (this.primo ? 22 : 14) : 9) * dt)); } { const a = gira ? THREE.MathUtils.clamp(this.manca, -1.2, 1.2) : arco; const l = this.primo ? 45 : 16, e = Math.exp(-l * dt), x = p.giro - a, w = (p.giroV + x * l) * dt; /* il piede in aria cambia strada con un arco: parte piano, non salta */ p.giroV = (p.giroV - w * l) * e; p.giro = a + (x + w) * e; } if (p.verso > 0.01) { const a = p.giro, x = ora.x - this.radice.position.x - this.massa.x, z = ora.z - this.radice.position.z - this.massa.z; p.scarto.x += p.verso * (x * (Math.cos(a) - 1) + z * Math.sin(a)); p.scarto.z += p.verso * (z * (Math.cos(a) - 1) - x * Math.sin(a)); }
      }
      // girandosi il disegno porta il piede in aria anche a 27 metri al secondo, il doppio della corsa: il piede vero non passa la velocità di quando corre, resta indietro e tocca un poco più corto (29/12)
      if (!p.fermo && !sosta && !pieno && dt > 0) { const x = ora.x + p.scarto.x, z = ora.z + p.scarto.z;
        if (p.era.y === 1) { const vx = (x - p.era.x) / dt, vz = (z - p.era.z) / dt; if ((this.svolta > 0 && !this.primo) || p.lento.lengthSq() > 1e-5) { const v = Math.hypot(vx, vz), A = 11, B = 4, f = v > A ? (A + B * Math.tanh((v - A) / B)) / v : 1, e = Math.exp(-6 * dt), g = 1 - Math.exp(-dt * 60); const ux = p.lento.x * (1 - e) / dt, uz = p.lento.z * (1 - e) / dt; p.piano.x += (vx * f + ux - p.piano.x) * g; p.piano.z += (vz * f + uz - p.piano.z) * g; p.lento.x += (vx - p.piano.x) * dt; p.lento.z += (vz - p.piano.z) * dt; } else p.piano.set(vx, 0, vz); }
        else p.piano.copy(p.vq); p.era.set(x, 1, z); p.scarto.x -= p.lento.x; p.scarto.z -= p.lento.z; } else { p.era.y = 0; p.lento.set(0, 0, 0); }
      p.po.copy(ora); if (p.fermo || p.passo > 0) p.verso = p.giro = p.giroV = 0;      // chi si stacca riparte dritto: il giro del passo di prima, rimasto lì, spostava il piede di trenta centimetri in un fotogramma
      // il peso si prepara poco prima dell'appoggio
      const inclina = this.corpo.rotation.z, china = this.corpo.rotation.x, storto = aTerra && !pieno && Math.abs(inclina) + Math.abs(china) > 0.01 ? (this.corpo.worldToLocal(v1.copy(ora)), v1.x * Math.sin(inclina) + v1.y * (Math.cos(inclina) - 1) + Math.min(0, -v1.z * Math.sin(china)) * (this.primo ? 0.4 : 0.65)) : 0; p.dritto += (-storto - p.dritto) * (1 - Math.exp(-40 * dt));      // il busto si piega nella curva e si butta avanti partendo, i piedi restano in piano: senza, il piede che arriva sfiorava terra per mezzo passo
      const alza = su && aTerra ? THREE.MathUtils.clamp(su(ora.x + p.scarto.x, ora.z + p.scarto.z) - y0, -0.35, 0.35) - ((apre && (p.fermo || (p.passo > 0 && p.passo < p.dura * 0.45))) || (!pieno && p.fermo && (this.avvio > 0 || this.svolta > 0) && !this.piedi[1 - i].fermo) ? THREE.MathUtils.clamp(ora.y - y0 - SUOLA, 0, 0.3) : (piantato ? i === piantato.lato && tempo > piantato.pianta - 0.04 : pieno && p.fermo && tempo < 0.2 && /^(attacco|colpito)/.test(c.nome)) ? THREE.MathUtils.clamp(Math.min(ora.y, v1.setFromMatrixPosition(p.piede.matrixWorld).y - p.tacco) - y0 - SUOLA, 0, 0.2) : 0) : 0; if (p.fermo) p.alto -= sale;      // il piede a terra resta alla sua quota nel mondo mentre il corpo sale o scende
      if (!p.fermo && p.via > 0 && !(p.passo > 0) && p.altoDa < alza) { const u = 1 - p.via / RILASCIO; p.alto = alza + (p.altoDa - alza) * (1 - u * u * (3 - 2 * u)); } else p.alto += (alza - p.alto) * (1 - Math.exp(-(alza > p.alto || p.fermo ? 45 : 28) * dt)); if (apre || (!pieno && p.fermo)) p.alto = Math.max(p.alto, alza); if (su && aTerra && (!p.fermo || (!pieno && !apre))) p.alto = Math.max(p.alto, Math.min(0.5, su(ora.x + p.scarto.x, ora.z + p.scarto.z) - y0) - Math.max(0, ora.y + p.dritto - y0 - SUOLA));      // in aria la punta non entra mai nel pendio. Mezzo metro al massimo: contro una parete il piede ci saliva sopra fino al petto
      const arriva = !pieno && (((da - this.fase - (i ? 0.5 : 0)) % 1) + 2) % 1 < 0.13; p.carico += ((p.fermo || p.passo > 0 || arriva ? 1 : 0.15) - p.carico) * (1 - Math.exp(-(p.fermo || arriva ? 26 : 12) * dt)); this.pianta(p, ora, dt, !!su && aTerra); if (p.alto + p.dritto < -0.004) {      // il bacino scende solo quanto serve perché la gamba che porta peso arrivi a terra: in salita quella dietro si distende e spinge, in discesa quella davanti resta morbida
        const a = v1.setFromMatrixPosition(p.coscia.matrixWorld), g = v2.setFromMatrixPosition(p.stinco.matrixWorld), c2 = v3.setFromMatrixPosition(p.piede.matrixWorld), L = a.distanceTo(g) + g.distanceTo(c2), lim = Math.max(Math.min(a.distanceTo(c2), L * 0.998), L * (this.salita >= 0 ? 0.985 : 0.965)), m = v4.copy(c2).sub(ora).applyQuaternion(p.gira).add(ora).add(p.scarto);
        giu = Math.min(giu, Math.max(p.alto + p.dritto - 0.12, m.y + p.alto + p.dritto + Math.sqrt(Math.max(0.05, lim * lim - (m.x - a.x) ** 2 - (m.z - a.z) ** 2)) - a.y) * p.carico); if (!pieno && (this.avvio > 0 || this.svolta > 0)) giu = Math.max(giu, -0.14);
      }
    });
    const siede = piantato && !!su /* da subito: aspettando il piede il bacino prima saliva di dodici centimetri e poi cadeva di venticinque */ ? THREE.MathUtils.smoothstep(-this.salita, 0.15, 0.65) * (tipo![1] === 'arresto' ? 1 : 0.6) * (1 - THREE.MathUtils.smoothstep(tempo, 0.17, 0.38)) /* cede una volta sola e si rialza: a quattro decimi le gambe sono tese (31/12) */ : 0; this.siede += (siede - this.siede) * (1 - Math.exp(-(siede > this.siede ? 11 : 14) * dt)); { const x = siede * (1 - THREE.MathUtils.smoothstep(tempo, 0.26, 0.5)); this.apre += (x - this.apre) * (1 - Math.exp(-(x > this.apre ? 11 : 8) * dt)); } const dx = -Math.sin(this.radice.rotation.y) * 0.07 * this.siede, dz = -Math.cos(this.radice.rotation.y) * 0.07 * this.siede;      // in discesa il peso si siede indietro e le ginocchia si piegano
    if (c && !c.lavoro && (c.frenato || c.soloSopra) || (!c && this.guardia > 0 && this.velMorbida > 1 && !this.primo)) {      // un colpo cominciato in corsa pianta i piedi mentre l'originale li ha ancora in aria: il corpo si abbassa per arrivarci, ma in qualche fotogramma e non di trenta centimetri in un fotogramma (misurato in partita, 28/12)
      this.molleggia(giu, giu < this.giuOra ? 20 : 11, dt);
    } else if (!c && this.velMorbida > 0.6 && !this.primo && this.avvio <= 0) {      // correndo sui pendii il bacino fa una strada sola: scende un poco prima e risale piano. Seguendo il piede che resta indietro cadeva di sedici centimetri in tre fotogrammi, a ogni passo
      this.molleggia(giu, giu < this.giuOra ? THREE.MathUtils.lerp(34, this.svolta > 0 ? 22 : 15, corsa) : this.svolta > 0 ? 9 : 5, dt);
    } else if (pieno || this.velMorbida > 0.3) {      // partendo, girandosi e frenando la gamba che spinge si stende: il bacino la segue in qualche fotogramma. Prima cadeva di dodici centimetri in uno solo, a ogni partenza
      this.molleggia(giu, giu < this.giuOra ? 30 : 12, dt);
    } else { this.giuV = 0; this.giuOra = giu < this.giuOra ? giu : this.giuOra + (giu - this.giuOra) * (1 - Math.exp(-20 * dt)); } giu = this.giuOra - Math.max(0, this.cala) - 0.075 * this.siede; /* ci si siede di sette centimetri, non di quindici: di spalle chi si fermava in discesa sembrava accovacciato (31/12) */
    { /* mezzo giro in corsa: ci si pianta e il peso va giù. Il disegno della corsa, attraversato in fretta per piantare il piede, alzava il bacino di dieci centimetri in quattro fotogrammi: sembrava un saltello */ const gira = !c && this.velMorbida > 1 && this.svolta > 0 && !this.primo && (Math.abs(this.manca) > 0.9 || this.fondo > 0.3) ? 1 : 0, l = gira ? 65 : 9, h = Math.min(dt, 1 / 30), e = Math.exp(-l * h), x = this.fondo - gira, q = (this.fondoV + x * l) * h; this.fondoV = (this.fondoV - q * l) * e; this.fondo = Math.max(0, gira + (x + q) * e);
      if (this.fondo > 0.002) { const p = this.piedi[0], a = v1.setFromMatrixPosition(p.coscia.matrixWorld), g = v2.setFromMatrixPosition(p.stinco.matrixWorld), L = a.distanceTo(g) + g.distanceTo(v3.setFromMatrixPosition(p.piede.matrixWorld)), y = v0.setFromMatrixPosition(this.ossa.get('pelvis')!.matrixWorld).y + giu - y0, su2 = y - TETTO * L; giu -= this.fondo * 0.5 * (su2 + Math.sqrt(su2 * su2 + 0.0009)); } } const regge = c?.nome === 'salto' && this.corredo.mosse.salto.vera && this.aria.tonfo > 0 ? 0.055 * Math.sin(Math.PI * Math.min(1, (1 - this.aria.tonfo) * 1.8)) : 0; giu += regge; /* le gambe reggono un poco di più del disegno: mai seduti sui talloni */
    if (giu < -0.004 || regge > 0) { const b = this.ossa.get('pelvis')!; b.parent!.getWorldQuaternion(qa); b.position.add(v0.set(dx, giu, dz).applyQuaternion(qa.invert())); b.updateMatrixWorld(true); }
    { // un piede che in una mossa cambia posto si alza e fa un passo, non corre rasoterra: più va svelto più si alza, e arrivando rallenta e scende. Uno alla volta: l'altro regge
      const va = [0, 0], alto = [0, 0]; this.piedi.forEach((p, i) => { const q = v0.setFromMatrixPosition(p.pianta.matrixWorld), x = q.x + p.scarto.x, z = q.z + p.scarto.z; alto[i] = q.y - regge + p.alto - (su ? su(x, z) : y0) - SUOLA; if (pieno && (!piantato || (i !== piantato.lato && tempo > piantato.pianta)) && !apre && !p.fermo && p.passo <= 0 && dt > 0 && aTerra && p.qui.lengthSq() > 0) va[i] = Math.hypot(x - p.qui.x, z - p.qui.z) / dt; });
      this.piedi.forEach((p, i) => { const v = va[i], regge = 1 - THREE.MathUtils.smoothstep(alto[1 - i], 0.012, 0.035), vuole = v > 0.6 && v < 40 && v > va[1 - i] ? regge * Math.max(0, 0.085 * THREE.MathUtils.smoothstep(v, 0.6, 4) - Math.max(0, alto[i])) : pieno && !piantato && !apre && !p.fermo && p.passo <= 0 && aTerra && alto[i] <= alto[1 - i] && alto[i] > 0.012 ? -Math.min(alto[i], 0.09) * (1 - THREE.MathUtils.smoothstep(alto[i], 0.09, 0.15)) /* nessuno dei due regge e non è un salto: il più basso torna a terra */ : 0; p.volo += (vuole - p.volo) * (1 - Math.exp(-(vuole > p.volo ? 30 : p.fermo || regge < 0.5 ? 70 : 22) * dt)); if (Math.abs(p.volo) < 1e-4) p.volo = 0; });
    }
    for (const p of this.piedi) {
      const salto = (this.avvio > 0 && p === this.piedi[1 - this.perno] ? Math.sin(Math.PI * (1 - this.avvio / this.avvioDura)) * 0.02 : 0) + (p.passo > 0 ? Math.max(0, Math.sin(Math.PI * (1 - p.passo / p.dura)) ** 0.7 * (0.05 + 0.10 * Math.min(0.5, p.scarto.length())) - (apre ? Math.max(0, v0.setFromMatrixPosition(p.pianta.matrixWorld).y - y0 - SUOLA) : 0)) : !p.fermo && p.via > 0 ? Math.sin(Math.PI * (1 - p.via / RILASCIO)) ** 0.6 * Math.min(0.05, Math.max(pieno && tempo < 0.2 ? 0.03 : 0, p.resto.length() * 0.3)) : 0) + p.volo + Math.max(0, aTerra && !c?.nome.startsWith('morte') ? SUOLA + y0 + giu - p.dritto - v0.setFromMatrixPosition(p.pianta.matrixWorld).y : 0); if (p.scarto.lengthSq() < 1e-6 && Math.abs(p.alto) < 0.004 && Math.abs(p.dritto) < 0.002 && giu > -0.004 && !regge && salto === 0 && Math.abs(p.pende.w) > 0.99996) continue;
      // la suola segue la pendenza: il piede gira attorno alla pianta, che resta dov'è
      const meta = new THREE.Vector3().setFromMatrixPosition(p.piede.matrixWorld), perno = v1.setFromMatrixPosition(p.pianta.matrixWorld); meta.sub(perno).applyQuaternion(p.gira).add(perno).add(p.scarto); meta.y += p.alto + p.dritto - giu + salto; meta.x -= dx; meta.z -= dz; if (p.fermo && !pieno && this.velMorbida > 3) { const a = v1.setFromMatrixPosition(p.coscia.matrixWorld), b = v2.setFromMatrixPosition(p.stinco.matrixWorld), c = v3.setFromMatrixPosition(p.piede.matrixWorld); if (meta.distanceTo(a) > (a.distanceTo(b) + b.distanceTo(c)) * 0.999) { p.teso = true; p.fermo = false; p.via = RILASCIO; p.resto.copy(p.scarto); p.altoDa = p.alto; } } gamba(p, meta);
      if (Math.abs(p.pende.w) < 0.99999) { p.piede.getWorldQuaternion(qb); p.pianta.getWorldQuaternion(qd).premultiply(p.pende); qb.premultiply(p.gira); p.stinco.getWorldQuaternion(qa); p.piede.quaternion.copy(qa.invert()).multiply(qb); p.pianta.quaternion.copy(qb.invert()).multiply(qd); p.piede.updateMatrixWorld(true); }
    }
    for (const p of this.piedi) { v0.setFromMatrixPosition(p.pianta.matrixWorld); if (dt > 0) { p.vq.copy(v0).sub(p.qui).divideScalar(dt).setY(0); if (p.vq.lengthSq() > 900) p.vq.set(0, 0, 0); } p.qui.copy(v0); }
  }
  /** il bacino va alla quota che serve ai piedi con una molla: non parte e non si ferma mai di colpo. giuV: metri al secondo verso il basso */
  private molleggia(meta: number, l: number, dt: number) { const h = Math.min(dt, 1 / 30), e = Math.exp(-l * h), x = this.giuOra - meta, w = (x * l - this.giuV) * h; this.giuV = (this.giuV + w * l) * e; this.giuOra = Math.min(0, meta + (x + w) * e); }
  /** quanto è inclinato il terreno sotto il piede, lisciato: serve a girare la suola */
  private pianta(p: Piede, dove: THREE.Vector3, dt: number, si: boolean) {
    qd.identity(); if (si && this.livello <= 0) { const su = this.suolo!, x = dove.x + p.scarto.x, z = dove.z + p.scarto.z, r = 0.11, gx = (su(x + r, z) - su(x - r, z)) / (2 * r), gz = (su(x, z + r) - su(x, z - r)) / (2 * r); v1.set(-gx, 1, -gz).normalize(); v1.y = Math.max(v1.y, 0.82); v1.normalize(); qd.setFromUnitVectors(v2.set(0, 1, 0), v1); }
    p.pende.slerp(qd, 1 - Math.exp(-16 * dt)); p.gira.identity().slerp(p.pende, 1 - THREE.MathUtils.smoothstep(v1.setFromMatrixPosition(p.piede.matrixWorld).y - v2.setFromMatrixPosition(p.pianta.matrixWorld).y - p.tacco, 0.015, 0.075));      // quando il tallone si stacca resta inclinata solo la punta: il piede spinge
  }
  /** un passo breve: il piede lascia il punto dov'è e va dove lo vuole la posa */
  private passetto(p: Piede, dura = PASSETTO, /** fuori dal disegno del fotogramma le ossa sono già state portate a terra: lo scarto c'è già, contarlo due volte spostava il piede di mezzo metro quando cominciava un colpo */ posato = false) { p.passo = p.dura = dura; p.lancio.copy(p.vq).clampLength(0, 12); p.perno = p.fermo = false; if (posato && p.qui.lengthSq() > 0) p.da.copy(p.qui); else p.da.setFromMatrixPosition(p.pianta.matrixWorld).add(p.scarto); }
  libera() { this.mantello?.libera(); this.modello.attende?.delete(this.daVicino); this.lavori?.libera(); this.pass?.libera(); this.armadio?.libera(); this.tiro?.via(); this.misto.stopAllAction(); this.misto.uncacheRoot(this.corpo); this.radice.removeFromParent(); for (const l of this.livelli) for (const m of l) m.skeleton.dispose(); }
}
