// Come si parlano gli oggetti del server. Le chiamate RPC sono promesse; ognuna costa una richiesta.
import type { Evento, Salvataggio } from '@vaelora/sim';

export type Esito = Extract<Evento, { t: 'esito' }>;
/** Quello che si conserva di un personaggio: il salvataggio e le ultime operazioni economiche già fatte (docs/21.10, chiave unica). */
export interface Scheda { salvato: Salvataggio; operazioni: Esito[] }
export interface Richiesta { zona: string; sessione: string; chiave: string; regno: string; /** il canale l'ha scelto il server, non chi gioca */ auto: boolean }
/** perché il personaggio viene chiesto da un'altra zona. resta = se c'è ancora, tienilo tu; cambio = lo stesso personaggio cambia canale; altro = si gioca con un altro */
export type Perche = 'resta' | 'cambio' | 'altro';
export type Cessione = { ok: true; /** null = qui non c'è: vale la scheda già scritta */ scheda: string | null } | { ok: false; motivo: 'resta' | 'combattimento' };
export interface PortaConto {
  prendi(chi: Richiesta): Promise<{ ok: true; scheda: Scheda | null } | { ok: false; motivo: string; /** il personaggio va cercato in questa zona */ dove?: string }>;
  /** false = questa sessione non è più la proprietaria: il personaggio è altrove, non si scrive niente */
  salva(sessione: string, chiave: string, testo: string, lascia: boolean): Promise<boolean>;
}
export interface PortaZona {
  fetch(r: Request): Promise<Response>;
  /** un'altra zona vuole il personaggio: lo toglie dal mondo e lo consegna, oppure dice perché no (docs/21.8) */
  cede(conto: string, sessione: string, perche: Perche): Promise<Cessione>;
  /** quante persone ci giocano adesso */ presenti(): Promise<number>;
  rapporto(): Promise<unknown>;
}
interface Spazio<P> { getByName(nome: string, opz?: { locationHint?: string }): P }
export interface Ambiente { ZONA: Spazio<PortaZona>; CONTO: Spazio<PortaConto>; /** quanti giocatori prima che chi non sceglie il canale venga mandato in un altro: non è un limite, chi sceglie entra sempre */ CONSIGLIATI_PER_CANALE: string; CANALI: string; /** solo in locale: apre /stato */ PROVA?: string }
/** Zone e conti nascono in Europa occidentale. */
/** docs/21.8: "Cambio canale: 3 secondi, mai in combattimento, uno al minuto" */
export const CAMBIO_MS = 3000, UN_CAMBIO_OGNI_MS = 60_000;
export const DOVE = { locationHint: 'weur' };
