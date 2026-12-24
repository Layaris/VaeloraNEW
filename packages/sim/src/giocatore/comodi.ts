// Comodità uguali per tutti: la barra veloce per tonici, piatti, pergamene e sella (docs/17.8) e le pozioni che si bevono da sole sotto la soglia scelta (docs/04.8).
import { CATALOGO, DATI, SELLA_VELOCE, VELOCI } from '@vaelora/shared';
import type { Entita, Mondo } from '../nucleo.ts';

const Q = DATI.regole.barraVeloce, POSTI = Q.caselle * Q.pagine;
export function creaComodi(m: Mondo, bevi: (e: Entita, tipo: 'vita' | 'mana', da_sola?: boolean) => boolean, pronta: (e: Entita, tipo: 'vita' | 'mana') => boolean) {
  return {
    /** mette un oggetto (per id, non per casella della borsa: la pila finisce e torna) in un posto della barra; se era già in un altro, i due si scambiano */
    veloce(e: Entita, casella: number, id: string | null): boolean {
      const st = e.g!.stato; if (!Number.isInteger(casella) || casella < 0 || casella >= POSTI) return false; if (id !== null && id !== SELLA_VELOCE && !(CATALOGO.has(id) && VELOCI.has(CATALOGO.get(id)!.categoria))) return false;
      const b = Array.from({ length: POSTI }, (_, i) => st.veloce?.[i] ?? null), da = id === null ? -1 : b.indexOf(id); if (da >= 0) b[da] = b[casella]!; b[casella] = id;
      st.veloce = b; m.sporca(e, 'veloce'); return true;
    },
    /** 0 = spenta. La soglia la sceglie chi gioca */
    soglie(e: Entita, vita: number, mana: number): boolean {
      if (![vita, mana].every((n) => Number.isFinite(n) && n >= 0 && n < 1)) return false; const st = e.g!.stato;
      st.autoPozioni = { vita, mana }; m.sporca(e, 'autoPozioni'); return true;
    },
    /** stessa pozione, stessa attesa, stessi divieti di quando si preme il tasto */
    passo(e: Entita) {
      const st = e.g!.stato, a = st.autoPozioni; if (!a || m.s.combattimento.inDuello(e)) return;
      if (a.vita && e.vita < e.vitaMax * a.vita && pronta(e, 'vita')) bevi(e, 'vita'); if (a.mana && st.mana < st.manaMax * a.mana && pronta(e, 'mana')) bevi(e, 'mana');
    },
  };
}
