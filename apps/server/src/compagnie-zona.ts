// Le Compagnie viste da una zona: chiede all'archivio (compagnie.ts), porta le notizie a chi gioca qui, e prende gli Aurei della fondazione. Non sa niente di Cloudflare.
import type { Comando, Evento, ModoGuerraCompagnie, Oggetto } from '@vaelora/protocol';
import { accesa, DATI, espDonabile, MOSTRI, oraItaliana, voceCatalogo } from '@vaelora/shared';
import { istanza, MAPPA_CAMPO, MAPPA_SALA } from '@vaelora/mappe';
import { copri } from '@vaelora/shared/src/parole.ts';
import type { Entita, IdEntita, Simulazione } from '@vaelora/sim';
import { copia, metti, origine } from '@vaelora/sim/src/oggetti/borsa.ts';
import { privato } from '@vaelora/sim/src/oggetti/privato.ts';
import { durataSfida } from '@vaelora/sim/src/guerra/sfida.ts';
import type { InsegnaSfida } from '@vaelora/sim/src/guerra/visita.ts';
import { chiave } from './altrove.ts';
import type { ChiCompagnia, Conteggio, Esito, EsitoCampo, EsitoCompagnia, Fondazione, NotiziaCompagnia, Passaggio, PortaCompagnie, VistaCompagnia } from './ambiente.ts';

/** quello che la zona ricorda di chi gioca */
export interface Socio { id: IdEntita; legato: boolean; mutoFino: number; /** gli Aurei sono usciti e la Compagnia non si sa ancora se c'è */ fondazione?: Fondazione; fondando?: boolean; /** l'ultimo stato mandato, e se l'archivio ha già risposto */ compagnia?: VistaCompagnia; chiedeA?: number; /** roba e Aurei in viaggio con la Compagnia */ passaggi?: Passaggio[]; /** gli id che sto già chiedendo */ passando?: Set<string> }
export interface OpzioniCompagnie<P extends Socio> { /** 'campo_compagnie/123' */ nome: string; /** quello che la zona deve ancora raccontare all'archivio, scritto nel suo database: com'è finita la guerra, che cosa hanno cacciato i membri */ carta(che: 'fine' | 'conta'): string | null; scriviCarta(che: 'fine' | 'conta', testo: string | null): void; /** l'ora in cui chiamarmi anche se intanto la zona non è più in memoria; null = non serve più */ sveglia(quando: number | null): void; archivio?(): PortaCompagnie; adesso(): number; sim(): Simulazione | null; persone(): Iterable<P>; qui(p: P): boolean; /** scrive adesso le schede legate */ scrivi(): void; ragione(p: P, che: string): void; esito(p: P, e: Esito, ricorda?: boolean): void }
const F = DATI.compagnie.fondazione, errore = (e: unknown) => { console.error('compagnie', e); }, /** se l'archivio non risponde si richiede, ma piano */ RICHIEDI_MS = 30_000, /** ogni quanto si racconta che cosa hanno cacciato i membri */ CONTA_MS = 60_000, /** quanto si aspetta al massimo prima di riprovare da spenti */ SVEGLIA_MS = 60_000;
/** roba e Aurei: prima si scrive nella scheda, poi si chiede */ const IN_VIAGGIO: Partial<Record<C['azione'], Passaggio['che']>> = { dona_esp: 'dona_esp', dona_aurei: 'dona_aurei', metti: 'metti', prendi: 'prendi', tesoro: 'tesoro' }, LETTURE = new Set(['stato', 'cerca', 'deposito', 'registro', 'diario']);
/** le azioni che scrivono parole per gli altri: chi è in silenzio non le fa */ const PAROLE = new Set(['prepara', 'messaggio', 'motto', 'vetrina', 'gradi']);

type C = Extract<Comando, { t: 'compagnia' }>;
/** dove si va: il campo di una guerra o la sala */ type Verso = { zona: string; squadra: 0 | 1; modo: ModoGuerraCompagnie; misura: number; /** secondi, orologio vero */ inizio: number; nomi: [InsegnaSfida, InsegnaSfida] } | { id: number; stanze: string[] };
export function creaCompagnieZona<P extends Socio>(o: OpzioniCompagnie<P>) {
  const entita = (p: P): Entita | undefined => (o.qui(p) ? o.sim()?.mondo.giocatori.get(p.id) : undefined), chi = (e: Entita): ChiCompagnia => ({ nome: e.nome, regno: e.regno!, livello: e.livello, classe: e.g!.stato.classe });
  const manda = (e: Entita, ev: Evento) => o.sim()?.mondo.manda(ev, { solo: e.id });
  /** l'esperienza che si può donare la sa solo la zona, che ha la scheda */
  function conDono(e: Entita, v: VistaCompagnia): VistaCompagnia { const s = v.mia?.seconda; if (!s?.dono) return v; const d = giornata(e); return { ...v, mia: { ...v.mia!, seconda: { ...s, dono: { ...s.dono, esp: e.livello >= DATI.regole.livelloMassimo ? 0 : Math.min(e.g!.stato.esp, espDonabile(d.esp, d.donata)) } } } }; }
  function giornata(e: Entita) { const p = privato(e), oggi = oraItaliana(o.adesso() / 1000).giorno; return p.dono?.giorno === oggi ? p.dono : (p.dono = { giorno: oggi, esp: 0, donata: 0 }); }
  /** lo stato più nuovo vince: due notizie possono arrivare in disordine */
  function prendi(p: P, v: VistaCompagnia) {
    const e = entita(p); if (!e || (p.compagnia && p.compagnia.n >= v.n)) return; p.compagnia = v; const m = v.mia, prima = JSON.stringify(e.compagnia ?? null);
    o.sim()!.compagnia(e.id, m && { id: m.id, sigla: m.sigla, stendardo: m.stendardo }); if (prima !== JSON.stringify(e.compagnia ?? null)) p.legato = true; manda(e, { t: 'compagnia', ...conDono(e, v) });
    const sala = o.sim()!.mondo.s.guerra?.sala; if (sala) { if (m?.id === qui) sala.stanze(m.seconda?.sala?.stanze ?? []); else sala.caccia(e); }   // cacciato, uscito o sciolta: la sala non è più sua
  }
  /** la sala in cui siamo, o NaN */ const qui = o.nome.startsWith(MAPPA_SALA + '/') ? +o.nome.split('/')[1]! : NaN; let corso: Promise<void> | null = null;
  /** Quello che resta da raccontare si racconta finché l'archivio non risponde: anche da spento, quando nessuno fa più battere la zona, e anche se la zona è uscita dalla memoria. La sveglia si mette solo se serve e si toglie appena non serve più. */
  let attesa = 1000, svegliaA: number | null = null; const sveglia = (q: number | null) => { if (q === null && svegliaA === null) return; svegliaA = q; o.sveglia(q); };
  /** una volta sola per volta: chi chiama intanto aspetta la stessa risposta */ const esito = (): Promise<void> => (corso ??= consegna().finally(() => { corso = null; }));
  async function consegna(): Promise<void> {
    const f = o.carta('fine'); if (f && o.archivio) { if (svegliaA === null) sveglia(o.adesso() + SVEGLIA_MS); try { await o.archivio().guerraFinita(o.nome, JSON.parse(f) as EsitoCampo); o.scriviCarta('fine', null); } catch (x) { errore(x); } }
    if (!o.sim()) await racconta();
    if (!o.carta('fine') && !(pacchi.length && !o.sim())) sveglia(null); else if (!o.sim()) sveglia(o.adesso() + (attesa = Math.min(attesa * 2, SVEGLIA_MS)));
  }
  /** Campo e sala: l'archivio ha detto di sì, si scrive il biglietto e si parte. */
  function parte(p: P, d: Verso, sala: boolean): string | null {
    const e = entita(p), M = o.sim()?.mondo; if (!e || !M) return 'riprova'; const v = puoPartire(e); if (v) return v; const canale = +(o.nome.split('/')[1] ?? 1), da = { x: e.x, z: e.z, canale }, s = 'zona' in d ? d : null, io = privato(e);
    if (s) { const q = io.visita?.id === s.zona.split('/')[1] ? io.visita.sfida : undefined; io.visita = { mappa: MAPPA_CAMPO, id: s.zona.split('/')[1]!, fino: s.inizio + durataSfida(s.modo, s.misura) + DATI.compagnie.seconda.guerre.fineSecondi, da, sfida: q ?? { inizio: s.inizio, squadra: s.squadra, modo: s.modo, misura: s.misura, nomi: s.nomi } }; }
    else io.visita = { mappa: MAPPA_SALA, id: String((d as { id: number }).id), fino: Number.MAX_SAFE_INTEGER, da, stanze: (d as { stanze: string[] }).stanze };
    M.annuncia('passa', { chi: e, verso: `${io.visita.mappa}/${io.visita.id}` }); return sala || s ? null : 'riprova';
  }
  function puoPartire(e: Entita) { const M = o.sim()!.mondo; return e.morto ? 'morto' : istanza(o.nome.split('/')[0]!) ? 'compagnia.prima_esci' : M.s.combattimento.inCombattimento(e) ? 'in_combattimento' : null; }
  async function chiedi(p: P, nato = false) { const e = entita(p); if (!e || !o.archivio) return; p.chiedeA = o.adesso(); try { prendi(p, await o.archivio().entra(chi(e), nato)); } catch (x) { errore(x); } }

  /** Gli Aurei sono già usciti e scritti con questo id. O la Compagnia nasce, o tornano indietro; se l'archivio non risponde si richiede con lo stesso id. */
  async function concludi(p: P) {
    let e = entita(p); const f = p.fondazione; if (!e || !f || p.fondando || !o.archivio) return; p.fondando = true;
    try {
      const r = await o.archivio().fonda(chi(e), f.id); e = entita(p); if (!e || p.fondazione !== f) return; p.fondazione = undefined; p.legato = true;
      if (r.ok) o.ragione(p, 'fonda compagnia'); else { o.sim()!.mondo.s.giocatore.aurei(e, f.costo); o.ragione(p, 'compagnia, indietro'); } o.scrivi(); o.esito(p, { t: 'esito', op: f.op, ok: r.ok, ...(!r.ok && { motivo: r.motivo }) }); void chiedi(p);
    } catch (x) { errore(x); } finally { p.fondando = false; }
  }
  // ---- roba e Aurei con la Compagnia (compagnie-seconda.ts)
  /** la roba si muove solo in un posto tranquillo: villaggi e sala */ const alSicuro = (e: Entita) => { const m = o.sim()!.mondo; return m.mappa.sicure.some((z) => Math.hypot(z.x - e.x, z.z - e.z) <= z.raggio) && !m.s.combattimento.inCombattimento(e); };
  const gira = new Map<number, Conteggio>(); let ridando = false, contatoA = 0, contando: Promise<void> | null = null;
  /** Quello che è già partito, o sta per partire. Ogni pacco ha un numero che cresce sempre: se si perde la risposta si rimanda uguale, e l'archivio lo conta una volta sola. */
  const pacchi = JSON.parse(o.carta('conta') ?? '[]') as { n: number; l: [number, Conteggio][] }[]; let scritti = pacchi.length > 0;
  /** quello che esce o si chiede, scritto nella scheda prima di ogni altra cosa. Una stringa = perché no */
  function prepara(p: P, e: Entita, c: C): Passaggio | string {
    const che = IN_VIAGGIO[c.azione]!, st = e.g!.stato, mia = p.compagnia?.mia, s = mia?.seconda, G = o.sim()!.mondo.s.giocatore; if (!mia) return 'compagnia.nessuna'; if (!s) return 'compagnia.spenta'; if (e.morto) return 'morto'; const x: Passaggio = { id: crypto.randomUUID(), op: c.op, compagnia: mia.id, che, quanti: c.quanti ?? 0, livello: e.livello };
    if (che !== 'dona_esp' && !alSicuro(e)) return 'compagnia.non_qui'; if ((p.passaggi?.length ?? 0) >= 20) return 'compagnia.aspetta';
    switch (che) {
      case 'dona_esp': { const d = giornata(e), massimo = Math.min(st.esp, espDonabile(d.esp, d.donata)); if (!s.livelli) return 'compagnia.spenta'; if (e.livello >= DATI.regole.livelloMassimo || !massimo) return 'compagnia.dono_finito'; if (x.quanti < 1 || x.quanti > massimo) return 'compagnia.dono_troppo'; st.esp -= x.quanti; d.donata += x.quanti; o.sim()!.mondo.sporca(e, 'esp'); break; }
      case 'dona_aurei': if (x.quanti < 1) return 'non_valida'; if (!G.aurei(e, -x.quanti)) return 'aurei'; break;
      case 'tesoro': if (x.quanti < 1) return 'non_valida'; break;
      case 'metti': { const b = st.borsa, i = origine(b, c.casella ?? -1), v = b[i]; if (!v) return 'vuota'; if (v.bloccato) return 'bloccato'; if (voceCatalogo(v.id).tipo === 'ricerca') return 'compagnia.non_si_mette'; const n = c.quanti ?? v.quanti; if (n < 1 || n > v.quanti) return 'non_valida'; x.oggetto = copia(v); x.oggetto.quanti = x.quanti = n; if (n === v.quanti) b[i] = null; else { v.quanti -= n; x.oggetto.uid = 'dep-' + x.id; } o.sim()!.mondo.sporca(e, 'borsa'); break; }
      case 'prendi': if (!c.uid || x.quanti < 1) return 'non_valida'; x.uid = c.uid; break;
    }
    return x;
  }
  const scrivi = (p: P, che: string) => { p.legato = true; o.ragione(p, che); o.scrivi(); };
  const via = (p: P, x: Passaggio) => { p.passaggi = p.passaggi!.filter((y) => y !== x); if (!p.passaggi.length) p.passaggi = undefined; };
  /** Chiede con l'id che è già scritto. Se la zona è caduta, o la risposta si è persa, si rifà uguale. */
  async function porta(p: P, x: Passaggio) {
    if (!o.archivio || p.passando?.has(x.id)) return; const passando = (p.passando ??= new Set()); passando.add(x.id);
    try {
      let e = entita(p); if (!e) return; let r: EsitoCompagnia & { vista?: VistaCompagnia } = { ok: true }; const dopo = !!x.arrivato; if (!dopo) { r = await o.archivio().passa(chi(e), x); e = entita(p); if (!e || !p.passaggi?.includes(x)) return; }
      const st = e.g!.stato, M = o.sim()!.mondo, G = M.s.giocatore, dati = r.dati as { oggetto?: Oggetto } | undefined;
      /** entra in borsa, o resta suo in attesa di un posto */ const consegna = (y: Oggetto) => { if (!metti(st.borsa, copia(y))) return false; M.sporca(e!, 'borsa'); return true; };
      if (dopo || (r.ok && x.che === 'prendi') || (!r.ok && x.che === 'metti')) { x.oggetto = dati?.oggetto ?? x.oggetto; if (!consegna(x.oggetto!)) { if (!dopo) { x.arrivato = true; scrivi(p, 'compagnia, in arrivo'); void o.archivio().chiuso([x.id]).catch(errore); o.esito(p, { t: 'esito', op: x.op, ok: r.ok, ...(!r.ok && { motivo: r.motivo }), dati: { attende: true } }); } return; } }
      else if (r.ok && x.che === 'tesoro') G.aurei(e, x.quanti); else if (!r.ok && x.che === 'dona_aurei') G.aurei(e, x.quanti);
      else if (!r.ok && x.che === 'dona_esp') { giornata(e).donata = Math.max(0, giornata(e).donata - x.quanti); ridando = true; try { G.esperienza(e, x.quanti); } finally { ridando = false; } }
      if (r.ok && x.che === 'metti') { const io = privato(e); if (io.rinnovo && io.rinnovo.uid === x.oggetto?.uid) delete io.rinnovo; }   // come lo scambio e la bancarella: ripreso dopo, le scelte vecchie cancellerebbero quelle nuove
      via(p, x); scrivi(p, 'compagnia:' + x.che + (r.ok ? '' : ', indietro')); if (dopo) M.manda({ t: 'annuncio', chiave: 'compagnia.arrivata' }, { solo: p.id }); else { void o.archivio().chiuso([x.id]).catch(errore); o.esito(p, { t: 'esito', op: x.op, ok: r.ok, ...(r.motivo && { motivo: r.motivo }), ...(r.ok && x.che !== 'metti' && r.dati !== undefined && { dati: r.dati }) }); if (r.vista) prendi(p, r.vista); }
    } catch (y) { errore(y); } finally { passando.delete(x.id); }
  }
  /** Le missioni della settimana: una caccia di gruppo conta una volta sola per Compagnia. */
  function segui(s: Simulazione) {
    const visti = new Map<number, number>(), di = (e: Entita) => { const id = e.compagnia!.id; let q = gira.get(id); if (!q) gira.set(id, (q = { mostri: 0, pietre: 0, elite: 0, chi: [] })); return q; };
    s.mondo.quando('esperienza', ({ chi: e, quanta }) => { if (ridando || !e.compagnia || !accesa('livelli')) return; giornata(e).esp += quanta; const q = di(e), k = chiave(e.nome); if (!q.chi.includes(k)) q.chi.push(k); });
    s.mondo.quando('abbattuto', ({ chi: e, cosa }) => { if (!e.compagnia || !accesa('livelli') || visti.get(e.compagnia.id) === cosa.id) return; visti.set(e.compagnia.id, cosa.id); const q = di(e), tipo = MOSTRI.get(cosa.m?.dato ?? '')?.tipo; if (cosa.tipo === 'pietra') q.pietre++; else { q.mostri++; if (tipo === 'elite' || tipo === 'capo' || tipo === 'boss_dungeon') q.elite++; } });
  }
  let ultimo = pacchi.at(-1)?.n ?? 0;
  /** il conteggio nuovo aspetta che sia arrivato quello di prima, così in attesa ce n'è uno solo; da spenta parte tutto */
  function racconta(): Promise<void> {
    if (!o.archivio) return Promise.resolve(); if (gira.size && (!pacchi.length || !o.sim())) { pacchi.push({ n: (ultimo = Math.max(ultimo + 1, o.adesso())), l: [...gira] }); gira.clear(); if (scritti) o.scriviCarta('conta', JSON.stringify(pacchi)); } if (!pacchi.length) return contando ?? Promise.resolve(); return (contando ??= spedisce().finally(() => { contando = null; }));
  }
  async function spedisce() {
    contatoA = o.adesso(); try { while (pacchi.length) { await o.archivio!().conta(pacchi[0]!.l, { zona: o.nome, n: pacchi[0]!.n }); pacchi.shift(); if (scritti) { scritti = pacchi.length > 0; o.scriviCarta('conta', scritti ? JSON.stringify(pacchi) : null); } } }
    catch (x) { errore(x); scritti = true; o.scriviCarta('conta', JSON.stringify(pacchi)); }   // si scrive solo se non è andata: di solito non costa niente
  }

  async function esegui(p: P, c: Extract<Comando, { t: 'compagnia' }>) {
    const e = entita(p)!, risponde = (r: EsitoCompagnia, ricorda = true) => o.esito(p, { t: 'esito', op: c.op, ok: r.ok, ...(r.motivo && { motivo: r.motivo }), ...(r.dati !== undefined && { dati: r.dati }) }, ricorda), fonda = c.azione === 'prepara' || c.azione === 'fonda';
    if (PAROLE.has(c.azione) && p.mutoFino > o.adesso()) return risponde({ ok: false, motivo: 'compagnia.muto' }); if (fonda && e.livello < F.livello) return risponde({ ok: false, motivo: 'compagnia.livello', dati: { n: F.livello } });
    if (c.azione === 'fonda' && (p.fondazione || e.g!.stato.aurei < F.costo)) return risponde({ ok: false, motivo: p.fondazione ? 'riprova' : 'aurei' });
    if (IN_VIAGGIO[c.azione]) { const x = prepara(p, e, c); if (typeof x === 'string') return risponde({ ok: false, motivo: x }); (p.passaggi ??= []).push(x); scrivi(p, 'compagnia, in viaggio:' + x.che); return porta(p, x); }
    if (c.azione === 'campo' || c.azione === 'sala') { const no = puoPartire(e); if (no) return risponde({ ok: false, motivo: no }); }
    if (c.azione !== 'cerca' && c.testo) c.testo = copri(c.testo); if (c.vetrina) c.vetrina.testo = copri(c.vetrina.testo);
    try {
      const { vista, ...r } = await o.archivio!().comando(chi(e), c); if (!o.qui(p)) return; if (vista) prendi(p, vista); if (r.ok && (c.azione === 'campo' || c.azione === 'sala')) { const no = parte(p, r.dati as Verso, c.azione === 'sala'); return risponde(no ? { ok: false, motivo: no } : { ok: true }); } if (c.azione !== 'fonda' || !r.ok) return risponde(r, !LETTURE.has(c.azione));
      const ora = entita(p); if (!ora || p.fondazione || ora.g!.stato.aurei < F.costo) return risponde({ ok: false, motivo: p.fondazione ? 'riprova' : 'aurei' });
      o.sim()!.mondo.s.giocatore.aurei(ora, -F.costo); p.fondazione = { id: crypto.randomUUID(), op: c.op, costo: F.costo }; p.legato = true; o.ragione(p, 'fondazione'); o.scrivi(); await concludi(p);
    } catch (x) { errore(x); risponde({ ok: false, motivo: 'riprova' }, false); }
  }
  return {
    segui, esito, /** la sveglia è suonata: da qui in poi non c'è più */ suona: () => { if (!corso) svegliaA = null; return esito(); },
    /** dopo che le altre zone sanno che è qui: una notizia di adesso lo trova */ entrato: (p: P, nato: boolean) => { void chiedi(p, nato).then(() => { for (const x of p.passaggi ?? []) void porta(p, x); return concludi(p); }); },
    /** con il personaggio già fuori dal mondo */ uscito(e: Entita) { if (e.compagnia && o.archivio) void o.archivio().esce(e.nome, e.livello).catch(errore); },
    /** il client è ripartito da capo */ rientra(p: P) { const e = entita(p); if (e && p.compagnia) manda(e, { t: 'compagnia', ...conDono(e, p.compagnia) }); },
    /** true = ci pensa lei */
    comando(p: P, c: Comando): boolean {
      if (!o.archivio) return false; if (c.t === 'compagnia') { void esegui(p, c); return true; } if (c.t !== 'chat' || c.canale !== 'compagnia') return false;
      const e = entita(p); if (!e || !c.testo.trim()) return true; const s = o.sim()!.mondo.s.sociale!, m = c.mostra && c.mostra.cosa !== 'gruppo' ? s.mostra(e, c.mostra).mostra : undefined, no = (motivo: string) => { const x = entita(p); if (x) manda(x, { t: 'esito', op: 'chat', ok: false, motivo }); };
      if (!e.compagnia && p.compagnia) no('compagnia.nessuna'); else void o.archivio().parla(e.nome, e.regno!, c.testo.slice(0, 200), m).then((r) => { if (!r.ok) no(r.motivo ?? 'riprova'); }).catch((x) => { errore(x); no('riprova'); }); return true;
    },
    arriva(l: NotiziaCompagnia[]) {
      const s = o.sim(); if (!s) return; const qui = new Map<string, P>(); for (const p of o.persone()) { const e = entita(p); if (e) qui.set(chiave(e.nome), p); }
      for (const n of l) for (const k of n.a) {
        const p = qui.get(k), e = p && entita(p); if (!p || !e) continue; if (n.vista) prendi(p, n.vista); if (n.detto) manda(e, { t: 'annuncio', ...n.detto });
        if (n.chat) manda(e, { t: 'chat', canale: 'compagnia', da: n.chat.da, testo: n.chat.testo, ora: s.mondo.ora, ...(n.chat.mostra && { mostra: n.chat.mostra }) });
      }
      if ([...qui.values()].some((p) => p.legato)) o.scrivi();
    },
    /** questa persona, che gioca qui, vuole inviti da `da`? */
    accetta(a: string, da: string): boolean { const s = o.sim(); if (s) for (const g of s.mondo.giocatori.values()) if (chiave(g.nome) === a) return s.mondo.s.sociale!.accetta(g, { nome: da } as Entita, 'compagnia'); return false; },
    /** ogni pochi secondi: le fondazioni rimaste a metà, e chi non ha ancora avuto risposta */
    batte() { void esito(); if ((gira.size || pacchi.length) && o.adesso() - contatoA > CONTA_MS) void racconta(); for (const p of o.persone()) for (const x of p.passaggi ?? []) void porta(p, x); for (const p of o.persone()) if (p.fondazione) void concludi(p); else if (!p.compagnia && o.archivio && p.chiedeA !== undefined && o.adesso() - p.chiedeA > RICHIEDI_MS) void chiedi(p); },
  };
}
