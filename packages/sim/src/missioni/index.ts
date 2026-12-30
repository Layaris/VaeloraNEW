// LE MISSIONI (docs/10): un motore solo per tutti i tipi. Una missione è fatta di passi da contare e di un premio; oggi l'elenco contiene
// le Cacce del Capitano (dati/missioni-caccia.json), la storia e gli incarichi del Borgo (letti da shared/storia.ts) e la bacheca, che è spenta; le settimanali si aggiungono qui.
// Quello che si vede nel mondo (cose da raccogliere, carro, ombra) sta in luoghi.ts, i soldati in alleati.ts.
import type { Oggetto, StatoMissione } from '@vaelora/protocol';
import { CATALOGO, compiuta, curvaDi, DATI, INCARICHI, INCARICHI_NUOVI, incarichiNuovi, type MissioneStoria, missioneScritta, mostriDi, oggettiCaccia, oraItaliana, type PassoStoria, pezzoPer, premioCaccia, type PremioPezzo, type PremioStoria, sbloccata, siPuoFare, STORIA, storiaAccesa } from '@vaelora/shared';
import type { Entita, Mondo, SistemaMissioni } from '../nucleo.ts';
import { libroACaso, tiraIncisioni } from '../oggetti/bottino.ts';
import { type Esito, no, privato, unaVolta, vicinoA } from '../oggetti/privato.ts';
import { creaAlleati } from './alleati.ts';
import { type Aperto, creaLuoghi } from './luoghi.ts';

/** 'uccidi' (cosa = id del mostro), 'pietra' (id della Pietra), 'potenzia' (posto del pezzo)... tutti in shared/storia.ts; cosa '*' = qualunque */ export type Passo = PassoStoria;
export interface Missione {
  id: string; tipo: StatoMissione['tipo']; livello: number; passi: Passo[];
  premio: { /** quota di esperienza del livello della missione */ esperienza: number; aurei: number; /** più di uno: se ne sceglie uno alla consegna */ pezzi: PremioPezzo[] } & Omit<PremioStoria, 'esperienza' | 'aurei' | 'pezzi'>;
  /** solo storia: a che punto sta, chi la dà e a chi si torna */ numero?: number; da?: string; a?: string;
  /** da consegnare prima di questa */ dopo?: string; /** ultimo livello adatto */ fino?: number; /** storia e incarichi: com'è scritta nei dati */ scritta?: MissioneStoria;
}
export interface Incarico { id: string; fai: string; cosa: string; quanti: number; da: number; a: number }
const BA = DATI.regole.bacheca, OGNI = 200;
/** gli incarichi della bacheca (docs/10.4): il premio in tutto è la quota di un giorno, divisa tra quelli di un giorno */
export const incaricoDi = (i: Incarico): Missione => ({ id: 'bacheca_' + i.id, tipo: 'bacheca', livello: i.da, fino: i.a, passi: [{ fai: i.fai, cosa: i.cosa, quanti: i.quanti }], premio: { esperienza: BA.quotaLivello / BA.alGiorno, aurei: 0, pezzi: [] } });

/** metri: chi cade più vicino di così a una Pietra è caduto per lei */ const ATTORNO_ALLA_PIETRA = 45;
/** di che Via è ogni abilità */ const VIA_DI = new Map(DATI.classi.classi.flatMap((c) => c.dottrine.flatMap((d) => d.abilita.map((a) => [a.id, d.id] as const))));
const CACCIA = 'caccia_', idCaccia = (livello: number) => CACCIA + livello;
export const MISSIONI = new Map<string, Missione>(DATI.cacce.cacce.map((c) => [idCaccia(c.livello), {
  id: idCaccia(c.livello), tipo: 'caccia', livello: c.livello, passi: c.bersagli.map((b) => ({ fai: 'uccidi', cosa: b.mostro, quanti: b.quanti })),
  premio: { esperienza: Number(/^(\d+)% del livello$/.exec(c.esperienza)![1]) / 100, aurei: c.aurei, pezzi: premioCaccia(c.livello), ...(oggettiCaccia(c.livello).length && { oggetti: oggettiCaccia(c.livello) }) },
}]));
const scrivi = (q: MissioneStoria) => MISSIONI.set(q.id, { id: q.id, tipo: q.numero ? 'storia' : 'incarico', livello: q.livello, passi: q.passi, premio: { esperienza: 0, aurei: 0, pezzi: [], ...q.premio }, ...(q.numero && { numero: q.numero }), da: q.da, a: q.a, ...(q.dopo && { dopo: q.dopo }), scritta: q });
for (const q of [...STORIA, ...INCARICHI]) scrivi(q);
for (const i of BA.incarichi as Incarico[]) { const q = incaricoDi(i); MISSIONI.set(q.id, q); }

export function creaMissioni(m: Mondo): SistemaMissioni {
  /* gli incarichi nuovi ci sono solo se sono accesi quando il mondo si apre */ for (const q of INCARICHI_NUOVI) if (!incarichiNuovi()) MISSIONI.delete(q.id); else if (!MISSIONI.has(q.id)) scrivi(q);
  const mie = (e: Entita) => (e.g!.stato.missioni ??= []);
  /** la caccia si riconosce dal numero, le altre dall'elenco di quelle consegnate */
  const fatta = (e: Entita, q: Missione) => (q.scritta ? compiuta(e.g!.stato, q.scritta) : q.tipo === 'caccia' ? (e.g!.stato.cacciaFatta ?? 0) >= q.livello : !!privato(e).missioni?.includes(q.id));

  /** la storia non ancora approvata non esiste per nessuno; quello che questa mappa non può ospitare aspetta, tranne per chi l'ha già presa */
  const spenta = (e: Entita, q: Missione) => !!q.scritta && (!storiaAccesa(q.scritta) || (!siPuoFare(q.scritta, m.mappa) && !e.g!.stato.missioni?.some((x) => x.id === q.id)));
  /** la persona della storia: vicino a lei, o da dovunque se questa mappa non ce l'ha ancora */
  const conLei = (e: Entita, chi: string | undefined) => !chi || !m.mappa.png.some((p) => p.id === chi) || vicinoA(m, e, [chi]);
  /** quello che chi prende la missione ha già fatto prima, e che non si può rifare */
  const gia = (e: Entita, p: Passo) => { const st = e.g!.stato; return p.fai === 'caccia' ? (st.cacciaFatta ?? 0) >= +p.cosa : p.fai === 'via' ? !!st.via : p.fai === 'prestito' ? !!st.cavalcatura : p.fai === 'stadio' ? (st.cavalcatura?.stadio ?? 0) >= +p.cosa : p.fai === 'nome' ? !!st.cavalcatura?.nome : p.fai === 'sella' && !!st.cavalcatura?.inSella; };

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
    if (q.scritta ? !sbloccata(st, q.scritta) : q.tipo === 'caccia' ? q.livello !== (st.cacciaFatta ?? 0) + 1 : q.dopo !== undefined && !(MISSIONI.has(q.dopo) && fatta(e, MISSIONI.get(q.dopo)!))) return no('missione.ordine'); if (!conLei(e, q.da)) return no('lontano');
    const niente = subito(e, q); if (niente) return niente;
    const passi = q.passi.map((p) => ({ cosa: p.cosa, fatti: gia(e, p) ? p.quanti : 0, quanti: p.quanti }));
    l.push({ id: q.id, tipo: q.tipo, livello: q.tipo === 'bacheca' ? st.livello : q.livello, passi, pronta: passi.every((p) => p.fatti >= p.quanti), ...(q.premio.pezzi.length > 1 && { scelte: q.premio.pezzi.map((p) => p.posto) }) });
    m.sporca(e, 'missioni'); return { ok: true };
  }
  /** quello che serve per farla si mette in mano subito, una volta sola: chi la lascia e la riprende non ne ha un altro */
  function subito(e: Entita, q: Missione): Esito | undefined {
    const c = q.scritta?.subito, mio = privato(e); if (!c || mio.avute?.includes(q.id)) return; for (const o of c.oggetti ?? []) if (!m.s.oggetti.dai(e, m.s.oggetti.crea(o.id, { quanti: o.quanti }))) return no('borsa_piena');
    if (c.canna) { const io = (e.g!.stato.mestieri ??= { canna: 0, piccone: 0, pescati: 0, scavati: 0, record: {}, ricette: [] }); if (!io.canna) { io.canna = 1; m.sporca(e, 'mestieri'); } } (mio.avute ??= []).push(q.id); return;
  }
  /** i passi che si possono fare adesso: tutti insieme, o solo il primo se la missione va in fila */
  function aperti(e: Entita): Aperto[] {
    const v: Aperto[] = []; for (const s of e.g!.stato.missioni ?? []) { const q = missioneScritta(s.id); if (!q || s.pronta) continue; for (let k = 0; k < q.passi.length; k++) { const p = q.passi[k]!, f = s.passi[k]; if (!f || f.fatti >= p.quanti) continue; v.push({ e, q, s, k, p }); if (q.fila) break; } } return v;
  }
  const conta1 = (s: StatoMissione) => { s.pronta = s.passi.every((x) => x.fatti >= x.quanti); };
  function avanza(o: Aperto, quanti = 1) { const v = o.s.passi[o.k]!; if (v.fatti >= v.quanti) return; v.fatti = Math.min(v.quanti, v.fatti + quanti); conta1(o.s); m.sporca(o.e, 'missioni'); }
  function azzera(o: Aperto, k: number) { const v = o.s.passi[k]!; v.fatti = 0; delete v.presi; o.s.pronta = false; m.sporca(o.e, 'missioni'); }
  /** la roba fragile: chi viene colpito, sale in sella o cade deve tornare a prenderla */
  function rompe(e: Entita) { if (!e.g!.stato.missioni?.length) return; for (const o of aperti(e)) if (o.p.fragile && o.k) { azzera(o, o.k - 1); m.manda({ t: 'annuncio', chiave: 'missione.rotta' }, { solo: e.id }); } }
  function lascia(e: Entita, q: Missione): Esito {
    const l = mie(e), i = l.findIndex((x) => x.id === q.id); if (i < 0) return no('missione.non_presa');
    l.splice(i, 1); m.sporca(e, 'missioni'); return { ok: true };
  }
  function parla(e: Entita, q: Missione): Esito {
    if (!mie(e).some((x) => x.id === q.id)) return no('missione.non_presa'); const o = aperti(e).find((x) => x.q === q.scritta && (x.p.fai === 'parla' || x.p.fai === 'cura')); if (!o) return no('missione.gia_fatta');
    if (!conLei(e, o.p.cosa)) return no('lontano'); if (o.p.fai === 'cura') { const v = o.s.passi[o.k]!, oggi = oraItaliana(m.adesso()).giorno; if (v.giorno === oggi) return no('missione.torna_domani'); v.giorno = oggi; } avanza(o); return { ok: true };
  }
  /** tutto o niente: se il pezzo non entra in borsa la missione resta pronta */
  function consegna(e: Entita, q: Missione, scelta: string | undefined): Esito {
    const st = e.g!.stato, l = mie(e), i = l.findIndex((x) => x.id === q.id); if (i < 0) return no('missione.non_presa'); if (!l[i]!.pronta) return no('missione.non_finita'); if (!conLei(e, q.a)) return no('lontano');
    const { pezzi, aurei } = q.premio, p = pezzi.length > 1 ? pezzi.find((x) => x.posto === scelta) : pezzi[0]; if (pezzi.length && !p) return no('missione.scelta');
    const dono = q.premio.dono === 'famiglio' ? m.s.famigli?.dai(e, 'riccio') : undefined; if (dono && !dono.ok && dono.motivo !== 'famiglio.gia_riccio') return dono;
    const altri: Oggetto[] = (q.premio.oggetti ?? []).map((x) => m.s.oggetti.crea(x.id, { quanti: x.quanti })); if (q.premio.libro) altri.push(m.s.oggetti.crea(libroPer(st.via)));
    if (p) { const id = pezzoPer(st.classe, st.indossato.arma?.id, p); altri.unshift(m.s.oggetti.crea(id, { piu: p.piu, ...(p.rarita && { rarita: p.rarita, incisioni: tiraIncisioni(id, p.rarita, p.serie, m.caso) }) })); }
    const prima = structuredClone(st.borsa), pozioni = { ...st.pozioni }; for (const x of altri) if (!m.s.oggetti.dai(e, x)) { st.borsa = prima; st.pozioni = pozioni; m.sporca(e, 'borsa', 'pozioni'); return no('borsa_piena'); }
    const dati = altri.map((o) => ({ id: o.id, quanti: o.quanti, piu: o.piu, rarita: o.rarita }));
    const livello = l[i]!.livello; l.splice(i, 1); m.sporca(e, 'missioni');
    if (q.tipo === 'bacheca') { st.bacheca = { ...st.bacheca!, restano: Math.max(0, st.bacheca!.restano - 1) }; m.sporca(e, 'bacheca'); } else if (q.tipo === 'caccia') { st.cacciaFatta = q.livello; m.sporca(e, 'cacciaFatta'); fatto(e, 'caccia', String(q.livello)); } else if (q.numero) { st.storia = q.numero; m.sporca(e, 'storia'); } else if (q.scritta) { (st.incarichi ??= []).push(q.id); m.sporca(e, 'incarichi'); } else (privato(e).missioni ??= []).push(q.id);
    const { puntiAbilita } = q.premio; if (puntiAbilita) { st.puntiAbilita += puntiAbilita; m.sporca(e, 'puntiAbilita'); }
    const titolo = q.premio.titolo === 'via' ? st.via ?? undefined : q.premio.titolo; if (titolo && !st.titoli?.includes(titolo)) { (st.titoli ??= []).push(titolo); m.sporca(e, 'titoli'); }
    const esperienza = Math.round(curvaDi(livello).expPerSalire * q.premio.esperienza);
    if (aurei) m.s.giocatore.aurei(e, aurei); if (esperienza) m.s.giocatore.esperienza(e, esperienza);
    return { ok: true, dati: { esperienza, aurei, ...(dati.length && { oggetto: dati[0], oggetti: dati }), ...(puntiAbilita && { puntiAbilita }), ...(titolo && { titolo }) } };
  }
  /** un libro della propria Via: uno che si può leggere davvero */
  function libroPer(via: string | null | undefined): string { const suoi = [...CATALOGO.values()].filter((v) => v.abilita && VIA_DI.get(v.abilita) === via).map((v) => v.id); return suoi.length ? m.caso.scegli(suoi) : libroACaso(m.caso); }
  /** una persona ha scelto quale titolo portare */
  function titolo(e: Entita, id: string | null): Esito { const st = e.g!.stato; if (id !== null && !st.titoli?.includes(id)) return no('missione.titolo'); if (id) st.titolo = id; else delete st.titolo; e.titolo = id ?? undefined; m.sporca(e, 'titolo'); return { ok: true }; }
  /** nonScritte: solo cacce e bacheca. La Pietra di storia e incarichi si conta a parte, perché ha le sue condizioni (`vale`) */
  function fatto(e: Entita, fai: string, cosa: string, quanti = 1, nonScritte = false) {
    let cambiata = false;
    for (const s of e.g!.stato.missioni ?? []) { const q = MISSIONI.get(s.id); if (nonScritte && q?.scritta) continue; q?.passi.forEach((p, k) => {
      const v = s.passi[k]; if (!v || (q.scritta?.fila && s.passi.slice(0, k).some((x) => x.fatti < x.quanti)) || p.fai !== fai || (p.cosa !== '*' && p.cosa !== cosa) || v.fatti >= v.quanti) return;
      v.fatti = Math.min(v.quanti, fai === 'grado' ? Math.max(v.fatti, quanti) : v.fatti + quanti); s.pronta = s.passi.every((x) => x.fatti >= x.quanti); cambiata = true;
    }); }
    if (cambiata) m.sporca(e, 'missioni');
  }

  const alleati = creaAlleati(m), luoghi = creaLuoghi(m, { aperti, avanza, azzera }); luoghi.leggi(missioneScritta);
  m.quando('abbattuto', ({ chi, cosa }) => {
    const o = aperti(chi); if (cosa.m) {
      const dato = cosa.m.dato; fatto(chi, 'uccidi', dato);
      for (const x of o) if (x.p.mostri?.includes(dato)) { if (x.p.fai === 'uccidi') { if (x.p.cosa !== dato) avanza(x); } else trofeo(x); }
    } else if (cosa.p) { const dato = cosa.p.dato; fatto(chi, 'pietra', dato, 1, true); for (const x of o) if (x.p.fai === 'pietra' && (x.p.cosa === '*' || x.p.cosa === dato) && vale(x, cosa)) avanza(x); }
  });
  /** mai sotto il 10%, e ogni uccisione a vuoto alza la probabilità della metà di quella di partenza (docs/10.6) */
  function trofeo(o: Aperto) { const v = o.s.passi[o.k]!, prob = Math.max(0.1, o.p.prob ?? 0.5); if (m.caso.prova(Math.min(1, prob * (1 + (v.vuoti ?? 0) / 2)))) { v.vuoti = 0; avanza(o); } else { v.vuoti = (v.vuoti ?? 0) + 1; m.sporca(o.e, 'missioni'); } }
  /** la Pietra del Borgo: in cinque, e nessuno caduto mentre era in piedi. Chi non ci riesce sa perché */
  function vale(o: Aperto, pietra: Entita): boolean {
    const manca = o.p.insieme && m.s.gruppo.vicini(o.e).length < o.p.insieme ? 'missione.pochi' : o.p.illesi && pietra.p!.lavoro.mortiVicini ? 'missione.caduto' : null; if (manca) m.manda({ t: 'annuncio', chiave: manca }, { solo: o.e.id }); return !manca;
  }
  m.quando('morte', ({ chi }) => { if (!chi.g) return; rompe(chi); for (const x of m.vicine(chi.x, chi.z, ATTORNO_ALLA_PIETRA, 'pietra')) x.p!.lavoro.mortiVicini = true; });
  m.quando('danno', ({ da, a, danno }) => {
    if (a.g && danno > 0) rompe(a); if (!da.g || (!a.m && !a.p) || !da.g.stato.missioni?.length) return;
    for (const o of aperti(da)) if (o.p.aiuto && (o.p.fai === 'pietra' ? !!a.p : !!a.m && mostriDi(o.p).includes(a.m.dato))) return alleati.chiama(da, a, o.p.aiuto);
  });
  // un salvataggio può contenere una missione che i dati non hanno più: si toglie, non blocca niente
  m.quando('entrato', ({ chi }) => { const st = chi.g?.stato; if (st?.missioni?.some((x) => !MISSIONI.has(x.id))) { st.missioni = st.missioni.filter((x) => MISSIONI.has(x.id)); m.sporca(chi, 'missioni'); } if (st?.titolo) chi.titolo = st.titolo; if (chi.g) conta(chi); });

  return {
    fatto,
    passo(dt) { if (m.passo % OGNI === 0 && accesa()) for (const e of m.giocatori.values()) conta(e); luoghi.passo(dt); alleati.passo(dt); if (m.passo % 10 === 0) for (const e of m.giocatori.values()) if (e.sella) rompe(e); },
    aperta: (e, fai) => (e.g!.stato.missioni ?? []).some((s) => MISSIONI.get(s.id)?.passi.some((p, k) => p.fai === fai && (s.passi[k]?.fatti ?? 0) < p.quanti)),
    primaOndata: (e, pietra) => aperti(e).find((o) => o.p.primaOndata?.pietra === pietra)?.p.primaOndata!.mostri,
    fabbroSicuro: (e, grado, posto) => (e.g!.stato.missioni ?? []).some((s) => MISSIONI.get(s.id)?.passi.some((p, k) => (p.fai === 'potenzia' || p.fai === 'grado') && (p.cosa === '*' || posto === undefined || p.cosa === posto) && (p.sicuroFino ?? 0) >= grado && s.passi[k]!.fatti < s.passi[k]!.quanti)),
    comando(e, c) {
      if (c.t === 'interagisci') return luoghi.interagisci(e, c.id); if (c.t === 'titolo') { unaVolta(m, e, c.op, () => titolo(e, c.id)); return true; }
      if (c.t !== 'missione') return false;
      unaVolta(m, e, c.op, () => { const q = MISSIONI.get(c.id); if (!q || spenta(e, q)) return no('missione.sconosciuta'); return c.azione === 'prendi' ? prendi(e, q) : c.azione === 'lascia' ? lascia(e, q) : c.azione === 'parla' ? parla(e, q) : c.azione === 'consegna' ? consegna(e, q, c.scelta) : no('non_valida'); });
      return true;
    },
  };
}
