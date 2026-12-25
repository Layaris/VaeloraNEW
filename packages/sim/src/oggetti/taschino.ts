// IL TASCHINO CUCITO (docs/11.6): 6 caselle sicure, una cosa per casella qualunque sia il suo ingombro. Quello che c'è dentro non si perde
// quando ti batte un giocatore, tranne a chi ha un titolo cattivo. Per usarlo, venderlo o scambiarlo si rimette nella borsa.
import type { Oggetto } from '@vaelora/protocol';
import { TASCHINO, voceCatalogo } from '@vaelora/shared';
import type { Comando, Entita, Mondo } from '../nucleo.ts';
import { type Borsa, copia, metti, origine, siUnisce } from './borsa.ts';
import { type Esito, no } from './privato.ts';

type C = Extract<Comando, { t: 'taschino' }>;
/** sposta quello che ci sta da una pila all'altra; vero = la prima è finita */
function unisci(da: Oggetto, a: Oggetto): boolean { const n = Math.min(da.quanti, voceCatalogo(a.id).impila - a.quanti); a.quanti += n; da.quanti -= n; return !da.quanti; }
const cresce = (o: Oggetto, sotto: Oggetto | null | undefined): sotto is Oggetto => !!sotto && siUnisce(o, sotto) && sotto.quanti < voceCatalogo(o.id).impila;

export function creaTaschino(m: Mondo) {
  /** si lavora su due copie: o cambiano tutte e due o nessuna */
  return (e: Entita, c: C): Esito => {
    const st = e.g!.stato, t: Borsa = Array.from({ length: TASCHINO }, (_, i) => { const o = st.taschino?.[i]; return o ? copia(o) : null; }), dentro = (i: number | undefined): i is number => Number.isInteger(i) && i! >= 0 && i! < TASCHINO;
    if (c.azione === 'sposta') {
      if (!dentro(c.da) || !dentro(c.a)) return no('fuori'); const o = t[c.da], sotto = t[c.a]; if (!o) return no('vuota');
      if (c.a !== c.da) { if (cresce(o, sotto)) { if (unisci(o, sotto)) t[c.da] = null; } else { t[c.da] = sotto ?? null; t[c.a] = o; } }
      st.taschino = t; m.sporca(e, 'taschino'); return { ok: true };
    }
    const b = st.borsa.map((o) => o && copia(o));
    if (c.azione === 'togli') {
      if (!dentro(c.da)) return no('fuori'); const o = t[c.da]; if (!o) return no('vuota'); t[c.da] = null; if (!metti(b, o, c.a)) return no('borsa_piena');
    } else {
      const i = origine(b, c.da), o = b[i]; if (!o) return no('vuota'); if (c.a !== undefined && !dentro(c.a)) return no('fuori');
      let a = c.a ?? t.findIndex((x) => cresce(o, x)); if (a < 0) a = t.indexOf(null); if (a < 0) return no('taschino_pieno'); const sotto = t[a];
      if (cresce(o, sotto)) { if (unisci(o, sotto)) b[i] = null; }
      else { b[i] = null; t[a] = o; if (sotto && !metti(b, sotto, i)) return no('borsa_piena'); }
    }
    st.borsa = b; st.taschino = t; m.sporca(e, 'borsa', 'taschino'); return { ok: true };
  };
}
