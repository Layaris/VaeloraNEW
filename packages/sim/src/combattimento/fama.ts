// FAMA E MODALITÀ (docs/11.1, 11.6 e 11.10): chi può colpire chi tra i giocatori, che cosa costa colpire i propri, che cosa si guadagna dai mostri e che cosa cade quando ti batte un giocatore.
// I numeri con `approvato: false` in dati/regole.json sono proposte (docs/35): finché Daniele non dice sì quella parte resta spenta.
import { ANELLO, DATI, gradoFama, MOSTRI, puoCadere, voceCatalogo } from '@vaelora/shared';
import { PASSO } from '@vaelora/protocol';
import type { Entita, IdEntita, Mondo, Sistema } from '../nucleo.ts';
import { privato } from '../oggetti/privato.ts';
import { mostraFama } from '../oggetti/protezioni.ts';
import { stessaCompagnia } from '../sociale/compagnia.ts';

const F = DATI.regole.fama, PVP = DATI.regole.pvp;
interface Lavoro { /** la parte di punto già guadagnata */ resto: number; /** giocatori colpiti da poco: id → passo (un numero intero: a ogni colpo se ne scrive uno, e l'ora creava ogni volta un oggetto) */ colpiti: Map<number, number>; /** chi mi ha attaccato: nome → passo. Il nome e non l'id: chi esce e rientra per scappare resta sulla lista */ offese: Map<string, { passo: number; /** ultima volta che l'ho detto ai due */ detto: number }>; /** passo dell'ultimo colpo preso da uno del mio regno: quasi sempre mai, e così nella folla dei compagni non si cerca niente */ daiMiei: number; /** passo dell'ultimo colpo ingiusto a uno del mio regno */ ingiusto: number; /** chi del mio regno mi ha colpito senza che io lo colpissi, e chi mi ha curato mentre colpivo così: id → passo (docs/11.6, "aiutare") */ colpevoli?: Map<IdEntita, number>; curatori?: Map<IdEntita, number> }

export function creaFama(m: Mondo): Sistema & { possoColpire(a: Entita, b: Entita): boolean; aggiungi(e: Entita, quanta: number): void } {
  const lavoro = (e: Entita): Lavoro => (e.g!.combattimento.fama ??= { resto: 0, colpiti: new Map(), offese: new Map(), daiMiei: -1e9, ingiusto: -1e9 });
  /** un compagno di regno molto più debole non si tocca, neanche in Libera (docs/11.1). Se colpisce lui, può sempre ricevere la risposta */ const divario = (a: Entita, b: Entita) => a.livello - b.livello >= PVP.libera.divario;
  /** la modalità libera vale solo dal suo livello e, se la regola lo chiede, solo nelle mappe di nessuno */
  const liberaQui = (e: Entita) => e.livello >= PVP.libera.livelloMinimo && (!PVP.libera.soloNeutrali || m.mappa.neutrale === true);

  function aggiungi(e: Entita, quanta: number) {
    const st = e.g!.stato, prima = st.fama ?? 0, ora = Math.max(-F.limite, Math.min(F.limite, prima + quanta)); if (ora === prima) return;
    st.fama = ora; mostraFama(e); m.sporca(e, 'fama');
  }
  /** chi ha un titolo negativo: lo può colpire chiunque, anche chi è in Pace, e non costa niente */ const cattivo = (e: Entita) => (e.g!.stato.fama ?? 0) <= -F.soglie[0]!;
  /** `a` è stato colpito da `b` pochi secondi fa: può rispondere, qualunque sia la sua modalità */ const siDifende = (a: Entita, b: Entita) => m.ora - (lavoro(b).colpiti.get(a.id) ?? -1e9) * PASSO <= F.siDifende;

  /** Vendetta (docs/11.10, Daniele 28/12): come Regno, più chi mi ha attaccato, anche una volta sola, finché non muore o passano i minuti. Un duello è un accordo, non un attacco */ const V = PVP.vendetta;
  const resta = (a: Entita, nome: string) => { const q = lavoro(a).offese.get(nome); return q ? V.minuti * 60 - (m.passo - q.passo) * PASSO : 0; };
  /** `a` ha un conto aperto con `b`, qualunque sia la sua modalità */ const offeso = (a: Entita, b: Entita) => V.approvato && resta(a, b.nome) > 0;
  const vendica = (a: Entita, b: Entita) => !!a.g!.stato.vendetta && offeso(a, b);
  const perNome = (nome: string) => { for (const g of m.giocatori.values()) if (g.nome === nome) return g; return undefined; };
  /** i due lo sanno: uno chi può colpire, l'altro da chi guardarsi. `prima`: si legge; poi serve solo a tenere giusto il tempo sullo schermo */
  function dice(a: Entita, nome: string, prima: boolean) {
    const q = lavoro(a).offese.get(nome); if (!q) return; q.detto = m.passo; const secondi = Math.round(resta(a, nome)), valori = { minuti: V.minuti, secondi }, b = perNome(nome), dura = prima ? '' : '_dura';
    m.manda({ t: 'annuncio', chiave: 'vendetta' + dura, valori: { ...valori, chi: nome } }, { solo: a.id }); if (b) m.manda({ t: 'annuncio', chiave: 'vendetta_da' + dura, valori: { ...valori, chi: a.nome } }, { solo: b.id });
  }
  function finita(a: Entita, nome: string, detta: boolean) { m.manda({ t: 'annuncio', chiave: detta ? 'vendetta_fine' : 'vendetta_zitta', valori: { chi: nome } }, { solo: a.id }); const b = perNome(nome); if (b) m.manda({ t: 'annuncio', chiave: 'vendetta_da_fine', valori: { chi: a.nome } }, { solo: b.id }); }
  /** `da` ha attaccato `a`. Chi risponde, o si sta vendicando, non apre un conto nuovo: altrimenti non finirebbe mai */
  function offende(da: Entita, a: Entita) {
    const vecchia = offeso(a, da); if (!vecchia && (siDifende(da, a) || offeso(da, a))) return; const o = lavoro(a).offese, q = o.get(da.nome);
    if (vecchia && q) q.passo = m.passo; else { if (o.size > 40) for (const [n] of o) if (resta(a, n) <= 0) o.delete(n); o.set(da.nome, { passo: m.passo, detto: -1e9 }); }
    if (a.g!.stato.vendetta && (!vecchia || (m.passo - q!.detto) * PASSO > 20)) dice(a, da.nome, !vecchia);
  }

  // il riflesso non lo si decide: chi lo subisce non è stato attaccato, e chi ce l'ha non sta rispondendo. I colpi di un duello finiscono con il duello
  m.quando('danno', ({ da, a, riflesso }) => { if (!da.g || !a.g || da === a || riflesso || a.squadra !== undefined || m.s.combattimento.inDuello(a)) return; const ld = lavoro(da);
    if (a.regno === da.regno) { const la = lavoro(a); if (!siDifende(da, a) && !cattivo(a) && !vendica(da, a)) { (la.colpevoli ??= new Map()).set(da.id, m.passo); ld.ingiusto = m.passo; } la.daiMiei = m.passo; }
    if (V.approvato) offende(da, a); ld.colpiti.set(a.id, m.passo); });
  m.quando('morte', ({ chi, da }) => {
    if (!chi.g || !da?.g || chi === da || chi.squadra !== undefined /* guerra a orario: né Fama né oggetti (docs/11.6) */) return; const ora = m.adesso(), b = (privato(da).battuti ??= {}); for (const k in b) if (!(b[k] = b[k]!.filter((t) => t <= ora && ora - t < 3600)).length) delete b[k];
    const v = (b[chi.nome] ??= []), difeso = siDifende(da, chi), era = cattivo(chi); if (!v.length) perde(chi, da, era);   // battuto di nuovo dallo stesso entro un'ora: non cade niente
    let costo = 0; if (chi.regno === da.regno && !difeso && !era && !vendica(da, chi)) { costo += da.livello - chi.livello >= F.ucciderePiuDebole.livelli ? F.ucciderePiuDebole.fama : F.uccidereCompagno; complici(chi, da); } if (v.length >= F.insistere.dopo) costo += F.insistere.fama;
    v.push(ora); lavoro(chi).colpiti.delete(da.id); lavoro(chi).colpevoli?.clear(); if (!costo) return;
    aggiungi(da, costo); m.manda({ t: 'annuncio', chiave: 'fama_persa', valori: { quanta: -costo } }, { solo: da.id });
  });
  // chi ti ha attaccato è morto, per mano di chiunque: il conto è chiuso. Dopo la Fama, che deve ancora sapere se era una vendetta
  m.quando('morte', ({ chi, da }) => { if (!V.approvato || !chi.g) return; for (const a of m.giocatori.values()) if (a !== chi && a.g?.combattimento.fama && offeso(a, chi)) { (a.g.combattimento.fama as Lavoro).offese.delete(chi.nome); if (a.g.stato.vendetta) finita(a, chi.nome, a === da); } });
  // chi cura uno che sta colpendo ingiustamente un compagno di regno lo sta aiutando: si scrive solo allora, le altre cure non costano niente
  m.quando('cura', ({ da, a }) => { if (da === a || !da.g || !a.g || a.squadra !== undefined || da.regno !== a.regno) return; const l = a.g.combattimento.fama as Lavoro | undefined; if (l && fresco(l.ingiusto)) (l.curatori ??= new Map()).set(da.id, m.passo); });
  /** nello stesso scontro */ const fresco = (passo: number) => (m.passo - passo) * PASSO <= F.aiutareUccisione.entro;
  /** un'uccisione ingiusta: paga anche chi ha colpito la vittima o curato chi l'ha uccisa, una volta sola */
  function complici(chi: Entita, da: Entita) {
    const chiAltri = new Set<IdEntita>(); for (const q of [lavoro(chi).colpevoli, lavoro(da).curatori]) for (const [id, passo] of q ?? []) if (fresco(passo)) chiAltri.add(id);
    lavoro(da).curatori?.clear(); chiAltri.delete(da.id); chiAltri.delete(chi.id);
    for (const id of chiAltri) { const g = m.giocatori.get(id); if (!g) continue; aggiungi(g, F.aiutareUccisione.fama); m.manda({ t: 'annuncio', chiave: 'fama_aiuto', valori: { quanta: -F.aiutareUccisione.fama, chi: chi.nome } }, { solo: g.id }); }
  }
  // ---------------------------------------------------------------- dai mostri: solo da quelli che sono una prova per chi li batte
  const M = F.mostri; if (M.approvato) m.quando('abbattuto', ({ chi, cosa }) => {
    const sotto = chi.livello - cosa.livello; if (sotto > M.livelliSotto) return; const l = lavoro(chi), q = (chi.g!.stato.fama ?? 0) < 0 ? M.negativo : M.normale, tipo = cosa.m && MOSTRI.get(cosa.m.dato)?.tipo;
    l.resto += cosa.p ? M.pietra : tipo === 'elite' ? M.elite : tipo === 'capo' || tipo === 'boss_dungeon' ? M.capo : sotto <= 0 ? q.pari : q.sotto;
    const intero = Math.floor(l.resto + 1e-9); if (intero > 0) { l.resto -= intero; aggiungi(chi, intero); }
  });

  // ---------------------------------------------------------------- battuti da un giocatore: un oggetto della borsa può restare a terra
  const C = PVP.oggettoPerso;
  function perde(chi: Entita, da: Entita, era: boolean) {
    if (!C.approvato || chi.livello < PVP.livelloMinimo || (!era && da.livello > chi.livello + C.livelliSopra)) return;
    const quanto = era ? C.cattivi[-gradoFama(chi.g!.stato.fama!) - 1]! : C.tutti; if (m.caso.tra(0, 1) >= quanto) return;
    // il taschino è al sicuro, tranne per chi è cattivo
    const st = chi.g!.stato, scritto = () => m.annuncia('perduto', { chi, da }), qui = [st.borsa, ...(era && st.taschino ? [st.taschino] : [])].flatMap((b) => b.flatMap((o, i) => (o && puoCadere(o.id) ? [[b, i] as const] : []))); if (!qui.length) return;
    const anello = st.indossato.anello; if (anello?.id === ANELLO) {      // si spezza lui, una volta sola
      delete st.indossato.anello; m.sporca(chi, 'indossato'); scritto(); m.manda({ t: 'annuncio', chiave: 'anello_spezzato', valori: { chi: da.nome } }, { solo: chi.id }); return m.manda({ t: 'annuncio', chiave: 'anello_spezzato_altro', valori: { chi: chi.nome } }, { solo: da.id });
    }
    const [b, i] = qui[Math.min(qui.length - 1, Math.floor(m.caso.tra(0, qui.length)))]!, o = b[i]!; let via = o;
    if (o.quanti > C.pezzi) { o.quanti -= C.pezzi; via = m.s.oggetti.crea(o.id, { quanti: C.pezzi, rarita: o.rarita, livello: o.livello }); } else b[i] = null;
    if (via.bloccato) delete via.bloccato;                                     // il lucchetto non protegge, e chi lo raccoglie non deve ritrovarselo chiuso
    m.sporca(chi, b === st.borsa ? 'borsa' : 'taschino'); scritto(); m.s.oggetti.lascia(chi.x, chi.z, [{ oggetto: via }], [da.id], [da.id, ...(m.s.gruppo.membri?.(da) ?? []).map((g) => g.id).filter((id) => id !== da.id)]);
    const valori = { nome: voceCatalogo(o.id).nome, quanti: via.quanti, id: via.id, piu: via.piu }; m.manda({ t: 'annuncio', chiave: 'oggetto_perso', valori: { ...valori, chi: da.nome } }, { solo: chi.id }); m.manda({ t: 'annuncio', chiave: 'oggetto_vinto', valori: { ...valori, chi: chi.nome } }, { solo: da.id });
  }

  return {
    possoColpire(a, b) {
      if (Math.min(a.livello, b.livello) < PVP.livelloMinimo || m.s.gruppo?.stesso(a, b) || stessaCompagnia(a, b)) return false; if (cattivo(b)) return true;
      const modo = a.g!.stato.modo ?? 'regno'; if (modo !== 'pace' && (a.regno !== b.regno || (modo === 'libera' && liberaQui(a) && !divario(a, b)) || (modo === 'regno' && vendica(a, b)))) return true;
      return (a.regno !== b.regno || (m.passo - lavoro(a).daiMiei) * PASSO <= F.siDifende) && siDifende(a, b);   // chi viene colpito può sempre rispondere, in qualunque modalità, ma solo a chi l'ha colpito (docs/11.10)
    },
    aggiungi,
    comando(e, c) {
      if (c.t !== 'modo') return false; const st = e.g!.stato, vendetta = c.modo === 'vendetta', modo = c.modo === 'vendetta' ? 'regno' : c.modo, cambia = (st.modo ?? 'regno') !== modo || !!st.vendetta !== vendetta;
      // non si cambia durante uno scontro (docs/11.10): né contro i giocatori né contro i mostri
      const motivo = vendetta && !V.approvato ? 'spenta' : modo === 'libera' && !liberaQui(e) ? (e.livello < PVP.libera.livelloMinimo ? 'livello' : 'solo_neutrali') : cambia && (m.s.combattimento.inCombattimento(e) || m.s.combattimento.inDuello(e)) ? 'in_combattimento' : undefined;
      if (!motivo && cambia) { st.modo = modo; e.libera = modo === 'libera'; m.sporca(e, 'modo'); if (!!st.vendetta !== vendetta) { st.vendetta = vendetta; m.sporca(e, 'vendetta'); for (const [nome] of lavoro(e).offese) if (resta(e, nome) > 0) { if (vendetta) dice(e, nome, true); else finita(e, nome, false); } } }
      m.manda({ t: 'esito', op: 'modo', ok: !motivo, ...(motivo && { motivo }) }, { solo: e.id }); return true;
    },
  };
}
