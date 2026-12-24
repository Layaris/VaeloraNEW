// Il regista: riceve i fatti dalla simulazione (Worker o server) e li mette in scena.
// Gli altri si vedono 100 ms nel passato, tra due fotografie vere (docs/21.7).
import * as THREE from 'three';
import type { Evento, IdEntita, SchedaEntita } from '@vaelora/protocol';
import { COLORI, type Autore, type Effetti } from '../effetti/abilita.ts';
import { PietraMistica } from '../effetti/pietra.ts';
import { Segnali } from '../effetti/segnali.ts';
import { Creatura, type Corpo } from './creatura.ts';
import mostri from '../../../../dati/mostri.json';

const MODELLO = new Map(mostri.mostri.map((m) => [m.id, m.modelloBase]));
const RITARDO = 0.1;
/** quanto un'abilità sposta chi la prende (metri disegnati) e di che colore è il colpo */
const PESO: Record<string, { urto: number; colore?: keyof typeof COLORI }> = { carica_leone: { urto: 1.9, colore: 'brace' }, fendente_sole: { urto: 1.3 }, ruota_tempesta: { urto: 0.75 }, colpo_spaccaguardia: { urto: 1.4, colore: 'bronzo' }, urlo_guerra: { urto: 1.6, colore: 'bronzo' }, pestone_sismico: { urto: 0.9, colore: 'bronzo' }, affondo_ruggente: { urto: 1, colore: 'brace' } };
interface Foto { t: number; x: number; z: number; dir: number }
interface Attore { scheda: SchedaEntita; foto: Foto[]; x: number; y: number; z: number; dir: number; azione: string; corpo: Corpo | null; pietra?: PietraMistica; via: number; /** spinta visiva del colpo: direzione, forza, inizio */ urto: { dir: number; forza: number; da: number; resta?: boolean; /** secondi per tornare al posto */ lungo?: number }; /** a terra: quanto è rovesciato 0..1, da che lato, e il balzo della caduta */ giu?: { k: number; lato: number; da: number } }

export class Regista {
  readonly attori = new Map<IdEntita, Attore>(); readonly segnali: Segnali; io: IdEntita = -1; bersaglio: IdEntita | null = null; private scarto: number | null = null; private t = 0; private p = new THREE.Vector3(); private asse = new THREE.Vector3();
  constructor(private scena: THREE.Object3D, private effetti: Effetti, private altezza: (x: number, z: number) => number, private aiuti: { vicino: number; scuoti(f: number): void; ioColpito(da: THREE.Vector3, forte: boolean): void; correggi(x: number, z: number, n: number): void; ioMorto(): void; ioRialzato(x: number, z: number): void; creaGiocatore?: (s: SchedaEntita) => Corpo | null }) { this.segnali = new Segnali(scena, altezza); }

  evento(e: Evento) {
    switch (e.t) {
      case 'benvenuto': this.svuota(); this.io = e.io; break;
      case 'appare': this.appare(e.e); break;
      case 'sparisce': { const a = this.attori.get(e.id); if (!a) break; if (a.scheda.tipo === 'bottino') this.segnali.via(e.id); if (this.bersaglio === e.id) this.bersaglio = null; a.via = e.motivo === 'morto' && a.corpo ? this.t + 2.2 : this.t; break; }
      case 'foto': {
        const s = this.t - e.ora; this.scarto = this.scarto === null ? s : Math.min(s, this.scarto + 0.0005);
        for (const r of e.righe) { const a = this.attori.get(r.id); if (!a) { continue; } const u = a.foto[a.foto.length - 1]; if (u && e.ora - u.t > 0.16) a.foto.push({ ...u, t: e.ora - 0.1 }); else if (!u) a.foto.push({ t: e.ora - 0.1, x: a.x, z: a.z, dir: a.dir }); /* chi sta fermo non manda righe: riparte da dov'era */ a.foto.push({ t: e.ora, x: r.x, z: r.z, dir: r.dir }); if (a.foto.length > 12) a.foto.shift(); a.azione = r.azione; a.scheda.vita = r.vita * a.scheda.vitaMax; }
        break;
      }
      case 'mossa': if (e.chi !== this.io) { const a = this.attori.get(e.chi); if (a) { a.corpo?.mossa(e.mossa, e.durata); if (a.scheda.tipo === 'giocatore') { a.dir = e.dir; this.effetti.mossa(e.mossa, this.autore(a), e.durata); } } } break;
      case 'effetto': if (e.attivo && e.id === 'caduta') { const a = this.attori.get(e.su); if (a) this.effetti.caduta(a.x + Math.sin(a.urto.dir) * a.urto.forza, a.z + Math.cos(a.urto.dir) * a.urto.forza); } break;
      case 'pericolo': this.segnali.pericolo(e.id, e.forma, e.x, e.z, e.dir, e.durata); break;
      case 'colpo': {
        const a = this.attori.get(e.a), da = this.attori.get(e.da); if (e.tipo === 'mancato' || e.tipo === 'cura') break;
        if (a) { a.scheda.vita = e.vita; a.corpo?.colpito(!!PESO[e.mossa ?? '']); a.pietra?.colpita(); const dir = da ? Math.atan2(a.x - da.x, a.z - da.z) : 0; if (e.tipo !== 'dot') { a.urto.dir = dir; const peso = PESO[e.mossa ?? '']; a.urto.forza = peso ? peso.urto : e.critico || e.tipo === 'abilita' ? 0.6 : 0.36; a.urto.da = this.t; a.urto.lungo = peso ? 0.62 : 0.32; if (peso) this.effetti.trascina(a.x, a.z, dir, peso.urto); } if (e.tipo !== 'dot') this.effetti.impatto(this.p.set(a.x, a.y + Math.min(1.1, (a.corpo?.altezza ?? 1.6) * 0.65), a.z), dir, e.critico || e.tipo === 'abilita', COLORI[PESO[e.mossa ?? '']?.colore ?? 'oro'], e.da === this.io); }
        else if (e.a === this.io && da) this.aiuti.ioColpito(this.p.set(da.x, da.y, da.z), e.critico || e.danno > e.vita * 0.15); break;
      }
      case 'caduto': if (e.chi === this.io) this.aiuti.ioMorto(); else { const a = this.attori.get(e.chi); if (a) { a.azione = 'morto'; a.corpo?.stato('morto', 0); a.urto.forza = 1.15; a.urto.da = this.t; a.urto.resta = true; this.effetti.caduta(a.x + Math.sin(a.urto.dir) * 1.1, a.z + Math.cos(a.urto.dir) * 1.1); } if (this.bersaglio === e.chi) this.bersaglio = null; } break;
      case 'rialzato': if (e.chi === this.io) this.aiuti.ioRialzato(e.x, e.z); break;
      case 'correggi': this.aiuti.correggi(e.x, e.z, e.n); break;
      case 'livello': { const a = this.attori.get(e.chi); if (a) a.scheda.livello = e.livello; break; }
      case 'pietra': {
        const a = this.attori.get(e.id);
        if (e.fase === 'cade' || e.fase === 'annuncio') { if (!a?.pietra) this.pietra(e.id, e.x, e.z, a?.scheda.modello ?? 'branco')?.cade(this.t, e.tra ?? 2.6); }
        else if (e.fase === 'ondata') a?.pietra?.ondata(e.ondata ?? 1); else if (e.fase === 'rotta') a?.pietra?.rompi(); break;
      }
    }
  }
  private inAttesa = new Map<IdEntita, PietraMistica>();
  private pietra(id: IdEntita, x: number, z: number, legge: string) { let p = this.inAttesa.get(id); if (!p) { p = new PietraMistica(this.scena, this.effetti, this.altezza, x, z, legge, this.aiuti.scuoti); this.inAttesa.set(id, p); } const a = this.attori.get(id); if (a) a.pietra = p; return p; }
  /** ora della simulazione secondo l'ultima fotografia */
  ora(t: number) { return t - (this.scarto ?? 0); }
  private autori = new WeakMap<Attore, Autore>();
  private autore(a: Attore): Autore { let q = this.autori.get(a); if (!q) { const pos = new THREE.Vector3(), petto = new THREE.Vector3(); q = { get pos() { return pos.set(a.x, a.y, a.z); }, get dir() { return a.dir; }, petto: () => petto.set(a.x, a.y + 1.22, a.z) }; this.autori.set(a, q); } return q; }
  svuota() {
    for (const [id, a] of this.attori) { if (a.corpo) { this.scena.remove(a.corpo.radice); a.corpo.libera(); } if (a.scheda.tipo === 'bottino') this.segnali.via(id); }
    this.attori.clear(); this.scarto = null; this.bersaglio = null;
  }
  private appare(s: SchedaEntita) {
    if (s.id === this.io) return; const gia = this.attori.get(s.id); if (gia) { gia.scheda = s; gia.via = 0; return; } // stessa entità di nuovo: è cambiato l'aspetto
    const a: Attore = { scheda: s, foto: [], x: s.x, y: this.altezza(s.x, s.z), z: s.z, dir: s.dir, azione: 'fermo', corpo: null, via: 0, urto: { dir: 0, forza: 0, da: -9 } }; this.attori.set(s.id, a);
    if (s.tipo === 'bottino') this.segnali.bottino(s.id, s.x, s.z, s.rarita ?? 'comune');
    else if (s.tipo === 'pietra') { const p = this.pietra(s.id, s.x, s.z, s.modello); if (p.fase === 'nascosta') p.cade(this.t - 1, 0.01); a.pietra = p; }
    else if (s.tipo === 'mostro') Creatura.crea(s.modello, MODELLO.get(s.modello) ?? s.modello, this.aiuti.vicino).then((c) => { if (this.attori.get(s.id) !== a) return; a.corpo = c; this.scena.add(c.radice); }).catch(() => {});
    else if (s.tipo === 'giocatore') { a.corpo = this.aiuti.creaGiocatore?.(s) ?? null; if (a.corpo) this.scena.add(a.corpo.radice); }
  }
  /** il nemico più vicino davanti a chi attacca, entro l'arco: aiuto alla mira (docs/04.2) */
  mira(x: number, z: number, dir: number, raggio = 5, arco = 1.05): Attore | null {
    let meglio: Attore | null = null, d0 = 1e9; for (const a of this.attori.values()) { if ((a.scheda.tipo !== 'mostro' && a.scheda.tipo !== 'pietra') || a.azione === 'morto') continue; const d = Math.hypot(a.x - x, a.z - z); if (d > raggio) continue; let k = Math.atan2(a.x - x, a.z - z) - dir; k = Math.abs(Math.atan2(Math.sin(k), Math.cos(k))); if (k > arco && d > 1.6) continue; const v = d + k * 1.5; if (v < d0) { d0 = v; meglio = a; } } return meglio;
  }
  aggiorna(dt: number, t: number, camera: THREE.Vector3) {
    this.t = t; const vista = t - (this.scarto ?? 0) - RITARDO;
    for (const [id, a] of this.attori) {
      if (a.via && t > a.via) { if (a.corpo) { this.scena.remove(a.corpo.radice); a.corpo.libera(); } this.attori.delete(id); continue; }
      const f = a.foto; let v = 0;
      if (f.length) { while (f.length > 2 && f[1].t <= vista) f.shift(); const p = f[0], q = f[1] ?? p, k = q === p ? 1 : Math.max(0, Math.min(1.5, (vista - p.t) / (q.t - p.t))); const nx = p.x + (q.x - p.x) * k, nz = p.z + (q.z - p.z) * k; v = q === p ? 0 : Math.hypot(q.x - p.x, q.z - p.z) / (q.t - p.t); a.x = nx; a.z = nz; const dd = Math.atan2(Math.sin(q.dir - a.dir), Math.cos(q.dir - a.dir)); a.dir += dd * Math.min(1, dt * 12); a.y = this.altezza(nx, nz); }
      a.pietra?.aggiorna(dt, t);
      if (a.corpo) { const d = Math.hypot(a.x - camera.x, a.z - camera.z); a.corpo.radice.visible = d < 90; const u = (t - a.urto.da) / (a.urto.lungo ?? 0.32), sp = a.urto.resta ? a.urto.forza * (1 - (1 - Math.min(1, u * 0.7)) ** 3) : u < 1 ? a.urto.forza * (u < 0.22 ? 1 - (1 - u / 0.22) ** 3 : (1 - (u - 0.22) / 0.78) ** 2) : 0, ux = Math.sin(a.urto.dir) * sp, uz = Math.cos(a.urto.dir) * sp; a.corpo.radice.position.set(a.x + ux, a.y - (a.via ? Math.max(0, 0.7 - (a.via - t)) * 0.9 : 0), a.z + uz); a.corpo.radice.rotation.set(0, a.dir, 0); if (sp > 0.005 && !a.urto.resta) { const k = sp * 0.75; a.corpo.radice.rotateOnWorldAxis(this.asse.set(Math.cos(a.urto.dir), 0, -Math.sin(a.urto.dir)), k); } if (a.azione === 'a_terra' || a.giu) { // travolto: vola un attimo, rotola sul fianco, resta giù, si rialza
          const g = (a.giu ??= { k: 0, lato: Math.sin(a.urto.dir - a.dir) >= 0 ? -1 : 1, da: t }), sotto = a.azione === 'a_terra'; g.k += ((sotto ? 1 : 0) - g.k) * (1 - Math.exp(-(sotto ? 15 : 9) * dt)); const h = a.corpo.altezza, w = Math.min(1, (t - g.da) / 0.38);
          a.corpo.radice.rotateZ(g.lato * g.k * 1.42); a.corpo.radice.position.y += Math.sin(w * Math.PI) * 0.55 * Math.min(1, 1.3 / h) + g.k * h * 0.16; if (w >= 1 && !sotto && g.k < 0.02) a.giu = undefined; }
        if (d < 90) { a.corpo.stato(a.azione as never, v); a.corpo.aggiorna(dt, d); } }
    }
    for (const [id, p] of this.inAttesa) if (!this.attori.has(id)) p.aggiorna(dt, t);
    const b = this.bersaglio !== null ? this.attori.get(this.bersaglio) : null; this.segnali.bersaglio(b ? { x: b.x, z: b.z, raggio: b.pietra ? 2.4 : 0.95, ostile: b.scheda.ostile ?? b.scheda.tipo === 'mostro' } : null); this.segnali.aggiorna(t);
  }
}
