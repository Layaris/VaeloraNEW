// Le undici abilità dell'Eclissario (docs/03, docs/39, CONTRATTI "Magia bianca dell'Eclissario: APPROVATA"). Una sagoma propria e grande per ognuna: da due a quattro volte il corpo.
//   Via dell'Ombra, viola scuro e cremisi: Morso fauci larghe quattro metri · Artiglio cinque unghiate · Balzo colonna cremisi dal suolo · Esplosione vortice di lampi · Lama Vorace sole nero di spine · Guscio d'Ombra loto nero che si chiude
//   Via della Luce, luce chiara e bordo azzurro su blu notte, oro solo nei dettagli: Astro cometa con anelli · Fiamma Pallida corolla di petali · Riflessi lampo raso terra · Velo di Perla conchiglia · Patto dell'Alba sole che sorge dietro le spalle
// Il centro resta leggibile: la luce sta sui bordi, sotto c'è sempre un poco di blu notte. I tempi sono quelli della simulazione (TEMPI in combattimento/mosse.ts).
import * as THREE from 'three';
import type { Autore, Mira } from './abilita.ts';
import { Arte, caso, DEL_GRADO, ORLO } from './arte.ts';
import { ANELLO, BRACE, CONCHIGLIA, CRISTALLO, DISCO, FIAMMA, FILO, FULMINE, POLVERE } from './particelle.ts';
import { AUREOLA, SCOPPIO, SPINE, VORTICE } from './sagome.ts';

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

  /** sole scuro di spine, dietro il corpo. Copre: è nero anche contro il cielo chiaro */
  private sole(x: number, y: number, z: number, grande: number, durata: number, c: THREE.Color, dietro = 0.6, quante = 30, ritardo = 0) { this.k.particelle.nasce({ x, y, z, vx: 0, vy: 0, vz: 0, durata, colore: this.tinge(c), tipo: SPINE, grandezza: grande, peso: quante, freno: dietro, giro: caso(0, 6), ritardo }); }

  // ---------------------------------------------------------------- Via dell'Ombra
  /** fauci larghe quattro metri che si chiudono davanti, sopra e sotto, con le spine nere dietro */
  private morso(a: Autore) {
    const m = this.k.sul(a, 2, 4, 0.7), y = m.y + Math.min(1.15, m.alto * 0.6) + 0.35, D = this.k.destra, r = this.addosso, L = 1.8 * r;
    const dente = (u: number, su: number, scarto: number, c: THREE.Color, k: number, v: number, dur: number, rit: number) => { const l = u * L, orlo = (Math.sqrt(0.97 - u * u) - 0.445) * L * 0.94; this.k.particelle.nasce({ x: m.x + D.x * l, y: y + su * (orlo + scarto) - su * 5.4 * k, z: m.z + D.z * l, vx: 0, vy: -su * v, vz: 0, durata: dur, colore: this.tinge(c), tipo: CRISTALLO, grandezza: k, giro: k * 5.4, ritardo: rit }); };
    for (const su of [1, -1]) for (let i = -2; i <= 2; i++) { const u = (i + (su > 0 ? 0 : 0.5)) * 0.33, zanna = Math.abs(i) === 1 ? 1.4 : 1, k = 0.21 * zanna * r; if (Math.abs(u) > 0.75) continue; dente(u, su, 0.9, T.viola, k, 0.9 / 0.11, 0.11, 0); dente(u, su, 0, T.viola, k * 1.1, 0.01, 0.42, 0.11); if (i % 2) dente(u, su, 0, DEL_GRADO, k * 0.5, 0.012, 0.34, 0.11); }
    this.k.tra(0.11, () => { for (const g of [0, Math.PI]) { this.taglio(m.x, y, m.z, L * 1.1, g, 0.42, T.viola); this.taglio(m.x, y, m.z, L, g, 0.36, T.cremisi); } this.sole(m.x, y, m.z, 1.5 * r, 0.4, T.viola, 0.6, 26, 0.04); this.raggi(m.x, y, m.z, 1.5 * r, 0.3, T.cremisi, 12, 0, true); this.scoppio(m.x, y, m.z, 0.9, T.viola, T.ombra, false); this.fumo(m.x, y - 0.5, m.z, 8, 0.7, 0.8, T.ombra, 1); if (a.mio) this.k.scuoti(0.2); });
  }
  /** cinque unghiate parallele alte due corpi, larghe cinque metri, che lasciano fumo nero */
  private artiglio(a: Autore) {
    const g = this.k.grado(), r = this.cresce, s = Math.sin(a.dir), c = Math.cos(a.dir), p = a.petto(); const m = this.k.sul(a, 2.6, 5, 0.95), d = Math.max(1.4, Math.hypot(m.x - p.x, m.z - p.z)), x = p.x + s * d, z = p.z + c * d, y = Math.max(p.y - 0.1, this.k.altezza(x, z) + 1), D = this.k.destra;
    for (let i = 0; i < 5; i++) { const l = (i - 1.6) * 0.52 * r, k = 2.15 * r * (1 - Math.abs(i - 1.6) * 0.09), rit = i * 0.028; this.taglio(x + D.x * l, y - l * 0.42, z + D.z * l, k * 1.1, -0.95, 0.5, i % 2 ? T.cremisi : T.viola, rit); /* il colore del grado sta su un'unghiata sola: su tutte copriva di bianco il viola della Via */ if (i === 2) this.taglio(x + D.x * l, y - l * 0.42, z + D.z * l, k * 0.86, -0.95, 0.24, DEL_GRADO, rit); if (g >= 3 && i === 4) this.taglio(x + D.x * l, y - l * 0.42, z + D.z * l, k * 1.2, -0.95, 0.24, ORLO, rit + 0.03); }
    this.raggi(x, y, z, 1.7 * r, 0.32, T.viola, 9); this.fumo(x, y - 0.6, z, 14, 1.8, 1.6, T.ombra, 1.6, 1.6); this.brilla(x, y, z, 8 + g * 4, T.viola, 1.6); this.k.scintille(x, y, z, a.dir, 8 + g * 3, T.cremisi, 1, 7); this.k.lampo(x, y + 0.4, z, T.viola, 3, 0.18); if (a.mio) this.k.scuoti(0.32);
    // il mana bruciato: fili sottili che tornano indietro
    for (let i = this.quanti(6 + g * 2); i > 0; i--) { const h = caso(-0.4, 0.5), l = caso(-0.7, 0.7), t = 0.4; this.filo(x + D.x * l, y + h, z + D.z * l, (p.x - x - D.x * l) / t, (p.y - y - h) / t, (p.z - z - D.z * l) / t, t, T.viola, 0.016, 0.8, false, 0.12 + caso(0, 0.12)); }
  }
  /** cade, la terra si accende sotto i nemici e sale una colonna cremisi alta tre corpi, chiusa da un cerchio di spine d'ombra */
  private balzo(a: Autore) {
    const g = this.k.grado(), r = this.cresce, { x, z } = a.pos, y = this.k.altezza(x, z), s = Math.sin(a.dir), c = Math.cos(a.dir), m = a.mira?.(3.2, 1.2) ?? null, cx = m ? m.x : x + s * 1.5, cz = m ? m.z : z + c * 1.5, cy = this.k.altezza(cx, cz), n = this.quanti(14 + g * 2); this.disco(x, z, 3.4, 0.7, T.viola, T.violaScuro); this.anello(x, y + 0.1, z, 0.6, 3, 0.5, T.viola, T.violaScuro, { giraAl: 5 });
    this.colonna(cx, cy - 0.05, cz, 1.35 * r, 6, 0.95, T.cremisi); this.colonna(cx, cy - 0.05, cz, 0.55 * r, 5, 0.8, DEL_GRADO, 0.03); for (let i = 0; i < 5; i++) { const b = a.dir + (i - 2) * 0.62 + (i % 2 ? 0.1 : 0), d = 2.5, px = x + Math.sin(b) * d, pz = z + Math.cos(b) * d; if (this.davanti(Math.sin(b), Math.cos(b))) continue; this.colonna(px, this.k.altezza(px, pz) - 0.05, pz, 0.42, 3 * r, 0.75, i % 2 ? T.viola : T.cremisi, 0.05 + i * 0.015); }
    for (let i = 0; i < n; i++) { const b = (i / n) * 6.283 + caso(-0.1, 0.1), d = caso(2.3, 2.9), dx = Math.sin(b), dz = Math.cos(b); if (dz * this.k.destra.x - dx * this.k.destra.z > 0.6) continue; this.spina(x + dx * d, this.k.altezza(x + dx * d, z + dz * d), z + dz * d, dx * 0.3 + caso(-0.1, 0.1), dz * 0.3 + caso(-0.1, 0.1), caso(1.1, 2) * r, caso(0.16, 0.26) * r, caso(0.6, 0.85), T.spina, i % 3 === 0 ? T.cremisi : T.viola, 0.03 + caso(0, 0.05)); }
    for (let i = this.quanti(12 + g * 2); i > 0; i--) { const b = caso(0, 6.28), d = caso(0.2, 1.1); this.filo(cx + Math.sin(b) * d, cy + 0.2, cz + Math.cos(b) * d, 0, caso(9, 15), 0, caso(0.35, 0.55), i % 4 ? T.cremisi : DEL_GRADO, 0.06 * r, 1.8, false, caso(0, 0.15)); }
    this.fumo(x, y, z, 18, 2.2, 0.5, T.ombra, 3, 1.6); this.k.nuvola(x, z, 10, 3, 0.5); this.k.lampo(cx, cy + 1.6, cz, T.cremisi, 5, 0.35); a.energia?.scatta(T.viola, T.violaScuro, 0.3, 0.6); if (a.mio) this.k.scuoti(0.55);
  }
  /** un vortice di lampi viola largo più di due corpi gira attorno a chi lo lancia; a terra la luce corre fino a quattro metri e mezzo */
  private esplosione(a: Autore) {
    const g = this.k.grado(), r = this.cresce, { x, y, z } = a.pos, n = this.quanti(16 + g * 3), P = this.k.particelle; this.disco(x, z, 4.5, 0.8, T.viola, T.violaScuro); this.sole(x, y + 1.05, z, 2.5 * r, 0.55, T.viola, 0.8, 34);
    const giro = (R: number, c: THREE.Color, verso: number, dur: number, rit = 0) => P.nasce({ x, y: y + 1.1, z, vx: 0, vy: 0, vz: 0, durata: dur, colore: this.tinge(c), tipo: VORTICE, grandezza: R, giro: verso, ritardo: rit }); giro(2.5 * r, T.viola, 1, 0.85); giro(2 * r, T.cremisi, -1, 0.72, 0.05); giro(1.5 * r, DEL_GRADO, 1, 0.5, 0.1);
    for (let i = 0; i < 2; i++) this.anello(x, y + 0.1 + i * 0.06, z, 0.8, 4.5 - i * 0.9, 0.5 + i * 0.1, i ? T.cremisi : T.viola, T.violaScuro, { giraAl: i ? 6 : -6, ritardo: i * 0.05 });
    for (let i = 0; i < n; i++) { const b = (i / n) * 6.283 + caso(-0.15, 0.15), s = Math.sin(b), c = Math.cos(b), l = caso(1.6, 2.6) * r, su = caso(-0.1, 0.35), e = 3.2 + caso(0, 1.1); if (i % 2) P.nasce({ x: x + s * e, y: y + 0.5 + su * e, z: z + c * e, vx: s, vy: su, vz: c, durata: caso(0.3, 0.5), colore: this.tinge(i % 4 === 1 ? DEL_GRADO : T.viola), tipo: FULMINE, grandezza: 0.42, giro: -l, ritardo: caso(0.02, 0.2) }); else this.scheggia(x + s * 0.6, y + 0.9, z + c * 0.6, s * 13, caso(0, 3), c * 13, 0.3, T.spina, 0.13 * r, 0, 1 * r); }
    for (let i = this.quanti(20); i > 0; i--) { const b = caso(0, 6.28), v = caso(5, 9); P.nasce({ x: x + Math.sin(b) * 0.5, y: y + caso(0.1, 0.5), z: z + Math.cos(b) * 0.5, vx: Math.sin(b) * v, vy: caso(0, 0.6), vz: Math.cos(b) * v, durata: caso(0.6, 1), colore: T.ombra, tipo: POLVERE, grandezza: caso(0.5, 0.85), freno: 2.4 }); }
    a.energia?.scatta(T.viola, T.violaScuro, 0.4, 0.9); this.k.lampo(x, y + 1.8, z, T.viola, 5, 0.4); if (a.mio) this.k.scuoti(0.55);
  }
  /** un sole nero di spine esplode dietro la testa; poi il fumo si stringe e i fili di cremisi tornano alla lama: beve */
  private vorace(a: Autore) {
    const g = this.k.grado(), r = this.addosso, n = this.quanti(20 + g * 3), { x, y, z } = a.pos; this.sole(x, y + 1.75, z, 2.5 * r, 0.75, T.cremisi, 0.7, 36); this.sole(x, y + 1.75, z, 1.7 * r, 0.65, T.viola, 0.65, 22, 0.06); this.disco(x, z, 1.9, 0.6, T.viola, T.violaScuro); this.fumo(x, y, z, 8, 0.8, 0.5, T.ombra, 1, 1.2);
    this.anello(x, y + 0.08, z, 2.1, 0.5, 0.6, T.cremisi, T.violaScuro, { giraAl: 7 });
    for (let i = 0; i < n; i++) this.k.tra(0.2 + (i / n) * 0.34, () => { const s = Math.sin(a.dir), c = Math.cos(a.dir), h = a.petto(), mx = h.x + s * 0.35 - c * 0.4, my = h.y - 0.05, mz = h.z + c * 0.35 + s * 0.4, b = i * 2.399, d = caso(1.4, 2.4), px = x + Math.sin(b) * d, py = y + caso(0.05, 2.4), pz = z + Math.cos(b) * d, t = 0.24; if (this.davanti(Math.sin(b) * d, Math.cos(b) * d)) return; this.filo(px, py, pz, (mx - px) / t, (my - py) / t, (mz - pz) / t, t, i % 4 === 0 ? DEL_GRADO : i % 2 ? T.cremisi : T.viola, caso(0.05, 0.09) * r, 1.6); });
    this.k.tra(TEMPI_ECLISSARIO.potenziamento + 0.2, () => { const p = a.petto(); this.raggi(p.x, p.y, p.z, 1.6 * r, 0.4, T.cremisi, 13); a.energia?.scatta(T.cremisi, T.violaScuro, 0.4, 0.6); this.k.lampo(p.x, p.y + 0.3, p.z, T.cremisi, 3, 0.35); this.resta(a, 'lama_vorace', 2.5); });
  }
  /** un loto nero largo tre corpi si apre dai piedi con gli orli viola, poi si chiude: restano cristalli scuri in piedi attorno */
  private guscio(a: Autore) {
    const g = this.k.grado(), r = this.cresce, { x, y, z } = a.pos, n = 9; this.fumo(x, y, z, 16, 0.9, 0.7, T.ombra, 1, 1.5); this.disco(x, z, 2.6, 0.75, T.viola, T.violaScuro);
    for (let i = 0; i < n; i++) { const b = (i / n) * 6.283 + 0.2, basso = this.davanti(Math.sin(b) * 0.4, Math.cos(b) * 0.4); this.petalo(x, y + 0.05, z, b, basso ? 0.35 : 1.05, (basso ? 1.9 : 2.7) * r, 0.56 * r, 0.8, T.spina, 0.02 * (i % 3), 0.35); if (!basso) this.petalo(x, y + 0.05, z, b + 0.33, 1.5, 2 * r, 0.36 * r, 0.7, i % 3 ? T.viola : DEL_GRADO, 0.05, 0.2); }
    this.k.tra(TEMPI_ECLISSARIO.potenziamento, () => { this.addossoVia(a, (e) => { e.avvolgi(T.violaScuro, T.violaScuro, 1, 0.9, 0.012, 0.25); e.scatta(T.viola, T.violaScuro, 0.35, 0.45); }); this.k.forme.nasce('globo', { x, y: y + 1, z, raggio: 1.9, raggioFinale: 1.05, durata: 0.5, colore: T.viola, colore2: T.violaScuro }); this.brilla(x, y + 1, z, 8 + g * 3, T.viola, 1); this.k.lampo(x, y + 1.4, z, T.viola, 2.6, 0.3); this.resta(a, 'guscio_ombra', 2.5); });
  }

  // ---------------------------------------------------------------- Via della Luce
  /** Schegge di luce: il colpo base, fino a undici metri */
  schegge(a: Autore, verso?: Mira | null) {
    const p = this.mano(a), m = verso ?? a.mira?.(11, 0.5) ?? null, s = Math.sin(a.dir), c = Math.cos(a.dir), x1 = m ? m.x : p.x + s * 11, z1 = m ? m.z : p.z + c * 11, y1 = m ? m.y + Math.min(1.3, m.alto * 0.6) : p.y, d = Math.max(0.8, Math.hypot(x1 - p.x, z1 - p.z)), t = d / 28, g = this.k.grado();
    for (let i = -1; i <= 1; i++) { const l = i * 0.13, rit = Math.abs(i) * 0.025, vx = (x1 - p.x) / t, vy = (y1 - p.y) / t, vz = (z1 - p.z) / t; this.filo(p.x + c * l, p.y + (i ? -0.05 : 0.05), p.z - s * l, vx, vy, vz, t, T.azzurro, 0.05, i ? 1.1 : 1.8, false, rit); this.scheggia(p.x + c * l, p.y + (i ? -0.05 : 0.05), p.z - s * l, vx, vy, vz, t, T.luce, i ? 0.05 : 0.075, rit); }
    this.punto(p.x, p.y, p.z, T.azzurro, 0.22, 0.12); if (m) this.k.tra(t, () => { for (let i = this.quanti(5 + g); i > 0; i--) { const b = caso(0, 6.28), v = caso(2.5, 5); this.filo(x1, y1, z1, Math.sin(b) * v, caso(-1.5, 3), Math.cos(b) * v, 0.18, i % 3 ? T.azzurro : T.luce, 0.026, 0.45); } });
  }
  /** una cometa di luce grande come il corpo, con gli anelli e una perla d'oro in orbita; dove arriva scoppia a raggi e gli anelli si allargano */
  private astro(a: Autore) {
    const g = this.k.grado(), r = this.cresce, p = this.mano(a), m = a.mira?.(15, 0.45) ?? null, s = Math.sin(a.dir), c = Math.cos(a.dir), x1 = m ? m.x : p.x + s * 15, z1 = m ? m.z : p.z + c * 15, y1 = m ? m.y + Math.min(1.25, m.alto * 0.6) : Math.max(p.y, this.k.altezza(x1, z1) + 1), d = Math.max(1, Math.hypot(x1 - p.x, z1 - p.z) - (m ? 0.3 : 0)), t = d / VOLO_ASTRO, nato = this.t, dove = new THREE.Vector3(p.x, p.y, p.z), vx = (x1 - p.x) / t, vy = (y1 - p.y) / t, vz = (z1 - p.z) / t;
    const ora = () => { const u = Math.min(1, (this.t - nato) / t); return dove.set(p.x + (x1 - p.x) * u, p.y + (y1 - p.y) * u, p.z + (z1 - p.z) * u); }; const R = 0.62 * r, giostra = (inc: number, k: number, c: THREE.Color) => this.k.particelle.nasce({ x: p.x, y: p.y, z: p.z, vx, vy, vz, durata: t, colore: this.tinge(c), tipo: ANELLO, grandezza: R * k, giro: inc });
    this.k.particelle.nasce({ x: p.x, y: p.y, z: p.z, vx, vy, vz, durata: t, colore: T.azzurro, tipo: BRACE, grandezza: R * 2.6 }); this.k.particelle.nasce({ x: p.x, y: p.y, z: p.z, vx, vy, vz, durata: t * 1.4, colore: T.luce, tipo: DISCO, grandezza: R, giro: 0 });
    this.raggi(p.x, p.y, p.z, 1.4 * r, 0.3, T.azzurro, 11); this.cometa({ x: p.x - s * 0.3, y: p.y, z: p.z - c * 0.3 }, { x: x1 - s * 0.3, y: y1, z: z1 - c * 0.3 }, t, R * 1.25, 7, T.azzurro); this.cometa(p, { x: x1, y: y1, z: z1 }, t, R * 0.6, 3.4, DEL_GRADO);
    giostra(0.45, 2.1, T.azzurro); if (g >= 1) giostra(0.39, 2.6, DEL_GRADO); if (g >= 3) giostra(0.51, 1.7, T.azzurro);
    const n = Math.max(4, Math.round(t / 0.02)); for (let i = 0; i < n; i++) this.k.tra((i / n) * t, () => { const q = ora(), b = i * 0.62, x = q.x + Math.sin(b) * R * 1.85, z = q.z + Math.cos(b) * R * 1.85, y = q.y + Math.sin(b) * 0.2; this.punto(x, y, z, T.oro, 0.12 * r, 0.12); if (i % 2) this.k.particelle.nasce({ x: q.x + caso(-0.15, 0.15), y: q.y + caso(-0.15, 0.15), z: q.z + caso(-0.15, 0.15), vx: 0, vy: 0.2, vz: 0, durata: 0.5, colore: T.notte, tipo: POLVERE, grandezza: 0.34 * r, freno: 2 }); if (i % 3 === 0) this.filo(q.x, q.y, q.z, vx * 0.05, 0, vz * 0.05, 0.3, T.azzurro, 0.05 * r, 1.2, true); });
    this.k.tra(t, () => { this.raggi(x1, y1, z1, 3 * r, 0.5, T.azzurro, 18); this.raggi(x1, y1, z1, 1.9 * r, 0.42, DEL_GRADO, 9, 0.03, true); this.disco(x1, z1, 2.6, 0.7, T.azzurro, T.azzurroScuro); this.fumo(x1, y1 - 0.5, z1, 12, 0.9, 0.9, T.notte, 2, 1.5); for (let i = 0; i < 3; i++) this.k.particelle.nasce({ x: x1, y: y1, z: z1, vx: 0, vy: 0, vz: 0, durata: 0.5 + i * 0.07, colore: this.tinge(i === 1 ? DEL_GRADO : T.azzurro), tipo: ANELLO, grandezza: (2.7 - i * 0.5) * (0.85 + r * 0.15), giro: 4 * Math.PI + 0.15 + (i - 1) * 0.06 /* anelli quasi sullo stesso piano, come attorno a un pianeta: incrociati sembravano un atomo */, ritardo: i * 0.04 }); this.k.particelle.nasce({ x: x1, y: y1, z: z1, vx: 0, vy: 0, vz: 0, durata: 0.22, colore: T.azzurro, tipo: BRACE, grandezza: 1.5 * r }); this.anello(x1, this.k.altezza(x1, z1) + 0.1, z1, 0.6, 2.5, 0.4, T.azzurro, T.azzurroScuro);
      const k = this.quanti(14 + g * 3); for (let i = 0; i < k; i++) { const b = (i / k) * 6.283, v = caso(6, 9.5), su = caso(-0.4, 0.7); this.filo(x1, y1, z1, Math.sin(b) * v, su * v, Math.cos(b) * v, caso(0.2, 0.3), i % 4 ? T.azzurro : T.luce, 0.045 * r, caso(0.8, 1.4)); } this.brilla(x1, y1, z1, 6 + g * 3, T.oro, 0.8); this.k.lampo(x1, y1 + 0.6, z1, T.azzurro, 3.5, 0.2); if (a.mio) this.k.scuoti(0.25); });
  }
  /** una corolla di petali di luce pallida larga quattro corpi si apre in un decimo di secondo; poi restano lingue basse finché brucia */
  private fiamma(a: Autore) {
    const g = this.k.grado(), r = this.cresce, m = this.k.sul(a, 7, 14, 0.5), cx = m.x, cz = m.z, cy = this.k.altezza(cx, cz), R = 3.5; this.anello(cx, cy + 0.1, cz, 0.6, R, 0.45, T.azzurro, T.azzurroScuro, { giraAl: 5 }); this.fumo(cx, cy, cz, 16, R * 0.9, 0.4, T.notte, 0.8, 1.8);
    const metti = (n: number, alta: number, dur: number) => { for (let i = 0; i < n; i++) { const b = i * 2.399 + n, d = R * 0.96 * Math.sqrt((i + 0.4) / n), q = d * 0.045; for (let j = 0; j < 3; j++) { const x = cx + Math.sin(b) * d + caso(-0.3, 0.3), z = cz + Math.cos(b) * d + caso(-0.3, 0.3), k = alta * (j ? caso(0.45, 0.8) : caso(0.9, 1.3)) * (1.2 - 0.5 * (d / R)); this.lingua(x, this.k.altezza(x, z) - 0.06, z, j === 2 && i % 3 === 0 ? T.oro : j === 1 ? T.pallida : T.azzurro, k, dur * caso(0.8, 1.1), q + caso(0, 0.08)); } } };
    this.disco(cx, cz, R, 0.9, T.pallida, T.azzurroScuro); const giro = caso(0, 0.5); for (let i = 0; i < 11; i++) { const b = (i / 11) * 6.283 + giro; this.petalo(cx, cy + 0.05, cz, b, 0.42, 3.9, 0.72 * r, 0.85, i % 2 ? T.pallida : T.azzurro, 0.012 * (i % 3), 0.18); if (i < 7) this.petalo(cx, cy + 0.05, cz, (i / 7) * 6.283 + giro, 1.25, 2.9 * r, 0.5 * r, 0.72, i % 3 ? T.luce : DEL_GRADO, 0.05, 0.3); }
    this.raggi(cx, cy + 0.7, cz, 2.6 * r, 0.42, T.pallida, 15); const n = this.quanti(20 + g * 3); this.k.tra(0.3, () => metti(Math.round(n * 0.6), 0.34 * r, 0.7)); for (let i = 1; i <= 6; i++) this.k.tra(i * 0.32, () => metti(Math.round(n * 0.55), 0.26 * r, 0.62)); // il resto del fuoco, basso: il nemico si vede
    for (let i = this.quanti(16 + g * 5); i > 0; i--) { const b = caso(0, 6.28), d = R * Math.sqrt(Math.random()); this.k.particelle.nasce({ x: cx + Math.sin(b) * d, y: cy + 0.2, z: cz + Math.cos(b) * d, vx: caso(-0.3, 0.3), vy: caso(1.4, 3), vz: caso(-0.3, 0.3), durata: caso(0.6, 1.3), colore: this.tinge(i % 4 ? T.pallida : DEL_GRADO), tipo: BRACE, grandezza: caso(0.03, 0.06), freno: 0.6, ritardo: caso(0, 0.9) }); }
    this.k.lampo(cx, cy + 1.6, cz, T.pallida, 5, 0.4); if (a.mio) this.k.scuoti(0.45);
  }
  /** una palla nera di aghi davanti alla mano, poi un lampo lunghissimo raso terra che salta da un nemico all'altro; ogni salto è un po' più sottile */
  private riflessi(a: Autore) {
    const g = this.k.grado(), r = this.cresce, p = this.mano(a), l = (a.tutti?.(14, 0.6) ?? []).slice(0, 4), s = Math.sin(a.dir), c = Math.cos(a.dir), P = this.k.particelle, raso = (x: number, z: number) => this.k.altezza(x, z) + 0.45; const fine = { x: a.pos.x + s * 12, z: a.pos.z + c * 12 }, tappe = (l.length ? l.map((m) => ({ x: m.x, z: m.z })) : [fine]).map((q) => ({ x: q.x, y: raso(q.x, q.z), z: q.z, scoppia: true })); const u = tappe[tappe.length - 1], ux = u.x - a.pos.x, uz = u.z - a.pos.z, ud = Math.hypot(ux, uz); if (ud < 7) { /* bersaglio vicino: il lampo gli passa attraverso e corre oltre, senza scoppiare, così resta lungo */ const x = ud > 0.5 ? a.pos.x + (ux / ud) * 8 : a.pos.x + s * 8, z = ud > 0.5 ? a.pos.z + (uz / ud) * 8 : a.pos.z + c * 8; tappe.push({ x, y: raso(x, z), z, scoppia: false }); }
    this.sole(p.x, p.y, p.z, 1.15 * r, 0.4, T.azzurro, 0, 24); this.raggi(p.x, p.y, p.z, 0.8 * r, 0.3, T.azzurro, 9, 0.06);
    let da = { x: a.pos.x + s * 0.7, y: raso(a.pos.x + s * 0.7, a.pos.z + c * 0.7), z: a.pos.z + c * 0.7 }, quando = 0; tappe.forEach((q, i) => { const f = q.scoppia ? 0.88 ** i : 0.88, dx = q.x - da.x, dy = q.y - da.y, dz = q.z - da.z, d = Math.max(0.5, Math.hypot(dx, dy, dz)), t = Math.max(0.07, d / 60), parte = da, via = quando;
      this.k.tra(via, () => { this.cometa(parte, q, t, 0.42 * f * r, 9, T.azzurro); for (const [col, w, dur, rit] of [[T.azzurro, 0.62, 0.5, t * 0.6], [T.luce, 0.44, 0.4, t], [DEL_GRADO, 0.32, 0.45, t]] as const) P.nasce({ x: q.x, y: q.y, z: q.z, vx: dx / d, vy: dy / d, vz: dz / d, durata: dur, colore: this.tinge(col), tipo: FULMINE, grandezza: w * f * r, giro: -d * 1.02, ritardo: rit }); this.filo(q.x, q.y - 0.3, q.z, dx / d, dy / d, dz / d, 0.7, T.azzurro, 0.2 * f * r, d, true, t); });
      if (q.scoppia) this.k.tra(via + t, () => { const y = q.y + 0.35; this.raggi(q.x, y, q.z, 2.1 * f * r, 0.42, T.azzurro, 14); this.raggi(q.x, y, q.z, 1.3 * f * r, 0.34, DEL_GRADO, 7, 0.02, true); const n = this.quanti(5 + g); for (let k = 0; k < n; k++) { const b = (k / n) * 6.283, v = caso(4, 7) * f, X = this.k.destra.x, Z = this.k.destra.z; this.scheggia(q.x, y, q.z, X * Math.cos(b) * v, Math.abs(Math.sin(b)) * v, Z * Math.cos(b) * v, caso(0.25, 0.4), k % 2 ? T.azzurro : T.luce, 0.1 * f * r); } this.fumo(q.x, q.y - 0.3, q.z, 4, 0.4, 0.7, T.notte, 1); this.k.lampo(q.x, y + 0.4, q.z, T.azzurro, 3 * f, 0.18); if (a.mio) this.k.scuoti(0.14); });
      da = q; quando += t + 0.04; });
  }
  /** conchiglia di madreperla semiaperta alle spalle del corpo: coste a ventaglio dal piede, orlo a onde, riflessi azzurri e rosa, e una piccola luce in basso */
  private velo(a: Autore) {
    const g = this.k.grado(), r = 0.8 + this.cresce * 0.2, D = this.k.destra, bx = a.pos.x + D.z * 0.42, bz = a.pos.z - D.x * 0.42, by = a.pos.y + 0.12, R = 2.75 * r, n = 9 + (g >= 3 ? 2 : 0); this.fumo(a.pos.x, a.pos.y, a.pos.z, 5, 0.9, 0.4, T.notte, 0.8, 1);
    const guscio = (k: number, c: THREE.Color, giro: number, dur: number) => this.k.particelle.nasce({ x: bx, y: by + R * 0.5 * k, z: bz, vx: 0, vy: 0, vz: 0, durata: dur, colore: this.tinge(c), tipo: CONCHIGLIA, grandezza: R * 0.58 * k, giro });
    guscio(1, T.perlaAzzurra, 0, 1.25); guscio(1.05, DEL_GRADO, 8, 1.2); if (g >= 3) guscio(1.12, T.perlaRosa, 8, 1.1);
    for (let i = 0; i < n; i++) { const th = (i / (n - 1) - 0.5) * 2.1, l = R * 1.12; this.k.particelle.nasce({ x: bx + D.x * Math.sin(th) * l, y: by + Math.cos(th) * l, z: bz + D.z * Math.sin(th) * l, vx: D.x * Math.sin(th) * 0.3, vy: Math.cos(th) * 0.3, vz: D.z * Math.sin(th) * 0.3, durata: 0.8, colore: i % 2 ? T.perlaRosa : T.perlaAzzurra, tipo: BRACE, grandezza: 0.09 * r, ritardo: 0.25 + 0.02 * Math.abs(i - n / 2) }); }
    this.punto(bx, by + 0.12, bz, T.azzurro, 0.5 * r, 0.9); this.punto(bx, by + 0.12, bz, T.luce, 0.17 * r, 0.95, DISCO); this.anello(a.pos.x, a.pos.y + 0.08, a.pos.z, 1.7, 1, 0.6, T.perlaAzzurra, T.azzurroScuro, { giraAl: 4 });
    this.k.tra(TEMPI_ECLISSARIO.potenziamento, () => { this.resta(a, 'velo_cinereo', 2.5); const h = a.petto(); this.raggi(h.x, h.y, h.z, 1.6 * r, 0.42, T.perlaAzzurra, 14); this.disco(a.pos.x, a.pos.z, 2, 0.6, T.perlaAzzurra, T.azzurroScuro); this.addossoVia(a, (e) => e.scatta(T.perlaAzzurra, T.perlaRosa, 0.35, 0.5)); this.brilla(a.pos.x, a.pos.y + 1.2, a.pos.z, 8 + g * 3, T.perlaRosa, 0.7, 0.6); this.k.lampo(a.pos.x, a.pos.y + 1.4, a.pos.z, T.perlaAzzurra, 2, 0.4); });
  }
  /** un sole crema che sorge dietro le spalle, con una crepa rossa che lo attraversa: il prezzo pagato */
  private alba(a: Autore) {
    const g = this.k.grado(), r = this.cresce, D = this.k.destra, x = a.pos.x + D.z * 0.6, z = a.pos.z - D.x * 0.6, y0 = a.pos.y + 0.75, sale = 1.15, R = 0.86 * r, dur = 1.05; this.fumo(a.pos.x, a.pos.y, a.pos.z, 5, 0.9, 0.4, T.notte, 0.8, 1);
    const v = { vx: 0, vy: sale * 2.6, vz: 0, freno: 2.6 }; for (const [c, k, tipo] of [[T.cremaScura, 2.7, BRACE], [T.crema, 1, DISCO]] as const) this.k.particelle.nasce({ x, y: y0, z, ...v, durata: dur, colore: c, tipo, grandezza: R * k, giro: 0 });
    const q = 11 + g * 2; this.k.tra(0.3, () => { const y = y0 + sale * 0.72; for (let i = 0; i < q; i++) { const b = (i / (q - 1) - 0.5) * 3.5, s = Math.sin(b), c = Math.cos(b), l = (i % 2 ? 0.42 : 0.7) * r; this.filo(x + D.x * s * (R * 1.22 + l), y + c * (R * 1.22 + l), z + D.z * s * (R * 1.22 + l), D.x * s, c, D.z * s, 0.75, i % 2 ? DEL_GRADO : T.cremaScura, 0.05 * r, l, true, 0.02 * Math.abs(i - q / 2)); } });
    this.k.tra(0.42, () => { const y = y0 + sale * 0.8, f = 0.08; let u = -0.75, w = 0.55; for (const [u1, w1] of [[-0.28, 0.12], [-0.08, 0.3], [0.2, -0.16], [0.38, 0.02], [0.72, -0.6]] as const) { const dx = (u1 - u) * R, dy = (w1 - w) * R, d = Math.hypot(dx, dy); for (const [c, k] of [[T.rosso, 1], [T.cremisi, 0.45]] as const) this.k.particelle.nasce({ x: x + D.x * u1 * R - D.z * f, y: y + w1 * R, z: z + D.z * u1 * R + D.x * f, vx: (D.x * dx) / d, vy: dy / d, vz: (D.z * dx) / d, durata: 0.7, colore: c, tipo: FILO, grandezza: 0.085 * r * k, giro: -d * 1.6 }); u = u1; w = w1; } });
    this.k.tra(TEMPI_ECLISSARIO.potenziamento, () => { this.resta(a, 'patto_sangue', 2.5); this.k.particelle.nasce({ x: a.pos.x, y: y0 + sale * 0.8, z: a.pos.z, vx: 0, vy: 0, vz: 0, durata: 0.65, colore: T.crema, tipo: SCOPPIO, grandezza: 3.2 * r, peso: 18, freno: 2, giro: 1 }); this.disco(a.pos.x, a.pos.z, 2, 0.6, T.crema, T.cremaScura); this.addossoVia(a, (e) => e.scatta(T.crema, T.cremaScura, 0.4, 0.6)); this.brilla(a.pos.x, a.pos.y + 1.2, a.pos.z, 8 + g * 4, T.crema, 0.8, 1.2); this.k.lampo(x, y0 + 1, z, T.crema, 2.4, 0.5); });
  }

  // ---------------------------------------------------------------- le aure che restano, ognuna di una forma sua
  override readonly aure = ['lama_vorace', 'guscio_ombra', 'velo_cinereo', 'patto_sangue'] as const; private passo = 0;
  override aura(id: string, acceso: boolean) {
    if (id === 'lama_vorace') { /* un disco di spine nere dietro la schiena, più piccolo di quello del lancio */ if (this.tocca(id, acceso, 0.62)) this.lega({ x: 0, y: 1.15, z: 0, vx: 0, vy: 0, vz: 0, durata: 1, colore: T.cremisi, tipo: SPINE, grandezza: 1.15, peso: 20, freno: 0.55, giro: this.passo++ % 5 }); }
    else if (id === 'guscio_ombra') { /* cristalli scuri piantati in cerchio, che salgono e scendono piano */ if (this.tocca(id, acceso, 0.8)) for (let i = 0; i < 7; i++) { const b = (i / 7) * 6.283 + 0.25, dx = Math.sin(b) * 0.92, dz = Math.cos(b) * 0.92, h = 0.95 + 0.25 * (i % 2); if (this.davanti(dx, dz)) continue; for (const [c, w, k] of [[T.spina, 0.15, 1], [i % 3 ? T.viola : DEL_GRADO, 0.055, 0.75]] as const) this.lega({ x: dx, y: 0.1 + h, z: dz, vx: dx * 0.02, vy: 0.12, vz: dz * 0.02, durata: 1.05, colore: c, tipo: CRISTALLO, grandezza: w, giro: h * k }); } }
    else if (id === 'velo_cinereo') { /* anelli di perla che salgono dai piedi al petto, uno azzurro e uno rosa */ if (this.tocca(id, acceso, 0.7)) { const c = this.passo++ % 2 ? T.perlaRosa : T.perlaAzzurra; this.lega({ x: 0, y: 0.1, z: 0, vx: 0, vy: 0.72, vz: 0, durata: 1.9, colore: c, tipo: AUREOLA, grandezza: 0.95, peso: 0.8, freno: 0.055, giro: 0 }); for (let i = 0; i < 2; i++) { const b = caso(0, 6.28); this.lega({ x: Math.sin(b) * 0.85, y: 0.1, z: Math.cos(b) * 0.85, vx: 0, vy: 0.75, vz: 0, durata: 1.6, colore: i ? T.luce : c, tipo: DISCO, grandezza: 0.055, giro: 0 }); } } }
    else if (this.tocca(id, acceso, 0.55)) /* raggi d'alba che escono da dietro le spalle */ this.lega({ x: 0, y: 1.1, z: 0, vx: 0, vy: 0, vz: 0, durata: 1, colore: this.passo++ % 3 ? T.crema : DEL_GRADO, tipo: SCOPPIO, grandezza: 1.5, peso: 14, freno: 2, giro: caso(0, 6) });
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
