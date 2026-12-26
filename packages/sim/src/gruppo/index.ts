// IL GRUPPO fino a 8 (docs/01): inviti, capo, modo di dividere, chi è vicino e attivo, Affiatamento, rientro dopo una caduta di linea.
import { BONUS_GRUPPO, DATI } from '@vaelora/shared';
import type { Entita, IdEntita, Mondo, Ricordo, SistemaGruppo, StatoGruppo } from '../nucleo.ts';
import { creaPremi } from './premi.ts';
import { creaRicerca } from './ricerca.ts';
import { creaRuoli } from './ruoli.ts';

const G = DATI.gruppo;
/** s: valgono anche per gli inviti allo scambio */ export const INVITO_VALIDO = 60, DOPO_RIFIUTO = 20;
const RICHIAMO = G.richiamo;
const MORTO_CONTA = 30, CAPO_ASSENTE = 120, RIENTRO = G.rientro.minuti * 60;

interface Gruppo { id: number; capo: IdEntita; modo: 'equa' | 'livello'; membri: IdEntita[]; firma: string; /** ruolo di ogni membro */ ruoli: Map<IdEntita, string>; assenti: { rientro: string; da: number; insieme: number; capo: boolean }[] }

/** un salvataggio può venire da una versione di prima: si prende solo se è fatto come deve */
const leggiRicordo = (v: unknown, da: unknown): Ricordo | undefined => { const r = v as Ricordo | undefined; return r && Array.isArray(r.chiavi) && r.chiavi.length <= G.massimoGiocatori * 2 && r.chiavi.every((k) => typeof k === 'string') && typeof r.capo === 'string' && typeof da === 'number' ? { chiavi: r.chiavi, capo: r.capo, modo: r.modo === 'livello' ? 'livello' : 'equa', insieme: Number(r.insieme) || 0, da } : undefined; };

export function creaGruppo(m: Mondo): SistemaGruppo {
  const gruppi = new Map<number, Gruppo>(), di = new Map<IdEntita, Gruppo>();
  const inviti = new Map<IdEntita, { da: IdEntita; scade: number }[]>();
  /** chi ha appena rifiutato non si può richiamare subito: 'da>a' e fino a quando */ const rifiuti = new Map<string, number>();
  let ultimo = 0, chiavi = 0;
  /** chi cade dalla linea si riconosce da questa chiave, che sta solo nel suo salvataggio: i nomi non sono unici */
  const nuovaChiave = () => `${Math.floor(m.adesso())}-${++chiavi}-${Math.floor(m.caso.numero() * 2 ** 32).toString(36)}`;

  const tutti = (gr: Gruppo) => gr.membri.map((id) => m.giocatori.get(id)).filter((g): g is Entita => !!g);
  const attivo = (g: Entita) => m.ora - (g.g!.ultimaAzione ?? g.g!.gruppo.entrato ?? m.ora) < G.inattivoDopoSecondi;
  const presente = (g: Entita) => !g.morto || m.ora - (g.g!.gruppo.mortoA ?? m.ora) < MORTO_CONTA;
  const conta = (g: Entita, luogo: { x: number; z: number }) => Math.hypot(g.x - luogo.x, g.z - luogo.z) <= G.raggioCondivisione && attivo(g) && presente(g);
  const affiatamento = (g: Entita) => { let b = 0; for (const a of G.affiatamento) if ((g.g!.gruppo.insieme ?? 0) >= a.minuti * 60) b = a.bonus; return b; };
  const no = (e: Entita, motivo: string) => { m.manda({ t: 'esito', op: 'gruppo', ok: false, motivo }, { solo: e.id }); return true; };

  const ruoli = creaRuoli(m);
  function stato(e: Entita): StatoGruppo | null {
    const gr = di.get(e.id); if (!gr) return null;
    const membri = tutti(gr), vicini = membri.filter((g) => conta(g, e)).length;
    return {
      capo: gr.capo, modo: gr.modo, ...(gr.capo === e.id && puoChiamare(e) && { richiamoA: Math.max(0, m.ora + (e.g!.oggetti.richiamo ?? 0) - m.adesso()) }), bonusEsp: BONUS_GRUPPO[vicini] ?? 0, affiatamento: affiatamento(e), ...ruoli.riassunto(m.giocatori.get(gr.capo)),
      membri: membri.map((g) => ({ id: g.id, nome: g.nome, classe: g.g!.stato.classe, livello: g.livello, vita: Math.max(0, Math.round((g.vita / g.vitaMax) * 1000) / 1000), mana: Math.round((g.g!.stato.mana / (g.g!.stato.manaMax || 1)) * 1000) / 1000, x: Math.round(g.x * 10) / 10, z: Math.round(g.z * 10) / 10, vicino: conta(g, e), ...(gr.ruoli.has(g.id) && { ruolo: gr.ruoli.get(g.id)! }) })),
    };
  }
  const firma = (gr: Gruppo) => JSON.stringify([gr.capo, gr.modo, [...gr.ruoli], m.giocatori.get(gr.capo)?.g!.stato.comando?.livello, tutti(gr).map((g) => [g.id, g.livello, Math.round((g.vita / g.vitaMax) * 100), Math.round((g.g!.stato.mana / (g.g!.stato.manaMax || 1)) * 50), Math.round(g.x), Math.round(g.z), attivo(g), affiatamento(g)])]);
  function avvisa(gr: Gruppo) { gr.firma = firma(gr); for (const g of tutti(gr)) m.manda({ t: 'gruppo', gruppo: stato(g) }, { solo: g.id }); }

  function togli(gr: Gruppo, id: IdEntita) {
    gr.membri = gr.membri.filter((x) => x !== id); di.delete(id); gr.ruoli.delete(id); const via = m.giocatori.get(id); if (via) { ruoli.togli(via); delete via.g!.gruppo.rientro; }
    if (m.giocatori.has(id)) m.manda({ t: 'gruppo', gruppo: null }, { solo: id });
    if (gr.membri.length + gr.assenti.length < 2 || !gr.membri.length) {
      for (const x of gr.membri) { di.delete(x); const g = m.giocatori.get(x); if (g) { ruoli.togli(g); delete g.g!.gruppo.rientro; } m.manda({ t: 'gruppo', gruppo: null }, { solo: x }); }
      gruppi.delete(gr.id); return;
    }
    if (gr.capo === id) passa(gr, erede(gr));
    ruoli.applica(tutti(gr), gr.capo, gr.ruoli); avvisa(gr);
  }
  /** il Comando più alto (docs/01.3); a pari merito chi è nel gruppo da più tempo */
  const erede = (gr: Gruppo) => { const q = (id: IdEntita) => m.giocatori.get(id)?.g!.stato.comando?.livello ?? 0; return gr.membri.reduce((a, b) => (q(b) > q(a) ? b : a)); };
  /** chi è caduto dalla linea tiene il suo posto finché può rientrare (docs/01.3) */
  const pieno = (gr: Gruppo) => gr.membri.length + gr.assenti.length >= G.massimoGiocatori;
  /** il comando passa di mano: i ruoli restano se il nuovo capo può reggerli (docs/01.9) */
  function passa(gr: Gruppo, id: IdEntita) { gr.capo = id; ruoli.riduci(m.giocatori.get(id), gr.ruoli); }
  function entra(gr: Gruppo, g: Entita, insieme = 0) { gr.membri.push(g.id); di.set(g.id, gr); g.g!.gruppo.insieme = insieme; g.g!.gruppo.rientro = nuovaChiave(); delete g.g!.gruppo.attesa; avvisa(gr); }

  function invita(e: Entita, chi: IdEntita | undefined): boolean {
    const b = chi === undefined ? undefined : m.giocatori.get(chi), gr = di.get(e.id);
    if (!b || b === e) return no(e, 'gruppo.nessuno');
    if (gr && gr.capo !== e.id) return no(e, 'gruppo.non_capo');
    if (b.regno !== e.regno) return no(e, 'gruppo.altro_regno');
    if (m.s.sociale?.accetta(b, e, 'gruppo') === false) return no(e, 'sociale.non_accetta');
    if (di.has(b.id)) return no(e, 'gruppo.gia_in_gruppo');
    if (gr && pieno(gr)) return no(e, 'gruppo.pieno');
    if (inviti.get(b.id)?.some((i) => i.da === e.id && i.scade > m.ora)) return no(e, 'gruppo.gia_invitato');
    if ((rifiuti.get(e.id + '>' + b.id) ?? 0) > m.ora) return no(e, 'gruppo.rifiutato_da_poco');
    const l = (inviti.get(b.id) ?? []).filter((i) => i.scade > m.ora); l.push({ da: e.id, scade: m.ora + INVITO_VALIDO }); inviti.set(b.id, l);
    m.manda({ t: 'gruppo', gruppo: null, invito: { da: e.id, nome: e.nome } }, { solo: b.id });
    m.manda({ t: 'esito', op: 'gruppo', ok: true, motivo: 'gruppo.invitato' }, { solo: e.id });
    return true;
  }
  function accetta(e: Entita, da: IdEntita | undefined): boolean {
    const l = inviti.get(e.id) ?? [], i = da === undefined ? l[l.length - 1] : l.find((x) => x.da === da), capo = i && m.giocatori.get(i.da);
    if (!i || !capo || i.scade <= m.ora) return no(e, 'gruppo.invito_scaduto');
    inviti.set(e.id, l.filter((x) => x !== i));
    if (di.has(e.id)) return no(e, 'gruppo.gia_in_gruppo');
    const motivo = unisci(capo, e); return motivo ? no(e, motivo) : true;
  }
  /** mette e nel gruppo di capo, che nasce se non c'era. null = fatto */
  function unisci(capo: Entita, e: Entita): string | null {
    let gr = di.get(capo.id); if (di.has(e.id)) return 'gruppo.gia_in_gruppo';
    if (gr && gr.capo !== capo.id) return 'gruppo.invito_scaduto';      // intanto è entrato nel gruppo di un altro
    if (gr && pieno(gr)) return 'gruppo.pieno';
    if (!gr) { gr = { id: ++ultimo, capo: capo.id, modo: 'equa', membri: [capo.id], firma: '', ruoli: new Map(), assenti: [] }; gruppi.set(gr.id, gr); di.set(capo.id, gr); capo.g!.gruppo.insieme = 0; capo.g!.gruppo.rientro = nuovaChiave(); delete capo.g!.gruppo.attesa; }
    entra(gr, e); inviti.delete(e.id); return null;
  }

  // ---- Richiamo del Capitano (docs/01.5)
  /** chi è stato chiamato, dove e fino a quando può rispondere */ const chiamati = new Map<IdEntita, { gruppo: number; x: number; z: number; finoA: number }>();
  const puoChiamare = (e: Entita) => (ruoli.riassunto(e).comando ?? 0) >= RICHIAMO.dalComando, impegnato = (e: Entita) => m.s.combattimento.inCombattimento(e) || m.s.combattimento.inDuello(e);
  function richiamo(e: Entita, gr: Gruppo): boolean {
    if (!puoChiamare(e)) return no(e, 'gruppo.richiamo_comando'); if (e.morto) return no(e, 'morto'); if (impegnato(e)) return no(e, 'in_combattimento'); if ((e.g!.oggetti.richiamo ?? 0) > m.adesso()) return no(e, 'gruppo.richiamo_presto');
    const vale = () => gruppi.get(gr.id) === gr && gr.capo === e.id;
    if (!m.s.canti.inizia(e, { id: 'richiamo', op: 'gruppo', sec: RICHIAMO.canalizzazione, vale, fine() {
      e.g!.oggetti.richiamo = m.adesso() + RICHIAMO.attesaMinuti * 60; const finoA = m.ora + INVITO_VALIDO; avvisa(gr); m.manda({ t: 'esito', op: 'gruppo', ok: true, motivo: 'gruppo.chiamati' }, { solo: e.id });
      for (const g of tutti(gr)) if (g !== e) { chiamati.set(g.id, { gruppo: gr.id, x: e.x, z: e.z, finoA }); m.manda({ t: 'gruppo', gruppo: stato(g), richiamo: { nome: e.nome, finoA } }, { solo: g.id }); }
    } })) return no(e, 'gia_attivo');
    return true;
  }
  function vieni(e: Entita): boolean {
    const c = chiamati.get(e.id); if (!c || c.finoA <= m.ora || di.get(e.id)?.id !== c.gruppo) { chiamati.delete(e.id); return no(e, 'gruppo.invito_scaduto'); }
    if (e.morto) return no(e, 'morto'); if (impegnato(e)) return no(e, 'in_combattimento'); chiamati.delete(e.id); e.x = c.x; e.z = c.z; m.manda({ t: 'correggi', n: e.g!.n, x: e.x, z: e.z }, { solo: e.id }); return true;
  }
  const ricerca = creaRicerca(m, { membri: (e) => { const gr = di.get(e.id); return gr ? tutti(gr) : [e]; }, capo: (e) => { const gr = di.get(e.id); return !gr || gr.capo === e.id; }, posti: (e) => { const gr = di.get(e.id); return gr ? gr.membri.length + gr.assenti.length : 1; }, unisci });

  m.quando('morte', ({ chi }) => { if (chi.g) chi.g.gruppo.mortoA = m.ora; });
  m.quando('entrato', ({ chi }) => {
    if (!chi.g) return; chi.g.gruppo.entrato = m.ora;
    const chiave = chi.g.gruppo.rientro as string | undefined, ricordo = chi.g.gruppo.attesa as Ricordo | undefined; delete chi.g.gruppo.rientro; delete chi.g.gruppo.attesa; if (!chiave) return;
    for (const gr of gruppi.values()) {
      const k = gr.assenti.findIndex((a) => a.rientro === chiave && m.ora - a.da < RIENTRO); if (k < 0) continue;
      const [a] = gr.assenti.splice(k, 1); if (gr.membri.length >= G.massimoGiocatori) return;
      entra(gr, chi, a!.insieme || (ricordo?.insieme ?? 0) * 60); if (a!.capo && m.ora - a!.da < CAPO_ASSENTE) { passa(gr, chi.id); avvisa(gr); } return;
    }
    if (ricordo && ricordo.chiavi.includes(chiave) && m.adesso() - ricordo.da < RIENTRO) ritrova(chi, chiave, ricordo);
  });
  /** Il suo gruppo qui non c'è: la zona è ripartita da capo, o sono usciti tutti. Aspetta senza che si veda; appena torna un altro dello stesso gruppo si rimettono insieme, e gli altri hanno il posto tenuto come chi cade dalla linea (docs/01.3). */
  function ritrova(e: Entita, chiave: string, mio: Ricordo) {
    for (const g of m.giocatori.values()) {
      const suo = g.g!.gruppo.attesa as Ricordo | undefined, sua = g.g!.gruppo.rientro as string | undefined; if (g === e || !suo || !sua || di.has(g.id) || !suo.chiavi.includes(chiave) || !mio.chiavi.includes(sua)) continue;
      const da = m.ora - (m.adesso() - Math.max(mio.da, suo.da)), capo = (k: string) => k === mio.capo && m.ora - da < CAPO_ASSENTE, c = capo(chiave) ? e : g, altro = c === e ? g : e, gr: Gruppo = { id: ++ultimo, capo: c.id, modo: mio.modo, membri: [], firma: '', ruoli: new Map(), assenti: mio.chiavi.filter((k) => k !== chiave && k !== sua).map((k) => ({ rientro: k, da, insieme: 0, capo: capo(k) })) };
      gruppi.set(gr.id, gr); for (const x of [c, altro]) entra(gr, x, (x === e ? mio : suo).insieme * 60); return;
    }
    e.g!.gruppo.rientro = chiave; e.g!.gruppo.attesa = mio;
  }
  function ricordo(e: Entita): Ricordo | undefined {
    const gr = di.get(e.id); if (!gr) return e.g!.gruppo.attesa as Ricordo | undefined; const chiavi = [...tutti(gr).map((g) => g.g!.gruppo.rientro as string), ...gr.assenti.map((a) => a.rientro)];
    return { chiavi, capo: (m.giocatori.get(gr.capo)?.g!.gruppo.rientro as string | undefined) ?? '', modo: gr.modo, insieme: Math.floor((e.g!.gruppo.insieme ?? 0) / 60), da: Math.floor(m.adesso()) };
  }
  m.quando('uscito', ({ chi }) => {
    inviti.delete(chi.id); chiamati.delete(chi.id); const gr = di.get(chi.id); if (!gr || !chi.g) return;
    gr.assenti.push({ rientro: chi.g.gruppo.rientro, da: m.ora, insieme: chi.g.gruppo.insieme ?? 0, capo: gr.capo === chi.id });
    togli(gr, chi.id);
  });

  const premia = creaPremi(m, (g) => { const gr = di.get(g.id); return gr ? { membri: tutti(gr), modo: gr.modo, gruppo: gr.id } : { membri: [g], modo: 'equa', gruppo: null }; }, affiatamento, conta);

  return {
    membri: (e) => { const gr = di.get(e.id); return gr ? tutti(gr) : [e]; },
    vicini: (e) => { const gr = di.get(e.id); return gr ? tutti(gr).filter((g) => g === e || conta(g, e)) : [e]; },
    stesso: (a, b) => a === b || (di.has(a.id) && di.get(a.id) === di.get(b.id)),
    stato, premia, leggiTrattato: ruoli.leggi, ricordo, ricorda: (e, v, da) => { const r = leggiRicordo(v, da); if (r) e.g!.gruppo.attesa = r; },
    comando(e, c) {
      if (c.t === 'cerca') return ricerca.comando(e, c); if (c.t !== 'gruppo') return false;
      const gr = di.get(e.id);
      switch (c.azione) {
        case 'invita': return invita(e, c.chi);
        case 'accetta': return accetta(e, c.chi);
        case 'rifiuta': {
          const l = inviti.get(e.id) ?? [], via = c.chi === undefined ? l : l.filter((i) => i.da === c.chi);
          for (const i of via) { rifiuti.set(i.da + '>' + e.id, m.ora + DOPO_RIFIUTO); m.manda({ t: 'esito', op: 'gruppo', ok: false, motivo: 'gruppo.rifiutato', dati: { nome: e.nome } }, { solo: i.da }); }
          inviti.set(e.id, l.filter((i) => !via.includes(i))); return true;
        }
        case 'esci': if (!gr) return no(e, 'gruppo.nessun_gruppo'); togli(gr, e.id); return true;
        case 'vieni': return vieni(e);
      }
      if (!gr) return no(e, 'gruppo.nessun_gruppo');
      if (gr.capo !== e.id) return no(e, 'gruppo.non_capo');
      if (c.azione === 'modo') { if (c.modo !== 'equa' && c.modo !== 'livello') return no(e, 'gruppo.modo'); gr.modo = c.modo; avvisa(gr); return true; }
      if (c.azione === 'richiamo') return richiamo(e, gr);
      if (c.azione === 'ruolo') {
        const chi = c.chi !== undefined && gr.membri.includes(c.chi) ? m.giocatori.get(c.chi) : undefined; if (!chi || chi === e) return no(e, 'gruppo.nessuno');
        if (tutti(gr).some((g) => m.s.combattimento.inCombattimento(g))) return no(e, 'gruppo.in_combattimento');
        const motivo = ruoli.assegna(e, chi, c.ruolo ?? null, gr.ruoli); if (motivo) return no(e, motivo);
        ruoli.applica(tutti(gr), gr.capo, gr.ruoli); avvisa(gr); return true;
      }
      if (c.chi === undefined || !gr.membri.includes(c.chi) || c.chi === e.id) return no(e, 'gruppo.nessuno');
      if (c.azione === 'espelli') togli(gr, c.chi); else { passa(gr, c.chi); ruoli.applica(tutti(gr), gr.capo, gr.ruoli); avvisa(gr); }
      return true;
    },
    passo() {
      ricerca.passo();
      if (m.passo % 20) return;   // una volta al secondo
      for (const [k, fino] of rifiuti) if (fino <= m.ora) rifiuti.delete(k);
      for (const g of m.giocatori.values()) {
        const w = g.g!.gruppo, c = g.g!.stato.catena;
        if (w.x !== undefined && Math.hypot(g.x - w.x, g.z - w.z) > 0.5 && !g.morto) g.g!.ultimaAzione = m.ora;   // chi corre dritto non manda comandi nuovi
        w.x = g.x; w.z = g.z; if (w.attesa && m.adesso() - w.attesa.da >= RIENTRO) { delete w.attesa; delete w.rientro; }
        if (c && c.uccisioni > 0 && m.ora > c.scadeA) { c.uccisioni = 0; c.bonus = 0; m.sporca(g, 'catena'); }
      }
      for (const gr of [...gruppi.values()]) {
        gr.assenti = gr.assenti.filter((a) => m.ora - a.da < RIENTRO);
        if (gr.membri.length < 2 && !gr.assenti.length) { const solo = gr.membri[0]; if (solo !== undefined) togli(gr, solo); gruppi.delete(gr.id); continue; }
        const attivi = tutti(gr).filter(attivo);
        if (attivi.length >= 2) for (const g of attivi) g.g!.gruppo.insieme = (g.g!.gruppo.insieme ?? 0) + 1;
        if (gr.ruoli.size) ruoli.applica(tutti(gr), gr.capo, gr.ruoli);
        if (firma(gr) !== gr.firma) avvisa(gr);
      }
    },
  };
}
