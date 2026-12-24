// Un altro giocatore visto da noi: stesso modello del nostro, mosse col nome della simulazione.
import type { Azione } from '@vaelora/protocol';
import type { Corpo } from './creatura.ts';
import { gesto } from './azioni.ts';

export class AltroGiocatore implements Corpo {
  readonly altezza = 1.85;
  constructor(private p: { radice: Corpo['radice']; stato(a: Azione, v: number): void; mossa(id: string, durata: number): void; aggiorna(dt: number, distanza: number): void; libera?(): void }) {}
  get radice() { return this.p.radice; }
  stato(a: Azione, v: number) { this.p.stato(a === 'attacca' || a === 'abilita' || a === 'schiva' || a === 'colpito' ? (v > 3 ? 'corre' : v > 0.3 ? 'cammina' : 'fermo') : a, v); } // le mosse arrivano già come evento
  mossa(id: string, durata: number) { this.p.mossa(gesto(id), durata); }
  colpito() { this.p.mossa('colpito', 0.35); }
  aggiorna(dt: number, distanza: number) { this.p.aggiorna(dt, distanza); }
  libera() { this.p.libera?.(); }
}
