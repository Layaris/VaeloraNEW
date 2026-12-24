// LE MISSIONI (docs/10): un motore solo per tutti i tipi. Una missione è fatta di passi da contare e di un premio; oggi l'elenco contiene
// le Cacce del Capitano (dati/missioni-caccia.json), storia, bacheca e settimanali si aggiungono qui quando saranno scritte nei dati.
import type { Oggetto, StatoMissione } from '@vaelora/protocol';
import { curvaDi, DATI, pezzoPer, premioCaccia, type PremioPezzo } from '@vaelora/shared';
import type { Entita, Mondo, SistemaMissioni } from '../nucleo.ts';
import { type Esito, no, privato, unaVolta } from '../oggetti/privato.ts';

export interface Passo { /** 'uccidi' (cosa = id del mostro), 'pietra' (id della Pietra), 'potenzia' (posto del pezzo)... */ fai: string; cosa: string; quanti: number; /** solo 'potenzia': fino a questo grado il Fabbro riesce sempre */ sicuroFino?: number }
export interface Missione {
  id: string; tipo: StatoMissione['tipo']; livello: number; passi: Passo[];
  premio: { /** quota di esperienza del livello della missione */ esperienza: number; aurei: number; /** più di uno: se ne sceglie uno alla consegna */ pezzi: PremioPezzo[] };
  /** da consegnare prima di questa */ dopo?: string;
}

const CACCIA = 'caccia_', idCaccia = (livello: number) => CACCIA + livello;
export const MISSIONI = new Map<string, Missione>(DATI.cacce.cacce.map((c) => [idCaccia(c.livello), {
  id: idCaccia(c.livello), tipo: 'caccia', livello: c.livello, passi: c.bersagli.map((b) => ({ fai: 'uccidi', cosa: b.mostro, quanti: b.quanti })),
  premio: { esperienza: Number(/^(\d+)% del livello$/.exec(c.esperienza)![1]) / 100, aurei: c.aurei, pezzi: premioCaccia(c.livello) },
}]));

export function creaMissioni(m: Mondo): SistemaMissioni {
  const mie = (e: Entita) => (e.g!.stato.missioni ??= []);
  /** la caccia si riconosce dal numero, le altre dall'elenco di quelle consegnate */
  const fatta = (e: Entita, q: Missione) => (q.tipo === 'caccia' ? (e.g!.stato.cacciaFatta ?? 0) >= q.livello : !!privato(e).missioni?.includes(q.id));

  function prendi(e: Entita, q: Missione): Esito {
    const st = e.g!.stato, l = mie(e);
    if (l.some((x) => x.id === q.id)) return no('missione.gia_presa'); if (fatta(e, q)) return no('missione.gia_fatta'); if (st.livello < q.livello) return no('livello');
    // una caccia per livello, in ordine (dati/missioni-caccia.json)
    if (q.tipo === 'caccia' ? q.livello !== (st.cacciaFatta ?? 0) + 1 : q.dopo !== undefined && !(MISSIONI.has(q.dopo) && fatta(e, MISSIONI.get(q.dopo)!))) return no('missione.ordine');
    l.push({ id: q.id, tipo: q.tipo, livello: q.livello, passi: q.passi.map((p) => ({ cosa: p.cosa, fatti: 0, quanti: p.quanti })), pronta: q.passi.length === 0, ...(q.premio.pezzi.length > 1 && { scelte: q.premio.pezzi.map((p) => p.posto) }) });
    m.sporca(e, 'missioni'); return { ok: true };
  }
  function lascia(e: Entita, q: Missione): Esito {
    const l = mie(e), i = l.findIndex((x) => x.id === q.id); if (i < 0) return no('missione.non_presa');
    l.splice(i, 1); m.sporca(e, 'missioni'); return { ok: true };
  }
  /** tutto o niente: se il pezzo non entra in borsa la missione resta pronta */
  function consegna(e: Entita, q: Missione, scelta: string | undefined): Esito {
    const st = e.g!.stato, l = mie(e), i = l.findIndex((x) => x.id === q.id); if (i < 0) return no('missione.non_presa'); if (!l[i]!.pronta) return no('missione.non_finita');
    const { pezzi, aurei } = q.premio, p = pezzi.length > 1 ? pezzi.find((x) => x.posto === scelta) : pezzi[0]; if (pezzi.length && !p) return no('missione.scelta');
    let o: Oggetto | undefined, dato: object | undefined;
    if (p) { o = m.s.oggetti.crea(pezzoPer(st.classe, st.indossato.arma?.id, p), { piu: p.piu }); dato = { id: o.id, quanti: o.quanti, piu: o.piu, rarita: o.rarita }; if (!m.s.oggetti.dai(e, o)) return no('borsa_piena'); }
    l.splice(i, 1); m.sporca(e, 'missioni');
    if (q.tipo === 'caccia') { st.cacciaFatta = q.livello; m.sporca(e, 'cacciaFatta'); } else (privato(e).missioni ??= []).push(q.id);
    const esperienza = Math.round(curvaDi(q.livello).expPerSalire * q.premio.esperienza);
    if (aurei) m.s.giocatore.aurei(e, aurei); if (esperienza) m.s.giocatore.esperienza(e, esperienza);
    return { ok: true, dati: { esperienza, aurei, ...(dato && { oggetto: dato }) } };
  }
  function fatto(e: Entita, fai: string, cosa: string, quanti = 1) {
    let cambiata = false;
    for (const s of e.g!.stato.missioni ?? []) MISSIONI.get(s.id)?.passi.forEach((p, k) => {
      const v = s.passi[k]; if (!v || p.fai !== fai || p.cosa !== cosa || v.fatti >= v.quanti) return;
      v.fatti = Math.min(v.quanti, v.fatti + quanti); s.pronta = s.passi.every((x) => x.fatti >= x.quanti); cambiata = true;
    });
    if (cambiata) m.sporca(e, 'missioni');
  }

  m.quando('abbattuto', ({ chi, cosa }) => { if (cosa.m) fatto(chi, 'uccidi', cosa.m.dato); else if (cosa.p) fatto(chi, 'pietra', cosa.p.dato); });
  // un salvataggio può contenere una missione che i dati non hanno più: si toglie, non blocca niente
  m.quando('entrato', ({ chi }) => { const st = chi.g?.stato; if (st?.missioni?.some((x) => !MISSIONI.has(x.id))) { st.missioni = st.missioni.filter((x) => MISSIONI.has(x.id)); m.sporca(chi, 'missioni'); } });

  return {
    fatto,
    fabbroSicuro: (e, grado) => (e.g!.stato.missioni ?? []).some((s) => MISSIONI.get(s.id)?.passi.some((p, k) => p.fai === 'potenzia' && (p.sicuroFino ?? 0) >= grado && s.passi[k]!.fatti < s.passi[k]!.quanti)),
    comando(e, c) {
      if (c.t !== 'missione') return false;
      unaVolta(m, e, c.op, () => { const q = MISSIONI.get(c.id); if (!q) return no('missione.sconosciuta'); return c.azione === 'prendi' ? prendi(e, q) : c.azione === 'lascia' ? lascia(e, q) : c.azione === 'consegna' ? consegna(e, q, c.scelta) : no('non_valida'); });
      return true;
    },
  };
}
