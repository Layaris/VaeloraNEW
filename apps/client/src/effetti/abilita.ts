// Che cosa si vede di ogni mossa. I tempi sono frazioni della durata, così seguono la velocità d'attacco.
import * as THREE from 'three';
import { caricaFluido } from './magia.ts';
import { BRACE, CRISTALLO, FIAMMA, FILO, FOGLIA, FULMINE, Particelle, POLVERE, SCINTILLA } from './particelle.ts';
import { Forme } from './forme.ts';
import { Scia } from './scia.ts';
import { Detriti } from './detriti.ts';
import { LamaViva } from './lama.ts';
import { tempoEnergia, type EnergiaCorpo } from './corpo.ts';
import { REGNO } from './grado.ts';
import { ArteNinja, TINTE_NINJA } from './ninja.ts';
import { ArteCanti } from './canti.ts';
import { ArteEclissario, DEL_ECLISSARIO, DELLA_LUCE, TINTE_ECLISSARIO } from './eclissario.ts';
import { ArteSciamana, TINTE_SCIAMANA } from './sciamana.ts';
import { portatore, type Arte, type Attrezzi, type Portatore } from './arte.ts';
import { POSTI_AURA } from './sagome.ts';
import { dalRuscello, pesiSuolo, quotaRuscello } from '@vaelora/mappe';

const C = (r: number, g: number, b: number) => new THREE.Color(r, g, b);
export const COLORI = {
  oro: C(1.5, 0.61, 0.08), oroScuro: C(1.0, 0.24, 0.02), brace: C(1.6, 0.36, 0.04), rosso: C(1.4, 0.10, 0.07), rossoScuro: C(0.55, 0.012, 0.022), fiammaRossa: C(1.35, 0.27, 0.035), orloRosso: C(0.78, 0.022, 0.03), acciaio: C(0.42, 0.72, 1.15), acciaioScuro: C(0.08, 0.2, 0.6),
  goccia: C(0.62, 0.74, 0.76), bronzo: C(1.25, 0.58, 0.20), bronzoScuro: C(0.62, 0.20, 0.05), vita: C(0.26, 1.05, 0.22), vitaScura: C(0.05, 0.5, 0.16),
  aria: C(0.62, 0.58, 0.50), ariaScura: C(0.30, 0.25, 0.18), bracia: C(1.25, 0.62, 0.22), solco: C(0.035, 0.022, 0.012), fumo: C(0.30, 0.24, 0.18),
  terra: C(0.42, 0.29, 0.17), foglia: C(0.32, 0.36, 0.09), fogliaSecca: C(0.62, 0.33, 0.08),
};
const caso = (a: number, b: number) => a + Math.random() * (b - a);

/** colore dei colpi normali per classe: chi guarda sa chi sta combattendo anche senza leggere il nome */
const DELLA_CLASSE: Record<string, readonly [THREE.Color, THREE.Color]> = { ninja: [C(0.30, 1.22, 1.02), C(0.02, 0.26, 0.36)], eclissario: [C(0.62, 0.22, 1.25), C(0.10, 0.02, 0.36)], sciamana: [C(1.15, 0.80, 0.34), C(0.42, 0.24, 0.05)] };
/** il colore di quello che un colpo normale fa sul nemico: come la classe, ma la campana suona e non brucia */ export const coloreColpo = (classe?: string, arma?: string, luce = false) => classe === 'sciamana' && arma?.startsWith('campana') ? TINTE_SCIAMANA.oroChiaro : coloriBase(classe, luce)[0];
/** l'Eclissario della Via della Luce taglia in azzurro, come le sue magie */ const DI_LUCE = [C(0.20, 0.72, 1.30), C(0.02, 0.10, 0.36)] as const;
export const coloriBase = (classe?: string, luce = false) => luce && classe === 'eclissario' ? DI_LUCE : DELLA_CLASSE[classe ?? ''] ?? ([COLORI.oro, COLORI.oroScuro] as const);

/** il corpo che riceve l'effetto: posizione viva e altezza */
export interface Mira { readonly x: number; readonly y: number; readonly z: number; readonly alto: number }
export interface Autore { /** è a terra: chi lo rialza gli accende la luce sul petto */ readonly giu?: boolean; /** e dove ha il petto davvero: il corpo cade di lato, il suo posto resta dov'era */ steso?(): { x: number; z: number } | null; /** la classe: dà il colore ai colpi normali. Se manca è l'oro del Guerriero */ readonly classe?: string; /** l'arma in mano (id del catalogo): la Sciamana colpisce da lontano, col vento o col suono */ readonly arma?: string; /** tutti quelli a tiro, dal più vicino */ tutti?: (raggio: number, arco: number) => Mira[]; /** chi sta davanti a chi attacca, se c'è: l'effetto cade su di lui */ mira?: (raggio: number, arco: number) => Mira | null; pos: THREE.Vector3; dir: number; petto: () => THREE.Vector3; /** la fiamma e le copie di luce addosso, se ci sono */ energia?: EnergiaCorpo; /** mostra o nasconde il corpo: il Passo d'Ombra */ corpo?: (visibile: boolean) => void; /** vero per il proprio eroe: la scia nasce dalla lama vera */ mio?: boolean; /** grado dell'abilità, 0..4 (nessuno, C, B, A, S) */ grado?: (id: string) => number }
export interface Regia { scuoti(f: number): void; ferma(sec: number): void; lampo(x: number, y: number, z: number, colore: THREE.Color, forza: number, durata: number): void }

/** segni a terra: punte, 0 petalo..1 lama, avvitamento, metà apertura. Solo dove il disegno È l'abilità; la forma ricalca l'area vera (docs/26, lezione sugli ornamenti) */
const RAGGIERA = { fendente: [22, 1, 0, 0.87], affondo: [15, 1, 0.75, 0.78], spirito: [9, 0, 1.2, 4] } as const;

export class Effetti {
  /** la classe del proprio eroe, per il colore di quello che colpisce */ classe?: string; /** e la sua arma, dall'ultimo colpo dato */ armaMia?: string; /** e se è della Via della Luce */ luceMia = false;
  readonly particelle: Particelle; readonly forme: Forme; readonly scia: Scia; readonly lama: LamaViva; readonly detriti: Detriti; private braci = 0; private lamaP = new THREE.Vector3(); private lamaQ = new THREE.Vector3(); private lamaB = new THREE.Vector3(); private lamaV = new THREE.Vector3(); private coda: { t: number; fa: () => void }[] = []; private t = 0;
  private luci: { luce: THREE.PointLight; da: number; durata: number; forza: number }[] = [];
  constructor(private scena: THREE.Scene, private altezza: (x: number, z: number) => number, massimo: number, private regia: Pick<Regia, 'scuoti' | 'ferma'>, luci = 1, sassi = 72) {
    this.particelle = new Particelle(scena, massimo); if (typeof window !== 'undefined') setTimeout(caricaFluido, 2500); this.forme = new Forme(scena, altezza, (x, z) => Math.min(1, Math.max(0, dalRuscello(x, z) - 1.9))); this.scia = new Scia(scena); for (let k = 0; k < 3; k++) this.riserva.push(new Scia(scena)); this.lama = new LamaViva(scena); this.detriti = new Detriti(scena, altezza, sassi);
    const attrezzi: Attrezzi = { forme: this.forme, particelle: this.particelle, grado: () => this.g, tra: (s, f) => this.tra(s, f), altezza: (x, z) => this.altezza(x, z), sul: (a, d, r, k) => this.sul(a, d, r, k), nuvola: (x, z, n, f, g) => this.nuvola(x, z, n, f, g), scintille: (x, y, z, d, n, c, k, f) => this.scintille(x, y, z, d, n, c, k, f), tinta: (a, c, c2, f, d) => this.tinta(a, c, c2, f, d), lampo: (x, y, z, c, f, d) => this.lampo(x, y, z, c, f, d), scuoti: (f) => this.regia.scuoti(f), destra: this.destra, lama: (a, u) => a.mio && this.lamaP.lengthSq() > 0 ? this.lamaQ.copy(this.lamaB).lerp(this.lamaP, u) : null }; this.ninja = new ArteNinja(attrezzi); this.eclissario = new ArteEclissario(attrezzi); this.sciamana = new ArteSciamana(attrezzi); this.canti = new ArteCanti(attrezzi); this.magie = [this.sciamana, this.eclissario, this.canti];
    for (let i = 0; i < luci; i++) { const luce = new THREE.PointLight(0xffffff, 0, 12, 1.8); scena.add(luce); this.luci.push({ luce, da: 0, durata: 0.1, forza: 0 }); }
  }
  /** le undici del Ninja, con gli stessi attrezzi */
  readonly ninja: ArteNinja; /** le undici dell'Eclissario: ombra e luce */ readonly eclissario: ArteEclissario; /** le undici della Sciamana: fuoco e fulmine */ readonly sciamana: ArteSciamana; /** le cose che si fanno stando fermi: tornare, rialzare, chiamare */ readonly canti: ArteCanti; private magie: readonly Arte[] = [];
  /** grado della mossa in corso: lo tengono anche i pezzi che arrivano dopo */
  private g = 0; /** quanto si vedono le magie degli altri giocatori, 0..1 (docs/CONTRATTI.md) */ altrui = 0.6; private chi: Autore | null = null; private conGrado(g: number, fa: () => void, a: Autore | null = null) { const prima = this.g, chi = this.chi, mia = this.particelle.mia; this.particelle.mia = a && !a.mio ? this.altrui : 1; this.g = this.forme.grado = g; this.chi = a; this.forme.chi = a?.pos ?? null; if (a?.energia) a.energia.grado = g; fa(); this.particelle.mia = mia; this.g = this.forme.grado = prima; this.chi = chi; this.forme.chi = chi?.pos ?? null; }
  private tra(sec: number, fa: () => void) { const g = this.g, chi = this.chi; this.coda.push({ t: this.t + sec, fa: () => this.conGrado(g, fa, chi) }); }
  /** braci che salgono dall'area colpita: più grado, più braci. Tutto il resto del grado lo mette ogni abilità nella PROPRIA idea, mai un ornamento comune */
  private faville(a: Autore, x: number, z: number, raggio: number, colore: THREE.Color, apertura = Math.PI) {
    const g = this.g; if (g < 2) return; const y = this.altezza(x, z), n = this.luci.length > 1 ? 6 + g * 7 : 6;
    for (let i = 0; i < n; i++) { const b = a.dir + caso(-apertura, apertura), r = raggio * caso(0.25, 1); this.particelle.nasce({ x: x + Math.sin(b) * r, y: y + caso(0.05, 0.4), z: z + Math.cos(b) * r, vx: Math.sin(b) * caso(0.2, 1.2), vy: caso(1, 3.8), vz: Math.cos(b) * caso(0.2, 1.2), durata: caso(0.7, 1.7), colore: g >= 4 && i % 3 === 0 ? REGNO.due.value : g >= 4 && i % 3 === 1 ? REGNO.uno.value : colore, tipo: BRACE, grandezza: caso(0.025, 0.06), freno: 1.2, ritardo: caso(0, 0.25) }); }
    if (g >= 4) a.energia?.scatta(colore, REGNO.due.value, 0.55, 0.45);
  }
  private orbita(x: number, y: number, z: number, raggio: number, durata: number, colore: THREE.Color, colore2: THREE.Color, inclina: number, rolla: number, ritardo = 0, segui?: () => THREE.Vector3) { this.forme.nasce('orbita', { x, y, z, dir: caso(0, 6.28), raggio: raggio * 0.8, raggioFinale: raggio, durata, colore, colore2, inclina, rolla, ritardo, segui, seme: caso(0, 1) }); }
  /** dove cade il colpo: sul corpo che c'è davanti, altrimenti a `d` metri */
  private sul(a: Autore, d: number, raggio: number, arco: number): Mira { const m = a.mira?.(raggio, arco); if (m) return m; const [x, z] = this.avanti(a, d); return { x, z, y: this.altezza(x, z), alto: 1.2 }; }
  private arrivo = -9; private attesi: { t: number; fa: () => void; gia?: () => boolean }[] = [];
  /** la carica è ancora in corsa: il fatto si racconta quando il leone arriva. Falso se non c'è niente da aspettare */
  allArrivo(fa: () => void, gia?: () => boolean) { if (this.arrivo <= this.t + 0.02) return false; this.attesi.push({ t: this.arrivo, fa, gia }); return true; }
  annullaInArrivo() { this.coda.length = 0; this.ninja.mostraTutti(); }
  lampo(x: number, y: number, z: number, colore: THREE.Color, forza: number, durata: number) { const l = this.luci.shift(); if (!l) return; l.luce.position.set(x, y, z); l.luce.color.copy(colore).multiplyScalar(1 / Math.max(colore.r, colore.g, colore.b)); l.da = this.t; l.durata = durata; l.forza = forza; this.luci.push(l); }

  polvere(x: number, z: number, quanti: number, spinta: number, su = 0.6) {
    const y = this.altezza(x, z) + 0.12;
    for (let i = 0; i < quanti; i++) { const a = caso(0, 6.28), v = spinta * caso(0.5, 1); this.particelle.nasce({ x, y, z, vx: Math.sin(a) * v, vy: caso(0.2, su), vz: Math.cos(a) * v, durata: caso(0.45, 1), colore: COLORI.terra, tipo: POLVERE, grandezza: caso(0.18, 0.42), freno: 3 }); }
  }
  scintille(x: number, y: number, z: number, dir: number, quanti: number, colore: THREE.Color, apertura = 1.1, forza = 7) {
    for (let i = 0; i < quanti; i++) { const a = dir + caso(-apertura, apertura), v = caso(forza * 0.35, forza); this.particelle.nasce({ x, y, z, vx: Math.sin(a) * v, vy: caso(-0.5, forza * 0.6), vz: Math.cos(a) * v, durata: caso(0.18, 0.5), colore, tipo: SCINTILLA, grandezza: caso(0.018, 0.036), peso: 14, freno: 2 }); }
  }
  /** il colpo è arrivato: stella, taglio nella direzione della lama, schegge, luce, fermo immagine */
  impatto(p: THREE.Vector3, dir: number, forte: boolean, colore = COLORI.oro, mio = true, taglio = true, alto = 1.6) { this.conGrado(mio ? this.gradoMio : 0, () => this.segna(p, dir, forte, colore, mio, taglio, alto)); }
  private gradoMio = 0; private quale = 0;
  private segna(p: THREE.Vector3, dir: number, forte: boolean, colore: THREE.Color, mio: boolean, taglio: boolean, alto: number) {
    const k = Math.max(0.6, Math.min(1.1, alto / 1.6)), delNinja = colore === TINTE_NINJA.acqua || colore === TINTE_NINJA.notte || colore === TINTE_ECLISSARIO.azzurro || colore === TINTE_ECLISSARIO.viola || colore === TINTE_SCIAMANA.arancio || colore === TINTE_SCIAMANA.saetta || colore === TINTE_SCIAMANA.oroChiaro, coda = delNinja ? colore : colore === DELLA_CLASSE.ninja[0] ? TINTE_NINJA.acqua : colore === DELLA_CLASSE.eclissario[0] ? TINTE_ECLISSARIO.viola : colore === DI_LUCE[0] ? TINTE_ECLISSARIO.azzurro : colore === DELLA_CLASSE.sciamana[0] ? TINTE_SCIAMANA.arancio : COLORI.brace; /* anche i colpi normali hanno l'orlo del loro colore, non arancio per tutti */ if (delNinja) colore = TINTE_NINJA.argento; // l'argento prende il colore del grado, l'orlo resta della Via
    let giro = mio ? this.giroLama() : caso(-0.7, 0.7); if (Math.abs(Math.sin(giro)) > 0.8) giro += this.quale++ % 2 ? 0.75 : -0.75; // mai una riga dritta in piedi: sembra una candela
    this.forme.nasce('stella', { x: p.x, y: p.y, z: p.z, raggio: forte ? 0.5 : 0.34, raggioFinale: forte ? 1.0 : 0.62, durata: forte ? 0.2 : 0.15, colore, colore2: coda });
    if (taglio) this.forme.nasce('taglio', { x: p.x, y: p.y, z: p.z, raggio: (forte ? 1.0 : 0.7) * k, raggioFinale: (forte ? 1.6 : 1.05) * k, durata: forte ? 0.22 : 0.15, colore, colore2: coda, giro });
    this.scintille(p.x, p.y, p.z, dir, forte ? 26 : 13, colore, 0.8, forte ? 10 : 7); this.scintille(p.x, p.y, p.z, dir, forte ? 8 : 3, coda, 2.2, 5);
    for (let i = 0; i < (forte ? 5 : 2); i++) this.particelle.nasce({ x: p.x, y: p.y, z: p.z, vx: Math.sin(dir) * caso(0.6, 2.4), vy: caso(0.2, 1), vz: Math.cos(dir) * caso(0.6, 2.4), durata: caso(0.3, 0.55), colore: COLORI.fumo, tipo: POLVERE, grandezza: caso(0.14, 0.3), freno: 4 });
    this.lampo(p.x + Math.sin(dir) * 0.9, p.y + 0.9, p.z + Math.cos(dir) * 0.9, colore, forte ? 2.1 : 1.3, forte ? 0.16 : 0.1); // la luce sta dietro al corpo: accende il contorno, non il pelo
    this.magia(p, dir, forte, coda, k);
    if (!mio) return; this.regia.scuoti(forte ? 0.55 : 0.18); this.regia.ferma(forte ? 0.075 : 0.035);
  }
  /** una magia che arriva si vede sul corpo colpito: il fuoco lo avvolge, il fulmine gli corre addosso, ombra e luce si rompono in schegge */
  private magia(p: THREE.Vector3, dir: number, forte: boolean, c: THREE.Color, k: number) {
    const S = TINTE_SCIAMANA, E = TINTE_ECLISSARIO, s = Math.sin(dir), co = Math.cos(dir), n = forte ? 9 : 5, P = this.particelle;
    if (c === S.oroChiaro) for (let i = 0; i < n + 3; i++) { /* la campana e la luce non bruciano: il corpo risuona e ne schizzano righe di luce corte, più un pulviscolo che sale */ const b = dir + caso(-1.7, 1.7), v = caso(1.6, 4.2), su = caso(-0.6, 2.2), riga = i % 3 > 0; P.nasce({ x: p.x + Math.sin(b) * 0.2 * k, y: p.y + caso(-0.3, 0.25) * k, z: p.z + Math.cos(b) * 0.2 * k, vx: Math.sin(b) * v * (riga ? 1 : 0.3), vy: riga ? su : caso(0.5, 1.2), vz: Math.cos(b) * v * (riga ? 1 : 0.3), durata: riga ? caso(0.14, 0.26) : caso(0.4, 0.7), colore: c, tipo: riga ? FILO : BRACE, grandezza: riga ? 0.05 * k : caso(0.025, 0.05) * k, ...(riga ? { giro: caso(0.18, 0.34) * k } : {}), freno: 3 }); }
    else if (c === S.arancio) for (let i = 0; i < n; i++) { const b = (i / n) * 6.283 + caso(-0.3, 0.3), r = caso(0.1, 0.42) * k; P.nasce({ x: p.x + Math.sin(b) * r, y: p.y - caso(0.15, 0.55) * k, z: p.z + Math.cos(b) * r, vx: s * 0.9 + Math.sin(b) * 0.5, vy: caso(0.5, 1.3), vz: co * 0.9 + Math.cos(b) * 0.5, durata: caso(0.3, forte ? 0.7 : 0.5), colore: c, tipo: FIAMMA, grandezza: caso(0.09, 0.16) * k * (forte ? 1.35 : 1), ritardo: caso(0, 0.08), freno: 2 }); }
    else if (c === S.saetta) for (let i = 0; i < n - 1; i++) { const b = caso(0, 6.283), v = caso(-0.6, 0.6), l = caso(0.5, 1) * k; P.nasce({ x: p.x + Math.sin(b) * l * 0.6, y: p.y + v * l * 0.7, z: p.z + Math.cos(b) * l * 0.6, vx: Math.sin(b), vy: v, vz: Math.cos(b), durata: caso(0.14, 0.26), colore: c, tipo: FULMINE, grandezza: 0.13 * k, giro: -l, ritardo: caso(0, 0.16) }); }
    else if (c === E.viola || c === E.azzurro) for (let i = 0; i < n; i++) { const b = dir + caso(-1.5, 1.5), v = caso(2.6, 6), su = caso(0.4, 3); P.nasce({ x: p.x + Math.sin(b) * 0.2, y: p.y + caso(-0.2, 0.2), z: p.z + Math.cos(b) * 0.2, vx: Math.sin(b) * v, vy: su, vz: Math.cos(b) * v, durata: caso(0.22, 0.42), colore: c, tipo: CRISTALLO, grandezza: caso(0.035, 0.06) * k, giro: caso(0.22, 0.42) * k, freno: 3 }); }
    else return;
    P.nasce({ x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0, durata: 0.16, colore: c, tipo: BRACE, grandezza: (forte ? 1.05 : 0.7) * k }); this.lampo(p.x - s * 0.7, p.y + 0.7, p.z - co * 0.7, c, forte ? 3.4 : 2, forte ? 0.22 : 0.15);
  }
  /** inclinazione della lama in movimento, vista dallo schermo */
  private giroLama() { const v = this.lamaV; const o = v.x * this.destra.x + v.z * this.destra.z; return Math.abs(o) + Math.abs(v.y) < 0.5 ? caso(-0.6, 0.6) : Math.atan2(v.y, o); }
  /** da che parte va la lama rispetto a chi guarda in quella direzione: -1 a sinistra, 1 a destra */
  versoLama(dir: number) { const v = this.lamaV, o = -v.x * Math.cos(dir) + v.z * Math.sin(dir); return Math.max(-1, Math.min(1, o / Math.max(1.5, v.length()))); }
  readonly destra = new THREE.Vector3(1, 0, 0); /** dove sta la camera: niente zolle a ridosso dell'obiettivo */ get occhio() { return this.detriti.occhio; }
  /** un corpo che cade: tonfo di polvere quando tocca terra */
  /** il corpo colpito striscia all'indietro: terra sotto le zampe, a sbuffi lungo la strada */
  trascina(x: number, z: number, dir: number, forza: number) { for (let k = 0; k < 4; k++) this.tra(k * 0.035, () => { const d = (forza * k) / 4; this.polvere(x + Math.sin(dir) * d, z + Math.cos(dir) * d, 4, 1.3 + forza * 0.5, 0.9); }); this.detriti.lancia(x, z, 4, 2.4, 2.6, 0.05, dir, 0.7); }
  caduta(x: number, z: number) { this.tra(0.42, () => { this.nuvola(x, z, 10, 2.6, 0.4); }); }
  /** il tallone frena dopo la corsa: terra spinta in avanti, bassa e larga; sull'erba fili e zolle */
  frenata(x: number, z: number, dir: number) {
    if (dalRuscello(x, z) < 1.9) return this.passo(x, z, true, dir); const s = Math.sin(dir), c = Math.cos(dir), px = x + s * 0.38, pz = z + c * 0.38, y = this.altezza(px, pz), terra = 1 - Math.min(1, pesiSuolo(px, pz)[0] * 1.6);
    for (let i = 0; i < Math.round(3 + 9 * terra); i++) { const l = caso(-0.6, 0.6), v = caso(0.7, 2.1); this.particelle.nasce({ x: px + c * l * 0.3, y: y + 0.05, z: pz - s * l * 0.3, vx: s * v + c * l, vy: caso(0.1, 0.5), vz: c * v - s * l, durata: caso(0.4, 0.95), colore: COLORI.terra, tipo: POLVERE, grandezza: caso(0.12, 0.3), freno: 4 }); }
    for (let i = 0; i < Math.round(6 * (1 - terra)); i++) this.particelle.nasce({ x: px, y: y + 0.06, z: pz, vx: s * caso(0.8, 2) + caso(-0.6, 0.6), vy: caso(0.9, 1.9), vz: c * caso(0.8, 2) + caso(-0.6, 0.6), durata: caso(0.35, 0.7), colore: i % 3 ? COLORI.foglia : COLORI.fogliaSecca, tipo: FOGLIA, grandezza: caso(0.012, 0.024), peso: 5, freno: 1 });
  }
  /** Mestieri e cavallo (personaggi/lavori.ts): zoccoli che battono, piccone sulla vena, esca nell'acqua, cavallo che arriva e che parte. Il punto è nel mondo. */
  lavoro(f: string, x: number, y: number, z: number, forza = 1, dir = 0) {
    const schizzi = (n: number, su: number, largo: number, anello: number) => { for (let i = 0; i < n; i++) { const b = caso(0, 6.28), v = caso(0.2, largo); this.particelle.nasce({ x: x + Math.sin(b) * 0.05, y: y + 0.03, z: z + Math.cos(b) * 0.05, vx: Math.sin(b) * v, vy: caso(su * 0.4, su), vz: Math.cos(b) * v, durata: caso(0.3, 0.65), colore: COLORI.goccia, tipo: i % 3 ? FOGLIA : POLVERE, grandezza: i % 3 ? caso(0.018, 0.036) : caso(0.13, 0.26), peso: 8.5 }); }
      for (let i = 0; i < 26; i++) { const b = (i / 26) * 6.283, v = anello * caso(0.9, 1.1); this.particelle.nasce({ x: x + Math.sin(b) * 0.06, y: y + 0.015, z: z + Math.cos(b) * 0.06, vx: Math.sin(b) * v, vy: 0, vz: Math.cos(b) * v, durata: caso(0.7, 1.0), colore: COLORI.goccia, tipo: POLVERE, grandezza: 0.075, freno: 1.2 }); } };
    if (f === 'zoccolo') { if (forza > 1.5) { this.nuvola(x, z, 14, 3.6, 0.5); this.detriti.lancia(x, z, 9, 3, 3.6, 0.06, dir, Math.PI, 0.3); this.forme.nasce('soffio', { x, y, z, raggio: 2.2, durata: 0.4, colore: COLORI.aria, colore2: COLORI.ariaScura }); this.regia.scuoti(0.35); return; }
      if (forza < 0.3) return; this.passo(x, z, true, dir); if (forza > 0.75) { this.passo(x, z, true, dir); if (Math.random() < 0.3) this.detriti.lancia(x, z, 1, 2.2, 2.4, 0.035, dir + Math.PI, 0.6); } }
    else if (f === 'cavallo_arriva' || f === 'cavallo_parte') { this.nuvola(x, z, 16, 2.4, 0.75); this.polvere(x, z, 8, 1.4, 1.4); for (let i = 0; i < 12; i++) { const b = caso(0, 6.28); this.particelle.nasce({ x: x + Math.sin(b) * caso(0.2, 0.8), y: y + caso(0.2, 1.5), z: z + Math.cos(b) * caso(0.2, 0.8), vx: Math.sin(b) * 0.5, vy: caso(0.3, 1), vz: Math.cos(b) * 0.5, durata: caso(0.4, 0.8), colore: COLORI.oro, tipo: SCINTILLA, grandezza: caso(0.010, 0.020), freno: 1.5 }); } }
    else if (f === 'piccone') { this.scintille(x, y, z, dir + Math.PI, 12, COLORI.oro, 1.0, 4.2); this.polvereA(x, y, z, 5); this.detriti.lancia(x, z, 3, 1.8, 2.6, 0.04, dir + Math.PI, 0.8, 0.1); this.lampo(x, y + 0.1, z, COLORI.brace, 2.2, 0.12); }
    else if (f === 'tuffo') schizzi(16, 2.0, 0.6, 0.5); else if (f === 'abbocca') schizzi(8, 1.3, 0.4, 0.36); else if (f === 'strappo') schizzi(40, 3.6, 1.3, 0.8);
    else if (f === 'raccolto') for (let i = 0; i < 5; i++) { const b = caso(0, 6.28); this.particelle.nasce({ x, y, z, vx: Math.sin(b) * 0.6, vy: caso(0.5, 1.2), vz: Math.cos(b) * 0.6, durata: caso(0.4, 0.8), colore: i % 2 ? COLORI.foglia : COLORI.fogliaSecca, tipo: FOGLIA, grandezza: caso(0.010, 0.020), peso: 4, freno: 1 }); }
  }
  /** polvere di pietra a mezz'aria, dove batte il ferro */
  private polvereA(x: number, y: number, z: number, quanti: number) { for (let i = 0; i < quanti; i++) { const a = caso(0, 6.28); this.particelle.nasce({ x, y, z, vx: Math.sin(a) * 0.5, vy: caso(0.1, 0.6), vz: Math.cos(a) * 0.5, durata: caso(0.35, 0.8), colore: COLORI.aria, tipo: POLVERE, grandezza: caso(0.10, 0.22), freno: 3 }); } }
  /** il passo racconta il terreno: terra che si alza bassa dal tallone, fili d'erba, schizzi nel ruscello */
  passo(x: number, z: number, corre = true, dir = 0) {
    const y = this.altezza(x, z), s = Math.sin(dir), c = Math.cos(dir), erba = pesiSuolo(x, z)[0], acqua = dalRuscello(x, z) < 1.9;
    if (acqua) { for (let i = 0; i < (corre ? 16 : 6); i++) { const b = caso(0, 6.28), v = caso(0.5, corre ? 1.9 : 0.8); this.particelle.nasce({ x: x + Math.sin(b) * 0.12, y: quotaRuscello(x) - 0.1, z: z + Math.cos(b) * 0.12, vx: Math.sin(b) * v + s * 0.8, vy: caso(0.8, corre ? 2.9 : 1.4), vz: Math.cos(b) * v + c * 0.8, durata: caso(0.3, 0.6), colore: COLORI.goccia, tipo: i % 4 ? FOGLIA : POLVERE, grandezza: i % 4 ? caso(0.010, 0.022) : caso(0.12, 0.2), peso: 8.5 }); } return; }
    if (!corre) return; const terra = 1 - Math.min(1, erba * 1.6);
    for (let i = 0; i < Math.round(6 * terra); i++) { const l = caso(-0.5, 0.5), v = caso(0.25, 0.9); this.particelle.nasce({ x: x - s * 0.12 + c * l * 0.3, y: y + 0.05, z: z - c * 0.12 - s * l * 0.3, vx: -s * v + c * l, vy: caso(0.08, 0.32), vz: -c * v - s * l, durata: caso(0.45, 0.95), colore: COLORI.terra, tipo: POLVERE, grandezza: caso(0.10, 0.24), freno: 3 }); }
    for (let i = 0; i < Math.round(3 * erba); i++) this.particelle.nasce({ x: x - s * 0.1 + caso(-0.1, 0.1), y: y + 0.08, z: z - c * 0.1 + caso(-0.1, 0.1), vx: -s * caso(0.5, 1.4) + caso(-0.4, 0.4), vy: caso(0.8, 1.7), vz: -c * caso(0.5, 1.4) + caso(-0.4, 0.4), durata: caso(0.35, 0.7), colore: Math.random() < 0.7 ? COLORI.foglia : COLORI.fogliaSecca, tipo: FOGLIA, grandezza: caso(0.012, 0.024), peso: 5, freno: 1 });
  }
  schivata(a: Autore) { if (a.energia) a.energia.grado = 0; this.polvere(a.pos.x, a.pos.z, 9, 1.8, 0.8); this.forme.nasce('soffio', { x: a.pos.x, y: a.pos.y, z: a.pos.z, raggio: 1.5, durata: 0.4, colore: COLORI.aria, colore2: COLORI.ariaScura }); a.energia?.striscia(COLORI.oro, COLORI.oroScuro, 0.24, 0.06); }

  private q = new THREE.Quaternion(); private m4 = new THREE.Matrix4(); private ax = new THREE.Vector3(); private ay = new THREE.Vector3(); private az = new THREE.Vector3(); private o = new THREE.Vector3();
  /** mezzaluna d'energia nel piano vero della lama; senza lama vera usa la direzione di chi colpisce */
  private mezzaluna(a: Autore, raggio: number, durata: number, colore: THREE.Color, colore2: THREE.Color, rolla: number, spinta = 0, largo = false) {
    const p = a.petto(); if (largo || !a.mio || this.lamaV.length() < 2) { this.forme.nasce('arco', { x: p.x, y: p.y - 0.1, z: p.z, dir: a.dir, raggio, raggioFinale: raggio * 1.15, durata, colore, colore2, inclina: 0.06, rolla }); return; }
    this.az.copy(this.lamaP).sub(this.lamaB).normalize(); this.az.lerp(this.o.set(Math.sin(a.dir), this.az.y * 0.5, Math.cos(a.dir)), 0.45).normalize(); this.ax.copy(this.lamaV).normalize(); this.ax.addScaledVector(this.az, -this.ax.dot(this.az)).normalize(); this.ay.crossVectors(this.az, this.ax);
    this.q.setFromRotationMatrix(this.m4.makeBasis(this.ax, this.ay, this.az)); this.forme.nasce('arco', { x: p.x, y: p.y, z: p.z, raggio, raggioFinale: raggio * 1.18, durata, colore, colore2, verso: this.q, vola: spinta ? this.o.set(Math.sin(a.dir) * spinta, 0, Math.cos(a.dir) * spinta) : undefined });
  }
  /** spaccatura accesa e, sotto, il solco scuro che resta */
  private spacca(x: number, z: number, dir: number, raggio: number, durata: number, colore: THREE.Color, colore2: THREE.Color, resta = 4.5) {
    const seme = caso(0, 10), y = this.altezza(x, z); this.forme.nasce('crepa', { x, y, z, dir, raggio, durata: resta, colore: COLORI.solco, colore2: COLORI.solco, seme }); this.forme.nasce('crepa', { x, y, z, dir, raggio, durata, colore, colore2, seme });
  }
  /** fumo di terra basso che scappa in cerchio e ci mette un po' a posarsi */
  private nuvola(x: number, z: number, quanti: number, forza: number, grande = 0.6) { for (let i = 0; i < quanti; i++) { const b = (i / quanti) * 6.283 + caso(-0.2, 0.2), v = forza * caso(0.6, 1); this.particelle.nasce({ x: x + Math.sin(b) * 0.4, y: this.altezza(x, z) + caso(0.1, 0.35), z: z + Math.cos(b) * 0.4, vx: Math.sin(b) * v, vy: caso(0.3, 1.1), vz: Math.cos(b) * v, durata: caso(0.7, 1.5), colore: Math.random() < 0.6 ? COLORI.terra : COLORI.fumo, tipo: POLVERE, grandezza: grande * caso(0.5, 1), freno: 3.2 }); } }
  /** braci risucchiate verso un punto: la carica */
  private raccogli(a: Autore, quanti: number, tempo: number, colore: THREE.Color, raggio = 2.4) { for (let i = 0; i < quanti; i++) { const b = caso(0, 6.28), r = raggio * caso(0.6, 1), alto = caso(-0.6, 1.2), T = caso(0.6, 1) * tempo; this.particelle.nasce({ x: a.pos.x + Math.sin(b) * r, y: a.pos.y + 1.1 + alto, z: a.pos.z + Math.cos(b) * r, vx: (-Math.sin(b) * r) / T, vy: -alto / T, vz: (-Math.cos(b) * r) / T, durata: T, colore, tipo: SCINTILLA, grandezza: caso(0.012, 0.026), ritardo: caso(0, tempo * 0.35) }); } }
  /** chi è della Via della Luce: il proprio eroe lo dicono i gradi, gli altri l'ultima magia che hanno fatto */ private chiari = new WeakSet<Autore>(); diLuce(a: Autore) { return a.classe === 'eclissario' && (this.chiari.has(a) || !!a.mio && !!a.grado?.('globo_vuoto') && !a.grado('balzo_infernale')); }
  private tinta(a: Autore, c: THREE.Color, c2: THREE.Color, forza = 1, durata = 0.24, lunga = 1.12) { (a.mio ? this.scia : this.nastri.get(a)?.scia)?.tinta(c, c2, forza, durata, lunga, this.g); }
  /** le lame degli altri giocatori vicini lasciano la stessa scia della nostra: tre nastri in tutto, a chi è più vicino */
  private o1 = new THREE.Vector3(); private o2 = new THREE.Vector3(); private o3 = new THREE.Vector3(); private q1 = new THREE.Quaternion(); private q2 = new THREE.Quaternion(); private riserva: Scia[] = []; private nastri = new Map<Autore, { scia: Scia; t: number; p: THREE.Vector3; b: THREE.Vector3 }>();
  altraLama(a: Autore, t: number, attiva: boolean, punta: THREE.Vector3, base: THREE.Vector3, coppia: Scia['coppia'] = null) {
    let q = this.nastri.get(a); if (!q) { for (const [k, v] of this.nastri) if (t - v.t > 0.5) { v.scia.spegni(); this.riserva.push(v.scia); this.nastri.delete(k); } const s = this.riserva.pop(); if (!s) return; this.nastri.set(a, q = { scia: s, t, p: punta.clone(), b: base.clone() }); }
    // la lama gira anche di un quarto di giro fra due fotogrammi: si percorre l'arco, non la corda
    const dt = t - q.t, da = this.o1.copy(q.p).sub(q.b), al = this.o2.copy(punta).sub(base), l0 = da.length(), l1 = al.length(), passi = dt > 0 && dt < 0.1 ? Math.max(1, Math.min(5, Math.ceil(da.angleTo(al) / 0.22))) : 1; this.q1.setFromUnitVectors(da.normalize(), al.normalize()); q.scia.attiva = attiva; q.scia.coppia = coppia;
    for (let k = 1; k <= passi; k++) { const u = k / passi; this.o3.copy(q.b).lerp(base, u); this.o2.copy(da).applyQuaternion(this.q2.identity().slerp(this.q1, u)).multiplyScalar(l0 + (l1 - l0) * u).add(this.o3); q.scia.aggiorna(t - dt * (1 - u), this.o2, this.o3); }
    q.t = t; q.p.copy(punta); q.b.copy(base);
  }
  private accendi(c: THREE.Color, c2: THREE.Color, durata: number, forza = 1) { this.lama.accendi(c, c2, durata, forza, this.g); }
  private avanti(a: Autore, d: number) { return [a.pos.x + Math.sin(a.dir) * d, a.pos.z + Math.cos(a.dir) * d] as const; }

  /** lama più lunga di un metro: lo spadone. Vale per la nostra e per quelle degli altri che si vedono */
  private lunga(a: Autore) { const q = this.nastri.get(a); return a.mio ? this.lamaP.distanceTo(this.lamaB) > 1.02 : !!q && q.p.distanceTo(q.b) > 1.02; }
  /** la punta dello spadone entra nella terra: zolle che si aprono intorno al ferro, sassi e terra che saltano, il solco che resta */
  private conficca(a: Autore) {
    const p = a.mio ? this.lamaP : this.nastri.get(a)!.p, x = p.x, z = p.z, s = Math.sin(a.dir), c = Math.cos(a.dir); this.spacca(x, z, a.dir, 2.3, 0.6, COLORI.oro, COLORI.brace, 3); a.energia?.scatta(COLORI.oro, COLORI.oroScuro, 0.3, 0.5); this.regia.scuoti(0.5);
    for (const [lato, av, g] of [[1, 0.05, 0.30], [-1, 0.1, 0.27], [1, -0.35, 0.22], [-1, -0.4, 0.2], [0.25, 0.4, 0.26]] as const) this.detriti.alza(x + c * lato * 0.24 + s * av, z - s * lato * 0.24 + c * av, a.dir + lato * 1.35, g, 0, 1.6);
    this.detriti.lancia(x, z, 14, 2.6, 5.2, 0.085, a.dir, Math.PI, 0.3); this.forme.nasce('soffio', { x, y: this.altezza(x, z), z, raggio: 1.8, durata: 0.36, colore: COLORI.aria, colore2: COLORI.ariaScura }); this.nuvola(x, z, 9, 2.6, 0.42);
    for (let i = 0; i < 16; i++) { const b = caso(0, 6.28), v = caso(0.3, 1.5); this.particelle.nasce({ x, y: this.altezza(x, z) + 0.05, z, vx: Math.sin(b) * v, vy: caso(2.2, 5), vz: Math.cos(b) * v, durata: caso(0.45, 0.85), colore: COLORI.terra, tipo: POLVERE, grandezza: caso(0.05, 0.14), peso: 9, freno: 0.6 }); }
  }

  // ---------------------------------------------------------------- colpi di base: leggeri, poi il finale pesa
  fendente(a: Autore, n: number, durata: number) {
    if (a.mio) { this.armaMia = a.arma; this.luceMia = this.diLuce(a); } const forte = n === 3 || n === 5, [chiaro, scuro] = coloriBase(a.classe, this.diLuce(a)); this.tinta(a, chiaro, scuro, forte ? 1.25 : 1, forte ? 0.34 : 0.26, forte ? 1.42 : 1.18); if (a.classe === 'sciamana') return this.sciamana.base(a, n, durata); if (n === 4) { const s = a.mio ? this.scia : this.nastri.get(a)?.scia; if (s) s.stretta = 0.42; }
    const rolla = [0.32, Math.PI - 0.28, 1.15, 0.12, Math.PI / 2][n - 1] ?? 0; if (n === 5) this.tra(durata * 0.45, () => { if (this.lunga(a)) this.conficca(a); });
    if (!a.mio && !this.nastri.has(a)) this.tra(durata * 0.28, () => this.mezzaluna(a, 2.2, 0.28, chiaro, scuro, rolla));
    this.tra(durata * 0.4, () => {
      const [x, z] = this.avanti(a, 1.2); this.polvere(x, z, forte ? 8 : 3, forte ? 2 : 1.1);
      if (forte) { this.forme.nasce('soffio', { x, y: a.pos.y, z, raggio: 1.7, durata: 0.36, colore: COLORI.aria, colore2: COLORI.ariaScura }); this.detriti.lancia(x, z, 4, 2.6, 3, 0.05, a.dir, 0.9); }
      if (n === 5 && !this.lunga(a) && !(a.mio && this.scia.coppia)) { // i due pugnali salgono: la terra non si spacca
         this.spacca(x, z, a.dir, 2, 0.7, chiaro, a.classe && a.classe !== 'guerriero' ? scuro : COLORI.brace, 2.6); a.energia?.scatta(chiaro, scuro, 0.3, 0.5); this.regia.scuoti(0.35); }
    });
  }

  // ---------------------------------------------------------------- Ruota della Tempesta: il vento gira con la lama, foglie e sassi gli vanno dietro
  ruotaTempesta(a: Autore, durata: number) {
    const raggio = 4; if (a.mio) this.accendi(COLORI.oro, COLORI.brace, durata * 0.95, 0.9);
    this.tinta(a, COLORI.oro, COLORI.brace, 1.2, 0.32, 1.9); a.energia?.avvolgi(COLORI.oro, COLORI.brace, durata, 0.7, 0.04, 0.02); this.raccogli(a, 18, durata * 0.2, COLORI.oro);
    this.forme.nasce('ruota', { x: a.pos.x, y: a.pos.y, z: a.pos.z, raggio, durata: durata * 0.88, ritardo: durata * 0.14, colore: COLORI.oro, colore2: COLORI.oroScuro });
    for (let k = 0; k < 3; k++) { const alto = 0.3 + k * 0.28; this.forme.nasce('arco', { x: a.pos.x, y: a.pos.y + alto, z: a.pos.z, dir: a.dir + k * 2.2, raggio: 2.5 + (k % 3) * 0.55, raggioFinale: 3.3 + (k % 3) * 0.5, durata: 0.36, ritardo: durata * (0.14 + k * 0.26), colore: k % 2 ? COLORI.aria : COLORI.oro, colore2: k % 2 ? COLORI.ariaScura : COLORI.oroScuro, inclina: caso(-0.2, 0.2), rolla: caso(-0.14, 0.14), giraAl: 15, segui: () => this.tmp.set(a.pos.x, a.pos.y + alto, a.pos.z) }); }
    for (let g = 0; g < 3; g++) this.tra(durata * (0.27 + g * 0.27), () => {
      this.regia.scuoti(0.25 + g * 0.18); if (g < 2) a.energia?.scatta(COLORI.oro, COLORI.oroScuro, 0.22, 0.3); this.detriti.lancia(a.pos.x, a.pos.z, 7, 4.5, 4.5, 0.08, 0, Math.PI, 3); this.forme.nasce('soffio', { x: a.pos.x, y: a.pos.y, z: a.pos.z, raggio: 4.4, durata: 0.42, colore: COLORI.aria, colore2: COLORI.ariaScura });
      for (let i = 0; i < 24; i++) { const b = caso(0, 6.28), r = caso(1.4, raggio), v = caso(4, 8); this.particelle.nasce({ x: a.pos.x + Math.sin(b) * r, y: a.pos.y + caso(0.1, 1.6), z: a.pos.z + Math.cos(b) * r, vx: Math.cos(b) * v - Math.sin(b) * 2, vy: caso(0.8, 3), vz: -Math.sin(b) * v - Math.cos(b) * 2, durata: caso(0.7, 1.5), colore: Math.random() < 0.5 ? COLORI.foglia : COLORI.fogliaSecca, tipo: FOGLIA, grandezza: caso(0.035, 0.08), peso: 1.6, freno: 1.4 }); }
      for (let i = 0; i < 12; i++) { const b = caso(0, 6.28); this.particelle.nasce({ x: a.pos.x + Math.sin(b) * 3, y: a.pos.y + 0.15, z: a.pos.z + Math.cos(b) * 3, vx: Math.cos(b) * 5, vy: 0.6, vz: -Math.sin(b) * 5, durata: caso(0.5, 1), colore: COLORI.terra, tipo: POLVERE, grandezza: caso(0.3, 0.6), freno: 2.4 }); }
      if (this.g >= 1) for (let k = 0; k < 1; k++) this.orbita(a.pos.x, a.pos.y + 0.7 + g * 0.35 + k * 0.3, a.pos.z, 2.9 + g * 0.35, 0.42, k ? COLORI.brace : COLORI.oro, COLORI.oroScuro, caso(-0.25, 0.25), caso(-0.25, 0.25), k * 0.05, () => this.tmp.set(a.pos.x, a.pos.y + 0.8 + g * 0.35, a.pos.z));
      if (g === 2) { for (let k = 0; k < 1 + Math.ceil(this.g / 2); k++) this.forme.nasce('orbita', { x: a.pos.x, y: a.pos.y + 0.12 + k * 0.13, z: a.pos.z, dir: k * 2.1, raggio: 4.1 - k * 0.25, raggioFinale: 0.9, durata: 0.5 + k * 0.05, colore: k % 2 ? COLORI.brace : COLORI.oro, colore2: COLORI.oroScuro, giraAl: 9, inclina: 0.05, seme: k / 5, segui: () => this.tmp.set(a.pos.x, a.pos.y + 0.12 + k * 0.13, a.pos.z) }); this.faville(a, a.pos.x, a.pos.z, 3.6, COLORI.oro); this.risucchio(a, 4.6); this.lampo(a.pos.x, a.pos.y + 0.3, a.pos.z, COLORI.oro, 7, 0.25); this.regia.scuoti(0.6); }
    });
  }
  /** l'ultimo giro tira verso il centro: polvere bassa e foglie corrono dentro a spirale, e i nemici con loro */
  private risucchio(a: Autore, raggio: number) {
    const tira = (quanti: number, tipo: number, T0: number, colore: () => THREE.Color, grande: [number, number], alto: [number, number]) => { for (let i = 0; i < quanti; i++) { const b = (i / quanti) * 6.283 + caso(-0.15, 0.15), r = raggio * caso(0.72, 1.12), T = T0 * caso(0.8, 1.15), x = a.pos.x + Math.sin(b) * r, z = a.pos.z + Math.cos(b) * r, v = (r * 0.86) / T, g = v * 0.5; this.particelle.nasce({ x, y: this.altezza(x, z) + caso(...alto), z, vx: -Math.sin(b) * v + Math.cos(b) * g, vy: tipo === FOGLIA ? caso(0.5, 1.6) : caso(0.05, 0.4), vz: -Math.cos(b) * v - Math.sin(b) * g, durata: T, colore: colore(), tipo, grandezza: caso(...grande), ritardo: caso(0, 0.14) }); } };
    tira(30, POLVERE, 0.42, () => (Math.random() < 0.6 ? COLORI.terra : COLORI.fumo), [0.22, 0.46], [0.08, 0.35]); tira(34, FOGLIA, 0.5, () => (Math.random() < 0.5 ? COLORI.foglia : COLORI.fogliaSecca), [0.045, 0.09], [0.15, 1.3]);
  }
  private tmp = new THREE.Vector3();

  // ---------------------------------------------------------------- Carica del Leone: si raccoglie, sparisce in uno scatto, schianta
  caricaLeone(a: Autore, durata: number) {
    const via = durata * 0.3, schianto = durata * 0.72; if (a.mio) this.accendi(COLORI.brace, COLORI.rosso, durata * 0.95, 0.9); this.raccogli(a, 26, via, COLORI.brace); a.energia?.avvolgi(COLORI.oro, COLORI.brace, durata * 1.1, 0.42, 0.05, 0.03); this.tinta(a, COLORI.brace, COLORI.rosso, 1.1, 0.3, 1.5);
    this.tra(via * 0.8, () => { this.nuvola(a.pos.x, a.pos.z, 16, 6, 0.6); this.forme.nasce('soffio', { x: a.pos.x, y: a.pos.y, z: a.pos.z, raggio: 2.6, durata: 0.4, colore: COLORI.aria, colore2: COLORI.ariaScura }); this.detriti.lancia(a.pos.x, a.pos.z, 8, 4, 4, 0.08, a.dir + Math.PI, 0.9); this.spacca(a.pos.x, a.pos.z, a.dir + Math.PI, 1.6, 0.6, COLORI.oro, COLORI.brace, 2.5); a.energia?.striscia(COLORI.oro, COLORI.brace, schianto - via * 0.8, 0.13); this.regia.scuoti(0.35);
      const s = Math.sin(a.dir), c = Math.cos(a.dir), corsa = schianto - via * 0.8, arrivo = this.t + corsa; let preda: Mira | null = null, cercata = false;
      // il guerriero carica dentro un leone di luce: allo schianto il leone prosegue, morde e si disfa in braci
      const k = 1.26 + this.g * 0.085; this.forme.nasce('testa', { x: a.pos.x, y: a.pos.y + 0.8 * k, z: a.pos.z, dir: a.dir, raggio: k * 0.82, raggioFinale: k, durata: corsa / 0.42, colore: COLORI.oro, colore2: COLORI.brace, segui: () => { const dopo = Math.max(0, this.t - arrivo), fuga = 1 - Math.exp(-dopo * 9); if (dopo > 0 && !cercata) { cercata = true; preda = a.mira?.(4.2, 0.9) ?? null; } const lontano = preda ? Math.max(0.6, Math.min(3.4, (preda.x - a.pos.x) * s + (preda.z - a.pos.z) * c - k * 0.95)) : 2.2, oltre = 1.05 + (lontano - 1.05) * fuga; return this.tmp.set(a.pos.x + s * oltre, a.pos.y + 0.8 * k + 0.12 * Math.sin(Math.min(1, Math.max(0, 1 - (arrivo - this.t) / 0.2)) * 3.14), a.pos.z + c * oltre); } }); });
    let orma = -1, ox = a.pos.x, oz = a.pos.z; for (let k = 0; k < 10; k++) this.tra(via + (schianto - via) * (k / 10), () => { this.polvere(a.pos.x, a.pos.z, 4, 1.6, 0.9); this.scintille(a.pos.x, a.pos.y + caso(0.3, 1.6), a.pos.z, a.dir + Math.PI, 5, COLORI.brace, 0.4, 7); if (orma < 0 || Math.hypot(a.pos.x - ox, a.pos.z - oz) > 1.05) { ox = a.pos.x; oz = a.pos.z; orma++; const l = orma % 2 ? 0.42 : -0.42; this.forme.nasce('impronta', { x: a.pos.x + Math.cos(a.dir) * l, y: a.pos.y, z: a.pos.z - Math.sin(a.dir) * l, dir: a.dir, raggio: 0.5, durata: 0.75, colore: COLORI.oro, colore2: COLORI.brace }); } });
    this.arrivo = this.t + schianto - 0.02;
    this.tra(schianto, () => {
      const [x, z] = this.avanti(a, 0.5), y = this.altezza(x, z), m = this.sul(a, 1.9, 4.2, 0.9), mx = m.x, mz = m.z; this.forme.nasce('stella', { x: mx, y: m.y + m.alto * 0.6, z: mz, raggio: 0.7, raggioFinale: 1.5, durata: 0.2, colore: COLORI.oro, colore2: COLORI.brace });
      this.forme.nasce('impronta', { x: mx, y: this.altezza(mx, mz), z: mz, dir: a.dir, raggio: 1.35 + this.g * 0.07, durata: 1.1, colore: COLORI.oroScuro, colore2: COLORI.brace }); if (this.g >= 2) this.spacca(x, z, a.dir, 3.2, 1.1, COLORI.oro, COLORI.brace); for (let k = 0; k < 5; k++) this.detriti.alza(mx + Math.sin(a.dir + (k - 2) * 0.5) * 1.35, mz + Math.cos(a.dir + (k - 2) * 0.5) * 1.35, a.dir + (k - 2) * 0.45, 0.24, k * 0.012, 1.6);
      this.detriti.lancia(x, z, 16, 7, 6, 0.12, a.dir, 0.9); this.faville(a, x, z, 2.4, COLORI.oro, 0.7); this.nuvola(x, z, 20, 7, 0.75); this.scintille(mx, m.y + m.alto * 0.5, mz, a.dir, 26, COLORI.oro, 1.1, 12); this.regia.scuoti(1.1); this.lampo(mx + Math.sin(a.dir), y + 1.5, mz + Math.cos(a.dir), COLORI.brace, 12, 0.3);
      const s = Math.sin(a.dir), c = Math.cos(a.dir), cx = mx - s * 0.5, cz = mz - c * 0.5; for (let i = 0; i < 26 + this.g * 16; i++) { const b = caso(0, 6.28), r = caso(0.5, 1.5), t0 = caso(0.12, 0.42); this.particelle.nasce({ x: cx + c * Math.cos(b) * r, y: y + 1.35 + Math.sin(b) * r * 0.85, z: cz - s * Math.cos(b) * r, vx: c * Math.cos(b) * 1.3 + s * 1.5, vy: Math.sin(b) * 0.9 + caso(0.4, 1.8), vz: -s * Math.cos(b) * 1.3 + c * 1.5, durata: caso(0.5, 1.3), colore: i % 3 ? COLORI.oro : COLORI.brace, tipo: BRACE, grandezza: caso(0.03, 0.075), freno: 1.6, ritardo: t0 }); }
      if (this.g >= 3) for (const lato of [-1, 1]) this.spacca(x, z, a.dir + lato * 0.5, 2.6, 1.2, COLORI.oro, COLORI.brace);
    });
  }

  // ---------------------------------------------------------------- Fendente del Sole: il sole sorge sotto i piedi, poi la terra si apre
  fendenteSole(a: Autore, durata: number) {
    this.tinta(a, COLORI.oro, COLORI.brace, 1.4, 0.36, this.lunga(a) ? 1.5 : 1.9); if (a.mio) { this.scia.brucia(true); this.accendi(COLORI.oro, COLORI.brace, durata * 0.66, 1.25); } a.energia?.avvolgi(COLORI.oro, COLORI.brace, durata * 0.95, 0.8, 0.08, 0.03); this.raccogli(a, 34, durata * 0.36, COLORI.oro, 3);
    this.forme.nasce('sole', { x: a.pos.x, y: a.pos.y, z: a.pos.z, dir: a.dir, raggio: 2.3, durata: durata * 0.66, colore: COLORI.oro, colore2: COLORI.brace });
    for (let i = 0; i < 30; i++) { const b = caso(0, 6.28), r = caso(0.7, 2.2); this.particelle.nasce({ x: a.pos.x + Math.sin(b) * r, y: a.pos.y + 0.1, z: a.pos.z + Math.cos(b) * r, vx: -Math.sin(b) * 0.8, vy: caso(1.5, 4.5), vz: -Math.cos(b) * 0.8, durata: caso(0.4, 0.9), colore: COLORI.oro, tipo: BRACE, grandezza: caso(0.03, 0.07), ritardo: caso(0, durata * 0.35) }); }
    this.lampo(a.pos.x, a.pos.y + 0.6, a.pos.z, COLORI.oro, 9, durata * 0.5); this.tra(durata * 0.15, () => this.detriti.lancia(a.pos.x, a.pos.z, 8, 0.6, 3.2, 0.06, 0, Math.PI, 1.8));
    this.tra(durata * 0.475, () => { if (!this.lunga(a)) this.mezzaluna(a, 3.4, 0.42, COLORI.oro, COLORI.brace, Math.PI / 2, 5); }); // lo spadone disegna già il suo arco
    this.tra(durata * 0.522, () => {
      const s = Math.sin(a.dir), c = Math.cos(a.dir), [px, pz] = this.avanti(a, 1.1), y = this.altezza(px, pz), m = this.sul(a, 3, 5.6, 0.87), mx = m.x, mz = m.z, md = Math.max(0.4, (mx - px) * s + (mz - pz) * c); if (a.mio && !this.accesi.has('lama_ardente')) this.scia.brucia(false);
      this.spacca(px, pz, a.dir, 6, 1.8, COLORI.oro, COLORI.brace, 6); this.forme.nasce('stella', { x: mx, y: m.y + m.alto * 0.5, z: mz, raggio: 0.8, raggioFinale: 1.7, durata: 0.2, colore: COLORI.oro, colore2: COLORI.brace });
      for (let k = 0; k < 4; k++) { const d = md + 1.95 + k * 0.85, x = px + s * d, z = pz + c * d; this.tra(k * 0.055, () => {
        const yy = this.altezza(x, z); this.forme.nasce('colonna', { x, y: yy, z, raggio: 0.55 + k * 0.14, raggioFinale: 0.9 + k * 0.2, alto: 4.6 - k * 0.7, durata: 0.8, colore: COLORI.oro, colore2: COLORI.brace }); this.polvere(x, z, 8, 3.4, 2.2); this.scintille(x, yy + 0.2, z, a.dir, 14, COLORI.oro, 3.1, 11); this.detriti.lancia(x, z, 7, 4, 7.5, 0.13);
        for (const lato of [-1, 1]) this.detriti.alza(x + c * lato * (0.35 + k * 0.2), z - s * lato * (0.35 + k * 0.2), a.dir + lato * 1.3, 0.22 + k * 0.06, 0, 2.2); this.regia.scuoti(0.35); }); }
      if (this.g >= 2) this.forme.nasce('raggiera', { x: a.pos.x, y: this.altezza(a.pos.x, a.pos.z), z: a.pos.z, dir: a.dir, raggio: 5.6, durata: 1.2, colore: COLORI.oro, colore2: COLORI.brace, fiore: RAGGIERA.fendente }); for (let k = 0; k < 1 + (this.g >= 3 ? 1 : 0); k++) this.forme.nasce('colonna', { x: mx + s, y: this.altezza(mx + s, mz + c), z: mz + c, raggio: 0.7 - k * 0.3, raggioFinale: 1.25 - k * 0.55 + this.g * 0.08, alto: 7 + this.g * 0.8, durata: 1.05, colore: COLORI.oro, colore2: COLORI.brace }); if (this.g >= 4) for (const lato of [-1, 1]) this.tra(0.16, () => this.spacca(px, pz, a.dir + lato * 0.62, 4.6, 1.8, COLORI.oro, COLORI.brace, 5)); this.faville(a, px, pz, 4.2, COLORI.oro, 0.85); this.nuvola(px, pz, 24, 8, 0.8); for (let i = 0; i < 34; i++) { const r = caso(0.3, 5.6), l = caso(-0.4, 0.4) * r, x = px + s * r + c * l, z = pz + c * r - s * l; this.particelle.nasce({ x, y: this.altezza(x, z) + 0.1, z, vx: caso(-0.4, 0.4), vy: caso(0.8, 3), vz: caso(-0.4, 0.4), durata: caso(0.9, 2.2), colore: COLORI.brace, tipo: BRACE, grandezza: caso(0.03, 0.08), ritardo: r * 0.03 }); }
      this.lampo(mx + s * 1.2, y + 2.4, mz + c * 1.2, COLORI.oro, 17, 0.45); this.regia.scuoti(1.4); this.regia.ferma(a.mio ? 0.07 : 0);
    });
  }

  /** un capo s'infuria: prima uno scoppio di braci dal petto, poi lingue e faville che gli salgono dalle spalle finché dura. alto = metri. A terra solo polvere: il rosso per terra vuol dire pericolo */
  furiaCapo(x: number, y: number, z: number, alto: number, primo = false) {
    const P = this.particelle, k = alto / 2, sparge = (n: number, forte: number) => { for (let i = 0; i < n; i++) { const b = caso(0, 6.28), r = caso(0.12, 0.34) * k, h = caso(0.42, 0.86) * alto; P.nasce({ x: x + Math.sin(b) * r, y: y + h, z: z + Math.cos(b) * r, vx: Math.sin(b) * caso(0.2, 1) * forte, vy: caso(0.9, 2.2) * (0.6 + 0.4 * forte), vz: Math.cos(b) * caso(0.2, 1) * forte, durata: caso(0.5, 1), colore: i % 3 ? COLORI.fiammaRossa : COLORI.oro, tipo: BRACE, grandezza: caso(0.03, 0.06) * k }); } };
    const lingue = (n: number, g: number) => { for (let i = 0; i < n; i++) { const b = caso(0, 6.28), r = caso(0.05, primo ? 0.2 : 0.34) * k; P.nasce({ x: x + Math.sin(b) * r, y: y + (primo ? caso(0.3, 0.68) : caso(0.45, 0.78)) * alto, z: z + Math.cos(b) * r, vx: 0, vy: caso(0.3, 0.7), vz: 0, durata: caso(0.28, 0.5), colore: i % 2 ? COLORI.fiammaRossa : COLORI.rosso, tipo: FIAMMA, grandezza: caso(0.07, 0.13) * k * g }); } };
    if (!primo) { sparge(2, 1); lingue(2, 1.35); if (Math.random() < 0.25) P.nasce({ x: x + caso(-0.3, 0.3) * k, y: y + alto * 0.7, z: z + caso(-0.3, 0.3) * k, vx: 0, vy: 0.7, vz: 0, durata: 1.3, colore: COLORI.solco, tipo: POLVERE, grandezza: 0.45 * k }); return; }
    sparge(46, 4.5); lingue(14, 1.9); for (let i = 0; i < 3; i++) this.tra(0.28 + i * 0.3, () => { sparge(14, 2.4); lingue(6, 1.4); });
    this.nuvola(x, z, 20, 6 * k, 0.6); this.detriti.lancia(x, z, 12, 2.2 * k, 4.2, 0.08, 0, Math.PI, 1.2 * k); this.lampo(x, y + alto * 0.7, z, COLORI.fiammaRossa, 12, 0.7); this.regia.scuoti(0.6);
  }
  furia(a: Autore, durata: number, rosso: boolean) {
    const suolo = COLORI.bracia, colore = rosso ? COLORI.rosso : COLORI.oro, colore2 = rosso ? COLORI.rossoScuro : COLORI.brace, fiamma = rosso ? COLORI.fiammaRossa : COLORI.oro, orlo = rosso ? COLORI.orloRosso : COLORI.brace; this.raccogli(a, 30, durata * 0.52, colore, 2.8);
    for (let k = 0; k < 3; k++) this.forme.nasce('orbita', { x: a.pos.x, y: a.pos.y + 0.25 + k * 0.42, z: a.pos.z, dir: k * 2, raggio: 1.7, raggioFinale: 0.85, durata: durata * 0.42, ritardo: durata * (0.14 + 0.03 * k), colore, colore2, giraAl: k % 2 ? 7 : -7, seme: k / 3 });
    for (let k = 0; k < 3; k++) this.tra(durata * (0.243 + k * 0.114), () => { this.regia.scuoti(0.1 + k * 0.09); a.energia?.avvolgi(colore, colore2, 0.24, 0.45 + k * 0.2, 0.03 + k * 0.02, 0.02); this.forme.nasce('aura', { x: a.pos.x, y: a.pos.y, z: a.pos.z, dir: a.dir, giro: 0.42 + k * 0.15 + this.g * 0.03, durata: 0.42, colore: fiamma, colore2: orlo, segui: () => a.pos }); this.lampo(a.pos.x, a.pos.y + 0.9, a.pos.z, suolo, 4 + k * 3, 0.2); for (let i = 0; i < 8 + k * 6; i++) { const b = caso(0, 6.28), r = caso(0.5, 1); this.particelle.nasce({ x: a.pos.x + Math.sin(b) * r, y: a.pos.y + 0.1, z: a.pos.z + Math.cos(b) * r, vx: -Math.sin(b) * 0.7, vy: caso(1.6, 3.6), vz: -Math.cos(b) * 0.7, durata: caso(0.3, 0.6), colore, tipo: BRACE, grandezza: caso(0.025, 0.055) }); } });
    this.tra(durata * 0.586, () => {
      a.energia?.lampo(colore, 0.12); a.energia?.avvolgi(colore, colore2, 1.5, 0.45, 0.05, 0.03); a.energia?.scatta(colore, colore2, 0.5, 0.7); const [x, z] = [a.pos.x, a.pos.z];
      for (let k = 0; k < (this.g >= 3 ? 2 : 1); k++) this.forme.nasce('aura', { x, y: a.pos.y, z, dir: a.dir + k * 0.25, giro: 0.76 + this.g * 0.19 + k * 0.35, durata: 1.35 + k * 0.15, ritardo: k * 0.1, colore: fiamma, colore2: orlo, segui: () => a.pos }); this.faville(a, x, z, 2.4, colore);
      const g = caso(0, 6); for (let k = 0; k < 3; k++) this.forme.nasce('crepa', { x, y: a.pos.y, z, dir: g + k * 2.09, raggio: 1.6, durata: 0.9, colore: COLORI.oroScuro, colore2: COLORI.solco }); this.detriti.lancia(x, z, 14, 2.4, 4.5, 0.08, 0, Math.PI, 1.6); this.nuvola(x, z, 18, 7, 0.6);
      this.lampo(x, a.pos.y + 1.2, z, suolo, 13, 0.5); this.regia.scuoti(0.75);
      for (let i = 0; i < 36; i++) { const b = caso(0, 6.28); this.particelle.nasce({ x: x + Math.sin(b) * 0.6, y: a.pos.y + caso(0, 1), z: z + Math.cos(b) * 0.6, vx: Math.sin(b) * caso(0.3, 2), vy: caso(1, 4.2), vz: Math.cos(b) * caso(0.3, 2), durata: caso(0.5, 1.5), colore, tipo: BRACE, grandezza: caso(0.03, 0.07), freno: 1 }); }
    });
  }

  /** un libro letto: riuscito, le pagine diventano una colonna di luce del grado raggiunto; fallito, si accartocciano in cenere grigia che cade */
  lettura(x: number, y: number, z: number, riuscito: boolean, grado: number) {
    const foglio = riuscito ? COLORI.oro : COLORI.fumo; for (let i = 0; i < 14; i++) { const b = (i / 14) * 6.283, v = riuscito ? 1.5 : 0.7; this.particelle.nasce({ x: x + Math.sin(b) * 0.45, y: y + 1.25, z: z + Math.cos(b) * 0.45, vx: Math.sin(b + 1.2) * v, vy: riuscito ? caso(1.2, 2.6) : caso(0.2, 0.9), vz: Math.cos(b + 1.2) * v, durata: caso(0.9, 1.5), colore: foglio, tipo: FOGLIA, grandezza: caso(0.07, 0.11), peso: riuscito ? -0.4 : 1.6, freno: 1.2 }); }
    if (!riuscito) { this.nuvola(x, z, 7, 1.1, 0.35); for (let i = 0; i < 12; i++) this.particelle.nasce({ x: x + caso(-0.3, 0.3), y: y + caso(1.1, 1.6), z: z + caso(-0.3, 0.3), vx: caso(-0.4, 0.4), vy: caso(0, 0.7), vz: caso(-0.4, 0.4), durata: caso(0.6, 1.2), colore: COLORI.goccia, tipo: POLVERE, grandezza: caso(0.1, 0.2), peso: 1.2, freno: 1.5 }); return; }
    this.conGrado(grado, () => { this.forme.nasce('colonna', { x, y, z, raggio: 0.75, raggioFinale: 0.9, alto: 3.4, durata: 1.1, colore: COLORI.oro, colore2: COLORI.brace }); for (let k = 0; k < 2; k++) this.forme.nasce('orbita', { x, y: y + 0.5 + k * 0.7, z, dir: k * 2, raggio: 0.7, raggioFinale: 1.2, durata: 1, ritardo: k * 0.14, colore: COLORI.oro, colore2: COLORI.brace, giraAl: k ? 6 : -6 }); this.forme.nasce('stella', { x, y: y + 1.35, z, raggio: 0.4, raggioFinale: 0.95, durata: 0.35, colore: COLORI.oro, colore2: COLORI.brace }); }); this.lampo(x, y + 1.4, z, COLORI.oro, 9, 0.5);
  }
  /** l'Anello del Giuramento si spezza al posto dell'oggetto: un cerchio d'oro si apre in schegge che cadono */
  anelloSpezzato(x: number, y: number, z: number) {
    this.forme.nasce('orbita', { x, y: y + 1.1, z, raggio: 0.35, raggioFinale: 1.35, durata: 0.5, colore: COLORI.oro, colore2: COLORI.oroScuro, giraAl: 5 }); this.forme.nasce('stella', { x, y: y + 1.1, z, raggio: 0.5, raggioFinale: 1.1, durata: 0.3, colore: COLORI.oro, colore2: COLORI.brace });
    this.tra(0.1, () => { for (let i = 0; i < 26; i++) { const b = (i / 26) * 6.283, v = caso(1.6, 3.2); this.particelle.nasce({ x: x + Math.sin(b) * 0.5, y: y + 1.1, z: z + Math.cos(b) * 0.5, vx: Math.sin(b) * v, vy: caso(0.6, 2.8), vz: Math.cos(b) * v, durata: caso(0.7, 1.2), colore: i % 3 ? COLORI.oro : COLORI.brace, tipo: i % 2 ? SCINTILLA : BRACE, grandezza: caso(0.03, 0.06), peso: 7, freno: 0.5 }); } }); this.lampo(x, y + 1.1, z, COLORI.oro, 10, 0.35);
  }

  /** la mano corre sul piatto della lama e il metallo prende fuoco dall'elsa alla punta */
  lamaArdente(a: Autore, durata: number) {
    this.raccogli(a, 22, durata * 0.3, COLORI.oro, 2.2); this.tinta(a, COLORI.oro, COLORI.brace, 1.2, 0.2, 1.2); if (a.mio) { this.tra(durata * 0.14, () => this.accendi(COLORI.oro, COLORI.brace, durata, 1.3)); }
    for (let k = 0; k < 10; k++) this.tra(durata * (0.14 + k * 0.021), () => { const q = a.mio ? this.o.copy(this.lamaB).lerp(this.lamaP, k / 9) : this.o.copy(a.petto()); this.scintille(q.x, q.y, q.z, a.dir, 5, COLORI.oro, 3.1, 3.5); });
    this.tra(durata * 0.364, () => { a.energia?.lampo(COLORI.oro, 0.1); a.energia?.avvolgi(COLORI.oro, COLORI.brace, 0.9, 0.6, 0.05, 0.02); const p = a.mio ? this.lamaP : a.petto(); this.forme.nasce('stella', { x: p.x, y: p.y, z: p.z, raggio: 0.5, raggioFinale: 1, durata: 0.28, colore: COLORI.oro, colore2: COLORI.brace }); this.lampo(p.x, p.y, p.z, COLORI.oro, 14, 0.4);  this.faville(a, a.pos.x, a.pos.z, 1.6, COLORI.oro); this.nuvola(a.pos.x, a.pos.z, 10, 3.5, 0.4); this.regia.scuoti(0.3); });
    // posa finale: la lama gocciola fuoco
    const gocce = 3 + this.g * 2; for (let k = 0; k < 16; k++) this.tra(durata * (0.42 + k * 0.045), () => { for (let i = 0; i < gocce; i++) { const q = a.mio ? this.o.copy(this.lamaB).lerp(this.lamaP, caso(0.25, 1)) : this.o.copy(a.petto()); this.particelle.nasce({ x: q.x, y: q.y, z: q.z, vx: caso(-0.35, 0.35), vy: caso(-0.4, 1.1), vz: caso(-0.35, 0.35), durata: caso(0.5, 1.1), colore: i % 2 ? COLORI.brace : COLORI.oro, tipo: BRACE, grandezza: caso(0.025, 0.06), peso: 4.2, freno: 0.6 }); } });
  }

  // ---------------------------------------------------------------- Via dello Scudo: bronzo, terra, peso
  spaccaguardia(a: Autore, durata: number) {
    this.tinta(a, COLORI.bronzo, COLORI.bronzoScuro, 1.3, 0.3, 1.5); this.raccogli(a, 12, durata * 0.26, COLORI.bronzo, 1.8);
    this.tra(durata * 0.316, () => { const colpiti = a.tutti?.(3.8, 1.3) ?? [], m = colpiti[0] ?? this.sul(a, 1.7, 3.8, 1.3), dal = Math.hypot(m.x - a.pos.x, m.z - a.pos.z), verso = Math.atan2(m.x - a.pos.x, m.z - a.pos.z), [x, z] = [m.x - Math.sin(verso) * 0.35, m.z - Math.cos(verso) * 0.35], mezzo = m.y + Math.max(0.55, m.alto * 0.55), R = Math.max(0.78, Math.min(1.7, m.alto * 0.8)) + this.g * 0.05; void dal; this.spacca(x, z, a.dir, 3.3, 1.5, COLORI.oro, COLORI.brace, 4.5); for (const lato of [-1, 1]) this.spacca(x, z, a.dir + lato * 0.62, 2.2, 1.2, COLORI.oro, COLORI.brace, 4); this.tra(0.22, () => this.nuvola(x + Math.sin(a.dir) * 0.8, z + Math.cos(a.dir) * 0.8, 9, 1.6, 0.8)); this.forme.nasce('stella', { x, y: mezzo, z, raggio: 0.7, raggioFinale: 1.4, durata: 0.22, colore: COLORI.bronzo, colore2: COLORI.bronzoScuro }); this.detriti.lancia(x, z, 14, 5, 5.5, 0.12, a.dir, 0.8); for (let k = 0; k < 4; k++) this.detriti.alza(x + Math.sin(a.dir) * k * 0.6 + Math.cos(a.dir) * (k % 2 ? 0.35 : -0.35), z + Math.cos(a.dir) * k * 0.6 - Math.sin(a.dir) * (k % 2 ? 0.35 : -0.35), a.dir, 0.2 + k * 0.05, k * 0.03, 1.5); this.nuvola(x, z, 14, 5, 0.6); this.faville(a, x, z, 1.8, COLORI.bronzo, 0.78); { const s = Math.sin(verso), c = Math.cos(verso); for (let k = 0; k < (this.g >= 3 ? 2 : 1); k++) this.forme.nasce('lastra', { x: x + s * 0.5 * k, y: mezzo + k * 0.12, z: z + c * 0.5 * k, dir: verso, inclina: 0.12, raggio: R + k * 0.2, raggioFinale: R * 1.02 + k * 0.2, durata: 0.8, ritardo: k * 0.09, colore: k ? COLORI.oro : COLORI.bronzo, colore2: COLORI.bronzoScuro, vola: this.o.set(s * 1.6, 0, c * 1.6) }); for (const q of colpiti.slice(1, 3)) { const v = Math.atan2(q.x - a.pos.x, q.z - a.pos.z), r = Math.max(0.42, Math.min(0.85, q.alto * 0.42)); this.forme.nasce('lastra', { x: q.x - Math.sin(v) * 0.35, y: q.y + Math.max(0.5, q.alto * 0.55), z: q.z - Math.cos(v) * 0.35, dir: v, inclina: 0.12, raggio: r, raggioFinale: r * 1.02, durata: 0.65, ritardo: 0.04, colore: COLORI.bronzo, colore2: COLORI.bronzoScuro, vola: this.o.set(Math.sin(v) * 1.6, 0, Math.cos(v) * 1.6) }); } } this.lampo(x - Math.sin(verso) * 0.4, mezzo + 0.9, z - Math.cos(verso) * 0.4, COLORI.bronzo, 9, 0.22); this.polvere(x, z, 10, 2.8, 1.2); this.scintille(x, mezzo, z, a.dir, 22, COLORI.oro, 1.2, 9); this.regia.scuoti(0.6); });
  }
  urloGuerra(a: Autore, durata: number) {
    this.raccogli(a, 20, durata * 0.27, COLORI.rosso, 2.6);
    this.tra(durata * 0.305, () => {
      const { x, z } = a.pos; a.energia?.avvolgi(COLORI.oro, COLORI.oroScuro, 0.9, 0.5, 0.05, 0.03);
      for (let k = 0; k < 3; k++) this.forme.nasce('onda', { x, y: a.pos.y, z, raggio: 5.4 - k * 0.7, durata: 0.75, ritardo: k * 0.13, colore: k ? COLORI.bronzo : COLORI.oro, colore2: COLORI.oroScuro });
      const s = Math.sin(a.dir), c = Math.cos(a.dir), m = this.sul(a, 4, 5.6, 1.6), verso = Math.atan2(m.x - x, m.z - z), vs = Math.sin(verso), vc = Math.cos(verso), lungo = Math.max(1.2, Math.hypot(m.x - x, m.z - z) - 0.5), giu = Math.max(-0.6, Math.min(0.2, (m.y + m.alto * 0.6 - a.pos.y - 1.5) / lungo)); for (let k = 0; k < 3; k++) this.tra(k * 0.13, () => { const b = a.petto(); this.forme.nasce('ruggito', { x: b.x + vs * 0.34, y: b.y + 0.22, z: b.z + vc * 0.34, dir: verso, raggio: 0.13, raggioFinale: 1.6 + this.g * 0.12 - k * 0.2, durata: 0.4, colore: k % 2 ? COLORI.bronzo : COLORI.oro, colore2: COLORI.oroScuro, inclina: -giu, vola: this.o.set(vs * 14, giu * 14, vc * 14) }); }); // tre anelli distanziati, dritti al petto di chi sta davanti
      this.faville(a, x, z, 4.6, COLORI.oro); this.nuvola(x, z, 30, 11, 0.55); this.detriti.lancia(x, z, 12, 5, 2.6, 0.07, 0, Math.PI, 2); this.lampo(x + s * 1.6, a.pos.y + 0.7, z + c * 1.6, COLORI.oro, 16, 0.35); this.regia.scuoti(1);
    });
  }
  pestoneSismico(a: Autore, durata: number) {
    a.energia?.avvolgi(COLORI.bronzo, COLORI.bronzoScuro, durata * 0.42, 0.7, 0.04, 0.04); this.raccogli(a, 18, durata * 0.36, COLORI.bronzo, 2);
    this.tra(durata * 0.421, () => {
      const [x, z] = this.avanti(a, 0.55), g = caso(0, 6.28); const quante = this.g >= 4 ? 6 : this.g >= 2 ? 5 : 3; for (let k = 0; k < quante; k++) this.spacca(x, z, g + (k * 6.283) / quante, k % 2 ? 4 : 4.6, 1.35, COLORI.oro, COLORI.brace, 6);
      this.forme.nasce('onda', { x, y: a.pos.y, z, raggio: 4.8, durata: 0.6, colore: COLORI.bronzo, colore2: COLORI.bronzoScuro }); this.forme.nasce('soffio', { x, y: a.pos.y, z, raggio: 6, durata: 0.5, colore: COLORI.aria, colore2: COLORI.ariaScura });
      for (let i = 0; i < 16; i++) { const b = (i / 16) * 6.283, r = i % 2 ? 1.5 : 2.9; this.detriti.alza(x + Math.sin(b) * r, z + Math.cos(b) * r, b, i % 2 ? 0.24 : 0.36, r * 0.035, 1.9); } this.detriti.lancia(x, z, 26, 5, 5.2, 0.13, 0, Math.PI, 2.5); this.nuvola(x, z, 34, 14, 0.7);
      for (let k = 0; k < (this.g >= 3 ? 14 : 0); k++) { const b = (k / 14) * 6.283 + 0.2; this.detriti.alza(x + Math.sin(b) * 4, z + Math.cos(b) * 4, b, 0.42, 0.13, 1.7); } this.faville(a, x, z, 4.3, COLORI.brace);
      this.lampo(x, a.pos.y + 0.5, z, COLORI.brace, 11, 0.35); this.regia.scuoti(1.5); this.regia.ferma(a.mio ? 0.06 : 0);
    });
  }
  affondoRuggente(a: Autore, durata: number) {
    this.tinta(a, COLORI.oro, COLORI.brace, 1.2, 0.2, 1.25); this.nuvola(a.pos.x, a.pos.z, 10, 4, 0.5); a.energia?.striscia(COLORI.oro, COLORI.rosso, durata * 0.65, 0.2);
    for (const [quando, rolla] of [[0.35, 0.6], [0.7, Math.PI - 0.6]] as const) this.tra(durata * quando, () => { const m = this.sul(a, 2, 4.6, 0.8), x = m.x, z = m.z, mezzo = m.y + Math.max(0.62, m.alto * 0.6), due = quando > 0.5; { const s = Math.sin(a.dir), c = Math.cos(a.dir), R = ((due ? 1.6 : 1.25) + this.g * 0.08) * (a.mio ? Math.max(0.78, Math.min(1.1, 0.55 + m.alto * 0.3)) : 0.68); for (let k = 0; k < (due && a.mio && this.g >= 3 ? 2 : 1); k++) this.forme.nasce('artigli', { x: x - s * 0.25, y: mezzo + R * 0.12, z: z - c * 0.25, dir: a.dir, inclina: -0.15, rolla: due ? -0.85 : 0.85, raggio: R + k * 0.3, raggioFinale: R * 1.12 + k * 0.3, durata: due ? 0.62 : 0.42, ritardo: k * 0.07, colore: k ? COLORI.brace : COLORI.oro, colore2: COLORI.rosso, vola: this.o.set(s * 3, 0, c * 3) }); } if (due) { const s = Math.sin(a.dir), c = Math.cos(a.dir); for (const lato of this.g === 1 ? [0] : [-0.5, 0, 0.5]) this.spacca(a.pos.x + Math.sin(a.dir + lato) * 1.1, a.pos.z + Math.cos(a.dir + lato) * 1.1, a.dir + lato * 0.75, 3.4, 0.9, COLORI.oro, COLORI.rosso, 3); this.forme.nasce('raggiera', { x: a.pos.x, y: this.altezza(a.pos.x, a.pos.z), z: a.pos.z, dir: a.dir, raggio: 5, durata: 1, colore: COLORI.oro, colore2: COLORI.rosso, fiore: RAGGIERA.affondo }); this.faville(a, x, z, 2.6, COLORI.oro, 0.78); } if (!a.mio) this.mezzaluna(a, due ? 3.0 : 2.5, 0.3, COLORI.oro, COLORI.rosso, rolla, 4, true); if (a.mio) this.accendi(COLORI.oro, COLORI.rosso, 0.3, 1); this.scintille(x, mezzo, z, a.dir, 16, COLORI.brace, 1.2, 9); this.polvere(x, z, 8, 3, 1); this.detriti.lancia(x, z, 6, 4, 3.4, 0.07, a.dir, 0.9); this.regia.scuoti(0.5); });
  }
  private manto(a: Autore, durata: number, colore: THREE.Color, colore2: THREE.Color, sale: boolean) {
    this.raccogli(a, sale ? 20 : 60, durata * (sale ? 0.6 : 0.45), colore, 2.4);
    if (sale) { // la linfa risale dalla terra fino alla spada piantata
      for (let k = 0; k < 6; k++) if (k < 4 + Math.min(2, this.g)) this.forme.nasce('radice', { x: a.pos.x, y: a.pos.y, z: a.pos.z, dir: a.dir + k * 1.047 + caso(-0.2, 0.2), raggio: 2.1 + this.g * 0.16, durata: durata * 1.15, ritardo: durata * (0.06 + k * 0.03), colore, colore2 }); a.energia?.avvolgi(colore, colore2, durata * 0.72, 0.75, 0.04, 0.03); this.lampo(a.pos.x, a.pos.y + 0.35, a.pos.z, colore, 6, durata * 0.65);
      for (let k = 0; k < 2; k++) this.forme.nasce('orbita', { x: a.pos.x, y: a.pos.y + 0.12 + k * 0.1, z: a.pos.z, dir: k * 3.1, raggio: 1.5, raggioFinale: 0.75, durata: durata * 0.42, ritardo: durata * (0.16 + k * 0.14), colore, colore2, giraAl: 5, seme: k / 2 });
      for (let i = 0; i < 40; i++) { const b = caso(0, 6.28), r = caso(0.3, 1.7), t0 = caso(0.15, 0.6) * durata; this.particelle.nasce({ x: a.pos.x + Math.sin(b) * r, y: a.pos.y + 0.05, z: a.pos.z + Math.cos(b) * r, vx: -Math.sin(b) * r * 0.7, vy: caso(0.5, 1.9), vz: -Math.cos(b) * r * 0.7, durata: caso(0.4, 0.9), colore, tipo: BRACE, grandezza: caso(0.025, 0.055), ritardo: t0 }); }
    } else { for (let k = 0; k < 6; k++) this.forme.nasce('orbita', { x: a.pos.x, y: a.pos.y + 0.15 + (k % 3) * 0.65, z: a.pos.z, dir: k * 2.1, raggio: 2.5 - (k % 3) * 0.3, raggioFinale: 0.55, durata: durata * 0.36, ritardo: durata * k * 0.045, colore, colore2, giraAl: 6, inclina: caso(-0.12, 0.12), seme: k / 6, segui: () => this.o.set(a.pos.x, a.pos.y + 0.15 + (k % 3) * 0.65, a.pos.z) }); a.energia?.avvolgi(colore, colore2, durata * 0.24, 0.6, 0.03, 0.02); this.tra(durata * 0.22, () => { a.energia?.metallo(colore, colore2, 1.9 + durata * 0.3, durata * 0.62); this.forme.nasce('onda', { x: a.pos.x, y: a.pos.y, z: a.pos.z, raggio: 1.7, durata: durata * 0.42, colore, colore2 }); for (let i = 0; i < 26; i++) { const b = caso(0, 6.28); this.particelle.nasce({ x: a.pos.x + Math.sin(b) * 0.45, y: a.pos.y + 0.05, z: a.pos.z + Math.cos(b) * 0.45, vx: 0, vy: caso(0.7, 2.2), vz: 0, durata: caso(0.35, 0.8), colore, tipo: BRACE, grandezza: caso(0.02, 0.05), ritardo: caso(0, durata * 0.28) }); } }); this.lampo(a.pos.x, a.pos.y + 0.35, a.pos.z, colore, 6, durata * 0.45); }
    this.tra(durata * (sale ? 0.671 : 0.52), () => {
      if (sale) a.energia?.avvolgi(colore, colore2, 1.6, 0.9, 0.07, 0.05); this.forme.nasce('soffio', { x: a.pos.x, y: a.pos.y, z: a.pos.z, raggio: 3, durata: 0.5, colore: sale ? colore : COLORI.aria, colore2: sale ? colore2 : COLORI.ariaScura }); if (!sale) this.forme.nasce('colonna', { x: a.pos.x, y: a.pos.y, z: a.pos.z, raggio: 0.8, raggioFinale: 1.2, alto: 1.2, durata: 0.9, colore, colore2, segui: () => a.pos });
      if (sale) for (let k = 0; k < 4; k++) this.forme.nasce('orbita', { x: a.pos.x, y: a.pos.y + 0.1, z: a.pos.z, dir: k * 1.7, raggio: 1.25, raggioFinale: 0.8, durata: 0.75, ritardo: k * 0.11, colore, colore2, giraAl: 5, vola: this.o.set(0, 4.2, 0), seme: k / 4 });
      else { if (this.g !== 1) this.forme.nasce('globo', { x: a.pos.x, y: a.pos.y + 1.1, z: a.pos.z, raggio: 0.7, raggioFinale: 1.55, durata: 0.8, colore, colore2 }); if (this.g >= 3) this.forme.nasce('globo', { x: a.pos.x, y: a.pos.y + 1.1, z: a.pos.z, raggio: 0.7, raggioFinale: 1.9, durata: 0.9, ritardo: 0.14, colore, colore2 }); }
      if (sale) this.forme.nasce('raggi', { x: a.pos.x, y: a.pos.y, z: a.pos.z, raggio: 0.85, raggioFinale: 1.1, alto: 2.2 + this.g * 0.4, durata: 1, colore, colore2 }); if (sale && this.g >= 2) this.forme.nasce('raggiera', { x: a.pos.x, y: a.pos.y, z: a.pos.z, dir: a.dir, raggio: 2.1 + this.g * 0.25, durata: 1.3, colore, colore2, fiore: RAGGIERA.spirito }); this.faville(a, a.pos.x, a.pos.z, 1.9, colore);
      if (sale && this.g >= 3) for (let i = 0; i < 30; i++) { const b = caso(0, 6.28), r = caso(0.5, 1.6); this.particelle.nasce({ x: a.pos.x + Math.sin(b) * r, y: a.pos.y + caso(0.1, 0.8), z: a.pos.z + Math.cos(b) * r, vx: Math.cos(b) * 1.6, vy: caso(1.2, 3), vz: -Math.sin(b) * 1.6, durata: caso(1, 2), colore, tipo: FOGLIA, grandezza: caso(0.04, 0.085), peso: 0.8, freno: 0.9 }); }
      this.lampo(a.pos.x + Math.sin(a.dir) * 0.5, a.pos.y + 0.45, a.pos.z + Math.cos(a.dir) * 0.5, colore, 11, 0.5); this.regia.scuoti(0.35); this.nuvola(a.pos.x, a.pos.z, 12, 4, 0.45);
      for (let i = 0; i < 34; i++) { const b = caso(0, 6.28), r = caso(0.4, 1.2); this.particelle.nasce({ x: a.pos.x + Math.sin(b) * r, y: a.pos.y + caso(0, 0.6), z: a.pos.z + Math.cos(b) * r, vx: Math.cos(b) * (sale ? 0.7 : 0.2), vy: sale ? caso(0.9, 2.8) : caso(0.2, 0.9), vz: -Math.sin(b) * (sale ? 0.7 : 0.2), durata: caso(0.8, 1.9), colore, tipo: BRACE, grandezza: caso(0.025, 0.06), freno: 0.4, ritardo: caso(0, 0.4) }); }
    });
  }

  /** una mossa qualunque, col nome della simulazione: propria o di un altro giocatore */
  mossa(id: string, a: Autore, durata: number) { const base = /^(?:base|attacco)\d$|^schegge_luce$/.test(id); this.conGrado(base ? (this.accesi.has('lama_ardente') && a.mio ? this.gradoLama : 0) : a.grado?.(id) ?? 1, () => { if (a.mio) { this.gradoMio = this.g; this.porto(a).ultimo.set(a.pos.x, 0, a.pos.z, a.dir); } this.fai(id, a, durata); }, a); }
  private gradoLama = 0;
  private fai(id: string, a: Autore, durata: number) {
    const base = id.match(/^(?:base|attacco)(\d)$/); if (base) return this.fendente(a, +base[1], durata);
    if (a.classe === 'eclissario') { if (id === 'schegge_luce' || DELLA_LUCE.has(id)) this.chiari.add(a); else if (id !== 'morso_ombra' && DEL_ECLISSARIO.has(id)) this.chiari.delete(a); }
    switch (id) {
      case 'schivata': return this.schivata(a);
      case 'schegge_luce': return void this.tra(Math.min(0.24, durata * 0.4), () => this.eclissario.schegge(a)); // il colpo base della Via della Luce: partono quando la lama arriva davanti
      case 'ruota_tempesta': return this.ruotaTempesta(a, durata);
      case 'carica_leone': return this.caricaLeone(a, durata);
      case 'fendente_sole': return this.fendenteSole(a, durata);
      case 'furia_guerriera': return this.furia(a, durata, true);
      case 'lama_ardente': return this.lamaArdente(a, durata);
      case 'colpo_spaccaguardia': return this.spaccaguardia(a, durata);
      case 'urlo_guerra': return this.urloGuerra(a, durata);
      case 'pestone_sismico': return this.pestoneSismico(a, durata);
      case 'affondo_ruggente': return this.affondoRuggente(a, durata);
      case 'pelle_bronzo': return this.manto(a, durata, COLORI.bronzo, COLORI.bronzoScuro, false);
      case 'spirito_indomito': return this.manto(a, durata, COLORI.vita, COLORI.vitaScura, true);
      default: this.ninja.fai(id, a) || this.eclissario.fai(id, a) || this.sciamana.fai(id, a);
    }
  }

  aggiorna(t: number, punta?: THREE.Vector3, base?: THREE.Vector3) {
    for (const q of this.nastri.values()) if (t - q.t > 0.1) q.scia.spegni();
    const dt = Math.max(0, t - this.t); this.t = t; if (this.attesi.length) { const tutti = this.attesi[0].t <= t, ora = this.attesi.filter((q) => tutti || q.gia?.()); if (tutti) this.arrivo = -9; if (ora.length) { const arrivo = this.arrivo; this.arrivo = -9; this.attesi = this.attesi.filter((q) => !ora.includes(q)); for (const q of ora) q.fa(); this.arrivo = arrivo; } } tempoEnergia(t); this.eclissario.aggiorna(t); this.porta(t); this.ninja.aggiorna(t, dt, punta, base, this.scia.coppia);
    if (punta && base) { if (dt > 0) this.lamaV.lerp(this.o.copy(punta).sub(this.lamaP).divideScalar(dt), 0.6); this.lamaP.copy(punta); this.lamaB.copy(base); }
    for (let i = this.coda.length - 1; i >= 0; i--) if (this.coda[i].t <= t) this.coda.splice(i, 1)[0].fa();
    this.particelle.aggiorna(t); this.forme.aggiorna(t); this.detriti.aggiorna(t, dt); if (punta && base) {
      this.scia.aggiorna(t, punta, base); this.lama.occhio.copy(this.occhio); this.lama.aggiorna(t, dt, punta, base); const tinta = this.lama.tinta;
      if (tinta && this.lama.viva > 0.25) for (this.braci += dt * 26 * this.lama.viva; this.braci >= 1; this.braci--) { const k = caso(0.15, 1), v = this.lamaV; this.particelle.nasce({ x: base.x + (punta.x - base.x) * k, y: base.y + (punta.y - base.y) * k, z: base.z + (punta.z - base.z) * k, vx: v.x * 0.06 * k + caso(-0.25, 0.25), vy: caso(0.2, 0.9), vz: v.z * 0.06 * k + caso(-0.25, 0.25), durata: caso(0.35, 0.8), colore: tinta, tipo: BRACE, grandezza: caso(0.012, 0.028), freno: 1 }); }
    }
    for (const l of this.luci) { const e = (t - l.da) / l.durata; l.luce.intensity = e < 1 ? l.forza * (1 - e) * (1 - e) : 0; }
  }
  /** per la preparazione iniziale: ogni disegno nasce prima della battaglia */
  mostraTutto(si: boolean) { this.forme.mostraTutto(si); this.detriti.mostra(si); if (si) this.scia.mesh.visible = this.lama.mesh.visible = true; }

  /** potenziamenti che restano addosso: si riconoscono da lontano, non coprono il personaggio */
  private accesi = new Set<string>(); private io: Portatore | null = null; private altri = new Map<number, Portatore>(); private vicini: Portatore[] = []; private scelta = -1;
  /** le mie aure */ private porto(a: Autore) { if (this.io?.a !== a) { this.io = portatore(a); for (const arte of this.magie) arte.io = this.io; } return this.io!; }
  /** un potenziamento che comincia o finisce addosso a un altro giocatore */
  aura(chi: number, id: string, attivo: boolean, a: Autore | null, grado = 1, /** secondi: se chi guarda non riceve la fine (era lontano), l'aura si spegne lo stesso */ durata = Infinity) { let p = this.altri.get(chi); if (attivo && a && this.magie.some((q) => q.aure.includes(id))) { if (!p) this.altri.set(chi, p = portatore(a, -1)); p.gradi.set(id, grado); this.scade.set(chi + id, { chi, id, a: this.adesso + durata + 0.6 }); } else if (p) { this.scade.delete(chi + id); p.gradi.delete(id); if (!p.gradi.size) this.via(chi); } }
  private scade = new Map<string, { chi: number; id: string; a: number }>(); private adesso = 0;
  /** un giocatore esce dalla vista */ via(chi: number) { for (const [k, q] of this.scade) if (q.chi === chi) this.scade.delete(k); const p = this.altri.get(chi); if (!p) return; this.altri.delete(chi); this.vicini = this.vicini.filter((q) => q !== p); }
  /** quattro volte al secondo: i posti vanno ai più vicini, entro 18 metri. In qualità bassa solo le mie, in media tre altri */
  private scegli(t: number) { if (t < this.scelta || !this.altri.size) return; this.scelta = t + 0.25; for (const q of this.scade.values()) if (t > q.a) this.aura(q.chi, q.id, false, null); const io = this.io?.a.pos ?? this.occhio, d = (p: Portatore) => Math.hypot(p.a.pos.x - io.x, p.a.pos.z - io.z), quanti = this.particelle.massimo < 200 ? 0 : this.particelle.massimo < 600 ? 3 : POSTI_AURA - 1; const ora = [...this.altri.values()].filter((p) => d(p) < 18).sort((x, y) => d(x) - d(y)).slice(0, quanti); for (const p of this.vicini) if (!ora.includes(p)) p.posto = -1; const liberi = [1, 2, 3, 4, 5, 6, 7].filter((n) => !ora.some((p) => p.posto === n)); for (const p of ora) if (p.posto < 1) { p.posto = liberi.shift()!; p.prossima.clear(); p.ultimo.set(p.a.pos.x, 0, p.a.pos.z, p.a.dir); } this.vicini = ora; }
  /** le aure stanno addosso a chi le porta: qui si dice dove sta e da che parte guarda, e ogni arte rifà i suoi pezzi */
  private porta(t: number) {
    this.adesso = t; this.scegli(t); const g = this.g; for (const arte of this.magie) arte.adesso(t); if (this.io) this.veste(this.io, true); for (const p of this.vicini) this.veste(p, false); this.g = g;
  }
  private veste(p: Portatore, mio: boolean) {
    const { a, ultimo: u } = p, x = a.pos.x, y = a.pos.y, z = a.pos.z, dx = x - u.x, dz = z - u.z, d = Math.hypot(dx, dz); if (d > 0.02) { if (d < 1) { const v = Math.atan2(dx, dz) - u.w; u.w += Math.atan2(Math.sin(v), Math.cos(v)) * 0.25; } u.x = x; u.z = z; } this.particelle.ancore.value[p.posto].set(x, y, z, u.w);
    for (const arte of this.magie) { arte.di = p; for (const id of arte.aure) { this.g = (mio ? a.grado?.(id) : p.gradi.get(id)) ?? 1; arte.aura(id, mio ? this.accesi.has(id) : p.gradi.has(id)); } arte.di = null; }
  }
  resta(id: string, attivo: boolean, a: Autore) {
    if (attivo) this.accesi.add(id); else this.accesi.delete(id); this.porto(a); const ha = (q: string) => this.accesi.has(q);
    if (id === 'lama_ardente') { this.lama.tieni(ha(id) ? { colore: COLORI.oro, colore2: COLORI.brace, forza: 0.85, grado: this.gradoLama = a.grado?.(id) ?? 1 } : null); this.scia.brucia(ha(id)); }
    const e = a.energia; if (!e) return; const gr = (q: string) => a.grado?.(q) ?? 1;
    if (ha('spirito_indomito')) e.tieni({ colore: COLORI.vita, colore2: COLORI.vitaScura, forza: 0.5, gonfia: 0.035, grado: gr('spirito_indomito') }); else if (ha('furia_guerriera')) e.tieni({ colore: COLORI.rosso, colore2: COLORI.rossoScuro, forza: 0.3, gonfia: 0.03, grado: gr('furia_guerriera') }); else if (ha('pelle_bronzo')) e.tieni({ colore: COLORI.bronzo, colore2: COLORI.bronzoScuro, forza: 0.5, gonfia: 0.006, pieno: 0.16, fiamma: 0.25, grado: gr('pelle_bronzo') }); else e.tieni(this.ninja.tiene(ha, gr, a) ?? this.eclissario.tiene(ha, gr) ?? this.sciamana.tiene(ha, gr) ?? this.canti.tiene(ha));
  }
}
