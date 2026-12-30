// IL BIGLIETTO DELLA CRIPTA: sta nel salvataggio di chi è entrato, e basta lui per ritrovare la propria Cripta. Nessun'altra memoria:
// se la zona o il server cadono, si rientra con questo; a tempo scaduto si riappare alla porta, con tutto quello che si ha in borsa.
import { MAPPA_CRIPTA } from '@vaelora/mappe';
import { NUMERI_CRIPTA } from '@vaelora/shared';
import type { Salvataggio } from '../nucleo.ts';

export interface Biglietto {
  /** la Cripta del suo gruppo: il canale della zona */ id: string;
  /** orologio vero, secondi: oltre si è tutti fuori */ fino: number;
  /** da dove si è entrati: lì si torna */ da: { x: number; z: number; canale?: number };
  /** a che sala si è arrivati: 0, 1, 2 */ sala: number; /** il Re è caduto */ fatta?: boolean; /** ha già avuto il suo forziere */ avuto?: boolean;
  /** in quale scontro con il Re era nella sala, e in quale il Re è caduto (l'ora in cui sono cominciati): il forziere è suo se sono lo stesso */ re?: number; vinto?: number;
  /** quando ne è uscito o è caduto dalla linea. Manca se il server si è spento di colpo: non è colpa sua, vale solo `fino` */ via?: number;
  /** x e z del salvataggio sono dentro la Cripta */ dentro?: boolean; /** quello che aveva lasciato nella valle (Eco) */ eco?: unknown;
}
/** secondi in cui può ancora rientrare; 0 = non più */
export const restaDi = (b: Biglietto | undefined, adesso: number): number => (!b ? 0 : Math.max(0, Math.floor(Math.min(b.fino, b.via === undefined ? Infinity : b.via + NUMERI_CRIPTA.rientroMinuti * 60) - adesso)));
export const bigliettoDi = (s: Salvataggio | undefined | null): Biglietto | undefined => (s?.extra.oggetti as { cripta?: Biglietto } | undefined)?.cripta;
/** Chi ospita la zona lo chiede prima di accenderla: può entrare in questa Cripta? */
export const puoEntrare = (s: Salvataggio | undefined | null, canale: string, adesso: number): boolean => { const b = bigliettoDi(s); return !!b && b.id === canale && restaDi(b, adesso) > 0; };
/** 'valle_lumeria/3': dove si torna. Senza canale (partita da soli) solo la mappa */
export const fuoriDa = (b: Biglietto | undefined, valle = 'valle_lumeria'): string => (b?.da.canale === undefined ? valle : `${valle}/${b.da.canale}`);
export const zonaDellaCripta = (b: Biglietto): string => `${MAPPA_CRIPTA}/${b.id}`;
