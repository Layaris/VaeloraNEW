// Quello che le arti delle classi hanno in comune: fili di luce, tagli curvi, fumo, faville, scoppi, e il colore del GRADO messo sopra quello della Via.
// In fondo i pezzi del fuoco e del fumo simulati (magia.ts), gli stessi per tutte le classi.
import * as THREE from 'three';
import type { Autore, Mira } from './abilita.ts';
import type { Forme } from './forme.ts';
import { AGO, BOATO, NASTRO, PALLA, PENNACCHIO, VELAME } from './magia.ts';
import { BRACE, CURVA, FILO, FULMINE, Particelle, POLVERE, SCINTILLA, type Spruzzo } from './particelle.ts';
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
  /** proiettile da un punto all'altro in `volo` secondi; la coda lo raggiunge dopo l'arrivo */
  protected cometa(da: Punto, a: Punto, volo: number, grande: number, coda: number, c: THREE.Color, ritardo = 0) { const vx = (a.x - da.x) / volo, vy = (a.y - da.y) / volo, vz = (a.z - da.z) / volo; this.k.particelle.nasce({ x: da.x, y: da.y, z: da.z, vx, vy, vz, durata: volo + Math.min(0.35, coda / Math.hypot(vx, vy, vz)), colore: this.tinge(c), tipo: COMETA, grandezza: grande, giro: coda, peso: volo, ritardo }); }
  /** due nastri di fuoco che salgono girando attorno al corpo, uno di fronte all'altro. Davanti passano sottili: il corpo si vede sempre. Prima erano sbuffi tondi, e parevano zucchero filato */
  protected avvolge(a: Autore, sec: number, giri: number, c: readonly THREE.Color[], alto = 1.12, larga = 0.19, vita = 0.5, da = 0, base = 0.12) {
    const n = Math.max(6, Math.round(sec / 0.036)), prima: (Punto | null)[] = [null, null], fatti = [0, 9], R = 0.85 + this.cresce * 0.15;
    for (let i = 0; i <= n; i++) this.k.tra(da + (i / n) * sec, () => { const { x, y, z } = a.pos, u = i / n; for (const w of [0, 1] as const) { const b = u * giri * 6.283 + w * 3.1416, dx = Math.sin(b), dz = Math.cos(b), r = (1.02 - 0.34 * u) * R, q = { x: x + dx * r, y: y + base + u * alto, z: z + dz * r }, k = larga * (this.davanti(dx, dz) ? 0.6 : 1) * (0.75 + 0.5 * Math.sin(3.1416 * u)); const pr = prima[w]; if (pr) fatti[w] = fatti[w]! + this.nastro(pr, q, k, vita * (0.8 + 0.4 * u), c[w % c.length]!, fatti[w]); prima[w] = q; } });
  }
  /** benedizione: la luce si raccoglie attorno al corpo e scoppia sul petto. Lo spazio sopra la testa resta libero per il nome */
  protected benedici(a: Autore, c: THREE.Color, scura: THREE.Color, scoppia: number, poi: () => void) {
    const r = 0.85 + this.cresce * 0.15, passi = 5; this.avvolge(a, scoppia, 1.35, [c, DEL_GRADO]); // si raccoglie dai piedi al petto: due nastri che girano stretti e salgono, aghi che entrano. Niente segni sopra la testa: lì sta il nome
    for (let i = 0; i < passi; i++) this.k.tra((i / passi) * scoppia, () => { if (i % 2 === 0) { const p = a.petto(); this.raggiera(p.x, p.y, p.z, 7, (1.7 - i * 0.12) * r, 0.05, 0.28, [c], 0, 0.05, 1); } });
    this.k.tra(scoppia, () => { const p = a.petto(), g = this.k.grado(); const D = this.k.destra, dx = D.z * 0.5, dz = -D.x * 0.5; /* dietro il corpo: chi lancia si vede sempre */ this.palla(p.x + dx, p.y, p.z + dz, 1.7 * r, 0.32, c, 0, 0, [0, 0, 0], 1); this.vampa(p.x + dx * 1.6, a.pos.y, p.z + dz * 1.6, 2.1 * r, 0.7, c, 0.35, 0.3); /* niente fumo: saliva scuro sopra la testa, dove sta il nome, e una benedizione non brucia */ this.braci(p.x, p.y - 0.3, p.z, 10 + g * 2, 2.6, c, 1.1); this.raggiera(p.x + dx, p.y, p.z + dz, 14 + g * 2, 2.5 * r, 0.10 * r, 0.55, [c], 0, 0.06); this.basso(a, 8, c, 0.3); this.brilla(p.x, p.y, p.z, 10 + g * 3, c, 0.8); this.addossoVia(a, (e) => e.scatta(c, scura, 0.4, 0.8)); this.k.lampo(p.x, p.y + 0.4, p.z, c, 3, 0.35); if (a.mio) this.k.scuoti(0.12); poi(); });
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
  /** luce addosso col colore della Via a ogni grado */
  protected addossoVia(a: Autore, fa: (e: NonNullable<Autore['energia']>) => void) { const e = a.energia; if (!e) return; const g = e.grado; if (g >= 4) e.grado = 0; fa(e); e.grado = g; }
  /** vero se lì, fra chi guarda e il corpo, una riga coprirebbe il Ninja */
  /** quanto una direzione punta verso la camera: 1 dritto addosso a chi guarda, -1 alle spalle dell'eroe. Da quella parte gli scoppi crescono e coprono tutto: solo fiamme basse */
  protected incontro(dx: number, dz: number) { const D = this.k.destra; return dz * D.x - dx * D.z; }
  protected davanti(dx: number, dz: number) { const D = this.k.destra; return dz * D.x - dx * D.z > 0 && Math.abs(dx * D.x + dz * D.z) < 0.62; }
  /** un taglio curvo, girato verso chi guarda. giro = inclinazione sullo schermo. L'orlo di sotto è della Via, quello sopra del grado */
  protected taglio(x: number, y: number, z: number, grande: number, giro: number, durata: number, c: THREE.Color, ritardo = 0) { this.k.particelle.nasce({ x, y, z, vx: 0, vy: 0, vz: 0, durata, colore: this.tinge(c), tipo: CURVA, grandezza: grande, giro, ritardo }); }
  /** quanto fumo fa la classe: 1 = pieno. Meno fumo dura anche meno, i piedi e i nemici si vedono */ protected denso = 1;
  protected fumo(x: number, y: number, z: number, quanti: number, largo: number, alto: number, c: THREE.Color, spinta = 0.7, grande = 1, ritardo = 0) { for (let i = this.quanti(quanti * this.denso); i > 0; i--) { const b = caso(0, 6.28), v = spinta * caso(0.3, 1); this.k.particelle.nasce({ x: x + Math.sin(b) * largo * Math.random(), y: y + caso(0.1, alto), z: z + Math.cos(b) * largo * Math.random(), vx: Math.sin(b) * v, vy: caso(0.1, 0.7), vz: Math.cos(b) * v, durata: caso(0.5, 1) * Math.sqrt(this.denso), colore: c, tipo: POLVERE, grandezza: caso(0.28, 0.6) * grande, freno: 2.6, ritardo }); } }
  /** faville attorno a un punto */
  protected brilla(x: number, y: number, z: number, quanti: number, c: THREE.Color, largo = 0.5, su = 1) { for (let i = this.quanti(quanti); i > 0; i--) { const b = caso(0, 6.28), v = caso(0.2, 1); this.k.particelle.nasce({ x: x + Math.sin(b) * largo * v, y: y + caso(-0.3, 0.4), z: z + Math.cos(b) * largo * v, vx: Math.sin(b) * v, vy: caso(0.2, 1.2) * su, vz: Math.cos(b) * v, durata: caso(0.35, 0.85), colore: this.tinge(i % 2 ? DEL_GRADO : c), tipo: BRACE, grandezza: caso(0.012, 0.03), freno: 1.4 }); } }
  // ---------------------------------------------------------------- i pezzi (magia.ts): fuoco e fumo simulati, aghi, palle, gusci, tende
  /** scoppio di fuoco e fumo. dove: 0 davanti, 1 steso a terra, 2 dietro il corpo */
  protected boato(x: number, y: number, z: number, grande: number, durata: number, c: THREE.Color, fumo = 0.5, dove = 0, ritardo = 0, v: readonly [number, number, number] = [0, 0.3, 0]) { this.k.particelle.nasce({ x, y, z, vx: v[0], vy: dove === 1 ? 0 : v[1], vz: v[2], durata, colore: this.tinge(c), tipo: BOATO, grandezza: grande, peso: POLVERI.has(c) ? 2 : fumo, freno: dove + (dove === 1 ? 0 : Math.max(0, Math.min(0.99, (y - this.k.altezza(x, z)) / 10))), giro: dove === 1 ? caso(0, 6.28) : caso(-0.4, 0.4), ritardo }); }
  /** fuoco che sale dal punto. parte: da che punto della vita comincia (0 = nasce, 1 = già alto) */
  protected vampa(x: number, y: number, z: number, alta: number, durata: number, c: THREE.Color, fumo = 0.3, parte = 0.4, ritardo = 0, vy = 0) { this.k.particelle.nasce({ x, y, z, vx: 0, vy, vz: 0, durata, colore: this.tinge(c), tipo: PENNACCHIO, grandezza: alta, peso: fumo, freno: parte, giro: caso(1.3, 2) * (Math.random() < 0.5 ? -1 : 1), ritardo }); }
  /** una striscia di fuoco da un punto a un altro. fatti = metri già percorsi dalla lama (pezzi in fila); libera = 1 da sola, a punta ai due capi */
  protected nastro(p: Punto, q: Punto, larga: number, durata: number, c: THREE.Color, fatti = 0, libera = 0, ritardo = 0) {
    const dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z, d = Math.hypot(dx, dy, dz); if (d <= 0.03) return d; this.k.particelle.nasce({ x: q.x, y: q.y, z: q.z, vx: dx / d, vy: dy / d, vz: dz / d, durata: durata * 0.6, colore: this.tinge(c), tipo: NASTRO, grandezza: larga * 0.6, giro: d, freno: fatti, peso: libera, ritardo });
    /* sopra la strada restano fiamme vere, quelle simulate: nascono dove il fuoco è passato, salgono e si spengono. La striscia da sola pareva dipinta */ if (larga < 0.2) return d; const passo = Math.max(0.26, larga * 0.8); for (let m = Math.ceil(fatti / passo) * passo; m < fatti + d; m += passo) { const u = (m - fatti) / d; this.vampa(p.x + dx * u + caso(-0.3, 0.3) * larga, p.y + dy * u - larga * 0.45, p.z + dz * u + caso(-0.3, 0.3) * larga, larga * caso(1.5, 2.7), durata * caso(0.65, 1.15), c, 0.4, caso(0.2, 0.6), ritardo + 0.02 * Math.random(), 0.35); }
    return d; }
  /** sbuffi in fila lungo un taglio: grossi in mezzo, piccoli ai capi, spinti dove va il colpo. Al posto delle falci disegnate */
  protected squarcio(x: number, y: number, z: number, L: number, giro: number, dir: number, grande: number, c: readonly THREE.Color[], ritardo = 0, fumo = 0.6) { const D = this.k.destra, n = Math.max(4, this.quanti(7)), px = Math.cos(giro), py = Math.sin(giro); for (let i = 0; i < n; i++) { const e = (i / (n - 1)) * 2 - 1, l = e * L * 0.6; this.boato(x + D.x * px * l, y + py * l, z + D.z * px * l, (0.3 + 0.34 * (1 - Math.abs(e))) * grande, caso(0.42, 0.66), c[i % c.length]!, fumo, 2, ritardo + i * 0.01, [Math.sin(dir) * 2.4 + D.x * px * 1.4, 0.4 + py, Math.cos(dir) * 2.4 + D.z * px * 1.4]); } }
  /** faville che corrono da un punto a un altro e si spengono arrivando */
  protected corrono(da: Punto, a: Punto, quante: number, largo: number, sec: number, c: THREE.Color, ritardo = 0) { for (let i = this.quanti(quante); i > 0; i--) { const x = da.x + caso(-largo, largo), y = da.y + caso(-largo, largo), z = da.z + caso(-largo, largo), t = sec * caso(0.8, 1.2); this.k.particelle.nasce({ x, y, z, vx: (a.x - x) / t, vy: (a.y - y) / t, vz: (a.z - z) / t, durata: t, colore: this.accesa(i % 4 ? c : DEL_GRADO), tipo: SCINTILLA, grandezza: caso(0.008, 0.015), ritardo: ritardo + caso(0, sec * 0.5) }); } }
  /** il fuoco che un proiettile lascia dietro di sé, da p a q in t secondi: una striscia sola che si accende mentre passa, più stretta in fondo, con il filo di un altro colore dentro */
  protected coda(p: Punto, q: Punto, t: number, larga: number, durata: number, c: readonly THREE.Color[], ritardo = 0) { const dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z, d = Math.hypot(dx, dy, dz), n = Math.max(1, Math.min(7, Math.round(d / 1.3))), da = caso(0, 20); for (let i = 0; i < n; i++) { const u = i / n, v = (i + 1) / n, A = { x: p.x + dx * u, y: p.y + dy * u, z: p.z + dz * u }, B = { x: p.x + dx * v, y: p.y + dy * v, z: p.z + dz * v }, l = larga * (0.7 + 0.3 * v); this.nastro(A, B, l, durata * caso(0.92, 1.08), c[0]!, da + d * u, n === 1 ? 1 : 0, ritardo + v * t); if (c[1]) this.nastro(A, B, l * 0.5, durata * 0.72, c[1], da + 7 + d * u, n === 1 ? 1 : 0, ritardo + v * t); } }
  protected ago(x: number, y: number, z: number, dx: number, dy: number, dz: number, lungo: number, grosso: number, durata: number, c: THREE.Color, nero = 0, ritardo = 0, entra = 0) { this.k.particelle.nasce({ x, y, z, vx: dx, vy: dy, vz: dz, durata, colore: this.tinge(c), tipo: AGO, grandezza: grosso, giro: lungo, peso: entra, freno: nero, ritardo }); }
  /** una saetta vera da un punto a un altro, ramificata */
  protected fulmine(da: { x: number; y: number; z: number }, a: { x: number; y: number; z: number }, c: THREE.Color, largo: number, durata: number, ritardo = 0) { const dx = a.x - da.x, dy = a.y - da.y, dz = a.z - da.z, d = Math.max(0.2, Math.hypot(dx, dy, dz)); this.k.particelle.nasce({ x: a.x, y: a.y, z: a.z, vx: dx / d, vy: dy / d, vz: dz / d, durata, colore: this.tinge(c), tipo: FULMINE, grandezza: largo, giro: -d * 1.02, ritardo }); }
  /** lo stesso colore, ma rovente: per scintille grandi un paio di punti sullo schermo */
  private vivida = new THREE.Color(); protected accesa(c: THREE.Color) { const q = this.tinge(c), k = Math.max(q.r, q.g, q.b, 0.001); return q.r - q.b > 0.35 * k ? this.vivida.setRGB(2.4, 1.2, 0.36) : this.vivida.copy(q).multiplyScalar(1.3 / k).addScalar(0.7); }
  /** aghi in tutte le direzioni da un punto. su: da -1 (tutti in basso) a 1 */
  protected raggiera(x: number, y: number, z: number, quanti: number, lungo: number, _grosso: number, durata: number, c: readonly THREE.Color[], nero = 0, quando = 0, entra = 0, basso = -0.5) {
    const D = this.k.destra; if (!nero && !entra) { /* niente righe disegnate: scintille vere, che partono forte, frenano e cadono */ const m = this.quanti(quanti * 1.5); for (let i = 0; i < m; i++) { const b = caso(0, 6.283), p = caso(-0.6, 0.6), s = Math.cos(b), u = Math.max(basso, Math.sin(b)), v = lungo * caso(1.6, 5.2), l = Math.hypot(s, u, p); this.k.particelle.nasce({ x, y, z, vx: ((D.x * s - D.z * p) / l) * v, vy: (u / l) * v + 0.8, vz: ((D.z * s + D.x * p) / l) * v, durata: durata * caso(0.6, 1.5), colore: this.accesa(c[i % c.length]!), tipo: SCINTILLA, grandezza: caso(0.009, 0.02), peso: 9, freno: 3, ritardo: quando * Math.random() }); } return; }
    /* aghi dritti a raggiera: parevano la stella di un fumetto. La luce che si raccoglie è fatta di faville che corrono dentro, il buio che scoppia di sbuffi piccoli che schizzano fuori */
    const n = this.quanti(quanti * (nero ? 0.45 : 1.2)); for (let i = 0; i < n; i++) { const b = ((i + caso(-0.45, 0.45)) / n) * 6.283, p = caso(-0.45, 0.45), s = Math.cos(b), u = Math.max(basso, Math.sin(b)), l = Math.hypot(s, u, p), dx = (D.x * s - D.z * p) / l, dy = u / l, dz = (D.z * s + D.x * p) / l, col = c[i % c.length]!;
      if (nero) { const v = lungo * caso(1.2, 2.6); this.boato(x + dx * 0.2, y + dy * 0.2, z + dz * 0.2, lungo * caso(0.10, 0.2), durata * caso(1, 1.7), col, 1, 2, quando * Math.random(), [dx * v, dy * v + 0.3, dz * v]); continue; }
      const T = durata * caso(0.7, 1.05), R = lungo * caso(0.6, 1.1); this.k.particelle.nasce({ x: x + dx * R, y: y + dy * R, z: z + dz * R, vx: (-dx * R) / T, vy: (-dy * R) / T, vz: (-dz * R) / T, durata: T, colore: this.accesa(col), tipo: SCINTILLA, grandezza: caso(0.008, 0.016), ritardo: quando * Math.random() }); }
  }
  /** un giro di sbuffi bassi che si allarga dai piedi: niente pozza di colore a terra */
  protected basso(a: Autore, quanti: number, c: THREE.Color, fumo: number) { const { x, y, z } = a.pos, n = Math.max(9, this.quanti(quanti * 1.3)); if (!POLVERI.has(c)) { /* il fuoco a terra è fiamma */ for (let i = 0; i < n; i++) { const b = (i / n) * 6.283 + caso(-0.25, 0.25), s = Math.sin(b), k = Math.cos(b), d = caso(0.6, 1.05), giu = this.davanti(s, k); this.vampa(x + s * d, y - 0.05, z + k * d, giu ? 0.5 : caso(0.75, 1.25), caso(0.5, 0.75), c, fumo, 0.25, caso(0, 0.08)); } return; } for (let i = 0; i < n; i++) { const b = (i / n) * 6.283 + caso(-0.2, 0.2), s = Math.sin(b), k = Math.cos(b), giu = this.davanti(s, k); this.boato(x + s * 0.5, y + 0.25, z + k * 0.5, giu ? 0.34 : caso(0.6, 0.8), caso(0.42, 0.6), c, fumo, 0, caso(0, 0.05), [s * 1.7, 0.2, k * 1.7]); } /* lenti e larghi: si toccano sempre, niente palline sparse */ }
  /** fuoco che corre a terra in ogni direzione fino a `R` metri: sbuffi larghi che si toccano, mai una macchia piatta */
  protected dilaga(x: number, z: number, R: number, durata: number, c: THREE.Color, fumo: number) { const n = Math.max(10, this.quanti(12)); for (let i = 0; i < n; i++) { const b = (i / n) * 6.283 + caso(-0.15, 0.15), s = Math.sin(b), k = Math.cos(b), px = x + s * R * 0.3, pz = z + k * R * 0.3, v = (R * 0.45) / durata; if (this.incontro(s, k) > -0.1 && !POLVERI.has(c)) { const X = x + s * R * 0.5, Z = z + k * R * 0.5; this.vampa(X, this.k.altezza(X, Z), Z, caso(0.55, 0.85), durata * caso(0.75, 1), c, fumo, 0.3, caso(0, 0.08)); continue; } this.boato(px, this.k.altezza(px, pz) + 0.3, pz, R * caso(0.36, 0.46) * (this.davanti(s, k) ? 0.6 : 1), durata * caso(0.8, 1), c, fumo, 0, caso(0, 0.05), [s * v, 0.35, k * v]); } }
  protected palla(x: number, y: number, z: number, grande: number, durata: number, c: THREE.Color, nera = 0, ritardo = 0, v: readonly [number, number, number] = [0, 0, 0], piena = 0) { this.k.particelle.nasce({ x, y, z, vx: v[0], vy: v[1], vz: v[2], durata, colore: this.tinge(c), tipo: PALLA, grandezza: grande, peso: nera, freno: piena, giro: nera ? Math.max(0.1, y - this.k.altezza(x, z)) : 0, ritardo }); }
  protected velame(a: Autore, grande: number, durata: number, c: THREE.Color, fitto = 0.6, nero = 0, ritardo = 0) { this.k.particelle.nasce({ x: a.pos.x, y: a.pos.y + 1.02, z: a.pos.z, vx: 0, vy: 0, vz: 0, durata, colore: this.tinge(c), tipo: VELAME, grandezza: grande, peso: fitto, freno: nero, giro: 0, ritardo }); }
  /** braci che volano via e ricadono piano */
  /** il fuoco che finisce in fumo: tre sbuffi scuri, uno dopo l'altro, quando il bianco è già spento. Uno solo e subito faceva un disco grigio */
  protected spegne(x: number, y: number, z: number, r: number, c: THREE.Color, sec = 0.85) { const D = this.k.destra; for (const [l, h, k, rit] of [[-0.6, 0.15, 0.85, 0.24], [0.5, 0.45, 1, 0.32], [-0.1, 0.8, 0.7, 0.42]] as const) this.boato(x + D.x * l * r, y + h * r, z + D.z * l * r, k * r, sec, c, 1, 2, rit, [D.x * l * 1.4, 1.1, D.z * l * 1.4]); }
  protected braci(x: number, y: number, z: number, quante: number, forza: number, c: THREE.Color, su = 0.6) { for (let i = this.quanti(quante); i > 0; i--) { const b = caso(0, 6.28), v = forza * caso(0.3, 1); this.k.particelle.nasce({ x, y, z, vx: Math.sin(b) * v, vy: caso(0.1, 1) * forza * su, vz: Math.cos(b) * v, durata: caso(0.5, 1.2), colore: this.tinge(i % 4 ? c : DEL_GRADO), tipo: BRACE, grandezza: caso(0.012, 0.034), freno: 2.2, peso: 1.2, ritardo: caso(0, 0.06) }); } }
  /** un colpo che arriva addosso al nemico: palla bianca, aghi di luce, fuoco e fumo dietro */
  protected impatto(x: number, y: number, z: number, forza: number, c: THREE.Color, altro: THREE.Color, scuro: THREE.Color, fumo: number) {
    this.palla(x, y, z, 1.05 * forza, 0.34, c, 0, 0, [0, 0, 0], 1); this.boato(x, y, z, 1.75 * forza, 0.95, c, fumo, 2); this.boato(x, y + 0.15, z, 1.2 * forza, 0.7, altro, fumo * 0.6, 0, 0.05); this.boato(x, y + 0.3, z, 2.1 * forza, 1.25, scuro, fumo < 0.4 ? 0.55 : 1, 2, 0.12, [0, 0.8, 0]);
    this.raggiera(x, y, z, 13, 2.3 * forza, 0.07 * forza, 0.5, [c, altro], 0, 0.05); this.braci(x, y, z, 14, 5 * forza, c); this.k.lampo(x, y + 0.5, z, c, 5 * forza, 0.3);
  }
}
