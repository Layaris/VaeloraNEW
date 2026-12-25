// Chi cammina per il Borgo: dove si trova, dove va, quando si ferma e quando saluta chi incontra. Solo numeri, niente grafica: la figura la muove paesani.ts.
import type { Giro } from './giri-paesani.ts';

export interface Punto { x: number; z: number }
/** Quanto parte e quanto si ferma morbido (secondi), quanto gira al massimo (radianti al secondo), da quanto si vede chi viene incontro, ogni quanto si risaluta la stessa persona. */
export const PASSI = { parte: 0.7, gira: 2.6, vede: 2.6, saluto: 2.7, pausa: 45, eroe: 1.15, aspetta: 3.2 };
const giraVerso = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), lim = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const verso = (da: Punto, a: Punto) => Math.atan2(a.x - da.x, a.z - da.z);

export class Cammino {
  x = 0; z = 0; dir = 0;
  /** 0 = fermo, 1 = passo pieno: è anche il peso della camminata, così il piede e la strada vanno insieme. */
  passo = 0;
  /** Il gesto da fare adesso; cambia nome solo quando ne comincia un altro. */
  gesto: string | null = null; numero = 0;
  /** Chi sta guardando (un altro che ha incontrato). */
  guarda: Punto | null = null;
  private tappa: number; private s = 0; private lunghe: number[]; private lato = 0; private stato: 'va' | 'arriva' | 'fa' | 'riparte' | 'incontro' = 'va'; private resta = 0; private incontri = new Map<Cammino, number>(); private ora = 0; private bloccato = 0; private pazienza = 0;
  /** velocita: metri al secondo della camminata a passo pieno. inizio: 0..1, da che punto del giro si parte. */
  constructor(private giro: Giro, private velocita: number, inizio = 0) {
    this.lunghe = giro.tappe.map((t) => t.via.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - t.via[i][0], p[1] - t.via[i][1]), 0)); let m = inizio * this.lunghe.reduce((a, b) => a + b, 0), i = 0; while (m > this.lunghe[i] && i < this.lunghe.length - 1) m -= this.lunghe[i++];
    this.tappa = i; this.s = m; const q = this.punto(m), r = this.punto(m + 0.3); this.x = q.x; this.z = q.z; this.dir = verso(q, r); this.passo = 1;
  }
  get cammina() { return this.stato === 'va'; }
  get lungoGiro() { return this.lunghe.reduce((a, b) => a + b, 0); }
  private punto(s: number): Punto & { largo: number } {
    const v = this.giro.tappe[this.tappa].via; let k = lim(s, 0, this.lunghe[this.tappa]); for (let i = 1; i < v.length; i++) { const a = v[i - 1], b = v[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (k <= d || i === v.length - 1) { const u = d ? Math.min(1, k / d) : 0; return { x: a[0] + (b[0] - a[0]) * u, z: a[1] + (b[1] - a[1]) * u, largo: Math.min(a[2], b[2]) }; } k -= d; } return { x: v[0][0], z: v[0][1], largo: v[0][2] };
  }
  /** Un passo sul posto per girarsi: vero quando è girato. */
  private volta(dt: number, a: number, vel = PASSI.gira): boolean { const d = giraVerso(a - this.dir); this.dir = giraVerso(this.dir + lim(d, -vel * dt, vel * dt) * Math.min(1, 0.35 + Math.abs(d))); return Math.abs(d) < 0.06; }
  private fai(g: string | null) { this.gesto = g; this.numero++; }
  /** Due che si vengono incontro: si fermano, si girano l'uno verso l'altro, si salutano. */
  static incontri(gente: Cammino[]) {
    for (let i = 0; i < gente.length; i++) for (let j = i + 1; j < gente.length; j++) {
      const a = gente[i], b = gente[j], d = Math.hypot(a.x - b.x, a.z - b.z); if (d > PASSI.vede || d < 1.1 || a.stato !== 'va' || b.stato !== 'va' || a.passo < 0.5 || b.passo < 0.5) continue; if (a.ora - (a.incontri.get(b) ?? -99) < PASSI.pausa) continue;
      if (Math.abs(giraVerso(verso(a, b) - a.dir)) > 1.1 || Math.abs(giraVerso(verso(b, a) - b.dir)) > 1.1) continue; // uno dei due dà le spalle: non si vedono
      a.incontri.set(b, a.ora); b.incontri.set(a, b.ora); for (const [p, q] of [[a, b], [b, a]]) { p.stato = 'incontro'; p.resta = PASSI.saluto + 0.9; p.guarda = q; p.fai(null); }
    }
  }
  aggiorna(dt: number, eroe: Punto, altri: readonly Cammino[]) {
    this.ora += dt; const T = this.giro.tappe, t = T[this.tappa], lunga = this.lunghe[this.tappa]; let vuole = 0;
    if (this.stato === 'va') {
      const resto = lunga - this.s, prossima = T[(this.tappa + 1) % T.length], ferma = !!prossima.fa; vuole = ferma ? lim(resto / 0.55, 0.22, 1) : 1;
      // chi gli sta proprio davanti: aspetta un momento, poi gli gira attorno
      const dE = Math.hypot(eroe.x - this.x, eroe.z - this.z), davanti = dE < PASSI.eroe && Math.abs(giraVerso(verso(this, eroe) - this.dir)) < 0.9; this.pazienza -= dt; if (davanti && this.pazienza <= 0) { this.bloccato += dt; vuole = 0; if (this.bloccato > PASSI.aspetta) { this.pazienza = 6; this.bloccato = 0; } else if (this.bloccato > 0.5 && this.gesto !== 'saluto' && this.passo < 0.05) this.fai('saluto'); } else { if (this.bloccato && this.gesto) this.fai(null); this.bloccato = 0; }
      const q = this.punto(this.s), r = this.punto(this.s + 0.5), rotta = resto > 0.1 ? verso(q, r) : this.dir;
      // si tiene la destra quando viene qualcuno, dalla parte libera quando ha l'eroe tra i piedi
      let scosta = 0; for (const a of altri) if (a !== this && Math.hypot(a.x - this.x, a.z - this.z) < 3.4 && Math.abs(giraVerso(verso(this, a) - rotta)) < 1.3) scosta = -0.5; if (dE < 2.6 && Math.abs(giraVerso(verso(this, eroe) - rotta)) < 1.5) scosta = Math.sin(giraVerso(verso(this, eroe) - rotta)) > 0 ? -0.9 : 0.9;
      const spazio = Math.max(0, q.largo - 0.65); scosta = lim(scosta, -spazio, spazio); if (ferma) scosta *= lim((resto - 0.5) / 1.2, 0, 1); this.lato += lim(scosta - this.lato, -0.9 * dt, 0.9 * dt);
      // va dove guarda, sempre: mira un punto poco più avanti sulla strada e ci si gira; così i piedi non scivolano di lato
      const oltre = Math.min(0.85, Math.max(0.25, resto)), m = this.punto(this.s + oltre), a = verso(this, { x: m.x + Math.cos(rotta) * this.lato, z: m.z - Math.sin(rotta) * this.lato }), storto = giraVerso(a - this.dir); vuole *= Math.max(0.3, Math.cos(lim(storto, -1.4, 1.4)));
      this.passo += lim(vuole - this.passo, -dt / 0.45, dt / PASSI.parte); const v = this.passo * this.velocita * dt; this.dir = giraVerso(this.dir + lim(storto * 5, -PASSI.gira, PASSI.gira) * dt); this.x += Math.sin(this.dir) * v; this.z += Math.cos(this.dir) * v;
      // a che punto della strada è: il più vicino, solo in avanti
      for (let k = 0; k < 4; k++) { const n = this.punto(this.s), o = this.punto(this.s + 0.04); if (Math.hypot(o.x - this.x, o.z - this.z) >= Math.hypot(n.x - this.x, n.z - this.z) || this.s >= lunga) break; this.s += 0.04; }
      if (lunga - this.s < (ferma ? 0.16 : 0.5)) { this.tappa = (this.tappa + 1) % T.length; this.s = 0; if (ferma) { this.stato = 'arriva'; this.lato = 0; } } return;
    }
    if (this.stato === 'arriva') { const g = this.volta(dt, t.dir ?? this.dir); vuole = g ? 0 : 0.28; if (g && this.passo < 0.04) { this.stato = 'fa'; this.resta = t.per ?? 5; this.fai(t.fa ?? null); } }
    else if (this.stato === 'fa') { this.resta -= dt; if (this.resta <= 0) { this.stato = 'riparte'; this.fai(null); } }
    else if (this.stato === 'incontro') { this.resta -= dt; const g = this.guarda ? this.volta(dt, verso(this, this.guarda)) : true; vuole = g ? 0 : 0.28; if (g && this.passo < 0.05 && this.gesto !== 'saluto' && this.resta > 1.2) { this.fai('saluto'); this.resta = PASSI.saluto; } if (this.resta <= 0) { this.stato = 'riparte'; this.guarda = null; this.fai(null); } }
    else { const a = verso(this, this.punto(this.s + 0.8)), g = this.volta(dt, a); vuole = 0.28; if (g || Math.abs(giraVerso(a - this.dir)) < 0.5) this.stato = 'va'; }
    this.passo += lim(vuole - this.passo, -dt / 0.4, dt / PASSI.parte);
  }
}
