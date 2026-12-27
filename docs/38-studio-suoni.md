# 38. Studio dei suoni: che cosa rende "pesanti" i colpi

Fatto il 25/12/2026 su richiesta di Daniele ("studiali dai video di metin2"). I video servono solo a **misurare**: durata, forza, toni nel tempo. Nessun pezzo dei loro suoni entra nel gioco o nel repository. Claude non sente come una persona: guarda il disegno del suono (spettrogramma). Il giudizio finale è dell'orecchio di Daniele.

## 38.1 Che cosa si è misurato
| Suono | Misure | Che cosa vuol dire |
|---|---|---|
| Quattro fendenti di spadone in fila | 0,30, 0,35, 0,50 e 0,50 secondi; crescono in 60-80 millesimi, mai uno schiocco secco | il colpo si gonfia e passa, non "clicca"; gli ultimi due durano di più |
| Il corpo dello stesso fendente | tanta forza tra 60 e 200 Hz per tutta la durata, poi un vuoto, poi aria tra 500 e 2.500 Hz | il peso viene dal basso, l'aria sta sopra |
| La lama | una nota che parte da circa 2.000 Hz e scende a 1.000 in 0,3 secondi | è lei che fa "spada": scende, non resta ferma |
| La voce del Guerriero | quasi a ogni colpo; sale da 250 a 550 Hz in 0,1 secondi e si ferma; 0,25-0,35 secondi | uno sforzo corto e deciso a ogni colpo |
| La serie | tre sforzi corti e uno lungo (0,5 secondi, con due note) sull'ultimo | l'orecchio sa quando la serie finisce |
| A cavallo | la stessa coppia di suoni ogni 0,33 secondi | il ritmo è fisso, quasi un tamburo |
| Abilità | un muro di suono da 60 a 8.000 Hz che parte di colpo e si spegne in 0,8-1,2 secondi, senza note riconoscibili | sono boati larghi, non scampanellii |
| Colpo a segno | nota tra 600 e 1.000 Hz più altre sopra (fino a 4.000) che scendono insieme in 0,2 secondi | si distingue subito dal colpo a vuoto |
| Incudine del Fabbro | due colpi vicini (0,1 secondi) ogni 1,3-1,7 secondi, chiari tra 2.500 e 7.000 Hz | il doppio tocco si riconosce da lontano |

## 38.2 Le regole per i nostri suoni
1. **Tre strati a ogni colpo**: aria, peso (60-200 Hz), lama che scende. Il peso c'è anche nel colpo a vuoto, più piano.
2. **La voce accompagna la serie**: sforzi corti nei primi colpi, uno lungo nell'ultimo. Mai la stessa voce due volte di fila.
3. **Attacco morbido per l'aria, secco per il contatto**: così si sente se si è preso qualcosa.
4. **Le abilità sono boati larghi**: partono insieme all'impatto e durano circa un secondo. Le campanelle restano a premi e livelli.
5. **Il Fabbro batte doppio.**
6. **Deve reggere sul telefono**: il peso a 60-200 Hz si sente poco nell'altoparlante piccolo, quindi ha sempre una copia più alta (300-600 Hz).

## 38.3 Come li costruiamo
Le voci, i passi, gli animali e i metalli inventati dal calcolo suonano finti. La base ora sono **registrazioni vere con licenza CC0** (elenco in `CREDITS.md`), tagliate, intonate e montate a strati con pezzi nostri: ricette in `tools/suoni/`. Se un file non arriva, il gioco usa il vecchio suono calcolato, quindi non resta mai muto.

## 38.4 I colpi della spada (27/12/2026)
Daniele: i suoni delle spade non danno l'idea di un colpo vero. Tolta la nota calcolata che scendeva dentro ogni fendente (regola 1, terzo strato): ora il taglio è fatto di registrazioni di spade vere, aria e contatto separati. Le fonti nuove sono in `CREDITS.md` e `tools/suoni/fonti.json`. Il giudizio resta al suo orecchio.
