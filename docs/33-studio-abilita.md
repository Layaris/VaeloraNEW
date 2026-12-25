# 33. Come si vede un'abilità del guerriero

Studio del 24/12/2026, chiesto da Daniele. Qui ci sono solo principi, scritti con parole nostre. Nessuna immagine studiata entra nel repository o nel gioco: gesti, forme, colori, simboli e nomi sono nostri.

## Che cosa rende forte un'abilità
1. **Tre tempi**: raccolta (il corpo si chiude e si abbassa), una tenuta brevissima, scarico in due o quattro fotogrammi. Poi una posa finale larga, tenuta 0,2-0,3 secondi.
2. **Un'idea sola per abilità**: un disco che gira, una sfera attorno al petto, una terra che si spacca. Si riconosce da lontano, anche senza leggere il nome.
3. **Due colori, uno caldo e uno freddo**, con il cuore più chiaro. Un colore solo sembra povero.
4. **La luce segue il gesto**: nasce dalla lama o dal corpo, poi va a terra. Dopo l'impatto resta qualcosa per circa un secondo.
5. **Il potenziamento della lama si vede sempre**: una guaina di luce più larga e più lunga del metallo.

## I gradi: stesso gesto, stessa area, più strati
| Grado | Colore | Cuore | Strati in più |
|---|---|---|---|
| appena imparata | quello dell'abilità | nessuno | nessuno |
| C bronzo | più caldo | appena | nessuno: si vede bene la forma base |
| B argento | filo azzurro, coda nel colore dell'abilità | medio | orbite sottili, fili di luce verticali, scintille |
| A oro | oro pieno | forte | fiore di petali a terra |
| S regno | bordo che cambia da solo: rosso e azzurro per Solenne, viola e verde acqua per Umbrar | molto forte | sigillo a terra, seconda onda, copia di luce |

L'area colpita non cambia mai con il grado (docs/03.3): in PvP non ci sono sorprese.

## Dove sta nel codice
`apps/client/src/effetti/grado.ts` (colori e cuore), `Effetti.corona` in `abilita.ts` (gli strati), forme nuove `raggi`, `raggiera`, `orbita`, `globo` in `forme.ts`. Per provarle: `?grado=1..4` insieme a `node tools/striscia.mjs`.

## Come si giudica
- Con gli effetti spenti si capisce l'abilità dalla posa.
- Il volto e la sagoma si vedono in ogni fotogramma tranne quello dell'impatto.
- I quattro gradi, uno accanto all'altro, si distinguono in un secondo.
- Nessuna macchia bianca più grande della testa del personaggio (lezione CO2).

## Il bagliore del Fabbro: arma e armatura da +7 a +9
Chiesto da Daniele il 25/12/2026: "un luccichio particolare", con un disegno nostro. Racconta l'oggetto, non un'abilità: quindi mai fiamme, solo riflessi e stelle.
1. **Due strati.** Sotto, il metallo si fa più liscio con il grado e una luce lo percorre; cambia da sola e anche quando ci si muove. Sopra, poche stelle piccole, con il cuore bianco, che nascono sul metallo e lo seguono.
2. **Una firma per grado**, da riconoscere in un secondo:

| Grado | Arma | Armatura |
|---|---|---|
| +4, +5, +6 | metallo appena più lucido | uguale |
| +7 | una lama di luce chiara va dall'elsa alla punta ogni 2,4 secondi, poche stelle | un riflesso chiaro dalla fibbia verso l'esterno, ogni tanto |
| +8 | riflesso più frequente, filo del taglio acceso, alone argento, stelle a quattro punte | riflesso più frequente, profili accesi, stelle a quattro punte |
| +9 | onde continue nei colori del regno (Solenne oro e azzurro, Umbrar viola e ghiaccio), alone doppio, scintille che salgono, piccola scia | il metallo prende il colore del regno, onde dal petto alle spalle, stelle su fibbia, bracciali, borchie, schinieri |

3. **Solo sul metallo.** Volto, pelle e stoffe restano com'erano, e i solchi del cesello restano scuri: è luce su un rilievo, non una vernice bianca.
4. **L'abilità vince.** Se la lama o il corpo hanno un potenziamento acceso, il bagliore del Fabbro si abbassa quasi del tutto.
5. **Quando il grado sale** parte un lampo di meno di un secondo; quando scende il bagliore cambia e basta.
6. **Costa poco.** Il riflesso sta nel materiale che c'è già; stelle e aloni di tutti sono un disegno solo. Da 15 metri cala, a 25 è spento. In qualità bassa restano il riflesso e pochissime stelle.

Tutti i numeri sono in una tabella sola in cima a `apps/client/src/effetti/potenziamento.ts` (`GRADI`, `TINTE`, `QUANTE`). Per provarlo: `?piuArma=9&piuArmatura=8`, anche con `&regno=umbrar`.
