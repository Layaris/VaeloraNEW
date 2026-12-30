// Ordini d'acquisto e aste (docs/13.2): le regole che servono uguali al server e alle finestre. I numeri stanno in dati/commercio.json.
import { CATALOGO, voceCatalogo } from './catalogo.ts';
import { DATI } from './dati.ts';

const { ordini: O, aste: A } = DATI.commercio;
/** Accesi il 30/12/2026 (Daniele). Si leggono ogni volta: le prove li spengono e li riaccendono con accendiPiazza, che nel gioco non chiama nessuno */
export const ordiniAccesi = (): boolean => O.accesi, asteAccese = (): boolean => A.accese, piazzaAccesa = (): boolean => O.accesi || A.accese;
/** spente dopo essere state usate: ognuno riprende il suo, niente di nuovo si apre */ export const ritiroAperto = (): boolean => piazzaAccesa() || DATI.commercio.ritiro; export function apriRitiro(si = true): void { DATI.commercio.ritiro = si; }
export function accendiPiazza(si = true): void { O.accesi = A.accese = si; }
/** Un ordine vale per cose tutte uguali: quelle che si impilano. Spade e gioielli hanno Incisioni diverse, e vanno all'asta */
export const ordinabile = (id: string): boolean => { const v = CATALOGO.has(id) ? voceCatalogo(id) : null; return !!v && v.impila > 1 && !v.pozione; };
/** I Cuori di Pietra hanno un livello loro, e quello basso non serve per i gradi alti: l'ordine dice da quale livello vanno bene */
export const conLivello = (id: string): boolean => id === 'cuore_di_pietra';
/** la prossima offerta buona: quella di partenza, o quella di adesso più il rilancio minimo */
export const offertaMinima = (offerta: number, partenza: number): number => (offerta ? offerta + Math.max(1, Math.ceil(offerta * A.rilancio)) : partenza);
/** quanto si può mettere da parte in tutto per un ordine o un'offerta: una misura tecnica */ export const PREZZO_MASSIMO = 2 ** 40;
