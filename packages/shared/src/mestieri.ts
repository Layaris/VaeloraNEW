// MESTIERI (docs/14.3-14.6): le forme dei dati e la parte uguale per il server che decide e per il client che disegna.
// Un numero che manca nei dati (null, o un elenco vuoto) spegne il mestiere: non si inventa niente qui.
import grezzi from '../../../dati/mestieri.json' with { type: 'json' };
import type { Caso } from './caso.ts';

export interface DatoPesce { id: string; nome: string; ambienti: string[]; /** quanto è comune */ peso: number; /** grado di canna che serve */ canna: number; /** l'esca che lo chiama */ esca: string; cm: [number, number]; gradiAlSecondo: number; prezzo: number }
export interface DatoMinerale { id: string; nome: string; piccone: number; prezzo: number }
export interface DatoErba { id: string; nome: string; prezzo: number }
export interface DatoRicetta { id: string; nome: string; ingredienti: string[]; stat: Record<string, number>; effetto: string }
export interface DatoGioiello { id: string; minuti: number; materiali: Record<string, number> }
export interface DatiMestieri {
  pesca: {
    dalLivello: number; /** quanto dura la prova di mano */ secondi: [number, number]; /** secondi prima che abbocchi */ attesa: [number, number]; /** secondi per tirare quando abbocca */ prontezza: number;
    /** larghezza della zona giusta attorno al pesce */ zonaGradi: number; lenzaGradiAlSecondo: number; cambiaVersoOgni: [number, number]; /** quota del tempo da passare nella zona */ parteGiusta: number; pesoConLaSuaEsca: number;
    /** gradi dell'attrezzo, il primo si compra */ canna: { prezzo: number; pescati: number }[]; esche: { id: string; nome: string; prezzo: number }[]; pesci: DatoPesce[];
    /** cose rare che restano impigliate nella lenza insieme al pesce (docs/14.3): una ogni tanti pesci presi */ tesori: { id: string; unoSu: number }[];
  };
  miniera: {
    dalLivello: number; colpi: number; precisiPerIlDoppio: number; secondiPerColpo: number; /** raggio del bagliore, dove 1 è metà della roccia */ larghezzaBagliore: number; quanti: number;
    /** secondi dal primo colpo di qualcuno a quando la vena è vuota */ duraSecondi: number; ricompareSecondi: number; piccone: { prezzo: number; scavati: number }[]; raffina: { grezziPerUno: number; costoSulValore: number }; minerali: DatoMinerale[];
    /** quello che il Gioielliere fabbrica con i minerali lavorati: in tutto vale tanti minuti di caccia al livello di chi lo chiede */ gioielli: DatoGioiello[];
  };
  erbe: { dalLivello: number; secondi: number; quante: number; duraSecondi: number; ricompareSecondi: number; erbe: DatoErba[] };
  cucina: { dalLivello: number; minuti: number; ricette: DatoRicetta[] };
}
const completo = (v: unknown): boolean => v !== null && (typeof v !== 'object' || (Array.isArray(v) ? v.length > 0 && v.every(completo) : Object.values(v).every(completo)));
/** Solo i mestieri che hanno tutti i numeri. */
export type Mestieri = Partial<DatiMestieri>;
export const accesi = (d: unknown): Mestieri => Object.fromEntries(Object.entries(d as object).filter(([k, v]) => k !== '_nota' && completo(v)));
export const MESTIERI: Mestieri = accesi(grezzi);

// ---- la prova di mano della pesca: il pesce gira in un cerchio d'acqua, la lenza segue il dito
const G = Math.PI / 180;
/** da `t` (secondi dall'inizio) il pesce gira a `v` radianti al secondo, partendo da `a` */
export type Guizzo = [t: number, a: number, v: number];
export function percorsoPesce(caso: Caso, p: DatiMestieri['pesca'], pesce: DatoPesce): { dura: number; guizzi: Guizzo[] } {
  const dura = caso.tra(...p.secondi), guizzi: Guizzo[] = []; let t = 0, a = caso.tra(-Math.PI, Math.PI), verso = caso.prova(0.5) ? 1 : -1;
  while (t < dura) { const v = verso * pesce.gradiAlSecondo * G * caso.tra(0.6, 1.2), quanto = caso.tra(...p.cambiaVersoOgni); guizzi.push([t, a, v]); a += v * quanto; t += quanto; if (caso.prova(0.7)) verso = -verso; }
  return { dura, guizzi };
}
export function dovePesce(guizzi: readonly Guizzo[], t: number): number { let g = guizzi[0]!; for (const x of guizzi) if (x[0] <= t) g = x; else break; return g[1] + g[2] * (t - g[0]); }
/** differenza tra due angoli, da -π a π */
export const scarto = (a: number, b: number) => { const d = (a - b) % (2 * Math.PI); return d > Math.PI ? d - 2 * Math.PI : d < -Math.PI ? d + 2 * Math.PI : d; };
/** la lenza va verso il dito, ma non più veloce di così */
export const muoviLenza = (lenza: number, verso: number, gradi: number, dt: number) => { const d = scarto(verso, lenza), m = gradi * G * dt; return lenza + Math.max(-m, Math.min(m, d)); };
export const nellaZona = (lenza: number, pesce: number, gradi: number) => Math.abs(scarto(lenza, pesce)) <= (gradi / 2) * G;
