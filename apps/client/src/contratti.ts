// Contratto tra le parti del client. Chi disegna il mondo (A) e chi fa interfaccia e audio (B) si parlano solo da qui.
import type { Comando, Evento, IdEntita, StatoGiocatore, StatoGruppo } from '@vaelora/protocol';

/** Azioni uguali per tastiera, tocco e gamepad: il gioco non sa da dove arrivano. */
export type AzioneGioco =
  | { a: 'muovi'; x: number; y: number }            // levetta, -1..1, y in avanti
  | { a: 'camera'; dx: number; dy: number }         // trascinamento in pixel
  | { a: 'zoom'; d: number }
  | { a: 'attacca'; premuto: boolean }
  | { a: 'abilita'; casella: number; /** tasto tenuto premuto: va in `carico` del comando 'abilita' */ carico?: true } // 0..5
  | { a: 'schiva' } | { a: 'salta' } | { a: 'interagisci' } | { a: 'raccogli' }
  | { a: 'pozione'; tipo: 'vita' | 'mana' }
  | { a: 'bersaglio' }
  | { a: 'vai'; x: number; z: number };             // cammino automatico dalla mappa

/** Quello che il mondo 3D dice all'interfaccia a ogni fotogramma. */
/** La gente del Borgo che si vede attorno a chi gioca: dove sta la testa sullo schermo e a quanti metri è. */
export interface Gente { notte: number; pioggia: number; persone: { id: string; x: number; y: number; lontano: number }[] }
export interface VistaMondo {
  /** chi c'è in piazza qui attorno (nessuno fuori dal Borgo e sotto terra) */ gente?(): Gente | null;
  /** pixel CSS; null = fuori dallo schermo o nascosto */
  sulloSchermo(id: IdEntita, alzaMetri: number): { x: number; y: number; distanza: number } | null;
  /** dove sta davvero la cima della testa di un altro giocatore, anche piegato in un colpo; per chi è a terra, appena sopra il petto. null = non si sa: vale sulloSchermo */ cima?(id: IdEntita, steso: boolean): { x: number; y: number; distanza: number } | null;
  /** il proprio famiglio, se si vede: dove sta la cima della sua testa e il gesto che ha appena fatto da sé (dati/famigli.json, abitudini), detto una volta sola */ famiglio?(): { x: number; y: number; distanza: number; gesto: string } | null;
  io: { x: number; z: number; dir: number; dirCamera: number };
  bersaglio: IdEntita | null;
  luogo: string; canale: string; /** si sta combattendo: i lavori che possono aspettare aspettano, i fotogrammi servono alla lotta */ lotta?: boolean;
  /** true = sulloSchermo segue il corpo disegnato anche per le persone (il Fabbro sta davanti all'incudine, non sul suo punto della mappa) */ corpiVeri?: boolean;
}

export interface Interfaccia {
  /** dove è scritto adesso il nome (o la barra) di qualcuno: x, y, largo, alto; per le prove */ nomeDi?(id: IdEntita): readonly number[] | undefined;
  /** Tutti gli eventi della simulazione passano anche di qui. */
  evento(e: Evento): void;
  /** Una volta per fotogramma. L'interfaccia decide da sola di lavorare meno spesso. */
  aggiorna(dt: number, vista: VistaMondo): void;
  /** true = nascondi nomi 3D e ferma l'attacco col clic */
  readonly finestraAperta: boolean;
  readonly stato: StatoGiocatore | null;
  readonly gruppo: StatoGruppo | null;
  /** apre una finestra dal mondo 3D: 'fabbro', 'negozio' (dati: id del negozio), 'borsa', 'personaggio', 'abilita', 'mappa', 'gruppo', 'impostazioni' */
  apri?(finestra: string, dati?: string): void;
  /** il giocatore ha toccato o cliccato questa persona nel mondo e il personaggio l'ha raggiunta: come premere F lì davanti */
  interagisci?(id: IdEntita): void;
}
/** Quello che serve quando si gioca in rete. `servizio` nasce da creaServizio (interfaccia/accesso/servizio.ts), gli altri due dal trasporto in rete. */
export interface ReteGioco { servizio: import('./interfaccia/accesso/servizio.ts').Servizio; canale(): number | null; cambiaCanale(n: number): void }
export type CreaInterfaccia = (radice: HTMLElement, opz: { invia(c: Comando): void; azione(a: AzioneGioco): void; tocco: boolean; /** solo in rete */ rete?: ReteGioco; /** chiamata all'avvio e quando il giocatore sposta i cursori: da copiare in audio.volumi */ volumi?(v: Audio3D['volumi']): void; /** facoltativa: disegna su questa tela il viso vero di chi gioca */ viso?(tela: HTMLCanvasElement): void; /** facoltativa: mette il modello 3D vivo dentro il quadro della finestra Personaggio (una tela larga quanto il quadro). Se torna una funzione il disegno fisso non si vede; la funzione viene chiamata alla chiusura */ figura?(quadro: HTMLElement, stato: StatoGiocatore): (() => void) | void }) => Interfaccia;

export interface Audio3D {
  /** da chiamare dentro il primo tocco */
  sblocca(): Promise<void>;
  evento(e: Evento, dove?: { x: number; y: number; z: number }): void;
  /** suoni che nascono dalle animazioni: 'passo_terra', 'passo_erba', 'fendente', 'schivata'... */
  suona(id: string, dove?: { x: number; y: number; z: number }, volume?: number, /** secondi */ ritardo?: number, /** 1 = com'è, 2 = un'ottava sopra */ tono?: number): void;
  /** il proprio colpo parte adesso, sotto le dita, prima che il server risponda. impatti: secondi da adesso */ mia?(mossa: string, durata: number, impatti: readonly number[]): void;
  /** un corpo reagisce a un colpo: l'istante che si vede è quello in cui si sente */ tocca?(a: number, da: number, mossa: string, tipo: string, critico: boolean, dove?: { x: number; y: number; z: number }, /** vero: lo dice il server; falso: l'ho visto io e la conferma arriverà */ vero?: boolean): void;
  /** un corpo che muore batterà a terra fra `tra` secondi: lo sa chi lo disegna, un orso ci mette più di un lupo */ schianta?(chi: number, tra: number, dove: { x: number; y: number; z: number }): void;
  ambiente(id: string): void;
  /** ora e tempo che fa: quanto è notte e quanto piove (0..1), e se in questo momento tuona */ cielo?(notte: number, pioggia: number, tuono: boolean): void;
  /** suono continuo fermo in un punto (forgia, ruscello): ritorna come fermarlo */
  punto?(id: string, dove: { x: number; y: number; z: number }, volume?: number): () => void;
  aggiorna(dt: number, orecchio: { x: number; y: number; z: number; dir: number }, inCombattimento: boolean): void;
  volumi: { generale: number; musica: number; effetti: number; ambiente: number; /** destra e sinistra uguali, per chi sente da un orecchio solo */ mono?: boolean };
}
export type CreaAudio = () => Audio3D;
