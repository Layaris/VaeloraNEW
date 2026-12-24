# 22. Multipiattaforma e pubblicazione

**Un gioco, un mondo, un account.** Lo stesso client web gira nel browser e dentro le app; cambia solo il vestito. Si può cacciare dal PC la sera e controllare il mercato dal telefono in treno, con lo stesso personaggio.

## 22.1 Le piattaforme
| Piattaforma | Come | Stato dei fatti (24/12/2026) |
|---|---|---|
| **Browser** (PC, Mac, Linux, tablet, telefono) | sito installabile (PWA) con `vite-plugin-pwa` 2.0.0 | è la versione principale: niente da installare, si aggiorna da sola |
| **Android** | `@capacitor/android` 9.2.1 | da Android 8 (SDK 26); si costruisce con SDK 37 e Java 21 |
| **iPhone e iPad** | `@capacitor/ios` 9.2.1 | da iOS 16. **Serve un Mac, vero o in affitto, e l'account sviluppatore Apple** |
| **Windows, macOS, Linux** | `electron` 45.8.2 (contiene Chromium 156) | stesso motore grafico su tutti i computer |
| **Console** | non ora | richiede accordi e strumenti a parte |

**Perché Electron e non Tauri** (`@tauri-apps/cli` 2.13.1): Tauri fa programmi da 3-10 MB contro gli 80-150 di Electron, ma usa il motore web del sistema, diverso su ogni computer: su Linux e su Mac vecchi il 3D potrebbe comportarsi in modo diverso. Per un gioco da centinaia di MB, 100 MB in più contano meno di un'immagine identica per tutti. Se un domani i numeri dicono altro si cambia solo `apps/desktop`.

## 22.2 Che cosa funziona dove
| | Browser PC | Browser telefono | App Android | App iPhone | Programma PC |
|---|---|---|---|---|---|
| WebGPU | Chrome ed Edge 113+, Safari 26, Firefox 141 (Windows) e 145 (Mac) | Chrome Android 121+ (Android 12+), Safari 26 | **da provare sul dispositivo** | **da provare sul dispositivo** | sì |
| WebGL2 (sempre pronto come riserva) | sì | sì | sì | sì | sì |
| Schermo intero | dopo un tocco | Android sì, iPhone solo se installato | sì | sì | sì |
| Gioco in orizzontale fisso | - | solo se installato o a schermo intero | sì | sì | - |
| Vibrazione | - | Android | sì | sì | gamepad |
| Avvisi (evento che inizia, asta) | sì | se installato | sì | sì | sì |
| Gamepad | sì | sì | sì | sì | sì |
| Dischi e cartelle | memoria del browser | memoria del browser, può essere svuotata dal sistema | sì | sì | sì |

Le caselle non ancora provate da noi si confermano nella tappa 0 e si scrivono qui con dispositivo e data.

## 22.3 Dispositivi minimi [P]
| Livello | Telefono | Computer | Qualità |
|---|---|---|---|
| **Minimo** | Android 8 con 4 GB di memoria e WebGL2, iPhone con iOS 16 | scheda integrata degli ultimi 6-7 anni, 8 GB | Bassa |
| **Consigliato** | fascia media degli ultimi 3 anni, 6 GB | scheda dedicata base o integrata recente, 16 GB | Media, Alta |
| **Pieno** | fascia alta recente | scheda dedicata recente | Alta, Ultra |

Il **telefono medio di riferimento** si sceglie nella tappa 0 insieme a Daniele: meglio se è proprio il suo. Modello, chip e misure si scrivono in docs/25. Se il dispositivo è sotto il minimo, il gioco lo dice con gentilezza e propone la versione leggera, senza chiudersi.

## 22.4 Schermi, mani e comandi
- **Aree sicure**: tacca, angoli tondi e barra dei gesti con `env(safe-area-inset-*)`. Nessun pulsante a meno di 12 px dal bordo sicuro.
- **Formati**: da 16:9 a 21:9 sui telefoni, 4:3 sui tablet, 32:9 sui monitor larghi (interfaccia tenuta al centro, mondo più largo).
- **Comandi riconosciuti da soli**: si tocca lo schermo e compaiono i pulsanti; si preme un tasto o una levetta e spariscono. Icone dei tasti giuste per il dispositivo usato.
- **Tastiera del telefono** in chat: il gioco si sposta, la riga resta visibile, il personaggio non si muove da solo.
- **Interruzioni**: telefonata, blocco schermo, cambio app: audio in pausa, collegamento tenuto, ritorno in meno di 2 secondi. In combattimento valgono le regole di docs/21.
- **Niente inviti insistenti**: l'app si propone una volta sola, dopo almeno 20 minuti di gioco.

## 22.5 Quanto pesa
| Momento | Obiettivo |
|---|---|
| Prima schermata nel browser | 3 MB, meno di 3 secondi con rete da telefono |
| Creazione del personaggio | 15 MB in tutto |
| Dentro la Valle di Lumeria | 60 MB in tutto; il resto della mappa arriva mentre giochi |
| Ogni mappa successiva | pacchetto da 40-80 MB, scaricato in anticipo quando ti avvicini al livello giusto |
| App Android e iPhone | installazione da 100-150 MB con la prima mappa dentro |
| Tutto il gioco, texture alte | sotto 2 GB, facoltativo |
| Anteprima per Daniele (pagina privata) | sotto 64 MiB e 256 file (docs/20) |

- **Pacchetti** per mappa, per qualità di texture e per lingua delle voci. Il telefono scarica solo le texture da 1.024.
- **Scelta al giocatore**: "scarica tutto adesso", "solo con Wi-Fi", "quando serve", con peso scritto e cancellazione dei pacchetti vecchi.
- File con impronta nel nome: si scaricano una volta sola e si controllano prima di usarli.
- I limiti di peso dei negozi e il download sopra una certa soglia senza Wi-Fi vanno **verificati al momento della pubblicazione**.

## 22.6 Aggiornamenti
- **Browser**: la nuova versione si prepara in sottofondo e si attiva al prossimo ingresso; se serve subito, un avviso con un pulsante. Mai ricaricare la pagina durante il gioco.
- **App dei negozi**: programma aggiornato dal negozio; mappe, modelli, dati e testi dal nostro server. Aggiornare anche il codice senza passare dal negozio è possibile solo entro le regole di Apple e Google (**da verificare nel testo in vigore**): si parte dando per scontato che non si può.
- **Computer**: aggiornamento automatico firmato, applicato alla chiusura.
- **Compatibilità**: il server accetta la versione corrente e quella prima. I negozi approvano con tempi diversi: si pubblica nel gioco solo quando tutte le piattaforme hanno la versione giusta.
- **Interruttori dal server** per accendere o spegnere una funzione che dà problemi, senza pubblicare niente.

## 22.7 Un solo account
- Stesso accesso ovunque: codice via e-mail, passkey, Google, Apple. L'ospite si trasforma in account in un tocco, da qualsiasi piattaforma.
- Sul computer si entra anche **inquadrando un codice** con il telefono già collegato.
- Impostazioni divise: grafica e comandi per dispositivo; lingua, interfaccia, amici e blocchi per account.
- Aspetti comprati (se e quando ci sarà il negozio) validi su tutte le piattaforme. Le regole di Apple e Google sugli acquisti digitali e sulle commissioni cambiano spesso e per Paese: **si verificano prima di scrivere una riga del negozio**.

## 22.8 Le regole dei negozi
Elenco di lavoro. Fonti da rileggere al momento della pubblicazione: linee guida di Apple (link in docs/28) e regole per sviluppatori di Google Play (da cercare in quel momento). Le voci segnate con (v) **vanno verificate nel testo in vigore**.

| Tema | Che cosa prepariamo |
|---|---|
| Non essere "un sito impacchettato" (v) | app con contenuto dentro, avvio anche con rete debole, vibrazione, avvisi, comandi nativi, schermo intero |
| Cancellazione dell'account (v) | pulsante dentro il gioco e pagina web per chi ha già tolto l'app |
| Accesso con Apple (v) | presente, perché c'è anche Google |
| Contenuti degli utenti (v) | filtro, segnalazione, blocco, contatto, tempi di risposta (docs/16) |
| Età | questionario ufficiale del negozio; ci aspettiamo una fascia intorno ai 12 anni per violenza fantastica e chat, **la decide il questionario** (PEGI in Europa) |
| Minori | chat protetta, niente acquisti senza un adulto, nessun dato superfluo |
| Privacy | informativa, elenco dei dati raccolti uguale a quello vero, nessun tracciamento |
| Casse a sorpresa | non ne abbiamo (docs/00, R16): si dichiara |
| Marchi | nessun nome di altri giochi in titolo, descrizione, parole chiave o immagini: solo "MMORPG orientale classico" |
| Immagini | solo schermate vere del gioco, approvate dal revisore e da Daniele |
| Prova con persone vere prima della pubblicazione su Google Play (v) | per i nuovi account personali è richiesta una fase di prova chiusa con un numero minimo di partecipanti per un certo periodo: si prepara con gli amici |
| Dati del venditore visibili al pubblico in Europa (v) | chi vende nei negozi può dover mostrare nome, indirizzo e contatti: **Daniele decide prima quale indirizzo usare** |

## 22.9 Chiavi di firma: la cosa che non si può perdere
Ogni app è firmata con una chiave. Se la chiave si perde, chi ha già installato il file non può più aggiornarlo. Regole:
1. **Le chiavi non entrano mai nel repository, in chat o in un file del progetto.** Nel codice c'è solo il nome.
2. La chiave Android si crea **una volta sola, prima del primo file di prova dato a Daniele**, e non si cambia più. Niente file firmati con chiavi provvisorie.
3. Daniele conserva l'originale nel suo gestore di password e in una seconda copia scollegata da internet. Claude lo guida passo per passo, senza farsi mandare il valore.
4. Il servizio che costruisce le app legge le chiavi dai segreti dell'ambiente.

| Piattaforma | Nomi dei segreti |
|---|---|
| Android | `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` |
| Apple | `APPLE_TEAM_ID`, `APPLE_API_KEY_ID`, `APPLE_API_ISSUER_ID`, `APPLE_API_KEY`, `APPLE_CERTIFICATE`, `APPLE_CERTIFICATE_PASSWORD` |
| Windows | `WINDOWS_CERTIFICATE`, `WINDOWS_CERTIFICATE_PASSWORD` |
| Aggiornamenti computer | `UPDATE_SIGNING_KEY` |

## 22.10 Come si costruiscono le app
| Piattaforma | Dove si costruisce |
|---|---|
| Sito e anteprime | ambiente di lavoro |
| Android | ambiente di lavoro se la rete permette di scaricare gli strumenti Android (`dl.google.com`, `maven.google.com`, `repo.maven.apache.org`, `services.gradle.org`, **da verificare**), altrimenti un servizio di costruzione automatica come GitHub Actions |
| iPhone, Mac | servizio con macOS a noleggio (GitHub Actions o simili) oppure un Mac di Daniele |
| Windows, Linux | servizio di costruzione automatica |

I minuti gratuiti di questi servizi cambiano, soprattutto per macOS: **da verificare prima**.

**Provare senza negozi**: anteprima come pagina privata (subito, da telefono), sito di prova protetto, file Android da installare a mano, versione di prova Apple solo con account sviluppatore attivo.

## 22.11 I costi, in chiaro
Nessuna di queste spese parte senza il sì di Daniele. **Cifre indicative, tutte da verificare prima di pagare.**

| Voce | Quando serve | Ordine di grandezza |
|---|---|---|
| Sviluppo e anteprime | subito | 0 |
| Dominio | prova con amici | 10-20 euro l'anno |
| Server (docs/21) | prova con amici | 10-30 euro al mese |
| Account Google Play | prima pubblicazione Android | circa 25 dollari una volta |
| Account sviluppatore Apple | prima prova su iPhone fuori dal browser | circa 99 dollari l'anno |
| Mac a noleggio per costruire | solo iPhone e Mac | gratis per poche costruzioni o qualche decina di euro al mese |
| Certificato Windows | per non far comparire l'avviso di sicurezza | molto variabile, si decide dopo |
| Steam | se si vuole anche lì | circa 100 dollari per gioco |
| Marchio e consulenza legale | prima del lancio pubblico | preventivo |
| Commercialista | prima del primo incasso | preventivo |

**Consiglio**: fino al traguardo "gioco bello con gli amici" si resta a zero o quasi, usando browser e file Android. Apple e negozi solo quando il gioco lo merita.

## 22.12 I passi di una pubblicazione
1. Tutte le prove verdi, scatti approvati dal revisore, elenco delle novità in italiano semplice.
2. Versione di prova a Daniele con **massimo 7 cose da provare**, ognuna con che cosa deve succedere.
3. Suo ok scritto.
4. Costruzione automatica con numero di versione, impronta e note.
5. Prova su almeno tre dispositivi veri (tabella sotto).
6. Pubblicazione graduale: 5%, 25%, 100%, con occhio agli errori. Pulsante per tornare indietro.
7. Dopo 24 ore: errori, prestazioni, opinioni. Lezioni scritte in docs/26.

Numerazione: `anno.mese.numero` per tutti, più il numero del protocollo.

## 22.13 Le prove su dispositivi
| Dispositivo | Browser | App | Che cosa si guarda |
|---|---|---|---|
| Telefono Android economico (4 GB) | Chrome | sì | memoria, 30 fotogrammi, testo leggibile |
| **Telefono medio di riferimento** | Chrome | sì | 60 fotogrammi per 10 minuti, calore, batteria |
| Telefono di punta | Chrome | sì | WebGPU, qualità Alta |
| iPhone di 4-5 anni fa | Safari | quando c'è l'account | memoria, tacca, audio |
| iPad o tablet | Safari, Chrome | - | formato 4:3, tastiera e gamepad |
| PC con scheda integrata | Chrome, Edge, Firefox | Windows | 60 in Media |
| PC con scheda dedicata | Chrome | Windows | Ultra, monitor largo |
| Mac | Safari, Chrome | macOS | WebGPU, tasti Mac |
| Linux | Firefox, Chrome | Linux | renderer di riserva |

Per ognuno: installazione, primo accesso, 10 minuti di gioco, chiamata in arrivo, rete che cade, cambio Wi-Fi e dati, uscita e rientro da un altro dispositivo, aggiornamento. Quando un dispositivo non c'è si scrive "non provato": mai dare per buono quello che nessuno ha visto.

## Quando è fatto
- La stessa partita comincia sul telefono e continua sul PC entro 5 secondi, con lo stesso personaggio.
- Sito, app Android e programma Windows nascono dallo stesso codice con un comando ciascuno.
- La tabella 22.2 è confermata con prove vere, dispositivo e data.
- Il primo ingresso nella Valle da telefono, con rete mobile, richiede meno di 15 secondi dopo la creazione del personaggio.
- Le chiavi esistono, le ha Daniele, e nel repository c'è solo il loro nome.
- Ogni costo è stato mostrato a Daniele prima, con la fonte e la data del prezzo.
