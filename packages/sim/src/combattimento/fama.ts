// FAMA E MODALITÀ (docs/11.1, 11.6 e 11.10): chi può colpire chi tra i giocatori, che cosa costa colpire i propri, che cosa si guadagna dai mostri e che cosa cade quando ti batte un giocatore.
// I numeri con `approvato: false` in dati/regole.json sono proposte (docs/35, 1): finché Daniele non dice sì quella parte resta spenta.
import { DATI, gradoFama, MOSTRI, voceCatalogo } from '@vaelora/shared';
import { PASSO } from '@vaelora/protocol';
import type { Entita, Mondo, Sistema } from '../nucleo.ts';

const F = DATI.regole.fama, PVP = DATI.regole.pvp;
interface Lavoro { /** la parte di punto già guadagnata */ resto: number; /** giocatori colpiti da poco: id → passo (un numero intero: a ogni colpo se ne scrive uno, e l'ora creava ogni volta un oggetto) */ colpiti: Map<number, number>; /** per vittima: quando l'ho battuta nell'ultima ora */ battuti: Map<string, number[]>; /** chi mi ha attaccato: id → passo. Si scrive solo se la Vendetta è accesa */ offese: Map<number, number>; /** passo dell'ultimo colpo preso da uno del mio regno: quasi sempre mai, e così nella folla dei compagni non si cerca niente */ daiMiei: number }

export function creaFama(m: Mondo): Sistema & { possoColpire(a: Entita, b: Entita): boolean; aggiungi(e: Entita, quanta: number): void } {
  const lavoro = (e: Entita): Lavoro => (e.g!.combattimento.fama ??= { resto: 0, colpiti: new Map(), battuti: new Map(), offese: new Map(), daiMiei: -1e9 });
  /** la modalità libera vale solo dal suo livello e, se la regola lo chiede, solo nelle mappe di nessuno */
  const liberaQui = (e: Entita) => e.livello >= PVP.libera.livelloMinimo && (!PVP.libera.soloNeutrali || m.mappa.neutrale === true);

  function aggiungi(e: Entita, quanta: number) {
    const st = e.g!.stato, prima = st.fama ?? 0, ora = Math.max(-F.limite, Math.min(F.limite, prima + quanta)); if (ora === prima) return;
    st.fama = ora; e.fama = gradoFama(ora); m.sporca(e, 'fama');
  }
  /** chi ha un titolo negativo: lo può colpire chiunque, anche chi è in Pace, e non costa niente */ const cattivo = (e: Entita) => (e.g!.stato.fama ?? 0) <= -F.soglie[0]!;
  /** `a` è stato colpito da `b` pochi secondi fa: può rispondere, qualunque sia la sua modalità */ const siDifende = (a: Entita, b: Entita) => m.ora - (lavoro(b).colpiti.get(a.id) ?? -1e9) * PASSO <= F.siDifende;

  /** Vendetta (docs/11.10): come Regno, più chi mi ha attaccato da poco. Un duello è un accordo, non un attacco */ const V = PVP.vendetta;
  const vendica = (a: Entita, b: Entita) => { if (!V.approvato || !a.g!.stato.vendetta) return false; const q = lavoro(a).offese.get(b.id); return q !== undefined && (m.passo - q) * PASSO <= V.minuti * 60; };

  // il riflesso non lo si decide: chi lo subisce non è stato attaccato, e chi ce l'ha non sta rispondendo. I colpi di un duello finiscono con il duello
  m.quando('danno', ({ da, a, riflesso }) => { if (!da.g || !a.g || da === a || riflesso || m.s.combattimento.inDuello(a)) return; lavoro(da).colpiti.set(a.id, m.passo); if (a.regno === da.regno) lavoro(a).daiMiei = m.passo; if (V.approvato) lavoro(a).offese.set(da.id, m.passo); });
  m.quando('morte', ({ chi, da }) => {
    if (!chi.g || !da?.g || chi === da) return; const l = lavoro(da), v = (l.battuti.get(chi.nome) ?? []).filter((t) => m.ora - t < 3600);
    const difeso = siDifende(da, chi), era = cattivo(chi); if (!v.length) perde(chi, da, era);   // battuto di nuovo dallo stesso entro un'ora: non cade niente
    let costo = 0; if (chi.regno === da.regno && !difeso && !era && !vendica(da, chi)) costo += F.uccidereCompagno; if (v.length >= F.insistere.dopo) costo += F.insistere.fama;
    v.push(m.ora); l.battuti.set(chi.nome, v); lavoro(chi).colpiti.delete(da.id); if (!costo) return;
    aggiungi(da, costo); m.manda({ t: 'annuncio', chiave: 'fama_persa', valori: { quanta: -costo } }, { solo: da.id });
  });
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
    const b = chi.g!.stato.borsa, qui = b.flatMap((o, i) => (o && !voceCatalogo(o.id).pozione ? [i] : [])); if (!qui.length) return;
    const i = qui[Math.min(qui.length - 1, Math.floor(m.caso.tra(0, qui.length)))]!, o = b[i]!; let via = o;
    if (o.quanti > C.pezzi) { o.quanti -= C.pezzi; via = m.s.oggetti.crea(o.id, { quanti: C.pezzi, rarita: o.rarita, livello: o.livello }); } else b[i] = null;
    m.sporca(chi, 'borsa'); m.s.oggetti.lascia(chi.x, chi.z, [{ oggetto: via }], [da.id]);
    const valori = { nome: voceCatalogo(o.id).nome, quanti: via.quanti }; m.manda({ t: 'annuncio', chiave: 'oggetto_perso', valori: { ...valori, chi: da.nome } }, { solo: chi.id }); m.manda({ t: 'annuncio', chiave: 'oggetto_vinto', valori: { ...valori, chi: chi.nome } }, { solo: da.id });
  }

  return {
    possoColpire(a, b) {
      if (Math.min(a.livello, b.livello) < PVP.livelloMinimo || m.s.gruppo?.stesso(a, b)) return false; if (cattivo(b)) return true;
      const modo = a.g!.stato.modo ?? 'regno'; if (modo !== 'pace' && (a.regno !== b.regno || (modo === 'libera' && liberaQui(a)) || (modo === 'regno' && vendica(a, b)))) return true;
      return (a.regno !== b.regno || (m.passo - lavoro(a).daiMiei) * PASSO <= F.siDifende) && siDifende(a, b);   // chi viene colpito può sempre rispondere, in qualunque modalità, ma solo a chi l'ha colpito (docs/11.10)
    },
    aggiungi,
    comando(e, c) {
      if (c.t !== 'modo') return false; const st = e.g!.stato, vendetta = c.modo === 'vendetta', modo = c.modo === 'vendetta' ? 'regno' : c.modo, cambia = (st.modo ?? 'regno') !== modo || !!st.vendetta !== vendetta;
      // non si cambia durante uno scontro (docs/11.10): né contro i giocatori né contro i mostri
      const motivo = vendetta && !V.approvato ? 'spenta' : modo === 'libera' && !liberaQui(e) ? (e.livello < PVP.libera.livelloMinimo ? 'livello' : 'solo_neutrali') : cambia && (m.s.combattimento.inCombattimento(e) || m.s.combattimento.inDuello(e)) ? 'in_combattimento' : undefined;
      if (!motivo && cambia) { st.modo = modo; e.libera = modo === 'libera'; m.sporca(e, 'modo'); if (!!st.vendetta !== vendetta) { st.vendetta = vendetta; m.sporca(e, 'vendetta'); } }
      m.manda({ t: 'esito', op: 'modo', ok: !motivo, ...(motivo && { motivo }) }, { solo: e.id }); return true;
    },
  };
}
