// Le righe delle fotografie pronte da spedire. La stessa riga (lo stesso oggetto) va a decine di giocatori: i suoi numeri interi si calcolano una volta sola.
import type { Azione, RigaFoto } from '@vaelora/protocol';
import { quantaDir8, quantaPos } from './byte.ts';

export const AZIONI: Azione[] = ['fermo', 'cammina', 'corre', 'attacca', 'abilita', 'schiva', 'colpito', 'stordito', 'a_terra', 'morto'];
const NUMERO = Object.fromEntries(AZIONI.map((a, i) => [a, i])) as Record<Azione, number>;
export interface Riga {
  x: number; z: number; dir: number; azione: number; vita: number;
  /** i byte della differenza da un'altra riga, già scritti (fino a 8, in due numeri): quasi tutti quelli che guardano avevano una di due righe di prima, chi da vicino e chi da lontano */
  da?: Riga; basso?: number; alto?: number; byte?: number; da2?: Riga; basso2?: number; alto2?: number; byte2?: number;
}
// Chi è vivo non arriva mai a 0: l'arrotondamento non deve far sembrare morto nessuno.
export const quantaVita = (v: number) => (v <= 0 ? 0 : Math.max(1, Math.min(1000, Math.round(v * 1000))));

// I campi nascosti hanno per nome un simbolo: non finiscono né nel JSON né nella copia che va al Web Worker.
const PRONTA = Symbol('pronta'), PRIMA = Symbol('prima');
export const prontaDi = (r: RigaFoto): Riga => ((r as { [PRONTA]?: Riga })[PRONTA] ??= { x: quantaPos(r.x), z: quantaPos(r.z), dir: quantaDir8(r.dir), azione: NUMERO[r.azione] ?? 0, vita: quantaVita(r.vita), da: undefined, basso: 0, alto: 0, byte: 0, da2: undefined, basso2: 0, alto2: 0, byte2: 0 });
/** Le righe che chi riceve questa fotografia aveva già, una per una (undefined = nessuna): chi codifica non deve ricordarle per ogni collegamento. */
export const conPrima = <E extends { righe: RigaFoto[] }>(foto: E, prima: (RigaFoto | undefined)[]): E => { (foto as { [PRIMA]?: unknown })[PRIMA] = prima; return foto; };
export const primaDi = (foto: { righe: RigaFoto[] }) => (foto as { [PRIMA]?: (RigaFoto | undefined)[] })[PRIMA];
