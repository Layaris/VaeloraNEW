// Come si parlano gli oggetti del server. Le chiamate RPC sono promesse; ognuna costa una richiesta.
import type { LetteraArrivata, CassaPiazza, Classe, Comando, CosaMostrata, MiaPiazza, NovitaPiazza, Oggetto, PaginaAste, PaginaMercato, PaginaOrdini, Regno, RigaGuerra, StatoBancarella, ValorePiazza } from '@vaelora/protocol';
import type { Evento, Salvataggio } from '@vaelora/sim';

export type Esito = Extract<Evento, { t: 'esito' }>;
/** Quello che si conserva di un personaggio: il salvataggio e le ultime operazioni economiche già fatte (docs/21.10, chiave unica). */
export interface Scheda { salvato: Salvataggio; operazioni: Esito[];
  /** la bancarella non ancora ripresa: la roba e gli Aurei veri li tiene quella zona, nel salvataggio c'è solo una copia da guardare. Assente = vale il salvataggio */ banco?: { zona: string; id: string };
  /** pagate al mercato da lontano e non ancora concluse: chi le trova le chiude, roba o Aurei indietro */ compere?: Compera[];
  /** una pratica di ordini e aste non ancora conclusa: quello che è uscito dalla borsa sta scritto qui finché il mercato non risponde */ pratica?: Pratica;
  /** gli Aurei per fondare la Compagnia sono usciti: chi la trova chiede com'è finita */ fondazione?: Fondazione;
  /** roba e Aurei in viaggio tra lui e la sua Compagnia: chi li trova richiede con lo stesso id e li conclude */ passaggi?: Passaggio[] }
/** Una cosa sola in viaggio. dona_esp, dona_aurei, metti: è già uscita dal personaggio; se la Compagnia dice di no torna. tesoro, prendi: non ha ancora niente. arrivato: è già suo, ma l'oggetto non aveva posto in borsa. chiusi: risposte che la Compagnia può dimenticare */
export interface Passaggio { id: string; op: string; compagnia: number; che: 'dona_esp' | 'dona_aurei' | 'metti' | 'prendi' | 'tesoro'; quanti: number; /** quello di chi dona, in quel momento */ livello: number; uid?: string; oggetto?: Oggetto; arrivato?: true }
/** quello che i membri di una Compagnia hanno fatto in una zona. chi: le chiavi di chi ha cacciato */ export interface Conteggio { mostri: number; pietre: number; elite: number; chi: string[] }
/** com'è finita una guerra tra Compagnie. squadra 0 = chi ha sfidato */ export interface EsitoCampo { annullata?: boolean; vince: 0 | 1 | null; punti: [number, number]; righe: RigaGuerra[] }
export interface Fondazione { id: string; op: string; costo: number }
/** Una compera da lontano: gli Aurei sono già usciti. `oggetto`: è già suo, ma non aveva posto in borsa. */
export interface Compera { id: string; op: string; zona: string; di: string; uid: string; prezzo: number; costo: number; oggetto?: Oggetto }
/** quello che chi compra da lontano chiede alla zona della bancarella. annulla: "se non l'hai già fatto non farlo più" */
export interface Ordine { id: string; di: string; uid: string; prezzo: number; commissione: number; a: string; regno: string; /** la mappa dove sta chi compra */ qui: string; annulla?: boolean }
export type EsitoOrdine = { ok: true; oggetto: Oggetto } | { ok: false; motivo: string };
/** la bancarella di `nome` come la tiene la sua zona. numero cresce a ogni cambio; id cambia ogni volta che si apre */
export interface Banco { nome: string; id: string; numero: number; stato: StatoBancarella }
/** Una riga del registro delle vendite (docs/13.4). prezzo: pagato, senza la commissione. quando: millisecondi */
export interface VenditaFatta { id: string; quando: number; zona: string; da: string; a: string; uid: string; oggetto: string; piu: number; quanti: number; prezzo: number; tassa: number; commissione: number }
/** quello che una zona dice al mercato. banco con stato null = ha chiuso */
export type Notizia = { banco: Omit<Banco, 'stato' | 'id'> & { zona: string; stato: StatoBancarella | null } } | { vendita: VenditaFatta };
export type Ricerca = Extract<Comando, { t: 'mercato' }>;
/** Quello che un ordine o un'asta chiede all'archivio (piazza.ts). `n` cresce sempre per la stessa persona. `aurei` e `oggetto`: usciti dalla borsa nella stessa scrittura che ha segnato questa pratica; se la risposta è no tornano indietro tutti */
export interface Pratica { id: string; n: number; op: string; fa: FaPiazza; aurei?: number; oggetto?: Oggetto; /** la risposta è già arrivata e quello che spettava è già dato: queste cose sono sue, ma in borsa non c'era posto */ arrivo?: Oggetto[] }
export type FaPiazza = { azione: 'metti'; partenza: number; subito?: number } | { azione: 'offri' | 'lascia' | 'annulla'; n: number } | { azione: 'ordina'; cosa: string; da?: number; quanti: number; prezzo: number } | { azione: 'vendi'; n: number; prezzo: number } | { azione: 'ritira'; prendi: { k: string; quanti: number }[] } | { azione: 'scrivi'; a: string; testo: string; aurei: number } | { azione: 'prendi' | 'butta'; n: number };
/** ok: `aurei` e `oggetti` entrano in borsa, quello che era uscito resta all'archivio. no: torna indietro quello che era uscito */
export type EsitoPratica = { ok: true; aurei?: number; oggetti?: Oggetto[]; dati?: unknown } | { ok: false; motivo: string; dati?: unknown };
/** conto: serve solo a non far trattare una persona con sé stessa; non arriva mai a chi gioca */ export interface ChiPiazza { nome: string; regno: string; conto: string; /** la mappa dove sta */ qui: string }
export type GuardaPiazza = Extract<Comando, { t: 'aste' }>;
/** una notizia per `a` (chiave del nome). n: la sua riga nell'archivio, per segnare che gliel'hanno detta */
export interface DettoPiazza { a: string; regno: string; n: number; che: NovitaPiazza['che'] | 'lettera'; id: string; piu: number; quanti: number; aurei: number }
export interface SalutoPiazza { novita: Omit<NovitaPiazza, 'fa' | 'nuova'>[]; aurei: number; cose: number; /** lettere non ancora lette */ lettere: number }
export interface PortaMercato {
  riceve(l: Notizia[]): Promise<void>;
  cerca(c: Ricerca, regno: string, qui: string): Promise<PaginaMercato>;
  /** ordini d'acquisto e aste */ piazza(chi: ChiPiazza, c: GuardaPiazza): Promise<PaginaAste | PaginaOrdini | MiaPiazza | ValorePiazza>;
  /** annulla: "se non l'hai già fatta non farla più" */ pratica(chi: ChiPiazza, q: Pratica, annulla: boolean): Promise<EsitoPratica>;
  cassa(nome: string): Promise<CassaPiazza & { chiavi: string[] }>; saluta(nome: string): Promise<SalutoPiazza>; /** la cassetta delle lettere */ lettere(nome: string): Promise<LetteraArrivata[]>;
  /** ha ordini, aste, offerte o cassa da ritirare? */ impegni(nome: string): Promise<boolean>; /** ha cambiato nome; ripeterlo non cambia niente */ rinomina(prima: string, dopo: string): Promise<void>; /** cancellato: via i suoi avvisi */ dimentica(nome: string): Promise<void>;
  /** chi di questi ha una bancarella aperta, e dove */ aperte(nomi: string[]): Promise<PostoBanco[]>;
  /** dove sta e quanto costa una cosa in vendita; null = non c'è più */ trova(di: string, uid: string): Promise<{ zona: string; oggetto: Oggetto; prezzo: number } | null>;
}
export interface Richiesta {
  zona: string; sessione: string; chiave: string; regno: string; /** il canale l'ha scelto il server, non chi gioca */ auto: boolean;
  /** l'impronta della parte segreta del gettone: il conto controlla che sia di un dispositivo ancora collegato. null = conto di prova, solo in locale */ impronta: string | null;
}
/** perché il personaggio viene chiesto da un'altra zona. resta = se c'è ancora, tienilo tu; cambio = lo stesso personaggio cambia canale; altro = si gioca con un altro */
export type Perche = 'resta' | 'cambio' | 'altro';
export type Cessione = { ok: true; /** null = qui non c'è: vale la scheda già scritta */ scheda: string | null } | { ok: false; motivo: 'resta' | 'combattimento' };
export interface PortaConto {
  prendi(chi: Richiesta): Promise<({ ok: true; scheda: Scheda | null } & Riguardo) | { ok: false; motivo: string; /** il personaggio va cercato in questa zona */ dove?: string }>;
  /** false = questa sessione non è più la proprietaria: il personaggio è altrove, non si scrive niente */
  salva(sessione: string, chiave: string, testo: string, lascia: boolean, /** cresce a ogni scheda della stessa sessione: una più vecchia arrivata tardi non copre quella nuova */ numero?: number, /** perché è cambiata: finisce nel registro */ perche?: string): Promise<boolean>;
  /** questo gettone vale ancora? */ vale(impronta: string): Promise<string | null>;
  blocca(nome: string, si: boolean): Promise<string[] | null>; /** di che regno è questo personaggio; null = non c'è più */ regnoDi(chiave: string): Promise<string | null>;
}
/** quello che la zona deve sapere di chi entra, oltre alla scheda */
export interface Riguardo { /** oggetti del magazzino del conto per un personaggio che nasce adesso */ magazzino?: Salvataggio['stato']['magazzino']; /** non può scrivere in chat fino a (millisecondi) */ mutoFino: number; /** non vuole leggere questi nomi */ bloccati: string[] }
/** Una segnalazione, con gli ultimi messaggi letti da chi segnala (docs/16.4). */
export interface Segnalazione { da: string; daConto: string; contro: string; perche: string; zona: string; messaggi: { da: string; testo: string; canale: string }[] }
/** chi chiede qualcosa alle Compagnie, com'è adesso nella sua zona */ export interface ChiCompagnia { nome: string; regno: Regno; livello: number; classe: Classe }
export type EsitoCompagnia = { ok: boolean; motivo?: string; dati?: unknown };
export type VistaCompagnia = Omit<Extract<Evento, { t: 'compagnia' }>, 't'>;
/** quello che l'archivio delle Compagnie dice a una zona. a: chiavi dei nomi */ export interface NotiziaCompagnia { a: string[]; vista?: VistaCompagnia; detto?: { chiave: string; valori: Record<string, string | number> }; chat?: { da: string; testo: string; mostra?: CosaMostrata } }
export interface PortaCompagnie {
  /** è entrato nel mondo: il suo stato. nato = il personaggio comincia adesso */ entra(chi: ChiCompagnia, nato: boolean): Promise<VistaCompagnia>;
  esce(nome: string, livello: number): Promise<void>;
  comando(chi: ChiCompagnia, c: Extract<Comando, { t: 'compagnia' }>): Promise<EsitoCompagnia & { vista?: VistaCompagnia }>;
  /** gli Aurei sono già usciti; lo stesso id ha sempre la stessa risposta */ fonda(chi: ChiCompagnia, id: string): Promise<EsitoCompagnia>;
  parla(nome: string, regno: string, testo: string, mostra?: CosaMostrata): Promise<EsitoCompagnia>;
  /** comanda una Compagnia con altri dentro */ comanda(nome: string): Promise<boolean>; /** perché la sua Compagnia non può restare senza di lui adesso; null = può */ trattiene(nome: string): Promise<'capitano' | 'compagnia_piena' | null>; /** ha chiesto di essere cancellato (si) o ci ha ripensato: finché aspetta non riceve il comando di nessuno. Ridà quello che direbbe `trattiene`, e se non è null non segna niente */ inPartenza(nome: string, si: boolean): Promise<'capitano' | 'compagnia_piena' | null>;
  /** il personaggio non c'è più */ cancellato(nome: string, regno: string): Promise<void>;
  /** roba e Aurei tra un giocatore e la sua Compagnia. Lo stesso id ha sempre la stessa risposta, finché non è `chiuso` */ passa(chi: ChiCompagnia, p: Passaggio): Promise<EsitoCompagnia & { vista?: VistaCompagnia }>;
  chiuso(ids: string[]): Promise<void>;
  /** per le missioni della settimana: Compagnia -> quello che ha fatto. `da`: la zona e il numero del pacco, che cresce sempre: ripetuto non conta due volte */ conta(l: [number, Conteggio][], da?: { zona: string; n: number }): Promise<void>;
  /** una guerra tra Compagnie è finita nel suo campo; ripetuto non paga due volte */ guerraFinita(zona: string, e: EsitoCampo): Promise<void>;
  /** ha cambiato nome: resta membro, col suo grado. Lo stesso id lo fa una volta sola */ rinominato(id: string, vecchio: string, nuovo: string, regno: string): Promise<void>;
}
export interface PortaZona {
  fetch(r: Request): Promise<Response>;
  /** un'altra zona vuole il personaggio: lo toglie dal mondo e lo consegna, oppure dice perché no (docs/21.8) */
  cede(conto: string, sessione: string, perche: Perche): Promise<Cessione>;
  /** questo gettone è stato scollegato: se sta giocando, esce */ scollega(conto: string, impronta: string | null): Promise<void>;
  /** una sanzione decisa adesso vale anche per chi sta già giocando */ silenzia(conto: string, fino: number): Promise<void>;
  /** quante persone ci giocano adesso */ presenti(): Promise<number>;
  /** uno che gioca nella zona di `r` è entrato o uscito: lo sanno i suoi amici che sono qui; risponde con chi non lo ha più tra gli amici */ amicoAltrove(r: RigaAltrove, dentro: boolean, a: string[]): Promise<string[]>;
  /** `da`, in un'altra zona, ha tolto `a` dagli amici */ amicoTolto(a: string, da: string): Promise<void>;
  /** un sussurro da un altro canale */ sussurro(da: string, a: string, testo: string, mostra?: CosaMostrata, /** la Compagnia di chi scrive */ compagnia?: number): Promise<EsitoSussurro>;
  /** notizie delle Compagnie per chi gioca qui */ compagnia(l: NotiziaCompagnia[]): Promise<void>;
  /** `a`, che gioca qui, accetta inviti di Compagnia da `da`? */ compagniaAccetta(a: string, da: string): Promise<boolean>;
  /** la bancarella di uno che gioca altrove; null = qui non ce n'è (più) una con questo id */ banco(nome: string, id: string): Promise<Banco | null>;
  /** il padrone, che gioca qui, ha venduto o la sua bancarella ha chiuso in un'altra zona */ bancoAltrove(b: Banco): Promise<void>;
  /** la roba della bancarella chiusa è scritta nella scheda del padrone: qui si può dimenticare */ bancoPreso(nome: string, id: string): Promise<void>;
  /** uno di un'altra zona compra da una bancarella di questa. Lo stesso id fa la cosa una volta sola */ ordine(o: Ordine): Promise<EsitoOrdine>;
  /** chi ha comprato ha tutto scritto: l'esito non serve più */ ordineChiuso(id: string): Promise<void>;
  /** notizie di ordini e aste per chi gioca qui; ridà quelle che ha detto davvero */ piazza(l: DettoPiazza[]): Promise<number[]>;
  /** uno ha cambiato nome, o non c'è più (null): lo sanno gli amici che giocano qui e chi non lo vuole leggere */ rinominato(vecchio: string, nuovo: string | null): Promise<void>;
  rapporto(): Promise<unknown>;
}
/** chi gioca, visto dalle altre zone; `zona` è "mappa/canale" */
/** dove una persona ha la bancarella aperta; fino: millisecondi */ export interface PostoBanco { nome: string; mappa: string; canale: number; fino: number }
export interface RigaAltrove { nome: string; zona: string; livello: number; classe: Classe; assente?: boolean; /** solo quando esce: la bancarella che lascia aperta */ banco?: PostoBanco }
export type EsitoSussurro = { ok: true; nome: string; assente: boolean } | { ok: false; motivo: string };
export interface PortaPresenze { segna(zona: string, vita: string, righe: RigaAltrove[], cerca: string[]): Promise<RigaAltrove[]>; esce(zona: string, nome: string): Promise<void>; dove(nome: string): Promise<string | null>; /** chi di questi è collegato, e dove */ trova(nomi: string[]): Promise<RigaAltrove[]>; /** le zone accese adesso */ zone(): Promise<string[]>;
  /** Solo nell'oggetto NOMI, che non è un regno: chi si chiama in un altro modo da quando qualcuno se l'è scritto. nuovo null = non c'è più */ rinomina(vecchio: string, nuovo: string | null): Promise<void>; /** di questi, chi è cambiato: [nome scritto, nome di adesso o null] */ nomi(l: string[]): Promise<[string, string | null][]>; /** quel nome adesso è di uno nuovo: non porta più a quello di prima */ rinato(nome: string): Promise<void> }
/** l'oggetto Presenze che ricorda i nomi cambiati, per tutti i regni */ export const NOMI = 'nomi';
interface Spazio<P> { getByName(nome: string, opz?: { locationHint?: string }): P }
export interface PortaIndice { prendi(chi: string): Promise<boolean>; chi(): Promise<string | null>; lascia(chi: string): Promise<void>; /** il nome non è più di `chi`, ma fino a quel momento non lo prende nessuno; intanto si sa come si chiama adesso */ riserva(chi: string, verso: string, fino: number): Promise<void>; /** il nome che ha preso il posto di questo, finché è riservato */ verso(): Promise<string | null> }
export interface PortaModerazione { segnala(s: Segnalazione): Promise<void> }
export interface Ambiente { ZONA: Spazio<PortaZona>; CONTO: Spazio<PortaConto>; /** nomi unici e codici di recupero: chi arriva primo tiene */ INDICE: Spazio<PortaIndice>; MODERAZIONE: Spazio<PortaModerazione>; /** uno per regno: in quale canale gioca ognuno */ PRESENZE: Spazio<PortaPresenze>; /** uno solo: tutte le bancarelle di tutti i canali */ MERCATO: Spazio<PortaMercato>; /** una sola: tutte le Compagnie */ COMPAGNIE: Spazio<PortaCompagnie>; /** da quali pagine si può chiamare l'accesso, divise da virgola; vuoto = solo la stessa pagina */ ORIGINI?: string; /** segreto: solo il nome sta nel repository. Senza, fuori dalla prova locale l'accesso con e-mail resta chiuso */ EMAIL_PEPE?: string; /** quanti giocatori prima che chi non sceglie il canale venga mandato in un altro: non è un limite, chi sceglie entra sempre */ CONSIGLIATI_PER_CANALE: string; CANALI: string; /** solo in locale: apre /stato */ PROVA?: string }
/** docs/21.8: "Cambio canale: 3 secondi, mai in combattimento, uno al minuto" */
export const CAMBIO_MS = 3000, UN_CAMBIO_OGNI_MS = 60_000;
/** Zone e conti nascono in Europa occidentale. */
export const DOVE = { locationHint: 'weur' };
