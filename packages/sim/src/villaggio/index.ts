// I SERVIZI DEL BORGO (docs/41): il Carrettiere porta in un luogo della Valle, la Veggente legge le stelle, il Custode vende pagine del magazzino, il Mercante Generale accende i fuochi d'artificio, l'Araldo grida un titolo. Tutto si paga; ogni servizio ha il suo interruttore in dati/villaggio.json (accesi il 30/12/2026).
import { CASELLE_MAGAZZINO, FERMATE, FUOCHI, PER_PAGINA, prezzoPagina, prezzoServizio, servizioAcceso, TITOLI_IN_VENDITA, VILLAGGIO as V, type Servizio } from '@vaelora/shared';
import type { Comando } from '@vaelora/protocol';
import type { Entita, Mondo, Sistema } from '../nucleo.ts';
import { conta, leva } from '../oggetti/borsa.ts';
import { type Esito, no, unaVolta, vicinoA } from '../oggetti/privato.ts';

/** quello che le stelle aggiungono o tolgono agli Aurei dei mostri, adesso: 0,1 = +10% */
export const stelleDi = (m: Mondo, e: Entita): number => { const s = e.g!.stato.stelle; return s && s.fino > m.adesso() ? s.segno * V.stelle.quanto : 0; };

export function creaVillaggio(m: Mondo): Sistema {
  /** quando questa persona può accendere un altro fuoco: non servono al salvataggio */ const spenti = new Map<number, number>(); m.quando('uscito', ({ chi }) => { spenti.delete(chi.id); });
  /** dal vivo, vicino alla persona giusta, col livello giusto */
  function puo(e: Entita, s: Servizio): string | null { if (!servizioAcceso(s)) return 'niente_qui'; if (!vicinoA(m, e, [V[s].persona])) return 'lontano'; return e.g!.stato.livello < V[s].dalLivello ? 'livello' : null; }

  function carro(e: Entita, luogo: string | undefined): Esito {
    const p = puo(e, 'carro'), f = FERMATE.find((x) => x.id === luogo); if (p) return no(p); if (!f) return no('sconosciuta'); const st = e.g!.stato, costo = prezzoServizio('carro', st.livello);
    if (st.livello < f.livello) return no('livello'); if (m.s.combattimento.inCombattimento(e) || m.s.combattimento.inDuello(e)) return no('in_combattimento'); if (e.sella) return no('sella.scendi'); if (st.aurei < costo) return no('aurei');
    /* si paga quando si parte davvero: chi scende prima non perde niente */
    const ok = m.s.canti.inizia(e, { id: 'carro', op: 'carro', sec: V.carro.attesa, vale: () => st.aurei >= costo, fine() { if (!m.s.giocatore.aurei(e, -costo)) return; e.x = f.x; e.z = f.z; m.spostato(e); m.manda({ t: 'correggi', n: e.g!.n, x: e.x, z: e.z }, { solo: e.id }); } });
    return ok ? { ok: true, dati: { attesa: V.carro.attesa, aurei: -costo } } : no('gia_attivo');
  }
  function stelle(e: Entita): Esito {
    const p = puo(e, 'stelle'); if (p) return no(p); const st = e.g!.stato, ora = m.adesso(), costo = prezzoServizio('stelle', st.livello), manca = (st.stelle?.poi ?? 0) - ora; if (manca > 0) return { ok: false, motivo: 'stelle.presto', dati: { n: Math.ceil(manca / 60) } };
    if (st.aurei < costo || !m.s.giocatore.aurei(e, -costo)) return no('aurei'); const segno = m.caso.prova(V.stelle.bene) ? 1 : -1; st.stelle = { segno, fino: ora + V.stelle.dura, poi: ora + V.stelle.ogni }; m.sporca(e, 'stelle'); return { ok: true, dati: { segno, aurei: -costo } };
  }
  /** il magazzino è del conto: la pagina comprata vale per tutti i suoi personaggi */
  function pagina(e: Entita): Esito {
    const p = puo(e, 'pagine'); if (p) return no(p); const st = e.g!.stato, mag = (st.magazzino ??= Array.from({ length: CASELLE_MAGAZZINO }, () => null)), costo = prezzoPagina(mag.length); if (costo === null) return no('massimo');
    if (st.aurei < costo || !m.s.giocatore.aurei(e, -costo)) return no('aurei'); for (let i = 0; i < PER_PAGINA; i++) mag.push(null); m.sporca(e, 'magazzino'); return { ok: true, dati: { aurei: -costo } };
  }
  /** non danno niente: li vede chi è vicino, come una lettura (docs/CONTRATTI.md): durata 0, nessuno li tiene tra gli effetti accesi */
  function fuochi(e: Entita, quale: string | undefined): Esito {
    const p = puo(e, 'fuochi'), f = FUOCHI.find((x) => x.id === quale); if (p) return no(p); if (!f) return no('sconosciuta'); const st = e.g!.stato; if ((spenti.get(e.id) ?? 0) > m.ora) return no('attendi'); if (st.aurei < f.prezzo || !m.s.giocatore.aurei(e, -f.prezzo)) return no('aurei');
    spenti.set(e.id, m.ora + (f.id === 'festa' ? V.fuochi.attesaFesta : V.fuochi.attesa)); m.manda({ t: 'effetto', su: e.id, id: 'fuochi_' + f.id, durata: 0, attivo: false }, { vicino: e }); return { ok: true, dati: { aurei: -f.prezzo } };
  }
  /** l'Araldo grida il titolo in piazza: da adesso si può portare, e si porta subito. Solo la scritta sopra il nome: nessun numero cambia */
  function titolo(e: Entita, quale: string | undefined): Esito {
    const p = puo(e, 'titoli'), v = TITOLI_IN_VENDITA.find((x) => x.id === quale); if (p) return no(p); if (!v) return no('sconosciuta'); const st = e.g!.stato; if (st.titoli?.includes(v.id)) return no('stessa');
    for (const x of v.cose) if (conta(st.borsa, x.id) < x.quanti) return { ok: false, motivo: 'materiali', dati: { id: x.id } }; if (st.aurei < v.aurei || !m.s.giocatore.aurei(e, -v.aurei)) return no('aurei');
    for (const x of v.cose) leva(st.borsa, x.id, x.quanti); (st.titoli ??= []).push(v.id); st.titolo = e.titolo = v.id; m.sporca(e, 'borsa', 'titoli', 'titolo'); return { ok: true, dati: { id: v.id, aurei: -v.aurei } };
  }
  return {
    comando(e, c: Comando) {
      if (c.t === 'posta') { unaVolta(m, e, c.op, () => (!servizioAcceso('posta') ? no('niente_qui') : c.azione === 'leggi' ? { ok: true, dati: { sola: true } } : no('posta.da_soli'))); return true; }   // le lettere vanno da un giocatore all'altro: le fa il server (apps/server/src/posta.ts), da soli non c'è a chi scrivere
      if (c.t !== 'villaggio') return false; unaVolta(m, e, c.op, () => (c.fai === 'carro' ? carro(e, c.luogo) : c.fai === 'stelle' ? stelle(e) : c.fai === 'pagina' ? pagina(e) : c.fai === 'fuochi' ? fuochi(e, c.luogo) : c.fai === 'titolo' ? titolo(e, c.luogo) : no('non_valida'))); return true;
    },
  };
}
