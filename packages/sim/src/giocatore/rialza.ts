// RIALZARE UN COMPAGNO (docs/02.5): chiunque può farlo in 5 secondi, fuori dal combattimento, 3 volte per scontro.
import type { Entita, Mondo, Sistema } from '../nucleo.ts';
import { lavoro } from '../combattimento/lavoro.ts';

const SECONDI = 5, VOLTE = 3;               // docs/02.5
/** misura tecnica: m dal compagno a terra */ const PORTATA = 3;

export function creaRialza(m: Mondo): Sistema {
  /** chi si sta già rialzando */ const presi = new Set<number>();
  /** lo scontro è finito quando chi era caduto è in piedi e nessuno del suo gruppo combatte più */
  const finito = (e: Entita) => !e.morto && !m.s.gruppo.membri(e).some((g) => m.s.combattimento.inCombattimento(g));
  return {
    comando(e, c) {
      if (c.t !== 'rialza') return false;
      const no = (motivo: string) => { m.manda({ t: 'esito', op: 'rialza', ok: false, motivo }, { solo: e.id }); return true; };
      const lui = m.giocatori.get(c.chi); if (e.morto) return no('morto'); if (!lui || lui === e || !lui.morto) return no('rialza.in_piedi'); if (lui.regno !== e.regno || lui.squadra !== e.squadra) return no('rialza.altro_regno');
      if (Math.hypot(lui.x - e.x, lui.z - e.z) > PORTATA) return no('lontano'); if (m.s.combattimento.inCombattimento(e)) return no('in_combattimento');
      if (lavoro(lui).rialzi >= VOLTE) return no('rialza.troppe'); if (presi.has(lui.id)) return no('rialza.gia'); if (m.s.canti.occupato(e)) return no('gia_attivo');
      presi.add(lui.id);
      const vale = () => lui.morto && m.giocatori.get(lui.id) === lui;
      m.s.canti.inizia(e, { id: 'rialza', op: 'rialza', sec: SECONDI, anche: [lui], vale, fine() { presi.delete(lui.id); lavoro(lui).rialzi++; m.s.giocatore.inPiedi(lui); m.manda({ t: 'esito', op: 'rialza', ok: true, dati: { nome: lui.nome } }, { solo: e.id }); m.manda({ t: 'annuncio', chiave: 'rialza.da', valori: { nome: e.nome } }, { solo: lui.id }); }, rotto() { presi.delete(lui.id); } });
      return true;
    },
    passo() { if (m.passo % 20) return; for (const e of m.giocatori.values()) if (lavoro(e).rialzi && finito(e)) lavoro(e).rialzi = 0; },
  };
}
