// USARE gli oggetti: libri e gradi delle abilità, Pergamene (Incisione, Rinnovo, Ritorno), Incenso, tonici e infusi.
// Le regole stanno in dati/regole.json (abilita) e dati/oggetti.json (pergamene, consumabili).
import type { Oggetto, StatoAbilita } from '@vaelora/protocol';
import { DATI, incisioniDi, LACRIMA, oraItaliana, PROTEZIONI, RARITA, RINNOVI_PROTETTI, SALE, slug, voceCatalogo } from '@vaelora/shared';
import type { Comando, Entita, Mondo } from '../nucleo.ts';
import { lavoro } from '../combattimento/lavoro.ts';
import { type Borsa, conta, leva, origine } from './borsa.ts';
import { incisioneMedia, tiraIncisioni } from './bottino.ts';
import { type Esito, no, privato } from './privato.ts';
import { mostraFama } from './protezioni.ts';

const A = DATI.regole.abilita, G = A.gradi, P = A.pietraDelRicordo;
const ATTESA = A.lettura.attesaOrePerAbilita * 3600;
/** "10 letture riuscite di quell'abilità", "10 Pietre del Ricordo" */
const quanti = (come: string) => Number(/\d+/.exec(come)![0]);
const LIBRI = { C: { poi: 'B', servono: quanti(G.B.come), livello: G.B.livelloMinimo, riesce: A.lettura.riuscita.B }, B: { poi: 'A', servono: quanti(G.A.come), livello: G.A.livelloMinimo, riesce: A.lettura.riuscita.A } } as const;
const PIETRE_S = quanti(G.S.come);
/** "dopo 2 fallimenti di fila la successiva riesce sempre" */
const FALLITE_MASSIMO = Number(/\d+/.exec(P.protezione)![0]);
const pergamena = (nome: string) => DATI.oggetti.pergamene.find((p) => p.nome === nome)!;
const RIUSCITA_INCISIONE = pergamena("Pergamena dell'Incisione").riuscita;
const RITORNO = Number(/dopo (\d+) s/.exec(DATI.oggetti.consumabili.find((c) => c.nome === 'Pergamena del Ritorno')!.effetto)![1]);
/** cere per tenere ferme 0, 1 o 2 righe: "massimo 2, la seconda costa 3 cere" */
const CERE = [0, 1, 1 + Number(/costa (\d+) cere/.exec(pergamena('Cera del Sigillo').effetto)![1])];
/** "+8% velocità d'attacco, 15 minuti" -> nomi usati dal combattimento */
const STAT: Record<string, string> = { "velocità d'attacco": 'velocitaAttacco', corsa: 'corsa', difesa: 'difesa', attacco: 'attacco' };
const TONICI = new Map(DATI.oggetti.consumabili.flatMap((c) => {
  const x = /^\+(\d+)% (.+), (\d+) minuti$/.exec(c.effetto);
  return x && STAT[x[2]] ? [[slug(c.nome), { stat: { [STAT[x[2]]]: Number(x[1]) / 100 }, durata: Number(x[3]) * 60 }] as const] : [];
}));
/** "uno per tipo alla volta" (docs/06.7): tonico_del_vento -> tonico */
const famiglia = (id: string) => id.split('_')[0];

export function creaUso(m: Mondo) {
  /** ricopia nello stato visibile i passi fatti con i libri e l'attesa, questa sull'orologio di gioco */
  function mostraLibri(e: Entita, v: StatoAbilita) {
    const finoA = privato(e).letture?.[v.id] ?? 0, n = lavoro(e).libri[v.id] ?? 0;
    if (n) v.libri = n; else delete v.libri;
    if (finoA > m.adesso()) v.leggiA = m.ora + finoA - m.adesso(); else delete v.leggiA;
    m.sporca(e, 'abilita');
  }
  /** un gradino in più; al decimo si sale di grado */
  function avanza(e: Entita, v: StatoAbilita, servono: number, poi: 'B' | 'A' | 'S') {
    const libri = lavoro(e).libri; libri[v.id] = (libri[v.id] ?? 0) + 1;
    if (libri[v.id] >= servono) { libri[v.id] = 0; v.grado = poi; m.s.giocatore.ricalcola(e); }
  }
  /** chi è vicino vede com'è andata una lettura (docs/CONTRATTI.md, `lettura`). È un attimo: durata 0, così nessuno la tiene tra gli effetti accesi */
  const siVede = (e: Entita, grado: 'B' | 'A' | 'S', riuscito: boolean) => m.manda({ t: 'effetto', su: e.id, id: 'lettura', durata: 0, attivo: false, grado, riuscito }, { vicino: e });
  const abilita = (e: Entita, id: string | undefined) => e.g!.stato.abilita.find((a) => a.id === id && a.livello > 0);

  /** una lettura può fallire: il caso lo decide qui il generatore del mondo */
  function libro(e: Entita, o: Oggetto): Esito {
    const v = abilita(e, voceCatalogo(o.id).abilita), mio = privato(e); if (!v) return no('non_tua');
    const g = v.grado === 'C' || v.grado === 'B' ? LIBRI[v.grado] : null; if (!g) return no(v.grado ? 'massimo' : 'grado');
    if ((lavoro(e).libri[v.id] ?? 0) + 1 >= g.servono && e.g!.stato.livello < g.livello) return no('livello');   // l'ultimo libro aspetta il livello del grado
    const attese = (mio.letture ??= {});
    if ((attese[v.id] ?? 0) > m.adesso()) { if (!mio.incenso) return no('attesa'); delete mio.incenso; }
    attese[v.id] = m.adesso() + ATTESA;
    const riuscito = m.caso.prova(g.riesce); if (riuscito) avanza(e, v, g.servono, g.poi); mostraLibri(e, v); siVede(e, g.poi, riuscito);   // andata male: il libro e l'attesa vanno lo stesso, i passi restano (docs/03.3)
    return { ok: true, dati: { abilita: v.id, riuscito, libri: v.libri ?? 0, grado: v.grado } };
  }
  function ricordo(e: Entita, id: string | undefined): Esito {
    const st = e.g!.stato, v = abilita(e, id), mio = privato(e); if (!v) return no('non_tua');
    if (v.grado !== 'A') return no(v.grado === 'S' ? 'massimo' : 'grado'); if (st.livello < G.S.livelloMinimo) return no('livello');
    if ((st.fama ?? 0) < P.costoFama) return no('fama');
    st.fama = st.fama! - P.costoFama; mostraFama(e); m.sporca(e, 'fama');
    const fallite = (mio.ricordi ??= {}), riuscito = (fallite[v.id] ?? 0) >= FALLITE_MASSIMO || m.caso.prova(P.riuscita);
    fallite[v.id] = riuscito ? 0 : (fallite[v.id] ?? 0) + 1;
    if (riuscito) { avanza(e, v, PIETRE_S, 'S'); mostraLibri(e, v); } siVede(e, 'S', riuscito);
    return { ok: true, dati: { abilita: v.id, riuscito, libri: v.libri ?? 0, grado: v.grado } };
  }

  const inciso = (b: Borsa, su: number | undefined): Oggetto | string => {
    const o = su === undefined ? null : b[origine(b, su)];
    return !o || !voceCatalogo(o.id).posto ? 'bersaglio' : o.bloccato ? 'bloccato' : o;
  };
  const base = (tipo: string) => tipo.split(':')[0], ha = (l: readonly { tipo: string }[], tipo: string) => l.some((i) => base(i.tipo) === base(tipo));
  function incisione(e: Entita, su: number | undefined): Esito {
    const o = inciso(e.g!.stato.borsa, su), mio = privato(e); if (typeof o === 'string') return no(o);
    const gia = o.incisioni ?? []; if (gia.length >= RARITA.get(o.rarita)!.incisioniMassime || !Object.keys(incisioniDi(voceCatalogo(o.id).posto!)).some((t) => !ha(gia, t))) return no('piena');
    const [nuova] = m.s.missioni?.aperta(e, 'incidi') || m.caso.prova(RIUSCITA_INCISIONE) ? tiraIncisioni(o.id, o.rarita, o.livello, m.caso, 1, gia.map((i) => i.tipo)) : [];
    if (nuova) { o.incisioni = [...gia, nuova]; if (mio.rinnovo?.uid === o.uid) delete mio.rinnovo; m.s.missioni?.fatto(e, 'incidi', '*'); }   // un Rinnovo in sospeso la cancellerebbe
    return { ok: true, dati: { uid: o.uid, riuscito: !!nuova, incisioni: o.incisioni ?? [] } };
  }
  function rinnova(e: Entita, su: number | undefined, cere: readonly number[] = [], scelta?: string): Esito {
    const b = e.g!.stato.borsa, o = inciso(b, su); if (typeof o === 'string') return no(o);
    const vecchie = o.incisioni ?? []; if (!vecchie.length) return no('senza_incisioni');
    if (!Array.isArray(cere) || cere.length >= CERE.length || cere.length >= vecchie.length || new Set(cere).size !== cere.length || cere.some((i) => !vecchie[i]) || conta(b, 'cera_del_sigillo') < CERE[cere.length]) return no('cere');
    const ferme = cere.map((i) => vecchie[i]), fatti = o.rinnovi ?? 0, possibili = incisioniDi(voceCatalogo(o.id).posto!);
    // il trentesimo Rinnovo (e i successivi, finché non si usa il diritto) può avere una riga scelta: docs/06.5
    if (scelta !== undefined && (fatti < RINNOVI_PROTETTI - 1 || !Object.hasOwn(possibili, scelta) || ha(ferme, scelta))) return no('scelta');
    if (cere.length) leva(b, 'cera_del_sigillo', CERE[cere.length]);
    const altre = scelta === undefined ? [] : [incisioneMedia(scelta, possibili[scelta], o.rarita, o.livello)], mancano = () => vecchie.length - ferme.length - altre.length;
    altre.push(...tiraIncisioni(o.id, o.rarita, o.livello, m.caso, mancano(), [...ferme, ...altre].map((i) => i.tipo)));
    // con le Incisioni non ancora attive un pezzo può avere più righe di quante ne possano uscire: allora restano le sue, nessuna si perde
    for (const v of vecchie) if (mancano() > 0 && !ha([...ferme, ...altre], v.tipo)) altre.push(v);
    const nuove = vecchie.map((v, i) => ({ ...(cere.includes(i) ? v : altre.shift() ?? v) }));
    privato(e).rinnovo = { uid: o.uid, nuove }; if (scelta === undefined) o.rinnovi = fatti + 1; else delete o.rinnovi;
    return { ok: true, dati: { uid: o.uid, vecchie: vecchie.map((i) => ({ ...i })), nuove: nuove.map((i) => ({ ...i })) } };
  }
  function scegliRinnovo(e: Entita, nuove: boolean): Esito {
    const mio = privato(e), r = mio.rinnovo, st = e.g!.stato, o = r && [...st.borsa, ...Object.values(st.indossato)].find((x) => x?.uid === r.uid);
    if (!r || !o) return no('nessun_rinnovo');                       // se l'oggetto non è addosso si può scegliere quando torna
    delete mio.rinnovo;
    if (nuove) { o.incisioni = r.nuove; m.sporca(e, 'borsa', 'indossato'); m.s.giocatore.ricalcola(e); }
    return { ok: true, dati: { uid: o.uid, incisioni: (o.incisioni ?? []).map((i) => ({ ...i })) } };
  }

  function ritorno(e: Entita): Esito {
    if (m.s.canti.occupato(e)) return no('gia_attivo'); if (m.s.combattimento.inCombattimento(e)) return no('combattimento');
    const id = 'pergamena_del_ritorno';
    m.s.canti.inizia(e, { id: 'ritorno', op: 'usa', sec: RITORNO, vale: () => conta(e.g!.stato.borsa, id) > 0, fine() {
      leva(e.g!.stato.borsa, id, 1); m.sporca(e, 'borsa');
      const n = m.mappa.nascita; e.x = n.x; e.z = n.z; e.dir = n.dir; m.manda({ t: 'correggi', n: e.g!.n, x: e.x, z: e.z }, { solo: e.id });
    } });
    return { ok: true, dati: { attesa: RITORNO } };
  }
  /** in piedi si accende e vale alla prossima caduta contro un mostro; a terra ridà subito quello che si è appena perso (docs/02.5) */
  function lacrima(e: Entita): Esito {
    const st = e.g!.stato, l = lavoro(e); if (st.lacrima) return no('gia_attivo');
    if (!e.morto) { st.lacrima = true; m.sporca(e, 'lacrima'); return { ok: true, dati: { lacrima: true } }; }
    if (!l.eco?.adesso) return no('lacrima.niente'); const torna = l.eco.persa; st.esp += torna; l.eco = null; m.sporca(e, 'esp'); return { ok: true, dati: { torna } };
  }
  /** docs/11.6: riporta verso lo zero, mai oltre; uno per giorno italiano */
  function sale(e: Entita): Esito {
    const st = e.g!.stato, mio = privato(e), f = st.fama ?? 0, oggi = oraItaliana(m.adesso()).giorno; if (f >= 0) return no('sale.non_serve'); if (mio.sale === oggi) return no('sale.domani');
    mio.sale = oggi; const torna = Math.min(PROTEZIONI.sale.fama, -f); st.fama = f + torna; mostraFama(e); m.sporca(e, 'fama'); return { ok: true, dati: { torna } };
  }
  function tonico(e: Entita, id: string): Esito {
    const t = TONICI.get(id)!;
    for (const altro of TONICI.keys()) if (altro !== id && famiglia(altro) === famiglia(id)) m.s.combattimento.togliEffetto(e, altro);
    m.s.combattimento.effetto(e, { id, durata: t.durata, stat: { ...t.stat }, da: e });
    return { ok: true, dati: { id, durata: t.durata } };
  }

  /** docs/06.7. Non si consuma: si aspetta tra un soffio e l'altro */
  function corno(e: Entita): Esito {
    const K = DATI.regole.cornoDelBranco as { raggio: number | null; attesa: number | null }, mio = privato(e); if (K.raggio === null || K.attesa === null) return no('corno.spento');
    if ((mio.corno ?? 0) > m.adesso()) return no('corno.presto'); const quanti = m.s.mostri.raduna(e, K.raggio); if (!quanti) return no('corno.nessuno');
    mio.corno = m.adesso() + K.attesa; m.manda({ t: 'effetto', su: e.id, id: 'corno_del_branco', durata: 1, attivo: true }, { vicino: e }); return { ok: true, dati: { quanti } };
  }

  function usa(e: Entita, c: Extract<Comando, { t: 'usa' }>): Esito {
    const b = e.g!.stato.borsa, i = origine(b, c.casella), o = b[i]; if (!o) return no('vuota'); if (o.bloccato) return no('bloccato');
    if (e.morto && o.id !== LACRIMA) return no('morto'); const mio = privato(e); let r: Esito;
    if (voceCatalogo(o.id).abilita) r = libro(e, o);
    else if (TONICI.has(o.id)) r = tonico(e, o.id);
    else switch (o.id) {
      case 'pietra_del_ricordo': r = ricordo(e, c.abilita); break;
      case 'pergamena_dell_incisione': r = incisione(e, c.su); break;
      case 'pergamena_del_rinnovo': r = rinnova(e, c.su, c.cere, c.scelta); break;
      case 'incenso_della_mente_lucida': r = mio.incenso ? no('gia_attivo') : { ok: true }; mio.incenso = true; break;
      case 'pergamena_del_ritorno': return ritorno(e);               // si consuma all'arrivo
      case 'corno_del_branco': return corno(e);
      case LACRIMA: r = lacrima(e); break;
      case SALE: r = sale(e); break;
      case 'trattato_di_comando': r = m.s.gruppo.leggiTrattato(e); break;
      default: if (voceCatalogo(o.id).categoria === 'uovo' && m.s.famigli) { r = m.s.famigli.apri(e, o.id); break; } if (voceCatalogo(o.id).tipo !== 'piatto' || !m.s.mestieri) return no('non_usabile'); r = m.s.mestieri.mangia(e, o.id);
    }
    if (r.ok) { if (!--o.quanti) b[i] = null; m.sporca(e, 'borsa'); }
    return r;
  }
  /** al rientro: se l'orologio è ripartito da zero, l'attesa non supera mai quella piena */
  function rientra(e: Entita) {
    const attese = privato(e).letture ?? {}, ora = m.adesso();
    for (const k of Object.keys(attese)) { attese[k] = Math.min(attese[k], ora + ATTESA); if (attese[k] <= ora) delete attese[k]; }
    for (const v of e.g!.stato.abilita ?? []) if (v.libri || v.leggiA || lavoro(e).libri?.[v.id] || attese[v.id]) mostraLibri(e, v);
  }
  return { usa, scegliRinnovo, rientra };
}
