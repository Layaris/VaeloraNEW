// Le undici abilità del Ninja (docs/37, docs/33, docs/03). Un'idea sola e una sagoma propria per ognuna, sottile: il corpo si legge in ogni fotogramma.
//   Pugnale, verde acqua e argento: Lame Gemelle tagli incrociati · Passo d'Ombra righe e fumo, il corpo sparisce · Pioggia di Lame ventaglio che gira · Velo fili che salgono · Veleno falce di luna e gocce · Lama Volante una lama sola
//   Arco, blu notte e argento: Freccia Perforante punta con coda lunghissima e anelli · Raffica cinque righe · Cielo di Frecce pioggia sull'area · Occhio del Falco due palpebre e la pupilla · Respiro del Vento giri d'aria
// Nessun programma nuovo: solo le forme e le particelle che ci sono già. I tempi sono in secondi, gli stessi della simulazione (TEMPI in combattimento/mosse.ts).
import * as THREE from 'three';
import type { Autore, Mira } from './abilita.ts';
import type { Forme } from './forme.ts';
import { BRACE, CURVA, FILO, FOGLIA, LAMA, Particelle, POLVERE, SCINTILLA } from './particelle.ts';
import { REGNO, tingi } from './grado.ts';

const C = (r: number, g: number, b: number) => new THREE.Color(r, g, b);
/** il verde e il blu restano loro a ogni grado; l'argento prende la tinta del grado (grado.ts) */
export const TINTE_NINJA = { acqua: C(0.06, 1.05, 0.85), acquaScura: C(0.01, 0.3, 0.34), argento: C(0.85, 1, 1.1), notte: C(0.1, 0.28, 1.35), notteScura: C(0.015, 0.04, 0.4), fumo: C(0.035, 0.075, 0.095), fumoNotte: C(0.03, 0.045, 0.1) };
const T = TINTE_NINJA, caso = (a: number, b: number) => a + Math.random() * (b - a);
/** secondi dall'inizio della mossa: quando cade il primo colpo, e ogni quanto gli altri */
export const TEMPI_NINJA = { lame_gemelle: [0.25, 0.1], passo_ombra: [0.2, 0], pioggia_lame: [0.3, 0.1], lama_volante: [0.25, 0], freccia_perforante: [0.35, 0], raffica: [0.3, 0.05], cielo_frecce: [0.45, 0.5], potenziamento: [0.35, 0] } as const;
/** quando il corpo non si vede, nel Passo d'Ombra */ export const SPARISCE = 0.06, RIAPPARE = 0.28; /** quanto si può aspettare in più un server lento */ const ATTESA = 0.2;
const VELOCITA = 28; /** due giri interi in più: per una CURVA vuol dire che si apre piano e resta */ const LENTO = 4 * Math.PI;
export const DEL_NINJA = new Set(['lame_gemelle', 'passo_ombra', 'pioggia_lame', 'velo_notte', 'veleno_lunare', 'lama_volante', 'freccia_perforante', 'raffica', 'cielo_frecce', 'occhio_falco', 'respiro_vento']);

/** il colore del colpo che arriva, per le abilità del Ninja: verde acqua il pugnale, blu notte l'arco. null = non è sua */
export const delNinja = (id: string | undefined) => (!id || !DEL_NINJA.has(id) ? null : /freccia|raffica/.test(id) || id === 'cielo_frecce' ? T.notte : T.acqua);
/** quello che il motore degli effetti presta: le sue forme, le sue particelle, la sua coda col grado giusto */
export interface Attrezzi {
  forme: Forme; particelle: Particelle; grado(): number; tra(sec: number, fa: () => void): void; altezza(x: number, z: number): number; sul(a: Autore, d: number, raggio: number, arco: number): Mira;
  nuvola(x: number, z: number, quanti: number, forza: number, grande: number): void; scintille(x: number, y: number, z: number, dir: number, quanti: number, colore: THREE.Color, apertura: number, forza: number): void;
  tinta(a: Autore, c: THREE.Color, c2: THREE.Color, forza: number, durata: number): void; lampo(x: number, y: number, z: number, c: THREE.Color, forza: number, durata: number): void; scuoti(f: number): void;
}
const giu = new THREE.Vector3();

export class ArteNinja {
  private t = 0; private sotto: { a: Autore; da: number; a_: number }[] = []; private c1 = new THREE.Color(); private c2 = new THREE.Color(); private gocce = 0; private veleno: Autore | null = null;
  constructor(private k: Attrezzi) {}
  private tinge(c: THREE.Color, scura = T.acquaScura) { tingi(this.k.grado(), c, scura, this.c1, this.c2); return this.c1; }
  /** una riga di luce. lunga = metri di coda; ferma: resta dov'è e si spegne da dietro */
  private filo(x: number, y: number, z: number, vx: number, vy: number, vz: number, durata: number, c: THREE.Color, grande: number, lunga: number, ferma = false, ritardo = 0) { this.k.particelle.nasce({ x, y, z, vx, vy, vz, durata, colore: this.tinge(c), tipo: FILO, grandezza: grande, giro: ferma ? -lunga : lunga, ritardo }); }
  /** un taglio sottile e curvo, girato verso chi guarda. giro = inclinazione sullo schermo */
  private taglio(x: number, y: number, z: number, grande: number, giro: number, durata: number, c: THREE.Color, ritardo = 0) { this.k.particelle.nasce({ x, y, z, vx: 0, vy: 0, vz: 0, durata, colore: this.tinge(c), tipo: CURVA, grandezza: grande, giro, ritardo }); }
  private fumo(x: number, y: number, z: number, quanti: number, largo: number, alto: number, c: THREE.Color, spinta = 0.7, grande = 1) { for (let i = 0; i < quanti; i++) { const b = caso(0, 6.28), v = spinta * caso(0.3, 1); this.k.particelle.nasce({ x: x + Math.sin(b) * largo * Math.random(), y: y + caso(0.1, alto), z: z + Math.cos(b) * largo * Math.random(), vx: Math.sin(b) * v, vy: caso(0.1, 0.7), vz: Math.cos(b) * v, durata: caso(0.45, 0.95), colore: c, tipo: POLVERE, grandezza: caso(0.22, 0.5) * grande, freno: 2.6 }); } }
  /** faville d'argento attorno a un punto */
  private brilla(x: number, y: number, z: number, quanti: number, c: THREE.Color, largo = 0.5, su = 1) { for (let i = 0; i < quanti; i++) { const b = caso(0, 6.28), v = caso(0.2, 1); this.k.particelle.nasce({ x: x + Math.sin(b) * largo * v, y: y + caso(-0.3, 0.4), z: z + Math.cos(b) * largo * v, vx: Math.sin(b) * v, vy: caso(0.2, 1.2) * su, vz: Math.cos(b) * v, durata: caso(0.35, 0.85), colore: this.k.grado() >= 4 && i % 2 ? (i % 4 === 1 ? REGNO.uno.value : REGNO.due.value) : this.tinge(c), tipo: BRACE, grandezza: caso(0.018, 0.042), freno: 1.4 }); } }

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
  /** cinque tagli incrociati davanti a sé, due per volta; l'ultimo è la croce grande */
  private lameGemelle(a: Autore) {
    const [t0, ogni] = TEMPI_NINJA.lame_gemelle, g = this.k.grado(); this.k.tinta(a, T.acqua, T.acquaScura, 1, 0.16);
    for (let i = 0; i < 5; i++) this.k.tra(t0 + i * ogni - 0.05, () => {
      const m = this.k.sul(a, 1.9, 3.5, 0.74), ultimo = i === 4, lato = i % 2 ? 1 : -1, dx = m.x - a.pos.x, dz = m.z - a.pos.z, d = Math.max(1, Math.hypot(dx, dz)), q = Math.max(0.9, d - 0.35) / d, x = a.pos.x + dx * q, z = a.pos.z + dz * q, y = m.y + Math.min(1.25, m.alto * 0.62) + (ultimo ? 0 : caso(-0.22, 0.22));
      const sx = Math.cos(a.dir) * lato * (ultimo ? 0 : 0.22), sz = -Math.sin(a.dir) * lato * (ultimo ? 0 : 0.22), grande = ultimo ? 0.95 : 0.66 + g * 0.03;
      this.taglio(x + sx, y, z + sz, grande, lato * 0.7, ultimo ? 0.3 : 0.2, T.acqua); this.taglio(x + sx, y, z + sz, grande * 0.86, lato * 0.7 + 1.75, ultimo ? 0.32 : 0.2, T.argento, 0.03);
      if (g >= 2) this.taglio(x + sx, y, z + sz, grande * 1.16, lato * 0.7 + 0.09, 0.24, T.argento, 0.05); if (g >= 3 && ultimo) this.taglio(x, y, z, 1.25, 0.8, 0.34, T.argento, 0.06);
      this.k.scintille(x, y, z, a.dir + lato * 0.9, 4 + g + (ultimo ? 6 : 0), this.tinge(T.argento), 0.5, ultimo ? 7 : 5); if (ultimo) { this.brilla(x, y, z, 6 + g * 3, T.acqua, 0.5); this.k.lampo(x, y + 0.5, z, T.acqua, 3, 0.16); if (a.mio) this.k.scuoti(0.28); }
    });
  }
  /** il corpo si spezza in righe orizzontali e sparisce; ricompare dietro il bersaglio con uno sbuffo e un anello raso terra */
  private passoOmbra(a: Autore) {
    const x = a.pos.x, y = a.pos.y, z = a.pos.z, s = Math.sin(a.dir), c = Math.cos(a.dir), g = this.k.grado(); this.k.tinta(a, T.acqua, T.acquaScura, 0, 0.32); /* senza corpo, nemmeno la scia delle lame */
    for (let i = 0; i < 9 + g; i++) { const l = caso(-0.3, 0.3), h = 0.2 + (i / (9 + g)) * 1.6; this.filo(x + c * l + s * caso(-0.2, 0.7), y + h, z - s * l + c * caso(-0.2, 0.7), s, 0, c, caso(0.2, 0.38), i % 3 ? T.acqua : T.argento, caso(0.018, 0.034), caso(0.9, 2), true, caso(0, 0.06)); }
    this.fumo(x, y, z, 18, 0.32, 1.7, T.fumo, 0.8, 1.35); this.sotto = this.sotto.filter((q) => q.a !== a); const inizio = this.t, q = { a, da: inizio + SPARISCE, a_: inizio + RIAPPARE + ATTESA }; if (a.corpo) this.sotto.push(q);
    // il posto nuovo lo dice il server, con il suo ritardo: si aspetta che il corpo abbia saltato e si sia fermato, al massimo ATTESA oltre il previsto
    let ax = x, az = z; const guarda = () => { const passo = Math.hypot(a.pos.x - ax, a.pos.z - az), via = Math.hypot(a.pos.x - x, a.pos.z - z); ax = a.pos.x; az = a.pos.z; if (this.t - inizio < RIAPPARE + ATTESA - 0.05 && (via < 1.2 || passo > 0.2)) return this.k.tra(0.005, guarda); q.a_ = Math.max(inizio + RIAPPARE, this.t + 0.05); arriva(); };
    const arriva = () => { // una riga sola unisce i due punti, bassa
      const px = a.pos.x, py = a.pos.y, pz = a.pos.z, dx = px - x, dz = pz - z, d = Math.hypot(dx, dz); if (d > 1.2) this.filo(px, py + 0.9, pz, dx / d, (py - y) / d, dz / d, 0.24, T.acqua, 0.04, Math.min(d, 9), true);
      this.fumo(px, py, pz, 14, 0.38, 1.3, T.fumo, 1.2, 1.2); for (let i = 0; i < (g >= 3 ? 2 : 1); i++) this.k.forme.nasce('orbita', { x: px, y: py + 0.12 + i * 0.12, z: pz, dir: a.dir, raggio: 0.5, raggioFinale: 1.7 + i * 0.35, durata: 0.36, colore: T.acqua, colore2: T.acquaScura, giraAl: 7, ritardo: i * 0.05, seme: i / 2 });
      const m = this.k.sul(a, 1.1, 2.6, 1); this.taglio(m.x, m.y + Math.min(1.2, m.alto * 0.6), m.z, 0.85, -0.55, 0.26, T.argento, 0.03); if (g >= 2) this.taglio(m.x, m.y + Math.min(1.2, m.alto * 0.6), m.z, 1.02, -0.45, 0.3, T.acqua, 0.06); this.k.scintille(m.x, m.y + 1, m.z, a.dir, 9 + g * 2, this.tinge(T.argento), 0.7, 7);
      this.brilla(px, py + 0.5, pz, 4 + g * 3, T.acqua, 0.7); if (a.mio) this.k.scuoti(0.25);
    }; this.k.tra(0.15, guarda);
  }
  /** otto ventagli di lame: ogni giro parte dove finiva l'altro, e cadono a terra sul bordo dell'area */
  private pioggiaLame(a: Autore) {
    const [t0, ogni] = TEMPI_NINJA.pioggia_lame, g = this.k.grado(), quante = 5 + (g >= 2 ? 1 : 0) + (g >= 4 ? 1 : 0), raggio = 4.5, volo = 0.3; this.k.tinta(a, T.acqua, T.acquaScura, 1, 0.2);
    this.k.forme.nasce('orbita', { x: a.pos.x, y: a.pos.y + 0.1, z: a.pos.z, dir: 0, raggio: 1.2, raggioFinale: raggio, durata: 0.5, ritardo: t0, colore: T.acqua, colore2: T.acquaScura, giraAl: 4 });
    for (let i = 0; i < 8; i++) this.k.tra(t0 + i * ogni, () => {
      const p = a.pos; for (let j = 0; j < quante; j++) { const b = a.dir + ((j + (i * 0.382) % 1) / quante) * 6.283, s = Math.sin(b), c = Math.cos(b), r0 = 0.55, v = (raggio - r0) / volo, x1 = p.x + s * raggio, z1 = p.z + c * raggio, y0 = p.y + 1.05 + (i % 3) * 0.18, y1 = this.k.altezza(x1, z1) + 0.05;
        this.k.particelle.nasce({ x: p.x + s * r0, y: y0, z: p.z + c * r0, vx: s * v, vy: (y1 - y0) / volo, vz: c * v, durata: volo, colore: this.tinge(T.argento), tipo: LAMA, grandezza: 0.05, giro: 0.9 }); this.filo(p.x + s * r0, y0, p.z + c * r0, s * v, (y1 - y0) / volo, c * v, volo * 1.25, T.acqua, 0.026, 1.5);
        if (j % 2 === i % 2) this.k.particelle.nasce({ x: x1, y: y1, z: z1, vx: s * 0.8, vy: caso(1, 2), vz: c * 0.8, durata: caso(0.25, 0.45), colore: this.tinge(T.acqua), tipo: SCINTILLA, grandezza: 0.022, peso: 9, ritardo: volo }); }
      if (i === 7) { this.k.nuvola(p.x, p.z, 7, 2.4, 0.3); if (g >= 3) this.k.forme.nasce('orbita', { x: p.x, y: p.y + 0.9, z: p.z, dir: 1, raggio: 0.8, raggioFinale: raggio, durata: 0.34, colore: T.argento, colore2: T.acqua, giraAl: 6 }); if (a.mio) this.k.scuoti(0.22); }
    });
  }
  /** una lama sola, che gira e lascia una riga sottile */
  private lamaVolante(a: Autore) {
    this.k.tinta(a, T.acqua, T.acquaScura, 0.9, 0.16); this.k.tra(TEMPI_NINJA.lama_volante[0], () => { const q = this.volo(a, 9, 0.6, 24); this.k.particelle.nasce({ x: q.x, y: q.y, z: q.z, vx: q.vx, vy: q.vy, vz: q.vz, durata: q.t, colore: this.tinge(T.argento), tipo: LAMA, grandezza: 0.12, giro: 1.2 }); this.filo(q.x, q.y, q.z, q.vx, q.vy, q.vz, q.t + 0.12, T.acqua, 0.075, 3.2 + this.k.grado() * 0.3);
      this.k.tra(q.t, () => { this.taglio(q.x1, q.y1, q.z1, 0.7, caso(-0.8, 0.8), 0.24, T.argento); this.k.scintille(q.x1, q.y1, q.z1, a.dir, 9 + this.k.grado() * 2, this.tinge(T.acqua), 0.8, 6); }); });
  }

  // ---------------------------------------------------------------- Via dell'Arco
  /** mentre si tende: righe curve che girano strette sotto i piedi, aria che si raccoglie verso le mani */
  private tende(a: Autore, sec: number) {
    const g = this.k.grado(); this.k.tinta(a, T.notte, T.notteScura, 0, 0.05); /* tira l'arco: le lame non lasciano scia */ for (let i = 0; i < 2 + (g >= 3 ? 1 : 0); i++) this.k.forme.nasce('orbita', { x: a.pos.x, y: a.pos.y + 0.07 + i * 0.05, z: a.pos.z, dir: i * 2.1, raggio: 1.5 - i * 0.2, raggioFinale: 0.75 - i * 0.12, durata: sec + 0.22, colore: i % 2 ? T.argento : T.notte, colore2: T.notteScura, giraAl: 8 - i * 14, seme: i / 3 });
    const s = Math.sin(a.dir), c = Math.cos(a.dir); for (let i = 0; i < 10 + g * 2; i++) { const b = caso(0, 6.28), r = caso(0.7, 1.3), h = caso(-0.5, 0.7), v = 1 / (sec * 0.9); this.k.particelle.nasce({ x: a.pos.x + s * 0.7 + Math.sin(b) * r, y: a.pos.y + 1.35 + h, z: a.pos.z + c * 0.7 + Math.cos(b) * r, vx: -Math.sin(b) * r * v, vy: -h * v, vz: -Math.cos(b) * r * v, durata: sec * 0.9, colore: this.tinge(i % 3 ? T.notte : T.argento), tipo: SCINTILLA, grandezza: caso(0.012, 0.022), ritardo: caso(0, sec * 0.2) }); }
  }
  /** da dove parte un tiro, dove arriva e in quanto: verso il petto di chi c'è davanti, altrimenti dritto */
  private volo(a: Autore, lungo: number, arco: number, velocita: number, scarto = 0) {
    const m = scarto ? null : a.mira?.(lungo, arco), p = a.petto(), dir = m ? Math.atan2(m.x - p.x, m.z - p.z) : a.dir + scarto, s = Math.sin(dir), c = Math.cos(dir), x = p.x + s * 0.7, y = p.y + 0.16, z = p.z + c * 0.7, d = m ? Math.max(0.6, Math.hypot(m.x - x, m.z - z) - 0.25) : lungo, x1 = x + s * d, z1 = z + c * d, y1 = m ? m.y + Math.min(1.35, m.alto * 0.62) : Math.max(y, this.k.altezza(x1, z1) + 0.9), t = d / velocita;
    return { x, y, z, x1, y1, z1, s, c, d, t, vx: (x1 - x) / t, vy: (y1 - y) / t, vz: (z1 - z) / t };
  }
  private scocca(q: ReturnType<ArteNinja['volo']>, grande: number, coda: number, c: THREE.Color) { this.filo(q.x, q.y, q.z, q.vx, q.vy, q.vz, q.t + 0.03, c, grande, coda); this.filo(q.x, q.y, q.z, q.vx, q.vy, q.vz, q.t + 0.03, T.argento, grande * 0.45, coda * 0.45); }
  /** sedici metri dritti: una punta con la coda lunghissima, e un anello sottile ogni quattro metri */
  private perforante(a: Autore) {
    const g = this.k.grado(), s = Math.sin(a.dir), c = Math.cos(a.dir), p = a.petto(), x = p.x + s * 0.7, y = p.y + 0.16, z = p.z + c * 0.7, x1 = x + s * 16, z1 = z + c * 16, dy = Math.max(-0.12, Math.min(0.12, (this.k.altezza(x1, z1) + 1.25 - y) / 16)), v = VELOCITA; // attraversa tutti: non si ferma sul primo
    this.scocca({ x, y, z, x1, y1: y + dy * 16, z1, s, c, d: 16, t: 16 / v, vx: s * v, vy: dy * v, vz: c * v }, 0.125 + g * 0.01, 7.5 + g * 0.5, T.notte); for (const [fin, lungo, dopo] of [[5, 4.6, 0.12], [11, 6.2, 0.24]]) this.filo(x + s * fin, y + dy * fin, z + c * fin, s, dy, c, 0.6, T.notte, 0.07, lungo, true, dopo); /* il solco nell'aria, che si ritira */ if (g >= 2) for (const l of [-1, 1]) this.filo(x + c * 0.16 * l, y, z - s * 0.16 * l, s * v, dy * v, c * v, 16 / v, T.argento, 0.018, 3.5 + g * 0.4, false, 0.03);
    for (let i = 0; i < 4; i++) { const d = 0.9 + i * 4, r = 0.34 + i * 0.07 + g * 0.03; this.k.forme.nasce('orbita', { x: x + s * d, y: y + dy * d, z: z + c * d, dir: a.dir, inclina: Math.PI / 2, raggio: r * 0.35, raggioFinale: r * 1.5, durata: 0.34, ritardo: d / v, colore: i % 2 ? T.argento : T.notte, colore2: T.notteScura, seme: i / 4 }); }
    this.k.scintille(x, y, z, a.dir, 6 + g * 2, this.tinge(T.argento), 0.35, 9); this.k.lampo(x, y, z, T.notte, 3.4, 0.14); if (a.mio) this.k.scuoti(0.22); this.k.nuvola(a.pos.x - s * 0.3, a.pos.z - c * 0.3, 5, 1.8, 0.28);
  }
  /** cinque frecce, una dopo l'altra, aperte a ventaglio */
  private raffica(a: Autore) {
    const [t0, ogni] = TEMPI_NINJA.raffica; for (let i = 0; i < 5; i++) this.k.tra(t0 + i * ogni, () => { const n = [0, -1, 1, -2, 2][i], q = this.volo(a, 14, 0.4, VELOCITA, n * (Math.PI / 16)); this.scocca(q, 0.1, 4.6 + this.k.grado() * 0.35, T.notte); this.k.scintille(q.x, q.y, q.z, a.dir + n * 0.196, 2 + this.k.grado(), this.tinge(T.argento), 0.2, 6);
      if (!n && q.d < 13.5) this.k.tra(q.t, () => { this.taglio(q.x1, q.y1, q.z1, 0.5, caso(-0.8, 0.8), 0.2, T.argento); this.k.scintille(q.x1, q.y1, q.z1, a.dir, 8, this.tinge(T.notte), 0.8, 5); }); if (a.mio) this.k.scuoti(0.06); });
  }
  /** tre frecce salgono, e per tre secondi piove dentro un cerchio di quattro metri */
  private cieloFrecce(a: Autore) {
    const [t0, ogni] = TEMPI_NINJA.cielo_frecce, g = this.k.grado(); this.k.tra(t0, () => {
      const m = this.k.sul(a, 8, 14, 0.5), cx = m.x, cz = m.z, cy = this.k.altezza(cx, cz), p = a.petto(), s = Math.sin(a.dir), c = Math.cos(a.dir);
      for (let i = 0; i < 3; i++) this.filo(p.x + s * 0.5, p.y + 0.4, p.z + c * 0.5, s * (3 + i), 24, c * (3 + i), 0.42, i ? T.notte : T.argento, 0.075, 4, false, i * 0.05);
      for (let i = 0; i < 6; i++) this.k.tra(0.3 + i * ogni, () => { this.k.forme.nasce('orbita', { x: cx, y: cy + 0.1, z: cz, dir: i, raggio: 3.6, raggioFinale: 4, durata: 0.62, colore: T.notte, colore2: T.notteScura, giraAl: i % 2 ? 1.4 : -1.4, seme: i / 6 }); this.k.forme.nasce('orbita', { x: cx, y: cy + 0.12, z: cz, dir: i + 3.1, raggio: 3.9, raggioFinale: 3.5, durata: 0.62, colore: T.notte, colore2: T.notteScura, giraAl: i % 2 ? -1.4 : 1.4, seme: i / 6 + 0.5 });
        for (let j = 0; j < 16 + g * 2; j++) { const b = caso(0, 6.28), r = 3.7 * Math.sqrt(Math.random()), x = cx + Math.sin(b) * r, z = cz + Math.cos(b) * r, y = this.k.altezza(x, z), t = 0.3, ritardo = caso(0, ogni * 0.8); this.filo(x - s * 1.6, y + 6.5, z - c * 1.6, (s * 1.6) / t, -6.5 / t, (c * 1.6) / t, t + 0.09, j % 3 ? T.notte : T.argento, 0.062, 3.2, false, ritardo); this.filo(x, y, z, s * 1.6, -6.5, c * 1.6, 0.8, T.notte, 0.045, 0.95, true, ritardo + t); /* resta piantata un attimo */
          this.k.particelle.nasce({ x, y: y + 0.05, z, vx: caso(-1, 1), vy: caso(1, 2.4), vz: caso(-1, 1), durata: caso(0.2, 0.4), colore: this.tinge(T.argento), tipo: SCINTILLA, grandezza: 0.02, peso: 9, ritardo: ritardo + t }); if (j % 3 === 0) this.k.particelle.nasce({ x, y: y + 0.08, z, vx: caso(-0.4, 0.4), vy: 0.4, vz: caso(-0.4, 0.4), durata: 0.6, colore: T.fumoNotte, tipo: POLVERE, grandezza: 0.26, freno: 2, ritardo: ritardo + t }); } });
    });
  }

  // ---------------------------------------------------------------- potenziamenti: un gesto breve, poi solo un orlo addosso
  /** fili sottili che salgono dal suolo in cerchio, come una tenda che si chiude */
  private velo(a: Autore) {
    const g = this.k.grado(), n = 16 + g * 3; for (let i = 0; i < n; i++) { const b = (i / n) * 6.283, r = 0.72 + (i % 3) * 0.1; this.filo(a.pos.x + Math.sin(b) * r, a.pos.y + 0.05, a.pos.z + Math.cos(b) * r, -Math.sin(b) * 0.7, caso(3.4, 4.6), -Math.cos(b) * 0.7, 0.62, i % 6 ? T.notte : T.argento, i % 6 ? 0.036 : 0.02, 1.6, false, (i / n) * 0.3); }
    this.fumo(a.pos.x, a.pos.y, a.pos.z, 12, 0.5, 0.7, T.fumoNotte, 0.9); this.k.tra(0.35, () => { a.energia?.avvolgi(T.notte, T.notteScura, 1.1, 0.7, 0.03, 0.03); this.fumo(a.pos.x, a.pos.y, a.pos.z, 9, 0.35, 1.7, T.fumoNotte, 0.5); this.brilla(a.pos.x, a.pos.y + 1.1, a.pos.z, 8 + g * 4, T.argento, 0.6); });
  }
  /** una falce di luna sopra le lame, che gocciola */
  private velenoLunare(a: Autore) {
    const g = this.k.grado(), s = Math.sin(a.dir), c = Math.cos(a.dir), x = a.pos.x + s * 0.25, y = a.pos.y + 2.2, z = a.pos.z + c * 0.25; this.k.particelle.nasce({ x, y, z, vx: 0, vy: 0, vz: 0, durata: 1.15, colore: this.tinge(T.argento), tipo: CURVA, grandezza: 0.42 + g * 0.02, giro: LENTO + 3.6 }); this.k.particelle.nasce({ x, y, z, vx: 0, vy: 0, vz: 0, durata: 1.25, colore: this.tinge(T.acqua), tipo: CURVA, grandezza: 0.5 + g * 0.03, giro: LENTO + 3.6, ritardo: 0.06 });
    for (let i = 0; i < 14 + g * 4; i++) this.k.particelle.nasce({ x: x + caso(-0.34, 0.34) , y: y - 0.2, z: z + caso(-0.1, 0.1), vx: 0, vy: caso(-0.5, 0), vz: 0, durata: caso(0.45, 0.75), colore: this.tinge(T.acqua), tipo: i % 2 ? BRACE : SCINTILLA, grandezza: i % 2 ? caso(0.04, 0.07) : caso(0.03, 0.045), peso: 4.5, ritardo: caso(0.2, 0.7) });
    this.k.tra(0.35, () => { a.energia?.scatta(T.acqua, T.acquaScura, 0.3, 0.4); this.k.lampo(x, a.pos.y + 1, z, T.acqua, 3, 0.4); });
  }
  /** due palpebre di luce che si aprono, una pupilla d'argento e lo sguardo dritto davanti */
  private occhio(a: Autore) {
    const g = this.k.grado(), s = Math.sin(a.dir), c = Math.cos(a.dir), x = a.pos.x, y = a.pos.y + 2.3, z = a.pos.z; for (const [giro, col] of [[Math.PI, T.notte], [0, T.notte]] as const) { this.k.particelle.nasce({ x, y: y + (giro ? -0.06 : 0.06), z, vx: 0, vy: giro ? -0.05 : 0.05, vz: 0, durata: 1.1, colore: this.tinge(col), tipo: CURVA, grandezza: 0.46 + g * 0.02, giro: giro + LENTO }); }
    this.k.particelle.nasce({ x, y, z, vx: 0, vy: 0, vz: 0, durata: 1, colore: this.tinge(T.argento), tipo: BRACE, grandezza: 0.17, ritardo: 0.12 }); this.k.tra(0.35, () => { this.filo(a.pos.x + s * 0.3, a.pos.y + 1.72, a.pos.z + c * 0.3, s * 20, 0, c * 20, 0.5, T.argento, 0.022, 5); this.brilla(x, y, z, 8 + g * 4, T.argento, 0.5, 0.4); a.energia?.scatta(T.notte, T.notteScura, 0.3, 0.35); });
  }
  /** l'aria sale girando attorno al corpo, e porta via qualche foglia */
  private respiro(a: Autore) {
    const g = this.k.grado(); for (let i = 0; i < 4 + (g >= 3 ? 1 : 0); i++) this.k.forme.nasce('orbita', { x: a.pos.x, y: a.pos.y + 0.1, z: a.pos.z, dir: i * 1.6, raggio: 0.95, raggioFinale: 1.25 - i * 0.08, durata: 0.95, ritardo: i * 0.09, inclina: 0.12 * (i % 2 ? 1 : -1), colore: i % 2 ? T.argento : T.notte, colore2: T.notteScura, giraAl: 7, vola: giu.set(0, 3.4, 0).clone(), seme: i / 5 });
    for (let i = 0; i < 12 + g * 3; i++) { const b = caso(0, 6.28), r = caso(0.6, 1.2); this.k.particelle.nasce({ x: a.pos.x + Math.sin(b) * r, y: a.pos.y + caso(0.1, 0.8), z: a.pos.z + Math.cos(b) * r, vx: Math.cos(b) * 2.4, vy: caso(1.2, 2.8), vz: -Math.sin(b) * 2.4, durata: caso(0.7, 1.3), colore: this.tinge(i % 3 ? T.argento : T.notte), tipo: i % 3 ? BRACE : FOGLIA, grandezza: i % 3 ? caso(0.02, 0.035) : 0.035, freno: 1.2, ritardo: caso(0, 0.3) }); }
    this.k.forme.nasce('soffio', { x: a.pos.x, y: a.pos.y, z: a.pos.z, raggio: 2, durata: 0.5, ritardo: 0.3, colore: T.argento, colore2: T.notteScura });
  }

  /** i potenziamenti accesi: un orlo sottile, mai una fiamma. null = niente da tenere */
  tiene(ha: (id: string) => boolean, grado: (id: string) => number, a: Autore) {
    this.veleno = ha('veleno_lunare') ? a : this.veleno === a ? null : this.veleno; const q = ha('velo_notte') ? 'velo_notte' : ha('veleno_lunare') ? 'veleno_lunare' : ha('occhio_falco') ? 'occhio_falco' : ha('respiro_vento') ? 'respiro_vento' : null; if (!q) return null;
    const verde = q === 'veleno_lunare'; return { colore: verde ? T.acqua : T.notte, colore2: verde ? T.acquaScura : T.notteScura, forza: q === 'velo_notte' ? 0.34 : 0.22, gonfia: 0.012, pieno: 0.01, fiamma: 0.35, grado: grado(q) };
  }
  /** lame: punta e base delle due lame del proprio eroe, da dove cade il veleno */
  aggiorna(t: number, dt: number, punta?: THREE.Vector3, altra?: THREE.Object3D | null) {
    this.t = t; for (let i = this.sotto.length - 1; i >= 0; i--) { const q = this.sotto[i]; if (t >= q.a_ || t < q.da - 1) { q.a.corpo?.(true); this.sotto.splice(i, 1); } else if (t >= q.da) q.a.corpo?.(false); }
    if (this.veleno && punta) for (this.gocce += dt * 7; this.gocce >= 1; this.gocce--) { if (altra && Math.random() < 0.5) altra.getWorldPosition(giu); else giu.copy(punta); this.k.particelle.nasce({ x: giu.x, y: giu.y, z: giu.z, vx: 0, vy: 0, vz: 0, durata: 0.5, colore: this.tinge(T.acqua), tipo: SCINTILLA, grandezza: caso(0.012, 0.02), peso: 5 }); }
  }
  /** nessuno deve restare invisibile, qualunque cosa succeda alla mossa */ mostraTutti() { for (const q of this.sotto) q.a.corpo?.(true); this.sotto.length = 0; }
}
