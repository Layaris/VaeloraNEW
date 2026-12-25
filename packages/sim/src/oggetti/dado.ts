// IL DADO per i rari del gruppo (docs/01.6): Mi serve batte Lo vorrei, 20 secondi, chi non risponde passa.
import type { Oggetto, SceltaDado } from '@vaelora/protocol';
import { DATI, voceCatalogo } from '@vaelora/shared';
import type { Entita, IdEntita, Mondo } from '../nucleo.ts';
import { type Esito, no } from './privato.ts';

/** "...Passo (20 secondi)" */
export const SECONDI = Number(/\((\d+) secondi\)/.exec(DATI.gruppo.bottino.rari)![1]);
const SCELTE: SceltaDado[] = ['serve', 'vorrei', 'passo'];
export const puoServire = (e: Entita, o: Oggetto) => { const v = voceCatalogo(o.id); return !(v.posto || v.abilita) || v.classi.includes(e.g!.stato.classe); };

/** assegna: chi vince (null = hanno passato tutti) */
export function creaDado(m: Mondo, assegna: (b: Entita, chi: Entita | null) => void) {
  const aperti = new Map<IdEntita, { b: Entita; di: IdEntita[]; scelte: Map<IdEntita, SceltaDado>; fine: number }>();
  const presenti = (di: IdEntita[]) => di.map((id) => m.giocatori.get(id)).filter((e): e is Entita => !!e);

  function chiudi(id: IdEntita) {
    const d = aperti.get(id)!; aperti.delete(id); if (m.entita.get(id) !== d.b) return;
    const tiri = presenti(d.di).map((e) => { const scelta = d.scelte.get(e.id) ?? 'passo'; return { chi: e.id, nome: e.nome, scelta, tiro: scelta === 'passo' ? 0 : m.caso.intero(1, 100) }; });
    let gara = tiri.filter((t) => t.scelta === 'serve'); if (!gara.length) gara = tiri.filter((t) => t.scelta === 'vorrei');
    while (gara.length > 1) {                                        // a pari merito ritirano solo loro, e si vede l'ultimo tiro: chi vince è scritto in 'vince'
      const max = Math.max(...gara.map((t) => t.tiro)); gara = gara.filter((t) => t.tiro === max);
      if (gara.length > 1) for (const t of gara) t.tiro = m.caso.intero(1, 100);
    }
    const vince = gara[0]?.chi ?? null;
    m.manda({ t: 'dado_esito', id, oggetto: { ...d.b.b!.oggetto! }, tiri, vince }, { a: tiri.map((t) => t.chi) });
    assegna(d.b, vince === null ? null : m.giocatori.get(vince)!);
  }
  const chiedi = (e: Entita, b: Entita, finoA: number) => { const o = b.b!.oggetto!; m.manda({ t: 'dado', id: b.id, oggetto: { ...o }, finoA, serve: puoServire(e, o) }, { solo: e.id }); };
  return {
    apri(b: Entita, di: IdEntita[]) {
      const fine = m.ora + SECONDI; aperti.set(b.id, { b, di, scelte: new Map(), fine });
      for (const e of presenti(di)) chiedi(e, b, fine);
    },
    /** chi ha ricaricato la pagina rivede i dadi a cui non ha ancora risposto */
    rientra(e: Entita) { for (const d of aperti.values()) if (d.di.includes(e.id) && !d.scelte.has(e.id) && m.entita.get(d.b.id) === d.b) chiedi(e, d.b, d.fine); },
    scegli(e: Entita, id: IdEntita, scelta: SceltaDado): Esito {
      const d = aperti.get(id); if (!d || !d.di.includes(e.id) || d.scelte.has(e.id)) return no('chiuso');
      if (!SCELTE.includes(scelta) || (scelta === 'serve' && !puoServire(e, d.b.b!.oggetto!))) return no('non_serve');
      d.scelte.set(e.id, scelta); if (presenti(d.di).every((x) => d.scelte.has(x.id))) chiudi(id);
      return { ok: true };
    },
    passo() { for (const [id, d] of aperti) if (m.ora >= d.fine) chiudi(id); },
  };
}
