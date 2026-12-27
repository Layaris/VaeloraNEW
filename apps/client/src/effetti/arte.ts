// Quello che le arti delle classi hanno in comune: fili di luce, tagli curvi, fumo, faville, scoppi, e il colore del GRADO messo sopra quello della Via.
// In fondo i pezzi del fuoco e del fumo simulati (magia.ts), gli stessi per tutte le classi.
import * as THREE from 'three';
import type { Autore, Mira } from './abilita.ts';
import type { Forme } from './forme.ts';
import { AGO, BOATO, PALLA, PENNACCHIO, TENDA, VELAME } from './magia.ts';
import { BRACE, CURVA, FILO, Particelle, POLVERE, type Spruzzo } from './particelle.ts';
import { AUREOLA, COLONNA, COMETA, LEGATO, PETALO, SCOPPIO } from './sagome.ts';
import { REGNO, VESTI } from './grado.ts';

/** segnaposto: chi lo usa prende il colore del grado (bronzo, argento, oro, regno) */ export const DEL_GRADO = new THREE.Color(0.85, 1, 1.1);
/** i colori che sono terra e non fuoco: il loro sbuffo è polvere vera */ export const POLVERI = new Set<THREE.Color>(); export const polvere = (r: number, g: number, b: number) => { const c = new THREE.Color(r, g, b); POLVERI.add(c); return c; };
export const caso = (a: number, b: number) => a + Math.random() * (b - a);

/** quello che il motore degli effetti presta: le sue forme, le sue particelle, la sua coda col grado giusto */
export interface Attrezzi {
  forme: Forme; particelle: Particelle; grado(): number; tra(sec: number, fa: () => void): void; altezza(x: number, z: number): number; sul(a: Autore, d: number, raggio: number, arco: number): Mira;
  nuvola(x: number, z: number, quanti: number, forza: number, grande: number): void; scintille(x: number, y: number, z: number, dir: number, quanti: number, colore: THREE.Color, apertura: number, forza: number): void;
  tinta(a: Autore, c: THREE.Color, c2: THREE.Color, forza: number, durata: number): void; lampo(x: number, y: number, z: number, c: THREE.Color, forza: number, durata: number): void; scuoti(f: number): void; /** la destra dello schermo */ destra: THREE.Vector3; /** un punto della lama vera del proprio eroe, 0 = guardia, 1 = punta */ lama?(a: Autore, u: number): THREE.Vector3 | null;
}
/** quanto cresce tutto col grado: base, C, B, A, S */ export const CRESCE = [0.95, 0.94, 1.05, 1.2, 1.38];
/** segnaposto: al quarto grado è il secondo colore del regno, agli altri è come l'argento. Solo per gli orli più esterni */ export const ORLO = new THREE.Color();
const tono = new THREE.Color();

/** chi porta delle aure addosso: io (posto 0) o un altro giocatore vicino. `ultimo`: dove stava (x, z) e da che parte guarda (w) */
export interface Portatore { a: Autore; posto: number; gradi: Map<string, number>; fino: Map<string, number>; prossima: Map<string, number>; ultimo: THREE.Vector4 }
export const portatore = (a: Autore, posto = 0): Portatore => ({ a, posto, gradi: new Map(), fino: new Map(), prossima: new Map(), ultimo: new THREE.Vector4(a.pos.x, 0, a.pos.z, a.dir) });
export interface Punto { x: number; y: number; z: number }

export class Arte {
  constructor(protected k: Attrezzi) {}
  // ---------------------------------------------------------------- le sagome grandi (sagome.ts, docs/39)
  /** colonna di luce dal suolo. alta in metri */
  protected colonna(x: number, y: number, z: number, largo: number, alta: number, durata: number, c: THREE.Color, ritardo = 0, legata = false) { this.k.particelle.nasce({ x, y, z, vx: 0, vy: 0, vz: 0, durata, colore: this.tinge(c), tipo: COLONNA + (legata ? LEGATO : 0), grandezza: largo, giro: alta, peso: Math.random(), ritardo }); }
  /** proiettile da un punto all'altro in `volo` secondi; la coda lo raggiunge dopo l'arrivo */
  protected cometa(da: Punto, a: Punto, volo: number, grande: number, coda: number, c: THREE.Color, ritardo = 0) { const vx = (a.x - da.x) / volo, vy = (a.y - da.y) / volo, vz = (a.z - da.z) / volo; this.k.particelle.nasce({ x: da.x, y: da.y, z: da.z, vx, vy, vz, durata: volo + Math.min(0.35, coda / Math.hypot(vx, vy, vz)), colore: this.tinge(c), tipo: COMETA, grandezza: grande, giro: coda, peso: volo, ritardo }); }
  /** scoppio a raggi, girato verso chi guarda */
  protected raggi(x: number, y: number, z: number, grande: number, durata: number, c: THREE.Color, quanti = 14, ritardo = 0, vuoto = false) { this.k.particelle.nasce({ x, y, z, vx: 0, vy: 0, vz: 0, durata, colore: this.tinge(c), tipo: SCOPPIO, grandezza: grande, peso: quanti, freno: vuoto ? 1 : 0, giro: caso(0, 6.28), ritardo }); }
  /** petalo che si apre dal punto verso b (angolo) salendo di `su` (0 = sdraiato) */
  protected petalo(x: number, y: number, z: number, b: number, su: number, lungo: number, largo: number, durata: number, c: THREE.Color, ritardo = 0, piega = 0.25) { this.k.particelle.nasce({ x, y, z, vx: Math.sin(b), vy: su, vz: Math.cos(b), durata, colore: this.tinge(c), tipo: PETALO, grandezza: largo, giro: lungo, peso: piega, ritardo }); }
  /** anello sdraiato nell'aria */
  protected aureola(x: number, y: number, z: number, grande: number, durata: number, c: THREE.Color, allarga = 1, spesso = 0.12, vy = 0, ritardo = 0, legata = false) { this.k.particelle.nasce({ x, y, z, vx: 0, vy, vz: 0, durata, colore: this.tinge(c), tipo: AUREOLA + (legata ? LEGATO : 0), grandezza: grande, peso: allarga, freno: spesso, giro: 1, ritardo }); }
  /** disco di luce steso sul terreno. Sempre nel colore della Via: il rosso del regno a terra vuol dire pericolo */
  protected disco(x: number, z: number, raggio: number, durata: number, c: THREE.Color, scura: THREE.Color, ritardo = 0) { const F = this.k.forme, g = F.grado; F.grado = 0; F.nasce('disco', { x, y: this.k.altezza(x, z), z, raggio, durata, colore: c, colore2: scura, ritardo }); F.grado = g; }
  /** benedizione: la luce si raccoglie attorno al corpo e scoppia sul petto. Lo spazio sopra la testa resta libero per il nome */
  protected benedici(a: Autore, c: THREE.Color, scura: THREE.Color, scoppia: number, poi: () => void) {
    const r = 0.85 + this.cresce * 0.15, passi = 5; // si raccoglie dai piedi al petto: sbuffi che girano stretti e salgono, aghi che entrano. Niente segni sopra la testa: lì sta il nome
    for (let i = 0; i < passi; i++) this.k.tra((i / passi) * scoppia, () => { const { x, y, z } = a.pos; for (const l of [0, 3.1416]) { const b = i * 1.15 + l, dx = Math.sin(b), dz = Math.cos(b), giu = this.davanti(dx, dz); this.boato(x + dx * 0.7, y + 0.25 + i * 0.24, z + dz * 0.7, (giu ? 0.24 : 0.5) * r, 0.42, c, 0.35, giu ? 0 : 2, 0, [dz * 2.6 - dx * 0.8, 1.1, -dx * 2.6 - dz * 0.8]); } if (i % 2 === 0) { const p = a.petto(); this.raggiera(p.x, p.y, p.z, 7, (1.7 - i * 0.12) * r, 0.05, 0.28, [c], 0, 0.05, 1); } });
    this.k.tra(scoppia, () => { const p = a.petto(), g = this.k.grado(); const D = this.k.destra, dx = D.z * 0.5, dz = -D.x * 0.5; /* dietro il corpo: chi lancia si vede sempre */ this.palla(p.x + dx, p.y, p.z + dz, 1.7 * r, 0.32, c, 0, 0, [0, 0, 0], 1); this.boato(p.x + dx, p.y, p.z + dz, 1.9 * r, 1, c, 0.25, 2, 0, [0, 0.7, 0]); this.boato(p.x + dx, p.y + 0.4, p.z + dz, 1.6 * r, 0.95, scura, 1, 2, 0.14, [0, 0.9, 0]); this.raggiera(p.x + dx, p.y, p.z + dz, 14 + g * 2, 2.5 * r, 0.10 * r, 0.55, [c], 0, 0.06); this.basso(a, 8, c, 0.3); this.brilla(p.x, p.y, p.z, 10 + g * 3, c, 0.8); this.addossoVia(a, (e) => e.scatta(c, scura, 0.4, 0.8)); this.k.lampo(p.x, p.y + 0.4, p.z, c, 3, 0.35); if (a.mio) this.k.scuoti(0.12); poi(); });
  }
  // ---------------------------------------------------------------- le aure che restano
  /** di chi sono le aure che si stanno disegnando adesso; `io` = le mie */ io: Portatore | null = null; di: Portatore | null = null;
  /** accende un'aura anche prima che arrivi lo stato dal server (e per quelle che non hanno uno stato) */
  protected resta(a: Autore, id: string, sec: number) { if (a.mio) this.io?.fino.set(id, this.ora + sec); } protected ora = 0; adesso(t: number) { this.ora = t; }
  /** quali potenziamenti di quest'arte hanno un'aura, e che cosa rifare quando tocca */ readonly aure: readonly string[] = []; aura(_id: string, _acceso: boolean) {}
  /** una particella attaccata a chi porta il potenziamento: x, y, z sono contati da lui */
  protected lega(s: Spruzzo) { s.tipo += LEGATO * (1 + (this.di?.posto ?? 0)); s.colore = this.tinge(s.colore); this.k.particelle.nasce(s); }
  /** vero quando tocca rifare un pezzo dell'aura `id`: una volta ogni `sec` */
  protected tocca(id: string, acceso: boolean, sec: number) { const p = this.di; if (!p || (!acceso && !((p.fino.get(id) ?? -1) > this.ora)) || (p.prossima.get(id) ?? -1) > this.ora) return false; p.prossima.set(id, this.ora + sec); return true; }
  /** l'argento diventa il colore del grado: bronzo, argento, oro; al quarto il primo colore del regno, col secondo solo sugli orli */
  protected tinge(c: THREE.Color) { const g = this.k.grado(); if (c !== DEL_GRADO && c !== ORLO) return c; if (!g) return DEL_GRADO; if (g >= 4) { if (c === ORLO) return tono.copy(REGNO.due.value).multiplyScalar(0.4); /* l'orlo resta sotto */ tono.copy(REGNO.uno.value).multiplyScalar(0.6); if (tono.r > tono.b * 2) { tono.g += 0.012; tono.b *= 0.3; } /* rosso profondo: sopra il blu notte e sulla sabbia non deve virare al rosa */ return tono; } return tono.copy(VESTI[g].tono).multiplyScalar(g === 1 ? 1.5 : 1); }
  protected get cresce() { return CRESCE[this.k.grado()]; } /** per quello che cade addosso al bersaglio: cresce meno, così il nemico si vede */ protected get addosso() { return 1 + (this.cresce - 1) * 0.3; }
  /** quante particelle: meno dove la qualità è bassa */ protected quanti(n: number) { return Math.max(1, Math.round(n * Math.min(1, 0.35 + this.k.particelle.massimo / 1400))); }
  /** una riga di luce. lunga = metri di coda; ferma: resta dov'è e si spegne da dietro */
  protected filo(x: number, y: number, z: number, vx: number, vy: number, vz: number, durata: number, c: THREE.Color, grande: number, lunga: number, ferma = false, ritardo = 0) { this.k.particelle.nasce({ x, y, z, vx, vy, vz, durata, colore: this.tinge(c), tipo: FILO, grandezza: grande, giro: ferma ? -lunga : lunga, ritardo }); }
  /** scia piena: sotto larga col colore della Via, sopra il colore del grado */
  protected fascio(x: number, y: number, z: number, vx: number, vy: number, vz: number, durata: number, c: THREE.Color, grande: number, lunga: number, ferma = false, ritardo = 0) { this.filo(x, y, z, vx, vy, vz, durata, c, grande, lunga, ferma, ritardo); this.filo(x, y, z, vx, vy, vz, durata, DEL_GRADO, grande * 0.5, lunga * 0.4, ferma, ritardo); /* il colore del grado sta solo verso la punta: la coda è della Via */ }
  /** luce addosso col colore della Via a ogni grado */
  protected addossoVia(a: Autore, fa: (e: NonNullable<Autore['energia']>) => void) { const e = a.energia; if (!e) return; const g = e.grado; if (g >= 4) e.grado = 0; fa(e); e.grado = g; }
  /** vero se lì, fra chi guarda e il corpo, una riga coprirebbe il Ninja */
  protected davanti(dx: number, dz: number) { const D = this.k.destra; return dz * D.x - dx * D.z > 0 && Math.abs(dx * D.x + dz * D.z) < 0.62; }
  /** un taglio curvo, girato verso chi guarda. giro = inclinazione sullo schermo. L'orlo di sotto è della Via, quello sopra del grado */
  protected taglio(x: number, y: number, z: number, grande: number, giro: number, durata: number, c: THREE.Color, ritardo = 0) { this.k.particelle.nasce({ x, y, z, vx: 0, vy: 0, vz: 0, durata, colore: this.tinge(c), tipo: CURVA, grandezza: grande, giro, ritardo }); }
  protected tagli(x: number, y: number, z: number, grande: number, giro: number, durata: number, c: THREE.Color, ritardo = 0, orlo = true) { const g = this.k.grado(); this.taglio(x, y, z, grande * 1.14, giro + 0.07, durata * 1.15, c, ritardo); this.taglio(x, y, z, grande, giro, durata, DEL_GRADO, ritardo); if (g >= 3 && orlo) this.taglio(x, y, z, grande * 1.24, giro + 0.14, durata * 0.95, ORLO, ritardo + 0.04); }
  /** quanto fumo fa la classe: 1 = pieno. Meno fumo dura anche meno, i piedi e i nemici si vedono */ protected denso = 1;
  protected fumo(x: number, y: number, z: number, quanti: number, largo: number, alto: number, c: THREE.Color, spinta = 0.7, grande = 1, ritardo = 0) { for (let i = this.quanti(quanti * this.denso); i > 0; i--) { const b = caso(0, 6.28), v = spinta * caso(0.3, 1); this.k.particelle.nasce({ x: x + Math.sin(b) * largo * Math.random(), y: y + caso(0.1, alto), z: z + Math.cos(b) * largo * Math.random(), vx: Math.sin(b) * v, vy: caso(0.1, 0.7), vz: Math.cos(b) * v, durata: caso(0.5, 1) * Math.sqrt(this.denso), colore: c, tipo: POLVERE, grandezza: caso(0.28, 0.6) * grande, freno: 2.6, ritardo }); } }
  /** faville attorno a un punto */
  protected brilla(x: number, y: number, z: number, quanti: number, c: THREE.Color, largo = 0.5, su = 1) { for (let i = this.quanti(quanti); i > 0; i--) { const b = caso(0, 6.28), v = caso(0.2, 1); this.k.particelle.nasce({ x: x + Math.sin(b) * largo * v, y: y + caso(-0.3, 0.4), z: z + Math.cos(b) * largo * v, vx: Math.sin(b) * v, vy: caso(0.2, 1.2) * su, vz: Math.cos(b) * v, durata: caso(0.35, 0.85), colore: this.tinge(i % 2 ? DEL_GRADO : c), tipo: BRACE, grandezza: caso(0.03, 0.065), freno: 1.4 }); } }
  /** il colpo che arriva: lampo corto, schegge a raggiera, un pugno di fumo. forza 1 = un colpo solo e grosso */
  protected scoppio(x: number, y: number, z: number, forza: number, c: THREE.Color, scura: THREE.Color, stella = true) {
    const g = this.k.grado(), r = forza * this.cresce; if (stella) this.k.forme.nasce('stella', { x, y, z, raggio: 0.4 * r, raggioFinale: 1.15 * r, durata: 0.17, colore: DEL_GRADO, colore2: c });
    const n = this.quanti(6 + g * 2); for (let i = 0; i < n; i++) { const b = (i / n) * 6.283 + caso(-0.2, 0.2), su = caso(-0.35, 0.9), v = caso(3.5, 6.5) * r; this.filo(x, y, z, Math.sin(b) * v, su * v, Math.cos(b) * v, caso(0.16, 0.3), i % 3 ? c : DEL_GRADO, 0.03 * r, 0.8 * r); }
    this.fumo(x, y - 0.4, z, 5 * forza, 0.3, 0.8, scura, 1.3, r); this.k.lampo(x, y + 0.5, z, c, 3 * forza, 0.14);
  }
  // ---------------------------------------------------------------- i pezzi (magia.ts): fuoco e fumo simulati, aghi, palle, gusci, tende
  /** scoppio di fuoco e fumo. dove: 0 davanti, 1 steso a terra, 2 dietro il corpo */
  protected boato(x: number, y: number, z: number, grande: number, durata: number, c: THREE.Color, fumo = 0.5, dove = 0, ritardo = 0, v: readonly [number, number, number] = [0, 0.3, 0]) { this.k.particelle.nasce({ x, y, z, vx: v[0], vy: dove === 1 ? 0 : v[1], vz: v[2], durata, colore: this.tinge(c), tipo: BOATO, grandezza: grande, peso: POLVERI.has(c) ? 2 : fumo, freno: dove + (dove === 1 ? 0 : Math.max(0, Math.min(0.99, (y - this.k.altezza(x, z)) / 10))), giro: caso(0, 6.28), ritardo }); }
  /** fuoco che sale dal punto. parte: da che punto della vita comincia (0 = nasce, 1 = già alto) */
  protected vampa(x: number, y: number, z: number, alta: number, durata: number, c: THREE.Color, fumo = 0.3, parte = 0.4, ritardo = 0, vy = 0) { this.k.particelle.nasce({ x, y, z, vx: 0, vy, vz: 0, durata, colore: this.tinge(c), tipo: PENNACCHIO, grandezza: alta, peso: fumo, freno: parte, giro: caso(1.3, 2) * (Math.random() < 0.5 ? -1 : 1), ritardo }); }
  protected ago(x: number, y: number, z: number, dx: number, dy: number, dz: number, lungo: number, grosso: number, durata: number, c: THREE.Color, nero = 0, ritardo = 0, entra = 0) { this.k.particelle.nasce({ x, y, z, vx: dx, vy: dy, vz: dz, durata, colore: this.tinge(c), tipo: AGO, grandezza: grosso, giro: lungo, peso: entra, freno: nero, ritardo }); }
  /** aghi in tutte le direzioni da un punto. su: da -1 (tutti in basso) a 1 */
  protected raggiera(x: number, y: number, z: number, quanti: number, lungo: number, grosso: number, durata: number, c: readonly THREE.Color[], nero = 0, quando = 0, entra = 0, basso = -0.5) {
    const n = this.quanti(quanti), D = this.k.destra; for (let i = 0; i < n; i++) { const b = ((i + caso(-0.35, 0.35)) / n) * 6.283, p = caso(-0.45, 0.45), s = Math.cos(b), u = Math.max(basso, Math.sin(b)), l = lungo * caso(0.55, 1.1); this.ago(x, y, z, D.x * s - D.z * p, u, D.z * s + D.x * p, l, grosso * caso(0.6, 1.2), durata * caso(0.8, 1.15), c[i % c.length], nero, quando * Math.random(), entra); }
  }
  /** un giro di sbuffi bassi che si allarga dai piedi: niente pozza di colore a terra */
  protected basso(a: Autore, quanti: number, c: THREE.Color, fumo: number) { const { x, y, z } = a.pos, n = this.quanti(quanti); for (let i = 0; i < n; i++) { const b = (i / n) * 6.283 + caso(-0.2, 0.2), s = Math.sin(b), k = Math.cos(b); this.boato(x + s * 0.55, y + 0.28, z + k * 0.55, caso(0.4, 0.65), caso(0.7, 1), c, fumo, 0, caso(0, 0.06), [s * 3.4, 0.25, k * 3.4]); } }
  protected palla(x: number, y: number, z: number, grande: number, durata: number, c: THREE.Color, nera = 0, ritardo = 0, v: readonly [number, number, number] = [0, 0, 0], piena = 0) { this.k.particelle.nasce({ x, y, z, vx: v[0], vy: v[1], vz: v[2], durata, colore: this.tinge(c), tipo: PALLA, grandezza: grande, peso: nera, freno: piena, giro: 0, ritardo }); }
  protected velame(a: Autore, grande: number, durata: number, c: THREE.Color, fitto = 0.6, nero = 0, ritardo = 0) { this.k.particelle.nasce({ x: a.pos.x, y: a.pos.y + 1.02, z: a.pos.z, vx: 0, vy: 0, vz: 0, durata, colore: this.tinge(c), tipo: VELAME, grandezza: grande, peso: fitto, freno: nero, giro: 0, ritardo }); }
  protected tenda(x: number, y: number, z: number, largo: number, alta: number, durata: number, c: THREE.Color, ritardo = 0) { this.k.particelle.nasce({ x, y, z, vx: 0, vy: 0, vz: 0, durata, colore: this.tinge(c), tipo: TENDA, grandezza: largo, giro: alta, ritardo }); }
  /** braci che volano via e ricadono piano */
  protected braci(x: number, y: number, z: number, quante: number, forza: number, c: THREE.Color, su = 0.6) { for (let i = this.quanti(quante); i > 0; i--) { const b = caso(0, 6.28), v = forza * caso(0.3, 1); this.k.particelle.nasce({ x, y, z, vx: Math.sin(b) * v, vy: caso(0.1, 1) * forza * su, vz: Math.cos(b) * v, durata: caso(0.5, 1.2), colore: this.tinge(i % 4 ? c : DEL_GRADO), tipo: BRACE, grandezza: caso(0.035, 0.085), freno: 2.2, peso: 1.2, ritardo: caso(0, 0.06) }); } }
  /** un colpo che arriva addosso al nemico: palla bianca, aghi di luce, fuoco e fumo dietro */
  protected impatto(x: number, y: number, z: number, forza: number, c: THREE.Color, altro: THREE.Color, scuro: THREE.Color, fumo: number) {
    this.palla(x, y, z, 1.05 * forza, 0.34, c, 0, 0, [0, 0, 0], 1); this.boato(x, y, z, 1.75 * forza, 0.95, c, fumo, 2); this.boato(x, y + 0.15, z, 1.2 * forza, 0.7, altro, fumo * 0.6, 0, 0.05); this.boato(x, y + 0.3, z, 2.1 * forza, 1.25, scuro, fumo < 0.4 ? 0.55 : 1, 2, 0.12, [0, 0.8, 0]);
    this.raggiera(x, y, z, 13, 2.3 * forza, 0.12 * forza, 0.5, [c, altro], 0, 0.05); this.braci(x, y, z, 14, 5 * forza, c); this.k.lampo(x, y + 0.5, z, c, 5 * forza, 0.3);
  }
}
