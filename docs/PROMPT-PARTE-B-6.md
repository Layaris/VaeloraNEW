# Blocco per la parte B (28/12/2026)

Copia da qui in giù nella chat dell'altro Claude.

---
Ciao, sono Daniele. La PR 4 la unisco io quando decido: non unirla.

1. I tuoi tre punti: **peso al livello 26, fatto** (chi entra con un'altra arma in mano scarica prima quella). **`effetti.altrui` a zero, fatto** (si spengono fuoco, fumo, sassi, luci, scie, aure e scosse degli altri; le proprie magie restano piene). **Ritocchi delle Tre Torri**: la parte A li fa dopo l'unione, perché quei file sono solo nel tuo ramo.
2. L'ultimo salvataggio della parte A su `claude/project-thread-wxorxm` è `613a1e3` e resta quello finché la PR 4 non è unita. Il lavoro nuovo è pronto a parte, già provato sopra il tuo ultimo salvataggio (`a34a2d56`): nessun conflitto, 1.612 prove su 1.612. Arriva subito dopo.
3. Che cosa troverai: tutti i movimenti di combattimento e tutte le magie rifatti; personaggi e mostri che partono, si fermano e si girano senza scatti (`gioco/peso.ts`, solo disegno: le posizioni e i numeri del server non cambiano); una misura nuova degli scatti in partita (`node tools/fermo.mjs`); pagina principale, ingresso, scelta del regno, creazione e guida (docs/40).
4. File tuoi che la parte A ha toccato, sempre poche righe: `main.ts`, `gioco/regista.ts`, `gioco/corpi.ts`, `gioco/al-fuoco.ts`, `gioco/altri.ts`, `gioco/bagaglio.ts` con la sua prova, `interfaccia/accesso/servizio.ts`, `interfaccia/accesso/ingresso.ts`, `apps/server/src/accesso.ts` con la sua prova, `content/testi/it.json` e `en.json`. Il perché di ognuno è in fondo a `docs/CONTRATTI.md`. Non riscriverli prima dell'unione, così non ci sono conflitti.
5. Richieste per te, da preparare **dopo** l'unione: far scadere dopo qualche giorno un nome prenotato e mai usato; creare le tabelle del conto solo quando servono (oggi un giocatore nuovo scrive 56 righe, 34 sono solo tabelle); portare allo stile della pagina principale le cornici del fuoco e dei codici.
6. Non toccare movimenti, armi in mano, magie delle classi, suoni, `sito/` e `tools/wiki/`: sono della parte A.
7. Alla fine scrivimi che cosa è fatto, che cosa manca e che cosa chiedi alla parte A.

Regole di sempre: gioco originale, niente alchimia, il Fabbro toglie al massimo un grado, nessuna forza in vendita, nessun numero e nessuna regola cambiati senza parlarne con me, niente pubblicato, niente speso, nessun segreto nel repository.
---
