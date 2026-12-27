# 40. La facciata: pagina principale, ingresso, creazione, guida

Richiesta di Daniele del 27/12/2026: pagina principale, accesso, creazione del personaggio e guida (wiki), "tutto in AAA", consumando pochissimo del server. Qui c'è il percorso, l'aspetto, che cosa costa e che cosa resta fuori.

## 40.1 Che cosa abbiamo guardato prima di disegnare
| Da dove | Che cosa insegna | Che cosa ne facciamo |
|---|---|---|
| I classici del genere (inizio anni 2000) | prima si sceglie il **regno**, e vale per tutto il conto; poi classe, corpo, nome; tutto in meno di un minuto | stesso ordine e stessa brevità: regno, chi sei, il tuo aspetto, il nome |
| I grandi giochi di oggi, rifacimento della creazione | il personaggio occupa lo schermo e i comandi stanno ai lati; meno testo, più cose che si vedono; i due schieramenti uno davanti all'altro; le classi più facili da capire vengono prima; pochi gruppi di scelte e i capelli per primi; da vicino lo sfondo si sfoca | tutto preso, con le nostre forme |
| I siti dei giochi grandi | una sola immagine vera a tutto schermo, pochissime parole, un pulsante solo | la prima schermata è il nostro Borgo, ripreso dentro il gioco |
| Quello che Daniele ha bocciato (27/12) | "sembra una roba da fumetto" | niente bagliori disegnati, niente contorni d'oro ovunque, niente riquadri uguali in fila: luce vera, nebbia, pietra, bronzo |

Di altri giochi non c'è niente: né nomi, né testi, né immagini, né disposizioni copiate.

## 40.2 L'idea
**Un'alba di nebbia al portale del Borgo.** La si vede appena si apre la pagina, resta ferma dietro quando si tocca "Gioca", e lì davanti nasce il personaggio. Non si cambia mai pagina e non c'è mai uno schermo vuoto: chi gioca cammina da fuori a dentro.

Strade scartate: filmato d'apertura con montaggio (pesa, e la prima cosa che si fa è saltarlo); pagina lunga con riquadri di funzioni (sembra un programma d'ufficio); creazione dentro finestre con cornice (era quella di prima: il personaggio stava in un quadretto).

## 40.3 Il percorso, dal primo tocco al mondo
| Passo | Che cosa si vede | Richieste al server |
|---|---|---|
| 1. Pagina principale | il Borgo all'alba, il nome, "Gioca", "La guida". Scendendo: la Pietra che cade, le quattro classi, la Cripta, i due regni, il Fabbro, che cosa non faremo mai | 0 |
| 2. La porta | "Comincia" (senza conto) oppure "Ho già un conto" (e-mail con codice, o codice di recupero). Chi torna trova il suo nome sul pulsante e salta tutto | 0 |
| 3. Il regno | due luci una accanto all'altra. Solenne si sceglie; Umbrar si guarda e dice che apre più avanti | 0 |
| 4. Chi sei | il personaggio intero, grande, nella luce del Borgo; si gira col dito; quattro classi, due corpi, le due Vie spiegate, una mossa vera | 0 |
| 5. Il tuo aspetto | la camera va al viso: capelli, colore, volto, carnagione | 0 |
| 6. Il nome | si scrive il nome e si entra. **Solo adesso nasce il conto**, e la stessa richiesta controlla che il nome sia libero | 1 |
| 7. Il mondo | il collegamento con la zona | 1 |

Chi torna: "Continua con Aria" = solo il collegamento (1 richiesta). "Cambia personaggio" = il fuoco con tutti i suoi (1 richiesta in più).

I personaggi si scelgono ancora **attorno al fuoco**, come prima: quella scena è già buona.

## 40.4 Aspetto
- **Colori**: notte calda `#0d0b09`, osso `#e9dfcb`, bronzo `#c39a66`, cremisi `#84201b` (solo il gesto principale). Le immagini portano il resto.
- **Caratteri**: Della Respira per i titoli (sembra inciso nella pietra), Alegreya Sans per leggere (è già quella del gioco). Tutti e due con licenza libera, serviti da noi.
- **Il nome del gioco** è un pezzo di bronzo vero: lettere forgiate in Blender, consumate sui bordi, illuminate da sinistra come il resto.
- **Immagini**: solo riprese dentro il gioco (`tools/sito/foto.mjs`), con la stessa luce. Niente disegni e niente generatori.
- **Movimento**: lento e continuo. Le fotografie si avvicinano piano mentre si scorre, il personaggio respira e si gira col dito, la camera scivola verso il viso. Niente che salta o rimbalza. Con "riduci movimento" del telefono tutto sta fermo.
- **Righe, non scatole**: le cose si separano con lo spazio, la luce e un filo sottile.

## 40.5 La guida (wiki)
- Nasce dai file in `dati/` ogni volta che si costruisce il gioco (`tools/wiki/`): nessun numero scritto a mano, quindi non può restare indietro. I file generati **non stanno nel repository**.
- Italiano in `/guida/`, inglese in `/en/guide/`. Pagine ferme, leggere, leggibili anche senza JavaScript; la ricerca scarica un indice piccolo solo quando la si tocca.
- Ogni cosa dice se **si può già giocare**. Quello che è scritto nei dati ma spento, o in una mappa che non esiste ancora, porta la nota "Più avanti" e non promette date. I numeri segnati "proposta" nei dati non si pubblicano.

## 40.6 Che cosa costa su Cloudflare
I conti misurati sono in `docs/31-cloudflare.md`.
- Pagina, guida, immagini, testi, modelli: file fermi, **gratis e senza limite**.
- Il server si sveglia la prima volta quando si preme "Entra nel mondo". Chi guarda, sceglie e se ne va costa zero.
- Un indirizzo sbagliato riceve una pagina ferma, senza svegliare il server.
- Niente "giocatori collegati adesso" nella pagina: costerebbe una richiesta a ogni visita.

## 40.7 Che cosa resta fuori, per ora
- Accesso con Google e Apple e con passkey: servono conti esterni e una scelta di Daniele.
- Le e-mail vere: serve un servizio di posta (oggi il codice si vede solo in prova).
- Notizie, forum, classifiche: servono persone che scrivono e un server che risponde.
- Altri volti e segni (cicatrici, tatuaggi): vanno modellati.
- Pubblicazione: aspetta Daniele.

## 40.8 A che punto siamo (27/12/2026)
**Fatto e provato** sulla versione costruita con il server in locale: pagina principale in italiano e inglese; giocatore nuovo fino al mondo; ritorno con "Continua"; cambio di personaggio al fuoco; accesso con e-mail di prova e secondo personaggio; nome già preso; server spento; tasto Indietro; tutto con la sola tastiera; movimento ridotto; vecchi indirizzi con parametri. Guida: 24 capitoli in due lingue, 12 prove sui numeri e sui collegamenti. Passano anche le prove della parte B sull'accesso (100 su 100) e sul fuoco (72 su 72).

**Non provato**: iPhone vero e Safari, fluidità su una scheda video vera, Cloudflare vero, lettore schermo vero.

**Difetti che si vedono ancora**: di notte qualche puntino chiaro sui capelli del Guerriero quando è piccolo; il riquadro del fuoco e le pagine dei codici hanno lo stile di prima; la prima schermata è una fotografia ferma, un breve filmato di nebbia sarebbe più vivo ma pesa.

**Come si rifà**:
| Che cosa | Comando |
|---|---|
| Fotografie dentro al gioco | `npm run avvio`, poi `node tools/sito/foto.mjs http://localhost:5173 <cartella> [nomi]` |
| Fotografie pronte per il sito | `node tools/sito/immagini.mjs <cartella>` |
| Ritratti e segni della guida | `node tools/wiki/figure.mjs` |
| Pagina e guida | nascono da sole con `npm run avvio` e `npm run costruisci` |
| Prova della guida | `npx vitest run tools/wiki` |
