// FAMIGLI (docs/14.2): quello che segue il giocatore, che cosa fa, come cresce, la fusione. Non sono entità: stanno nella scheda del padrone, così mille persone con un famiglio costano come mille persone.
// Contro i giocatori non contano: in duello spariscono, e per un po' dopo uno scontro con un giocatore restano spenti del tutto.
import type { AspettoFamiglio, Evento, Famiglio, IdEntita, StatoFamigli } from '@vaelora/protocol';
import { DATI, esperienzaOra, MOSTRI, preventivoFusione, resaDi, SPECIE, specieUovo, stadioDi, type Utilita, utilitaDi } from '@vaelora/shared';
import { conti } from '../appunti.ts';
import { nomeValido } from '../codifica/comandi.ts';
import { lavoro } from '../combattimento/lavoro.ts';
import type { Comando, Entita, Mondo, SistemaFamigli } from '../nucleo.ts';
import { battezza, type Esito, no, unaVolta, vicinoA } from '../oggetti/privato.ts';
import { azzera, uovaDi, uovoPescato } from './uova.ts';

const D = DATI.famigli, S = D.scelti, METRI = D.utilita.raccolta.metri, RICCIO = 'riccio';
const SAGGIO = ['saggio'], ALLEVATRICE = ['allevatrice'];
/** ogni quanti passi si guarda se è cambiato qualcosa (duello, caduta, scontro con un giocatore) */ const CONTROLLO = 5;
/** la rete può far arrivare 'fondi' un filo prima dei due secondi pieni */ const RETE = 0.25;
/** s senza colpire: il danno raccolto e non ancora usato si perde */ const DIMENTICA = 6;

interface Attivo { e: Entita; f: Famiglio; resa: Partial<Record<Utilita, number>>; /** danno da fare ancora: su uno, e attorno. Sotto zero = l'ultima volta ha arrotondato in su */ uno: number; area: number; /** l'ultimo colpito dal padrone */ su: Entita | null; suA: number; attaccaA: number; raccoglieA: number; segnalaA: number; detto: string; stadio: 1 | 2 | 3 }
type C = Extract<Comando, { t: 'famiglio' }>;

export function creaFamigli(m: Mondo): SistemaFamigli {
  const attivi = new Map<IdEntita, Attivo>();
  /** ha cominciato a tenere premuto per fondere questi due */ const preme = new Map<IdEntita, { che: string; da: number }>();
  /** sta colpendo un famiglio: il suo danno non ne genera altro */ let suo = false;
  const di = (e: Entita): StatoFamigli => (e.g!.stato.famigli ??= { lista: [], falliti: [0, 0] });
  const trova = (e: Entita, uid: string | undefined) => e.g!.stato.famigli?.lista.find((f) => f.uid === uid);
  const manca = (ids: string[]) => !m.mappa.png.some((p) => ids.includes(p.id)), lontano = (e: Entita, ids: string[]) => !manca(ids) && !vicinoA(m, e, ids);
  const attorno = (e: Entita, ev: Omit<Extract<Evento, { t: 'famiglio' }>, 't' | 'chi'>) => m.manda({ t: 'famiglio', chi: e.id, ...ev }, { vicino: e });

  /** aiuta solo se il padrone è in piedi, non è in duello e non si è appena battuto con un giocatore */
  const spento = (e: Entita) => e.morto || m.ora - lavoro(e).ultimoPvp < S.pauraSecondi;
  const buono = (e: Entita) => { const a = attivi.get(e.id); return a && !spento(e) && !m.s.combattimento.inDuello(e) ? a : undefined; };

  /** quello che gli altri vedono; cambia l'oggetto solo se è cambiato qualcosa, e la vista se ne accorge */
  function mostra(a: Attivo) {
    const { e, f } = a; if (m.s.combattimento.inDuello(e)) { if (e.famiglio) e.famiglio = undefined; return; }
    const s = stadioDi(f.ore), paura = spento(e), v = e.famiglio; if (v && v.specie === f.specie && v.stadio === s && !!v.paura === paura && v.nome === f.nome && !v.segni === f.da.length < 2) return;
    const n: AspettoFamiglio = { specie: f.specie, stadio: s }; if (f.da.length > 1) n.segni = Object.keys(utilitaDi(f)); if (f.nome) n.nome = f.nome; if (paura) n.paura = true; e.famiglio = n;
  }
  function accendi(e: Entita, f: Famiglio) {
    spegni(e); const a: Attivo = { e, f, resa: resaDi(f), uno: 0, area: 0, su: null, suA: -99, attaccaA: 0, raccoglieA: 0, segnalaA: 0, detto: '', stadio: stadioDi(f.ore) };
    attivi.set(e.id, a); e.g!.stato.famiglio = { uid: f.uid, ore: f.ore }; m.sporca(e, 'famiglio'); mostra(a);
  }
  function spegni(e: Entita) {
    const a = attivi.get(e.id); attivi.delete(e.id); if (e.famiglio) e.famiglio = undefined; if (e.g!.stato.famiglio) { e.g!.stato.famiglio = null; m.sporca(e, 'famiglio', 'famigli'); }
    if (a?.detto) m.manda({ t: 'segnalati', cose: [] }, { solo: e.id });
  }
  function nuovo(e: Entita, specie: string): Famiglio {
    const f: Famiglio = { uid: battezza(e, m.s.oggetti.crea('scheggia_mistica'), m.caso).uid, specie, da: [specie], ore: 0 };   // il nome proprio si prende come per gli oggetti: mai due uguali
    di(e).lista.push(f); m.sporca(e, 'famigli'); if (!attivi.has(e.id)) accendi(e, f); attorno(e, { fa: 'schiude', specie }); return f;
  }
  const pieno = (e: Entita) => di(e).lista.length >= S.massimo;

  // ---------------------------------------------------------------- comandi
  /** un famiglio dato da una missione, senza uovo. Quelli legati si hanno una volta sola */
  function dai(e: Entita, specie: string): Esito {
    const s = SPECIE.get(specie); if (!s) return no('non_valida'); if (s.legato && di(e).lista.some((f) => f.specie === specie)) return no('famiglio.gia_riccio');
    if (pieno(e)) return no('famiglio.pieno'); return { ok: true, dati: { uid: nuovo(e, specie).uid, specie } };
  }
  /** Il primo lo dà il Saggio con la missione "Il primo famiglio" (con `dai`). Questo comando serve solo dove il Saggio non c'è ancora: lo si prende dalla finestra, come la Via senza il Maestro */
  const riccio = (e: Entita): Esito => (e.g!.stato.livello < D.dalLivello ? no('livello') : manca(SAGGIO) ? dai(e, RICCIO) : no('famiglio.dal_saggio'));
  function preventivo(e: Entita, c: C) { const st = e.g!.stato, a = trova(e, c.uid), b = trova(e, c.altro); return { a, b, p: preventivoFusione(a, b, st.livello, st.famigli?.falliti, st.famiglio?.uid) }; }
  function impedito(e: Entita, c: C): string | undefined {
    const { p } = preventivo(e, c); if (p.motivo) return p.motivo; if (c.aspetto !== c.uid && c.aspetto !== c.altro) return 'famiglio.due';
    return lontano(e, ALLEVATRICE) ? 'lontano' : m.s.combattimento.inCombattimento(e) || m.s.combattimento.inDuello(e) ? 'in_combattimento' : e.g!.stato.aurei < p.aurei ? 'aurei' : undefined;
  }
  const che = (c: C) => [c.uid, c.altro, c.aspetto].join('|');
  /** Tutto insieme: si pagano gli Aurei, i due spariscono e, se riesce, c'è quello nuovo. Niente a metà: se il server cade prima di salvare è come se non fosse mai successo. */
  function fondi(e: Entita, c: C): Esito {
    const h = preme.get(e.id); preme.delete(e.id); const motivo = impedito(e, c); if (motivo) return no(motivo);
    if (!h || h.che !== che(c) || m.ora - h.da < D.fusione.tieniSecondi - RETE) return no('famiglio.tieni');
    const st = di(e), { a, b, p } = preventivo(e, c), k = p.utilita - 2; if (!m.s.giocatore.aurei(e, -p.aurei)) return no('aurei');
    const riuscito = p.sicura || m.caso.prova(p.riuscita), resta = c.aspetto === a!.uid ? a! : b!, altro = resta === a ? b! : a!, persi = [a!, b!].map((f) => ({ uid: f.uid, specie: f.specie, ...(f.nome && { nome: f.nome }) }));
    st.lista = st.lista.filter((f) => f !== a && f !== b); st.falliti[k] = riuscito ? 0 : st.falliti[k]! + 1; m.sporca(e, 'famigli');
    if (!riuscito) { attorno(e, { fa: 'fallita' }); return { ok: true, dati: { riuscito, persi, aurei: p.aurei, falliti: st.falliti[k] } }; }
    const f: Famiglio = { uid: battezza(e, m.s.oggetti.crea('scheggia_mistica'), m.caso).uid, specie: resta.specie, da: [...resta.da, ...altro.da], ore: Math.min(a!.ore, b!.ore), ...(resta.nome && { nome: resta.nome }) };
    st.lista.push(f); attorno(e, { fa: 'fuso', specie: f.specie }); return { ok: true, dati: { riuscito, uid: f.uid, persi, aurei: p.aurei } };
  }
  function comando(e: Entita, c: C): Esito {
    if (c.azione === 'riccio') return riccio(e); if (c.azione === 'fondi') return fondi(e, c);
    if (c.azione === 'prepara') { const motivo = impedito(e, c); if (motivo) return no(motivo); preme.set(e.id, { che: che(c), da: m.ora }); return { ok: true }; }
    const f = trova(e, c.uid); if (!f) return no('famiglio.nessuno');
    if (c.azione === 'chiama') { if (m.s.combattimento.inCombattimento(e) || m.s.combattimento.inDuello(e)) return no('in_combattimento'); if (e.g!.stato.famiglio?.uid !== f.uid) accendi(e, f); return { ok: true }; }
    if (c.azione === 'congeda') { if (e.g!.stato.famiglio?.uid === f.uid) spegni(e); return { ok: true }; }
    if (c.azione === 'nome') { if (c.nome !== undefined && !nomeValido(c.nome)) return no('nome'); if (c.nome) f.nome = c.nome; else delete f.nome; }
    else if (c.azione === 'blocca') { if (c.si) f.bloccato = true; else delete f.bloccato; } else return no('non_valida');
    m.sporca(e, 'famigli'); const a = attivi.get(e.id); if (a) mostra(a); return { ok: true };
  }

  // ---------------------------------------------------------------- quello che fa
  m.quando('danno', ({ da, a, danno, riflesso }) => {
    if (!da.famiglio || a.g || suo || riflesso) return; const k = attivi.get(da.id); if (!k) return;
    k.su = a; k.suA = m.ora; if (k.resa.bersaglio) k.uno += danno * k.resa.bersaglio; if (k.resa.area) k.area += danno * k.resa.area;
  });
  /** Il danno promesso si raccoglie mentre il padrone colpisce e si dà tutto insieme: in tutto è sempre quella percentuale del suo, né più né meno */
  function morde(a: Attivo, t: Entita, quanto: number): number { suo = true; const d = m.s.combattimento.infliggi(a.e, t, { coeff: 0, tipo: 'dot', mossa: 'famiglio', fisso: quanto, esatto: true }); suo = false; return d; }
  function attacca(a: Attivo) {
    const { e } = a, vivo = (t: Entita | null | undefined): t is Entita => !!t && !t.morto && m.entita.get(t.id) === t && m.s.combattimento.nemici(e, t); if (m.ora - a.suA > DIMENTICA) { a.uno = a.area = 0; return; }
    if (a.uno >= 1) { const b = e.g!.bersaglio === null ? undefined : m.entita.get(e.g!.bersaglio), t = vivo(b) && !b.g && (b === a.su || b.m?.minaccia.has(e.id) || b.p?.danni.has(e.id)) ? b : a.su; if (vivo(t)) a.uno -= morde(a, t, a.uno); }
    if (a.area >= 1) {
      const presi = m.vicine(e.x, e.z, S.areaMetri, 'mostro', false, (t) => t.m!.minaccia.has(e.id)).filter(vivo); if (vivo(a.su) && !presi.includes(a.su)) presi.push(a.su);
      const n = Math.min(presi.length, Math.floor(a.area)), parte = a.area / Math.max(1, n); for (let i = 0; i < n; i++) a.area -= morde(a, presi[i]!, parte);
    }
  }
  function raccogli(a: Attivo) {
    const { e } = a; if (conti(e).velo) return;                              // sotto il Velo della Notte una cosa che sparisce da terra direbbe dov'è
    for (const b of m.vicine(e.x, e.z, METRI, 'bottino')) if (m.s.oggetti.prendi?.(e, b, METRI)) { attorno(e, { fa: 'raccoglie', x: b.x, z: b.z }); return; }
  }
  /** Pietre, vene, pesci e mostri con un nome */
  const conNome = (e: Entita) => ['elite', 'capo', 'boss_dungeon'].includes(MOSTRI.get(e.m?.dato ?? '')?.tipo ?? '');
  function segnala(a: Attivo) {
    const cose: Extract<Evento, { t: 'segnalati' }>['cose'] = [], { e } = a;
    if (!spento(e)) for (const t of m.vicine(e.x, e.z, S.segnalaMetri, undefined, false, (x) => x.tipo === 'pietra' || (x.tipo === 'png' && /^(vena|acqua)_/.test(x.modello)) || conNome(x)))
      cose.push({ cosa: t.tipo === 'pietra' ? 'pietra' : t.tipo === 'mostro' ? 'nome' : t.modello.startsWith('vena') ? 'vena' : 'pesci', x: Math.round(t.x), z: Math.round(t.z), ...(t.tipo !== 'png' && { nome: t.nome }) });
    const s = cose.length ? JSON.stringify(cose) : ''; if (s === a.detto) return; a.detto = s; m.manda({ t: 'segnalati', cose }, { solo: e.id });
  }

  m.quando('entrato', ({ chi }) => {
    const st = chi.g!.stato, l = st.famigli; if (!l) return; l.lista = l.lista.filter((f) => SPECIE.has(f.specie));
    const f = trova(chi, st.famiglio?.uid); if (f) { f.ore = Math.max(f.ore, st.famiglio!.ore); accendi(chi, f); } else if (st.famiglio) st.famiglio = null;
  });
  m.quando('uscito', ({ chi }) => { attivi.delete(chi.id); preme.delete(chi.id); });

  return {
    comando(e, c: Comando) { if (c.t !== 'famiglio') return false; unaVolta(m, e, c.op, () => comando(e, c)); return true; },
    dai,
    apri(e, id) {
      const s = specieUovo(id); if (!s) return no('non_usabile'); if (e.g!.stato.livello < s.livello) return no('livello'); if (pieno(e)) return no('famiglio.pieno');
      return { ok: true, dati: { uid: nuovo(e, s.id).uid, specie: s.id } };
    },
    vale: (e, u) => (e.famiglio ? buono(e)?.resa[u as Utilita] ?? 0 : 0),
    danno(e, a) { const r = buono(e)?.resa; return r ? (r.danno ?? 0) + (r.grossa && (a.tipo === 'pietra' || conNome(a)) ? r.grossa : 0) : 0; },
    cresce(e, esp) {
      const a = attivi.get(e.id); if (!a || !e.famiglio || spento(e) || a.stadio === 3 || !(esp > 0)) return;
      a.f.ore = Math.min(D.stadi[2]!.ore, Math.round((a.f.ore + esp / esperienzaOra(SPECIE.get(a.f.specie)!.livello)) * 1e5) / 1e5); e.g!.stato.famiglio = { uid: a.f.uid, ore: a.f.ore }; m.sporca(e, 'famiglio');
      const s = stadioDi(a.f.ore); if (s === a.stadio) return; a.stadio = s; a.resa = resaDi(a.f); mostra(a); m.sporca(e, 'famigli'); attorno(e, { fa: 'cresce' });
      m.manda({ t: 'annuncio', chiave: 'famiglio.cresciuto', valori: { nome: a.f.nome ?? SPECIE.get(a.f.specie)!.nome, stadio: D.stadi[s - 1]!.nome } }, { solo: e.id });
    },
    uova: (caduto, chi) => uovaDi(m, caduto, chi),
    pescato(e, canna) { const o = uovoPescato(m, e, canna); if (o && !m.s.oggetti.dai(e, o)) m.s.oggetti.lascia(e.x, e.z, [{ oggetto: o }], [e.id]); },
    avuto(e, id) { const s = specieUovo(id); if (s) azzera(e, s.id); },
    rientra(e) { const a = attivi.get(e.id); if (a) { a.detto = ''; a.segnalaA = 0; } },
    passo() {
      if (!attivi.size) return; const guarda = m.passo % CONTROLLO === 0;
      for (const a of attivi.values()) {
        if (guarda) mostra(a); const { resa, e } = a, serve = (a.uno >= 1 || a.area >= 1) && m.ora >= a.attaccaA, raccoglie = resa.raccolta !== undefined && m.ora >= a.raccoglieA, sente = resa.segnala !== undefined && m.ora >= a.segnalaA;
        if (!serve && !raccoglie && !sente) continue; if (sente) { a.segnalaA = m.ora + S.segnalaOgni; segnala(a); } if (!e.famiglio || spento(e)) { a.uno = a.area = 0; continue; }
        if (serve) { a.attaccaA = m.ora + S.attaccaOgni; attacca(a); } if (raccoglie) { a.raccoglieA = m.ora + S.raccoglieOgni; raccogli(a); }
      }
    },
  };
}
