// Pressione dei tasti delle abilità. Quasi tutte partono subito; quelle che si caricano aspettano un attimo per capire se il tasto resta giù.
import type { StatoAbilita } from '@vaelora/protocol';
import type { Contesto } from './contesto.ts';

const TENUTO = 180; // millisecondi: oltre è "tenuto premuto". Il tempo di carica lo mette il server
/** abilità -> variante che si carica tenendo premuto */ const SI_CARICA: Record<string, number> = { freccia_perforante: 0 };
/** abilità -> [variante, secondi in cui si può premere di nuovo anche in ricarica] */ const TORNA: Record<string, [number, number]> = { passo_ombra: [0, 3] };
const usa = (a: StatoAbilita | undefined, v: number | undefined) => !!a && v !== undefined && a.variante === v && a.grado !== null && a.grado !== 'C';
/** vero nei secondi in cui ripremere il tasto riporta indietro */
export const puoTornare = (a: StatoAbilita, ora: number) => { const r = TORNA[a.id]; return !!r && usa(a, r[0]) && a.prontaA > ora && a.prontaA - ora > a.ricarica - r[1]; };
export function creaPremi(cx: Contesto) {
  let giu = -1, conto = 0; const manda = (casella: number, carico?: true) => cx.azione(carico ? { a: 'abilita', casella, carico } : { a: 'abilita', casella });
  const lascia = (i = giu) => { if (i < 0 || giu !== i) return; clearTimeout(conto); giu = -1; manda(i); };
  return {
    lascia,
    premi(i: number) {
      lascia(); const s = cx.arch.stato, id = s?.barra[i], a = s?.abilita.find((k) => k.id === id); if (!id || !usa(a, SI_CARICA[id])) return manda(i);
      giu = i; conto = window.setTimeout(() => { giu = -1; manda(i, true); }, TENUTO);
    },
  };
}
