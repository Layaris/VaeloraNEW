// IL BIGLIETTO DELLE TRE TORRI: come quello della Cripta, sta nel salvataggio di chi partecipa e basta lui per ritrovare la propria guerra e la propria squadra.
// Porta anche una fotografia recente di punti e torri: se la zona cade a metà battaglia, il primo che rientra la rimette com'era.
import { MAPPA_TORRI } from '@vaelora/mappe';
import type { Squadra } from '@vaelora/protocol';
import type { Salvataggio } from '../nucleo.ts';

export interface ContiGuerra { battuti: number; cadute: number; torri: number; cerchio: number; fiaccole: number; pietre: number; cure: number }
export interface FotoGuerra { /** orologio vero */ a: number; punti: [number, number]; torri: { di: Squadra | null; v: number }[] }
export interface BigliettoGuerra {
  /** la sua guerra: il canale della zona */ id: string; /** orologio vero, secondi: quando comincia la battaglia, e quando si è tutti fuori */ inizio: number; fino: number;
  /** manca a chi arriva in ritardo: la dà il campo, quella con meno gente */ squadra?: Squadra;
  /** da dove si è partiti: lì si torna */ da: { x: number; z: number; canale?: number };
  /** x e z del salvataggio sono dentro al campo */ dentro?: boolean; /** l'Eco lasciato nella valle */ eco?: unknown;
  conti?: ContiGuerra; foto?: FotoGuerra; /** è a terra: orologio vero dell'ondata con cui si rialza */ rialza?: number; /** la classifica è già uscita: non si rientra */ finita?: boolean;
}
export const bigliettoGuerra = (s: Salvataggio | undefined | null): BigliettoGuerra | undefined => (s?.extra.oggetti as { guerra?: BigliettoGuerra } | undefined)?.guerra;
export const guerraAperta = (b: BigliettoGuerra | undefined, adesso: number): boolean => !!b && !b.finita && adesso < b.fino;
/** Chi ospita la zona lo chiede prima di accenderla: può entrare in questa guerra? */
export const puoCombattere = (s: Salvataggio | undefined | null, canale: string, adesso: number): boolean => { const b = bigliettoGuerra(s); return !!b && b.id === canale && guerraAperta(b, adesso); };
export const fuoriDalCampo = (b: BigliettoGuerra | undefined, valle = 'valle_lumeria'): string => (b?.da.canale === undefined ? valle : `${valle}/${b.da.canale}`);
export const zonaGuerra = (b: BigliettoGuerra): string => `${MAPPA_TORRI}/${b.id}`;
