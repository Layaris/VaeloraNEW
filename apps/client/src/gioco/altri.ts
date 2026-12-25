// Un altro giocatore visto da noi: stesso modello del nostro, mosse col nome della simulazione.
import type { Object3D, Vector3 } from 'three';
import type { Azione, SchedaEntita } from '@vaelora/protocol';
import type { Bagliore, Potenziamenti } from '../effetti/potenziamento.ts';
import type { Corpo } from './creatura.ts';
import { vestiRegno } from '../personaggi/regno.ts';
import { gesto } from './azioni.ts';
import { posaPronta } from '../grafica/pigro.ts';

export class AltroGiocatore implements Corpo {
  readonly altezza = 1.85; private forte = false; private pesante = false; private vuole = { vel: 0, dir: 0 };
  constructor(private p: { impugna?(id: string | undefined): unknown; indossa?(id: string | undefined): void; intento?: { vel: number; dir: number } | null; colpitoDa?(da: { x: number; z: number } | null, forte?: boolean, pesante?: boolean): void; puntaLama?: Object3D; baseLama?: Object3D; evento?: (n: 'passo' | 'scia_inizio' | 'scia_fine' | 'colpo') => void; radice: Corpo['radice']; stato(a: Azione, v: number): void; mossa(id: string, durata: number): void; aggiorna(dt: number, distanza: number): void; libera?(): void }, private regno: 'solenne' | 'umbrar' = 'solenne') { vestiRegno(p.radice, regno); p.evento = (n) => { if (n === 'scia_inizio') this.taglia = true; else if (n === 'scia_fine') this.taglia = false; }; }
  /** adesso si può colpire: un filo di luce del suo regno sul contorno */ nemico(si: boolean) { vestiRegno(this.p.radice, this.regno, si); if (this.bagliore?.acceso) this.bagliore.vesti(true); }
  /** la lama sta tagliando: la scia nasce dalla sua lama vera, come la nostra */ taglia = false;
  lama(punta: Vector3, base: Vector3) { if (!this.p.puntaLama || !this.p.baseLama) return false; this.p.radice.updateMatrixWorld(true); posaPronta(this.p.radice); this.p.puntaLama.getWorldPosition(punta); this.p.baseLama.getWorldPosition(base); return true; }
  get radice() { return this.p.radice; }
  /** il bagliore di arma e armatura da +7 a +9 */ private bagliore: Bagliore | null = null; private officina: Potenziamenti | null = null;
  luccica(o: Potenziamenti, prova = false) { this.officina = o; this.bagliore = o.per(this.p, this.regno); if (prova) { this.bagliore.imposta({ arma: 'prova', piuArma: 9, piuArmatura: 9 }); this.bagliore.vesti(true); } return this; }
  aspetto(a: SchedaEntita['aspetto']) { this.p.impugna?.(a ? a.arma ?? 'mano' : undefined); this.p.indossa?.(a?.armatura); this.bagliore?.imposta(a); }
  stato(a: Azione, v: number) {
    // le mosse arrivano già come evento: qui conta solo se sta andando da qualche parte, così parte, frena e gira come il nostro
    const inMossa = a === 'attacca' || a === 'abilita' || a === 'schiva' || a === 'colpito'; this.vuole.vel = v > 0.3 && a !== 'schiva' ? v : 0; this.vuole.dir = this.p.radice.rotation.y; this.p.intento = a === 'morto' || a === 'a_terra' || a === 'schiva' ? null : this.vuole;
    this.p.stato(inMossa ? (v > 3 ? 'corre' : v > 0.3 ? 'cammina' : 'fermo') : a, v);
  }
  /** la caduta è una sua mossa: nessuno deve rovesciarlo da fuori */ readonly sa = (clip: string) => clip === 'caduto';
  mossa(id: string, durata: number) { this.p.mossa(gesto(id), durata); }
  colpito(forte = false, _cade?: boolean, pesante = false) { this.forte = forte; this.pesante = pesante; if (!this.p.colpitoDa) this.p.mossa('colpito', 0.35); }
  /** da che parte arriva il colpo: chi attacca sta dalla parte opposta alla spinta */
  frusta(dir: number) { const q = this.p.radice.position; this.p.colpitoDa?.({ x: q.x - Math.sin(dir), z: q.z - Math.cos(dir) }, this.forte, this.pesante); }
  aggiorna(dt: number, distanza: number) { this.p.aggiorna(dt, distanza); }
  libera() { if (this.bagliore) this.officina?.togli(this.bagliore); this.p.libera?.(); }
}
