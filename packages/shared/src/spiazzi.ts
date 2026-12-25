// Gli spiazzi delle bancarelle (dati/commercio.json, bancarella.dove): la stessa regola per il server, la finestra e la mappa.
import { DATI } from './dati.ts';

export interface Spiazzo { x: number; z: number; raggio: number }
/** dove si aprono le bancarelle in questa mappa; vuoto = nessuno segnato, vale tutta la città */
export const spiazzi = (mappa: string): readonly Spiazzo[] => (DATI.commercio.bancarella.dove.find((d) => d.mappa === mappa) as { posti?: Spiazzo[] } | undefined)?.posti ?? [];
/** qui un banco si può mettere? */
export const inSpiazzo = (mappa: string, e: { x: number; z: number }): boolean => { const P = spiazzi(mappa); return !P.length || P.some((p) => Math.hypot(e.x - p.x, e.z - p.z) <= p.raggio); };
