// Le sei reazioni tra classi (docs/04.10): un compagno di gruppo prepara, un altro completa. Qui si ricorda chi ha preparato che cosa.
import type { IdEntita } from '@vaelora/protocol';
import type { Entita, Mondo } from '../nucleo.ts';

/** Forza delle reazioni, in multipli dell'attacco di chi completa. Nei documenti c'è solo il +15%: gli altri numeri sono proposte (docs/29). */
export const REAZIONI = {
  /** Pestone Sismico + Tempesta: ogni fulmine salta su tutti gli altri rallentati dal Pestone */ salto: { coeff: 0.15, metri: 10 },
  /** Fuoco del Vuoto + Fenice Nascente: scoppio sul bersaglio che brucia, e la bruciatura finisce */ scoppio: { coeff: 0.6, raggio: 3 },
  /** Fendente del Sole su un nemico gelato: schegge su chi gli sta vicino */ schegge: { coeff: 0.5, raggio: 4 },
  /** Cielo di Frecce + Alito di Fuoco: le frecce colpiscono più forte e riaccendono la bruciatura */ frecce: 0.2,
  /** Lancia che Segna + Freccia Perforante */ segno: 0.15,
};
/** che cosa prepara, e per quanti secondi il bersaglio resta pronto (le durate degli effetti di dati/classi.json) */
const PREPARA = new Set(['pestone_sismico', 'fuoco_vuoto', 'urlo_guerra', 'alito_fuoco', 'lancia_luce']);

export function creaReazioni(m: Mondo) {
  /** per ogni mossa che prepara: bersaglio -> chi l'ha preparato e fino a quando */
  const note = new Map<string, Map<IdEntita, { da: IdEntita; finoA: number }>>(); let pulizia = 0;
  const compagno = (e: Entita, id: IdEntita) => id !== e.id && (m.s.gruppo.membri?.(e) ?? []).some((x) => x.id === id);
  return {
    prepara(e: Entita, x: Entita, mossa: string, sec: number) {
      if (!e.g || sec <= 0 || !PREPARA.has(mossa)) return;
      if (m.ora >= pulizia) { pulizia = m.ora + 10; for (const n of note.values()) for (const [k, v] of n) if (v.finoA < m.ora) n.delete(k); }
      let n = note.get(mossa); if (!n) note.set(mossa, (n = new Map())); const q = n.get(x.id); if (q) { q.da = e.id; q.finoA = m.ora + sec; } else n.set(x.id, { da: e.id, finoA: m.ora + sec });
    },
    /** il bersaglio è stato preparato con questa mossa da un compagno di e? */
    pronta(e: Entita, x: Entita, mossa: string): boolean { const q = note.get(mossa)?.get(x.id); return !!q && q.finoA > m.ora && compagno(e, q.da); },
    consuma(x: Entita, mossa: string) { note.get(mossa)?.delete(x.id); },
  };
}
