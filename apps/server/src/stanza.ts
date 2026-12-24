// Una zona accesa: la simulazione, chi è collegato, il ritmo, i salvataggi, i limiti. Non sa niente di Cloudflare, così si prova da sola.
import { PASSO, type Comando } from '@vaelora/protocol';
import { caricaMappa } from '@vaelora/mappe';
import { creaSimulazione, type IdEntita, type Simulazione } from '@vaelora/sim';
import { BATTITO, chiavePersonaggio, CHIUSURA, creaCodificatore, creaGuardiano, leggiComando, MASSIMO_COMANDO } from '@vaelora/sim/src/codifica/index.ts';
import { CAMBIO_MS, type Cessione, type Esito, type Perche, type PortaConto, type Scheda } from './ambiente.ts';

/** Il timer scatta ogni 100 ms e fa due passi insieme: metà dei risvegli, stesso risultato (docs/31, regola 3). */
const TIMER_MS = 100, PASSO_MS = PASSO * 1000;
/** Oltre questo ritardo il tempo si perde invece di accumularsi (docs/21.3). */
const RECUPERO = 6;
const SALVA_OGNI_MS = 60_000, SALVA_MINIMO_MS = 1000;
/** Chi perde la linea resta nel mondo questi millisecondi: niente fughe staccando la rete (docs/21.8). */
const RESTA_MS = 30_000;
/** docs/21.11: ritmo dei messaggi. */
const MESSAGGI_AL_SECONDO = 40, SCORTA = 60, CATTIVI_MASSIMI = 20, ECCESSO_MASSIMO = 200;
/** Operazioni economiche: 4 al secondo di media, con una scorta per chi vende in fretta mezza borsa. */
const OPERAZIONI_AL_SECONDO = 4, SCORTA_OPERAZIONI = 12;
const CHAT_MS: Record<string, number> = { regno: 15_000, commercio: 15_000 }, CHAT_BASE_MS = 1500;
/** Chi apre il collegamento ha questo tempo per entrare; quelli in attesa hanno un tetto, oltre si chiude il più vecchio. */
const ENTRA_ENTRO_MS = 20_000, IN_ATTESA_MASSIMI = 1000;
/** Canale affollato (docs/21.6): se un giro (due passi, codifica, invio) occupa troppo dei suoi 100 ms, fotografie e pacchetti si diradano; il passo della simulazione mai. Millisecondi medi per salire e per scendere, giri prima di cambiare ancora. */
const AFFANNO = { sale: 80, scende: 35, massimo: 3, ogni: 20 };
const OPERAZIONI_RICORDATE = 30;
/** salvataggio d'uscita: si riprova sempre più piano, al massimo ogni 4 s, per circa un minuto; poi resta la scheda dell'ultimo salvataggio */
const TENTATIVI_USCITA = 18, ATTESA_USCITA_MS = 4000;

export interface Filo { manda(b: Uint8Array<ArrayBuffer>): void; chiudi(codice: number, motivo: string): void }
interface Linea { filo: Filo; auto: boolean; scade?: ReturnType<typeof setTimeout>; aperta: boolean; presenza: Presenza | null; entra: boolean; scorta: number; quando: number; cattivi: number; eccesso: number; economia: number; economiaA: number; chat: Record<string, number>; conta: { inM: number; inB: number; outM: number; outB: number; da: number } }
interface Presenza { conto: string; sessione: string; chiave: string; id: IdEntita; linea: Linea | null; persaA: number; codifica: ReturnType<typeof creaCodificatore>; guarda: ReturnType<typeof creaGuardiano>; operazioni: Map<string, Esito | null>; salvatoA: number; salvatoCome: string; urgente: boolean }
export interface OpzioniStanza {
  nome: string; mappa: string; seme: () => number;
  conto(id: string): PortaConto; adesso?: () => number;
  /** la zona si è accesa o spenta */ cambia?: (accesa: boolean) => void;
}

const sembraIngresso = (b: ArrayBuffer) => new Uint8Array(b)[0] === 0 && new TextDecoder().decode(b).includes('"entra"');

export function creaStanza(opz: OpzioniStanza) {
  const adesso = opz.adesso ?? Date.now;
  const linee = new Map<Filo, Linea>(), presenze = new Map<string, Presenza>(), turni = new Map<string, Promise<void>>();
  /** sessioni chieste al conto e non ancora nel mondo: se intanto il personaggio passa a un altro canale, qui non deve più nascere */
  const inArrivo = new Map<string, { annullata: boolean }>();
  /** sessioni appena uscite, con la scheda non ancora scritta: chi le chiede riceve questa, non quella vecchia */
  const inUscita = new Map<string, string>();
  let sim: Simulazione | null = null, prossimo = 0, timer: ReturnType<typeof setTimeout> | undefined, arrivi = 0;
  const passi = { quanti: 0, ms: 0, peggiore: 0, persi: 0 };
  /** quanto dura in media un giro intero, e ogni quanti giri parte un pacchetto per ciascuno */
  const carico = { ms: 0, volte: 1, giri: 0, daQuando: 0 };
  const muti = new Set<Linea>();

  // ---- acceso e spento
  function accendi() { if (sim) return sim; sim = creaSimulazione({ mappa: caricaMappa(opz.mappa), seme: opz.seme(), inizio: Date.now() / 1000 }); prossimo = adesso(); carico.ms = 0; carico.volte = 1; opz.cambia?.(true); programma(); return sim; }
  const programma = () => { timer = setTimeout(giro, TIMER_MS); };
  function spegniSeVuota() { if (!sim || presenze.size || arrivi) return; clearTimeout(timer); timer = undefined; sim = null; opz.cambia?.(false); }

  function giro() {
    timer = undefined; if (!sim) return;
    try {
      const ora = adesso();
      if (ora - prossimo > RECUPERO * PASSO_MS) { passi.persi += Math.floor((ora - prossimo) / PASSO_MS); prossimo = ora - PASSO_MS; }
      const t0 = performance.now();
      for (; prossimo + PASSO_MS <= ora; prossimo += PASSO_MS) { passi.quanti++; try { sim.passo(); } catch (e) { console.error('passo', opz.nome, e); } }
      const ms = performance.now() - t0; passi.ms += ms; passi.peggiore = Math.max(passi.peggiore, ms);
      carico.giri++;
      for (const p of [...presenze.values()]) {
        if ((carico.giri + (p.id >> 1)) % carico.volte === 0) consegna(p);
        if (!p.linea && ora - p.persaA >= RESTA_MS) void inTurno(p.conto, () => { if (!p.linea) return uscita(p); });
        else if ((p.urgente && ora - p.salvatoA >= SALVA_MINIMO_MS) || ora - p.salvatoA >= SALVA_OGNI_MS) void salva(p);
      }
      carico.ms += (performance.now() - t0 - carico.ms) * 0.1;
      if (carico.giri - carico.daQuando >= AFFANNO.ogni) {
        const v = carico.ms > AFFANNO.sale ? Math.min(AFFANNO.massimo, carico.volte + 1) : carico.ms < AFFANNO.scende ? Math.max(1, carico.volte - 1) : carico.volte;
        if (v !== carico.volte) { carico.volte = v; carico.daQuando = carico.giri; sim?.affanno(v); }
      }
    } catch (e) { console.error('giro', opz.nome, e); }
    if (sim) programma();
  }
  function consegna(p: Presenza) {
    const eventi = sim!.ritira(p.id); if (!eventi.length) return;
    for (const e of eventi) if (e.t === 'esito' && p.operazioni.has(e.op)) p.operazioni.set(e.op, e);
    while (p.operazioni.size > OPERAZIONI_RICORDATE) p.operazioni.delete(p.operazioni.keys().next().value!);
    if (p.guarda(eventi, p.id)) p.urgente = true;
    if (p.linea) manda(p.linea, p.codifica(eventi));
  }
  function manda(l: Linea, b: Uint8Array<ArrayBuffer>) { if (!l.aperta) return; l.conta.outM++; l.conta.outB += b.length; try { l.filo.manda(b); } catch { chiusa(l.filo, 1006); } }

  // ---- salvataggi
  const impacchetta = (p: Presenza, salvato: unknown) => JSON.stringify({ salvato, operazioni: [...p.operazioni.values()].filter(Boolean) } as Scheda);
  /** quello che conta per dire "è cambiato": l'ora del riposo scorre da sola e non vale una riga al minuto */
  const senzaOra = (testo: string) => testo.replace(/"riposaDa":[-\d.e+]+,?/, '');
  async function salva(p: Presenza) {
    p.salvatoA = adesso(); p.urgente = false;
    const fatto = sim?.salva(p.id); if (!fatto) return;
    const testo = impacchetta(p, fatto), come = senzaOra(testo); if (come === p.salvatoCome) return;   // niente di cambiato: nessuna richiesta, nessuna riga
    const prima = p.salvatoCome; p.salvatoCome = come;
    try { if (!(await opz.conto(p.conto).salva(p.sessione, p.chiave, testo, false)) && presenze.get(p.conto) === p) { stacca(p, CHIUSURA.altrove, 'altrove'); sim?.esci(p.id); presenze.delete(p.conto); spegniSeVuota(); } }
    catch (e) { console.error('salvataggio', e); p.salvatoCome = prima; p.urgente = true; }       // si riprova al giro dopo
  }
  function stacca(p: Presenza, codice: number, motivo: string) { const l = p.linea; p.linea = null; if (l) { l.presenza = null; if (l.aperta) { l.aperta = false; l.filo.chiudi(codice, motivo); } linee.delete(l.filo); } }
  /** toglie dal mondo e ridà la scheda da conservare; chi chiama la scrive */
  function togli(p: Presenza): string | null { if (presenze.get(p.conto) !== p) return null; presenze.delete(p.conto); const s = sim?.esci(p.id); return s ? impacchetta(p, s) : null; }
  async function uscita(p: Presenza) {
    arrivi++;                                                                                    // tiene accesa la zona finché il salvataggio non è scritto
    try {
      const testo = togli(p); if (!testo) return;
      inUscita.set(p.sessione, testo);
      for (let i = 0; i < TENTATIVI_USCITA; i++) try { await opz.conto(p.conto).salva(p.sessione, p.chiave, testo, true); return; } catch (e) { console.error('uscita', e); await new Promise((s) => setTimeout(s, Math.min(ATTESA_USCITA_MS, 250 * 2 ** i))); }
    } finally { inUscita.delete(p.sessione); arrivi--; spegniSeVuota(); }
  }
  /** le operazioni sullo stesso conto si fanno una alla volta */
  function inTurno(conto: string, f: () => Promise<void> | void): Promise<void> {
    const p = (turni.get(conto) ?? Promise.resolve()).then(f).catch((e) => console.error('turno', e)).finally(() => { if (turni.get(conto) === p) turni.delete(conto); });
    turni.set(conto, p); return p;
  }

  // ---- collegamenti
  function rifiuta(l: Linea, codice: number, motivo: string) { if (l.presenza) resta(l.presenza); l.aperta = false; muti.delete(l); clearTimeout(l.scade); linee.delete(l.filo); l.filo.chiudi(codice, motivo); }
  /** il personaggio è, o deve restare, in un'altra zona: il client va lì da solo */
  const rimanda = (l: Linea, motivo: string, dove: string) => rifiuta(l, CHIUSURA.torna, `${motivo}:${dove}`);
  const lotta = (p: Presenza) => { const e = sim?.mondo.giocatori.get(p.id); return !!e && !e.morto && sim!.mondo.s.combattimento.inCombattimento(e); };
  async function entra(l: Linea, c: Extract<Comando, { t: 'entra' }>) {
    if (!c.gettone) return rifiuta(l, CHIUSURA.rifiutato, 'gettone');
    // Il gettone non si conserva da nessuna parte: il conto si chiama con la sua impronta.
    const conto = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('vaelora:' + c.gettone)))].map((b) => b.toString(16).padStart(2, '0')).join('');
    const { gettone: _, ...pulito } = c, chiave = chiavePersonaggio(c);
    await inTurno(conto, async () => {
      if (!l.aperta) return;
      const qui = presenze.get(conto);
      if (qui && qui.chiave === chiave) {                                                        // ripresa: il personaggio è ancora nel mondo
        if (qui.linea && qui.linea !== l) stacca(qui, CHIUSURA.altrove, 'altrove');
        consegna(qui);                                                                           // gli esiti non ancora consegnati si ricordano, per chi ripete la stessa chiave
        aggancia(qui, l); sim!.rientra(qui.id); consegna(qui); return;
      }
      if (qui && lotta(qui)) return rimanda(l, 'combattimento', opz.nome);                         // nemmeno cambiando personaggio si scappa
      if (qui) { stacca2(qui, l); await uscita(qui); }
      const sessione = crypto.randomUUID(), arrivo = { annullata: false };
      arrivi++; inArrivo.set(sessione, arrivo);
      try {
        const r = await opz.conto(conto).prendi({ zona: opz.nome, sessione, chiave, regno: c.regno, auto: l.auto });
        if (!r.ok) return r.dove ? rimanda(l, r.motivo, r.dove) : rifiuta(l, CHIUSURA.rifiutato, r.motivo);
        if (arrivo.annullata) return rifiuta(l, CHIUSURA.altrove, 'altrove');                     // un altro canale l'ha già preso
        if (!l.aperta) { await opz.conto(conto).salva(sessione, chiave, r.scheda ? JSON.stringify(r.scheda) : '', true); return; }
        const id = accendi().entra(pulito, r.scheda?.salvato);
        const p: Presenza = { conto, sessione, chiave, id, linea: null, persaA: 0, codifica: creaCodificatore(), guarda: creaGuardiano(), operazioni: new Map((r.scheda?.operazioni ?? []).map((e) => [e.op, e])), salvatoA: adesso() - id * 7919 % SALVA_OGNI_MS, salvatoCome: '', urgente: !r.scheda };
        presenze.set(conto, p); aggancia(p, l); consegna(p);
      } finally { inArrivo.delete(sessione); arrivi--; spegniSeVuota(); }
    });
  }
  /** il personaggio resta nel mondo senza collegamento: si ferma e, dopo RESTA_MS, esce */
  function resta(p: Presenza) {
    if (p.linea) p.linea.presenza = null; p.linea = null; p.persaA = adesso(); const e = sim?.mondo.giocatori.get(p.id);
    if (e?.g) sim!.comando(p.id, { t: 'muovi', n: e.g.n, dx: 0, dz: 0, x: e.x, z: e.z });         // chi cade si ferma, non corre via da solo
    return e;
  }
  /** un collegamento guida un personaggio solo: quello di prima resta senza */
  function aggancia(p: Presenza, l: Linea) { if (l.presenza && l.presenza !== p) resta(l.presenza); clearTimeout(l.scade); p.linea = l; l.presenza = p; p.codifica = creaCodificatore(); }
  function stacca2(p: Presenza, l: Linea) { if (p.linea === l) { p.linea = null; l.presenza = null; } else stacca(p, CHIUSURA.altrove, 'altrove'); }

  function chiusa(filo: Filo, codice: number) {
    const l = linee.get(filo); if (!l) return; linee.delete(filo); muti.delete(l); l.aperta = false; clearTimeout(l.scade);
    const p = l.presenza; if (!p || p.linea !== l || !sim) return;
    resta(p);
    if (codice === CHIUSURA.esco && !lotta(p)) void inTurno(p.conto, () => { if (!p.linea) return uscita(p); });
  }
  const cattivo = (l: Linea) => { if (++l.cattivi > CATTIVI_MASSIMI) { chiusa(l.filo, 1008); l.filo.chiudi(CHIUSURA.abuso, 'messaggi rovinati'); } };

  /** true = il comando può passare */
  function ritmo(l: Linea, c: Comando, ora: number): boolean {
    if ('op' in c && c.op) {
      l.economia = Math.min(SCORTA_OPERAZIONI, l.economia + (ora - l.economiaA) / 1000 * OPERAZIONI_AL_SECONDO); l.economiaA = ora;
      // Ogni operazione ha sempre una risposta. Questo rifiuto non si ricorda: la stessa chiave può riprovare.
      if (l.economia < 1) { if (l.presenza) manda(l, l.presenza.codifica([{ t: 'esito', op: c.op, ok: false, motivo: 'troppo_in_fretta' }])); return false; }
      l.economia--;
    }
    if (c.t === 'chat') { const u = CHAT_MS[c.canale] ? c.canale : 'altri'; if (ora - (l.chat[u] ?? -1e12) < (CHAT_MS[c.canale] ?? CHAT_BASE_MS)) return false; l.chat[u] = ora; }
    return true;
  }
  return {
    /** auto: il canale l'ha scelto il server */
    aperta(filo: Filo, auto = false) {
      if (muti.size >= IN_ATTESA_MASSIMI) rifiuta(muti.values().next().value!, CHIUSURA.riparti, 'ingresso');
      const l: Linea = { filo, auto, aperta: true, presenza: null, entra: false, scorta: SCORTA, quando: adesso(), cattivi: 0, eccesso: 0, economia: SCORTA_OPERAZIONI, economiaA: adesso(), chat: {}, conta: { inM: 0, inB: 0, outM: 0, outB: 0, da: adesso() } };
      l.scade = setTimeout(() => { if (l.aperta && !l.presenza && !l.entra) rifiuta(l, CHIUSURA.riparti, 'ingresso'); }, ENTRA_ENTRO_MS); linee.set(filo, l); muti.add(l);
    },
    /** posti presi: chi è nel mondo e chi sta arrivando */ occupati: () => presenze.size + arrivi,
    conosce: (filo: Filo) => linee.has(filo),
    chiusa,
    messaggio(filo: Filo, dati: ArrayBuffer | string) {
      const l = linee.get(filo); if (!l?.aperta) return;
      const ora = adesso(), peso = typeof dati === 'string' ? dati.length : dati.byteLength;
      l.conta.inM++; l.conta.inB += peso;
      if (peso > MASSIMO_COMANDO) { chiusa(filo, 1009); return filo.chiudi(CHIUSURA.abuso, 'messaggio troppo grande'); }
      l.scorta = Math.min(SCORTA, l.scorta + (ora - l.quando) / 1000 * MESSAGGI_AL_SECONDO); l.quando = ora;
      if (l.scorta < 1) { if (++l.eccesso > ECCESSO_MASSIMO) { chiusa(filo, 1008); filo.chiudi(CHIUSURA.abuso, 'troppi messaggi'); } return; }
      l.scorta--;
      if (typeof dati === 'string') return dati === BATTITO.domanda ? undefined : cattivo(l);
      const c = leggiComando(dati);
      // Un ingresso illeggibile (nome non valido) riceve una risposta: chi gioca non deve aspettare per sempre.
      if (!c) { cattivo(l); if (l.aperta && !l.presenza && !l.entra && sembraIngresso(dati)) rifiuta(l, CHIUSURA.rifiutato, 'nome'); return; }
      if (c.t === 'entra') { if (l.entra) return; l.entra = true; muti.delete(l); return entra(l, c).catch((e) => { console.error('ingresso', e); if (l.aperta) rifiuta(l, CHIUSURA.riparti, 'riprova'); }).finally(() => { l.entra = false; }); }
      const p = l.presenza; if (!p || !sim || !ritmo(l, c, ora)) return;
      if ('op' in c && c.op) {
        // Chiave unica: la stessa richiesta due volte dà la stessa risposta e non rifà niente (docs/21.10).
        if (p.operazioni.has(c.op)) { const gia = p.operazioni.get(c.op); if (gia) manda(l, p.codifica([gia])); return; }
        p.operazioni.set(c.op, null);
      }
      try { sim.comando(p.id, c); } catch (e) { console.error('comando', c.t, e); if ('op' in c && c.op) p.operazioni.delete(c.op); }   // senza risposta: la stessa chiave può riprovare
    },
    /** un'altra zona vuole questo personaggio (docs/21.8) */
    async cede(conto: string, sessione: string, perche: Perche): Promise<Cessione> {
      const arrivo = inArrivo.get(sessione); if (arrivo) { arrivo.annullata = true; return { ok: true, scheda: null }; }
      const cerca = () => { const p = presenze.get(conto); return p?.sessione === sessione ? p : undefined; }, via = (): Cessione => ({ ok: true, scheda: inUscita.get(sessione) ?? null });
      let p = cerca(); if (!p) return via(); if (perche === 'resta') return { ok: false, motivo: 'resta' }; if (lotta(p)) return { ok: false, motivo: 'combattimento' };
      if (perche === 'cambio') {                                                                 // intanto resta nel mondo: chi lo attacca lo ferma
        await new Promise((f) => setTimeout(f, CAMBIO_MS)); p = cerca(); if (!p) return via(); if (lotta(p)) return { ok: false, motivo: 'combattimento' };
      }
      stacca(p, CHIUSURA.altrove, 'altrove'); const scheda = togli(p); spegniSeVuota(); return { ok: true, scheda };
    },
    rapporto() {
      const ora = adesso();
      return { nome: opz.nome, accesa: !!sim, timer: timer !== undefined, giocatori: presenze.size, linee: linee.size, carico: { ms: carico.ms, volte: carico.volte }, entita: sim?.mondo.entita.size ?? 0, ora: sim?.mondo.ora ?? 0, passi: { ...passi, mediaMs: passi.quanti ? passi.ms / passi.quanti : 0 },
        rete: [...linee.values()].map((l) => { const s = Math.max(1, (ora - l.conta.da) / 1000); return { secondi: s, messaggiInS: l.conta.inM / s, byteInS: l.conta.inB / s, messaggiOutS: l.conta.outM / s, byteOutS: l.conta.outB / s }; }) };
    },
  };
}
export type Stanza = ReturnType<typeof creaStanza>;
