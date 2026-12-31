// IL LIBRO DELLE CREATURE (docs/41.4): una pagina per ogni mostro che si incontra. Si riempie combattendo e dà solo titoli. Soglie e interruttore in dati/creature.json.
import dati from '../../../dati/creature.json' with { type: 'json' };
import { MOSTRI } from './dati.ts';

let acceso: boolean = dati.acceso;
/** spento finché `acceso` è false nei dati. Le prove lo accendono così; nel gioco non lo chiama nessuno */ export function accendiLibro(si = true) { acceso = si; }
export const libroAcceso = () => acceso;
export interface ZonaLibro { id: string; /** il titolo di chi le ha incontrate tutte */ incontrati: string; /** e di chi le ha studiate tutte */ studiati: string; pagine: readonly string[] }
export const LIBRO: readonly ZonaLibro[] = dati.zone.map((z) => ({ ...z, pagine: [...MOSTRI.values()].filter((v) => v.zona === z.id && !dati.assenti.includes(v.id)).sort((a, b) => a.livello - b.livello).map((v) => v.id) }));
export const zonaDelLibro = (id: string): ZonaLibro | undefined => LIBRO.find((z) => z.pagine.includes(id));
/** quanti ne servono per i tre segni di questa pagina */
export const soglieDi = (id: string): readonly number[] => (dati.soglie as Record<string, readonly number[] | undefined>)[MOSTRI.get(id)?.tipo ?? 'normale'] ?? dati.soglie.normale;
/** i segni di una pagina: 0 mai visto, 1 incontrato, 2 conosciuto, 3 studiato */
export const segniDi = (id: string, quanti: number): number => soglieDi(id).filter((n) => quanti >= n).length;
