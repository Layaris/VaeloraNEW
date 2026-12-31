// IL NUCLEO: tipi comuni ai sistemi della simulazione. Ogni sistema sta nella sua cartella e parla con gli altri SOLO da qui.
// Si può AGGIUNGERE (campi facoltativi, funzioni nuove), mai togliere o rinominare.
import type { FineSfida } from './guerra/visita.ts';
import type { AspettoFamiglio, Azione, Classe, Comando, CosaChiesta, CosaMostrata, Evento, Fattezze, FormaPericolo, IdEntita, MappaSim, Oggetto, PostoEquip, Rarita, Regno, SegnoCompagnia, StatoBancarella, StatoGiocatore, StatoGruppo, TipoEntita } from '@vaelora/protocol';
import type { Caso } from '@vaelora/shared';

/** Effetto a tempo su un'entità. id stabile (es. 'stordimento', 'rallentamento', 'veleno', 'furia_guerriera'). */
export interface Effetto { id: string; finoA: number; da?: IdEntita; valore?: number; stat?: Record<string, number>; prossimoTick?: number; dati?: Record<string, number> }

/** posti privati di chi tiene conti su un'entità: simboli, così non si copiano e non si salvano */
export const VISTA = Symbol('vista'), POSTO = Symbol('posto'), APPUNTI = Symbol('appunti');
export interface Entita {
  id: IdEntita; tipo: TipoEntita; modello: string; nome: string; livello: number;
  x: number; z: number; dir: number;
  /** raggio del corpo, metri */ raggio: number;
  vita: number; vitaMax: number;
  attacco: number; difesa: number; /** 0..1 */ critico: number; /** m/s */ velocita: number;
  azione: Azione; /** ora in cui l'azione finisce (0 = libera) */ azioneFinoA: number;
  effetti: Effetto[];
  /** ultimo danno dato o ricevuto: serve per "in combattimento" */ ultimoScontro: number;
  morto: boolean;
  regno?: Regno; corpo?: 'm' | 'f'; fattezze?: Fattezze; rarita?: Rarita; ostile?: boolean;
  /** titolo della Fama, da -4 a 4 (docs/11.6), e se è in modalità libera: si vedono sopra la testa */ fama?: number; libera?: boolean; /** porta il Mantello: il titolo non si vede */ coperto?: boolean; /** in sella: stadio della cavalcatura */ sella?: number; /** sta seduto a terra */ seduto?: boolean; /** il famiglio che lo segue, com'è adesso: quando cambia si mette un oggetto nuovo */ famiglio?: AspettoFamiglio;
  aspetto?: { arma?: string; armatura?: string; piuArma: number; piuArmatura: number; tinta?: string };
  /** un soldato che aiuta questo giocatore: colpisce i mostri, nessuno lo colpisce */ alleato?: IdEntita; /** il titolo di una missione che ha scelto di portare */ titolo?: string; /** la Compagnia: la decide il server (sociale/compagnia.ts), qui serve a mostrarla e a non colpirsi */ compagnia?: SegnoCompagnia;
  /** chi può vederla (assente = tutti): la vista la nasconde agli altri */ visibileA?: IdEntita[];
  /** nel campo delle Tre Torri: 0 o 1. Conta solo questa per dire chi è nemico (guerra/index.ts) */ squadra?: 0 | 1;
  g?: DatiGiocatore; m?: DatiMostro; p?: DatiPietra; b?: DatiBottino;
  /** la prova della Via può stare dentro il Borgo: in questo cerchio il giocatore e la sua Ombra combattono tra loro, e con nessun altro */ sfida?: { con: IdEntita; x: number; z: number; raggio: number };
  /** un manichino d'allenamento: di chi è. Solo lui lo colpisce, non cade e non vale niente */ finto?: IdEntita; /** si sta allenando: quello che fa non tocca nessun altro */ prova?: boolean;
  /** se c'è, infliggi moltiplica il danno subito per questo valore (scudo alzato, guscio, luna piena...) */ difende?: (da: Entita, /** com'è il colpo: chi conta i colpi non conta veleni e bruciature */ tipo?: Colpo['tipo']) => number;
  /** posto privato della vista: qui sta quello che ha già preparato di questa entità (un simbolo: non si copia e non si salva) */ [VISTA]?: unknown;
  /** dove sta nella griglia (griglia.ts) */ [POSTO]?: unknown;
  /** conti già fatti del combattimento (combattimento/appunti.ts) */ [APPUNTI]?: unknown;
}

/** Tutto ciò che è solo dei giocatori. StatoGiocatore (contratto) è la parte visibile e salvata; il resto è di lavoro. */
export interface DatiGiocatore {
  stato: StatoGiocatore;
  /** campi di StatoGiocatore cambiati dopo l'ultimo invio: la vista li manda in un solo evento 'stato' */
  sporco: Set<keyof StatoGiocatore>;
  /** ultimo 'n' di muovi elaborato */ n: number;
  bersaglio: IdEntita | null;
  invulnerabileFinoA: number;
  /** ora dell'ultimo comando (non 'eco'): dopo 2 minuti è inattivo per il gruppo */ ultimaAzione?: number;
  /** spazio privato dei sistemi: ognuno usa solo la sua chiave */
  combattimento: Record<string, any>; oggetti: Record<string, any>; gruppo: Record<string, any>;
}
export interface DatiMostro {
  dato: string; branco: number; casa: { x: number; z: number };
  /** se evocato da una Pietra */ pietra?: IdEntita;
  /** danno fatto da ogni giocatore, per bottino ed esperienza */ danni: Map<IdEntita, number>;
  minaccia: Map<IdEntita, number>;
  moltEsp: number; ia: Record<string, any>;
}
export interface DatiPietra { dato: string; danni: Map<IdEntita, number>; ondata: number; lavoro: Record<string, any> }
export interface DatiBottino { oggetto?: Oggetto; aurei?: number; /** chi può raccogliere (vuoto = tutti) */ di: IdEntita[]; riservatoFinoA: number; sparisceA: number; /** niente raccolta automatica (buttato a terra) */ aMano?: boolean; /** dopo riservatoFinoA lo prende chiunque di questi, fino a tuttiA; poi tutti */ gruppo?: IdEntita[]; tuttiA?: number; /** caduto a un giocatore battuto */ perso?: boolean }

export type Destinatari = { vicino: { x: number; z: number; raggio?: number }; /** per i colpi, se `vicino` è chi lo prende: chi lo dà. Così non si cercano per numero */ da?: Entita } | { solo: IdEntita } | { a: IdEntita[] } | 'tutti';

/** Fatti interni, tra sistemi (non vanno al client). */
export interface PezzoScambiato { uid: string; id: string; quanti: number; piu: number; rarita: string }
export interface FattiInterni {
  danno: { da: Entita; a: Entita; danno: number; /** restituito dall'armatura, non voluto */ riflesso: boolean; /** veleno o bruciatura messi prima, non un colpo di adesso */ dot?: boolean };
  /** l'entità è appena arrivata a vita 0: chi ha competenza reagisce (esperienza, bottino, ricomparsa, ondate) */
  morte: { chi: Entita; da?: Entita };
  entrato: { chi: Entita }; uscito: { chi: Entita };
  /** sta per uscire e non è ancora stato salvato: chi ha in sospeso Aurei o cose li sistema adesso */ esce: { chi: Entita };
  /** battuto da un giocatore: qualcosa è caduto o l'anello si è spezzato. Chi ha perso va salvato prima che un altro raccolga */ perduto: { chi: Entita; da: Entita };
  /** duello finito: per il registro e per salvare insieme tutti e due */ duello: { vince: Entita; perde: Entita; scommessa: number };
  livello: { chi: Entita };
  /** esperienza guadagnata, tutto compreso */ esperienza: { chi: Entita; quanta: number };
  /** a chi vale la caduta di un mostro o di una Pietra: chi l'ha abbattuto o aiutato abbastanza, e tutti i suoi compagni vicini e attivi */ abbattuto: { chi: Entita; cosa: Entita };
  /** scambio diretto riuscito: per il registro e per salvare insieme tutti e due (docs/13.4) */ scambio: { da: Entita; a: Entita; aureiDa: number; aureiA: number; daDa: PezzoScambiato[]; daA: PezzoScambiato[] };
  /** la bancarella di `nome` è cambiata: `stato` è quella vera e va salvata subito, anche se il padrone non è qui. vendita: chi ha comprato va salvato insieme (docs/13.4) */ bancarella: { nome: string; padrone?: Entita; stato: StatoBancarella; vendita?: { /** assente = ha comprato da lontano */ a?: Entita; nome: string; cosa: PezzoScambiato; prezzo: number; tassa: number } };
  /** guerre partite da questa valle: chi ospita la simulazione le tiene scritte e le ridà con `riprendi` quando la valle si riaccende. chi: quelli a cui è cambiato il biglietto, da salvare nella stessa scrittura */ guerre_partite: { chi: Entita[]; guerre: GuerraPartita[] };
  /** cambia zona: chi ospita la simulazione lo fa uscire da qui (salvato) ed entrare in `verso`, 'mappa' o 'mappa/canale' */ passa: { chi: Entita; verso: string };
  /** una guerra tra Compagnie è finita: chi ospita la simulazione lo dice all'archivio, una volta sola, insieme alle schede di chi c'era */ sfida_finita: { chi: Entita[]; fine: FineSfida };
  /** vita davvero ridata: per la minaccia (0,5 a punto) */ cura: { da: Entita; a: Entita; quanta: number };
}

export interface Mondo {
  /** secondi di simulazione */ ora: number;
  passo: number; seme: number;
  /** secondi dell'orologio vero (opz.inizio + ora), per le attese che durano anche da scollegati */ adesso(): number;
  mappa: MappaSim; caso: Caso;
  entita: Map<IdEntita, Entita>;
  /** le stesse, nello stesso ordine: chi le guarda tutte a ogni passo le scorre in metà tempo. Si legge soltanto, e non mentre qualcuno nasce o sparisce */ elenco: readonly Entita[];
  /** solo giocatori */ giocatori: Map<IdEntita, Entita>;
  nuovoId(): IdEntita;
  /** campi facoltativi con valori di riposo; assegna id e la mette in griglia */
  aggiungi(e: Partial<Entita> & Pick<Entita, 'tipo' | 'modello' | 'nome' | 'livello' | 'x' | 'z'>): Entita;
  togli(id: IdEntita, motivo: 'morto' | 'raccolto' | 'uscito'): void;
  /** entità vive (o tutte) il cui centro è entro raggio, in ordine di id. */
  vicine(x: number, z: number, raggio: number, tipo?: TipoEntita, anchePerMorti?: boolean, /** altra condizione, provata prima di mettere in ordine: nella folla risparmia molto */ tieni?: (e: Entita, /** distanza al quadrato */ d2: number) => boolean): Entita[];
  /** corpi vivi che toccano il cerchio (centro entro raggio + il loro corpo) e, se c'è, la forma girata verso `dir` (come toccaForma), in ordine di id; `vale(chi, corpo)` si chiede solo a loro. Per i colpi: nella folla costa molto meno di vicine. `vale` sia sempre la stessa funzione, non una nuova a ogni ricerca */
  toccati(x: number, z: number, raggio: number, chi: Entita, vale: (chi: Entita, e: Entita) => boolean, forma?: FormaPericolo, dir?: number): Entita[];
  /** da chiamare quando un'entità si sposta di colpo (spinta, scatto, teletrasporto): chi la cerca in questo stesso passo la trova dov'è */ spostato(e: Entita): void;
  manda(e: Evento, a: Destinatari): void;
  /** segna un campo dello stato del giocatore da rimandare al client */
  sporca(e: Entita, ...campi: (keyof StatoGiocatore)[]): void;
  quando<K extends keyof FattiInterni>(fatto: K, f: (d: FattiInterni[K]) => void): void;
  annuncia<K extends keyof FattiInterni>(fatto: K, d: FattiInterni[K]): void;
  dopo(secondi: number, f: () => void): void;
  s: Sistemi;
}

/** Ogni sistema: un passo da 0,05 s e i comandi che capisce (ritorna true se il comando era suo). */
export interface Sistema {
  passo?(dt: number): void;
  comando?(e: Entita, c: Comando): boolean;
}

export interface Colpo {
  /** moltiplicatore dell'attacco */ coeff: number;
  tipo: 'normale' | 'abilita' | 'dot'; mossa?: string; /** metri di spinta */ spinta?: number;
  /** bonus aggiuntivo 0.2 = +20% */ bonus?: number; critico?: boolean; senzaCritico?: boolean;
  /** danno già calcolato: salta la formula */ fisso?: number; /** con `fisso`: è già quello giusto, i bonus di chi colpisce e le riduzioni di chi subisce ci sono già (famigli) */ esatto?: boolean;
  /** 0.3 = +30% di probabilità di critico, solo per questo colpo */ critExtra?: number; /** 0.2 = ignora il 20% della difesa */ perfora?: number; /** 0.2 = se è critico fa x2 invece di x1,8 */ critDanno?: number;
}
export interface SistemaCombattimento extends Sistema {
  /** calcola e applica un colpo, manda 'colpo', annuncia 'danno' e se serve 'morte'. Ritorna il danno fatto. */
  infliggi(da: Entita, a: Entita, colpo: Colpo): number;
  cura(da: Entita, a: Entita, quanta: number): number;
  /** controlli con resistenza crescente. false = immune */
  effetto(su: Entita, ef: { id: string; durata: number; valore?: number; stat?: Record<string, number>; da?: Entita; dati?: Record<string, number>; /** il grado dell'abilità: chi guarda vede il bagliore giusto */ grado?: 'C' | 'B' | 'A' | 'S' }): boolean;
  togliEffetto(su: Entita, id: string): void;
  ha(e: Entita, id: string): boolean;
  /** sposta con ostacoli, bordo della mappa, pendii. Ritorna false se bloccata. */
  sposta(e: Entita, dx: number, dz: number): boolean;
  /** velocità vera, con effetti (0 se stordito o bloccato) */
  velocita(e: Entita): number;
  puoAgire(e: Entita): boolean;
  nellaForma(forma: FormaPericolo, x: number, z: number, dir: number, e: Entita): boolean;
  nemici(a: Entita, b: Entita): boolean;
  inCombattimento(e: Entita): boolean;
  /** duello accettato in corso (docs/11.3): niente pozioni */ inDuello(e: Entita): boolean;
  /** il client è ripartito da capo: gli si ridice il duello in corso */ rientra(e: Entita): void;
  /** mostra il segnale a terra e dopo durata colpisce chi è dentro (il colpo opzionale può essere sostituito da una funzione) */
  pericolo(da: Entita, forma: FormaPericolo, x: number, z: number, dir: number, durata: number, colpo: Colpo | ((presi: Entita[]) => void)): void;
}
/** cose che si fanno stando fermi (giocatore/canto.ts), una alla volta */
export interface SistemaCanti extends Sistema {
  /** false = ne sta già facendo un'altra. id: l'effetto che si vede su di lui e su `anche`. op: quella dell'esito 'interrotto'. vale: provata a ogni passo, false = si interrompe */
  inizia(e: Entita, c: { id: string; op: string; sec: number; anche?: Entita[]; vale?(): boolean; fine(): void; rotto?(): void }): boolean;
  occupato(e: Entita): boolean;
}
export interface SistemaGiocatore extends Sistema {
  /** chi era a terra torna in piedi dov'è, come quando si rialza da solo */ inPiedi(e: Entita): void;
  /** crea il personaggio nuovo o da salvataggio e lo mette nel mondo */
  crea(c: Extract<Comando, { t: 'entra' }>, salvato?: Salvataggio): Entita;
  /** ricalcola attacco, difesa, vita massima... da livello, caratteristiche, oggetti (s.oggetti.bonus), effetti, gruppo */
  ricalcola(e: Entita): void;
  esperienza(e: Entita, quanta: number, dettaglio?: { base: number; bonusGruppo: number; affiatamento: number; catena: number }): void;
  aurei(e: Entita, quanti: number): boolean;
  salva(e: Entita): Salvataggio;
  /** l'abilità di base al livello giusto, se intanto si è saliti */ imparaBase?(e: Entita): void;
}
export interface SistemaAllenamento extends Sistema { /** esegue f con le abilità vere al loro posto: per salvare */ comePrima<T>(e: Entita, f: () => T): T; rientra(e: Entita): void }
/** 'ladro' esce dalla Pietra d'Oro, le altre si incontrano tra i branchi */
export type Sorpresa = 'dorato' | 'antico' | 'portatore' | 'smarrito' | 'ladro';
export interface SistemaMostri extends Sistema {
  crea(dato: string, x: number, z: number, opz?: { branco?: number; pietra?: IdEntita; livello?: number; moltVita?: number; bersaglio?: IdEntita; /** incontri rari tra i branchi (docs/30.3) */ sorpresa?: Sorpresa }): Entita;
  /** i mostri entro il raggio che non stanno combattendo vengono verso di lui (docs/06.7). Quanti sono */ raduna(e: Entita, raggio: number): number;
}
export interface SistemaPietre extends Sistema {
  /** annuncio e caduta (3 s). Ritorna l'id che avrà la pietra. */
  faiCadere(dato: string, x: number, z: number, speciale?: 'oro' | 'muta'): IdEntita;
}
/** Quello che ognuno porta nel suo salvataggio per ritrovare i compagni anche se la zona è caduta e il gruppo non esiste più da nessuna parte: le chiavi di rientro di tutti, chi era il capo, da quando (orologio vero, secondi). `insieme` in minuti: ai secondi non ci tiene nessuno, e la scheda non cambia di continuo. */
export interface Ricordo { chiavi: string[]; capo: string; modo: 'equa' | 'livello'; insieme: number; da: number }
export interface SistemaGruppo extends Sistema {
  /** quello che serve a ritrovare i compagni se la zona cade: va nel salvataggio, e da lì torna qui prima di 'entrato' */ ricordo(e: Entita): Ricordo | undefined; ricorda(e: Entita, ricordo: unknown, da: unknown): void;
  /** membri (anche lontani); da solo = [e] */ membri(e: Entita): Entita[];
  /** membri entro il raggio di condivisione e attivi */ vicini(e: Entita): Entita[];
  stesso(a: Entita, b: Entita): boolean;
  stato(e: Entita): StatoGruppo | null;
  /** esperienza, catena, Aurei e bottino per un mostro o una pietra caduti, secondo i danni segnati in m.danni / p.danni */ premia(caduto: Entita): void;
  /** legge un Trattato di Comando: lo chiama chi gestisce gli oggetti, e se ok ne consuma uno */ leggiTrattato(e: Entita): { ok: boolean; motivo?: string; dati?: unknown };
}
export interface SistemaMestieri extends Sistema {
  /** mangia un piatto; vicino a un falò lo dà anche ai compagni di gruppo seduti lì (docs/14.5). Chi gestisce gli oggetti lo toglie dalla borsa se ok */ mangia(e: Entita, id: string): { ok: boolean; motivo?: string; dati?: unknown };
  /** il client è ripartito da capo */ rientra(e: Entita): void;
}
export interface SistemaMissioni extends Sistema {
  /** è successa una cosa che le missioni possono contare: fai = 'uccidi', 'pietra', 'potenzia'... cosa = id di quello che si è fatto */
  fatto(e: Entita, fai: string, cosa: string, quanti?: number): void;
  /** il prossimo potenziamento fino a questo grado è un tentativo di missione, che riesce sempre (docs/10, Atto 1) */ fabbroSicuro(e: Entita, grado: number, posto?: string): boolean;
  /** quanti mostri nella prima ondata di questa Pietra, se è quella che la sua storia gli chiede adesso */ primaOndata(e: Entita, pietra: string): [number, number] | undefined;
  /** ha una missione con questo passo ancora da fare */ aperta(e: Entita, fai: string): boolean;
}
export interface BonusOggetti { attArma: number; difesa: number; /** somma delle incisioni per tipo */ incisioni: Record<string, number>; arma: { tipo: string; livello: number; piu: number } | null }
export interface SistemaOggetti extends Sistema {
  crea(id: string, opz?: { quanti?: number; piu?: number; rarita?: Rarita; incisioni?: { tipo: string; valore: number }[]; /** solo Cuore di Pietra: livello della Pietra o del boss */ livello?: number }): Oggetto;
  /** false = borsa piena */ dai(e: Entita, o: Oggetto): boolean;
  /** corredo iniziale della classe: indossa e mette in borsa */ corredo(e: Entita): void;
  bonus(e: Entita): BonusOggetti;
  /** mette a terra oggetti o Aurei ad arco attorno al punto */
  /** di: chi ha il turno; gruppo: chi può prenderlo dopo, prima di tutti gli altri (solo per quello che cade a un giocatore battuto) */ lascia(x: number, z: number, cosa: { oggetto?: Oggetto; aurei?: number }[], di: IdEntita[], gruppo?: IdEntita[]): void;
  /** bottino di un mostro o di una Pietra secondo dati/oggetti.json e pietre-mistiche.json */
  bottinoDi(caduto: Entita, di: Entita[], /** solo Pietre: resta soltanto il libro d'abilità */ soloLibro?: boolean): void;
  /** il client è ripartito da capo: gli si ridice quello che aspetta una risposta (dadi aperti) */ rientra?(e: Entita): void;
  /** il famiglio raccoglie questa cosa per il padrone, entro tanti metri: solo se è già sua e se c'è posto. Manda da sola l'esito 'raccogli' */ prendi?(e: Entita, b: Entita, metri: number): boolean;
}
/** famigli (docs/14.2). Contro i giocatori e in duello rispondono tutti 0 */
export interface SistemaFamigli extends Sistema {
  /** dà un famiglio Cucciolo senza uovo (missioni). dati = { uid, specie } */ dai(e: Entita, specie: string): { ok: boolean; motivo?: string; dati?: unknown };
  /** apre un uovo; chi gestisce gli oggetti lo toglie dalla borsa se ok */ apri(e: Entita, id: string): { ok: boolean; motivo?: string; dati?: unknown };
  /** quanto rende adesso questa utilità di dati/famigli.json ('esperienza', 'aurei', 'difesa'), 0 = niente */ vale(e: Entita, utilita: string): number;
  /** danno in più del padrone contro `a` */ danno(e: Entita, a: Entita): number;
  /** il padrone ha avuto tanta esperienza da un mostro */ cresce(e: Entita, esperienza: number): void;
  /** le uova che lascia un mostro o una Pietra */ uova(caduto: Entita, di: Entita[]): { oggetto: Oggetto; di: Entita; dado: boolean }[];
  /** ha preso un pesce che vuole una canna di questo grado: forse con lui sale un uovo */ pescato(e: Entita, canna: number): void;
  /** un uovo vinto al dado: la sua garanzia riparte */ avuto(e: Entita, id: string): void;
  rientra(e: Entita): void;
}
export interface SistemaSociale extends Sistema {
  /** `e` accetta questa richiesta da `da`? (docs/17.8: da tutti, solo da amici, da nessuno; mai da chi ha bloccato) */ accetta(e: Entita, da: Entita, /** manca: basta che non l'abbia bloccato */ cosa?: CosaChiesta): boolean;
  /** true = il messaggio è già stato trattato (sussurro, o canale del regno prima del livello) */ chat(e: Entita, c: Extract<Comando, { t: 'chat' }>): boolean;
  /** la cosa che accompagna un messaggio (docs/16.1), come la vede il server; niente se non c'è o non è sua */ mostra(e: Entita, q: Extract<Comando, { t: 'chat' }>['mostra']): { mostra?: CosaMostrata };
  /** dal server: uno che qui non c'è ha cambiato nome, o non esiste più (null): chi lo ha tra gli amici lo ritrova giusto */ rinominato(vecchio: string, nuovo: string | null): void;
  /** dal server: i nomi che questo giocatore ha bloccato, tutti, all'ingresso e a ogni cambio */ ignora(id: IdEntita, nomi: string[]): void;
  rientra(e: Entita): void;
}
export interface SistemaBancarelle extends Sistema {
  /** uno che gioca altrove ha comprato con la ricerca al mercato: paga e riceve nel suo canale, qui si toglie la roba e si mette da parte il guadagno */ daLontano(nome: string, uid: string, prezzo: number, a: string): { ok: true; oggetto: Oggetto; prezzo: number; tassa: number; netto: number } | { ok: false; motivo: string };
  /** dove sta la bancarella aperta di questo giocatore, anche se lui non c'è */ aperta(nome: string): { x: number; z: number } | null;
  /** di chi è la bancarella con questo numero */ padrone(id: IdEntita): string | undefined;
  /** dal server: rimette al suo posto una bancarella rimasta aperta (il canale è ripartito) o dice al padrone, che è qui, com'è quella che ha in un altro canale */ metti(nome: string, stato: StatoBancarella): void;
  /** toglie dalla borsa una cosa da vendere, tutta o una parte, con le stesse regole di una bancarella: chi chiama la mette al sicuro nella stessa scrittura */ stacca(e: Entita, casella: number, quanti?: number): Oggetto | { motivo: string };
  /** il client è ripartito da capo */ rientra(e: Entita): void;
}
/** fermento: per quanto si moltiplica `cosa` di questo mostro se è nato in una zona in fermento (docs/30.7), altrimenti 1 */
export interface SistemaMondo extends Sistema { fermento(e: Entita, cosa: 'esperienza' | 'aurei'): number }
/** la Cripta (docs/09): la porta nella valle, le tre sale dentro */
export interface SistemaCripta extends Sistema {
  /** chi arriva da un'altra mappa: dove si trova qui */ arriva(s: Salvataggio): Salvataggio;
  /** il Re è sceso sotto una delle sue soglie: 0 e 1 = servi, 2 = furia */ soglia(e: Entita, quale: number, b: Entita): void;
  rientra(e: Entita): void;
}
/** la guerra delle Tre Torri: nella valle l'iscrizione, nel campo la battaglia */
export interface GuerraPartita { id: string; /** orologio vero, secondi */ inizio: number; quanti: number }
export interface SistemaGuerra extends Sistema {
  /** solo nella valle: le guerre partite da qui prima che si spegnesse o cadesse */ riprendi?(guerre: GuerraPartita[]): void;
  arriva(s: Salvataggio): Salvataggio; rientra(e: Entita): void;
  /** nel campo nessuno si può colpire: non è ancora cominciata, o è finita */ ferma: boolean;
  /** solo nella sala di una Compagnia. stanze: quelle costruite; caccia: non è più dei loro, esce */ sala?: { stanze(l: readonly string[]): void; caccia(e: Entita): void };
  /** SOLO per provarla da soli: apre l'iscrizione adesso, comincia tra tanti secondi, basta un giocatore. Il server non la chiama mai */ prova?(o: { iscrizione: number; attesa: number }): void;
}
export interface Sistemi { allenamento?: SistemaAllenamento; canti: SistemaCanti; combattimento: SistemaCombattimento; giocatore: SistemaGiocatore; mostri: SistemaMostri; pietre: SistemaPietre; gruppo: SistemaGruppo; oggetti: SistemaOggetti; mondo: SistemaMondo; missioni?: SistemaMissioni; mestieri?: SistemaMestieri; cavalcatura?: Sistema; ricerche?: Sistema; sociale?: SistemaSociale; bancarelle?: SistemaBancarelle; famigli?: SistemaFamigli; cripta?: SistemaCripta; guerra?: SistemaGuerra }

export interface Salvataggio { versione: 1; stato: StatoGiocatore; x: number; z: number; extra: Record<string, unknown> }
export type { Azione, Classe, Comando, Evento, FormaPericolo, IdEntita, MappaSim, Oggetto, PostoEquip, Rarita, Regno, StatoGiocatore, StatoGruppo, TipoEntita };
