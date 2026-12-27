// Quando un personaggio va salvato SUBITO e quando può aspettare il salvataggio a gruppi (docs/31, regola 6).
import type { Evento, Oggetto } from '@vaelora/protocol';
import { classeInChiave } from '@vaelora/shared';

const conta = (borsa: readonly (Oggetto | null)[]) => { let n = 0; for (const o of borsa) if (o && (o.rarita === 'raro' || o.rarita === 'leggendario')) n += o.quanti; return n; };

/** Comandi senza chiave: succedono di continuo mentre si caccia o si riordina la borsa, e aspettano il minuto. Manca 'butta' apposta:
 *  un oggetto a terra può finire a un altro, quindi chi lo lascia si salva subito. */
const SENZA_FRETTA = new Set(['raccogli', 'sposta', 'ordina', 'blocca', 'indossa', 'togli', 'dado', 'pozione', 'barra', 'veloce', 'autopozioni', 'dividi', 'impara', 'caratteristica', 'rialzati', 'abilita', 'gruppo', 'cerca', 'scambio', 'duello']);

/** battuto da un giocatore: quello che è caduto può raccoglierlo un altro, e l'anello non deve tornare intero */ const PERSO = new Set(['oggetto_perso', 'anello_spezzato']);

/** Guarda gli eventi destinati a un giocatore e dice se è successo qualcosa che non si può perdere: un'operazione con chiave riuscita
 *  (potenziamento, anche se il grado scende; acquisto, vendita, magazzino), livello nuovo, oggetto raro in più o in meno. */
export function creaGuardiano() {
  let rari = -1, sala = '';
  return (eventi: Evento[], io: number): boolean => {
    let subito = false;
    for (const e of eventi) {
      if (e.t === 'esito' && (e.ok || e.dati !== undefined) && !SENZA_FRETTA.has(e.op)) subito = true;
      else if (e.t === 'livello' && e.chi === io) subito = true;
      else if (e.t === 'annuncio' && PERSO.has(e.chiave)) subito = true;
      else if (e.t === 'cripta') { if (e.premio) subito = true; if (e.stato) { const ora = e.stato.sala + (e.stato.fatta ? '!' : ''); if (sala && ora !== sala) subito = true; sala = ora; } }   // una sala vinta e il forziere non si rifanno dopo un guasto
      const borsa = e.t === 'stato' ? e.stato.borsa : e.t === 'benvenuto' ? e.stato.borsa : undefined;
      if (borsa) { const n = conta(borsa); if (rari >= 0 && n !== rari) subito = true; rari = n; }
    }
    return subito;
  };
}
/** Chiave con cui si conserva un personaggio dentro a un conto (o a un dispositivo). */
export const chiavePersonaggio = (c: { nome: string; classe: string }) => `${classeInChiave(c.classe)}/${c.nome.trim().toLowerCase()}`;
