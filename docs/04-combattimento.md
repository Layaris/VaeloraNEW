# 4. Combattimento

Il combattimento è la cosa che si fa di più: deve essere bello anche con un solo pulsante. Obiettivo deciso da Daniele: **morbido, fluido, pensato per il PvP, con effetti stupendi.** Valori in `dati/regole.json`.

## 4.1 Movimento
- Corsa 6,2 m/s, camminata 2,4, nuoto 3, in sella 9,5-11,5. Accelerazione in 0,12 s, arresto in 0,10 s, giro su sé stessi 720 gradi al secondo: scatta ma pesa.
- Salto breve (serve per i dislivelli e per alcune meccaniche), scivolata sui pendii oltre 50 gradi, arrampicata automatica di gradini fino a 0,45 m.
- I piedi stanno a terra: correzione inversa delle gambe sui pendii, passo legato alla velocità vera, inclinazione del busto in curva.
- **Camera** da dietro, distanza 4-14 m, morbida (niente scatti), che non entra mai nei muri né nella vegetazione, si alza in combattimento contro nemici grandi. Campo visivo 50-60 gradi, +4 in corsa.

- **Dentro e fuori dal combattimento**: sei in combattimento da quando dai o ricevi un danno fino a 6 secondi dopo l'ultimo (10 se contro un giocatore). Tutte le regole che dicono "fuori dal combattimento" usano questa definizione, decisa dal server.

## 4.2 Attacco base
- Tenendo premuto parte la sequenza: due colpi veloci e uno più forte (x1,0 x1,0 x1,35). Dal livello 30 un quarto colpo (x1,10), dal 50 un quinto (x1,60) che fa cadere i mostri normali.
- Colpisce tutti i nemici nel cono dell'arma. Fino a 5 bersagli a danno pieno, oltre metà.
- **Piccolo aiuto alla mira**: il personaggio si gira verso il nemico più vicino a dove guardi, entro 60 gradi, e fa un passo in avanti se manca poco. Si regola o si spegne.
- Ogni classe ha il suo peso: 1,6-2,35 colpi al secondo secondo l'arma.

## 4.3 Fluidità: le regole che fanno la differenza
1. **Memoria dei tasti**: un comando premuto fino a 0,45 s prima si esegue appena possibile.
2. **Tutto si può interrompere** dopo che il colpo è partito: con schivata, abilità o movimento.
3. **Durante le abilità ci si muove** al 35% della velocità, tranne quelle che spostano il personaggio.
4. **Schivata**: 0,34 s a 14 m/s, 0,28 s senza subire danni, 2 cariche che tornano ogni 1,1 s. Schivare al momento giusto un colpo segnalato rallenta l'attaccante per 0,3 s e dà +10% critico per 3 s.
5. **Fermo immagine**: 30 ms per i colpi normali, 60 per i forti, solo sul personaggio e sul bersaglio, mai sulla camera né sugli altri giocatori.
6. **Reazioni**: chi è colpito si piega nella direzione giusta. I mostri normali barcollano al terzo colpo.
7. **Risposta immediata**: animazione e suono partono sul dispositivo entro un fotogramma; il danno arriva dal server e si aggancia al colpo.
8. **Ammorbidimento di rete**: gli altri giocatori si vedono 100 ms nel passato, senza saltelli (docs/21).

## 4.4 Danno
`danno = attacco × coefficiente × attacco / (attacco + difesa)`, poi critico x1,8, bonus contro la famiglia, elementi, riduzioni. Conseguenze: la difesa non annulla mai il danno, nessun "muro" invincibile, un oggetto migliore si sente sempre. I numeri a schermo: bianchi quelli normali, oro i critici, viola quelli da veleno e fuoco, verdi le cure. Nascono sopra il nome, sfalsati, salgono 0,7 s; oltre 5 al secondo si sommano.

**Elementi**: fuoco, gelo, fulmine, veleno, vuoto, luce. Ogni famiglia di mostri è debole a uno (+15%) e resistente a un altro (-15%). Gli elementi arrivano da abilità e Incisioni, mai da uno strato di oggetti in più.

## 4.5 Effetti di controllo
| Effetto | Contro i mostri | In PvP |
|---|---|---|
| Rallentamento | 25-40% per 3 s | uguale, non si somma |
| Stordimento | fino a 1,5 s | massimo 0,8 s |
| Caduta | 0,8 s | diventa barcollamento 0,5 s |
| Blocco sul posto | fino a 1,5 s | massimo 1 s, si può schivare per uscirne |
| Silenzio | 1-1,5 s | massimo 0,6 s |
| Bruciatura, veleno | danno nel tempo | uguale, non uccide sotto l'1% di vita |

**Resistenza che cresce**: nello stesso scontro il secondo controllo dello stesso tipo dura metà, il terzo un quarto, il quarto niente; si azzera dopo 12 secondi. Un giocatore non può restare fermo più di 1,2 s di fila. Boss e capi sono immuni ai controlli ma hanno una **barra di equilibrio**: i controlli la consumano, quando finisce il boss resta scoperto 6 secondi (+25% danno).

## 4.6 Segnali di pericolo
- Ogni attacco forte si annuncia: forma a terra (cerchio, cono, linea, anello) che **si riempie** in 0,8-1,5 s. Colore rosso-arancio unico, mai usato per decorare il terreno. Con le opzioni per daltonici diventa azzurro o giallo e si aggiunge una trama.
- Le abilità alleate a terra hanno un filo sottile nel colore del regno.
- I colpi che non si possono schivare hanno un lampo viola sul nemico e un suono proprio.

## 4.7 Bersaglio e guarigione
- Selezione con tocco, tasto TAB o levetta; il bersaglio selezionato ha un anello ai piedi e un riquadro in alto (nome, livello, vita, potenziamenti, distanza).
- Le cure vanno sul compagno selezionato, altrimenti su chi ha meno vita entro la portata, altrimenti su di te. Così la Sciamana si gioca bene anche con due pollici.

## 4.8 Attacco continuo e "caccia automatica"
- **Attacco continuo**: tenendo il bersaglio, il personaggio lo segue entro 8 m e ripete l'attacco base. Niente abilità, niente pozioni, niente nuovi bersagli da solo. È comodità per il telefono, non un pilota.
- **Cammino automatico**: tocco sulla mappa o su una missione e il personaggio ci va, evitando gli ostacoli. Si ferma se viene attaccato.
- **Il gioco non gioca al posto tuo.** Nessuna caccia automatica che sceglie bersagli, usa abilità e raccoglie. Nel genere è diventata un prodotto a pagamento e un regalo ai bot.
- Le pozioni si possono impostare a uso automatico sotto una soglia (uguale per tutti, gratis).

## 4.9 Intelligenza dei mostri
Stati: riposo, giro, sospetto, inseguimento, attacco, abilità, stordito, ritorno, morte. Regole comuni:
- vedono fino a 8-12 m davanti, sentono chi combatte entro 15 m; i gruppi si aiutano;
- attaccano a turni: massimo 3 alla volta sullo stesso giocatore, gli altri girano attorno. Si legge meglio e sembra più vero;
- si tengono a distanza tra loro (nessun modello dentro un altro);
- tornano a casa oltre 40 m, recuperando la vita;
- **minaccia**: danno 1, cure 0,5, provocazione del Guerriero 4 secondi garantiti;
- dormono se non c'è nessuno entro 75 m (risparmio per il server) e non mostrano nomi né barre.

## 4.10 Combattere in gruppo
- Bersaglio del gruppo marcato con simbolo, visibile a tutti.
- **Reazioni tra classi** (6 in tutto, facili da scoprire): Pestone Sismico + Tempesta = fulmini che saltano su tutti i rallentati; Fuoco del Vuoto + Fenice Nascente = scoppio; Fendente del Sole su un nemico gelato = schegge; Passo d'Ombra su un nemico provocato = critico sicuro; Cielo di Frecce + Alito di Fuoco = frecce di fuoco; Lancia che Segna + Freccia Perforante = +15%. Il gruppo che gioca insieme si vede e si sente.

## 4.11 Accessibilità
Durata dei segnali +30% (solo contro i mostri), colori alternativi, scossa della camera 0-100%, lampi ridotti, sequenza automatica tenendo premuto, scritte più grandi, comandi per una mano sola sul telefono, sottotitoli dei suoni importanti.

## 4.12 Quando è fatto
- Dal tocco al primo fotogramma di animazione: massimo 50 ms su telefono medio.
- In un video rallentato i piedi non scivolano (scarto massimo 3 cm per passo) e la velocità della camera varia meno del 2% tra fotogrammi.
- Tre persone che giocano 10 minuti contro i lupi vogliono continuare. È la prova più importante del progetto.
