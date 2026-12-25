// Scena di prova della folla (docs/36): 125 giocatori finti attorno al proprio eroe, per guardarla e per misurarla. Non c'entra con il gioco vero: parla al regista con gli stessi fatti che manda il server.
//   ?folla=piazza   gente che cammina, corre, sta ferma, saluta            ?folla=caccia   tutti addosso a una Pietra e ai suoi mostri
//   &ninja=1        uno su cinque è un Ninja, una su quattro è donna        &quanti=125     quanti giocatori            &ondate=1   ogni quattro secondi trenta se ne vanno e trenta arrivano, tutti insieme
import { creaVicini } from '@vaelora/mappe';
import type { Azione, Evento, MappaSim, SchedaEntita } from '@vaelora/protocol';

const PRIMO = 900000, MOSSE = ['ruota_tempesta', 'carica_leone', 'fendente_sole', 'colpo_spaccaguardia', 'urlo_guerra', 'pestone_sismico', 'affondo_ruggente'], NOMI = ['Aldren', 'Bryna', 'Corvan', 'Delia', 'Eskar', 'Fiora', 'Garrel', 'Hild', 'Isolde', 'Jorun', 'Kaelen', 'Lyra'];
/** armature miste: quattro su dieci portano la pesante, in serie diverse */
const ARMATURE = ['corazza_5', 'corazza_10', 'corazza_20', 'corazza_5', 'corazza_26', 'corazza_15', 'corazza_38', 'corazza_10', 'corazza_52', 'corazza_1'];
interface Finto { s: SchedaEntita; x: number; z: number; dir: number; mx: number; mz: number; vel: number; azione: Azione; fa: number; colpo: number; posto: number; mosso: boolean }

export class FollaDiProva {
  private g: Finto[] = []; private mostri: Finto[] = []; private seme = 7; private n = 0; private prossimaFoto = 0; private giro = 0; private prossimaOnda = 6; private vicini: ReturnType<typeof creaVicini>;
  constructor(private tipo: 'piazza' | 'caccia', private quanti: number, private ondate: boolean, private mappa: MappaSim, private centro: { x: number; z: number }, private ninja = false) { this.vicini = creaVicini(mappa.ostacoli); }
  private coda: Evento[] = []; private manda(e: Evento) { this.coda.push(e); }
  private caso(a = 0, b = 1) { this.seme = (this.seme * 16807) % 2147483647; return a + (b - a) * (this.seme / 2147483647); }
  private libero(x: number, z: number) {
    for (const o of this.vicini(x, z)) { const dx = x - o.x, dz = z - o.z; if (o.f === 'cerchio') { if (Math.hypot(dx, dz) < o.r + 0.45) return false; } else { const c = Math.cos(o.giro), s = Math.sin(o.giro); if (Math.abs(dx * c - dz * s) < o.mx + 0.45 && Math.abs(dx * s + dz * c) < o.mz + 0.45) return false; } }
    return true;
  }
  private strada(ax: number, az: number, bx: number, bz: number) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 0.5); for (let i = 1; i <= n; i++) if (!this.libero(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n)) return false; return true; }
  private punto(r0: number, r1: number) { for (let k = 0; k < 40; k++) { const a = this.caso(0, 6.283), r = Math.sqrt(this.caso(r0 * r0, r1 * r1)), x = this.centro.x + Math.sin(a) * r, z = this.centro.z + Math.cos(a) * r; if (this.libero(x, z)) return { x, z }; } return { x: this.centro.x, z: this.centro.z }; }
  private nuovo(): Finto {
    const i = this.n++, caccia = this.tipo === 'caccia', vicino = caccia ? i % 5 < 2 : i % 4 === 0, p = this.punto(vicino ? 2.6 : 6, vicino ? 7 : caccia ? 20 : 26), piu = [0, 3, 7, 5, 9, 0, 8, 6, 7, 4][i % 10];
    const s: SchedaEntita = { id: PRIMO + i, tipo: 'giocatore', modello: this.ninja && i % 5 === 3 ? 'ninja' : 'guerriero', nome: NOMI[i % 12] + ' ' + i, livello: 40, x: p.x, z: p.z, dir: this.caso(-3.14, 3.14), vita: 1000, vitaMax: 1000, regno: i % 3 === 2 ? 'umbrar' : 'solenne', corpo: this.ninja && i % 4 === 1 ? 'f' : 'm', fattezze: this.ninja ? { volto: i % 5, capelli: i % 3, tinta: (i * 7) % 6, pelle: i % 7 === 6 ? 1 + (i % 3) : 0 } : undefined, aspetto: { arma: (this.ninja && i % 5 === 3 ? ['pugnali_', 'arco_', 'spada_'][Math.floor(i / 5) % 3] : i % 5 < 2 ? 'spadone_' : 'spada_') + 38, armatura: ARMATURE[(this.ninja ? i + Math.floor(i / 10) : i) % ARMATURE.length], piuArma: piu, piuArmatura: Math.max(0, piu - (i % 2)) } };
    return { s, x: p.x, z: p.z, dir: s.dir, mx: p.x, mz: p.z, vel: 0, azione: 'fermo', fa: this.caso(0, 4), colpo: this.caso(0, 1.2), posto: 0, mosso: true };
  }
  private entra() { const f = this.nuovo(); this.g.push(f); this.manda({ t: 'appare', e: f.s }); }
  private comincia() {
    for (let i = 0; i < this.quanti; i++) this.entra(); if (this.tipo !== 'caccia') return;
    this.manda({ t: 'appare', e: { id: PRIMO - 1, tipo: 'pietra', modello: 'branco', nome: 'Pietra', livello: 20, x: this.centro.x, z: this.centro.z, dir: 0, vita: 9e5, vitaMax: 9e5 } });
    for (let i = 0; i < 14; i++) { const p = this.punto(3.5, 14), s: SchedaEntita = { id: PRIMO - 100 + i, tipo: 'mostro', modello: 'lupo_grigio', nome: 'Lupo', livello: 12, x: p.x, z: p.z, dir: this.caso(-3, 3), vita: 9e4, vitaMax: 9e4 }; this.mostri.push({ s, x: p.x, z: p.z, dir: s.dir, mx: p.x, mz: p.z, vel: 0, azione: 'fermo', fa: this.caso(0, 3), colpo: this.caso(0, 2), posto: 0, mosso: true }); this.manda({ t: 'appare', e: s }); }
  }
  private muovi(f: Finto, dt: number) {
    const dx = f.mx - f.x, dz = f.mz - f.z, d = Math.hypot(dx, dz), m = f.vel * dt; if (d <= m || !f.vel) { if (f.vel) { f.vel = 0; f.azione = 'fermo'; f.mosso = true; } return; }
    f.x += (dx / d) * m; f.z += (dz / d) * m; f.dir = Math.atan2(dx, dz); f.azione = f.vel > 3 ? 'corre' : 'cammina'; f.mosso = true;
  }
  private va(f: Finto, r0: number, r1: number, vel: number) { for (let k = 0; k < 6; k++) { const p = this.punto(r0, r1); if (this.strada(f.x, f.z, p.x, p.z)) { f.mx = p.x; f.mz = p.z; f.vel = vel; return; } } }
  /** I fatti di questo fotogramma. dt della partita; ora = orologio della simulazione, lo stesso delle fotografie vere */
  aggiorna(dt: number, ora: number): Evento[] { if (!this.g.length) this.comincia(); else this.vive(dt, ora); const v = this.coda; this.coda = []; return v; }
  private vive(dt: number, ora: number) {
    const caccia = this.tipo === 'caccia';
    if (this.ondate && (this.prossimaOnda -= dt) < 0) { this.prossimaOnda = 4; for (const f of this.g.splice(0, 30)) this.manda({ t: 'sparisce', id: f.s.id, motivo: 'lontano' }); for (let i = 0; i < 30; i++) this.entra(); }
    for (const f of this.g) {
      if (f.azione === 'morto' || f.azione === 'a_terra') { if ((f.fa -= dt) < 0) { f.azione = 'fermo'; f.fa = 1; f.mosso = true; } continue; }
      this.muovi(f, dt); f.fa -= dt; f.colpo -= dt;
      if (caccia) {
        if (f.vel) continue; const b = this.mostri[f.s.id % this.mostri.length], db = Math.hypot(b.x - f.x, b.z - f.z), aLui = db < 4 ? b : this.centro; f.azione = 'attacca';
        if (f.fa < 0) { f.fa = this.caso(2, 7); if (this.caso() < 0.06) { f.azione = 'a_terra'; f.fa = 1.7; f.mosso = true; continue; } if (this.caso() < 0.55) { this.va(f, 2.6, this.caso() < 0.5 ? 7 : 19, 5.6); continue; } }
        if (f.colpo < 0) {
          f.dir = Math.atan2(aLui.x - f.x, aLui.z - f.z); f.mosso = true; const ab = this.caso() < 0.3; f.posto = (f.posto + 1) % 4; const mossa = ab ? MOSSE[Math.floor(this.caso(0, MOSSE.length - 0.01))] : 'base' + (f.posto + 1), durata = ab ? 1.1 : 0.62; f.colpo = durata + this.caso(0, 0.5);
          this.manda({ t: 'mossa', chi: f.s.id, mossa, dir: f.dir, durata, impatti: [durata * 0.4], grado: 'B' }); const vicino = Math.hypot(this.centro.x - f.x, this.centro.z - f.z); if (vicino < 9 && this.caso() < 0.35) this.manda({ t: 'colpo', da: f.s.id, a: db < 4 ? b.s.id : PRIMO - 1, danno: 90, critico: this.caso() < 0.1, tipo: ab ? 'abilita' : 'normale', vita: 8e4, mossa });
        }
      } else if (f.fa < 0 && !f.vel) { f.fa = this.caso(1.5, 7); const k = this.caso(); if (k < 0.5) this.va(f, 2.6, 26, this.caso() < 0.55 ? 1.5 : 5.8); else if (k < 0.72) this.manda({ t: 'mossa', chi: f.s.id, mossa: 'saluto', dir: f.dir, durata: 1.6, impatti: [] }); else { f.dir += this.caso(-1.2, 1.2); f.mosso = true; } }
    }
    for (const m of this.mostri) { this.muovi(m, dt); if ((m.colpo -= dt) > 0) continue; m.colpo = this.caso(1.3, 2.6); const v = this.g[Math.floor(this.caso(0, this.g.length - 0.01))]; if (Math.hypot(v.x - m.x, v.z - m.z) < 6 && v.azione !== 'a_terra') { m.dir = Math.atan2(v.x - m.x, v.z - m.z); m.mosso = true; this.manda({ t: 'mossa', chi: m.s.id, mossa: 'attacca1', dir: m.dir, durata: 0.9, impatti: [0.4] }); this.manda({ t: 'colpo', da: m.s.id, a: v.s.id, danno: 40, critico: false, tipo: 'normale', vita: 700, mossa: 'attacca1' }); } else if (!m.vel && this.caso() < 0.4) this.va(m, 3.5, 13, 3.5); }
    // come il server: chi è vicino dieci volte al secondo, gli altri cinque
    if (ora < this.prossimaFoto) return; this.prossimaFoto = ora + 0.1; this.giro++; const righe = []; for (const f of [...this.mostri, ...this.g]) { const vicino = Math.hypot(f.x - this.centro.x, f.z - this.centro.z) < 12; if (!f.mosso || (!vicino && (this.giro + f.s.id) % 2)) continue; f.mosso = f.vel > 0; righe.push({ id: f.s.id, x: f.x, z: f.z, dir: f.dir, azione: f.azione, vita: 0.8 }); }
    this.manda({ t: 'foto', ora, n: 0, righe });
  }
}
