// Che cosa si dicono client e server oltre ai pacchetti: chiusure, battito, indirizzi. Usato da rete.ts e da apps/server.
/** Codici di chiusura del WebSocket (4000-4999 sono liberi per le applicazioni). */
export const CHIUSURA = {
  /** il client esce di sua volontà */ esco: 1000,
  /** stesso conto entrato da un altro dispositivo: non ricollegarsi */ altrove: 4000,
  /** la zona è ripartita: ricollegarsi e rientrare */ riparti: 4001,
  /** canale pieno */ pieno: 4002,
  /** troppi messaggi o messaggi rovinati */ abuso: 4003,
  /** versione del gioco troppo vecchia */ versione: 4004,
  /** ingresso rifiutato (gettone, nome, troppi personaggi) */ rifiutato: 4005,
} as const;
/** Domanda e risposta automatica: il Durable Object non si sveglia e non si paga. */
export const BATTITO = { domanda: 'p', risposta: 'P' } as const;
