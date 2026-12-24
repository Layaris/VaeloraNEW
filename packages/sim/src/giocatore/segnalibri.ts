// SEGNALIBRI (docs/07.7): sei posti personali per mappa; ci si torna con 8 secondi di canto e 10 minuti di attesa.
import type { Segnalibro } from '@vaelora/protocol';
import { DATI } from '@vaelora/shared';
import { PULISCI } from '../codifica/comandi.ts';
import type { Entita, Mondo, Sistema } from '../nucleo.ts';
import { type Esito, no, privato, unaVolta } from '../oggetti/privato.ts';

const R = DATI.regole.segnalibri; /** misura tecnica: lettere del nome */ export const NOME_SEGNALIBRO = 24;

export function creaSegnalibri(m: Mondo): Sistema {
  const miei = (e: Entita): (Segnalibro | null)[] => Array.from({ length: R.perMappa }, (_, i) => e.g!.stato.segnalibri?.[m.mappa.id]?.[i] ?? null);
  function scrivi(e: Entita, l: (Segnalibro | null)[]) { const st = e.g!.stato; st.segnalibri = { ...st.segnalibri, [m.mappa.id]: l }; m.sporca(e, 'segnalibri'); }
  /** il client vede l'ora in cui si può di nuovo, nel tempo della simulazione; quella vera sta tra le cose private */
  function dilloAttesa(e: Entita) { const a = privato(e).segnalibro ?? 0, st = e.g!.stato, k = a > m.adesso() ? m.ora + a - m.adesso() : 0; if (k || st.segnalibroA) { st.segnalibroA = k; m.sporca(e, 'segnalibroA'); } }
  function vai(e: Entita, quale: number): Esito {
    const s = miei(e)[quale]; if (!s) return no('vuota'); const manca = (privato(e).segnalibro ?? 0) - m.adesso(); if (manca > 0) return { ok: false, motivo: 'segnalibro.presto', dati: { n: Math.ceil(manca / 60) } };
    if (m.s.combattimento.inCombattimento(e) || m.s.combattimento.inDuello(e)) return no('in_combattimento');
    const ok = m.s.canti.inizia(e, { id: 'segnalibro', op: 'segnalibro', sec: R.canto, fine() { privato(e).segnalibro = m.adesso() + R.attesaMinuti * 60; dilloAttesa(e); e.x = s.x; e.z = s.z; m.manda({ t: 'correggi', n: e.g!.n, x: e.x, z: e.z }, { solo: e.id }); } });
    return ok ? { ok: true, dati: { attesa: R.canto } } : no('gia_attivo');
  }
  m.quando('entrato', ({ chi }) => dilloAttesa(chi));
  return {
    comando(e, c) {
      if (c.t !== 'segnalibro') return false;
      unaVolta(m, e, c.op, () => {
        const { quale } = c; if (!Number.isInteger(quale) || quale < 0 || quale >= R.perMappa) return no('fuori'); if (c.azione === 'vai') return vai(e, quale);
        const l = miei(e); if (c.azione === 'togli') { if (!l[quale]) return no('vuota'); l[quale] = null; scrivi(e, l); return { ok: true }; }
        const nome = typeof c.nome === 'string' ? c.nome.replace(PULISCI, '').trim().slice(0, NOME_SEGNALIBRO) : ''; if (c.azione === 'nome') { if (!l[quale]) return no('vuota'); l[quale] = { ...l[quale]!, nome }; scrivi(e, l); return { ok: true }; }
        if (c.azione !== 'metti') return no('non_valida'); l[quale] = { x: Math.round(e.x * 10) / 10, z: Math.round(e.z * 10) / 10, nome }; scrivi(e, l); return { ok: true };
      });
      return true;
    },
  };
}
