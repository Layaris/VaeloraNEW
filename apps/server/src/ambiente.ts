// Come si parlano gli oggetti del server. Le chiamate RPC sono promesse; ognuna costa una richiesta.
import type { Evento, Salvataggio } from '@vaelora/sim';

export type Esito = Extract<Evento, { t: 'esito' }>;
/** Quello che si conserva di un personaggio: il salvataggio e le ultime operazioni economiche già fatte (docs/21.10, chiave unica). */
export interface Scheda { salvato: Salvataggio; operazioni: Esito[] }
export interface PortaConto {
  prendi(chi: { zona: string; sessione: string; chiave: string }): Promise<{ ok: true; scheda: Scheda | null } | { ok: false; motivo: string }>;
  /** false = questa sessione non è più la proprietaria: il personaggio è altrove, non si scrive niente */
  salva(sessione: string, chiave: string, testo: string, lascia: boolean): Promise<boolean>;
}
export interface PortaZona {
  fetch(r: Request): Promise<Response>;
  /** toglie il personaggio dal mondo e lo consegna; null = non è qui */
  espelli(conto: string, sessione: string): Promise<string | null>;
  rapporto(): Promise<unknown>;
}
interface Spazio<P> { getByName(nome: string, opz?: { locationHint?: string }): P }
export interface Ambiente { ZONA: Spazio<PortaZona>; CONTO: Spazio<PortaConto>; GIOCATORI_PER_CANALE: string; CANALI: string; /** solo in locale: apre /stato */ PROVA?: string }
/** Zone e conti nascono in Europa occidentale. */
export const DOVE = { locationHint: 'weur' };
