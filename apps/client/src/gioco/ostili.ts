// Chi si può colpire tra i giocatori, visto dal client: serve solo a mostrarlo e a mirare. Decide sempre la simulazione (packages/sim, combattimento/fama.ts: le regole sono le stesse).
export interface RegolePvp { livelloMinimo: number; libera: { livelloMinimo: number; soloNeutrali: boolean; divario: number } }
export interface Luoghi { sicure: Cerchio[]; principianti?: Cerchio[]; neutrale?: boolean }
interface Cerchio { x: number; z: number; raggio: number }
interface Io { regno?: string; livello: number; modo?: string }
interface Altro { regno?: string; livello: number; /** titolo della Fama: sotto zero lo colpisce chiunque */ fama?: number }
const dentro = (v: Cerchio[] | undefined, p: { x: number; z: number }) => !!v?.some((q) => Math.hypot(p.x - q.x, p.z - q.z) <= q.raggio);

/** miHaColpito: mi ha attaccato da pochi secondi, quindi posso rispondere in qualunque modalità */
export function sfidabile(io: Io | null | undefined, lui: Altro, qui: { io: { x: number; z: number }; lui: { x: number; z: number }; mappa: Luoghi; regole: RegolePvp; miHaColpito: boolean }): boolean {
  if (!io || !lui.regno || Math.min(io.livello, lui.livello) < qui.regole.livelloMinimo) return false;
  if ([qui.io, qui.lui].some((p) => dentro(qui.mappa.sicure, p) || dentro(qui.mappa.principianti, p))) return false;
  if ((lui.fama ?? 0) < 0 || qui.miHaColpito) return true;
  const modo = io.modo ?? 'regno', L = qui.regole.libera; if (modo === 'pace') return false; if (lui.regno !== io.regno) return true;
  return modo === 'libera' && io.livello >= L.livelloMinimo && (!L.soloNeutrali || !!qui.mappa.neutrale) && io.livello - lui.livello < L.divario;
}
