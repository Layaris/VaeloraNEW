# Stato della parte B (regole, mostri, oggetti, server, interfaccia, audio)

Aggiornato il 24/12/2026. Il ramo è `claude/project-thread-gla908`, partito da `claude/project-thread-wxorxm`. Niente è pubblicato e niente è unito.

## Fatto e provato
| Pezzo | Che cosa funziona | Prova |
|---|---|---|
| Formule e combattimento | formule uguali a `strumenti/formule.mjs`; attacco base a più colpi, schivata, 44 abilità, 80 varianti, reazioni tra classi, controlli, livelli, riposo, cambio Via dal 30 | `npx vitest run packages/shared packages/sim/src/combattimento` |
| Mondo vivo | corpi che non si attraversano (GR4), mostri con turni e ritorno a casa, gruppo fino a 8 con ruoli e catena, 19 Pietre con la loro legge, Pietra d'Oro e Muta, Covi e mostri speciali | `npx vitest run packages/sim/src/mostri packages/sim/src/pietre packages/sim/src/gruppo packages/sim/src/prove` |
| Oggetti | 444 voci di catalogo, borsa, bottino, Fabbro (mai oltre -1), botteghe, magazzino, dado, Rinnovo | `npx vitest run packages/sim/src/oggetti` |
| Tra giocatori | scambio diretto, duello con scommessa in tre round, modalità di combattimento e titoli | `npx vitest run packages/sim/src/oggetti packages/sim/src/combattimento` |
| Mestieri | pesca, vene, erbe, cucina, attrezzi e raffinazione, con la finestra. **Spenti** finché i numeri non sono approvati; servono i luoghi sulla mappa | `npx vitest run packages/sim/src/mestieri`, `node apps/client/prove-b/mestieri.prova.mjs` |
| Cavalcatura | prestito dal 10, propria dal 25, fischio, finestra dello Stalliere (la persona manca sulla mappa) | `npx vitest run packages/sim/src/cavalcatura`, `node apps/client/prove-b/sella.prova.mjs` |
| Ricerche del Saggio | un oggetto per consegna, tre al giorno, bonus per sempre; seconda pagina nella finestra del Saggio (la persona manca sulla mappa) | `npx vitest run packages/sim/src/ricerche`, `node apps/client/prove-b/ricerche.prova.mjs` |
| Tempesta di Pietre | sabato e domenica alle 17 italiane, una Pietra ogni 20 secondi per 30 minuti. Se nessuno le rompe, nella Valle ne stanno circa 30 e poi si aspetta | `npx vitest run packages/sim/src/pietre` |
| Zone in fermento | due per mappa, cambiano ogni due ore. **Spente**: manca a che cosa va il 15% | `npx vitest run packages/sim/src/mondo` |
| Gioco da soli | la simulazione gira in un Web Worker e salva nel dispositivo ogni 5 secondi e subito dopo ogni gesto riuscito | `node tools/b/prova-insieme.mjs` (35 su 35 su computer e telefono finto), `node tools/b/prova-bottega.mjs` |
| Server | una stanza per zona e una per conto, solo in locale con `wrangler dev`; rientro, cambio canale, gruppo che resta | `npm run prova -w @vaelora/server`, `node apps/server/prove/rientro-gruppo.mjs`, `node tools/b/prova-due.mjs` |
| Audio | 345 varianti e due musiche a strati, tutto sintetizzato | caricamento e avvio provati; **nessuno di noi può ascoltarlo** |
| Unione con la parte A | il ramo base di oggi (975225a) è già unito nel nostro; il gioco parte con Borgo, Guerriero e interfaccia insieme | tipi puliti; 618 prove passate e 1 saltata; controlli puliti; `npm run costruisci` riesce |

## Grafica: voti del revisore
Soglia per mostrare un pezzo a Daniele: **85 su 100** (sua scelta, 24/12, 11:58 UTC: "si manda a 85 ogni cosa va e poi ti dico"); poi decide lui se correggere ancora.

| Pezzo | Primo voto | Ora | Stato |
|---|---|---|---|
| Interfaccia | 69 | 87 | mandata, aspetta il suo parere |
| Icone degli oggetti (142) | 82 | 88 | mandate, aspettano il suo parere |
| Lupo, Orso, Cinghiale, Volpe | 64, 78, 70, 83,5 | 85,3 | mandati; voto su modello e pose, non sui video |
| Scheletro (Ossuto Errante) | 62 | 85,3 | mandato, al quinto giro |
| Fondo della fucina | 80 | 87 | mandato |
| Maestro delle Vie e Saggio | 70 | 86 | approvati |
| Nomi, grado e modalità | 76 | 81 | difetti corretti, aspettano il terzo voto |
| Cacce e arma sul Fabbro | 81 e 78 | 80 | difetti corretti, aspettano il terzo voto |
| Tutto insieme nel gioco vero | 81 | 86 | mandato un video di 10 secondi; voto sui fotogrammi |

Le varianti dei mostri (Famelico, Glaciale, Zannuto, Arciere, Guardiano e le altre) non hanno un voto. Dal livello 60 le icone riusano i disegni del 52.

## Misure
- Livello 5 in 12,5–14 minuti di caccia (la curva ne prevede 14,3). Combattimento al livello 5: 1,78 s contro 1,80 previsti.
- Simulazione con 100 giocatori: 0,66 ms medi a passo (il passo dura 50 ms). Caso peggiore misurato: 300 giocatori ammassati, circa 15 ms più 10–13 di codifica.
- Rete per giocatore a caccia: 3,5–3,8 messaggi/s e 31 B/s in salita, 9,8 messaggi/s e circa 595 B/s in discesa.
- Memoria ferma tra 8,1 e 8,8 MB in una partita simulata di 65 minuti.

## Prove sul gioco unito, 24/12
- La mappa nuova ha spostato gli abitanti: le prove ora leggono i posti dalla mappa e girano attorno alle case (`tools/b/strade.mjs`). Il giocatore finto della simulazione restava fermo contro una casa: ora la aggira.
- La partita intera sul telefono finto è riuscita al secondo giro (35 su 35). Al primo (30 su 35) il giocatore finto è stato sconfitto prima del livello 2 e cinque controlli sono saltati: al livello 1 si può ancora essere sconfitti dalle volpi.
- Partita simulata di 30 minuti da solo: 399 mostri, livello 6, una sconfitta.

## Non fatto
- Arti Supreme, elementi e famiglie, missione per il cambio Via dopo il 30, Pietra Corrotta e Primordiale, Patto del Maestro, passaggio del grado, Risveglio, Incisione unica: a ognuno manca almeno un numero o una regola, con la proposta in `docs/35` al punto 23. Le Incisioni senza effetto non escono (`NON_ANCORA` in `packages/shared/src/catalogo.ts`).
- Famigli: niente nel gioco, aspettano il punto 3 di `docs/35`.
- Borsa a parte per missioni e materiali (docs/06), bancarella e mercato: da fare.
- Server: accesso vero, nomi unici, limite per indirizzo, registro dei movimenti (docs/21.10), magazzino per conto, pulsante per cambiare canale.
- Non provato: Cloudflare vero, telefoni veri, rete mobile.

## Dubbi da decidere (con la proposta)
1. **Equilibrio tra le Vie nei duelli.** Negli strumenti le otto Vie stanno tra 47 e 52%; nella simulazione vera la Lama Oscura vince solo il 26% e la Fenice il 65%. Fattore proposto e misure in `docs/35`, punto 24. `strumenti/duelli.mjs` conta la schivata 2 m, nel gioco sono 4,8.
2. **Tetto del 20% di livello per uccisione**: taglia anche le prime Pietre (782 punti invece di 1.850 al livello 5). Proposta: Pietre escluse dal tetto.
3. **Punti delle Pietre nella Valle**: la mappa ne ha 4, i dati ne vogliono 14; servono anche i punti `covi`. Li mette la parte A.
4. **Prezzi delle botteghe, corredo iniziale e bonus d'insieme**: ora stanno in `dati/oggetti.json`, con gli stessi numeri di prima. Restano da approvare.
5. **Giocatori per canale**: deciso da Daniele, nessun limite e fino a 1.000 per canale. Il lavoro sul server è in corso; non misurato su Cloudflare vero.
6. **Se il server cade** si perdono fino a 60 secondi di caccia (gli oggetti rari e il Fabbro si salvano subito).
