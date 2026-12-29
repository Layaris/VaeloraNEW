// Il fuoco del Guerriero (docs/39, terzo studio): fuoco, fumo e aghi veri di magia.ts sopra i pezzi pesanti che stanno in abilita.ts (terra spaccata, zolle, leone, artigli, lastra).
// Via della Lama: fuoco d'oro e fumo nero. Via dello Scudo: bronzo, polvere e terra. Il rosso sta solo addosso a chi s'infuria, mai a terra.
import * as THREE from 'three';
import type { Autore } from './abilita.ts';
import { Arte, caso, polvere, POLVERI, type Punto } from './arte.ts';

const C = (r: number, g: number, b: number) => new THREE.Color(r, g, b);
export const TINTE_GUERRIERO = { oro: C(1.0, 0.30, 0.022), fuoco: C(1.0, 0.19, 0.012), brace: C(0.92, 0.10, 0.010), sangue: C(0.85, 0.03, 0.025), nero: C(0.030, 0.018, 0.013), terra: polvere(0.27, 0.19, 0.12), bronzo: C(0.80, 0.25, 0.04), chiaro: C(1.15, 0.86, 0.46), vita: C(0.20, 0.62, 0.17), foglia: C(0.46, 0.80, 0.24), bosco: C(0.012, 0.06, 0.016) };
const T = TINTE_GUERRIERO;

export class ArteGuerriero extends Arte {
  /** dove sta la lama vera; per gli altri giocatori, davanti al petto */
  private sulla(a: Autore, u: number): Punto { const q = this.k.lama?.(a, u); if (q) return { x: q.x, y: q.y, z: q.z }; const p = a.petto(); return { x: p.x + Math.sin(a.dir) * (0.4 + u), y: p.y + u * 0.6, z: p.z + Math.cos(a.dir) * (0.4 + u) }; }
  /** la lama che brucia mentre passa: una striscia di fuoco sola lungo la strada del ferro, e pochi sbuffi che se ne staccano */
  lamaFuoco(a: Autore, da: number, finoA: number, c: THREE.Color, grande = 1, resta = 0.38) {
    const n = Math.max(1, Math.round((finoA - da) / 0.034)), k = grande * (0.7 + 0.3 * this.cresce); let q0: Punto | null = null, fatti = 0;
    for (let i = 0; i < n; i++) this.k.tra(da + i * 0.034, () => { const q = this.sulla(a, 0.8); if (q0) { fatti += this.nastro(q0, q, 0.44 * k, resta * caso(0.9, 1.1), c, fatti); if (i % 3 === 0) this.boato(q.x, q.y, q.z, caso(0.26, 0.36) * k, caso(0.3, 0.45), c, 0.7, 0, 0.02, [0, 0.9, 0]); } q0 = q; });
  }
  /** un anello di sbuffi che corre via dal centro, basso davanti e alto dietro: il corpo si vede sempre */
  anello(x: number, y: number, z: number, quanti: number, r0: number, v: number, grande: number, c: readonly THREE.Color[], fumo: number, gira = 0) { const n = this.quanti(quanti); for (let i = 0; i < n; i++) { const b = ((i + caso(-0.3, 0.3)) / n) * 6.283, dx = Math.sin(b), dz = Math.cos(b), giu = this.davanti(dx, dz) || dz * this.k.destra.x - dx * this.k.destra.z > 0.3, terra = POLVERI.has(c[i % c.length]!), w = terra ? v : v * 0.6; /* il fuoco resta raccolto, la terra corre */ if (!terra && (giu || i % 2)) { /* a terra il fuoco è fiamma, non palla */ const d = r0 + w * caso(0.12, 0.3); this.vampa(x + dx * d, y - 0.08, z + dz * d, grande * (giu ? 1.3 : 2.1) * caso(0.8, 1.2), caso(0.5, 0.75), c[i % c.length]!, 0.6, 0.3, caso(0, 0.06)); continue; } this.boato(x + dx * r0, y + (giu ? 0.22 : 0.5), z + dz * r0, grande * (giu ? 0.42 : 1.1) * caso(0.8, 1.2), caso(0.75, 1.15), c[i % c.length], fumo, 0, caso(0, 0.05), [dx * w + dz * gira, 0.45, dz * w - dx * gira]); } }
  /** fiamme alte in fila, una dopo l'altra */
  private fila(x: number, y: number, z: number, dir: number, quante: number, da: number, passo: number, alta: number, tempo: number, c: readonly THREE.Color[], fumo = 0.7) { const s = Math.sin(dir), k = Math.cos(dir); for (let i = 0; i < quante; i++) { const d = da + i * passo, px = x + s * d + k * caso(-0.25, 0.25), pz = z + k * d - s * caso(-0.25, 0.25), py = this.k.altezza(px, pz); void y; this.vampa(px, py, pz, alta * (1 - i * 0.07) * caso(0.85, 1.15), caso(0.8, 1.1), c[i % c.length], fumo, 0.25, i * tempo); this.vampa(px + k * 0.3, py, pz - s * 0.3, alta * 0.62, 0.8, c[(i + 1) % c.length], fumo, 0.25, i * tempo + 0.05); if (i % 2 === 0) this.boato(px, py + 0.55, pz, alta * 0.4, 0.8, c[(i + 1) % c.length], fumo, 2, i * tempo, [s * 2, 1.1, k * 2]); } }

  // ---------------------------------------------------------------- Via della Lama
  ruota(a: Autore, durata: number) {
    const r = this.cresce, n = Math.round((durata * 0.74) / 0.038); this.basso(a, 8, T.terra, 1);
    let prima = NaN, conto = 0, fatti = 0, ultimo: Punto | null = null; // fra un fotogramma e l'altro la punta fa anche un quarto di giro: l'arco si riempie a pezzi corti di una striscia di fuoco sola
    for (let i = 0; i < n; i++) this.k.tra(durata * 0.14 + i * 0.038, () => { const { x, y, z } = a.pos, q = this.sulla(a, 1), ora = Math.atan2(q.x - x, q.z - z), salto = Number.isNaN(prima) ? 0 : Math.atan2(Math.sin(ora - prima), Math.cos(ora - prima)), pezzi = Math.max(1, Math.min(6, Math.round(Math.abs(salto) / 0.3)));
      for (let w = 1; w <= pezzi; w++) { const b = ora - salto * (1 - w / pezzi), s = Math.sin(b), c = Math.cos(b), verso = c * this.k.destra.x - s * this.k.destra.z, giu = Math.min(1, Math.max(0, verso * 2)), R = 2.2; conto++; /* davanti a chi guarda la striscia passa bassa: il corpo resta in vista */
        const p: Punto = { x: x + s * R, y: y + Math.max(0.6, q.y - y - 0.1) * (1 - giu) + 0.42 * giu, z: z + c * R }; if (ultimo) { fatti += this.nastro(ultimo, p, (0.85 - 0.4 * giu) * r, caso(0.42, 0.52), T.fuoco, fatti); this.nastro({ x: ultimo.x - s * 0.35, y: ultimo.y - 0.1, z: ultimo.z - c * 0.35 }, { x: p.x - s * 0.35, y: p.y - 0.1, z: p.z - c * 0.35 }, (0.5 - 0.25 * giu) * r, 0.34, T.oro, fatti + 5); } ultimo = p; } prima = ora; });
    for (let g = 0; g < 3; g++) this.k.tra(durata * (0.27 + g * 0.27), () => { const { x, y, z } = a.pos, u = g === 2; this.anello(x, y, z, u ? 18 : 7, u ? 1.6 : 1.9, u ? 6.5 : 3.4, (u ? 0.95 : 0.7) * r, u ? [T.fuoco, T.terra, T.brace] : [T.terra], u ? 0.8 : 1, 3); if (!u) return; this.raggiera(x, y + 0.9, z, 18, 3.6 * r, 0.12 * r, 0.5, [T.chiaro, T.oro], 0, 0.05, 0, -0.1); this.boato(x, y + 1.3, z, 3 * r, 1.4, T.nero, 1, 2, 0.12, [0, 0.9, 0]); this.braci(x, y + 0.8, z, 26, 8, T.oro); });
  }
  /** la partenza: la terra scoppia alle spalle; poi una coda di fuoco dietro la corsa */
  carica(a: Autore, via: number, schianto: number) {
    const r = this.cresce; this.k.tra(via * 0.8, () => { const { x, y, z } = a.pos, s = Math.sin(a.dir), c = Math.cos(a.dir); for (let i = 0; i < 8; i++) this.boato(x - s * 0.4, y + 0.4, z - c * 0.4, caso(0.6, 1) * r, caso(0.6, 0.9), i % 3 ? T.terra : T.fuoco, 0.9, 0, i * 0.01, [-s * caso(2, 6) + c * caso(-2.5, 2.5), caso(0.3, 1.4), -c * caso(2, 6) - s * caso(-2.5, 2.5)]); this.raggiera(x, y + 0.9, z, 9, 2.4 * r, 0.1, 0.35, [T.oro], 0, 0.03); });
    let px = NaN, pz = 0, conto = 0, fatti = 0; const n = Math.round((schianto - via * 0.8) / 0.03); for (let i = 0; i < n; i++) this.k.tra(via * 0.8 + i * 0.03, () => { const { x, y, z } = a.pos, s = Math.sin(a.dir), c = Math.cos(a.dir), d = Number.isNaN(px) ? 0 : Math.hypot(x - px, z - pz), sp = [0.42, -0.42, 0.1] as const, alti = [1.25, 0.7, 1.55] as const; conto++; /* tre strisce di fuoco dietro le spalle e i fianchi, lunghe quanto la strada fatta, e fiamme basse dove è passato */
      if (d > 0.03) for (let q = 0; q < 2; q++) { const l = sp[q]!, h = y + alti[q]! + Math.sin(fatti * 2.2 + q * 2) * 0.12, k = 0.36 * r; this.nastro({ x: x - s * (0.75 + d) + c * l, y: h, z: z - c * (0.75 + d) - s * l }, { x: x - s * 0.75 + c * l, y: h, z: z - c * 0.75 - s * l }, k, caso(0.34, 0.44), q === 2 ? T.oro : q ? T.brace : T.fuoco, fatti + q * 4); } fatti += d;
      if (conto % 2 === 0) this.vampa(x - s * 0.9 + c * caso(-0.5, 0.5), y - 0.05, z - c * 0.9 - s * caso(-0.5, 0.5), caso(0.8, 1.2) * r, caso(0.5, 0.75), T.fuoco, 0.5, 0.2);
      if (conto % 2) { const w = conto % 3, b = caso(0, 6.28), o = Math.cos(b) * 0.75, h = 1.1 + Math.sin(b) * 0.75; this.ago(x + s * 1.2 + c * o, y + h, z + c * 1.2 - s * o, -s + c * o * 0.25, (h - 1.1) * 0.25, -c - s * o * 0.25, caso(0.7, 1.2) * r, 0.018, 0.14, w ? T.oro : T.chiaro); } px = x; pz = z; });
  }
  schianto(a: Autore, x: number, y: number, z: number) {
    const r = this.cresce, s = Math.sin(a.dir), c = Math.cos(a.dir); this.impatto(x, y, z, 1.35 * r, T.fuoco, T.oro, T.nero, 0.6); this.fila(x, y, z, a.dir, 4, 0.4, 0.75, 2.1 * r, 0.05, [T.fuoco, T.oro]);
    for (let i = 0; i < 12; i++) { const b = a.dir + caso(-1.2, 1.2), k = caso(3, 8); if (i % 3 === 1) { const m = caso(0.6, 1.9), fx = x + Math.sin(b) * m, fz = z + Math.cos(b) * m; this.vampa(fx, this.k.altezza(fx, fz) - 0.05, fz, caso(1.1, 1.8) * r, caso(0.8, 1.1), T.fuoco, 0.5, 0.2, m * 0.05); continue; } this.boato(x + s * 0.3, this.k.altezza(x, z) + 0.4, z + c * 0.3, caso(0.7, 1.2) * r, caso(0.7, 1.1), i % 3 ? T.brace : T.terra, 0.95, 0, 0.02, [Math.sin(b) * k, 0.7, Math.cos(b) * k]); }
  }
  /** Fendente del Sole: il fuoco gli sale attorno, la lama lo porta in alto, la terra davanti si apre in una fila di fiamme */
  sole(a: Autore, durata: number) {
    const r = this.cresce; for (let g = 0; g < 3; g++) this.k.tra(g * durata * 0.11, () => { const { x, y, z } = a.pos; for (let i = 0; i < 7; i++) { const b = (i / 7) * 6.283 + g * 0.5, dx = Math.sin(b), dz = Math.cos(b); if (this.davanti(dx, dz)) continue; /* davanti ai piedi restavano fiammelle piccole e staccate */ this.vampa(x + dx * 1.15, y - 0.05, z + dz * 1.15, (1.7 + g * 0.45) * r, caso(0.55, 0.8), i % 2 ? T.fuoco : T.brace, 0.6, 0.2, i * 0.012); } });
    this.lamaFuoco(a, durata * 0.2, durata * 0.52, T.fuoco, 1.3);
  }
  soleCade(a: Autore, x: number, z: number, m: Punto) {
    const r = this.cresce, y = this.k.altezza(x, z), g = this.k.grado(); this.impatto(m.x, m.y, m.z, 1.45 * r, T.fuoco, T.oro, T.nero, 0.6); this.fila(x, y, z, a.dir, 6 + (g >= 3 ? 1 : 0), 0.3, 0.85, 3.3 * r, 0.045, [T.fuoco, T.oro, T.brace]); if (g >= 4) for (const l of [-0.6, 0.6]) this.fila(x, y, z, a.dir + l, 4, 0.8, 0.9, 1.9 * r, 0.06, [T.brace, T.fuoco]);
    this.anello(x, y, z, 14, 0.7, 5, 1 * r, [T.terra, T.fuoco, T.terra], 1); this.boato(m.x, y + 2.2, m.z, 3.2 * r, 1.5, T.nero, 1, 2, 0.16, [0, 1.3, 0]); this.vampa(m.x, y, m.z, (5.5 * r) * 0.8, 0.6, T.oro, 0.35, 0.25);
  }
  /** Affondo Ruggente: due artigliate, il taglio stesso prende fuoco */
  artigliata(a: Autore, x: number, y: number, z: number, due: boolean) {
    const r = this.cresce, D = this.k.destra, l = due ? -1 : 1, k = (due ? 1.1 : 0.85) * r; /* il taglio non è una riga di fuoco disegnata: dove passa il ferro saltano scintille e il fuoco esce a sbuffi, uno dopo l'altro lungo il taglio */
    for (let i = 0; i < 5; i++) { const e = (i / 4) * 2 - 1, px = x + D.x * e * 0.62 * k, py = y + l * e * 0.55 * k, pz = z + D.z * e * 0.62 * k; this.boato(px, py, pz, (0.42 + 0.25 * (1 - Math.abs(e))) * k, 0.55, i % 2 ? T.brace : T.fuoco, 0.6, 2, i * 0.014, [Math.sin(a.dir) * 2.4, 0.5, Math.cos(a.dir) * 2.4]); this.k.scintille(px, py, pz, a.dir, 5, this.accesa(T.oro), 0.9, 8); }
    if (due) { this.impatto(x, y, z, 1.15 * r, T.fuoco, T.oro, T.nero, 0.6); this.fila(a.pos.x, a.pos.y, a.pos.z, a.dir, 4, 1.3, 0.85, 1.9 * r, 0.04, [T.fuoco, T.brace]); } else { this.palla(x, y, z, 0.9 * k, 0.26, T.fuoco, 0, 0, [0, 0, 0], 1); this.raggiera(x, y, z, 9, 1.9 * k, 0.09, 0.35, [T.oro, T.fuoco], 0, 0.03); }
  }
  /** Furia: tre vampate che crescono dietro le spalle, poi lo scoppio. Il fuoco rosso sta addosso, a terra corre solo polvere */
  furia(a: Autore, passo: number) {
    const r = this.cresce, { x, y, z } = a.pos, D = this.k.destra, dx = D.z * 0.55, dz = -D.x * 0.55, k = 0.8 + passo * 0.28; for (let i = -2; i <= 2; i++) this.vampa(x + dx + D.x * i * 0.32, y, z + dz + D.z * i * 0.32, (2.3 - Math.abs(i) * 0.4) * k * r, caso(0.6, 0.9), i % 2 ? T.sangue : T.brace, 0.75, 0.2, Math.abs(i) * 0.02);
    if (passo < 3) { this.boato(x + dx, y + 1, z + dz, 1.1 * k * r, 0.6, T.brace, 1, 2); return; }
    this.palla(x + dx, y + 1.1, z + dz, 2 * r, 0.36, T.brace, 0, 0, [0, 0, 0], 1); this.boato(x + dx, y + 1.1, z + dz, 2.5 * r, 1.1, T.brace, 1, 2, 0, [0, 0.8, 0]); this.raggiera(x + dx, y + 1.1, z + dz, 16, 3 * r, 0.12 * r, 0.55, [T.fuoco, T.brace], 0, 0.05); this.anello(x, y, z, 14, 0.6, 5, 0.95 * r, [T.terra], 1); this.braci(x, y + 1, z, 24, 6, T.brace, 1);
  }
  /** Lama Ardente: la mano corre sul ferro e il fuoco la segue; alla punta scoppia */
  arde(a: Autore, durata: number) {
    const r = this.cresce; const n = 26, ora = (k: number) => durata * (0.14 + k * 0.029); /* fiammelle corte che nascono sul ferro in ogni istante: dove va la lama vanno loro. Quelle lunghe restavano appese in aria dove la lama non c'era più */
    for (let k = 0; k < n; k++) this.k.tra(ora(k), () => { const fin = Math.min(1, 0.1 + k / 8); for (let i = 0; i < 3; i++) { const q = this.sulla(a, fin * (i + Math.random()) / 3); this.vampa(q.x, q.y - 0.08, q.z, caso(0.34, 0.52) * r, caso(0.2, 0.3), i % 2 ? T.brace : T.fuoco, 0.4, 0.5); } if (k % 4 === 0) { const q = this.sulla(a, fin); this.boato(q.x, q.y, q.z, 0.3 * r, 0.45, T.brace, 0.9, 0, 0, [0, 1.1, 0]); } });
    this.k.tra(durata * 0.364, () => { const q = this.sulla(a, 0.9); for (let i = 1; i <= 6; i++) { const f = this.sulla(a, i / 6); this.vampa(f.x, f.y - 0.1, f.z, caso(0.55, 0.8) * r, caso(0.3, 0.42), i % 2 ? T.fuoco : T.brace, 0.55, 0.4); } this.braci(q.x, q.y, q.z, 18, 3.2, T.brace, 1); this.basso(a, 9, T.terra, 1); }); /* la lama tutta accesa: niente scoppio né nuvola, finivano sopra la testa dove sta il nome */ this.lamaFuoco(a, durata * 0.42, durata * 0.62, T.brace, 0.5, 0.2);
  }

  // ---------------------------------------------------------------- Via dello Scudo
  spacca(a: Autore, x: number, y: number, z: number) {
    const r = this.cresce, s = Math.sin(a.dir), c = Math.cos(a.dir), terra = this.k.altezza(x, z); /* ferro contro ferro: un lampo breve, faville e polvere. La palla di fuoco tonda pareva un batuffolo arancione (29/12) */ this.palla(x, y, z, 0.55 * r, 0.14, T.oro, 0, 0, [0, 0, 0], 1); this.raggiera(x, y, z, 16, 2.5 * r, 0.045 * r, 0.4, [T.oro, T.bronzo], 0, 0.05); this.braci(x, y, z, 24, 6 * r, T.oro); this.boato(x, terra + 0.5, z, 1.5 * r, 1.2, T.terra, 0.85, 2, 0.05, [s * 1.4, 0.6, c * 1.4]); this.k.lampo(x, y + 0.5, z, T.oro, 6 * r, 0.25);
    for (let i = 0; i < 14; i++) { const b = a.dir + caso(-1, 1), v = caso(2.5, 7); this.boato(x + s * 0.2, terra + 0.35, z + c * 0.2, caso(0.45, 1) * r, caso(0.6, 1.1), i % 5 ? T.terra : T.fuoco, 0.8, 0, 0.02, [Math.sin(b) * v, caso(0.4, 1.6), Math.cos(b) * v]); }
  }
  /** l'Urlo: la voce è aria. Tre ondate di polvere si aprono in cerchio e davanti a lui il vento spazza la terra; niente fuoco dalla bocca, pareva un drago dei cartoni */
  urlo(a: Autore, dir: number, giu: number) {
    const r = this.cresce, { x, y, z } = a.pos; this.k.lampo(x + Math.sin(dir), y + 1.4, z + Math.cos(dir), T.oro, 3, 0.25);
    for (let g = 0; g < 3; g++) this.k.tra(g * 0.13, () => { const p = a.pos; this.anello(p.x, p.y, p.z, 16, 1 + g * 0.3, 7.5 - g * 1.2, (1.15 - g * 0.12) * r, [T.terra], 1);
      for (let i = 0; i < 7; i++) { const b = dir + caso(-0.42, 0.42), v = caso(6, 11), m = caso(0.7, 1.3), fx = p.x + Math.sin(b) * m, fz = p.z + Math.cos(b) * m; this.boato(fx, this.k.altezza(fx, fz) + 0.35, fz, caso(0.55, 0.95) * r, caso(0.6, 0.95), T.terra, 0.9, 0, i * 0.012, [Math.sin(b) * v, 0.5 - giu * 0.3, Math.cos(b) * v]); }
      this.braci(p.x + Math.sin(dir) * 0.8, p.y + 0.5, p.z + Math.cos(dir) * 0.8, 6, 5, T.oro, 0.5); });
  }
  pestone(x: number, y: number, z: number) {
    const r = this.cresce; this.palla(x, y + 0.3, z, 2.2 * r, 0.32, T.oro, 0, 0, [0, 0, 0], 1); this.anello(x, y, z, 18, 0.8, 8, 1.45 * r, [T.terra], 1); this.anello(x, y, z, 12, 0.6, 3.6, 0.95 * r, [T.fuoco, T.brace], 0.85); this.raggiera(x, y + 0.2, z, 16, 3.4 * r, 0.13 * r, 0.5, [T.chiaro, T.oro], 0, 0.04, 0, 0.02);
    for (let i = 0; i < 9; i++) { const b = i * 0.698 + 0.2, d = caso(1.6, 3), px = x + Math.sin(b) * d, pz = z + Math.cos(b) * d; this.vampa(px, this.k.altezza(px, pz), pz, caso(1.1, 1.9) * r * (this.davanti(px - x, pz - z) ? 0.5 : 1), caso(0.7, 1), i % 2 ? T.fuoco : T.oro, 0.7, 0.2, d * 0.05); } this.boato(x, y + 1.6, z, 3.2 * r, 1.5, T.terra, 1, 2, 0.1, [0, 1, 0]);
  }
  /** Pelle di Bronzo: il metallo si salda addosso con un colpo di luce */
  bronzo(a: Autore, durata: number) {
    const r = this.cresce, D = this.k.destra; this.avvolge(a, durata * 0.46, 1.7, [T.bronzo, T.oro], 1.15, 0.2 * r, 0.5, durata * 0.05);
    this.k.tra(durata * 0.52, () => { const { x, y, z } = a.pos, dx = D.z * 0.5, dz = -D.x * 0.5; this.palla(x + dx, y + 1.1, z + dz, 1.9 * r, 0.34, T.oro, 0, 0, [0, 0, 0], 1); for (let i = -1; i <= 1; i++) this.vampa(x + dx + D.x * i * 0.42, y, z + dz + D.z * i * 0.42, (2.1 - Math.abs(i) * 0.5) * r, 0.7, i ? T.bronzo : T.oro, 0.6, 0.2, Math.abs(i) * 0.03); this.braci(x, y + 1, z, 20, 3.5, T.oro, 1); this.raggiera(x + dx, y + 1.1, z + dz, 14, 2.7 * r, 0.11 * r, 0.5, [T.chiaro, T.oro], 0, 0.05); this.anello(x, y, z, 12, 0.6, 4.6, 0.9 * r, [T.terra], 1); });
  }
  /** Spirito Indomito: la linfa sale dalla terra e gli brucia verde dietro le spalle */
  spirito(a: Autore, durata: number) {
    const r = this.cresce, D = this.k.destra; for (let g = 0; g < 4; g++) this.k.tra(durata * (0.12 + g * 0.13), () => { const { x, y, z } = a.pos; for (let i = 0; i < 6; i++) { const b = (i / 6) * 6.283 + g * 0.5, dx = Math.sin(b), dz = Math.cos(b), giu = this.davanti(dx, dz); this.vampa(x + dx * 1.1, y, z + dz * 1.1, (giu ? 0.55 : 1.1 + g * 0.3) * r, caso(0.55, 0.8), i % 3 ? T.vita : T.foglia, 0.5, 0.2, i * 0.015); } });
    // la forza striscia a terra verso la spada piantata: rivoli di fiamma verde vera, non radici disegnate
    for (let i = 0; i < 6; i++) { let prima: Punto | null = null, fatti = 0; for (let g = 0; g <= 8; g++) this.k.tra(durata * (0.05 + g * 0.06 + (i % 3) * 0.02), () => { const { x, z } = a.pos, u = g / 8, b = i * 1.047 + u * 1.5 + Math.sin(g * 1.3 + i * 2) * 0.16, q = (2.7 - 2.3 * u) * r, px = x + Math.sin(b) * q, pz = z + Math.cos(b) * q, ora = { x: px, y: this.k.altezza(px, pz) + 0.12, z: pz }; if (prima) fatti += this.nastro(prima, ora, (0.16 + 0.12 * u) * r, 0.6, i % 2 ? T.foglia : T.vita, fatti); prima = ora; }); } // sei rivoli che si avvitano verso di lui, ognuno un pezzo solo
    this.k.tra(durata * 0.671, () => { const { x, y, z } = a.pos, dx = D.z * 0.5, dz = -D.x * 0.5; this.palla(x + dx, y + 1.1, z + dz, 2 * r, 0.36, T.vita, 0, 0, [0, 0, 0], 1); this.boato(x + dx, y + 1.2, z + dz, 2.3 * r, 1.1, T.vita, 0.6, 2, 0, [0, 0.9, 0]); for (let i = -2; i <= 2; i++) this.vampa(x + dx + D.x * i * 0.38, y, z + dz + D.z * i * 0.38, (3.2 - Math.abs(i) * 0.55) * r, 1.05, i % 2 ? T.foglia : T.vita, 0.6, 0.2, Math.abs(i) * 0.03); this.raggiera(x + dx, y + 1.1, z + dz, 14, 2.8 * r, 0.11 * r, 0.55, [T.foglia, T.vita], 0, 0.05); this.anello(x, y, z, 12, 0.6, 4.4, 0.85 * r, [T.vita], 0.8); this.vampa(x, y, z, (4.5 * r) * 0.8, 0.8, T.vita, 0.35, 0.25); });
  }
}
