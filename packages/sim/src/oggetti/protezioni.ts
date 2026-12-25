// PROTEZIONI (docs/11.6): il Mantello del Viandante Senza Nome copre il titolo. L'Anello lavora in combattimento/fama.ts, il Sale e la Lacrima in usa.ts, il taschino in taschino.ts.
import { gradoFama } from '@vaelora/shared';
import type { Entita } from '../nucleo.ts';

/** Quello che gli altri vedono della Fama. Con il Mantello niente titolo: resta solo il segno di chi può essere colpito da tutti, perché quello non lo nasconde nessuno */
export function mostraFama(e: Entita): void {
  const grado = gradoFama(e.g!.stato.fama ?? 0), coperto = !!e.g!.stato.indossato.mantello; e.fama = coperto ? (grado < 0 ? -1 : 0) : grado; e.coperto = coperto || undefined;
}
