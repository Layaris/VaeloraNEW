// LE MISSIONI (docs/10): un motore solo per tutti i tipi. Una missione è fatta di passi da contare e di un premio; oggi l'elenco contiene
// le Cacce del Capitano (dati/missioni-caccia.json), la storia (dati/missioni-storia.json, letta da shared/storia.ts) e la bacheca, che è spenta; le settimanali si aggiungono qui.
import type { Oggetto, StatoMissione } from '@vaelora/protocol';
import { curvaDi, DATI, oraItaliana, pezzoPer, premioCaccia, type PremioPezzo, STORIA, storiaAccesa } from '@vaelora/shared';
import type { Entita, Mondo, SistemaMissioni } from '../nucleo.ts';
import { type Esito, no, privato, unaVolta, vicinoA } from '../oggetti/privato.ts';

export interface Passo { /** 'uccidi' (cosa = id del mostro), 'pietra' (id della Pietra), 'potenzia' (posto del pezzo)... quelli della storia in shared/storia.ts; cosa '*' = qualunque */ fai: string; cosa: string; quanti: number; /** solo 'potenzia': fino a questo grado il Fabbro riesce sempre */ sicuroFino?: number }
export interface Missione {
  id: string; tipo: StatoMissione['tipo']; livello: number; passi: Passo[];
  premio: { /** quota di esperienza del livello della missione */ esperienza: number; aurei: number; /** più di uno: se ne sceglie uno alla consegna */ pezzi: PremioPezzo[]; puntiAbilita?: number };
  /** solo storia: a che punto sta, chi la dà e a chi si torna */ numero?: number; da?: string; a?: string;
  /** da consegnare prima di questa */ dopo?: string; /** ultimo livello adatto */ fino?: number;
}
export interface Incarico { id: string; fai: string; cosa: string; quanti: number; da: number; a: number }
const BA = DATI.regole.bacheca, OGNI = 200;
/** gli incarichi della bacheca (docs/10.4): il premio in tutto è la quota di un giorno, divisa tra quelli di un giorno */
export const incaricoDi = (i: Incarico): Missione => ({ id: 'bacheca_' + i.id, tipo: 'bacheca', livello: i.da, fino: i.a, passi: [{ fai: i.fai, cosa: i.cosa, quanti: i.quanti }], premio: { esperienza: BA.quotaLivello / BA.alGiorno, aurei: 0, pezzi: [] } });

const CACCIA = 'caccia_', idCaccia = (livello: number) => CACCIA + livello;
export const MISSIONI = new Map<string, Missione>(DATI.cacce.cacce.map((c) => [idCaccia(c.livello), {
  id: idCaccia(c.livello), tipo: 'caccia', livello: c.livello, passi: c.bersagli.map((b) => ({ fai: 'uccidi', cosa: b.mostro, quanti: b.quanti })),
  premio: { esperienza: Number(/^(\d+)% del livello$/.exec(c.esperienza)![1]) / 100, aurei: c.aurei, pezzi: premioCaccia(c.livello) },
}]));
for (const q of STORIA) MISSIONI.set(q.id, { id: q.id, tipo: 'storia', livello: q.livello, passi: q.passi, premio: { esperienza: 0, aurei: 0, pezzi: [], ...q.premio }, numero: q.numero, da: q.da, a: q.a });
for (const i of BA.incarichi as Incarico[]) { const q = incaricoDi(i); MISSIONI.set(q.id, q); }

export function creaMissioni(m: Mondo): SistemaMissioni {
  const mie = (e: Entita) => (e.g!.stato.missioni ??= []);
  /** la caccia si riconosce dal numero, le altre dall'elenco di quelle consegnate */
  const fatta = (e: Entita, q: Missione) => (q.numero ? (e.g!.stato.storia ?? 0) >= q.numero : q.tipo === 'caccia' ? (e.g!.stato.cacciaFatta ?? 0) >= q.livello : !!privato(e).missioni?.includes(q.id));

  /** la storia non ancora approvata non esiste per nessuno */
  const spenta = (q: Missione) => !!q.numero && !storiaAccesa(STORIA[q.numero - 1]);
  /** la persona della storia: vicino a lei, o da dovunque se questa mappa non ce l'ha ancora */
  const conLei = (e: Entita, chi: string | undefined) => !chi || !m.mappa.png.some((p) => p.id === chi) || vicinoA(m, e, [chi]);
  /** quello che chi prende la missione ha già fatto prima, e che non si può rifare */
  const gia = (e: Entita, p: Passo) => { const st = e.g!.stato; return p.fai === 'caccia' ? (st.cacciaFatta ?? 0) >= +p.cosa : p.fai === 'via' ? !!st.via : p.fai === 'prestito' ? !!st.cavalcatura : p.fai === 'sella' && !!st.cavalcatura?.inSella; };

  const accesa = () => { for (const q of MISSIONI.values()) if (q.tipo === 'bacheca') return true; return false; };
  /** i giorni passati aggiungono incarichi fino a tre giorni insieme; senza incarichi nei dati la bacheca non c'è */
  function conta(e: Entita) {
    if (!accesa()) return; const st = e.g!.stato, oggi = oraItaliana(m.adesso()).giorno, b = st.bacheca;
    if (!b) st.bacheca = { restano: BA.alGiorno, giorno: oggi }; else if (oggi > b.giorno) st.bacheca = { restano: Math.min(BA.alGiorno * BA.giorniInsieme, b.restano + (oggi - b.giorno) * BA.alGiorno), giorno: oggi }; else return; m.sporca(e, 'bacheca');
  }
  function prendi(e: Entita, q: Missione): Esito {
    const st = e.g!.stato, l = mie(e);
    if (l.some((x) => x.id === q.id)) return no('missione.gia_presa'); if (fatta(e, q)) return no('missione.gia_fatta'); if (st.livello < q.livello) return no('livello');
    if (q.tipo === 'bacheca') { conta(e); if (st.livello > q.fino!) return no('missione.troppo_alto'); if ((st.bacheca?.restano ?? 0) <= l.filter((x) => x.tipo === 'bacheca').length) return no('missione.domani'); }
    // una caccia per livello, in ordine (dati/missioni-caccia.json); così anche la storia
    if (q.numero ? q.numero !== (st.storia ?? 0) + 1 : q.tipo === 'caccia' ? q.livello !== (st.cacciaFatta ?? 0) + 1 : q.dopo !== undefined && !(MISSIONI.has(q.dopo) && fatta(e, MISSIONI.get(q.dopo)!))) return no('missione.ordine'); if (!conLei(e, q.da)) return no('lontano');
    const passi = q.passi.map((p) => ({ cosa: p.cosa, fatti: gia(e, p) ? p.quanti : 0, quanti: p.quanti }));
    l.push({ id: q.id, tipo: q.tipo, livello: q.tipo === 'bacheca' ? st.livello : q.livello, passi, pronta: passi.every((p) => p.fatti >= p.quanti), ...(q.premio.pezzi.length > 1 && { scelte: q.premio.pezzi.map((p) => p.posto) }) });
    m.sporca(e, 'missioni'); return { ok: true };
  }
  function lascia(e: Entita, q: Missione): Esito {
    const l = mie(e), i = l.findIndex((x) => x.id === q.id); if (i < 0) return no('missione.non_presa');
    l.splice(i, 1); m.sporca(e, 'missioni'); return { ok: true };
  }
  function parla(e: Entita, q: Missione): Esito {
    const s = mie(e).find((x) => x.id === q.id); if (!s) return no('missione.non_presa'); const p = q.passi.find((x, k) => x.fai === 'parla' && s.passi[k]!.fatti < x.quanti); if (!p) return no('missione.gia_fatta');
    if (!conLei(e, p.cosa)) return no('lontano'); fatto(e, 'parla', p.cosa); return { ok: true };
  }
  /** tutto o niente: se il pezzo non entra in borsa la missione resta pronta */
  function consegna(e: Entita, q: Missione, scelta: string | undefined): Esito {
    const st = e.g!.stato, l = mie(e), i = l.findIndex((x) => x.id === q.id); if (i < 0) return no('missione.non_presa'); if (!l[i]!.pronta) return no('missione.non_finita'); if (!conLei(e, q.a)) return no('lontano');
    const { pezzi, aurei } = q.premio, p = pezzi.length > 1 ? pezzi.find((x) => x.posto === scelta) : pezzi[0]; if (pezzi.length && !p) return no('missione.scelta');
    let o: Oggetto | undefined, dato: object | undefined;
    if (p) { o = m.s.oggetti.crea(pezzoPer(st.classe, st.indossato.arma?.id, p), { piu: p.piu }); dato = { id: o.id, quanti: o.quanti, piu: o.piu, rarita: o.rarita }; if (!m.s.oggetti.dai(e, o)) return no('borsa_piena'); }
    const livello = l[i]!.livello; l.splice(i, 1); m.sporca(e, 'missioni');
    if (q.tipo === 'bacheca') { st.bacheca = { ...st.bacheca!, restano: Math.max(0, st.bacheca!.restano - 1) }; m.sporca(e, 'bacheca'); } else if (q.tipo === 'caccia') { st.cacciaFatta = q.livello; m.sporca(e, 'cacciaFatta'); fatto(e, 'caccia', String(q.livello)); } else if (q.numero) { st.storia = q.numero; m.sporca(e, 'storia'); } else (privato(e).missioni ??= []).push(q.id);
    const { puntiAbilita } = q.premio; if (puntiAbilita) { st.puntiAbilita += puntiAbilita; m.sporca(e, 'puntiAbilita'); }
    const esperienza = Math.round(curvaDi(livello).expPerSalire * q.premio.esperienza);
    if (aurei) m.s.giocatore.aurei(e, aurei); if (esperienza) m.s.giocatore.esperienza(e, esperienza);
    return { ok: true, dati: { esperienza, aurei, ...(dato && { oggetto: dato }), ...(puntiAbilita && { puntiAbilita }) } };
  }
  function fatto(e: Entita, fai: string, cosa: string, quanti = 1) {
    let cambiata = false;
    for (const s of e.g!.stato.missioni ?? []) MISSIONI.get(s.id)?.passi.forEach((p, k) => {
      const v = s.passi[k]; if (!v || p.fai !== fai || (p.cosa !== '*' && p.cosa !== cosa) || v.fatti >= v.quanti) return;
      v.fatti = Math.min(v.quanti, fai === 'grado' ? Math.max(v.fatti, quanti) : v.fatti + quanti); s.pronta = s.passi.every((x) => x.fatti >= x.quanti); cambiata = true;
    });
    if (cambiata) m.sporca(e, 'missioni');
  }

  m.quando('abbattuto', ({ chi, cosa }) => { if (cosa.m) fatto(chi, 'uccidi', cosa.m.dato); else if (cosa.p) fatto(chi, 'pietra', cosa.p.dato); });
  // un salvataggio può contenere una missione che i dati non hanno più: si toglie, non blocca niente
  m.quando('entrato', ({ chi }) => { const st = chi.g?.stato; if (st?.missioni?.some((x) => !MISSIONI.has(x.id))) { st.missioni = st.missioni.filter((x) => MISSIONI.has(x.id)); m.sporca(chi, 'missioni'); } if (chi.g) conta(chi); });

  return {
    fatto,
    passo() { if (m.passo % OGNI === 0 && accesa()) for (const e of m.giocatori.values()) conta(e); },
    aperta: (e, fai) => (e.g!.stato.missioni ?? []).some((s) => MISSIONI.get(s.id)?.passi.some((p, k) => p.fai === fai && (s.passi[k]?.fatti ?? 0) < p.quanti)),
    fabbroSicuro: (e, grado, posto) => (e.g!.stato.missioni ?? []).some((s) => MISSIONI.get(s.id)?.passi.some((p, k) => (p.fai === 'potenzia' || p.fai === 'grado') && (p.cosa === '*' || posto === undefined || p.cosa === posto) && (p.sicuroFino ?? 0) >= grado && s.passi[k]!.fatti < s.passi[k]!.quanti)),
    comando(e, c) {
      if (c.t !== 'missione') return false;
      unaVolta(m, e, c.op, () => { const q = MISSIONI.get(c.id); if (!q || spenta(q)) return no('missione.sconosciuta'); return c.azione === 'prendi' ? prendi(e, q) : c.azione === 'lascia' ? lascia(e, q) : c.azione === 'parla' ? parla(e, q) : c.azione === 'consegna' ? consegna(e, q, c.scelta) : no('non_valida'); });
      return true;
    },
  };
}
