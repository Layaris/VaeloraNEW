// Archivio: quello che l'interfaccia sa del mondo, preso solo dagli eventi della simulazione.
import type { Azione, Evento, IdEntita, Oggetto, RigaAmico, SchedaEntita, StatoGiocatore, StatoGruppo } from '@vaelora/protocol';
import { MOSTRI } from '@vaelora/shared';
import { haTesto, t, tr } from './dom.ts';

/** 'Spada del Borgo +3' o '46 aurei': si traduce il nome, il resto resta */
const nomeCaduto = (s: string) => { const m = /^(.*?)( \+\d+)?$/.exec(s)!; return tr(m[1]) + (m[2] ?? ''); };

/** da quanti livelli in più una Pietra è troppo forte per chi guarda */ export const PIETRA_TROPPO_FORTE = 3; /** più vicino di così (metri) una Pietra in piedi si vede di sicuro */ const PIETRA_SI_VEDE = 30;
export interface Ente { e: SchedaEntita; x: number; z: number; dir: number; /** 0..1 */ vita: number; azione: Azione; effetti: Map<string, { finoA: number; durata: number }>; colpitoA: number }
export type Campo = keyof StatoGiocatore | 'gruppo' | 'invito' | 'mappa' | 'effetti' | 'compagnia';

export class Archivio {
  io: IdEntita = -1; ora = 0; mappa = '';
  stato: StatoGiocatore | null = null; gruppo: StatoGruppo | null = null;
  invito: { da: IdEntita; nome: string } | null = null;
  /** gli amici, come li ha detti il server l'ultima volta */ amici: RigaAmico[] = [];
  /** la mia Compagnia, la carta di fondazione e gli inviti, come li ha detti il server l'ultima volta */ compagnia: Extract<Evento, { t: 'compagnia' }> | null = null;
  enti = new Map<IdEntita, Ente>();
  /** esperienza persa nella caduta di adesso (0 = niente): la dice l'annuncio dell'Eco */ ecoPersa = 0;
  /** battuto da un giocatore: che cosa è caduto, o l'anello che si è spezzato al suo posto */ perso: { chiave: string; valori: Record<string, string | number> } | null = null;
  /** chi mi ha battuto adesso: nome e livello, per la finestra della caduta */ battutoDa: { nome: string; livello: number; mostro: boolean } | null = null;
  /** Vendetta (docs/11.10): nome → fino a quando posso colpirlo io, e fino a quando può colpirmi lui */ vendette = { mie: new Map<string, number>(), sue: new Map<string, number>() };
  effettiMiei = new Map<string, { finoA: number; durata: number }>();
  /** Pietre, vene, pesci e mostri con un nome che sente il famiglio di adesso. Quello che già si vede segue l'entità vera e non si ripete */ sentite: Extract<Evento, { t: 'segnalati' }>['cose'] = [];
  segnalati() {
    const v: { cosa: 'pietra' | 'vena' | 'pesci' | 'nome'; x: number; z: number; nome?: string }[] = []; for (const q of this.sentite) { let x = q.x, z = q.z, detta = false; const nome = q.nome && nomeCaduto(q.nome); if (q.cosa === 'pietra' || q.cosa === 'nome') for (const n of this.enti.values()) { if (q.cosa === 'pietra') { if (n.e.tipo === 'pietra' && Math.hypot(n.x - x, n.z - z) < 4) detta = true; } else if (n.e.tipo === 'mostro' && n.e.nome === nome) { x = n.x; z = n.z; if (n.azione === 'morto') detta = true; } } if (!detta) v.push({ cosa: q.cosa, x, z, ...(nome && { nome }) }); }
    return v;
  }
  /** le Pietre annunciate o cadute lontano: l'annuncio dice a tutti dove sono, e chi ne cerca una ci va anche dopo che l'avviso è sparito. `a` = quando tocca terra */ cadute = new Map<IdEntita, { x: number; z: number; livello: number; a: number }>();
  /** la Pietra da cui andare: quella che si vede, poi la più vicina annunciata che non sia troppo forte. Niente = non se ne conosce nessuna. Se si è già sul posto e non c'è, si è spenta: si dimentica */
  pietraPiuVicina(): { x: number; z: number; /** ce n'è solo una che lo butterebbe a terra */ forte?: boolean } | undefined {
    const io = this.enti.get(this.io), via = (q: { x: number; z: number }) => Math.hypot(q.x - (io?.x ?? 0), q.z - (io?.z ?? 0)), forte = (this.stato?.livello ?? 1) + PIETRA_TROPPO_FORTE, dove = (n?: { x: number; z: number }) => n && { x: n.x, z: n.z, forte: true }, prima = (v: { x: number; z: number }[]) => v.sort((x, y) => via(x) - via(y))[0];
    for (const [id, q] of this.cadute) if (via(q) < PIETRA_SI_VEDE && this.ora > q.a + 2 && !this.enti.has(id)) this.cadute.delete(id);
    return prima([...this.enti.values()].filter((n) => n.e.tipo === 'pietra' && n.azione !== 'morto' && n.e.livello < forte)) ?? prima([...this.cadute.values()].filter((q) => q.livello < forte)) ?? dove(prima([...this.enti.values()].filter((n) => n.e.tipo === 'pietra' && n.azione !== 'morto')));
  }
  /** pezzo sotto il martello: finché il Fabbro batte, la borsa mostra il grado di prima e non svela l'esito */ forgia: { uid: string; piu: number } | null = null;
  visto(o: Oggetto): Oggetto { const g = this.forgia; return g && g.uid === o.uid && g.piu !== o.piu ? { ...o, piu: g.piu } : o; }
  /** campi cambiati dall'ultimo giro di disegno */ sporco = new Set<Campo>();
  private scarto = 0;

  /** L'ora scorre da sola tra una fotografia e l'altra, senza salti all'indietro. */
  scorri(dt: number) { this.ora += dt; if (this.scarto) { const p = this.scarto * Math.min(1, dt * 4); this.ora += p; this.scarto -= p; } }
  private sincronizza(ora: number) { const d = ora - this.ora; if (Math.abs(d) > 1) { this.ora = ora; this.scarto = 0; } else this.scarto = d; }
  evento(e: Evento) {
    switch (e.t) {
      case 'benvenuto': this.vendette.mie.clear(); this.vendette.sue.clear(); this.forgia = null; this.perso = null; this.io = e.io; this.ora = e.ora; this.scarto = 0; this.mappa = e.mappa; this.stato = structuredClone(e.stato); this.gruppo = null; this.sporco.add('gruppo'); /* se c'è ancora, il server lo rimanda subito dopo */ this.enti.clear(); this.sentite = []; this.cadute.clear(); this.effettiMiei.clear(); for (const k in e.stato) this.sporco.add(k as Campo); this.compagnia = null; this.sporco.add('mappa').add('effetti').add('compagnia'); break;
      case 'stato': if (this.stato) { Object.assign(this.stato, e.stato); for (const k in e.stato) this.sporco.add(k as Campo); } break;
      case 'foto': this.sincronizza(e.ora); for (const r of e.righe) { const n = this.enti.get(r.id); if (n) { n.x = r.x; n.z = r.z; n.dir = r.dir; n.vita = r.vita; n.azione = r.azione; } } break;
      // un secondo 'appare' per la stessa entità è un aggiornamento dell'aspetto
      // le persone del villaggio arrivano con una chiave dei testi al posto del nome
      case 'appare': { if ((e.e.tipo === 'png' || e.e.nome === 'compagnia.manichino' || e.e.modello === 'manichino_prova') && haTesto(e.e.nome)) e = { ...e, e: { ...e.e, nome: t(e.e.nome) } }; else if (e.e.tipo !== 'giocatore') { const nome = nomeCaduto(e.e.nome); if (nome !== e.e.nome) e = { ...e, e: { ...e.e, nome } }; } const v = this.enti.get(e.e.id); this.enti.set(e.e.id, { e: e.e, x: e.e.x, z: e.e.z, dir: e.e.dir, vita: e.e.vita / (e.e.vitaMax || 1), azione: v?.azione ?? 'fermo', effetti: v?.effetti ?? new Map(), colpitoA: v?.colpitoA ?? -99 }); break; }
      case 'sparisce': this.enti.delete(e.id); break;
      case 'pietra': if (e.fase === 'rotta') this.cadute.delete(e.id); else if (e.fase !== 'ondata') this.cadute.set(e.id, { x: e.x, z: e.z, livello: e.livello, a: this.ora + (e.tra ?? 0) }); break;
      case 'segnalati': this.sentite = e.cose; break;
      case 'colpo': { const n = this.enti.get(e.a); if (n) { n.colpitoA = this.ora; n.vita = e.vita / (n.e.vitaMax || 1); n.e.vita = e.vita; } if (e.a === this.io && this.stato) { this.stato.vita = e.vita; this.sporco.add('vita'); } break; }
      case 'effetto': { const m = e.su === this.io ? this.effettiMiei : this.enti.get(e.su)?.effetti; if (!m) break; if (e.attivo) m.set(e.id, { finoA: this.ora + e.durata, durata: e.durata }); else m.delete(e.id); if (e.su === this.io) this.sporco.add('effetti'); break; }
      case 'caduto': { const n = this.enti.get(e.chi); if (n) { n.vita = 0; n.azione = 'morto'; } if (e.chi === this.io && this.stato) { const d = e.da === undefined ? undefined : this.enti.get(e.da)?.e; this.battutoDa = d ? { nome: tr(MOSTRI.get(d.modello)?.nome ?? d.nome), livello: d.livello, mostro: d.tipo === 'mostro' } : null; this.stato.vita = 0; this.sporco.add('vita'); } break; }
      case 'rialzato': { if (e.chi === this.io) { this.ecoPersa = 0; this.perso = null; } const n = this.enti.get(e.chi); if (n) { n.x = e.x; n.z = e.z; n.azione = 'fermo'; } break; }
      case 'annuncio': if (e.chiave.startsWith('vendetta')) { const v = this.vendette[e.chiave.startsWith('vendetta_da') ? 'sue' : 'mie'], chi = String(e.valori?.chi); if (/_(fine|zitta)$/.test(e.chiave)) v.delete(chi); else v.set(chi, this.ora + Number(e.valori?.secondi ?? 0)); } if (e.chiave === 'eco_lasciata') { this.ecoPersa = Number(e.valori?.persa ?? 0); this.sporco.add('effetti'); } if (e.chiave === 'oggetto_perso' || e.chiave === 'anello_spezzato') { this.perso = { chiave: e.chiave, valori: e.valori ?? {} }; this.sporco.add('effetti'); } break;
      case 'livello': { const n = this.enti.get(e.chi); if (n) n.e.livello = e.livello; break; }
      case 'amici': if (e.amici) { this.amici = e.amici; this.sporco.add('amici'); } break;
      case 'compagnia': this.compagnia = e; this.sporco.add('compagnia'); break;
      case 'gruppo': if (e.invito) { this.invito = e.invito; this.sporco.add('invito'); } else { this.gruppo = e.gruppo; if (e.gruppo) this.invito = null; this.sporco.add('gruppo'); } break;
    }
  }
}
