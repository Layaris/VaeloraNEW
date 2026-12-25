# 2. Difficoltà e progressione

## 2.1 Quanto deve essere difficile
La risposta breve: **facile da iniziare, duro da finire, mai ingiusto.** Vaelora è un gioco lungo, come i classici del genere, ma il tempo si vede scritto e ogni ora porta qualcosa.

Metin2 è famoso per una crescita che dal livello 30 sembra non finire mai, soprattutto da soli (fonti in docs/28). Noi teniamo il peso del traguardo e togliamo il muro:

| Fascia | Come deve sentirsi | Ore da soli (totale) | Morti attese |
|---|---|---|---|
| 1-10 | si impara, si vince sempre, un'emozione al minuto | 1 | 0-2, senza conseguenze |
| 10-30 | si scelgono Via e amici, prime pietre, primo dungeon | 20 | una ogni ora circa |
| 30-50 | si gioca in gruppo, confine, prime sconfitte vere | 100 | una ogni 40 minuti in zone del tuo livello |
| 50-75 | dungeon seri, equipaggiamento curato, Compagnia | 405 | i boss chiedono 3-6 tentativi |
| 75-100 | maestria: le meccaniche contano più dei numeri | 1.180 | i boss finali chiedono una sera di studio |
| Leggenda | si gioca per stagioni, prestigio, guerra | senza fine | dipende da te |

Chi gioca sempre in gruppo da 4 arriva al 100 in circa 830 ore, in 8 in circa 700. Un giocatore che fa 2 ore al giorno arriva al 50 in meno di due mesi da solo e in poco più di un mese con gli amici.

**Regole della difficoltà**
1. La morte ha sempre una causa visibile: nel riquadro della sconfitta c'è scritto chi ti ha colpito, con cosa e quanto.
2. I mostri diventano difficili perché **fanno cose diverse**, non perché hanno solo più vita (comportamenti in docs/08).
3. Ogni boss si può battere con equipaggiamento normale del suo livello giocando bene. Con equipaggiamento ottimo è più comodo, non automatico.
4. Nessuna attività obbligatoria ogni giorno. Chi salta tre giorni recupera (bacheca che si accumula, riposo).
5. Se i dati dicono che meno del 25% dei gruppi finisce un dungeon normale nella sua fascia, si abbassa; se lo finisce oltre l'80% al primo colpo, si alza.

## 2.2 La curva
Generata da `strumenti/bilanciamento.mjs`: si cambiano i dati e si rilancia, mai a occhio.

<!-- TABELLA:livelli -->
| Livello | Esperienza per salire | Tempo per quel livello, da soli | Ore totali per arrivarci | Vita / Attacco / Difesa tipici | Mostro normale: vita / esperienza / Aurei |
|---|---|---|---|---|---|
| 1 | 329 | 2,5 min | 0,0 | 365 / 31 / 21 | 81 / 10 / 3 |
| 5 | 3.910 | 6,0 min | 0,2 | 583 / 60 / 36 | 180 / 37 / 11 |
| 10 | 24.300 | 14,0 min | 1,0 | 882 / 99 / 55 | 340 / 81 / 26 |
| 15 | 101.000 | 30 min | 2,6 | 1.223 / 139 / 76 | 529 / 141 / 44 |
| 20 | 316.000 | 56 min | 5,8 | 1.585 / 184 / 97 | 754 / 220 / 65 |
| 25 | 780.000 | 1,5 ore | 11,5 | 1.988 / 229 / 121 | 1.000 / 324 / 89 |
| 30 | 1.710.000 | 2,3 ore | 20,4 | 2.408 / 279 / 146 | 1.281 / 460 / 115 |
| 35 | 3.210.000 | 3,0 ore | 33,1 | 2.867 / 331 / 173 | 1.580 / 635 / 142 |
| 40 | 5.880.000 | 4,0 ore | 50,1 | 3.342 / 387 / 200 | 1.913 / 859 / 171 |
| 45 | 10.200.000 | 5,2 ore | 72,5 | 3.856 / 444 / 230 | 2.263 / 1.145 / 202 |
| 50 | 17.500.000 | 6,8 ore | 102 | 4.382 / 507 / 262 | 2.648 / 1.508 / 235 |
| 55 | 29.000.000 | 8,6 ore | 139 | 4.949 / 572 / 296 | 3.051 / 1.968 / 268 |
| 60 | 47.600.000 | 10,8 ore | 186 | 5.526 / 637 / 331 | 3.485 / 2.546 / 303 |
| 65 | 75.400.000 | 13,3 ore | 245 | 6.144 / 701 / 368 | 3.938 / 3.273 / 340 |
| 70 | 119.000.000 | 16,4 ore | 317 | 6.771 / 770 / 407 | 4.436 / 4.182 / 377 |
| 75 | 181.000.000 | 19,6 ore | 406 | 7.440 / 843 / 450 | 4.968 / 5.318 / 416 |
| 80 | 274.000.000 | 23,5 ore | 511 | 8.116 / 922 / 494 | 5.555 / 6.732 / 456 |
| 85 | 410.000.000 | 27,9 ore | 637 | 8.926 / 1.001 / 546 | 6.114 / 8.490 / 496 |
| 90 | 613.000.000 | 33,2 ore | 787 | 9.634 / 1.081 / 594 | 6.646 / 10.672 / 538 |
| 95 | 925.000.000 | 39,9 ore | 966 | 10.305 / 1.166 / 643 | 7.210 / 13.372 / 581 |
| 99 | 1.280.000.000 | 46,3 ore | 1.135 | 10.854 / 1.237 / 683 | 7.684 / 15.986 / 616 |
| 100 | - | - | 1.181 | 10.994 / 1.256 / 693 | 7.808 / 16.711 / 625 |
<!-- /TABELLA -->

`moltiplicatoreTempo` in `dati/regole.json` allunga o accorcia tutto il percorso con un numero solo (1 = questa tabella, 0,5 = metà delle ore).

**Da dove viene l'esperienza** (giocatore da solo): mostri e pietre 80%, cacce del Capitano 15%, bacheca del Borgo 5%, più la storia che copre circa il 10-20% di ogni livello nei primi 35.

## 2.3 Salire di livello
- L'esperienza si vede in **4 sfere** d'ambra in basso a sinistra (Daniele, 25/12/2026), un quarto di livello ciascuna: si riempiono una dopo l'altra. A 25%, 50% e 75% si riempie una sfera e arriva subito **1 punto caratteristica**: la crescita si sente anche dentro il livello.
- Al livello nuovo: colonna di luce nel colore del regno, vita e mana pieni, 1 punto abilità, suono che si riconosce tra mille, i vicini lo vedono.
- **Quattro caratteristiche**, massimo 90 punti l'una:

| Caratteristica | Che cosa dà |
|---|---|
| **Forza** | attacco di Guerriero, Ninja ed Eclissario |
| **Destrezza** | attacco di Ninja (e in parte del Guerriero), critico +0,2% a punto, precisione |
| **Vitalità** | vita massima e difesa |
| **Intelligenza** | attacco di Sciamana ed Eclissario, mana |

- Distribuzione consigliata con un tocco, spiegata in una riga. Azzeramento gratis fino al livello 30, poi 2.000 Aurei per livello.
- Al massimo livello si hanno 294 punti per 360 posti: bisogna scegliere.

## 2.4 Il ritmo della prima ora
| Minuto | Che cosa succede |
|---|---|
| 0-4 | prologo giocabile: la notte in cui il cielo si è spaccato. Movimento, attacco, schivata. Si può saltare |
| 4-6 | scelta di regno, classe e volto |
| 6-10 | Borgo di Lumeria: primo incarico, prime volpi, primo oggetto indossato |
| 10-15 | livello 3-4, prima arma a +1, +2, +3 dal Fabbro (la prima volta riesce sempre) |
| 15-25 | livello 5: scelta della Via con prova in una sala d'allenamento |
| 25-40 | cade la prima Pietra Mistica, con due soldati ad aiutarti e altri giocatori attorno |
| 40-60 | livello 9-10: cavallo in prestito, vista dall'alto della valle, primo invito in gruppo |

Regola: nei primi 60 minuti mai più di 3 minuti senza una novità e mai più di due righe di testo di fila.

## 2.5 Sconfitta e rientro
- A terra puoi: **aspettare un compagno** (la Sciamana ti rialza, chiunque può farlo in 5 secondi fuori dal combattimento, 3 volte per scontro), **rialzarti al campo più vicino**, o usare la **Lacrima dell'Eco**.
- **Perdita di esperienza**: solo dal livello 15 e solo contro i mostri: 2% del livello (1% nei dungeon, 0 in PvP). Non si scende mai di livello.
- **L'Eco**: dove sei caduto resta la tua ombra per 10 minuti. Se torni e la tocchi recuperi il 75% di quello che hai perso. Trasforma la sconfitta in una piccola avventura.
- **Oggetti**: contro i mostri non se ne perdono mai. Battuti da un giocatore può cadere **un** oggetto della borsa (Daniele, 24/12/2026): circa l'1% per tutti, di più per chi ha la Fama negativa. Regole in docs/11.6.
- Debolezza da rientro: 20 secondi con danno -20%, per non trasformare i boss in una corsa dei morti.

## 2.6 Riposo e rientro dopo una pausa
- Quando esci in un villaggio accumuli **riposo**: +5% di livello ogni 8 ore, fino al 30%. Finché dura, i mostri danno +50%. Chi gioca poco non resta indietro.
- Chi torna dopo più di 30 giorni riceve per una settimana: +50% esperienza sui livelli già raggiunti dalla maggioranza, un riassunto di cosa è cambiato, un gruppo di accoglienza.

## 2.7 Cosa fare a ogni livello
| Livelli | Dove | Attività principali | Si sblocca |
|---|---|---|---|
| 1-15 | Valle di Lumeria (Radura di Selvargenta) | cacce, storia, prime pietre | 1 scambi, bancarella e mercato, 5 Via, 10 prova di equitazione, 15 duelli |
| 15-26 | Cedrombra, Tumuli, Gola delle Braci | Cripta, primi rari, Incisioni | 20 Comando e ricerche, 25 cavallo, Frammenti, grado B |
| 24-36 | Colline di Aurelia (Boschi di Nyxhal) | Miniere, Rocca, prime incursioni | 30 fondare una Compagnia, quarto colpo di combo |
| 32-46 | Terre di Confine | torri, PvP, Kharzul | 35 cavallo da viaggio, 45 grado A, famigli |
| 43-58 | Piane di Cenere | Nido, Fenditura, maschere | 50 cavallo da guerra e abilità in sella |
| 56-70 | Vette di Brina | Spira del Vespro | 60 Prova delle Compagnie |
| 66-79 | Terre di Brace | Vulkarn, forge | 70 Arte Suprema, 75 grado S |
| 75-93 | Bosco dei Sussurri, Selva Cremisi | Catacombe | 85 Forgia del Titano, 90 Risveglio |
| 92-99 | Cuore dell'Impero | Trono dell'Eclisse | 100 Livelli Leggenda |

Ogni livello ha almeno due specie di mostri adatte e una caccia dedicata (`dati/missioni-caccia.json`), controllato dallo strumento di bilanciamento.

## 2.8 Livelli Leggenda (dopo il livello massimo)
Il massimo è **100**, deciso da Daniele il 24/12/2026, in circa 1.180 ore da soli: 13 mesi con tre ore al giorno (scelto da lui il 25/12/2026).
- 30 livelli Leggenda. Ognuno richiede circa 20 ore e dà **1 punto Leggenda** da mettere in 5 rami: Lama, Bastione, Passo, Mente, Fortuna. Ogni punto vale poco (0,5-1%), il totale resta entro il 5% di forza.
- Ogni 10 livelli: un'aura, un titolo e una stella accanto al nome.
- Non diventa mai infinito: un tetto chiaro permette a tutti di raggiungere la parità. Le stagioni portano novità, non nuovi strati di forza.

## 2.9 Che cosa non facciamo
Niente livelli che richiedono settimane a testa, niente mostri che danno esperienza ridicola per costringere a comprare moltiplicatori, niente perdita di livello, niente "punti azione" giornalieri che impediscono di giocare.

## 2.10 Quando è fatto
- `node strumenti/bilanciamento.mjs` non segnala errori e il rapporto è allegato.
- Un giocatore simulato con comportamento medio arriva al 10 in 45-75 minuti e al 20 in 4-6 ore.
- Tre persone vere che non hanno mai visto il gioco finiscono la prima ora senza chiedere aiuto.
