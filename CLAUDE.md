# Vaelora: regole di lavoro

MMORPG 3D originale in Three.js e Blender. Leggi questo file a ogni sessione, poi `docs/STATO.md` e `docs/26-lezioni.md`. Il punto di partenza completo è `MASTERPROMPT.md`.

## Ordine di precedenza
1. Le parole di Daniele nella chat, le più recenti.
2. Le sue immagini in `riferimenti/daniele/`.
3. `docs/00-visione-e-regole.md` (regole fisse), poi `docs/26-lezioni.md`.
4. Gli altri capitoli in `docs/` e i dati in `dati/`.

Se una cosa non è scritta, usa la proposta più semplice coerente con le regole, scrivila in `docs/29-decisioni-aperte.md` e vai avanti. Chiedi solo per soldi, pubblicazioni, cose che non si possono annullare e cambi di obiettivo.

## Con Daniele
- Italiano, frasi semplici, niente gergo: non programma. Scrivi tu tutto.
- Una domanda alla volta, con opzioni e una raccomandazione.
- Prima gli screenshot approvati dal revisore, poi il suo ok, poi la versione da installare con tre cose da provare.
- Le immagini vanno allegate o messe in una pagina che può aprire, mai solo citate con un percorso.
- Voto e difetti veri, sempre.
- Ogni sua correzione diventa prima una riga in `docs/26-lezioni.md`, poi un lavoro.
- **Modello e sforzo (Daniele, 24/12/2026)**: Opus 5.6 con sforzo **alto** di norma. Il massimo solo per errori troppo complicati, per non bruciare l'abbonamento. Vale per tutti e due i Claude e per i loro subagenti.
- Parte A: dal 24/12 (17:46 UTC) aggiornalo solo quando tutto è finito e a 100, o se serve una sua scelta. Parte B: screenshot o video almeno ogni 30 minuti mentre lavori. Se serve un'informazione chiedila in chat, ma intanto vai avanti.
- Le sue richieste, con la data, sono in `docs/32-richieste-di-daniele.md`: leggile.

## Regole che non si toccano
- Gioco 100% originale: niente nomi, mappe, modelli, icone, musiche o testi di altri giochi. Controllo: `node strumenti/controllo-nomi.mjs apps packages content art`.
- Due regni, quattro classi iniziali. Niente alchimia né sistemi simili. Il Fabbro non distrugge: -1 grado. Nessuna forza in vendita.
- Modelli nostri fatti in Blender. Esterni solo con licenza libera commerciale, scritti in `CREDITS.md` (file, autore, licenza, link, data).
- Farming e PvP spettacolari e bilanciati: prima di cambiare un numero, `node strumenti/bilanciamento.mjs` e `node strumenti/duelli.mjs`.
- Nel repository mai password, chiavi, token, segreti o dati finanziari personali: al massimo il nome di un segreto, mai il valore.
- Mai unire una pull request senza l'ok esplicito di Daniele. Mai spendere, pubblicare o cancellare in blocco senza chiedere.
- Il server decide, il client chiede.

## Dove sta il codice
`apps/client`, `apps/server`, `apps/mobile`, `apps/desktop`, `packages/shared` (formule), `packages/sim` (la simulazione, senza grafica né rete), `packages/protocol` (messaggi), `content` (dati e testi, nasce da `dati/`), `art` (sorgenti Blender), `tools`. Regole di dipendenza in docs/20.1. I numeri di gioco stanno nei dati, i testi nei file di lingua: mai nel codice.

## Metodo
1. Una tappa alla volta (`docs/24-roadmap.md`), un passo intero alla volta.
2. Prima i blocchi semplici, poi l'arte definitiva.
3. Chi costruisce non approva: agente `revisore` per ogni risultato visivo e per ogni modifica importante.
4. Più agenti in parallelo quando accorciano i tempi, con file separati e consegne precise.
5. Se una prova fallisce ripeti solo quella finché passa. Mai saltare o cancellare una prova.
6. Salva spesso, messaggi chiari in italiano.

## Comandi utili
| Comando | Che cosa fa |
|---|---|
| `node --test strumenti/formule.test.mjs` | prove delle formule |
| `node strumenti/bilanciamento.mjs` | ricalcola curva, economia, cacce e controlla i dati |
| `node strumenti/duelli.mjs` | simula i duelli tra le otto Vie e la velocità di farming |
| `node strumenti/genera-tabelle.mjs` | aggiorna le tabelle dei capitoli (`--controlla` per verificare) |
| `node strumenti/controllo-nomi.mjs <cartelle>` | cerca nomi vietati |
| `python3 strumenti/confronto.py riferimento.png nostro.png uscita.png` | tavola fianco a fianco |

| `npm run avvio` / `npm run costruisci` | gioco in sviluppo / versione finale |
| `npm run tipi`, `npm run prove`, `npm run controlli` | tipi, prove, regole e dati |

**Due Claude lavorano in parallelo: prima di toccare un file leggi `docs/CONTRATTI.md`.** Il server va su Cloudflare (`docs/31-cloudflare.md`). Il repository è pubblico.

## Fine sessione
Aggiorna `docs/STATO.md` (fatto, in corso, prossimo passo, problemi, misure, voto), salva, scrivi a Daniele che cosa può vedere.
