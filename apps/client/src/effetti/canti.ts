// Le cose che si fanno stando fermi cinque secondi (packages/sim/src/giocatore/canto.ts): tornare al Borgo, andare a un luogo segnato, rialzare un compagno, chiamare il gruppo.
// La luce cresce insieme al tempo che passa: da lontano si capisce a che punto è, e chi vuole interrompere lo vede. Arrivata in fondo si apre di colpo; interrotta, si spegne in un soffio di fumo.
// 27/12/2026: stesso fuoco e fumo simulati delle magie (docs/39), niente cerchi né colonne disegnate.
//   ritorno, segnalibro   due sbuffi azzurri che girano sempre più svelti e salgono, fiamme dietro le spalle; alla fine scoppia e la persona se ne va nella luce
//   rialza                sopra chi è a terra: il petto batte come un cuore d'oro, al ritmo delle mani; alla fine la luce si apre e lo tira su
//   richiamo              il pugno alzato brucia, a ogni battito il fuoco corre via dai piedi; alla fine corre fino a sei metri
//   salita                salire di livello: il fuoco d'oro gli gira attorno e scoppia dietro di lui
// Niente rosso a terra: vicino al suolo il rosso vuol dire pericolo. Lo spazio sopra la testa resta libero per il nome: quello che è grande sta dietro il corpo.
import * as THREE from 'three';
import type { Autore } from './abilita.ts';
import { Arte, caso, DEL_GRADO, type Portatore } from './arte.ts';
import { BRACE } from './particelle.ts';

const C = (r: number, g: number, b: number) => new THREE.Color(r, g, b);
const T = { azzurro: C(0.03, 0.17, 1.0), brace: C(1.0, 0.24, 0.02), cielo: C(0.07, 0.36, 1.0), cieloScuro: C(0.012, 0.03, 0.11), chiaro: C(0.80, 0.94, 1.08), oro: C(1.0, 0.31, 0.03), oroScuro: C(0.07, 0.038, 0.018), caldo: C(1.05, 0.86, 0.50) };
/** secondi: quanto dura (docs/02.5, 01.5, 06) */ export const CANTO = 5;
export const CANTI = ['ritorno', 'segnalibro', 'rialza', 'richiamo'] as const;
/** i cinque tocchi del ritorno: la scala pentatonica che sale */ const SCALA = [1, 1.122, 1.335, 1.498, 1.782];
interface Corso { da: number; x: number; y: number; z: number; giu: boolean; battito: number }

export class ArteCanti extends Arte {
  override readonly aure = CANTI; /** il suono: un tocco a ogni battito, sempre più alto; se il canto si rompe i tocchi si fermano da soli */ avvisa: ((id: string, dove: { x: number; y: number; z: number }, vol: number, tono: number) => void) | null = null; private corsi = new WeakMap<Portatore, Map<string, Corso>>();
  /** quanti battiti ha avuto ogni canto e dove è cominciato: serve anche dopo, quando la persona è già altrove */
  override aura(id: string, acceso: boolean) {
    const p = this.di; if (!p) return; let m = this.corsi.get(p); if (!m) { if (!acceso) return; this.corsi.set(p, (m = new Map())); } let c = m.get(id);
    if (acceso && !c) { const { x, y, z } = p.a.pos; m.set(id, (c = { da: this.ora, x, y, z, giu: !!p.a.giu, battito: 0 })); const q = c.giu ? p.a.steso?.() : null; if (q) { c.x = q.x; c.z = q.z; } this.comincia(id, c); }
    if (!c) return; const u = Math.min(1, (this.ora - c.da) / CANTO); if (acceso && c.giu) { const q = p.a.steso?.(); if (q) { c.x = q.x; c.z = q.z; } } if (!acceso) { m.delete(id); this.finisce(id, c, u > 0.94, p.a); return; }
    if (id === 'rialza') { if (c.giu) { this.giacente = { x: c.x, z: c.z, quando: this.ora }; this.rialza(c, u); } else if (this.tocca(id, true, 0.12)) this.mani(p.a, u); } else if (id === 'richiamo') this.richiamo(p.a, c, u); else this.ritorno(c, u);
  }
  /** vero una volta ogni `sec` da quando il canto è cominciato, a partire da `dopo` */
  private batte(c: Corso, sec: number, dopo = 0) { const n = Math.floor((this.ora - c.da - dopo) / sec) + 1; if (n <= c.battito) return false; c.battito = n; return true; }
  /** uno sbuffo che gira stretto attorno a un punto e sale: piccolo davanti, grande dietro, così la persona si vede sempre */
  private gira(x: number, y: number, z: number, b: number, r: number, su: number, grande: number, durata: number, c: THREE.Color, fumo = 0.3, verso = 1) { const dx = Math.sin(b), dz = Math.cos(b), giu = this.davanti(dx, dz); this.boato(x + dx * r, y + grande * (giu ? 0.12 : 0.42), z + dz * r, grande * (giu ? 0.5 : 1), durata, c, fumo, giu ? 0 : 2, 0, [dz * 2.4 * verso - dx * 0.7, su, -dx * 2.4 * verso - dz * 0.7]); }
  /** sbuffi che corrono via dai piedi: niente cerchi disegnati a terra */
  private corre(x: number, y: number, z: number, quanti: number, v: number, grande: number, c: readonly THREE.Color[], fumo: number) { const onda = v > 9, n = Math.max(12, this.quanti(quanti)), w = onda ? v : v * 0.6, g = onda ? grande : Math.max(0.55, grande * 1.1); /* tranne le onde vere, resta vicino e fitto: gli sbuffi si toccano finché svaniscono */ for (let i = 0; i < n; i++) { const b = ((i + caso(-0.2, 0.2)) / n) * 6.283, s = Math.sin(b), k = Math.cos(b); this.boato(x + s * 0.5, y + 0.26, z + k * 0.5, g * caso(0.85, 1.15) * (this.davanti(s, k) ? 0.75 : 1), onda ? caso(0.7, 1.05) : caso(0.5, 0.72), c[i % c.length], fumo, 0, caso(0, 0.05), [s * w, 0.35, k * w]); } }
  /** lo scoppio dietro il corpo, con gli aghi e un velo di luce che sale */
  private apre(x: number, y: number, z: number, h: number, r: number, c: THREE.Color, chiara: THREE.Color, scura: THREE.Color, alta: number) {
    const D = this.k.destra, dx = D.z * 0.5, dz = -D.x * 0.5; this.palla(x + dx, y + h, z + dz, 1.7 * r, 0.34, c, 0, 0, [0, 0, 0], 1); this.boato(x + dx, y + h, z + dz, 2.0 * r, 0.85, c, 0.65, 2, 0, [0, 0.8, 0]); this.boato(x + dx, y + h + 0.5, z + dz, 1.3 * r, 0.75, scura, 0.55, 2, 0.12, [0, 1.8, 0]); /* fumo leggero e breve: più grande restava una macchia marrone sopra la testa */
    this.raggiera(x + dx, y + h, z + dz, 15, 2.5 * r, 0.1 * r, 0.5, [c, chiara], 0, 0.05); this.vampa(x + dx, y - 0.1, z + dz, alta, 0.85, c, 0.35, 0.2); this.braci(x, y + h, z, 18, 4.5 * r, chiara, 0.9); this.k.lampo(x, y + h, z, c, 4.5 * r, 0.45);
  }
  private comincia(id: string, c: Corso) { if (id === 'rialza') { if (c.giu) this.corre(c.x, c.y, c.z, 7, 2, 0.45, [T.oro], 0.5); return; } this.corre(c.x, c.y, c.z, 8, 3, 0.5, id === 'richiamo' ? [T.oro, T.oroScuro] : [T.cielo, T.cieloScuro], 0.6); }
  private ritorno(c: Corso, u: number) {
    const { x, y, z } = c, r = 1.05 - 0.3 * u; if (this.batte(c, 0.98)) { this.avvisa?.('canto_luce', c, 0.6 + 0.4 * u, SCALA[Math.min(4, c.battito - 1)]); this.corre(x, y, z, 6 + c.battito, 2.4 + 1.6 * u, 0.4 + 0.2 * u, [T.cielo, T.cieloScuro], 0.6); this.raggiera(x, y + 1.05, z, 7 + c.battito, 0.75 + 0.35 * u, 0.04, 0.36, [T.cielo, T.chiaro], 0, 0.1, 1); this.k.lampo(x, y + 1, z, T.cielo, 1.2 + 1.8 * u, 0.4); }
    if (this.tocca('ritorno', true, 0.13 - 0.05 * u)) { const b = this.ora * (3 + 3.4 * u); for (const g of [0, 3.1416]) this.gira(x, y + 0.2 + ((this.ora * 0.9 + g) % 1) * (0.5 + 1.1 * u), z, b + g, r, 1 + 1.6 * u, 0.36 + 0.4 * u, caso(0.36, 0.5), g ? T.cielo : T.azzurro, 0.6); }
    if (this.tocca('ritorno_velo', true, 0.09)) { const g = caso(0, 6.28), d = caso(0.35, 0.95) * r; this.filo(x + Math.sin(g) * d, y + 0.1, z + Math.cos(g) * d, 0, 2 + 3.5 * u, 0, 0.55, Math.random() < 0.3 ? T.chiaro : T.cielo, 0.032, 0.6 + 0.6 * u); }
    if (this.tocca('ritorno_fiamma', true, 0.3)) { const D = this.k.destra; for (const l of [-0.42, 0.42]) this.vampa(x + D.z * 0.5 + D.x * l, y - 0.05, z - D.x * 0.5 + D.z * l, 0.8 + 1.3 * u, 0.62, l > 0 ? T.cielo : T.azzurro, 0.35, 0.2); }
  }
  private rialza(c: Corso, u: number) {
    const { x, z } = c, y = c.y;
    if (this.batte(c, 1.3, 0.92)) { const k = 0.7 + 0.5 * u; this.avvisa?.('canto_cuore', c, 0.75 + 0.25 * u, 1 + 0.06 * (c.battito - 1)); this.palla(x, y + 0.36, z, 0.95 * k, 0.4, T.oro, 0, 0, [0, 0, 0], 1); this.boato(x, y + 0.5, z, 1.15 * k, 0.8, T.oro, 0.3, 2, 0.03, [0, 0.9, 0]); this.raggiera(x, y + 0.36, z, 11, 1.7 * k, 0.07, 0.45, [T.oro, T.caldo], 0, 0.04, 0, 0.05); this.corre(x, y, z, 9, 3 * k, 0.45 * k, [T.oro, T.oroScuro], 0.5); this.braci(x, y + 0.4, z, 10, 2.6, T.caldo, 1.1); this.k.lampo(x, y + 0.9, z, T.caldo, 2.4 * k, 0.45); }
    if (this.tocca('rialza_velo', true, 0.17)) { const b = this.ora * 2.6; for (const g of [0, 3.1416]) { const s = Math.sin(b + g), k = Math.cos(b + g); this.boato(x + s * 0.75, y + 0.22, z + k * 0.75, 0.26 + 0.24 * u, 0.6, T.oro, 0.3, 0, 0, [k * 1.6 - s * 0.6, 0.8 + 0.9 * u, -s * 1.6 - k * 0.6]); } }
    if (this.tocca('rialza_faville', true, 0.09)) { const b = caso(0, 6.28), d = caso(0.2, 0.95); this.k.particelle.nasce({ x: x + Math.sin(b) * d, y: y + 0.05, z: z + Math.cos(b) * d, vx: 0, vy: caso(0.4, 0.8 + u), vz: 0, durata: caso(0.7, 1.2), colore: Math.random() < 0.4 ? T.caldo : T.oro, tipo: BRACE, grandezza: caso(0.04, 0.085) }); }
  }
  /** dalle mani di chi aiuta: un filo di luce calda, il resto sta sul compagno */
  private mani(a: Autore, u: number) { const p = a.pos, g = this.giacente, d = this.ora - g.quando < 0.5 ? Math.hypot(g.x - p.x, g.z - p.z) : 9, vero = d > 0.2 && d < 3.5, s = vero ? (g.x - p.x) / d : Math.sin(a.dir), k = vero ? (g.z - p.z) / d : Math.cos(a.dir), l = vero ? Math.max(0.3, d - 0.35) : 0.45, x = p.x + s * l + caso(-0.1, 0.1), y = p.y + caso(0.28, 0.4), z = p.z + k * l + caso(-0.1, 0.1); /* le mani stanno sul compagno, dovunque guardasse chi aiuta */ this.boato(x, y, z, 0.14 + 0.08 * u, 0.34, T.oro, 0.15, 0, 0, [s * 1.2, 0.4, k * 1.2]); this.k.particelle.nasce({ x, y, z, vx: s * 0.3, vy: caso(0.05, 0.4), vz: k * 0.3, durata: caso(0.35, 0.6), colore: T.caldo, tipo: BRACE, grandezza: 0.04 + 0.03 * u }); }
  private richiamo(a: Autore, c: Corso, u: number) {
    const { x, y, z } = c, s = Math.sin(a.dir), k = Math.cos(a.dir), px = x - k * 0.17 + s * 0.05, pz = z + s * 0.17 + k * 0.05, py = y + 2.12;      // il pugno destro, alzato
    if (this.ora - c.da > 0.4 && this.tocca('richiamo', true, 0.07)) { this.boato(px, py, pz, 0.17 + 0.16 * u, 0.3, T.oro, 0.3, 0, 0, [caso(-0.3, 0.3), 1.2, caso(-0.3, 0.3)]); if (Math.random() < 0.5) this.k.particelle.nasce({ x: px, y: py, z: pz, vx: caso(-0.5, 0.5), vy: caso(0.4, 1.4), vz: caso(-0.5, 0.5), durata: caso(0.4, 0.8), colore: T.caldo, tipo: BRACE, grandezza: caso(0.03, 0.06), peso: 1.2 }); }
    if (this.batte(c, 1.2, 0.45)) { if (c.battito === 1 || c.battito === 3) this.avvisa?.('canto_corno', c, 1, c.battito === 3 ? 1.335 : 1); this.palla(px, py, pz, 0.62 + 0.3 * u, 0.32, T.oro, 0, 0, [0, 0, 0], 1); this.raggiera(px, py, pz, 9, 1.1 + 0.8 * u, 0.055, 0.42, [T.oro, T.caldo], 0, 0.04); this.corre(x, y, z, 10 + 2 * c.battito, 6 + 5 * u, 0.6 + 0.25 * u, [T.oro, T.oroScuro, T.oro], 0.7); this.k.lampo(px, py, pz, T.oro, 2.4 + u, 0.45); }
    if (this.tocca('richiamo_bordo', true, 0.2)) this.gira(x, y + 0.25, z, this.ora * 4, 0.95, 1.1 + u, 0.3 + 0.22 * u, 0.55, T.oro, 0.5);
  }
  private finisce(id: string, c: Corso, riuscito: boolean, a: Autore) {
    const { x, y, z } = c, luce = id === 'ritorno' || id === 'segnalibro'; if (!riuscito) { if (id !== 'rialza' || c.giu) this.fumo(x, y, z, 6, 0.6, 0.6, luce ? T.cieloScuro : T.oroScuro, 1.1); return; }
    this.avvisa?.(luce ? 'canto_luce_via' : id === 'rialza' ? 'canto_cuore' : 'canto_corno_via', c, luce || id !== 'rialza' ? 1 : c.giu ? 1 : 0, 1);
    if (luce) { this.partito = this.ora; this.apre(x, y, z, 1.1, 1.25, T.cielo, T.chiaro, T.cieloScuro, 5.5); this.corre(x, y, z, 14, 6, 0.8, [T.cielo, T.cieloScuro], 0.7); for (let i = this.quanti(22); i > 0; i--) { const b = caso(0, 6.28), d = caso(0.1, 0.7); this.filo(x + Math.sin(b) * d, y + caso(0.1, 1.6), z + Math.cos(b) * d, 0, caso(5, 11), 0, caso(0.4, 0.8), i % 3 ? T.cielo : T.chiaro, 0.05, 1.4); } if (a.mio) { const p = a.pos; if (Math.hypot(p.x - x, p.z - z) > 3) this.arriva(p.x, p.y, p.z); } }
    else if (id === 'rialza') { if (!c.giu) return; this.apre(x, y, z, 0.8, 1.15, T.oro, T.caldo, T.oroScuro, 3.6); this.corre(x, y, z, 13, 5, 0.7, [T.oro, T.oroScuro], 0.6); this.brilla(x, y + 1, z, 18, T.caldo, 1, 1.8); }
    else { this.apre(x, y, z, 1.2, 1.3, T.oro, T.caldo, T.oroScuro, 4.5); this.palla(x - Math.cos(a.dir) * 0.17, y + 2.12, z + Math.sin(a.dir) * 0.17, 1.1, 0.4, T.caldo, 0, 0, [0, 0, 0], 1); for (const [v, d] of [[17, 0], [10, 0.09]] as const) this.k.tra(d, () => this.corre(x, y, z, 20, v, 1, [T.oro, T.oroScuro, T.oro], 0.75)); }
  }
  /** un libro d'arte riuscito: scoppia nel colore del grado appena preso */ letto(x: number, y: number, z: number) { this.apre(x, y, z, 1.25, 0.95, DEL_GRADO, T.caldo, T.oroScuro, 3.4); for (let i = 0; i < 6; i++) this.gira(x, y + 0.4 + i * 0.2, z, i * 1.9, 0.75, 1.1, 0.42, 0.6, DEL_GRADO, 0.35); }
  /** SALITA DI LIVELLO: il fuoco d'oro gli gira attorno dai piedi alle spalle, si stringe e scoppia dietro di lui. Vale per tutti quelli che si vedono; `dove` segue chi cammina */
  salita(dove: () => { x: number; y: number; z: number }) {
    const passi = 16, sec = 0.72; const q0 = dove(); this.corre(q0.x, q0.y, q0.z, 9, 3.2, 0.5, [T.oro, T.oroScuro], 0.7);
    for (let i = 0; i < passi; i++) this.k.tra((i / passi) * sec, () => { const { x, y, z } = dove(), u = i / passi; for (const g of [0, 3.1416]) this.gira(x, y + 0.15 + u * 1.25, z, u * 9.5 + g, 0.95 - 0.35 * u, 1.3, 0.42 + 0.3 * u, 0.46, i % 3 === 1 ? T.brace : T.oro, 0.5); if (i % 3 === 0) { const b = caso(0, 6.28); this.filo(x + Math.sin(b) * 0.6, y + 0.1, z + Math.cos(b) * 0.6, 0, 4, 0, 0.45, T.caldo, 0.04, 0.9); } });
    this.k.tra(sec, () => { const { x, y, z } = dove(); this.apre(x, y, z, 1.15, 1.35, T.oro, T.caldo, T.oroScuro, 4.4); this.corre(x, y, z, 16, 7, 0.85, [T.oro, T.oroScuro, T.brace], 0.75); });
    for (let i = 0; i < 6; i++) this.k.tra(sec + 0.1 + i * 0.16, () => { const { x, y, z } = dove(); this.brilla(x, y + 0.9, z, 5, T.caldo, 0.75, 1.4); });
  }
  /** chi stava tornando si trova di colpo altrove: la luce lo segue. Vale anche se l'avviso della fine arriva dopo il salto */
  saltato(x: number, y: number, z: number) { const p = this.io, m = p && this.corsi.get(p); if (this.ora - this.partito > 0.5 && !m?.has('ritorno') && !m?.has('segnalibro')) return false; this.arriva(x, y, z); this.avvisa?.('canto_luce_via', { x, y, z }, 1, 1); return true; }
  private partito = -9; /** il compagno a terra visto per ultimo */ private giacente = { x: 0, z: 0, quando: -9 };
  /** dall'altra parte la stessa luce scende e lo lascia lì */
  arriva(x: number, y: number, z: number) { const D = this.k.destra; this.vampa(x + D.z * 0.5, y - 0.1, z - D.x * 0.5, 4.5, 0.85, T.cielo, 0.35, 0.2); this.corre(x, y, z, 13, 4.5, 0.7, [T.cielo, T.cieloScuro], 0.6); this.boato(x + D.z * 0.5, y + 1, z - D.x * 0.5, 1.7, 1, T.cielo, 0.3, 2, 0, [0, 0.8, 0]); this.brilla(x, y + 1, z, 14, T.chiaro, 0.8, 1); this.k.lampo(x, y + 1, z, T.cielo, 3, 0.4); }
  /** un orlo leggero addosso mentre la luce cresce */
  tiene(ha: (id: string) => boolean) { if (ha('ritorno') || ha('segnalibro')) return { colore: T.cielo, colore2: T.cieloScuro, forza: 0.26, gonfia: 0.012, grado: 0 }; if (ha('rialza') || ha('richiamo')) return { colore: T.oro, colore2: T.oroScuro, forza: 0.24, gonfia: 0.012, grado: 0 }; return null; }
}
