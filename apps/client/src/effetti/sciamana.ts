// Le undici abilità della Sciamana (docs/03). Un'idea e una sagoma propria per ognuna; i tempi sono quelli della simulazione (TEMPI in combattimento/mosse.ts).
//   Via della Fenice, arancio, rosso e oro: Alito soffio che si apre a ventaglio · Furia corona di fuoco che spinge · Fenice un uccello intero che attraversa il campo · Scudo tavolette di giada che girano · Ardore vortice che sale sull'arma
//   Via del Fulmine, bianco, azzurro e oro chiaro: Saetta catena spezzata · Tempesta nube bassa e cinque fulmini · Lancia asta dorata con anelli · Fonte zampillo di luce · Ali di Seta due ali velate
// L'Eclissario della Luce ha sfere e cristalli freddi: qui la luce è spezzata e l'accento è l'oro chiaro.
import * as THREE from 'three';
import type { Autore } from './abilita.ts';
import { Arte, caso, DEL_GRADO } from './arte.ts';
import { ALA, ANELLO, BRACE, CRISTALLO, CURVA, FIAMMA, FOGLIA, FULMINE, PIASTRA, POLVERE } from './particelle.ts';
import { COLONNA } from './sagome.ts';

const C = (r: number, g: number, b: number) => new THREE.Color(r, g, b);
export const TINTE_SCIAMANA = {
  arancio: C(1.15, 0.30, 0.03), rosso: C(0.92, 0.055, 0.02), oro: C(1.1, 0.58, 0.10), fumo: C(0.05, 0.026, 0.02), giada: C(0.10, 0.66, 0.36), giadaScura: C(0.01, 0.16, 0.09),
  saetta: C(0.30, 0.62, 1.05), saettaScura: C(0.03, 0.08, 0.30), nube: C(0.045, 0.06, 0.11), oroChiaro: C(1.0, 0.78, 0.36), oroScuro: C(0.60, 0.36, 0.08), seta: C(0.74, 0.86, 1.0), acqua: C(0.42, 0.95, 0.88), acquaScura: C(0.05, 0.30, 0.30),
};
const T = TINTE_SCIAMANA;
/** secondi dall'inizio della mossa al primo colpo */
export const TEMPI_SCIAMANA = { alito_fuoco: 0.25, furia_brace: 0.3, fenice_nascente: 0.45, saetta_errante: 0.25, tempesta: 0.4, lancia_luce: 0.3, scintilla_sacra: 0.25, potenziamento: 0.35 } as const;
/** la Tempesta: cinque fulmini in tre secondi */ export const FULMINI = { quanti: 5, ogni: 0.6 } as const;
const DEL_FUOCO = new Set(['alito_fuoco', 'furia_brace', 'fenice_nascente', 'scudo_giada', 'ardore_fenice']);
export const DELLA_SCIAMANA = new Set([...DEL_FUOCO, 'saetta_errante', 'tempesta', 'lancia_luce', 'scintilla_sacra', 'fonte_vita', 'ali_seta']);
/** il colore del colpo che arriva. null = non è sua */
export const dellaSciamana = (id: string | undefined) => (!id || !DELLA_SCIAMANA.has(id) ? null : DEL_FUOCO.has(id) ? T.arancio : id === 'lancia_luce' || id === 'scintilla_sacra' ? T.oroChiaro : T.saetta);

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
  private anello(x: number, y: number, z: number, da: number, al: number, durata: number, c: THREE.Color, scura: THREE.Color, gira = 5, ritardo = 0) { const F = this.k.forme, g = F.grado; if (this.k.grado() >= 4) F.grado = 0; F.nasce('orbita', { x, y, z, dir: caso(0, 6.28), raggio: da, raggioFinale: al, durata, colore: c, colore2: scura, giraAl: gira, ritardo, seme: Math.random() }); F.grado = g; }
  private cerchio(x: number, y: number, z: number, grande: number, durata: number, c: THREE.Color, giro: number, ritardo = 0) { this.k.particelle.nasce({ x, y, z, vx: 0, vy: 0, vz: 0, durata, colore: this.tinge(c), tipo: ANELLO, grandezza: grande, giro: 4 * Math.PI + giro, ritardo }); }
  private luce(x: number, y: number, z: number, c: THREE.Color, grande: number, durata: number, ritardo = 0) { this.k.particelle.nasce({ x, y, z, vx: 0, vy: 0, vz: 0, durata, colore: c, tipo: BRACE, grandezza: grande, ritardo }); }
  /** prima di una magia: faville che salgono dai piedi alle mani */
  private sale(a: Autore, c: THREE.Color, sec: number) { for (let i = this.quanti(12 + this.k.grado() * 3); i > 0; i--) { const b = caso(0, 6.28), d = caso(0.4, 0.8), v = 1.3 / 0.3; this.filo(a.pos.x + Math.sin(b) * d, a.pos.y + 0.1, a.pos.z + Math.cos(b) * d, -Math.sin(b) * d * 2, v, -Math.cos(b) * d * 2, 0.3, i % 3 ? c : DEL_GRADO, 0.022, 0.4, false, caso(0, sec * 0.7)); } }

  // ---------------------------------------------------------------- i colpi base: non toccano, arrivano da lontano
  /** Il ventaglio manda una falce d'aria calda con le sue piume; la campana un cerchio di suono dorato che si allarga. Parte dalla mano e arriva quando la simulazione conta il danno (0,40 dell'intervallo) */
  base(a: Autore, n: number, durata: number) {
    const campana = !!a.arma?.startsWith('campana'), lontano = campana ? 12 : 8, forte = n === 3 || n === 5, via = 0.27, k = forte ? 1.35 : 1;
    this.k.tra(durata * via, () => {
      const p = this.mano(a), m = a.mira?.(lontano, 0.6) ?? null, s = Math.sin(a.dir), c = Math.cos(a.dir), q = m ? { x: m.x, y: m.y + Math.min(1.25, m.alto * 0.58), z: m.z } : { x: p.x + s * lontano, y: p.y - 0.1, z: p.z + c * lontano };
      const dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z, t = Math.max(0.05, durata * (0.4 - via)), vx = dx / t, vy = dy / t, vz = dz / t, lat = { x: c, z: -s }; this.luce(p.x, p.y, p.z, campana ? T.oroChiaro : T.oro, 0.34 * k, 0.12);
      if (campana) for (let i = 0; i < (forte ? 4 : 3); i++) { this.cerchio(p.x + dx * 0.05, p.y, p.z + dz * 0.05, (0.42 + i * 0.13) * k, t + 0.16, i ? T.oroScuro : T.oroChiaro, 0, i * 0.028); this.k.particelle.nasce({ x: p.x, y: p.y, z: p.z, vx, vy, vz, durata: t, colore: i ? T.oro : T.oroChiaro, tipo: ANELLO, grandezza: (0.30 + i * 0.11) * k, giro: 4 * Math.PI, ritardo: i * 0.02 }); this.filo(p.x, p.y, p.z, vx, vy, vz, t, T.oroChiaro, 0.05 * k, 2.2, false, i * 0.02); }
      else {
        const giro = [0.25, -0.55, 1.45, 0.05, 1.57][n - 1] ?? 0, quante = n === 3 ? 3 : 1; for (let i = 0; i < quante; i++) { const l = (i - (quante - 1) / 2) * 0.5; for (const [col, g] of [[T.rosso, 1.16], [T.arancio, 1], [T.oro, 0.8]] as const) this.k.particelle.nasce({ x: p.x + lat.x * l, y: p.y, z: p.z + lat.z * l, vx: vx - lat.x * l / t, vy, vz: vz - lat.z * l / t, durata: t * 1.1, colore: this.tinge(col), tipo: CURVA, grandezza: (n === 5 ? 1.15 : n === 4 ? 1 : 0.8) * g, giro: giro + i * 0.5 }); }
        for (let i = this.quanti(forte ? 9 : 6); i > 0; i--) { const l = caso(-0.4, 0.4) * k, h = caso(-0.3, 0.3); this.k.particelle.nasce({ x: p.x + lat.x * l, y: p.y + h, z: p.z + lat.z * l, vx: vx * caso(0.75, 1), vy: vy + caso(-0.4, 0.8), vz: vz * caso(0.75, 1), durata: t + caso(0.12, 0.35), colore: i % 3 ? T.arancio : T.oro, tipo: FOGLIA, grandezza: caso(0.07, 0.12), freno: 5, giro: caso(0, 6.28) }); this.filo(p.x + lat.x * l, p.y + h, p.z + lat.z * l, vx, vy, vz, t, i % 2 ? T.arancio : T.oro, 0.03, 1.8, false, caso(0, 0.02)); }
      }
      // arriva: un colpo asciutto, piume o onde secondo l'arma
      this.k.tra(t, () => { if (!m) return; const { x, y, z } = q; this.luce(x, y, z, campana ? T.oroChiaro : T.arancio, 0.7 * k, 0.14); if (campana) for (let i = 0; i < 3; i++) this.cerchio(x, y, z, (0.35 + i * 0.28) * k, 0.26, i ? T.oro : T.oroChiaro, 0, i * 0.05) /* tutti sullo stesso piano: rintocchi che si allargano, non orbite incrociate */;
        for (let i = this.quanti(forte ? 14 : 8); i > 0; i--) { const b = caso(0, 6.28), v = caso(2.5, 6) * k; if (campana || i % 2) this.filo(x, y, z, Math.sin(b) * v, caso(-1.5, 3), Math.cos(b) * v, caso(0.14, 0.26), i % 3 ? (campana ? T.oro : T.arancio) : DEL_GRADO, 0.034 * k, 0.6); else this.lingua(x + Math.sin(b) * 0.15, y - 0.2, z + Math.cos(b) * 0.15, Math.sin(b) * v * 0.45 + s * 1.6, caso(0.4, 2), Math.cos(b) * v * 0.45 + c * 1.6, i % 4 ? T.arancio : T.oro, caso(0.07, 0.12) * k, caso(0.28, 0.5), 0, 3, true); }
        this.k.lampo(x, y + 0.4, z, campana ? T.oroChiaro : T.arancio, 2.2 * k, 0.12); if (forte && a.mio) this.k.scuoti(0.18); });
    });
  }

  // ---------------------------------------------------------------- Via della Fenice
  /** un ventaglio di fuoco largo quanto il campo: sette petali lunghi sette metri che si aprono dai piedi, e il soffio che li riempie */
  private alito(a: Autore) {
    const g = this.k.grado(), r = this.cresce, dura = 0.55, passi = 10, y0 = a.pos.y, m0 = this.mano(a), s0 = Math.sin(a.dir), c0 = Math.cos(a.dir), x0 = a.pos.x + s0 * 0.9, z0 = a.pos.z + c0 * 0.9; if (a.mio) this.k.scuoti(0.3);
    this.raggi(m0.x, m0.y, m0.z, 1.1 * r, 0.35, T.oro, 12); this.k.lampo(m0.x, m0.y + 0.5, m0.z, T.arancio, 4, 0.3); this.disco(a.pos.x + s0 * 3.6, a.pos.z + c0 * 3.6, 3.4, 0.8, T.arancio, T.rosso, 0.06);
    for (let i = 0; i < 7; i++) { const l = (i - 3) / 3, b = a.dir + l * 0.5, w = 0.06 + Math.abs(l) * 0.03; this.petalo(x0, y0 + 0.35, z0, b, 0.16 + 0.10 * (1 - Math.abs(l)), 6.4 - Math.abs(l) * 0.5, 0.62 * r, 0.9, i % 2 ? T.oro : T.arancio, w, -0.05); if (i % 2) this.petalo(x0, y0 + 0.45, z0, b, 0.24, 4.2, 0.30 * r, 0.72, DEL_GRADO, w + 0.05, -0.05); }
    for (let i = 0; i < passi; i++) this.k.tra((i / passi) * dura, () => { const m = this.mano(a); for (let j = this.quanti(3); j > 0; j--) { const b = a.dir + caso(-0.46, 0.46), v = caso(12, 17), s = Math.sin(b), c = Math.cos(b); this.lingua(m.x + s * 0.2, m.y + caso(-0.15, 0.1), m.z + c * 0.2, s * v, caso(-1.6, 1), c * v, j % 3 === 0 ? T.oro : j % 2 ? T.arancio : T.rosso, caso(0.34, 0.6) * r, caso(0.4, 0.6), 0, 2.6, true); }
      const d = 1.6 + (i / passi) * 5, b = a.dir + caso(-0.4, 0.4), x = a.pos.x + Math.sin(b) * d, z = a.pos.z + Math.cos(b) * d, y = this.k.altezza(x, z); this.brilla(x, y + 0.8, z, 3, T.arancio, 0.9, 2.2); if (i % 3 === 0) { this.fumo(x, y, z, 2, 0.8, 0.8, T.fumo, 0.8, 1.5, 0.25); this.k.lampo(x, y + 1.2, z, T.arancio, 3, 0.25); } });
    this.k.tra(0.45, () => { for (let i = this.quanti(12 + g * 2); i > 0; i--) { const b = a.dir + caso(-0.5, 0.5), d = caso(1.8, 6.8), x = a.pos.x + Math.sin(b) * d, z = a.pos.z + Math.cos(b) * d; this.lingua(x, this.k.altezza(x, z) - 0.05, z, 0, 0, 0, i % 4 ? T.arancio : T.oro, caso(0.12, 0.2) * r, caso(0.45, 0.75), caso(0, 0.2)); } });
  }
  /** un cerchio di colonne piantate in terra attorno a (x, z). Quelle fra chi guarda e il corpo restano basse */
  private cerchioDiColonne(x: number, z: number, R: number, n: number, alta: number, largo: number, durata: number, tinte: readonly THREE.Color[], ritardo: (i: number) => number, libero = true) {
    const D = this.k.destra; for (let i = 0; i < n; i++) { const b = (i / n) * 6.283 + 0.2, dx = Math.sin(b) * R, dz = Math.cos(b) * R, px = x + dx, pz = z + dz, y = this.k.altezza(px, pz) - 0.05, davanti = libero && dz * D.x - dx * D.z > R * 0.45, h = davanti ? alta * 0.24 : alta * caso(0.88, 1.08); this.colonna(px, y, pz, largo, h, durata, tinte[i % tinte.length], ritardo(i)); this.colonna(px, y, pz, largo * 0.42, h * 0.72, durata * 0.85, DEL_GRADO, ritardo(i) + 0.03); }
  }
  /** il centro si accende di bianco e dal terreno sale una corona di colonne di fuoco alte tre corpi, che spinge in fuori */
  private furia(a: Autore) {
    const g = this.k.grado(), r = this.cresce, { x, y, z } = a.pos; this.disco(x, z, 4.6, 0.9, T.arancio, T.rosso); this.cerchioDiColonne(x, z, 2.5, 9, 5.2 * r, 0.8, 1, [T.arancio, T.rosso, T.oro], () => caso(0, 0.05)); this.anello(x, y + 0.12, z, 0.8, 5, 0.5, T.oro, T.rosso, 6);
    const n = this.quanti(18 + g * 3); for (let i = 0; i < n; i++) { const b = (i / n) * 6.283 + caso(-0.1, 0.1), s = Math.sin(b), c = Math.cos(b), v = caso(7, 11); if (!this.davanti(s * 0.5, c * 0.5)) this.lingua(x + s * 1.2, y - 0.05, z + c * 1.2, s * v, 0, c * v, i % 3 === 0 ? T.oro : i % 3 === 1 ? T.arancio : T.rosso, caso(0.26, 0.4) * r, caso(0.45, 0.65), 0, 2.8); this.k.particelle.nasce({ x: x + s * 1.6, y: y + 0.3, z: z + c * 1.6, vx: s * caso(1, 5), vy: caso(5, 11), vz: c * caso(1, 5), durata: caso(0.6, 1), colore: this.tinge(i % 2 ? DEL_GRADO : T.arancio), tipo: BRACE, grandezza: caso(0.06, 0.12), peso: 12 }); }
    this.fumo(x, y, z, 10, 2.4, 0.6, T.fumo, 3, 1.5, 0.3); this.k.nuvola(x, z, 8, 3.4, 0.5); a.energia?.scatta(T.arancio, T.rosso, 0.4, 0.8); this.k.lampo(x, y + 1.6, z, T.arancio, 6, 0.4); if (a.mio) this.k.scuoti(0.6);
  }
  /** una fenice vera, larga sei metri: ali che battono, testa bianca, coda di fuoco lunghissima. Attraversa sedici metri e lascia il fuoco a terra */
  private fenice(a: Autore) {
    const g = this.k.grado(), r = this.cresce, s = Math.sin(a.dir), c = Math.cos(a.dir), corsa = 16, t = 0.85, v = corsa / t, x = a.pos.x + s * 0.6, z = a.pos.z + c * 0.6, fine = this.k.altezza(x + s * corsa, z + c * corsa), qui = this.k.altezza(x, z), y = Math.max(qui, (qui + fine) / 2 - 1) + 1.7, vy = (Math.max(fine, qui - 3) - qui) / t; const L = 3.1 * r;
    this.raggi(x, y, z, 2 * r, 0.4, T.oro, 16); this.disco(a.pos.x, a.pos.z, 2.6, 0.7, T.arancio, T.rosso);
    for (const lato of [1, -1]) { for (const [col, k] of [[T.rosso, 1], [T.arancio, 0.84], [T.oro, 0.55], [DEL_GRADO, 0.27]] as const) this.k.particelle.nasce({ x, y, z, vx: s * v, vy, vz: c * v, durata: t * 1.12, colore: this.tinge(col), tipo: ALA, grandezza: L * k, giro: lato }); }
    const da = { x, y, z }, al = { x: x + s * corsa, y: y + vy * t, z: z + c * corsa }; this.cometa(da, al, t, 0.62 * r, 7.5, T.arancio); this.cometa({ x: x + s * 0.3, y, z: z + c * 0.3 }, { x: al.x + s * 0.3, y: al.y, z: al.z + c * 0.3 }, t, 0.34 * r, 3.2, DEL_GRADO); for (const l of [-0.45, 0.45]) this.filo(x + c * l - s, y - 0.1, z - s * l - c, s * v, vy, c * v, t * 1.05, T.rosso, 0.2 * r, 5);
    const n = this.quanti(26 + g * 3); for (let i = 0; i < n; i++) { const u = i / n, d = u * corsa, l = caso(-1.4, 1.4), px = x + s * d + c * l, pz = z + c * d - s * l, q = this.k.altezza(px, pz); for (const f of [0, 1]) this.lingua(px + f * c * 0.34, q - 0.05, pz - f * s * 0.34, 0, 0, 0, f ? T.arancio : i % 2 ? T.oro : T.rosso, caso(0.26, 0.42) * (f ? 0.6 : 1) * r, caso(0.5, 0.8), u * t + 0.03); this.k.particelle.nasce({ x: px, y: y + caso(-0.4, 0.6), z: pz, vx: s * 2 + caso(-1, 1), vy: caso(-0.4, 0.8), vz: c * 2 + caso(-1, 1), durata: caso(0.6, 1), colore: this.tinge(i % 3 ? T.arancio : DEL_GRADO), tipo: BRACE, grandezza: caso(0.05, 0.1), ritardo: u * t }); if (i % 4 === 0) this.k.tra(u * t, () => this.k.lampo(px, q + 1.5, pz, T.arancio, 3.5, 0.2)); }
    this.k.tra(t, () => { this.raggi(al.x, al.y, al.z, 3 * r, 0.5, T.arancio, 18); this.k.lampo(al.x, al.y, al.z, T.arancio, 4, 0.3); }); if (a.mio) this.k.scuoti(0.4);
  }
  /** la perla di giada scoppia sul petto; restano tavolette che girano attorno al corpo */
  private giada(a: Autore) { this.benedici(a, T.giada, T.giadaScura, TEMPI_SCIAMANA.potenziamento, () => this.resta(a, 'scudo_giada', 2.5)); }
  /** la perla di fuoco scoppia sul petto; resta una corona di fiammelle in piedi attorno ai piedi */
  private ardore(a: Autore) { this.benedici(a, T.arancio, T.rosso, TEMPI_SCIAMANA.potenziamento, () => { this.resta(a, 'ardore_fenice', 2.5); const { x, y, z } = a.pos, n = this.quanti(16); for (let i = 0; i < n; i++) { const b = (i / n) * 6.283, dx = Math.sin(b) * 0.95, dz = Math.cos(b) * 0.95; this.lingua(x + dx, y, z + dz, 0, 0.4, 0, i % 2 ? T.arancio : T.rosso, this.davanti(dx, dz) ? 0.16 : 0.42, caso(0.4, 0.6)); } }); }

  // ---------------------------------------------------------------- Via del Fulmine
  /** una cometa azzurra grande come il corpo; dove arriva scoppia a raggi e il fulmine salta fino a cinque nemici */
  private saetta(a: Autore) {
    const g = this.k.grado(), r = this.cresce, p = this.mano(a), l = (a.tutti?.(13, 0.6) ?? []).slice(0, 5), tappe = l.length ? l.map((m) => ({ x: m.x, y: m.y + Math.min(1.2, m.alto * 0.6), z: m.z })) : [{ x: p.x + Math.sin(a.dir) * 9, y: p.y, z: p.z + Math.cos(a.dir) * 9 }], q0 = tappe[0], t = Math.max(0.1, Math.hypot(q0.x - p.x, q0.z - p.z) / 42);
    this.raggi(p.x, p.y, p.z, 1.3 * r, 0.3, T.saetta, 11); this.cometa(p, q0, t, 0.74 * r, 6.5, T.saetta); this.cometa(p, q0, t, 0.36 * r, 3.2, DEL_GRADO); this.k.lampo(p.x, p.y + 0.5, p.z, T.saetta, 3, 0.2); if (a.mio) this.k.scuoti(0.2);
    let da: { x: number; y: number; z: number } = p; tappe.forEach((q, i) => { const parte = da, f = 0.92 ** i; this.k.tra(t + i * 0.075, () => { this.fulmine(parte, q, T.saetta, 0.8 * f * r, 0.42); this.fulmine(parte, q, T.saetta, 0.6 * f * r, 0.3, 0.05); this.fulmine(parte, q, DEL_GRADO, 0.42 * f * r, 0.36); this.colpita(q.x, q.y, q.z, f * r, g, i ? 1.5 : 2.3); if (a.mio) this.k.scuoti(0.12); }); da = q; });
  }
  /** dove tocca un fulmine: scoppio a raggi, scintille corte e storte */
  private colpita(x: number, y: number, z: number, f: number, g: number, grande = 1.6) { this.raggi(x, y, z, grande * f, 0.42, T.saetta, 13); this.raggi(x, y, z, grande * 0.62 * f, 0.34, DEL_GRADO, 7, 0.02, true); for (let i = this.quanti(7 + g * 2); i > 0; i--) { const b = caso(0, 6.28), v = caso(5, 9) * f; this.filo(x, y, z, Math.sin(b) * v, caso(-2, 5), Math.cos(b) * v, caso(0.14, 0.26), i % 3 ? T.saetta : T.oroChiaro, 0.045 * f, 0.8); } this.k.lampo(x, y + 0.5, z, T.saetta, 3.6 * f, 0.18); }
  /** la terra si accende e attorno all'area salgono colonne azzurre alte tre corpi; nel mezzo cadono cinque fulmini in tre secondi, ognuno con la sua colonna */
  private tempesta(a: Autore) {
    const g = this.k.grado(), r = this.cresce, m = this.k.sul(a, 7, 14, 0.5), x = m.x, z = m.z, y = this.k.altezza(x, z), R = 4.5, alta = 5.2, dura = 0.3 + FULMINI.quanti * FULMINI.ogni;
    this.k.tra(0.2, () => { this.disco(x, z, R, 1, T.saetta, T.saettaScura); this.cerchioDiColonne(x, z, R * 0.8, 10, 5.4 * r, 0.72, 1.1, [T.saetta, T.seta, T.saetta, T.oroChiaro], (i) => i * 0.022); this.k.lampo(x, y + 2, z, T.saetta, 6, 0.4); if (a.mio) this.k.scuoti(0.4); });
    for (let k = 0; k < 4; k++) this.k.tra((k / 4) * dura * 0.9, () => { for (let i = this.quanti(10); i > 0; i--) { const b = caso(0, 6.28), d = R * 0.85 * Math.sqrt(Math.random()); this.k.particelle.nasce({ x: x + Math.sin(b) * d, y: y + alta + caso(-0.25, 0.5), z: z + Math.cos(b) * d, vx: Math.cos(b) * 0.7, vy: 0, vz: -Math.sin(b) * 0.7, durata: caso(1, 1.5), colore: T.nube, tipo: POLVERE, grandezza: caso(0.9, 1.5), ritardo: caso(0, 0.2) }); } this.anello(x, y + 0.1, z, R * 0.97, R, 0.9, T.saetta, T.saettaScura, k % 2 ? 2 : -2); });
    const l = a.tutti?.(14, 0.7) ?? []; for (let i = 0; i < FULMINI.quanti; i++) this.k.tra(0.2 + i * FULMINI.ogni, () => { const b = i * 2.4 + 0.7, d = R * (0.25 + 0.6 * ((i * 0.37) % 1)), su = l[i % Math.max(1, l.length)], vicino = su && Math.hypot(su.x - x, su.z - z) < R, qx = vicino ? su.x : x + Math.sin(b) * d, qz = vicino ? su.z : z + Math.cos(b) * d, qy = this.k.altezza(qx, qz), cima = { x: qx + caso(-0.9, 0.9), y: y + alta + 2.6, z: qz + caso(-0.9, 0.9) }, piede = { x: qx, y: qy + 0.05, z: qz };
      this.fulmine(cima, piede, T.saetta, 1.5 * r, 0.5); this.fulmine(cima, piede, T.saetta, 1 * r, 0.3, 0.07); this.fulmine(cima, piede, DEL_GRADO, 0.8 * r, 0.42); this.colonna(qx, qy, qz, 0.8 * r, alta, 0.55, T.saetta); this.colpita(qx, qy + 0.3, qz, 1.15 * r, g, 1.9); this.anello(qx, qy + 0.1, qz, 0.4, 2.2, 0.4, T.saetta, T.saettaScura, 8); this.k.nuvola(qx, qz, 4, 0.9, 0.4); if (a.mio) this.k.scuoti(0.25); });
  }
  /** un'asta di luce dorata lunga quattro metri con la testa bianca, che infila tre anelli grandi; dove arriva apre una croce alta due corpi */
  private lancia(a: Autore) {
    const g = this.k.grado(), r = this.cresce, p = this.mano(a), m = a.mira?.(18, 0.45) ?? null, s = Math.sin(a.dir), c = Math.cos(a.dir), q = m ? { x: m.x, y: m.y + Math.min(1.25, m.alto * 0.62), z: m.z } : { x: p.x + s * 18, y: p.y, z: p.z + c * 18 }, dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z, d = Math.max(1, Math.hypot(dx, dy, dz)), t = d / 34, vx = dx / t, vy = dy / t, vz = dz / t; const asta = (col: THREE.Color, k: number, lunga: number) => this.k.particelle.nasce({ x: p.x, y: p.y, z: p.z, vx, vy, vz, durata: t + 0.03, colore: this.tinge(col), tipo: CRISTALLO, grandezza: k * r, giro: lunga * r });
    this.raggi(p.x, p.y, p.z, 1.1 * r, 0.3, T.oroChiaro, 10); this.cometa(p, q, t, 0.42 * r, 8, T.oroChiaro); const lunga = Math.min(4, 0.6 + d * 0.8); asta(T.oroChiaro, 0.34, lunga); asta(DEL_GRADO, 0.13, lunga * 0.75); this.filo(q.x, q.y, q.z, dx / d, dy / d, dz / d, 0.5, T.oroScuro, 0.12 * r, d, true, t);
    for (let i = 1; i <= 3; i++) { const u = (i / 4) * Math.min(1, 6 / d + 0.35); this.cerchio(p.x + dx * u, p.y + dy * u, p.z + dz * u, (1.45 - i * 0.2) * r, 0.42, i === 2 ? DEL_GRADO : T.oroChiaro, 1.45, u * t); }
    this.k.tra(t, () => { this.raggi(q.x, q.y, q.z, 3.1 * r, 0.5, T.oroChiaro, 4); this.raggi(q.x, q.y, q.z, 2.1 * r, 0.44, DEL_GRADO, 4, 0.03, true); this.raggi(q.x, q.y, q.z, 1.7 * r, 0.42, T.oroChiaro, 16); this.cerchio(q.x, q.y, q.z, 1.9 * r, 0.42, DEL_GRADO, 0.2); this.disco(q.x, q.z, 1.9, 0.6, T.oroChiaro, T.oroScuro); this.brilla(q.x, q.y, q.z, 8 + g * 3, T.oroChiaro, 0.9); this.k.lampo(q.x, q.y + 0.6, q.z, T.oroChiaro, 4.5, 0.25); if (a.mio) this.k.scuoti(0.32); });
  }
  /** la base: una goccia di sole con la codina, che scoppietta */
  private scintilla(a: Autore) {
    const g = this.k.grado(), r = this.addosso, p = this.mano(a), m = a.mira?.(10, 0.5) ?? null, q = m ? { x: m.x, y: m.y + Math.min(1.2, m.alto * 0.6), z: m.z } : { x: p.x + Math.sin(a.dir) * 10, y: p.y, z: p.z + Math.cos(a.dir) * 10 }, d = Math.max(0.8, Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z)), t = d / 26;
    this.raggi(p.x, p.y, p.z, 0.7 * r, 0.25, T.oroChiaro, 9); this.cometa(p, q, t, 0.34 * r, 3, T.oroChiaro); for (let i = 0; i < 5; i++) { const u = i / 5, x = p.x + (q.x - p.x) * u, y = p.y + (q.y - p.y) * u, z = p.z + (q.z - p.z) * u; this.fulmine({ x, y, z }, { x: x + caso(-0.6, 0.6), y: y + caso(-0.6, 0.6), z: z + caso(-0.6, 0.6) }, i % 2 ? T.saetta : DEL_GRADO, 0.18, 0.18, u * t); }
    this.k.tra(t, () => { this.raggi(q.x, q.y, q.z, 1.35 * r, 0.36, T.oroChiaro, 12); for (let i = this.quanti(8 + g * 2); i > 0; i--) { const b = caso(0, 6.28), v = caso(3, 6); this.filo(q.x, q.y, q.z, Math.sin(b) * v, caso(-2, 3.5), Math.cos(b) * v, 0.22, i % 3 ? T.oroChiaro : T.saetta, 0.04 * r, 0.6); } this.k.lampo(q.x, q.y + 0.4, q.z, T.oroChiaro, 2.4, 0.15); });
  }
  /** la perla scoppia sul petto e dal petto cade una colonna d'acqua di luce; a terra si apre un fiore. Resta qualche secondo: la cura è di un attimo */
  private fonte(a: Autore) {
    this.benedici(a, T.acqua, T.acquaScura, 0.3, () => { const g = this.k.grado(), { x, y, z } = a.pos; this.resta(a, 'fonte_vita', 3.2); this.colonna(x, y, z, 1.25, 4.6, 0.8, T.acqua); const n = this.quanti(16 + g * 3); for (let j = 0; j < n; j++) { const b = (j / n) * 6.283, s = Math.sin(b), c = Math.cos(b), v = caso(1.4, 2.1); this.k.particelle.nasce({ x: x + s * 0.4, y: y + 0.2, z: z + c * 0.4, vx: s * v, vy: caso(6, 7.5), vz: c * v, durata: caso(0.95, 1.15), colore: this.tinge(j % 5 === 0 ? DEL_GRADO : j % 3 ? T.acqua : T.oroChiaro), tipo: BRACE, grandezza: caso(0.12, 0.2), peso: 13 }); } });
  }
  /** la perla di seta scoppia sul petto e apre due ali grandi due corpi; poi si raccolgono e restano piccole sulla schiena */
  private ali(a: Autore) {
    this.benedici(a, T.seta, T.saettaScura, TEMPI_SCIAMANA.potenziamento, () => { const r = 0.85 + this.cresce * 0.15, s = Math.sin(a.dir), c = Math.cos(a.dir), x = a.pos.x - s * 0.2, z = a.pos.z - c * 0.2, y = a.pos.y + 1.42; this.resta(a, 'ali_seta', 2.5); for (const lato of [2, -2]) for (const [col, k, rit] of [[T.seta, 2.1, 0], [T.saetta, 1.6, 0.04], [DEL_GRADO, 1.05, 0.08]] as const) this.k.particelle.nasce({ x, y, z, vx: 0, vy: 1, vz: 0, durata: 1 - rit, colore: this.tinge(col), tipo: ALA, grandezza: k * r, giro: lato, freno: a.dir + Math.PI, ritardo: rit });
      for (let i = this.quanti(10); i > 0; i--) { const b = caso(0, 6.28); this.k.particelle.nasce({ x: a.pos.x + Math.sin(b), y: a.pos.y + caso(1, 2), z: a.pos.z + Math.cos(b), vx: Math.sin(b), vy: 0.4, vz: Math.cos(b), durata: caso(0.7, 1.2), colore: this.tinge(i % 3 ? T.seta : DEL_GRADO), tipo: FOGLIA, grandezza: caso(0.07, 0.12), peso: 1.6, freno: 1.5 }); } });
  }

  // ---------------------------------------------------------------- le aure che restano, ognuna di una forma sua
  override readonly aure = ['scudo_giada', 'ardore_fenice', 'fonte_vita', 'ali_seta'] as const;
  override aura(id: string, acceso: boolean) {
    const t = this.ora;
    if (id === 'scudo_giada') { if (this.tocca(id, acceso, 1.55)) for (let i = 0; i < 5; i++) { const an = (i / 5) * 6.283 + t * 1.5; for (const [c, k] of [[T.giada, 0.36], [DEL_GRADO, 0.15]] as const) this.lega({ x: 0, y: 1.05, z: 0, vx: 0, vy: 0, vz: 0, durata: 1.9, colore: c, tipo: PIASTRA, grandezza: k, freno: 1.05, peso: 0.14, giro: an }); } }
    else if (id === 'ardore_fenice') { if (this.tocca(id, acceso, 0.085)) for (let i = 0; i < 3; i++) { const b = i * 2.09 + t * 2.7 + caso(-0.35, 0.35), dx = Math.sin(b) * 0.78, dz = Math.cos(b) * 0.78; this.lega({ x: dx, y: -0.06, z: dz, vx: 0, vy: 0.05, vz: 0, durata: caso(0.6, 0.9), colore: i === 1 && Math.random() < 0.35 ? DEL_GRADO : i ? T.arancio : T.rosso, tipo: FIAMMA, grandezza: this.davanti(dx, dz) ? 0.15 : caso(0.24, 0.36) }); } }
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
