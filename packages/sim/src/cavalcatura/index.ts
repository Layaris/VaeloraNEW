// CAVALCATURA (docs/14.1): in prestito dal 10 per un giorno, propria dal 25 dopo la prova dello Stalliere. Si sale e si scende con un fischio.
// Non ci sono ancora, perché i documenti non dicono abbastanza (docs/35): fame, crescita con la prova del giorno, colpi pesanti che disarcionano.
import type { StatoCavalcatura } from '@vaelora/protocol';
import { DATI, MOSTRI, provaCavallo } from '@vaelora/shared';
import type { Comando, Entita, Mondo, Sistema } from '../nucleo.ts';
import { nomeValido } from '../codifica/comandi.ts';
import { type Esito, no, unaVolta, vicinoA } from '../oggetti/privato.ts';

const C = DATI.cavalcature.cavalcatura, GIORNO = 86400, STALLIERE = ['stalliere'];
/** ogni quanti passi si guardano prestiti e prove scaduti */ const CONTROLLO = 20;
interface Stadio { nome: string; personaggio: number; costo: number; velocita: number; provaUccidi?: { mostro: string; quanti: number; minuti: number } }
const STADI: readonly Stadio[] = C.stadi;

export function creaCavalcatura(m: Mondo): Sistema {
  /** l'ora in cui finisce di salire o scendere */ const inCorso = new Map<number, number>();
  const di = (e: Entita) => e.g!.stato.cavalcatura, dillo = (e: Entita, chiave: string, valori?: Record<string, string | number>) => m.manda({ t: 'annuncio', chiave, ...(valori && { valori }) }, { solo: e.id });
  /** quella che arriva al fischio: la propria, o quella in prestito che corre come il Puledro. 0 = nessuna */
  const quale = (e: Entita) => { const c = di(e); return c ? c.stadio || ((c.prestito ?? 0) > m.adesso() ? 1 : 0) : 0; };
  function metti(e: Entita, stadio: number) {
    if ((e.sella ?? 0) === stadio) return; if (stadio) e.sella = stadio; else e.sella = undefined;
    const c = di(e); if (c) { if (stadio) c.inSella = true; else delete c.inSella; m.sporca(e, 'cavalcatura'); } if (stadio) m.s.missioni?.fatto(e, 'sella', '*'); m.s.giocatore.ricalcola(e);
  }
  function fischia(e: Entita) {
    const nega = (motivo: string) => m.manda({ t: 'esito', op: 'sella', ok: false, motivo }, { solo: e.id });
    if (e.morto || !m.s.combattimento.puoAgire(e) || inCorso.has(e.id)) return; const sale = !e.sella;
    if (sale && !quale(e)) return nega('sella.nessuna'); if (sale && m.s.combattimento.inDuello(e)) return nega('sella.duello');
    inCorso.set(e.id, m.ora + C.salireSecondi); m.manda({ t: 'mossa', chi: e.id, mossa: sale ? 'sale' : 'scende', dir: e.dir, durata: C.salireSecondi, impatti: [] }, { vicino: e });
    m.dopo(C.salireSecondi, () => { if (!inCorso.delete(e.id) || !m.giocatori.has(e.id) || e.morto || (sale && (!m.s.combattimento.puoAgire(e) || m.s.combattimento.inDuello(e)))) return; metti(e, sale ? quale(e) : 0); });
  }

  function presta(e: Entita): Esito {
    const st = e.g!.stato; if (st.livello < C.livelloProva) return no('livello'); if (st.cavalcatura) return no('sella.gia_prestito');
    st.cavalcatura = { stadio: 0, prestito: m.adesso() + C.prestitoGiorni * GIORNO }; m.sporca(e, 'cavalcatura'); m.s.missioni?.fatto(e, 'prestito', '*'); return { ok: true };
  }
  /** la storia non si ferma perché la mappa non ha ancora lo Stalliere: per la prova di equitazione, e solo per quella, il prestito arriva lo stesso */
  const senzaStalliere = (e: Entita, c: { fai: string }) => c.fai === 'prestito' && !m.mappa.png.some((p) => STALLIERE.includes(p.id)) && !!m.s.missioni?.aperta(e, 'prestito');
  function prova(e: Entita): Esito {
    const st = e.g!.stato, c: StatoCavalcatura = (st.cavalcatura ?? { stadio: 0 }), s = STADI[c.stadio], P = s?.provaUccidi; if (!s) return no('massimo');
    if (c.prova) return no('sella.gia_prova'); if (st.livello < s.personaggio) return no('livello'); if (!P || !MOSTRI.has(P.mostro) || (m.mappa.branchi.length && !provaCavallo(m.mappa, c.stadio + 1))) return no('non_ancora');
    c.prova = { stadio: c.stadio + 1, cosa: P.mostro, fatti: 0, quanti: P.quanti, finoA: m.adesso() + P.minuti * 60 }; st.cavalcatura = c; m.sporca(e, 'cavalcatura'); return { ok: true };
  }
  function compra(e: Entita): Esito {
    const st = e.g!.stato, c = st.cavalcatura, s = STADI[c?.stadio ?? 0]; if (!s) return no('massimo'); if (!c?.prova || c.prova.fatti < c.prova.quanti) return no('sella.senza_prova');
    if (st.aurei < s.costo || !m.s.giocatore.aurei(e, -s.costo)) return no('aurei');
    c.stadio++; delete c.prova; m.sporca(e, 'cavalcatura'); if (e.sella) metti(e, c.stadio); m.s.missioni?.fatto(e, 'stadio', String(c.stadio)); return { ok: true, dati: { stadio: c.stadio, costo: s.costo } };
  }
  function rinomina(e: Entita, nome: string | undefined): Esito { const c = di(e); if (!c?.stadio) return no('sella.nessuna'); if (!nomeValido(nome)) return no('nome'); c.nome = nome!; m.sporca(e, 'cavalcatura'); m.s.missioni?.fatto(e, 'nome', '*'); return { ok: true }; }

  m.quando('morte', ({ chi }) => { if (chi.g) { inCorso.delete(chi.id); metti(chi, 0); } });
  m.quando('uscito', ({ chi }) => { inCorso.delete(chi.id); });
  m.quando('entrato', ({ chi }) => { const c = di(chi); if (c?.inSella) delete c.inSella; });   // si rientra a piedi
  m.quando('abbattuto', ({ chi, cosa }) => { const p = di(chi)?.prova; if (!p || cosa.m?.dato !== p.cosa || p.fatti >= p.quanti || m.adesso() > p.finoA) return; p.fatti++; m.sporca(chi, 'cavalcatura'); if (p.fatti >= p.quanti) dillo(chi, 'sella.prova_superata'); });

  return {
    comando(e, c: Comando) {
      if (c.t === 'sella') { fischia(e); return true; } if (c.t !== 'stalliere') return false;
      unaVolta(m, e, c.op, () => (!vicinoA(m, e, STALLIERE) && !senzaStalliere(e, c) ? no('lontano') : c.fai === 'prestito' ? presta(e) : c.fai === 'prova' ? prova(e) : c.fai === 'compra' ? compra(e) : c.fai === 'nome' ? rinomina(e, c.nome) : no('non_valida'))); return true;
    },
    passo() {
      if (m.passo % CONTROLLO) return;
      for (const e of m.giocatori.values()) {
        const c = di(e); if (!c) continue; const p = c.prova;
        if (p && p.fatti < p.quanti && m.adesso() > p.finoA) { delete c.prova; m.sporca(e, 'cavalcatura'); dillo(e, 'sella.prova_scaduta'); }
        if (c.prestito && m.adesso() >= c.prestito) { c.prestito = 0; m.sporca(e, 'cavalcatura'); if (!c.stadio) { metti(e, 0); dillo(e, 'sella.prestito_finito'); } }
        if (e.sella && m.s.combattimento.inDuello(e)) metti(e, 0);
      }
    },
  };
}
