// I nomi cambiati (dati/conversioni.json): chi legge un salvataggio passa di qui, così i personaggi di prima si aprono lo stesso.
import { DATI } from './dati.ts';

const CLASSI = Object.entries(DATI.conversioni.classi as Record<string, string>), OGGETTI = Object.entries(DATI.conversioni.oggetti as Record<string, string>);
const oggi = new Map([...CLASSI, ...OGGETTI]), VECCHI = new RegExp(`"(?:(${CLASSI.map(([v]) => v).join('|') || '(?!)'})|(${OGGETTI.map(([v]) => v).join('|') || '(?!)'})(_\\d+))"`, 'g');
/** il testo di un salvataggio con i nomi di oggi. Tocca solo i valori interi: un nome scritto in una frase resta com'è */
export const convertiTesto = (testo: string): string => testo.replace(VECCHI, (_, classe?: string, tipo?: string, livello?: string) => `"${oggi.get(classe ?? tipo!)}${livello ?? ''}"`);
/** lo stesso per un salvataggio già letto; se non c'è niente da cambiare torna quello che ha ricevuto */
export function converti<T>(cosa: T): T { if (cosa === undefined || cosa === null) return cosa; const t = JSON.stringify(cosa), n = convertiTesto(t); return n === t ? cosa : JSON.parse(n) as T; }
const prima = new Map(CLASSI.map(([vecchia, nuova]) => [nuova, vecchia]));
/** il nome della classe dentro alle chiavi con cui i personaggi sono conservati: resta quello del primo giorno, così nessun registro va riscritto */
export const classeInChiave = (classe: string): string => prima.get(classe) ?? classe;
