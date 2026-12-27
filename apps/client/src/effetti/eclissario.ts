// Le undici abilità dell'Eclissario (docs/03, docs/39, CONTRATTI "Magia bianca dell'Eclissario: APPROVATA"). Rifatte da capo il 27/12/2026: fuoco e fumo simulati, aghi neri, stelle bianche. Niente più forme piatte.
//   Via dell'Ombra, nero, viola e magenta, brace per il Balzo: Morso zanne che si chiudono · Artiglio lampo e unghiate che bruciano · Balzo tenda di luce e terra che esplode · Esplosione anello di fuoco viola · Lama Vorace palla di vetro nero · Guscio d'Ombra aghi neri dal corpo
//   Via della Luce, bianco e azzurro, oro nei dettagli: Astro stella con la nube · Fiamma Pallida fuoco che sale da terra · Riflessi lampo raso terra · Velo di Perla sfera di pizzo · Patto dell'Alba sole che scoppia dietro le spalle
// Ogni magia ha tre tempi (docs/39): si raccoglie, lampo quasi bianco, poi fuoco e fumo che si consumano per circa un secondo. Quello che è grande sta dietro il corpo. I tempi sono quelli della simulazione (TEMPI in combattimento/mosse.ts).
import * as THREE from 'three';
import type { Autore, Mira } from './abilita.ts';
import { Arte, caso, DEL_GRADO, ORLO } from './arte.ts';
import { AGO, BOATO, PALLA, PENNACCHIO, TENDA, VELAME } from './magia.ts';
import { BRACE, FULMINE } from './particelle.ts';

const C = (r: number, g: number, b: number) => new THREE.Color(r, g, b);
export const TINTE_ECLISSARIO = {
  viola: C(0.36, 0.05, 1.05), violaScuro: C(0.06, 0.01, 0.22), cremisi: C(0.95, 0.02, 0.10), cremisiScuro: C(0.20, 0.0, 0.03), ombra: C(0.022, 0.012, 0.045), spina: C(0.10, 0.018, 0.27),
  luce: C(0.86, 0.95, 1.08), azzurro: C(0.16, 0.50, 0.95), azzurroScuro: C(0.02, 0.09, 0.32), notte: C(0.012, 0.022, 0.085), pallida: C(0.60, 0.74, 0.96), oro: C(0.86, 0.50, 0.12), perlaAzzurra: C(0.20, 0.58, 1.0), perlaRosa: C(0.95, 0.27, 0.52), crema: C(1.0, 0.80, 0.52), cremaScura: C(0.86, 0.50, 0.24), rosso: C(0.62, 0.012, 0.045), sole: C(1.0, 0.52, 0.10), arancio: C(1.0, 0.30, 0.04), cielo: C(0.05, 0.22, 0.62), fiamma: C(0.22, 0.52, 1.0), magenta: C(0.95, 0.10, 0.85), brace: C(1.0, 0.10, 0.05), velo: C(0.10, 0.28, 0.5), veloRosa: C(0.42, 0.14, 0.26), velato: C(0.30, 0.13, 0.03),
};
const T = TINTE_ECLISSARIO;
/** secondi dall'inizio della mossa al primo colpo */
export const TEMPI_ECLISSARIO = { morso_ombra: 0.3, artiglio_spettrale: 0.3, balzo_infernale: 0.3, esplosione_ombra: 0.35, globo_vuoto: 0.25, fuoco_vuoto: 0.35, spiriti_vendicativi: 0.3, potenziamento: 0.35 } as const;
export const DELLA_LUCE = new Set(['globo_vuoto', 'fuoco_vuoto', 'spiriti_vendicativi', 'velo_cinereo', 'patto_sangue']);
export const DEL_ECLISSARIO = new Set([...DELLA_LUCE, 'morso_ombra', 'artiglio_spettrale', 'balzo_infernale', 'esplosione_ombra', 'lama_vorace', 'guscio_ombra']);
/** il colore del colpo che arriva: azzurro la luce, viola l'ombra. null = non è sua */
export const dellEclissario = (id: string | undefined) => (!id || !DEL_ECLISSARIO.has(id) ? null : DELLA_LUCE.has(id) ? T.azzurro : T.viola);
const VOLO_ASTRO = 20;

export class ArteEclissario extends Arte {
  private t = 0;
  fai(id: string, a: Autore): boolean {
    const t = TEMPI_ECLISSARIO;
    switch (id) {
      case 'morso_ombra': this.k.tinta(a, T.viola, T.violaScuro, 1, 0.2); this.k.tra(t.morso_ombra - 0.13, () => this.morso(a)); return true;
      case 'artiglio_spettrale': this.k.tinta(a, T.viola, T.violaScuro, 1.1, 0.25); this.raccoglie(a, T.viola, T.ombra, 0.24); this.k.tra(t.artiglio_spettrale - 0.07, () => this.artiglio(a)); return true;
      case 'balzo_infernale': this.k.tinta(a, T.cremisi, T.violaScuro, 1, 0.3); this.fumo(a.pos.x, a.pos.y, a.pos.z, 12, 0.6, 0.5, T.ombra, 2, 1.3); this.k.tra(t.balzo_infernale, () => this.balzo(a)); return true;
      case 'esplosione_ombra': this.palla(a.pos.x, a.pos.y + 1.1, a.pos.z, 2 * this.cresce, 0.42, T.viola, 1); this.raggiera(a.pos.x, a.pos.y + 1.1, a.pos.z, 20, 2.6, 0.07, 0.34, [T.viola, T.cremisi], 1, 0.1, 1); this.k.tra(t.esplosione_ombra, () => this.esplosione(a)); return true;
      case 'lama_vorace': this.k.tra(0.05, () => this.vorace(a)); return true;
      case 'guscio_ombra': this.guscio(a); return true;
      case 'globo_vuoto': this.raccoglie(a, T.azzurro, T.notte, 0.22); this.k.tra(t.globo_vuoto, () => this.astro(a)); return true;
      case 'fuoco_vuoto': this.raccoglie(a, T.pallida, T.notte, 0.3); this.k.tra(t.fuoco_vuoto, () => this.fiamma(a)); return true;
      case 'spiriti_vendicativi': this.raccoglie(a, T.azzurro, T.notte, 0.26); this.k.tra(t.spiriti_vendicativi, () => this.riflessi(a)); return true;
      case 'velo_cinereo': this.velo(a); return true;
      case 'patto_sangue': this.alba(a); return true;
    }
    return false;
  }

  /** il punto davanti alla mano sinistra, da dove partono le magie */
  private mano(a: Autore, avanti = 0.65) { const p = a.petto(), s = Math.sin(a.dir), c = Math.cos(a.dir); return { x: p.x + s * avanti + c * 0.12, y: p.y + 0.12, z: p.z + c * avanti - s * 0.12 }; }
  /** prima di una magia: righe corte che corrono verso la mano */
  private raccoglie(a: Autore, c: THREE.Color, scura: THREE.Color, sec: number) {
    const n = this.quanti(9 + this.k.grado() * 2); for (let i = 0; i < n; i++) this.k.tra((i / n) * sec * 0.7, () => { const m = this.mano(a), b = caso(0, 6.28), d = caso(0.45, 0.85), h = caso(-0.5, 0.5), v = 1 / 0.16; this.filo(m.x + Math.sin(b) * d, m.y + h, m.z + Math.cos(b) * d, -Math.sin(b) * d * v, -h * v, -Math.cos(b) * d * v, 0.16, i % 4 ? c : DEL_GRADO, 0.016, 0.34); });
    this.fumo(a.pos.x, a.pos.y, a.pos.z, scura === T.notte ? 3 : 7, 0.6, 0.4, scura, 0.9, scura === T.notte ? 0.8 : 1.1);
  }
  // ---------------------------------------------------------------- i pezzi (magia.ts): fuoco e fumo simulati, aghi, palle, gusci, tende
  /** scoppio di fuoco e fumo. dove: 0 davanti, 1 steso a terra, 2 dietro il corpo */
  private boato(x: number, y: number, z: number, grande: number, durata: number, c: THREE.Color, fumo = 0.5, dove = 0, ritardo = 0, v: readonly [number, number, number] = [0, 0.3, 0]) { this.k.particelle.nasce({ x, y, z, vx: v[0], vy: dove === 1 ? 0 : v[1], vz: v[2], durata, colore: this.tinge(c), tipo: BOATO, grandezza: grande, peso: fumo, freno: dove + (dove === 1 ? 0 : Math.max(0, Math.min(0.99, (y - this.k.altezza(x, z)) / 10))), giro: caso(0, 6.28), ritardo }); }
  /** fuoco che sale dal punto. parte: da che punto della vita comincia (0 = nasce, 1 = già alto) */
  private vampa(x: number, y: number, z: number, alta: number, durata: number, c: THREE.Color, fumo = 0.3, parte = 0.4, ritardo = 0, vy = 0) { this.k.particelle.nasce({ x, y, z, vx: 0, vy, vz: 0, durata, colore: this.tinge(c), tipo: PENNACCHIO, grandezza: alta, peso: fumo, freno: parte, giro: caso(1.3, 2) * (Math.random() < 0.5 ? -1 : 1), ritardo }); }
  private ago(x: number, y: number, z: number, dx: number, dy: number, dz: number, lungo: number, grosso: number, durata: number, c: THREE.Color, nero = 0, ritardo = 0, entra = 0) { this.k.particelle.nasce({ x, y, z, vx: dx, vy: dy, vz: dz, durata, colore: this.tinge(c), tipo: AGO, grandezza: grosso, giro: lungo, peso: entra, freno: nero, ritardo }); }
  /** aghi in tutte le direzioni da un punto. su: da -1 (tutti in basso) a 1 */
  private raggiera(x: number, y: number, z: number, quanti: number, lungo: number, grosso: number, durata: number, c: readonly THREE.Color[], nero = 0, quando = 0, entra = 0, basso = -0.5) {
    const n = this.quanti(quanti), D = this.k.destra; for (let i = 0; i < n; i++) { const b = ((i + caso(-0.35, 0.35)) / n) * 6.283, p = caso(-0.45, 0.45), s = Math.cos(b), u = Math.max(basso, Math.sin(b)), l = lungo * caso(0.55, 1.1); this.ago(x, y, z, D.x * s - D.z * p, u, D.z * s + D.x * p, l, grosso * caso(0.6, 1.2), durata * caso(0.8, 1.15), c[i % c.length], nero, quando * Math.random(), entra); }
  }
  /** un giro di sbuffi bassi che si allarga dai piedi: niente pozza di colore a terra */
  private basso(a: Autore, quanti: number, c: THREE.Color, fumo: number) { const { x, y, z } = a.pos, n = this.quanti(quanti); for (let i = 0; i < n; i++) { const b = (i / n) * 6.283 + caso(-0.2, 0.2), s = Math.sin(b), k = Math.cos(b); this.boato(x + s * 0.55, y + 0.28, z + k * 0.55, caso(0.4, 0.65), caso(0.7, 1), c, fumo, 0, caso(0, 0.06), [s * 3.4, 0.25, k * 3.4]); } }
  private palla(x: number, y: number, z: number, grande: number, durata: number, c: THREE.Color, nera = 0, ritardo = 0, v: readonly [number, number, number] = [0, 0, 0], piena = 0) { this.k.particelle.nasce({ x, y, z, vx: v[0], vy: v[1], vz: v[2], durata, colore: this.tinge(c), tipo: PALLA, grandezza: grande, peso: nera, freno: piena, giro: 0, ritardo }); }
  private velame(a: Autore, grande: number, durata: number, c: THREE.Color, fitto = 0.6, nero = 0, ritardo = 0) { this.k.particelle.nasce({ x: a.pos.x, y: a.pos.y + 1.02, z: a.pos.z, vx: 0, vy: 0, vz: 0, durata, colore: this.tinge(c), tipo: VELAME, grandezza: grande, peso: fitto, freno: nero, giro: 0, ritardo }); }
  private tenda(x: number, y: number, z: number, largo: number, alta: number, durata: number, c: THREE.Color, ritardo = 0) { this.k.particelle.nasce({ x, y, z, vx: 0, vy: 0, vz: 0, durata, colore: this.tinge(c), tipo: TENDA, grandezza: largo, giro: alta, ritardo }); }
  /** braci che volano via e ricadono piano */
  private braci(x: number, y: number, z: number, quante: number, forza: number, c: THREE.Color, su = 0.6) { for (let i = this.quanti(quante); i > 0; i--) { const b = caso(0, 6.28), v = forza * caso(0.3, 1); this.k.particelle.nasce({ x, y, z, vx: Math.sin(b) * v, vy: caso(0.1, 1) * forza * su, vz: Math.cos(b) * v, durata: caso(0.5, 1.2), colore: this.tinge(i % 4 ? c : DEL_GRADO), tipo: BRACE, grandezza: caso(0.035, 0.085), freno: 2.2, peso: 1.2, ritardo: caso(0, 0.06) }); } }
  /** un colpo che arriva addosso al nemico: palla bianca, aghi di luce, fuoco e fumo dietro */
  private impatto(x: number, y: number, z: number, forza: number, c: THREE.Color, altro: THREE.Color, scuro: THREE.Color, fumo: number) {
    this.palla(x, y, z, 1.05 * forza, 0.34, c, 0, 0, [0, 0, 0], 1); this.boato(x, y, z, 1.75 * forza, 0.95, c, fumo, 2); this.boato(x, y + 0.15, z, 1.2 * forza, 0.7, altro, fumo * 0.6, 0, 0.05); this.boato(x, y + 0.3, z, 2.1 * forza, 1.25, scuro, fumo < 0.4 ? 0.55 : 1, 2, 0.12, [0, 0.8, 0]);
    this.raggiera(x, y, z, 13, 2.3 * forza, 0.12 * forza, 0.5, [c, altro], 0, 0.05); this.braci(x, y, z, 14, 5 * forza, c); this.k.lampo(x, y + 0.5, z, c, 5 * forza, 0.3);
  }

  // ---------------------------------------------------------------- Via dell'Ombra
  /** due file di zanne nere calano dall'alto e salgono da terra, si chiudono sul nemico e lì scoppia un fuoco viola */
  private morso(a: Autore) {
    const m = this.k.sul(a, 2, 4, 0.7), y = m.y + Math.min(1.1, m.alto * 0.6), D = this.k.destra, r = this.addosso; this.palla(m.x, y, m.z, 1.5 * r, 0.34, T.viola, 1);
    for (const su of [1, -1]) for (let i = -3; i <= 3; i++) { const u = (i + (su > 0 ? 0 : 0.4)) * 0.27 * r, l = (1.5 - Math.abs(i) * 0.16) * r; this.ago(m.x + D.x * u * 0.55, y - su * 0.1, m.z + D.z * u * 0.55, D.x * u * 0.75, su, D.z * u * 0.75, l, 0.15 * r, 0.42, i % 2 ? T.viola : T.cremisi, 1, 0.012 * Math.abs(i), 1); }
    this.k.tra(0.13, () => { this.impatto(m.x, y, m.z, 0.95 * r, T.viola, T.magenta, T.ombra, 0.75); if (a.mio) this.k.scuoti(0.24); });
  }
  /** la mano si carica di luce viola, poi strappa: lampo bianco, raggi lunghissimi e quattro unghiate che bruciano nell'aria */
  private artiglio(a: Autore) {
    const g = this.k.grado(), r = this.cresce, s = Math.sin(a.dir), c = Math.cos(a.dir), p = a.petto(), m = this.k.sul(a, 2.6, 5, 0.95), d = Math.max(1.4, Math.hypot(m.x - p.x, m.z - p.z)), x = p.x + s * d, z = p.z + c * d, y = Math.max(p.y - 0.1, this.k.altezza(x, z) + 1), D = this.k.destra, h = this.mano(a);
    this.cometa(h, { x, y, z }, 0.07, 0.5 * r, 3.2, T.viola); for (let i = 0; i < 4; i++) { const l = (i - 1.5) * 0.5 * r, k = 2 * r * (1 - Math.abs(i - 1.5) * 0.1), rit = 0.05 + i * 0.022; this.taglio(x + D.x * l, y - l * 0.4, z + D.z * l, k, -0.95, 0.42, i % 2 ? T.magenta : T.viola, rit); for (let j = -1; j <= 1; j++) this.boato(x + D.x * (l + j * 0.6), y - l * 0.4 - j * 0.75, z + D.z * (l + j * 0.6), 0.62 * r, 0.75, i % 2 ? T.magenta : T.viola, 0.8, 2, rit + 0.04 + 0.02 * (j + 1)); }
    this.k.tra(0.06, () => { this.impatto(x, y, z, 1.1 * r, T.viola, T.magenta, T.ombra, 0.7); this.raggiera(x, y, z, 9 + g * 2, 3.3 * r, 0.17 * r, 0.62, [T.magenta, T.viola], 0, 0.06); if (a.mio) this.k.scuoti(0.34); });
    for (let i = this.quanti(6 + g * 2); i > 0; i--) { const q = caso(-0.4, 0.5), l = caso(-0.7, 0.7), t = 0.4; this.filo(x + D.x * l, y + q, z + D.z * l, (p.x - x - D.x * l) / t, (p.y - y - q) / t, (p.z - z - D.z * l) / t, t, T.viola, 0.03, 0.8, false, 0.2 + caso(0, 0.15)); } // il mana bruciato torna indietro
  }
  /** ricade e la terra esplode: una tenda di luce cremisi alta tre corpi, un cerchio di fuoco che si allarga, fumo nero e braci */
  private balzo(a: Autore) {
    const g = this.k.grado(), r = this.cresce, { x, z } = a.pos, y = this.k.altezza(x, z), s = Math.sin(a.dir), c = Math.cos(a.dir), m = a.mira?.(3.2, 1.2) ?? null, cx = m ? m.x : x + s * 1.5, cz = m ? m.z : z + c * 1.5, cy = this.k.altezza(cx, cz);
    this.tenda(cx, cy, cz, 1.25 * r, 6.2 * r, 0.95, T.brace); this.tenda(cx, cy, cz, 0.6 * r, 5 * r, 0.75, DEL_GRADO, 0.04); this.boato(x, y, z, 4.6, 1, T.brace, 0.85, 1); this.boato(cx, cy + 0.9, cz, 2.2 * r, 1.05, T.brace, 0.5, 2, 0.02, [0, 0.9, 0]); this.boato(cx, cy + 1.5, cz, 2.5 * r, 1.4, T.ombra, 1, 2, 0.16, [0, 1.5, 0]); this.palla(cx, cy + 0.7, cz, 1.5 * r, 0.3, T.brace, 0, 0, [0, 0, 0], 1);
    for (let i = 0; i < 9; i++) { const b = a.dir + (i / 9) * 6.283, dx = Math.sin(b), dz = Math.cos(b), px = x + dx * 1.7, pz = z + dz * 1.7, basso = this.davanti(dx * 1.7, dz * 1.7); this.boato(px, this.k.altezza(px, pz) + 0.55, pz, (basso ? 0.8 : 1.25) * r, 0.9, i % 3 ? T.brace : T.viola, 0.7, 0, 0.03 + caso(0, 0.05), [dx * 5, 0.8, dz * 5]); if (!basso && i % 2) this.vampa(px + dx * 0.9, this.k.altezza(px, pz), pz + dz * 0.9, caso(1.9, 2.7) * r, 1.05, T.brace, 0.5, 0.35, 0.06 + caso(0, 0.1)); }
    this.braci(cx, cy + 0.5, cz, 26 + g * 4, 8, T.brace, 1); this.k.nuvola(x, z, 10, 3, 0.5); this.k.lampo(cx, cy + 1.6, cz, T.brace, 6, 0.45); a.energia?.scatta(T.cremisi, T.violaScuro, 0.3, 0.6); if (a.mio) this.k.scuoti(0.55);
  }
  /** gli aghi corrono dentro il corpo, tutto si fa nero; poi il buio scoppia in un anello di fuoco viola largo quattro metri e mezzo */
  private esplosione(a: Autore) {
    const g = this.k.grado(), r = this.cresce, { x, y, z } = a.pos, P = this.k.particelle; this.boato(x, y, z, 5.4, 1.05, T.viola, 0.8, 1); this.boato(x, y + 1.1, z, 2.6 * r, 1, T.viola, 0.55, 2); this.boato(x, y + 1.5, z, 3.1 * r, 1.45, T.ombra, 1, 2, 0.14, [0, 0.9, 0]); this.palla(x, y + 1.1, z, 1.9 * r, 0.26, T.magenta, 0, 0, [0, 0, 0], 1);
    const n = 11; for (let i = 0; i < n; i++) { const b = (i / n) * 6.283 + caso(-0.1, 0.1), dx = Math.sin(b), dz = Math.cos(b), basso = this.davanti(dx, dz); this.boato(x + dx * 1.3, y + (basso ? 0.35 : 0.75), z + dz * 1.3, (basso ? 0.75 : 1.3) * r, 0.95, i % 3 ? T.viola : T.magenta, 0.7, 0, caso(0, 0.05), [dx * 7.5, 0.5, dz * 7.5]); }
    this.raggiera(x, y + 1.1, z, 20 + g * 2, 3.6 * r, 0.12 * r, 0.7, [T.viola, T.cremisi, T.viola], 1, 0.08); this.raggiera(x, y + 1.1, z, 9, 2.8 * r, 0.10 * r, 0.42, [T.magenta], 0, 0.04);
    for (let i = this.quanti(9 + g * 2); i > 0; i--) { const b = caso(0, 6.28), s = Math.sin(b), c = Math.cos(b), su = caso(-0.1, 0.35), e = 3 + caso(0, 1.2); P.nasce({ x: x + s * e, y: y + 0.6 + su * e, z: z + c * e, vx: s, vy: su, vz: c, durata: caso(0.3, 0.5), colore: this.tinge(i % 4 ? T.viola : DEL_GRADO), tipo: FULMINE, grandezza: 0.42, giro: -caso(1.6, 2.6) * r, ritardo: caso(0.04, 0.3) }); }
    this.braci(x, y + 0.8, z, 22 + g * 3, 8, T.viola, 0.7); a.energia?.scatta(T.viola, T.violaScuro, 0.4, 0.9); this.k.lampo(x, y + 1.8, z, T.viola, 6, 0.45); if (a.mio) this.k.scuoti(0.55);
  }
  /** davanti al viso si apre una palla di vetro nero in mezzo a un fumo d'aghi; quando si chiude la lama si accende di scariche */
  private vorace(a: Autore) {
    const g = this.k.grado(), r = this.addosso, s = Math.sin(a.dir), c = Math.cos(a.dir), px = () => a.pos.x + s * 0.35, pz = () => a.pos.z + c * 0.35, y = a.pos.y + 1.62; this.boato(px(), y, pz(), 1.5 * r, 1.1, T.ombra, 1, 2); this.palla(px(), y, pz(), 1.25 * r, 0.62, T.viola, 1); this.raggiera(px(), y, pz(), 18 + g * 2, 1.9 * r, 0.05, 0.4, [T.viola, T.cremisi], 1, 0.35); this.raggiera(px(), y, pz(), 10, 1.5 * r, 0.05, 0.45, [T.viola], 1, 0.3, 1);
    const n = this.quanti(44 + g * 6), P = this.k.particelle; for (let i = 0; i < n; i++) this.k.tra(0.36 + (i / n) * 0.75, () => { const l = Math.random(), h = a.petto(), q = this.k.lama?.(a, l) ?? { x: h.x + Math.sin(a.dir) * (0.3 + l * 0.6), y: h.y + 0.1 + l * 0.5, z: h.z + Math.cos(a.dir) * (0.3 + l * 0.6) }; if (i % 3 === 0) this.palla(q.x, q.y, q.z, caso(0.22, 0.4), 0.16, i % 2 ? T.magenta : T.viola); else if (i % 3 === 1) this.ago(q.x, q.y, q.z, caso(-1, 1), caso(-0.6, 1), caso(-1, 1), caso(0.3, 0.7), 0.035, 0.2, i % 2 ? T.magenta : T.viola); else P.nasce({ x: q.x, y: q.y, z: q.z, vx: caso(-1.5, 1.5), vy: caso(-0.3, 2), vz: caso(-1.5, 1.5), durata: caso(0.3, 0.7), colore: this.tinge(i % 2 ? T.magenta : DEL_GRADO), tipo: BRACE, grandezza: caso(0.05, 0.11), peso: 2, freno: 1 }); });
    this.k.tra(TEMPI_ECLISSARIO.potenziamento + 0.2, () => { const h = a.petto(), p = this.k.lama?.(a, 0.5)?.clone() ?? h; this.palla(p.x, p.y, p.z, 0.95 * r, 0.35, T.magenta); this.boato(p.x, p.y, p.z, 0.7 * r, 0.7, T.viola, 0.7, 2); this.raggiera(p.x, p.y, p.z, 10, 1.5 * r, 0.07, 0.45, [T.magenta, T.viola], 0, 0.05); a.energia?.scatta(T.cremisi, T.violaScuro, 0.4, 0.6); this.k.lampo(p.x, p.y + 0.3, p.z, T.magenta, 3.5, 0.35); this.resta(a, 'lama_vorace', 2.5); });
  }
  /** lunghi aghi neri escono dal corpo a ondate, il fumo si stringe e si indurisce in un guscio scuro venato di viola */
  private guscio(a: Autore) {
    const g = this.k.grado(), r = this.addosso, { x, y, z } = a.pos; this.boato(x, y + 1.1, z, 1.9 * r, 1.3, T.ombra, 1, 2); this.basso(a, 7, T.viola, 1); for (let i = 0; i < 4; i++) this.k.tra(i * 0.17, () => this.raggiera(a.pos.x, a.pos.y + 1.1, a.pos.z, 11 + g, (2.6 - i * 0.2) * r, 0.085 * r, 0.42, [T.viola, T.cremisi, T.viola], 1, 0.08, 0, -0.8)); this.velame(a, 1.75 * r, 1.5, T.violaScuro, 1, 1, 0.1);
    this.k.tra(TEMPI_ECLISSARIO.potenziamento, () => { this.addossoVia(a, (e) => { e.avvolgi(T.violaScuro, T.violaScuro, 1, 0.9, 0.012, 0.25); e.scatta(T.viola, T.violaScuro, 0.35, 0.45); }); this.velame(a, 1.6 * r, 1.25, T.viola, 0.8); this.velame(a, 1.42 * r, 0.8, DEL_GRADO, 0.3, 0, 0.08); this.brilla(x, y + 1, z, 8 + g * 3, T.viola, 1); this.k.lampo(x, y + 1.4, z, T.viola, 3, 0.35); this.resta(a, 'guscio_ombra', 2.5); });
  }

  // ---------------------------------------------------------------- Via della Luce
  /** Schegge di luce: il colpo base, fino a undici metri */
  schegge(a: Autore, verso?: Mira | null) {
    const p = this.mano(a), m = verso ?? a.mira?.(11, 0.5) ?? null, s = Math.sin(a.dir), c = Math.cos(a.dir), x1 = m ? m.x : p.x + s * 11, z1 = m ? m.z : p.z + c * 11, y1 = m ? m.y + Math.min(1.3, m.alto * 0.6) : p.y, d = Math.max(0.8, Math.hypot(x1 - p.x, z1 - p.z)), t = d / 28, v = [(x1 - p.x) / t, (y1 - p.y) / t, (z1 - p.z) / t] as const;
    this.palla(p.x, p.y, p.z, 0.45, 0.16, T.azzurro, 0, 0, [0, 0, 0], 1); this.palla(p.x, p.y, p.z, 0.34, t, T.azzurro, 0, 0, v, 1); this.cometa(p, { x: x1, y: y1, z: z1 }, t, 0.2, 2.2, T.azzurro); for (const i of [-1, 1]) this.filo(p.x + c * i * 0.13, p.y - 0.05, p.z - s * i * 0.13, v[0], v[1], v[2], t, T.luce, 0.05, 1.2, false, 0.02);
    if (m) this.k.tra(t, () => { this.palla(x1, y1, z1, 0.6, 0.22, T.azzurro, 0, 0, [0, 0, 0], 1); this.boato(x1, y1, z1, 0.75, 0.5, T.azzurro, 0.2, 2); this.raggiera(x1, y1, z1, 6, 0.9, 0.06, 0.26, [T.azzurro, T.luce]); });
  }
  /** una stella bianca avvolta in una nube azzurra, che lascia fuoco d'oro dietro di sé; dove arriva è un lampo che riempie lo schermo */
  private astro(a: Autore) {
    const g = this.k.grado(), r = this.cresce, p = this.mano(a), m = a.mira?.(15, 0.45) ?? null, s = Math.sin(a.dir), c = Math.cos(a.dir), x1 = m ? m.x : p.x + s * 15, z1 = m ? m.z : p.z + c * 15, y1 = m ? m.y + Math.min(1.25, m.alto * 0.6) : Math.max(p.y, this.k.altezza(x1, z1) + 1), d = Math.max(1, Math.hypot(x1 - p.x, z1 - p.z) - (m ? 0.3 : 0)), t = d / VOLO_ASTRO, vx = (x1 - p.x) / t, vy = (y1 - p.y) / t, vz = (z1 - p.z) / t;
    this.palla(p.x, p.y, p.z, 1.25 * r, 0.24, T.azzurro, 0, 0, [0, 0, 0], 1); this.raggiera(p.x, p.y, p.z, 8, 1.3 * r, 0.07, 0.3, [T.azzurro, T.luce]); this.palla(p.x, p.y, p.z, 1.05 * r, t + 0.03, T.azzurro, 0, 0, [vx, vy, vz], 1); this.cometa(p, { x: x1, y: y1, z: z1 }, t, 0.55 * r, 4, T.azzurro);
    const n = Math.max(6, Math.round(t / 0.016)); for (let i = 0; i < n; i++) { const u = (i + Math.random()) / n, l = caso(-0.22, 0.22) * r, su = caso(-0.2, 0.25) * r, oro = i % 5 === 0; this.boato(p.x + (x1 - p.x) * u + c * l, p.y + (y1 - p.y) * u + su, p.z + (z1 - p.z) * u - s * l, (oro ? caso(0.2, 0.34) : caso(0.24, 0.62)) * r, caso(0.35, 0.75), oro ? T.oro : T.azzurro, 0.05, 0, u * t + 0.02, [vx * 0.10, 0.35, vz * 0.10]); } this.braci(p.x, p.y, p.z, 8, 3, T.oro);
    this.k.tra(t, () => { this.impatto(x1, y1, z1, 1.35 * r, T.azzurro, T.luce, T.cielo, 0.25); this.palla(x1, y1, z1, 2.2 * r, 0.3, T.luce, 0, 0, [0, 0, 0], 1); this.boato(x1, this.k.altezza(x1, z1), z1, 3.2 * r, 0.9, T.azzurro, 0.4, 1); this.raggiera(x1, y1, z1, 12 + g * 2, 3.6 * r, 0.16 * r, 0.6, [T.luce, T.azzurro], 0, 0.06); this.braci(x1, y1, z1, 12 + g * 2, 6, T.oro); if (a.mio) this.k.scuoti(0.3); });
  }
  /** la terra si apre e sale un fuoco pallido, bianco nel cuore e azzurro sull'orlo; poi l'area continua a bruciare bassa */
  private fiamma(a: Autore) {
    const g = this.k.grado(), r = this.cresce, m = this.k.sul(a, 7, 14, 0.5), cx = m.x, cz = m.z, cy = this.k.altezza(cx, cz), R = 3.5; this.boato(cx, cy, cz, 4.4, 1.1, T.azzurro, 0.35, 1); this.palla(cx, cy + 0.8, cz, 2 * r, 0.3, T.luce, 0, 0, [0, 0, 0], 1); this.boato(cx, cy + 1.2, cz, 2.6 * r, 1.05, T.azzurro, 0.2, 2, 0.03, [0, 1.2, 0]); this.tenda(cx, cy, cz, 1.5 * r, 4.6 * r, 0.8, T.azzurro); this.vampa(cx, cy, cz, 4.4 * r, 1.25, T.fiamma, 0.15, 0.35, 0.02);
    for (let i = 0; i < 10; i++) { const b = (i / 10) * 6.283 + caso(-0.15, 0.15), dx = Math.sin(b), dz = Math.cos(b), x = cx + dx * 1.5, z = cz + dz * 1.5; this.boato(x, this.k.altezza(x, z) + 0.5, z, 1.1 * r, 0.9, i % 3 ? T.azzurro : DEL_GRADO, 0.25, 0, 0.03 + caso(0, 0.05), [dx * 5, 0.6, dz * 5]); const e = caso(1.9, 2.9), X = cx + dx * e, Z = cz + dz * e; this.vampa(X, this.k.altezza(X, Z), Z, caso(2, 3) * r, 1.15, i % 4 ? T.fiamma : T.oro, 0.15, 0.3, 0.08 + caso(0, 0.12)); }
    this.raggiera(cx, cy + 0.5, cz, 12, 3.4 * r, 0.14 * r, 0.55, [T.luce, T.azzurro], 0, 0.05, 0, 0.05); const n = this.quanti(9 + g); for (let i = 1; i <= 6; i++) this.k.tra(i * 0.32, () => { for (let j = 0; j < n; j++) { const b = j * 2.399 + i, d = R * 0.92 * Math.sqrt((j + 0.5) / n), x = cx + Math.sin(b) * d, z = cz + Math.cos(b) * d; this.vampa(x, this.k.altezza(x, z), z, caso(1.3, 2.2) * r, caso(0.7, 1), j % 5 ? T.fiamma : j % 2 ? T.oro : DEL_GRADO, 0.1, caso(0.35, 0.7), caso(0, 0.25)); } }); // resta basso: il nemico si vede
    this.braci(cx, cy + 0.4, cz, 22 + g * 4, 6, T.pallida, 1.1); this.k.lampo(cx, cy + 1.6, cz, T.pallida, 6, 0.45); if (a.mio) this.k.scuoti(0.45);
  }
  /** un lampo lunghissimo raso terra che salta da un nemico all'altro; a ogni salto uno scoppio di luce un po' più piccolo */
  private riflessi(a: Autore) {
    const g = this.k.grado(), r = this.cresce, p = this.mano(a), l = (a.tutti?.(14, 0.6) ?? []).slice(0, 4), s = Math.sin(a.dir), c = Math.cos(a.dir), P = this.k.particelle, raso = (x: number, z: number) => this.k.altezza(x, z) + 0.45; const fine = { x: a.pos.x + s * 12, z: a.pos.z + c * 12 }, tappe = (l.length ? l.map((m) => ({ x: m.x, z: m.z })) : [fine]).map((q) => ({ x: q.x, y: raso(q.x, q.z), z: q.z, scoppia: true })); const u = tappe[tappe.length - 1], ux = u.x - a.pos.x, uz = u.z - a.pos.z, ud = Math.hypot(ux, uz); if (ud < 7) { /* bersaglio vicino: il lampo gli passa attraverso e corre oltre, senza scoppiare, così resta lungo */ const x = ud > 0.5 ? a.pos.x + (ux / ud) * 8 : a.pos.x + s * 8, z = ud > 0.5 ? a.pos.z + (uz / ud) * 8 : a.pos.z + c * 8; tappe.push({ x, y: raso(x, z), z, scoppia: false }); }
    this.palla(p.x, p.y, p.z, 1.1 * r, 0.4, T.azzurro, 1); this.raggiera(p.x, p.y, p.z, 10, 1.4 * r, 0.05, 0.3, [T.azzurro], 1); this.palla(p.x, p.y, p.z, 0.8 * r, 0.26, T.azzurro, 0, 0.05, [0, 0, 0], 1);
    let da = { x: a.pos.x + s * 0.7, y: raso(a.pos.x + s * 0.7, a.pos.z + c * 0.7), z: a.pos.z + c * 0.7 }, quando = 0; tappe.forEach((q, i) => { const f = q.scoppia ? 0.88 ** i : 0.88, dx = q.x - da.x, dy = q.y - da.y, dz = q.z - da.z, d = Math.max(0.5, Math.hypot(dx, dy, dz)), t = Math.max(0.07, d / 60), parte = da, via = quando;
      this.k.tra(via, () => { this.cometa(parte, q, t, 0.42 * f * r, 9, T.azzurro); for (const [col, w, dur, rit] of [[T.azzurro, 0.62, 0.5, t * 0.6], [T.luce, 0.44, 0.4, t], [DEL_GRADO, 0.32, 0.45, t]] as const) P.nasce({ x: q.x, y: q.y, z: q.z, vx: dx / d, vy: dy / d, vz: dz / d, durata: dur, colore: this.tinge(col), tipo: FULMINE, grandezza: w * f * r, giro: -d * 1.02, ritardo: rit }); const k = Math.min(14, Math.ceil(d / 0.6)); for (let j = 0; j < k; j++) { const w = (j + Math.random()) / k; this.boato(parte.x + dx * w + caso(-0.2, 0.2), parte.y + dy * w + caso(-0.15, 0.2), parte.z + dz * w + caso(-0.2, 0.2), caso(0.2, 0.5) * f * r, caso(0.35, 0.7), T.azzurro, 0.1, 0, t * w, [(dx / d) * 1.5, 0.5, (dz / d) * 1.5]); } });
      if (q.scoppia) this.k.tra(via + t, () => { const y = q.y + 0.4; this.palla(q.x, y, q.z, 1.05 * f * r, 0.28, T.azzurro, 0, 0, [0, 0, 0], 1); this.boato(q.x, y, q.z, 1.4 * f * r, 0.8, T.azzurro, 0.25, 2); this.raggiera(q.x, y, q.z, 10 + g, 2.1 * f * r, 0.10 * f * r, 0.42, [T.luce, T.azzurro], 0, 0.03); this.braci(q.x, y, q.z, 5 + g, 4.5 * f, T.azzurro); this.k.lampo(q.x, y + 0.4, q.z, T.azzurro, 3.5 * f, 0.2); if (a.mio) this.k.scuoti(0.14); });
      da = q; quando += t + 0.04; });
  }
  /** una nube rosa e azzurra sale dai piedi e si chiude in una sfera di pizzo bianco che gira attorno al corpo */
  private velo(a: Autore) {
    const g = this.k.grado(), r = this.addosso, { x, y, z } = a.pos; this.basso(a, 8, T.perlaAzzurra, 0.1); this.boato(x, y + 0.6, z, 1.7 * r, 1.05, T.perlaRosa, 0.1, 2, 0, [0, 1.5, 0]); this.boato(x, y + 1.3, z, 1.9 * r, 1.1, T.perlaAzzurra, 0.1, 2, 0.12, [0, 1, 0]); for (let i = 0; i < 6; i++) { const b = (i / 6) * 6.283, dx = Math.sin(b) * 0.95, dz = Math.cos(b) * 0.95; if (!this.davanti(dx, dz)) this.vampa(x + dx, y, z + dz, caso(1.7, 2.3) * r, 0.95, i % 2 ? T.perlaRosa : T.perlaAzzurra, 0.05, 0.35, 0.03 * i); } this.velame(a, 1.85 * r, 1.3, T.perlaAzzurra, 1, 0, 0.06);
    this.k.tra(TEMPI_ECLISSARIO.potenziamento, () => { this.resta(a, 'velo_cinereo', 2.5); const h = a.petto(); this.palla(h.x - Math.sin(a.dir) * 0.5, h.y, h.z - Math.cos(a.dir) * 0.5, 0.9 * r, 0.2, T.perlaAzzurra, 0, 0, [0, 0, 0], 1); this.velame(a, 1.7 * r, 1.2, T.luce, 0.7); this.velame(a, 1.95 * r, 0.9, T.perlaRosa, 0.4, 0, 0.05); this.addossoVia(a, (e) => e.scatta(T.perlaAzzurra, T.perlaRosa, 0.35, 0.5)); this.brilla(a.pos.x, a.pos.y + 1.2, a.pos.z, 10 + g * 3, T.perlaRosa, 0.9, 0.6); this.k.lampo(a.pos.x, a.pos.y + 1.4, a.pos.z, T.perlaAzzurra, 3, 0.45); });
  }
  /** dietro le spalle sorge un fuoco d'oro, poi il sole gli scoppia addosso: raggi lunghissimi verso l'alto e una tenda di luce */
  private alba(a: Autore) {
    const g = this.k.grado(), r = this.addosso, D = this.k.destra, x = a.pos.x + D.z * 0.6, z = a.pos.z - D.x * 0.6, y = a.pos.y; this.basso(a, 8, T.arancio, 0.3); for (let i = -2; i <= 2; i++) this.vampa(x + D.x * i * 0.5, y, z + D.z * i * 0.5, (3 - Math.abs(i) * 0.45) * r, 1.2, i % 2 ? T.arancio : T.sole, 0.15, 0.2, 0.05 * Math.abs(i)); this.palla(x, y + 1.3, z, 1.3 * r, 0.5, T.arancio);
    this.k.tra(TEMPI_ECLISSARIO.potenziamento, () => { this.resta(a, 'patto_sangue', 2.5); this.palla(x, y + 1.45, z, 2.1 * r, 0.4, T.sole, 0, 0, [0, 0, 0], 1); this.boato(x, y + 1.4, z, 2.2 * r, 1.1, T.arancio, 0.2, 2, 0, [0, 0.6, 0]); this.raggiera(x, y + 1.4, z, 18 + g * 2, 3.3 * r, 0.13 * r, 0.75, [T.sole, T.arancio], 0, 0.12, 0, -0.1); this.tenda(x, y, z, 1.25 * r, 4 * r, 1, T.arancio); this.addossoVia(a, (e) => e.scatta(T.sole, T.cremaScura, 0.4, 0.6)); this.braci(a.pos.x, y + 1.2, a.pos.z, 14 + g * 3, 4, T.sole, 1.2); this.k.lampo(x, y + 1.8, z, T.sole, 3.5, 0.5); });
  }

  // ---------------------------------------------------------------- le aure che restano, ognuna di una forma sua: poca roba e bassa, il nome e il nemico si vedono
  override readonly aure = ['lama_vorace', 'guscio_ombra', 'velo_cinereo', 'patto_sangue'] as const; private passo = 0;
  override aura(id: string, acceso: boolean) {
    if (id === 'lama_vorace') { /* lingue scure che salgono dal lato della spada */ if (this.tocca(id, acceso, 0.3)) { const b = this.passo++ * 2.4; this.lega({ x: Math.sin(b) * 0.42, y: 0.35, z: Math.cos(b) * 0.42, vx: 0, vy: 0.5, vz: 0, durata: 0.9, colore: this.passo % 3 ? T.cremisi : T.viola, tipo: PENNACCHIO, grandezza: 1.0, peso: 0.9, freno: 0.5, giro: b % 2 > 1 ? 1.2 : -1.2 }); } }
    else if (id === 'guscio_ombra') { /* aghi neri corti che spuntano e rientrano attorno al busto */ if (this.tocca(id, acceso, 0.22)) for (let i = 0; i < 3; i++) { const b = caso(0, 6.28), u = caso(-0.5, 0.7); this.lega({ x: Math.sin(b) * 0.25, y: 1.0, z: Math.cos(b) * 0.25, vx: Math.sin(b), vy: u, vz: Math.cos(b), durata: 0.6, colore: i ? T.viola : DEL_GRADO, tipo: AGO, grandezza: 0.035, giro: caso(0.6, 1.0), peso: 0, freno: 1 }); } }
    else if (id === 'velo_cinereo') { /* la sfera di pizzo, appena visibile */ if (this.tocca(id, acceso, 0.6)) this.lega({ x: 0, y: 1.02, z: 0, vx: 0, vy: 0, vz: 0, durata: 1.3, colore: this.passo++ % 2 ? T.velo : T.veloRosa, tipo: VELAME, grandezza: 1.45, peso: 0.25, freno: 0, giro: 0 }); }
    else if (this.tocca(id, acceso, 0.45)) /* luce d'alba che sale piano dai piedi */ this.lega({ x: caso(-0.35, 0.35), y: 0.05, z: caso(-0.35, 0.35), vx: 0, vy: 0, vz: 0, durata: 1.1, colore: this.passo++ % 3 ? T.velato : DEL_GRADO, tipo: TENDA, grandezza: 0.55, giro: 1.9 });
  }

  /** quello che resta addosso finché il potenziamento dura: un orlo sottile, mai un mantello */
  tiene(ha: (id: string) => boolean, grado: (id: string) => number) {
    if (ha('patto_sangue')) return { colore: T.sole, colore2: T.cremaScura, forza: 0.22, gonfia: 0.012, grado: Math.min(3, grado('patto_sangue')) };
    if (ha('velo_cinereo')) return { colore: T.perlaAzzurra, colore2: T.perlaRosa, forza: 0.22, gonfia: 0.01, grado: 0 };
    if (ha('lama_vorace')) return { colore: T.cremisi, colore2: T.violaScuro, forza: 0.2, gonfia: 0.012, grado: 0 };
    if (ha('guscio_ombra')) return { colore: T.viola, colore2: T.violaScuro, forza: 0.32, gonfia: 0.018, grado: 0 };
    return null;
  }
  aggiorna(t: number) { this.t = t; }
}
