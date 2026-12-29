// La bottega delle stoffe: tinge l'armatura che si ha addosso, o la riporta com'era (gratis). Nessun numero del pezzo cambia (docs/29 righe 95-96).
import type { Comando } from '@vaelora/protocol';
import { BOTTEGA_TINTURE, costoTintura, tinturaDi, tintureAccese } from '@vaelora/shared';
import type { Entita, Mondo } from '../nucleo.ts';
import { conta, leva } from './borsa.ts';
import { type Esito, no, vicinoA } from './privato.ts';

export function creaTinture(m: Mondo, cambiato: (e: Entita) => void) {
  return (e: Entita, c: Extract<Comando, { t: 'tingi' }>): Esito => {
    if (!tintureAccese()) return no('niente_qui'); if (!vicinoA(m, e, [BOTTEGA_TINTURE])) return no('lontano');
    const st = e.g!.stato, o = st.indossato.armatura; if (!o) return no('vuota');
    if (c.id === null) { if (!o.tinta) return no('stessa'); delete o.tinta; cambiato(e); return { ok: true, dati: { uid: o.uid } }; }
    const t = tinturaDi(c.id), costo = t && costoTintura(o, t); if (!t) return no('sconosciuta'); if (!costo) return no('non_si_tinge'); if (o.tinta === t.id) return no('stessa');
    for (const x of costo.materiali) if (conta(st.borsa, x.id) < x.quanti) return { ok: false, motivo: 'materiali', dati: { id: x.id } };
    if (!m.s.giocatore.aurei(e, -costo.aurei)) return no('aurei');
    for (const x of costo.materiali) leva(st.borsa, x.id, x.quanti);
    o.tinta = t.id; cambiato(e); return { ok: true, dati: { uid: o.uid, id: t.id, aurei: -costo.aurei } };
  };
}
