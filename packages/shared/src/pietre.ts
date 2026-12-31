// Che Pietra Mistica può cadere in un posto (docs/05). La usa la simulazione per farla cadere, e la freccia delle missioni per scegliere dove mandare chi comincia.
import type { MappaSim } from '@vaelora/protocol';
import { DATI, MOSTRI, PIETRE } from './dati.ts';

/** di quanti livelli una Pietra caduta da sola può superare i mostri del posto */ export const PIETRA_SOPRA = 3;
type Posto = Pick<MappaSim, 'branchi'>;
/** il livello del posto: quello del branco più debole lì attorno, non del più vicino (Daniele, 30/12/2026): chi caccia le volpi non si trova una Pietra dei lupi. Se attorno non c'è nessuno vale il più vicino */
export function livelloDelPosto(mappa: Posto, x: number, z: number): number {
  let livello = 5, vicino = Infinity, debole = Infinity;
  for (const b of mappa.branchi) { const d = Math.hypot(b.x - x, b.z - z), t = MOSTRI.get(b.mostro); if (!t) continue; if (d < vicino) { vicino = d; livello = t.livello; } if (d <= DATI.pietre.comparsa.livelloDalBrancoEntro) debole = Math.min(debole, t.livello); }
  return debole < Infinity ? debole : livello;
}
/** le Pietre che possono cadere in un posto di quel livello, dalla più debole; se sono tutte troppo forti, la prima */
export function pietreAdatte(livello: number) { const tutte = [...PIETRE.values()].sort((a, b) => a.livello - b.livello), v = tutte.filter((d) => d.livello <= livello + PIETRA_SOPRA); return v.length ? v : tutte.slice(0, 1); }
/** il livello della Pietra più forte che può cadere lì da sola */
export const pietraPiuForte = (mappa: Posto, x: number, z: number): number => pietreAdatte(livelloDelPosto(mappa, x, z)).at(-1)!.livello;
