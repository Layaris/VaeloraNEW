# 21. Server, rete e sicurezza

**La regola che regge tutto: il server decide, il client chiede.** Il gioco sul telefono manda solo intenzioni ("mi muovo di là", "uso questa abilità su quel punto"). Danni, bottino, esperienza, posizioni, scambi e potenziamenti li calcola il server, con lo stesso codice di `packages/sim` e gli stessi dati di `content/`.

**Durante le prove vale `docs/31-cloudflare.md`**: il server gira su Cloudflare, e dove i due capitoli dicono cose diverse vince il 31. **Giocatori per canale**: Daniele (24/12/2026) non vuole un limite, l'obiettivo è **1.000**. Il server non ha nessun tetto; le misure sono in 21.16.

## 21.1 Le scelte
| Cosa | Scelta | Perché |
|---|---|---|
| Linguaggio | TypeScript su Node, versione a lungo supporto in vigore (da verificare all'avvio) | formule, tipi e simulazione in comune con il client: una sola copia, niente differenze |
| Collegamento | WebSocket con messaggi binari | funziona ovunque: browser, app, computer |
| Libreria | `ws` 8.23.4 in sviluppo e nelle prove, **uWebSockets.js** in produzione | la seconda regge molti più collegamenti. Non è su npm: si prende dal suo repository, quindi serve accesso di rete a GitHub e una versione di Node compatibile (da verificare) |
| Dati | PostgreSQL, con `pg` 8.23.1 e `drizzle-orm` 0.45.4 per tabelle e migrazioni | affidabile, transazioni vere |
| Memoria veloce condivisa | nessuna all'inizio. Redis solo quando ci sono più macchine o i numeri lo chiedono | meno pezzi, meno guasti |
| Motore di rete già fatto | no. `colyseus` 0.18.12 resta il piano di riserva se la rete propria porta via più di due settimane | è pensato per stanze, noi abbiamo mappe da 1.000 persone con raggio di interesse |
| Go | solo per le parti calde, solo se le misure dicono che Node non basta | un linguaggio in meno da mantenere |

Il trasporto sta dietro un'interfaccia: cambiare libreria non tocca il gioco.

## 21.2 I processi
**Si parte con un solo processo che contiene tutti i moduli già separati**, poi si dividono quando i numeri lo chiedono. I confini sono questi fin dal primo giorno:

| Modulo | Compito | Stato |
|---|---|---|
| **Ingresso** | accesso, scelta del personaggio, versione, coda, smistamento verso la zona | nessuno |
| **Zona** | una mappa in un canale (o un dungeon): simulazione a 20 passi al secondo, nessun limite di giocatori | in memoria, salvato spesso |
| **Sociale** | gruppi tra mappe diverse, amici, Compagnie, chat, ricerca gruppo, presenza | in memoria e nel database |
| **Mercato** | bancarelle, ricerca, ordini, aste, posta | nel database |
| **Economia** | l'unico che tocca Aurei e oggetti in modo permanente | nel database, sempre in transazione |
| **Lavori** | calendario, classifiche, fine stagione, pulizie, controlli notturni | nel database |
| **Banco di regia** | pagina protetta per dati, moderazione, annunci | nel database, ogni azione registrata |

Una macchina ospita più zone, un processo per 1-4 zone secondo il peso. Se una zona cade, le altre continuano: i giocatori rientrano in 30 secondi nell'ultimo punto salvato.

## 21.3 Il passo del server
20 passi al secondo, 50 ms ciascuno. **Bilancio: metà del tempo, 25 ms al 95% dei passi.** Ordine fisso:
1. comandi ricevuti (in ordine di arrivo e numero);
2. movimenti (3 passi da 1/60 di secondo per ogni giocatore);
3. intelligenza dei mostri (a turno: vicini ogni passo, lontani ogni 4, soli dormono);
4. abilità, colpi, effetti nel tempo;
5. morti, esperienza, bottino;
6. comparse, pietre, eventi;
7. griglia di interesse e preparazione delle fotografie;
8. invio, tutto insieme, un solo pacchetto a testa.

Se un passo dura troppo, il successivo non raddoppia: si perde il tempo in eccesso e lo si scrive nel registro.

## 21.4 Chi vede cosa
- Mappa divisa in **celle da 20 m**. Ogni giocatore riceve quello che sta **entro 60 m** (con uscita a 70 m, così chi sta sul bordo non lampeggia).
- Oltre i 60 m arrivano solo compagni di gruppo, pietre, capi e bersaglio selezionato, una volta al secondo.
- **Precedenza** quando c'è folla: bersaglio, chi ti attacca, gruppo, nemici, vicini, altri. Le ultime categorie scendono a 5 aggiornamenti al secondo, mai a zero.
- **Folla, come è fatta oggi**: quando attorno a uno ci sono più di 120 presenze riceve le 120 più vicine, più sempre sé stesso, gruppo, bersaglio, chi colpisce e chi lo colpisce, pietre e persone del villaggio. Dei colpi tra altri arrivano solo quelli dei 20 più vicini; di tutti gli altri arriva la vita. I lontani si aggiornano 5 volte al secondo, 2 o 3 oltre le 300 presenze. Numeri da approvare: docs/29, n. 29 e 30.
- Chi è invisibile (Velo della Notte) **non viene inviato**: un client modificato non può vedere quello che non riceve.

## 21.5 I messaggi
Definiti una volta sola in `packages/protocol`, da cui nascono codifica, decodifica, tipi e prove. Ogni collegamento inizia con il numero di versione.

**Dal client (intenzioni)**

| Messaggio | Contenuto | Note |
|---|---|---|
| `ciao` | versione, lingua, piattaforma, gettone di sessione | se la versione è vecchia: invito ad aggiornare |
| `entra` | personaggio | |
| `muovi` | numero progressivo, 3 passi (direzione, corsa, salto) | 20 al secondo, manda anche i 2 precedenti contro le perdite |
| `attacca`, `abilita` | numero, abilità, direzione o punto o bersaglio, momento visto | il server controlla distanza, ricarica, mana, stato |
| `schiva`, `sella`, `interagisci`, `raccogli`, `bersaglio` | identificativi | |
| `usa`, `indossa`, `sposta`, `butta` | casella, quantità | |
| `potenzia`, `incidi`, `incastona`, `compra`, `vendi`, `scambio`, `posta` | oggetti **e chiave unica dell'operazione** | vedi 21.10 |
| `gruppo`, `compagnia`, `amico`, `segnale` | azione e destinatario | |
| `chat` | canale, testo | limite di velocità |
| `eco` | momento | misura del ritardo, ogni 2 secondi |

**Dal server (fatti)**

| Messaggio | Contenuto |
|---|---|
| `benvenuto` | orologio del server, zona, canale, il tuo stato completo |
| `istantanea` | ultimo comando ricevuto, differenze di chi è vicino |
| `appare`, `sparisce` | scheda di chi entra nel raggio (aspetto, nome, livello, Compagnia), motivo dell'uscita |
| `mossa` | inizio di un attacco o abilità, con momento esatto di impatto |
| `pericolo` | forma a terra, posizione, durata |
| `colpo` | chi, a chi, quanto, critico, tipo |
| `caduto`, `rialzato` | chi, da chi, con cosa |
| `esperienza` | quantità e spiegazione (base, bonus gruppo, Affiatamento) |
| `bottino` | oggetti a terra che **tu** puoi vedere |
| `borsa`, `stato`, `missioni` | solo le differenze |
| `esito` | risposta a un'operazione, con la stessa chiave |
| `correggi` | posizione giusta quando la previsione sbaglia |
| `gruppo`, `compagnia`, `chat`, `annuncio` | |
| `cambio_zona` | indirizzo e gettone per la zona nuova |

**Codifica**
- Movimenti e combattimento: binario scritto a mano, primo byte tipo. Il resto: `msgpackr` con schema.
- Posizione orizzontale in 16 bit per asse, passo di 2,5 cm (basta fino a 1.638 m di lato). Altezza 16 bit, passo 1 cm. Direzione 8 bit. Vita in millesimi per gli altri, precisa per te e il gruppo.
- Ogni entità ha una maschera da un byte: si manda solo quello che è cambiato rispetto all'ultima fotografia ricevuta.
- Tempi in millisecondi relativi all'orologio del server. Testi in UTF-8 con lunghezza massima.

## 21.6 Quanta rete consuma
| Situazione | In arrivo | In uscita |
|---|---|---|
| Caccia, 15 presenze vicine | 4 KB/s | 1 KB/s |
| Città o pietra affollata, 60 vicini | 12 KB/s | 1 KB/s |
| Assedio, 120 vicini | tetto 40 KB/s, poi si abbassa la frequenza dei lontani | 2 KB/s |

**Misurato il 24/12/2026** (senza le intestazioni di rete): da soli a caccia 0,45-0,8 KB/s in arrivo e 3,5 messaggi/s in uscita; mille sparsi nella mappa 5,8 KB/s; mille a caccia nello stesso punto 7,9; mille che si combattono in 12 m 22,7. Una mappa con mille giocatori sparsi manda 46 Mbit al secondo in tutto.

**Quando il server fatica** (un giro occupa più di 80 dei suoi 100 ms, o parte in ritardo) i pacchetti si diradano da 10 a 5 e poi a 3 al secondo, e tornano da soli. Il passo della simulazione non si dirada mai. Su Cloudflare l'orologio sta fermo durante il calcolo: lì si riconosce solo il ritardo.

## 21.7 Perché sembra senza ritardo
1. **Previsione**: il tuo personaggio si muove subito, con la stessa funzione di movimento del server. Il client tiene l'ultimo secondo di comandi.
2. **Correzione**: ogni fotografia dice l'ultimo comando elaborato e la posizione giusta. Il client riparte da lì e rifà i comandi successivi. Differenza sotto 5 cm: niente. Sotto 1 m: recupero morbido in 150 ms. Oltre: spostamento con breve dissolvenza.
3. **Interpolazione**: gli altri si vedono **100 ms nel passato**, tra due fotografie vere, quindi senza scatti. Se la rete balla il margine cresce da solo fino a 250 ms e poi torna giù. Se manca un pacchetto si prosegue nella stessa direzione per 100 ms al massimo, poi ci si ferma.
4. **Attacchi**: animazione, suono e scia partono subito. Il numero del danno e la barra cambiano quando arriva la risposta. Se il server rifiuta (ricarica, distanza) l'animazione si smorza e la ricarica torna giusta.
5. **Compensazione del ritardo**: per giudicare un colpo il server guarda dov'erano i bersagli nel momento visto da chi attacca, **massimo 200 ms indietro contro i mostri e 150 tra giocatori**. Oltre, chi ha un collegamento lento deve anticipare: non deve pagare chi ha una rete buona.
6. **La schivata vince**: se la schivata è arrivata al server prima del colpo, il colpo manca, anche se sullo schermo di chi attacca sembrava a segno.
7. **Cerchi di pericolo**: contano le posizioni attuali al momento dell'impatto, con 100 ms di favore per chi si sta spostando fuori.

## 21.8 Collegamenti, cadute, canali
- **Un accesso alla volta**: entrare da un altro dispositivo chiude il primo, con messaggio chiaro.
- **Caduta di rete**: il client riprova subito, poi ogni 1, 2, 4, 8 secondi. Per 30 secondi il personaggio resta dov'è con l'icona di collegamento; se era in combattimento si difende da solo con l'attacco base e può essere colpito (niente fughe staccando la rete). Poi esce dal mondo.
- **Gruppo e dungeon**: posto tenuto per 10 minuti (docs/01, docs/09).
- **Passaggio telefono a computer**: si continua dallo stesso punto entro 5 secondi.
- **Canali**: se ne apre uno nuovo all'80% dei giocatori consigliati (800 su 1.000: è un consiglio, chi sceglie un canale entra sempre), si chiude quando resta sotto il 20% per 10 minuti, proponendo lo spostamento. L'ingresso sceglie il canale con amici, gruppo o Compagnia. Cambio canale: 3 secondi, mai in combattimento, uno al minuto.
- **Coda** all'ingresso con posizione e tempo stimato, chi cade dalla linea rientra senza coda per 5 minuti.

## 21.9 Il database
Tabelle principali. Nomi in italiano, chiavi `uuid`, date con fuso, `versione` numerica contro le scritture sovrapposte.

| Tabella | Colonne principali |
|---|---|
| `conto` | id, email cifrata, impronta email, stato, lingua, nascita (solo fascia di età), creato, cancellazione richiesta |
| `identita` | conto, tipo (codice, passkey, google, apple), identificativo esterno, chiave pubblica |
| `sessione` | id, conto, dispositivo, creata, scade, revocata |
| `personaggio` | id, conto, regno, classe, Via, nome (unico), livello, esperienza, aspetto, caratteristiche, mappa, posizione, fama, tempo di gioco, zona che lo possiede, versione |
| `abilita_personaggio` | personaggio, abilità, livello, grado, libri letti, variante, prossima lettura |
| `oggetto` | id, tipo, grado, rarità, incisioni, caselle, livello, creatore, origine, versione |
| `posto_oggetto` | oggetto (unico), contenitore (borsa, indossato, magazzino, posta, mercato, terra), proprietario, casella, quantità |
| `saldo` | personaggio o Compagnia, aurei, versione. Vincolo: mai sotto zero |
| `movimento_aurei` | id, operazione, da, a, quantità, motivo, momento. **Solo aggiunte** |
| `movimento_oggetto` | id, operazione, oggetto, da, a, motivo, momento. **Solo aggiunte** |
| `operazione` | **chiave unica**, personaggio, tipo, esito, momento |
| `missione_personaggio`, `impresa`, `collezione` | personaggio, voce, avanzamento, completata |
| `compagnia`, `membro`, `registro_compagnia` | nome, sigla, stendardo, livello, spirito / grado, permessi, donazioni / chi, cosa, quando |
| `amicizia`, `blocco`, `patto` | due personaggi, tipo, creato |
| `annuncio_mercato`, `ordine`, `asta`, `posta` | venditore, oggetto, prezzo, scadenza, stato |
| `vendita` | tipo di oggetto, prezzo, momento (per il prezzo medio) |
| `classifica`, `stagione`, `partita` | modo, punteggio, dati per il replay |
| `segnalazione`, `sanzione` | chi, contro chi, prova, decisione, motivo, scadenza, ricorso |
| `registro_regia` | chi, azione, prima, dopo, momento |
| `metrica_economia` | giorno, creati, distrutti, per fonte, distribuzione |

- **Migrazioni** in due tempi: prima si aggiunge, poi si toglie nella versione dopo, così vecchio e nuovo server possono convivere per pochi minuti.
- Tabelle dei movimenti divise per mese. Indici decisi guardando le richieste vere, non a intuito.

## 21.10 Soldi e oggetti: mai doppi, mai persi
1. **Una sola porta**: solo il modulo Economia scrive `saldo`, `oggetto` e `posto_oggetto`, dentro una transazione che scrive anche i movimenti.
2. **Chiave unica**: il client crea un identificativo per ogni operazione importante. Se la risposta si perde e la richiesta arriva due volte, il server trova la chiave e **restituisce lo stesso esito**, senza rifare nulla. Vale per potenziamento, incisioni, scambio, acquisto, vendita, posta, asta, donazione.
3. **Potenziamento**: si blocca l'oggetto, si controllano materiali e Aurei, si estrae il risultato, si scrive tutto insieme, poi si risponde. Se cade la corrente nel mezzo, o è successo tutto o non è successo niente.
4. **Scambio**: tutte e due le parti confermano la stessa fotografia dello scambio (con la sua impronta). Se qualcosa è cambiato, la conferma salta.
5. **Un solo proprietario**: un personaggio appartiene a una sola zona alla volta. Il cambio zona prima salva e lascia, poi l'altra prende.
6. **Bottino comune**: raccolto subito in memoria e scritto a gruppi entro 1 secondo. In caso di guasto si perde al massimo l'ultimo secondo, e mai si raddoppia. Rari, leggendari e Aurei oltre 100.000: scritti subito.
7. **Salvataggio del personaggio**: ogni 30 secondi, a ogni cambio di zona, livello, missione e uscita.
8. **Controllo notturno**: somma dei movimenti uguale ai saldi, ogni oggetto in un posto solo, nessuna quantità negativa. Se non torna, avviso e blocco della voce sospetta.
9. **Ritorno indietro mirato**: con i movimenti si può annullare una truffa o un errore senza riportare indietro il mondo intero.

## 21.11 Sicurezza
**Accesso**: codice via e-mail (6 cifre, 10 minuti, 5 tentativi), passkey, Google, Apple. Nessuna password da ricordare o da rubare. Avviso per ogni dispositivo nuovo, elenco dei dispositivi con pulsante "Scollega". Libreria consigliata per le passkey: `@simplewebauthn/server` 14.2.1.

**Che cosa c'è oggi, solo in locale** (`apps/server/src/accesso.ts`, `conto.ts`, `indice.ts`, `registro.ts`, `moderazione.ts`):
- e-mail con codice (6 cifre, 10 minuti, 5 tentativi; vale solo per la cosa per cui è stato chiesto, e la lettera dice quale; l'e-mail è finta e il codice compare nella pagina), ospite per 30 giorni che poi si collega a un'e-mail, codice di recupero che vale una volta sola e scollega tutto il resto;
- il gettone dura 30 giorni dall'ultimo uso; il server ne tiene solo l'impronta; elenco dei dispositivi, "Scollega" (chi gioca esce subito), avviso per i nuovi;
- limiti per indirizzo su ospiti, codici, tentativi e recuperi; nomi unici senza distinzione tra maiuscole e minuscole;
- registro di ogni movimento di Aurei e oggetti con il motivo, sole aggiunte, e controllo che i conti tornino; scambio, duello con scommessa e oggetto gettato a terra si scrivono insieme per tutti e due, prima di andare nei conti;
- magazzino comune ai personaggi del conto; "non leggere più" e "segnala" dalla chat, con gli ultimi 20 messaggi letti; le sanzioni di docs/16.4 le decide sempre una persona.
- **Mancano**: passkey, Google, Apple, e-mail vere (servono dominio e servizi: decide Daniele), chat dei minori, banco di regia (oggi solo una rotta di prova in locale).

**Controlli su ogni comando**

| Controllo | Regola | Se non passa |
|---|---|---|
| Movimento | distanza percorsa entro velocità massima + 10%, celle camminabili, dislivelli possibili | si corregge la posizione; oltre 5 in un minuto si segnala |
| Attacchi e abilità | ricarica, mana, stato, distanza, linea di vista, ritmo dell'arma | comando ignorato |
| Interazioni | entro 5 m dal PNG o dall'oggetto | ignorato |
| Economia | proprietà, quantità, limiti dei primi 3 giorni | rifiutato con spiegazione |
| Ritmo | massimo 40 messaggi al secondo a testa, 4 operazioni economiche, 1 messaggio di chat ogni 1,5 s (regno: ogni 15 s) | scartati, poi disconnesso |
| Dimensione | massimo 4 KB per messaggio | disconnesso |
| Formato | tipi, lunghezze, numeri finiti, identificativi esistenti | ignorato e contato |

**Bot**: segnali raccolti nel tempo (percorsi identici, reazioni troppo regolari, ore disumane, solo raccolta), punteggio, verifica di una persona, sospensioni a ondate. Mai una sanzione automatica definitiva. Nessun programma invasivo sul dispositivo.

**Rete**: TLS sempre; protezione dagli attacchi di massa davanti al server (scelta e costo da verificare); limiti per indirizzo su accesso e creazione; intestazioni di sicurezza e politica dei contenuti severa sul sito.

**Segreti**: vivono solo nelle variabili dell'ambiente o nel gestore del fornitore. **Nel repository va solo il nome**: `DATABASE_URL`, `SESSION_SECRET`, `MAIL_API_KEY`, `GOOGLE_CLIENT_SECRET`, `APPLE_CLIENT_SECRET`, `BACKUP_ENCRYPTION_KEY`. Un controllo automatico blocca ogni commit che contiene qualcosa che somiglia a una chiave. File `.env.esempio` con i nomi e valori vuoti.

**Banco di regia**: accesso con passkey, ruoli (lettura, moderazione, economia, tutto), doppia conferma per azioni che toccano oggetti, ogni azione registrata e visibile.

## 21.12 Copie di sicurezza
- Registro continuo delle modifiche più copia completa ogni notte. Obiettivo: perdere al massimo 5 minuti, ripartire in meno di un'ora.
- Conservazione: 7 giornaliere, 4 settimanali, 6 mensili. **Cifrate**, in un luogo diverso dal server.
- **Prova di ripristino ogni mese**: si ricostruisce il mondo su una macchina vuota, si controllano conteggi e bilancio degli Aurei, si scrive il risultato. Una copia mai provata non è una copia.

## 21.13 Dove gira e quanto costa
**Niente si compra e niente si accende senza l'ok di Daniele.** Prima si gioca in locale, con il Worker e con la simulazione; il server vero serve quando ci sono persone da far giocare insieme.

| Momento | Che cosa serve | Costo |
|---|---|---|
| Sviluppo | niente: tutto gira nell'ambiente di lavoro e nelle anteprime | 0 |
| Prova con amici (fino a 50) | una macchina virtuale piccola in Europa, un dominio | stima di 10-30 euro al mese, **da verificare prima di pagare** |
| Prova aperta (fino a 500 insieme) | macchina più grande, database separato, copie esterne | stima di 60-200 euro al mese, **da verificare** |
| Lancio (migliaia) | più macchine, protezione dagli attacchi, invio e-mail, assistenza | si calcola con i numeri veri della prova aperta |

A Daniele si presentano sempre tre offerte confrontate, con prezzo, traffico incluso, luogo dei dati e come si disdice.

**Messa in funzione**: contenitore unico costruito in automatico, configurazione in file, un comando per installare e uno per tornare indietro. Ambienti separati: prova e vero.

## 21.14 Aggiornare senza cacciare nessuno
- **Dati di gioco** (numeri, cacce, eventi, testi): si pubblicano a caldo con numero di versione, provati prima in una zona di prova, ritorno indietro in un tocco.
- **Server**: si accendono le zone nuove, chi cambia mappa entra nelle nuove, le vecchie si svuotano. Quello che resta dopo 30 minuti si sposta con un avviso e 5 secondi di attesa.
- **Client**: la versione nuova si scarica in sottofondo e si applica al prossimo ingresso (docs/22). Il server accetta la versione corrente e la precedente.
- **Manutenzione vera**: annunciata con 24 ore, di mattina, massimo 30 minuti, conto alla rovescia in gioco.

## 21.15 Tenere d'occhio
- **Misure**: durata del passo (metà, 95%, 99%), giocatori e mostri per zona, KB al secondo a testa, correzioni di posizione al minuto, ritardo, errori, tempi del database, Aurei creati e distrutti, ingressi e uscite.
- **Registri** strutturati, senza dati personali, 30 giorni.
- **Avvisi** quando: passo al 95% oltre 35 ms per 2 minuti, errori oltre l'1%, database lento, copia di sicurezza mancata, saldi che non tornano, picco di oggetti rari.
- **Partita registrata**: a richiesta si conservano 60 secondi di comandi di una zona per rivedere un errore identico.

## 21.16 Prove di carico con giocatori finti
`tools/folla.mjs` collega N personaggi guidati da un programma semplice (vanno a caccia, usano abilità, raccolgono, parlano, scambiano, cadono dalla linea) usando lo stesso protocollo dei client veri.

| Prova | Che cosa deve reggere |
|---|---|
| Mappa piena | 1.000 personaggi e i loro mostri: passo e codifica sotto 25 ms di media e 50 al 99% |
| Torre | 160 che combattono in 40 m: passo al 99% sotto 50 ms |
| Assedio | 120 nello stesso punto, 40 KB/s a testa al massimo |
| Ingresso | 1.000 accessi in un minuto con coda ordinata |
| Rete cattiva | 150 ms di ritardo, 2% di perdite, cambi improvvisi: nessun blocco, correzioni sotto 6 al minuto |
| Lunga durata | 24 ore con 300 personaggi: memoria stabile |
| Cadute | zona spenta a forza: nessun oggetto doppio, nessuno perso oltre l'ultimo secondo |
| Economia | 10.000 scambi e potenziamenti con disconnessioni a caso: saldi esatti |

**Rete cattiva e cadute, provate il 26/12/2026 in locale** con `node tools/b/prova-carico.mjs` (un comando solo: 2, 30 e 300 giocatori finti, circa 15 minuti). Il server è quello vero, acceso dentro a Node invece che nel motore di Cloudflare; i giocatori finti usano il client di rete vero dietro a una linea da 150 ms con il 2% di pacchetti persi e rispediti. Cacciano, consegnano Cacce, scambiano, comprano e depositano; intanto a ognuno cade la linea mentre combatte, qualcuno resta 38 secondi senza rete, qualche telefono si spegne, si prova una linea pessima (300 ms, blocchi fino a 3 secondi, un comando su cinquanta che la rompe) e il server viene ucciso di colpo. Alla fine 51 controlli per ogni numero di giocatori: tutti giusti.

| Giocatori | Passo, solo processore: media / 95° / 99° (ms) | Passo, orologio (ms) | Dal server, a testa | Rientro dopo una linea caduta: metà / 95° | Rientro dopo il server ucciso: metà / massimo |
|---|---|---|---|---|---|
| 2 | 0,4 / 0,8 / 4,3 | 0,6 / 0,8 / 9,9 | 1,1 kB/s | 0,3 s / 0,3 s | 8,5 s / 8,5 s |
| 30 | 0,7 / 1,2 / 3,3 | 0,8 / 1,3 / 8,3 | 1,3 kB/s | 0,3 s / 0,6 s | 7,4 s / 8,2 s |
| 300 | 1,9 / 3,7 / 7,1 | 4,5 / 14,6 / 26,8 | 2,3 kB/s | 0,3 s / 0,6 s | 10,1 s / 14,5 s |

L'orologio conta anche le attese: la macchina (4 processori) era divisa con altri programmi pesanti. Il rientro dopo il server ucciso comprende i circa 4 secondi in cui il server è spento. **Che cosa si perde se il server muore**: della caccia normale fino a un minuto, come deciso (docs/31); scambi, acquisti, depositi e consegne si scrivono entro un secondo. In tutte le prove nessuna cosa segnata è sparita o si è raddoppiata. Difetti trovati e corretti: i gruppi sparivano con il server, un telefono spento lasciava il personaggio nel mondo per sempre. Non provati qui: le correzioni di posto al minuto (i finti non indovinano il movimento come il gioco vero), i combattimenti tra giocatori, le 24 ore di fila, Cloudflare vero.

**Misure del 24/12/2026** (`node --expose-gc tools/b/folla.mjs --processore`): millisecondi di processore per passo da 50, simulazione più codifica, media / 99%. Si conta il tempo di calcolo e non l'orologio, perché la macchina di lavoro (4 processori) è divisa con altri programmi. Tra una misura e l'altra ballano di circa il 10%, il 99% anche di più.

| Scena | Giocatori | Prima | Dopo | KB/s a testa, prima e dopo |
|---|---|---|---|---|
| sparsi nella mappa | 100 | 6,0 / 8,3 | 2,9 / 8,0 | 2,5 / 2,5 |
| sparsi | 300 | 14,9 / 20,3 | 4,8 / 8,0 | 3,4 / 3,4 |
| sparsi | 1.000 | 70,3 / 88,0 | **13,7 / 21** | 6,1 / 5,8 |
| a caccia nello stesso punto | 100 | 5,1 / 8,6 | 1,2 / 4,0 | 11,5 / 5,6 |
| a caccia | 300 | 27,6 / 45,0 | 3,2 / 6,0 | 12,5 / 6,6 |
| a caccia | 1.000 | 221 / 323 | **12,8 / 20-39** | 13,5 / 7,9 |
| tutti contro tutti in 12 m | 100 | 5,4 / 10,4 | 1,9 / 6,0 | 27,9 / 27,5 |
| tutti contro tutti | 300 | 68,1 / 121 | 6,0 / 14,0 | 80,7 / 18,0 |
| tutti contro tutti | 400 | non misurato | 8,7 / 17,6 | - / 17,4 |
| tutti contro tutti | 500 | non misurato | 11,7 / 25,1 | - / 19,8 |
| tutti contro tutti | 700 | non misurato | 20,8 / 65,8 | - / 22,7 |
| tutti contro tutti | 1.000 | 840 / 1.391 | **35-39 / 91-132** | 129 / 22,7 |
| tutti contro tutti in 40 m | 1.000 | non misurato | 19,3 / 27,8 | - / 15,3 |

Il traguardo (25 ms di media, 50 al 99%) è raggiunto con 1.000 sparsi, con 1.000 a caccia nello stesso punto e con 1.000 che si combattono in 40 m. Spalla a spalla in 12 m è raggiunto fino a 500; con 700 la media sì e qualche passo no; con 1.000 la media è 35-39 ms sui 50 disponibili (prima di questo giro 74-76, quindi il tempo rallentava per tutti).

**Il limite che resta, misurato.** In 12 m, con 1.000 persone che non muoiono quasi mai e usano le abilità tutte insieme, per circa mezzo secondo arrivano 8.000-13.000 colpi a passo (di media sono 3.200): in quel mezzo secondo un passo costa 90-130 ms. Su 15 secondi il 99% sta tra 68 e 90 ms nella maggior parte delle prove, ma due volte su una dozzina ha superato 100. Ogni colpo costa circa 3-4 millesimi di millisecondo nella simulazione e 1,2-1,6 nella codifica; il resto (22-25 ms) è fisso. In quel momento il server manda i pacchetti più di rado, come in 21.6. Per toglierlo del tutto servirebbe un secondo processo che sceglie e scrive quello che vede ognuno: lavoro grosso, ogni passo il mondo intero da copiare all'altro, e su Cloudflare una seconda stanza accesa (la durata si paga doppia, docs/31). Per ora non conviene.

**Che cosa si è fatto** (stesso mondo e stessi byte di prima, controllati con `tools/b/impronta-folla.mjs`): celle da 4 m per chi è colpito da un'area; conti degli effetti tenuti da parte e rifatti solo quando un effetto cambia; fotografie scritte in byte mentre si sceglie, con le differenze già pronte per tutti quelli che avevano la stessa riga; il testo di chi appare preparato una volta; tutte le entità con gli stessi campi nello stesso ordine (chi aggiunge un campo lo mette in `FORMA` in `simulazione.ts`, e un campo facoltativo si svuota con `= undefined`, mai con `delete`).

**L'unica cosa che un giocatore può notare**: quando più di 300 persone sono al tetto, di quelli con cui ci si sta battendo i 40 più vicini si aggiornano 10 volte al secondo e gli altri 5 (`A_RITMO_PIENO`). I colpi arrivano tutti comunque. Fuori dalle grandi risse non cambia niente.

**Con collegamenti veri** (`tools/b/giocatori-finti.mjs`): in `wrangler dev` 400 giocatori insieme nel Borgo, nessuna caduta, mondo al 100% del tempo vero, andata e ritorno 108 ms a metà e 210 al 95%, 76% di un processore. A 600 non sta più dietro; ma sulla stessa macchina si ferma tra 400 e 800 anche un server vuoto che manda solo 500 byte dieci volte al secondo: lì il limite è lo strumento locale. La stessa stanza su Node (`tools/b/server-nodo.mjs`) ne tiene **1.000 veri**: nessuna caduta, mondo al 100% del tempo vero senza diradare i pacchetti, 43% di un processore, andata e ritorno 92 ms a metà e 163 al 95% (prima dell'ultimo giro di ottimizzazioni 96%, 292 e 530). **Su Cloudflare vero non è mai stato provato**: serve l'ok a pubblicare una prova.

Una prova automatica (`packages/sim/src/prove/folla.test.ts`) controlla a ogni giro che nella folla chi colpisce o è colpito si veda sempre e che i dati a testa non crescano con la folla. Un'altra (`veloce.test.ts`) confronta ogni scorciatoia con il conto fatto per esteso.

## 21.17 Dati personali
**Da far controllare a un esperto prima del lancio.** Impostazione di partenza:

| Dato | Perché | Quanto si tiene |
|---|---|---|
| E-mail | accesso e recupero | finché esiste l'account |
| Fascia di età | protezione dei minori | finché esiste l'account |
| Indirizzo di rete | sicurezza | 30 giorni |
| Dispositivo e prestazioni | far girare bene il gioco | 90 giorni, senza nome |
| Chat | moderazione | 30 giorni, più a lungo solo se segnalata |
| Movimenti di oggetti e Aurei | truffe ed errori | 12 mesi, poi senza riferimento alla persona |
| Pagamenti (se ci saranno) | legge | come richiede la legge; i dati della carta non passano mai da noi |

- Server e copie in Europa. Informativa breve e scritta in italiano semplice.
- Dal gioco: **scarica i miei dati** e **cancella il mio account** (30 giorni per ripensarci, poi via tutto quello che non serve per legge).
- Nessun dato venduto, nessuna pubblicità mirata, nessun tracciamento di terzi. Le statistiche sono nostre e anonime.

## Quando è fatto
- Due telefoni veri si vedono, combattono e fanno gruppo con 150 ms di ritardo, e nessuno dei due nota il ritardo.
- Le otto prove di carico passano e il rapporto è allegato.
- Un client modificato apposta non riesce a correre più veloce, colpire più lontano, vedere chi è nascosto o duplicare un oggetto.
- Il ripristino da una copia di sicurezza è stato provato davvero.
- Nel repository non c'è nessun segreto (controllo automatico) e l'elenco dei nomi è scritto.
