// LE RICERCHE DEL SAGGIO (docs/10.5): dieci richieste lente, una alla volta e in ordine. Ogni consegna dà un oggetto e riesce sempre;
// se ne fanno tre al giorno (il giorno italiano) e quelle non usate si accumulano fino a nove. Finita una ricerca, il bonus resta per sempre.
import { DATI, oraItaliana, ricercaDi } from '@vaelora/shared';
import type { Comando, Entita, Mondo, Sistema } from '../nucleo.ts';
import { conta as nellaBorsa, leva } from '../oggetti/borsa.ts';
import { type Esito, no, unaVolta, vicinoA } from '../oggetti/privato.ts';

const C = DATI.ricerche.consegne, SAGGIO = ['saggio'];
/** ogni quanti passi si guarda se è cambiato il giorno */ const CONTROLLO = 200;

export function creaRicerche(m: Mondo): Sistema {
  /** apre le ricerche a chi ha il livello della prima e aggiunge le consegne dei giorni passati */
  function conta(e: Entita) {
    const st = e.g!.stato, oggi = oraItaliana(m.adesso()).giorno, r = st.ricerche;
    if (!r) { if (st.livello >= DATI.ricerche.elenco[0]!.livello) { st.ricerche = { fatte: 0, consegnati: 0, restano: C.alGiorno, giorno: oggi }; m.sporca(e, 'ricerche'); } return; }
    if (oggi <= r.giorno) return;
    r.restano = Math.min(C.massimo, r.restano + (oggi - r.giorno) * C.alGiorno); r.giorno = oggi; m.sporca(e, 'ricerche');
  }
  function consegna(e: Entita): Esito {
    conta(e); const st = e.g!.stato, r = st.ricerche, q = ricercaDi(r); if (!r) return no('livello'); if (!q) return no('ricerca.finite');
    if (st.livello < q.livello) return no('livello'); if (r.restano < 1) return no('ricerca.domani'); if (nellaBorsa(st.borsa, q.id) < 1) return no('ricerca.manca');
    leva(st.borsa, q.id, 1); r.restano--; const finita = ++r.consegnati >= q.quanti; m.sporca(e, 'borsa', 'ricerche');
    if (finita) { r.fatte++; r.consegnati = 0; m.s.giocatore.ricalcola(e); m.manda({ t: 'annuncio', chiave: 'ricerca.finita', valori: { nome: q.nome, bonus: q.bonus } }, { solo: e.id }); }
    return { ok: true, dati: { consegnati: finita ? q.quanti : r.consegnati, finita } };
  }
  m.quando('entrato', ({ chi }) => conta(chi));
  return {
    comando(e, c: Comando) { if (c.t !== 'ricerca') return false; unaVolta(m, e, c.op, () => (vicinoA(m, e, SAGGIO) ? consegna(e) : no('lontano'))); return true; },
    passo() { if (m.passo % CONTROLLO === 0) for (const e of m.giocatori.values()) conta(e); },
  };
}
