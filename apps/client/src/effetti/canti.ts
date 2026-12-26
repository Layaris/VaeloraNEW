// Le cose che si fanno stando fermi cinque secondi (packages/sim/src/giocatore/canto.ts): tornare al Borgo, andare a un luogo segnato, rialzare un compagno, chiamare il gruppo.
// La luce cresce insieme al tempo che passa: da lontano si capisce a che punto è, e chi vuole interrompere lo vede. Arrivata in fondo si apre di colpo; interrotta, si spegne in un soffio di fumo.
//   ritorno, segnalibro   un cerchio azzurro che si stringe, faville che salgono a spirale, una colonna sempre più alta; alla fine la persona se ne va nella colonna
//   rialza                sopra chi è a terra: una luce d'oro che batte due volte al ritmo delle mani; alla fine il petto si apre in un fiore di raggi
//   richiamo              un filo di sole che sale dal pugno alzato, onde d'oro che corrono via dai piedi ogni battito; alla fine un anello largo dieci metri
// Niente rosso a terra: vicino al suolo il rosso vuol dire pericolo. Lo spazio sopra la testa resta libero per il nome: la colonna è un velo e sta dietro.
import * as THREE from 'three';
import type { Autore } from './abilita.ts';
import { Arte, caso, type Portatore } from './arte.ts';
import { BRACE, FILO } from './particelle.ts';
import { AUREOLA, COLONNA } from './sagome.ts';

const C = (r: number, g: number, b: number) => new THREE.Color(r, g, b);
const T = { cielo: C(0.20, 0.55, 1.0), cieloScuro: C(0.03, 0.10, 0.34), chiaro: C(0.80, 0.94, 1.08), oro: C(1.0, 0.62, 0.16), oroScuro: C(0.34, 0.15, 0.02), caldo: C(1.05, 0.86, 0.50) };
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
    if (id === 'rialza') { if (c.giu) this.rialza(c, u); else if (this.tocca(id, true, 0.12)) this.mani(p.a, u); } else if (id === 'richiamo') this.richiamo(p.a, c, u); else this.ritorno(c, u);
  }
  /** vero una volta ogni `sec` da quando il canto è cominciato, a partire da `dopo` */
  private batte(c: Corso, sec: number, dopo = 0) { const n = Math.floor((this.ora - c.da - dopo) / sec) + 1; if (n <= c.battito) return false; c.battito = n; return true; }
  private onda(x: number, y: number, z: number, da: number, a: number, durata: number, c: THREE.Color, scura: THREE.Color, ritardo = 0) { this.k.forme.nasce('onda', { x, y: y + 0.05, z, raggio: da, raggioFinale: a, durata, colore: c, colore2: scura, ritardo }); }
  private comincia(id: string, c: Corso) {
    if (id === 'rialza') { if (c.giu) this.disco(c.x, c.z, 1.5, 1.2, T.oro, T.oroScuro); return; } const [a, b] = id === 'richiamo' ? [T.oro, T.oroScuro] : [T.cielo, T.cieloScuro]; this.disco(c.x, c.z, 1.7, 1, a, b); this.onda(c.x, c.y, c.z, 2.2, 0.8, 0.6, a, b);
  }
  private ritorno(c: Corso, u: number) {
    const { x, y, z } = c;
    const r = 1.15 - 0.35 * u; if (this.batte(c, 0.98)) this.avvisa?.('canto_luce', c, 0.6 + 0.4 * u, SCALA[Math.min(4, c.battito - 1)]);
    if (this.tocca('ritorno', true, 0.05)) { const b = this.ora * (2.4 + 3.2 * u), v = 0.8 + 2.4 * u; for (const g of [0, Math.PI]) { const s = Math.sin(b + g), k = Math.cos(b + g); this.k.particelle.nasce({ x: x + s * r, y: y + 0.05, z: z + k * r, vx: k * 0.5, vy: v, vz: -s * 0.5, durata: caso(0.8, 1.15), colore: g ? T.chiaro : T.cielo, tipo: BRACE, grandezza: caso(0.05, 0.09) + 0.03 * u }); } if (Math.random() < 0.25 + 0.4 * u) { const g = caso(0, 6.28); this.filo(x + Math.sin(g) * r * 0.9, y + 0.1, z + Math.cos(g) * r * 0.9, 0, 2 + 3 * u, 0, 0.6, T.cielo, 0.035, 0.7); } }
    if (this.tocca('ritorno_velo', true, 0.3)) { this.k.particelle.nasce({ x, y, z, vx: 0, vy: 0, vz: 0, durata: 0.62, colore: T.cielo, tipo: COLONNA, grandezza: 0.9 + 0.5 * u, giro: 0.7 + 3.2 * u * u, peso: Math.random() }); this.onda(x, y, z, r * 1.5, r * 1.25, 0.5, T.cielo, T.cieloScuro); }
    if (this.tocca('ritorno_anello', true, 1 - 0.55 * u)) this.k.particelle.nasce({ x, y: y + 0.55, z, vx: 0, vy: 1.35 + 0.8 * u, vz: 0, durata: 1, colore: T.cielo, tipo: AUREOLA, grandezza: r * 1.7, peso: 0.6, freno: 0.045, giro: 1 });
  }
  private rialza(c: Corso, u: number) {
    const { x, z } = c, y = c.y; if (this.tocca('rialza_velo', true, 0.34)) { this.k.particelle.nasce({ x, y, z, vx: 0, vy: 0, vz: 0, durata: 0.72, colore: T.oro, tipo: COLONNA, grandezza: 1.25, giro: 0.45 + 0.75 * u, peso: Math.random() }); }
    if (this.batte(c, 1.3, 0.92)) { const k = 0.7 + 0.5 * u; this.avvisa?.('canto_cuore', c, 0.75 + 0.25 * u, 1 + 0.06 * (c.battito - 1)); this.raggi(x, y + 0.34, z, 1.15 * k, 0.45, T.caldo, 12); this.onda(x, y, z, 0.3, 1.2 * k, 0.5, T.caldo, T.oro); this.onda(x, y, z, 0.4, 2.1 * k, 0.65, T.oro, T.oroScuro); this.k.lampo(x, y + 0.9, z, T.caldo, 1.6 * k, 0.4); this.brilla(x, y + 0.4, z, 8, T.oro, 0.7, 1.3); }
    if (this.tocca('rialza_faville', true, 0.09)) { const b = caso(0, 6.28), d = caso(0.2, 0.95); this.k.particelle.nasce({ x: x + Math.sin(b) * d, y: y + 0.05, z: z + Math.cos(b) * d, vx: 0, vy: caso(0.4, 0.8 + u), vz: 0, durata: caso(0.7, 1.2), colore: Math.random() < 0.4 ? T.caldo : T.oro, tipo: BRACE, grandezza: caso(0.04, 0.085) }); }
  }
  /** dalle mani di chi aiuta: poche faville calde, il resto sta sul compagno */
  private mani(a: Autore, u: number) { const s = Math.sin(a.dir), k = Math.cos(a.dir), p = a.pos; this.k.particelle.nasce({ x: p.x + s * 0.45 + caso(-0.12, 0.12), y: p.y + caso(0.25, 0.4), z: p.z + k * 0.45 + caso(-0.12, 0.12), vx: s * 0.3, vy: caso(0.05, 0.4), vz: k * 0.3, durata: caso(0.35, 0.6), colore: T.caldo, tipo: BRACE, grandezza: 0.04 + 0.03 * u }); }
  private richiamo(a: Autore, c: Corso, u: number) {
    const { x, y, z } = c, s = Math.sin(a.dir), k = Math.cos(a.dir), px = x - k * 0.17 + s * 0.05, pz = z + s * 0.17 + k * 0.05, py = y + 2.12;      // il pugno destro, alzato
    if (this.ora - c.da > 0.4 && this.tocca('richiamo', true, 0.1)) { this.k.particelle.nasce({ x: px, y: py, z: pz, vx: 0, vy: 9, vz: 0, durata: 0.55, colore: T.oro, tipo: FILO, grandezza: 0.05 + 0.04 * u, giro: 1.6 + 2 * u }); this.k.particelle.nasce({ x: px, y: py + 0.05, z: pz, vx: 0, vy: 0, vz: 0, durata: 0.22, colore: T.caldo, tipo: BRACE, grandezza: 0.22 + 0.16 * u, giro: 0 }); }
    if (this.batte(c, 1.2, 0.45)) { if (c.battito === 1 || c.battito === 3) this.avvisa?.('canto_corno', c, 1, c.battito === 3 ? 1.335 : 1); this.onda(x, y, z, 0.5, 3 + 2.6 * u, 0.95, T.oro, T.oroScuro); this.onda(x, y, z, 0.4, 2 + 1.8 * u, 0.8, T.caldo, T.oro, 0.12); this.raggi(px, py + 0.05, pz, 0.9 + 0.5 * u, 0.4, T.caldo, 10); this.k.lampo(px, py, pz, T.oro, 1.8, 0.4); }
    if (this.tocca('richiamo_bordo', true, 0.4)) this.onda(x, y, z, 1.5 + 0.4 * u, 1.7 + 0.5 * u, 0.6, T.oro, T.oroScuro);
  }
  private finisce(id: string, c: Corso, riuscito: boolean, a: Autore) {
    const { x, y, z } = c, luce = id === 'ritorno' || id === 'segnalibro'; if (!riuscito) { if (id !== 'rialza' || c.giu) this.fumo(x, y, z, 6, 0.6, 0.6, luce ? T.cieloScuro : T.oroScuro, 1.1); return; }
    this.avvisa?.(luce ? 'canto_luce_via' : id === 'rialza' ? 'canto_cuore' : 'canto_corno_via', c, luce || id !== 'rialza' ? 1 : c.giu ? 1 : 0, 1);
    if (luce) { this.partito = this.ora; this.colonna(x, y, z, 1.5, 7.5, 0.75, T.cielo); this.colonna(x, y, z, 0.7, 8.5, 0.6, T.chiaro); this.raggi(x, y + 1.1, z, 2.6, 0.45, T.chiaro, 16); this.onda(x, y, z, 0.6, 3.4, 0.7, T.cielo, T.cieloScuro); for (let i = this.quanti(22); i > 0; i--) { const b = caso(0, 6.28), d = caso(0.1, 0.7); this.filo(x + Math.sin(b) * d, y + caso(0.1, 1.6), z + Math.cos(b) * d, 0, caso(5, 11), 0, caso(0.4, 0.8), i % 3 ? T.cielo : T.chiaro, 0.05, 1.4); } this.k.lampo(x, y + 1.4, z, T.chiaro, 4, 0.5); if (a.mio) { const p = a.pos; if (Math.hypot(p.x - x, p.z - z) > 3) this.arriva(p.x, p.y, p.z); } }
    else if (id === 'rialza') { if (!c.giu) return; this.colonna(x, y, z, 1.3, 4, 0.8, T.oro); this.raggi(x, y + 0.9, z, 2.7, 0.5, T.caldo, 18); this.raggi(x, y + 0.9, z, 1.7, 0.42, T.oro, 9, 0.04, true); this.onda(x, y, z, 0.5, 3, 0.7, T.oro, T.oroScuro); this.brilla(x, y + 1, z, 18, T.caldo, 1, 1.8); this.k.lampo(x, y + 1.2, z, T.caldo, 4, 0.5); }
    else { for (const [r, d] of [[10, 0], [7, 0.1], [4.5, 0.2]] as const) this.onda(x, y, z, 0.8, r, 1.1 - d, d ? T.caldo : T.oro, T.oroScuro, d); this.raggi(x, y + 2.1, z, 2, 0.45, T.caldo, 18); this.colonna(x, y, z, 0.8, 9, 0.7, T.oro); this.k.lampo(x, y + 2, z, T.oro, 4.5, 0.5); }
  }
  /** chi stava tornando si trova di colpo altrove: la luce lo segue. Vale anche se l'avviso della fine arriva dopo il salto */
  saltato(x: number, y: number, z: number) { const p = this.io, m = p && this.corsi.get(p); if (this.ora - this.partito > 0.5 && !m?.has('ritorno') && !m?.has('segnalibro')) return false; this.arriva(x, y, z); this.avvisa?.('canto_luce_via', { x, y, z }, 1, 1); return true; }
  private partito = -9;
  /** dall'altra parte la stessa luce scende e lo lascia lì */
  arriva(x: number, y: number, z: number) { this.colonna(x, y, z, 1.3, 6, 0.7, T.cielo); this.onda(x, y, z, 2.6, 0.7, 0.5, T.cielo, T.cieloScuro); this.disco(x, z, 1.8, 0.9, T.cielo, T.cieloScuro); this.brilla(x, y + 1, z, 14, T.chiaro, 0.8, 1); }
  /** un orlo leggero addosso mentre la luce cresce */
  tiene(ha: (id: string) => boolean) { if (ha('ritorno') || ha('segnalibro')) return { colore: T.cielo, colore2: T.cieloScuro, forza: 0.26, gonfia: 0.012, grado: 0 }; if (ha('rialza') || ha('richiamo')) return { colore: T.oro, colore2: T.oroScuro, forza: 0.24, gonfia: 0.012, grado: 0 }; return null; }
}
