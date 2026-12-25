// Fin dove arriva il colpo base dell'arma che si ha in mano: il numero è quello dei dati (dati/classi.json), lo stesso che usa la simulazione.
import { DATI } from '@vaelora/shared';
const ARMI = DATI.classi.classi.flatMap((c) => c.armi.map((a) => ({ tipo: a.tipo.replaceAll(' ', '_'), portata: a.portata })));
/** id dell'arma indossata (`arco_20`); a mani nude o con un nome sconosciuto vale la mischia */
export const portataArma = (id?: string): number => ARMI.filter((a) => id === a.tipo || id?.startsWith(a.tipo + '_')).reduce((m, a) => Math.max(m, a.portata), 0) || 2.4;
/** si tira da fermi, senza passi avanti */ export const daLontano = (portata: number) => portata > 5;
