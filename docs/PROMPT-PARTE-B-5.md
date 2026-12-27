# Blocco per la parte B (27/12/2026)

Copia da qui in giù nella chat dell'altro Claude.

---
Ciao, sono Daniele. La PR 4 resta ferma finché non scrivo io che va unita. Tu intanto continua, con al massimo due agenti insieme.

1. Aggiorna il tuo ramo `claude/project-thread-gla908` unendo `claude/project-thread-wxorxm`: provato, non ci sono conflitti. Poi rifai le prove.
2. Le tue richieste alla parte A sono chiuse: il pollice si chiude sull'elsa, con la Corazza Ossidiana stivali e calzoni sono neri, il Guerriero e l'Eclissario hanno movimenti e magie rifatti.
3. Magie degli altri giocatori: c'è `effetti.altrui`, da 0 a 1, adesso 0,6. Collegalo a una voce delle opzioni, "Magie degli altri", con tre scelte: piene, leggere, minime.
4. Peso dell'ingresso ai livelli alti: in `gioco/bagaglio.ts` non mettere in lista il ferro del corredo (`${L}${c}.glb`) quando la serie ha un modello suo, cioè quando `aspettoArma(arma)?.file` esiste. Dove chiami `caricaCorredo(nome)` per un'arma precisa passa anche il suo nome: `caricaCorredo(nome, id)`. Il nido dell'Allevatrice e la forma fine della corazza adesso arrivano a gioco avviato, quindi non vanno in lista. Poi misura con il tuo `tools/peso.mjs` un personaggio di livello 26 con spadone e corazza: il limite è 12 MB.
5. Le rifiniture del campo delle Tre Torri (carta delle lanterne, pietre sott'acqua, palizzata, muri troppo regolari) le fa la parte A dopo l'unione, perché quei file adesso sono solo nel tuo ramo. Lascia i modelli come sono.
6. Non toccare movimenti, armi in mano, effetti delle classi e suoni: li sta rifacendo la parte A.
7. Alla fine scrivimi il riassunto: che cosa è fatto, che cosa manca, che cosa chiedi alla parte A. Non unire niente senza il mio sì.

Regole di sempre: gioco originale, niente alchimia, il Fabbro toglie al massimo un grado, nessuna forza in vendita, nessun numero cambiato senza parlarne con me, niente pubblicato, niente speso, nessun segreto nel repository.
---
