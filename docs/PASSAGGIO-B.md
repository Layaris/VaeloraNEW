# Passaggio di consegne della parte B (28/12/2026)

La parte B si ferma qui: Daniele fa continuare l'altro Claude. Qui c'è tutto per riprendere senza chiedere niente. I dettagli sono in `docs/STATO-B.md`; la lista di Daniele del 28/12 in `docs/PROMPT-PARTE-B-6.md`; le richieste tra le due parti in fondo a `docs/CONTRATTI.md`.

## Rami
- `claude/project-thread-wxorxm` (principale): contiene la **pull request 4, unita il 28/12** con l'ok di Daniele, commit `40e42d3`. Provata su `a34a2d5`: 1.583 prove su 1.583, ingresso 10,35-10,72 MB su 12.
- `claude/project-thread-gla908-giro4`: **pull request 5, in bozza**, verso il ramo principale. Contiene tutto il resto. Non unirla prima di: giro completo delle prove del browser, controllo di peso e folla, e un sì di Daniele.

## Che cosa c'è nella 5
| Pezzo | Stato |
|---|---|
| Combattimento senza scatti e visuale | provato, secondo giro sotto |
| Movimenti di bestie, predoni, bruti, scheletri | finiti, voto 80 (scheletri 75), li giudica Daniele dai video |
| Cripta: il capo non torna subito pieno, aiuto a chi è solo, forziere che si spiega | finita, giocata nel browser in 1, 2 e 4 |
| Livelli 1-26 con tutte le Vie | simulati; nel browser solo a tratti |
| Server: un terzo di scritture in meno, prova lunga | finito, solo in locale |
| Compagnie, seconda parte (`dati/compagnie.json`, `seconda.accese`) | costruita, **spenta** |
| Ordini e aste (`dati/commercio.json`) | costruiti, **spenti** |
| Famigli: cibo, carattere, nido (`dati/famigli.json`) | costruiti, **spenti** |
| Cambio del nome e cancellazione (`dati/regole.json`) | solo server, **spenti** |
| Sei incarichi e sala d'allenamento | costruiti, **spenti** |
| Telefono e accessibilità | caratteri grandi, mancini, nessun tasto che copre |

Lo stato fine di ogni pezzo è in fondo, sotto "Ultimo giro".

## Da fare, in ordine
1. Finire i pezzi a metà elencati in "Ultimo giro".
2. Rilettura indipendente di incarichi, famigli e telefono (Compagnie, incroci e server già letti: 16 errori veri trovati e corretti).
3. Giro completo: `npm run tipi`, `npx vitest run`, `npm run controlli`, `npm run peso`, `npm run folla`, ogni `apps/client/prove-b/*.prova.mjs`, `apps/server/prove/*.mjs`. Una alla volta, a macchina libera: con più lavori insieme alcune scadono per tempo.
4. Peso al livello 26: oggi 12,6-12,8 MB per la Guerriera, limite 12. Ferro e mosse vanno caricati dopo l'ingresso (parte A), poi si tolgono da `apps/client/src/gioco/bagaglio.ts`.
5. Dire a Daniele com'è andata e chiedere il sì per la 5.

## Difetti noti
- Cripta: dura 3-10 minuti, la finestra dice 12-18; il Custode dura troppo poco; il premio a +0 sembra peggiore di quello che si ha (docs/29, 99).
- Tre Torri: fuoco e fumo coprono i corpi, la classifica premia chi sta fermo, mancano i premi.
- Pochi mostri per specie: in tanti sullo stesso livello si aspetta (docs/29, 110).
- Mercato: nascono circa 350 Aurei ogni 100 che spariscono, i prezzi scendono (docs/29, 95, 96 e 163).
- Folla in piazza ad alta qualità vicina al limite (1,49 milioni su 1,5).
- Mai provati: Cloudflare vero, telefoni veri, tante persone vere. Niente è pubblicato.

## Scelte che aspettano Daniele, con la proposta
1. Modalità Vendetta: accenderla, dura 10 minuti.
2. Durata della Cripta: capi più lunghi, e 8 secondi al posto di 3 prima che il capo guarisca (docs/29, 57 e 94).
3. Più branchi per specie nella Valle: sì (docs/29, 110).
4. Una nuova uscita di Aurei: serve una spesa grande, la sola tassa più alta non basta (docs/29, 95-96).
5. Compagnie: accendere prima livelli e deposito, poi guerre, poi sala (120-133).
6. Ordini e aste: accenderli così (160-163).
7. Famigli: cibo, carattere e nido, accenderli insieme (180-182).
8. Nome e cancellazione: accenderli dopo la pagina dell'account (183-184).
9. Incarichi nuovi e sala d'allenamento: accenderli (140-144).
10. Premi e classifica delle Tre Torri (docs/29, righe 37-93).
Una scheda alla volta, mai tutte insieme.

## Regole imparate
- `docs/26-lezioni.md` prima di tutto. Mai cambiare un numero acceso senza Daniele. Chi costruisce non approva: revisore, soglia 85.
- Mai `wrangler deploy`, nemmeno di prova. Niente password o chiavi: il repository è pubblico.
- Unioni di righe molto lunghe: si fanno parola per parola, poi si controllano tipi e prove.

## Ultimo giro
