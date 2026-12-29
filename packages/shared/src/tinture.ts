// LE TINTURE DEI PANNI (docs/29 righe 95-96): colorano la stoffa dell'armatura che si porta e non danno forza. La tintura sta sul pezzo. Prezzi e colori in dati/tinture.json, dove è anche l'interruttore.
import type { Oggetto } from '@vaelora/protocol';
import dati from '../../../dati/tinture.json' with { type: 'json' };
import { CATALOGO, slug } from './catalogo.ts';
import { DATI } from './dati.ts';

export interface Tintura { id: string; nome: string; colore: string; aurei: number; materiali: number; schegge: number; pergamene: number }
export const TINTURE: readonly Tintura[] = dati.tinture, BOTTEGA_TINTURE: string = dati.bottega;
let accese: boolean = dati.accese;
/** spente finché `accese` è false nei dati. Le prove le accendono così; nel gioco non lo chiama nessuno */ export function accendiTinture(si = true) { accese = si; }
export const tintureAccese = () => accese;
export const tinturaDi = (id: string | undefined | null): Tintura | undefined => (id ? TINTURE.find((t) => t.id === id) : undefined);
/** che cosa serve per tingere questo pezzo: Aurei, il materiale della sua serie, Schegge e Pergamene. `null` se non è un'armatura di una serie */
export function costoTintura(o: Pick<Oggetto, 'id'>, t: Tintura): { aurei: number; materiali: { id: string; quanti: number }[] } | null {
  const v = CATALOGO.get(o.id), s = v?.posto === 'armatura' && v.serie ? DATI.oggetti.serie.find((x) => x.livello === v.serie) : undefined; if (!s) return null;
  return { aurei: t.aurei, materiali: [{ id: slug(s.materialePotenziamento), quanti: t.materiali }, { id: 'scheggia_mistica', quanti: t.schegge }, { id: 'pergamena_dell_incisione', quanti: t.pergamene }].filter((x) => x.quanti > 0) };
}
