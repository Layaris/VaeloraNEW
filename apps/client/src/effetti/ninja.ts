// Le undici abilità del Ninja (docs/37, docs/33, docs/03). Un'idea sola e una sagoma propria per ognuna. Tre strati sempre uguali:
//   sotto il fumo d'ombra, in mezzo la scia piena col colore della Via, sopra la lama di luce col colore del GRADO (bronzo, argento, oro, regno). Più grado: più grande e più strati.
//   Pugnale, verde acqua: Lame Gemelle tagli incrociati · Passo d'Ombra righe e fumo, il corpo sparisce · Pioggia di Lame ventaglio che gira · Velo cascata di fili che sale · Veleno falce di luna e gocce · Lama Volante una lama sola che mulina
//   Arco, blu notte: Freccia Perforante una lancia di luce e anelli · Raffica cinque strisce · Cielo di Frecce pioggia sull'area · Occhio del Falco due palpebre e la pupilla · Respiro del Vento giri d'aria
// Nessun programma nuovo: solo le forme e le particelle che ci sono già. I tempi sono in secondi, gli stessi della simulazione (TEMPI in combattimento/mosse.ts).
import * as THREE from 'three';
import type { Autore, Mira } from './abilita.ts';
import type { Forme, OpzForma } from './forme.ts';
import { ANELLO, BRACE, CURVA, FIAMMA, FILO, FOGLIA, LAMA, Particelle, POLVERE, SCINTILLA } from './particelle.ts';
import { Arte, caso, DEL_GRADO, ORLO } from './arte.ts';

const C = (r: number, g: number, b: number) => new THREE.Color(r, g, b);
/** il verde e il blu restano loro a ogni grado: dicono la Via. L'argento prende il colore del grado (grado.ts) */
export const TINTE_NINJA = { acqua: C(0.06, 1.05, 0.85), acquaScura: C(0.01, 0.3, 0.34), argento: DEL_GRADO, notte: C(0.1, 0.28, 1.35), notteScura: C(0.015, 0.04, 0.4), fumo: C(0.035, 0.075, 0.095), vapore: C(0.03, 0.42, 0.36), fumoNotte: C(0.03, 0.045, 0.1), /** il cuore chiaro delle luci e le nuvole che si illuminano da dentro */ acquaChiara: C(0.42, 1.12, 1.0), nube: C(0.1, 0.56, 0.52), notteChiara: C(0.4, 0.74, 1.4), nubeNotte: C(0.16, 0.4, 1.25), /** le lingue: profonde, o sembrano di latte */ linguaAcqua: C(0.0, 0.42, 0.38), linguaNotte: C(0.015, 0.07, 0.62) };
const T = TINTE_NINJA;
/** secondi dall'inizio della mossa: quando cade il primo colpo, e ogni quanto gli altri */
export const TEMPI_NINJA = { lame_gemelle: [0.25, 0.1], passo_ombra: [0.2, 0], pioggia_lame: [0.3, 0.1], lama_volante: [0.25, 0], freccia_perforante: [0.35, 0], raffica: [0.3, 0.05], cielo_frecce: [0.45, 0.5], potenziamento: [0.35, 0] } as const;
/** quando il corpo non si vede, nel Passo d'Ombra */ export const SPARISCE = 0.06, RIAPPARE = 0.28; /** quanto si può aspettare in più un server lento */ const ATTESA = 0.2;
const VELOCITA = 28; /** due giri interi in più: per una CURVA vuol dire che si apre piano e resta */ const LENTO = 4 * Math.PI;
export const DEL_NINJA = new Set(['lame_gemelle', 'passo_ombra', 'pioggia_lame', 'velo_notte', 'veleno_lunare', 'lama_volante', 'freccia_perforante', 'raffica', 'cielo_frecce', 'occhio_falco', 'respiro_vento']);

/** il colore del colpo che arriva, per le abilità del Ninja: verde acqua il pugnale, blu notte l'arco. null = non è sua */
export const delNinja = (id: string | undefined) => (!id || !DEL_NINJA.has(id) ? null : /freccia|raffica/.test(id) || id === 'cielo_frecce' ? T.notte : T.acqua);
const giu = new THREE.Vector3(), qui = new THREE.Vector3();

export class ArteNinja extends Arte {
  protected override denso = 0.42;
  private t = 0; private sotto: { a: Autore; da: number; a_: number }[] = []; private gocce = 0; private veleno: Autore | null = null; private punta?: THREE.Vector3; private base?: THREE.Vector3; private altra: { punta: THREE.Object3D; base: THREE.Object3D } | null = null; private svapora = 0; private vento: { a: Autore; x: number; z: number; resto: number } | null = null;
  /** una freccia: coda sottile e lunghissima della Via, una punta corta del grado, una perla di luce in cima */
  private freccia(x: number, y: number, z: number, vx: number, vy: number, vz: number, durata: number, lunga: number, ritardo = 0, grande = 1) { const r = 0.7 + this.cresce * 0.3; this.filo(x, y, z, vx, vy, vz, durata, T.notte, 0.1 * r * grande, lunga, false, ritardo); this.filo(x, y, z, vx, vy, vz, durata, T.argento, 0.048 * r * grande, Math.min(2.4, lunga * 0.32), false, ritardo); this.k.particelle.nasce({ x, y, z, vx, vy, vz, durata, colore: T.notte, tipo: BRACE, grandezza: 0.24 * r * grande, ritardo }); this.k.particelle.nasce({ x, y, z, vx, vy, vz, durata, colore: T.notteChiara, tipo: BRACE, grandezza: 0.1 * r * grande, ritardo }); }
  private luce(x: number, y: number, z: number, c: THREE.Color, grande: number, durata: number, tipo = BRACE, ritardo = 0) { this.k.particelle.nasce({ x, y, z, vx: 0, vy: 0, vz: 0, durata, colore: this.tinge(c), tipo, grandezza: grande, giro: 0, ritardo }); }
  /** lingue di luce che si alzano in cerchio da terra */
  private corona(x: number, z: number, raggio: number, alta: number, n: number, c: THREE.Color, durata: number, spinta = 0.4, sec = 0, vista = false) { for (let i = 0, q = this.quanti(n); i < q; i++) { const b = (i / q) * 6.283 + caso(-0.15, 0.15), dx = Math.sin(b) * raggio, dz = Math.cos(b) * raggio; if (vista && this.davanti(dx, dz)) continue; const px = x + dx, pz = z + dz; this.k.particelle.nasce({ x: px, y: this.k.altezza(px, pz) - 0.05, z: pz, vx: Math.sin(b) * spinta, vy: caso(0.2, 0.7), vz: Math.cos(b) * spinta, durata: durata * caso(0.8, 1.15), colore: i % 4 ? (c === T.notte ? T.linguaNotte : T.linguaAcqua) : c, tipo: FIAMMA, grandezza: alta * caso(0.7, 1.2), ritardo: (i % 4) * 0.012 + sec * (i / q) }); } }
  /** l'arrivo, che conta quanto la partenza (docs/37): un cuore chiaro, lingue alte quanto il bersaglio, una nuvola accesa, un anello che corre e un alone che resta a terra */
  private esplode(x: number, y: number, z: number, R: number, notte: boolean) {
    const c = notte ? T.notte : T.acqua, chiara = notte ? T.notteChiara : T.acquaChiara, scura = notte ? T.notteScura : T.acquaScura, nube = notte ? T.nubeNotte : T.nube, g = this.k.grado(), k = R * (0.85 + this.cresce * 0.15), terra = this.k.altezza(x, z);
    this.luce(x, y, z, c, k * 2.1, 0.42); this.luce(x, y, z, c, k * 1.2, 0.34); this.luce(x, y, z, chiara, k * 0.7, 0.26); this.luce(x, y, z, T.argento, k * 0.62, 0.34, ANELLO); this.k.forme.nasce('stella', { x, y, z, raggio: 0.5 * k, raggioFinale: 1.7 * k, durata: 0.2, colore: chiara, colore2: c });
    this.corona(x, z, k * 0.5, 0.36 * k, 8, c, 0.4, 1.8); this.fumo(x, terra, z, 20, k * 0.45, k * 1.5, nube, 2.4, 1.5 * k); this.fumo(x, terra, z, 7, k * 0.6, k, notte ? T.fumoNotte : T.fumo, 1.2, 1.5 * k, 0.06);
    const n = this.quanti(12 + g * 3); for (let i = 0; i < n; i++) { const b = (i / n) * 6.283 + caso(-0.2, 0.2), su = caso(-0.2, 1), v = caso(4.5, 8) * k; this.filo(x, y, z, Math.sin(b) * v, su * v, Math.cos(b) * v, caso(0.2, 0.36), i % 3 ? c : T.argento, 0.045 * k, 0.95 * k); }
    this.cerchio('orbita', { x, y: terra + 0.09, z, dir: caso(0, 6.28), raggio: 0.4 * k, raggioFinale: 1.75 * k, durata: 0.42, colore: T.argento, colore2: scura, giraAl: 5 }); this.cerchio('orbita', { x, y: terra + 0.07, z, dir: caso(0, 6.28), raggio: 1.0 * k, raggioFinale: 1.25 * k, durata: 0.85, colore: c, colore2: scura, giraAl: 2 }); // l'alone che resta
    this.brilla(x, y, z, 8 + g * 4, chiara, 0.7 * k, 1.3); this.k.lampo(x, y + 0.6, z, c, 5.5 * R, 0.24);
  }
  /** cerchi e soffi: al quarto grado restano del colore della Via. Il rosso vicino a terra vuol dire pericolo, e un effetto amico non lo usa mai */
  private cerchio(f: 'orbita' | 'soffio', o: OpzForma) { const F = this.k.forme, g = F.grado; if (this.k.grado() >= 4) { F.grado = 0; if (o.colore === T.argento) o.colore = o.colore2 === T.notteScura ? T.notte : T.acqua; } F.nasce(f, o); F.grado = g; }

  /** vero se era una mossa del Ninja */
  fai(id: string, a: Autore): boolean {
    switch (id) {
      case 'lame_gemelle': this.lameGemelle(a); return true;
      case 'passo_ombra': this.passoOmbra(a); return true;
      case 'pioggia_lame': this.pioggiaLame(a); return true;
      case 'lama_volante': this.lamaVolante(a); return true;
      case 'freccia_perforante': this.tende(a, 0.35); this.k.tra(0.35, () => this.perforante(a)); return true;
      case 'raffica': this.tende(a, 0.3); this.raffica(a); return true;
      case 'cielo_frecce': this.tende(a, 0.45); this.cieloFrecce(a); return true;
      case 'velo_notte': this.velo(a); return true;
      case 'veleno_lunare': this.velenoLunare(a); return true;
      case 'occhio_falco': this.occhio(a); return true;
      case 'respiro_vento': this.respiro(a); return true;
    }
    return false;
  }

  // ---------------------------------------------------------------- Via del Pugnale
  /** cinque tagli incrociati davanti a sé; l'ultimo è la croce grande */
  private lameGemelle(a: Autore) {
    const [t0, ogni] = TEMPI_NINJA.lame_gemelle, g = this.k.grado(); this.k.tinta(a, T.acqua, T.acquaScura, 1, 0.16); this.fumo(a.pos.x, a.pos.y, a.pos.z, 7, 0.5, 0.4, T.fumo, 1.6);
    for (let i = 0; i < 5; i++) this.k.tra(t0 + i * ogni - 0.05, () => {
      const m = this.k.sul(a, 1.9, 3.5, 0.74), ultimo = i === 4, lato = i % 2 ? 1 : -1, dx = m.x - a.pos.x, dz = m.z - a.pos.z, d = Math.max(1, Math.hypot(dx, dz)), q = Math.max(0.9, d - 0.35) / d, x = a.pos.x + dx * q, z = a.pos.z + dz * q, y = m.y + Math.min(1.25, m.alto * 0.62) + (ultimo ? 0.1 : caso(-0.22, 0.22));
      const sx = Math.cos(a.dir) * lato * (ultimo ? 0 : 0.26), sz = -Math.sin(a.dir) * lato * (ultimo ? 0 : 0.26), grande = (ultimo ? 1.75 : 1.12) * this.addosso;
      this.tagli(x + sx, y, z + sz, grande, lato * 0.7, ultimo ? 0.34 : 0.22, T.acqua); this.taglio(x + sx, y, z + sz, grande * 0.8, lato * 0.7 - 0.05, ultimo ? 0.26 : 0.16, T.acquaChiara, 0.02); if (ultimo) this.tagli(x + sx, y, z + sz, grande * 0.9, lato * 0.7 + 1.75, 0.28, T.acqua, 0.03); else if (g >= 2) this.taglio(x + sx, y, z + sz, grande * 0.9, lato * 0.7 + 1.75, 0.18, T.argento, 0.03);
      this.k.scintille(x, y, z, a.dir + lato * 0.9, 5 + g * 2, this.tinge(T.argento), 0.5, 6); this.fumo(x, y - 0.5, z, 3, 0.4, 0.8, T.fumo, 0.9);
      if (g >= 2 || ultimo) a.energia?.scatta(T.acqua, T.acquaScura, 0.28, 0.5); if (i === 3) { this.fumo(a.pos.x, a.pos.y, a.pos.z, 12, 1, 0.35, T.nube, 3, 1.5); this.cerchio('orbita', { x: a.pos.x, y: a.pos.y + 1, z: a.pos.z, dir: a.dir, inclina: 0.5, raggio: 0.9, raggioFinale: 2.3 * this.addosso, durata: 0.34, colore: T.acqua, colore2: T.acquaScura, giraAl: 9 }); } if (ultimo) { this.esplode(x, y, z, 0.95, false); if (a.mio) this.k.scuoti(0.3); }
    });
  }
  /** il corpo si spezza in righe orizzontali e sparisce, resta un'ombra di luce; ricompare dietro il bersaglio con uno sbuffo e un anello raso terra */
  private passoOmbra(a: Autore) {
    const x = a.pos.x, y = a.pos.y, z = a.pos.z, s = Math.sin(a.dir), c = Math.cos(a.dir), g = this.k.grado(), r = this.cresce; this.k.tinta(a, T.acqua, T.acquaScura, 0, 0.32); /* senza corpo, nemmeno la scia delle lame */
    const n = 11 + g * 2; for (let i = 0; i < n; i++) { const l = caso(-0.35, 0.35), h = 0.15 + (i / n) * 1.7, v = caso(-0.2, 0.9); this.filo(x + c * l + s * v, y + h, z - s * l + c * v, s, 0, c, caso(0.24, 0.42), i % 3 ? T.acqua : T.argento, caso(0.016, 0.034) * r, caso(1.7, 3.1) * r, true, caso(0, 0.06)); }
    a.energia?.scatta(T.acqua, T.acquaScura, 0.45, 0.8); this.fumo(x, y, z, 14, 0.4, 1.7, T.fumo, 0.9, 1.5); this.fumo(x, y, z, 16, 0.35, 1.6, T.nube, 1.7, 1.25); this.luce(x, y + 1, z, T.acqua, 1.15 * r, 0.22); this.luce(x, y + 1, z, T.acquaChiara, 0.42 * r, 0.14); this.sotto = this.sotto.filter((q) => q.a !== a); const inizio = this.t, q = { a, da: inizio + SPARISCE, a_: inizio + RIAPPARE + ATTESA }; if (a.corpo) this.sotto.push(q);
    // il posto nuovo lo dice il server, con il suo ritardo: si aspetta che il corpo abbia saltato e si sia fermato, al massimo ATTESA oltre il previsto
    let ax = x, az = z; const guarda = () => { const passo = Math.hypot(a.pos.x - ax, a.pos.z - az), via = Math.hypot(a.pos.x - x, a.pos.z - z); ax = a.pos.x; az = a.pos.z; if (this.t - inizio < RIAPPARE + ATTESA - 0.05 && (via < 1.2 || passo > 0.2)) return this.k.tra(0.005, guarda); q.a_ = Math.max(inizio + RIAPPARE, this.t + 0.05); arriva(); };
    const arriva = () => { // una scia sola unisce i due punti
      const px = a.pos.x, py = a.pos.y, pz = a.pos.z, dx = px - x, dz = pz - z, d = Math.hypot(dx, dz); if (d > 1.2) { const lungo = Math.min(d * 0.75, 5); this.fascio(px, py + 0.9, pz, dx / d, (py - y) / d, dz / d, 0.24, T.acqua, 0.06 * r, lungo, true); if (g >= 3) for (const h of [0.45, 1.35]) this.filo(px, py + h, pz, dx / d, (py - y) / d, dz / d, 0.2, ORLO, 0.022, lungo * 0.7, true); }
      this.fumo(px, py, pz, 10, 0.45, 1.3, T.fumo, 1.5, 1.35); this.fumo(px, py, pz, 16, 0.5, 0.9, T.nube, 2.6, 1.3); this.corona(px, pz, 0.75, 0.26 * r, 9, T.acqua, 0.36, 1.2, 0, true); for (let i = 0; i < (g >= 3 ? 3 : 2); i++) this.cerchio('orbita', { x: px, y: py + 0.12 + i * 0.14, z: pz, dir: a.dir + i * 2, raggio: 0.7, raggioFinale: (2 + i * 0.35) * r, durata: 0.4, colore: i % 2 ? T.argento : T.acqua, colore2: T.acquaScura, giraAl: 7, ritardo: i * 0.05, seme: i / 3 });
      const m = this.k.sul(a, 1.1, 2.6, 1), my = m.y + Math.min(1.2, m.alto * 0.6); this.tagli(m.x, my, m.z, 1.5 * this.addosso, -0.55, 0.32, T.acqua); this.taglio(m.x, my, m.z, 1.2 * this.addosso, -0.5, 0.24, T.acquaChiara, 0.02); if (g >= 2) this.tagli(m.x, my, m.z, 1.25 * this.addosso, 1.1, 0.28, T.acqua, 0.06, false); this.esplode(m.x, my, m.z, 0.85, false); this.brilla(px, py + 0.6, pz, 5 + g * 4, T.acqua, 0.8); if (a.mio) this.k.scuoti(0.25);
    }; this.k.tra(0.15, guarda);
  }
  /** otto ventagli di lame: ogni giro parte dove finiva l'altro, e cadono a terra sul bordo dell'area */
  private pioggiaLame(a: Autore) {
    const [t0, ogni] = TEMPI_NINJA.pioggia_lame, g = this.k.grado(), r = this.cresce, quante = this.quanti(5 + g), raggio = 4.5, volo = 0.3; this.k.tinta(a, T.acqua, T.acquaScura, 1, 0.2);
    for (let i = 0; i < 1 + (g >= 2 ? 1 : 0); i++) this.cerchio('orbita', { x: a.pos.x, y: a.pos.y + 0.1 + i * 0.7, z: a.pos.z, dir: i * 2, raggio: 1.2, raggioFinale: raggio, durata: 0.55, ritardo: t0 + i * 0.35, colore: i ? T.argento : T.acqua, colore2: T.acquaScura, giraAl: 4 });
    for (let i = 0; i < 8; i++) this.k.tra(t0 + i * ogni, () => {
      const p = a.pos; if (i % 3 === 0) { this.fumo(p.x, p.y, p.z, 5, 0.7, 0.8, T.fumo, 3.2, 1.2); this.fumo(p.x, p.y, p.z, 13, 0.9, 0.5, T.nube, 5, 1.5); this.cerchio('orbita', { x: p.x, y: p.y + 1.05, z: p.z, dir: a.dir + i, inclina: 1.2 * (i % 2 ? 1 : -1), raggio: 0.7, raggioFinale: 1.7 * r, durata: 0.42, colore: T.acqua, colore2: T.acquaScura, giraAl: 10 }); } for (let j = 0; j < quante; j++) { const b = a.dir + ((j + (i * 0.382) % 1) / quante) * 6.283, s = Math.sin(b), c = Math.cos(b), r0 = 0.6, v = (raggio - r0) / volo, x1 = p.x + s * raggio, z1 = p.z + c * raggio, y0 = p.y + 1.05 + (i % 3) * 0.18, y1 = this.k.altezza(x1, z1) + 0.05;
        this.filo(p.x + s * r0, y0, p.z + c * r0, s * v, (y1 - y0) / volo, c * v, volo * 1.15, T.acqua, 0.058 * r, 2.1 * r); this.k.particelle.nasce({ x: p.x + s * r0, y: y0, z: p.z + c * r0, vx: s * v, vy: (y1 - y0) / volo, vz: c * v, durata: volo, colore: this.tinge(T.argento), tipo: LAMA, grandezza: 0.076 * (0.8 + r * 0.2), giro: 0.9 });
        if (j % 2 === i % 2) this.k.particelle.nasce({ x: x1, y: y1, z: z1, vx: s * 0.8, vy: caso(1, 2), vz: c * 0.8, durata: caso(0.25, 0.45), colore: this.tinge(T.argento), tipo: SCINTILLA, grandezza: 0.032, peso: 9, ritardo: volo }); }
      if (i === 7) { this.k.nuvola(p.x, p.z, 9, 2.6, 0.4); this.fumo(p.x, p.y, p.z, 22, 1.4, 0.7, T.nube, 7, 1.8); this.k.lampo(p.x, p.y + 1, p.z, T.acqua, 5, 0.25); this.cerchio('soffio', { x: p.x, y: p.y, z: p.z, raggio: raggio, durata: 0.45, colore: T.argento, colore2: T.acquaScura }); if (a.mio) this.k.scuoti(0.22); }
    });
  }
  /** una lama sola, grande, che mulina e si lascia dietro una scia piena */
  private lamaVolante(a: Autore) {
    this.k.tinta(a, T.acqua, T.acquaScura, 0.9, 0.16); this.k.tra(TEMPI_NINJA.lama_volante[0], () => { const q = this.volo(a, 9, 0.6, 24), g = this.k.grado(), r = this.cresce; this.scia(q, 0.8, T.fumo); this.fascio(q.x, q.y, q.z, q.vx, q.vy, q.vz, q.t + 0.14, T.acqua, 0.14 * r, 4.5 * r); this.k.particelle.nasce({ x: q.x, y: q.y, z: q.z, vx: q.vx, vy: q.vy, vz: q.vz, durata: q.t, colore: this.tinge(T.argento), tipo: LAMA, grandezza: 0.13 * r, giro: 1.2 });
      for (let d = 0.4, i = 0; d < q.d; d += 1.1 - g * 0.08, i++) this.tagli(q.x + q.s * d, q.y + ((q.y1 - q.y) * d) / q.d, q.z + q.c * d, 0.8 * r, i * 2.2, 0.24, T.acqua, (d / q.d) * q.t, false);
      this.k.tra(q.t, () => { this.tagli(q.x1, q.y1, q.z1, 1.05 * this.addosso, caso(-0.8, 0.8), 0.24, T.acqua); this.esplode(q.x1, q.y1, q.z1, 0.8, false); if (a.mio) this.k.scuoti(0.2); }); });
  }

  // ---------------------------------------------------------------- Via dell'Arco
  /** mentre si tende: un arco di luce davanti alle mani, righe curve che girano strette sotto i piedi, aria che si raccoglie */
  private tende(a: Autore, sec: number) {
    const g = this.k.grado(), r = this.cresce; this.k.tinta(a, T.notte, T.notteScura, 0, 0.05); /* tira l'arco: le lame non lasciano scia */ for (let i = 0; i < 2 + (g >= 3 ? 1 : 0); i++) this.cerchio('orbita', { x: a.pos.x, y: a.pos.y + 0.07 + i * 0.05, z: a.pos.z, dir: i * 2.1, raggio: (2 - i * 0.2) * r, raggioFinale: 0.8 - i * 0.12, durata: sec + 0.22, colore: i % 2 ? T.argento : T.notte, colore2: T.notteScura, giraAl: 8 - i * 14, seme: i / 3 });
    const n = Math.round(sec / 0.035); for (let i = 1; i <= n; i++) this.k.tra((i / n) * sec, () => { const u = i / n; this.pugno(a); /* la perla sta sul pugno che tiene l'arco e cresce mentre si tende; una riga sottile corre lungo la freccia */
      this.k.particelle.nasce({ x: qui.x, y: qui.y, z: qui.z, vx: 0, vy: 0, vz: 0, durata: 0.13, colore: T.notte, tipo: BRACE, grandezza: (0.16 + 0.34 * u) * (0.7 + r * 0.3) }); this.k.particelle.nasce({ x: qui.x, y: qui.y, z: qui.z, vx: 0, vy: 0, vz: 0, durata: 0.11, colore: this.tinge(T.argento), tipo: BRACE, grandezza: (0.05 + 0.12 * u) * r });
      if (i % 2) { const b = caso(0, 6.28), d = caso(0.35, 0.7), h = caso(-0.4, 0.4), v = 1 / 0.16; this.filo(qui.x + Math.sin(b) * d, qui.y + h, qui.z + Math.cos(b) * d, -Math.sin(b) * d * v, -h * v, -Math.cos(b) * d * v, 0.16, T.notte, 0.014, 0.3); } });
    this.fumo(a.pos.x, a.pos.y, a.pos.z, 8, 0.7, 0.4, T.fumoNotte, 0.8); /* il disco sotto i piedi e gli anelli che salgono: da lontano si capisce che sta per partire qualcosa di grosso (docs/37) */
    const x = a.pos.x, y = a.pos.y, z = a.pos.z; this.luce(x, y + 0.12, z, T.notte, 1.25 * r, sec + 0.06); this.cerchio('soffio', { x, y: y + 0.03, z, raggio: 1.5 * r, durata: sec + 0.12, colore: T.notteChiara, colore2: T.notte }); for (let i = 0; i < 3; i++) this.cerchio('orbita', { x, y: y + 0.1, z, dir: i * 2.2, raggio: 1.15 * r, raggioFinale: 0.75, durata: sec * 0.8, ritardo: i * sec * 0.22, colore: i % 2 ? T.argento : T.notteChiara, colore2: T.notte, giraAl: 9, vola: giu.set(0, 3.4, 0).clone(), seme: i / 3 }); this.corona(x, z, 1.0 * r, 0.2 * r, 10, T.notte, sec + 0.05, -0.8, sec * 0.3, true);
  }
  /** il pugno che tiene l'arco (in `qui`): a metà fra i due puntali. Degli altri si sa solo dove guardano */
  private pugno(a: Autore) {
    if (a.mio && this.punta && this.base) { const l = this.punta.distanceTo(this.base); if (l > 0.9) { qui.copy(this.punta).add(this.base).multiplyScalar(0.5); return; } }
    const p = a.petto(); qui.set(p.x + Math.sin(a.dir) * 0.6, p.y + 0.16, p.z + Math.cos(a.dir) * 0.6);
  }
  /** da dove parte un tiro, dove arriva e in quanto: verso il petto di chi c'è davanti, altrimenti dritto */
  private volo(a: Autore, lungo: number, arco: number, velocita: number, scarto = 0) {
    const m = scarto ? null : a.mira?.(lungo, arco), p = a.petto(), dir = m ? Math.atan2(m.x - p.x, m.z - p.z) : a.dir + scarto, s = Math.sin(dir), c = Math.cos(dir), x = p.x + s * 0.7, y = p.y + 0.16, z = p.z + c * 0.7, d = m ? Math.max(0.6, Math.hypot(m.x - x, m.z - z) - 0.25) : lungo, x1 = x + s * d, z1 = z + c * d, y1 = m ? m.y + Math.min(1.35, m.alto * 0.62) : Math.max(y, this.k.altezza(x1, z1) + 0.9), t = d / velocita;
    return { x, y, z, x1, y1, z1, s, c, d, t, vx: (x1 - x) / t, vy: (y1 - y) / t, vz: (z1 - z) / t };
  }
  /** fumo d'ombra lungo la strada di un tiro, che nasce al suo passaggio */
  private scia(q: Pick<ReturnType<ArteNinja['volo']>, 'x' | 'y' | 'z' | 'y1' | 's' | 'c' | 'd' | 't'>, ogni: number, c: THREE.Color, grande = 1) { for (let d = 0.3; d < q.d; d += ogni) this.k.particelle.nasce({ x: q.x + q.s * d + caso(-0.1, 0.1), y: q.y + ((q.y1 - q.y) * d) / q.d + caso(-0.1, 0.1), z: q.z + q.c * d + caso(-0.1, 0.1), vx: q.s * 1.2, vy: caso(0, 0.4), vz: q.c * 1.2, durata: caso(0.45, 0.8), colore: c, tipo: POLVERE, grandezza: caso(0.26, 0.42) * grande, freno: 2.5, ritardo: (d / q.d) * q.t }); }
  /** sedici metri dritti: una lancia di luce con la coda lunghissima, e un anello ogni tre metri */
  private perforante(a: Autore) {
    const g = this.k.grado(), r = this.cresce, s = Math.sin(a.dir), c = Math.cos(a.dir), p = a.petto(), x = p.x + s * 0.7, y = p.y + 0.16, z = p.z + c * 0.7, x1 = x + s * 16, z1 = z + c * 16, dy = Math.max(-0.12, Math.min(0.12, (this.k.altezza(x1, z1) + 1.25 - y) / 16)), v = VELOCITA; // attraversa tutti: non si ferma sul primo
    this.scia({ x, y, z, y1: y + dy * 16, s, c, d: 16, t: 16 / v }, 0.7, T.fumoNotte, 1.3 * r);
    for (const [fin, lungo, dopo] of [[6, 5.6, 0.14], [12, 6.6, 0.28]]) this.fascio(x + s * fin, y + dy * fin, z + c * fin, s, dy, c, 0.34, T.notte, 0.055 * r, lungo * 0.8, true, dopo); /* il solco nell'aria, che si ritira */
    this.freccia(x, y, z, s * v, dy * v, c * v, 16 / v, 9 + g * 0.6, 0, 1.9); if (g >= 2) for (const l of [-0.16, 0.16]) this.filo(x + c * l, y, z - s * l, s * v, dy * v, c * v, 16 / v, T.notte, 0.016 * r, 4 + g * 0.5, false, 0.03);
    for (let i = 0; i < 4; i++) { const d = 1.6 + i * 3.6, k = (0.5 + i * 0.06) * r; this.cerchio('orbita', { x: x + s * d, y: y + dy * d, z: z + c * d, dir: a.dir, inclina: Math.PI / 2, raggio: k * 0.35, raggioFinale: k * 1.4, durata: 0.4, ritardo: d / v, colore: i % 2 ? T.argento : T.notte, colore2: T.notteScura, seme: i / 5 }); }
    const presi = (a.tutti?.(16, 0.22) ?? []).slice(0, 5); presi.forEach((m, i) => { const d = Math.max(0.5, (m.x - x) * s + (m.z - z) * c); this.k.tra(d / v, () => this.esplode(m.x, m.y + Math.min(1.3, m.alto * 0.6), m.z, i ? 0.8 : 1.15, true)); }); // attraversa, e ognuno ha il suo scoppio
    for (let i = 0; i < 18; i++) { const d = 0.8 + i * 0.85, b = i * 1.05, o = 0.3 * r; this.filo(x + s * d + c * Math.sin(b) * o, y + dy * d + Math.cos(b) * o, z + c * d - s * Math.sin(b) * o, s, dy, c, 0.36, i % 3 ? T.notte : T.notteChiara, 0.05 * r, 1.1, true, d / v); } // l'aria si avvita dietro la punta
    this.scoppio(x, y, z, 0.8, T.notte, T.nubeNotte); if (a.mio) this.k.scuoti(0.34); this.k.nuvola(a.pos.x - s * 0.3, a.pos.z - c * 0.3, 7, 2, 0.4); a.energia?.scatta(T.notte, T.notteScura, 0.35, 0.6);
  }
  /** cinque frecce, una dopo l'altra, aperte a ventaglio */
  private raffica(a: Autore) {
    const [t0, ogni] = TEMPI_NINJA.raffica; for (let i = 0; i < 5; i++) this.k.tra(t0 + i * ogni, () => { const n = [0, -1, 1, -2, 2][i], r = this.cresce, q = this.volo(a, 14, 0.4, VELOCITA, n * (Math.PI / 16)); this.scia(q, 1.3, T.fumoNotte); this.freccia(q.x, q.y, q.z, q.vx, q.vy, q.vz, q.t + 0.05, 7 * r, 0, 1.35); this.k.scintille(q.x, q.y, q.z, a.dir + n * 0.196, 3 + this.k.grado() * 2, this.tinge(T.argento), 0.3, 7);
      this.k.particelle.nasce({ x: q.x, y: q.y, z: q.z, vx: 0, vy: 0, vz: 0, durata: 0.12, colore: T.notte, tipo: BRACE, grandezza: 0.5 * r }); if (q.d < 13.5) this.k.tra(q.t, () => this.esplode(q.x1, q.y1, q.z1, 0.9, true)); else for (const m of (a.tutti?.(14, 0.6) ?? [])) { const l = Math.abs((m.x - q.x) * q.c - (m.z - q.z) * q.s), d = (m.x - q.x) * q.s + (m.z - q.z) * q.c; if (l < 0.6 && d > 0) this.k.tra(d / VELOCITA, () => this.esplode(m.x, m.y + Math.min(1.2, m.alto * 0.6), m.z, 0.65, true)); } if (a.mio) this.k.scuoti(0.07); });
  }
  /** cinque frecce salgono, e per tre secondi piove fitto dentro un cerchio di quattro metri */
  private cieloFrecce(a: Autore) {
    const [t0, ogni] = TEMPI_NINJA.cielo_frecce, g = this.k.grado(), r = this.cresce; this.k.tra(t0, () => {
      const m = this.k.sul(a, 8, 14, 0.5), cx = m.x, cz = m.z, cy = this.k.altezza(cx, cz), p = a.petto(), s = Math.sin(a.dir), c = Math.cos(a.dir); this.scoppio(p.x + s * 0.5, p.y + 0.5, p.z + c * 0.5, 0.4, T.notte, T.fumoNotte);
      for (let i = 0; i < 5; i++) { const l = (i - 2) * 1.3; this.freccia(p.x + s * 0.5, p.y + 0.4, p.z + c * 0.5, s * 4 + c * l, 24, c * 4 - s * l, 0.42, 6.5, i * 0.03); }
      for (let i = 0; i < 6; i++) this.k.tra(0.3 + i * ogni, () => { for (let k = 0; k < 2; k++) this.cerchio('orbita', { x: cx, y: cy + 0.1 + k * 0.03, z: cz, dir: i + k * 3.1, raggio: k ? 3.9 : 3.6, raggioFinale: k ? 3.4 : 4, durata: 0.66, colore: k ? T.argento : T.notte, colore2: T.notteScura, giraAl: (i + k) % 2 ? 1.4 : -1.4, seme: i / 6 + k * 0.5 }); this.fumo(cx, cy, cz, 5, 3, 0.4, T.fumoNotte, 0.8, 1.6); this.fumo(cx, cy, cz, 9, 3.2, 0.5, T.nubeNotte, 1, 1.5); this.k.lampo(cx, cy + 1.2, cz, T.notte, 3.5, 0.4);
        const n = this.quanti(26 + g * 5); for (let j = 0; j < n; j++) { const b = caso(0, 6.28), d = 3.7 * Math.sqrt(Math.random()), x = cx + Math.sin(b) * d, z = cz + Math.cos(b) * d, y = this.k.altezza(x, z), t = 0.28, ritardo = (j / n) * ogni, col = j % 4 ? T.notte : T.argento;
          this.filo(x - s * 1.6, y + 6.5, z - c * 1.6, (s * 1.6) / t, -6.5 / t, (c * 1.6) / t, t + 0.05, col, 0.066 * r, 4.4, false, ritardo); this.filo(x, y - 0.05, z, s * 1.6, -6.5, c * 1.6, 0.75, T.notte, 0.045 * r, 1.3, true, ritardo + t); /* resta piantata un attimo */
          const v = caso(2, 3.6), w = caso(0, 6.28); this.filo(x, y + 0.08, z, Math.sin(w) * v, caso(1, 2.4), Math.cos(w) * v, 0.24, T.notte, 0.02 * r, 0.5, false, ritardo + t); if (j % 3 === 0) this.k.particelle.nasce({ x, y: y + 0.12, z, vx: caso(-0.5, 0.5), vy: 0.5, vz: caso(-0.5, 0.5), durata: 0.6, colore: T.fumoNotte, tipo: POLVERE, grandezza: 0.42, freno: 2, ritardo: ritardo + t }); if (j % 3 === 0) { this.luce(x, y + 0.15, z, T.notte, 0.55 * r, 0.26, BRACE, ritardo + t); this.luce(x, y + 0.15, z, T.notteChiara, 0.2 * r, 0.18, BRACE, ritardo + t); } if (j % 5 === 0) for (let k = 0; k < 3; k++) this.k.particelle.nasce({ x: x + caso(-0.15, 0.15), y: y - 0.05, z: z + caso(-0.15, 0.15), vx: caso(-0.6, 0.6), vy: 0.4, vz: caso(-0.6, 0.6), durata: 0.4, colore: k ? T.linguaNotte : T.notte, tipo: FIAMMA, grandezza: caso(0.14, 0.24) * r, ritardo: ritardo + t }); }
        if (a.mio) this.k.scuoti(0.08); });
    });
  }

  // ---------------------------------------------------------------- potenziamenti: un gesto grande e breve, poi solo un orlo addosso
  /** una cascata di fili che sale dal suolo in cerchio e si chiude sopra la testa, col fumo d'ombra sotto */
  private velo(a: Autore) {
    const g = this.k.grado(), r = this.cresce, { x, y, z } = a.pos, n = this.quanti(30 + g * 9); for (let i = 0; i < n; i++) { const b = i * 2.399, d = caso(0.85, 1.25) * (0.75 + r * 0.25), dx = Math.sin(b) * d, dz = Math.cos(b) * d, v = caso(3.6, 5); if (this.davanti(dx, dz)) continue; /* davanti al corpo resta aperto: il Ninja si vede sempre */
      this.filo(x + dx, y + 0.02, z + dz, -dx * 0.75, v, -dz * 0.75, caso(0.5, 0.66), T.notte, caso(0.014, 0.027) * (0.7 + r * 0.3), caso(1.5, 2.5) * r, false, (i / n) * 0.34); }
    this.corona(x, z, 0.95 * (0.75 + r * 0.25), 0.5 * r, 16, T.notte, 0.6, -0.9, 0.12, true); this.k.tra(0.22, () => { this.luce(x, y + 0.95, z, T.notte, 2 * r, 0.5); this.luce(x, y + 1, z, T.notteChiara, 0.8 * r, 0.3); this.fumo(x, y, z, 16, 0.5, 1.7, T.nubeNotte, 0.8, 1.2); this.k.lampo(x, y + 1.2, z, T.notte, 4, 0.35); }); /* un uovo di luce che si chiude sul corpo */
    this.fumo(x, y, z, 14, 0.9, 0.5, T.fumoNotte, 1.2, 1.3); this.cerchio('orbita', { x, y: y + 0.08, z, dir: 0, raggio: 1.7 * r, raggioFinale: 0.9, durata: 0.5, colore: T.notte, colore2: T.notteScura, giraAl: 6 });
    this.k.tra(0.35, () => { this.addossoVia(a, (e) => { e.avvolgi(T.notteScura, T.notteScura, 1.1, 0.9, 0.006, 0.3); e.scatta(T.notte, T.notteScura, 0.3, 0.35); }); /* il corpo si spegne nel blu notte */ this.fumo(x, y, z, 7, 0.6, 0.7, T.fumoNotte, 0.7, 1.1); for (let i = this.quanti(6 + g * 4); i > 0; i--) { const b = caso(0, 6.28), d = caso(0.1, 0.4); this.k.particelle.nasce({ x: x + Math.sin(b) * d, y: y + caso(2.1, 2.5), z: z + Math.cos(b) * d, vx: Math.sin(b) * 0.3, vy: caso(-1.1, -0.3), vz: Math.cos(b) * 0.3, durata: caso(0.5, 1), colore: this.tinge(T.argento), tipo: BRACE, grandezza: caso(0.025, 0.05), freno: 1 }); } this.k.lampo(x, y + 1.2, z, T.notte, 1.5, 0.3); });
  }
  /** una falce di luna piccola accanto alla spalla; una goccia chiara corre lungo il filo delle due lame, poi un vapore sottile le avvolge */
  private velenoLunare(a: Autore) {
    const g = this.k.grado(), r = this.cresce, dx = this.k.destra.x, dz = this.k.destra.z, x = a.pos.x + dz * 0.35, y = a.pos.y + 1.6 + 0.18 * r, z = a.pos.z - dx * 0.35; /* dall'altra parte del corpo rispetto a chi guarda: non lo copre */ this.taglioLento(x, y, z, 0.62 * r, 3.75, 1.1, T.acqua); this.taglioLento(x, y, z, 0.55 * r, 3.75, 1.1, T.argento, 0.04);
    for (let i = this.quanti(6 + g * 2); i > 0; i--) { const l = caso(-0.45, 0.45) * r; this.filo(x + dx * l, y - 0.3 * r - caso(0, 0.12), z + dz * l, 0, caso(-2.6, -1.8), 0, caso(0.3, 0.42), i % 3 ? T.acqua : T.argento, caso(0.022, 0.038), 0.4, false, caso(0.15, 0.6)); }
    this.fumo(a.pos.x, a.pos.y, a.pos.z, 9, 0.7, 0.4, T.fumo, 0.9, 1.1);
    for (let i = 0; i < 9; i++) this.k.tra(0.2 + i * 0.03, () => { const b = a.dir + (i / 8 - 0.5) * 2.4, s = Math.sin(b), c = Math.cos(b); for (let j = this.quanti(3); j > 0; j--) this.k.particelle.nasce({ x: a.pos.x + s * 0.7, y: a.pos.y + caso(0.5, 1.2), z: a.pos.z + c * 0.7, vx: s * caso(1.5, 3.4), vy: caso(0, 0.5), vz: c * caso(1.5, 3.4), durata: caso(0.45, 0.8), colore: j % 3 ? T.vapore : T.nube, tipo: POLVERE, grandezza: caso(0.3, 0.55) * r, freno: 2.6 }); this.filo(a.pos.x + s * 0.9, a.pos.y + 1, a.pos.z + c * 0.9, Math.cos(b) * 3, 0, -Math.sin(b) * 3, 0.28, T.acqua, 0.04 * r, 1.1); }); // la mano spazza davanti e lascia una nuvola velenosa
    for (let i = 0; i < 15; i++) this.k.tra(0.22 + i * 0.035, () => { for (let l = 0; l < 2; l++) { this.sullaLama(a, l, i / 14); this.k.particelle.nasce({ x: qui.x, y: qui.y, z: qui.z, vx: 0, vy: 0, vz: 0, durata: 0.2, colore: this.tinge(T.argento), tipo: BRACE, grandezza: 0.13 }); this.k.particelle.nasce({ x: qui.x, y: qui.y, z: qui.z, vx: 0, vy: 0, vz: 0, durata: 0.6, colore: T.acqua, tipo: BRACE, grandezza: 0.1 }); if (i === 14) for (let n = 0; n < 4; n++) this.k.particelle.nasce({ x: qui.x, y: qui.y, z: qui.z, vx: caso(-0.3, 0.3), vy: caso(0, 0.5), vz: caso(-0.3, 0.3), durata: 0.5, colore: T.acqua, tipo: SCINTILLA, grandezza: 0.028, peso: 6 }); } });
    for (let i = 0; i < 16; i++) this.k.tra(0.5 + i * 0.05, () => this.vapore(a, 1.3)); this.k.tra(0.35, () => { a.energia?.scatta(T.acqua, T.acquaScura, 0.3, 0.4); this.k.lampo(a.pos.x, a.pos.y + 1, a.pos.z, T.acqua, 2, 0.35); });
  }
  private taglioLento(x: number, y: number, z: number, grande: number, giro: number, durata: number, c: THREE.Color, ritardo = 0) { this.taglio(x, y, z, grande, giro + LENTO, durata, c, ritardo); }
  /** un punto sulle lame del proprio eroe, 0 elsa 1 punta (in `qui`); degli altri si sa solo dove stanno le mani, più o meno */
  private sullaLama(a: Autore, lama: number, u: number) {
    if (a.mio && lama && this.altra) { this.altra.base.getWorldPosition(qui); this.altra.punta.getWorldPosition(giu); qui.lerp(giu, u); return; } if (a.mio && !lama && this.punta && this.base) { qui.copy(this.base).lerp(this.punta, u); return; }
    const s = Math.sin(a.dir), c = Math.cos(a.dir), l = lama ? -0.4 : 0.4; qui.set(a.pos.x + c * l + s * (0.25 + u * 0.35), a.pos.y + 1 + u * 0.1, a.pos.z - s * l + c * (0.25 + u * 0.35));
  }
  /** un filo di vapore che si stacca dalle lame */
  private vapore(a: Autore, forza = 1) { for (let l = 0; l < 2; l++) { this.sullaLama(a, l, Math.random()); this.k.particelle.nasce({ x: qui.x, y: qui.y, z: qui.z, vx: caso(-0.12, 0.12), vy: caso(0.25, 0.6), vz: caso(-0.12, 0.12), durata: caso(0.5, 0.9), colore: T.vapore, tipo: POLVERE, grandezza: caso(0.05, 0.1) * forza, freno: 1 }); } }
  /** due palpebre di luce che si aprono, una pupilla e lo sguardo dritto davanti */
  private occhio(a: Autore) {
    const g = this.k.grado(), r = this.cresce, s = Math.sin(a.dir), c = Math.cos(a.dir), x = a.pos.x, y = a.pos.y + 2.22, z = a.pos.z; for (const giro of [Math.PI, 0]) for (const [col, k] of [[T.notte, 1.18], [T.argento, 1]] as const) this.k.particelle.nasce({ x, y: y + (giro ? -0.05 : 0.05), z, vx: 0, vy: giro ? -0.03 : 0.03, vz: 0, durata: 1.1, colore: this.tinge(col), tipo: CURVA, grandezza: 0.42 * r * k, giro: giro + LENTO });
    for (const [col, k] of [[T.notte, 0.24], [T.argento, 0.14]] as const) this.k.particelle.nasce({ x, y, z, vx: 0, vy: 0, vz: 0, durata: 1, colore: this.tinge(col), tipo: BRACE, grandezza: k * r, ritardo: 0.12 }); this.fumo(x, a.pos.y, z, 8, 0.5, 1.4, T.fumoNotte, 0.7, 1);
    this.k.tra(0.35, () => { this.fascio(a.pos.x + s * 0.3, a.pos.y + 1.72, a.pos.z + c * 0.3, s * 20, 0, c * 20, 0.4, T.notte, 0.07 * r, 4); for (let i = 0; i < 6 + g * 2; i++) { const b = (i / (6 + g * 2)) * 6.283, dx = this.k.destra.x * Math.cos(b), dz = this.k.destra.z * Math.cos(b); this.filo(x + dx * 0.48 * r, y + Math.sin(b) * 0.3 * r, z + dz * 0.48 * r, dx * 1.3, Math.sin(b) * 1.3, dz * 1.3, 0.28, i % 2 ? T.argento : T.notte, 0.026 * r, 0.3); } this.brilla(x, y, z, 5 + g * 2, T.argento, 0.4, 0.4); a.energia?.avvolgi(T.notte, T.notteScura, 0.5, 0.7, 0.02, 0.03); this.k.lampo(x, y, z, T.notte, 3, 0.3); });
  }
  /** l'aria sale girando attorno al corpo in una spirale piena, e porta via foglie e polvere */
  private respiro(a: Autore) {
    const g = this.k.grado(), r = this.cresce; for (let i = 0; i < 5 + (g >= 3 ? 1 : 0); i++) this.cerchio('orbita', { x: a.pos.x, y: a.pos.y + 0.1, z: a.pos.z, dir: i * 1.6, raggio: 1, raggioFinale: (1.55 - i * 0.12) * r, durata: 0.95, ritardo: i * 0.08, inclina: 0.14 * (i % 2 ? 1 : -1), colore: i % 2 ? T.argento : T.notte, colore2: T.notteScura, giraAl: 7, vola: giu.set(0, 3.8, 0).clone(), seme: i / 6 });
    for (let i = this.quanti(16 + g * 4); i > 0; i--) { const b = (i % 8) * 0.8 + (i >> 3) * 2.1, d = caso(0.9, 1.25) * r; this.filo(a.pos.x + Math.sin(b) * d, a.pos.y + 0.15 + (i % 8) * 0.25, a.pos.z + Math.cos(b) * d, Math.cos(b) * 3.4, 1.6, -Math.sin(b) * 3.4, 0.4, i % 3 ? T.notte : T.acqua, 0.022 * r, 1.5, false, (i % 8) * 0.07); }
    for (let i = this.quanti(14 + g * 3); i > 0; i--) { const b = caso(0, 6.28), d = caso(0.6, 1.2); this.k.particelle.nasce({ x: a.pos.x + Math.sin(b) * d, y: a.pos.y + caso(0.1, 0.8), z: a.pos.z + Math.cos(b) * d, vx: Math.cos(b) * 2.4, vy: caso(1.2, 2.8), vz: -Math.sin(b) * 2.4, durata: caso(0.7, 1.3), colore: i % 3 ? (i % 2 ? T.acqua : T.notte) : T.notte, tipo: i % 3 ? BRACE : FOGLIA, grandezza: i % 3 ? caso(0.03, 0.05) : 0.045, freno: 1.2, ritardo: caso(0, 0.3) }); }
    this.k.nuvola(a.pos.x, a.pos.z, 9, 2.2, 0.45); this.cerchio('soffio', { x: a.pos.x, y: a.pos.y, z: a.pos.z, raggio: 2.8 * r, durata: 0.5, ritardo: 0.3, colore: T.argento, colore2: T.notteScura }); this.k.tra(0.35, () => this.addossoVia(a, (e) => { e.avvolgi(T.notte, T.notteScura, 0.6, 0.5, 0.012, 0.03); e.scatta(T.notte, T.notteScura, 0.35, 0.4); }));
    if (g) for (let i = this.quanti(4 + g * 3); i > 0; i--) { const b = caso(0, 6.28), d = caso(0.3, 0.8); this.k.particelle.nasce({ x: a.pos.x + Math.sin(b) * d, y: a.pos.y + caso(1.5, 2.1), z: a.pos.z + Math.cos(b) * d, vx: Math.cos(b) * 1.2, vy: caso(0.6, 1.4), vz: -Math.sin(b) * 1.2, durata: caso(0.6, 1), colore: this.tinge(T.argento), tipo: BRACE, grandezza: caso(0.025, 0.045), freno: 1.2, ritardo: caso(0.3, 0.55) }); } /* il grado sta solo in alto, sopra le spalle */
  }

  /** i potenziamenti accesi: un orlo sottile, mai una fiamma. null = niente da tenere */
  tiene(ha: (id: string) => boolean, grado: (id: string) => number, a: Autore) {
    if (ha('respiro_vento')) { if (this.vento?.a !== a) this.vento = { a, x: a.pos.x, z: a.pos.z, resto: 0 }; } else if (this.vento?.a === a) this.vento = null;
    this.veleno = ha('veleno_lunare') ? a : this.veleno === a ? null : this.veleno; const q = ha('velo_notte') ? 'velo_notte' : ha('veleno_lunare') ? 'veleno_lunare' : ha('occhio_falco') ? 'occhio_falco' : ha('respiro_vento') ? 'respiro_vento' : null; if (!q) return null;
    const verde = q === 'veleno_lunare'; return { colore: verde ? T.acqua : T.notte, colore2: verde ? T.acquaScura : T.notteScura, forza: q === 'velo_notte' ? 0.34 : 0.22, gonfia: 0.012, pieno: 0.01, fiamma: 0.35, grado: grado(q) };
  }
  /** il vento sotto i piedi: finché dura il potenziamento, chi corre lascia una luce a terra e tratti d'aria dietro di sé */
  private passoLeggero(v: NonNullable<ArteNinja['vento']>) {
    const p = v.a.pos, dx = p.x - v.x, dz = p.z - v.z, d = Math.hypot(dx, dz); v.x = p.x; v.z = p.z; if (d < 0.004 || d > 2) return; const sx = dx / d, sz = dz / d; for (v.resto += d; v.resto > 0.42; v.resto -= 0.42) {
      const l = caso(-0.32, 0.32), y = this.k.altezza(p.x, p.z); this.filo(p.x + sz * l - sx * 0.2, y + caso(0.06, 0.5), p.z - sx * l - sz * 0.2, sx, 0, sz, caso(0.35, 0.6), Math.random() < 0.3 ? T.notteChiara : T.notte, caso(0.02, 0.04), caso(0.9, 1.7), true); this.luce(p.x, y + 0.07, p.z, T.notte, 0.34, 0.3); }
  }
  /** punta, base e altra: le due lame del proprio eroe, da dove cade il veleno */
  aggiorna(t: number, dt: number, punta?: THREE.Vector3, base?: THREE.Vector3, altra: { punta: THREE.Object3D; base: THREE.Object3D } | null = null) {
    this.t = t; this.punta = punta; this.base = base; this.altra = altra; for (let i = this.sotto.length - 1; i >= 0; i--) { const q = this.sotto[i]; if (t >= q.a_ || t < q.da - 1) { q.a.corpo?.(true); this.sotto.splice(i, 1); } else if (t >= q.da) q.a.corpo?.(false); }
    if (this.vento) this.passoLeggero(this.vento);
    if (!this.veleno) return; for (this.gocce += dt * 6; this.gocce >= 1; this.gocce--) { this.sullaLama(this.veleno, +(Math.random() < 0.5), 1); this.k.particelle.nasce({ x: qui.x, y: qui.y, z: qui.z, vx: 0, vy: 0, vz: 0, durata: 0.5, colore: T.acqua, tipo: SCINTILLA, grandezza: caso(0.012, 0.02), peso: 5 }); }
    for (this.svapora += dt * 7; this.svapora >= 1; this.svapora--) this.vapore(this.veleno, 0.8);
  }
  /** nessuno deve restare invisibile, qualunque cosa succeda alla mossa */ mostraTutti() { for (const q of this.sotto) q.a.corpo?.(true); this.sotto.length = 0; }
}
