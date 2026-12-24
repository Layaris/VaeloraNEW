// DUELLI ACCETTATI (docs/11.1 e 11.3): proposta con scommessa, tre round (vince chi ne prende due), nessuno muore davvero, alla fine vita piena.
// La posta si toglie a tutti e due quando si accetta e viaggia nel salvataggio: se il server cade a metà ognuno ritrova la sua.
import type { Evento, StatoDuello } from '@vaelora/protocol';
import { DATI } from '@vaelora/shared';
import type { Comando, Entita, IdEntita, Mondo, Sistema } from '../nucleo.ts';
import { DOPO_RIFIUTO, INVITO_VALIDO } from '../gruppo/index.ts';
import { no, privato, VICINO_AL_PNG } from '../oggetti/privato.ts';

const { livelloMinimo, duello: D } = DATI.regole.pvp;
/** raggio del cerchio: nei documenti il numero manca (docs/35). null = nessun cerchio, si disegna e si controlla solo quando c'è */ const RAGGIO = D.raggio as number | null;
/** s prima di ogni round: gli stessi in cui è protetto chi si rialza */ const PRONTI = 3;
/** m: oltre, chi è lontano riceve la notizia da solo */ const LONTANI = 30;
interface Lato { e: Entita; vinti: number }
interface Duello { lati: [Lato, Lato]; scommessa: number; round: number; iniziaA: number; partito: boolean; x: number; z: number }
type C = Extract<Comando, { t: 'duello' }>;

export interface SistemaDuelli extends Sistema {
  /** si stanno battendo proprio adesso */ contro(a: Entita, b: Entita): boolean;
  /** quando la vita arriva a zero per mano dell'avversario: vero = è finito il round, non è morto nessuno */ cade(chi: Entita, da: Entita): boolean;
  inDuello(e: Entita): boolean;
  rientra(e: Entita): void;
}
export function creaDuelli(m: Mondo, sicuro: (e: Entita) => boolean, spegniDi: (su: Entita, da: Entita) => void): SistemaDuelli {
  const di = new Map<IdEntita, Duello>(), inviti = new Map<IdEntita, { da: IdEntita; scommessa: number; scade: number }[]>(), rifiuti = new Map<string, number>();
  const altro = (d: Duello, e: Entita) => (d.lati[0].e === e ? d.lati[1] : d.lati[0]);

  function racconta(d: Duello, fase: StatoDuello['fase'], vince?: Entita) {
    const [a, b] = d.lati, chi = (l: Lato) => ({ id: l.e.id, nome: l.e.nome, vinti: l.vinti });
    const ev: Evento = { t: 'duello', duello: { a: chi(a), b: chi(b), fase, round: d.round, scommessa: d.scommessa, x: d.x, z: d.z, ...(RAGGIO && { raggio: RAGGIO }), iniziaA: d.iniziaA, ...(vince && { vince: vince.id }) } };
    m.manda(ev, { vicino: a.e }); if (Math.hypot(a.e.x - b.e.x, a.e.z - b.e.z) > LONTANI) m.manda(ev, { solo: b.e.id });
  }
  function rimetti(e: Entita) { if (e.morto) return; e.vita = e.vitaMax; e.g!.stato.vita = Math.ceil(e.vita); m.sporca(e, 'vita'); }
  function prepara(d: Duello) { d.round++; d.partito = false; d.iniziaA = m.ora + PRONTI; for (const l of d.lati) { spegniDi(l.e, altro(d, l.e).e); rimetti(l.e); } racconta(d, 'pronti'); }
  function finisci(d: Duello, vince: Lato) {
    const perde = altro(d, vince.e); for (const l of d.lati) { di.delete(l.e.id); spegniDi(l.e, altro(d, l.e).e); rimetti(l.e); delete privato(l.e).posta; }
    if (d.scommessa) m.s.giocatore.aurei(vince.e, d.scommessa * 2); racconta(d, 'finito', vince.e);
    m.annuncia('duello', { vince: vince.e, perde: perde.e, scommessa: d.scommessa });
    for (const [l, vinto] of [[vince, true], [perde, false]] as const) m.manda({ t: 'esito', op: 'duello_fatto', ok: true, dati: { vinto, aurei: vinto ? d.scommessa : -d.scommessa } }, { solo: l.e.id });
  }
  /** chi esce, cade per mano d'altri, si arrende o lascia il campo ha perso */
  function abbandona(e: Entita) { const d = di.get(e.id); if (d) finisci(d, altro(d, e)); }

  function impedimento(a: Entita, b: Entita): string | null {
    if (a.livello < livelloMinimo) return 'livello'; if (b.livello < livelloMinimo) return 'duello.livello_altro'; if (di.has(a.id)) return 'duello.gia'; if (di.has(b.id)) return 'duello.occupato'; if (b.morto) return 'duello.caduto';
    if (Math.hypot(a.x - b.x, a.z - b.z) > VICINO_AL_PNG) return 'lontano'; if (sicuro(a) || sicuro(b)) return 'duello.zona_sicura';
    return m.s.combattimento.inCombattimento(a) || m.s.combattimento.inCombattimento(b) ? 'in_combattimento' : null;
  }
  function comando(e: Entita, c: C): { ok: boolean; motivo?: string } {
    if (c.azione === 'proponi') {
      const b = c.chi === undefined ? undefined : m.giocatori.get(c.chi), s = c.scommessa ?? 0; if (!b || b === e) return no('duello.nessuno'); if (m.s.sociale?.accetta(b, e, 'duello') === false) return no('sociale.non_accetta'); const x = impedimento(e, b); if (x) return no(x);
      if (!Number.isInteger(s) || s < 0 || s > D.scommessaMassima) return no('duello.scommessa'); if (e.g!.stato.aurei < s) return no('aurei');
      if (inviti.get(b.id)?.some((i) => i.da === e.id && i.scade > m.ora)) return no('duello.gia_proposto'); if ((rifiuti.get(e.id + '>' + b.id) ?? 0) > m.ora) return no('duello.rifiutato_da_poco');
      inviti.set(b.id, [...(inviti.get(b.id) ?? []).filter((i) => i.scade > m.ora), { da: e.id, scommessa: s, scade: m.ora + INVITO_VALIDO }]);
      m.manda({ t: 'duello', duello: null, invito: { da: e.id, nome: e.nome, livello: e.livello, scommessa: s } }, { solo: b.id }); return { ok: true, motivo: 'duello.proposto' };
    }
    const l = inviti.get(e.id) ?? [];
    if (c.azione === 'rifiuta') {
      const via = c.chi === undefined ? l : l.filter((i) => i.da === c.chi); inviti.set(e.id, l.filter((i) => !via.includes(i)));
      for (const i of via) { rifiuti.set(i.da + '>' + e.id, m.ora + DOPO_RIFIUTO); m.manda({ t: 'esito', op: 'duello', ok: false, motivo: 'duello.rifiutato' }, { solo: i.da }); } return { ok: true };
    }
    if (c.azione === 'accetta') {
      const i = c.chi === undefined ? l.at(-1) : l.find((x) => x.da === c.chi), a = i && m.giocatori.get(i.da); if (!i || !a || i.scade <= m.ora) return no('duello.scaduto'); const x = impedimento(e, a); if (x) return no(x);
      if (e.g!.stato.aurei < i.scommessa) return no('aurei'); inviti.set(e.id, l.filter((k) => k !== i)); if (a.g!.stato.aurei < i.scommessa) return no('duello.non_puo_pagare');
      for (const g of [a, e]) if (i.scommessa) { m.s.giocatore.aurei(g, -i.scommessa); privato(g).posta = i.scommessa; }
      const d: Duello = { lati: [{ e: a, vinti: 0 }, { e, vinti: 0 }], scommessa: i.scommessa, round: 0, iniziaA: 0, partito: false, x: (a.x + e.x) / 2, z: (a.z + e.z) / 2 }; di.set(a.id, d); di.set(e.id, d); prepara(d); return { ok: true };
    }
    if (c.azione !== 'resa') return no('non_valida'); if (!di.has(e.id)) return no('duello.nessuno'); abbandona(e); return { ok: true };
  }

  m.quando('esce', ({ chi }) => { inviti.delete(chi.id); abbandona(chi); });
  m.quando('morte', ({ chi }) => abbandona(chi));
  // il server è caduto durante un duello: la posta torna a chi l'aveva messa
  m.quando('entrato', ({ chi }) => { const p = privato(chi); if (p.posta) { m.s.giocatore.aurei(chi, p.posta); delete p.posta; } });

  return {
    contro: (a, b) => { const d = di.get(a.id); return !!d && d.partito && altro(d, a).e === b; },
    inDuello: (e) => di.has(e.id),
    cade(chi, da) {
      const d = di.get(chi.id); if (!d?.partito || altro(d, chi).e !== da) return false; const v = altro(d, chi); v.vinti++; chi.vita = 1;
      if (v.vinti > D.round / 2) finisci(d, v); else prepara(d); return true;
    },
    rientra(e) { const d = di.get(e.id); if (d) racconta(d, d.partito ? 'round' : 'pronti'); },
    comando(e, c) { if (c.t !== 'duello') return false; m.manda({ t: 'esito', op: 'duello', ...(e.morto ? no('morto') : comando(e, c)) }, { solo: e.id }); return true; },
    passo() {
      for (const d of new Set(di.values())) {
        if (!d.partito && m.ora >= d.iniziaA) { d.partito = true; racconta(d, 'round'); }
        const fuori = d.lati.find((l) => sicuro(l.e) || (RAGGIO !== null && Math.hypot(l.e.x - d.x, l.e.z - d.z) > RAGGIO)); if (fuori) abbandona(fuori.e);
      }
    },
  };
}
