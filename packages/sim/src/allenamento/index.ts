// LA SALA D'ALLENAMENTO (docs/03.2, docs/29 riga 25): chi parla col Maestro delle Vie si allena nel cortile dei manichini, con le sue abilità o provando una Via intera al livello 10.
// Le abilità di prova sono in prestito: quelle vere stanno da parte, tornano alla fine com'erano, e nel salvataggio ci vanno sempre e solo loro.
import { ALLENAMENTO as A, cortileDi, curvaDi, LIVELLO_ALLENAMENTO, type Cortile } from '@vaelora/shared';
import type { Comando, StatoGiocatore } from '@vaelora/protocol';
import { ABILITA, abilitaDi } from '../combattimento/interprete.ts';
import { lavoro } from '../combattimento/lavoro.ts';
import type { Effetto, Entita, Mondo, SistemaAllenamento } from '../nucleo.ts';
import { type Esito, no, unaVolta, vicinoA } from '../oggetti/privato.ts';

const MAESTRO = 'maestro_vie', CASELLE = 6;
/** quello che si può fare senza smettere: muoversi, colpire, parlare, cambiarsi. Tutto il resto riguarda il personaggio vero, e prima lo si restituisce */
const RESTA = new Set<Comando['t']>(['muovi', 'attacca', 'abilita', 'schiva', 'bersaglio', 'pozione', 'indossa', 'togli', 'gesto', 'osserva', 'gruppo', 'eco', 'ignora', 'amico', 'autopozioni', 'veloce', 'blocca', 'raccogli', 'barra', 'assente', 'segnala', 'richieste']), /** con le proprie abilità si può anche migliorarle e riprovarle subito */ MIGLIORA = new Set<Comando['t']>(['impara', 'caratteristica', 'variante']);
interface Vere { via: string | null; abilita: StatoGiocatore['abilita']; barra: StatoGiocatore['barra']; cariche: ReturnType<typeof lavoro>['cariche'] }
interface Seduta { e: Entita; /** la Via in prova; niente = si allena con le sue */ via?: string; vere?: Vere; manichini: Entita[]; /** quando finisce; prima di arrivare al cortile, entro quando bisogna esserci */ finoA: number; arrivato: boolean; /** ultima volta nel cortile */ qui: number; prima: Set<Effetto> }

export function creaAllenamento(m: Mondo): SistemaAllenamento {
  const sedute = new Map<number, Seduta>(), cortile = (): Cortile | undefined => cortileDi(m.mappa), dentro = (e: Entita, c: Cortile, entro = c.centro.raggio) => Math.hypot(e.x - c.centro.x, e.z - c.centro.z) <= entro;
  const dillo = (s: Seduta) => m.manda({ t: 'allenamento', attivo: true, finoA: s.finoA, arrivato: s.arrivato, manichini: s.manichini.map((x) => x.id), centro: cortile()!.centro, ...(s.via && { via: s.via }) }, { solo: s.e.id });
  /** scambia abilità, barra e Via tenute da parte con quelle in uso; rifatto, torna com'era */
  function scambia(s: Seduta) { const st = s.e.g!.stato, l = lavoro(s.e), v = s.vere!, ora: Vere = { via: st.via, abilita: st.abilita, barra: st.barra, cariche: l.cariche }; st.via = v.via; st.abilita = v.abilita; st.barra = v.barra; l.cariche = v.cariche; s.vere = ora; }

  function entra(e: Entita, via: string | undefined): Esito {
    const c = cortile(), st = e.g!.stato; if (!c) return no('allenamento.chiusa'); if (e.morto) return no('morto'); if (st.livello < LIVELLO_ALLENAMENTO) return no('livello'); if (e.sella) return no('sella.scendi');
    if (sedute.has(e.id)) finisce(sedute.get(e.id)!, 'fine'); if (!vicinoA(m, e, [MAESTRO]) && !dentro(e, c)) return no('lontano'); if (m.s.combattimento.inCombattimento(e) && !dentro(e, c)) return no('in_combattimento');
    const tutte = abilitaDi(st.classe, via ?? null); if (via !== undefined && !tutte.some((a) => a.via === via)) return no('non_tua');
    const s: Seduta = { e, manichini: [], finoA: m.ora + A.arrivo, arrivato: false, qui: m.ora, prima: new Set(e.effetti), ...(via && { via }) };
    if (via) {
      const base = st.abilita.filter((v) => !ABILITA.get(v.id)?.via), sue = tutte.filter((a) => a.via).map((a) => { const mia = st.abilita.find((v) => v.id === a.id); return mia && (mia.grado || mia.livello >= A.livello) ? { ...mia, prontaA: 0 } : { id: a.id, livello: A.livello, grado: null, prontaA: 0, ricarica: a.ricarica, mana: a.mana }; });
      const id = [...base, ...sue].map((v) => v.id); s.vere = { via, abilita: [...base.map((v) => ({ ...v, prontaA: 0 })), ...sue], barra: Array.from({ length: CASELLE }, (_, i) => id[i] ?? null), cariche: {} }; scambia(s); m.s.giocatore.ricalcola(e); m.sporca(e, 'via', 'abilita', 'barra');
    }
    const k = curvaDi(st.livello).mostro, vita = Math.round(k.vita * A.vita);
    for (const p of c.manichini) s.manichini.push(m.aggiungi({ tipo: 'mostro', modello: 'manichino_prova', nome: 'png.manichino', livello: st.livello, x: p.x, z: p.z, dir: Math.atan2(c.centro.x - 6 - p.x, c.centro.z + 6 - p.z), raggio: 0.4, vita, vitaMax: vita, difesa: k.difesa, visibileA: [e.id], finto: e.id, m: { dato: 'manichino_prova', branco: 0, casa: { x: p.x, z: p.z }, danni: new Map(), minaccia: new Map(), moltEsp: 0, ia: {} } }));
    e.prova = true; sedute.set(e.id, s); arriva(s); dillo(s); return { ok: true };
  }
  /** il tempo conta da quando si mette piede nel cortile */
  function arriva(s: Seduta) { if (!s.arrivato && dentro(s.e, cortile()!, A.cuore)) { s.arrivato = true; s.finoA = m.ora + (s.via ? A.secondi : A.secondiMie); return true; } return false; }
  function finisce(s: Seduta, perche: 'fine' | 'tempo' | 'uscito') {
    const { e } = s; sedute.delete(e.id); e.prova = undefined; for (const x of s.manichini) if (m.entita.get(x.id) === x) m.togli(x.id, 'uscito'); if (e.g!.bersaglio !== null && s.manichini.some((x) => x.id === e.g!.bersaglio)) e.g!.bersaglio = null;
    /* quello che le abilità hanno acceso qui dentro non esce dal cortile */ for (const f of [...e.effetti]) if (!s.prima.has(f) && f.da === e.id && ABILITA.has(f.id)) m.s.combattimento.togliEffetto(e, f.id);
    if (s.vere) { scambia(s); m.s.giocatore.imparaBase?.(e); m.s.giocatore.ricalcola(e); m.sporca(e, 'via', 'abilita', 'barra'); } m.manda({ t: 'allenamento', attivo: false, perche }, { solo: e.id });
  }
  m.quando('esce', ({ chi }) => { const s = sedute.get(chi.id); if (s) finisce(s, 'uscito'); });
  m.quando('morte', ({ chi }) => { const s = sedute.get(chi.id); if (s) finisce(s, 'uscito'); });

  /* chi viene colpito davvero smette: non ci si allena in mezzo a uno scontro, e le armi in prestito non servono a difendersi */ m.quando('danno', ({ a, da }) => { const s = sedute.get(a.id); if (s && da !== a) finisce(s, 'uscito'); });

  return {
    comando(e, c) {
      if (c.t === 'allenamento') { unaVolta(m, e, c.op, () => { if (c.azione === 'entra') return entra(e, c.via); const s = sedute.get(e.id); if (!s) return no('allenamento.non_dentro'); finisce(s, 'fine'); return { ok: true }; }); return true; }
      const s = sedute.get(e.id); if (s && !RESTA.has(c.t) && !(!s.vere && MIGLIORA.has(c.t))) finisce(s, 'fine'); return false;
    },
    passo() {
      for (const s of sedute.values()) {
        for (const x of s.manichini) { x.vita = x.vitaMax; x.m!.danni.clear(); if (x.azioneFinoA && m.ora >= x.azioneFinoA) { x.azioneFinoA = 0; x.azione = 'fermo'; } }
        if (arriva(s)) dillo(s); if (m.ora >= s.finoA) finisce(s, s.arrivato ? 'tempo' : 'uscito'); else if (!s.arrivato || dentro(s.e, cortile()!)) s.qui = m.ora; else if (m.ora - s.qui > A.fuori) finisce(s, 'uscito');
      }
    },
    comePrima(e, f) { const s = sedute.get(e.id); if (!s) return f(); const effetti = e.effetti; e.effetti = effetti.filter((x) => s.prima.has(x) || x.da !== e.id || !ABILITA.has(x.id)); if (s.vere) scambia(s); try { return f(); } finally { if (s.vere) scambia(s); e.effetti = effetti; } },
    rientra(e) { const s = sedute.get(e.id); if (s) dillo(s); },
  };
}
