// Tre corredi pronti (docs/03.7): per adesso equipaggiamento e barra delle abilità. O si cambia tutto quello che c'è, o non cambia niente.
import type { Oggetto, PostoEquip, PresetEquip, StatoGiocatore } from '@vaelora/protocol';
import { voceCatalogo } from '@vaelora/shared';
import type { Entita, Mondo } from '../nucleo.ts';
import { metti } from './borsa.ts';
import { type Esito, no } from './privato.ts';

export const PRESET = 3;
const POSTI: PostoEquip[] = ['arma', 'mano2', 'elmo', 'armatura', 'stivali', 'bracciali', 'collana', 'orecchini', 'cintura'];
const voce = (st: StatoGiocatore, k: number): PresetEquip | null => st.preset?.[k] ?? null;

export function creaPreset(m: Mondo, cambiato: (e: Entita) => void) {
  function salva(e: Entita, k: number): Esito {
    const st = e.g!.stato, pezzi: PresetEquip['pezzi'] = {}; for (const p of POSTI) { const o = st.indossato[p]; if (o) pezzi[p] = o.uid; }
    st.preset = Array.from({ length: PRESET }, (_, i) => (i === k ? { pezzi, barra: [...(st.barra ?? [])] } : voce(st, i))); m.sporca(e, 'preset'); return { ok: true };
  }
  function indossa(e: Entita, k: number): Esito {
    const st = e.g!.stato, voluto = voce(st, k); if (!voluto) return no('vuota'); if (m.s.combattimento?.inCombattimento(e)) return no('in_combattimento');
    const b = st.borsa.slice(), nuovo = { ...st.indossato }, tolti: Oggetto[] = []; let mancano = 0;
    for (const p of POSTI) {
      const uid = voluto.pezzi[p], ora = nuovo[p]; if (uid === ora?.uid) continue;
      const i = uid ? b.findIndex((o) => o?.uid === uid) : -1, o = i < 0 ? null : b[i]!, v = o && voceCatalogo(o.id);
      if (uid && (!v || v.posto !== p || !v.classi.includes(st.classe) || st.livello < v.livello)) { mancano++; continue; }   // venduto, buttato o nel magazzino: resta quello che si ha addosso
      if (o) { b[i] = null; nuovo[p] = o; } else delete nuovo[p]; if (ora) tolti.push(ora);
    }
    if (nuovo.arma && nuovo.mano2 && voceCatalogo(nuovo.arma.id).dueMani) { tolti.push(nuovo.mano2); delete nuovo.mano2; }
    for (const o of tolti) if (!metti(b, o)) return no('borsa_piena');
    st.borsa = b; st.indossato = nuovo; cambiato(e);
    const sue = new Set(st.abilita?.filter((a) => a.livello > 0).map((a) => a.id)); if (voluto.barra.some((x) => x !== null && sue.has(x))) { st.barra = voluto.barra.map((x) => (x !== null && sue.has(x) ? x : null)); m.sporca(e, 'barra'); }
    return { ok: true, dati: { mancano } };
  }
  return (e: Entita, azione: 'salva' | 'indossa', k: number): Esito => (!Number.isInteger(k) || k < 0 || k >= PRESET ? no('fuori') : azione === 'salva' ? salva(e, k) : indossa(e, k));
}
