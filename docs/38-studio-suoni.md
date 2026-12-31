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

## 38.5 Il colpo si compone nel gioco (29/12/2026)
Daniele: i colpi di spada "non sembrano un impatto vero". Misurati uno per uno (`node tools/suoni/misura.mjs`), i vecchi file avevano quattro difetti: il contatto saliva in 15-54 millesimi (un colpo vero in meno di 12), il critico era più **piano** del colpo normale, i fendenti non avevano niente sopra i 2.000 Hz (aria cupa), e il suono aspettava la risposta del server mentre il corpo del nemico reagiva subito: arrivava tardi.

**Strati.** Non esiste più "il file del colpo". Il gioco impasta al volo pochi pezzi corti (`s_*`, in `tools/suoni/ricette.mjs`), ognuno con più versioni; le dosi stanno in `apps/client/src/audio/colpi.ts`:

| Strato | Che cos'è | Quando |
|---|---|---|
| fendente `s_aria`, `s_filo`, `s_vento` | l'aria vera di una lama; la cima passa 35 millesimi **prima** del contatto e poi si spegne | dal gesto |
| contatto `s_netto` (freccia: `s_dardo`) | la lama che entra | 0 |
| corpo `s_corpo` | petto e pancia che ricevono, con una copia a 300-600 Hz per il telefono | 0 |
| materia `s_polpa`, `s_schiocco`, `s_ferro`, `s_scheggia`, `s_legno` | carne, osso e guscio, metallo, pietra, legno | 0-15 millesimi |
| critico `s_schianto` | più grave, più lungo, più eco | 4 millesimi |
| chi colpisce `s_stoffa`, `s_maglia` | tessuto o piastre che si muovono; anche a ogni passo | intorno al gesto |

**Insieme all'immagine.** Il mio fendente parte con il mio gesto (`Audio3D.mia`), il contatto quando il corpo reagisce davanti a me (`Audio3D.tocca`): nessuno dei due aspetta la rete. Se poi la simulazione dice "critico", si aggiunge solo lo schianto.

**In mezzo a dieci nemici.** I miei colpi hanno la precedenza; se ne prendo tanti insieme il primo è pieno e gli altri arrivano sfalsati di una ventina di millesimi e più piani, al massimo quattro. Quando colpisco si abbassano per un decimo di secondo musica, ambiente e colpi degli altri. Mai più di tre versi di bestia ogni mezzo secondo. Il compressore finale lascia passare i primi 14 millesimi: è lì che un colpo fa male.

**Il vuoto prima del colpo.** In una lotta registrata il mio colpo staccava solo 5 dB da quello che lo precedeva; ora 9 in media (due rese della stessa lotta: 9,1 e 9,2), con lo stesso volume massimo di prima (0,92, è il tetto). Non si è alzato il colpo: si è tolto il resto. (1) Quando parte il mio gesto si sa già quando arriva la lama: il fondo comincia a scendere 130 millesimi prima (`largo`, terzo numero). (2) Finché si combatte, musica, luogo e suoni degli altri hanno un cavo intorno ai 900 Hz (`mischia`), dove si riconosce un colpo: scendono una volta e restano giù, così la musica non va su e giù a ogni fendente. (3) La mia voce finisce prima del contatto. (4) Più piano le bestie che ce l'hanno con un altro e i colpi leggeri che ricevo.

**Premi e annunci.** Esperienza, oggetto raro e leggendario, stordimento, veleno, annuncio, invito e abilità imparata erano ancora note calcolate. Ora sono composti al volo (`DAI_BRANI` in `colpi.ts`) con l'arpa, la campana e il gong veri dei nostri brani, nella stessa tonalità: sembrano parte della musica e non pesano niente. Di nuovo si scaricano solo una punta di cristallo e due lanci di dadi veri. Lo stordimento sono due campane quasi uguali che battono fra loro; il veleno la materia bagnata dei colpi, più grave e a bolle.

**Dove si cammina.** Il passo lo decide il terreno vero (`apps/client/src/audio/passi.ts`), con le stesse quote che disegnano l'acqua: assi sul ponte, acqua dove il ruscello o il lago coprono il piede, sabbia sulla riva del lago fino a mezzo metro sopra il pelo, poi pietra, erba o terra secondo i pesi del suolo. Vale per me e per chi mi cammina vicino. Neve nelle mappe non ce n'è: niente passo sulla neve finché non arriva.

**Una volta sola, anche con la rete lenta.** Il mio colpo suona quando lo vedo e il server lo conferma dopo. `apps/client/src/audio/unavolta.ts` tiene il conto di gesti e contatti già suonati: ogni conferma toglie il suo, e solo un critico aggiunge lo schianto. Prima si ricordava solo l'ultimo gesto: bastava schivare a metà fendente, con la rete in mezzo, e il fendente si sentiva due volte. Misurato su lotte vere con la rete simulata (`tools/b/fluidita-lotta.mjs`): con 300 millesimi di ritardo 11 gesti su 58 suonavano doppi, ora nessuno; con 120 millesimi due contatti su 91, ora nessuno. `tocca` ha un dato in più, `vero`: dice se il colpo arriva dal server o l'ho visto io.

**Quote da rispettare** (`node tools/suoni/prova.mjs` compone e misura): salita sotto i 15 millesimi; colpo almeno 8 dB sopra quello che lo precede; critico almeno 3 dB sopra il normale; sotto i 200 Hz fra il 15 e il 45 per cento (spadone fino al 60). Le abilità erano per l'80-100 per cento sotto i 200 Hz, cioè mute sul telefono: ora il montaggio le schiarisce (`VIVO` in `ricette.mjs`).

**Volumi uguali fra le bestie.** Un cinghiale colpito urlava dieci decibel più di un orso e copriva la spada: ora ogni famiglia ha lo stesso livello percepito (`LIVELLO`), l'orso un filo di più. Volpi, rapaci, insetti, fantasmi e cervi hanno voci registrate loro. Gli altri camminano: passi piano, solo entro 13 metri, più gravi se sono grossi.

**Magie.** Quelle della Sciamana e dell'Eclissario erano calcolate e sembravano elettroniche: ora vetro, accordi, sussurri e lamenti registrati, con lo stesso contatto dei colpi di spada a 0,14 secondi.

**Interfaccia.** I pulsanti danno un tocco di legno, le finestre un fruscio di cuoio quando si aprono e si chiudono: lo fa da solo `ascoltaPagina` in `audio/index.ts`, l'interfaccia non deve chiamare niente. La cima arriva entro 50 millesimi dal dito.

**Borgo e campagna.** Il fondo del borgo era vento con lo stesso gallo ogni undici secondi: ora è un brusio di voci lontane, e il gallo canta di rado. In campagna meno vento e più uccelli, che si rispondono da due parti.

**Per provare senza orecchie**: `node tools/suoni/scena.mjs note.json uscita.wav 6` suona una scena con il motore vero del gioco. Il giudizio finale resta all'orecchio di Daniele.
