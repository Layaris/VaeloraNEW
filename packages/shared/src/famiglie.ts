// LE FAMIGLIE DEI MOSTRI (docs/41.4): bestie, non-morti, umani... Servono alle Incisioni "forte contro una famiglia". Tabella e interruttore in dati/famiglie.json.
import dati from '../../../dati/famiglie.json' with { type: 'json' };
import { MOSTRI } from './dati.ts';

/** com'è scritta l'Incisione, prima dei due punti e della famiglia */ export const CONTRO_FAMIGLIA = 'forte contro una famiglia %';
let accese: boolean = dati.accese;
/** spente finché `accese` è false nei dati. Le prove le accendono così; nel gioco non lo chiama nessuno */ export function accendiFamiglie(si = true) { accese = si; }
export const famiglieAccese = () => accese;
const eccezioni: Record<string, string | undefined> = dati.mostri, corpi: Record<string, string | undefined> = dati.corpi;
/** la famiglia di un mostro, per id; niente per chi non è un mostro */
export const famigliaDi = (id: string | undefined): string | undefined => { const v = id === undefined ? undefined : MOSTRI.get(id); return v && (eccezioni[v.id] ?? corpi[v.modelloBase]); };
