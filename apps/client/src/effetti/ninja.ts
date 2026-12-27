// Le undici abilità del Ninja (docs/39, terzo studio). Fuoco, fumo e aghi sono quelli di magia.ts, uguali per tutte le classi; qui restano i segni che seguono le lame e le frecce (ninja-forme.ts).
//   Pugnale, verde acqua e verde tossico: Lame Gemelle la grande X che brucia · Passo d'Ombra il corpo che si disfa in fumo nero · Pioggia di Lame la corona di sbuffi che gira · Velo il fumo di notte che si chiude addosso · Veleno i vapori verdi · Lama Volante la ruota di tre lame
//   Arco, azzurro, viola e bianco: Freccia Perforante la lancia che rompe l'aria · Raffica cinque code · Cielo di Frecce la pioggia che scoppia a terra · Occhio del Falco il lampo lungo negli occhi · Respiro del Vento due fili di sbuffi che si avvitano
// I tempi sono in secondi, gli stessi della simulazione (TEMPI in combattimento/mosse.ts).
import * as THREE from 'three';
import type { Autore } from './abilita.ts';
import { BRACE, FOGLIA, LAMA, POLVERE, SCINTILLA } from './particelle.ts';
import { Arte, type Attrezzi, caso, DEL_GRADO, ORLO } from './arte.ts';
import { type Disegno, FALCE, GIRANDOLA, LANCIA, SegniNinja } from './ninja-forme.ts';

const C = (r: number, g: number, b: number) => new THREE.Color(r, g, b);
/** il verde e il blu restano loro a ogni grado: dicono la Via. L'argento prende il colore del grado (grado.ts) */
export const TINTE_NINJA = { acqua: C(0.06, 1.05, 0.85), acquaScura: C(0.01, 0.3, 0.34), argento: DEL_GRADO, notte: C(0.1, 0.28, 1.35), notteScura: C(0.015, 0.04, 0.4), fumo: C(0.035, 0.075, 0.095), vapore: C(0.03, 0.42, 0.36), fumoNotte: C(0.03, 0.045, 0.1), /** il cuore chiaro delle luci e le nuvole che si illuminano da dentro */ acquaChiara: C(0.42, 1.12, 1.0), nube: C(0.1, 0.56, 0.52), notteChiara: C(0.4, 0.74, 1.4), nubeNotte: C(0.16, 0.4, 1.25), tossico: C(0.09, 0.66, 0.03), smeraldo: C(0.012, 0.62, 0.40), giungla: C(0.012, 0.055, 0.018), tenebra: C(0.010, 0.032, 0.036), buio: C(0.012, 0.018, 0.070), viola: C(0.30, 0.05, 0.95), cielo: C(0.03, 0.20, 1.0), lampo: C(0.55, 0.85, 1.15), oro: C(1.0, 0.58, 0.14) };
const T = TINTE_NINJA;
/** secondi dall'inizio della mossa: quando cade il primo colpo, e ogni quanto gli altri */
export const TEMPI_NINJA = { lame_gemelle: [0.25, 0.1], passo_ombra: [0.2, 0], pioggia_lame: [0.3, 0.1], lama_volante: [0.25, 0], freccia_perforante: [0.35, 0], raffica: [0.3, 0.05], cielo_frecce: [0.45, 0.5], potenziamento: [0.35, 0] } as const;
/** quando il corpo non si vede, nel Passo d'Ombra */ export const SPARISCE = 0.06, RIAPPARE = 0.28; /** quanto si può aspettare in più un server lento */ const ATTESA = 0.2;
const VELOCITA = 28;
export const DEL_NINJA = new Set(['lame_gemelle', 'passo_ombra', 'pioggia_lame', 'velo_notte', 'veleno_lunare', 'lama_volante', 'freccia_perforante', 'raffica', 'cielo_frecce', 'occhio_falco', 'respiro_vento']);

/** il colore del colpo che arriva, per le abilità del Ninja: verde acqua il pugnale, blu notte l'arco. null = non è sua */
export const delNinja = (id: string | undefined) => (!id || !DEL_NINJA.has(id) ? null : /freccia|raffica/.test(id) || id === 'cielo_frecce' ? T.notte : T.acqua);
const giu = new THREE.Vector3(), qui = new THREE.Vector3(), SU = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4();
/** un disegno steso nel mondo: la sua cima guarda verso `dir`, la faccia verso l'alto; `piega` la alza da un lato */
const steso = (dir: number, piega = 0) => { Y.set(Math.sin(dir), 0, Math.cos(dir)); X.set(-Y.z * Math.cos(piega), Math.sin(piega), Y.x * Math.cos(piega)); Z.crossVectors(X, Y); return new THREE.Quaternion().setFromRotationMatrix(M.makeBasis(X, Y, Z)); };

export class ArteNinja extends Arte {
  protected override denso = 0.42; private readonly segni: SegniNinja;
  constructor(k: Attrezzi) { super(k); this.segni = new SegniNinja(k.forme['scena']); }
  /** un disegno grande: colore della Via dentro, colore del grado sull'orlo. Al quarto grado quello che sta a terra resta della Via: il rosso vicino al suolo vuol dire pericolo */
  private segno(tipo: Disegno, x: number, y: number, z: number, largo: number, alto: number, durata: number, c: THREE.Color, forma: readonly [number, number, number, number], o: { giro?: number; gira?: number; verso?: THREE.Quaternion; ritardo?: number; v?: readonly [number, number, number]; terra?: boolean; seme?: number } = {}) { if (this.k.particelle.mia <= 0 || this.k.particelle.mia < 1 && Math.random() > this.k.particelle.mia ** 0.6) return; this.segni.nasce({ tipo, x, y, z, largo, alto, durata, via: c, grado: o.terra && this.k.grado() >= 4 ? (c === T.notte ? T.notteChiara : T.acquaChiara) : this.tinge(T.argento), forma, giro: o.giro, gira: o.gira, verso: o.verso, ritardo: o.ritardo, vx: o.v?.[0], vy: o.v?.[1], vz: o.v?.[2], seme: o.seme }); }
  /** un taglio grande a falce, rivolto a chi guarda o steso nel mondo (`verso`) */
  private falce(x: number, y: number, z: number, grande: number, giro: number, durata: number, c: THREE.Color, o: { verso?: THREE.Quaternion; ritardo?: number; grosso?: number; apre?: number; tondo?: boolean; orlo?: boolean } = {}) { this.segno(FALCE, x, y, z, grande, grande, durata, c, o.tondo ? [o.grosso ?? 0.5, 0.94, 2.5, o.apre ?? 0.12] : [o.grosso ?? 0.42, 1.24, 0.82, o.apre ?? 0.09], { giro, verso: o.verso, ritardo: o.ritardo });
    if (o.orlo && this.k.grado() >= 3) this.segno(FALCE, x, y, z, grande * 1.13, grande * 1.13, durata * 0.9, this.tinge(ORLO).clone(), o.tondo ? [0.16, 0.94, 2.4, o.apre ?? 0.12] : [0.15, 1.24, 0.74, o.apre ?? 0.09], { giro: giro + 0.05, verso: o.verso, ritardo: (o.ritardo ?? 0) + 0.04 }); /* gradi alti: un secondo filo più esterno, al quarto del secondo colore del regno */ }
  /** sbuffi di magia bassi e larghi attorno a un punto (magia.ts): si accendono, girano e diventano fumo */
  private nube(x: number, y: number, z: number, largo: number, alto: number, durata: number, c: THREE.Color, n = 1, sparse = 0, ritardo = 0) { const col = c === T.nube || c === T.acqua ? T.smeraldo : c === T.nubeNotte ? T.cielo : c, m = Math.max(8, (n + 2) * 2), g = Math.max(alto, largo * 0.6); /* fiamme basse che si toccano: gli sbuffi piccoli e staccati sembravano batuffoli, col taglio piatto a terra */ for (let i = 0; i < m; i++) { const b = (i / m) * 6.283 + caso(-0.3, 0.3), d = Math.max(0.35, sparse) * caso(0.55, 1.05), dx = Math.sin(b) * d, dz = Math.cos(b) * d; this.vampa(x + dx, this.k.altezza(x + dx, z + dz) - 0.1, z + dz, g * caso(2.1, 3.3) * (this.davanti(dx, dz) ? 0.55 : 1), durata * caso(0.75, 1.1), col, 0.5, caso(0.25, 0.5), ritardo + caso(0, 0.08)); } }
  /** sbuffi lungo una strada, che nascono al passaggio del tiro */
  private brucia(q: { x: number; y: number; z: number; y1: number; s: number; c: number; d: number; t: number }, quanti: number, grande: number, c: readonly THREE.Color[], fumo = 0.4) { this.coda({ x: q.x, y: q.y, z: q.z }, { x: q.x + q.s * q.d, y: q.y1, z: q.z + q.c * q.d }, q.t, grande * 0.72, 0.55, c, 0.02); /* pochi sbuffi che se ne staccano */ const n = Math.max(1, this.quanti(Math.round(quanti / 14))); for (let i = 0; i < n; i++) { const u = (i + Math.random()) / n, d = u * q.d; this.boato(q.x + q.s * d + caso(-0.12, 0.12), q.y + (q.y1 - q.y) * u + caso(-0.12, 0.12), q.z + q.c * d + caso(-0.12, 0.12), grande * caso(0.4, 0.65), caso(0.4, 0.7), c[i % c.length], fumo, 2, u * q.t + 0.06, [q.s * 2, 0.35, q.c * 2]); } }
  private t = 0; private sotto: { a: Autore; da: number; a_: number }[] = []; private gocce = 0; private veleno: Autore | null = null; private punta?: THREE.Vector3; private base?: THREE.Vector3; private altra: { punta: THREE.Object3D; base: THREE.Object3D } | null = null; private svapora = 0; private vento: { a: Autore; x: number; z: number; resto: number } | null = null;
  /** una freccia: punta larga con le alette, asta bianca, coda lunghissima della Via */
  private freccia(x: number, y: number, z: number, vx: number, vy: number, vz: number, durata: number, lunga: number, ritardo = 0, grande = 1) { const r = (0.7 + this.cresce * 0.3) * grande; this.segno(LANCIA, x, y, z, 0.24 * r, lunga, durata, T.notte, [0.62 * r, 0.3, 1, 0], { v: [vx, vy, vz], ritardo }); /* una riga di luce che si assottiglia, non una freccia disegnata */ this.palla(x, y, z, 0.34 * r, durata, T.cielo, 0, ritardo, [vx, vy, vz], 1); this.k.particelle.nasce({ x, y, z, vx, vy, vz, durata, colore: T.notte, tipo: BRACE, grandezza: 0.42 * r, ritardo }); }
  /** una striscia larga e ferma lungo una strada, che si ritira verso la testa */
  private striscia(x: number, y: number, z: number, dx: number, dy: number, dz: number, larga: number, lunga: number, durata: number, c: THREE.Color, ritardo = 0) { this.segno(LANCIA, x, y, z, larga, lunga, durata, c, [0.5, 0.55, 1, 1], { v: [dx, dy, dz], ritardo }); }
  private luce(x: number, y: number, z: number, c: THREE.Color, grande: number, durata: number, tipo = BRACE, ritardo = 0) { this.k.particelle.nasce({ x, y, z, vx: 0, vy: 0, vz: 0, durata, colore: this.tinge(c), tipo, grandezza: grande, giro: 0, ritardo }); }
  /** l'arrivo, che conta quanto la partenza (docs/37): uno scoppio a raggi largo due corpi, una nuvola accesa che resta, faville e schegge */
  private esplode(x: number, y: number, z: number, R: number, notte: boolean, schiaccia = 0.12) {
    const c = notte ? T.notte : T.acqua, chiara = notte ? T.notteChiara : T.acquaChiara, nube = notte ? T.nubeNotte : T.nube, g = this.k.grado(), k = R * (0.85 + this.cresce * 0.15), terra = this.k.altezza(x, z);
    this.impatto(x, y, z, 0.95 * k, c, notte ? T.viola : T.smeraldo, notte ? T.buio : T.tenebra, 0.5); this.raggiera(x, y, z, 8 + g * 2, 2.6 * k, 0.11 * k, 0.45, [chiara, c], 0, 0.04, 0, schiaccia > 0.5 ? 0.05 : -0.5); this.nube(x, terra + 0.4 * k, z, 1.1 * k, 0.8 * k, 0.8, nube, 2, 0.6 * k, 0.04);
    const n = this.quanti(8 + g * 3); for (let i = 0; i < n; i++) { const b = (i / n) * 6.283 + caso(-0.2, 0.2), su = caso(-0.1, 1), v = caso(4.5, 8) * k; this.filo(x, y, z, Math.sin(b) * v, su * v, Math.cos(b) * v, caso(0.2, 0.36), i % 3 ? c : T.argento, 0.05 * k, 0.9 * k); }
    this.brilla(x, y, z, 6 + g * 4, chiara, 0.7 * k, 1.3); this.k.lampo(x, y + 0.6, z, c, 5.5 * R, 0.24);
  }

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
  /** quattro tagli che si alternano sul nemico, ognuno più grande del corpo; l'ultimo è la grande X, che resta nella posa ferma */
  private lameGemelle(a: Autore) {
    const [t0, ogni] = TEMPI_NINJA.lame_gemelle, g = this.k.grado(); this.k.tinta(a, T.acqua, T.acquaScura, 1, 0.16);
    for (let i = 0; i < 5; i++) this.k.tra(t0 + i * ogni - 0.05, () => {
      const m = this.k.sul(a, 1.9, 3.5, 0.74), ultimo = i === 4, lato = i % 2 ? 1 : -1, dx = m.x - a.pos.x, dz = m.z - a.pos.z, d = Math.max(1, Math.hypot(dx, dz)), q = Math.max(0.9, d - 0.3) / d, x = a.pos.x + dx * q, z = a.pos.z + dz * q, y = m.y + Math.min(1.25, Math.max(0.95, m.alto * 0.62)), r = this.addosso;
      if (!ultimo) { // un lampo di lama, e dietro il fuoco verde che la lama ha acceso: due tagli insieme sembravano una X disegnata
        const L = (1.3 + i * 0.1) * r, w = lato * (0.62 + i * 0.12), D = this.k.destra; this.falce(x, y + 0.1, z, L, w, 0.17, T.acqua, { grosso: 0.24, apre: 0.06 });
        const px = Math.cos(w) * L, py = Math.sin(w) * L; for (const [k, col, rit] of [[1, T.smeraldo, 0.02], [0.72, T.acqua, 0.04]] as const) this.nastro({ x: x - D.x * px * k, y: y + 0.1 - py * k, z: z - D.z * px * k }, { x: x + D.x * px * k, y: y + 0.1 + py * k, z: z + D.z * px * k }, 0.27 * k * r, 0.42, col, i, 1, rit);
      }
      else { for (const l of [1, -1]) this.falce(x, y + 0.4, z, 2.6 * r, l * 0.82, 0.26, T.acqua, { grosso: 0.2, apre: 0.08, ritardo: l > 0 ? 0 : 0.05 }); { const D = this.k.destra; for (const l of [1, -1]) for (const [k, col] of [[1.75, T.smeraldo], [1.25, T.acqua]] as const) this.nastro({ x: x - D.x * k * r, y: y + 0.1 - l * k * 0.95 * r, z: z - D.z * k * r }, { x: x + D.x * k * r, y: y + 0.1 + l * k * 0.95 * r, z: z + D.z * k * r }, 0.24 * k * r, 0.6, col, l * 3, 1, l > 0 ? 0.02 : 0.06); this.raggiera(x, y, z, 10, 2.4 * r, 0.09 * r, 0.42, [T.acquaChiara, T.acqua], 0, 0.04); } this.esplode(x, y, z, 0.72, false, 0.05); this.nube(a.pos.x, a.pos.y + 0.4, a.pos.z, 1.3, 0.55, 0.7, T.nube, 2, 0.8); if (a.mio) this.k.scuoti(0.3); }
      this.k.scintille(x, y, z, a.dir + lato * 0.9, 5 + g * 2, this.tinge(T.argento), 0.5, 6); if (g >= 2 || ultimo) a.energia?.scatta(T.acqua, T.acquaScura, 0.28, 0.5);
    });
  }
  /** il corpo lascia un'ombra che il vento sfilaccia e sparisce; strisce larghe lo portano dietro il bersaglio, dove riappare in un taglio tondo e in una nuvola bassa */
  private passoOmbra(a: Autore) {
    const x = a.pos.x, y = a.pos.y, z = a.pos.z, s = Math.sin(a.dir), c = Math.cos(a.dir), g = this.k.grado(), r = this.cresce; this.k.tinta(a, T.acqua, T.acquaScura, 0, 0.32); /* senza corpo, nemmeno la scia delle lame */
    for (let i = 0; i < 6; i++) this.boato(x + caso(-0.2, 0.2) + s * i * 0.12, y + 0.35 + i * 0.26, z + caso(-0.2, 0.2) + c * i * 0.12, caso(0.75, 1.05) * r, caso(0.8, 1.15), T.tenebra, 1, 0, i * 0.008, [s * caso(1, 4), caso(0.2, 0.9), c * caso(1, 4)]); this.boato(x, y + 0.9, z, 1.2 * r, 0.6, T.smeraldo, 0.8, 2); this.raggiera(x, y + 1, z, 12, 1.9 * r, 0.06, 0.4, [T.acqua, T.acquaScura], 1, 0.06); for (let i = 0; i < 4 + (g >= 3 ? 1 : 0); i++) { const h = 0.3 + i * 0.4, l = i % 2 ? 0.14 : -0.14; this.striscia(x + c * l + s * (1.3 + i * 0.25), y + h, z - s * l + c * (1.3 + i * 0.25), s, 0, c, 0.13, 3.1 * r, 0.34, i % 2 ? T.nube : T.acqua, i * 0.015); }
    a.energia?.scatta(T.acqua, T.acquaScura, 0.45, 0.8); this.nube(x, y + 0.3, z, 0.95 * r, 0.5 * r, 0.75, T.nube, 3, 0.8); this.sotto = this.sotto.filter((q) => q.a !== a); const inizio = this.t, q = { a, da: inizio + SPARISCE, a_: inizio + RIAPPARE + ATTESA }; if (a.corpo) this.sotto.push(q);
    // il posto nuovo lo dice il server, con il suo ritardo: si aspetta che il corpo abbia saltato e si sia fermato, al massimo ATTESA oltre il previsto
    let ax = x, az = z; const guarda = () => { const passo = Math.hypot(a.pos.x - ax, a.pos.z - az), via = Math.hypot(a.pos.x - x, a.pos.z - z); ax = a.pos.x; az = a.pos.z; if (this.t - inizio < RIAPPARE + ATTESA - 0.05 && (via < 1.2 || passo > 0.2)) return this.k.tra(0.005, guarda); q.a_ = Math.max(inizio + RIAPPARE, this.t + 0.05); arriva(); };
    const arriva = () => { // una scia sola unisce i due punti
      const px = a.pos.x, py = a.pos.y, pz = a.pos.z, dx = px - x, dz = pz - z, d = Math.hypot(dx, dz); if (d > 1.2) for (const [h, w] of [[0.95, 0.34], [0.4, 0.14], [1.5, 0.14]]) this.striscia(px, py + h, pz, dx / d, (py - y) / d, dz / d, w * r, Math.min(d, 7), 0.32, T.acqua);
      if (d > 1.2) this.brucia({ x, y: y + 0.9, z, y1: py + 0.9, s: dx / d, c: dz / d, d, t: 0.05 }, 9, 0.7 * r, [T.tenebra, T.smeraldo], 0.95); this.falce(px, py + 0.95, pz, 2.1 * r, 0, 0.42, T.acqua, { verso: steso(a.dir, 0.22), tondo: true, grosso: 0.26, apre: 0.13 }); this.boato(px, py + 1, pz, 1.5 * r, 0.95, T.tenebra, 1, 2, 0.04, [0, 0.7, 0]); this.nube(px, py + 0.35, pz, 1.2 * r, 0.7 * r, 0.8, T.acqua, 3, 0.9);
      const m = this.k.sul(a, 1.1, 2.6, 1), my = m.y + Math.min(1.2, Math.max(0.9, m.alto * 0.6)); this.falce(m.x, my + 0.2, m.z, 1.75 * this.addosso, -0.7, 0.45, T.acqua, { ritardo: 0.03, orlo: true }); this.esplode(m.x, my, m.z, 0.95, false); if (a.mio) this.k.scuoti(0.25);
    }; this.k.tra(0.15, guarda);
  }
  /** una girandola piatta di lame larga sette metri attorno al corpo che gira: otto giri, le lame vere volano fino al bordo, alla fine resta la nuvola bassa */
  private pioggiaLame(a: Autore) {
    const [t0, ogni] = TEMPI_NINJA.pioggia_lame, g = this.k.grado(), r = this.cresce, quante = this.quanti(4 + g), raggio = 4.5, volo = 0.3; this.k.tinta(a, T.acqua, T.acquaScura, 1, 0.2);
    this.k.tra(t0 - 0.05, () => { const p = a.pos; this.palla(p.x, p.y + 1, p.z, 1.5 * r, 0.24, T.acqua, 0, 0, [0, 0, 0], 1); this.boato(p.x, p.y + 1.4, p.z, 2.1 * r, 1.3, T.tenebra, 1, 2, 0.1, [0, 0.8, 0]); this.falce(p.x, p.y + 0.95, p.z, 2.7, 0, 0.5, T.acqua, { verso: steso(a.dir, 0.08), tondo: true, grosso: 0.2, apre: 0.16 }); this.vampa(p.x, p.y, p.z, (4 * r) * 0.8, 0.7, T.acqua, 0.35, 0.25); });
    for (let i = 0; i < 8; i++) this.k.tra(t0 + i * ogni, () => {
      const p = a.pos; for (let j = this.quanti(6); j > 0; j--) { const b = i * 0.9 + j * 1.047, R = 1.1 + (i % 4) * 0.25, dx = Math.sin(b), dz = Math.cos(b), basso = this.davanti(dx * R, dz * R); /* davanti niente sbuffi: sarebbero palline staccate */ if (dz * this.k.destra.x - dx * this.k.destra.z < 0.35) this.boato(p.x + dx * R, p.y + (basso ? 0.25 : 0.55), p.z + dz * R, (dz * this.k.destra.x - dx * this.k.destra.z > 0.2 ? 0.42 : 0.95) * r, caso(0.4, 0.55), T.smeraldo, 0.8, 0, 0, [dz * 4 + dx, 0.4, -dx * 4 + dz]); if (!basso && j % 2) this.ago(p.x + dx * 0.5, p.y + 0.9, p.z + dz * 0.5, dx, caso(-0.05, 0.3), dz, caso(2, 3.4) * r, 0.08, 0.3, T.acquaChiara); } for (let j = 0; j < quante; j++) { const b = a.dir + ((j + (i * 0.382) % 1) / quante) * 6.283, s = Math.sin(b), c = Math.cos(b), r0 = 0.6, v = (raggio - r0) / volo, x1 = p.x + s * raggio, z1 = p.z + c * raggio, y0 = p.y + 1.05 + (i % 3) * 0.18, y1 = this.k.altezza(x1, z1) + 0.05;
        this.filo(p.x + s * r0, y0, p.z + c * r0, s * v, (y1 - y0) / volo, c * v, volo * 1.15, T.acqua, 0.09 * r, 1.9 * r); this.k.particelle.nasce({ x: p.x + s * r0, y: y0, z: p.z + c * r0, vx: s * v, vy: (y1 - y0) / volo, vz: c * v, durata: volo, colore: this.tinge(T.argento), tipo: LAMA, grandezza: 0.095 * (0.8 + r * 0.2), giro: 0.9 });
        if (j % 2 === i % 2) this.k.particelle.nasce({ x: x1, y: y1, z: z1, vx: s * 0.8, vy: caso(1, 2), vz: c * 0.8, durata: caso(0.25, 0.45), colore: this.tinge(T.argento), tipo: SCINTILLA, grandezza: 0.032, peso: 9, ritardo: volo }); }
      if (i === 7) { this.k.nuvola(p.x, p.z, 9, 2.6, 0.4); this.dilaga(p.x, p.z, 3.6 * r, 0.7, T.smeraldo, 0.8); this.raggiera(p.x, p.y + 0.9, p.z, 16 + g, 3.4 * r, 0.10 * r, 0.45, [T.acquaChiara, T.acqua], 0, 0.04, 0, -0.1); this.braci(p.x, p.y + 0.8, p.z, 18 + g * 3, 7, T.acqua); this.k.lampo(p.x, p.y + 1, p.z, T.acqua, 5, 0.25); if (a.mio) this.k.scuoti(0.22); }
    });
  }
  /** una ruota di tre lame larga quanto il corpo è alto, inclinata, che vola con una scia larga dietro */
  private lamaVolante(a: Autore) {
    this.k.tinta(a, T.acqua, T.acquaScura, 0.9, 0.16); this.k.tra(TEMPI_NINJA.lama_volante[0], () => { const q = this.volo(a, 9, 0.6, 24), g = this.k.grado(), r = this.cresce, v = [q.vx, q.vy, q.vz] as const, D = this.k.destra, piega = 0.75 * (q.s * D.z - q.c * D.x >= 0 ? 1 : -1);
      this.segno(LANCIA, q.x, q.y, q.z, 0.5 * r, 5 * r, q.t + 0.03, T.acqua, [0.5, 0.42, 1, 0], { v }); this.segno(GIRANDOLA, q.x, q.y, q.z, 1.15 * r, 1.15 * r, q.t + 0.03, T.acqua, [3, -1.1, 0.1, 1], { gira: 26, v }); this.palla(q.x, q.y, q.z, 0.95 * r, q.t, T.acqua, 0, 0, v, 1); this.brucia(q, 20, 0.6 * r, [T.smeraldo], 0.6); this.raggiera(q.x, q.y, q.z, 8, 1.3 * r, 0.06, 0.3, [T.acquaChiara, T.acqua]);
      this.striscia(q.x1, q.y1, q.z1, q.vx, q.vy, q.vz, 0.4 * r, q.d * 0.9, 0.36, T.acqua, q.t); this.falce(q.x, q.y, q.z, 1.2 * r, 0.5, 0.3, T.acqua, { verso: steso(a.dir, piega), apre: 0.06 });
      this.k.tra(q.t, () => { for (const l of [0.5, 2.6]) this.falce(q.x1, q.y1 + 0.1, q.z1, 1.5 * this.addosso, l, 0.42, T.acqua, { apre: 0.07, orlo: true }); this.esplode(q.x1, q.y1, q.z1, 0.95, false); this.k.scintille(q.x1, q.y1, q.z1, a.dir, 5 + g * 2, this.tinge(T.argento), 0.8, 6); if (a.mio) this.k.scuoti(0.2); }); });
  }

  // ---------------------------------------------------------------- Via dell'Arco
  /** mentre si tende: una girandola d'aria che si stringe sotto i piedi, la perla che cresce sul pugno, righe che ci corrono dentro */
  private tende(a: Autore, sec: number) {
    const r = this.cresce, { x, y, z } = a.pos; this.k.tinta(a, T.notte, T.notteScura, 0, 0.05); /* tira l'arco: le lame non lasciano scia */ for (let i = 0; i < 3; i++) this.k.tra((i / 3) * sec, () => { this.pugno(a); this.raggiera(qui.x, qui.y, qui.z, 9, (1.5 + i * 0.35) * r, 0.05, 0.3, [T.cielo, T.lampo], 0, 0.08, 1); this.boato(qui.x, qui.y, qui.z, (0.5 + i * 0.28) * r, 0.55, T.cielo, 0.6, 2); });
    const n = Math.round(sec / 0.035); for (let i = 1; i <= n; i++) this.k.tra((i / n) * sec, () => { const u = i / n; this.pugno(a); /* la perla sta sul pugno che tiene l'arco e cresce mentre si tende */
      this.k.particelle.nasce({ x: qui.x, y: qui.y, z: qui.z, vx: 0, vy: 0, vz: 0, durata: 0.13, colore: T.notte, tipo: BRACE, grandezza: (0.16 + 0.3 * u) * (0.7 + r * 0.3) }); this.k.particelle.nasce({ x: qui.x, y: qui.y, z: qui.z, vx: 0, vy: 0, vz: 0, durata: 0.11, colore: this.tinge(T.argento), tipo: BRACE, grandezza: (0.06 + 0.16 * u) * r });
      if (i % 2) { const b = caso(0, 6.28), d = caso(0.5, 1), h = caso(-0.6, 0.6), v = 1 / 0.16; this.filo(qui.x + Math.sin(b) * d, qui.y + h, qui.z + Math.cos(b) * d, -Math.sin(b) * d * v, -h * v, -Math.cos(b) * d * v, 0.16, T.notte, 0.028, 0.5); } });
    this.nube(x, y + 0.25, z, 1.1 * r, 0.4 * r, sec + 0.35, T.nubeNotte, 2, 0.7);
  }
  /** la corda che si apre: un cono d'aria che scappa indietro e un lampo sul pugno */
  private scocca(x: number, y: number, z: number, s: number, dy: number, c: number, k: number) { this.palla(x, y, z, 1.05 * k, 0.24, T.cielo, 0, 0, [0, 0, 0], 1); this.raggiera(x, y, z, 11, 1.7 * k, 0.075 * k, 0.32, [T.lampo, T.cielo, T.viola], 0, 0.03); /* la fiammata della corda è una striscia corta che scappa indietro e si spegne subito: gli sbuffi restavano appesi come un pompon */ for (const [l, h, lungo, c1] of [[0.12, 0.1, 1.15, T.cielo], [-0.3, -0.2, 0.85, T.viola], [0.35, 0.3, 0.7, T.cielo]] as const) { const D = this.k.destra; this.nastro({ x: x - (s + D.x * l) * lungo * k, y: y - (dy - h) * lungo * k, z: z - (c + D.z * l) * lungo * k }, { x: x + s * 0.25, y: y + dy * 0.25, z: z + c * 0.25 }, 0.2 * k, 0.32, c1); } this.boato(x, y, z, 0.5 * k, 0.32, T.cielo, 0.3, 2); }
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
  /** sedici metri dritti: una lancia con la punta lunga come un braccio e nove metri di coda; buca coni d'aria e si lascia dietro un vortice */
  private perforante(a: Autore) {
    const g = this.k.grado(), r = this.cresce, s = Math.sin(a.dir), c = Math.cos(a.dir), p = a.petto(), x = p.x + s * 0.7, y = p.y + 0.16, z = p.z + c * 0.7, x1 = x + s * 16, z1 = z + c * 16, dy = Math.max(-0.12, Math.min(0.12, (this.k.altezza(x1, z1) + 1.25 - y) / 16)), v = VELOCITA; // attraversa tutti: non si ferma sul primo
    this.scia({ x, y, z, y1: y + dy * 16, s, c, d: 16, t: 16 / v }, 1, T.fumoNotte, 1.3 * r); this.freccia(x, y, z, s * v, dy * v, c * v, 16 / v, 9.5, 0, 2.6);
    this.striscia(x1, y + dy * 16, z1, s, dy, c, 0.3 * r, 15.5, 0.45, T.notte, 16 / v - 0.06); /* il solco nell'aria, che si ritira */ this.brucia({ x, y, z, y1: y + dy * 16, s, c, d: 16, t: 16 / v }, 46, 0.6 * r, [T.cielo], 0.45); this.brucia({ x, y, z, y1: y + dy * 16 + 0.3, s, c, d: 16, t: 16 / v + 0.12 }, 14, 1.05 * r, [T.viola], 1); this.palla(x, y, z, 1.1 * r, 16 / v, T.cielo, 0, 0, [s * v, dy * v, c * v], 1);
    for (let i = 0; i < 4; i++) { const d = 1.8 + i * 3.7, D = this.k.destra; this.k.tra(d / v, () => { for (let j = 0; j < 10; j++) { const b = (j / 10) * 6.283, l = Math.cos(b), u = Math.sin(b); this.ago(x + s * d, y + dy * d, z + c * d, D.x * l - s * 0.5, u, D.z * l - c * 0.5, caso(0.9, 1.5) * r, 0.06 * r, 0.32, j % 2 ? T.lampo : T.cielo); } }); } // dove passa l'aria si rompe
    const presi = (a.tutti?.(16, 0.22) ?? []).slice(0, 5); presi.forEach((m, i) => { const d = Math.max(0.5, (m.x - x) * s + (m.z - z) * c); this.k.tra(d / v, () => this.esplode(m.x, m.y + Math.min(1.3, m.alto * 0.6), m.z, i ? 0.8 : 1.05, true)); }); // attraversa, e ognuno ha il suo scoppio
    this.scocca(x, y, z, s, dy, c, 1.35 * r); this.k.scintille(x, y, z, a.dir, 6 + g * 3, this.tinge(T.argento), 0.3, 8); this.k.lampo(x, y + 0.5, z, T.notte, 4, 0.2); if (a.mio) this.k.scuoti(0.34); this.k.nuvola(a.pos.x - s * 0.3, a.pos.z - c * 0.3, 7, 2, 0.4); a.energia?.scatta(T.notte, T.notteScura, 0.35, 0.6);
  }
  /** cinque frecce, una dopo l'altra, aperte come una mano: le cinque code restano un attimo tutte insieme */
  private raffica(a: Autore) {
    const [t0, ogni] = TEMPI_NINJA.raffica, r = this.cresce; for (let i = 0; i < 5; i++) this.k.tra(t0 + i * ogni, () => { const n = [0, -1, 1, -2, 2][i], q = this.volo(a, 14, 0.4, VELOCITA, n * (Math.PI / 16)); this.freccia(q.x, q.y, q.z, q.vx, q.vy, q.vz, q.t + 0.05, 6.5, 0, 1.55); this.k.scintille(q.x, q.y, q.z, a.dir + n * 0.196, 3 + this.k.grado() * 2, this.tinge(T.argento), 0.3, 7);
      const l2 = Math.min(q.d, 6.5); this.striscia(q.x + q.s * l2, q.y + ((q.y1 - q.y) * l2) / q.d, q.z + q.c * l2, q.vx, q.vy, q.vz, 0.28 * r, l2, 0.5 - i * 0.05, T.notte, l2 / VELOCITA); /* il ventaglio che resta */ this.brucia(q, 14, 0.36 * r, [T.cielo], 0.35); this.ago(q.x, q.y, q.z, q.s, 0, q.c, 3.4 * r, 0.12 * r, 0.3, T.lampo); if (!i) this.scocca(q.x, q.y, q.z, q.s, 0, q.c, 1.1 * r);
      if (q.d < 13.5) this.k.tra(q.t, () => this.esplode(q.x1, q.y1, q.z1, 0.8, true)); else for (const m of (a.tutti?.(14, 0.6) ?? [])) { const l = Math.abs((m.x - q.x) * q.c - (m.z - q.z) * q.s), d = (m.x - q.x) * q.s + (m.z - q.z) * q.c; if (l < 0.6 && d > 0) this.k.tra(d / VELOCITA, () => this.esplode(m.x, m.y + Math.min(1.2, m.alto * 0.6), m.z, 0.7, true)); } if (a.mio) this.k.scuoti(0.07); });
  }
  /** cinque frecce salgono, mezzo secondo di vuoto col fumo di notte che si addensa, poi per tre secondi piovono su otto metri: ogni freccia grande alza una fiammata */
  private cieloFrecce(a: Autore) {
    const [t0, ogni] = TEMPI_NINJA.cielo_frecce, g = this.k.grado(), r = this.cresce; this.k.tra(t0, () => {
      const m = this.k.sul(a, 8, 14, 0.5), cx = m.x, cz = m.z, cy = this.k.altezza(cx, cz), p = a.petto(), s = Math.sin(a.dir), c = Math.cos(a.dir), px = p.x + s * 0.4, py = p.y + 0.5, pz = p.z + c * 0.4; this.scocca(px, py, pz, s * 0.2, 1, c * 0.2, 1.2 * r);
      /* partono a ventaglio, una dopo l'altra, ognuna con la sua strada: cinque righe pari sembravano un pettine */ for (const [l, su, av, rit] of [[0.6, 25, 5, 0], [-4.4, 21, 3.4, 0.045], [3.9, 22.5, 6.5, 0.07], [-1.9, 23.5, 7.6, 0.12], [6.6, 19.5, 4.2, 0.15]] as const) this.freccia(px, py, pz, s * av + c * l, su, c * av - s * l, 0.42, 2.6, rit, 1.5);
      /* dove cadrà lo dicono le frecce che salgono e il fumo di notte che si addensa: niente nebbia che gira, niente disegni a terra */ for (let j = 0; j < 9; j++) { const b = j * 2.399, d = 2.6 * Math.sqrt((j + 0.5) / 9), x = cx + Math.sin(b) * d, z = cz + Math.cos(b) * d; this.boato(x, this.k.altezza(x, z) + 0.5, z, 1.25 * r, 1.3, T.buio, 1, 2, 0.1 + j * 0.03, [0, 0.5, 0]); }
      for (let i = 0; i < 6; i++) this.k.tra(0.3 + i * ogni, () => { for (let q = 0; q < 3; q++) { const b = i * 1.9 + q * 2.1, x = cx + Math.sin(b) * 1.5, z = cz + Math.cos(b) * 1.5; this.boato(x, this.k.altezza(x, z) + 0.9, z, 1.7 * r, 1.1, T.buio, 1, 2, q * 0.12, [0, 1.1, 0]); } this.k.lampo(cx, cy + 1.2, cz, T.notte, 3.5, 0.4);
        const n = this.quanti(26 + g * 5), grandi = 6 + (g >= 3 ? 2 : 0); for (let j = 0; j < grandi; j++) { const b = j * 2.399 + i * 1.3, d = 3.5 * Math.sqrt((j + 0.5) / grandi), x = cx + Math.sin(b) * d, z = cz + Math.cos(b) * d, y = this.k.altezza(x, z), t = 0.26, ritardo = (j / grandi) * ogni; this.freccia(x - s * 1.8, y + 7, z - c * 1.8, (s * 1.8) / t, -7 / t, (c * 1.8) / t, t + 0.02, 4.5, ritardo, 1.25); this.vampa(x, y, z, caso(2.4, 3.4) * r, 0.65, j % 3 ? T.cielo : T.viola, 0.5, 0.2, ritardo + t); this.boato(x, y + 0.3, z, 0.7 * r, 0.38, j % 3 ? T.cielo : T.viola, 0.5, 0, ritardo + t, [0, 0.6, 0]); if (j % 2) for (let w = -1; w <= 1; w++) this.ago(x, y + 0.1, z, w * 0.5 * this.k.destra.x, 1, w * 0.5 * this.k.destra.z, caso(0.9, 1.6) * r, 0.07, 0.3, T.lampo, 0, ritardo + t); }
        for (let j = 0; j < n; j++) { const b = caso(0, 6.28), d = 3.8 * Math.sqrt(Math.random()), x = cx + Math.sin(b) * d, z = cz + Math.cos(b) * d, y = this.k.altezza(x, z), t = 0.28, ritardo = (j / n) * ogni, col = j % 4 ? T.notte : T.argento;
          this.filo(x - s * 1.6, y + 6.5, z - c * 1.6, (s * 1.6) / t, -6.5 / t, (c * 1.6) / t, t + 0.05, col, 0.085 * r, 4.4, false, ritardo); this.filo(x, y - 0.05, z, s * 1.6, -6.5, c * 1.6, 0.75, T.notte, 0.05 * r, 1.3, true, ritardo + t); /* resta piantata un attimo */
          if (j % 2) { const v = caso(2, 3.6), w = caso(0, 6.28); this.filo(x, y + 0.08, z, Math.sin(w) * v, caso(1, 2.4), Math.cos(w) * v, 0.24, T.notte, 0.03 * r, 0.5, false, ritardo + t); } if (j % 4 === 0) this.luce(x, y + 0.15, z, T.notteChiara, 0.35 * r, 0.22, BRACE, ritardo + t); }
        if (a.mio) this.k.scuoti(0.08); });
    });
  }

  // ---------------------------------------------------------------- potenziamenti: un gesto grande e breve, poi solo un orlo addosso
  /** un bozzolo di fili alto una volta e mezza il corpo, che si chiude dall'alto in un terzo di secondo; poi si scioglie da sopra e dentro il corpo è già notte */
  private velo(a: Autore) {
    const g = this.k.grado(), r = this.cresce, k = 0.8 + r * 0.2, { x, y, z } = a.pos; this.boato(x, y + 2, z, 1.5 * k, 1, T.buio, 1, 2, 0, [0, -2, 0]); this.boato(x, y + 1.1, z, 1.9 * k, 1.3, T.buio, 1, 2, 0.1); this.avvolge(a, 0.3, 1.2, [T.viola, T.cielo], -1.7, 0.2 * k, 0.45, 0, 1.85); /* la notte scende dall'alto: due nastri che si stringono */ /* niente guscio tondo attorno: la notte sono lingue di fumo che salgono alle spalle e si stringono */ for (let i = 0; i < 6; i++) { const b = i * 1.047 + 0.3, dx = Math.sin(b), dz = Math.cos(b); if (!this.davanti(dx, dz)) this.vampa(x + dx * 0.95, y, z + dz * 0.95, caso(1.6, 2.4) * k, 1.1, i % 3 ? T.notte : T.viola, 0.85, 0.3, 0.16 + 0.03 * i); }
    const n = this.quanti(14 + g * 5); for (let i = 0; i < n; i++) { const b = i * 2.399, dx = Math.sin(b), dz = Math.cos(b); this.filo(x + dx * 0.5, y + 2.5 * k, z + dz * 0.5, dx * 2.4, -5.5, dz * 2.4, caso(0.3, 0.42), i % 3 ? T.notte : T.argento, 0.035 * r, 1.1, false, (i / n) * 0.14); } // la luce cade dall'alto
    this.k.tra(0.26, () => { this.luce(x, y + 1, z, T.notte, 2.1 * r, 0.45); this.nube(x, y + 0.4, z, 1.35 * r, 0.6 * r, 0.9, T.nubeNotte, 3, 0.9); this.k.lampo(x, y + 1.2, z, T.notte, 4, 0.35); this.raggiera(x, y + 1, z, 12 + g, 2.2 * k, 0.07, 0.42, [T.cielo, T.viola], 1, 0.06); });
    this.k.tra(0.35, () => { this.addossoVia(a, (e) => { e.avvolgi(T.notteScura, T.notteScura, 1.1, 0.9, 0.006, 0.3); e.scatta(T.notte, T.notteScura, 0.3, 0.35); }); /* il corpo si spegne nel blu notte */ this.brilla(x, y + 1, z, 6 + g * 4, T.notteChiara, 0.9, 0.6); });
  }
  /** una luna a falce più alta del corpo, in piedi dietro le spalle: la luce cola sulle due lame, la mano spazza davanti e resta una nuvola verde alle ginocchia */
  private velenoLunare(a: Autore) {
    const g = this.k.grado(), r = this.cresce, k = 0.8 + r * 0.2, dx = this.k.destra.x, dz = this.k.destra.z, x = a.pos.x + dz * 0.8, y = a.pos.y + 1.5, z = a.pos.z - dx * 0.8; /* dall'altra parte del corpo rispetto a chi guarda: non lo copre */ this.palla(x, y - 0.3, z, 1.7 * k, 0.4, T.tossico, 0, 0, [0, 0, 0], 1); this.boato(x, y - 0.2, z, 2 * k, 1.1, T.tossico, 0.8, 2, 0, [0, 0.7, 0]); this.spegne(x, y, z, 1.15 * k, T.giungla, 1.2); for (let i = 0; i < 7; i++) { const b = i * 0.9, ex = Math.sin(b), ez = Math.cos(b); if (!this.davanti(ex, ez)) this.vampa(a.pos.x + ex, a.pos.y, a.pos.z + ez, caso(1.7, 2.6) * k, 1.2, i % 3 ? T.tossico : T.smeraldo, 0.6, 0.3, 0.04 * i); } this.raggiera(x, y - 0.2, z, 10 + g, 2.3 * k, 0.08, 0.5, [T.tossico, T.acqua], 0, 0.1); 
    for (let i = this.quanti(8 + g * 3); i > 0; i--) { const l = caso(-1, 0.7) * k; this.filo(x + dx * l, y - caso(0.6, 1.1) * k, z + dz * l, 0, caso(-2.6, -1.8), 0, caso(0.3, 0.45), i % 3 ? T.acqua : T.argento, caso(0.035, 0.06), 0.55, false, caso(0.15, 0.6)); }
    this.k.tra(0.2, () => { const p = a.pos; this.nube(p.x + Math.sin(a.dir) * 0.5, p.y + 0.35, p.z + Math.cos(a.dir) * 0.5, 1.2 * k, 0.8 * k, 1.2, T.tossico, 4, 1.2, 0.06); }); // la mano spazza davanti e lascia una nuvola velenosa
    for (let i = 0; i < 15; i++) this.k.tra(0.22 + i * 0.035, () => { for (let l = 0; l < 2; l++) { this.sullaLama(a, l, i / 14); this.k.particelle.nasce({ x: qui.x, y: qui.y, z: qui.z, vx: 0, vy: 0, vz: 0, durata: 0.1, colore: this.tinge(T.argento), tipo: BRACE, grandezza: 0.13 }); this.k.particelle.nasce({ x: qui.x, y: qui.y, z: qui.z, vx: caso(-0.2, 0.2), vy: caso(-1.1, -0.5), vz: caso(-0.2, 0.2), durata: caso(0.25, 0.4), colore: T.acqua, tipo: BRACE, grandezza: caso(0.05, 0.09), peso: 3 }); /* gocce di veleno che cadono dal filo: ferme nell'aria facevano una fila di palline */ if (i === 14) for (let n = 0; n < 4; n++) this.k.particelle.nasce({ x: qui.x, y: qui.y, z: qui.z, vx: caso(-0.3, 0.3), vy: caso(0, 0.5), vz: caso(-0.3, 0.3), durata: 0.5, colore: T.acqua, tipo: SCINTILLA, grandezza: 0.028, peso: 6 }); } });
    for (let i = 0; i < 16; i++) this.k.tra(0.5 + i * 0.05, () => this.vapore(a, 1.3)); this.k.tra(0.35, () => { a.energia?.scatta(T.acqua, T.acquaScura, 0.3, 0.4); this.k.lampo(a.pos.x, a.pos.y + 1, a.pos.z, T.acqua, 2, 0.35); });
  }
  /** un punto sulle lame del proprio eroe, 0 elsa 1 punta (in `qui`); degli altri si sa solo dove stanno le mani, più o meno */
  private sullaLama(a: Autore, lama: number, u: number) {
    if (a.mio && lama && this.altra) { this.altra.base.getWorldPosition(qui); this.altra.punta.getWorldPosition(giu); qui.lerp(giu, u); return; } if (a.mio && !lama && this.punta && this.base) { qui.copy(this.base).lerp(this.punta, u); return; }
    const s = Math.sin(a.dir), c = Math.cos(a.dir), l = lama ? -0.4 : 0.4; qui.set(a.pos.x + c * l + s * (0.25 + u * 0.35), a.pos.y + 1 + u * 0.1, a.pos.z - s * l + c * (0.25 + u * 0.35));
  }
  /** un filo di vapore che si stacca dalle lame */
  private vapore(a: Autore, forza = 1) { for (let l = 0; l < 2; l++) { this.sullaLama(a, l, Math.random()); this.k.particelle.nasce({ x: qui.x, y: qui.y, z: qui.z, vx: caso(-0.12, 0.12), vy: caso(0.25, 0.6), vz: caso(-0.12, 0.12), durata: caso(0.5, 0.9), colore: T.vapore, tipo: POLVERE, grandezza: caso(0.05, 0.1) * forza, freno: 1 }); } }
  /** un occhio largo tre metri si apre sopra il capo, con le piume al posto delle ciglia; poi lo sguardo parte dritto davanti e si chiude */
  private occhio(a: Autore) {
    const g = this.k.grado(), r = this.cresce, k = 0.8 + r * 0.2, s = Math.sin(a.dir), c = Math.cos(a.dir), D = this.k.destra, x = a.pos.x, y = a.pos.y + 1.72, z = a.pos.z; this.basso(a, 7, T.cielo, 0.5); for (let i = 0; i < 3; i++) this.k.tra(i * 0.1, () => this.raggiera(a.pos.x, y, a.pos.z, 9, (2.4 - i * 0.4) * k, 0.055, 0.3, [T.cielo, T.lampo], 0, 0.05, 1));
    this.k.tra(0.3, () => { const h = { x: a.pos.x + s * 0.2, y, z: a.pos.z + c * 0.2 }; this.palla(h.x, h.y, h.z, 1.15 * k, 0.34, T.cielo, 0, 0, [0, 0, 0], 1); this.boato(h.x - s * 0.5, h.y, h.z - c * 0.5, 1.6 * k, 0.95, T.cielo, 0.4, 2, 0, [0, 0.5, 0]); this.boato(h.x - s * 0.5, h.y + 0.2, h.z - c * 0.5, 1.6 * k, 1.1, T.buio, 1, 2, 0.12, [0, 0.8, 0]); for (const l of [1, -1]) { this.ago(h.x, h.y, h.z, D.x * l, 0.02, D.z * l, 3.6 * k, 0.16 * k, 0.6, T.lampo); this.ago(h.x, h.y, h.z, D.x * l, 0.3, D.z * l, 2.2 * k, 0.09 * k, 0.5, T.oro); this.ago(h.x, h.y, h.z, D.x * l, -0.24, D.z * l, 1.9 * k, 0.09 * k, 0.5, T.cielo); } this.braci(h.x, h.y, h.z, 10 + g * 2, 4, T.oro); });
    this.k.tra(0.35, () => { this.segno(LANCIA, a.pos.x + s * 0.3, a.pos.y + 1.72, a.pos.z + c * 0.3, 0.32 * r, 5.5, 0.42, T.notte, [0.6, 0.35, 1, 0], { v: [s * 24, 0, c * 24] }); this.ago(a.pos.x + s * 0.4, y, a.pos.z + c * 0.4, s, 0, c, 6 * r, 0.2 * r, 0.45, T.lampo); this.brilla(x, y, z, 6 + g * 3, T.argento, 1.2, 0.4); a.energia?.avvolgi(T.notte, T.notteScura, 0.5, 0.7, 0.02, 0.03); this.k.lampo(x, y, z, T.notte, 3, 0.3); });
  }
  /** due nastri d'aria larghi si avvitano dal suolo fin sopra le spalle, sotto i piedi gira una girandola; foglie e polvere volano via */
  private respiro(a: Autore) {
    const g = this.k.grado(), r = this.cresce, k = 0.8 + r * 0.2, { x, y, z } = a.pos; this.avvolge(a, 0.36, 1.75, [T.cielo, T.lampo], 1.45, 0.19 * k, 0.42); /* il respiro sale girando: due nastri di vento, non sbuffi tondi */
    this.palla(x, y + 1.1, z, 1.6 * k, 0.3, T.cielo, 0, 0.34, [0, 0, 0], 1); this.basso(a, 10, T.cielo, 0.3); this.k.tra(0.34, () => { this.raggiera(x, y + 1.1, z, 14 + g, 2.6 * k, 0.09, 0.45, [T.lampo, T.cielo], 0, 0.05); this.velame(a, 1.7 * k, 0.9, T.lampo, 0.6); });
    for (let i = this.quanti(12 + g * 4); i > 0; i--) { const b = (i % 8) * 0.8 + (i >> 3) * 2.1, d = caso(1, 1.6) * k; this.filo(x + Math.sin(b) * d, y + 0.15 + (i % 8) * 0.25, z + Math.cos(b) * d, Math.cos(b) * 4.5, 1.8, -Math.sin(b) * 4.5, 0.4, i % 3 ? T.notte : T.notteChiara, 0.035 * r, 1.6, false, (i % 8) * 0.07); }
    for (let i = this.quanti(14 + g * 3); i > 0; i--) { const b = caso(0, 6.28), d = caso(0.6, 1.4); this.k.particelle.nasce({ x: x + Math.sin(b) * d, y: y + caso(0.1, 0.8), z: z + Math.cos(b) * d, vx: Math.cos(b) * 3, vy: caso(1.2, 2.8), vz: -Math.sin(b) * 3, durata: caso(0.7, 1.3), colore: i % 3 ? this.tinge(T.argento) : T.notte, tipo: i % 3 ? BRACE : FOGLIA, grandezza: i % 3 ? caso(0.03, 0.05) : 0.055, freno: 1.2, ritardo: caso(0, 0.3) }); }
    this.k.nuvola(x, z, 9, 2.2, 0.45); this.k.tra(0.35, () => this.addossoVia(a, (e) => { e.avvolgi(T.notte, T.notteScura, 0.6, 0.5, 0.012, 0.03); e.scatta(T.notte, T.notteScura, 0.35, 0.4); }));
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
    this.t = t; this.segni.aggiorna(t); this.punta = punta; this.base = base; this.altra = altra; for (let i = this.sotto.length - 1; i >= 0; i--) { const q = this.sotto[i]; if (t >= q.a_ || t < q.da - 1) { q.a.corpo?.(true); this.sotto.splice(i, 1); } else if (t >= q.da) q.a.corpo?.(false); }
    if (this.vento) this.passoLeggero(this.vento);
    if (!this.veleno) return; for (this.gocce += dt * 6; this.gocce >= 1; this.gocce--) { this.sullaLama(this.veleno, +(Math.random() < 0.5), 1); this.k.particelle.nasce({ x: qui.x, y: qui.y, z: qui.z, vx: 0, vy: 0, vz: 0, durata: 0.5, colore: T.acqua, tipo: SCINTILLA, grandezza: caso(0.012, 0.02), peso: 5 }); }
    for (this.svapora += dt * 7; this.svapora >= 1; this.svapora--) this.vapore(this.veleno, 0.8);
  }
  /** nessuno deve restare invisibile, qualunque cosa succeda alla mossa */ mostraTutti() { for (const q of this.sotto) q.a.corpo?.(true); this.sotto.length = 0; }
}
