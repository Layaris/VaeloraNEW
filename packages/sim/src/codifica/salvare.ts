// Quando un personaggio va salvato SUBITO e quando può aspettare il salvataggio a gruppi (docs/31, regola 6).
import type { Evento, Oggetto } from '@vaelora/protocol';

const conta = (borsa: readonly (Oggetto | null)[]) => { let n = 0; for (const o of borsa) if (o && (o.rarita === 'raro' || o.rarita === 'leggendario')) n += o.quanti; return n; };

/** Guarda gli eventi destinati a un giocatore e dice se è successo qualcosa che non si può perdere:
 *  esito di un'operazione (potenziamento, acquisto, vendita, scambio), livello nuovo, oggetto raro in più o in meno. */
export function creaGuardiano() {
  let rari = -1;
  return (eventi: Evento[], io: number): boolean => {
    let subito = false;
    for (const e of eventi) {
      if (e.t === 'esito' && e.ok) subito = true;
      // Un potenziamento fallito consuma lo stesso materiali e grado: 'dati' c'è solo se l'operazione è avvenuta.
      else if (e.t === 'esito' && e.dati !== undefined) subito = true;
      else if (e.t === 'livello' && e.chi === io) subito = true;
      const borsa = e.t === 'stato' ? e.stato.borsa : e.t === 'benvenuto' ? e.stato.borsa : undefined;
      if (borsa) { const n = conta(borsa); if (rari >= 0 && n !== rari) subito = true; rari = n; }
    }
    return subito;
  };
}
/** Chiave con cui si conserva un personaggio dentro a un conto (o a un dispositivo). */
export const chiavePersonaggio = (c: { nome: string; classe: string }) => `${c.classe}/${c.nome.trim().toLowerCase()}`;
