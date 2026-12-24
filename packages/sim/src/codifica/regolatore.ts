// Regole di risparmio del client, uguali per il trasporto locale e per quello di rete (docs/31, regola 2):
// 'muovi' parte solo quando cambia qualcosa, oppure ogni 500 ms se si continua a correre, mai oltre 10 al secondo.
import { COMANDI_AL_SECONDO, type Comando } from '@vaelora/protocol';

type Muovi = Extract<Comando, { t: 'muovi' }>;
const MINIMO_MS = 1000 / COMANDI_AL_SECONDO;
const CONFERMA_MS = 500;
/** Sotto questa differenza la direzione è la stessa (circa 2 gradi). */
const SCARTO = 0.035;

export interface Regolatore { invia(c: Comando): void; ferma(): void; /** riparte come se non avesse mandato niente (dopo una riconnessione) */ azzera(): void }

export function creaRegolatore(manda: (c: Comando) => void, adesso: () => number = () => performance.now()): Regolatore {
  let ultimo: Muovi | null = null, quando = -1e9, attesa: Muovi | null = null, timer: ReturnType<typeof setTimeout> | undefined;
  const fermo = (c: Muovi) => c.dx === 0 && c.dz === 0;
  const parti = (c: Muovi) => { clearTimeout(timer); timer = undefined; attesa = null; ultimo = c; quando = adesso(); manda(c); };
  function muovi(c: Muovi) {
    const passati = adesso() - quando;
    const cambia = !!c.salto || (ultimo ? fermo(c) !== fermo(ultimo) || Math.hypot(c.dx - ultimo.dx, c.dz - ultimo.dz) > SCARTO : !fermo(c));
    // Un salto o un cambio già in attesa non si perde se il comando dopo è "uguale all'ultimo mandato".
    if (attesa) { attesa = attesa.salto && !c.salto ? { ...c, salto: true } : c; return; }
    if (!cambia && (fermo(c) || passati < CONFERMA_MS)) return;
    if (passati >= MINIMO_MS) return parti(c);
    attesa = c; timer = setTimeout(() => attesa && parti(attesa), MINIMO_MS - passati);
  }
  return {
    invia(c) { if (c.t === 'muovi') muovi(c); else manda(c); },
    ferma() { clearTimeout(timer); timer = undefined; attesa = null; },
    azzera() { clearTimeout(timer); timer = undefined; attesa = null; ultimo = null; quando = -1e9; },
  };
}
