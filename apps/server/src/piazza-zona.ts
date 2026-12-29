// Ordini d'acquisto e aste visti da una zona: toglie e rimette nella borsa di chi gioca qui, e porta le notizie. L'archivio è piazza.ts, dentro il Mercato. Non sa niente di Cloudflare.
//
// Ogni cambio va in tre tempi, come le compere da lontano:
//   1. quello che serve esce dalla borsa e la pratica che lo racconta si scrive nella scheda, nella stessa scrittura;
//   2. si chiede all'archivio;
//   3. quello che torna entra in borsa e la pratica si toglie, di nuovo in una scrittura sola.
// Se ci si ferma tra 1 e 3 la pratica è ancora nella scheda: chi la ritrova (qui, in un altro canale, domani) richiede con lo stesso numero, e l'archivio risponde quello che aveva già risposto.
import type { Oggetto } from '@vaelora/protocol';
import { asteAccese, DATI, ordinabile, ordiniAccesi, PREZZO_MASSIMO, ritiroAperto } from '@vaelora/shared';
import type { Entita, IdEntita, Simulazione } from '@vaelora/sim';
import { inCitta } from '@vaelora/sim/src/bancarella/index.ts';
import { copia, metti } from '@vaelora/sim/src/oggetti/borsa.ts';
import { chiave } from './altrove.ts';
import type { ChiPiazza, DettoPiazza, Esito, FaPiazza, GuardaPiazza, PortaMercato, Pratica } from './ambiente.ts';

/** quello che la zona ricorda di chi gioca */
export interface Piazzista { id: IdEntita; conto: string; /** da scrivere subito */ legato: boolean; pratica?: Pratica; /** sta aspettando una risposta */ trattando?: boolean; /** numero dell'ultima pratica */ praticaN?: number }
export interface OpzioniPiazzaZona<P extends Piazzista> { archivio?(): PortaMercato; adesso(): number; sim(): Simulazione | null; persone(): Iterable<P>; qui(p: P): boolean; /** scrive adesso le schede legate */ scrivi(): void; ragione(p: P, che: string): void; esito(p: P, e: Esito, ricorda?: boolean): void }
const { ordini: O, aste: A } = DATI.commercio, LEGGE = new Set(['aste', 'ordini', 'mie', 'valore']), /** più novità di così, entrando, si dicono in una riga sola */ TANTE = 2, errore = (e: unknown) => { console.error('piazza', e); };

export function creaPiazzaZona<P extends Piazzista>(o: OpzioniPiazzaZona<P>) {
  const entita = (p: P): Entita | undefined => (o.qui(p) ? o.sim()?.mondo.giocatori.get(p.id) : undefined), chi = (p: P, e: Entita): ChiPiazza => ({ nome: e.nome, regno: e.regno!, conto: p.conto, qui: o.sim()!.mondo.mappa.id });
  const annuncia = (e: Entita, che: string, valori: Record<string, string | number>) => o.sim()?.mondo.manda({ t: 'annuncio', chiave: 'aste.detto.' + che, valori }, { solo: e.id });
  const dillo = (e: Entita, x: Pick<DettoPiazza, 'che' | 'id' | 'piu' | 'quanti' | 'aurei'>) => annuncia(e, x.che, { id: x.id, piu: x.piu, quanti: x.quanti, n: x.aurei });
  /** in borsa quello che ci sta; ridà il resto */
  function dai(e: Entita, l: Oggetto[]): Oggetto[] { const n = l.length, resto = l.filter((x) => !metti(e.g!.stato.borsa, copia(x))); if (resto.length !== n) o.sim()!.mondo.sporca(e, 'borsa'); return resto; }

  async function concludi(p: P, x: Pratica, annulla: boolean) {
    let e = entita(p); if (!e || p.trattando || !o.archivio) return; p.trattando = true;
    try {
      if (x.arrivo) { const resto = dai(e, x.arrivo); if (resto.length === x.arrivo.length) return; if (resto.length) x.arrivo = resto; else p.pratica = undefined; p.legato = true; o.ragione(p, 'piazza, arrivata'); o.scrivi(); if (!resto.length) o.sim()!.mondo.manda({ t: 'annuncio', chiave: 'mercato.arrivata' }, { solo: p.id }); return; }
      const r = await o.archivio().pratica(chi(p, e), x, annulla); e = entita(p); if (!e || p.pratica !== x) return;
      const aurei = r.ok ? r.aurei ?? 0 : x.aurei ?? 0, resto = dai(e, r.ok ? r.oggetti ?? [] : x.oggetto ? [x.oggetto] : []); if (aurei) o.sim()!.mondo.s.giocatore.aurei(e, aurei);
      p.pratica = resto.length ? { id: x.id, n: x.n, op: x.op, fa: x.fa, arrivo: resto } : undefined; p.legato = true; o.ragione(p, `piazza ${x.fa.azione}${r.ok ? '' : ', indietro'}`); o.scrivi();
      const dati = { ...(r.dati as object | undefined), ...(resto.length && { attende: true }) }; o.esito(p, { t: 'esito', op: x.op, ok: r.ok, ...(!r.ok && { motivo: r.motivo }), dati });
    } catch (y) { errore(y); } finally { p.trattando = false; }
  }
  /** esce dalla borsa e si scrive, tutto insieme; poi si chiede */
  async function parti(p: P, e: Entita, op: string, fa: FaPiazza, fuori: { aurei?: number; oggetto?: Oggetto } = {}) {
    p.praticaN = Math.max((p.praticaN ?? 0) + 1, Math.floor(o.adesso())); if (fuori.aurei) o.sim()!.mondo.s.giocatore.aurei(e, -fuori.aurei);
    const x: Pratica = { id: crypto.randomUUID(), n: p.praticaN, op, fa, ...fuori }; p.pratica = x; p.legato = true; o.ragione(p, 'piazza ' + fa.azione); o.scrivi(); await concludi(p, x, false);
  }
  async function esegui(p: P, c: GuardaPiazza) {
    const no = (motivo: string, dati?: unknown) => o.esito(p, { t: 'esito', op: c.op, ok: false, motivo, ...(dati !== undefined && { dati }) }), e = entita(p)!, st = e.g!.stato, intero = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= PREZZO_MASSIMO;
    if (e.morto) return no('morto'); if (p.pratica || p.trattando) return no('aste.aspetta');
    const aste = c.azione === 'metti' || c.azione === 'offri', ordini = c.azione === 'ordina' || c.azione === 'vendi'; if ((aste && !asteAccese()) || (ordini && !ordiniAccesi())) return no('non_valida'); if ((aste && e.livello < A.dalLivello) || (ordini && e.livello < O.dalLivello)) return no('livello');
    const stacca = (): Oggetto | null => { const x = o.sim()!.mondo.s.bancarelle!.stacca(e, c.casella ?? -1, c.quanti); if ('motivo' in x) { no(x.motivo); return null; } return x; };
    switch (c.azione) {
      case 'metti': { if (!intero(c.prezzo)) return no('bancarella.prezzo_no'); if (c.subito !== undefined && (!intero(c.subito) || c.subito <= c.prezzo)) return no('aste.subito_basso'); const x = stacca(); return x ? parti(p, e, c.op, { azione: 'metti', partenza: c.prezzo, ...(c.subito && { subito: c.subito }) }, { oggetto: x }) : undefined; }
      case 'offri': if (!c.n || !intero(c.prezzo)) return no('non_valida'); if (st.aurei < c.prezzo) return no('aurei'); return parti(p, e, c.op, { azione: 'offri', n: c.n }, { aurei: c.prezzo });
      case 'ordina': { const { cosa, quanti, prezzo } = c; if (!cosa || !ordinabile(cosa) || !intero(quanti) || !intero(prezzo) || quanti * prezzo > PREZZO_MASSIMO) return no('non_valida'); if (st.aurei < quanti * prezzo) return no('aurei'); return parti(p, e, c.op, { azione: 'ordina', cosa, quanti, prezzo, ...(c.livelloMin && { da: c.livelloMin }) }, { aurei: quanti * prezzo }); }
      case 'vendi': { if (!c.n || !intero(c.prezzo)) return no('non_valida'); const x = stacca(); return x ? parti(p, e, c.op, { azione: 'vendi', n: c.n, prezzo: c.prezzo }, { oggetto: x }) : undefined; }
      case 'lascia': case 'annulla': return c.n ? parti(p, e, c.op, { azione: c.azione, n: c.n }) : no('non_valida');
      case 'ritira': {
        p.trattando = true; let v: Awaited<ReturnType<PortaMercato['cassa']>>; try { v = await o.archivio!().cassa(e.nome); } catch (y) { errore(y); return no('riprova'); } finally { p.trattando = false; }
        const ora = entita(p); if (!ora) return; const borsa = structuredClone(ora.g!.stato.borsa), prendi: { k: string; quanti: number }[] = []; v.cose.forEach((x, i) => { if (metti(borsa, copia(x))) prendi.push({ k: v.chiavi[i]!, quanti: x.quanti }); });   // si chiede solo quello che ci sta: il resto è al sicuro di là
        if (!v.aurei && !v.cose.length) return no('aste.niente_da_ritirare'); if (!v.aurei && !prendi.length) return no('borsa_piena'); return parti(p, ora, c.op, { azione: 'ritira', prendi });
      }
    }
  }
  async function guarda(p: P, c: GuardaPiazza) { const e = entita(p)!; try { const dati = await o.archivio!().piazza(chi(p, e), c); o.esito(p, { t: 'esito', op: c.op, ok: true, dati }, false); } catch (x) { errore(x); o.esito(p, { t: 'esito', op: c.op, ok: false, motivo: 'riprova' }, false); } }

  return {
    /** dopo che le altre zone sanno che è qui: una notizia di adesso lo trova. Spento: nessuna richiesta */
    async entrato(p: P) {
      if (!o.archivio) return; if (p.pratica) await concludi(p, p.pratica, true); if (!ritiroAperto()) return; const e = entita(p); if (!e) return;
      try { const s = await o.archivio().saluta(e.nome), x = entita(p); if (!x) return; if (s.novita.length > TANTE) annuncia(x, 'mentre_via', { quante: s.novita.length }); else for (const n of s.novita) dillo(x, n); if (s.aurei || s.cose) annuncia(x, s.cose ? (s.aurei ? 'aspettano' : 'aspettano_cose') : 'aspettano_aurei', { n: s.aurei, cose: s.cose }); } catch (y) { errore(y); }
    },
    comando(p: P, c: Parameters<Simulazione['comando']>[1]): boolean {
      if (c.t !== 'aste') return false; const e = entita(p), s = o.sim(); if (!e || !s) return true; const no = (motivo: string) => o.esito(p, { t: 'esito', op: c.op, ok: false, motivo }, false);
      if (!o.archivio || !ritiroAperto() || (c.azione === 'aste' && !asteAccese()) || (c.azione === 'ordini' && !ordiniAccesi())) no('non_valida'); else if (!inCitta(s.mondo, e)) no('mercato.non_qui'); else void (LEGGE.has(c.azione) ? guarda(p, c) : esegui(p, c)).catch(errore); return true;
    },
    /** notizie dall'archivio per chi gioca qui */
    arriva(l: DettoPiazza[]): number[] { const qui = new Map<string, Entita>(); for (const p of o.persone()) { const e = entita(p); if (e) qui.set(chiave(e.nome), e); } return l.flatMap((x) => { const e = qui.get(x.a); if (!e) return []; dillo(e, x); return [x.n]; }); },
    /** ogni pochi secondi: quello che era rimasto a metà */ batte() { for (const p of o.persone()) if (p.pratica) void concludi(p, p.pratica, true); },
  };
}
