// Il registro degli Aurei e degli oggetti (docs/21.10): si confronta la scheda di prima con quella nuova e si scrive la differenza, nella stessa scrittura.
// Così il registro torna sempre con quello che il personaggio ha davvero, qualunque cosa dica la zona.
import type { Oggetto } from '@vaelora/protocol';
import type { Scheda } from './ambiente.ts';

type Avere = Map<string, { id: string; piu: number; quanti: number }>;
/** [oggetto, tipo, grado, quanti in più o in meno]; 0 = è cambiato solo il grado */ export type Mossa = [uid: string, id: string, piu: number, quanti: number];
const metti = (m: Avere, o: Oggetto | null | undefined) => { if (o) m.set(o.uid, { id: o.id, piu: o.piu, quanti: (m.get(o.uid)?.quanti ?? 0) + o.quanti }); };
/** borsa, taschino e cose indossate. Quello venduto non è più suo: ricomprarlo è un altro movimento */
export function avere(s: Scheda | null): { aurei: number; cose: Avere } {
  const cose: Avere = new Map(), st = s?.salvato.stato; if (!st) return { aurei: 0, cose };
  for (const o of [...st.borsa, ...(st.taschino ?? [])]) metti(cose, o); for (const o of Object.values(st.indossato)) metti(cose, o); return { aurei: st.aurei, cose };
}
export const avereDi = (l: readonly (Oggetto | null)[]): Avere => { const m: Avere = new Map(); for (const o of l) metti(m, o); return m; };
export function differenza(prima: Avere, dopo: Avere): Mossa[] {
  const r: Mossa[] = []; for (const [uid, d] of dopo) { const p = prima.get(uid); if (!p || p.quanti !== d.quanti || p.piu !== d.piu) r.push([uid, d.id, d.piu, d.quanti - (p?.quanti ?? 0)]); }
  for (const [uid, p] of prima) if (!dopo.has(uid)) r.push([uid, p.id, p.piu, -p.quanti]); return r;
}
