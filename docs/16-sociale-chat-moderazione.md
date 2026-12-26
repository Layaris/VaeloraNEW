# 16. Sociale, chat e moderazione

## 16.1 Chat
- Schede come nell'immagine di Daniele: **Tutti** (vicini, 40 m), **Gruppo**, **Compagnia**, **Commercio**, più **Regno**, **Messaggi** e **Combattimento**. Sul telefono si apre a mezzo schermo e resta visibile l'ultima riga.
- Prefissi: `#` gruppo, `%` Compagnia, `!` regno (dal livello 15, uno ogni 15 secondi), `/w nome` messaggio.
- Si possono mostrare in chat oggetti (con scheda), posizione, gruppo, mostro.
- **Fumetti** sopra la testa per i vicini. **Frasi pronte** tradotte in tutte le lingue: due persone che non parlano la stessa lingua si capiscono.
- **Traduzione** a richiesta (fase finale). L'altro regno si vede in rune finché non impari la lingua.
- Emote: 24 di base più quelle trovate; alcune in coppia (abbraccio, sfida, ballo). Tra quelle di base c'è **sedersi**, a terra o su panche e sgabelli.
- **Fuochi d'artificio**: oggetti da accendere a terra per far festa. Solo spettacolo.

## 16.2 Amici e legami
- Amici con nota, stato e luogo; tocco per invitare o raggiungere. Lo stato è: collegato, **assente** (scelto da te o automatico quando non tocchi niente; chi ti scrive lo legge), bancarella aperta, scollegato.
- **Matrimonio**: dal 25, richiesta con anello, cerimonia nel tempio con invitati, musica e fuochi, mantello e anello con il nome dell'altro, richiamo del compagno una volta ogni 30 minuti. Nessun bonus di forza. Il legame può essere anche un'**amicizia giurata** (fino a 3 persone).
- **Affinità**: i legami crescono in punti giocando vicini. Salendo di grado sbloccano gesti di coppia, colori del mantello e una pagina nel Diario. Nessuna forza.
- **Profilo**: personaggio 3D in posa, titolo, imprese preferite, ultimi momenti. Si visita toccando il nome.
- **Diario dei momenti**: il gioco scatta da solo una foto quando fai un +9, abbatti un boss per la prima volta, ti sposi. **Modalità foto** con luci, pose, campo sfocato.

## 16.3 Posta
Messaggi con fino a 5 oggetti e Aurei, contrassegno, 30 giorni, tassa minima. Limiti per i personaggi nuovi.

## 16.4 Sicurezza delle persone
- **Bloccare** e **segnalare** con due tocchi da chat, nome, profilo. La segnalazione allega da sola gli ultimi messaggi.
- **Filtro delle parole, com'è fatto oggi** (26/12/2026): uno solo per tutto, `packages/shared/src/parole.ts`, e lo applica il server. In chat, sussurri, cartelli delle bancarelle e annunci di gruppo la parola diventa asterischi per tutti, anche per chi l'ha scritta; i nomi di personaggi, famigli e cavalli si rifiutano con una frase. Chi ha già un nome lo tiene. Italiano e inglese. L'elenco è nostro: `dati/parole-offensive.json`, `dati/nomi-riservati.json`. Chi legge una segnalazione vede la frase intera, non gli asterischi (non per i sussurri tra canali diversi).
- Altre lingue, limite di velocità, blocco di indirizzi web e di pubblicità dei venditori.
- Conseguenze graduali: avviso, silenzio 1 ora, 1 giorno, 7 giorni, sospensione. Ogni decisione scritta e contestabile, un umano decide sui casi gravi.
- **Minori**: chat limitata alle frasi pronte finché un adulto non conferma, nessun messaggio privato da sconosciuti, avviso dopo 2 ore di gioco (per tutti, si può spegnere da adulti).
- Privacy: si raccoglie il minimo, si può scaricare e cancellare l'account dall'interno del gioco (richiesto dai negozi e dalle regole europee).

## 16.5 Contro bot e truffe
- Il server decide tutto; velocità, tempi e percorsi impossibili vengono rifiutati.
- Segnali di automazione: ripetizioni identiche, ore di gioco disumane, reazioni sempre uguali. Prima si controlla, poi si sospende a ondate.
- Nessun programma di controllo invasivo nel dispositivo: solo verifiche lato server.
- Compravendite sospette in quarantena di 24 ore.
- Accesso con passkey e avviso di nuovo dispositivo: gli account rubati sono una delle lamentele storiche del genere.

## 16.6 Quando è fatto
- Due persone di lingua diversa finiscono un dungeon usando solo segnali e frasi pronte.
- Un messaggio offensivo di prova viene nascosto a chi ha il filtro e arriva al moderatore in meno di 5 secondi.
