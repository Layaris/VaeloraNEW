// IL CONTRATTO tra chi disegna (apps/client) e chi decide (packages/sim, dentro al server o a un Worker).
// Regola: si può AGGIUNGERE, mai togliere o rinominare. Se serve cambiare, si scrive in docs/CONTRATTI.md.
// Unità: metri, secondi, radianti. Y in alto. direzione = atan2(x, z): 0 guarda verso +Z.

export const VERSIONE_PROTOCOLLO = 1;
/** Passo fisso della simulazione. */
export const PASSO = 0.05;
/** Fotografie dello stato mandate ai client, al secondo. */
export const FOTO_AL_SECONDO = 10;
/** Comandi di movimento che il client può mandare al massimo, al secondo (solo se cambia qualcosa). */
export const COMANDI_AL_SECONDO = 10;

export type IdEntita = number;
export type Classe = 'guerriero' | 'ninja' | 'eclissario' | 'sciamana';
export type Regno = 'solenne' | 'umbrar';
export type Rarita = 'comune' | 'fine' | 'raro' | 'leggendario';
export type Vec2 = { x: number; z: number };

// ------------------------------------------------------------------ dal client: intenzioni
export type Comando =
  | { t: 'entra'; nome: string; classe: Classe; corpo: 'm' | 'f'; regno: Regno; gettone?: string; /** solo la prima volta: il viso scelto */ fattezze?: Fattezze }
  /** dx, dz: direzione nel mondo, lunghezza 0..1. x, z: posizione prevista dal client (il server la verifica). */
  | { t: 'muovi'; n: number; dx: number; dz: number; x: number; z: number; salto?: boolean }
  | { t: 'attacca'; n: number; dir: number; bersaglio?: IdEntita }
  | { t: 'abilita'; n: number; id: string; dir: number; punto?: Vec2; bersaglio?: IdEntita; /** tasto tenuto premuto: solo per le varianti che si caricano (il server aggiunge lui il tempo) */ carico?: boolean }
  | { t: 'schiva'; n: number; dir: number }
  | { t: 'bersaglio'; id: IdEntita | null }
  | { t: 'raccogli'; id: IdEntita }
  | { t: 'interagisci'; id: IdEntita }
  | { t: 'pozione'; tipo: 'vita' | 'mana' }
  | { t: 'indossa'; casella: number }
  | { t: 'togli'; posto: PostoEquip }
  | { t: 'sposta'; da: number; a: number }
  | { t: 'butta'; casella: number; quanti: number }
  /** lucchetto: l'oggetto non si vende, butta, potenzia */
  | { t: 'blocca'; casella: number; si: boolean }
  | { t: 'ordina' }
  /**
   * Usa quello che sta nella casella. su: casella dell'oggetto a cui si applica (Pergamene dell'Incisione e del Rinnovo).
   * cere: posizioni delle righe da tenere ferme con la Cera del Sigillo durante il Rinnovo (massimo 2). abilita: solo per la Pietra del Ricordo.
   */
  | { t: 'usa'; op: string; casella: number; su?: number; cere?: number[]; abilita?: string; /** solo Rinnovo, quando oggetto.rinnovi lo permette: l'Incisione da mettere in una riga */ scelta?: string }
  /** dopo un Rinnovo: tenere le Incisioni nuove (true) o le vecchie (false) */
  | { t: 'rinnovo'; op: string; nuove: boolean }
  /** risposta al dado su un oggetto raro del gruppo; id = quello dell'evento 'dado' */
  | { t: 'dado'; id: IdEntita; scelta: SceltaDado }
  /** ricompra uno degli ultimi oggetti venduti (stato.venduti) allo stesso prezzo */
  | { t: 'riacquista'; op: string; uid: string }
  /** vicino al custode. Pile intere. a: casella d'arrivo (facoltativa per deposita e preleva) */
  | { t: 'magazzino'; op: string; azione: 'deposita' | 'preleva' | 'sposta'; da: number; a?: number }
  /** Taschino Cucito (docs/11.6): 6 caselle, una cosa per casella, qualunque ingombro. metti: da = casella della borsa, a = casella del taschino (assente = la prima buona; se è piena le due cose si scambiano). togli: da = casella del taschino, a = casella della borsa (facoltativa). sposta: dentro il taschino */
  | { t: 'taschino'; op: string; azione: 'metti' | 'togli' | 'sposta'; da: number; a?: number }
  | { t: 'compra'; op: string; negozio: string; voce: string; quanti: number }
  | { t: 'vendi'; op: string; casella: number; quanti: number }
  | { t: 'potenzia'; op: string; casella: number; aiuti: string[] }
  /** Frammenti d'Eco dal Fabbro (docs/06.6). metti: `frammento` (id) nella casella d'eco `quale` del pezzo in `casella`, esito dati {riuscito}; ripara: la casella d'eco incrinata, in Aurei; togli: il frammento torna intero (spento finché non c'è il prezzo); fondi: 3 `frammento` uguali = 1 del grado dopo */
  | /** i servizi del Borgo che si pagano (docs/41): il carro verso una fermata, la lettura delle stelle, una pagina in più del magazzino, i fuochi d'artificio, un titolo dall'Araldo */ { t: 'villaggio'; op: string; fai: 'carro' | 'stelle' | 'pagina' | 'fuochi' | 'titolo'; /** la fermata, quale fuoco o quale titolo */ luogo?: string }
  | /** alla bottega delle stoffe: tinge l'armatura che si ha addosso; null = torna com'era, gratis */ { t: 'tingi'; op: string; id: string | null }
  | { t: 'frammento'; op: string; azione: 'metti' | 'togli' | 'ripara' | 'fondi'; casella?: number; quale?: number; frammento?: string }
  | { t: 'caratteristica'; quale: 'vit' | 'int' | 'for' | 'des' }
  | { t: 'impara'; abilita: string }
  /** mette un'abilità in una delle 6 caselle della barra (null = la svuota); se era già in un'altra casella, le due si scambiano */
  | { t: 'barra'; casella: number; id: string | null }
  /** barra veloce (docs/17.8): id di un consumabile o di una pergamena, o 'sella'; null svuota. Le pagine sono di fila: pagina 1 = caselle 0..3 */
  | { t: 'veloce'; casella: number; id: string | null }
  /** pozioni da sole sotto una quota di vita e di mana (docs/04.8); 0 = spenta */
  | { t: 'autopozioni'; vita: number; mana: number }
  /** separa `quanti` pezzi da una pila, in una casella libera (docs/06.3) */
  | { t: 'dividi'; casella: number; quanti: number }
  | { t: 'via'; id: string }
  /** dopo il livello 30 cambiare costa Aurei: serve la chiave */
  | { t: 'via'; id: string; op: string }
  /** sceglie una variante dal grado B: gratis, fuori dal combattimento */
  | { t: 'variante'; op: string; abilita: string; quale: 0 | 1 }
  /** tre corredi pronti (docs/03.7): salva quello che si ha addosso con la barra, o lo indossa. Fuori dal combattimento. esito.dati.mancano: pezzi che non sono più in borsa */
  | { t: 'preset'; op: string; azione: 'salva' | 'indossa'; quale: 0 | 1 | 2 }
  | { t: 'gruppo'; azione: 'invita' | 'accetta' | 'rifiuta' | 'esci' | 'espelli' | 'capo' | 'modo' | 'ruolo' | /** il capo, da Comando 10: 5 secondi fermo, poi a ognuno arriva l'evento 'gruppo' con richiamo (docs/01.5) */ 'richiamo' | /** risposta: mi porta dal capo */ 'vieni'; chi?: IdEntita; modo?: 'equa' | 'livello'; /** azione 'ruolo': id di dati/gruppo.json (null = lo toglie) */ ruolo?: string | null }
  /** ricerca del gruppo (docs/01.7). elenco: manda l'evento 'ricerca_gruppo'. annuncia: testo, attivita (dati/gruppo.json), da e a (livelli), ruolo, aperto (si entra senza chiedere). trova: aspetta compagni per quell'attività; lascia: smette. chiedi: entrare nel gruppo di chi (subito se è aperto). accogli / respingi: la risposta del capo */
  | { t: 'cerca'; azione: 'elenco' | 'annuncia' | 'ritira' | 'trova' | 'lascia' | 'chiedi' | 'accogli' | 'respingi'; testo?: string; attivita?: string; da?: number; a?: number; ruolo?: 'resiste' | 'cura' | 'colpisce'; aperto?: boolean; chi?: IdEntita }
  | { t: 'rialzati'; dove: 'qui' | 'villaggio' }
  /** rialza un compagno a terra (docs/02.5): 5 secondi fermi accanto a lui, fuori dal combattimento, 3 volte per scontro. Intanto tutti e due hanno l'effetto 'rialza'. Esito 'rialza' alla fine o se non si può */
  | { t: 'rialza'; chi: IdEntita }
  /** missioni (docs/10): le Cacce si prendono e si consegnano dal menu. scelta: solo se StatoMissione.scelte c'è, alla consegna. esito.dati della consegna: { esperienza, aurei, oggetto?, puntiAbilita? }. Quelle di storia (docs/10.2, STORIA di @vaelora/shared) si prendono, si ascoltano e si consegnano vicino alla persona, o da dovunque se la mappa non ha quella persona */
  | { t: 'missione'; op: string; id: string; azione: 'prendi' | 'consegna' | 'lascia' | /** storia: si è ascoltato chi tocca al passo 'parla' */ 'parla'; scelta?: string }
  /** vicino al Maestro delle Vie, se la mappa ha la persona 'maestro_vie': tutti i punti caratteristica tornano da dare. Gratis fino al 30, poi 2.000 Aurei per livello (docs/02.3). esito.dati: { punti, costo } */
  | { t: 'azzera'; op: string }
  /** porta un titolo guadagnato (StatoGiocatore.titoli), o nessuno: si legge sotto il nome */
  | { t: 'titolo'; op: string; id: string | null }
  /** come sopra, per i punti abilità (docs/02.3): tornano quelli messi nelle abilità della Via. Un'abilità già cresciuta con i libri resta com'è. esito.dati: { punti, costo } */
  | { t: 'azzera_abilita'; op: string }
  /** un gesto (docs/16.1, dati/sociale.json). Quelli in coppia vogliono `con`: il primo chiede, parte quando l'altro risponde con lo stesso. 'seduto' una seconda volta: ci si alza */
  | { t: 'gesto'; id: string; con?: IdEntita }
  /** i sei posti personali di questa mappa (docs/07.7). metti: segna dove sto; nome: '' = senza nome; vai: 8 secondi fermi, poi si è là */
  | { t: 'segnalibro'; op: string; azione: 'metti' | 'togli' | 'nome' | 'vai'; quale: number; nome?: string }
  /** mestieri (docs/14.3-14.6), di solito cominciano con 'interagisci' su una riva, una vena, un'erba o un falò. lancia: cosa = esca (facoltativa). tira: verso = direzione del dito in radianti, null = dito alzato; quando abbocca il primo 'tira' aggancia.
   *  colpo: n = numero del bagliore, x e y da -1 a 1. smetti */
  | { t: 'mestiere'; fai: 'lancia' | 'tira' | 'colpo' | 'smetti'; cosa?: string; verso?: number | null; n?: number; x?: number; y?: number }
  /** attrezzo: cosa 'canna' (vicino al pescatore) o 'piccone' (minatore), compra il primo o lo migliora; esito.dati { attrezzo, grado, costo }. raffina (gioielliere): cosa = minerale, n = quanti pezzi lavorati; { cosa, quanti, costo }. gioiello (gioielliere): cosa = quello che si fabbrica; { cosa, costo }. cucina (vicino a un falò): lista = ingredienti; { piatto, nuova } */
  | { t: 'lavoro'; op: string; fai: 'attrezzo' | 'raffina' | 'gioiello' | 'cucina'; cosa?: string; n?: number; lista?: string[] }
  /** il fischio (docs/14.1): sale in sella se è a piedi, scende se è in sella. Ci vogliono 0,6 secondi, anche in corsa. esito con op 'sella' solo se è rifiutato */
  | { t: 'sella' }
  /** vicino allo Stalliere. prestito: il cavallo per un giorno, dal 10, una volta sola. prova: comincia quella dello stadio dopo (StatoCavalcatura.prova). compra: superata la prova, paga e prende la cavalcatura. nome: la rinomina */
  | { t: 'stalliere'; op: string; fai: 'prestito' | 'prova' | 'compra' | 'nome'; nome?: string }
  /** chi si può attaccare tra i giocatori (docs/11.1). esito con op 'modo'; 'libera' può essere rifiutata: 'livello' o 'solo_neutrali'. Durante uno scontro non si cambia: 'in_combattimento'. 'vendetta' (accesa il 28/12): se `pvp.vendetta.approvato` torna false risponde 'spenta'. Chi si può vendicare lo dicono gli annunci 'vendetta' e 'vendetta_da' (valori: chi, minuti, secondi), '…_dura' per il solo tempo, '…_fine' e 'vendetta_zitta' per la fine */
  | { t: 'modo'; modo: ModoCombattimento | 'vendetta' }
  /** duello accettato (docs/11.3), dal 15 e fuori dalle zone sicure. proponi: chi e scommessa (0-100.000). accetta/rifiuta: chi. resa: ho perso */
  | { t: 'duello'; azione: 'proponi' | 'accetta' | 'rifiuta' | 'resa'; chi?: IdEntita; scommessa?: number }
  /** scambio diretto tra due vicini (docs/13.2). chiedi/accetta/rifiuta: chi. metti: casella della borsa, quanti (assente = tutti). togli: uid. aurei: quanti ne offro in tutto.
   *  pronto poi conferma: con la versione che si sta guardando; se intanto è cambiato qualcosa il no è 'scambio.cambiato'. Senza chiave: ripeterli non fa danni. */
  | { t: 'scambio'; azione: 'chiedi' | 'accetta' | 'rifiuta' | 'metti' | 'togli' | 'aurei' | 'pronto' | 'conferma' | 'annulla'; chi?: IdEntita; casella?: number; quanti?: number; uid?: string; aurei?: number; versione?: number }
  /** vicino al Saggio (docs/03.3). 'libri': tre libri qualsiasi (una casella per libro, anche tre volte la stessa pila) per quello dell'abilità scelta. esito.dati: { id } del libro ricevuto */
  | { t: 'saggio'; op: string; azione: 'libri'; caselle: number[]; abilita: string }
  /** vicino al Saggio: gli porta un oggetto della ricerca in corso (docs/10.5). esito.dati: { consegnati, finita } */
  | { t: 'ricerca'; op: string }
  /** a: solo per il canale 'privato' (sussurro), il nome di chi lo legge. Il no arriva con esito 'chat' */
  | { t: 'chat'; canale: CanaleChat; testo: string; a?: string; /** fa vedere una cosa insieme al messaggio (docs/16.1): il testo la contiene già tra parentesi quadre, così si legge anche dove non arriva la scheda */ mostra?: { cosa: 'oggetto' | 'posizione' | 'gruppo' | 'mostro'; /** oggetto: in borsa o addosso */ uid?: string; /** mostro */ chi?: IdEntita } }
  /** guarda che cosa ha indosso un giocatore che si vede (docs/17.8): risponde l'evento 'osservato', il no arriva con esito 'osserva' */
  | { t: 'osserva'; chi: IdEntita }
  /** amici (docs/16.2). chiedi: chi (o nome). accetta/rifiuta: chi. togli: nome. nota: nome e nota (vuota = la toglie). elenco: manda di nuovo l'evento 'amici'. Il no arriva con esito 'amico' */
  | { t: 'amico'; azione: 'chiedi' | 'accetta' | 'rifiuta' | 'togli' | 'nota' | 'elenco'; chi?: IdEntita; nome?: string; nota?: string }
  /** da chi si accettano le richieste (docs/17.8). 'osserva' ammette solo 'tutti' e 'nessuno' */
  /** le Compagnie (docs/12), solo in rete: le tiene il server. Ogni azione ha il suo esito; lo stato nuovo arriva con l'evento 'compagnia'. Che cosa serve a ognuna: AzioneCompagnia */
  | { t: 'compagnia'; op: string; azione: AzioneCompagnia; nome?: string; sigla?: string; testo?: string; id?: number; grado?: number; puo?: PermessoCompagnia[]; stendardo?: Stendardo; vetrina?: VetrinaCompagnia | null; pagina?: number; /** seconda parte */ quanti?: number; casella?: number; uid?: string; puo2?: PermessoCompagnia2[]; limite?: number; modo?: ModoGuerraCompagnie; misura?: number; posta?: number; stanza?: string }
  | { t: 'richieste'; cosa: CosaChiesta; da: 'tutti' | 'amici' | 'nessuno' }
  /** stato assente scelto da me (docs/16.2) */
  | { t: 'assente'; si: boolean }
  /** Ricerca al mercato (docs/13.2), solo in città. cerca: tutti i filtri sono facoltativi, `id` sono quelli del catalogo (il nome lo cerca il client nella sua lingua); risponde un 'esito' con dati: PaginaMercato.
   *  compra: `di`, `uid` e il prezzo che si è letto, più il 2%; l'oggetto arriva in borsa e poi l'esito; dati.attende = la borsa si è riempita, arriva appena c'è posto (annuncio mercato.arrivata) */
  | { t: 'mercato'; op: string; azione: 'cerca' | 'compra'; id?: string[]; /** Categoria del catalogo */ tipo?: string; livelloMin?: number; livelloMax?: number; piuMin?: number; piuMax?: number; prezzoMin?: number; prezzoMax?: number; incisioni?: { tipo: string; valore: number }[]; ordine?: 'prezzo' | 'prezzo_giu' | 'livello'; pagina?: number; di?: string; uid?: string; prezzo?: number }
  /** Ordini d'acquisto e aste (docs/13.2), solo in città e solo se accesi in dati/commercio.json. Ogni risposta è un 'esito'.
   *  aste, ordini: gli elenchi, con i filtri di 'mercato' (dati: PaginaAste, PaginaOrdini). mie: le mie cose e quello che mi aspetta (dati: MiaPiazza). valore: quanto vale `cosa` adesso (dati: ValorePiazza).
   *  metti: casella, quanti, prezzo (offerta di partenza), subito. offri: n e prezzo; se il prezzo arriva al "compra subito" si compra a quello. lascia: ritira la mia asta senza offerte.
   *  ordina: cosa, quanti, prezzo l'uno, livelloMin (solo per i Cuori): gli Aurei escono subito. vendi: n, casella, quanti e il prezzo letto. annulla: n, tornano gli Aurei che restano. ritira: quello che aspetta va in borsa, quanto ce ne sta */
  | { t: 'aste'; op: string; azione: 'aste' | 'ordini' | 'mie' | 'valore' | 'metti' | 'offri' | 'lascia' | 'ordina' | 'vendi' | 'annulla' | 'ritira'; id?: string[]; tipo?: string; livelloMin?: number; livelloMax?: number; piuMin?: number; prezzoMin?: number; prezzoMax?: number; incisioni?: { tipo: string; valore: number }[]; ordine?: 'finisce' | 'nuove' | 'prezzo' | 'prezzo_giu' | 'livello'; pagina?: number; n?: number; cosa?: string; piu?: number; casella?: number; quanti?: number; prezzo?: number; subito?: number }
  /** le lettere del Messo (docs/41), solo in rete e solo se accese in dati/villaggio.json. leggi: la cassetta (dati: LetteraArrivata[]). scrivi: a, testo, e volendo aurei e un oggetto della borsa (casella, quanti); si paga l'affrancatura. prendi: n, quello che c'è dentro va in borsa. butta: n, solo se è vuota */
  | { t: 'posta'; op: string; azione: 'leggi' | 'scrivi' | 'prendi' | 'butta'; n?: number; a?: string; testo?: string; aurei?: number; casella?: number; quanti?: number }
  /** bancarella (docs/13.2). apri: scritta, banco, colore, merce (dalla borsa). metti: casella, quanti, prezzo. togli: uid. prezzo: uid, prezzo. chiudi: la roba torna in borsa.
   *  amplia: più posti. compra: chi (la bancarella), uid e il prezzo che si è letto: se intanto è cambiato non si compra. Per guardarla: 'interagisci' con il suo id, risponde l'evento 'bancarella' */
  | { t: 'bancarella'; op: string; azione: 'apri' | 'metti' | 'togli' | 'prezzo' | 'chiudi' | 'amplia' | 'compra'; scritta?: string; banco?: number; colore?: number; merce?: { casella: number; quanti: number; prezzo: number }[]; casella?: number; quanti?: number; prezzo?: number; uid?: string; chi?: IdEntita }
  /** solo in rete (docs/16.4): non leggere più uno, o tornare a leggerlo */
  | { t: 'ignora'; op: string; nome: string; si: boolean }
  /** solo in rete: il server allega da solo gli ultimi messaggi letti */
  | { t: 'segnala'; op: string; nome: string; perche: PercheSegnala }
  /** famigli (docs/14.2, dati/famigli.json). Un uovo si apre con 'usa'. chiama / congeda: uid. nome: uid e nome (assente = lo toglie). blocca: uid e si: non finisce nella fusione per sbaglio. riccio: sempre rifiutato (famiglio.dal_saggio), il primo lo dà la missione del Saggio.
   *  prepara e fondi: uid, altro e aspetto (uno dei due: quello di cui resta la figura), vicino all'Allevatrice (o dal menu se manca). 'prepara' quando si comincia a tenere premuto, 'fondi' dopo 2 secondi, con gli stessi tre. esito.dati di fondi: { riuscito, uid?, persi, aurei }. Se fallisce si perdono tutti e due.
   *  Solo se accesi in dati/famigli.json (cibo, carattere, nido; altrimenti famiglio.spento). nutri: uid di chi segue, altro = uid del cibo in borsa. accarezza: uid di chi segue. cova: uid dell'uovo in borsa. scalda, schiudi, riprendi: l'uovo nel nido, vicino all'Allevatrice */
  | { t: 'famiglio'; op: string; azione: 'chiama' | 'congeda' | 'nome' | 'blocca' | 'riccio' | 'prepara' | 'fondi' | 'nutri' | 'accarezza' | 'cova' | 'scalda' | 'schiudi' | 'riprendi'; uid?: string; altro?: string; aspetto?: string; nome?: string; si?: boolean }
  /** la Cripta di Lumeria (docs/09). guarda: chi può entrare (davanti alla porta). apri: il capo spende un Sigillo ed entrano i suoi. rientra: chi era caduto dalla linea o era uscito. esci: si torna alla porta. premio: `scelta` = quale dei tre rari del forziere */
  /** la sala d'allenamento (docs/03.2): entra dal Maestro delle Vie; via = la Via da provare al livello 10, assente = con le proprie abilità */
  | { t: 'allenamento'; op: string; azione: 'entra' | 'esci'; via?: string }
  | { t: 'cripta'; op: string; azione: 'guarda' | 'apri' | 'rientra' | 'esci' | 'premio'; scelta?: number }
  /** la guerra delle Tre Torri tra due squadre (docs/11.4). guarda: com'è l'iscrizione. partecipa / ritira: mi iscrivo, ci ripenso. entra: è già cominciata, o ero uscito. esci: torno dov'ero. fiaccola: la prendo dal braciere del mio campo */
  | { t: 'guerra'; op: string; azione: 'guarda' | 'partecipa' | 'ritira' | 'entra' | 'esci' | 'fiaccola' }
  | { t: 'eco'; ms: number };

export type PostoEquip = 'arma' | 'mano2' | 'elmo' | 'armatura' | 'stivali' | 'bracciali' | 'collana' | 'orecchini' | 'cintura' | /** docs/11.6: Anello del Giuramento e Mantello del Viandante Senza Nome. Niente statistiche, non si potenziano */ 'anello' | 'mantello';
/** pace: nessuno. regno: solo l'altro regno (predefinito). libera: tutti tranne il proprio gruppo */
export type ModoCombattimento = 'pace' | 'regno' | 'libera';
export type SceltaDado = 'serve' | 'vorrei' | 'passo';
export type PercheSegnala = 'insulti' | 'pubblicita' | 'imbroglio' | 'altro';
export type CanaleChat = 'vicini' | 'gruppo' | 'compagnia' | 'commercio' | 'regno' | 'privato';
/** solo una di queste. Sul posto e sul mostro: dove stavano in quel momento */
export interface CosaMostrata { oggetto?: Oggetto; posto?: { mappa: string; x: number; z: number }; gruppo?: { capo: IdEntita; nome: string; membri: number }; mostro?: { nome: string; livello: number; mappa: string; x: number; z: number } }
export type CosaChiesta = 'scambio' | 'gruppo' | 'duello' | 'amicizia' | 'sussurri' | 'osserva' | 'compagnia';
/** Le Compagnie.
 * stato: esito.dati = DettagliCompagnia. prepara: la carta di fondazione (nome, sigla, testo = motto, stendardo). firma: chiede la firma a `nome`. strappa: la mia carta. fonda: con le firme al completo, paga.
 * invita: nome. accetta, rifiuta: id dell'invito. esci. espelli: nome. comando: lo passa a `nome`. sciogli. grado: nome e grado. gradi: grado, puo, testo (solo i tre liberi; vuoto = non si usa).
 * messaggio, motto: testo. stendardo. vetrina: null = si toglie. cerca: testo e pagina, esito.dati = PaginaVetrina. chiedi, ritira: id della Compagnia. accogli, respingi: nome di chi ha chiesto */
export type AzioneCompagnia = 'stato' | 'prepara' | 'firma' | 'strappa' | 'fonda' | 'invita' | 'accetta' | 'rifiuta' | 'esci' | 'espelli' | 'comando' | 'sciogli' | 'grado' | 'gradi' | 'messaggio' | 'motto' | 'stendardo' | 'vetrina' | 'cerca' | 'chiedi' | 'ritira' | 'accogli' | 'respingi' | AzioneCompagnia2;
/** La seconda parte (docs/12). Finché è spenta nei dati il server risponde di no e StatoCompagnia.seconda non c'è.
 * dona_esp, dona_aurei: quanti. deposito: esito.dati = DepositoCompagnia. metti: casella della borsa e quanti (assente = tutti). prendi: uid e quanti. tesoro: quanti Aurei prendo dalla tesoreria. registro: pagina, esito.dati = RegistroCompagnia.
 * gradi2: grado, puo2, limite. costruisci: stanza. sala: ci vado. sfida: nome (della Compagnia), modo, misura, posta. sfida_si, sfida_no, sfida_ritira: id. campo: entro in guerra. torna: esco dal campo o dalla sala. diario: esito.dati = DiarioGuerre */
export type AzioneCompagnia2 = 'dona_esp' | 'dona_aurei' | 'deposito' | 'metti' | 'prendi' | 'tesoro' | 'registro' | 'gradi2' | 'costruisci' | 'sala' | 'sfida' | 'sfida_si' | 'sfida_no' | 'sfida_ritira' | 'campo' | 'diario';
export type PermessoCompagnia2 = 'vedere' | 'prendere' | 'tesoro' | 'guerre' | 'costruire';
export type ModoGuerraCompagnie = 'campo' | 'arena' | 'stendardo' | 'assedio';
export interface MissioneSettimana { id: string; fatti: number; su: number; punti: number }
/** Tutte le ore sono secondi dell'orologio vero. Un pezzo spento nei dati non c'è. */
export interface SecondaCompagnia {
  /** otto, come i gradi. limite: prese al giorno dal deposito, 0 = senza limite */ gradi: { puo: PermessoCompagnia2[]; limite: number }[];
  livelli?: { livello: number; punti: number; /** 0 = è al massimo */ perSalire: number; missioni: MissioneSettimana[]; /** quando ricominciano */ finoA: number };
  /** quello che posso donare ancora oggi; lo aggiunge la mia zona */ dono?: { esp: number; /** Aurei che danno ancora punti */ aurei: number };
  /** Aurei di tutti */ tesoro?: number;
  /** motivo: perché ancora non si apre */ deposito?: { aperto: boolean; pagine: number; /** quante volte posso prendere ancora oggi; null = quante voglio */ prese: number | null };
  sala?: { stanze: string[] };
  guerre?: { punteggio: number; vinte: number; perse: number; pari: number; sfida?: SfidaCompagnia };
}
export interface SfidaCompagnia { id: number; /** arrivata: ci hanno sfidato. mandata: aspettiamo la risposta. attesa: accettata, si comincia tra poco. guerra: si combatte */ fase: 'arrivata' | 'mandata' | 'attesa' | 'guerra'; altra: SegnoCompagnia & { nome: string; punteggio: number }; modo: ModoGuerraCompagnie; misura: number; posta: number; da: string; /** arrivata, mandata: quando scade. attesa, guerra: quando comincia */ quando: number }
export interface DepositoCompagnia { /** come la borsa: 45 caselle a pagina */ caselle: (Oggetto | null)[]; /** quante volte posso prendere ancora oggi; null = quante voglio */ prese: number | null }
export interface RigaRegistro { quando: number; chi: string; che: 'metti' | 'prendi' | 'dona' | 'tesoro' | 'costruisci' | 'posta' | 'premio' | 'posta_torna'; oggetto?: Oggetto; quanti?: number; aurei?: number; /** la stanza, o l'altra Compagnia */ testo?: string }
export interface RegistroCompagnia { pagina: number; altre: boolean; righe: RigaRegistro[] }
export interface GuerraFatta { quando: number; altra: string; sigla: string; stendardo: Stendardo; modo: ModoGuerraCompagnie; misura: number; posta: number; esito: 'vinta' | 'persa' | 'pari' | 'annullata'; punti: [number, number]; /** quanto è cambiato il nostro punteggio */ punteggio: number; migliori: { nome: string; mio: boolean; battuti: number; cadute: number; punti: number }[] }
export interface DiarioGuerre { guerre: GuerraFatta[]; classifica: (SegnoCompagnia & { nome: string; punteggio: number; vinte: number; mia?: boolean })[] }
export type PermessoCompagnia = 'invitare' | 'espellere' | 'annunci';
/** sagoma, campo, simbolo, colore del campo, colore del disegno, colore del simbolo: posti negli elenchi di dati/compagnie.json */ export type Stendardo = number[];
/** quello che si vede accanto al nome (docs/17.8) */ export interface SegnoCompagnia { id: number; sigla: string; stendardo: Stendardo }
export interface VetrinaCompagnia { testo: string; stile: string; orario: string; lingua: string; /** livello cercato, da qui in su */ livello: number }
export interface StatoCompagnia extends SegnoCompagnia {
  nome: string; motto: string; capo: string; quanti: number; massimo: number; /** quando è nata, e quando è stato scritto il messaggio: secondi dell'orologio vero */ nata: number; messaggio?: { testo: string; da: string; quando: number };
  /** il Capitano non si vede da tanto: da quanti giorni e, se c'è un Vice che gioca, a chi passa il comando e tra quanti giorni */ assenza?: { giorni: number; a?: string; tra?: number };
  /** otto, dal più alto; nome: solo i tre liberi, quando il Capitano li usa */ gradi: { nome?: string; puo: PermessoCompagnia[] }[]; /** il mio */ grado: number; vetrina?: VetrinaCompagnia; /** quante persone chiedono di entrare: solo a chi può invitare */ richieste?: number; /** livelli, deposito, guerre, sala: solo se accesi nei dati */ seconda?: SecondaCompagnia;
}
export interface CartaCompagnia { nome: string; sigla: string; motto: string; stendardo: Stendardo; firme: string[]; /** secondi dell'orologio vero */ scade: number }
export interface InvitoCompagnia extends SegnoCompagnia { /** entra: in una Compagnia. firma: la carta di chi vuole fondarne una */ genere: 'entra' | 'firma'; /** dell'invito, non della Compagnia */ id: number; da: string; nome: string; motto: string; quanti?: number; scade: number }
export interface RigaMembro { nome: string; livello: number; classe: Classe; grado: number; collegato: boolean; /** secondi dell'orologio vero */ visto: number; /** solo chi è collegato */ mappa?: string; canale?: number }
export interface DettagliCompagnia { membri: RigaMembro[]; /** solo a chi può invitare */ richieste: { nome: string; livello: number; classe: Classe; quando: number }[] }
export interface PaginaVetrina { pagina: number; altre: boolean; righe: (SegnoCompagnia & { nome: string; motto: string; quanti: number; massimo: number; vetrina: VetrinaCompagnia; /** ho già chiesto */ chiesta?: boolean })[] }

// ------------------------------------------------------------------ dal server: fatti
export type TipoEntita = 'giocatore' | 'mostro' | 'png' | 'pietra' | 'bottino';

/** Scheda completa: arriva una volta, quando l'entità entra nel raggio di vista. */
/** Il viso scelto alla creazione (personaggi/fattezze.ts): volto 0-4, taglio dei capelli 0-2, colore dei capelli 0-5, carnagione 0-3. Solo aspetto, nessuna regola lo guarda. Chi riceve un numero fuori misura usa 0 */
/** quante scelte ha ogni fattezza */ export const QUANTE_FATTEZZE = { volto: 5, capelli: 3, tinta: 6, pelle: 4 } as const;
export interface Fattezze { volto?: number; capelli?: number; tinta?: number; pelle?: number }
export interface SchedaEntita {
  id: IdEntita;
  tipo: TipoEntita;
  /** giocatore: classe. mostro/png/pietra: id nei dati (dati/mostri.json, dati/pietre-mistiche.json). bottino: id oggetto. */
  modello: string;
  nome: string;
  livello: number;
  x: number; z: number; dir: number;
  vita: number; vitaMax: number;
  regno?: Regno; corpo?: 'm' | 'f'; /** solo giocatori: il viso scelto alla nascita; assente = tutti zeri */ fattezze?: Fattezze;
  /** Aspetto visibile: serie e grado (+0..+9) di arma e armatura. */
  aspetto?: { arma?: string; armatura?: string; piuArma: number; piuArmatura: number; /** tintura dei panni dell'armatura (dati/tinture.json) */ tinta?: string };
  rarita?: Rarita;
  ostile?: boolean;
  /** solo giocatori: titolo della Fama da -4 a 4 (0 o assente = Cittadino) e modalità libera accesa */
  fama?: number; libera?: boolean; /** porta il Mantello del Viandante Senza Nome: il titolo non si scrive. `fama` dice solo se chiunque lo può colpire: -1 sì, assente no */ coperto?: boolean;
  /** solo nel campo delle Tre Torri: la sua squadra */ squadra?: Squadra;
  /** solo giocatori, quando è in sella: stadio della cavalcatura (1 Puledro, 2 Da viaggio, 3 Da guerra). Il regno dice se è un cavallo o un cervo */ sella?: number;
  /** solo giocatori: sta seduto a terra (docs/16.1) */ seduto?: boolean;
  /** solo giocatori: il titolo di una missione che ha scelto di portare (testi: titolo.<id>) */ titolo?: string;
  /** solo giocatori: sigla e stemma della Compagnia, sopra il nome (docs/17.8) */ compagnia?: SegnoCompagnia;
  /** solo giocatori: il famiglio che lo segue (non è un'entità: lo muove chi disegna) */ famiglio?: AspettoFamiglio;
  /** solo bottino caduto a un giocatore battuto (docs/11.6). di: chi può prenderlo fino a `finoA` (secondi del mondo, come `ora`). poi: il suo gruppo, fino a `tuttiDa`. Dopo, tutti, anche chi l'ha perso. Senza `poi` è di tutti da `finoA` */ perso?: { di: IdEntita[]; finoA: number; poi?: IdEntita[]; tuttiDa?: number };
}
/** specie: id di dati/famigli.json. stadio: 1 Cucciolo, 2 Giovane, 3 Adulto. segni: solo se è nato da una fusione, una utilità per segno da mostrargli addosso. paura: si nasconde dietro al padrone (è caduto, o si sta battendo con un giocatore) e non aiuta */
export interface AspettoFamiglio { specie: string; stadio: 1 | 2 | 3; segni?: string[]; nome?: string; paura?: true; /** solo con cibo e carattere accesi (dati/famigli.json). fame: ha la pancia vuota e non aiuta. indole e abitudini: come si muove quando non succede niente */ fame?: true; indole?: string; abitudini?: string[] }


export interface Segnalibro { x: number; z: number; /** lo scrive il giocatore e lo vede solo lui; può essere vuoto */ nome: string }

/** Azione in corso, per scegliere l'animazione. */
export type Azione = 'fermo' | 'cammina' | 'corre' | 'attacca' | 'abilita' | 'schiva' | 'colpito' | 'stordito' | 'a_terra' | 'morto';

/** Riga di fotografia: solo quello che si muove o cambia. */
export interface RigaFoto { id: IdEntita; x: number; z: number; dir: number; azione: Azione; /** 0..1 */ vita: number }

export type FormaPericolo =
  | { tipo: 'cerchio'; raggio: number }
  | { tipo: 'anello'; interno: number; raggio: number }
  | { tipo: 'cono'; raggio: number; angolo: number }
  | { tipo: 'linea'; lunghezza: number; larghezza: number };

export type Evento =
  | { t: 'benvenuto'; io: IdEntita; ora: number; mappa: string; seme: number; stato: StatoGiocatore }
  | { t: 'foto'; ora: number; /** ultimo comando 'muovi' elaborato */ n: number; righe: RigaFoto[] }
  | { t: 'appare'; e: SchedaEntita }
  | { t: 'sparisce'; id: IdEntita; motivo: 'lontano' | 'morto' | 'raccolto' | 'uscito' }
  /** Parte una mossa. impatti: secondi dall'inizio in cui il colpo arriva. */
  | { t: 'mossa'; chi: IdEntita; mossa: string; dir: number; durata: number; impatti: number[]; punto?: Vec2; bersaglio?: IdEntita; /** secondi in cui l'area resta a terra e ferisce, dopo l'ultimo impatto (varianti) */ resta?: number; /** grado dell'abilità, per il bagliore giusto anche sugli altri giocatori */ grado?: 'C' | 'B' | 'A' | 'S' }
  | { t: 'pericolo'; id: number; chi: IdEntita; forma: FormaPericolo; x: number; z: number; dir: number; durata: number }
  | { t: 'colpo'; /** 0 = non si sa chi: chi ha colpito è sotto il Velo della Notte */ da: IdEntita; a: IdEntita; danno: number; critico: boolean; tipo: 'normale' | 'abilita' | 'dot' | 'cura' | 'mancato'; vita: number; mossa?: string; spinta?: number; /** solo sul colpo che uccide: quanto valeva intero, da mostrare al posto di `danno` (che è la vita tolta davvero) */ pieno?: number; /** solo con tipo 'mancato': il colpo è arrivato, ma uno scudo intero lo ha fermato. Si scrive "parato" */ parato?: true }
  | { t: 'effetto'; su: IdEntita; id: string; durata: number; attivo: boolean; /** grado dell'abilità che lo ha dato, se viene da un'abilità; per `lettura` il grado a cui porta */ grado?: 'C' | 'B' | 'A' | 'S'; /** solo per `lettura` (libro o Pietra del Ricordo): com'è andata, per chi è vicino */ riuscito?: boolean }
  | { t: 'caduto'; chi: IdEntita; da?: IdEntita }
  /** qualcuno fa un gesto; `con`: lo fanno in due, rivolti l'uno all'altro */
  | { t: 'gesto'; chi: IdEntita; id: string; con?: IdEntita }
  | { t: 'gesto_invito'; da: IdEntita; nome: string; id: string }
  | { t: 'rialzato'; chi: IdEntita; x: number; z: number }
  | { t: 'esperienza'; quanta: number; base: number; bonusGruppo: number; affiatamento: number; catena: number; /** parte in più dovuta al riposo */ riposo?: number }
  | { t: 'livello'; chi: IdEntita; livello: number }
  | { t: 'pietra'; fase: 'annuncio' | 'cade' | 'impatto' | 'ondata' | 'rotta'; id: IdEntita; x: number; z: number; livello: number; /** la legge della Pietra, con annuncio e caduta: chi guarda deve veder cadere quella giusta, e l'entità arriva solo all'impatto */ modello?: string; tra?: number; ondata?: number }
  | { t: 'stato'; stato: Partial<StatoGiocatore> }
  | { t: 'gruppo'; gruppo: StatoGruppo | null; invito?: { da: IdEntita; nome: string }; /** il capo chiama a sé: si risponde con 'vieni' entro finoA */ richiamo?: { nome: string; finoA: number }; /** al capo: qualcuno vuole entrare */ chiede?: { da: IdEntita; nome: string; livello: number; classe: Classe } }
  /** il primo annuncio è il mio, se c'è (capo = io). attesa: l'attività per cui aspetto compagni; insieme: quanti aspettano la stessa */
  | { t: 'ricerca_gruppo'; annunci: AnnuncioGruppo[]; attesa?: string; insieme?: number }
  /** è caduto un raro: chi lo riceve sceglie entro finoA (ora del server). serve = false: la tua classe non può usarlo, "Mi serve" non vale */
  /** mestieri. A chi è vicino arriva solo chi e fa (null = ha smesso; dove = id della riva, vena o erba), per l'animazione. Il resto solo a chi lo fa. apri: la finestra da mostrare ('pesca', 'cucina', 'pescatore', 'minatore', 'gioielliere'). fine: motivo se è andata male, preso se è andata bene */
  | { t: 'mestiere'; chi: IdEntita; fa: 'pesca' | 'scava' | 'coglie' | null; dove?: IdEntita; pesca?: StatoPesca; scavo?: StatoScavo; pronto?: number; apri?: string; fine?: { motivo?: string; preso?: { cosa: string; quanti: number; cm?: number; record?: boolean; doppio?: boolean; /** una cosa rara venuta su con il pesce */ tesoro?: string } } }
  /** invito: qualcuno propone un duello. duello: lo vedono tutti quelli attorno, a ogni cambio di fase. Alla fine ai due arriva anche esito 'duello_fatto' con { vinto, aurei } */
  | { t: 'duello'; duello: StatoDuello | null; invito?: { da: IdEntita; nome: string; livello: number; scommessa: number } }
  /** scambio null con invito: qualcuno chiede; con fine: la finestra si chiude. Alla riuscita arriva anche esito 'scambio_fatto' con { dati, ricevuti, aurei } */
  | { t: 'scambio'; scambio: StatoScambio | null; invito?: { da: IdEntita; nome: string }; fine?: 'fatto' | 'annullato'; motivo?: string }
  | { t: 'dado'; id: IdEntita; oggetto: Oggetto; finoA: number; serve: boolean }
  /** tiri di tutti; vince = null se hanno passato tutti */
  | { t: 'dado_esito'; id: IdEntita; oggetto: Oggetto; tiri: { chi: IdEntita; nome: string; scelta: SceltaDado; tiro: number }[]; vince: IdEntita | null }
  | { t: 'esito'; op: string; ok: boolean; motivo?: string; dati?: unknown }
  | { t: 'correggi'; n: number; x: number; z: number }
  /** a: solo sui sussurri, a chi è diretto; quello mandato da me torna anche a me */
  | { t: 'chat'; canale: CanaleChat; da: string; testo: string; ora: number; a?: string; mostra?: CosaMostrata }
  /** risposta a 'osserva': solo i pezzi indossati, mai la borsa */
  | { t: 'osservato'; chi: IdEntita; nome: string; classe: Classe; corpo: 'm' | 'f'; fattezze?: Fattezze; regno: Regno; livello: number; via: string | null; fama: number; /** ha il Mantello: il titolo non si dice e `fama` è 0 */ coperto?: boolean; indossato: StatoGiocatore['indossato'] }
  /** amici: l'elenco intero, a ogni cambio. invito: qualcuno chiede l'amicizia */
  /** tutto quello che so delle Compagnie, a ogni cambio: la mia, la carta che sto facendo firmare, gli inviti. nuovo: l'invito appena arrivato */
  | { t: 'compagnia'; n: number; mia: StatoCompagnia | null; carta: CartaCompagnia | null; inviti: InvitoCompagnia[]; nuovo?: number }
  | { t: 'amici'; amici?: RigaAmico[]; invito?: { da: IdEntita; nome: string; livello: number } }
  /** quello che c'è sulla bancarella che si sta guardando; arriva di nuovo a ogni cambio. merce assente = ha chiuso */
  | { t: 'bancarella'; id: IdEntita; di: string; scritta: string; merce?: Vendita[] }
  /** il famiglio di `chi` fa una cosa che si vede. raccoglie: ha preso la cosa che stava in x, z. Quando attacca arriva un 'colpo' con mossa 'famiglio' */
  | { t: 'famiglio'; chi: IdEntita; fa: 'raccoglie' | 'schiude' | 'cresce' | 'fuso' | 'fallita' | 'mangia' | 'carezza'; x?: number; z?: number; /** schiude e fuso: la specie */ specie?: string; /** mangia: era il suo cibo preferito */ gusto?: true }
  /** quello che il Gufetto sente attorno, tutto ogni volta che cambia; vuoto = niente, o non c'è più */
  | { t: 'segnalati'; cose: { cosa: 'pietra' | 'vena' | 'pesci' | 'nome'; x: number; z: number; /** di mostri e Pietre */ nome?: string }[] }
  /** la Cripta: ogni volta che cambia qualcosa. porta: risposta a 'guarda', davanti all'ingresso. stato: a chi è dentro. premio: il forziere che aspetta una scelta, null = presa */
  /** l'allenamento comincia, cambia o finisce. finoA: ora del mondo; prima di arrivare nel cortile, entro quando bisogna esserci. manichini: i miei. I colpi arrivano come tutti gli altri */
  | { t: 'allenamento'; attivo: true; finoA: number; arrivato: boolean; manichini: IdEntita[]; centro: { x: number; z: number; raggio: number }; via?: string } | { t: 'allenamento'; attivo: false; perche: 'fine' | 'tempo' | 'uscito' }
  | { t: 'cripta'; porta?: PortaCripta; stato?: StatoCripta; premio?: PremioCripta | null }
  /** la guerra delle Tre Torri. invito: nella valle, quando cambia l'iscrizione. stato: nel campo, una volta al secondo se è cambiato qualcosa. tua: la mia squadra. fatto: è appena successo. classifica: alla fine */
  | /** nella sala della Compagnia: che cosa è stato costruito */ { t: 'sala'; stanze: string[] }
  | { t: 'guerra'; invito?: InvitoGuerra; stato?: StatoGuerra; tua?: Squadra; fatto?: FattoGuerra; classifica?: ClassificaGuerra }
  | { t: 'annuncio'; chiave: string; valori?: Record<string, string | number> }
  | { t: 'eco'; ms: number; ora: number };

/** 0 = Falchi, 1 = Orsi (dati/guerra.json) */ export type Squadra = 0 | 1;
/** nella valle. inizio, chiude: ora del server. fase: niente = non è l'ora (prossima: secondi che mancano all'iscrizione; assente = da soli non c'è), aperta = ci si iscrive, chiusa = stanno combattendo. motivo: perché non posso (errore.<motivo>) */
export interface InvitoGuerra { fase: 'niente' | 'aperta' | 'chiusa'; prossima?: number; inizio?: number; chiude?: number; iscritti: number; minimo: number; iscritto: boolean; puo: boolean; motivo?: string; /** posso entrare adesso: ho già una squadra, o c'è ancora posto */ entra?: boolean }
/** di: di chi è. v: da -1 (tutta degli Orsi) a 1 (tutta dei Falchi). n: quanti ce ne sono nel cerchio */
export interface TorreGuerra { di: Squadra | null; v: number; n: [number, number] }
/** nel campo. Le ore sono del server */
export interface StatoGuerra {
  fase: 'attesa' | 'battaglia' | 'fine'; inizio: number; fine: number; /** quando si torna tutti dov'eravamo */ chiude: number;
  punti: [number, number]; torri: TorreGuerra[]; presenti: [number, number]; /** quando si rialzano i caduti di ogni squadra */ rientro: [number, number];
  /** il braciere di ogni campo: accesa = si può prendere, chi = chi la sta portando */ fiaccole: { accesa: boolean; chi?: IdEntita }[];
  pietra?: { id: IdEntita; torre: number; x: number; z: number }; /** la squadra con meno gente è più forte: quanto (0,15 = 15%) */ aiuto?: { squadra: Squadra; quanto: number }; /** i Razziatori vanno a questa torre */ razziatori?: number; /** è una guerra tra Compagnie */ sfida?: StatoSfida;
}
export type FattoGuerra = { cosa: 'presa' | 'persa'; torre: number; squadra: Squadra } | { cosa: 'pietra' | 'fiaccola'; squadra: Squadra; torre: number; nome?: string } | { cosa: 'arriva_pietra' | 'razziatori'; torre: number } | { cosa: 'comincia' | 'finita' } | /** guerra tra Compagnie. squadra: chi lo ha portato, preso, perso; se è tornato, di chi è */ { cosa: 'stendardo'; squadra: Squadra; come: 'preso' | 'portato' | 'tornato' | 'caduto'; nome?: string } | /** assedio: squadra attacca adesso; cambio: pausa, poi tocca agli altri */ { cosa: 'turno'; squadra: Squadra } | { cosa: 'cambio' };
/** Una guerra tra Compagnie sullo stesso campo: allora di StatoGuerra non valgono torri (tranne quella di mezzo nell'assedio), fiaccole, pietra, aiuto e razziatori */
export interface StatoSfida { modo: ModoGuerraCompagnie; misura: number; /** squadra 0 = chi ha sfidato */ nomi: [{ nome: string; sigla: string; stendardo: Stendardo }, { nome: string; sigla: string; stendardo: Stendardo }]; /** di ogni squadra: dov'è, chi lo porta */ stendardi?: [{ x: number; z: number; casa: boolean; chi?: IdEntita }, { x: number; z: number; casa: boolean; chi?: IdEntita }]; /** fine: ora del server in cui finisce il turno (o la pausa). presi: secondi. meglio: fin dove si è arrivati, 0-100 */ assedio?: { turno: 0 | 1; attacca: Squadra; pausa: boolean; fine: number; presi: [number | null, number | null]; meglio: [number, number] } }
export interface RigaGuerra { nome: string; livello: number; classe: Classe; squadra: Squadra; battuti: number; cadute: number; torri: number; fiaccole: number; pietre: number; punti: number }
export interface ClassificaGuerra { punti: [number, number]; torri: [number, number]; /** null = pari */ vince: Squadra | null; righe: RigaGuerra[]; /** la mia riga e il mio posto tra tutti */ mia?: RigaGuerra; posto?: number; su: number; /** quello che ho appena ricevuto; assente = niente (premi spenti, o contributo troppo basso) */ premio?: { fama: number; aurei: number }; /** guerra tra Compagnie. abbandono: gli altri se ne sono andati */ sfida?: Pick<StatoSfida, 'modo' | 'nomi'> & { abbandono?: true } }

/** Davanti alla porta della Cripta: chi c'è e se si può entrare. motivo: chiave dei testi (errore.<motivo>) */
export interface PortaCripta { chi: { nome: string; livello: number; classe: Classe; pronto: boolean; motivo?: string }[]; capo: boolean; sigilli: number; puo: boolean; motivo?: string; /** ci si può tornare senza Sigillo: a che sala si era (0, 1, 2) e per quanti secondi ancora */ rientro?: { sala: number; resta: number } }
/** Dentro la Cripta. finoA, ricomincia, riforma: ora del server */
export interface StatoCripta {
  /** 0 Ossari, 1 Custode, 2 Trono */ sala: number; /** porte già aperte */ aperte: number; finoA: number; /** il Re è caduto */ fatta?: boolean;
  /** Sala degli Ossari: i tre gruppi */ gruppi?: { fatto: boolean; restano: number; ondata: number; ondate: number }[];
  /** il capo della sala */ capo?: IdEntita; /** scudo runico del Custode: colpi che mancano, 0 = rotto */ scudo?: { colpi: number; su: number; riforma?: number }; furia?: boolean; /** nella sala del capo non c'è più nessuno in piedi: a quest'ora torna a posto e guarisce */ vuota?: number;
  /** sono caduti tutti: la sala riparte a quest'ora */ ricomincia?: number;
}
export interface PremioCripta { scelte: Oggetto[] }

export interface Oggetto {
  uid: string; id: string; quanti: number; piu: number; rarita: Rarita; livello: number;
  incisioni?: { tipo: string; valore: number }[];
  bloccato?: boolean;
  /** fallimenti di fila dal Fabbro (Ardore della Forgia), azzerati quando riesce */ ardore?: number;
  /** Frammenti d'Eco nelle caselle (docs/06.6): '' vuota, 'incrinata' da riparare, altrimenti l'id del frammento. Manca finché non se ne mette uno */ echi?: string[];
  /** solo armature: il colore dei panni (dati/tinture.json). Assente = com'è nata */ tinta?: string;
  /** Rinnovi fatti dall'ultima riga scelta (docs/06.5: ogni 30 una si sceglie) */ rinnovi?: number;
}

export interface StatoAbilita { id: string; livello: number; grado: 'C' | 'B' | 'A' | 'S' | null; /** ora del server in cui torna pronta */ prontaA: number; ricarica: number; mana: number; /** passi riusciti nel grado di adesso (0..10): una lettura può fallire (docs/03.3), allora restano questi */ libri?: number; /** ora del server da cui si può leggere il prossimo libro */ leggiA?: number; /** dal grado B: quale delle due varianti di classi.json è scelta */ variante?: 0 | 1; /** varianti con due cariche: quante ce ne sono adesso */ cariche?: number }

export interface StatoGiocatore {
  nome: string; classe: Classe; corpo: 'm' | 'f'; /** il viso scelto alla nascita; assente = tutti zeri */ fattezze?: Fattezze; regno: Regno; via: string | null;
  livello: number; esp: number; espPerSalire: number;
  vita: number; vitaMax: number; mana: number; manaMax: number;
  attacco: number; difesa: number; critico: number; velocita: number;
  caratteristiche: { vit: number; int: number; for: number; des: number }; puntiCaratteristica: number; puntiAbilita: number;
  aurei: number;
  /** 4 pagine da 5 x 9. null = vuota */
  borsa: (Oggetto | null)[];
  indossato: Partial<Record<PostoEquip, Oggetto>>;
  pozioni: { vita: number; mana: number };
  /** le 6 caselle in basso */
  barra: (string | null)[]; /** barra veloce: id di oggetti o 'sella' */ veloce?: (string | null)[]; /** quote sotto cui le pozioni si bevono da sole */ autoPozioni?: { vita: number; mana: number };
  abilita: StatoAbilita[];
  schivate: { cariche: number; massimo: number; prossimaA: number };
  catena: { uccisioni: number; bonus: number; scadeA: number };
  /** abilità Comando (docs/01.5), dal livello 20. leggiA: orologio vero (secondi) da cui si può leggere il prossimo Trattato */
  comando?: { livello: number; leggiA: number };
  /** ultimi oggetti venduti ai PNG, il più recente per primo: aurei = quanto costa ricomprarli */ venduti?: { oggetto: Oggetto; aurei: number }[];
  /** 3 pagine da 5 x 9 presso il custode, più quelle comprate */ magazzino?: (Oggetto | null)[];
  /** la lettura della Veggente: segno 1 = più Aurei dai mostri, -1 = meno; fino a quando, e da quando se ne può chiedere un'altra (orologio vero, secondi) */ stelle?: { segno: 1 | -1; fino: number; poi: number };
  /** Taschino Cucito: 6 caselle che non si perdono quando ti batte un giocatore, tranne a chi ha un titolo cattivo. Manca finché non ci si mette qualcosa */ taschino?: (Oggetto | null)[];
  /** Fama (docs/11.6), da -20.000 a 20.000: titolo e Pietre del Ricordo */ fama?: number;
  /** modalità di combattimento; assente = 'regno' */ modo?: ModoCombattimento; /** Vendetta (docs/11.10): vale come Regno, più chi mi ha attaccato da poco. Allora `modo` è 'regno' */ vendetta?: boolean;
  /** corredi pronti, sempre 3 (null = mai salvato). Manca finché non se ne salva uno */ preset?: (PresetEquip | null)[];
  /** Lacrima dell'Eco accesa: alla prossima caduta contro un mostro non si perde esperienza, e si spegne */ lacrima?: boolean;
  /** mappa -> i suoi sei posti, null = libero (docs/07.7) */ segnalibri?: Record<string, (Segnalibro | null)[]>; /** ora (del mondo) da cui si può di nuovo andare a un segnalibro; 0 = subito */ segnalibroA?: number;
  /** missioni in corso */ missioni?: StatoMissione[]; /** la bacheca del Borgo (docs/10.4): quanti incarichi si possono ancora fare; manca finché la bacheca è spenta. giorno: a che giorno italiano sono stati contati */ bacheca?: { restano: number; giorno: number };
  /** ultima Caccia del Capitano consegnata: la prossima è questa più uno */ cacciaFatta?: number;
  /** ultimo passaggio della storia consegnato, contati da 1 di fila tra gli atti: il prossimo è questo più uno */ storia?: number;
  /** incarichi del Borgo consegnati (INCARICHI di @vaelora/shared): non si rifanno */ incarichi?: string[];
  /** Libro delle Creature (docs/41): quanti ne ha abbattuti di ogni specie, fino al segno pieno. Manca finché il Libro è spento o vuoto */ creature?: Record<string, number>;
  /** titoli guadagnati con le missioni (testi: titolo.<id>) e quello che si è scelto di portare */ titoli?: string[]; titolo?: string;
  /** attrezzi e ricordi dei mestieri: grado di canna e piccone (0 = non ce l'ha), quanti presi, il pesce più lungo per specie in cm, ricette scoperte */ mestieri?: StatoMestieri;
  /** cavalcatura propria o in prestito (docs/14.1); manca finché non se ne ha mai avuta una */ cavalcatura?: StatoCavalcatura;
  /** ricerche del Saggio (docs/10.5); manca finché non si arriva al livello della prima */ ricerche?: StatoRicerche;
  /** amici (docs/16.2): il nome e la nota che gli ho messo */ amici?: { nome: string; nota?: string }[];
  /** da chi accetto le richieste; quello che manca vale 'tutti' */ richieste?: Partial<Record<CosaChiesta, 'amici' | 'nessuno'>>;
  /** ho scelto di risultare assente */ assente?: boolean;
  /** la mia bancarella: aperta fino a finoA, o chiusa con dentro cose da riprendere */ bancarella?: StatoBancarella;
  /** tutti i famigli che ha. Le `ore` di quello attivo qui restano indietro: quelle buone stanno in `famiglio` */ famigli?: StatoFamigli;
  /** quello che lo segue adesso; null = nessuno */ famiglio?: { uid: string; ore: number } | null;
  /** scorta di riposo, in quota di livello (0..0,3): finché dura i mostri danno +50% di esperienza */ riposo?: number;
}

/** id delle Cacce: 'caccia_<livello>'. cosa: per le Cacce l'id del mostro. pronta: si può consegnare. scelte: il premio si sceglie tra queste parole ('arma', 'armatura') con missione.scelta */
/** passi: presi = quali punti del luogo sono già fatti; vuoti = uccisioni senza trofeo di fila; giorno = l'ultima volta (giorno italiano) di un passo che si fa una volta al giorno */
export interface StatoMissione { id: string; tipo: 'caccia' | 'storia' | 'bacheca' | 'settimanale' | 'mappa' | 'incarico'; livello: number; passi: { cosa: string; fatti: number; quanti: number; presi?: number[]; vuoti?: number; giorno?: number }[]; pronta: boolean; scelte?: string[] }
/** un corredo pronto: uid dei pezzi per posto e le 6 caselle della barra */
export interface PresetEquip { pezzi: Partial<Record<PostoEquip, string>>; barra: (string | null)[] }
export interface MembroGruppo { id: IdEntita; nome: string; classe: Classe; livello: number; vita: number; mana: number; x: number; z: number; vicino: boolean; /** id di dati/gruppo.json */ ruolo?: string }
/** pronti: si parte a iniziaA (ora della simulazione). round: si combatte. finito: vince. raggio: c'è solo quando il cerchio è deciso, col centro in x, z */
export interface StatoDuello { a: { id: IdEntita; nome: string; vinti: number }; b: { id: IdEntita; nome: string; vinti: number }; fase: 'pronti' | 'round' | 'finito'; round: number; scommessa: number; x: number; z: number; raggio?: number; iniziaA: number; vince?: IdEntita }
/** stadio: 0 = non ne ha una sua. prestito: orologio vero (secondi) in cui finisce, 0 = già usato. prova: in corso fino a finoA (orologio vero); fatti = quanti: superata, si può comprare. inSella: adesso */
export interface StatoCavalcatura { stadio: number; nome?: string; prestito?: number; prova?: { stadio: number; cosa: string; fatti: number; quanti: number; finoA: number }; inSella?: boolean }
/** da: le specie di cui porta le utilità (una sola se non è mai stato fuso, prima la sua). ore: quanto è cresciuto, in ore di caccia al livello della sua specie (10 = Giovane, 30 = Adulto) */
export interface Famiglio { uid: string; specie: string; da: string[]; ore: number; nome?: string; bloccato?: true;
  /** solo con il cibo acceso. pancia: 0-1 all'ora `visto` (orologio vero, secondi), l'ultima in cui seguiva il padrone: a riposo risale da sola (shared, panciaDi). gusto: ha già assaggiato il suo cibo preferito, quindi si sa qual è */ pancia?: number; visto?: number; gusto?: true;
  /** solo con il carattere acceso. nato: da quando è con te (orologio vero). anima: chi viene da una fusione tiene il carattere di questo uid */ nato?: number; anima?: string }
/** l'uovo che cova: l'oggetto intero (si può riprendere), la specie, quando si schiude (orologio vero, secondi), quante volte è stato scaldato e l'ultima */
export interface NidoFamigli { uovo: Oggetto; specie: string; fino: number; scaldato: number; scaldatoA: number }
/** falliti: fusioni fallite di fila, per 2 e per 3 utilità */
export interface StatoFamigli { lista: Famiglio[]; falliti: [number, number]; /** solo con il nido acceso */ nido?: NidoFamigli }
/** fatte: quante ricerche finite (la prossima è dati/ricerche.json elenco[fatte]). consegnati: oggetti già dati per quella in corso. restano: consegne ancora possibili. giorno: a che giorno italiano sono state contate */
export interface StatoRicerche { fatte: number; consegnati: number; restano: number; giorno: number }
/** id, livello, classe e luogo ci sono solo se è collegato in questo canale: in un altro canale li mette il server (docs/CONTRATTI.md) */
/** una cosa in vendita: il prezzo è per tutta la pila */ export interface Vendita { oggetto: Oggetto; prezzo: number }
/** medio: prezzo medio di un pezzo uguale (stesso oggetto, stesso grado) venduto negli ultimi 7 giorni; assente = nessuna vendita. prezzo: per tutta la pila, senza il 2% */
export interface RigaMercato { oggetto: Oggetto; prezzo: number; di: string; mappa: string; canale: number; x: number; z: number; medio?: number }
export interface PaginaMercato { righe: RigaMercato[]; pagina: number; /** ce ne sono ancora dopo */ altre: boolean }
/** Un'asta. resta: secondi che mancano, contati da quando arriva la risposta */
export interface RigaAsta { n: number; oggetto: Oggetto; di: string; /** offerta di adesso, 0 = nessuna */ offerta: number; /** la prossima buona */ minima: number; subito?: number; offerte: number; resta: number; /** chi guarda: l'ha messa lui, è il primo, o qualcuno l'ha superato */ io?: 'mia' | 'primo' | 'superato'; medio?: number }
/** Un ordine d'acquisto: `di` compra ancora `restano` pezzi a `prezzo` l'uno */
export interface RigaOrdine { n: number; cosa: string; /** livello minimo dei Cuori */ da?: number; di: string; prezzo: number; restano: number; tutti: number; resta: number; mio?: boolean; medio?: number }
/** quello che aspetta di essere ritirato */ export interface CassaPiazza { aurei: number; cose: Oggetto[] }
export interface PaginaAste { righe: RigaAsta[]; pagina: number; altre: boolean; cassa: CassaPiazza }
export interface PaginaOrdini { righe: RigaOrdine[]; pagina: number; altre: boolean; cassa: CassaPiazza }
/** che cosa è successo. superato, vinta, comprata, venduta, invenduta, ordine (arrivati pezzi), ordine_finito, ordine_scaduto */
export interface NovitaPiazza { che: 'superato' | 'vinta' | 'comprata' | 'venduta' | 'invenduta' | 'ordine' | 'ordine_finito' | 'ordine_scaduto'; id: string; piu: number; quanti: number; aurei: number; /** secondi fa */ fa: number; nuova?: boolean }
export interface LetteraArrivata { n: number; da: string; testo: string; /** secondi fa */ fa: number; aurei?: number; cosa?: Oggetto; nuova?: boolean }
export interface MiaPiazza { aste: RigaAsta[]; offerte: RigaAsta[]; ordini: RigaOrdine[]; cassa: CassaPiazza; novita: NovitaPiazza[] }
export interface ValorePiazza { /** prezzo medio di un pezzo negli ultimi giorni, e quanti se ne sono venduti */ medio?: number; venduti: number; /** il meno caro sulle bancarelle, un pezzo */ banco?: number; /** chi paga di più, un pezzo */ ordine?: number }
export interface StatoBancarella {
  regno: Regno; scritta: string; /** posti nelle liste di dati/commercio.json */ banco: number; colore: number; merce: Vendita[]; /** quanti oggetti ci stanno */ posti: number;
  /** secondi dell'orologio vero; 0 = chiusa */ finoA: number; mappa: string; x: number; z: number; dir: number; /** lo scrive il server: in quale canale sta */ canale?: number;
  /** Aurei già guadagnati, tolta la tassa, che aspettano il padrone (se non era qui) */ incasso: number; /** le ultime vendite, la più nuova per prima */ vendite: { id: string; piu: number; quanti: number; aurei: number }[];
}
export interface RigaAmico { nome: string; nota?: string; stato: 'collegato' | 'assente' | 'bancarella' | 'scollegato'; id?: IdEntita; livello?: number; classe?: Classe; mappa?: string; x?: number; z?: number; canale?: number }
export interface StatoMestieri { canna: number; piccone: number; pescati: number; scavati: number; record: Record<string, number>; ricette: string[] }
/** da, a: ore della simulazione. lotta: il pesce gira secondo guizzi (posizione con dovePesce di @vaelora/shared, tempo da `da`), la lenza parte da `lenza` */
export interface StatoPesca { fase: 'attesa' | 'abbocca' | 'lotta'; da: number; a: number; lenza?: number; guizzi?: [number, number, number][] }
/** un bagliore alla volta: n da 0, in x e y da -1 a 1 sulla roccia, buono tra da e a. precisi: finora */
export interface StatoScavo { n: number; su: number; x: number; y: number; da: number; a: number; precisi: number }
/** Una metà dello scambio. caselle: 20, con le cose offerte e quante. pronto = ho bloccato la mia offerta; conferma = d'accordo su tutto */
export interface LatoScambio { caselle: (Oggetto | null)[]; aurei: number; pronto: boolean; conferma: boolean }
/** versione: cresce a ogni modifica, va rimandata con pronto e conferma. attesa: secondi prima di poter confermare. tolti: rari e leggendari che l'altro aveva messo e ha tolto (da evidenziare) */
export interface StatoScambio { versione: number; con: { id: IdEntita; nome: string; livello: number }; io: LatoScambio; altro: LatoScambio; attesa: number; tolti: Oggetto[] }
export interface StatoGruppo { capo: IdEntita; modo: 'equa' | 'livello'; membri: MembroGruppo[]; bonusEsp: number; affiatamento: number; /** livello di Comando del capo e quanti ruoli può dare */ comando?: number; ruoli?: number; /** solo al capo che può chiamare a sé: ora del server da cui può rifarlo */ richiamoA?: number }
export interface AnnuncioGruppo { capo: IdEntita; nome: string; livello: number; testo: string; attivita: string; da: number; a: number; ruolo: 'resiste' | 'cura' | 'colpisce' | null; aperto: boolean; membri: number; /** m, arrotondata a 10 */ dist: number }

// ------------------------------------------------------------------ il filo tra i due
/** Il client parla solo con questo: non sa se dall'altra parte c'è un Worker o il server. */
export interface Trasporto {
  invia(c: Comando): void;
  allaRicezione(f: (e: Evento) => void): void;
  chiudi(): void;
}

/** La forma del mondo che serve alla simulazione. La costruisce il client dai suoi file e la riusa il server. */
export interface MappaSim {
  /** il campo delle Tre Torri usato per una guerra tra Compagnie (docs/12.5) */ sfida?: true;
  id: string; lato: number;
  /** altezza del terreno nel punto */
  altezza(x: number, z: number): number;
  /** ostacoli semplici: cerchi e rettangoli ruotati */
  ostacoli: Ostacolo[];
  /** dentro questi cerchi niente mostri e niente PvP */
  sicure: { x: number; z: number; raggio: number }[];
  /** prati dei principianti (docs/11.1): i mostri ci sono, ma tra giocatori solo duelli */ principianti?: { x: number; z: number; raggio: number }[];
  png: { id: string; x: number; z: number; dir: number }[];
  branchi: { mostro: string; x: number; z: number; raggio: number; quanti: number; /** un mostro con un nome proprio: sempre uno solo, `quanti` non conta */ unico?: boolean }[];
  /** mostri che la mappa non ha ancora come branco e che arrivano solo quando si avvicina chi ha la missione (docs/CONTRATTI.md). ricompare: secondi */ apparizioni?: { mostro: string; x: number; z: number; raggio: number; quanti: number; ricompare: number }[];
  /** parti della mappa con il loro nome (si legge entrando). libera: false = prato dei principianti, tra giocatori solo duelli */ zone?: { id: string; nome: string; livelli: [number, number]; x: number; z: number; raggio: number; libera: boolean }[];
  pietre: { x: number; z: number }[];
  /** luoghi per i gruppi (docs/30.6): mostri fitti e un'élite, tutto ricompare in 3 minuti */
  covi?: { x: number; z: number; raggio: number; mostri: string[]; quanti: number; elite?: string }[];
  /** posti delle missioni: chi ci arriva entro `raggio` c'è. Elenco degli id in docs/CONTRATTI.md; più punti con lo stesso id = più cose da trovare, nell'ordine scritto se è una strada */ luoghi?: { id: string; x: number; z: number; raggio: number }[];
  nascita: { x: number; z: number; dir: number };
  /** punti di riva da cui si pesca (docs/14.3); ambiente: 'lago', 'fiume', 'mare'... */ acque?: { x: number; z: number; ambiente: string }[];
  /** zone con vene o erbe: ne tengono `quante` insieme, che si consumano e ricompaiono altrove nella stessa zona. cosa: id di dati/mestieri.json */ vene?: { cosa: string; x: number; z: number; raggio: number; quante: number }[]; erbe?: { cosa: string; x: number; z: number; raggio: number; quante: number }[];
  /** fuochi dove si cucina */ falo?: { x: number; z: number }[];
  /** mappa di nessun regno (docs/11.1): serve alla modalità libera */ neutrale?: boolean;
}
export type Ostacolo = { f: 'cerchio'; x: number; z: number; r: number } | { f: 'rett'; x: number; z: number; mx: number; mz: number; giro: number };
