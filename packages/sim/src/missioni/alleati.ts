// I SOLDATI DEL BORGO (docs/10.2, docs/35.5): alla prima Pietra e contro il Lupo Alfa arrivano in due. Hanno il livello di chi gioca, restano fino alla fine dello scontro,
// non prendono bottino né esperienza e nessun mostro li attacca: aiutano, non fanno al posto di chi gioca. Colpiscono solo chi lui ha già colpito o chi lo sta attaccando.
import { NUMERI_MISSIONI } from '@vaelora/shared';
import type { Entita, IdEntita, Mondo } from '../nucleo.ts';
import { dist, puntoLibero } from '../mostri/comune.ts';
import { mente } from '../mostri/index.ts';

/** quanto valgono rispetto a chi aiutano; secondi tra un colpo e l'altro; metri dal corpo; m/s; metri oltre i quali tornano a casa; secondi dopo la fine */
const S = { ...NUMERI_MISSIONI.soldati, portata: 1.7, via: 2.5 };
interface Soldato { e: Entita; per: IdEntita; su: Entita; colpoA: number; fineA: number }

export function creaAlleati(m: Mondo) {
  const soldati = new Set<Soldato>();
  /** chi non ha ancora i suoi li chiama adesso, attorno a sé */
  function chiama(g: Entita, su: Entita, quanti: number) {
    for (const s of soldati) if (s.per === g.id) { if (s.su.morto || !m.entita.has(s.su.id)) s.su = su; return; }
    for (let k = 0; k < quanti; k++) {
      const q = puntoLibero(m, g.x, g.z, 4, 2);
      soldati.add({ per: g.id, su, colpoA: m.ora + 0.8 + k * 0.5, fineA: 0, e: m.aggiungi({ tipo: 'png', modello: 'soldato_borgo', nome: 'png.soldato_borgo', livello: g.livello, x: q.x, z: q.z, dir: g.dir, attacco: g.attacco * S.attacco, velocita: S.velocita, alleato: g.id }) });
    }
    m.manda({ t: 'annuncio', chiave: 'missione.soldati' }, { solo: g.id });
  }
  /** chi attacca il suo protetto viene prima, poi quello per cui sono venuti */
  function bersaglio(s: Soldato, g: Entita): Entita | undefined {
    let meglio: Entita | undefined, d0 = S.vede; for (const x of m.vicine(g.x, g.z, S.vede, 'mostro')) if (x.m!.danni.has(g.id) && mente(x).bersaglio === g.id && dist(x, s.e) < d0) { d0 = dist(x, s.e); meglio = x; }
    return meglio ?? (!s.su.morto && m.entita.get(s.su.id) === s.su && dist(s.su, g) < S.lontano ? s.su : undefined);
  }
  return {
    chiama,
    passo(dt: number) {
      for (const s of soldati) {
        const { e } = s, g = m.giocatori.get(s.per), b = g && !g.morto && dist(g, e) < S.lontano ? bersaglio(s, g) : undefined;
        if (!b) { s.fineA ||= m.ora + S.via; e.azione = 'fermo'; if (m.ora >= s.fineA || !g) { soldati.delete(s); m.togli(e.id, 'uscito'); } continue; }
        s.fineA = 0; const d = dist(b, e), arriva = S.portata + b.raggio; e.dir = Math.atan2(b.x - e.x, b.z - e.z);
        if (d > arriva) { const p = Math.min(S.velocita * dt, d - arriva); m.s.combattimento.sposta(e, Math.sin(e.dir) * p, Math.cos(e.dir) * p); e.azione = 'corre'; continue; }
        if (m.ora < s.colpoA) { if (e.azione !== 'attacca' || m.ora > s.colpoA - S.ogni + 0.6) e.azione = 'fermo'; continue; }
        s.colpoA = m.ora + S.ogni; e.azione = 'attacca'; m.s.combattimento.infliggi(e, b, { coeff: 1, tipo: 'normale' });
      }
    },
  };
}
