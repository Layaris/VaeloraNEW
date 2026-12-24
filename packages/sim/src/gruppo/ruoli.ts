// I RUOLI del gruppo e l'abilità Comando (docs/01.5). Ogni ruolo è un effetto 'ruolo_<id>' che vale entro 60 m dal capogruppo.
import { DATI } from '@vaelora/shared';
import type { Entita, IdEntita, Mondo } from '../nucleo.ts';

const G = DATI.gruppo, C = G.comando, DURATA = 1e6;
interface Ruolo { id: string; valori: Record<string, number>; dalComando: number }
const RUOLI = new Map((G.ruoli as unknown as Ruolo[]).map((r) => [r.id, r]));
/** ruolo -> statistica dell'effetto */
const STAT: Record<string, string> = { lama: 'attacco', roccia: 'vita', scudo: 'difesa', vento: 'velocitaAttacco', fonte: 'cure', eco: 'durataPotenziamenti', passo: 'corsa' };
/** il valore del gradino più alto raggiunto: { "5": 2, "10": 3 } con 12 dà 3 */
const gradino = (t: Record<string, unknown>, livello: number): number => Object.entries(t).reduce((v, [k, x]) => (typeof x === 'number' && livello >= Number(k) ? x : v), 0);

export function creaRuoli(m: Mondo) {
  const comando = (g: Entita | undefined) => (g && g.livello >= C.livelloPersonaggio ? g.g!.stato.comando?.livello ?? 0 : 0);
  const quanti = (livello: number) => gradino(G.ruoliAssegnabili, livello), uguali = (livello: number) => (livello >= C.massimo ? G.stessoRuolo.a20 : G.stessoRuolo.finoA19);
  function metti(g: Entita, voluti: Map<string, number>) {
    const K = m.s.combattimento;
    for (const id of RUOLI.keys()) {
      const nome = 'ruolo_' + id, valore = voluti.get(id), gia = g.effetti.find((f) => f.id === nome); if (gia ? gia.valore === valore : valore === undefined) continue;
      if (gia) K.togliEffetto(g, nome);
      if (valore) K.effetto(g, { id: nome, durata: DURATA, valore, stat: { [STAT[id]!]: valore }, da: g });
    }
  }
  return {
    riassunto: (capo: Entita | undefined) => { const l = comando(capo); return l ? { comando: l, ruoli: quanti(l) } : {}; },
    togli: (g: Entita) => metti(g, new Map()),
    /** null = fatto, altrimenti la chiave del motivo */
    assegna(capo: Entita, chi: Entita, id: string | null, dati: Map<IdEntita, string>): string | null {
      if (id === null) { dati.delete(chi.id); return null; }
      const r = RUOLI.get(id), l = comando(capo); if (!r) return 'gruppo.ruolo';
      if (l < r.dalComando) return 'gruppo.comando_basso';
      const altri = [...dati].filter(([x]) => x !== chi.id);
      if (altri.length >= quanti(l)) return 'gruppo.ruoli_finiti';
      if (altri.filter(([, x]) => x === id).length >= uguali(l)) return 'gruppo.ruolo_doppio';
      dati.set(chi.id, id); return null;
    },
    /** dopo un cambio di capo restano solo i ruoli che il nuovo può dare */
    riduci(capo: Entita | undefined, dati: Map<IdEntita, string>) {
      const l = comando(capo), visti = new Map<string, number>(); let n = 0; if (capo) dati.delete(capo.id);
      for (const [chi, id] of [...dati]) { const v = visti.get(id) ?? 0; if (l < RUOLI.get(id)!.dalComando || n >= quanti(l) || v >= uguali(l)) dati.delete(chi); else { n++; visti.set(id, v + 1); } }
    },
    /** mette e toglie gli effetti secondo la distanza dal capo; al capo torna una parte di ogni ruolo, i doppi contano una volta */
    applica(membri: Entita[], idCapo: IdEntita, dati: Map<IdEntita, string>) {
      const capo = m.giocatori.get(idCapo), l = comando(capo), torna = new Map<string, number>(), parte = gradino(G.ritornoAlCapo, l);
      for (const g of membri) {
        if (g === capo) continue; const id = dati.get(g.id), vicino = capo && Math.hypot(g.x - capo.x, g.z - capo.z) <= G.raggioCondivisione, valore = id && vicino ? gradino(RUOLI.get(id)!.valori, l) : 0;
        metti(g, valore ? new Map([[id!, valore]]) : new Map()); if (valore) torna.set(id!, Math.round(valore * parte * 1e4) / 1e4);
      }
      if (capo) metti(capo, torna);
    },
    leggi(e: Entita): { ok: boolean; motivo?: string; dati?: unknown } {
      const st = e.g!.stato, c = st.comando ?? { livello: 0, leggiA: 0 }, ora = m.adesso();
      if (e.livello < C.livelloPersonaggio) return { ok: false, motivo: 'livello' };
      if (c.livello >= C.massimo) return { ok: false, motivo: 'massimo' };
      if (ora < c.leggiA) return { ok: false, motivo: 'attesa', dati: { manca: Math.ceil(c.leggiA - ora) } };
      st.comando = { livello: c.livello + 1, leggiA: ora + C.attesaOre * 3600 }; m.sporca(e, 'comando'); return { ok: true, dati: { comando: st.comando.livello } };
    },
  };
}
