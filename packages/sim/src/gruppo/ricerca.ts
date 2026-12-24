// RICERCA DEL GRUPPO (docs/01.7): gli annunci, "trovami un gruppo" e i gruppi aperti in cui si entra con un tocco.
// Un annuncio per capogruppo (o per chi è solo), finché lo toglie, esce o il gruppo è pieno. Mentre si aspetta si continua a giocare.
import { DATI } from '@vaelora/shared';
import type { Comando, Entita, IdEntita, Mondo } from '../nucleo.ts';

const G = DATI.gruppo, R = G.ricerca, ATTIVITA = new Set<string>(R.attivita);
/** misure tecniche: s di validità di una richiesta, passi tra un tentativo e l'altro, annunci mandati al massimo */ const VALE = 60, OGNI = 100, QUANTI = 50;
export type RuoloCercato = 'resiste' | 'cura' | 'colpisce';
type Cerca = Extract<Comando, { t: 'cerca' }>;
/** chiedere a un gruppo senza annuncio */ const SENZA = { da: 1, a: DATI.regole.livelloMassimo, aperto: false };
interface Mio { testo: string; attivita: string; da: number; a: number; ruolo: RuoloCercato | null; aperto: boolean }
interface Gruppi { membri(e: Entita): Entita[]; capo(e: Entita): boolean; /** posti occupati, contando chi può ancora rientrare */ posti(e: Entita): number; /** null = entrato */ unisci(capo: Entita, e: Entita): string | null }

/** dallo stile della Via (docs/03): difesa, cure, tutto il resto colpisce */
export const ruoloDi = (e: Entita): RuoloCercato => { const s = e.g!.stato, stile = DATI.classi.classi.find((c) => c.id === s.classe)!.dottrine.find((d) => d.id === s.via)?.stile ?? ''; return /difesa/.test(stile) ? 'resiste' : /cure/.test(stile) ? 'cura' : 'colpisce'; };

export function creaRicerca(m: Mondo, g: Gruppi) {
  const annunci = new Map<IdEntita, Mio>(), attese = new Map<IdEntita, string>(), chiesti = new Map<IdEntita, Map<IdEntita, number>>();
  const no = (e: Entita, motivo: string) => { m.manda({ t: 'esito', op: 'cerca', ok: false, motivo }, { solo: e.id }); return true; }, bene = (e: Entita, motivo: string) => m.manda({ t: 'esito', op: 'cerca', ok: true, motivo }, { solo: e.id });
  /** l'annuncio vale solo finché chi l'ha scritto comanda e c'è posto */
  const vivo = (id: IdEntita) => { const c = m.giocatori.get(id); if (c && g.capo(c) && g.posti(c) < G.massimoGiocatori) return c; annunci.delete(id); chiesti.delete(id); return null; };
  function mostra(e: Entita) {
    const lista = [...annunci].flatMap(([id, a]) => { const c = vivo(id); return c && c.regno === e.regno && (c === e || (m.s.sociale?.accetta(c, e, 'gruppo') !== false && /* chi ho bloccato io */ m.s.sociale?.accetta(e, c) !== false)) ? [{ capo: id, nome: c.nome, livello: c.livello, ...a, membri: g.posti(c), dist: Math.round(Math.hypot(c.x - e.x, c.z - e.z) / 10) * 10 }] : []; });
    lista.sort((a, b) => a.dist - b.dist); const mio = lista.find((a) => a.capo === e.id), att = attese.get(e.id);
    m.manda({ t: 'ricerca_gruppo', annunci: [...(mio ? [mio] : []), ...lista.filter((a) => a !== mio)].slice(0, QUANTI), ...(att && { attesa: att, insieme: [...attese].filter(([id, x]) => x === att && m.giocatori.get(id)?.regno === e.regno).length }) }, { solo: e.id }); return true;
  }
  function entra(c: Entita, e: Entita): boolean {
    const motivo = g.unisci(c, e); if (motivo) return no(e, motivo); attese.delete(e.id); attese.delete(c.id); annunci.delete(e.id); chiesti.get(c.id)?.delete(e.id); vivo(c.id); return true;
  }
  /** chi aspetta da più tempo sceglie i compagni: prima un ruolo per tipo se c'è, poi gli altri in ordine d'arrivo */
  function componi() {
    for (const att of R.attivita) for (const regno of ['solenne', 'umbrar'] as const) {
      const coda = [...attese].filter(([, a]) => a === att).map(([id]) => m.giocatori.get(id)).filter((e): e is Entita => !!e && e.regno === regno);
      while (coda.length >= R.minimo) {
        const primo = coda.shift()!, presi = [primo], va = (e: Entita) => { const l = [...presi, e].map((x) => x.livello); return !presi.includes(e) && Math.max(...l) - Math.min(...l) <= G.differenzaMassimaLivelli; };
        for (const r of ['resiste', 'cura', 'colpisce'] as const) if (!presi.some((e) => ruoloDi(e) === r)) { const e = coda.find((x) => ruoloDi(x) === r && va(x)); if (e) presi.push(e); }
        for (const e of coda) if (presi.length < G.massimoGiocatori && va(e)) presi.push(e);
        if (presi.length < R.minimo) continue; for (const e of presi.slice(1)) { g.unisci(primo, e); const i = coda.indexOf(e); if (i >= 0) coda.splice(i, 1); }
        for (const e of presi) { attese.delete(e.id); m.manda({ t: 'annuncio', chiave: 'cerca.trovato', valori: { n: presi.length } }, { solo: e.id }); mostra(e); }
      }
    }
  }
  m.quando('uscito', ({ chi }) => { annunci.delete(chi.id); attese.delete(chi.id); chiesti.delete(chi.id); for (const c of chiesti.values()) c.delete(chi.id); });
  return {
    comando(e: Entita, c: Cerca): boolean {
      switch (c.azione) {
        case 'elenco': return mostra(e);
        case 'annuncia': {
          if (!g.capo(e)) return no(e, 'gruppo.non_capo'); if (g.posti(e) >= G.massimoGiocatori) return no(e, 'gruppo.pieno'); const testo = String(c.testo ?? '').trim(), da = c.da ?? 1, a = c.a ?? DATI.regole.livelloMassimo;
          if (!ATTIVITA.has(c.attivita ?? '') || testo.length > R.testo || !(Number.isInteger(da) && Number.isInteger(a) && da >= 1 && a >= da && a <= DATI.regole.livelloMassimo) || (c.ruolo != null && !['resiste', 'cura', 'colpisce'].includes(c.ruolo))) return no(e, 'non_valida');
          annunci.set(e.id, { testo, attivita: c.attivita!, da, a, ruolo: c.ruolo ?? null, aperto: c.aperto === true }); bene(e, 'cerca.messo'); return mostra(e);
        }
        case 'ritira': annunci.delete(e.id); chiesti.delete(e.id); return mostra(e);
        case 'trova': if (g.membri(e).length > 1) return no(e, 'gruppo.gia_in_gruppo'); if (!ATTIVITA.has(c.attivita ?? '')) return no(e, 'non_valida'); attese.delete(e.id); attese.set(e.id, c.attivita!); return mostra(e);
        case 'lascia': attese.delete(e.id); return mostra(e);
        case 'chiedi': {
          const q = c.chi === undefined ? null : vivo(c.chi), a = q && (annunci.get(q.id) ?? (g.membri(q).length > 1 ? SENZA : undefined));   // senza annuncio: chi ha mostrato il suo gruppo in chat
          if (!q || !a || q === e || q.regno !== e.regno) return no(e, 'cerca.finito'); if (g.membri(e).length > 1) return no(e, 'gruppo.gia_in_gruppo');
          if (m.s.sociale?.accetta(q, e, 'gruppo') === false) return no(e, 'sociale.non_accetta'); if (e.livello < a.da || e.livello > a.a) return no(e, 'cerca.livello'); if (a.aperto) return entra(q, e);
          const l = chiesti.get(q.id) ?? new Map<IdEntita, number>(); if ((l.get(e.id) ?? 0) > m.ora) return no(e, 'cerca.gia_chiesto'); l.set(e.id, m.ora + VALE); chiesti.set(q.id, l);
          m.manda({ t: 'gruppo', gruppo: m.s.gruppo.stato(q), chiede: { da: e.id, nome: e.nome, livello: e.livello, classe: e.g!.stato.classe } }, { solo: q.id }); bene(e, 'cerca.chiesto'); return true;
        }
        case 'accogli': case 'respingi': {
          const l = chiesti.get(e.id), q = c.chi === undefined ? undefined : m.giocatori.get(c.chi); if (!q || !((l?.get(q.id) ?? 0) > m.ora)) return no(e, 'gruppo.invito_scaduto'); if (c.azione === 'respingi') { m.manda({ t: 'esito', op: 'cerca', ok: false, motivo: 'gruppo.rifiutato', dati: { nome: e.nome } }, { solo: q.id }); return true; }   // resta segnato: non può richiedere subito
          l!.delete(q.id); if (!g.capo(e)) return no(e, 'gruppo.non_capo'); const motivo = g.membri(q).length > 1 ? 'gruppo.gia_in_gruppo' : g.unisci(e, q); if (motivo) return no(e, motivo); attese.delete(q.id); attese.delete(e.id); annunci.delete(q.id); vivo(e.id); return true;
        }
        default: return no(e, 'non_valida');
      }
    },
    /** chi trova compagni in un altro modo non aspetta più */
    passo() { if (m.passo % OGNI) return; for (const id of [...attese.keys()]) { const e = m.giocatori.get(id); if (!e || g.membri(e).length > 1) attese.delete(id); } if (attese.size >= R.minimo) componi(); },
  };
}
