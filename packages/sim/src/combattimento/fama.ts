// FAMA E MODALITÀ (docs/11.1 e 11.6): chi può colpire chi tra i giocatori, e che cosa costa colpire i propri.
import { DATI, gradoFama } from '@vaelora/shared';
import type { Entita, Mondo, Sistema } from '../nucleo.ts';

const F = DATI.regole.fama, PVP = DATI.regole.pvp;
const INATTIVO = DATI.gruppo.inattivoDopoSecondi;
interface Lavoro { /** secondi di gioco attivo da cui manca il prossimo punto */ attivo: number; /** compagni di regno colpiti da poco: id → ora */ colpiti: Map<number, number>; /** per vittima: quando l'ho battuta nell'ultima ora */ battuti: Map<string, number[]> }

export function creaFama(m: Mondo): Sistema & { possoColpire(a: Entita, b: Entita): boolean; aggiungi(e: Entita, quanta: number): void } {
  const lavoro = (e: Entita): Lavoro => (e.g!.combattimento.fama ??= { attivo: 0, colpiti: new Map(), battuti: new Map() });
  /** la modalità libera vale solo dal suo livello e, se la regola lo chiede, solo nelle mappe di nessuno */
  const liberaQui = (e: Entita) => e.livello >= PVP.libera.livelloMinimo && (!PVP.libera.soloNeutrali || m.mappa.neutrale === true);

  function aggiungi(e: Entita, quanta: number) {
    const st = e.g!.stato, prima = st.fama ?? 0, ora = Math.max(-F.limite, Math.min(F.limite, prima + quanta)); if (ora === prima) return;
    st.fama = ora; e.fama = gradoFama(ora); m.sporca(e, 'fama');
  }
  m.quando('danno', ({ da, a }) => { if (da.g && a.g && da !== a) lavoro(da).colpiti.set(a.id, m.ora); });
  m.quando('morte', ({ chi, da }) => {
    if (!chi.g || !da?.g || chi === da) return; const l = lavoro(da), v = (l.battuti.get(chi.nome) ?? []).filter((t) => m.ora - t < 3600);
    const difeso = m.ora - (lavoro(chi).colpiti.get(da.id) ?? -1e9) <= F.siDifende;
    let costo = 0; if (chi.regno === da.regno && !difeso) costo += F.uccidereCompagno; if (v.length >= F.insistere.dopo) costo += F.insistere.fama;
    v.push(m.ora); l.battuti.set(chi.nome, v); lavoro(chi).colpiti.delete(da.id); if (!costo) return;
    aggiungi(da, costo); m.manda({ t: 'annuncio', chiave: 'fama_persa', valori: { quanta: -costo } }, { solo: da.id });
  });

  return {
    possoColpire(a, b) {
      if (Math.min(a.livello, b.livello) < PVP.livelloMinimo) return false; const modo = a.g!.stato.modo ?? 'regno';
      if (modo === 'pace' || m.s.gruppo?.stesso(a, b)) return false;
      return a.regno !== b.regno || (modo === 'libera' && liberaQui(a));
    },
    aggiungi,
    comando(e, c) {
      if (c.t !== 'modo') return false; const st = e.g!.stato, motivo = c.modo !== 'libera' || liberaQui(e) ? undefined : e.livello < PVP.libera.livelloMinimo ? 'livello' : 'mappa';
      if (!motivo && (st.modo ?? 'regno') !== c.modo) { st.modo = c.modo; e.libera = c.modo === 'libera'; m.sporca(e, 'modo'); }
      m.manda({ t: 'esito', op: 'modo', ok: !motivo, ...(motivo && { motivo: motivo === 'livello' ? 'livello' : 'solo_neutrali' }) }, { solo: e.id }); return true;
    },
    passo(dt) {
      for (const e of m.giocatori.values()) {
        if (e.morto || m.ora - (e.g!.ultimaAzione ?? -1e9) > INATTIVO) continue; const l = lavoro(e); l.attivo += dt;
        if (l.attivo >= F.attivo.secondi) { l.attivo -= F.attivo.secondi; aggiungi(e, F.attivo.fama); }
      }
    },
  };
}
