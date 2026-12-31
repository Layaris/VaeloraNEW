// Una zona accesa: la simulazione, chi è collegato, il ritmo, i salvataggi, i limiti. Non sa niente di Cloudflare, così si prova da sola.
import { PASSO, type Comando, type MappaSim, type SchedaEntita } from '@vaelora/protocol';
import { caricaMappa, istanza } from '@vaelora/mappe';
import { DATI } from '@vaelora/shared';
import { copri, offende } from '@vaelora/shared/src/parole.ts';
import { ammesso, creaSimulazione, type Entita, type IdEntita, ritornoDa, type Simulazione } from '@vaelora/sim';
import { BATTE_OGNI_MS, creaAltrove, type OpzioniAltrove } from './altrove.ts';
import { creaBancarelle, type Cliente, type Foglio } from './bancarelle.ts';
import { creaCompagnieZona, type Socio } from './compagnie-zona.ts';
import { impronta, leggiGettone } from './impronte.ts';
import { creaPiazzaZona, type Piazzista } from './piazza-zona.ts';
import { BATTITO, chiavePersonaggio, CHIUSURA, creaCodificatore, creaGuardiano, leggiComando, MASSIMO_COMANDO } from '@vaelora/sim/src/codifica/index.ts';
import { CAMBIO_MS, type Cessione, type DettoPiazza, type Esito, type NotiziaCompagnia, type Perche, type PortaCompagnie, type PortaConto, type PortaMercato, type Riguardo, type Scheda, type Segnalazione } from './ambiente.ts';

/** Il timer scatta ogni 100 ms e fa due passi insieme: metà dei risvegli, stesso risultato (docs/31, regola 3). */
const TIMER_MS = 100, PASSO_MS = PASSO * 1000;
/** Oltre questo ritardo il tempo si perde invece di accumularsi (docs/21.3). */
const RECUPERO = 6;
/** ogni quanto si riprova quello che è rimasto a metà con altre zone */ const RIPROVA_MS = 5000;
const SALVA_OGNI_MS = 60_000, SALVA_MINIMO_MS = 1000;
/** Chi perde la linea resta nel mondo questi millisecondi: niente fughe staccando la rete (docs/21.8). */
const RESTA_MS = 30_000;
/** docs/21.11: ritmo dei messaggi. */
const MESSAGGI_AL_SECONDO = 40, SCORTA = 60, CATTIVI_MASSIMI = 20, ECCESSO_MASSIMO = 200;
/** Operazioni economiche: 4 al secondo di media, con una scorta per chi vende in fretta mezza borsa. */
const OPERAZIONI_AL_SECONDO = 4, SCORTA_OPERAZIONI = 12;
const CHAT_MS: Record<string, number> = { regno: 15_000, commercio: 15_000 }, CHAT_BASE_MS = 1500;
/** Un telefono spento o in galleria non avvisa nessuno: il collegamento resta aperto e muto, e il suo personaggio starebbe nel mondo per sempre. Il client batte ogni 15 secondi, ma una scheda nascosta del browser può farlo una volta al minuto: si aspetta di più. Poi vale come una linea caduta. */
const MUTA_MS = 100_000;
/** Chi apre il collegamento ha questo tempo per entrare; quelli in attesa hanno un tetto, oltre si chiude il più vecchio. */
const ENTRA_ENTRO_MS = 20_000, IN_ATTESA_MASSIMI = 1000;
/** Canale affollato (docs/21.6): se un giro (due passi, codifica, invio) occupa troppo dei suoi 100 ms, fotografie e pacchetti si diradano; il passo della simulazione mai. Millisecondi medi per salire e per scendere, giri prima di cambiare ancora. */
const AFFANNO = { sale: 80, scende: 35, massimo: 3, ogni: 20, /** Su Cloudflare l'orologio sta fermo mentre si calcola: quanto dura un giro non si può misurare, si vede solo che il giro dopo arriva in ritardo. Millisecondi medi di ritardo per salire e per scendere. */ tardiSale: 30, tardiScende: 10 };
const OPERAZIONI_RICORDATE = 30, RITARDO_TIMER_MS = 20;
/** docs/16.4: gli ultimi messaggi letti, da allegare a una segnalazione; e quante segnalazioni l'ora da una persona */
/** al posto di un cartello che non si vuole leggere: la chiave del testo "Bancarella", nella lingua di chi gioca */ const CARTELLO_NEUTRO = 'bancarella.titolo';
const MESSAGGI_RICORDATI = 20, INTERE_RICORDATE = 1000, SEGNALAZIONI_ORA = 10, ORA_MS = 3_600_000;
/** salvataggio d'uscita: si riprova sempre più piano, al massimo ogni 4 s, per circa un minuto; poi resta la scheda dell'ultimo salvataggio */
const TENTATIVI_USCITA = 18, ATTESA_USCITA_MS = 4000;

export interface Filo { manda(b: Uint8Array<ArrayBuffer>): void; /** quando è arrivato l'ultimo battito a cui ha risposto la piattaforma, senza passare di qui (millisecondi) */ sentito?(): number; chiudi(codice: number, motivo: string): void }
interface Linea { filo: Filo; auto: boolean; scade?: ReturnType<typeof setTimeout>; aperta: boolean; presenza: Presenza | null; entra: boolean; scorta: number; quando: number; cattivi: number; eccesso: number; conta: { inM: number; inB: number; outM: number; outB: number; da: number } }
/** i limiti di una persona: restano contati anche se si ricollega o cambia personaggio */ interface Ritmo { economia: number; economiaA: number; chat: Record<string, number>; segnalati: number[] }
interface Presenza extends Cliente, Socio, Piazzista { conto: string; sessione: string; chiave: string; linea: Linea | null; persaA: number; codifica: ReturnType<typeof creaCodificatore>; guarda: ReturnType<typeof creaGuardiano>; operazioni: Map<string, Esito | null>; salvatoA: number; salvatoCome: string; urgente: boolean;
  /** l'impronta del gettone con cui è entrato; null = conto di prova */ impronta: string | null; /** numero dell'ultima scheda fatta */ numero: number; /** la simulazione lo ha mandato in un'altra zona (la Cripta, o fuori): se ne va al giro dopo, e intanto non fa più niente */ verso?: string;
  /** ha dato qualcosa a un altro (oggetto a terra, scambio, duello) e non è ancora scritto: si scrive insieme a chi l'ha preso */ legato: boolean;
  /** perché la scheda è cambiata, per il registro */ perche: Map<string, number>; /** operazioni in corso: che comando era */ inCorso: Map<string, string>;
  mutoFino: number; bloccati: Set<string>; /** le bancarelle che vede adesso */ tende: Map<IdEntita, SchedaEntita>; /** con chi è in gruppo, per accorgersi che è cambiato */ soci: string; sentiti: Segnalazione['messaggi']; ritmo: Ritmo }
/** Scheda pronta per essere scritta, con tutto quello che serve a riprovare dopo un guasto. */
export interface Scritta { conto: string; sessione: string; chiave: string; testo: string; numero: number; perche: string }
/** Il diario della zona (docs/21.10): quando due personaggi cambiano insieme, le due schede si scrivono qui in un colpo solo prima di andare nei due conti. Dopo un guasto si riparte da qui: o è successo a tutti e due o a nessuno. */
export interface Diario { scrivi(l: Scritta[], /** bancarelle e compere: insieme alle schede, o tutto o niente */ fogli?: Foglio[]): void; fogli(genere: Foglio['genere']): { chiave: string; testo: string }[]; foglio(genere: Foglio['genere'], chiave: string): string | null; /** tolte quando il conto le ha */ togli(sessione: string, finoA: number): void; leggi(): Scritta[] }
export interface OpzioniStanza {
  nome: string; mappa: string; seme: () => number;
  conto(id: string): PortaConto; adesso?: () => number; diario?: Diario;
  segnala?(s: Segnalazione): Promise<void>; /** le altre zone, per amici e sussurri; senza, si conosce solo chi è qui */ altrove?: OpzioniAltrove; /** l'archivio delle bancarelle; senza, non si cerca */ mercato?(): PortaMercato; /** l'archivio delle Compagnie; senza, la finestra spiega che servono altri giocatori */ compagnie?(): PortaCompagnie; /** solo per le prove: una mappa che nel gioco non c'è ancora */ carica?: (id: string) => MappaSim;
  /** solo in locale: accetta anche i gettoni a caso dei conti di prova */ prova?: boolean;
  /** chiamare `svegliata` a quest'ora, anche se la zona è uscita dalla memoria; null = non serve più */ sveglia?: (quando: number | null) => void; /** la zona si è accesa o spenta */ cambia?: (accesa: boolean) => void; /** una Cripta senza più nessuno e con tutto consegnato: si può buttare via quello che occupa */ finita?: () => void;
}

const sembraIngresso = (b: ArrayBuffer) => new Uint8Array(b)[0] === 0 && new TextDecoder().decode(b).includes('"entra"');

export function creaStanza(opz: OpzioniStanza) {
  const adesso = opz.adesso ?? Date.now, numero = opz.nome.split('/')[1] ?? '1', /** una zona per un gruppo solo, o per una guerra */ propria = istanza(opz.mappa);
  const linee = new Map<Filo, Linea>(), presenze = new Map<string, Presenza>(), turni = new Map<string, Promise<void>>();
  /** sessioni chieste al conto e non ancora nel mondo: se intanto il personaggio passa a un altro canale, qui non deve più nascere */
  const inArrivo = new Map<string, { annullata: boolean }>();
  /** sessioni appena uscite, con la scheda non ancora scritta: chi le chiede riceve questa, non quella vecchia */
  const inUscita = new Map<string, string>();
  let sim: Simulazione | null = null, prossimo = 0, dovuto = 0, timer: ReturnType<typeof setTimeout> | undefined, arrivi = 0;
  const passi = { quanti: 0, ms: 0, peggiore: 0, persi: 0 };
  /** quanto è durato ogni passo e ogni giro intero dall'ultimo rapporto, al massimo l'ultimo minuto: la media da sola nasconde gli scatti. Su Cloudflare l'orologio sta fermo mentre si calcola, e qui resta zero */
  const tempi = { passo: new Float32Array(1200), giro: new Float32Array(600), p: 0, g: 0 };
  function durate(l: Float32Array, n: number) { const v = l.slice(0, Math.min(n, l.length)).sort(), a = (q: number) => v[Math.min(v.length - 1, Math.floor(v.length * q))] ?? 0; return { quanti: v.length, media: v.length ? v.reduce((x, y) => x + y, 0) / v.length : 0, p95: a(0.95), p99: a(0.99), massimo: a(1) }; }
  /** quanto dura in media un giro intero, e ogni quanti giri parte un pacchetto per ciascuno */
  const carico = { ms: 0, tardi: 0, volte: 1, giri: 0, daQuando: 0, /** inizio e durata del giro prima */ prima: 0, durata: 0 };
  const ritmi = new Map<string, Ritmo>(), RITMI_MASSIMI = 5000;
  function ritmoDi(conto: string): Ritmo {
    let r = ritmi.get(conto); if (!r) ritmi.set(conto, (r = { economia: SCORTA_OPERAZIONI, economiaA: adesso(), chat: {}, segnalati: [] }));
    if (ritmi.size > RITMI_MASSIMI) for (const [k, x] of ritmi) if (!presenze.has(k) && k !== conto && adesso() - Math.max(x.economiaA, ...Object.values(x.chat), ...x.segnalati) > ORA_MS) ritmi.delete(k);
    return r;
  }
  const muti = new Set<Linea>(), perId = new Map<IdEntita, Presenza>();
  /** rimasti nel diario da prima di un guasto: valgono più della scheda che ha il conto */
  const rimasti = new Map<string, Scritta>(); for (const s of opz.diario?.leggi() ?? []) if ((rimasti.get(s.sessione)?.numero ?? -1) < s.numero) rimasti.set(s.sessione, s);
  async function recuperaDiario() { for (const s of [...rimasti.values()]) try { await opz.conto(s.conto).salva(s.sessione, s.chiave, s.testo, true, s.numero, s.perche); opz.diario!.togli(s.sessione, s.numero); rimasti.delete(s.sessione); } catch (e) { console.error('diario', e); } }
  if (rimasti.size) void recuperaDiario();

  const altrove = opz.altrove && creaAltrove({ ...opz.altrove, ...(opz.mercato && { banchi: (nomi: string[]) => opz.mercato!().aperte(nomi) }) }, () => sim); let battutoA = 0, riprovatoA = 0;
  function salvaLegati() { salvaInsieme([...presenze.values()].filter((p) => p.legato)); }
  /** la risposta a un'operazione che non passa dalla simulazione. ricorda = false: la stessa chiave può riprovare */
  function esitoDi(p: Presenza, e: Esito, ricorda = true) { if (presenze.get(p.conto) !== p) return; if (ricorda) p.operazioni.set(e.op, e); else p.operazioni.delete(e.op); p.inCorso.delete(e.op); if (p.linea) manda(p.linea, p.codifica([e])); }
  const banchi = creaBancarelle<Presenza>({
    nome: opz.nome, adesso, sim: () => sim, fogli: (g) => opz.diario?.fogli(g) ?? [], foglio: (g, k) => opz.diario?.foglio(g, k) ?? null, mercato: opz.mercato, presenze: opz.altrove?.presenze, zona: opz.altrove?.zona,
    persone: () => presenze.values(), persona: (id) => perId.get(id), qui: (p) => presenze.get(p.conto) === p, scrivi: salvaLegati, ragione: (p, che) => ragione(p, che),
    esito: esitoDi,
  });

  const compagnie = creaCompagnieZona<Presenza>({ nome: opz.nome, carta: (che) => opz.diario?.foglio('guerra', che) ?? null, scriviCarta: (che, testo) => { banchi.segna('guerra', che, testo); salvaInsieme([]); if (testo === null) finita(); }, sveglia: (q) => opz.sveglia?.(q), archivio: opz.compagnie, adesso, sim: () => sim, persone: () => presenze.values(), qui: (p) => presenze.get(p.conto) === p, scrivi: salvaLegati, ragione: (p, che) => ragione(p, che), esito: esitoDi });

  const piazza = creaPiazzaZona<Presenza>({ archivio: opz.mercato, adesso, sim: () => sim, persone: () => presenze.values(), qui: (p) => presenze.get(p.conto) === p, scrivi: salvaLegati, ragione: (p, che) => ragione(p, che), esito: esitoDi, letto: (p, da, testo) => { if (p.bloccati.has(da.toLowerCase())) return false; if (!p.sentiti.some((x) => x.da === da && x.testo === testo)) ricorda(p, { da, testo, canale: 'lettera' }); return true; } });

  // ---- acceso e spento
  function accendi() { if (sim) return sim; sim = creaSimulazione({ mappa: (opz.carica ?? caricaMappa)(opz.mappa), seme: opz.seme(), inizio: Date.now() / 1000, ...(!propria && { canale: +numero }), regni: DATI.regole.regni.aperti }); banchi.monta(sim); { const f = opz.diario?.foglio('guerra', 'partite'); if (f) sim.mondo.s.guerra?.riprendi?.(JSON.parse(f)); } segui(sim); prossimo = adesso(); carico.ms = carico.tardi = carico.prima = 0; carico.volte = 1; battutoA = prossimo; opz.cambia?.(true); programma(); return sim; }
  const programma = () => { dovuto = adesso() + TIMER_MS; timer = setTimeout(giro, TIMER_MS); };
  /** Con centinaia di giocatori i messaggi in arrivo passano sempre davanti al timer, e il mondo si fermerebbe: se il giro è in ritardo lo fa partire il messaggio. */
  function puntuale(ora: number) { if (timer !== undefined && ora - dovuto >= RITARDO_TIMER_MS) { clearTimeout(timer); giro(); } }
  /** Una bancarella aperta non tiene acceso il mondo: sta scritta, si compra da lontano anche così, e torna al suo posto appena entra qualcuno. */
  function spegniSeVuota() { if (!sim || presenze.size || arrivi) return; if (banchi.sporche()) salvaInsieme([]); clearTimeout(timer); timer = undefined; sim = null; altrove?.spenta(); opz.cambia?.(false); void compagnie.esito(); }

  function finita() { if (propria && !sim && !presenze.size && !arrivi && !linee.size && !rimasti.size) opz.finita?.(); }

  /** due personaggi cambiano insieme: si scrivono insieme e subito */
  const lega = (a: IdEntita, b: IdEntita, che: string) => { for (const [io, tu] of [[a, b], [b, a]] as const) { const p = perId.get(io); if (p) { p.legato = p.urgente = true; ragione(p, `${che}:${sim?.mondo.giocatori.get(tu)?.nome ?? '?'}`); } } };
  function segui(s: Simulazione) {
    s.mondo.quando('scambio', (f) => lega(f.da.id, f.a.id, 'scambio')); s.mondo.quando('duello', (f) => { if (f.scommessa) lega(f.vince.id, f.perde.id, 'duello'); });
    s.mondo.quando('perduto', (f) => lega(f.chi.id, f.da.id, 'battuto'));   // quello che è caduto lo può raccogliere un altro: la scheda di chi l'ha perso non arriva mai dopo
    s.mondo.quando('bancarella', banchi.fatto); compagnie.segui(s);
    s.mondo.quando('passa', (f) => { const p = perId.get(f.chi.id); if (p) { p.verso = f.verso; p.legato = p.urgente = true; ragione(p, 'cripta'); } });   // legati: il Sigillo del capo e i biglietti di tutti si scrivono insieme, o niente
    s.mondo.quando('guerre_partite', (f) => { for (const e of f.chi) { const p = perId.get(e.id); if (p) { p.legato = p.urgente = true; ragione(p, 'guerra'); } } banchi.segna('guerra', 'partite', f.guerre.length ? JSON.stringify(f.guerre) : null); });   // biglietti ed elenco insieme, o niente
    s.mondo.quando('sfida_finita', (f) => { for (const e of f.chi) { const p = perId.get(e.id); if (p) { p.legato = p.urgente = true; ragione(p, 'guerra tra Compagnie'); } } banchi.segna('guerra', 'fine', JSON.stringify({ vince: f.fine.vince, punti: f.fine.punti, righe: f.fine.righe })); salvaLegati(); void compagnie.esito(); });   // com'è finita sta scritto qui finché l'archivio non dice di averlo
    s.mondo.quando('abbattuto', (f) => { const p = perId.get(f.chi.id); if (p) ragione(p, 'caccia'); });
  }
  const ragione = (p: Presenza, che: string) => { if (p.perche.size < 20 || p.perche.has(che)) p.perche.set(che, (p.perche.get(che) ?? 0) + 1); };
  function giro() {
    timer = undefined; if (!sim) return;
    try {
      const ora = adesso();
      if (ora - prossimo > RECUPERO * PASSO_MS) { passi.persi += Math.floor((ora - prossimo) / PASSO_MS); sim.salta((ora - PASSO_MS - prossimo) / 1000); prossimo = ora - PASSO_MS; }
      if (carico.prima) carico.tardi += (Math.max(0, ora - carico.prima - TIMER_MS - carico.durata) - carico.tardi) * 0.1; carico.prima = ora; const t0 = performance.now();
      for (; prossimo + PASSO_MS <= ora; prossimo += PASSO_MS) { passi.quanti++; const p0 = performance.now(); try { sim.passo(); } catch (e) { console.error('passo', opz.nome, e); } tempi.passo[tempi.p++ % tempi.passo.length] = performance.now() - p0; }
      const ms = performance.now() - t0; passi.ms += ms; passi.peggiore = Math.max(passi.peggiore, ms);
      carico.giri++; const daSalvare: Presenza[] = [];
      for (const p of [...presenze.values()]) {
        if ((carico.giri + (p.id >> 1)) % carico.volte === 0) consegna(p);
        if (p.verso) { parte(p); continue; }
        if (p.linea && ora - p.linea.quando >= MUTA_MS && ora - (p.linea.filo.sentito?.() ?? ora) >= MUTA_MS) { const { filo } = p.linea; chiusa(filo, 1006); filo.chiudi(CHIUSURA.riparti, 'muta'); }
        if (!p.linea && ora - p.persaA >= RESTA_MS) void inTurno(p.conto, () => { if (!p.linea) return uscita(p); });
        else if (p.legato || (p.urgente && ora - p.salvatoA >= SALVA_MINIMO_MS) || ora - p.salvatoA >= SALVA_OGNI_MS) daSalvare.push(p);
      }
      if (ora - riprovatoA >= RIPROVA_MS) { riprovatoA = ora; banchi.batte(); compagnie.batte(); piazza.batte(); } salvaInsieme(daSalvare); if (altrove && ora - battutoA >= BATTE_OGNI_MS) { battutoA = ora; void altrove.batte(); }
      carico.durata = performance.now() - t0; tempi.giro[tempi.g++ % tempi.giro.length] = carico.durata; carico.ms += (carico.durata - carico.ms) * 0.1;
      if (carico.giri - carico.daQuando >= AFFANNO.ogni) {
        const v = carico.ms > AFFANNO.sale || carico.tardi > AFFANNO.tardiSale ? Math.min(AFFANNO.massimo, carico.volte + 1) : carico.ms < AFFANNO.scende && carico.tardi < AFFANNO.tardiScende ? Math.max(1, carico.volte - 1) : carico.volte;
        if (v !== carico.volte) { carico.volte = v; carico.daQuando = carico.giri; sim?.affanno(v); }
      }
    } catch (e) { console.error('giro', opz.nome, e); }
    if (sim) programma();
  }
  /** va in un'altra zona: il client ci si collega da solo, e se arriva prima del salvataggio riceve la scheda da inUscita */
  function parte(p: Presenza) { insiemeAiLegati(p); consegna(p); stacca(p, CHIUSURA.torna, 'cripta:' + (p.verso!.includes('/') ? p.verso : p.verso + '/1')); void inTurno(p.conto, () => uscita(p)); }
  const ricorda = (p: Presenza, m: Segnalazione['messaggi'][number]) => { p.sentiti.push(m); if (p.sentiti.length > MESSAGGI_RICORDATI) p.sentiti.shift(); };
  /** il cartello è un testo del padrone: chi lo ha bloccato vede solo che lì c'è una bancarella */
  const cartello = (p: Presenza, e: SchedaEntita): SchedaEntita => (p.bloccati.has(sim?.mondo.s.bancarelle?.padrone(e.id)?.toLowerCase() ?? '') ? { ...e, nome: CARTELLO_NEUTRO } : e);
  function consegna(p: Presenza) {
    let eventi = sim!.ritira(p.id), parole = false, amici = false, cartelli = false; if (!eventi.length) return;
    for (const e of eventi) if (e.t === 'chat') parole = true; else if (e.t === 'amici') amici = true;
      else if (e.t === 'appare') { if (e.e.tipo === 'png' && e.e.modello.startsWith('bancarella_')) { p.tende.set(e.e.id, e.e); cartelli = true; } }
      else if (e.t === 'sparisce') p.tende.delete(e.id); else if (e.t === 'benvenuto') p.tende.clear();
      else if (e.t === 'bancarella') { cartelli = true; if (e.merce && !p.bloccati.has(e.di.toLowerCase()) && !p.sentiti.some((x) => x.da === e.di && x.testo === e.scritta)) ricorda(p, { da: e.di, testo: e.scritta, canale: 'bancarella' }); }   // il cartello è testo di un giocatore: si può segnalare come la chat
      else if (e.t === 'gruppo') { if (!e.invito) { const soci = e.gruppo?.membri.map((x) => x.id).join() ?? ''; if (soci !== p.soci) { p.soci = soci; p.urgente = true; } } }   // si scrive subito: se la zona cade adesso, chi rientra ritrova i compagni giusti
      else if (e.t === 'annuncio') { if (e.chiave === 'sociale.nuovo_amico') for (const g of sim!.mondo.giocatori.values()) if (g.nome === e.valori?.nome) lega(p.id, g.id, 'amicizia'); }
      else if (e.t === 'esito') {
      if (p.operazioni.has(e.op)) p.operazioni.set(e.op, e); const che = p.inCorso.get(e.op) ?? e.op; p.inCorso.delete(e.op); if (!e.ok) continue; ragione(p, che);
      if (che === 'butta') p.legato = true;                                                      // a terra può prenderlo un altro: la scheda senza l'oggetto non arriva mai dopo quella di chi lo raccoglie
    }
    if (amici && altrove) eventi = eventi.map((e) => (e.t === 'amici' ? altrove.completa(e) : e));
    if (cartelli && p.bloccati.size) eventi = eventi.map((e) => (e.t === 'appare' && p.tende.has(e.e.id) ? { ...e, e: cartello(p, e.e) } : e.t === 'bancarella' && p.bloccati.has(e.di.toLowerCase()) ? { ...e, scritta: CARTELLO_NEUTRO } : e));
    if (parole) { if (p.bloccati.size) eventi = eventi.filter((e) => e.t !== 'chat' || !p.bloccati.has(e.da.toLowerCase())); for (const e of eventi) if (e.t === 'chat') ricorda(p, { da: e.da, testo: e.testo, canale: e.canale }); }
    while (p.operazioni.size > OPERAZIONI_RICORDATE) p.operazioni.delete(p.operazioni.keys().next().value!);
    if (p.guarda(eventi, p.id)) p.urgente = true;
    if (p.linea) manda(p.linea, p.codifica(eventi));
  }
  function manda(l: Linea, b: Uint8Array<ArrayBuffer>) { if (!l.aperta) return; l.conta.outM++; l.conta.outB += b.length; try { l.filo.manda(b); } catch { chiusa(l.filo, 1006); } }

  // ---- salvataggi
  const impacchetta = (p: Presenza, salvato: unknown) => JSON.stringify({ salvato, operazioni: [...p.operazioni.values()].filter(Boolean), ...(p.banco && { banco: { zona: p.banco.zona, id: p.banco.id } }), ...(p.compere.length && { compere: p.compere }), ...(p.fondazione && { fondazione: p.fondazione }), ...(p.pratica && { pratica: p.pratica }), ...(p.passaggi?.length && { passaggi: p.passaggi }) } as Scheda);
  /** quello che conta per dire "è cambiato": l'ora del riposo e quella del gruppo scorrono da sole e non valgono una riga al minuto */
  const senzaOra = (testo: string) => testo.replace(/"(?:riposaDa|compagniDa)":[-\d.e+]+,?/g, '');
  const motivi = (p: Presenza) => { const t = [...p.perche].map(([k, n]) => (n > 1 ? `${k} x${n}` : k)).join(', ').slice(0, 300); p.perche.clear(); return t; };
  const scritta = (p: Presenza, testo: string): Scritta => ({ conto: p.conto, sessione: p.sessione, chiave: p.chiave, testo, numero: ++p.numero, perche: motivi(p) });
  /** Se uno dei due ha dato qualcosa all'altro, si scrivono insieme nel diario prima di andare ognuno nel suo conto. Chi è legato e chi si salva nello stesso momento va insieme. */
  function salvaInsieme(l: Presenza[]) {
    const fogli = banchi.raccogli(); if (!fogli.length && (!l.length || !sim)) return; const insieme = fogli.length > 0 || l.some((p) => p.legato), pronte: { p: Presenza; s: Scritta; prima: string }[] = [];
    for (const p of l) {
      p.salvatoA = adesso(); p.urgente = p.legato = false; const fatto = sim?.salva(p.id); if (!fatto) continue;
      const testo = impacchetta(p, fatto), come = senzaOra(testo); if (come === p.salvatoCome) continue;   // niente di cambiato: nessuna richiesta, nessuna riga
      pronte.push({ p, s: scritta(p, testo), prima: p.salvatoCome }); p.salvatoCome = come;
    }
    if (insieme) try { opz.diario?.scrivi(pronte.map((x) => x.s), fogli); } catch (e) { banchi.rimetti(fogli); for (const x of pronte) { x.p.salvatoCome = x.prima; x.p.legato = true; } throw e; }
    for (const x of pronte) void salva(x.p, x.s, x.prima, insieme); if (fogli.length) banchi.scritti();
  }
  /** prima che uno se ne vada: se ha appena dato o preso qualcosa, si scrivono tutti quelli legati, non solo lui */
  function insiemeAiLegati(p: Presenza) { if (p.legato) salvaInsieme([...presenze.values()].filter((x) => x.legato)); }
  async function salva(p: Presenza, s: Scritta, prima: string, inDiario: boolean) {
    try { const mio = await opz.conto(p.conto).salva(p.sessione, p.chiave, s.testo, false, s.numero, s.perche); if (inDiario) opz.diario?.togli(p.sessione, s.numero); if (!mio && presenze.get(p.conto) === p) { stacca(p, CHIUSURA.altrove, 'altrove'); const e = sim?.mondo.giocatori.get(p.id); sim?.esci(p.id); if (e) fuori(e); presenze.delete(p.conto); perId.delete(p.id); spegniSeVuota(); } }
    catch (e) { console.error('salvataggio', e); p.salvatoCome = prima; p.urgente = true; if (s.perche) p.perche.set(s.perche, 1); }       // si riprova al giro dopo
  }
  /** lo sanno gli altri canali e la sua Compagnia */ const fuori = (e: Entita) => { void altrove?.esce(e); compagnie.uscito(e); };
  function stacca(p: Presenza, codice: number, motivo: string) { const l = p.linea; p.linea = null; if (l) { l.presenza = null; if (l.aperta) { l.aperta = false; l.filo.chiudi(codice, motivo); } linee.delete(l.filo); } }
  /** toglie dal mondo e ridà la scheda da conservare; chi chiama la scrive */
  function togli(p: Presenza): string | null { if (presenze.get(p.conto) !== p) return null; presenze.delete(p.conto); perId.delete(p.id); const e = sim?.mondo.giocatori.get(p.id), s = sim?.esci(p.id); if (e) fuori(e); return s ? impacchetta(p, s) : null; }
  async function uscita(p: Presenza) {
    arrivi++;                                                                                    // tiene accesa la zona finché il salvataggio non è scritto
    try {
      insiemeAiLegati(p); const testo = togli(p); if (!testo) return;
      inUscita.set(p.sessione, testo); const s = scritta(p, testo);
      for (let i = 0; i < TENTATIVI_USCITA; i++) try { await opz.conto(p.conto).salva(p.sessione, p.chiave, testo, true, s.numero, s.perche); opz.diario?.togli(p.sessione, s.numero); return; } catch (e) { console.error('uscita', e); await new Promise((s) => setTimeout(s, Math.min(ATTESA_USCITA_MS, 250 * 2 ** i))); }
      opz.diario?.scrivi([s]); rimasti.set(p.sessione, s);                                      // il conto non risponde: la scheda resta qui e si consegna appena la chiede
    } finally { inUscita.delete(p.sessione); arrivi--; spegniSeVuota(); finita(); }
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
    // Il gettone non si conserva da nessuna parte: dice quale conto, e il conto ne conosce solo l'impronta. Quelli a caso (conti di prova) valgono solo in locale.
    const vero = leggiGettone(c.gettone); if (!vero && !opz.prova) return rifiuta(l, CHIUSURA.rifiutato, 'gettone');
    const conto = vero?.conto ?? (await impronta(c.gettone)), segno = vero ? await impronta(vero.segreto) : null;
    const { gettone: _, ...pulito } = c, chiave = chiavePersonaggio(c);
    await inTurno(conto, async () => {
      if (!l.aperta) return;
      const qui = presenze.get(conto);
      if (qui && segno !== null && segno !== qui.impronta) { const no = await opz.conto(conto).vale(segno); if (no) return rifiuta(l, CHIUSURA.rifiutato, no); if (presenze.get(conto) !== qui) return rifiuta(l, CHIUSURA.riparti, 'riprova'); }   // un altro dispositivo dello stesso conto
      if (qui && qui.chiave === chiave) {                                                        // ripresa: il personaggio è ancora nel mondo
        qui.impronta = segno;
        if (qui.linea && qui.linea !== l) stacca(qui, CHIUSURA.altrove, 'altrove');
        consegna(qui);                                                                           // gli esiti non ancora consegnati si ricordano, per chi ripete la stessa chiave
        aggancia(qui, l); sim!.rientra(qui.id); compagnie.rientra(qui); consegna(qui); return;
      }
      if (qui && lotta(qui)) return rimanda(l, 'combattimento', opz.nome);                         // nemmeno cambiando personaggio si scappa
      if (qui) { stacca2(qui, l); await uscita(qui); }
      const sessione = crypto.randomUUID(), arrivo = { annullata: false };
      arrivi++; inArrivo.set(sessione, arrivo);
      try {
        const r = await opz.conto(conto).prendi({ zona: opz.nome, sessione, chiave, regno: c.regno, auto: l.auto, impronta: segno });
        if (!r.ok) return r.dove ? rimanda(l, r.motivo, r.dove) : rifiuta(l, CHIUSURA.rifiutato, r.motivo);
        // Nella Cripta e alle Tre Torri entra solo chi ha il suo biglietto, ancora valido: si guarda prima di accenderla. Agli altri si dice dove tornare
        if (propria && !ammesso(opz.mappa, r.scheda?.salvato, numero, Date.now() / 1000)) { await opz.conto(conto).salva(sessione, chiave, r.scheda ? JSON.stringify(r.scheda) : '', true); const fuori = ritornoDa(opz.mappa, r.scheda?.salvato); return rimanda(l, 'cripta', fuori.includes('/') ? fuori : fuori + '/1'); }
        const lontana = await banchi.chiedi(c.nome, r.scheda);
        if (arrivo.annullata) return rifiuta(l, CHIUSURA.altrove, 'altrove');                     // un altro canale l'ha già preso
        if (!l.aperta) { await opz.conto(conto).salva(sessione, chiave, r.scheda ? JSON.stringify(r.scheda) : '', true); return; }
        const mondo = accendi(), suo = banchi.accogli(c.nome, r.scheda, lontana), id = mondo.entra(pulito, r.scheda?.salvato);
        const p: Presenza = { conto, sessione, chiave, id, linea: null, persaA: 0, codifica: creaCodificatore(), guarda: creaGuardiano(), operazioni: new Map((r.scheda?.operazioni ?? []).map((e) => [e.op, e])), salvatoA: adesso() - id * 7919 % SALVA_OGNI_MS, salvatoCome: '', urgente: !r.scheda,
          impronta: segno, numero: 0, legato: suo.legato, ...(suo.banco && { banco: suo.banco }), compere: r.scheda?.compere ?? [], ...(r.scheda?.fondazione && { fondazione: r.scheda.fondazione }), ...(r.scheda?.pratica && { pratica: r.scheda.pratica, praticaN: r.scheda.pratica.n }), ...(r.scheda?.passaggi?.length && { passaggi: r.scheda.passaggi }), perche: new Map(r.scheda ? [] : [['nascita', 1]]), inCorso: new Map(), mutoFino: r.mutoFino, bloccati: new Set(r.bloccati), tende: new Map(), soci: '', sentiti: [], ritmo: ritmoDi(conto) };
        if (r.magazzino) { const e = sim!.mondo.giocatori.get(id)!; e.g!.stato.magazzino = r.magazzino; sim!.mondo.sporca(e, 'magazzino'); }   // il magazzino del conto vale anche per chi nasce adesso
        presenze.set(conto, p); perId.set(id, p); sim!.ignora(id, r.bloccati); aggancia(p, l); banchi.entrato(p, c.nome, suo); consegna(p); void Promise.resolve(altrove?.entra(sim!.mondo.giocatori.get(id)!)).then(() => { compagnie.entrato(p, !r.scheda); void piazza.entrato(p); });
      } finally { inArrivo.delete(sessione); arrivi--; spegniSeVuota(); finita(); }
    });
  }
  /** il personaggio resta nel mondo senza collegamento: si ferma e, dopo RESTA_MS, esce */
  function resta(p: Presenza) {
    if (p.linea) p.linea.presenza = null; p.linea = null; p.persaA = adesso(); const e = sim?.mondo.giocatori.get(p.id);
    if (e?.g) sim!.comando(p.id, { t: 'muovi', n: e.g.n, dx: 0, dz: 0, x: e.x, z: e.z });         // chi cade si ferma, non corre via da solo
    return e;
  }
  /** un collegamento guida un personaggio solo: quello di prima resta senza */
  function aggancia(p: Presenza, l: Linea) { if (l.presenza && l.presenza !== p) resta(l.presenza); clearTimeout(l.scade); p.linea = l; l.presenza = p; p.codifica = creaCodificatore(); manda(l, p.codifica([{ t: 'annuncio', chiave: 'rete.qui', valori: { canale: propria ? 0 : +numero } }])); }
  function stacca2(p: Presenza, l: Linea) { if (p.linea === l) { p.linea = null; l.presenza = null; } else stacca(p, CHIUSURA.altrove, 'altrove'); }

  function chiusa(filo: Filo, codice: number) {
    const l = linee.get(filo); if (!l) return; linee.delete(filo); muti.delete(l); l.aperta = false; clearTimeout(l.scade);
    const p = l.presenza; if (!p || p.linea !== l || !sim) return;
    resta(p);
    if (codice === CHIUSURA.esco && !lotta(p)) void inTurno(p.conto, () => { if (!p.linea) return uscita(p); });
  }
  /** bloccare e segnalare (docs/16.4): non riguardano il mondo, quindi non passano dalla simulazione */
  async function persone(p: Presenza, c: Extract<Comando, { t: 'ignora' | 'segnala' }>) {
    const esito = (ok: boolean, motivo?: string) => { const e: Esito = { t: 'esito', op: c.op, ok, ...(motivo && { motivo }) }; if (presenze.get(p.conto) !== p) return; p.operazioni.set(c.op, e); if (p.linea) manda(p.linea, p.codifica([e])); }, mio = sim?.mondo.giocatori.get(p.id)?.nome ?? '';
    if (c.nome.trim().toLowerCase() === mio.toLowerCase()) return esito(false, 'te_stesso');
    try {
      if (c.t === 'ignora') { const l = await opz.conto(p.conto).blocca(c.nome, c.si); if (!l) return esito(false, 'troppi_bloccati'); const prima = p.bloccati; p.bloccati = new Set(l); if (presenze.get(p.conto) === p) { sim?.ignora(p.id, l); const cambiate = [...p.tende.values()].filter((e) => { const di = sim?.mondo.s.bancarelle?.padrone(e.id)?.toLowerCase(); return di !== undefined && prima.has(di) !== p.bloccati.has(di); }); if (cambiate.length && p.linea) manda(p.linea, p.codifica(cambiate.map((e) => ({ t: 'appare', e: cartello(p, e) })))); } return esito(true); }
      const ora = adesso(), m = p.ritmo; m.segnalati = m.segnalati.filter((t) => ora - t < ORA_MS); if (m.segnalati.length >= SEGNALAZIONI_ORA) return esito(false, 'troppo_in_fretta'); m.segnalati.push(ora);
      await opz.segnala?.({ da: mio, daConto: p.conto, contro: c.nome.trim(), perche: c.perche, zona: opz.nome, messaggi: p.sentiti.map((x) => ({ ...x, testo: intere.get(intera(x.da, x.testo)) ?? x.testo })) }); esito(true);
    } catch (e) { console.error(c.t, e); p.operazioni.delete(c.op); esito(false, 'riprova'); }
  }
  const cattivo = (l: Linea) => { if (++l.cattivi > CATTIVI_MASSIMI) { chiusa(l.filo, 1008); l.filo.chiudi(CHIUSURA.abuso, 'messaggi rovinati'); } };

  /** quello che era scritto davvero, per chi legge una segnalazione: agli altri arrivano gli asterischi, a chi decide serve la frase intera */
  const intere = new Map<string, string>(), intera = (da: string, coperto: string) => da.toLowerCase() + '/' + coperto;
  function copriTesto(p: Presenza, c: Comando) {
    const testo = c.t === 'chat' || c.t === 'cerca' || c.t === 'posta' ? c.testo : c.t === 'bancarella' ? c.scritta : undefined; if (!testo) return; const coperto = copri(testo); if (coperto === testo) return;
    const k = intera(sim?.mondo.giocatori.get(p.id)?.nome ?? '', coperto); intere.delete(k); intere.set(k, testo); if (intere.size > INTERE_RICORDATE) intere.delete(intere.keys().next().value!);
    if (c.t === 'bancarella') c.scritta = coperto; else (c as { testo: string }).testo = coperto;
  }

  /** true = il comando può passare */
  function ritmo(l: Linea, p: Presenza, c: Comando, ora: number): boolean {
    const m = p.ritmo;
    const op = c.t === 'cerca' ? 'cerca' : 'op' in c && c.op;   // l'elenco dei gruppi si compone a ogni richiesta: costa come un'operazione
    if (op) {
      m.economia = Math.min(SCORTA_OPERAZIONI, m.economia + (ora - m.economiaA) / 1000 * OPERAZIONI_AL_SECONDO); m.economiaA = ora;
      // Ogni operazione ha sempre una risposta. Questo rifiuto non si ricorda: la stessa chiave può riprovare.
      if (m.economia < 1) { manda(l, p.codifica([{ t: 'esito', op, ok: false, motivo: 'troppo_in_fretta' }])); return false; }
      m.economia--;
    }
    if (c.t === 'chat') { const u = CHAT_MS[c.canale] ? c.canale : 'altri'; if (ora - (m.chat[u] ?? -1e12) < (CHAT_MS[c.canale] ?? CHAT_BASE_MS)) return false; m.chat[u] = ora; }
    return true;
  }
  void compagnie.esito();   // la zona era caduta prima di raccontare com'è finita la sua guerra, o che cosa si è cacciato
  return {
    /** auto: il canale l'ha scelto il server */
    aperta(filo: Filo, auto = false) {
      if (muti.size >= IN_ATTESA_MASSIMI) rifiuta(muti.values().next().value!, CHIUSURA.riparti, 'ingresso');
      const l: Linea = { filo, auto, aperta: true, presenza: null, entra: false, scorta: SCORTA, quando: adesso(), cattivi: 0, eccesso: 0, conta: { inM: 0, inB: 0, outM: 0, outB: 0, da: adesso() } };
      l.scade = setTimeout(() => { if (l.aperta && !l.presenza && !l.entra) rifiuta(l, CHIUSURA.riparti, 'ingresso'); }, ENTRA_ENTRO_MS); linee.set(filo, l); muti.add(l);
    },
    altrove, banchi, compagnie, /** suona la sveglia: c'è qualcosa che l'archivio delle Compagnie non sa ancora */ svegliata: () => compagnie.suona(), compagnia: async (l: NotiziaCompagnia[]) => compagnie.arriva(l), compagniaAccetta: async (a: string, da: string) => compagnie.accetta(a, da), piazza: async (l: DettoPiazza[]) => piazza.arriva(l),
    /** posti presi: chi è nel mondo e chi sta arrivando */ occupati: () => presenze.size + arrivi,
    conosce: (filo: Filo) => linee.has(filo),
    chiusa,
    messaggio(filo: Filo, dati: ArrayBuffer | string) {
      const l = linee.get(filo); if (!l?.aperta) return;
      const ora = adesso(), peso = typeof dati === 'string' ? dati.length : dati.byteLength;
      puntuale(ora); l.conta.inM++; l.conta.inB += peso;
      if (peso > MASSIMO_COMANDO) { chiusa(filo, 1009); return filo.chiudi(CHIUSURA.abuso, 'messaggio troppo grande'); }
      l.scorta = Math.min(SCORTA, l.scorta + (ora - l.quando) / 1000 * MESSAGGI_AL_SECONDO); l.quando = ora;
      if (l.scorta < 1) { if (++l.eccesso > ECCESSO_MASSIMO) { chiusa(filo, 1008); filo.chiudi(CHIUSURA.abuso, 'troppi messaggi'); } return; }
      l.scorta--;
      if (typeof dati === 'string') return dati === BATTITO.domanda ? undefined : cattivo(l);
      const c = leggiComando(dati);
      // Un ingresso illeggibile (nome non valido) riceve una risposta: chi gioca non deve aspettare per sempre.
      if (!c) { cattivo(l); if (l.aperta && !l.presenza && !l.entra && sembraIngresso(dati)) rifiuta(l, CHIUSURA.rifiutato, 'nome'); return; }
      if (c.t === 'entra') { if (l.entra) return; l.entra = true; muti.delete(l); return entra(l, c).catch((e) => { console.error('ingresso', e); if (l.aperta) rifiuta(l, CHIUSURA.riparti, 'riprova'); }).finally(() => { l.entra = false; }); }
      const p = l.presenza; if (!p || p.verso || !sim || !ritmo(l, p, c, ora)) return;
      // Un filtro solo per tutto quello che gli altri leggeranno: chat, sussurri, cartelli e annunci si coprono, i nomi di famigli e cavalli si rifiutano.
      if ((c.t === 'famiglio' || c.t === 'stalliere') && c.nome && offende(c.nome)) return manda(l, p.codifica([{ t: 'esito', op: c.op, ok: false, motivo: 'nome_vietato' }]));
      copriTesto(p, c);
      if ('op' in c && c.op) {
        // Chiave unica: la stessa richiesta due volte dà la stessa risposta e non rifà niente (docs/21.10).
        if (p.operazioni.has(c.op)) { const gia = p.operazioni.get(c.op); if (gia) manda(l, p.codifica([gia])); return; }
        p.operazioni.set(c.op, null);
      }
      if (c.t === 'ignora' || c.t === 'segnala') return void persone(p, c);
      if ((c.t === 'chat' || (c.t === 'cerca' && c.azione === 'annuncia')) && p.mutoFino > adesso()) return manda(l, p.codifica([{ t: 'annuncio', chiave: 'rete.muto', valori: { minuti: Math.min(99_999, Math.ceil((p.mutoFino - adesso()) / 60_000)) } }]));
      if ('op' in c && c.op) { p.inCorso.set(c.op, c.t); if (p.inCorso.size > OPERAZIONI_RICORDATE) p.inCorso.delete(p.inCorso.keys().next().value!); }
      if (c.t === 'posta' && c.azione === 'scrivi' && c.testo && p.mutoFino > adesso()) return esitoDi(p, { t: 'esito', op: c.op, ok: false, motivo: 'posta.muto' });   // anche una lettera è parlare
      if (c.t === 'bancarella' && c.azione === 'apri' && p.mutoFino > adesso()) return banchi.zitto(p, c.op);   // il cartello è come la chat: chi è in silenzio non scrive
      if (banchi.comando(p, c) || piazza.comando(p, c) || compagnie.comando(p, c)) return;
      const io = altrove && sim.mondo.giocatori.get(p.id);
      if (io && c.t === 'chat' && c.canale === 'privato' && c.a && !altrove.qui(c.a)) return void altrove.sussurra(io, c.a, c.testo, c.mostra);
      if (io && c.t === 'amico' && c.azione === 'togli' && c.nome) void altrove.tolto(io, c.nome);
      try { sim.comando(p.id, c); if (c.t === 'bancarella' && banchi.sporche()) salvaInsieme([...presenze.values()].filter((x) => x.legato)); } catch (e) { console.error('comando', c.t, e); if ('op' in c && c.op) p.operazioni.delete(c.op); }   // senza risposta: la stessa chiave può riprovare
    },
    /** un'altra zona vuole questo personaggio (docs/21.8) */
    async cede(conto: string, sessione: string, perche: Perche): Promise<Cessione> {
      const arrivo = inArrivo.get(sessione); if (arrivo) { arrivo.annullata = true; return { ok: true, scheda: null }; }
      const cerca = () => { const p = presenze.get(conto); return p?.sessione === sessione ? p : undefined; }, via = (): Cessione => ({ ok: true, scheda: inUscita.get(sessione) ?? null });
      const vecchia = rimasti.get(sessione); if (vecchia) return { ok: true, scheda: vecchia.testo };   // la zona era caduta con questa scheda ancora da consegnare
      let p = cerca(); if (!p) return via(); if (perche === 'resta') return { ok: false, motivo: 'resta' }; if (lotta(p)) return { ok: false, motivo: 'combattimento' };
      if (perche === 'cambio') {                                                                 // intanto resta nel mondo: chi lo attacca lo ferma
        await new Promise((f) => setTimeout(f, CAMBIO_MS)); p = cerca(); if (!p) return via(); if (lotta(p)) return { ok: false, motivo: 'combattimento' };
      }
      insiemeAiLegati(p); stacca(p, CHIUSURA.altrove, 'altrove'); const scheda = togli(p); spegniSeVuota(); return { ok: true, scheda };
    },
    /** il conto ha scollegato un dispositivo (null = tutti): se sta giocando con quello, esce */
    scollega(conto: string, segno: string | null) { const p = presenze.get(conto); if (!p || p.impronta === null || (segno !== null && p.impronta !== segno)) return; p.impronta = ''; /* chi rientra si controlla da capo */ if (p.linea) rifiuta(p.linea, CHIUSURA.rifiutato, 'gettone'); },
    /** qualcuno che qui non gioca ha cambiato nome, o è stato cancellato (null). Chi lo ignorava continua a ignorarlo col nome nuovo: cambiare nome non serve a farsi leggere */
    rinominato(vecchio: string, nuovo: string | null) {
      sim?.mondo.s.sociale?.rinominato(vecchio, nuovo); const k = vecchio.trim().toLowerCase(), n = nuovo?.trim().toLowerCase(); if (n) for (const p of presenze.values()) if (p.bloccati.has(k)) { p.bloccati.delete(k); p.bloccati.add(n); sim?.ignora(p.id, [...p.bloccati]); const c = opz.conto(p.conto); void c.blocca(k, false).then(() => c.blocca(n, true)).catch((e) => console.error('blocca', e)); }
    },
    silenzia(conto: string, fino: number) { const p = presenze.get(conto); if (p) p.mutoFino = fino; },
    rapporto() {
      const ora = adesso(), durata = { passo: durate(tempi.passo, tempi.p), giro: durate(tempi.giro, tempi.g) }; tempi.p = tempi.g = 0;
      return { nome: opz.nome, durata, accesa: !!sim, timer: timer !== undefined, giocatori: presenze.size, linee: linee.size, carico: { ms: carico.ms, tardi: carico.tardi, volte: carico.volte }, entita: sim?.mondo.entita.size ?? 0, bancarelle: banchi.aperte(), ora: sim?.mondo.ora ?? 0, passi: { ...passi, mediaMs: passi.quanti ? passi.ms / passi.quanti : 0 },
        rete: [...linee.values()].map((l) => { const s = Math.max(1, (ora - l.conta.da) / 1000); return { secondi: s, messaggiInS: l.conta.inM / s, byteInS: l.conta.inB / s, messaggiOutS: l.conta.outM / s, byteOutS: l.conta.outB / s }; }) };
    },
  };
}
export type Stanza = ReturnType<typeof creaStanza>;
