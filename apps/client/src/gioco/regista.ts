// Il regista: riceve i fatti dalla simulazione (Worker o server) e li mette in scena.
// Gli altri si vedono 100 ms nel passato, tra due fotografie vere (docs/21.7).
import type { Scia } from '../effetti/scia.ts';
import * as THREE from 'three';
import { delNinja as delSoloNinja } from '../effetti/ninja.ts';
import { dellEclissario } from '../effetti/eclissario.ts';
import { dellaSciamana } from '../effetti/sciamana.ts';
import type { Evento, IdEntita, SchedaEntita } from '@vaelora/protocol';
import { COLORI, coloriBase, type Autore, type Effetti, type Mira } from '../effetti/abilita.ts';
import { PietraMistica } from '../effetti/pietra.ts';
import { Segnali } from '../effetti/segnali.ts';
import { Creatura, type Corpo } from './creatura.ts';
import { Cose } from './cose.ts';
import { creaGallina } from '../personaggi/gallina.ts';
import { creaSoldato } from '../personaggi/soldato.ts';
import { PORTATA } from './bersagli.ts';
import mostri from '../../../../dati/mostri.json';

/** il colore della Via di chi ha colpito, per le classi che ce l'hanno */ const dellaVia = (id: string | undefined) => delSoloNinja(id) ?? dellEclissario(id) ?? dellaSciamana(id);

const MODELLO = new Map(mostri.mostri.map((m) => [m.id, m.modelloBase]));
/** chi si muove e agisce ma non è né un mostro né una persona ferma del Borgo: il modello dice chi è, qualunque sia il tipo */
const VIVI: Record<string, (id: number) => Promise<Corpo>> = { soldato_borgo: (id) => creaSoldato(id % 2), gallina_nera: () => creaGallina() };
/** Un nemico senza modello deve vedersi lo stesso: finché il suo corpo manca prende quello che gli somiglia di più, a quattro zampe o a due. Appena il file arriva si usa quello. */
const QUATTRO_ZAMPE = /iena|segugio|sciacallo|tigre|cervo|toro/, senzaModello = new Set<string>();
const nasceMostro = (specie: string, base: string, vicino?: number) => {
  const ripiego = () => Creatura.crea(specie, QUATTRO_ZAMPE.test(base + specie) ? 'lupo' : 'scheletro', vicino);
  return senzaModello.has(base) ? ripiego() : Creatura.crea(specie, base, vicino).catch(() => { if (!senzaModello.has(base)) console.warn('manca il modello di', base); senzaModello.add(base); return ripiego(); });
};
const RITARDO = 0.1;
/** Dopo un buco tra due righe: chi era fermo è ripartito da poco, chi è lontano nella folla si era mosso per tutto il tempo (il server lo racconta 5 o 2 volte al secondo). Lo dice la strada fatta: nessuno corre più di CORSA_M metri al secondo. */
const CORSA_M = 7;
export const ripartenza = (u: { t: number; x: number; z: number }, r: { x: number; z: number }, ora: number) => Math.max(u.t, ora - Math.max(0.1, Math.hypot(r.x - u.x, r.z - u.z) / CORSA_M));
/** quanto un'abilità sposta chi la prende (metri disegnati) e di che colore è il colpo */
const PESO: Record<string, { urto: number; colore?: keyof typeof COLORI; /** metri di balzo */ su?: number; /** finisce a terra e si rialza */ cade?: boolean; /** le zampe cedono */ cede?: boolean; /** spinta nella direzione di corsa di chi attacca */ corsa?: boolean; /** il vento lo fa girare su se stesso, in radianti */ gira?: number; /** chi è di lato viene buttato di lato */ apre?: boolean; /** si schiaccia a terra e trema */ trema?: boolean; /** si storce: un colpo a destra, il prossimo a sinistra */ storce?: number; /** secondi per rimettersi */ lungo?: number }> = {
  carica_leone: { urto: 2.2, colore: 'brace', su: 0.55, cade: true, corsa: true }, fendente_sole: { urto: 1.45, su: 0.34, apre: true, storce: 0.3, lungo: 0.85 }, ruota_tempesta: { urto: 0.75, su: 0.2, gira: 1.7, lungo: 0.7 }, colpo_spaccaguardia: { urto: 1.6, colore: 'bronzo', su: 0.2, lungo: 0.8 },
  urlo_guerra: { urto: 1.35, colore: 'bronzo', trema: true, lungo: 1.15 }, pestone_sismico: { urto: 0.7, colore: 'bronzo', su: 0.62, cede: true }, affondo_ruggente: { urto: 0.9, colore: 'brace', storce: 0.55, lungo: 0.5 } };
/** ogni altra abilità: il corpo cede sempre più che con un colpo normale. Le raffiche spingono solo al primo colpo, poi scuotono */ const DI_ABILITA: (typeof PESO)[string] = { urto: 0.95, su: 0.16, storce: 0.32, lungo: 0.72 }, DI_RAFFICA: (typeof PESO)[string] = { urto: 0.45, storce: 0.2, lungo: 0.45 };
/** colpi d'urto: niente segno di lama sul corpo */ const SENZA_TAGLIO = /^(urlo_guerra|pestone_sismico|carica_leone|colpo_spaccaguardia)$/;
const ONDA = /^(urlo_guerra|pestone_sismico)$/;
const base = (m?: string) => (m?.startsWith('base') ? 'base' : m ?? '');
interface Foto { t: number; x: number; z: number; dir: number }
const punto = (p: { x: number; z: number } | null | undefined) => (p ? { x: p.x, z: p.z } : {});
interface Attore { /** quanto il terreno dove la spinta lo ha buttato è più alto di dove stava */ dislivello?: number; /** il Lupo d'Ombra nascosto: si intravede e non si aggancia */ velato?: boolean; /** in mezzo al Passo d'Ombra: per un attimo non si vede */ sparito?: boolean; /** ultimo stato detto al corpo: si può colpire? */ ostile?: boolean; senzaOmbra?: boolean; scheda: SchedaEntita; foto: Foto[]; x: number; y: number; z: number; dir: number; azione: string; corpo: Corpo | null; pietra?: PietraMistica; via: number; /** spinta visiva del colpo: direzione, forza, inizio */ urto: { dir: number; forza: number; da: number; resta?: boolean; /** secondi per tornare al posto */ lungo?: number; su?: number; cede?: boolean; gira?: number; trema?: boolean; storce?: number; /** la spinta disegnata adesso */ ux?: number; uz?: number }; /** dove il corpo è disegnato davvero e quanto si scosta per non entrare negli altri */ fx: number; fz: number; sx: number; sz: number; /** a terra: quanto è rovesciato 0..1, da che lato, e il balzo della caduta */ giu?: { k: number; lato: number; da: number }; /** colpi già mostrati (+) o arrivati prima della lama (-) */ visto?: { mossa: string; t: number; quanti: number } }

export class Regista {
  /** quello che cade a terra e le cose della mappa */ readonly cose: Cose;
  readonly attori = new Map<IdEntita, Attore>(); readonly segnali: Segnali; io: IdEntita = -1; bersaglio: IdEntita | null = null; private scarto: number | null = null; private t = 0; private p = new THREE.Vector3(); private asse = new THREE.Vector3(); private lamaP = new THREE.Vector3(); private lamaB = new THREE.Vector3();
  constructor(private scena: THREE.Object3D, private effetti: Effetti, private altezza: (x: number, z: number) => number, private aiuti: { vicino: number; scuoti(f: number): void; /** da: null = non si sa da dove (chi ha colpito è nascosto) */ ioColpito(da: THREE.Vector3 | null, forte: boolean, pesante: boolean): void; /** secondi in cui si può rispondere a chi ci ha attaccato (dati/regole.json) */ siDifende?: number; /** quota dell'acqua, per i punti di pesca */ acqua?: (x: number, z: number) => number | null; correggi(x: number, z: number, n: number): void; ioMorto(): void; ioRialzato(x: number, z: number): void; creaGiocatore?: (s: SchedaEntita) => Corpo | null; /** in mezzo alla folla: quante abilità altrui si accendono insieme e quanti colpi altrui si segnano al secondo (personaggi/folla.ts) */ tetto?: { effetti: number; colpi: number }; /** dopo che ognuno è al suo posto */ folla?: (dt: number, t: number) => void; /** un giocatore che adesso si può colpire: guerra tra regni. I duelli li sa già il regista */ ostile?: (s: SchedaEntita, x: number, z: number, miHaColpito: boolean) => boolean; /** compila i programmi di un corpo nuovo prima che si veda */ prepara?: (o: THREE.Object3D) => Promise<unknown>; /** dove sta il proprio eroe */ /** il proprio eroe è a terra, e dove ha il petto */ giu?(): boolean; steso?(): { x: number; z: number } | null; io?: () => { x: number; z: number; dir: number } }) { this.segnali = new Segnali(scena, altezza); this.cose = new Cose(scena, altezza, (x, _y, z) => effetti.polvere(x, z, 5, 0.9, 0.3), aiuti.acqua); }

  evento(e: Evento) {
    if ((e.t === 'caduto' && e.chi !== this.io) || (e.t === 'colpo' && e.da === this.io && e.mossa === 'carica_leone')) { const chi = this.attori.get(e.t === 'colpo' ? e.a : e.chi), io = this.aiuti.io?.(); if (this.effetti.allArrivo(() => this.evento(e), e.t === 'colpo' && chi && io ? () => { const q = this.aiuti.io!(); return Math.hypot(chi.x - q.x, chi.z - q.z) < 2.1; } : undefined)) return; } // il leone deve prima arrivare
    switch (e.t) {
      case 'benvenuto': this.svuota(); this.sfida = null; this.offese.clear(); this.compagni.clear(); this.io = e.io; break;
      case 'gruppo': this.compagni = new Set(e.gruppo?.membri.map((m) => m.id)); break;
      case 'appare': this.appare(e.e); break;
      case 'duello': { const d = e.duello; this.segnali.duello(d && d.fase !== 'finito' && d.raggio ? { x: d.x, z: d.z, raggio: d.raggio } : null); if (d && (d.a.id === this.io || d.b.id === this.io)) this.sfida = d.fase === 'finito' ? null : d.a.id === this.io ? d.b.id : d.a.id; break; }
      case 'sparisce': { const a = this.attori.get(e.id); if (!a) break; if (a.scheda.tipo === 'bottino') this.segnali.via(e.id); if (a.pietra && a.pietra.fase !== 'rotta') { a.pietra.libera(); this.inAttesa.delete(e.id); } this.cose.via(e.id); if (this.bersaglio === e.id) this.bersaglio = null; a.via = e.motivo === 'morto' && a.corpo ? this.t + 2.2 : this.t; break; }
      case 'foto': {
        const s = this.t - e.ora; this.scarto = this.scarto === null ? s : Math.min(s, this.scarto + 0.0005);
        for (const r of e.righe) { const a = this.attori.get(r.id); if (!a) { continue; } const u = a.foto[a.foto.length - 1]; if (u && e.ora - u.t > 0.16) { const da = ripartenza(u, r, e.ora); if (da > u.t) a.foto.push({ ...u, t: da }); } else if (!u) a.foto.push({ t: e.ora - 0.1, x: a.x, z: a.z, dir: a.dir }); /* chi sta fermo non manda righe: riparte da dov'era */ a.foto.push({ t: e.ora, x: r.x, z: r.z, dir: r.dir }); if (a.foto.length > 12) a.foto.shift(); a.azione = r.azione; a.scheda.vita = r.vita * a.scheda.vitaMax; }
        break;
      }
      case 'mossa': if (e.chi !== this.io) { const a = this.attori.get(e.chi); if (a) { a.corpo?.mossa(e.mossa, e.durata); if (a.scheda.tipo === 'giocatore') { a.dir = e.dir; if (this.siVede(a, e.durata)) this.effetti.mossa(e.mossa, this.autore(a), e.durata); } } } break;
      case 'mestiere': if (e.chi !== this.io) { const q = e.dove !== undefined ? this.attori.get(e.dove) : undefined; this.attori.get(e.chi)?.corpo?.lavora?.(e.fa, { fase: e.pesca?.fase, dove: q && { x: q.x, y: q.y, z: q.z }, preso: !!e.fine?.preso }); } break;
      case 'gesto': /* in due si balla in due: anche l'altro fa la sua parte */ if (e.con !== undefined && e.con !== this.io) { const q = e.chi === this.io ? this.aiuti.io?.() : this.attori.get(e.chi); if (q) this.attori.get(e.con)?.corpo?.gesto?.(e.id, { x: q.x, z: q.z }); } if (e.chi !== this.io) { const q = e.con === undefined ? undefined : e.con === this.io ? this.aiuti.io?.() : this.attori.get(e.con); this.attori.get(e.chi)?.corpo?.gesto?.(e.id, q && { x: q.x, z: q.z }); } break;
      case 'annuncio': if (e.chiave === 'anello_spezzato') { const io = this.aiuti.io?.(); if (io) this.effetti.anelloSpezzato(io.x, this.altezza(io.x, io.z), io.z); } else if (e.chiave === 'anello_spezzato_altro') for (const a of this.attori.values()) if (a.scheda.tipo === 'giocatore' && a.scheda.nome === e.valori?.chi) this.effetti.anelloSpezzato(a.x, a.y, a.z); break;
      case 'effetto': if (e.id === 'lettura') { const a = this.attori.get(e.su), io = e.su === this.io ? this.aiuti.io?.() : undefined, q = a ?? io; if (q) this.effetti.lettura(q.x, this.altezza(q.x, q.z), q.z, !!e.riuscito, e.grado === 'S' ? 4 : e.grado === 'A' ? 3 : 2); } else if (e.id === 'velo') { const a = this.attori.get(e.su); if (a?.scheda.tipo === 'mostro') { a.velato = e.attivo; a.corpo?.nascondi?.(e.attivo); } } else if (e.su !== this.io && this.attori.get(e.su)?.scheda.tipo === 'giocatore') { const a = this.attori.get(e.su)!; if (a.azione !== 'morto') a.corpo?.canta?.(e.id, e.attivo, e.id === 'rialza' ? this.aTerra(a) : undefined); this.effetti.aura(e.su, e.id, e.attivo, this.autore(a), e.grado ? ' CBAS'.indexOf(e.grado) : 1); } if (e.attivo && e.id === 'caduta') { const a = this.attori.get(e.su); if (a) this.effetti.caduta(a.x + Math.sin(a.urto.dir) * a.urto.forza, a.z + Math.cos(a.urto.dir) * a.urto.forza); } break;
      case 'pericolo': this.segnali.pericolo(e.id, e.forma, e.x, e.z, e.dir, e.durata); break;
      case 'colpo': {
        const a = this.attori.get(e.a), da = this.attori.get(e.da); if (e.tipo === 'mancato' || e.tipo === 'cura') break;
        if (a) { a.scheda.vita = e.vita; const visto = a.visto; if (visto && e.da === this.io && e.tipo !== 'dot' && visto.mossa === base(e.mossa) && visto.quanti > 0 && this.t - visto.t < 0.4) visto.quanti--; else { if (e.da === this.io && e.tipo !== 'dot') { const m = base(e.mossa), v = a.visto; if (v && v.mossa === m && v.quanti < 0 && this.t - v.t < 0.4) { v.quanti--; v.t = this.t; } else a.visto = { mossa: m, t: this.t, quanti: -1 }; } this.botta(a, e); } }
        else if (e.a === this.io) { if (da?.scheda.tipo === 'giocatore' && e.danno > 0 && e.mossa !== 'riflesso' && this.sfida !== e.da) this.offese.set(e.da, this.t + (this.aiuti.siDifende ?? 0)); this.aiuti.ioColpito(da ? this.p.set(da.x, da.y, da.z) : null, e.critico || e.danno > e.vita * 0.15 || !!PESO[e.mossa ?? ''], !!PESO[e.mossa ?? '']); } break;
      }
      case 'caduto': if (e.chi === this.io) this.aiuti.ioMorto(); else { const a = this.attori.get(e.chi); if (a) { a.azione = 'morto'; a.corpo?.stato('morto', 0); this.posto(a); a.urto.da = this.t - 0.03; a.urto.resta = true; this.effetti.caduta(a.x + Math.sin(a.urto.dir) * a.urto.forza, a.z + Math.cos(a.urto.dir) * a.urto.forza); } if (this.bersaglio === e.chi) this.bersaglio = null; } break;
      case 'rialzato': if (e.chi === this.io) this.aiuti.ioRialzato(e.x, e.z); break;
      case 'correggi': this.aiuti.correggi(e.x, e.z, e.n); break;
      case 'livello': { const a = this.attori.get(e.chi); if (a) a.scheda.livello = e.livello; break; }
      case 'pietra': {
        const a = this.attori.get(e.id);
        if (e.fase === 'cade' || e.fase === 'annuncio') { if (!a?.pietra) this.pietra(e.id, e.x, e.z, a?.scheda.modello ?? 'branco')?.cade(this.t, e.tra ?? 2.6); }
        else if (e.fase === 'ondata') a?.pietra?.ondata(e.ondata ?? 1); else if (e.fase === 'rotta') { a?.pietra?.rompi(); if (a) this.spaccata = { x: a.x, z: a.z, t: this.t }; } break;
      }
    }
  }
  /** quanto conta un altro giocatore per chi gioca: 3 il bersaglio o lo sfidante, 2 chi mi ha appena colpito, 1 un compagno di gruppo, 0 gli altri */
  conta(id: IdEntita) { return id === this.bersaglio || id === this.sfida ? 3 : (this.offese.get(id) ?? -1) > this.t ? 2 : this.compagni.has(id) ? 1 : 0; }
  /** Tetto agli effetti altrui: chi conta passa sempre, degli altri si accendono i primi e i più vicini. La mossa del corpo si vede comunque. */
  private accese: number[] = []; private ressa = false; private segni = 0; private segniDa = 0;
  private siVede(a: Attore, durata: number) { const q = this.aiuti.tetto; if (!q || this.conta(a.scheda.id) > 0) return true; const io = this.aiuti.io?.(), d = io ? Math.hypot(a.x - io.x, a.z - io.z) : 0; this.accese = this.accese.filter((v) => v > this.t); if (this.accese.length >= q.effetti * (d < 7 ? 1 : 0.5) || d > 32) return false; this.accese.push(this.t + Math.max(0.6, durata)); return true; }
  private segna(a: Attore, da: IdEntita) { const q = this.aiuti.tetto; if (!q || da === this.io || this.conta(da) > 0 || a.scheda.id === this.bersaglio) return true; if (this.t - this.segniDa > 1) { this.segniDa = this.t; this.segni = 0; } return this.segni++ < q.colpi; }
  /** urlo e pestone viaggiano a terra: chi è lontano li sente quando l'onda gli arriva addosso */
  private attese: { t: number; fa: () => void }[] = [];
  private botta(a: Attore, e: Parameters<Regista['tocca']>[1]) { const io = this.aiuti.io?.(), da = this.attori.get(e.da) ?? io, d = da && ONDA.test(e.mossa ?? '') && e.tipo !== 'dot' ? Math.hypot(a.x - da.x, a.z - da.z) * 0.035 : 0; if (d > 0.03) this.attese.push({ t: this.t + d, fa: () => { if (!a.via) this.tocca(a, e); } }); else this.tocca(a, e); }
  /** il corpo colpito: reazione, spinta, segno della lama */
  private tocca(a: Attore, e: Pick<Extract<Evento, { t: 'colpo' }>, 'da' | 'mossa' | 'tipo' | 'critico'>) {
    const da = this.attori.get(e.da); const pp = PESO[e.mossa ?? ''] ?? (e.tipo === 'abilita' && e.mossa !== 'riflesso' ? (this.t - a.urto.da > 0.45 ? DI_ABILITA : DI_RAFFICA) : undefined); const chiude = /^base[3-5]/.test(e.mossa ?? ''); a.corpo?.colpito(!!pp || chiude, pp?.cade, !!pp); a.pietra?.colpita(); const io = this.aiuti.io?.(), dir = pp?.corsa && e.da === this.io && io ? io.dir : da ? Math.atan2(a.x - da.x, a.z - da.z) : e.da === this.io && io ? Math.atan2(a.x - io.x, a.z - io.z) : 0; if (e.tipo !== 'dot') { const verso = io && e.da === this.io ? io.dir : dir, lato = Math.atan2(Math.sin(Math.atan2(a.x - (da ?? io ?? a).x, a.z - (da ?? io ?? a).z) - verso), Math.cos(Math.atan2(a.x - (da ?? io ?? a).x, a.z - (da ?? io ?? a).z) - verso)); a.urto.dir = pp?.apre && Math.abs(lato) > 0.12 ? verso + Math.sign(lato) * Math.min(1.45, 0.65 + Math.abs(lato) * 1.4) : dir; const segno = lato < 0 ? -1 : 1; a.urto.gira = pp?.gira; a.urto.trema = pp?.trema; a.urto.storce = pp?.storce ? pp.storce * (pp.apre ? -segno : (a.urto.storce ?? -1) > 0 ? -1 : 1) : 0; const peso = pp; const colpoBase = e.critico || e.tipo === 'abilita' || chiude, daLama = e.da === this.io && !SENZA_TAGLIO.test(e.mossa ?? '') ? this.effetti.versoLama(verso) : 0; if (!peso) a.urto.dir -= daLama * 0.35; a.corpo?.frusta?.(a.urto.dir, daLama || (a.scheda.id % 2 ? 0.3 : -0.3), peso ? 1.5 : colpoBase ? 1.1 : 0.75); a.urto.forza = peso ? peso.urto : colpoBase ? 0.55 : 0.3; a.urto.da = this.t - 0.03; a.urto.lungo = peso ? (peso.lungo ?? (peso.cade ? 1.1 : 0.62))  : colpoBase ? 0.5 : 0.4; a.urto.su = peso?.su ?? 0; a.urto.cede = peso?.cede; if (peso) this.effetti.trascina(a.x, a.z, a.urto.dir, peso.urto); } if (e.tipo !== 'dot' && this.segna(a, e.da)) this.effetti.impatto(this.p.set(a.fx, a.y + Math.min(1.1, (a.corpo?.altezza ?? 1.6) * 0.65), a.fz), dir, e.critico || (e.tipo === 'abilita' && !dellaVia(e.mossa)), dellaVia(e.mossa) ?? (PESO[e.mossa ?? '']?.colore ? COLORI[PESO[e.mossa ?? '']!.colore!] : coloriBase(e.da === this.io ? this.effetti.classe : da?.scheda.modello)[0]), e.da === this.io, !SENZA_TAGLIO.test(e.mossa ?? ''), a.corpo?.altezza);
  }
  /** la lama del proprio eroe tocca adesso: il corpo reagisce subito, il danno arriva quando lo dice la simulazione (docs/21.7) */
  anticipa(nome: string, x: number, z: number, dir: number, colpo = 1) {
    const zona = PORTATA[nome]; if (!zona || nome === 'carica_leone') return; const m = nome === 'attacco' ? 'base' : nome;
    for (const a of this.attori.values()) {
      if (!this.nemico(a) || a.azione === 'morto' || a.via) continue;
      const d = Math.hypot(a.x - x, a.z - z), g = Math.atan2(a.x - x, a.z - z) - dir, k = Math.abs(Math.atan2(Math.sin(g), Math.cos(g))); if (d > zona[0] * 0.94 || (k > zona[1] * 0.9 && d > 1.2)) continue;
      const v = a.visto; if (v && v.mossa === m && v.quanti < 0 && this.t - v.t < 0.4) { v.quanti++; continue; } // la simulazione è arrivata prima
      if (v && v.mossa === m && v.quanti > 0 && this.t - v.t < 0.4) { v.quanti++; v.t = this.t; } else a.visto = { mossa: m, t: this.t, quanti: 1 };
      this.botta(a, { da: this.io, mossa: nome === 'attacco' ? 'base' + colpo : nome, tipo: nome === 'attacco' ? 'normale' : 'abilita', critico: false });
    }
  }
  /** chi muore cade in un posto libero: non dentro un altro corpo né sotto i piedi dell'eroe */
  private posto(a: Attore) {
    const ingombri: { x: number; z: number }[] = []; for (const b of this.attori.values()) if (b !== a && b.corpo && Math.hypot(b.x - a.x, b.z - a.z) < 5) ingombri.push(b.urto.resta ? { x: b.x + Math.sin(b.urto.dir) * b.urto.forza, z: b.z + Math.cos(b.urto.dir) * b.urto.forza } : { x: b.fx, z: b.fz }); const io = this.aiuti.io?.(); if (io) ingombri.push(io);
    let meglio = -1e9, dir = a.urto.dir, forza = 1.15; for (let k = 0; k < 15; k++) { const g = a.urto.dir + (k % 5 - 2) * 0.42, f = 1.05 + Math.floor(k / 5) * 0.5, x = a.x + Math.sin(g) * f, z = a.z + Math.cos(g) * f; let v = 9; for (const o of ingombri) v = Math.min(v, Math.hypot(o.x - x, o.z - z)); v = Math.min(v, 1.5) - Math.abs(k % 5 - 2) * 0.05 - f * 0.12; if (v > meglio) { meglio = v; dir = g; forza = f; } } a.urto.dir = dir; a.urto.forza = forza;
  }
  /** quanti nemici vivi stanno intorno, entro otto metri */
  intorno(x: number, z: number) { let n = 0; for (const a of this.attori.values()) if (a.scheda.tipo === 'mostro' && a.azione !== 'morto' && !a.via && Math.hypot(a.x - x, a.z - z) < 8) n++; return n; }
  /** i corpi vivi non si compenetrano: ognuno si scosta un poco, solo nel disegno */
  private vicini: Attore[] = [];
  private scosta(dt: number) {
    const v = this.vicini, io = this.aiuti.io?.(), k = 1 - Math.exp(-13 * dt);
    for (const a of v) { let sx = 0, sz = 0; const r = this.largo(a); for (const b of v) { if (b === a) continue; let dx = a.x + a.sx - b.x - b.sx, dz = a.z + a.sz - b.z - b.sz, d = Math.hypot(dx, dz); const m = this.ingombro(a, -dx, -dz) + this.ingombro(b, dx, dz); if (d >= m) continue; if (d < 0.02) { dx = a.scheda.id > b.scheda.id ? 1 : -1; dz = 0.3; d = 1; } const f = ((m - d) / d) * 0.5; sx += dx * f; sz += dz * f; }
      if (io) { let dx = a.x + a.sx - io.x, dz = a.z + a.sz - io.z, d = Math.hypot(dx, dz); const m = Math.max(r + (a.scheda.tipo === 'giocatore' ? 1.35 : 0.55), this.ingombro(a, -dx, -dz) + (a.azione === 'attacca' ? 1 : 0.6)); if (d < m) { if (d < 0.02) { dx = Math.sin(a.dir + Math.PI); dz = Math.cos(a.dir + Math.PI); d = 1; } const f = (m - d) / d; sx += dx * f; sz += dz * f; } }
      const l = Math.hypot(a.sx + sx, a.sz + sz), largo = a.scheda.tipo === 'giocatore' ? 2.2 : 1.8, q = l > largo ? largo / l : 1; const libero = sx === 0 && sz === 0; a.sx += ((libero ? a.sx * 0.9 : (a.sx + sx) * q) - a.sx) * k; a.sz += ((libero ? a.sz * 0.9 : (a.sz + sz) * q) - a.sz) * k; }
  }
  /** quanto spazio occupa verso un punto: le bestie sono lunghe, conta il muso e non il centro */
  private ingombro(a: Attore, dx: number, dz: number) { const r = this.largo(a), l = a.corpo?.lungo ?? 0, d = Math.hypot(dx, dz) || 1, k = Math.abs((dx * Math.sin(a.dir) + dz * Math.cos(a.dir)) / d); return l > r ? r + (l - r) * k * k : r; }
  /** metri dal centro al muso verso un punto: chi attacca si ferma prima */
  muso(id: IdEntita, x: number, z: number) { const a = this.attori.get(id); return !a ? 0.5 : a.pietra ? 1.6 : this.ingombro(a, x - a.x, z - a.z); }
  private largo(a: Attore) { return Math.min(1.1, 0.34 + (a.corpo?.altezza ?? 1) * 0.24); }
  /** chi si può colpire: mostri, Pietre, lo sfidante di un duello, un nemico dell'altro regno */
  private sfida: IdEntita | null = null; /** chi ci ha attaccato, e fino a quando possiamo rispondere */ private offese = new Map<IdEntita, number>(); private compagni = new Set<IdEntita>();
  nemico(a: Attore) { return (a.scheda.tipo === 'mostro' && !a.velato) || a.scheda.tipo === 'pietra' || (a.scheda.tipo === 'giocatore' && (this.sfida === a.scheda.id || (!this.compagni.has(a.scheda.id) && (!!a.scheda.ostile || !!this.aiuti.ostile?.(a.scheda, a.x, a.z, (this.offese.get(a.scheda.id) ?? -1) > this.t))))); }
  /** distanza dell'ultimo nemico sulla linea della carica, larga due metri; null se la strada è libera */
  fondo(x: number, z: number, dir: number, lunga: number) { let d0: number | null = null; const s = Math.sin(dir), c = Math.cos(dir); for (const a of this.attori.values()) { if (!this.nemico(a) || a.azione === 'morto') continue; const dx = a.x - x, dz = a.z - z, av = dx * s + dz * c, la = Math.abs(dx * c - dz * s); if (av > 0 && av < lunga && la < 1.4) d0 = Math.max(d0 ?? 0, av); } return d0; }
  /** il corpo su cui cade un'abilità: posizione disegnata, altezza vera */
  sotto(x: number, z: number, dir: number, raggio: number, arco: number): Mira | null { const a = this.mira(x, z, dir, raggio, arco); return a ? { get x() { return a.fx; }, get y() { return a.y; }, get z() { return a.fz; }, alto: a.corpo?.altezza ?? (a.pietra ? 2.4 : 1.6) } : null; }
  /** tutti i corpi a tiro, dal più vicino */
  tutti(x: number, z: number, dir: number, raggio: number, arco: number): Mira[] { const v: { d: number; a: Attore }[] = []; for (const a of this.attori.values()) { if (!this.nemico(a) || a.azione === 'morto' || a.via) continue; const d = Math.hypot(a.x - x, a.z - z), g = Math.atan2(a.x - x, a.z - z) - dir; if (d <= raggio && Math.abs(Math.atan2(Math.sin(g), Math.cos(g))) <= arco) v.push({ d, a }); } return v.sort((p, q) => p.d - q.d).map(({ a }) => ({ x: a.fx, y: a.y, z: a.fz, alto: a.corpo?.altezza ?? (a.pietra ? 2.4 : 1.6) })); }
  /** chi ha davanti un ALTRO giocatore quando colpisce: il nostro eroe se è un nemico, e i mostri. Mai sé stesso */
  private colpiti(chi: Attore, raggio: number, arco: number): Mira[] {
    const v: { d: number; m: Mira }[] = [], io = this.aiuti.io?.(), prova = (x: number, z: number, m: () => Mira) => { const d = Math.hypot(x - chi.x, z - chi.z), g = Math.atan2(x - chi.x, z - chi.z) - chi.dir; if (d <= raggio && (d < 0.6 || Math.abs(Math.atan2(Math.sin(g), Math.cos(g))) <= arco)) v.push({ d, m: m() }); };
    if (io && this.nemico(chi)) prova(io.x, io.z, () => ({ x: io.x, y: this.altezza(io.x, io.z), z: io.z, alto: 1.85 }));
    for (const a of this.attori.values()) if (a !== chi && (a.scheda.tipo === 'mostro' || a.scheda.tipo === 'pietra') && a.azione !== 'morto' && !a.via) prova(a.x, a.z, () => ({ x: a.fx, y: a.y, z: a.fz, alto: a.corpo?.altezza ?? (a.pietra ? 2.4 : 1.6) }));
    return v.sort((p, q) => p.d - q.d).map((q) => q.m);
  }
  private inAttesa = new Map<IdEntita, PietraMistica>();
  private pietra(id: IdEntita, x: number, z: number, legge: string) { let p = this.inAttesa.get(id); if (!p) { p = new PietraMistica(this.scena, this.effetti, this.altezza, x, z, legge, this.aiuti.scuoti); this.inAttesa.set(id, p); } const a = this.attori.get(id); if (a) a.pietra = p; return p; }
  /** ora della simulazione secondo l'ultima fotografia */
  ora(t: number) { return t - (this.scarto ?? 0); }
  private autori = new WeakMap<Attore, Autore>();
  /** il compagno a terra più vicino: chi lo rialza si inginocchia accanto a lui */
  aTerra(da: { x: number; z: number }): { x: number; z: number } | undefined { let q: { x: number; z: number } | undefined, l = 4; const io = this.aiuti.io?.(), tutti = [...this.attori.values()].filter((a) => a.scheda.tipo === 'giocatore' && a.azione === 'morto').map((a) => ({ a, x: a.x, z: a.z, ...punto(a.corpo?.steso?.()) })) as { a?: unknown; x: number; z: number }[]; if (io && this.aiuti.giu?.()) tutti.push({ x: io.x, z: io.z, ...punto(this.aiuti.steso?.()) }); for (const a of tutti) { const d = Math.hypot(a.x - da.x, a.z - da.z); if (a.a !== da && d < l) { l = d; q = { x: a.x, z: a.z }; } } return q; }
  private autore(a: Attore): Autore { let q = this.autori.get(a); if (!q) { const pos = new THREE.Vector3(), petto = new THREE.Vector3(); q = { classe: a.scheda.tipo === 'giocatore' ? a.scheda.modello : undefined, get arma() { return a.scheda.aspetto?.arma; }, get pos() { return pos.set(a.x, a.y, a.z); }, get dir() { return a.dir; }, get giu() { return a.azione === 'morto'; }, steso: () => a.corpo?.steso?.() ?? null, petto: () => petto.set(a.x, a.y + 1.22, a.z), mira: (r, arco) => this.colpiti(a, r, arco)[0] ?? null, tutti: (r, arco) => this.colpiti(a, r, arco), corpo: (si) => { a.sparito = !si; } }; this.autori.set(a, q); } return q; }
  svuota() {
    for (const [id, a] of this.attori) { if (a.corpo) { this.scena.remove(a.corpo.radice); a.corpo.libera(); } if (a.scheda.tipo === 'bottino') this.segnali.via(id); this.effetti.via(id); }
    this.attori.clear(); for (const p of this.inAttesa.values()) p.libera(); this.inAttesa.clear(); this.cose.svuota(); this.segnali.duello(null); this.scarto = null; this.bersaglio = null;
  }
  /** chi è appena caduto lì vicino: ciò che lascia esce dal suo corpo */
  /** l'ultima Pietra rotta: il suo bottino ne esce a pioggia */ private spaccata: { x: number; z: number; t: number } | null = null;
  private caduto(x: number, z: number) { const s = this.spaccata; if (s && this.t - s.t < 1.5 && Math.hypot(s.x - x, s.z - z) < 12) return { x: s.x, z: s.z, alto: 2.2 }; let m: { x: number; z: number; alto?: number } | null = null, d0 = 5; for (const a of this.attori.values()) { if (a.azione !== 'morto' || !a.corpo) continue; const d = Math.hypot(a.x - x, a.z - z); if (d < d0) { d0 = d; m = { x: a.fx, z: a.fz }; } } return m; }
  private appare(s: SchedaEntita) {
    if (s.id === this.io) return; const gia = this.attori.get(s.id); if (gia) { gia.scheda = s; gia.via = 0; gia.corpo?.aspetto?.(s.aspetto); gia.corpo?.scheda?.(s); return; } // stessa entità di nuovo: è cambiato l'aspetto
    const a: Attore = { scheda: s, foto: [], x: s.x, y: this.altezza(s.x, s.z), z: s.z, dir: s.dir, azione: 'fermo', corpo: null, via: 0, fx: s.x, fz: s.z, sx: 0, sz: 0, urto: { dir: 0, forza: 0, da: -9 } }; this.attori.set(s.id, a);
    const vivo = VIVI[s.modello]; if (vivo) { void vivo(s.id).then(async (c) => { await this.aiuti.prepara?.(c.radice); if (this.attori.get(s.id) !== a) return c.libera(); a.corpo = c; this.scena.add(c.radice); }).catch((e) => console.error('persona', s.modello, e)); return; }
    if (s.tipo === 'png' || s.tipo === 'bottino') { const da = this.caduto(s.x, s.z); this.cose.nasce(s, da); if (s.tipo === 'bottino') this.segnali.bottino(s.id, s.x, s.z, s.rarita ?? 'comune', da ? this.cose.volo(s.id, da) : 0); }
    else if (s.tipo === 'pietra') { const p = this.pietra(s.id, s.x, s.z, s.modello); if (p.fase === 'nascosta') p.cade(this.t - 1, 0.01); a.pietra = p; }
    else if (s.tipo === 'mostro') nasceMostro(s.modello, MODELLO.get(s.modello) ?? s.modello, this.aiuti.vicino).then(async (c) => { await this.aiuti.prepara?.(c.radice); if (this.attori.get(s.id) !== a) return; a.corpo = c; c.terra = this.altezza; if (a.velato) c.nascondi(true); this.scena.add(c.radice); }).catch((e) => console.error('mostro', s.modello, e));
    else if (s.tipo === 'giocatore') { a.corpo = this.aiuti.creaGiocatore?.(s) ?? null; a.corpo?.aspetto?.(s.aspetto); a.corpo?.scheda?.(s); if (a.corpo) this.scena.add(a.corpo.radice); }
  }
  /** il nemico più vicino davanti a chi attacca, entro l'arco: aiuto alla mira (docs/04.2) */
  mira(x: number, z: number, dir: number, raggio = 5, arco = 1.05): Attore | null {
    let meglio: Attore | null = null, d0 = 1e9; for (const a of this.attori.values()) { if (!this.nemico(a) || a.azione === 'morto') continue; const d = Math.hypot(a.x - x, a.z - z); if (d > raggio) continue; let k = Math.atan2(a.x - x, a.z - z) - dir; k = Math.abs(Math.atan2(Math.sin(k), Math.cos(k))); if (k > arco && d > 1.6) continue; const v = d + k * 1.5; if (v < d0) { d0 = v; meglio = a; } } return meglio;
  }
  aggiorna(dt: number, t: number, camera: THREE.Vector3) {
    this.t = t; if (this.attese.length) { const ora = this.attese.filter((q) => q.t <= t); if (ora.length) { this.attese = this.attese.filter((q) => q.t > t); for (const q of ora) q.fa(); } } const vista = t - (this.scarto ?? 0) - RITARDO; this.vicini.length = 0; for (const a of this.attori.values()) if (a.corpo && a.azione !== 'morto' && !a.via && (a.scheda.tipo === 'mostro' || (a.scheda.tipo === 'giocatore' && this.nemico(a))) && Math.hypot(a.x - camera.x, a.z - camera.z) < 22) this.vicini.push(a); if (this.vicini.length > 40) { const q = (a: Attore) => (a.x - camera.x) ** 2 + (a.z - camera.z) ** 2; this.vicini.sort((a, b) => q(a) - q(b)).length = 40; } this.scosta(dt);
    let genti = 0; for (const [id, a] of this.attori) {
      if (a.scheda.tipo === 'giocatore') genti++; if (a.via && t > a.via) { if (a.corpo) { this.scena.remove(a.corpo.radice); a.corpo.libera(); } this.attori.delete(id); this.effetti.via(id); continue; }
      const f = a.foto; let v = 0;
      if (f.length) { while (f.length > 2 && f[1].t <= vista) f.shift(); const p = f[0], q = f[1] ?? p, k = q === p ? 1 : Math.max(0, Math.min(1.5, (vista - p.t) / (q.t - p.t))); const nx = p.x + (q.x - p.x) * k, nz = p.z + (q.z - p.z) * k; v = q === p ? 0 : Math.hypot(q.x - p.x, q.z - p.z) / (q.t - p.t); a.x = nx; a.z = nz; const dd = Math.atan2(Math.sin(q.dir - a.dir), Math.cos(q.dir - a.dir)); a.dir += dd * Math.min(1, dt * 12); a.y = this.altezza(nx, nz); }
      a.pietra?.aggiorna(dt, t);
      if (a.corpo) { const d = Math.hypot(a.x - camera.x, a.z - camera.z); a.corpo.radice.visible = d < 90 && !a.sparito; const u = (t - a.urto.da) / (a.urto.lungo ?? 0.32), sp = a.urto.resta ? a.urto.forza * (1 - (1 - Math.min(1, u * 1.15)) ** 3) : u < 1 ? a.urto.forza * (u < 0.22 ? 1 - (1 - u / 0.22) ** 3 : (1 - (u - 0.22) / 0.78) ** 2) : 0, ux0 = Math.sin(a.urto.dir) * sp, uz0 = Math.cos(a.urto.dir) * sp, /* un colpo nuovo riparte da dov'è, senza scatti */ kk = a.corpo.molle ? 1 - Math.exp(-30 * dt) : 1, ux = (a.urto.ux = (a.urto.ux ?? 0) + (ux0 - (a.urto.ux ?? 0)) * kk), uz = (a.urto.uz = (a.urto.uz ?? 0) + (uz0 - (a.urto.uz ?? 0)) * kk); const volo = Math.min(1, (t - a.urto.da) / 0.42), su = a.urto.su && volo < 1 ? a.urto.su * 4 * volo * (1 - volo) * Math.min(1, 1.2 / a.corpo.altezza) : 0; a.fx = a.x + a.sx + ux; a.fz = a.z + a.sz + uz; /* la spinta lo porta altrove: su un pendio il terreno là è più alto o più basso */ if (Math.abs(sp) < 0.03) a.dislivello = 0; else if (!a.urto.resta || u < 1 || a.dislivello === undefined) a.dislivello = this.altezza(a.fx, a.fz) - a.y; a.corpo.radice.position.set(a.fx, a.y + a.dislivello + su - (a.via ? Math.max(0, 0.7 - (a.via - t)) * 0.9 : 0), a.fz); const g0 = (t - a.urto.da - 0.36) / 0.75, cede = a.urto.cede && g0 > 0 && g0 < 1 && !a.urto.resta ? Math.sin(Math.min(1, g0 * 3.2) * 1.57) * (1 - Math.max(0, (g0 - 0.45) / 0.55) ** 2) : 0; const vivo = u >= 0 && u < 1 && !a.urto.resta, onda = vivo ? (u < 0.2 ? 1 - (1 - u / 0.2) ** 2 : (1 - (u - 0.2) / 0.8) ** 1.5) : 0, paura = a.urto.trema ? Math.min(1, onda * 1.6) : 0; a.corpo.radice.scale.set(1 + cede * 0.07 + paura * 0.04, 1 - cede * 0.3 - paura * 0.17, 1 + cede * 0.07); a.corpo.radice.rotation.set(0, a.dir + (a.urto.gira && vivo ? a.urto.gira * onda : 0) + paura * Math.sin(t * 61) * 0.035, 0); if (paura) a.corpo.radice.position.x += Math.sin(t * 73) * 0.014 * paura; if (a.urto.storce && vivo) a.corpo.radice.rotateOnWorldAxis(this.asse.set(Math.sin(a.dir), 0, Math.cos(a.dir)), a.urto.storce * onda); if (sp > 0.005 && !a.urto.resta && !a.corpo.molle) { const k = Math.min(0.75, sp * 0.75) * (a.urto.trema ? 0.35 : a.urto.lungo! > 1 ? 0.25 : 1); a.corpo.radice.rotateOnWorldAxis(this.asse.set(Math.cos(a.urto.dir), 0, -Math.sin(a.urto.dir)), k); } if ((a.azione === 'a_terra' && !a.corpo.sa?.('caduto')) || a.giu) { // travolto: vola un attimo, rotola sul fianco, resta giù, si rialza
          const g = (a.giu ??= { k: 0, lato: Math.sin(a.urto.dir - a.dir) >= 0 ? -1 : 1, da: t }), sotto = a.azione === 'a_terra'; g.k += ((sotto ? 1 : 0) - g.k) * (1 - Math.exp(-(sotto ? 15 : 9) * dt)); const h = a.corpo.altezza, w = Math.min(1, (t - g.da) / 0.38);
          a.corpo.radice.rotateZ(g.lato * g.k * 1.42); a.corpo.radice.position.y += Math.sin(w * Math.PI) * 0.55 * Math.min(1, 1.3 / h) + g.k * h * 0.16; if (w >= 1 && !sotto && g.k < 0.02) a.giu = undefined; }
        if (d < 90) { a.corpo.stato(a.azione as never, v); a.corpo.aggiorna(dt, this.ressa && a.scheda.tipo === 'mostro' && id !== this.bersaglio ? d * 2.4 : d); /* in mezzo a tanta gente le bestie prendono prima la forma leggera, e quelle dietro non fanno ombra */ if (a.scheda.tipo === 'mostro') { const via = this.ressa && d > (a.senzaOmbra ? 12 : 14); if (via !== !!a.senzaOmbra) { a.senzaOmbra = via; a.corpo.radice.traverse((o) => { if (o.name === 'fusa_ombra') o.visible = !via; }); } } if (a.corpo.nemico) { const si = this.nemico(a); if (si !== !!a.ostile) { a.ostile = si; a.corpo.nemico(si); } } if (d < 20 && a.corpo.lama?.(this.lamaP, this.lamaB)) this.effetti.altraLama(this.autore(a), t, !!a.corpo.taglia, this.lamaP, this.lamaB, (a.corpo as { p?: { coppia?: Scia['coppia'] } }).p?.coppia ?? null); } }
    }
    this.aiuti.folla?.(dt, t); this.ressa = genti > 20; for (const [id, p] of this.inAttesa) { if (p.finita) { p.libera(); this.inAttesa.delete(id); } else if (!this.attori.has(id)) p.aggiorna(dt, t); }
    const b = this.bersaglio !== null ? this.attori.get(this.bersaglio) : null; this.segnali.bersaglio(b ? { x: b.corpo ? b.fx : b.x, z: b.corpo ? b.fz : b.z, raggio: b.pietra ? 2.4 : 0.95, ostile: this.nemico(b), rosso: b.scheda.tipo === 'giocatore' } : null); this.segnali.aggiorna(t); this.cose.aggiorna(t, camera);
  }
}
