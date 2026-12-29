# Passaggio di consegne della parte B (28/12/2026)

La parte B si ferma qui: Daniele fa continuare l'altro Claude. Qui c'è tutto per riprendere senza chiedere niente. I dettagli sono in `docs/STATO-B.md`; la lista di Daniele del 28/12 in `docs/PROMPT-PARTE-B-6.md`; le richieste tra le due parti in fondo a `docs/CONTRATTI.md`.

## Rami
- `claude/project-thread-wxorxm` (principale): contiene la **pull request 4, unita il 28/12** con l'ok di Daniele, commit `40e42d3`. Provata su `a34a2d5`: 1.583 prove su 1.583, ingresso 10,35-10,72 MB su 12.
- `claude/project-thread-gla908-giro4`: **pull request 5, in bozza**, verso il ramo principale. Contiene tutto il resto. Non unirla prima di: giro completo delle prove del browser, controllo di peso e folla, e un sì di Daniele.

## Che cosa c'è nella 5
| Pezzo | Stato |
|---|---|
| Combattimento senza scatti e visuale | corretto e misurato, manca il revisore; lo giudica Daniele dal video |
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
1. ~~Pezzi a metà~~ **fatto il 28/12**. Finire i pezzi a metà elencati in "Ultimo giro".
2. ~~Rilettura~~ **fatta il 28/12**. Rilettura indipendente di incarichi, famigli e telefono (Compagnie, incroci, aste e server già letti: più di 20 errori veri trovati e corretti).
3. ~~Giro completo~~ **fatto il 28/12, tutto verde** (1.914 prove, server 10, folla 6, browser 45 su 45). Attenzione: `incarichi-nuovi` dura più di un'ora e usa la stessa porta di `telefono` (5291), quindi mai insieme; tutto il giro va lanciato con un limite di tempo largo. Il giro era: `npm run tipi`, `npx vitest run`, `npm run controlli`, `npm run peso`, `npm run folla`, ogni `apps/client/prove-b/*.prova.mjs`, `apps/server/prove/*.mjs`. Una alla volta, a macchina libera: con più lavori insieme alcune scadono per tempo.
4. ~~Peso al livello 26~~ **fatto il 28/12**: 11,82-11,98 MB, limite 12. Prima: 12,6-12,8 MB per la Guerriera. Ferro e mosse vanno caricati dopo l'ingresso (parte A), poi si tolgono da `apps/client/src/gioco/bagaglio.ts`.
5. Dire a Daniele com'è andata e chiedere il sì per la 5.

## Difetti noti
- Cripta: dura 3-10 minuti, la finestra dice 12-18; il Custode dura troppo poco; il premio a +0 sembra peggiore di quello che si ha (docs/29, 99).
- Tre Torri: fuoco e fumo coprono i corpi, la classifica premia chi sta fermo, mancano i premi.
- Pochi mostri per specie: in tanti sullo stesso livello si aspetta (docs/29, 110).
- Mercato: nascono circa 350 Aurei ogni 100 che spariscono, i prezzi scendono (docs/29, 95, 96 e 163).
- Folla in piazza ad alta qualità vicina al limite (1,49 milioni su 1,5).
- Aste: spegnendo aste e ordini la cassa non si ritira; il registro delle vendite cresce senza limite.
- Telefono dritto: i nomi sulle teste sotto i pulsanti: rimisurato il 29/12 in caccia e nel Borgo, non succede più (evitano anche la levetta).
- Mai provati: Cloudflare vero, telefoni veri, tante persone vere. Niente è pubblicato.

## Scelte che aspettano Daniele, con la proposta
1. ~~Modalità Vendetta~~ **decisa il 28/12**: accesa, 5 minuti o finché chi ha attaccato muore.
2. (scheda mandata il 28/12, risposta in attesa) Durata della Cripta: capi più lunghi, e 8 secondi al posto di 3 prima che il capo guarisca (docs/29, 57 e 94).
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

## Ultimo giro (che cosa è a metà, e dove)
**Combattimento e visuale** (`apps/client/src/gioco/camera.ts`, `continuo.ts`; misura: `tools/b/fluidita-lotta.mjs --scene=rissa --rete=60,120 --fps=60 --sec=90 --semi=5`). Al minuto, cinque casi da 90 secondi, rete 60 ms, valore di mezzo:

| | prima | dopo | limite |
|---|---|---|---|
| salti della visuale | 52,7 | 0 | 20 |
| salti dei mostri | 20,7 | 0 | 5 |
| soste dei mostri | 58,7 | 36,7 | 40 |
| salti dell'eroe | 2,7 | 0 | 0 |
| zampe dei mostri che saltano | 100,7 | 56,7 | 50, ancora oltre |

**Aggiornamento, 28/12 sera (parte unica)**: visuale 0 salti; scatti di mani, piedi e corpo dell'eroe 18-20 al minuto (limite 60); soste vere dei mostri 2-4 (limite 40: le altre erano cambi di verso dopo una spinta, ora contati a parte) e dei compagni 3 (limite 15; prima 28, per colpa dei compagni finti dei filmati). Compagnie 86, mercato 85, finestra dei Famigli 86, Famigli nel mondo 85: approvati. Peso al livello 26 sotto i 12 MB in tutte le qualità. Le frasi "manca il voto" qui sotto sono superate.

Da fare: rifare la misura con rete a 120 ms e a 30 fotogrammi; guardare la visuale nella sala e nel campo di guerra; mani, piedi e testa dell'eroe (circa 45 scatti al minuto) sono della parte A. Video: `video-lotta-3-prima.mp4` e `video-lotta-3-dopo.mp4`.

**Compagnie e mercato**: tutti i 22 punti del revisore corretti (sala con colonne laccate, guerre 8 contro 8, aste più leggibili). Manca il nuovo voto. Nell'attesa dell'arena l'eroe appare solo anche se la scritta dice 8 in campo.

**Famigli**: posto sul telefono dritto, cibo a terra, carezza, riposo e luce dei rari sono nel codice ; luce, posa per dormire e posto si vedono anche con gli interruttori spenti. Fatti il 28/12: guardati nel gioco, ritratti presi dai modelli 3D al posto di quelli da cartone, uova e nido nuovi, colonne separate sul telefono di lato, foto nuove. Manca il voto nuovo. Voto prima di questo giro: finestra 79, nel mondo 62.

**Incarichi e sala d'allenamento**: finiti, provati nel browser. Il mantello sullo spaventapasseri non si vede (modello).

**Telefono e accessibilità**: 1.188 controlli su 1.188 in cinque formati. Fatti il 28/12 anche audio mono, lampi dei temporali e segnali di pericolo leggibili senza il rosso (filo chiaro fra righe scure).

**Prove alla chiusura**: tipi puliti; 1.821 prove su 1.821; ingresso 10,27-10,77 MB su 12; guerra 194 su 194, interfaccia 193 su 193, sala e campi sui due telefoni 31 e 31. **Una rossa**: `node apps/client/prove-b/compagnia.prova.mjs`, 613 su 614, «telefono di lato: almeno quattro membri interi in vista» (l'elenco dei membri è rimasto basso dopo le righe più grandi). Non rifatti dopo l'unione: `npm run folla`, `npm run controlli`, `peso:livello26`, le altre prove del browser e quelle del server vero.
