// LE ZONE CHE NASCONO PER UN GRUPPO O PER UNA GUERRA: chi può entrarci, dove si torna, quanto possono durare. Chi ospita le zone chiede qui e non sa altro.
import { MAPPA_CAMPO, MAPPA_TORRI } from '@vaelora/mappe';
import { CRIPTA_DATI, DATI, EVENTO_GUERRA, GUERRA, MODI_GUERRA } from '@vaelora/shared';
import { bigliettoDi, fuoriDa, puoEntrare } from './cripta/biglietto.ts';
import { bigliettoGuerra, fuoriDalCampo, puoCombattere } from './guerra/biglietto.ts';
import { durataSfida } from './guerra/sfida.ts';
import { delleCompagnie, fuoriDallaVisita, puoVisitare, visitaDi } from './guerra/visita.ts';
import type { Salvataggio } from './nucleo.ts';

const G2 = DATI.compagnie.seconda.guerre, /** la guerra tra Compagnie più lunga, dall'accettazione a quando si è tutti fuori */ CAMPO_DURA = G2.attesaSecondi + Math.max(...MODI_GUERRA.map((m) => durataSfida(m.id, Math.max(...m.misure)))) + G2.fineSecondi;
type Salvato = Salvataggio | undefined | null;
/** ha il biglietto di questa zona, ancora valido? */
export const ammesso = (mappa: string, s: Salvato, canale: string, adesso: number): boolean => (delleCompagnie(mappa) ? puoVisitare(mappa, s, canale, adesso) : (mappa === MAPPA_TORRI ? puoCombattere : puoEntrare)(s, canale, adesso));
/** dove rimandare chi non può entrare: 'valle_lumeria' o 'valle_lumeria/3' */
export const ritornoDa = (mappa: string, s: Salvato): string => (delleCompagnie(mappa) ? fuoriDallaVisita(visitaDi(s)) : mappa === MAPPA_TORRI ? fuoriDalCampo(bigliettoGuerra(s)) : fuoriDa(bigliettoDi(s)));
/** secondi dopo cui una zona non serve più a nessuno, contati dal numero con cui comincia il suo nome */
export const durataIstanza = (mappa: string): number => (mappa === MAPPA_CAMPO ? CAMPO_DURA : mappa === MAPPA_TORRI ? GUERRA.proposte.chiudeSecondi + EVENTO_GUERRA.durata * 60 + GUERRA.proposte.classificaSecondi : CRIPTA_DATI.limiteMinuti * 60) + 120;
