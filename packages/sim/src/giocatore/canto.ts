// STARE FERMI A FARE UNA COSA: rialzare un compagno, tornare al villaggio, chiamare tutti a sé, andare a un segnalibro.
// Una alla volta. Si interrompe se ci si sposta, si combatte o si cade. Chi è attorno la vede come effetto con quell'id.
import type { Entita, Mondo, SistemaCanti } from '../nucleo.ts';
import { EPS } from '../combattimento/lavoro.ts';

/** m di cui ci si può spostare senza interrompere */ const FERMO = 0.5;
type Canto = Parameters<SistemaCanti['inizia']>[1] & { e: Entita; x: number; z: number; finoA: number };

export function creaCanti(m: Mondo): SistemaCanti {
  const vivi = new Map<number, Canto>();
  function chiudi(c: Canto, rotto = true) { vivi.delete(c.e.id); if (rotto) c.rotto?.(); for (const su of [c.e, ...(c.anche ?? [])]) m.manda({ t: 'effetto', su: su.id, id: c.id, durata: 0, attivo: false }, { vicino: su }); }
  const s: SistemaCanti = {
    inizia(e, c) {
      if (vivi.has(e.id)) return false; vivi.set(e.id, { ...c, e, x: e.x, z: e.z, finoA: m.ora + c.sec });
      for (const su of [e, ...(c.anche ?? [])]) m.manda({ t: 'effetto', su: su.id, id: c.id, durata: c.sec, attivo: true }, { vicino: su });
      return true;
    },
    occupato: (e) => vivi.has(e.id),
    passo() {
      for (const c of [...vivi.values()]) {
        const { e } = c; if (m.giocatori.get(e.id) !== e) { chiudi(c); continue; }
        if (e.morto || m.s.combattimento.inCombattimento(e) || Math.hypot(e.x - c.x, e.z - c.z) > FERMO || c.vale?.() === false) { chiudi(c); m.manda({ t: 'esito', op: c.op, ok: false, motivo: c.op === 'usa' ? 'interrotto' : 'canto.interrotto' }, { solo: e.id }); continue; }
        if (m.ora + EPS >= c.finoA) { chiudi(c, false); c.fine(); }
      }
    },
  };
  return s;
}
