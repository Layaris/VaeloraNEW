// Le undici abilità della Sciamana (docs/03). Un'idea e una sagoma propria per ognuna; i tempi sono quelli della simulazione (TEMPI in combattimento/mosse.ts).
//   Via della Fenice, arancio, rosso e oro: Alito soffio di fuoco vero · Furia muro di fiamme che si allarga · Fenice un uccello intero che attraversa il campo · Scudo tavolette di giada che girano · Ardore vortice che sale sull'arma
//   Via del Fulmine, bianco, azzurro e oro chiaro: Saetta catena spezzata · Tempesta nube bassa e cinque fulmini · Lancia asta dorata con anelli · Fonte zampillo di luce · Ali di Seta due ali velate
// L'Eclissario della Luce ha sfere e cristalli freddi: qui la luce è spezzata e l'accento è l'oro chiaro.
import * as THREE from 'three';
import type { Autore } from './abilita.ts';
import { Arte, caso, DEL_GRADO } from './arte.ts';
import { ALA, BRACE, CRISTALLO, CURVA, FIAMMA, FOGLIA, FULMINE, PIASTRA } from './particelle.ts';
import { PENNACCHIO } from './magia.ts';
import { COLONNA } from './sagome.ts';

const C = (r: number, g: number, b: number) => new THREE.Color(r, g, b);
export const TINTE_SCIAMANA = {
  arancio: C(1.15, 0.30, 0.03), rosso: C(0.92, 0.055, 0.02), oro: C(1.1, 0.58, 0.10), fumo: C(0.05, 0.026, 0.02), giada: C(0.10, 0.66, 0.36), giadaScura: C(0.01, 0.16, 0.09),
  saetta: C(0.30, 0.62, 1.05), saettaScura: C(0.03, 0.08, 0.30), nube: C(0.045, 0.06, 0.11), oroChiaro: C(1.0, 0.78, 0.36), oroScuro: C(0.60, 0.36, 0.08), seta: C(0.74, 0.86, 1.0), fuoco: C(1.0, 0.24, 0.03), vivo: C(1.0, 0.50, 0.08), brace: C(1.0, 0.10, 0.04), cenere: C(0.055, 0.020, 0.022), tuono: C(0.10, 0.36, 1.0), indaco: C(0.20, 0.12, 0.95), tempesta: C(0.020, 0.030, 0.075), sole: C(1.0, 0.60, 0.14), verde: C(0.10, 0.85, 0.42), onda: C(0.06, 0.70, 0.66), profonda: C(0.01, 0.08, 0.10), perla: C(0.42, 0.62, 1.0), acqua: C(0.42, 0.95, 0.88), acquaScura: C(0.05, 0.30, 0.30),
};
const T = TINTE_SCIAMANA;
/** secondi dall'inizio della mossa al primo colpo */
export const TEMPI_SCIAMANA = { alito_fuoco: 0.25, furia_brace: 0.3, fenice_nascente: 0.45, saetta_errante: 0.25, tempesta: 0.4, lancia_luce: 0.3, scintilla_sacra: 0.25, potenziamento: 0.35 } as const;
/** la Tempesta: cinque fulmini in tre secondi */ export const FULMINI = { quanti: 5, ogni: 0.6 } as const;
const DEL_FUOCO = new Set(['alito_fuoco', 'furia_brace', 'fenice_nascente', 'scudo_giada', 'ardore_fenice']);
export const DELLA_SCIAMANA = new Set([...DEL_FUOCO, 'saetta_errante', 'tempesta', 'lancia_luce', 'scintilla_sacra', 'fonte_vita', 'ali_seta']);
/** il colore del colpo che arriva. null = non è sua */
export const dellaSciamana = (id: string | undefined) => (!id || !DELLA_SCIAMANA.has(id) ? null : DEL_FUOCO.has(id) ? T.arancio : id === 'lancia_luce' || id === 'scintilla_sacra' ? T.oroChiaro : T.saetta);

/** la fiamma della campana: oro caldo, non giallo limone */ const FIAMMA_ORO = new THREE.Color(1.0, 0.5, 0.12);
export class ArteSciamana extends Arte {
  fai(id: string, a: Autore): boolean {
    const t = TEMPI_SCIAMANA;
    switch (id) {
      case 'alito_fuoco': this.k.tra(t.alito_fuoco - 0.06, () => this.alito(a)); return true;
      case 'furia_brace': this.k.tinta(a, T.arancio, T.rosso, 1, 0.3); this.sale(a, T.arancio, 0.26); this.k.tra(t.furia_brace, () => this.furia(a)); return true;
      case 'fenice_nascente': this.k.tinta(a, T.oro, T.rosso, 1, 0.4); this.sale(a, T.oro, 0.4); this.k.tra(t.fenice_nascente - 0.1, () => this.fenice(a)); return true;
      case 'scudo_giada': this.giada(a); return true;
      case 'ardore_fenice': this.ardore(a); return true;
      case 'saetta_errante': this.k.tra(t.saetta_errante - 0.06, () => this.saetta(a)); return true;
      case 'tempesta': this.sale(a, T.saetta, 0.35); this.k.tra(t.tempesta - 0.2, () => this.tempesta(a)); return true;
      case 'lancia_luce': this.sale(a, T.oroChiaro, 0.25); this.k.tra(t.lancia_luce, () => this.lancia(a)); return true;
      case 'scintilla_sacra': this.k.tra(t.scintilla_sacra, () => this.scintilla(a)); return true;
      case 'fonte_vita': this.fonte(a); return true;
      case 'ali_seta': this.ali(a); return true;
    }
    return false;
  }

  private mano(a: Autore) { const p = a.petto(), s = Math.sin(a.dir), c = Math.cos(a.dir); return { x: p.x + s * 0.6 + c * 0.1, y: p.y + 0.15, z: p.z + c * 0.6 - s * 0.1 }; }
  private lingua(x: number, y: number, z: number, vx: number, vy: number, vz: number, c: THREE.Color, grande: number, durata: number, ritardo = 0, freno = 0, distesa = false) { this.k.particelle.nasce({ x, y, z, vx, vy, vz, durata, colore: this.tinge(c), tipo: FIAMMA, grandezza: grande, freno, ritardo, peso: distesa ? -0.01 : 0 }); }
  private fulmine(da: { x: number; y: number; z: number }, a: { x: number; y: number; z: number }, c: THREE.Color, largo: number, durata: number, ritardo = 0) { const dx = a.x - da.x, dy = a.y - da.y, dz = a.z - da.z, d = Math.max(0.2, Math.hypot(dx, dy, dz)); this.k.particelle.nasce({ x: a.x, y: a.y, z: a.z, vx: dx / d, vy: dy / d, vz: dz / d, durata, colore: this.tinge(c), tipo: FULMINE, grandezza: largo, giro: -d * 1.02, ritardo }); }
  private luce(x: number, y: number, z: number, c: THREE.Color, grande: number, durata: number, ritardo = 0) { this.k.particelle.nasce({ x, y, z, vx: 0, vy: 0, vz: 0, durata, colore: c, tipo: BRACE, grandezza: grande, ritardo }); }
  /** prima di una magia: faville che salgono dai piedi alle mani */
  private sale(a: Autore, c: THREE.Color, sec: number) { for (let i = this.quanti(12 + this.k.grado() * 3); i > 0; i--) { const b = caso(0, 6.28), d = caso(0.4, 0.8), v = 1.3 / 0.3; this.filo(a.pos.x + Math.sin(b) * d, a.pos.y + 0.1, a.pos.z + Math.cos(b) * d, -Math.sin(b) * d * 2, v, -Math.cos(b) * d * 2, 0.3, i % 3 ? c : DEL_GRADO, 0.022, 0.4, false, caso(0, sec * 0.7)); } }

  // ---------------------------------------------------------------- i colpi base: non toccano, arrivano da lontano
  /** Il ventaglio manda una falce d'aria calda con le sue piume; la campana una cometa di luce d'oro. Parte dalla mano e arriva quando la simulazione conta il danno (0,40 dell'intervallo) */
  base(a: Autore, n: number, durata: number) {
    const campana = !!a.arma?.startsWith('campana'), lontano = campana ? 12 : 8, forte = n === 3 || n === 5, via = 0.27, k = forte ? 1.35 : 1;
    this.k.tra(durata * via, () => {
      const p = this.mano(a), m = a.mira?.(lontano, 0.6) ?? null, s = Math.sin(a.dir), c = Math.cos(a.dir), q = m ? { x: m.x, y: m.y + Math.min(1.25, m.alto * 0.58), z: m.z } : { x: p.x + s * lontano, y: p.y - 0.1, z: p.z + c * lontano };
      const dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z, t = Math.max(0.05, durata * (0.4 - via)), vx = dx / t, vy = dy / t, vz = dz / t, lat = { x: c, z: -s }; this.luce(p.x, p.y, p.z, campana ? T.oroChiaro : T.oro, 0.34 * k, 0.12);
      if (campana) { // il suono è luce che vola: una cometa bianca con la coda di fiamma d'oro. Niente anelli disegnati
        for (const [g, col, b] of [[0.5, T.oro, 0], [0.26, T.oroChiaro, 1]] as const) this.palla(p.x, p.y, p.z, g * k, t + 0.04, col, 0, 0, [vx, vy, vz], b);
        const n9 = this.quanti(forte ? 18 : 13); for (let i = 0; i < n9; i++) { const u = (i + Math.random()) / n9, l = caso(-0.09, 0.09) * k; this.boato(p.x + dx * u + lat.x * l, p.y + dy * u + caso(-0.08, 0.1) * k, p.z + dz * u + lat.z * l, caso(0.17, 0.27) * k, caso(0.24, 0.4), i % 3 ? FIAMMA_ORO : T.oro, 0.3, 0, u * t, [vx * 0.06, 0.35, vz * 0.06]); }
        for (let i = this.quanti(forte ? 12 : 8); i > 0; i--) this.filo(p.x + lat.x * caso(-0.16, 0.16), p.y + caso(-0.16, 0.16), p.z + lat.z * caso(-0.16, 0.16), vx * caso(0.7, 1), vy + caso(-0.6, 0.6), vz * caso(0.7, 1), t + caso(0, 0.1), i % 2 ? T.oroChiaro : T.oro, 0.035 * k, 1.8, false, caso(0, 0.04));
      }
      else {
        const giro = [0.25, -0.55, 1.45, 0.05, 1.57][n - 1] ?? 0, quante = n === 3 ? 3 : 1; for (let i = 0; i < quante; i++) { const l = (i - (quante - 1) / 2) * 0.5; for (const [col, g] of [[T.rosso, 1.16], [T.arancio, 1], [T.oro, 0.8]] as const) this.k.particelle.nasce({ x: p.x + lat.x * l, y: p.y, z: p.z + lat.z * l, vx: vx - lat.x * l / t, vy, vz: vz - lat.z * l / t, durata: t * 1.1, colore: this.tinge(col), tipo: CURVA, grandezza: (n === 5 ? 1.15 : n === 4 ? 1 : 0.8) * g, giro: giro + i * 0.5 }); }
        for (let i = this.quanti(forte ? 9 : 6); i > 0; i--) { const l = caso(-0.4, 0.4) * k, h = caso(-0.3, 0.3); this.k.particelle.nasce({ x: p.x + lat.x * l, y: p.y + h, z: p.z + lat.z * l, vx: vx * caso(0.75, 1), vy: vy + caso(-0.4, 0.8), vz: vz * caso(0.75, 1), durata: t + caso(0.12, 0.35), colore: i % 3 ? T.arancio : T.oro, tipo: FOGLIA, grandezza: caso(0.07, 0.12), freno: 5, giro: caso(0, 6.28) }); this.filo(p.x + lat.x * l, p.y + h, p.z + lat.z * l, vx, vy, vz, t, i % 2 ? T.arancio : T.oro, 0.03, 1.8, false, caso(0, 0.02)); }
        const k9 = this.quanti(forte ? 10 : 7); for (let i = 0; i < k9; i++) { const u = (i + Math.random()) / k9; this.boato(p.x + dx * u + caso(-0.15, 0.15), p.y + dy * u + caso(-0.15, 0.2), p.z + dz * u + caso(-0.15, 0.15), caso(0.24, 0.42) * k, caso(0.35, 0.55), i % 3 ? T.fuoco : T.vivo, 0.25, 0, u * t, [vx * 0.08, 0.4, vz * 0.08]); }
      }
      // arriva: un colpo asciutto, piume o onde secondo l'arma
      this.k.tra(t, () => { if (!m) return; const { x, y, z } = q; this.palla(x, y, z, (campana ? 0.5 : 0.72) * k, 0.2, campana ? T.oro : T.fuoco, 0, 0, [0, 0, 0], 1); if (!campana) { this.boato(x, y, z, 1.05 * k, 0.65, T.fuoco, 0.45, 2); this.boato(x, y + 0.2, z, 0.8 * k, 0.8, T.cenere, 1, 2, 0.08, [0, 0.6, 0]); } this.raggiera(x, y, z, forte ? 9 : 6, (forte ? 1.5 : 1.05) * k, 0.06 * k, 0.3, campana ? [T.oroChiaro, T.oro] : [T.vivo, T.fuoco], 0, 0.03); if (campana) for (let i = this.quanti(forte ? 7 : 4); i > 0; i--) { const b = i * 1.57 + caso(-0.3, 0.3), v = caso(1.2, 2.2) * k; this.boato(x + Math.sin(b) * 0.12, y + caso(-0.15, 0.2), z + Math.cos(b) * 0.12, caso(0.26, 0.42) * k, caso(0.3, 0.48), i % 3 ? FIAMMA_ORO : T.oro, 0.35, 0, caso(0, 0.03), [Math.sin(b) * v, caso(0.3, 1.2), Math.cos(b) * v]); }
        for (let i = this.quanti(forte ? 14 : 8); i > 0; i--) { const b = caso(0, 6.28), v = caso(2.5, 6) * k; if (campana || i % 2) this.filo(x, y, z, Math.sin(b) * v, caso(-1.5, 3), Math.cos(b) * v, caso(0.14, 0.26), i % 3 ? (campana ? T.oro : T.arancio) : DEL_GRADO, 0.034 * k, 0.6); else this.lingua(x + Math.sin(b) * 0.15, y - 0.2, z + Math.cos(b) * 0.15, Math.sin(b) * v * 0.45 + s * 1.6, caso(0.4, 2), Math.cos(b) * v * 0.45 + c * 1.6, i % 4 ? T.arancio : T.oro, caso(0.07, 0.12) * k, caso(0.28, 0.5), 0, 3, true); }
        this.k.lampo(x, y + 0.4, z, campana ? T.oroChiaro : T.arancio, 2.2 * k, 0.12); if (forte && a.mio) this.k.scuoti(0.18); });
    });
  }

  // ---------------------------------------------------------------- Via della Fenice
  /** un soffio di fuoco vero: esce stretto e bianco dal ventaglio, si apre rotolando per sette metri e lascia fumo nero e fiamme a terra */
  private alito(a: Autore) {
    const g = this.k.grado(), r = this.cresce, dura = 0.5, passi = 13, m0 = this.mano(a); if (a.mio) this.k.scuoti(0.35);
    this.palla(m0.x, m0.y, m0.z, 1.15 * r, 0.3, T.fuoco, 0, 0, [0, 0, 0], 1); this.raggiera(m0.x, m0.y, m0.z, 8, 1.2 * r, 0.07, 0.3, [T.vivo, T.fuoco]); this.k.lampo(m0.x, m0.y + 0.5, m0.z, T.arancio, 5, 0.35);
    for (let i = 0; i < passi; i++) this.k.tra((i / passi) * dura, () => { const m = this.mano(a), u = i / passi; for (let j = this.quanti(3); j > 0; j--) { const b = a.dir + caso(-0.34, 0.34), v = caso(15, 24), s = Math.sin(b), c = Math.cos(b); this.boato(m.x + s * 0.4, m.y + caso(-0.12, 0.1), m.z + c * 0.4, caso(0.95, 1.6) * r, caso(0.6, 0.95), j % 3 === 0 ? T.vivo : i % 5 === 4 ? T.brace : T.fuoco, 0.5, 0, 0, [s * v, caso(-2.2, 0.5), c * v]); }
      { const b = a.dir + caso(-0.3, 0.3), v = caso(14, 20), s = Math.sin(b), c = Math.cos(b); if (i % 2) this.boato(m.x + s * 0.6, m.y + 0.3, m.z + c * 0.6, caso(1.4, 2) * r, caso(1, 1.4), T.cenere, 1, 2, 0.12, [s * v, 2.2, c * v]); this.ago(m.x, m.y, m.z, s, caso(-0.1, 0.16), c, caso(2.4, 4.2) * r, 0.10 * r, 0.32, i % 3 ? T.vivo : DEL_GRADO); this.braci(m.x + s * (1 + u * 4), m.y - 0.2, m.z + c * (1 + u * 4), 2, 5, T.vivo, 0.7); }
      if (i % 3 === 0) { const d = 2 + u * 5, x = a.pos.x + Math.sin(a.dir) * d, z = a.pos.z + Math.cos(a.dir) * d; this.k.lampo(x, this.k.altezza(x, z) + 1.2, z, T.arancio, 4, 0.3); } });
    this.k.tra(0.32, () => { for (let i = this.quanti(13 + g * 2); i > 0; i--) { const b = a.dir + caso(-0.45, 0.45), d = caso(1.8, 7), x = a.pos.x + Math.sin(b) * d, z = a.pos.z + Math.cos(b) * d; this.vampa(x, this.k.altezza(x, z), z, caso(1.1, 2) * r, caso(0.8, 1.2), i % 4 ? T.fuoco : T.vivo, 0.35, 0.35, caso(0, 0.25)); } });
  }
  /** batte il ventaglio e attorno si alza un muro di fiamme alte due corpi, che si allarga e si lascia dietro fumo nero */
  private furia(a: Autore) {
    const g = this.k.grado(), r = this.cresce, { x, y, z } = a.pos; const D = this.k.destra, ix = D.z * 0.9, iz = -D.x * 0.9; /* il lampo sta dietro il corpo */ this.dilaga(x + ix, z + iz, 4.4 * 0.5, 1, T.fuoco, 0.6); this.palla(x + ix, y + 1, z + iz, 1.5 * r, 0.26, T.vivo, 0, 0, [0, 0, 0], 1); this.vampa(x + ix, y, z + iz, (5.4 * r) * 0.8, 0.8, T.fuoco, 0.35, 0.25); this.boato(x, y + 1.7, z, 2.7 * r, 1.4, T.cenere, 1, 2, 0.16, [0, 1.3, 0]);
    const n = 12; for (let i = 0; i < n; i++) { const b = (i / n) * 6.283 + caso(-0.12, 0.12), dx = Math.sin(b), dz = Math.cos(b), basso = this.davanti(dx * 1.4, dz * 1.4); this.boato(x + dx * (basso ? 1.9 : 1.2), y + (basso ? 0.25 : 0.65), z + dz * (basso ? 1.9 : 1.2), (basso ? 0.42 : 1.1) * r, 0.85, i % 4 ? T.fuoco : T.vivo, 0.55, 0, caso(0, 0.05), [dx * 6.5, 0.5, dz * 6.5]); const R = 2.4, X = x + dx * R, Z = z + dz * R, q = this.k.altezza(X, Z), giu = this.davanti(dx * R, dz * R); this.vampa(X, q, Z, (giu ? 0.7 : caso(3.2, 4.4)) * r, 1.2, i % 3 ? T.fuoco : i % 2 ? T.brace : T.vivo, 0.45, 0.25, 0.04 + caso(0, 0.1)); if (!giu) this.vampa(x + dx * 3.2, this.k.altezza(x + dx * 3.2, z + dz * 3.2), z + dz * 3.2, caso(1.4, 2.2) * r, 1, T.brace, 0.5, 0.3, 0.12 + caso(0, 0.1)); }
    this.raggiera(x, y + 1, z, 14 + g, 3.2 * r, 0.11 * r, 0.45, [T.vivo, T.fuoco, DEL_GRADO], 0, 0.05, 0, -0.1); this.braci(x, y + 0.6, z, 30 + g * 5, 8, T.vivo, 1.1); this.k.nuvola(x, z, 8, 3.4, 0.5); a.energia?.scatta(T.arancio, T.rosso, 0.4, 0.8); this.k.lampo(x, y + 1.6, z, T.arancio, 7, 0.45); if (a.mio) this.k.scuoti(0.6);
  }
  /** una fenice vera, larga sei metri: ali che battono, testa bianca, coda di fuoco lunghissima. Attraversa sedici metri e lascia il fuoco a terra */
  private fenice(a: Autore) {
    const g = this.k.grado(), r = this.cresce, s = Math.sin(a.dir), c = Math.cos(a.dir), corsa = 16, t = 0.85, v = corsa / t, x = a.pos.x + s * 0.6, z = a.pos.z + c * 0.6, fine = this.k.altezza(x + s * corsa, z + c * corsa), qui = this.k.altezza(x, z), y = Math.max(qui, (qui + fine) / 2 - 1) + 1.7, vy = (Math.max(fine, qui - 3) - qui) / t; const L = 3.1 * r;
    this.palla(x, y, z, 1.4 * r, 0.22, T.vivo, 0, 0, [0, 0, 0], 1); this.boato(x - s * 0.8, y - 0.5, z - c * 0.8, 1.3 * r, 0.8, T.fuoco, 0.5, 2); this.raggiera(x, y, z, 12, 2.6 * r, 0.10 * r, 0.45, [T.vivo, T.fuoco]); this.basso(a, 7, T.fuoco, 0.6);
    for (const lato of [1, -1]) { for (const [col, k] of [[T.rosso, 1], [T.arancio, 0.84], [T.oro, 0.55], [DEL_GRADO, 0.27]] as const) this.k.particelle.nasce({ x, y, z, vx: s * v, vy, vz: c * v, durata: t * 1.12, colore: this.tinge(col), tipo: ALA, grandezza: L * k, giro: lato }); }
    const da = { x, y, z }, al = { x: x + s * corsa, y: y + vy * t, z: z + c * corsa }; this.cometa(da, al, t, 0.62 * r, 7.5, T.arancio); this.cometa({ x: x + s * 0.3, y, z: z + c * 0.3 }, { x: al.x + s * 0.3, y: al.y, z: al.z + c * 0.3 }, t, 0.34 * r, 3.2, DEL_GRADO); for (const l of [-0.45, 0.45]) this.filo(x + c * l - s, y - 0.1, z - s * l - c, s * v, vy, c * v, t * 1.05, T.rosso, 0.2 * r, 5);
    const n = this.quanti(26 + g * 3); for (let i = 0; i < n; i++) { const u = i / n, d = u * corsa, l = caso(-1.1, 1.1), px = x + s * d + c * l, pz = z + c * d - s * l, q = this.k.altezza(px, pz), h = y + vy * u * t; this.boato(px, h - 1 + caso(-0.3, 0.3), pz, caso(0.4, 0.8) * r, caso(0.5, 0.9), i % 4 ? T.fuoco : T.vivo, 0.45, 2, u * t + 0.2, [s * 2.5, 0.8, c * 2.5]); if (i % 5 === 0) this.boato(px, h + 0.5, pz, caso(1, 1.4) * r, 1.2, T.cenere, 1, 2, u * t + 0.2, [0, 1.2, 0]);
      if (i % 2) this.vampa(px + c * l * 0.6, q, pz - s * l * 0.6, caso(1.3, 2.4) * r, caso(0.9, 1.3), i % 3 ? T.fuoco : T.brace, 0.4, 0.3, u * t + 0.14); this.k.particelle.nasce({ x: px, y: h + caso(-0.4, 0.6), z: pz, vx: s * 2 + caso(-1, 1), vy: caso(-0.4, 0.8), vz: c * 2 + caso(-1, 1), durata: caso(0.6, 1), colore: this.tinge(i % 3 ? T.arancio : DEL_GRADO), tipo: BRACE, grandezza: caso(0.05, 0.1), ritardo: u * t }); if (i % 5 === 0) this.k.tra(u * t, () => this.k.lampo(px, q + 1.5, pz, T.arancio, 4, 0.2)); }
    this.k.tra(t, () => { this.impatto(al.x, al.y, al.z, 1.5 * r, T.fuoco, T.vivo, T.cenere, 0.6); }); if (a.mio) this.k.scuoti(0.4);
  }
  /** la perla di giada scoppia sul petto; restano tavolette che girano attorno al corpo */
  private giada(a: Autore) { this.benedici(a, T.verde, T.profonda, TEMPI_SCIAMANA.potenziamento, () => this.resta(a, 'scudo_giada', 2.5)); }
  /** la perla di fuoco scoppia sul petto; resta una corona di fiammelle in piedi attorno ai piedi */
  private ardore(a: Autore) { this.benedici(a, T.fuoco, T.cenere, TEMPI_SCIAMANA.potenziamento, () => { this.resta(a, 'ardore_fenice', 2.5); const { x, y, z } = a.pos, n = this.quanti(16); for (let i = 0; i < n; i++) { const b = (i / n) * 6.283, dx = Math.sin(b) * 0.95, dz = Math.cos(b) * 0.95; if (i % 2 || this.davanti(dx, dz)) continue; this.vampa(x + dx, y, z + dz, caso(2, 2.9), 1.1, i % 4 ? T.fuoco : T.vivo, 0.3, 0.3, 0.02 * i); } }); }

  // ---------------------------------------------------------------- Via del Fulmine
  /** una cometa azzurra grande come il corpo; dove arriva scoppia a raggi e il fulmine salta fino a cinque nemici */
  private saetta(a: Autore) {
    const g = this.k.grado(), r = this.cresce, p = this.mano(a), l = (a.tutti?.(13, 0.6) ?? []).slice(0, 5), tappe = l.length ? l.map((m) => ({ x: m.x, y: m.y + Math.min(1.2, m.alto * 0.6), z: m.z })) : [{ x: p.x + Math.sin(a.dir) * 9, y: p.y, z: p.z + Math.cos(a.dir) * 9 }], q0 = tappe[0], t = Math.max(0.1, Math.hypot(q0.x - p.x, q0.z - p.z) / 42);
    this.palla(p.x, p.y, p.z, 1.3 * r, 0.26, T.tuono, 0, 0, [0, 0, 0], 1); this.raggiera(p.x, p.y, p.z, 10, 1.5 * r, 0.07, 0.32, [T.tuono, T.sole]); this.palla(p.x, p.y, p.z, 1.1 * r, t + 0.03, T.tuono, 0, 0, [(q0.x - p.x) / t, (q0.y - p.y) / t, (q0.z - p.z) / t], 1); this.cometa(p, q0, t, 0.74 * r, 6.5, T.saetta); this.cometa(p, q0, t, 0.36 * r, 3.2, DEL_GRADO); this.k.lampo(p.x, p.y + 0.5, p.z, T.saetta, 3, 0.2); if (a.mio) this.k.scuoti(0.2);
    let da: { x: number; y: number; z: number } = p; tappe.forEach((q, i) => { const parte = da, f = 0.92 ** i; this.k.tra(t + i * 0.075, () => { this.fulmine(parte, q, T.saetta, 0.8 * f * r, 0.42); this.fulmine(parte, q, T.saetta, 0.6 * f * r, 0.3, 0.05); this.fulmine(parte, q, DEL_GRADO, 0.42 * f * r, 0.36); { const k = 7; for (let j = 0; j < k; j++) { const w = (j + Math.random()) / k; this.boato(parte.x + (q.x - parte.x) * w, parte.y + (q.y - parte.y) * w, parte.z + (q.z - parte.z) * w, caso(0.25, 0.5) * f * r, caso(0.4, 0.7), j % 3 ? T.tuono : T.indaco, 0.3, 0, 0.02, [0, 0.4, 0]); } } this.colpita(q.x, q.y, q.z, f * r, g, i ? 1.5 : 2.3); if (a.mio) this.k.scuoti(0.12); }); da = q; });
  }
  /** dove tocca un fulmine: palla bianca, aghi azzurri e d'oro, un fumo blu notte che resta un attimo e scariche corte e storte */
  private colpita(x: number, y: number, z: number, f: number, g: number, grande = 1.6) {
    this.palla(x, y, z, 0.8 * grande * f, 0.26, T.tuono, 0, 0, [0, 0, 0], 1); this.boato(x, y, z, 0.95 * grande * f, 0.7, T.tuono, 0.35, 2); this.boato(x, y + 0.2, z, 1.1 * grande * f, 1.1, T.tempesta, 1, 2, 0.1, [0, 0.8, 0]); this.raggiera(x, y, z, 12 + g, 1.45 * grande * f, 0.10 * f, 0.42, [T.tuono, T.saetta], 0, 0.04);
    for (let i = this.quanti(6 + g * 2); i > 0; i--) { const b = caso(0, 6.28), v = caso(5, 9) * f; this.filo(x, y, z, Math.sin(b) * v, caso(-2, 5), Math.cos(b) * v, caso(0.14, 0.26), i % 3 ? T.saetta : T.oroChiaro, 0.045 * f, 0.8); } this.braci(x, y, z, 6 + g, 5 * f, T.saetta); this.k.lampo(x, y + 0.5, z, T.saetta, 4.5 * f, 0.2);
  }
  /** il cielo si chiude: una nube nera e indaco rotola sopra l'area, poi cadono cinque fulmini in tre secondi, ognuno con la sua tenda di luce */
  private tempesta(a: Autore) {
    const g = this.k.grado(), r = this.cresce, m = this.k.sul(a, 7, 14, 0.5), x = m.x, z = m.z, y = this.k.altezza(x, z), R = 4.5, alta = 5.2, dura = 0.3 + FULMINI.quanti * FULMINI.ogni;
    this.k.tra(0.2, () => { this.vampa(x, y, z, (6.4 * r) * 0.8, 0.7, T.indaco, 0.35, 0.25); this.dilaga(x, z, 4.6 * 0.5, 0.9, T.tuono, 0.5); for (let i = 0; i < 10; i++) { const b = (i / 10) * 6.283, dx = Math.sin(b), dz = Math.cos(b); this.boato(x + dx * 1.4, y + 0.45, z + dz * 1.4, 0.95 * r, 0.85, i % 3 ? T.tuono : T.indaco, 0.45, 0, caso(0, 0.05), [dx * 6, 0.5, dz * 6]); } this.k.lampo(x, y + 2, z, T.saetta, 7, 0.45); if (a.mio) this.k.scuoti(0.4); });
    for (let k = 0; k < 5; k++) this.k.tra((k / 5) * dura * 0.9, () => { for (let i = 0; i < 5; i++) { const b = i * 1.257 + k * 0.7, d = R * (i ? 0.55 : 0); this.boato(x + Math.sin(b) * d, y + alta + caso(-0.2, 0.4), z + Math.cos(b) * d, caso(2, 2.7), caso(1.3, 1.7), i % 2 ? T.tempesta : T.nube, 1, 2, caso(0, 0.2), [Math.cos(b) * 0.8, 0.1, -Math.sin(b) * 0.8]); } this.boato(x + caso(-1.5, 1.5), y + alta - 0.2, z + caso(-1.5, 1.5), 1.3, 0.5, T.indaco, 0.4, 2, caso(0.1, 0.4)); });
    const l = a.tutti?.(14, 0.7) ?? []; for (let i = 0; i < FULMINI.quanti; i++) this.k.tra(0.2 + i * FULMINI.ogni, () => { const b = i * 2.4 + 0.7, d = R * (0.25 + 0.6 * ((i * 0.37) % 1)), su = l[i % Math.max(1, l.length)], vicino = su && Math.hypot(su.x - x, su.z - z) < R, qx = vicino ? su.x : x + Math.sin(b) * d, qz = vicino ? su.z : z + Math.cos(b) * d, qy = this.k.altezza(qx, qz), cima = { x: qx + caso(-0.9, 0.9), y: y + alta + 2.6, z: qz + caso(-0.9, 0.9) }, piede = { x: qx, y: qy + 0.05, z: qz };
      this.fulmine(cima, piede, T.saetta, 1.5 * r, 0.5); this.fulmine(cima, piede, T.saetta, 1 * r, 0.3, 0.07); this.fulmine(cima, piede, DEL_GRADO, 0.8 * r, 0.42); this.vampa(qx, qy, qz, (alta + 0.6) * 0.8, 0.5, T.tuono, 0.35, 0.25); this.colpita(qx, qy + 0.4, qz, 1.15 * r, g, 1.9); this.dilaga(qx, qz, 2.4 * r * 0.5, 0.7, T.tuono, 0.4); this.k.nuvola(qx, qz, 4, 0.9, 0.4); if (a.mio) this.k.scuoti(0.25); });
  }
  /** un'asta di luce dorata lunga quattro metri con la testa bianca e una coda di fiamma d'oro continua; dove arriva apre una croce alta due corpi */
  private lancia(a: Autore) {
    const g = this.k.grado(), r = this.cresce, p = this.mano(a), m = a.mira?.(18, 0.45) ?? null, s = Math.sin(a.dir), c = Math.cos(a.dir), q = m ? { x: m.x, y: m.y + Math.min(1.25, m.alto * 0.62), z: m.z } : { x: p.x + s * 18, y: p.y, z: p.z + c * 18 }, dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z, d = Math.max(1, Math.hypot(dx, dy, dz)), t = d / 34, vx = dx / t, vy = dy / t, vz = dz / t; const asta = (col: THREE.Color, k: number, lunga: number) => this.k.particelle.nasce({ x: p.x, y: p.y, z: p.z, vx, vy, vz, durata: t + 0.03, colore: this.tinge(col), tipo: CRISTALLO, grandezza: k * r, giro: lunga * r });
    { const ax = p.x + (dx / d) * 0.45, az = p.z + (dz / d) * 0.45; /* la vampa della partenza sta davanti alla mano: sulla testa copriva il viso */ this.palla(ax, p.y, az, 0.75 * r, 0.2, T.sole, 0, 0, [0, 0, 0], 1); this.raggiera(ax, p.y, az, 8, 1.05 * r, 0.06, 0.28, [T.sole, T.saetta]); } this.cometa(p, q, t, 0.5 * r, 8, T.sole); { const k = this.quanti(Math.round(10 + d * 1.8)); for (let i = 0; i < k; i++) { const u = (i + 0.5) / k, l = 1 - 0.35 * u; this.boato(p.x + dx * u, p.y + dy * u, p.z + dz * u, caso(0.62, 0.78) * r * l, caso(0.4, 0.55), i % 4 ? FIAMMA_ORO : T.fuoco, 0.55, 0, u * t + 0.02, [vx * 0.1, 0.25, vz * 0.1]); } } const lunga = Math.min(4, 0.6 + d * 0.8); asta(T.oroChiaro, 0.34, lunga); asta(DEL_GRADO, 0.13, lunga * 0.75); this.filo(q.x, q.y, q.z, dx / d, dy / d, dz / d, 0.5, T.oroScuro, 0.12 * r, d, true, t);
    this.k.tra(t, () => { const D = this.k.destra, qy = this.k.altezza(q.x, q.z); this.impatto(q.x, q.y, q.z, 1.25 * r, T.sole, T.oroChiaro, T.tempesta, 0.3); for (const [ax, ay, L] of [[0, 1, 4.4], [0, -1, 1.6], [1, 0, 2.6], [-1, 0, 2.6]] as const) { this.ago(q.x, q.y, q.z, D.x * ax, ay, D.z * ax, L * r, 0.26 * r, 0.6, T.sole); this.ago(q.x, q.y, q.z, D.x * ax, ay, D.z * ax, L * 0.7 * r, 0.12 * r, 0.5, DEL_GRADO, 0, 0.03); } this.vampa(q.x, qy, q.z, (5 * r) * 0.8, 0.7, T.sole, 0.35, 0.25); this.brilla(q.x, q.y, q.z, 8 + g * 3, T.oroChiaro, 0.9); this.k.lampo(q.x, q.y + 0.6, q.z, T.oroChiaro, 4.5, 0.25); if (a.mio) this.k.scuoti(0.32); });
  }
  /** la base: una goccia di sole con la codina, che scoppietta */
  private scintilla(a: Autore) {
    const g = this.k.grado(), r = this.addosso, p = this.mano(a), m = a.mira?.(10, 0.5) ?? null, q = m ? { x: m.x, y: m.y + Math.min(1.2, m.alto * 0.6), z: m.z } : { x: p.x + Math.sin(a.dir) * 10, y: p.y, z: p.z + Math.cos(a.dir) * 10 }, d = Math.max(0.8, Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z)), t = d / 26;
    this.palla(p.x, p.y, p.z, 0.75 * r, 0.2, T.sole, 0, 0, [0, 0, 0], 1); this.palla(p.x, p.y, p.z, 0.55 * r, t, T.sole, 0, 0, [(q.x - p.x) / t, (q.y - p.y) / t, (q.z - p.z) / t], 1); this.cometa(p, q, t, 0.34 * r, 3, T.sole); { const k = this.quanti(Math.round(6 + d * 2)); for (let i = 0; i < k; i++) { const u = (i + 0.5) / k; this.boato(p.x + (q.x - p.x) * u, p.y + (q.y - p.y) * u, p.z + (q.z - p.z) * u, caso(0.44, 0.56) * r, caso(0.3, 0.42), i % 4 ? FIAMMA_ORO : T.fuoco, 0.5, 0, u * t, [(q.x - p.x) * 0.15, 0.25, (q.z - p.z) * 0.15]); } } for (let i = 0; i < 5; i++) { const u = i / 5, x = p.x + (q.x - p.x) * u, y = p.y + (q.y - p.y) * u, z = p.z + (q.z - p.z) * u; this.fulmine({ x, y, z }, { x: x + caso(-0.6, 0.6), y: y + caso(-0.6, 0.6), z: z + caso(-0.6, 0.6) }, i % 2 ? T.saetta : DEL_GRADO, 0.18, 0.18, u * t); }
    this.k.tra(t, () => { this.palla(q.x, q.y, q.z, 0.9 * r, 0.24, T.sole, 0, 0, [0, 0, 0], 1); this.boato(q.x, q.y, q.z, 1.35 * r, 0.75, FIAMMA_ORO, 0.45, 2); this.boato(q.x, q.y + 0.35, q.z, 1.2 * r, 0.95, T.cenere, 0.8, 2, 0.12, [0, 1, 0]); this.boato(q.x, q.y + 0.1, q.z, 0.7 * r, 0.55, T.tuono, 0.3, 0, 0.05); this.raggiera(q.x, q.y, q.z, 9 + g, 1.5 * r, 0.07 * r, 0.36, [T.sole, T.tuono], 0, 0.03); for (let i = this.quanti(8 + g * 2); i > 0; i--) { const b = caso(0, 6.28), v = caso(3, 6); this.filo(q.x, q.y, q.z, Math.sin(b) * v, caso(-2, 3.5), Math.cos(b) * v, 0.22, i % 3 ? T.oroChiaro : T.saetta, 0.04 * r, 0.6); } this.k.lampo(q.x, q.y + 0.4, q.z, T.oroChiaro, 2.4, 0.15); });
  }
  /** la perla scoppia sul petto e dal petto cade una colonna d'acqua di luce; a terra si apre un fiore. Resta qualche secondo: la cura è di un attimo */
  private fonte(a: Autore) {
    this.benedici(a, T.onda, T.profonda, 0.3, () => { const g = this.k.grado(), { x, y, z } = a.pos; this.resta(a, 'fonte_vita', 3.2); this.vampa(x, y, z, (5) * 0.8, 1, T.onda, 0.35, 0.25); this.vampa(x, y, z, (4) * 0.8, 0.8, T.verde, 0.35, 0.25, 0.06); this.basso(a, 9, T.onda, 0.15); this.braci(x, y + 0.5, z, 14 + g * 3, 4, T.verde, 1.6); const n = this.quanti(16 + g * 3); for (let j = 0; j < n; j++) { const b = (j / n) * 6.283, s = Math.sin(b), c = Math.cos(b), v = caso(1.4, 2.1); this.k.particelle.nasce({ x: x + s * 0.4, y: y + 0.2, z: z + c * 0.4, vx: s * v, vy: caso(6, 7.5), vz: c * v, durata: caso(0.95, 1.15), colore: this.tinge(j % 5 === 0 ? DEL_GRADO : j % 3 ? T.acqua : T.oroChiaro), tipo: BRACE, grandezza: caso(0.12, 0.2), peso: 13 }); } });
  }
  /** la perla di seta scoppia sul petto e apre due ali grandi due corpi; poi si raccolgono e restano piccole sulla schiena */
  private ali(a: Autore) {
    this.benedici(a, T.perla, T.tempesta, TEMPI_SCIAMANA.potenziamento, () => { const r = 0.85 + this.cresce * 0.15, s = Math.sin(a.dir), c = Math.cos(a.dir), x = a.pos.x - s * 0.2, z = a.pos.z - c * 0.2, y = a.pos.y + 1.42; this.resta(a, 'ali_seta', 2.5); for (const lato of [2, -2]) for (const [col, k, rit] of [[T.seta, 2.1, 0], [T.saetta, 1.6, 0.04], [DEL_GRADO, 1.05, 0.08]] as const) this.k.particelle.nasce({ x, y, z, vx: 0, vy: 1, vz: 0, durata: 1 - rit, colore: this.tinge(col), tipo: ALA, grandezza: k * r, giro: lato, freno: a.dir + Math.PI, ritardo: rit });
      for (let i = this.quanti(10); i > 0; i--) { const b = caso(0, 6.28); this.k.particelle.nasce({ x: a.pos.x + Math.sin(b), y: a.pos.y + caso(1, 2), z: a.pos.z + Math.cos(b), vx: Math.sin(b), vy: 0.4, vz: Math.cos(b), durata: caso(0.7, 1.2), colore: this.tinge(i % 3 ? T.seta : DEL_GRADO), tipo: FOGLIA, grandezza: caso(0.07, 0.12), peso: 1.6, freno: 1.5 }); } });
  }

  // ---------------------------------------------------------------- le aure che restano, ognuna di una forma sua
  override readonly aure = ['scudo_giada', 'ardore_fenice', 'fonte_vita', 'ali_seta'] as const;
  override aura(id: string, acceso: boolean) {
    const t = this.ora;
    if (id === 'scudo_giada') { if (this.tocca(id, acceso, 1.55)) for (let i = 0; i < 5; i++) { const an = (i / 5) * 6.283 + t * 1.5; for (const [c, k] of [[T.giada, 0.36], [DEL_GRADO, 0.15]] as const) this.lega({ x: 0, y: 1.05, z: 0, vx: 0, vy: 0, vz: 0, durata: 1.9, colore: c, tipo: PIASTRA, grandezza: k, freno: 1.05, peso: 0.14, giro: an }); } }
    else if (id === 'ardore_fenice') { if (this.tocca(id, acceso, 0.2)) for (let i = 0; i < 3; i++) { const b = i * 2.09 + t * 2.7 + caso(-0.35, 0.35), dx = Math.sin(b) * 0.78, dz = Math.cos(b) * 0.78; this.lega({ x: dx, y: -0.06, z: dz, vx: 0, vy: 0.05, vz: 0, durata: caso(0.6, 0.9), colore: i === 1 && Math.random() < 0.35 ? DEL_GRADO : i ? T.arancio : T.rosso, tipo: PENNACCHIO, grandezza: this.davanti(dx, dz) ? 0.55 : caso(1, 1.5), peso: 0.3, freno: 0.35, giro: caso(1.2, 1.7) }); } }
    else if (id === 'fonte_vita') { if (this.tocca(id, acceso, 0.22)) { const b = caso(0, 6.28); this.lega({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, durata: 1, colore: T.acqua, tipo: COLONNA, grandezza: 0.85, giro: 1.9, peso: Math.random() }); for (let i = 0; i < 3; i++) this.lega({ x: Math.sin(b + i * 2.1) * 0.7, y: 0.1, z: Math.cos(b + i * 2.1) * 0.7, vx: 0, vy: caso(0.9, 1.6), vz: 0, durata: 0.9, colore: i ? T.acqua : T.oroChiaro, tipo: BRACE, grandezza: caso(0.07, 0.12) }); } }
    else if (this.tocca(id, acceso, 1.3)) for (const lato of [2, -2]) for (const [c, k] of [[T.seta, 0.95], [DEL_GRADO, 0.5]] as const) this.lega({ x: 0, y: 1.42, z: 0, vx: 0, vy: 1, vz: 0, durata: 1.7, colore: c, tipo: ALA, grandezza: k, giro: lato, freno: Math.PI });
  }

  /** quello che resta addosso finché il potenziamento dura: un orlo sottile */
  tiene(ha: (id: string) => boolean, grado: (id: string) => number) {
    if (ha('ardore_fenice')) return { colore: T.arancio, colore2: T.rosso, forza: 0.22, gonfia: 0.012, grado: Math.min(3, grado('ardore_fenice')) };
    if (ha('scudo_giada')) return { colore: T.giada, colore2: T.giadaScura, forza: 0.24, gonfia: 0.012, grado: 0 };
    if (ha('ali_seta')) return { colore: T.seta, colore2: T.saetta, forza: 0.18, gonfia: 0.01, grado: 0 };
    return null;
  }
}
