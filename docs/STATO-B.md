# Stato della parte B (regole, mostri, oggetti, server, interfaccia, audio)

Aggiornato il 24/12/2026. Il ramo è `claude/project-thread-gla908`, partito da `claude/project-thread-wxorxm`. Niente è pubblicato e niente è unito.

## Fatto e provato
| Pezzo | Che cosa funziona | Prova |
|---|---|---|
| Formule e combattimento | formule uguali a `strumenti/formule.mjs`; attacco base a più colpi, schivata, 44 abilità, 80 varianti, reazioni tra classi, controlli, livelli, riposo, cambio Via dal 30 | `npx vitest run packages/shared packages/sim/src/combattimento` |
| Mondo vivo | mostri con turni e ritorno a casa, gruppo fino a 8 con ruoli e catena, 19 Pietre con la loro legge, Pietra d'Oro e Muta, Covi e mostri speciali | `npx vitest run packages/sim/src/mostri packages/sim/src/pietre packages/sim/src/gruppo packages/sim/src/prove` |
| Oggetti | 444 voci di catalogo, borsa, bottino, Fabbro (mai oltre -1), botteghe, magazzino, dado, Rinnovo | `npx vitest run packages/sim/src/oggetti` |
| Gioco da soli | la simulazione gira in un Web Worker e salva nel dispositivo | `node tools/b/prova-insieme.mjs` |
| Server | una stanza per zona e una per conto, solo in locale con `wrangler dev`; rientro, cambio canale, gruppo che resta | `npm run prova -w @vaelora/server`, `node apps/server/prove/rientro-gruppo.mjs`, `node tools/b/prova-due.mjs` |
| Audio | 345 varianti e due musiche a strati, tutto sintetizzato | caricamento e avvio provati; **nessuno di noi può ascoltarlo** |
| Unione con la parte A | unione di prova senza conflitti; tipi puliti; `npm run costruisci` riesce; il gioco parte con Borgo, Guerriero e interfaccia insieme | cartella separata, non salvata |

## Grafica: voti del revisore
Soglia: **100 su 100** (Daniele, 24/12, 08:35 UTC; prima era 85). Si corregge finché il revisore non trova più difetti, rifiniture comprese. Primo giro (08:00 UTC): interfaccia 69, Lupo Grigio 64, scheletro 62. Secondo giro (09:30 UTC): interfaccia 85 senza contare icone e fucina, 83 com'è; Lupo Grigio 78. In correzione. Volpe, cinghiale e orso non ancora giudicati. Icone degli oggetti: si rifanno da modelli in Blender.

## Misure
- Livello 5 in 12,5–14 minuti di caccia (la curva ne prevede 14,3). Combattimento al livello 5: 1,78 s contro 1,80 previsti.
- Simulazione con 100 giocatori: 0,66 ms medi a passo (il passo dura 50 ms). Caso peggiore misurato: 300 giocatori ammassati, circa 15 ms più 10–13 di codifica.
- Rete per giocatore a caccia: 3,5–3,8 messaggi/s e 31 B/s in salita, 9,8 messaggi/s e circa 595 B/s in discesa.
- Memoria ferma tra 8,1 e 8,8 MB in una partita simulata di 65 minuti.

## Non fatto
- Arti Supreme, elementi, scivolata, missione per il cambio Via; Pietra Corrotta, Primordiale e Tempesta di pietre; zone in fermento; Patto del Maestro.
- Oggetti di ricerca, Risveglio, trasferimento di grado, incisione unica. Fama: nessuno la dà ancora. "Tasche in più" e altre Incisioni senza effetto non escono (`NON_ANCORA` in `packages/shared/src/catalogo.ts`).
- Server: accesso vero, nomi unici, limite per indirizzo, registro dei movimenti (docs/21.10), magazzino per conto, pulsante per cambiare canale.
- Non provato: Cloudflare vero, telefoni veri, rete mobile.

## Dubbi da decidere (con la proposta)
1. **Equilibrio tra le Vie nei duelli.** Vittorie simulate: Fenice 64%, Eclissi 66, Balestra 61, Fulmine 50, Lama 46, Pugnale 43, Scudo 42, Lama Oscura 28. Proposta: un fattore di danno solo tra giocatori (+2 Lama, +4 Scudo, +3 Pugnale, -5 Balestra, +11 Lama Oscura, -5 Eclissi, -6 Fenice). Da provare insieme prima di metterlo nei dati. `strumenti/duelli.mjs` conta la schivata 2 m, nel gioco sono 4,8.
2. **Tetto del 20% di livello per uccisione**: taglia anche le prime Pietre (782 punti invece di 1.850 al livello 5). Proposta: Pietre escluse dal tetto.
3. **Punti delle Pietre nella Valle**: la mappa ne ha 4, i dati ne vogliono 14; servono anche i punti `covi`. Li mette la parte A.
4. **Prezzi delle botteghe, corredo iniziale e bonus d'insieme** stanno in costanti nel codice perché nei dati mancano. Proposta: portarli in `dati/`.
5. **Giocatori per canale**: il server ne tiene 100, i dati dicono 300. Proposta: 100 finché non si misura su Cloudflare.
6. **Se il server cade** si perdono fino a 60 secondi di caccia (gli oggetti rari e il Fabbro si salvano subito).
