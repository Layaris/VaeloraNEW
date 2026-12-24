// Che cosa si vede di ogni mossa. I tempi sono frazioni della durata, così seguono la velocità d'attacco.
import * as THREE from 'three';
import { BRACE, FOGLIA, Particelle, POLVERE, SCINTILLA } from './particelle.ts';
import { Forme } from './forme.ts';
import { Scia } from './scia.ts';

const C = (r: number, g: number, b: number) => new THREE.Color(r, g, b);
export const COLORI = {
  oro: C(1.55, 0.70, 0.11), oroScuro: C(1.0, 0.24, 0.02), brace: C(1.6, 0.36, 0.04), rosso: C(1.5, 0.16, 0.05), acciaio: C(0.42, 0.72, 1.15), acciaioScuro: C(0.08, 0.2, 0.6),
  terra: C(0.42, 0.29, 0.17), foglia: C(0.32, 0.36, 0.09), fogliaSecca: C(0.62, 0.33, 0.08),
};
const caso = (a: number, b: number) => a + Math.random() * (b - a);

export interface Autore { pos: THREE.Vector3; dir: number; petto: () => THREE.Vector3 }
export interface Regia { scuoti(f: number): void; ferma(sec: number): void; lampo(x: number, y: number, z: number, colore: THREE.Color, forza: number, durata: number): void }

export class Effetti {
  readonly particelle: Particelle; readonly forme: Forme; readonly scia: Scia; private coda: { t: number; fa: () => void }[] = []; private t = 0;
  private luci: { luce: THREE.PointLight; da: number; durata: number; forza: number }[] = [];
  constructor(private scena: THREE.Scene, private altezza: (x: number, z: number) => number, massimo: number, private regia: Pick<Regia, 'scuoti' | 'ferma'>, luci = 1) {
    this.particelle = new Particelle(scena, massimo); this.forme = new Forme(scena, altezza); this.scia = new Scia(scena);
    for (let i = 0; i < luci; i++) { const luce = new THREE.PointLight(0xffffff, 0, 12, 1.8); scena.add(luce); this.luci.push({ luce, da: 0, durata: 0.1, forza: 0 }); }
  }
  private tra(sec: number, fa: () => void) { this.coda.push({ t: this.t + sec, fa }); }
  annullaInArrivo() { this.coda.length = 0; }
  lampo(x: number, y: number, z: number, colore: THREE.Color, forza: number, durata: number) { const l = this.luci.shift(); if (!l) return; l.luce.position.set(x, y, z); l.luce.color.copy(colore).multiplyScalar(1 / Math.max(colore.r, colore.g, colore.b)); l.da = this.t; l.durata = durata; l.forza = forza; this.luci.push(l); }

  polvere(x: number, z: number, quanti: number, spinta: number, su = 0.6) {
    const y = this.altezza(x, z) + 0.12;
    for (let i = 0; i < quanti; i++) { const a = caso(0, 6.28), v = spinta * caso(0.5, 1); this.particelle.nasce({ x, y, z, vx: Math.sin(a) * v, vy: caso(0.2, su), vz: Math.cos(a) * v, durata: caso(0.45, 1), colore: COLORI.terra, tipo: POLVERE, grandezza: caso(0.18, 0.42), freno: 3 }); }
  }
  scintille(x: number, y: number, z: number, dir: number, quanti: number, colore: THREE.Color, apertura = 1.1, forza = 7) {
    for (let i = 0; i < quanti; i++) { const a = dir + caso(-apertura, apertura), v = caso(forza * 0.35, forza); this.particelle.nasce({ x, y, z, vx: Math.sin(a) * v, vy: caso(-0.5, forza * 0.6), vz: Math.cos(a) * v, durata: caso(0.18, 0.5), colore, tipo: SCINTILLA, grandezza: caso(0.018, 0.036), peso: 14, freno: 2 }); }
  }
  /** il colpo è arrivato: scintille, piccola onda, fermo immagine */
  impatto(p: THREE.Vector3, dir: number, forte: boolean, colore = COLORI.oro, mio = true) {
    this.scintille(p.x, p.y, p.z, dir, forte ? 22 : 11, colore); this.lampo(p.x, p.y + 0.2, p.z, colore, forte ? 26 : 12, 0.16);
    if (!mio) return; this.regia.scuoti(forte ? 0.55 : 0.16); this.regia.ferma(forte ? 0.06 : 0.03);
  }
  passo(x: number, z: number) { this.polvere(x, z, 2, 0.5, 0.35); }
  schivata(a: Autore) { this.polvere(a.pos.x, a.pos.z, 9, 1.8, 0.8); }

  fendente(a: Autore, n: number, durata: number) {
    const forte = n === 3 || n === 5; const q = a.petto();
    // ogni colpo ha la sua inclinazione: destra-sinistra, ritorno, dall'alto
    const [inclina, rolla] = ([[0.08, 0.32], [0.05, Math.PI - 0.28], [0.12, 1.15], [0.04, 0.12], [0.1, Math.PI / 2]] as const)[n - 1];
    this.forme.nasce('arco', { x: q.x, y: q.y - 0.1, z: q.z, dir: a.dir, raggio: forte ? 2.7 : 2.25, durata: forte ? 0.36 : 0.28, ritardo: durata * 0.26, colore: COLORI.oro, colore2: COLORI.oroScuro, inclina, rolla });
    this.tra(durata * 0.4, () => this.polvere(a.pos.x + Math.sin(a.dir) * 1.1, a.pos.z + Math.cos(a.dir) * 1.1, forte ? 8 : 3, forte ? 2 : 1.1));
  }

  ruotaTempesta(a: Autore, durata: number) {
    const raggio = 4, segui = () => a.pos;
    this.forme.nasce('ruota', { x: a.pos.x, y: a.pos.y, z: a.pos.z, raggio, durata: durata + 0.25, colore: COLORI.oro, colore2: COLORI.oroScuro });
    for (let k = 0; k < 5; k++) this.forme.nasce('arco', { x: a.pos.x, y: a.pos.y + 0.75 + (k % 3) * 0.32, z: a.pos.z, dir: a.dir + k * 1.9, raggio: 2.6 + (k % 3) * 0.6, durata: 0.42, ritardo: durata * (0.08 + k * 0.16), colore: k % 2 ? COLORI.acciaio : COLORI.oro, colore2: k % 2 ? COLORI.acciaioScuro : COLORI.oroScuro, inclina: caso(-0.16, 0.16), rolla: caso(-0.12, 0.12), giraAl: 13, segui: () => this.tmp.set(a.pos.x, a.pos.y + 0.75 + (k % 3) * 0.32, a.pos.z) });
    for (let g = 0; g < 3; g++) this.tra(durata * (0.25 + g * 0.27), () => {
      this.regia.scuoti(0.2 + g * 0.12);
      for (let i = 0; i < 20; i++) { const b = caso(0, 6.28), r = caso(1.6, raggio), v = caso(3, 6); this.particelle.nasce({ x: a.pos.x + Math.sin(b) * r, y: a.pos.y + caso(0.1, 1.4), z: a.pos.z + Math.cos(b) * r, vx: Math.cos(b) * v - Math.sin(b) * 1.5, vy: caso(0.6, 2.4), vz: -Math.sin(b) * v - Math.cos(b) * 1.5, durata: caso(0.7, 1.5), colore: Math.random() < 0.5 ? COLORI.foglia : COLORI.fogliaSecca, tipo: FOGLIA, grandezza: caso(0.07, 0.14), peso: 1.6, freno: 1.4 }); }
      for (let i = 0; i < 8; i++) { const b = caso(0, 6.28); this.particelle.nasce({ x: a.pos.x + Math.sin(b) * 3.2, y: a.pos.y + 0.15, z: a.pos.z + Math.cos(b) * 3.2, vx: Math.cos(b) * 3.5, vy: 0.5, vz: -Math.sin(b) * 3.5, durata: caso(0.5, 0.9), colore: COLORI.terra, tipo: POLVERE, grandezza: caso(0.25, 0.5), freno: 2.4 }); }
    });
    this.lampo(a.pos.x, a.pos.y + 1.2, a.pos.z, COLORI.oro, 16, durata); void segui;
  }
  private tmp = new THREE.Vector3();

  caricaLeone(a: Autore, durata: number) {
    this.polvere(a.pos.x, a.pos.z, 14, 3, 1.1);
    this.forme.nasce('leone', { x: a.pos.x, y: a.pos.y + 1.1, z: a.pos.z, dir: a.dir, raggio: 1.05, raggioFinale: 1.3, durata: durata * 0.9, colore: COLORI.oro, colore2: COLORI.brace, segui: () => this.tmp.set(a.pos.x, a.pos.y + 1.1, a.pos.z) });
    for (let k = 0; k < 9; k++) this.tra(durata * k * 0.075, () => { this.polvere(a.pos.x, a.pos.z, 3, 1.4, 0.7); this.scintille(a.pos.x, a.pos.y + caso(0.3, 1.6), a.pos.z, a.dir + Math.PI, 3, COLORI.brace, 0.5, 5); });
    this.tra(durata * 0.72, () => { const x = a.pos.x + Math.sin(a.dir) * 1.2, z = a.pos.z + Math.cos(a.dir) * 1.2; this.forme.nasce('onda', { x, y: a.pos.y, z, raggio: 3.2, durata: 0.6, colore: COLORI.oro, colore2: COLORI.brace }); this.polvere(x, z, 16, 4, 1.3); this.regia.scuoti(0.8); this.lampo(x, a.pos.y + 0.8, z, COLORI.brace, 22, 0.3); });
  }

  fendenteSole(a: Autore, durata: number) {
    // anticipo: il sole si disegna sotto i piedi
    this.forme.nasce('sole', { x: a.pos.x, y: a.pos.y, z: a.pos.z, dir: a.dir, raggio: 2.1, durata: durata * 1.05, colore: COLORI.oro, colore2: COLORI.brace });
    for (let i = 0; i < 26; i++) { const b = caso(0, 6.28), r = caso(0.7, 2); this.particelle.nasce({ x: a.pos.x + Math.sin(b) * r, y: a.pos.y + 0.1, z: a.pos.z + Math.cos(b) * r, vx: -Math.sin(b) * 0.8, vy: caso(1.5, 4), vz: -Math.cos(b) * 0.8, durata: caso(0.4, 0.9), colore: COLORI.oro, tipo: BRACE, grandezza: caso(0.03, 0.07), ritardo: caso(0, durata * 0.35) }); }
    this.tra(durata * 0.30, () => { const q = a.petto(); this.forme.nasce('arco', { x: q.x, y: q.y + 0.1, z: q.z, dir: a.dir, raggio: 3.5, durata: 0.42, colore: COLORI.oro, colore2: COLORI.brace, inclina: 0, rolla: Math.PI / 2 }); });
    this.tra(durata * 0.46, () => {
      const s = Math.sin(a.dir), c = Math.cos(a.dir), px = a.pos.x + s * 1.1, pz = a.pos.z + c * 1.1;
      this.forme.nasce('crepa', { x: px, y: a.pos.y, z: pz, dir: a.dir, raggio: 5.2, durata: 1.7, colore: COLORI.oro, colore2: COLORI.brace });
      this.forme.nasce('onda', { x: px, y: a.pos.y, z: pz, raggio: 3.4, durata: 0.55, colore: COLORI.oro, colore2: COLORI.oroScuro });
      for (let k = 0; k < 3; k++) { const d = 0.6 + k * 1.6, x = px + s * d, z = pz + c * d; this.forme.nasce('colonna', { x, y: this.altezza(x, z), z, raggio: 0.5 + k * 0.12, raggioFinale: 0.85 + k * 0.15, alto: 5.5 - k * 1.1, durata: 0.75, ritardo: k * 0.07, colore: COLORI.oro, colore2: COLORI.brace });
        this.tra(k * 0.07, () => { this.polvere(x, z, 9, 3.2, 1.8); this.scintille(x, this.altezza(x, z) + 0.2, z, a.dir, 12, COLORI.oro, 3.1, 9); }); }
      for (let i = 0; i < 24; i++) { const r = caso(0.3, 5), l = caso(-0.4, 0.4) * r, x = px + s * r + c * l, z = pz + c * r - s * l; this.particelle.nasce({ x, y: this.altezza(x, z) + 0.1, z, vx: caso(-0.4, 0.4), vy: caso(0.8, 2.6), vz: caso(-0.4, 0.4), durata: caso(0.8, 1.8), colore: COLORI.brace, tipo: BRACE, grandezza: caso(0.03, 0.08), ritardo: r * 0.03 }); }
      this.lampo(px + s * 1.5, a.pos.y + 1.4, pz + c * 1.5, COLORI.oro, 34, 0.5); this.regia.scuoti(1.25);
    });
  }

  furia(a: Autore, durata: number, rosso: boolean) {
    const colore = rosso ? COLORI.brace : COLORI.oro, colore2 = rosso ? COLORI.rosso : COLORI.brace; const segui = () => a.pos;
    this.tra(durata * 0.4, () => {
      this.forme.nasce('onda', { x: a.pos.x, y: a.pos.y, z: a.pos.z, raggio: 4, durata: 0.7, colore, colore2 }); this.forme.nasce('aura', { x: a.pos.x, y: a.pos.y, z: a.pos.z, raggio: 1, raggioFinale: 1.12, alto: 2.5, durata: 1.7, colore, colore2, segui });
      this.lampo(a.pos.x, a.pos.y + 1.2, a.pos.z, colore, 24, 0.5); this.regia.scuoti(0.6); this.polvere(a.pos.x, a.pos.z, 14, 4, 0.9);
      for (let i = 0; i < 30; i++) { const b = caso(0, 6.28); this.particelle.nasce({ x: a.pos.x + Math.sin(b) * 0.6, y: a.pos.y + caso(0, 1), z: a.pos.z + Math.cos(b) * 0.6, vx: Math.sin(b) * caso(0.3, 2), vy: caso(1, 3.6), vz: Math.cos(b) * caso(0.3, 2), durata: caso(0.5, 1.3), colore, tipo: BRACE, grandezza: caso(0.03, 0.07), freno: 1 }); }
    });
  }

  aggiorna(t: number, punta?: THREE.Vector3, base?: THREE.Vector3) {
    this.t = t;
    for (let i = this.coda.length - 1; i >= 0; i--) if (this.coda[i].t <= t) this.coda.splice(i, 1)[0].fa();
    this.particelle.aggiorna(t); this.forme.aggiorna(t); if (punta && base) this.scia.aggiorna(t, punta, base);
    for (const l of this.luci) { const e = (t - l.da) / l.durata; l.luce.intensity = e < 1 ? l.forza * (1 - e) * (1 - e) : 0; }
  }
}
