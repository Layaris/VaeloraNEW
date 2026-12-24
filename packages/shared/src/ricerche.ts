// LE RICERCHE DEL SAGGIO (docs/10.5): una alla volta, in ordine. Un oggetto per consegna; il bonus arriva alla fine e resta per sempre.
import type { StatoRicerche } from '@vaelora/protocol';
import { slug } from './catalogo.ts';
import { DATI } from './dati.ts';

export interface Ricerca { livello: number; nome: string; oggetto: string; /** id nel catalogo */ id: string; quanti: number; da: string; bonus: string; mostri: readonly string[]; valori: Readonly<Record<string, number>> }
export const RICERCHE: readonly Ricerca[] = DATI.ricerche.elenco.map((r) => ({ ...r, id: slug(r.oggetto), valori: r.valori as unknown as Record<string, number> }));
/** quella da fare adesso; null = finite tutte */
export const ricercaDi = (s: StatoRicerche | undefined): Ricerca | null => RICERCHE[s?.fatte ?? 0] ?? null;
/** somma dei bonus già presi, con gli stessi nomi delle Incisioni */
export function bonusRicerche(fatte: number): Record<string, number> {
  const r: Record<string, number> = {}; for (const x of RICERCHE.slice(0, fatte)) for (const [k, v] of Object.entries(x.valori)) r[k] = (r[k] ?? 0) + v;
  return r;
}
