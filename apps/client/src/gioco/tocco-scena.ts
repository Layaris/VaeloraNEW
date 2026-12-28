// Il dito e il mouse sul mondo: si tocca un nemico e l'eroe gli va addosso e lo colpisce finché cade; si clicca a terra e ci cammina;
// si tocca una persona o un oggetto e ci va da solo. Tenendo premuto si colpisce sul posto o si cammina verso il puntatore.
import * as THREE from 'three';
import type { IdEntita } from '@vaelora/protocol';
import type { Azioni } from './azioni.ts';
import type { Partita } from './partita.ts';
import { daLontano, portataArma } from './portata.ts';

/** sotto questo tempo è un clic, sopra è "tenuto premuto" (secondi) */ const BREVE = 0.22;
/** quanto si può sbagliare di mira, in pixel */ const MARGINE = { mouse: 12, tocco: 30 };
/** metri dal muso: qui si comincia a colpire, qui si torna a inseguire */ const COLPISCE = 1.5, INSEGUE = 2.3;
const LONTANO = 70, PARLA = 2.6, RACCOGLIE = 1.4, FERMO_IN = 0.7;
/** vene ed erbe si lavorano da vicino, se no il piccone batte l'aria: metri a cui fermarsi, null per tutto il resto */
export const daVicino = (modello: string) => (modello.startsWith('vena_') ? 1.5 : modello.startsWith('erba_') ? 0.95 : null);

/** distanza tra un raggio (origine, direzione unitaria) e un'asta verticale alta h piantata in (x, y, z); `t` = quanto è lontana lungo il raggio */
export function vicinoAllAsta(o: THREE.Vector3, d: THREE.Vector3, x: number, y: number, z: number, h: number): { dist: number; t: number } {
  const wx = o.x - x, wy = o.y - y, wz = o.z - z, b = d.y, dd = d.x * wx + d.y * wy + d.z * wz, e = wy, den = 1 - b * b; let s = den < 1e-6 ? 0 : (e - b * dd) / den; s = Math.min(h, Math.max(0, s));
  const t = Math.max(0, b * s - dd); return { t, dist: Math.hypot(wx + d.x * t, wy + d.y * t - s, wz + d.z * t) };
}
/** dove il raggio incontra il terreno; null se va in cielo */
export function suolo(o: THREE.Vector3, d: THREE.Vector3, altezza: (x: number, z: number) => number, max = LONTANO): { x: number; z: number; t: number } | null {
  let prima = 0; for (let t = 0.5; t < max; t += Math.max(0.25, t * 0.03)) { if (o.y + d.y * t < altezza(o.x + d.x * t, o.z + d.z * t)) { let a = prima, b = t; for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (o.y + d.y * m < altezza(o.x + d.x * m, o.z + d.z * m)) b = m; else a = m; } return { x: o.x + d.x * b, z: o.z + d.z * b, t: b }; } prima = t; } return null;
}

type Cosa = { che: 'nemico' | 'persona' | 'bottino' | 'giocatore'; id: IdEntita } | { che: 'terra'; x: number; z: number };
interface Aiuti { camera: THREE.PerspectiveCamera; tela: HTMLElement; altezza(x: number, z: number): number; partita(): Partita | null; io: { x: number; z: number }; azioni: Azioni; levetta: { x: number; y: number }; /** segno d'oro dove si va */ segna(x: number, z: number): void }

export class ToccoScena {
  private o = new THREE.Vector3(); private d = new THREE.Vector3(); private t = 0;
  /** il dito o il mouse è giù sul mondo */ private giu: { id: number; x: number; y: number; da: number; che: Cosa['che'] | null; tenuto: 'colpi' | 'cammina' | null } | null = null;
  private mio = false; private insegue: IdEntita | null = null; private addosso = false; private va: { che: 'persona' | 'bottino'; id: IdEntita } | null = null;
  private fermo = { x: 0, z: 0, t: 0, volte: 0, lato: 1, fino: -1, gx: 0, gz: 0 }; private passata = 0;
  private diti = new Map<number, { x: number; y: number; da: number; molti: boolean }>();
  constructor(private q: Aiuti) {
    const mondo = (e: Event) => { const n = e.target; return n === q.tela || n === document.body || n === document.documentElement ? 'mouse' as const : n instanceof Element && n.classList.contains('zona-camera') ? 'tocco' as const : null; };
    addEventListener('pointerdown', (e) => {
      const dove = mondo(e); if (!dove || q.partita()?.interfaccia?.finestraAperta) return;
      if (dove === 'tocco' || e.pointerType === 'touch') { for (const f of this.diti.values()) f.molti = true; this.diti.set(e.pointerId, { x: e.clientX, y: e.clientY, da: performance.now(), molti: this.diti.size > 0 }); return; }
      if (e.button === 0) this.premi(e.pointerId, e.clientX, e.clientY);
    }, true);
    addEventListener('pointermove', (e) => { if (this.giu?.id === e.pointerId) { this.giu.x = e.clientX; this.giu.y = e.clientY; } else if (e.pointerType === 'mouse' && !e.buttons && performance.now() - this.passata > 90) { this.passata = performance.now(); const c = mondo(e) && this.sotto(e.clientX, e.clientY, MARGINE.mouse); q.tela.style.cursor = !c || c.che === 'terra' ? '' : c.che === 'nemico' ? 'crosshair' : 'pointer'; } }, true);
    addEventListener('pointerup', (e) => {
      if (this.giu?.id === e.pointerId && e.button === 0) this.lascia();
      const f = this.diti.get(e.pointerId); this.diti.delete(e.pointerId); const guida = !!(q.levetta.x || q.levetta.y); if (!f || (f.molti && !guida) || performance.now() - f.da > 300 || Math.hypot(e.clientX - f.x, e.clientY - f.y) > 12) return;
      // mentre un pollice corre con la levetta, l'altro dito può scegliere il nemico: lo prende di mira e basta, senza togliere i comandi
      const c = this.sotto(e.clientX, e.clientY, MARGINE.tocco); if (c && c.che !== 'terra') if (!guida) this.scegli(c); else if (c.che === 'nemico' || c.che === 'giocatore') q.partita()?.scegli(c.id);
    }, true);
    addEventListener('pointercancel', (e) => { this.diti.delete(e.pointerId); }, true); addEventListener('blur', () => { this.diti.clear(); if (this.giu?.tenuto) this.ferma(); this.giu = null; });
  }
  /** l'interfaccia manda "attacca" con lo stesso clic: se il clic è già nostro, lì non serve */
  mangia(premuto: boolean) { const si = this.mio; if (!premuto) this.mio = false; return si; }
  /** il giocatore ha preso i comandi: non si va più da soli */
  ferma() { const p = this.q.partita(); if (this.insegue !== null || this.giu?.tenuto === 'colpi') this.q.azioni.tenuto = false; if (p && (this.insegue !== null || this.va || this.giu?.tenuto === 'cammina')) p.meta = null; this.insegue = null; this.va = null; this.addosso = false; }
  /** Il gioco sta per usare qualcosa: se è una vena o un'erba ancora lontana ci va prima a piedi, e la usa quando arriva. Vero = ci pensa lui. */
  accosta(c: { t: string; id?: IdEntita }): boolean {
    const p = this.q.partita(), a = c.t === 'interagisci' && p && !p.morto ? p.regista.attori.get(c.id!) : undefined, da = a && daVicino(a.scheda.modello); if (!a || !da) return false;
    const d = Math.hypot(a.x - this.q.io.x, a.z - this.q.io.z); if (d < da + 0.15 || d > 6 || this.arreso === c.id) { this.arreso = null; return false; }
    this.ferma(); this.riparti(); this.va = { che: 'persona', id: c.id! }; return true;
  }
  /** non si riesce ad arrivare più vicino di così: si usa da qui */ private arreso: IdEntita | null = null;
  /** sta inseguendo o colpendo da solo */ get attivo() { return this.insegue; }

  sotto(px: number, py: number, margine: number): Cosa | null {
    const p = this.q.partita(), c = this.q.camera; if (!p) return null; this.o.setFromMatrixPosition(c.matrixWorld); this.d.set((px / innerWidth) * 2 - 1, 1 - (py / innerHeight) * 2, 0.5).unproject(c).sub(this.o).normalize();
    const terra = suolo(this.o, this.d, this.q.altezza), pixel = (2 * Math.tan((c.fov * Math.PI) / 360)) / innerHeight; let meglio: Cosa | null = null, v0 = 1e9;
    for (const [id, a] of p.regista.attori) {
      if (a.via || a.azione === 'morto' || a.corpo?.radice.visible === false) continue; const tipo = a.scheda.tipo, nemico = p.regista.nemico(a), alto = tipo === 'pietra' ? 2.6 : tipo === 'bottino' ? 0.5 : a.corpo?.altezza ?? 1.8;
      const largo = tipo === 'pietra' ? 1.2 : tipo === 'bottino' ? 0.45 : tipo === 'mostro' ? Math.max(0.4, alto * 0.35, (a.corpo?.lungo ?? 0) * 0.7) : 0.42, { dist, t } = vicinoAllAsta(this.o, this.d, a.corpo ? a.fx : a.x, a.y, a.corpo ? a.fz : a.z, alto);
      const fuori = dist - largo, m = margine * pixel * t; if (fuori > m || t > LONTANO || (terra && t > terra.t + 3)) continue;
      const v = t + Math.max(0, fuori) * 8 + (nemico ? 0 : 1.5); if (v >= v0) continue; v0 = v; meglio = { che: nemico ? 'nemico' : tipo === 'bottino' ? 'bottino' : tipo === 'giocatore' ? 'giocatore' : 'persona', id };
    }
    return meglio ?? (terra && { che: 'terra', x: terra.x, z: terra.z });
  }
  private premi(id: number, x: number, y: number) { const c = this.sotto(x, y, MARGINE.mouse); this.mio = true; this.giu = { id, x, y, da: this.t, che: c?.che ?? null, tenuto: null }; if (c && c.che !== 'terra') this.scegli(c); }
  private scegli(c: Cosa) {
    const p = this.q.partita(); if (!p || p.morto || c.che === 'terra') return; if (c.che === 'giocatore') { p.scegli(c.id); return; } this.ferma(); this.riparti();
    if (c.che === 'nemico') { p.scegli(c.id); this.insegue = c.id; } else this.va = { che: c.che, id: c.id };
  }
  private riparti() { Object.assign(this.fermo, { x: this.q.io.x, z: this.q.io.z, t: this.t, volte: 0, fino: -1 }); }
  private lascia() {
    const g = this.giu!; this.giu = null; const p = this.q.partita(); if (!p) return; if (g.tenuto === 'colpi') { this.q.azioni.tenuto = false; return; } if (g.tenuto || g.che !== 'terra') return;
    const c = this.sotto(g.x, g.y, 0); if (!c || c.che !== 'terra' || p.morto) return; this.ferma(); this.q.azioni.tenuto = false; this.riparti(); p.meta = { x: c.x, z: c.z }; this.q.segna(c.x, c.z);
  }
  /** a ogni passo di gioco, prima di decidere dove si va */
  aggiorna(t: number) {
    this.t = t; const { io, azioni, levetta } = this.q, p = this.q.partita(); if (!p) return; const guida = !!(levetta.x || levetta.y);
    if (p.morto || p.interfaccia?.finestraAperta) { this.ferma(); this.giu = null; return; } if (guida && (this.insegue !== null || this.va)) this.ferma();
    const g = this.giu; if (g && (g.che === 'terra' || g.che === null) && t - g.da > BREVE) {
      if (!g.tenuto) { this.ferma(); g.tenuto = guida || p.regista.mira(io.x, io.z, 0, daLontano(portataArma(p.aspettoMio?.arma, p.stato?.via)) ? 14 : 5, 4) ? 'colpi' : 'cammina'; this.riparti(); }
      if (g.tenuto === 'colpi') azioni.tenuto = true; else if (!guida) { const c = this.sotto(g.x, g.y, 0); if (c?.che === 'terra' && Math.hypot(c.x - io.x, c.z - io.z) > 1.2) p.meta = { x: c.x, z: c.z }; }
    }
    const id = this.insegue ?? this.va?.id; if (id === undefined || id === null) { if (p.meta && !g) this.bloccato(p, p.meta); return; }
    const a = p.regista.attori.get(id); if (!a || a.via || a.azione === 'morto' || (this.insegue !== null && (p.regista.bersaglio !== id || !p.regista.nemico(a)))) return this.ferma();
    const x = this.insegue !== null && a.corpo ? a.fx : a.x, z = this.insegue !== null && a.corpo ? a.fz : a.z, d = Math.hypot(x - io.x, z - io.z); if (d > LONTANO) return this.ferma();
    if (this.insegue !== null) { const manca = d - p.regista.muso(id, io.x, io.z); const portata = portataArma(p.aspettoMio?.arma, p.stato?.via), lungo = daLontano(portata) ? portata - 1 - COLPISCE : 0; /* con l'arco ci si ferma a tiro */ this.addosso = manca < lungo + (this.addosso ? INSEGUE - (lungo ? 0.3 : 0) : COLPISCE); azioni.tenuto = this.addosso; if (this.addosso) { p.meta = null; this.riparti(); return; } }
    else if (d < (this.va!.che === 'persona' ? daVicino(a.scheda.modello) ?? PARLA : RACCOGLIE)) { const v = this.va!; this.ferma(); if (v.che === 'bottino') p.invia({ t: 'raccogli', id }); else if (p.interfaccia?.interagisci) p.interfaccia.interagisci(id); else p.invia({ t: 'interagisci', id }); return; }
    p.meta = { x, z }; if (this.bloccato(p, p.meta)) { this.ferma(); if (daVicino(a.scheda.modello) && d < 5) { this.arreso = id; p.interfaccia?.interagisci?.(id); } }
  }
  /** se non si avanza si prova a girare attorno, prima da un lato e poi dall'altro; alla quarta volta ci si ferma */
  private bloccato(p: Partita, meta: { x: number; z: number }): boolean {
    const f = this.fermo, { io, azioni } = this.q; if (this.t < f.fino) { p.meta = { x: f.gx, z: f.gz }; return false; } if (f.fino > 0) { f.fino = -1; f.t = this.t; f.x = io.x; f.z = io.z; if (this.insegue === null && !this.va) p.meta = { x: this.verso.x, z: this.verso.z }; return false; }
    if (azioni.ora || !p.puoAgire) { f.t = this.t; f.x = io.x; f.z = io.z; return false; } if (this.t - f.t < FERMO_IN) return false; const fatto = Math.hypot(io.x - f.x, io.z - f.z); f.t = this.t; f.x = io.x; f.z = io.z; if (fatto > 0.9) return false;
    if (++f.volte > 3) { p.meta = null; return true; } const dir = Math.atan2(meta.x - io.x, meta.z - io.z) + f.lato * 1.25; f.lato = -f.lato; this.verso.x = meta.x; this.verso.z = meta.z; f.fino = this.t + 0.6 + f.volte * 0.25; f.gx = io.x + Math.sin(dir) * 6; f.gz = io.z + Math.cos(dir) * 6; p.meta = { x: f.gx, z: f.gz }; return false;
  }
  private verso = { x: 0, z: 0 };
}
