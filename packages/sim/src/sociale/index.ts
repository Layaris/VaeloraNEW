// VITA SOCIALE (docs/16.1, 16.2, 17.8): sussurri, amici, guardare l'equipaggiamento, da chi si accettano le richieste, stato assente.
// Qui si conosce solo chi è in questo canale. Per gli altri canali e per chi ho bloccato fa il server: docs/CONTRATTI.md.
import type { CosaChiesta, CosaMostrata, RigaAmico } from '@vaelora/protocol';
import { DATI } from '@vaelora/shared';
import type { Comando, Entita, IdEntita, Mondo, SistemaSociale } from '../nucleo.ts';
import { DOPO_RIFIUTO, INVITO_VALIDO } from '../gruppo/index.ts';
import { type Esito, no } from '../oggetti/privato.ts';
import { stessaCompagnia } from './compagnia.ts';

const S = DATI.sociale, VISTA = DATI.regole.gioco.raggioVisibilita;
/** misura tecnica, come le persone bloccate sul server: l'elenco viaggia intero */ export const AMICI_MASSIMI = 200;
/** ogni quanti passi si guarda chi è fermo da troppo */ const CONTROLLO = 40;
const chiave = (nome: string) => (typeof nome === 'string' ? nome.trim().toLowerCase() : '');
const COSE: CosaChiesta[] = ['scambio', 'gruppo', 'duello', 'amicizia', 'sussurri', 'osserva', 'compagnia'];

export function creaSociale(m: Mondo): SistemaSociale {
  const perNome = new Map<string, Entita>(), ignorati = new Map<IdEntita, Set<string>>(), inviti = new Map<IdEntita, { da: IdEntita; scade: number }[]>(), rifiuti = new Map<string, number>();
  /** assenti da soli, perché non toccano niente */ const fermi = new Set<IdEntita>();
  const amici = (e: Entita) => (e.g!.stato.amici ??= []), eAmico = (e: Entita, nome: string) => !!e.g!.stato.amici?.some((a) => chiave(a.nome) === chiave(nome));
  const qui = (nome: string | undefined) => (nome === undefined ? undefined : perNome.get(chiave(nome)));
  const assente = (e: Entita) => !!e.g!.stato.assente || fermi.has(e.id);
  const accetta = (e: Entita, da: Entita, cosa?: CosaChiesta) => { if (ignorati.get(e.id)?.has(chiave(da.nome))) return false; const r = cosa && e.g!.stato.richieste?.[cosa]; return !r || (r === 'amici' && (eAmico(e, da.nome) || stessaCompagnia(e, da))); };

  // ---------------------------------------------------------------- amici
  function riga(a: { nome: string; nota?: string }): RigaAmico {
    const x = qui(a.nome); if (!x) { const b = m.s.bancarelle?.aperta(a.nome); return b ? { ...a, stato: 'bancarella', mappa: m.mappa.id, x: Math.round(b.x), z: Math.round(b.z) } : { ...a, stato: 'scollegato' }; }
    return { nome: x.nome, ...(a.nota && { nota: a.nota }), stato: assente(x) ? 'assente' : 'collegato', id: x.id, livello: x.livello, classe: x.g!.stato.classe, mappa: m.mappa.id, x: Math.round(x.x), z: Math.round(x.z) };
  }
  const elenco = (e: Entita) => m.manda({ t: 'amici', amici: (e.g!.stato.amici ?? []).map(riga) }, { solo: e.id });
  /** quando cambia qualcosa di uno, lo sanno i suoi amici che sono qui */
  const avvisa = (e: Entita) => { for (const a of e.g!.stato.amici ?? []) { const x = qui(a.nome); if (x) elenco(x); } };
  const via = (e: Entita, nome: string) => { const st = e.g!.stato; st.amici = amici(e).filter((a) => chiave(a.nome) !== chiave(nome)); m.sporca(e, 'amici'); };
  const pieno = (e: Entita) => amici(e).length >= AMICI_MASSIMI;

  function chiedi(e: Entita, b: Entita | undefined): Esito {
    if (!b) return no('sociale.non_qui'); if (b === e) return no('non_valida'); if (b.regno !== e.regno) return no('sociale.altro_regno'); if (eAmico(e, b.nome)) return no('sociale.gia_amici');
    if (pieno(e)) return no('sociale.troppi_amici'); if (pieno(b)) return no('sociale.troppi_amici_altro'); if (!accetta(b, e, 'amicizia')) return no('sociale.non_accetta');
    if (inviti.get(e.id)?.some((i) => i.da === b.id && i.scade > m.ora)) return stringi(e, b.id);              // si erano cercati tutti e due
    const l = (inviti.get(b.id) ?? []).filter((i) => i.scade > m.ora); if (l.some((i) => i.da === e.id)) return no('sociale.gia_chiesto'); if ((rifiuti.get(e.id + '>' + b.id) ?? 0) > m.ora) return no('sociale.rifiutato_da_poco');
    inviti.set(b.id, [...l, { da: e.id, scade: m.ora + INVITO_VALIDO }]); m.manda({ t: 'amici', invito: { da: e.id, nome: e.nome, livello: e.livello } }, { solo: b.id }); return { ok: true, motivo: 'sociale.chiesto' };
  }
  function stringi(e: Entita, da: IdEntita | undefined): Esito {
    const l = inviti.get(e.id) ?? [], i = da === undefined ? l.at(-1) : l.find((x) => x.da === da), a = i && m.giocatori.get(i.da); if (!i || !a || i.scade <= m.ora) return no('sociale.scaduto');
    inviti.set(e.id, l.filter((k) => k !== i)); if (pieno(e)) return no('sociale.troppi_amici'); if (pieno(a)) return no('sociale.troppi_amici_altro');
    for (const [x, y] of [[a, e], [e, a]] as const) { if (!eAmico(x, y.nome)) amici(x).push({ nome: y.nome }); m.sporca(x, 'amici'); elenco(x); }
    m.manda({ t: 'annuncio', chiave: 'sociale.nuovo_amico', valori: { nome: e.nome } }, { solo: a.id }); m.manda({ t: 'annuncio', chiave: 'sociale.nuovo_amico', valori: { nome: a.nome } }, { solo: e.id }); return { ok: true };
  }
  function amico(e: Entita, c: Extract<Comando, { t: 'amico' }>): Esito {
    if (c.azione === 'elenco') { elenco(e); return { ok: true }; }
    if (c.azione === 'chiedi') return chiedi(e, c.chi === undefined ? qui(c.nome) : m.giocatori.get(c.chi));
    if (c.azione === 'accetta') return stringi(e, c.chi);
    if (c.azione === 'rifiuta') {
      const l = inviti.get(e.id) ?? [], tolti = c.chi === undefined ? l : l.filter((i) => i.da === c.chi); inviti.set(e.id, l.filter((i) => !tolti.includes(i)));
      for (const i of tolti) { rifiuti.set(i.da + '>' + e.id, m.ora + DOPO_RIFIUTO); m.manda({ t: 'esito', op: 'amico', ok: false, motivo: 'sociale.rifiutato' }, { solo: i.da }); } return { ok: true };
    }
    const a = c.nome === undefined ? undefined : e.g!.stato.amici?.find((k) => chiave(k.nome) === chiave(c.nome!)); if (!a) return no('sociale.non_amico');
    if (c.azione === 'nota') { if (typeof c.nota === 'string' && c.nota) a.nota = c.nota.slice(0, 60); else delete a.nota; m.sporca(e, 'amici'); elenco(e); return { ok: true }; }
    if (c.azione !== 'togli') return no('non_valida');
    via(e, a.nome); elenco(e); const x = qui(a.nome); if (x && eAmico(x, e.nome)) { via(x, e.nome); elenco(x); } return { ok: true };
  }

  // ---------------------------------------------------------------- cose mostrate in chat
  function mostra(e: Entita, q: Extract<Comando, { t: 'chat' }>['mostra']): { mostra?: CosaMostrata } {
    if (typeof q !== 'object' || q === null) return {}; const st = e.g!.stato, qui = (x: Entita) => ({ mappa: m.mappa.id, x: Math.round(x.x), z: Math.round(x.z) });
    if (q.cosa === 'oggetto') { const o = typeof q.uid === 'string' && [...st.borsa, ...Object.values(st.indossato)].find((x) => x?.uid === q.uid); return o ? { mostra: { oggetto: structuredClone(o) } } : {}; }
    if (q.cosa === 'posizione') return { mostra: { posto: qui(e) } };
    if (q.cosa === 'gruppo') { const g = m.s.gruppo.stato(e), capo = g && m.giocatori.get(g.capo); return capo ? { mostra: { gruppo: { capo: capo.id, nome: capo.nome, membri: g.membri.length } } } : {}; }
    const x = q.cosa === 'mostro' && q.chi !== undefined ? m.entita.get(q.chi) : undefined; return x?.tipo === 'mostro' && !x.morto && Math.hypot(x.x - e.x, x.z - e.z) <= VISTA ? { mostra: { mostro: { nome: x.nome, livello: x.livello, ...qui(x) } } } : {};
  }

  // ---------------------------------------------------------------- sussurri
  function sussurra(e: Entita, testo: string, a: string | undefined, cosa: { mostra?: CosaMostrata }): Esito {
    const b = qui(a); if (!b) return no('sociale.non_qui'); if (b === e) return no('non_valida'); if (b.regno !== e.regno) return no('sociale.altro_regno'); if (!accetta(b, e, 'sussurri')) return no('sociale.non_accetta');
    m.manda({ t: 'chat', canale: 'privato', da: e.nome, a: b.nome, testo, ora: m.ora, ...cosa }, { a: [e.id, b.id] });
    if (assente(b)) m.manda({ t: 'annuncio', chiave: 'sociale.e_assente', valori: { nome: b.nome } }, { solo: e.id }); return { ok: true };
  }

  /** sotto il Velo della Notte: per chi non è dei suoi non c'è, nemmeno se ne ricorda il numero (docs/21.4) */ const velato = (b: Entita, e: Entita) => m.s.combattimento.ha(b, 'velo') && b.regno !== e.regno && !m.s.gruppo.stesso(b, e);
  function osserva(e: Entita, chi: IdEntita): Esito {
    const b = m.giocatori.get(chi); if (!b || b === e || velato(b, e) || Math.hypot(b.x - e.x, b.z - e.z) > VISTA) return no('sociale.non_si_vede'); if (!accetta(b, e, 'osserva')) return no('sociale.non_si_fa_guardare');
    const s = b.g!.stato; m.manda({ t: 'osservato', chi: b.id, nome: b.nome, classe: s.classe, corpo: s.corpo, ...(s.fattezze && { fattezze: { ...s.fattezze } }), regno: s.regno, livello: b.livello, via: s.via, fama: b.coperto ? 0 : s.fama ?? 0, ...(b.coperto && { coperto: true }), indossato: structuredClone(s.indossato) }, { solo: e.id }); return { ok: true };
  }

  m.quando('entrato', ({ chi }) => {
    const st = chi.g!.stato; delete st.assente; perNome.set(chiave(chi.nome), chi);
    // chi mi ha tolto mentre non c'ero non è più un amico nemmeno per me
    if (st.amici) { const resta = st.amici.filter((a) => { const x = qui(a.nome); return !x || eAmico(x, chi.nome); }); if (resta.length !== st.amici.length) { st.amici = resta; m.sporca(chi, 'amici'); } elenco(chi); avvisa(chi); }
  });
  m.quando('uscito', ({ chi }) => { if (qui(chi.nome) === chi) perNome.delete(chiave(chi.nome)); inviti.delete(chi.id); ignorati.delete(chi.id); fermi.delete(chi.id); for (const k of rifiuti.keys()) if (k.startsWith(chi.id + '>') || k.endsWith('>' + chi.id)) rifiuti.delete(k); avvisa(chi); });

  const risponde = (e: Entita, op: string, r: Esito) => { if (!r.ok || r.motivo) m.manda({ t: 'esito', op, ...r }, { solo: e.id }); };
  return {
    accetta, mostra, ignora(id, nomi) { ignorati.set(id, new Set(nomi.map(chiave))); },
    rientra(e) { if (e.g!.stato.amici?.length) elenco(e); },
    rinominato(vecchio, nuovo) { for (const e of m.giocatori.values()) { const a = e.g!.stato.amici?.find((k) => chiave(k.nome) === chiave(vecchio)); if (!a) continue; if (nuovo === null || eAmico(e, nuovo)) via(e, vecchio); else { a.nome = nuovo; m.sporca(e, 'amici'); } elenco(e); } },
    chat(e, c) {
      if (c.canale === 'privato') { risponde(e, 'chat', sussurra(e, c.testo.slice(0, 200), c.a, mostra(e, c.mostra))); return true; }
      if (c.canale === 'regno' && e.livello < S.regno.dalLivello) { m.manda({ t: 'esito', op: 'chat', ok: false, motivo: 'sociale.regno_livello', dati: { n: S.regno.dalLivello } }, { solo: e.id }); return true; }
      return false;
    },
    comando(e, c) {
      if (c.t === 'amico') risponde(e, 'amico', amico(e, c));
      else if (c.t === 'osserva') risponde(e, 'osserva', osserva(e, c.chi));
      else if (c.t === 'richieste') {
        const st = e.g!.stato; if (!COSE.includes(c.cosa) || !(c.da === 'tutti' || c.da === 'nessuno' || (c.da === 'amici' && c.cosa !== 'osserva'))) { risponde(e, 'richieste', no('non_valida')); return true; }
        const r = { ...st.richieste }; if (c.da === 'tutti') delete r[c.cosa]; else r[c.cosa] = c.da; st.richieste = r; m.sporca(e, 'richieste');
      } else if (c.t === 'assente') { const st = e.g!.stato; if (!!st.assente === !!c.si) return true; st.assente = !!c.si; m.sporca(e, 'assente'); avvisa(e); }
      else return false;
      return true;
    },
    passo() {
      if (!S.assente.dopoSecondi || m.passo % CONTROLLO) return;
      for (const e of m.giocatori.values()) { const fermo = m.ora - (e.g!.ultimaAzione ?? 0) >= S.assente.dopoSecondi; if (fermo !== fermi.has(e.id)) { if (fermo) fermi.add(e.id); else fermi.delete(e.id); avvisa(e); } }
    },
  };
}
