// ACCESSIBILITÀ (docs/04.11, 17.5, 23.10): le scelte che cambiano come si vede e si gioca, tutte spente di norma. Chi non le tocca vede il gioco di sempre.
// Qui diventano classi e variabili del foglio di stile; quello che riguarda il mondo 3D (scossa e lampi) parte come evento e lo raccoglie main.ts.
import type { Impostazioni } from './impostazioni.ts';
import { EVENTO_CALMA, type Calma } from './calma.ts';
import { classe } from './dom.ts';

/** le grandezze dei testi tra cui si sceglie */ export const TESTI = [1, 1.15, 1.3] as const;
/** i volumi veri: con il silenzio rapido sono tutti a zero, ma quelli scelti restano segnati */
export const volumiVeri = (i: Pick<Impostazioni, 'volumi' | 'muto' | 'mono'>): Impostazioni['volumi'] => ({ ...(i.muto ? { generale: 0, musica: 0, effetti: 0, ambiente: 0 } : i.volumi), mono: i.mono });
/** mette sul contenitore quello che serve ai fogli di stile. Va chiamata prima di misurare, perché i testi più grandi cambiano gli ingombri */
export function vesti(vi: HTMLElement, i: Impostazioni) {
  vi.style.setProperty('--testo', String(i.testi)); classe(vi, 'testi-grandi', i.testi > 1); classe(vi, 'contrasto', i.contrasto); classe(vi, 'fermo', i.fermo); classe(vi, 'una-mano', i.unaMano); classe(vi, 'pochi-lampi', i.lampi);
  dispatchEvent(new CustomEvent<Calma>(EVENTO_CALMA, { detail: { scossa: i.scossa, lampi: i.lampi } }));
}
