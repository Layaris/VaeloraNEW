# 1. Giocatori, gruppo ed esperienza condivisa

Questo è il primo sistema da progettare e il cuore del gioco: Vaelora si costruisce attorno a persone che giocano insieme. Numeri in `dati/gruppo.json`, formula di riferimento `espGruppo()` in `strumenti/formule.mjs`, prove in `strumenti/formule.test.mjs`.

## 1.1 Account e personaggi
- **Accesso**: e-mail con codice, passkey, oppure Google e Apple. Si può provare subito come ospite: il personaggio ospite resta valido 30 giorni e si collega a un account quando si vuole.
- **5 personaggi per account**, tutti dello stesso regno sullo stesso mondo (evita spie e furbizie). Il cambio di regno è possibile una volta ogni 60 giorni, si paga in Aurei e fa ripartire la fama da zero.
- **Creazione**: regno (per ora solo Solenne, quindi non si chiede: Daniele, 25/12/2026), classe (due corpi, maschile e femminile, per ogni classe), volto (8 per corpo), capelli (12), colore della pelle, dei capelli e degli occhi, una cicatrice o tatuaggio, nome. Anteprima 3D che si gira con il dito, luce del regno, arma in mano, animazione della classe. Pulsante "Sorprendimi".
- **Nome**: 2-16 lettere (come nel gioco, `docs/CONTRATTI.md`), controllo parole offensive e nomi riservati, un cambio gratis nei primi 7 giorni.
- **Schermata personaggi**: i tuoi eroi in piedi attorno a un fuoco, ognuno con l'equipaggiamento vero. Si entra nel mondo in meno di 5 secondi.
- **Cancellare un personaggio**: si chiede, si conferma con un codice e si può annullare per qualche giorno (quanti: `docs/35`). Il capo di una Compagnia deve prima passare il comando.
- **Magazzino di account** condiviso tra i personaggi, più la lettera interna per mandarsi oggetti.

## 1.2 Quanti giocatori
| Cosa | Numero |
|---|---|
| Giocatori per canale di ogni mappa | nessun limite fisso: l'obiettivo è reggerne **1.000** (Daniele, 24/12/2026). Misurato: docs/21.16 |
| Canali per mappa | si aprono e si chiudono da soli secondo l'affollamento, minimo 1 |
| Giocatori disegnati attorno a te | tutti quelli entro 60 m: i 20 più vicini in dettaglio pieno, gli altri con meno dettaglio e animazioni a ritmo ridotto |
| Assedio e boss mondiali | fino a 120 nello stesso punto, senza scendere sotto i 30 fotogrammi al secondo su telefono medio |
| Lista amici | 200 |
| Compagnia | fino a 80 |

Chi cambia canale riappare nello stesso punto dopo 3 secondi, non in combattimento. Entrando, il gioco sceglie il canale dove ci sono già amici, gruppo o Compagnia.

## 1.3 Il gruppo
- **Da 2 a 8 giocatori**, stesso regno (a Porto Franco e nei dungeon neutrali anche misti).
- **Invito**: tocca un giocatore, "Invita nel gruppo"; oppure dalla lista amici, dalla Compagnia, dalla chat, o con la Ricerca gruppo. L'invitato vede chi, livello, Via, dove siete e cosa state facendo. Si possono rifiutare tutti gli inviti dalle impostazioni.
- **Riquadri dei compagni** a sinistra: ritratto, livello, Via, vita, mana, potenziamenti, distanza, ruolo, icona se è lontano, morto o scollegato. Toccando il riquadro lo selezioni come bersaglio di cure e potenziamenti.
- **Sulla mappa** i compagni si vedono sempre, anche in altre mappe (nome della mappa).
- **Segnali**: tenendo premuto sul terreno o su un nemico si apre una rosa di 6 segnali (attacca questo, vieni qui, pericolo, aiuto, raccogli, aspettate). Si vedono in 3D e sulla minimappa. Servono a chi gioca senza scrivere, sul telefono.
- **Capogruppo**: assegna i ruoli, sceglie come dividere, marca i bersagli (6 simboli), invita e allontana. Se si scollega per più di 2 minuti il comando passa al membro con il Comando più alto.
- **Chi cade dalla linea** resta nel gruppo per 10 minuti e può rientrare anche nel dungeon.
- **Chi resta fermo** 2 minuti senza agire smette di ricevere esperienza finché non torna attivo. Lo vede scritto, non lo scopre dopo.
- **Allontanare**: lo decide il capogruppo; dentro un dungeon serve il voto della maggioranza.

## 1.4 L'esperienza condivisa
**Regola semplice da spiegare al giocatore:** *per ogni mostro prendi un po' meno, ma ne cadono molti di più: in gruppo si cresce sempre più in fretta che da soli.*

1. Conta chi è **entro 60 metri** dal mostro quando muore, vivo o morto da meno di 30 secondi, e attivo negli ultimi 2 minuti. Non importa chi dà l'ultimo colpo.
2. L'esperienza totale cresce con il numero di giocatori:

<!-- TABELLA:gruppo-esperienza -->
| Giocatori | Bonus totale | Quota a testa (divisione equa) | Velocità di crescita rispetto a chi gioca da solo |
|---|---|---|---|
| 1 | 0% | 100,0% | x1,00 |
| 2 | +20% | 60,0% | x1,18 |
| 3 | +40% | 46,7% | x1,32 |
| 4 | +55% | 38,8% | x1,42 |
| 5 | +70% | 34,0% | x1,50 |
| 6 | +85% | 30,8% | x1,57 |
| 7 | +100% | 28,6% | x1,64 |
| 8 | +115% | 26,9% | x1,69 |
<!-- /TABELLA -->

La velocità tiene conto del tempo perso a spostarsi e dei colpi sprecati. Anche i curatori contano come gli altri: nessuna esperienza "per danno fatto".

3. **Due modi di dividere**, scelti dal capogruppo e visibili a tutti:
   - **Equa**: parti uguali. Consigliata quando i livelli sono vicini.
   - **Per livello**: ognuno prende il suo livello diviso la somma dei livelli. Consigliata con livelli diversi.
4. **Differenza di livello**: tra il più alto e il più basso al massimo 20 livelli; oltre, il gruppo resta (chat, dungeon di aiuto) ma l'esperienza non si divide e compare un avviso.
5. **Affiatamento**: +5% dopo 15 minuti insieme, +10% dopo 45. Resta anche se cambi mappa, se qualcuno cade dalla linea per meno di 10 minuti o se entra un nuovo membro (il nuovo parte da zero, gli altri tengono il loro).
6. **Antitraino**: un mostro non vale mai per te più di un mostro del tuo livello +10, e una singola uccisione, Pietre e capi compresi, non riempie più di una parte della barra: 20% fino al livello 5, 10% fino al 10, 5% fino al 20, 3% fino al 30, 2% fino al 50, poi 1%. Aiutare un amico va benissimo, farsi portare a peso morto no: per quello c'è il Patto del Maestro.

**Formula** (server): `esperienza = min( base(min(livelloMostro, mioLivello + 10)) × tipo × (1 + bonusGruppo) × (1 + affiatamento) × quota × relativa(livelloMostro − mioLivello), tetto )`

Esempi calcolati con la formula vera:

<!-- TABELLA:esempi-esperienza -->
| Caso | Esperienza di ognuno | Quanto riempie la barra di ognuno |
|---|---|---|
| Da solo, livello 40, mostro 40 | 859 | 0,015% |
| In 4, tutti al 40, mostro 40, divisione equa | 333 a testa | 0,006% a testa |
| In 8, tutti al 40, mostro 40, divisione equa, Affiatamento +10% | 254 a testa | 0,004% a testa |
| 30, 35 e 42 insieme, mostro 36, divisione per livello | liv. 30: 291<br>liv. 35: 315<br>liv. 42: 289 | liv. 30: 0,017%<br>liv. 35: 0,010%<br>liv. 42: 0,004% |
| 30, 35 e 42 insieme, mostro 36, divisione equa | liv. 30: 346<br>liv. 35: 321<br>liv. 42: 246 | liv. 30: 0,020%<br>liv. 35: 0,010%<br>liv. 42: 0,003% |
| Un 50 traina un 32 contro un mostro 50 | liv. 50: 905<br>liv. 32: 695 | liv. 50: 0,005%<br>liv. 32: 0,032% |
| Un 50 traina un 32 contro un CAPO di livello 58 | liv. 50: 136.561<br>liv. 32: 44.000 | liv. 50: 0,780%<br>liv. 32: 2,0% |
<!-- /TABELLA -->

**Cosa vede il giocatore**: sopra la barra compare "+333 (gruppo +55%)"; toccando la barra si apre la spiegazione con quota, bonus e affiatamento. Niente numeri misteriosi.

## 1.5 I ruoli nel gruppo
Il capogruppo dà un ruolo a ogni compagno. Il ruolo si vede come un piccolo stemma accanto al nome e un filo di luce ai piedi.

<!-- TABELLA:ruoli -->
| Ruolo | Cosa migliora | Comando 5 | Comando 10 | Comando 15 | Comando 20 |
|---|---|---|---|---|---|
| **Lama** | attacco | +3% | +5% | +7% | +9% |
| **Roccia** | vita massima | +4% | +6% | +9% | +12% |
| **Scudo** | difesa | +4% | +6% | +9% | +12% |
| **Vento** | velocità d'attacco | - | +3% | +4% | +5% |
| **Fonte** | cure date e ricevute | - | +8% | +12% | +15% |
| **Eco** | durata dei potenziamenti lanciati | - | - | +20% | +30% |
| **Passo** | velocità di corsa | - | - | +5% | +6% |
<!-- /TABELLA -->

- Ruoli assegnabili: 2 con Comando 5, 3 con Comando 10, 4 con 13, 5 con 16, 7 con 20.
- Lo stesso ruolo si può dare al massimo a 2 compagni (3 con Comando 20).
- **Ritorno al capo**: il capogruppo prende il 10% (Comando 5), 20% (10) o 30% (16) del valore di ogni ruolo assegnato, ruoli doppi contati una volta. Chi si prende la responsabilità di guidare è premiato, ma non diventa più forte degli altri.
- I ruoli valgono entro 60 m dal capogruppo e si cambiano fuori dal combattimento.

**Comando** è un'abilità di personaggio (dal livello 20, da 1 a 20) che cresce leggendo il *Trattato di Comando*: riesce sempre, un libro ogni 8 ore, i libri cadono dalle Pietre Mistiche e dalla Rocca dei Disertori.

**Richiamo del Capitano** (Comando 10): ogni 30 minuti il capogruppo può chiamare a sé i membri che accettano. Cinque secondi di canto, mai in combattimento, nei dungeon o in guerra.

## 1.6 Il bottino del gruppo
| Cosa | Come si divide |
|---|---|
| Aurei | parti uguali tra i vicini, subito, con un bonus da +6% (in 2) a +33% (in 8) che copre il tempo perso a spostarsi: in gruppo ognuno guadagna quanto da solo |
| Oggetti comuni e materiali | a turno; per 15 secondi li raccoglie solo chi ha il turno, poi chiunque nel gruppo |
| Oggetti rari | dado per tutti: **Mi serve** (solo se la tua classe può usarlo), **Lo vorrei**, **Passo**; 20 secondi, chi non risponde passa |
| Boss e dungeon | **bottino personale**: ognuno vede e raccoglie solo il suo. Niente litigi |
| Oggetti di missione | una copia a testa |
| Pietre Mistiche | al gruppo che ha fatto più danno; chi ha fatto almeno il 15% prende esperienza e Aurei in proporzione |

Un oggetto raro vinto si può passare ai compagni presenti per 30 minuti, poi segue le regole normali di scambio.

## 1.7 Ricerca gruppo
Finestra unica con tre schede: **Annunci** (testo breve, attività, livelli, posti liberi, ruolo cercato), **Trovami un gruppo** (scegli attività e aspetti; il gioco mette insieme 3-8 persone con almeno chi resiste, chi cura e chi colpisce quando si può) e **Ci sono vicino a me** (gruppi aperti nella stessa zona, entri con un tocco). In attesa si continua a giocare. Se nella tua fascia ci sono pochi giocatori puoi portare fino a due **Mercenari** dal Capitano della Guardia: compagni guidati dal gioco, più deboli di un giocatore (70%), senza quota di bottino e con il bonus di gruppo dimezzato. Servono a non restare bloccati alle tre di pomeriggio, non a sostituire le persone.

## 1.8 Patto del Maestro
Un giocatore più alto di almeno 10 livelli firma un patto con un allievo: finché giocano vicini il maestro **scende di livello** (allievo +2, con le sue abilità e il suo aspetto), l'allievo prende +20% di esperienza, il maestro prende Punti Maestro per titoli, aspetti e materiali del proprio livello. Così due amici con 60 livelli di differenza possono giocare davvero insieme. Massimo 3 allievi, quando un allievo arriva al 50 si festeggia con fuochi e un premio per entrambi.

## 1.9 Casi limite da gestire (tutti con prova automatica)
- Mostro ucciso mentre un membro cambia mappa: conta se era entro 60 m meno di 3 secondi prima.
- Due gruppi sullo stesso mostro: esperienza al gruppo che ha fatto più danno; per i boss mondiali premi per contributo a tutti.
- Un membro al livello 100: la sua quota va ai Livelli Leggenda, non agli altri.
- Un compagno muore durante il combattimento: resta nella divisione per 30 secondi.
- Gruppo pieno e invito accettato nello stesso istante: vale chi arriva primo al server, l'altro riceve un messaggio chiaro.
- Capogruppo che esce: passaggio automatico, ruoli mantenuti se il nuovo Comando li permette.
- Gruppo che si scioglie in dungeon: i membri hanno 3 minuti per riformarlo prima di uscire.

## 1.10 Quando è fatto
- Otto personaggi (anche guidati da programmi di prova) nello stesso gruppo vedono riquadri, ruoli, esperienza e bottino giusti, con 150 ms di ritardo di rete.
- Le prove automatiche della formula passano e il giocatore può leggere da dove viene ogni punto di esperienza.
- Un gruppo di 4 cresce almeno il 35% più in fretta di chi gioca da solo in una prova simulata di un'ora.
- Creare un gruppo con la Ricerca richiede al massimo 3 tocchi.
