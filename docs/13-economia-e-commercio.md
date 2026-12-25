# 13. Economia, commercio e ricavi

## 13.1 Gli Aurei
Una sola moneta di gioco. Numeri generati in `dati/economia.json`.

<!-- TABELLA:aurei -->
| Livello | Aurei all'ora (lordi) | Netti dopo le pozioni | Ore per un pezzo a +5 | a +7 | a +9 |
|---|---|---|---|---|---|
| 10 | 37.800 | 33.200 | 0,3 | 1,3 | 10,7 |
| 20 | 115.000 | 101.000 | 0,2 | 0,8 | 6,3 |
| 30 | 216.000 | 190.000 | 0,2 | 0,9 | 7,5 |
| 40 | 332.000 | 293.000 | 0,2 | 1,1 | 8,7 |
| 50 | 460.000 | 405.000 | 0,2 | 1,2 | 9,8 |
| 60 | 598.000 | 527.000 | 0,3 | 1,3 | 10,9 |
| 70 | 746.000 | 656.000 | 0,3 | 1,5 | 11,9 |
| 80 | 901.000 | 793.000 | 0,3 | 1,6 | 12,8 |
| 90 | 1.070.000 | 937.000 | 0,3 | 1,7 | 13,7 |
| 100 | 1.240.000 | 1.090.000 | 0,4 | 1,8 | 14,6 |
<!-- /TABELLA -->

**Da dove entrano**: mostri, oggetti venduti ai PNG (20% del prezzo), pietre, missioni, dungeon.
**Da dove escono**: Fabbro (circa il 45% di tutto), pergamene (12%), pozioni (12%), tassa del mercato, viaggi, cavalcatura, Compagnia, riparazioni, azzeramenti, tinture.

**Termometro**: ogni giorno il server scrive Aurei creati e distrutti, prezzo medio di 50 oggetti e quanto possiede il 10% più ricco. Se per 7 giorni ne nascono oltre il 15% in più di quanti ne spariscono, si alza un'uscita o si abbassa una fonte. Le regole si cambiano annunciandole.

## 13.2 Vendere e comprare
- **Scambio diretto**: finestra a due, 20 caselle più Aurei, doppia conferma, 3 secondi di blocco dopo ogni modifica (contro le truffe), oggetti rari evidenziati se vengono tolti all'ultimo.
- **Bancarella**: la magia del genere. **Dal livello 1, come lo scambio diretto** (Daniele, 25/12). Si apre a Porto Franco, nelle capitali e nel Borgo di Lumeria: qui solo in due spiazzi segnati sulla mappa, così strade, Fabbro e portale restano liberi. Scegli il banco, i colori, il cartello, fino a 40 oggetti (80 con un miglioramento in Aurei). **Resta aperta 24 ore anche se ti scolleghi.** Chi passeggia la guarda e compra; mille idee di arredamento.
- **Cerca al mercato**: da qualsiasi città cerchi un oggetto tra tutte le bancarelle con filtri veri (tipo, livello, grado, Incisioni con valore minimo, prezzo). Vedi il prezzo medio degli ultimi 7 giorni. Compri da lontano con +2% di commissione, o ci vai a piedi senza.
- **Ordini d'acquisto**: "compro 20 Zanne di Lupo a 400 l'una".
- **Casa delle Aste** a Porto Franco per i pezzi unici: 24 ore, rilancio minimo 5%, prolungamento di 5 minuti se si rilancia all'ultimo.
- **Tasse**: 5% sulle vendite (dimezzata nell'Ora del Mercante). È l'uscita che tiene sano il mercato.
- **Porto Franco** è l'unico posto dove i due regni commerciano.

## 13.3 Artigianato e materiali
Ogni zona ha il suo materiale per il Fabbro, così le mappe basse restano vive: un giocatore di livello 90 compra Zanne di Lupo da uno di livello 10. Trasformare materiali: 5 di una zona = 1 della successiva (mai il contrario).

## 13.4 Contro i venditori d'oro
Limiti di scambio nei primi 3 giorni di gioco effettivo, controllo dei passaggi di Aurei senza contropartita, prezzi fuori scala segnalati, registro completo e reversibile di ogni passaggio, blocco del compratore e del venditore. Il modo migliore però è togliere il motivo: niente forza comprabile e Aurei facili da guadagnare giocando.

## 13.5 Come guadagna il gioco [P]
**Regola: con soldi veri non si compra forza, mai.** La critica più ripetuta a Metin2 in ogni fonte letta è questa.

| Si può vendere | Non si vende mai |
|---|---|
| costumi, acconciature, aspetti di armi, mantelli, cavalcature e famigli (solo aspetto) | esperienza, oggetti, materiali, pergamene, Sigilli, chiavi |
| tinture speciali, pose, emote, cornici, effetti di arrivo | probabilità più alte dal Fabbro |
| posti personaggio oltre il quinto, pagine di preset in più | spazio che diventa indispensabile, pozioni |
| Passo di Stagione con soli aspetti (una parte gratis per tutti) | casse a sorpresa, ruote della fortuna |
| cambio nome, cambio volto | caccia automatica |

- **Prezzo sempre in euro** accanto a ogni cosa, nessuna moneta intermedia che confonde, nessun conto alla rovescia finto, limite di spesa mensile impostabile, blocco per i minori. Le autorità europee per i consumatori vanno in questa direzione (fonti in docs/28).
- **Aspetti anche giocando**: almeno metà di quelli nuovi di ogni stagione si ottiene senza pagare.
- Il negozio arriva **solo dopo** che il gioco è bello e con l'ok di Daniele. Nessuna riga di codice di pagamento prima.

## 13.6 Quando è fatto
- 1.000 personaggi simulati per 30 giorni di gioco: prezzi stabili entro il 20%, nessun oggetto duplicato, bilancio degli Aurei nel registro uguale al totale posseduto.
- Trovare e comprare un oggetto preciso richiede meno di 30 secondi da telefono.
