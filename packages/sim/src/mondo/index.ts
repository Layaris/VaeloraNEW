// IL MONDO VIVO: i branchi della mappa nascono e ricompaiono; ogni tanto al posto di un mostro nasce una sorpresa (docs/30.3).
import { DATI, MOSTRI, TIPI_MOSTRO } from '@vaelora/shared';
import type { Entita, Mondo, Sistema } from '../nucleo.ts';
import { indoleDi } from '../mostri/indole.ts';
import { puntoLibero } from '../mostri/comune.ts';

/** ogni giocatore in più vicino accelera la ricomparsa, fino al massimo dei dati */
const AIUTO_FOLLA = 0.15, RAGGIO_FOLLA = 60, CONTROLLO = 10;
interface Posto { dato: string; branco: number; x: number; z: number; raggio: number; e: Entita | null; quando: number }

export function creaMondoVivo(m: Mondo): Sistema {
  const posti: Posto[] = [];
  let branco = 0;
  for (const b of m.mappa.branchi) {
    const d = MOSTRI.get(b.mostro); if (!d) continue;
    const squadra = indoleDi(d).squadra || b.quanti;
    for (let fatti = 0; fatti < b.quanti; ) {
      const n = Math.min(squadra, b.quanti - fatti), solo = n === b.quanti, c = solo ? b : puntoLibero(m, b.x, b.z, b.raggio);
      branco++;
      for (let k = 0; k < n; k++) posti.push({ dato: b.mostro, branco, x: c.x, z: c.z, raggio: solo ? b.raggio : Math.min(b.raggio, 3 + n), e: null, quando: 0 });
      fatti += n;
    }
  }
  function nasci(p: Posto) {
    const q = puntoLibero(m, p.x, p.z, p.raggio);
    const { dorato, antico } = DATI.regole.farming.sorprese, tipo = MOSTRI.get(p.dato)!.tipo, r = tipo === 'elite' || tipo === 'capo' ? 1 : m.caso.numero();
    const sorpresa = r < dorato ? 'dorato' : r < dorato + antico ? 'antico' : undefined;
    p.e = m.s.mostri.crea(p.dato, q.x, q.z, { branco: p.branco, ...(sorpresa && { sorpresa }) }); p.quando = 0;
  }
  for (const p of posti) nasci(p);
  return {
    passo() {
      if (m.passo % CONTROLLO) return;
      for (const p of posti) {
        if (p.e && !p.e.morto && m.entita.get(p.e.id) === p.e) continue;
        if (p.e) {
          if (m.entita.get(p.e.id) === p.e) continue;   // la salma è ancora a terra (o si rialzerà)
          const folla = m.vicine(p.x, p.z, RAGGIO_FOLLA, 'giocatore').length;
          p.quando = m.ora + TIPI_MOSTRO[MOSTRI.get(p.dato)!.tipo]!.ricomparsa / Math.min(DATI.regole.farming.ricomparsaConFollaMassimo, 1 + AIUTO_FOLLA * Math.max(0, folla - 1));
          p.e = null;
        }
        if (m.ora >= p.quando) nasci(p);
      }
    },
  };
}
