// La folla (docs/36): fino a 160 giocatori in cinque disegni. I corpi sono figure leggere nate dai modelli veri (tools/figure.mjs); i movimenti sono quelli veri, cotti una volta sola in una texture;
// i colori di regno, serie e grado usano lo stesso codice dei corpi veri. Chi merita un corpo vero lo decide gioco/altri.ts.
// PER AGGIUNGERE UNA CLASSE: una riga in CORPI (o in ARMI) di tools/figure.mjs. Qui non si tocca niente: la figura si trova per nome, con il modello della scheda.
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as clonaScheletro } from 'three/addons/utils/SkeletonUtils.js';
import type { Azione, SchedaEntita } from '@vaelora/protocol';
import { TINTE } from '../effetti/potenziamento.ts';
import { caricaModello } from '../grafica/carica.ts';
import { dopo } from '../grafica/dopo.ts';
import { soloOmbra } from '../grafica/ombra.ts';
import { legaOssa } from '../grafica/pigro.ts';
import type { Qualita } from '../grafica/qualita.ts';
import { CARNAGIONI, fattezzeBuone, TINTE_CAPELLI } from './fattezze.ts';
import { aspettoArma, caricaCorredo, corredoPer, type Corredo, type NomeCorredo } from './corredi.ts';
import { opaco } from './opaco.ts';
import { DA_QUI } from './tagli.ts';
import { vestiRegno } from './regno.ts';
import { aspettoDi, serieDi, tinge } from './vesti.ts';
import { ABITI, ABITO_FOLLA, chiaveAbito } from './tinte.ts';
import { corpoDi } from '../gioco/corpi.ts';

/** Quanto può costare la folla, qualità per qualità: qui si ritocca tutto.
 *  triangoli: per tutti gli altri giocatori, ombre comprese. veri: corpi veri quando c'è folla. pochi: fino a tanti giocatori attorno sono tutti veri. ombre: quante figure fanno ombra vera. effetti: abilità altrui accese insieme; colpi: segni di lama altrui al secondo. speciali: in sella, seduti, al lavoro. scena: tutto il quadro, il tetto da non passare */
export const FOLLA: Record<Qualita, { triangoli: number; /** triangoli garantiti alle figure anche se la scena è già pesante */ minimo: number; veri: number; pochi: number; ombre: number; effetti: number; colpi: number; speciali: number; scena: number; /** triangoli di tutto il quadro oltre cui i corpi veri dei vicini diminuiscono */ tetto: number; /** al massimo tanti triangoli per i corpi veri dei vicini */ corpi: number }> = {
  bassa: { triangoli: 25_000, minimo: 21_000, veri: 4, pochi: 2, ombre: 0, effetti: 2, colpi: 4, speciali: 1, scena: 195_000, tetto: 213_000, corpi: 30_000 },
  media: { triangoli: 74_000, minimo: 40_000, veri: 8, pochi: 4, ombre: 16, effetti: 4, colpi: 10, speciali: 2, scena: 488_000, tetto: 526_000, corpi: 60_000 },
  alta: { triangoli: 98_000, minimo: 34_000, veri: 10, pochi: 6, ombre: 40, effetti: 7, colpi: 20, speciali: 4, scena: 1_440_000, tetto: 1_486_000, corpi: 90_000 },
  ultra: { triangoli: 240_000, minimo: 120_000, veri: 14, pochi: 10, ombre: 90, effetti: 12, colpi: 40, speciali: 8, scena: 3_000_000, tetto: 3_200_000, corpi: 200_000 },
};
export const POSTI = 160;
/** corpo -> la sua figura con l'armatura pesante (tools/figure.mjs) */ export const PESANTE: Record<string, string | undefined> = { guerriero: 'pesante', guerriera: 'pesante_f', ninja: 'pesante_n', ninja_f: 'pesante_nf' };
/** fino a quanti metri i più vicini hanno il corpo vero */ export const VICINI = 14; /** da qui in giù chi è addosso alla camera sfuma via */ export const ADDOSSO = 2.1;
/** passaggio fra figura e corpo vero, secondi */ const RETINO = 0.22;

// ------------------------------------------------ chi ha la figura più ricca
export interface Voce { /** metri dalla camera */ d: number; /** triangoli dei livelli, dal più ricco */ costo: readonly number[]; /** livello di prima: chi ce l'ha già lo tiene più volentieri, così non balla */ prima: number }
/** metri entro cui ogni livello si nota, e quanto migliora chi lo guarda rispetto a quello sotto */ const FINO = [18, 25, 42], VALE = [0.5, 6, 8];
/** Il minimo a tutti, poi si sale da chi è più vicino finché il bilancio basta. Ritorna il livello di ognuno. */
export function ripartisci(voci: readonly Voce[], bilancio: number): number[] {
  const l = voci.map((v) => v.costo.length - 1); let resta = bilancio; for (const v of voci) resta -= v.costo[v.costo.length - 1]; const passi: { i: number; a: number; quanto: number; voto: number }[] = [];
  voci.forEach((v, i) => { for (let a = v.costo.length - 2; a >= 0; a--) { if (v.d > FINO[a]) continue; const quanto = v.costo[a] - v.costo[a + 1]; passi.push({ i, a, quanto, voto: (VALE[a] / (Math.max(1, v.d) ** 2 * Math.max(1, quanto))) * (v.prima <= a ? 1.3 : 1) }); } });
  passi.sort((p, q) => q.voto - p.voto); for (const p of passi) if (l[p.i] === p.a + 1 && p.quanto <= resta) { l[p.i] = p.a; resta -= p.quanto; } return l;
}

// ------------------------------------------------ i movimenti in texture
const RIGHE = 64, PIANI = 72, SALTA = /^(arresto|ferma)_|_(su|giu)$|^attacco\d[cfv]$|^morte2$/, PRIMA = ['fermo', 'guardia', 'corre', 'cammina', 'attacco1', 'attacco2', 'attacco3', 'attacco4', 'attacco5', 'colpito', 'caduta', 'morte', 'morte_b'];
interface Tratto { da: number; n: number; durata: number; giro: boolean }
export interface Posa { r0: number; r1: number; m: number }
/** Le mosse di ogni corredo, un fotogramma per riga e un osso ogni tre punti. Si cuociono dalle stesse clip dei corpi veri, un pezzetto per volta. */
class Mosse {
  readonly tela: THREE.DataArrayTexture; private dati: Uint16Array; private libera = 0; private tratti = new Map<string, Map<string, Tratto>>(); readonly corredi = new Map<string, Corredo>(); private inFila = new Set<string>();
  /** le due mani, per sapere dov'è la lama */ readonly mani = new Float32Array(RIGHE * PIANI * 12);
  constructor(private ossa: string[], private inverse: THREE.Matrix4[], private corpo: THREE.Object3D) { const w = ossa.length * 3; this.dati = new Uint16Array(w * RIGHE * PIANI * 4); this.tela = new THREE.DataArrayTexture(this.dati, w, RIGHE, PIANI); this.tela.type = THREE.HalfFloatType; this.tela.needsUpdate = true; }
  pronto(corredo: string) { return this.tratti.get(corredo)?.has('corre') ?? false; }
  /** le mosse da usare adesso: quelle della sua arma o, finché non sono arrivate, quelle della sciabola, o le prime che ci sono. Meglio una posa non sua per un attimo che nessun corpo. null = ancora nessuna */ quali(corredo: string): string | null { if (this.pronto(corredo)) return corredo; if (this.pronto('sciabola')) return 'sciabola'; for (const k of this.tratti.keys()) if (this.pronto(k)) return k; return null; }
  /** chiede le mosse di un'arma; ripetere non costa niente */
  chiedi(nome: NomeCorredo) { if (this.inFila.has(nome)) return; this.inFila.add(nome); dopo(async () => { const c = this.corredi.get(nome) ?? (nome === 'sciabola' ? undefined : await caricaCorredo(nome)); if (c) await this.cuoci(c); }, true); }
  private async cuoci(c: Corredo) {
    this.corredi.set(c.nome, c); const qui = new Map<string, Tratto>(), corpo = clonaScheletro(this.corpo), misto = new THREE.AnimationMixer(corpo), ossa = this.ossa.map((n) => corpo.getObjectByName(n)!), destra = this.ossa.indexOf('presa_r'), mz = new THREE.Matrix4(), giro = new THREE.Matrix4(), w = this.ossa.length * 3; this.tratti.set(c.nome, qui);
    const nomi = [...c.clip.keys()].filter((n) => !SALTA.test(n)).sort((a, b) => (PRIMA.indexOf(a) + 1 || 99) - (PRIMA.indexOf(b) + 1 || 99)); let t0 = performance.now();
    for (const nome of nomi) {
      const k = c.clip.get(nome)!, durata = k.sopra.duration, ciclo = /^(fermo|guardia|cammina|corre)$/.test(nome), n = Math.max(2, Math.ceil(durata * (nome === 'fermo' || nome === 'guardia' ? 8 : 24)) + 1); if (this.libera + n > RIGHE * PIANI) { console.warn('folla: non c\'è più posto per', c.nome, nome); break; }
      const da = this.libera; this.libera += n; const a = [misto.clipAction(k.sotto), misto.clipAction(k.sopra)]; for (const x of a) { x.reset(); x.setLoop(THREE.LoopRepeat, Infinity); x.play(); }
      // a riposo il ferro gira nella presa, come nel corpo vero
      const p = nome === 'fermo' ? c.piatto[0] : nome === 'cammina' ? c.piatto[1] : nome === 'corre' ? c.piatto[2] : nome === 'guardia' ? c.piatto[3] : 0; giro.makeRotationY(p).setPosition(0, -(c.scorre ?? 0), -0.007).multiply(mz.makeTranslation(0, c.scorre ?? 0, 0.007));
      for (let i = 0; i < n; i++) {
        for (const x of a) x.time = Math.min(durata * 0.9995, (i / (n - 1)) * durata); misto.update(0); corpo.updateMatrixWorld(true); const r = da + i;
        ossa.forEach((o, j) => { mz.copy(o.matrixWorld); if (j === destra) mz.multiply(giro); mz.multiply(this.inverse[j]); const e = mz.elements, q = (r * w + j * 3) * 4; for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) { const v = e[x * 4 + y]; this.dati[q + y * 4 + x] = THREE.DataUtils.toHalfFloat(v); if (j === destra) this.mani[r * 12 + y * 4 + x] = v; } });
        if (performance.now() - t0 > 3) { await new Promise((f) => setTimeout(f, 12)); t0 = performance.now(); }
      }
      for (const x of a) { x.stop(); misto.uncacheAction(x.getClip()); } for (let z = Math.floor(da / RIGHE); z <= Math.floor((da + n - 1) / RIGHE); z++) this.tela.addLayerUpdate(z); this.tela.needsUpdate = true;
      await new Promise((f) => setTimeout(f, 16)); t0 = performance.now(); qui.set(nome, { da, n, durata, giro: ciclo }); // si usa solo quando la scheda video ce l'ha
    }
    misto.uncacheRoot(corpo);
  }
  ha(corredo: string, nome: string) { return this.tratti.get(corredo)?.has(nome) ?? false; }
  /** le righe da mostrare a un dato secondo della mossa */
  posa(corredo: string, nome: string, t: number, su: Posa): Posa { const c = this.tratti.get(this.quali(corredo) ?? corredo), q = c?.get(nome) ?? c?.get('guardia') ?? c?.get('fermo'); if (!q) { su.r0 = su.r1 = su.m = 0; return su; } let u = q.giro ? (t / q.durata) % 1 : Math.min(1, t / q.durata); if (u < 0) u += 1; const f = u * (q.n - 1), i = Math.min(q.n - 2, Math.floor(f)); su.r0 = q.da + i; su.r1 = q.da + i + 1; su.m = f - i; return su; }
  /** dov'è un osso nella posa di adesso (testa, petto); coordinate della figura */
  osso(nome: string, f: Figura, v: THREE.Vector3) {
    const j = this.ossa.indexOf(nome); if (j < 0) return false; let p = this.riposi.get(nome); if (!p) this.riposi.set(nome, (p = new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(this.inverse[j]).invert()))); const w = this.ossa.length * 3;
    const riga = (r: number, k: number, o: number[]) => { const q = (r * w + j * 3) * 4; for (let y = 0; y < 3; y++) { let s = 0; for (let x = 0; x < 4; x++) s += THREE.DataUtils.fromHalfFloat(this.dati[q + y * 4 + x]) * (x < 3 ? p!.getComponent(x) : 1); o[y] += s * k; } }, o = [0, 0, 0], k = f.sopra;
    riga(f.a.r0, (1 - f.a.m) * (1 - k), o); if (f.a.m > 0) riga(f.a.r1, f.a.m * (1 - k), o); if (k > 0) riga(f.b, k, o); v.set(o[0], o[1], o[2]); return true;
  }
  private riposi = new Map<string, THREE.Vector3>();
  durata(corredo: string, nome: string) { return this.tratti.get(this.quali(corredo) ?? corredo)?.get(nome)?.durata ?? 1; }
  get usate() { return this.libera; }
}

/** con che arma nasce chi non ha la sciabola (come `base` in personaggi/index.ts) */ const NASCE_CON: Record<string, NomeCorredo> = { ninja: 'pugnali', ninja_f: 'pugnali', eclissario: 'spada_luna', eclissario_f: 'spada_luna', sciamana: 'ventaglio', sciamana_f: 'ventaglio' };
// ------------------------------------------------ una figura: che cosa sta facendo
export interface Corso { nome: string; t: number; durata: number; scala: number; fine: number; soloSopra: boolean }
/** Stato di un giocatore visto da lontano: le stesse regole del corpo vero (personaggi/index.ts), senza passi, molle e inerzia. Gira sempre, anche quando in scena c'è il corpo vero: così il cambio trova la posa giusta. */
export class Figura {
  corredo: NomeCorredo = 'sciabola'; /** quale ferro si vede: quello della serie, se ha una figura sua (tools/figure.mjs) */ ferro = 'sciabola'; forma = 'guerriero'; serie = -1; /** la tinta del vestito nelle prime serie (tinte.ts): classe|serie, vuoto = com'è nato */ abito = ''; regno = 0; nemico = 0; piuArma = 0; piuArmatura = 0; tinta = 0; pelle = 0; /** bersaglio o chi ci colpisce: non sfuma mai */ tieni = false; readonly matrice = new THREE.Matrix4();
  corso: Corso | null = null; base: 'fermo' | 'guardia' | 'cammina' | 'corre' = 'fermo'; fase = Math.random(); t = Math.random() * 7; guardia = 0; azione: Azione = 'fermo'; vel = 0;
  /** 0..1: quanto si vede, a puntini */ velo = 0; meta = 1; livello = 3; posto = -1; vista = true; ombra = false; distanza = 99; lampo = 0;
  readonly a: Posa = { r0: 0, r1: 0, m: 0 }; b = 0; sotto = 0; sopra = 0; private cala = 0; private prima = '';
  constructor(private mosse: () => Mosse | null) {}
  /** a mani vuote (MANO in index.ts) */ disarmato = false;
  /** il suo corredo ha questa mossa? */ sa(id: string) { return !this.disarmato && !!this.mosse()?.corredi.get(this.corredo)?.mosse[id]; }
  vesti(s: Pick<SchedaEntita, 'modello' | 'corpo' | 'aspetto' | 'regno' | 'fattezze'>, corpi: readonly string[]) { ({ tinta: this.tinta, pelle: this.pelle } = fattezzeBuone(s.fattezze)); const serie = aspettoDi(s.aspetto?.armatura), corpo = corpoDi(s.modello, s.corpo, corpi), ferro = s.aspetto?.arma ?? 'mano'; this.disarmato = !!s.aspetto && ferro === 'mano'; this.corredo = corredoPer(NASCE_CON[corpo] ?? 'sciabola', ferro === 'mano' ? undefined : ferro); this.ferro = (ferro === 'mano' ? null : aspettoArma(ferro))?.file ?? this.corredo; const armata = serie === null ? undefined : PESANTE[corpo]; this.forma = armata && (!corpi.length || corpi.includes(armata)) ? armata : corpo; this.serie = this.forma === corpo ? -1 : serie!; const s1 = serieDi(s.aspetto?.armatura); this.abito = s1 !== null && (serie === null || this.forma !== corpo) ? chiaveAbito(corpo, s1) : ''; this.regno = s.regno === 'umbrar' ? 1 : 0; const g = (n?: number) => Math.max(0, Math.min(9, Math.floor(n ?? 0))); this.piuArma = g(s.aspetto?.piuArma); this.piuArmatura = g(s.aspetto?.piuArmatura); }
  stato(azione: Azione, vel: number) {
    const prima = this.azione; this.azione = azione; this.vel = vel; if (azione === prima) return; const giu = this.corso?.nome === 'caduta' && this.corso.t < this.corso.durata * 0.7;
    if (azione === 'a_terra') this.mossa('caduta', 0); else if (azione === 'morto') { if (!giu) this.mossa('morte', 0); } else if ((prima === 'morto' || prima === 'a_terra') && this.corso?.nome.startsWith('morte')) this.corso = null;
    if (azione === 'colpito') this.mossa('colpito', 0); else if (azione === 'schiva') this.mossa('schivata', 0);
  }
  mossa(id: string, durata: number) {
    id = id.replace(/^(attacco\d)[cfv]$/, '$1'); if (/^(sale|scende)$/.test(id)) return; const m = this.mosse()?.corredi.get(this.corredo)?.mosse ?? this.mosse()?.corredi.get('sciabola')?.mosse; if (!m) return; const nome = m[id] ? id : id === 'schiva' ? 'schivata' : 'attacco1', dati = m[nome], d = durata > 0 ? durata : dati.durata, c = this.corso; if (c && ((c.nome === nome && c.t < 0.06) || (/^(morte|caduta)$/.test(c.nome) && /^colpito/.test(nome)))) return;
    this.corso = { nome, t: 0, durata: d, scala: d / dati.durata, fine: d + ((dati.coda ?? 0) * d) / dati.durata, soloSopra: this.vel > 2.6 && /^attacco|^colpito/.test(nome) }; if (!/^(morte(_b)?|saluto|salto)$/.test(nome)) this.guardia = 5;
  }
  colpito(forte: boolean) { this.lampo = 1; const c = this.corso; if (c && !/^(colpito|saluto)/.test(c.nome) && c.t < c.durata) return; if (c && /^colpito/.test(c.nome) && c.t < 0.16) return; this.mossa(forte ? 'colpito_forte' : 'colpito', 0); }
  aggiorna(dt: number) {
    const m = this.mosse(); this.t += dt; this.guardia = Math.max(0, this.guardia - dt); this.lampo = Math.max(0, this.lampo - dt * 6); const v = this.vel, c = this.corso; this.fase = (this.fase + (dt * (v > 2.6 ? Math.max(0.55, v / 6.2) / 0.667 : Math.max(0.5, v / 1.55)))) % 1;
    if (c) { c.t += dt; if (c.nome === 'caduta' && c.t < c.durata * 0.62 && (this.azione === 'a_terra' || this.azione === 'morto')) c.t = Math.min(c.t, c.durata * 0.55); else if (c.nome.startsWith('morte')) c.t = Math.min(c.t, c.fine); else if (c.t >= c.fine || (c.soloSopra ? c.t > c.durata * 0.86 : v > 1.5 && v < 9 && c.t > c.durata * 0.7)) { this.corso = null; this.t = 0; } }
    this.base = v > 2.6 ? 'corre' : v > 0.25 ? 'cammina' : this.guardia > 0 ? 'guardia' : 'fermo'; if (!m) return;
    const k = this.corso, meta = k && !k.soloSopra ? k.nome : this.base, bassa = Math.min(dt * 8, 1);
    if (meta !== this.prima) { if (this.prima) { this.b = this.a.m > 0.5 ? this.a.r1 : this.a.r0; this.sotto = this.sopra = 1; this.cala = meta === 'fermo' || meta === 'guardia' ? 5 : 8.5; } this.prima = meta; } // la posa di prima si spegne in un decimo o due
    if (k && !k.soloSopra) m.posa(this.corredo, k.nome, k.t / k.scala, this.a); else m.posa(this.corredo, this.base, this.base === 'cammina' || this.base === 'corre' ? this.fase * m.durata(this.corredo, this.base) : this.t, this.a);
    if (k?.soloSopra) { const q = m.posa(this.corredo, k.nome, k.t / k.scala, colpo); this.b = q.m > 0.5 ? q.r1 : q.r0; this.sopra = Math.min(1, this.sopra + bassa); this.sotto = 0; } else { this.sotto = Math.max(0, this.sotto - dt * this.cala); this.sopra = Math.max(0, this.sopra - dt * this.cala); }
  }
}
const NIENTE = [0, 0, 0, 0], colpo: Posa = { r0: 0, r1: 0, m: 0 };

// ------------------------------------------------ il disegno
const VERTICI = `attribute vec2 aOssa; attribute float aPeso; uniform highp sampler2DArray fMosse; uniform highp sampler2D fDati; uniform vec3 fSole; flat varying vec4 vUno; flat varying vec4 vDue; flat varying vec3 vTre;
mat3x4 fRiga(int r, int o) { return mat3x4(texelFetch(fMosse, ivec3(o, r & 63, r >> 6), 0), texelFetch(fMosse, ivec3(o + 1, r & 63, r >> 6), 0), texelFetch(fMosse, ivec3(o + 2, r & 63, r >> 6), 0)); }
mat3x4 fOsso(float osso, vec4 p, vec4 q) { int o = int(osso + .5), c = o * 3; mat3x4 m = fRiga(int(p.x), c); if (p.z > .01) m = m * (1. - p.z) + fRiga(int(p.y), c) * p.z; float w = GAMBE ? p.w : q.y; if (w > .01) m = m * (1. - w) + fRiga(int(q.x), c) * w; return m; }
`;
/** all'inizio di main: le ossa di questo vertice */
const OSSA_ORA = `#include <batching_vertex>
int fId = int(getIndirectIndex(gl_DrawID)), fF = fId / 2; vec4 fP = texelFetch(fDati, ivec2(0, fF), 0), fQ = texelFetch(fDati, ivec2(1, fF), 0); vUno = texelFetch(fDati, ivec2(2, fF), 0); vDue = vec4(fQ.zw, texelFetch(fDati, ivec2(3, fF), 0).x, (fId & 1) == 1 ? 1. : TESTA ? -1. : 0.); vTre = texelFetch(fDati, ivec2(3, fF), 0).yzw; // volto e capelli non cambiano mai col grado
mat3x4 fM = fOsso(aOssa.x, fP, fQ); if (aPeso < .99) fM = fM * aPeso + fOsso(aOssa.y, fP, fQ) * (1. - aPeso);`;
const COLORE = `uniform highp sampler2D fTinte; uniform vec3 fVivo[6]; uniform vec4 fCapelli[6]; vec4 fAbito; int fClasse; bool fNudo; uniform vec3 fPelle[4]; flat varying vec4 vUno; flat varying vec4 vDue; flat varying vec3 vTre;\n`;
const INIZIO = `{ float c_ = mod(vTre.z, 2.) > .5 ? vDue.x : min(vDue.x, smoothstep(1., 1.8, length(vViewPosition))); /* chi è addosso alla camera sfuma via */ if (c_ < .999 && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) >= c_) discard; int s = abs(vDue.w) > .5 ? 0 : int(abs(vDue.y) + .5); /* volto, capelli e arma senza tinta */
  vOro[0] = texelFetch(fTinte, ivec2(0, s), 0); vOro[1] = texelFetch(fTinte, ivec2(1, s), 0); vPia[0] = texelFetch(fTinte, ivec2(2, s), 0); vPia[1] = texelFetch(fTinte, ivec2(3, s), 0); vSto[0] = texelFetch(fTinte, ivec2(4, s), 0); vSto[1] = texelFetch(fTinte, ivec2(5, s), 0); vPat = texelFetch(fTinte, ivec2(6, s), 0); vec4 m8 = texelFetch(fTinte, ivec2(8, s), 0); vMat = m8.xy; vAlza = m8.z; fClasse = int(abs(m8.w) + .5); fNudo = s == 0 || m8.w > .5; fAbito = texelFetch(fTinte, ivec2(9, s), 0); vPat.a *= .85 * (1. - .85 * smoothstep(5.5, 7., vUno.w)); // la forgia lucida: il verderame se ne va
  cambiaRegno = vUno.x; filoRegno = mix(FILO_S, FILO_U, vUno.x); forzaRegno = vUno.y * .55; }
`;
/** capelli e pelle scelti alla nascita, con le regole di fattezze.ts: dove sono i capelli lo dice il rosso dell'immagine, sulla testa */
const VISO = `if (vDue.w < .5) { vec3 q = diffuseColor.rgb; float l = dot(q, vec3(.2126, .7152, .0722)), rg = q.r / max(q.g, 1e-4), gb = q.g / max(q.b, 1e-4), z = texture2D(metalnessMap, vMetalnessMapUv).r, h = vDue.w < -.5 ? smoothstep(.35, .65, z) * smoothstep(.13, .07, l) * smoothstep(3.6, 2.6, rg) : 0.; vec4 c = fCapelli[int(vTre.x + .5)];
  diffuseColor.rgb = mix(q, c.rgb * clamp(pow(l / .03, .6), .3, 1.5), h * c.a); diffuseColor.rgb *= mix(vec3(1.), fPelle[int(vTre.y + .5)], smoothstep(1.25, 1.5, rg) * smoothstep(3.2, 2.5, rg) * smoothstep(1.02, 1.12, gb) * smoothstep(2.1, 1.8, gb) * smoothstep(.035, .08, l) * (1. - h) * (vDue.w < -.5 || fNudo ? 1. : 1. - smoothstep(.3, .7, z))); }
`;
const glsl = (c: THREE.Color) => `vec3(${[c.r, c.g, c.b].map((v) => v.toFixed(3)).join(', ')})`;
/** il grado: metallo più chiaro e liscio, poi il filo di luce da +7, nero e oro a +9 */
const GRADO = `{ float g = vDue.w > .5 ? vUno.z : vDue.w < -.5 ? 0. : vUno.w, k = clamp(g / 8., 0., 1.), luce = dot(diffuseColor.rgb, vec3(.2126, .7152, .0722)); vec3 met = mix(diffuseColor.rgb, diffuseColor.rgb * (vDue.w > .5 ? 1.45 : 1.05) + (vDue.w > .5 ? .08 : .025) * (.4 + luce) * mix(vec3(1.), min(diffuseColor.rgb / max(luce, .01), vec3(2.5)), .8), k); diffuseColor.rgb = mix(diffuseColor.rgb, met, metalnessFactor); if (vDue.w < .5) { float m_ = smoothstep(.05, .5, metalnessFactor); if (g > 7.5 && g < 8.5) diffuseColor.rgb *= mix(vec3(1.), vec3(.5, .56, .66), m_); /* argento inciso: metà è ombra */ if (vTre.z > 1.5 && vDue.w > -.5) { diffuseColor.rgb = max(vec3(0.), mix(vec3(luce), diffuseColor.rgb, 1.2)) * mix(vec3(1.), g > 7.5 ? vec3(.85) : vec3(.5, .42, .37), m_); metalnessFactor *= .35; } } /* da lontano le lamiere spianate prendevano tutto il cielo: gambe bianche e grigie */ if (vDue.w > .5) { diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., 1.02, 1.05) * (luce * 1.7 + .06), .75 * k * metalnessFactor); metalnessFactor *= .55; } /* la lama prende il sole: tutta specchio, da figura, restava bruna */ roughnessFactor = max(roughnessFactor * (1. - .35 * k * metalnessFactor), mix(.5, .34, k)); /* facce grandi e piatte: troppo lisce diventano specchi */
  if (g > 8.5) { vec3 vivo = fVivo[vUno.x > .5 ? 5 : 2], fregio = mix(${glsl(TINTE.solenne[9].fregio)}, ${glsl(TINTE.umbrar[9].fregio)}, vUno.x) * .5; float metallo = vDue.w > .5 ? 1. : smoothstep(.3, .6, metalnessFactor), cresta = smoothstep(.42, .85, luce) * (vDue.w > .5 ? .6 : 1.); /* come il corpo vero: smalto quasi nero e rosso scuro (viola per Umbrar), metallo prezioso solo sulle creste; i panni si scuriscono */
    vec3 smalto = mix(luce * vec3(.30, .26, .25) + .004, vivo * (.09 + .9 * min(luce, .35)), vDue.w > .5 ? .2 : .62), panno = mix(luce * vec3(.42, .35, .33) + .002, vivo * (luce * .9 + .006), .45); diffuseColor.rgb = mix(panno, mix(smalto, fregio * (.25 + luce), max(cresta * .7, tOro * .75 * step(vDue.w, .5))), metallo); } }
#include <emissivemap_fragment>
{ float g = vDue.w > .5 ? vUno.z : vDue.w < -.5 ? 0. : vUno.w; if (g > 6.5) { float orlo = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition))); int i = int(g + .5) - 7 + (vUno.x > .5 ? 3 : 0); float luce_ = dot(diffuseColor.rgb, vec3(.2126, .7152, .0722)); totalEmissiveRadiance += fVivo[i] * ((g > 8.5 ? (vDue.w > .5 ? .5 : .75) : .5) * pow(orlo, g > 8.5 ? 4. : 3.) * (vDue.w > .5 ? 1.3 : metalnessFactor * (vTre.z > 1.5 ? .4 : 1.))); if (g < 8.5) totalEmissiveRadiance += (g > 7.5 ? (fVivo[i] + 1.) * .045 : min(diffuseColor.rgb * .35, vec3(.3))) * tOro * (vTre.z > 1.5 ? .3 : 1.); else if (vDue.w < .5) totalEmissiveRadiance += fVivo[i] * (.05 + .38 * tOro) * smoothstep(.02, .2, luce_); } totalEmissiveRadiance += vec3(1., .62, .28) * vDue.z * .5 * pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 3.); }`;

const ALONE_V = `attribute vec4 iA; attribute vec4 iB; attribute vec4 iC; varying vec2 vQ; varying vec4 vC;
void main() { vec3 a = iA.xyz, b = iB.xyz, asse = normalize(b - a), verso = normalize(cross(asse, cameraPosition - a)); vec3 p = mix(a - asse * iA.w, b + asse * iA.w, uv.y) + verso * (uv.x - .5) * 2. * iA.w; vQ = uv; vC = vec4(iC.rgb, iB.w); vQ = vec2(uv.x * 2. - 1., uv.y); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
const ALONE_F = `uniform float t; varying vec2 vQ; varying vec4 vC; void main() { float lato = 1. - abs(vQ.x), capo = smoothstep(0., .16, vQ.y) * smoothstep(1., .84, vQ.y), s = fract(t * .55 + vC.a * 7.3), corre = exp(-pow((vQ.y - s * 1.3 + .15) * 11., 2.)); float f = (pow(lato, 3.) * .34 + pow(lato, 7.) * corre * 1.3) * capo; gl_FragColor = vec4(vC.rgb * f, 0.); }`;

interface Forma { id: number[]; /** triangoli dei quattro livelli */ costo: number[]; ombra: number[] }
interface Arma extends Forma { base: THREE.Vector3; punta: THREE.Vector3 }
const m0 = new THREE.Matrix4(), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), su = new THREE.Vector3(0, 1, 0), q0 = new THREE.Quaternion(), s0 = new THREE.Vector3(), nero = new THREE.Color();

/** dove finisce un punto dell'arma: fra la posa di adesso (ra) e quella che si spegne (rb), quanto dice k */
const porta = (m: Float32Array, ra: number, rb: number, k: number, p: THREE.Vector3, su: THREE.Vector3) => { const q = 1 - k; return su.set((m[ra] * p.x + m[ra + 1] * p.y + m[ra + 2] * p.z + m[ra + 3]) * q + (m[rb] * p.x + m[rb + 1] * p.y + m[rb + 2] * p.z + m[rb + 3]) * k, (m[ra + 4] * p.x + m[ra + 5] * p.y + m[ra + 6] * p.z + m[ra + 7]) * q + (m[rb + 4] * p.x + m[rb + 5] * p.y + m[rb + 6] * p.z + m[rb + 7]) * k, (m[ra + 8] * p.x + m[ra + 9] * p.y + m[ra + 10] * p.z + m[ra + 11]) * q + (m[rb + 8] * p.x + m[rb + 9] * p.y + m[rb + 10] * p.z + m[rb + 11]) * k); };

export class Folla {
  readonly radice = new THREE.Group(); pronta = false; mosse: Mosse | null = null; readonly tutte = new Set<Figura>(); private libere = Array.from({ length: POSTI }, (_, i) => POSTI - 1 - i);
  private corpi!: THREE.BatchedMesh; private ombre!: THREE.BatchedMesh; private macchie!: THREE.InstancedMesh; private aloni!: THREE.Mesh; private forme = new Map<string, Forma>(); private armi = new Map<string, Arma>(); private dati = new Float32Array(POSTI * 16); private tDati!: THREE.DataTexture; private serie = new Map<number | string, number>(); private iA!: THREE.InstancedBufferAttribute; private iB!: THREE.InstancedBufferAttribute; private iC!: THREE.InstancedBufferAttribute; private uAlone = { t: { value: 0 } }; private uSole = { value: new THREE.Vector3(0, 1, 0) }; private caricando: Promise<void> | null = null; private riprova = 0;
  constructor(readonly qualita: Qualita, private sole: () => THREE.Vector3, private altezza: (x: number, z: number) => number, private veri?: readonly string[]) { this.radice.name = 'folla'; this.radice.matrixAutoUpdate = false; }

  /** Scarica le figure e prepara il disegno, una volta sola. manichino: un corpo di Guerriero, per le ossa (uguali per tutti) e per le mosse della sciabola. */
  carica(manichino: () => Promise<{ corredo: Corredo; corpo: THREE.Object3D }>, prepara?: (o: THREE.Object3D) => Promise<unknown>) {
    if (!this.caricando && performance.now() < this.riprova) return; return (this.caricando ??= (async () => {
      const [f, magri] = await Promise.all([caricaModello('/modelli/leggeri/personaggi/folla.glb'), fetch('/modelli/leggeri/personaggi/snelli.bin').then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null)]); await MeshoptDecoder.ready; if (magri) this.leggiSnelli(magri); const maglie: THREE.SkinnedMesh[] = []; f.scene.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) maglie.push(o as THREE.SkinnedMesh); }); if (!maglie.length) throw new Error('figure vuote');
      const sk = maglie[0].skeleton, ossa = sk.bones.map((b) => b.name), man = await manichino(); this.mosse = new Mosse(ossa, sk.boneInverses, man.corpo); this.mosse.corredi.set(man.corredo.nome, man.corredo); this.costruisci(maglie, ossa);
      this.radice.visible = true; await prepara?.(this.radice); this.mosse.chiedi(man.corredo.nome); this.pronta = true;
    })().catch((e) => { this.caricando = null; this.riprova = performance.now() + 8000; console.warn('folla: figure non ancora pronte', e); }));
  }
  private magri = new Map<string, THREE.BufferAttribute>(); private snelle = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
  private leggiSnelli(b: ArrayBuffer) { const l = new DataView(b).getUint32(0, true); let o = 4 + l; for (const { k, n, b: lungo } of JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, l))) as { k: string; n: number; b: number }[]) { const v = new Uint16Array(n); MeshoptDecoder.decodeGltfBuffer(new Uint8Array(v.buffer), n, 2, new Uint8Array(b, o, lungo), 'TRIANGLES'); this.magri.set(k, new THREE.BufferAttribute(v, 1)); o += lungo; } }
  /** la stessa forma con meno triangoli (stessi punti, stesse immagini, stesso volto), se c'è: per i corpi veri in mezzo alla folla */
  snella(g: THREE.BufferGeometry): THREE.BufferGeometry {
    let r = this.snelle.get(g); if (r) return r; const da = g.userData[DA_QUI] as number | undefined, I = g.index; let i = I && this.magri.get(da === undefined ? `${I.count}:${g.attributes.position.count}` : `taglio:${da}:${g.userData.puntiInteri}`); r = g;
    if (I && i && da !== undefined) { const v = Array.from(i.array as Uint16Array); for (let k = 0; k < I.count; k += 3) if (I.getX(k) >= da) v.push(I.getX(k), I.getX(k + 1), I.getX(k + 2)); i = new THREE.BufferAttribute(new (I.array.constructor as Uint16ArrayConstructor)(v), 1); } // il corpo ridotto, più i capelli del suo taglio
    if (i) { r = new THREE.BufferGeometry(); r.setIndex(i); for (const k of Object.keys(g.attributes)) r.setAttribute(k, g.attributes[k]); r.userData = g.userData; r.boundingSphere = g.boundingSphere; r.boundingBox = g.boundingBox; this.snelle.set(r, r); } this.snelle.set(g, r); return r;
  }
  /** i corpi che hanno una figura, tra quelli che il gioco sa vestire per davvero: figura e corpo vero sono sempre la stessa persona */ nomi: readonly string[] = [];

  private costruisci(maglie: THREE.SkinnedMesh[], ossa: string[]) {
    const vertici = maglie.reduce((s, m) => s + m.geometry.attributes.position.count, 0), indici = maglie.reduce((s, m) => s + m.geometry.index!.count, 0), veste = maglie[0].material as THREE.MeshStandardMaterial, gambe = ossa.map((o, i) => (/^(pelvis|thigh|calf|foot|ball)/.test(o) ? i : -1)).filter((i) => i >= 0).map((i) => `o == ${i}`).join(' || ');
    this.gambe = gambe; this.tDati = new THREE.DataTexture(this.dati, 4, POSTI, THREE.RGBAFormat, THREE.FloatType); const tinte = this.tinte(veste);
    const muove = (s: { vertexShader: string; uniforms: Record<string, THREE.IUniform> }) => { Object.assign(s.uniforms, { fMosse: { value: this.mosse!.tela }, fDati: { value: this.tDati }, fSole: this.uSole }); s.vertexShader = VERTICI.replace('GAMBE', `(${gambe})`) + s.vertexShader.replace('#include <batching_vertex>', OSSA_ORA.replace('TESTA', `(int(aOssa.x + .5) == ${ossa.indexOf('head')} || int(aOssa.x + .5) == ${ossa.indexOf('neck_01')})`)).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = vec4(objectNormal, 0.) * fM;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = vec4(transformed, 1.) * fM;').replace('#include <shadowmap_vertex>', '#ifdef USE_SHADOWMAP\nworldPosition.xyz += fSole * .55; // l\'ombra degli altri sì, la propria no: è più grossa del corpo\n#endif\n#include <shadowmap_vertex>'); };
    const m = new THREE.MeshStandardMaterial({ map: veste.map, roughnessMap: veste.roughnessMap, metalnessMap: veste.metalnessMap, roughness: 1, metalness: 1, alphaTest: 0.5, side: THREE.DoubleSide }); for (const t of [m.map, m.roughnessMap]) if (t) { t.anisotropy = 1; this.corte(t); }
    m.onBeforeCompile = (s) => { muove(s); tinte(s); }; m.customProgramCacheKey = () => 'folla';
    const buio = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); buio.onBeforeCompile = (s) => { muove(s); s.fragmentShader = 'flat varying vec4 vUno; flat varying vec4 vDue; flat varying vec3 vTre;\n' + s.fragmentShader; }; buio.customProgramCacheKey = () => 'folla-ombra';
    this.corpi = new THREE.BatchedMesh(POSTI * 2, vertici, indici, m); this.ombre = new THREE.BatchedMesh(POSTI * 2, vertici, indici, buio); this.corpi.name = 'folla_corpi'; this.ombre.name = 'folla_ombre';
    for (const s of maglie) {
      const g0 = s.geometry, g = new THREE.BufferGeometry(), n = g0.attributes.position.count, o = new Float32Array(n * 2), p = new Float32Array(n), j = g0.attributes.skinIndex, w = g0.attributes.skinWeight; for (let i = 0; i < n; i++) { o[i * 2] = j.getX(i); o[i * 2 + 1] = j.getY(i); p[i] = w.getX(i); }
      g.index = g0.index; for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, g0.attributes[k]); g.setAttribute('aOssa', new THREE.BufferAttribute(o, 2)); g.setAttribute('aPeso', new THREE.BufferAttribute(p, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.7); g.boundingBox = new THREE.Box3(new THREE.Vector3(-1.7, -0.8, -1.7), new THREE.Vector3(1.7, 2.6, 1.7));
      if (s.name.endsWith('_0')) this.maglie.set(s.name.slice(0, -2), s); const [, nome, l] = /^(.*)_(\d)$/.exec(s.name)!, arma = /presa/.test(ossa[o[0]]), dove = (arma ? this.armi : this.forme) as Map<string, Forma>; let q = dove.get(nome); if (!q) { dove.set(nome, (q = { id: [], costo: [], ombra: [] })); if (arma) Object.assign(q, this.lama(g0, ossa.indexOf('presa_r'), s.skeleton.boneInverses)); }
      q.id[+l] = this.corpi.addGeometry(g); q.ombra[+l] = this.ombre.addGeometry(g); q.costo[+l] = g0.index!.count / 3;
    }
    for (const m of [this.armi, this.maglie] as Map<string, unknown>[]) if (m.has('sciabola')) for (const s of ['spada_ninja', 'spada_luna']) m.set(s, m.get('sciabola')); // da lontano è lo stesso ferro, con le movenze del Ninja e dell'Eclissario
    this.nomi = [...this.forme.keys()].filter((n) => n.startsWith('pesante') || !this.veri || this.veri.includes(n)); const primo = [...this.forme.values()][0].id[3]; for (const b of [this.corpi, this.ombre]) { b.sortObjects = false; b.frustumCulled = false; b.matrixAutoUpdate = false; for (let i = 0; i < POSTI * 2; i++) { b.addInstance(primo); b.setVisibleAt(i, false); } }
    this.corpi.castShadow = false; this.corpi.receiveShadow = true; this.ombre.castShadow = true; this.ombre.receiveShadow = false; this.ombre.customDepthMaterial = buio;
    this.ombre.onBeforeRender = () => { (this.ombre as unknown as { _multiDrawCount: number })._multiDrawCount = 0; }; // solo ombra: nel quadro non disegna niente
    // le macchie scure ai piedi di chi non fa ombra vera
    const disco = new THREE.PlaneGeometry(1, 1); disco.rotateX(-Math.PI / 2); this.macchie = new THREE.InstancedMesh(disco, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6, vertexShader: 'varying vec2 vQ; void main() { vQ = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vQ; void main() { float r = dot(vQ, vQ); gl_FragColor = vec4(.012, .014, .02, .62 * smoothstep(1., .05, r)); }' }), POSTI);
    this.macchie.count = 0; this.macchie.frustumCulled = false; this.macchie.renderOrder = 1; this.macchie.name = 'folla_macchie';
    const ig = new THREE.InstancedBufferGeometry(), piano = new THREE.PlaneGeometry(1, 1); ig.index = piano.index; ig.setAttribute('position', piano.attributes.position); ig.setAttribute('uv', piano.attributes.uv); const at = (n: string) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(POSTI * 4), 4); a.setUsage(THREE.DynamicDrawUsage); ig.setAttribute(n, a); return a; }; this.iA = at('iA'); this.iB = at('iB'); this.iC = at('iC'); ig.instanceCount = 0;
    this.aloni = new THREE.Mesh(ig, new THREE.ShaderMaterial({ vertexShader: ALONE_V, fragmentShader: ALONE_F, uniforms: this.uAlone, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })); this.aloni.frustumCulled = false; this.aloni.renderOrder = 12; this.aloni.name = 'folla_aloni';
    this.radice.add(this.corpi, this.ombre, this.macchie, this.aloni); for (const o of this.radice.children) o.matrixAutoUpdate = false;
  }
  /** I colori di vesti.ts e di regno.ts, così come sono: si legge il loro codice e i numeri diventano di ogni figura, non del materiale. */
  private tinte(veste: THREE.MeshStandardMaterial) {
    const modello = new THREE.MeshStandardMaterial(); opaco(modello); void veste; const serie = [20, 26, 32, 45, 52, 60, 68, 75, 82, 90, 95], L = 10 * 4, righe = serie.length + 1 + ABITI.length, dati = new Float32Array(L * righe); dati.set([-1, 1], 8 * 4); // riga 0: nessuna tinta
    type Finto = { uniforms: Record<string, THREE.IUniform>; vertexShader: string; fragmentShader: string }; const finto = (): Finto => ({ uniforms: {}, vertexShader: '', fragmentShader: '' });
    serie.forEach((s, i) => { const t = tinge(modello, s), x = finto(); t.onBeforeCompile(x as never, null as never); const r = i + 1; this.serie.set(s, r); [...(x.uniforms.vOro.value as THREE.Vector4[]), ...(x.uniforms.vPia.value as THREE.Vector4[]), ...(x.uniforms.vSto.value as THREE.Vector4[]), x.uniforms.vPat.value as THREE.Vector4, x.uniforms.vCre.value as THREE.Vector4].forEach((v, k) => v.toArray(dati, r * L + k * 4)); (x.uniforms.vMat.value as THREE.Vector2).toArray(dati, r * L + 32); dati[r * L + 34] = (x.uniforms.vAlza?.value as number) ?? 0; });
    ABITI.forEach((a, i) => { const r = serie.length + 1 + i, sotto = this.serie.get(a.serie) ?? 0; dati.copyWithin(r * L, sotto * L, sotto * L + L); this.serie.set(a.chiave, r); dati[r * L + 35] = sotto ? -a.classe : a.classe; dati.set([a.colore.r, a.colore.g, a.colore.b, a.forza], r * L + 36); }); // il vestito delle prime serie; sotto zero: c'è anche la corazza
    const tela = new THREE.DataTexture(dati, 10, righe, THREE.RGBAFormat, THREE.FloatType); tela.needsUpdate = true; const prova = new THREE.Mesh(new THREE.BufferGeometry(), tinge(modello, 20)), filo: THREE.Color[] = []; for (const r of ['solenne', 'umbrar'] as const) { prova.material = tinge(modello, 20); vestiRegno(prova, r, true); const x = finto(); (prova.material as THREE.MeshStandardMaterial).onBeforeCompile(x as never, null as never); filo.push(x.uniforms.filoRegno.value as THREE.Color); }
    const pieno = prova.material as THREE.MeshStandardMaterial, vivo = { value: (['solenne', 'umbrar'] as const).flatMap((r) => ([7, 8, 9] as const).map((g) => new THREE.Vector3(...TINTE[r][g].vivo.toArray()))) }, c3 = (c: THREE.Color) => `vec3(${c.toArray().map((v) => v.toFixed(3)).join(', ')})`;
    return (s: Finto) => { // qui lamiere e panni stanno nello stesso materiale: i trucchi di vesti.ts per i soli panni (quelli con i buchi) restano spenti
      const x = { uniforms: {}, vertexShader: s.vertexShader, fragmentShader: s.fragmentShader }; pieno.onBeforeCompile(x as never, null as never); Object.assign(s.uniforms, { fTinte: { value: tela }, fVivo: vivo, fCapelli: { value: TINTE_CAPELLI.map((t) => { const c = new THREE.Color(t ?? '#000'); return new THREE.Vector4(c.r, c.g, c.b, t ? 1 : 0); }) }, fPelle: { value: CARNAGIONI.map((p) => new THREE.Vector3(...(p ?? [1, 1, 1]))) } });
      s.fragmentShader = COLORE + x.fragmentShader.replace(/uniform (vec4|vec3|vec2|float) (vOro|vPia|vSto|vPat|vCre|vMat|vAlza|filoRegno|forzaRegno|cambiaRegno)/g, '$1 $2').replace(/#ifdef ORLI_ARGENTO\n#ifdef \w+\n[^#]*#else\n([^#]*)#endif\n#endif/, 'if (vDue.y < -.5) { $1 }').replace('vec4 o = mix(', 'float mia = texture2D(metalnessMap, vMetalnessMapUv).r; mia = vTre.z > 1.5 ? smoothstep(.12, .42, mia) : smoothstep(.3, .7, mia); vPat.a *= mia; vec4 o = mix(').replace('tOro *= 1. - fondo * vPat.a;', 'tOro *= 1. - fondo * vPat.a; tLam *= mia;').replace(/(tOro|tLam|tSto) \* ([ops])\.a\)/g, '$1 * $2.a * mia)').replace(/USE_ALPHATEST/g, 'FOLLA_PANNI').replace('#include <map_fragment>', INIZIO.replace('FILO_S', c3(filo[0])).replace('FILO_U', c3(filo[1])) + '#include <map_fragment>\n' + ABITO_FOLLA).replace('#include <alphatest_fragment>', VISO + '#include <alphatest_fragment>').replace('#include <emissivemap_fragment>', GRADO)
        .replace('#include <opaque_fragment>', 'if (vDue.w < .5) outgoingLight = mix(outgoingLight, vec3(vUno.w > 8.5 ? 1.5 : 1.0) * (1. - exp(-outgoingLight / (vUno.w > 8.5 ? 1.5 : 1.0))), smoothstep(.35, .8, max(outgoingLight.r, outgoingLight.b))); /* facce larghe: un riflesso solo diventava uno scoppio di luce */\n#include <opaque_fragment>');
    };
  }
  /** Un'immagine sola con figure diverse vicine: le versioni piccole si fermano alla terza, se no i colori si mescolano. In qualità bassa si parte dalla metà. */
  private corte(t: THREE.Texture) {
    if (typeof document === 'undefined') return; const im = t.image as ImageBitmap; if (!im?.width) return; const piccole: HTMLCanvasElement[] = []; for (let l = this.qualita === 'bassa' ? 1 : 0; l < (this.qualita === 'bassa' ? 4 : 3); l++) { const c = document.createElement('canvas'); c.width = im.width >> l; c.height = im.height >> l; const x = c.getContext('2d', { willReadFrequently: true })!; x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); piccole.push(c); }
    t.image = piccole[0]; t.mipmaps = piccole as never; t.generateMipmaps = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true;
  }
  /** elsa e punta dell'arma nella destra, nello spazio della figura a riposo */
  private lama(g: THREE.BufferGeometry, presa: number, inverse: THREE.Matrix4[]) { const p = g.attributes.position, osso = g.attributes.skinIndex, inversa = inverse[presa], mano = new THREE.Vector3().setFromMatrixPosition(m0.copy(inversa).invert()), punta = new THREE.Vector3(); let d0 = 0; for (let i = 0; i < p.count; i++) { if (osso.getX(i) !== presa) continue; const d = v0.fromBufferAttribute(p, i).distanceTo(mano); if (d > d0) { d0 = d; punta.copy(v0); } } return { base: mano.clone().lerp(punta, 0.14), punta }; }

  private gambe = ''; private maglie = new Map<string, THREE.SkinnedMesh>(); private vestaglia = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide });
  /** Un corpo vero fa ombra con la figura ricca invece che con le sue maglie: stesse ossa, stessa posa, un ottavo dei triangoli. forma null = torna la sua. */
  ombraLeggera(radice: THREE.Object3D, ossa: Map<string, THREE.Bone>, forma: string | null, arma: string, riserva = arma) {
    const chiave = forma ? forma + arma : '', u = radice.userData as { folla?: { chiave: string; mie: THREE.SkinnedMesh[]; sue: THREE.Object3D[] } }, prima = u.folla; if ((prima?.chiave ?? '') === chiave) return;
    if (prima) { for (const m of prima.mie) m.removeFromParent(); for (const m of prima.sue) m.castShadow = true; prima.mie[0]?.skeleton.dispose(); u.folla = undefined; } if (!forma) return;
    const pezzi = [this.maglie.get(forma), this.maglie.get(arma) ?? this.maglie.get(riserva)].filter((m): m is THREE.SkinnedMesh => !!m); if (!pezzi.length) return; const sue: THREE.Object3D[] = [], inMano = (o: THREE.Object3D | null): boolean => !!o && (o === ossa.get('presa_r') || o === ossa.get('presa_l') || inMano(o.parent)); /* il cavallo tiene la sua */ radice.traverse((o) => { const k = o as THREE.SkinnedMesh; if (k.isMesh && k.castShadow && (k.isSkinnedMesh ? ossa.get(k.skeleton.bones[0].name) === k.skeleton.bones[0] : inMano(k))) { sue.push(o); o.castShadow = false; } });
    const sk = new THREE.Skeleton(pezzi[0].skeleton.bones.map((b) => ossa.get(b.name)!), pezzi[0].skeleton.boneInverses), mie = pezzi.map((p) => { const m = soloOmbra(new THREE.SkinnedMesh(p.geometry, this.vestaglia)); m.bind(sk, new THREE.Matrix4()); m.frustumCulled = false; radice.add(m); return m; }); u.folla = { chiave, mie, sue }; legaOssa(radice);
  }
  entra(f: Figura) { this.tutte.add(f); this.mosse?.chiedi(f.corredo); }
  /** se ne va: si spegne a puntini e libera il posto da sola */
  esce(f: Figura) { f.meta = 0; f.vista = f.vista && f.velo > 0; (f as { via?: boolean }).via = true; }
  private profilo: { reti: [THREE.Mesh, THREE.Mesh]; riga: { value: number } } | null = null;
  /** Una figura sola con la sua arma, tutta bianca e senza luce: serve a disegnarne il contorno (guerra/contorno.ts). Stessa posa di quella in campo; null se adesso non è disegnata. Le maglie sono sempre le stesse due. */
  sagoma(f: Figura): THREE.Mesh[] | null {
    if (!this.pronta || f.posto < 0 || f.velo < 0.05) return null; const g = this.corpi.geometry;
    if (!this.profilo) {
      const riga = { value: 0 }, m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { fMosse: { value: this.mosse!.tela }, fDati: { value: this.tDati }, map: { value: (this.corpi.material as THREE.MeshStandardMaterial).map }, fRigaMia: riga }, vertexShader: VERTICI.replace(/flat varying \w+ \w+;/g, '').replace('uniform vec3 fSole;', 'uniform int fRigaMia; varying vec2 vQ;').replace('GAMBE', `(${this.gambe})`) + 'void main() { vec4 fP = texelFetch(fDati, ivec2(0, fRigaMia), 0), fQ = texelFetch(fDati, ivec2(1, fRigaMia), 0); mat3x4 fM = fOsso(aOssa.x, fP, fQ); if (aPeso < .99) fM = fM * aPeso + fOsso(aOssa.y, fP, fQ) * (1. - aPeso); vQ = uv; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(vec4(position, 1.) * fM, 1.); }', fragmentShader: 'uniform sampler2D map; varying vec2 vQ; void main() { if (texture2D(map, vQ).a < .5) discard; gl_FragColor = vec4(1.); }' });
      const rete = () => { const q = new THREE.BufferGeometry(); q.setIndex(g.index); for (const k of ['position', 'uv', 'aOssa', 'aPeso']) q.setAttribute(k, g.attributes[k]); const r = new THREE.Mesh(q, m); r.frustumCulled = false; r.matrixAutoUpdate = r.matrixWorldAutoUpdate = false; return r; }; this.profilo = { reti: [rete(), rete()], riga };
    }
    const { reti, riga } = this.profilo, a = f.disarmato ? undefined : this.arma(f); riga.value = f.posto; [this.forme.get(f.forma), a].forEach((q, i) => { const r = reti[i]!; if ((r.visible = !!q)) { const t = this.corpi.getGeometryRangeAt(q!.id[f.livello])!; r.geometry.setDrawRange(t.start, t.count); r.matrixWorld.copy(f.matrice); } }); return reti;
  }
  private arma(f: Figura) { return this.armi.get(f.ferro) ?? this.armi.get(f.corredo); }
  costo(f: Figura): number[] { const c = this.forme.get(f.forma)?.costo ?? NIENTE, a = this.arma(f)?.costo ?? NIENTE, o = f.ombra ? c[2] + a[2] : 0; return c.map((v, i) => v + a[i] + o); }
  /** si può disegnare adesso? servono la forma e le sue mosse */
  sa(f: Figura) { if (!this.pronta || !this.mosse) return false; if (this.mosse.pronto(f.corredo)) return true; this.mosse.chiedi(f.corredo); return this.mosse.quali(f.corredo) !== null; }

  /** ogni fotogramma, dopo che ognuno si è mosso */
  aggiorna(dt: number, t: number) {
    if (!this.pronta) return; this.uAlone.t.value = t; this.uSole.value.copy(this.sole()).normalize(); let macchie = 0, aloni = 0, ombre = false; const d = this.dati;
    for (const f of this.tutte) {
      const via = (f as { via?: boolean }).via, acceso = this.sa(f); if (via) { f.velo = Math.max(0, f.velo - dt / RETINO); if (f.velo <= 0) { this.molla(f); this.tutte.delete(f); continue; } } else if (acceso) f.velo += Math.max(-dt / RETINO, Math.min(dt / RETINO, f.meta - f.velo));
      const disegna = acceso && f.vista && (f.velo > 0 || f.ombra); if (!disegna) { this.molla(f); continue; } if (f.posto < 0) { if (!this.libere.length) continue; f.posto = this.libere.pop()!; }
      const i = f.posto, q = i * 16, forma = this.forme.get(f.forma)!, arma = f.disarmato ? undefined : this.arma(f), c = i * 2, vede = f.velo > 0; d[q] = f.a.r0; d[q + 1] = f.a.r1; d[q + 2] = f.livello > 1 && f.distanza > 25 ? 0 : f.a.m; d[q + 3] = f.sotto; d[q + 4] = f.b; d[q + 5] = f.sopra; d[q + 6] = f.tieni ? f.velo : f.velo * THREE.MathUtils.smoothstep(f.distanza, ADDOSSO - 0.2, ADDOSSO + 0.4); /* chi è addosso alla camera sfuma via tutto intero, lama compresa: quando perde il corpo vero è già quasi sparito, mai una figura a spigoli in primo piano */ d[q + 7] = (this.serie.get(f.abito) ?? this.serie.get(f.serie) ?? 0) * (f.forma.startsWith('pesante_n') ? -1 : 1); /* sotto zero: orli d'argento */ d[q + 8] = f.regno; d[q + 9] = f.nemico; d[q + 10] = f.piuArma; d[q + 11] = f.piuArmatura; d[q + 12] = f.lampo; d[q + 13] = f.tinta; d[q + 14] = f.pelle; d[q + 15] = (f.tieni ? 1 : 0) + (f.livello > 1 ? 2 : 0);
      if (vede) { this.metti(this.corpi, c, forma.id[f.livello], f.matrice); if (arma) this.metti(this.corpi, c + 1, arma.id[f.livello], f.matrice); } this.corpi.setVisibleAt(c, vede); this.corpi.setVisibleAt(c + 1, vede && !!arma);
      if (f.ombra) { ombre = true; this.metti(this.ombre, c, forma.ombra[2], f.matrice); if (arma) this.metti(this.ombre, c + 1, arma.ombra[2], f.matrice); } this.ombre.setVisibleAt(c, f.ombra); this.ombre.setVisibleAt(c + 1, f.ombra && !!arma);
      if (!vede) continue; const e = f.matrice.elements; if (!f.ombra && f.distanza < 60) { const x = e[12], z = e[14], y = this.altezza(x, z), giu = f.corso?.nome.startsWith('morte') || f.corso?.nome === 'caduta' ? 1.5 : 1; v0.set(this.altezza(x - 0.35, z) - this.altezza(x + 0.35, z), 0.7, this.altezza(x, z - 0.35) - this.altezza(x, z + 0.35)).normalize(); const k = f.velo * Math.max(0.2, 1 - Math.max(0, e[13] - y)); m0.compose(v1.set(x, y + 0.03, z), q0.setFromUnitVectors(su, v0), s0.set(1.25 * k * giu, 1, 1.1 * k * giu)); this.macchie.setMatrixAt(macchie++, m0); }
      if (f.piuArma >= 9 && arma && f.distanza < 45 && f.corredo !== 'arco') { const mani = this.mosse!.mani, ra = f.a.r0 * 12, rb = f.b * 12, k = f.sopra, g = f.piuArma as 7 | 8 | 9, col = nero.copy(TINTE[f.regno ? 'umbrar' : 'solenne'][g][g === 9 ? 'cuore' : 'vivo']).multiplyScalar(0.4 * f.velo * Math.min(1, (45 - f.distanza) / 12, Math.max(f.tieni ? 1 : 0, (f.distanza - 1.6) / 1.2))); porta(mani, ra, rb, k, arma.base, v0).applyMatrix4(f.matrice); porta(mani, ra, rb, k, arma.punta, v1).applyMatrix4(f.matrice); this.iA.setXYZW(aloni, v0.x, v0.y, v0.z, g === 9 ? 0.17 : g === 8 ? 0.13 : 0.1); this.iB.setXYZW(aloni, v1.x, v1.y, v1.z, (f.posto * 0.137) % 1); this.iC.setXYZW(aloni, col.r, col.g, col.b, 1); aloni++; }
    }
    this.macchie.count = macchie; this.macchie.visible = macchie > 0; this.macchie.instanceMatrix.needsUpdate = true; (this.aloni.geometry as THREE.InstancedBufferGeometry).instanceCount = aloni; this.aloni.visible = aloni > 0; for (const a of [this.iA, this.iB, this.iC]) { a.clearUpdateRanges(); a.addUpdateRange(0, aloni * 4); a.needsUpdate = aloni > 0; }
    this.tDati.needsUpdate = true; this.ombre.visible = ombre; this.corpi.visible = this.tutte.size > 0;
  }
  private metti(b: THREE.BatchedMesh, i: number, forma: number, m: THREE.Matrix4) { if (b.getGeometryIdAt(i) !== forma) b.setGeometryIdAt(i, forma); b.setMatrixAt(i, m); }
  private molla(f: Figura) { if (f.posto < 0) return; for (const b of [this.corpi, this.ombre]) { b.setVisibleAt(f.posto * 2, false); b.setVisibleAt(f.posto * 2 + 1, false); } this.libere.push(f.posto); f.posto = -1; }
}
