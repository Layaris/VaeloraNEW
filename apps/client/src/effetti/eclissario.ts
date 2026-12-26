// Le undici abilità dell'Eclissario (docs/03, CONTRATTI "Magia bianca dell'Eclissario: APPROVATA"). Un'idea e una sagoma propria per ognuna.
//   Via dell'Ombra, viola scuro e cremisi: Morso due file di denti · Artiglio quattro unghiate parallele · Balzo una fossa di spine · Esplosione guscio nero che si apre · Lama Vorace fili che tornano alla lama · Guscio d'Ombra placche scure in cerchio
//   Via della Luce, luce chiara e bordo azzurro su blu notte, oro solo nei dettagli: Astro sfera con anello e perla · Fiamma Pallida fuoco chiaro sull'area · Riflessi schegge che rimbalzano unite da un filo · Velo di Perla conchiglia semiaperta · Patto dell'Alba sole crema con una crepa rossa
// Il centro resta leggibile: la luce sta sui bordi, sotto c'è sempre un poco di blu notte. I tempi sono quelli della simulazione (TEMPI in combattimento/mosse.ts).
import * as THREE from 'three';
import type { Autore, Mira } from './abilita.ts';
import { Arte, caso, DEL_GRADO, ORLO } from './arte.ts';
import { ANELLO, BRACE, CONCHIGLIA, CRISTALLO, DISCO, FIAMMA, FILO, POLVERE } from './particelle.ts';

const C = (r: number, g: number, b: number) => new THREE.Color(r, g, b);
export const TINTE_ECLISSARIO = {
  viola: C(0.36, 0.05, 1.05), violaScuro: C(0.06, 0.01, 0.22), cremisi: C(0.95, 0.02, 0.10), cremisiScuro: C(0.20, 0.0, 0.03), ombra: C(0.022, 0.012, 0.045), spina: C(0.10, 0.018, 0.27),
  luce: C(0.86, 0.95, 1.08), azzurro: C(0.16, 0.50, 0.95), azzurroScuro: C(0.02, 0.09, 0.32), notte: C(0.012, 0.022, 0.085), pallida: C(0.60, 0.74, 0.96), oro: C(0.86, 0.50, 0.12), perlaAzzurra: C(0.20, 0.58, 1.0), perlaRosa: C(0.95, 0.27, 0.52), crema: C(1.0, 0.80, 0.52), cremaScura: C(0.86, 0.50, 0.24), rosso: C(0.62, 0.012, 0.045),
};
const T = TINTE_ECLISSARIO;
/** secondi dall'inizio della mossa al primo colpo */
export const TEMPI_ECLISSARIO = { morso_ombra: 0.3, artiglio_spettrale: 0.3, balzo_infernale: 0.3, esplosione_ombra: 0.35, globo_vuoto: 0.25, fuoco_vuoto: 0.35, spiriti_vendicativi: 0.3, potenziamento: 0.35 } as const;
const DELLA_LUCE = new Set(['globo_vuoto', 'fuoco_vuoto', 'spiriti_vendicativi', 'velo_cinereo', 'patto_sangue']);
export const DEL_ECLISSARIO = new Set([...DELLA_LUCE, 'morso_ombra', 'artiglio_spettrale', 'balzo_infernale', 'esplosione_ombra', 'lama_vorace', 'guscio_ombra']);
/** il colore del colpo che arriva: azzurro la luce, viola l'ombra. null = non è sua */
export const dellEclissario = (id: string | undefined) => (!id || !DEL_ECLISSARIO.has(id) ? null : DELLA_LUCE.has(id) ? T.azzurro : T.viola);
const VOLO_ASTRO = 20;

export class ArteEclissario extends Arte {
  private t = 0;
  fai(id: string, a: Autore): boolean {
    const t = TEMPI_ECLISSARIO;
    switch (id) {
      case 'morso_ombra': this.k.tinta(a, T.viola, T.violaScuro, 1, 0.2); this.k.tra(t.morso_ombra - 0.06, () => this.morso(a)); return true;
      case 'artiglio_spettrale': this.k.tinta(a, T.viola, T.violaScuro, 1.1, 0.25); this.raccoglie(a, T.viola, T.ombra, 0.24); this.k.tra(t.artiglio_spettrale - 0.07, () => this.artiglio(a)); return true;
      case 'balzo_infernale': this.k.tinta(a, T.cremisi, T.violaScuro, 1, 0.3); this.fumo(a.pos.x, a.pos.y, a.pos.z, 12, 0.6, 0.5, T.ombra, 2, 1.3); this.k.tra(t.balzo_infernale, () => this.balzo(a)); return true;
      case 'esplosione_ombra': this.raccoglie(a, T.viola, T.ombra, 0.32); this.k.tra(t.esplosione_ombra, () => this.esplosione(a)); return true;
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
  private punto(x: number, y: number, z: number, c: THREE.Color, grande: number, durata: number, tipo = BRACE, ritardo = 0) { this.k.particelle.nasce({ x, y, z, vx: 0, vy: 0, vz: 0, durata, colore: this.tinge(c), tipo, grandezza: grande, giro: 0, ritardo }); }
  /** cerchi: al quarto grado restano della Via. Il rosso vicino a terra vuol dire pericolo */
  private anello(x: number, y: number, z: number, da: number, a_: number, durata: number, c: THREE.Color, scura: THREE.Color, piu: { dir?: number; inclina?: number; ritardo?: number; giraAl?: number; segui?: () => THREE.Vector3 } = {}) { const F = this.k.forme, g = F.grado; if (this.k.grado() >= 4) F.grado = 0; F.nasce('orbita', { x, y, z, dir: piu.dir ?? caso(0, 6.28), raggio: da, raggioFinale: a_, durata, colore: c, colore2: scura, inclina: piu.inclina ?? 0, ritardo: piu.ritardo, giraAl: piu.giraAl, segui: piu.segui, seme: Math.random() }); F.grado = g; }
  private lingua(x: number, y: number, z: number, c: THREE.Color, grande: number, durata: number, ritardo = 0) { this.k.particelle.nasce({ x, y, z, vx: 0, vy: caso(0.1, 0.5), vz: 0, durata, colore: c, tipo: FIAMMA, grandezza: grande, ritardo }); }

  private scheggia(x: number, y: number, z: number, vx: number, vy: number, vz: number, durata: number, c: THREE.Color, grande: number, ritardo = 0, lunga = grande * 5) { this.k.particelle.nasce({ x, y, z, vx, vy, vz, durata, colore: this.tinge(c), tipo: CRISTALLO, grandezza: grande, ritardo, giro: lunga }); }
  /** una punta che esce dalla terra e ci resta: sale in fretta e si ferma, l'orlo resta acceso */
  private spina(x: number, y: number, z: number, dx: number, dz: number, alta: number, grande: number, durata: number, c: THREE.Color, orlo: THREE.Color, ritardo = 0) { const f = 16, v = alta * f; for (const [t, k, l] of [[c, 1, 1.15], [orlo, 0.34, 0.8]] as const) this.k.particelle.nasce({ x, y: y - 0.03, z, vx: dx * v, vy: v, vz: dz * v, durata, colore: this.tinge(t), tipo: CRISTALLO, grandezza: grande * k, freno: f, giro: alta * l, ritardo }); }

  // ---------------------------------------------------------------- Via dell'Ombra
  /** due file di denti che si chiudono davanti: sopra e sotto */
  private morso(a: Autore) {
    const m = this.k.sul(a, 2, 4, 0.7), y = m.y + Math.min(1.15, m.alto * 0.6), D = this.k.destra, r = this.addosso, L = 1.25 * r;
    const dente = (u: number, su: number, scarto: number, c: THREE.Color, k: number, v: number, dur: number, rit: number) => { const l = u * L, orlo = (Math.sqrt(0.97 - u * u) - 0.445) * L * 0.94; this.k.particelle.nasce({ x: m.x + D.x * l, y: y + su * (orlo + scarto) - su * 5.4 * k, z: m.z + D.z * l, vx: 0, vy: -su * v, vz: 0, durata: dur, colore: this.tinge(c), tipo: CRISTALLO, grandezza: k, giro: k * 5.4, ritardo: rit }); };
    for (const su of [1, -1]) for (let i = -3; i <= 3; i++) { const u = (i + (su > 0 ? 0 : 0.5)) * 0.23, zanna = Math.abs(i) === 2 ? 1.35 : 1, k = 0.115 * zanna * r; if (Math.abs(u) > 0.75) continue; dente(u, su, 0.6, T.viola, k, 0.6 / 0.11, 0.11, 0); dente(u, su, 0, T.viola, k * 1.1, 0.01, 0.3, 0.11); dente(u, su, 0, DEL_GRADO, k * 0.55, 0.012, 0.26, 0.11); }
    this.k.tra(0.11, () => { for (const g of [0, Math.PI]) { this.taglio(m.x, y, m.z, L, g, 0.3, T.viola); this.taglio(m.x, y, m.z, L * 0.94, g, 0.24, T.cremisi); } this.scoppio(m.x, y, m.z, 0.7, T.viola, T.ombra, false); this.fumo(m.x, y - 0.5, m.z, 8, 0.7, 0.8, T.ombra, 1); if (a.mio) this.k.scuoti(0.2); });
  }
  /** quattro unghiate parallele, larghe cinque metri, che lasciano fumo nero */
  private artiglio(a: Autore) {
    const g = this.k.grado(), r = this.cresce, s = Math.sin(a.dir), c = Math.cos(a.dir), p = a.petto(); const m = this.k.sul(a, 2.6, 5, 0.95), d = Math.max(1.4, Math.hypot(m.x - p.x, m.z - p.z)), x = p.x + s * d, z = p.z + c * d, y = Math.max(p.y - 0.1, this.k.altezza(x, z) + 1), D = this.k.destra;
    for (let i = 0; i < 4 + (g >= 3 ? 1 : 0); i++) { const l = (i - 1.6) * 0.34 * r, k = 1.35 * r * (1 - Math.abs(i - 1.6) * 0.09), rit = i * 0.028; this.taglio(x + D.x * l, y - l * 0.42, z + D.z * l, k * 1.1, -0.95, 0.32, i % 2 ? T.cremisi : T.viola, rit); /* il colore del grado sta su un'unghiata sola: su tutte copriva di bianco il viola della Via */ if (i === 2) this.taglio(x + D.x * l, y - l * 0.42, z + D.z * l, k * 0.86, -0.95, 0.24, DEL_GRADO, rit); if (g >= 3 && i % 2) this.taglio(x + D.x * l, y - l * 0.42, z + D.z * l, k * 1.2, -0.95, 0.24, ORLO, rit + 0.03); }
    this.fumo(x, y - 0.6, z, 14, 1.3, 1.4, T.ombra, 1.6, 1.4); this.brilla(x, y, z, 8 + g * 4, T.viola, 1.2); this.k.scintille(x, y, z, a.dir, 8 + g * 3, T.cremisi, 1, 7); this.k.lampo(x, y + 0.4, z, T.viola, 3, 0.18); if (a.mio) this.k.scuoti(0.32);
    // il mana bruciato: fili sottili che tornano indietro
    for (let i = this.quanti(6 + g * 2); i > 0; i--) { const h = caso(-0.4, 0.5), l = caso(-0.7, 0.7), t = 0.4; this.filo(x + D.x * l, y + h, z + D.z * l, (p.x - x - D.x * l) / t, (p.y - y - h) / t, (p.z - z - D.z * l) / t, t, T.viola, 0.016, 0.8, false, 0.12 + caso(0, 0.12)); }
  }
  /** cade e la terra si apre in un cerchio di spine d'ombra alte e storte */
  private balzo(a: Autore) {
    const g = this.k.grado(), r = this.cresce, { x, z } = a.pos, y = this.k.altezza(x, z), n = this.quanti(20 + g * 4); this.anello(x, y + 0.1, z, 0.6, 3, 0.5, T.viola, T.violaScuro, { giraAl: 5 }); this.anello(x, y + 0.14, z, 0.4, 2.5, 0.6, T.cremisi, T.cremisiScuro, { giraAl: -4, ritardo: 0.05 });
    for (let i = 0; i < n; i++) { const b = i * 2.399, d = 0.8 + 2.1 * Math.sqrt((i + 0.5) / n), dx = Math.sin(b), dz = Math.cos(b), h = caso(0.7, 1.5) * r * (0.6 + 0.4 * (d / 2.9)), q = this.k.altezza(x + dx * d, z + dz * d); if (this.davanti(dx * d, dz * d) && d < 1.4) continue; this.spina(x + dx * d, q, z + dz * d, dx * 0.34 + caso(-0.12, 0.12), dz * 0.34 + caso(-0.12, 0.12), h, caso(0.10, 0.17) * r, caso(0.55, 0.8), T.spina, i % 4 === 0 ? T.cremisi : i % 4 === 1 ? DEL_GRADO : T.viola, d * 0.035); }
    this.fumo(x, y, z, 26, 2.2, 0.5, T.ombra, 3, 1.5); this.k.nuvola(x, z, 10, 3, 0.5); this.k.lampo(x, y + 1.4, z, T.viola, 3.5, 0.2); a.energia?.scatta(T.viola, T.violaScuro, 0.3, 0.6); if (a.mio) this.k.scuoti(0.5);
  }
  /** un guscio nero che si gonfia dal corpo e scoppia in aghi, col fumo che corre a terra */
  private esplosione(a: Autore) {
    const g = this.k.grado(), r = this.cresce, { x, y, z } = a.pos, n = this.quanti(22 + g * 5); this.k.forme.nasce('globo', { x, y: y + 1, z, raggio: 0.5, raggioFinale: 1.7, durata: 0.24, colore: T.viola, colore2: T.violaScuro });
    for (let i = 0; i < 3; i++) this.anello(x, y + 0.1 + i * 0.06, z, 0.8, 4.5 - i * 0.7, 0.5 + i * 0.08, i === 1 ? T.cremisi : T.viola, T.violaScuro, { giraAl: i % 2 ? 6 : -6, ritardo: i * 0.05 });
    for (let i = 0; i < n; i++) { const b = (i / n) * 6.283 + caso(-0.1, 0.1), su = caso(-0.05, 0.5), v = caso(12, 17), s = Math.sin(b), c = Math.cos(b); this.filo(x + s * 0.5, y + 1, z + c * 0.5, s * v, su * v * 0.5, c * v, caso(0.2, 0.28), i % 5 === 0 ? DEL_GRADO : i % 3 ? T.viola : T.cremisi, caso(0.03, 0.055) * r, caso(1.4, 2.4) * r); if (i % 2) this.scheggia(x + s * 0.4, y + 1, z + c * 0.4, s * v * 0.8, su * v * 0.45, c * v * 0.8, 0.22, T.spina, 0.085 * r, 0, 0.75 * r); }
    for (let i = this.quanti(26); i > 0; i--) { const b = caso(0, 6.28), v = caso(5, 9); this.k.particelle.nasce({ x: x + Math.sin(b) * 0.5, y: y + caso(0.1, 0.5), z: z + Math.cos(b) * 0.5, vx: Math.sin(b) * v, vy: caso(0, 0.6), vz: Math.cos(b) * v, durata: caso(0.6, 1), colore: T.ombra, tipo: POLVERE, grandezza: caso(0.5, 0.85), freno: 2.4 }); }
    a.energia?.scatta(T.viola, T.violaScuro, 0.4, 0.9); this.k.lampo(x, y + 1.8, z, T.viola, 4, 0.22); if (a.mio) this.k.scuoti(0.5);
  }
  /** fili di cremisi che da terra e dall'aria tornano alla lama: beve */
  private vorace(a: Autore) {
    const g = this.k.grado(), r = this.addosso, n = this.quanti(38 + g * 6); this.fumo(a.pos.x, a.pos.y, a.pos.z, 8, 0.8, 0.5, T.ombra, 1, 1.2); this.anello(a.pos.x, a.pos.y + 0.08, a.pos.z, 2.1, 0.5, 0.6, T.cremisi, T.violaScuro, { giraAl: 7 });
    for (let i = 0; i < n; i++) this.k.tra((i / n) * 0.42, () => { const s = Math.sin(a.dir), c = Math.cos(a.dir), h = a.petto(), mx = h.x + s * 0.35 - c * 0.4, my = h.y - 0.05, mz = h.z + c * 0.35 + s * 0.4, b = i * 2.399, d = caso(1, 1.7), x = a.pos.x + Math.sin(b) * d, y = a.pos.y + caso(0.05, 1.9), z = a.pos.z + Math.cos(b) * d, t = 0.24; if (this.davanti(Math.sin(b) * d, Math.cos(b) * d)) return; this.filo(x, y, z, (mx - x) / t, (my - y) / t, (mz - z) / t, t, i % 4 === 0 ? DEL_GRADO : i % 2 ? T.cremisi : T.viola, caso(0.035, 0.06) * r, 1.3); });
    this.k.tra(TEMPI_ECLISSARIO.potenziamento, () => { a.energia?.scatta(T.cremisi, T.violaScuro, 0.4, 0.6); this.k.lampo(a.pos.x, a.pos.y + 1.4, a.pos.z, T.cremisi, 2.2, 0.35); this.brilla(a.pos.x, a.pos.y + 1.1, a.pos.z, 8 + g * 3, T.cremisi, 0.6); });
  }
  /** placche scure che si alzano in cerchio e si chiudono come petali */
  private guscio(a: Autore) {
    const g = this.k.grado(), r = this.cresce, { x, y, z } = a.pos, n = 9 + (g >= 3 ? 3 : 0); this.fumo(x, y, z, 16, 0.9, 0.7, T.ombra, 1, 1.4);
    for (let i = 0; i < n; i++) { const b = (i / n) * 6.283, dx = Math.sin(b) * 0.95, dz = Math.cos(b) * 0.95; if (this.davanti(dx, dz)) continue; const h = (1.9 + 0.25 * (i % 2)) * (0.8 + r * 0.2); this.spina(x + dx, y, z + dz, -dx * 0.14, -dz * 0.14, h, 0.2 * r, 0.9, T.spina, i % 3 ? T.viola : DEL_GRADO, 0.03 * (i % 3)); }
    this.anello(x, y + 0.08, z, 1.9, 1, 0.6, T.viola, T.violaScuro, { giraAl: 5 }); this.k.tra(TEMPI_ECLISSARIO.potenziamento, () => { this.addossoVia(a, (e) => { e.avvolgi(T.violaScuro, T.violaScuro, 1, 0.9, 0.012, 0.25); e.scatta(T.viola, T.violaScuro, 0.35, 0.45); }); this.k.forme.nasce('globo', { x, y: y + 1, z, raggio: 1.5, raggioFinale: 1.05, durata: 0.5, colore: T.viola, colore2: T.violaScuro }); this.k.lampo(x, y + 1.4, z, T.viola, 2, 0.3); });
  }

  // ---------------------------------------------------------------- Via della Luce
  /** Schegge di luce: il colpo base, fino a undici metri */
  schegge(a: Autore, verso?: Mira | null) {
    const p = this.mano(a), m = verso ?? a.mira?.(11, 0.5) ?? null, s = Math.sin(a.dir), c = Math.cos(a.dir), x1 = m ? m.x : p.x + s * 11, z1 = m ? m.z : p.z + c * 11, y1 = m ? m.y + Math.min(1.3, m.alto * 0.6) : p.y, d = Math.max(0.8, Math.hypot(x1 - p.x, z1 - p.z)), t = d / 28, g = this.k.grado();
    for (let i = -1; i <= 1; i++) { const l = i * 0.13, rit = Math.abs(i) * 0.025, vx = (x1 - p.x) / t, vy = (y1 - p.y) / t, vz = (z1 - p.z) / t; this.filo(p.x + c * l, p.y + (i ? -0.05 : 0.05), p.z - s * l, vx, vy, vz, t, T.azzurro, 0.05, i ? 1.1 : 1.8, false, rit); this.scheggia(p.x + c * l, p.y + (i ? -0.05 : 0.05), p.z - s * l, vx, vy, vz, t, T.luce, i ? 0.05 : 0.075, rit); }
    this.punto(p.x, p.y, p.z, T.azzurro, 0.22, 0.12); if (m) this.k.tra(t, () => { for (let i = this.quanti(5 + g); i > 0; i--) { const b = caso(0, 6.28), v = caso(2.5, 5); this.filo(x1, y1, z1, Math.sin(b) * v, caso(-1.5, 3), Math.cos(b) * v, 0.18, i % 3 ? T.azzurro : T.luce, 0.026, 0.45); } });
  }
  /** una sfera di luce con un anello e una perla d'oro in orbita; dove arriva l'anello si allarga */
  private astro(a: Autore) {
    const g = this.k.grado(), r = this.cresce, p = this.mano(a), m = a.mira?.(15, 0.45) ?? null, s = Math.sin(a.dir), c = Math.cos(a.dir), x1 = m ? m.x : p.x + s * 15, z1 = m ? m.z : p.z + c * 15, y1 = m ? m.y + Math.min(1.25, m.alto * 0.6) : Math.max(p.y, this.k.altezza(x1, z1) + 1), d = Math.max(1, Math.hypot(x1 - p.x, z1 - p.z) - (m ? 0.3 : 0)), t = d / VOLO_ASTRO, nato = this.t, dove = new THREE.Vector3(p.x, p.y, p.z), vx = (x1 - p.x) / t, vy = (y1 - p.y) / t, vz = (z1 - p.z) / t;
    const ora = () => { const u = Math.min(1, (this.t - nato) / t); return dove.set(p.x + (x1 - p.x) * u, p.y + (y1 - p.y) * u, p.z + (z1 - p.z) * u); }; const R = 0.42 * r, giostra = (inc: number, k: number, c: THREE.Color) => this.k.particelle.nasce({ x: p.x, y: p.y, z: p.z, vx, vy, vz, durata: t, colore: this.tinge(c), tipo: ANELLO, grandezza: R * k, giro: inc });
    this.k.particelle.nasce({ x: p.x, y: p.y, z: p.z, vx, vy, vz, durata: t, colore: T.azzurro, tipo: BRACE, grandezza: R * 2.6 }); this.k.particelle.nasce({ x: p.x, y: p.y, z: p.z, vx, vy, vz, durata: t * 1.4, colore: T.luce, tipo: DISCO, grandezza: R, giro: 0 });
    giostra(0.45, 2.1, T.azzurro); if (g >= 1) giostra(0.39, 2.6, DEL_GRADO); if (g >= 3) giostra(0.51, 1.7, T.azzurro);
    const n = Math.max(4, Math.round(t / 0.02)); for (let i = 0; i < n; i++) this.k.tra((i / n) * t, () => { const q = ora(), b = i * 0.62, x = q.x + Math.sin(b) * R * 1.85, z = q.z + Math.cos(b) * R * 1.85, y = q.y + Math.sin(b) * 0.2; this.punto(x, y, z, T.oro, 0.12 * r, 0.12); if (i % 2) this.k.particelle.nasce({ x: q.x + caso(-0.15, 0.15), y: q.y + caso(-0.15, 0.15), z: q.z + caso(-0.15, 0.15), vx: 0, vy: 0.2, vz: 0, durata: 0.5, colore: T.notte, tipo: POLVERE, grandezza: 0.34 * r, freno: 2 }); if (i % 3 === 0) this.filo(q.x, q.y, q.z, vx * 0.05, 0, vz * 0.05, 0.3, T.azzurro, 0.05 * r, 1.2, true); });
    this.k.tra(t, () => { this.fumo(x1, y1 - 0.5, z1, 12, 0.9, 0.9, T.notte, 2, 1.5); for (let i = 0; i < 3; i++) this.k.particelle.nasce({ x: x1, y: y1, z: z1, vx: 0, vy: 0, vz: 0, durata: 0.5 + i * 0.07, colore: this.tinge(i === 1 ? DEL_GRADO : T.azzurro), tipo: ANELLO, grandezza: (1.95 - i * 0.4) * (0.85 + r * 0.15), giro: 4 * Math.PI + 0.15 + (i - 1) * 0.06 /* anelli quasi sullo stesso piano, come attorno a un pianeta: incrociati sembravano un atomo */, ritardo: i * 0.04 }); this.k.particelle.nasce({ x: x1, y: y1, z: z1, vx: 0, vy: 0, vz: 0, durata: 0.22, colore: T.azzurro, tipo: BRACE, grandezza: 1.5 * r }); this.anello(x1, this.k.altezza(x1, z1) + 0.1, z1, 0.6, 2.5, 0.4, T.azzurro, T.azzurroScuro);
      const k = this.quanti(14 + g * 3); for (let i = 0; i < k; i++) { const b = (i / k) * 6.283, v = caso(6, 9.5), su = caso(-0.4, 0.7); this.filo(x1, y1, z1, Math.sin(b) * v, su * v, Math.cos(b) * v, caso(0.2, 0.3), i % 4 ? T.azzurro : T.luce, 0.045 * r, caso(0.8, 1.4)); } this.brilla(x1, y1, z1, 6 + g * 3, T.oro, 0.8); this.k.lampo(x1, y1 + 0.6, z1, T.azzurro, 3.5, 0.2); if (a.mio) this.k.scuoti(0.25); });
  }
  /** fuoco chiaro su tutta l'area: divampa dal centro, poi lingue più basse finché brucia */
  private fiamma(a: Autore) {
    const g = this.k.grado(), r = this.cresce, m = this.k.sul(a, 7, 14, 0.5), cx = m.x, cz = m.z, cy = this.k.altezza(cx, cz), R = 3.5; this.anello(cx, cy + 0.1, cz, 0.6, R, 0.45, T.azzurro, T.azzurroScuro, { giraAl: 5 }); this.fumo(cx, cy, cz, 16, R * 0.9, 0.4, T.notte, 0.8, 1.8);
    const metti = (n: number, alta: number, dur: number) => { for (let i = 0; i < n; i++) { const b = i * 2.399 + n, d = R * 0.96 * Math.sqrt((i + 0.4) / n), q = d * 0.045; for (let j = 0; j < 3; j++) { const x = cx + Math.sin(b) * d + caso(-0.3, 0.3), z = cz + Math.cos(b) * d + caso(-0.3, 0.3), k = alta * (j ? caso(0.45, 0.8) : caso(0.9, 1.3)) * (1.2 - 0.5 * (d / R)); this.lingua(x, this.k.altezza(x, z) - 0.06, z, j === 2 && i % 3 === 0 ? T.oro : j === 1 ? T.pallida : T.azzurro, k, dur * caso(0.8, 1.1), q + caso(0, 0.08)); } } };
    const n = this.quanti(20 + g * 3); metti(n, 0.40 * r, 0.8); for (let i = 1; i <= 6; i++) this.k.tra(i * 0.32, () => metti(Math.round(n * 0.55), 0.26 * r, 0.62)); // il resto del fuoco, basso: il nemico si vede
    for (let i = this.quanti(16 + g * 5); i > 0; i--) { const b = caso(0, 6.28), d = R * Math.sqrt(Math.random()); this.k.particelle.nasce({ x: cx + Math.sin(b) * d, y: cy + 0.2, z: cz + Math.cos(b) * d, vx: caso(-0.3, 0.3), vy: caso(1.4, 3), vz: caso(-0.3, 0.3), durata: caso(0.6, 1.3), colore: this.tinge(i % 4 ? T.pallida : DEL_GRADO), tipo: BRACE, grandezza: caso(0.03, 0.06), freno: 0.6, ritardo: caso(0, 0.9) }); }
    this.k.lampo(cx, cy + 1.6, cz, T.pallida, 4, 0.35); if (a.mio) this.k.scuoti(0.3);
  }
  /** schegge di cristallo che saltano da un nemico all'altro, unite da un filo; ogni salto è un po' più sottile */
  private riflessi(a: Autore) {
    const g = this.k.grado(), r = this.cresce, p = this.mano(a), l = (a.tutti?.(14, 0.6) ?? []).slice(0, 4), s = Math.sin(a.dir), c = Math.cos(a.dir); const tappe = l.length ? l.map((m) => ({ x: m.x, y: m.y + Math.min(1.25, m.alto * 0.6), z: m.z })) : [{ x: p.x + s * 9, y: p.y, z: p.z + c * 9 }];
    let da = p, quando = 0; tappe.forEach((q, i) => { const f = 0.85 ** i, dx = q.x - da.x, dy = q.y - da.y, dz = q.z - da.z, d = Math.max(0.5, Math.hypot(dx, dy, dz)), t = Math.max(0.09, d / 34), parte = da, via = quando;
      this.k.tra(via, () => { for (let k = 0; k < 3; k++) { const o = (k - 1) * 0.2; this.scheggia(parte.x + c * o, parte.y + (k === 1 ? 0.08 : -0.08), parte.z - s * o, dx / t, dy / t, dz / t, t + 0.03, k === 1 ? T.luce : T.azzurro, (k === 1 ? 0.2 : 0.12) * f * r, k === 1 ? 0 : 0.02); } this.filo(q.x, q.y, q.z, dx / d, dy / d, dz / d, 0.75, T.azzurro, 0.085 * f * r, d, true, t); this.filo(q.x, q.y, q.z, dx / d, dy / d, dz / d, 0.6, DEL_GRADO, 0.03 * f * r, d, true, t); });
      this.k.tra(via + t, () => { const n = this.quanti(8 + g * 2); for (let k = 0; k < n; k++) { const b = (k / n) * 6.283, v = caso(3.5, 6.5) * f, X = this.k.destra.x, Z = this.k.destra.z; this.filo(q.x, q.y, q.z, X * Math.cos(b) * v, Math.sin(b) * v, Z * Math.cos(b) * v, caso(0.2, 0.32), k % 3 ? T.azzurro : T.luce, 0.05 * f * r, 0.6 * f); if (k % 2) this.scheggia(q.x, q.y, q.z, X * Math.cos(b) * v * 0.7, Math.sin(b) * v * 0.7, Z * Math.cos(b) * v * 0.7, caso(0.25, 0.4), T.azzurro, 0.075 * f * r); } this.tagli(q.x, q.y, q.z, 0.62 * f * this.addosso, i % 2 ? 0.8 : -0.8, 0.2, T.azzurro, 0, false); this.fumo(q.x, q.y - 0.5, q.z, 4, 0.4, 0.7, T.notte, 1); this.k.lampo(q.x, q.y + 0.4, q.z, T.azzurro, 2.4 * f, 0.12); if (a.mio) this.k.scuoti(0.12); });
      da = q; quando += t + 0.05; });
  }
  /** conchiglia di madreperla semiaperta alle spalle del corpo: coste a ventaglio dal piede, orlo a onde, riflessi azzurri e rosa, e una piccola luce in basso */
  private velo(a: Autore) {
    const g = this.k.grado(), r = 0.8 + this.cresce * 0.2, D = this.k.destra, bx = a.pos.x + D.z * 0.42, bz = a.pos.z - D.x * 0.42, by = a.pos.y + 0.12, R = 2.15 * r, n = 9 + (g >= 3 ? 2 : 0); this.fumo(a.pos.x, a.pos.y, a.pos.z, 5, 0.9, 0.4, T.notte, 0.8, 1);
    const guscio = (k: number, c: THREE.Color, giro: number, dur: number) => this.k.particelle.nasce({ x: bx, y: by + R * 0.5 * k, z: bz, vx: 0, vy: 0, vz: 0, durata: dur, colore: this.tinge(c), tipo: CONCHIGLIA, grandezza: R * 0.58 * k, giro });
    guscio(1, T.perlaAzzurra, 0, 1.25); guscio(1.05, DEL_GRADO, 8, 1.2); if (g >= 3) guscio(1.12, T.perlaRosa, 8, 1.1);
    for (let i = 0; i < n; i++) { const th = (i / (n - 1) - 0.5) * 2.1, l = R * 1.12; this.k.particelle.nasce({ x: bx + D.x * Math.sin(th) * l, y: by + Math.cos(th) * l, z: bz + D.z * Math.sin(th) * l, vx: D.x * Math.sin(th) * 0.3, vy: Math.cos(th) * 0.3, vz: D.z * Math.sin(th) * 0.3, durata: 0.8, colore: i % 2 ? T.perlaRosa : T.perlaAzzurra, tipo: BRACE, grandezza: 0.09 * r, ritardo: 0.25 + 0.02 * Math.abs(i - n / 2) }); }
    this.punto(bx, by + 0.12, bz, T.azzurro, 0.5 * r, 0.9); this.punto(bx, by + 0.12, bz, T.luce, 0.17 * r, 0.95, DISCO); this.anello(a.pos.x, a.pos.y + 0.08, a.pos.z, 1.7, 1, 0.6, T.perlaAzzurra, T.azzurroScuro, { giraAl: 4 });
    this.k.tra(TEMPI_ECLISSARIO.potenziamento, () => { this.addossoVia(a, (e) => e.scatta(T.perlaAzzurra, T.perlaRosa, 0.35, 0.5)); this.brilla(a.pos.x, a.pos.y + 1.2, a.pos.z, 8 + g * 3, T.perlaRosa, 0.7, 0.6); this.k.lampo(a.pos.x, a.pos.y + 1.4, a.pos.z, T.perlaAzzurra, 2, 0.4); });
  }
  /** un sole crema che sorge dietro le spalle, con una crepa rossa che lo attraversa: il prezzo pagato */
  private alba(a: Autore) {
    const g = this.k.grado(), r = this.cresce, D = this.k.destra, x = a.pos.x + D.z * 0.6, z = a.pos.z - D.x * 0.6, y0 = a.pos.y + 0.75, sale = 1.15, R = 0.62 * r, dur = 1.15; this.fumo(a.pos.x, a.pos.y, a.pos.z, 5, 0.9, 0.4, T.notte, 0.8, 1);
    const v = { vx: 0, vy: sale * 2.6, vz: 0, freno: 2.6 }; for (const [c, k, tipo] of [[T.cremaScura, 2.7, BRACE], [T.crema, 1, DISCO]] as const) this.k.particelle.nasce({ x, y: y0, z, ...v, durata: dur, colore: c, tipo, grandezza: R * k, giro: 0 });
    const q = 11 + g * 2; this.k.tra(0.3, () => { const y = y0 + sale * 0.72; for (let i = 0; i < q; i++) { const b = (i / (q - 1) - 0.5) * 3.5, s = Math.sin(b), c = Math.cos(b), l = (i % 2 ? 0.42 : 0.7) * r; this.filo(x + D.x * s * (R * 1.22 + l), y + c * (R * 1.22 + l), z + D.z * s * (R * 1.22 + l), D.x * s, c, D.z * s, 0.75, i % 2 ? DEL_GRADO : T.cremaScura, 0.05 * r, l, true, 0.02 * Math.abs(i - q / 2)); } });
    this.k.tra(0.42, () => { const y = y0 + sale * 0.8, f = 0.08; let u = -0.75, w = 0.55; for (const [u1, w1] of [[-0.28, 0.12], [-0.08, 0.3], [0.2, -0.16], [0.38, 0.02], [0.72, -0.6]] as const) { const dx = (u1 - u) * R, dy = (w1 - w) * R, d = Math.hypot(dx, dy); for (const [c, k] of [[T.rosso, 1], [T.cremisi, 0.45]] as const) this.k.particelle.nasce({ x: x + D.x * u1 * R - D.z * f, y: y + w1 * R, z: z + D.z * u1 * R + D.x * f, vx: (D.x * dx) / d, vy: dy / d, vz: (D.z * dx) / d, durata: 0.7, colore: c, tipo: FILO, grandezza: 0.085 * r * k, giro: -d * 1.6 }); u = u1; w = w1; } });
    this.k.tra(TEMPI_ECLISSARIO.potenziamento, () => { this.addossoVia(a, (e) => e.scatta(T.crema, T.cremaScura, 0.4, 0.6)); this.brilla(a.pos.x, a.pos.y + 1.2, a.pos.z, 8 + g * 4, T.crema, 0.8, 1.2); this.k.lampo(x, y0 + 1, z, T.crema, 2.4, 0.5); });
  }

  /** quello che resta addosso finché il potenziamento dura: un orlo sottile, mai un mantello */
  tiene(ha: (id: string) => boolean, grado: (id: string) => number) {
    if (ha('patto_sangue')) return { colore: T.crema, colore2: T.cremaScura, forza: 0.22, gonfia: 0.012, grado: Math.min(3, grado('patto_sangue')) };
    if (ha('velo_cinereo')) return { colore: T.perlaAzzurra, colore2: T.perlaRosa, forza: 0.22, gonfia: 0.01, grado: 0 };
    if (ha('lama_vorace')) return { colore: T.cremisi, colore2: T.violaScuro, forza: 0.2, gonfia: 0.012, grado: 0 };
    if (ha('guscio_ombra')) return { colore: T.viola, colore2: T.violaScuro, forza: 0.32, gonfia: 0.018, grado: 0 };
    return null;
  }
  aggiorna(t: number) { this.t = t; }
}
