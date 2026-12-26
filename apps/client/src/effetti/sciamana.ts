// Le undici abilità della Sciamana (docs/03). Un'idea e una sagoma propria per ognuna; i tempi sono quelli della simulazione (TEMPI in combattimento/mosse.ts).
//   Via della Fenice, arancio, rosso e oro: Alito soffio che si apre a ventaglio · Furia corona di fuoco che spinge · Fenice un uccello intero che attraversa il campo · Scudo tavolette di giada che girano · Ardore vortice che sale sull'arma
//   Via del Fulmine, bianco, azzurro e oro chiaro: Saetta catena spezzata · Tempesta nube bassa e cinque fulmini · Lancia asta dorata con anelli · Fonte zampillo di luce · Ali di Seta due ali velate
// L'Eclissario della Luce ha sfere e cristalli freddi: qui la luce è spezzata e l'accento è l'oro chiaro.
import * as THREE from 'three';
import type { Autore } from './abilita.ts';
import { Arte, caso, DEL_GRADO } from './arte.ts';
import { ALA, ANELLO, BRACE, CRISTALLO, CURVA, DISCO, FIAMMA, FOGLIA, FULMINE, PIASTRA, POLVERE } from './particelle.ts';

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
      case 'alito_fuoco': this.k.tra(t.alito_fuoco - 0.08, () => this.alito(a)); return true;
      case 'furia_brace': this.k.tinta(a, T.arancio, T.rosso, 1, 0.3); this.sale(a, T.arancio, 0.26); this.k.tra(t.furia_brace, () => this.furia(a)); return true;
      case 'fenice_nascente': this.k.tinta(a, T.oro, T.rosso, 1, 0.4); this.sale(a, T.oro, 0.4); this.k.tra(t.fenice_nascente - 0.1, () => this.fenice(a)); return true;
      case 'scudo_giada': this.giada(a); return true;
      case 'ardore_fenice': this.ardore(a); return true;
      case 'saetta_errante': this.k.tra(t.saetta_errante, () => this.saetta(a)); return true;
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
  /** un soffio che dura: lingue che corrono in avanti e si allargano fino a sette metri */
  private alito(a: Autore) {
    const g = this.k.grado(), r = this.cresce, dura = 0.8, passi = 16; if (a.mio) this.k.scuoti(0.15);
    for (let i = 0; i < passi; i++) this.k.tra((i / passi) * dura, () => { const m = this.mano(a), n = this.quanti(4); for (let j = 0; j < n; j++) { const b = a.dir + caso(-0.5, 0.5) * (0.5 + 0.5 * Math.random()), v = caso(13, 19), s = Math.sin(b), c = Math.cos(b); this.lingua(m.x + s * 0.1, m.y + caso(-0.12, 0.12), m.z + c * 0.1, s * v, caso(-2.4, 0.6), c * v, j % 4 === 0 ? T.oro : j % 2 ? T.arancio : T.rosso, caso(0.24, 0.44) * r, caso(0.42, 0.62), 0, 2.6, true); }
      for (let j = this.quanti(3); j > 0; j--) { const b = a.dir + caso(-0.42, 0.42), v = caso(16, 24), s = Math.sin(b), c = Math.cos(b); this.filo(m.x, m.y, m.z, s * v, caso(-1.5, 1), c * v, caso(0.22, 0.32), j === 1 ? DEL_GRADO : T.oro, caso(0.025, 0.045) * r, caso(0.8, 1.6)); } this.luce(m.x, m.y, m.z, T.oro, 0.32, 0.1);
      if (i % 3 === 0) { const d = 2 + (i / passi) * 4.5, x = a.pos.x + Math.sin(a.dir) * d, z = a.pos.z + Math.cos(a.dir) * d, y = this.k.altezza(x, z); this.fumo(x, y, z, 4, d * 0.3, 0.8, T.fumo, 0.8, 1.4, 0.15); this.k.lampo(x, y + 1.2, z, T.arancio, 3, 0.25); } });
    // la terra resta accesa in un ventaglio basso
    this.k.tra(dura * 0.6, () => { for (let i = this.quanti(16 + g * 3); i > 0; i--) { const b = a.dir + caso(-0.5, 0.5), d = caso(1.6, 6.8), x = a.pos.x + Math.sin(b) * d, z = a.pos.z + Math.cos(b) * d; this.lingua(x, this.k.altezza(x, z) - 0.05, z, 0, 0, 0, i % 4 ? T.arancio : T.oro, caso(0.09, 0.16) * r, caso(0.6, 1), caso(0, 0.3)); } });
  }
  /** le braci scoppiano in una corona che corre in fuori fino a cinque metri */
  private furia(a: Autore) {
    const g = this.k.grado(), r = this.cresce, { x, y, z } = a.pos, n = this.quanti(26 + g * 5); this.anello(x, y + 0.1, z, 0.8, 5, 0.5, T.arancio, T.rosso, 6); this.anello(x, y + 0.15, z, 0.5, 4.2, 0.6, T.oro, T.rosso, -5, 0.05);
    for (let i = 0; i < n; i++) { const b = (i / n) * 6.283 + caso(-0.08, 0.08), s = Math.sin(b), c = Math.cos(b), v = caso(11, 13.5); this.lingua(x + s * 0.7, y - 0.05, z + c * 0.7, s * v, 0, c * v, i % 3 === 0 ? T.oro : i % 3 === 1 ? T.arancio : T.rosso, caso(0.24, 0.36) * r, caso(0.5, 0.7), 0, 2.6); if (i % 2) { const su = caso(3, 7), w = caso(4, 8); this.k.particelle.nasce({ x: x + s * 0.5, y: y + 0.4, z: z + c * 0.5, vx: s * w, vy: su, vz: c * w, durata: caso(0.6, 1), colore: this.tinge(i % 4 === 1 ? DEL_GRADO : T.arancio), tipo: BRACE, grandezza: caso(0.05, 0.1), peso: 11 }); } }
    for (let i = this.quanti(10 + g * 2); i > 0; i--) { const b = caso(0, 6.28), s = Math.sin(b), c = Math.cos(b), v = caso(6, 10); this.k.particelle.nasce({ x: x + s * 0.6, y: y + 0.5, z: z + c * 0.6, vx: s * v, vy: caso(2, 5), vz: c * v, durata: caso(0.35, 0.5), colore: T.rosso, tipo: CRISTALLO, grandezza: 0.05 * r, giro: 0.32 * r }); }
    this.fumo(x, y, z, 18, 1.6, 0.6, T.fumo, 4, 1.5, 0.08); this.k.nuvola(x, z, 8, 3.4, 0.5); a.energia?.scatta(T.arancio, T.rosso, 0.4, 0.8); this.k.lampo(x, y + 1.6, z, T.arancio, 5, 0.25); if (a.mio) this.k.scuoti(0.5);
  }
  /** una fenice vera: ali che battono, corpo, testa e tre penne di coda. Attraversa sedici metri e lascia il fuoco a terra */
  private fenice(a: Autore) {
    const g = this.k.grado(), r = this.cresce, s = Math.sin(a.dir), c = Math.cos(a.dir), corsa = 16, t = 0.85, v = corsa / t, x = a.pos.x + s * 0.6, z = a.pos.z + c * 0.6, fine = this.k.altezza(x + s * corsa, z + c * corsa), qui = this.k.altezza(x, z), y = Math.max(qui, (qui + fine) / 2 - 1) + 1.45, vy = (Math.max(fine, qui - 3) - qui) / t; const L = 2.7 * r;
    for (const lato of [1, -1]) { for (const [col, k] of [[T.rosso, 1], [T.arancio, 0.84], [T.oro, 0.55], [DEL_GRADO, 0.27]] as const) this.k.particelle.nasce({ x, y, z, vx: s * v, vy, vz: c * v, durata: t * 1.12, colore: this.tinge(col), tipo: ALA, grandezza: L * k, giro: lato }); }
    const corpo = (lat: number, su: number, avanti: number, col: THREE.Color, grande: number, lunga: number) => this.filo(x + c * lat + s * avanti, y + su, z - s * lat + c * avanti, s * v, vy, c * v, t * 1.05, col, grande * r, lunga * r);
    corpo(0, 0, 0.9 * r, T.arancio, 0.38, 2.7); corpo(0, 0.03, 0.95 * r, T.oro, 0.22, 1.9); corpo(0, 0.05, 1.25 * r, DEL_GRADO, 0.10, 0.75); for (const l of [-0.22, 0, 0.22]) corpo(l, -0.05, -0.7 * r, l ? T.rosso : T.oro, 0.17, 3.4); this.k.particelle.nasce({ x: x + s * 1.05 * r, y: y + 0.1, z: z + c * 1.05 * r, vx: s * v, vy, vz: c * v, durata: t * 1.4, colore: T.oro, tipo: BRACE, grandezza: 0.42 * r });
    const n = this.quanti(30 + g * 4); for (let i = 0; i < n; i++) { const u = i / n, d = u * corsa, l = caso(-1.2, 1.2), px = x + s * d + c * l, pz = z + c * d - s * l, q = this.k.altezza(px, pz); this.lingua(px, q - 0.05, pz, 0, 0, 0, i % 3 === 0 ? T.oro : i % 3 === 1 ? T.arancio : T.rosso, caso(0.20, 0.36) * r, caso(0.55, 0.9), u * t + 0.03); this.k.particelle.nasce({ x: px, y: y + caso(-0.4, 0.6), z: pz, vx: s * 2 + caso(-1, 1), vy: caso(-0.4, 0.8), vz: c * 2 + caso(-1, 1), durata: caso(0.6, 1.1), colore: this.tinge(i % 3 ? T.arancio : DEL_GRADO), tipo: BRACE, grandezza: caso(0.04, 0.09), ritardo: u * t }); if (i % 4 === 0) { this.k.particelle.nasce({ x: px, y, z: pz, vx: 0, vy: -0.6, vz: 0, durata: 1.1, colore: T.oro, tipo: FOGLIA, grandezza: 0.12, ritardo: u * t }); this.k.tra(u * t, () => this.k.lampo(px, q + 1.5, pz, T.arancio, 3.5, 0.2)); } }
    if (a.mio) this.k.scuoti(0.35);
  }
  /** tavolette di giada che escono e girano attorno al corpo su due altezze */
  private giada(a: Autore) {
    const g = this.k.grado(), r = 0.85 + this.cresce * 0.15, { x, y, z } = a.pos; this.anello(x, y + 0.08, z, 0.5, 1.7, 0.6, T.giada, T.giadaScura, 5);
    for (const [n, alto, raggio, k] of [[6, 1.4, 1.05, 0.32], [5 + (g >= 3 ? 2 : 0), 0.72, 1.25, 0.25]] as const) for (let i = 0; i < n; i++) { const an = (i / n) * 6.283; this.k.particelle.nasce({ x, y: y + alto, z, vx: 0, vy: 0, vz: 0, durata: 1.35, colore: T.giada, tipo: PIASTRA, grandezza: k * r, freno: raggio, peso: 0.05, giro: an, ritardo: i * 0.02 }); this.k.particelle.nasce({ x, y: y + alto, z, vx: 0, vy: 0, vz: 0, durata: 1.3, colore: this.tinge(DEL_GRADO), tipo: PIASTRA, grandezza: k * 0.42 * r, freno: raggio + 0.02, peso: 0.05, giro: an, ritardo: i * 0.02 }); }
    this.k.tra(TEMPI_SCIAMANA.potenziamento, () => { this.addossoVia(a, (e) => e.scatta(T.giada, T.giadaScura, 0.35, 0.6)); this.brilla(x, y + 1.1, z, 10 + g * 3, T.giada, 0.8); this.k.lampo(x, y + 1.4, z, T.giada, 2.2, 0.35); });
  }
  /** il fuoco gira attorno al corpo salendo e si raccoglie sull'arma; penne d'oro che scendono */
  private ardore(a: Autore) {
    const g = this.k.grado(), r = this.addosso, giri = 1.6, n = this.quanti(30 + g * 4); this.anello(a.pos.x, a.pos.y + 0.08, a.pos.z, 1.8, 0.7, 0.5, T.arancio, T.rosso, 7);
    for (let i = 0; i < n; i++) this.k.tra((i / n) * 0.42, () => { const u = i / n; for (const lato of [0, Math.PI]) { const b = u * giri * 6.283 + lato, R = 0.95 - 0.35 * u, dx = Math.sin(b) * R, dz = Math.cos(b) * R, x = a.pos.x + dx, y = a.pos.y + 0.1 + u * 1.9, z = a.pos.z + dz; if (this.davanti(dx, dz) && u > 0.45) continue; this.filo(x, y, z, Math.cos(b) * 5, 3.4, -Math.sin(b) * 5, 0.26, i % 3 === 0 ? DEL_GRADO : i % 3 === 1 ? T.arancio : T.oro, 0.07 * r, 1.0, false); if (i % 3 === 0) this.lingua(x, y - 0.1, z, 0, 0.6, 0, lato ? T.arancio : T.oro, 0.12 * r, 0.4); } });
    this.k.tra(0.42, () => { const m = this.mano(a); for (let i = this.quanti(8); i > 0; i--) this.lingua(m.x + caso(-0.12, 0.12), m.y + caso(-0.1, 0.5), m.z + caso(-0.12, 0.12), 0, 0.7, 0, i % 2 ? T.arancio : T.oro, caso(0.09, 0.15) * r, caso(0.35, 0.6), caso(0, 0.15)); this.luce(m.x, m.y + 0.3, m.z, T.arancio, 0.8 * r, 0.3); this.addossoVia(a, (e) => e.scatta(T.arancio, T.rosso, 0.4, 0.6)); this.k.lampo(a.pos.x, a.pos.y + 1.7, a.pos.z, T.arancio, 3, 0.35); for (let i = this.quanti(9 + g * 2); i > 0; i--) { const b = caso(0, 6.28); this.k.particelle.nasce({ x: a.pos.x + Math.sin(b) * 0.7, y: a.pos.y + caso(1.8, 2.5), z: a.pos.z + Math.cos(b) * 0.7, vx: Math.sin(b) * 0.5, vy: -0.7, vz: Math.cos(b) * 0.5, durata: caso(0.8, 1.3), colore: T.oro, tipo: FOGLIA, grandezza: 0.11 }); } });
  }

  // ---------------------------------------------------------------- Via del Fulmine
  /** un fulmine spezzato che salta fino a cinque nemici */
  private saetta(a: Autore) {
    const g = this.k.grado(), r = this.cresce, p = this.mano(a), l = (a.tutti?.(13, 0.6) ?? []).slice(0, 5), tappe = l.length ? l.map((m) => ({ x: m.x, y: m.y + Math.min(1.2, m.alto * 0.6), z: m.z })) : [{ x: p.x + Math.sin(a.dir) * 9, y: p.y, z: p.z + Math.cos(a.dir) * 9 }]; this.luce(p.x, p.y, p.z, T.saetta, 0.5 * r, 0.16);
    let da = p; tappe.forEach((q, i) => { const parte = da, f = 0.9 ** i; this.k.tra(i * 0.075, () => { this.fulmine(parte, q, T.saetta, 0.62 * f * r, 0.42); this.fulmine(parte, q, T.saetta, 0.45 * f * r, 0.3, 0.05); this.fulmine(parte, q, DEL_GRADO, 0.34 * f * r, 0.36); this.colpita(q.x, q.y, q.z, f * r, g); if (a.mio) this.k.scuoti(0.1); }); da = q; });
  }
  /** dove tocca un fulmine: scintille corte e storte, un lampo piccolo */
  private colpita(x: number, y: number, z: number, f: number, g: number) { this.luce(x, y, z, T.saetta, 0.75 * f, 0.14); for (let i = this.quanti(9 + g * 2); i > 0; i--) { const b = caso(0, 6.28), v = caso(4, 8) * f; this.filo(x, y, z, Math.sin(b) * v, caso(-2, 4), Math.cos(b) * v, caso(0.12, 0.24), i % 3 ? T.saetta : T.oroChiaro, 0.032 * f, 0.6); } this.k.lampo(x, y + 0.5, z, T.saetta, 3.2 * f, 0.12); }
  /** una nube bassa e scura sull'area; cinque fulmini in tre secondi */
  private tempesta(a: Autore) {
    const g = this.k.grado(), r = this.cresce, m = this.k.sul(a, 7, 14, 0.5), x = m.x, z = m.z, y = this.k.altezza(x, z), R = 4.5, alta = 3.9, dura = 0.3 + FULMINI.quanti * FULMINI.ogni;
    for (let k = 0; k < 4; k++) this.k.tra((k / 4) * dura * 0.9, () => { for (let i = this.quanti(15); i > 0; i--) { const b = caso(0, 6.28), d = R * 0.85 * Math.sqrt(Math.random()); this.k.particelle.nasce({ x: x + Math.sin(b) * d, y: y + alta + caso(-0.25, 0.5), z: z + Math.cos(b) * d, vx: Math.cos(b) * 0.7, vy: 0, vz: -Math.sin(b) * 0.7, durata: caso(1.2, 1.8), colore: T.nube, tipo: POLVERE, grandezza: caso(0.9, 1.5), ritardo: caso(0, 0.2) }); } this.anello(x, y + 0.1, z, R * 0.97, R, 0.9, T.saetta, T.saettaScura, k % 2 ? 2 : -2); });
    const l = a.tutti?.(14, 0.7) ?? []; for (let i = 0; i < FULMINI.quanti; i++) this.k.tra(0.2 + i * FULMINI.ogni, () => { const b = i * 2.4 + 0.7, d = R * (0.25 + 0.6 * ((i * 0.37) % 1)), su = l[i % Math.max(1, l.length)], vicino = su && Math.hypot(su.x - x, su.z - z) < R, qx = vicino ? su.x : x + Math.sin(b) * d, qz = vicino ? su.z : z + Math.cos(b) * d, qy = this.k.altezza(qx, qz), cima = { x: qx + caso(-0.9, 0.9), y: y + alta, z: qz + caso(-0.9, 0.9) }, piede = { x: qx, y: qy + 0.05, z: qz };
      this.fulmine(cima, piede, T.saetta, 1.15 * r, 0.5); this.fulmine(cima, piede, T.saetta, 0.8 * r, 0.3, 0.07); this.fulmine(cima, piede, DEL_GRADO, 0.6 * r, 0.42); this.colpita(qx, qy + 0.25, qz, 1.25 * r, g); this.anello(qx, qy + 0.1, qz, 0.3, 1.6, 0.35, T.saetta, T.saettaScura, 8); this.luce(cima.x, cima.y, cima.z, T.saetta, 1.6, 0.18); this.k.nuvola(qx, qz, 4, 0.9, 0.4); if (a.mio) this.k.scuoti(0.22); });
  }
  /** un'asta lunga di luce dorata che infila tre anelli; dove arriva apre una croce */
  private lancia(a: Autore) {
    const g = this.k.grado(), r = this.cresce, p = this.mano(a), m = a.mira?.(18, 0.45) ?? null, s = Math.sin(a.dir), c = Math.cos(a.dir), q = m ? { x: m.x, y: m.y + Math.min(1.25, m.alto * 0.62), z: m.z } : { x: p.x + s * 18, y: p.y, z: p.z + c * 18 }, dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z, d = Math.max(1, Math.hypot(dx, dy, dz)), t = d / 34, vx = dx / t, vy = dy / t, vz = dz / t; const asta = (col: THREE.Color, k: number, lunga: number, extra = 0) => this.k.particelle.nasce({ x: p.x, y: p.y, z: p.z, vx, vy, vz, durata: t + extra, colore: this.tinge(col), tipo: CRISTALLO, grandezza: k * r, giro: lunga * r });
    asta(T.oroChiaro, 0.13, 2.5, 0.02); asta(DEL_GRADO, 0.05, 1.9, 0.02); this.filo(p.x, p.y, p.z, vx, vy, vz, t, T.saetta, 0.14 * r, 4.5); this.filo(q.x, q.y, q.z, dx / d, dy / d, dz / d, 0.45, T.oroScuro, 0.07 * r, d, true, t);
    for (let i = 1; i <= 3; i++) { const u = (i / 4) * Math.min(1, 6 / d + 0.35); this.cerchio(p.x + dx * u, p.y + dy * u, p.z + dz * u, (0.75 - i * 0.12) * r, 0.36, i === 2 ? DEL_GRADO : T.oroChiaro, 1.45, u * t); }
    this.k.tra(t, () => { const D = this.k.destra; for (let i = 0; i < 4; i++) { const b = i * 1.571 + 0.0, lungo = i % 2 ? 0.95 : 1.5, X = Math.cos(b), Y = Math.sin(b); this.filo(q.x + D.x * X * lungo * r, q.y + Y * lungo * r, q.z + D.z * X * lungo * r, D.x * X, Y, D.z * X, 0.3, T.oroChiaro, 0.1 * r, lungo * r, true); } this.cerchio(q.x, q.y, q.z, 1.25 * r, 0.42, DEL_GRADO, 0.2); this.colpita(q.x, q.y, q.z, 1.1 * r, g); this.brilla(q.x, q.y, q.z, 8 + g * 3, T.oroChiaro, 0.7); this.k.lampo(q.x, q.y + 0.6, q.z, T.oroChiaro, 4, 0.18); if (a.mio) this.k.scuoti(0.28); });
  }
  /** la base: una goccia di sole piccola, che scoppietta */
  private scintilla(a: Autore) {
    const g = this.k.grado(), r = this.addosso, p = this.mano(a), m = a.mira?.(10, 0.5) ?? null, q = m ? { x: m.x, y: m.y + Math.min(1.2, m.alto * 0.6), z: m.z } : { x: p.x + Math.sin(a.dir) * 10, y: p.y, z: p.z + Math.cos(a.dir) * 10 }, dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z, d = Math.max(0.8, Math.hypot(dx, dy, dz)), t = d / 24;
    for (const [c, k, tipo] of [[T.oroChiaro, 0.42, BRACE], [T.oroChiaro, 0.13, DISCO]] as const) this.k.particelle.nasce({ x: p.x, y: p.y, z: p.z, vx: dx / t, vy: dy / t, vz: dz / t, durata: t * 1.3, colore: c, tipo, grandezza: k * r, giro: 0 }); this.filo(p.x, p.y, p.z, dx / t, dy / t, dz / t, t, T.oroChiaro, 0.07 * r, 1.4); const n = 5; for (let i = 0; i < n; i++) { const u = i / n, x = p.x + dx * u, y = p.y + dy * u, z = p.z + dz * u; this.fulmine({ x, y, z }, { x: x + caso(-0.4, 0.4), y: y + caso(-0.4, 0.4), z: z + caso(-0.4, 0.4) }, i % 2 ? T.saetta : DEL_GRADO, 0.12, 0.16, u * t); }
    this.k.tra(t, () => { for (let i = this.quanti(9 + g * 2); i > 0; i--) { const b = caso(0, 6.28), v = caso(3, 6); this.filo(q.x, q.y, q.z, Math.sin(b) * v, caso(-2, 3.5), Math.cos(b) * v, 0.2, i % 3 ? T.oroChiaro : T.saetta, 0.035 * r, 0.5); } this.luce(q.x, q.y, q.z, T.oroChiaro, 0.6 * r, 0.14); this.k.lampo(q.x, q.y + 0.4, q.z, T.oroChiaro, 2, 0.12); });
  }
  /** uno zampillo di luce sale attorno al corpo e ricade in gocce; due onde si allargano a terra */
  private fonte(a: Autore) {
    const g = this.k.grado(), r = this.addosso; for (let i = 0; i < 3; i++) this.k.tra(i * 0.16, () => { this.anello(a.pos.x, a.pos.y + 0.08, a.pos.z, 0.3, 1.9, 0.7, i === 1 ? T.oroChiaro : T.acqua, T.acquaScura, 3); const n = this.quanti(16 + g * 4); for (let j = 0; j < n; j++) { const b = (j / n) * 6.283 + i * 0.4, s = Math.sin(b), c = Math.cos(b), v = caso(1.2, 1.7); this.k.particelle.nasce({ x: a.pos.x + s * 0.35, y: a.pos.y + 0.2, z: a.pos.z + c * 0.35, vx: s * v, vy: caso(5, 6.2) + i * 0.4, vz: c * v, durata: caso(0.85, 1.05), colore: this.tinge(j % 5 === 0 ? DEL_GRADO : j % 3 ? T.acqua : T.oroChiaro), tipo: BRACE, grandezza: caso(0.09, 0.17) * r, peso: 11.5 }); if (j % 2 && !this.davanti(s, c)) this.filo(a.pos.x + s * 0.5, a.pos.y + 0.1, a.pos.z + c * 0.5, s * 0.3, 4.6, c * 0.3, 0.42, j % 4 === 1 ? T.acqua : T.oroChiaro, 0.075 * r, 1.5); } });
    this.k.tra(TEMPI_SCIAMANA.potenziamento, () => { this.addossoVia(a, (e) => e.scatta(T.acqua, T.acquaScura, 0.4, 0.8)); this.k.lampo(a.pos.x, a.pos.y + 1.5, a.pos.z, T.acqua, 2.4, 0.5); this.brilla(a.pos.x, a.pos.y + 1.1, a.pos.z, 10 + g * 4, T.oroChiaro, 0.7, 1.4); });
  }
  /** due ali velate si aprono sulla schiena, un soffio, e si sciolgono in fili */
  private ali(a: Autore) {
    const g = this.k.grado(), r = 0.85 + this.cresce * 0.15, s = Math.sin(a.dir), c = Math.cos(a.dir), x = a.pos.x - s * 0.2, z = a.pos.z - c * 0.2, y = a.pos.y + 1.42; for (const lato of [2, -2]) for (const [col, k, rit] of [[T.seta, 1.55, 0], [T.saetta, 1.2, 0.05], [DEL_GRADO, 0.8, 0.1]] as const) this.k.particelle.nasce({ x, y, z, vx: 0, vy: 1, vz: 0, durata: 1.3 - rit, colore: this.tinge(col), tipo: ALA, grandezza: k * r, giro: lato, freno: a.dir + Math.PI, ritardo: rit });
    this.anello(a.pos.x, a.pos.y + 0.08, a.pos.z, 0.5, 2, 0.6, T.seta, T.saettaScura, 5); for (let i = this.quanti(14 + g * 3); i > 0; i--) { const b = caso(0, 6.28), d = caso(0.8, 1.5); this.filo(a.pos.x + Math.sin(b) * d, a.pos.y + caso(0.1, 1.6), a.pos.z + Math.cos(b) * d, Math.cos(b) * 4, 1.4, -Math.sin(b) * 4, caso(0.35, 0.55), i % 3 ? T.seta : DEL_GRADO, 0.03, 1.1, false, caso(0.1, 0.5)); }
    this.k.tra(TEMPI_SCIAMANA.potenziamento, () => { this.addossoVia(a, (e) => e.scatta(T.seta, T.saetta, 0.3, 0.5)); this.k.lampo(a.pos.x, a.pos.y + 1.5, a.pos.z, T.seta, 1.8, 0.4); });
  }

  /** quello che resta addosso finché il potenziamento dura: un orlo sottile */
  tiene(ha: (id: string) => boolean, grado: (id: string) => number) {
    if (ha('ardore_fenice')) return { colore: T.arancio, colore2: T.rosso, forza: 0.22, gonfia: 0.012, grado: Math.min(3, grado('ardore_fenice')) };
    if (ha('scudo_giada')) return { colore: T.giada, colore2: T.giadaScura, forza: 0.24, gonfia: 0.012, grado: 0 };
    if (ha('ali_seta')) return { colore: T.seta, colore2: T.saetta, forza: 0.18, gonfia: 0.01, grado: 0 };
    return null;
  }
}
