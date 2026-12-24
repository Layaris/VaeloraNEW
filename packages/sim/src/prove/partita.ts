// Una partita intera con giocatori finti, sul mondo vero. Tutto passa da comandi ed eventi.
import { caricaMappa } from '@vaelora/mappe';
import { PASSO, type Comando, type Evento, type IdEntita, type MappaSim } from '@vaelora/protocol';
import { creaSimulazione } from '../simulazione.ts';
import { creaFinto, type Finto, type OpzioniFinto } from './finto.ts';

export function creaPartita(o: { seme: number; mappa?: MappaSim; perEvento?: (id: IdEntita, e: Evento, ora: number) => void }) {
  const sim = creaSimulazione({ mappa: o.mappa ?? caricaMappa('valle_lumeria'), seme: o.seme }), finti: { id: IdEntita; f: Finto }[] = [];
  return {
    sim, m: sim.mondo, finti,
    aggiungi(op: OpzioniFinto): Finto {
      let id = 0; const attesa: Comando[] = [], f = creaFinto((c) => { if (c.t === 'entra') id = sim.entra(c); else if (id) sim.comando(id, c); else attesa.push(c); }, op);
      f.entra(); finti.push({ id, f }); return f;
    },
    avanza(secondi: number, ogni?: () => boolean | void) {
      for (let k = Math.round(secondi / PASSO); k > 0; k--) {
        for (const { id, f } of finti) { for (const e of sim.ritira(id)) { o.perEvento?.(id, e, sim.mondo.ora); f.evento(e); } f.passo(sim.mondo.ora); }
        sim.passo(); if (ogni?.() === true) return true;
      }
      return false;
    },
  };
}
/** dove caccerebbe una persona nella Valle: la zona del suo livello, dai branchi della mappa */
export const METE_VALLE = [{ livello: 1, x: 20, z: -85, raggio: 30 }, { livello: 2, x: -35, z: -95, raggio: 30 }, { livello: 3, x: 0, z: -170, raggio: 34 }, { livello: 5, x: 60, z: -130, raggio: 34 }, { livello: 7, x: -70, z: -140, raggio: 34 }];
/** cerca numeri rotti dentro uno stato: ritorna il percorso del primo */
export function rotto(v: unknown, dove = '', profondo = 0): string | null {
  if (typeof v === 'number') return Number.isFinite(v) ? null : dove; if (!v || typeof v !== 'object' || profondo > 6) return null;
  for (const [k, x] of v instanceof Map ? v : Object.entries(v)) { const r = rotto(x, `${dove}.${String(k)}`, profondo + 1); if (r) return r; } return null;
}
/** impronta a 53 bit di una lista di testi */
export function creaImpronta() { let a = 0xdeadbeef, b = 0x41c6ce57; return { metti(t: string) { for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } }, get valore() { return `${(a >>> 0).toString(16)}${(b >>> 0).toString(16)}`; } }; }
