// Che cosa si dicono client e server oltre ai pacchetti: chiusure, battito, indirizzi. Usato da rete.ts e da apps/server.
import { VERSIONE_PROTOCOLLO } from '@vaelora/protocol';

/** Codici di chiusura del WebSocket (4000-4999 sono liberi per le applicazioni). */
export const CHIUSURA = {
  /** il client esce di sua volontà */ esco: 1000,
  /** stesso conto entrato da un altro dispositivo: non ricollegarsi */ altrove: 4000,
  /** la zona è ripartita: ricollegarsi e rientrare */ riparti: 4001,
  /** canale pieno */ pieno: 4002,
  /** troppi messaggi o messaggi rovinati */ abuso: 4003,
  /** versione del gioco troppo vecchia */ versione: 4004,
  /** ingresso rifiutato (gettone, nome, troppi personaggi, altro regno) */ rifiutato: 4005,
  /** non qui: il personaggio è ancora in un altro canale. Il motivo è "perché:mappa/canale", con perché = resta, combattimento, presto */ torna: 4006,
} as const;
/**
 * Cresce di uno ogni volta che cambia il formato dei messaggi binari (la prova "il formato" in codifica.test.ts lo ricorda).
 * Client e server con numeri diversi non si parlano: chi ha la pagina vecchia riceve 'versione' e deve ricaricare.
 */
export const VERSIONE_CODIFICA = 4;
/** Quello che il client scrive nell'indirizzo (?v=) e che il server pretende uguale. */
export const VERSIONE_RETE = `${VERSIONE_PROTOCOLLO}.${VERSIONE_CODIFICA}`;
/** Domanda e risposta automatica: il Durable Object non si sveglia e non si paga. */
export const BATTITO = { domanda: 'p', risposta: 'P' } as const;
