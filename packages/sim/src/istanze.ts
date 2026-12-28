// LE ZONE CHE NASCONO PER UN GRUPPO O PER UNA GUERRA: chi può entrarci, dove si torna, quanto possono durare. Chi ospita le zone chiede qui e non sa altro.
import { MAPPA_TORRI } from '@vaelora/mappe';
import { CRIPTA_DATI, EVENTO_GUERRA, GUERRA } from '@vaelora/shared';
import { bigliettoDi, fuoriDa, puoEntrare } from './cripta/biglietto.ts';
import { bigliettoGuerra, fuoriDalCampo, puoCombattere } from './guerra/biglietto.ts';
import type { Salvataggio } from './nucleo.ts';

type Salvato = Salvataggio | undefined | null;
/** ha il biglietto di questa zona, ancora valido? */
export const ammesso = (mappa: string, s: Salvato, canale: string, adesso: number): boolean => (mappa === MAPPA_TORRI ? puoCombattere : puoEntrare)(s, canale, adesso);
/** dove rimandare chi non può entrare: 'valle_lumeria' o 'valle_lumeria/3' */
export const ritornoDa = (mappa: string, s: Salvato): string => (mappa === MAPPA_TORRI ? fuoriDalCampo(bigliettoGuerra(s)) : fuoriDa(bigliettoDi(s)));
/** secondi dopo cui una zona non serve più a nessuno, contati dal numero con cui comincia il suo nome */
export const durataIstanza = (mappa: string): number => (mappa === MAPPA_TORRI ? GUERRA.proposte.chiudeSecondi + EVENTO_GUERRA.durata * 60 + GUERRA.proposte.classificaSecondi : CRIPTA_DATI.limiteMinuti * 60) + 120;
