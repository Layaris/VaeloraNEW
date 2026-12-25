# 8. Mostri, élite, capi e boss

Dati in `dati/mostri.json`. Le statistiche si calcolano dal livello (`dati/curva-livelli.json`) moltiplicate per il tipo.

## 8.1 Tipi
<!-- TABELLA:tipi-mostro -->
| Tipo | Vita | Attacco | Esperienza | Aurei | Ricompare dopo |
|---|---|---|---|---|---|
| normale | x1 | x1,00 | x1 | x1 | 14 s |
| veloce | x0,8 | x0,85 | x0,90 | x0,9 | 14 s |
| robusto | x1,7 | x1,15 | x1,60 | x1,5 | 18 s |
| tiratore | x0,8 | x1,00 | x1 | x1 | 16 s |
| incantatore | x0,8 | x1,15 | x1,15 | x1,1 | 18 s |
| elite | x8 | x1,70 | x8 | x9 | 10 min |
| capo | x140 | x2,20 | x90 | x120 | 3 ore |
| boss di dungeon | per giocatori | x2,40 | x120 | x150 | - |
<!-- /TABELLA -->

Un mostro normale del tuo livello cade in 3-6 colpi e toglie tra l'1,4% e il 2,2% della tua vita a colpo: uno è facile, cinque insieme fanno paura, dieci si fanno solo se sai muoverti.

## 8.2 Le famiglie di modelli
I 107 mostri nascono da circa 40 modelli base. Una variante **non è mai solo un cambio di colore**: cambia almeno due cose tra silhouette (corna, criniera, armatura), dimensioni, materiale, effetto e comportamento. Il "colore cambiato e via" è uno dei difetti più presi in giro del genere.

| Famiglia | Scheletro | Animazioni minime |
|---|---|---|
| quadrupedi (volpe, lupo, cinghiale, orso, iena, tigre, segugio, cervo, toro) | comune, proporzioni diverse | fermo x2, passo, corsa, attacco x2, abilità, colpito, caduto, morte, ululato o verso |
| umani e scheletri | lo stesso dei giocatori | come sopra più parata e festeggiamento |
| giganti, golem, automi, alberi | umano allargato | passi che fanno tremare, colpo a terra |
| ragni, scorpioni, scarabei, mantidi | a 6-8 zampe con passo calcolato | salto, scavo |
| volanti (arpia, rapace, corvo, fenice, serpe) | con ali | planata, picchiata |
| spettri, fiamme | senza gambe, materiale animato | apparizione, dissolvenza |
| boss unici | proprio | 8-14 animazioni a testa |

## 8.3 L'elenco
<!-- TABELLA:mostri -->
### Valle di Lumeria: Prati e boschi di Lumeria (1-15)

| Liv. | Mostro | Tipo | Comportamento | Gemello nella mappa di Umbrar |
|---|---|---|---|---|
| 1 | **Volpe Rossa** | normale | gira in coppia, scappa per 2 s al primo colpo e poi torna | Volpe d'Argento |
| 2 | **Volpe Famelica** | veloce | gruppi di 3, aggressiva se ti avvicini a 6 m | Volpe Cinerea |
| 3 | **Cinghiale** | robusto | carica in linea retta dopo 0,8 s di preavviso | Cinghiale Cinereo |
| 5 | **Lupo Grigio** | normale | branco di 4, ti gira attorno e attacca a turno | Lupo delle Brume |
| 6 | **Cinghiale Zannuto** | robusto | carica due volte di fila | Cinghiale Lunare |
| 7 | **Lupo Famelico** | veloce | branco di 5, ulula e chiama il branco vicino | Lupo Smunto |
| 8 | **Orso Bruno** | robusto | si alza e abbatte le zampe: cerchio rosso di 2 m | Orso d'Ardesia |
| 9 | **Lupo Nero** | normale | branco di 4, più attivo di notte (+20% corsa) | Lupo Notturno |
| 10 | **Vecchio Squarcio** | **élite** | orso con cicatrici, a metà vita ruggisce e spaventa | Vecchia Lama |
| 10 | **Orso Famelico** | robusto | insegue a lungo, 40 m | Orso Lunare |
| 11 | **Lupo Maledetto** | normale | morso che avvelena per 4 s | Lupo Maledetto |
| 12 | **Ossuto Errante** | normale | se cade può rialzarsi una volta con il 25% di vita | Ossuto Errante |
| 13 | **Arciere d'Osso** | tiratore | tiene la distanza, 12 m | Arciere d'Osso |
| 14 | **Guardiano d'Osso** | robusto | alza lo scudo: davanti subisce metà danno | Guardiano d'Osso |
| 15 | **Lupo Alfa** | **CAPO** | capo della valle: balzo, ululato che chiama 4 lupi al 60% e al 30% | Regina delle Linci |

### Valle di Lumeria: Bosco di Cedrombra (15-19)

| Liv. | Mostro | Tipo | Comportamento | Gemello nella mappa di Umbrar |
|---|---|---|---|---|
| 15 | **Predone del Bosco** | normale | gruppi di 3 con un arciere | Bracconiere |
| 16 | **Predone Arciere** | tiratore | frecce che rallentano | Bracconiere Arciere |
| 16 | **Lupo d'Ombra** | veloce | diventa quasi invisibile finché non attacca | Lince d'Ombra |
| 18 | **Bruto dei Predoni** | robusto | mazza a terra: stordisce 0,8 s | Bruto dei Bracconieri |
| 19 | **Varro il Brigante** | **élite** | para i colpi frontali, lancia fumo e cambia posto | Ilda la Tagliagole |

### Valle di Lumeria: Piana dei Tumuli (18-22)

| Liv. | Mostro | Tipo | Comportamento | Gemello nella mappa di Umbrar |
|---|---|---|---|---|
| 18 | **Ossuto dei Tumuli** | normale | escono dalla terra quando passi | Ossuto del Lago |
| 20 | **Lupo Spettrale** | veloce | attraversa gli altri mostri, morso che brucia mana | Cervo Spettrale |
| 22 | **Sentinella dei Tumuli** | robusto | fendente a cerchio 3 m | Sentinella del Lago |

### Valle di Lumeria: Gola delle Braci (22-26)

| Liv. | Mostro | Tipo | Comportamento | Gemello nella mappa di Umbrar |
|---|---|---|---|---|
| 22 | **Predone Cremisi** | normale | lancia bottiglie di fuoco | Eretico della Luna |
| 24 | **Iena delle Braci** | veloce | branco di 6, attacca chi ha meno vita | Iena delle Nebbie |
| 26 | **Spaccaossa delle Braci** | robusto | tre martellate di seguito, poi resta scoperto 2 s | Spaccaossa Eretico |

### Valle di Lumeria: Cripta di Lumeria (dungeon) (20-25)

| Liv. | Mostro | Tipo | Comportamento |
|---|---|---|---|
| 20 | **Ossuto della Cripta** | normale | gruppi da 5 |
| 21 | **Arciere della Cripta** | tiratore | tiro a tre frecce |
| 23 | **Custode della Cripta** | **élite** | scudo runico: si rompe con 10 colpi |
| 25 | **Re Sepolto** | **BOSS** | colpo a terra con cerchio 5 m, servi al 66% e 33%, furia sotto il 25% |

### Colline di Aurelia: Campi, Acquedotto e Rocca (24-36)

| Liv. | Mostro | Tipo | Comportamento | Gemello nella mappa di Umbrar |
|---|---|---|---|---|
| 24 | **Soldato Disertore** | normale | formazione di 4, si coprono a vicenda | Soldato Rinnegato |
| 26 | **Arciere Disertore** | tiratore | freccia caricata annunciata da una linea | Arciere Rinnegato |
| 27 | **Cinghiale Corazzato** | robusto | piastre: subisce -30% finché non lo getti a terra | Alce Corazzata |
| 28 | **Mantide delle Messi** | veloce | nascosta nel grano, balzo di 6 m | Mantide d'Argento |
| 29 | **Ladra di Reliquie** | veloce | ti ruba una pozione e scappa: se la prendi ne lascia tre | Ladra di Lanterne |
| 30 | **Spaventapasseri Vivo** | incantatore | fa paura per 1 s, evoca corvi | Fantoccio di Rami |
| 32 | **Grifone Giovane** | robusto | picchiata dall'alto con ombra a terra | Gufo Gigante |
| 33 | **Lanciafiamme Disertore** | incantatore | cono di fuoco a tratti | Lanciagelo Rinnegato |
| 34 | **Orsola la Rossa** | **élite** | capitana dei disertori, stendardo che cura le truppe | Corvino il Muto |
| 35 | **Toro di Bronzo** | **CAPO** | statua che si è svegliata: carica che rompe le colonne, vapore che acceca | Cervo di Ferro |

### Terre di Confine: Guadi, Brughiera, Campi dei Cornuti (32-46)

| Liv. | Mostro | Tipo | Comportamento |
|---|---|---|---|
| 33 | **Razziatore del Confine** | normale | combatte anche contro gli altri mostri |
| 34 | **Segugio di Guerra** | veloce | segue le tracce di chi ha ucciso da poco un giocatore |
| 36 | **Arpia dei Guadi** | tiratore | vola, scende a colpire ogni 8 s |
| 37 | **Cornuto Guerriero** | normale | testata che spinge di 3 m |
| 39 | **Cornuto Sciamano** | incantatore | cura i compagni: va fermato per primo |
| 41 | **Cornuto Furioso** | robusto | più perde vita più corre |
| 42 | **Ogre dei Guadi** | robusto | solleva e lancia sassi, 14 m |
| 43 | **Rapace di Ferro** | veloce | afferra e sposta di 5 m |
| 44 | **Signore dei Cornuti** | **élite** | chiama la tribù con il corno |
| 45 | **Kharzul, il Muro che Cammina** | **CAPO** | boss mondiale del confine: ogni gamba ha la sua vita, i due regni se lo contendono |

### Piane di Cenere: Dune, Saline, Città Sepolta (43-58)

| Liv. | Mostro | Tipo | Comportamento |
|---|---|---|---|
| 43 | **Scorpione Vetroso** | normale | sotto la sabbia finché non sei a 4 m, coda che avvelena |
| 45 | **Vipera delle Sabbie** | veloce | sputa veleno a terra |
| 46 | **Sciacallo d'Ossidiana** | veloce | in branco di 6, schegge quando muore |
| 48 | **Nomade Velato** | normale | due lame, schiva una volta |
| 50 | **Tessitrice di Sabbia** | incantatore | tela che blocca 1 s |
| 52 | **Guardiano di Sale** | robusto | quando muore lascia una statua che rallenta |
| 54 | **Imbalsamato di Sale** | robusto | maledizione: -10% cure per 10 s |
| 55 | **Falco di Cenere** | tiratore | piume come lame a ventaglio |
| 57 | **Golem di Vetro** | robusto | riflette le magie quando brilla |
| 56 | **Predatrice delle Dune** | **élite** | scava e riappare sotto di te |
| 58 | **Azhur, Sovrano di Sale** | **CAPO** | tempesta di sabbia: si resta dietro le colonne |

### Vette di Brina: Passo, Lago di Vetro, Monastero (56-70)

| Liv. | Mostro | Tipo | Comportamento |
|---|---|---|---|
| 56 | **Lupo di Brina** | veloce | morso che rallenta |
| 58 | **Bestione di Brina** | robusto | lancia neve compatta, stordisce |
| 60 | **Spettro Gelido** | incantatore | attraversa i muri di ghiaccio |
| 62 | **Arciere del Gelo** | tiratore | freccia che lascia una lastra scivolosa |
| 63 | **Orso Glaciale** | robusto | soffio gelido a cono |
| 65 | **Cavaliere Assiderato** | robusto | scudo di ghiaccio da rompere col fuoco |
| 66 | **Figlia della Tormenta** | incantatore | tormenta che nasconde la minimappa |
| 68 | **Golem di Ghiaccio** | robusto | si divide in due al 50% |
| 69 | **Madre delle Valanghe** | **élite** | provoca una valanga in una corsia |
| 70 | **Cervo Bianco dell'Inverno** | **CAPO** | il terreno gela a spicchi: ci si sposta seguendo la luce |

### Terre di Brace: Colate, Ponti di Basalto, Grande Forgia (66-79)

| Liv. | Mostro | Tipo | Comportamento |
|---|---|---|---|
| 66 | **Salamandra** | normale | lascia una scia di fuoco |
| 68 | **Scarabeo di Magma** | robusto | esplode se muore vicino a te |
| 70 | **Fante di Cenere** | normale | si rialza se il suo ufficiale è vivo |
| 72 | **Fonditore** | incantatore | versa metallo fuso in cerchi |
| 74 | **Fenice Caduta** | tiratore | rinasce una volta da un uovo: va rotto entro 5 s |
| 76 | **Titano di Scorie** | robusto | ogni passo fa tremare |
| 77 | **Fiamma Errante** | veloce | insegue chi ha più mana |
| 78 | **Forgiatore Folle** | **élite** | ruba il bagliore delle armi +7: per 5 s colpisce con quello |
| 79 | **Vulkarn, Cuore di Magma** | **CAPO** | la lava sale a ondate, ci si salva sulle rocce |

### Bosco dei Sussurri: Radure, Palude, Albero Cavo (75-86)

| Liv. | Mostro | Tipo | Comportamento |
|---|---|---|---|
| 75 | **Driade Spenta** | normale | ruba mana a ogni colpo |
| 77 | **Quercia Vagante** | robusto | radici che bloccano 1 s |
| 78 | **Corvo dei Sussurri** | veloce | stormi di 8 |
| 80 | **Strega del Muschio** | incantatore | trasforma in rana per 3 s (mai in PvP) |
| 81 | **Cervo Spettrale** | veloce | carica attraverso gli alberi |
| 82 | **Fungo Urlante** | incantatore | spore: colpire da lontano |
| 84 | **Cacciatore Senza Volto** | tiratore | segna un bersaglio e lo segue |
| 85 | **La Vedova dei Rami** | **élite** | piange: chi la ascolta fermo si addormenta |
| 86 | **Il Grande Cavo** | **CAPO** | si entra nel suo tronco a turni per colpire il cuore |

### Selva Cremisi: Aceri, Templi, Radura della Luna (84-93)

| Liv. | Mostro | Tipo | Comportamento |
|---|---|---|---|
| 84 | **Tigre Cremisi** | veloce | due balzi di fila |
| 86 | **Ronin Sanguigno** | normale | para e contrattacca se colpisci quando alza la lama |
| 87 | **Ninfa Cremisi** | incantatore | petali taglienti in cerchio |
| 88 | **Scimmia di Corteccia** | veloce | lancia i tuoi stessi effetti a terra |
| 90 | **Serpe del Cielo** | tiratore | vola in tondo, fulmini sottili |
| 91 | **Monaco Corrotto** | robusto | immune ai controlli finché medita |
| 92 | **Colosso di Radici** | robusto | strappa il terreno e lo lancia |
| 92 | **Maestro della Luna Rossa** | **élite** | copia l'ultima abilità che hai usato |
| 93 | **Akane, la Madre Cremisi** | **CAPO** | tre fasi: fiore, bosco, incendio |

### Cuore dell'Impero Antico: Quartiere del Sole, Quartiere della Luna, Cittadella (92-100)

| Liv. | Mostro | Tipo | Comportamento |
|---|---|---|---|
| 92 | **Legionario Antico** | normale | testuggine: va aperta dai lati |
| 94 | **Automa Solare** | robusto | raggio che gira: ci si ripara dietro i pilastri |
| 94 | **Automa Lunare** | robusto | inverte la gravità in un cerchio |
| 96 | **Inquisitore dell'Eclisse** | incantatore | mette il silenzio per 1,5 s |
| 97 | **Cavaliere dell'Alba Spenta** | robusto | carica in coppia |
| 98 | **Custode Alato** | tiratore | lance di luce dall'alto |
| 99 | **Colosso Imperiale** | robusto | si arrampica chi vuole colpire la testa: danno x3 |
| 99 | **Comandante dell'Eclisse** | **élite** | alterna forma solare e lunare |
| 99 | **Drago dell'Eclisse** | **BOSS** | raid: vedi dungeon.json |
<!-- /TABELLA -->

## 8.4 Élite e capi
- **Élite**: 8 volte la vita, 3 mosse, compare ogni 10 minuti in un posto fra tre. Si batte in due o da soli giocando bene.
- **Capi** di mappa: ogni 3 ore, annunciati alla mappa 5 minuti prima. In 4-8 giocatori, 3-5 minuti. Premio personale a chi ha contribuito almeno il 3%.
- **Boss mondiali** (Kharzul, Azhur, Vulkarn): ogni 4-6 ore, 20-120 giocatori, parti del corpo con vita propria, premi per contributo e a sorte tra i presenti. Nel confine i due regni si contendono il luogo: il regno che ha fatto più danno riceve un premio in più.
- **Protezione dalla sfortuna**: dopo 10 uccisioni senza raro la probabilità sale del 10% a volta.

## 8.5 Come si progetta un boss
1. **Una frase**: "un re morto che non ha capito di essere morto".
2. **Tre mosse** che si riconoscono dalla posa, più una mossa finale.
3. **Fasi** a 66% e 33%: cambia il luogo o la regola, non solo i numeri.
4. **Una cosa da fare insieme** (rompere, portare, dividersi).
5. **Una finestra di respiro** ogni 20-25 secondi.
6. **Barra larga in alto** con nome, titolo, tacche delle fasi e barra di equilibrio.
7. Durata 150-240 secondi con il numero di giocatori previsto.
8. Morte memorabile: 4-6 secondi, poi bottino personale.
9. La versione **Eroica** ha una meccanica in più, non solo più vita.

**Difficoltà misurata**: alla prima visita un gruppo del livello giusto deve fallire 2-4 volte e capire perché.

## 8.6 Il Bestiario
Ogni mostro ha una pagina: modello 3D da girare, animazioni, dove vive, debolezza, bottino con probabilità, quante volte l'hai sconfitto. A 100, 500 e 2.000 si sbloccano racconto, maschera e cornice. Le probabilità sono scritte: chi gioca non deve cercarle su un sito.

## 8.7 Quando è fatto
- Ogni mostro ha scheda, modello, animazioni, suoni e comportamento provati in una stanza di prova.
- Nessun modello entra in un altro, nessun nome si sovrappone, i mostri lontani non mostrano scritte.
- 40 mostri attivi vicini: 60 fotogrammi su PC medio, 45 su telefono medio.
