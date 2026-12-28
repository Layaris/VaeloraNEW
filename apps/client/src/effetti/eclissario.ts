// Le undici abilità dell'Eclissario (docs/03, docs/39, CONTRATTI "Magia bianca dell'Eclissario: APPROVATA"). Rifatte la seconda volta il 27/12/2026 dopo "sembra una roba da fumetto": solo fuoco, fumo, scintille e braci, scuri e poco accesi. Niente aghi, falci, cerchi, righe né gusci.
//   Via dell'Ombra, nero e viola scuro, brace per il Balzo: Morso mascelle di fumo · Artiglio tre squarci · Balzo terra che esplode · Esplosione anello di fuoco · Lama Vorace la spada prende fuoco · Guscio d'Ombra due nastri di fumo
//   Via della Luce, bianco e azzurro spento, oro nei dettagli: Astro palla di fuoco pallido · Fiamma Pallida fuoco che sale da terra · Riflessi saetta raso terra · Velo di Perla due nastri di seta · Patto dell'Alba fuoco dietro le spalle
// Ogni magia ha tre tempi (docs/39): si raccoglie, lampo quasi bianco, poi fuoco e fumo che si consumano per circa un secondo. Quello che è grande sta dietro il corpo. I tempi sono quelli della simulazione (TEMPI in combattimento/mosse.ts).
import * as THREE from 'three';
import type { Autore, Mira } from './abilita.ts';
import { Arte, caso, DEL_GRADO } from './arte.ts';
import { BOATO, PENNACCHIO } from './magia.ts';
import { BRACE, POLVERE } from './particelle.ts';

const C = (r: number, g: number, b: number) => new THREE.Color(r, g, b);
export const TINTE_ECLISSARIO = {
  viola: C(0.33, 0.07, 0.86), violaScuro: C(0.06, 0.01, 0.22), cremisi: C(0.95, 0.02, 0.10), cremisiScuro: C(0.20, 0.0, 0.03), ombra: C(0.022, 0.012, 0.045), spina: C(0.10, 0.018, 0.27),
  luce: C(0.86, 0.95, 1.08), azzurro: C(0.17, 0.40, 0.72), azzurroScuro: C(0.02, 0.09, 0.32), notte: C(0.012, 0.022, 0.085), pallida: C(0.60, 0.74, 0.96), oro: C(0.86, 0.50, 0.12), perlaAzzurra: C(0.22, 0.44, 0.70), perlaRosa: C(0.56, 0.50, 0.42), crema: C(1.0, 0.80, 0.52), cremaScura: C(0.86, 0.50, 0.24), rosso: C(0.62, 0.012, 0.045), sole: C(1.0, 0.52, 0.10), arancio: C(1.0, 0.30, 0.04), cielo: C(0.05, 0.22, 0.62), fiamma: C(0.24, 0.46, 0.80), magenta: C(0.46, 0.05, 0.40), brace: C(1.0, 0.10, 0.05), velo: C(0.10, 0.28, 0.5), veloRosa: C(0.42, 0.14, 0.26), velato: C(0.30, 0.13, 0.03),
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
      case 'esplosione_ombra': this.basso(a, 7, T.ombra, 1); this.raggiera(a.pos.x, a.pos.y + 1.1, a.pos.z, 30, 2.6, 0.07, 0.34, [T.viola, T.cremisi], 0, 0.1, 1); this.k.tra(t.esplosione_ombra, () => this.esplosione(a)); return true;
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
  /** prima di una magia: faville che corrono dentro la mano, dove cresce una fiammella */
  private raccoglie(a: Autore, c: THREE.Color, scura: THREE.Color, sec: number) {
    for (let i = 0; i < 4; i++) this.k.tra((i / 4) * sec * 0.8, () => { const m = this.mano(a); this.raggiera(m.x, m.y, m.z, 6 + this.k.grado(), 0.75, 0, 0.18, [c], 0, 0.05, 1); this.vampa(m.x, m.y - 0.16, m.z, 0.26 + i * 0.09, 0.26, c, 0.2, 0.4); });
    this.fumo(a.pos.x, a.pos.y, a.pos.z, scura === T.notte ? 3 : 7, 0.6, 0.4, scura, 0.9, scura === T.notte ? 0.8 : 1.1);
  }

  // ---------------------------------------------------------------- Via dell'Ombra
  /** il buio cala dall'alto e sale da terra come due mascelle di fumo, si chiude sul nemico e lì scoppia un fuoco viola scuro */
  private morso(a: Autore) {
    const m = this.k.sul(a, 2, 4, 0.7), y = m.y + Math.min(1.1, m.alto * 0.6), D = this.k.destra, r = this.addosso;
    for (const su of [1, -1]) for (let i = -2; i <= 2; i++) { const u = i * 0.3 * r, h = (1.15 - Math.abs(i) * 0.16) * r; this.boato(m.x + D.x * u, y + su * h, m.z + D.z * u, 0.5 * r, 0.42, i % 2 ? T.viola : T.ombra, 1, 2, 0.01 * Math.abs(i), [-D.x * u * 2, -su * h * 5.5, -D.z * u * 2]); }
    this.k.tra(0.13, () => { this.impatto(m.x, y, m.z, 0.9 * r, T.viola, T.viola, T.ombra, 0.5); this.vampa(m.x, m.y, m.z, 1.5 * r, 0.8, T.viola, 0.5, 0.35); if (a.mio) this.k.scuoti(0.24); });
  }
  /** la mano si carica, poi strappa: tre squarci di fuoco viola scuro sul nemico, scintille, e la forza rubata torna indietro in faville */
  private artiglio(a: Autore) {
    const g = this.k.grado(), r = this.cresce, s = Math.sin(a.dir), c = Math.cos(a.dir), p = a.petto(), m = this.k.sul(a, 2.6, 5, 0.95), d = Math.max(1.4, Math.hypot(m.x - p.x, m.z - p.z)), x = p.x + s * d, z = p.z + c * d, y = Math.max(p.y - 0.1, this.k.altezza(x, z) + 1), D = this.k.destra, h = this.mano(a);
for (let i = 0; i < 3; i++) { const l = (i - 1) * 0.5 * r; this.squarcio(x + D.x * l, y - l * 0.3, z + D.z * l, (1.7 - Math.abs(i - 1) * 0.3) * r, -0.95, a.dir, 1.05 * r, [T.viola, T.viola, T.ombra], 0.04 + i * 0.03, 0.4); if (i !== 1) this.vampa(x + D.x * l * 1.6, m.y, z + D.z * l * 1.6, 1.3 * r, 0.8, T.viola, 0.3, 0.35, 0.05); }
    this.k.tra(0.06, () => { this.impatto(x, y, z, 0.8 * r, T.viola, T.viola, T.ombra, 0.5); if (a.mio) this.k.scuoti(0.34); });
    this.corrono({ x, y, z }, h, 16 + g * 4, 0.5, 0.42, T.viola, 0.22); this.corrono({ x, y, z }, p, 8 + g * 2, 0.4, 0.5, T.cremisi, 0.3); // il mana bruciato torna indietro
  }
  /** ricade e la terra esplode: una tenda di luce cremisi alta tre corpi, un cerchio di fuoco che si allarga, fumo nero e braci */
  private balzo(a: Autore) {
    const g = this.k.grado(), r = this.cresce, { x, z } = a.pos, y = this.k.altezza(x, z), s = Math.sin(a.dir), c = Math.cos(a.dir), m = a.mira?.(3.2, 1.2) ?? null, cx = m ? m.x : x + s * 1.5, cz = m ? m.z : z + c * 1.5, cy = this.k.altezza(cx, cz), D = this.k.destra, ax = x + D.z * 0.6, az = z - D.x * 0.6, ox = cx + D.z * 1.2, oz = cz - D.x * 1.2, oy = this.k.altezza(ox, oz); /* il fuoco attorno nasce un passo più in là: l'eroe ci sta davanti, non dentro */
    this.vampa(ox, oy, oz, (6.2 * r) * 0.8, 0.95, T.brace, 0.35, 0.25); this.vampa(ox + s * 0.7, oy, oz + c * 0.7, (5 * r) * 0.8, 0.85, T.brace, 0.35, 0.25, 0.04); this.dilaga(ax, az, 4.6 * 0.5, 1, T.brace, 0.85); this.boato(ox, oy + 0.9, oz, 2.2 * r, 1.05, T.brace, 0.5, 2, 0.02, [0, 0.9, 0]); this.boato(ox, oy + 1.5, oz, 2.5 * r, 1.4, T.ombra, 1, 2, 0.16, [0, 1.5, 0]);
    for (let i = 0; i < 9; i++) { const b = a.dir + (i / 9) * 6.283, dx = Math.sin(b), dz = Math.cos(b), px = ax + dx * 1.7, pz = az + dz * 1.7, basso = this.incontro(dx, dz) > -0.1; if (basso) { this.vampa(px, this.k.altezza(px, pz), pz, caso(0.7, 1), 0.95, T.brace, 0.5, 0.35, caso(0, 0.08)); continue; } /* lingue di fuoco che corrono in fuori: gli sbuffi tondi in fila parevano funghi (28/12) */ for (let k = 0; k < 3; k++) this.vampa(px + dx * k * 0.55 + caso(-0.2, 0.2), this.k.altezza(px, pz), pz + dz * k * 0.55 + caso(-0.2, 0.2), caso(1.1, 1.7) * (1 - k * 0.2) * r, caso(0.7, 1), T.brace, 0.4, 0.2, 0.02 + k * 0.05); if (i % 2) this.vampa(px + dx * 0.9, this.k.altezza(px, pz), pz + dz * 0.9, caso(1.9, 2.7) * r, 1.05, T.brace, 0.5, 0.35, 0.06 + caso(0, 0.1)); }
    this.braci(cx, cy + 0.5, cz, 26 + g * 4, 8, T.brace, 1); this.k.nuvola(x, z, 10, 3, 0.5); this.k.lampo(cx, cy + 1.6, cz, T.brace, 6, 0.45); a.energia?.scatta(T.cremisi, T.violaScuro, 0.3, 0.6); if (a.mio) this.k.scuoti(0.55);
  }
  /** le faville corrono dentro il corpo, il fumo nero sale dai piedi; poi il buio scoppia in un anello di fuoco viola scuro largo quattro metri e mezzo */
  private esplosione(a: Autore) {
    const g = this.k.grado(), r = this.cresce, { x, y, z } = a.pos; this.dilaga(x, z, 5.4 * 0.5, 1.05, T.viola, 0.4); this.boato(x, y + 0.9, z, 1.5 * r, 1.1, T.ombra, 1, 2, 0.3, [0, 0.5, 0]); for (let i = 0; i < 9; i++) { const b = (i / 9) * 6.283 + 0.3, dx = Math.sin(b), dz = Math.cos(b), e = caso(1.6, 2.3); if (this.incontro(dx, dz) < 0.25) this.vampa(x + dx * e, this.k.altezza(x + dx * e, z + dz * e), z + dz * e, caso(2.2, 3.3) * r, 1.15, T.viola, 0.3, 0.3, caso(0, 0.1)); }
    const n = 11; for (let i = 0; i < n; i++) { const b = (i / n) * 6.283 + caso(-0.1, 0.1), dx = Math.sin(b), dz = Math.cos(b), basso = this.incontro(dx, dz) > 0.2; if (basso) { this.vampa(x + dx * 1.9, this.k.altezza(x + dx * 1.9, z + dz * 1.9), z + dz * 1.9, caso(0.7, 1), 0.95, T.viola, 0.5, 0.35, caso(0, 0.08)); continue; } /* fiamme viola che si allargano, non bolle (28/12) */ for (let k = 0; k < 3; k++) { const e = 1.1 + k * 0.7, fx = x + dx * e + caso(-0.2, 0.2), fz = z + dz * e + caso(-0.2, 0.2); this.vampa(fx, this.k.altezza(fx, fz), fz, caso(1.3, 1.9) * (1 - k * 0.16) * r, caso(0.75, 1.05), T.viola, 0.3, 0.2, k * 0.05 + caso(0, 0.03)); } }
    this.raggiera(x, y + 1.1, z, 26 + g * 3, 3.4 * r, 0.1, 0.6, [T.viola, T.cremisi], 0, 0.05);
    this.braci(x, y + 0.8, z, 22 + g * 3, 8, T.viola, 0.7); a.energia?.scatta(T.viola, T.violaScuro, 0.4, 0.9); this.k.lampo(x, y + 1.8, z, T.viola, 6, 0.45); if (a.mio) this.k.scuoti(0.55);
  }
  /** il fumo nero si stringe attorno alla lama, che prende fuoco dal manico alla punta */
  private vorace(a: Autore) {
    const g = this.k.grado(), r = this.addosso; this.raggiera(a.pos.x, a.pos.y + 1.4, a.pos.z, 20 + g * 3, 1.6 * r, 0, 0.36, [T.viola, T.cremisi], 0, 0.2, 1);
    const n = this.quanti(34 + g * 5); for (let i = 0; i < n; i++) this.k.tra(0.12 + (i / n) * 0.56, () => { const u = i / n, l = caso(0, Math.min(1, 0.25 + u * 1.4)), h = a.petto(), q = this.k.lama?.(a, l) ?? { x: h.x + Math.sin(a.dir) * (0.3 + l * 0.6), y: h.y + 0.1 + l * 0.5, z: h.z + Math.cos(a.dir) * (0.3 + l * 0.6) }; this.vampa(q.x, q.y - 0.14, q.z, caso(0.5, 0.8) * r, caso(0.34, 0.5), i % 6 ? T.viola : T.cremisi, 0.3, 0.35); if (i % 2) this.braci(q.x, q.y, q.z, 1, 1.3, T.cremisi, 1); });
    this.k.tra(TEMPI_ECLISSARIO.potenziamento + 0.2, () => { const p = this.k.lama?.(a, 0.5)?.clone() ?? a.petto(); this.raggiera(p.x, p.y, p.z, 14, 1.4 * r, 0.07, 0.45, [T.cremisi, T.viola], 0, 0.05); a.energia?.scatta(T.cremisi, T.violaScuro, 0.4, 0.6); this.k.lampo(p.x, p.y + 0.3, p.z, T.viola, 3, 0.35); this.resta(a, 'lama_vorace', 2.5); });
  }
  /** il fumo nero sale da terra, gira attorno al corpo in due nastri scuri e si posa sulla corazza */
  private guscio(a: Autore) {
    const g = this.k.grado(), r = this.addosso, { x, y, z } = a.pos; /* solo i due nastri: la nuvola grigia dietro le spalle e i ciuffi viola a terra sembravano cotone */ this.avvolge(a, TEMPI_ECLISSARIO.potenziamento + 0.25, 1.7, [T.violaScuro, T.viola], 1.15, 0.2 * r, 0.6);
    this.k.tra(TEMPI_ECLISSARIO.potenziamento, () => { this.addossoVia(a, (e) => { e.avvolgi(T.violaScuro, T.violaScuro, 1, 0.7, 0.012, 0.25); e.scatta(T.viola, T.violaScuro, 0.3, 0.45); }); const h = a.petto(); this.raggiera(h.x, h.y, h.z, 14 + g * 2, 1.7 * r, 0, 0.5, [T.viola], 0, 0.06); this.brilla(x, y + 1, z, 8 + g * 3, T.viola, 1); this.k.lampo(x, y + 1.4, z, T.viola, 3, 0.35); this.resta(a, 'guscio_ombra', 2.5); });
  }

  // ---------------------------------------------------------------- Via della Luce
  /** Schegge di luce: il colpo base, fino a undici metri */
  schegge(a: Autore, verso?: Mira | null) {
    const p = this.mano(a), m = verso ?? a.mira?.(11, 0.5) ?? null, s = Math.sin(a.dir), c = Math.cos(a.dir), x1 = m ? m.x : p.x + s * 11, z1 = m ? m.z : p.z + c * 11, y1 = m ? m.y + Math.min(1.3, m.alto * 0.6) : p.y, d = Math.max(0.8, Math.hypot(x1 - p.x, z1 - p.z)), t = d / 28, v = [(x1 - p.x) / t, (y1 - p.y) / t, (z1 - p.z) / t] as const;
    this.palla(p.x, p.y, p.z, 0.2, t, T.luce, 0, 0, v, 1); this.coda(p, { x: x1, y: y1, z: z1 }, t, 0.2, 0.32, [T.azzurro, T.luce]); this.corrono(p, { x: x1, y: y1, z: z1 }, 5, 0.1, t * 1.15, T.azzurro);
    if (m) this.k.tra(t, () => { this.boato(x1, y1, z1, 0.8, 0.55, T.azzurro, 0.35, 2); this.vampa(x1, y1 - 0.3, z1, 0.7, 0.5, T.azzurro, 0.3, 0.4); this.raggiera(x1, y1, z1, 12, 1.1, 0.06, 0.3, [T.azzurro, T.luce]); this.k.lampo(x1, y1, z1, T.azzurro, 2, 0.18); });
  }
  /** una palla di fuoco pallido che rotola nell'aria e lascia una scia di fiamme; dove arriva scoppia e brucia da terra */
  private astro(a: Autore) {
    const g = this.k.grado(), r = this.cresce, p = this.mano(a), m = a.mira?.(15, 0.45) ?? null, s = Math.sin(a.dir), c = Math.cos(a.dir), x1 = m ? m.x : p.x + s * 15, z1 = m ? m.z : p.z + c * 15, y1 = m ? m.y + Math.min(1.25, m.alto * 0.6) : Math.max(p.y, this.k.altezza(x1, z1) + 1), d = Math.max(1, Math.hypot(x1 - p.x, z1 - p.z) - (m ? 0.3 : 0)), t = d / VOLO_ASTRO, vx = (x1 - p.x) / t, vy = (y1 - p.y) / t, vz = (z1 - p.z) / t;
    this.boato(p.x, p.y, p.z, 0.8 * r, 0.5, T.azzurro, 0.3, 2); this.raggiera(p.x, p.y, p.z, 10, 1.3 * r, 0.07, 0.3, [T.azzurro, T.luce]); this.palla(p.x, p.y, p.z, 0.42 * r, t + 0.02, T.luce, 0, 0, [vx, vy, vz], 1); for (let i = 0; i < 3; i++) this.boato(p.x, p.y, p.z, (0.62 - i * 0.12) * r, t + 0.3, i ? T.azzurro : T.fiamma, 0.35, 0, i * 0.03, [vx, vy, vz]);
    this.coda(p, { x: x1, y: y1, z: z1 }, t, 0.55 * r, 0.62, [T.azzurro, T.luce], 0.02); this.braci(p.x, p.y, p.z, 8, 3, T.oro);
    this.k.tra(t, () => { this.impatto(x1, y1, z1, 1.35 * r, T.azzurro, T.luce, T.cielo, 0.25); this.vampa(x1, this.k.altezza(x1, z1), z1, 2.3 * r, 0.95, T.fiamma, 0.3, 0.3); this.dilaga(x1, z1, 3.2 * r * 0.5, 0.9, T.azzurro, 0.4); this.raggiera(x1, y1, z1, 12 + g * 2, 3.6 * r, 0.16 * r, 0.6, [T.luce, T.azzurro], 0, 0.06); this.braci(x1, y1, z1, 12 + g * 2, 6, T.oro); if (a.mio) this.k.scuoti(0.3); });
  }
  /** la terra si apre e sale un fuoco pallido, bianco nel cuore e azzurro sull'orlo; poi l'area continua a bruciare bassa */
  private fiamma(a: Autore) {
    const g = this.k.grado(), r = this.cresce, m = this.k.sul(a, 7, 14, 0.5), cx = m.x, cz = m.z, cy = this.k.altezza(cx, cz), R = 3.5; this.dilaga(cx, cz, 4.4 * 0.5, 1.1, T.azzurro, 0.35); this.boato(cx, cy + 1.2, cz, 2.6 * r, 1.05, T.azzurro, 0.2, 2, 0.03, [0, 1.2, 0]); this.vampa(cx, cy, cz, (4.6 * r) * 0.8, 0.8, T.azzurro, 0.35, 0.25); this.vampa(cx, cy, cz, 4.4 * r, 1.25, T.fiamma, 0.15, 0.35, 0.02);
    for (let i = 0; i < 10; i++) { const b = (i / 10) * 6.283 + caso(-0.15, 0.15), dx = Math.sin(b), dz = Math.cos(b), x = cx + dx * 1.5, z = cz + dz * 1.5; this.boato(x, this.k.altezza(x, z) + 0.5, z, 1.1 * r, 0.9, T.azzurro, 0.25, 0, 0.03 + caso(0, 0.05), [dx * 5, 0.6, dz * 5]); const e = caso(1.9, 2.9), X = cx + dx * e, Z = cz + dz * e; this.vampa(X, this.k.altezza(X, Z), Z, caso(2, 3) * r, 1.15, T.fiamma, 0.15, 0.3, 0.08 + caso(0, 0.12)); }
    this.raggiera(cx, cy + 0.5, cz, 12, 3.4 * r, 0.14 * r, 0.55, [T.luce, T.azzurro], 0, 0.05, 0, 0.05); const n = Math.max(11, this.quanti(15 + g)); for (let i = 1; i <= 6; i++) this.k.tra(i * 0.32, () => { for (let j = 0; j < n; j++) { const b = j * 2.399 + i, d = R * 0.92 * Math.sqrt((j + 0.5) / n), x = cx + Math.sin(b) * d, z = cz + Math.cos(b) * d; this.vampa(x, this.k.altezza(x, z) - 0.1, z, caso(2.1, 3.3) * r * (1 - 0.35 * (d / R)), caso(0.75, 1.05), j % 3 ? T.fiamma : T.pallida, 0.12, caso(0.35, 0.7), caso(0, 0.25)); } }); // resta basso: il nemico si vede
    this.braci(cx, cy + 0.4, cz, 22 + g * 4, 6, T.pallida, 1.1); this.k.lampo(cx, cy + 1.6, cz, T.pallida, 6, 0.45); if (a.mio) this.k.scuoti(0.45);
  }
  /** un lampo lunghissimo raso terra che salta da un nemico all'altro; a ogni salto uno scoppio di luce un po' più piccolo */
  private riflessi(a: Autore) {
    const g = this.k.grado(), r = this.cresce, p = this.mano(a), l = (a.tutti?.(14, 0.6) ?? []).slice(0, 4), s = Math.sin(a.dir), c = Math.cos(a.dir), raso = (x: number, z: number) => this.k.altezza(x, z) + 0.45; const fine = { x: a.pos.x + s * 12, z: a.pos.z + c * 12 }, tappe = (l.length ? l.map((m) => ({ x: m.x, z: m.z })) : [fine]).map((q) => ({ x: q.x, y: raso(q.x, q.z), z: q.z, scoppia: true })); const u = tappe[tappe.length - 1], ux = u.x - a.pos.x, uz = u.z - a.pos.z, ud = Math.hypot(ux, uz); if (ud < 7) { /* bersaglio vicino: il lampo gli passa attraverso e corre oltre, senza scoppiare, così resta lungo */ const x = ud > 0.5 ? a.pos.x + (ux / ud) * 8 : a.pos.x + s * 8, z = ud > 0.5 ? a.pos.z + (uz / ud) * 8 : a.pos.z + c * 8; tappe.push({ x, y: raso(x, z), z, scoppia: false }); }
    this.raggiera(p.x, p.y, p.z, 14, 1.4 * r, 0.05, 0.3, [T.azzurro, T.luce]); this.boato(p.x, p.y, p.z, 0.6 * r, 0.45, T.azzurro, 0.3, 2);
    let da = { x: a.pos.x + s * 0.7, y: raso(a.pos.x + s * 0.7, a.pos.z + c * 0.7), z: a.pos.z + c * 0.7 }, quando = 0; tappe.forEach((q, i) => { const f = q.scoppia ? 0.88 ** i : 0.88, dx = q.x - da.x, dy = q.y - da.y, dz = q.z - da.z, d = Math.max(0.5, Math.hypot(dx, dy, dz)), t = Math.max(0.07, d / 60), parte = da, via = quando;
      this.k.tra(via, () => { /* una saetta sola, bianca e sottile, che dura un attimo; poi la strada che ha fatto resta in fiamme basse */ this.fulmine(parte, q, T.luce, 0.24 * f * r, 0.16); this.fulmine(parte, q, T.azzurro, 0.2 * f * r, 0.13, 0.09); this.coda(parte, q, t, 0.4 * f * r, 0.5, [T.azzurro, T.luce]); });
      if (q.scoppia) this.k.tra(via + t, () => { const y = q.y + 0.4; this.vampa(q.x, this.k.altezza(q.x, q.z), q.z, 1.5 * f * r, 0.8, T.fiamma, 0.3, 0.35); this.boato(q.x, y, q.z, 1.2 * f * r, 0.8, T.azzurro, 0.25, 2); this.raggiera(q.x, y, q.z, 10 + g, 2.1 * f * r, 0.10 * f * r, 0.42, [T.luce, T.azzurro], 0, 0.03); this.braci(q.x, y, q.z, 5 + g, 4.5 * f, T.azzurro); this.k.lampo(q.x, y + 0.4, q.z, T.azzurro, 3.5 * f, 0.2); if (a.mio) this.k.scuoti(0.14); });
      da = q; quando += t + 0.04; });
  }
  /** una nube di cenere chiara e azzurra (non più rosa: pareva zucchero) sale dai piedi, gira stretta attorno al corpo come un nastro di seta e si apre in fili di luce */
  private velo(a: Autore) {
    const g = this.k.grado(), r = this.addosso, { x, y, z } = a.pos; for (let i = 0; i < 6; i++) { const b = (i / 6) * 6.283, dx = Math.sin(b) * 0.95, dz = Math.cos(b) * 0.95; if (!this.davanti(dx, dz)) this.vampa(x + dx, y, z + dz, caso(1.7, 2.3) * r, 0.95, i % 2 ? T.perlaRosa : T.perlaAzzurra, 0.05, 0.35, 0.03 * i); } /* niente guscio tondo e niente nuvolette: due nastri di seta e luce che salgono girando attorno al corpo */ this.avvolge(a, TEMPI_ECLISSARIO.potenziamento, 1.8, [T.perlaRosa, T.perlaAzzurra], 1.2, 0.21 * r, 0.6);
    this.k.tra(TEMPI_ECLISSARIO.potenziamento, () => { this.resta(a, 'velo_cinereo', 2.5); const h = a.petto(); this.raggiera(h.x, h.y, h.z, 12 + g, 2.2 * r, 0.07, 0.42, [T.luce, T.perlaRosa, T.perlaAzzurra], 0, 0.05); this.addossoVia(a, (e) => e.scatta(T.perlaAzzurra, T.perlaRosa, 0.35, 0.5)); this.brilla(a.pos.x, a.pos.y + 1.2, a.pos.z, 10 + g * 3, T.perlaRosa, 0.9, 0.6); this.k.lampo(a.pos.x, a.pos.y + 1.4, a.pos.z, T.perlaAzzurra, 3, 0.45); });
  }
  /** dietro le spalle sorge un fuoco d'oro, poi il sole gli scoppia addosso: raggi lunghissimi verso l'alto e una tenda di luce */
  private alba(a: Autore) {
    const g = this.k.grado(), r = this.addosso, D = this.k.destra, x = a.pos.x + D.z * 0.6, z = a.pos.z - D.x * 0.6, y = a.pos.y; for (let i = -2; i <= 2; i++) this.vampa(x + D.x * i * 0.5, y, z + D.z * i * 0.5, (3 - Math.abs(i) * 0.45) * r, 1.2, i % 2 ? T.arancio : T.sole, 0.15, 0.2, 0.05 * Math.abs(i));
    this.k.tra(TEMPI_ECLISSARIO.potenziamento, () => { this.resta(a, 'patto_sangue', 2.5); this.raggiera(x, y + 1.4, z, 18 + g * 2, 3.3 * r, 0.13 * r, 0.75, [T.sole, T.arancio], 0, 0.12, 0, -0.1); this.vampa(x, y, z, (4 * r) * 0.8, 1, T.arancio, 0.35, 0.25); this.addossoVia(a, (e) => e.scatta(T.sole, T.cremaScura, 0.4, 0.6)); this.braci(a.pos.x, y + 1.2, a.pos.z, 14 + g * 3, 4, T.sole, 1.2); this.k.lampo(x, y + 1.8, z, T.sole, 3.5, 0.5); });
  }

  // ---------------------------------------------------------------- le aure che restano, ognuna di una forma sua: poca roba e bassa, il nome e il nemico si vedono
  override readonly aure = ['lama_vorace', 'guscio_ombra', 'velo_cinereo', 'patto_sangue'] as const; private passo = 0;
  override aura(id: string, acceso: boolean) {
    if (id === 'lama_vorace') { /* lingue scure che salgono dal lato della spada */ if (this.tocca(id, acceso, 0.3)) { const b = this.passo++ * 2.4; this.lega({ x: Math.sin(b) * 0.42, y: 0.35, z: Math.cos(b) * 0.42, vx: 0, vy: 0.5, vz: 0, durata: 0.9, colore: T.viola, tipo: PENNACCHIO, grandezza: 0.75, peso: 0.9, freno: 0.5, giro: b % 2 > 1 ? 1.2 : -1.2 }); } }
    else if (id === 'guscio_ombra') { /* fumo scuro che striscia attorno ai piedi e sale piano */ if (this.tocca(id, acceso, 0.26)) { const b = this.passo++ * 2.4; this.lega({ x: Math.sin(b) * 0.45, y: 0.12, z: Math.cos(b) * 0.45, vx: 0, vy: 0.3, vz: 0, durata: 1.2, colore: T.ombra, tipo: BOATO, grandezza: caso(0.22, 0.34), peso: 1, freno: 0, giro: caso(-0.4, 0.4) }); } }
    else if (this.tocca(id, acceso, id === 'velo_cinereo' ? 0.2 : 0.12)) { /* il Velo è una nebbiolina pallida che gira ai piedi, il Patto faville dorate che salgono al petto */ const b = this.passo++ * 2.4, r = caso(0.3, 0.55), velo = id === 'velo_cinereo'; this.lega({ x: Math.sin(b) * r, y: caso(0.05, velo ? 0.2 : 0.5), z: Math.cos(b) * r, vx: Math.cos(b) * 0.3, vy: velo ? caso(0.15, 0.4) : caso(0.5, 0.95), vz: -Math.sin(b) * 0.3, durata: caso(0.9, 1.4), colore: velo ? (this.passo % 2 ? T.perlaAzzurra : T.perlaRosa) : this.passo % 3 ? T.oro : DEL_GRADO, tipo: velo ? POLVERE : BRACE, grandezza: velo ? caso(0.2, 0.32) : caso(0.016, 0.034), freno: 0.6 }); }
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
