# Lista di Daniele per la parte B, 28/12/2026

Parole sue, dalla chat del progetto (27/12/2026, 16:19 UTC). Sostituisce le liste precedenti. La 4 finisce nel ramo `claude/project-thread-gla908`; tutto il resto va nel ramo `claude/project-thread-gla908-giro4`.

Falla in ordine, senza fermarti ad aspettarmi, con al massimo due agenti insieme. Salva e carica su GitHub almeno ogni 20 minuti. Se un punto è già fatto e provato, scrivilo e passa al prossimo.

## Prima di tutto: chiudi la pull request 4
1. Unisci nel tuo ramo l'ultimo `claude/project-thread-wxorxm`: almeno fino a 613a1e3, più quello che la parte A ha inviato dopo.
2. Rifai tutto: prove automatiche, controllo completo, peso, folla, partita giocata. Correggi solo gli errori.
3. Scrivimi subito: ultimo commit, prove riuscite, peso d'ingresso, difetti rimasti. Con quel messaggio decido se unire. Non unire niente senza il mio sì.
4. Mentre aspetti, lavora in un ramo e in una pull request nuovi, partendo dal tuo ramo. Nella 4 non entra altro.

## Regola per i numeri
Se manca un numero o una regola, costruisci con la tua proposta ma lascialo SPENTO e scrivila in docs/29. Non cambiare i numeri che ci sono già.

## Aggiunta, da fare subito dopo la 4 e prima del punto 5
Il combattimento non mi piace: va a scatti, non è fluido e continuo. La parte A rifà animazioni, armi in mano, colori delle abilità e suoni. Tu controlla la tua parte:
- a. Misura il ritardo tra il tasto e l'inizio del colpo, e tra il colpo e la reazione del nemico.
- b. Cerca scatti di posizione e di rotazione di eroe e mostri: aggiornamenti del server, correzioni, passaggi tra un aggiornamento e l'altro. Il movimento sullo schermo deve essere continuo.
- c. Controlla che il colpo successivo premuto in anticipo parta senza pause e che i fotogrammi restino regolari durante la lotta.
- d. Fai i punti 11 e 13 sui mostri subito dopo questo, prima del punto 5.

Correggi gli errori senza cambiare danni, tempi di ricarica o altri numeri del gioco: se serve cambiarli, scrivimi la proposta. Scrivi le misure prima e dopo in docs/CONTRATTI.md.

## A. Quello che c'è deve funzionare bene
5. Cripta di Lumeria: provala intera con i nemici veri, con ogni classe e Via, da soli, in due e in quattro. Scrivi durata e vittorie.
6. Gioca dal livello 1 al 26 con ogni classe, su computer e su telefono finto. Correggi blocchi, missioni ferme, testi sbagliati, finestre che si coprono.
7. Tre Torri: prova con 160 collegamenti veri al server in locale, con uscite e rientri durante la guerra.
8. Server: prova di alcune ore con molti giocatori finti. Cerca memoria che cresce, oggetti persi o doppi, rientri falliti.
9. Stima il consumo su Cloudflare con 10, 100 e 1.000 giocatori e riducilo. Solo in locale.
10. Peso al livello 26: quando la parte A avrà spostato ferro e mosse di nascita a dopo l'ingresso, toglili da gioco/bagaglio.ts e rimisura. Il limite è 12 MB.

## B. Mostri
11. Rifai i movimenti deboli: secondo attacco di orso e cinghiale, passo di volpe e cinghiale. Devono essere naturali e fluidi.
12. Predoni e bruti: pose da fermi diverse, spada del Predone Cremisi meno sottile, bordo della mantellina dell'Arciere.
13. Controlla da vicino tutti i mostri della prima mappa: zampe che scivolano, scatti tra le mosse, reazione ai colpi. Correggi i peggiori.
14. Dopo ogni modifica a corpi o folla lancia npm run folla: la piazza è quasi al limite.

## C. Cose nuove, spente dove mancano i numeri
15. Compagnie, seconda parte (docs/12): sala, livelli, deposito comune, guerre tra Compagnie.
16. I quattro incarichi nuovi per i livelli 8, 21, 23 e 26 (docs/29, riga 43) e uno in più per i livelli 9 e 10 (riga 53).
17. Sala d'allenamento della Via, con i manichini (docs/29, riga 25).
18. Ordini d'acquisto e aste (docs/35, punto 26).
19. Famigli: cibo, carattere, nido da covare.
20. Cambio del nome e cancellazione del personaggio, con i giorni per ripensarci.
21. Simula 30 giorni di mercato e dimmi se i prezzi restano stabili.

## D. Interfaccia e testi
22. Telefono: ogni finestra si legge e si usa con il pollice, in verticale e in orizzontale.
23. Prima ora di gioco: chi non ha mai giocato capisce che cosa fare senza aiuto.
24. Italiano e inglese completi, senza testi mancanti o tagliati.
25. Accessibilità: grandezza dei testi, colori, meno lampi e scosse della camera.

## Non toccare
Movimenti dei personaggi, armi in mano, effetti delle classi, suoni, musica, mappe e modelli delle Tre Torri: li fa la parte A. Se ti serve qualcosa, scrivilo in fondo a docs/CONTRATTI.md.

## Alla fine
Rifai tutte le prove, aggiorna docs/STATO-B.md e scrivimi: fatto e provato, a metà, mancante, richieste alla parte A. Aggiungi le dieci decisioni più importanti che aspettano me, una riga ciascuna, con la tua proposta.

Regole di sempre: gioco originale, niente alchimia, il Fabbro toglie al massimo un grado, nessuna forza in vendita, niente pubblicato, niente speso, nessun segreto nel repository.

## Aggiunte di Daniele (27/12/2026, 16:31 UTC)
> Pagina principale, accesso, scelta del regno, creazione del personaggio e wiki li fa la parte A: non iniziarli. Se hai già qualcosa di pronto su accesso, account o personaggi, scrivi in fondo a docs/CONTRATTI.md dove si trova e come si usa.

> Mi raccomando, mentre sviluppi tutti le cose, pensa sempre che questo deve essere un gioco di AAA esagerato, ultra mega giocabile, quindi le cose vanno fatte al massimo del migliore dei modi. Devi fare una roba esagerata in tutto quello che fai.
