# 21. Server, rete e sicurezza

**La regola che regge tutto: il server decide, il client chiede.** Il gioco sul telefono manda solo intenzioni ("mi muovo di là", "uso questa abilità su quel punto"). Danni, bottino, esperienza, posizioni, scambi e potenziamenti li calcola il server, con lo stesso codice di `packages/sim` e gli stessi dati di `content/`.

**Durante le prove vale `docs/31-cloudflare.md`**: il server gira su Cloudflare, e dove i due capitoli dicono cose diverse vince il 31. **Giocatori per canale**: Daniele (24/12/2026) non vuole un limite, l'obiettivo è **1.000**. I 300 scritti qui sotto sono la prima misura da superare, non il tetto.

## 21.1 Le scelte
| Cosa | Scelta | Perché |
|---|---|---|
| Linguaggio | TypeScript su Node, versione a lungo supporto in vigore (da verificare all'avvio) | formule, tipi e simulazione in comune con il client: una sola copia, niente differenze |
| Collegamento | WebSocket con messaggi binari | funziona ovunque: browser, app, computer |
| Libreria | `ws` 8.23.4 in sviluppo e nelle prove, **uWebSockets.js** in produzione | la seconda regge molti più collegamenti. Non è su npm: si prende dal suo repository, quindi serve accesso di rete a GitHub e una versione di Node compatibile (da verificare) |
| Dati | PostgreSQL, con `pg` 8.23.1 e `drizzle-orm` 0.45.4 per tabelle e migrazioni | affidabile, transazioni vere |
| Memoria veloce condivisa | nessuna all'inizio. Redis solo quando ci sono più macchine o i numeri lo chiedono | meno pezzi, meno guasti |
| Motore di rete già fatto | no. `colyseus` 0.18.12 resta il piano di riserva se la rete propria porta via più di due settimane | è pensato per stanze, noi abbiamo mappe da 300 persone con raggio di interesse |
| Go | solo per le parti calde, solo se le misure dicono che Node non basta | un linguaggio in meno da mantenere |

Il trasporto sta dietro un'interfaccia: cambiare libreria non tocca il gioco.

## 21.2 I processi
**Si parte con un solo processo che contiene tutti i moduli già separati**, poi si dividono quando i numeri lo chiedono. I confini sono questi fin dal primo giorno:

| Modulo | Compito | Stato |
|---|---|---|
| **Ingresso** | accesso, scelta del personaggio, versione, coda, smistamento verso la zona | nessuno |
| **Zona** | una mappa in un canale (o un dungeon): simulazione a 20 passi al secondo, massimo 300 giocatori | in memoria, salvato spesso |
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

Un'ora di gioco normale resta sotto i 45 MB. Una mappa piena (300 giocatori) circa 30 Mbit al secondo. Sono conti fatti sulla dimensione dei messaggi: **vanno confermati con la prova di carico**.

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
- **Canali**: se ne apre uno nuovo all'80% (240 su 300), si chiude quando resta sotto il 20% per 10 minuti, proponendo lo spostamento. L'ingresso sceglie il canale con amici, gruppo o Compagnia. Cambio canale: 3 secondi, mai in combattimento, uno al minuto.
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
| Mappa piena | 300 personaggi e 600 mostri: passo al 95% sotto 25 ms |
| Torre | 160 che combattono in 40 m: passo al 99% sotto 50 ms |
| Assedio | 120 nello stesso punto, 40 KB/s a testa al massimo |
| Ingresso | 1.000 accessi in un minuto con coda ordinata |
| Rete cattiva | 150 ms di ritardo, 2% di perdite, cambi improvvisi: nessun blocco, correzioni sotto 6 al minuto |
| Lunga durata | 24 ore con 300 personaggi: memoria stabile |
| Cadute | zona spenta a forza: nessun oggetto doppio, nessuno perso oltre l'ultimo secondo |
| Economia | 10.000 scambi e potenziamenti con disconnessioni a caso: saldi esatti |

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
