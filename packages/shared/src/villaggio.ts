// I SERVIZI DEL BORGO CHE SI PAGANO (docs/41): il carro, le stelle, le pagine in più del magazzino, i fuochi, le lettere, i titoli dell'Araldo. Prezzi e interruttori in dati/villaggio.json.
import dati from '../../../dati/villaggio.json' with { type: 'json' };
import { CASELLE_MAGAZZINO, PER_PAGINA } from './catalogo.ts';

export type Servizio = 'carro' | 'stelle' | 'pagine' | 'fuochi' | 'posta' | 'titoli';
export interface Fermata { id: string; x: number; z: number; /** da che livello ci si va */ livello: number }
export const VILLAGGIO = dati, FERMATE: readonly Fermata[] = dati.carro.fermate, /** i fuochi d'artificio del Mercante Generale: solo da vedere */ FUOCHI: readonly { id: string; prezzo: number }[] = dati.fuochi.tipi;
/** titoli che l'Araldo grida in piazza per chi paga: solo la scritta sopra il nome, mai forza. Il testo è `titolo.<id>` */ export interface TitoloInVendita { id: string; aurei: number; /** ingredienti */ cose: { id: string; quanti: number }[] }
export const TITOLI_IN_VENDITA: readonly TitoloInVendita[] = dati.titoli.elenco;
const accesi: Record<Servizio, boolean> = { carro: dati.carro.acceso, stelle: dati.stelle.acceso, pagine: dati.pagine.acceso, fuochi: dati.fuochi.acceso, posta: dati.posta.acceso, titoli: dati.titoli.acceso };
/** accesi o spenti dai dati (`acceso`). Lo usano solo le prove, per provare anche la strada chiusa; nel gioco non lo chiama nessuno */ export function accendiVillaggio(si = true, quali: readonly Servizio[] = Object.keys(accesi) as Servizio[]) { for (const k of quali) accesi[k] = si; }
export const servizioAcceso = (s: Servizio) => accesi[s];
/** Aurei per una corsa o una lettura: tot ogni tanti livelli, mai meno di una volta */
export const prezzoServizio = (s: 'carro' | 'stelle', livello: number) => dati[s].prezzo * Math.max(1, Math.floor(livello / dati[s].ogniLivelli));
/** quante pagine in più ha già questo magazzino */ export const pagineInPiu = (caselle: number) => Math.max(0, Math.round((caselle - CASELLE_MAGAZZINO) / PER_PAGINA));
/** Aurei della prossima pagina, `null` se le ha tutte */ export const prezzoPagina = (caselle: number): number | null => dati.pagine.prezzi[pagineInPiu(caselle)] ?? null;
/** quanto si paga il Messo: la lettera, e di più se porta un oggetto o degli Aurei */ export const affrancatura = (aurei: number, cosa: boolean): number => (cosa || aurei > 0 ? dati.posta.conCosa : dati.posta.lettera) + Math.ceil(aurei * dati.posta.quota);
