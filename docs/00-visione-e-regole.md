# 0. Visione e regole fisse

## Il gioco in una frase
Vaelora è un MMORPG 3D online: due regni in guerra, pietre che cadono dal cielo e vomitano mostri, un'arma da portare a +9 dal Fabbro, un gruppo di amici con cui dividere esperienza e bottino, un confine dove ci si affronta. È il fascino dei grandi MMORPG orientali dei primi anni 2000, rifatto da zero con grafica 3D da tripla A, movimenti fluidissimi e senza le scelte che li hanno rovinati.

Si gioca nel browser, su telefono Android e iPhone, su PC Windows, Mac e Linux, con lo stesso personaggio e nello stesso mondo.

## Che cosa deve provare chi gioca
1. **"Ancora una pietra e poi smetto."** Ogni 5-10 minuti succede qualcosa che vale la pena: una pietra che cade, un mezzo livello, un oggetto, un potenziamento riuscito.
2. **"In gruppo è un'altra cosa."** Con gli amici si cresce più in fretta e si ride di più. Da soli si va avanti lo stesso.
3. **"Quell'arma che brilla è la mia."** La forza si vede addosso: serie, aura, stendardo, cavalcatura.
4. **"Non mi hanno preso in giro."** Niente forza in vendita, niente oggetti distrutti, niente lavori quotidiani obbligatori.
5. **"Ma quanto è bello?"** Ogni schermata si potrebbe appendere.

## I pilastri (se due cose si contraddicono vince quella più in alto)
1. **Leggibile e fluido**: si capisce sempre cosa succede e il personaggio risponde subito.
2. **Meglio insieme**: gruppo, Compagnia, regno.
3. **Difficile ma giusto**: si perde per un errore, non per sfortuna o per il portafoglio.
4. **Bello da fermarsi a guardare**.
5. **Fatto per durare anni**: ogni sistema regge al centesimo giorno.
6. **Un solo gioco su tutti gli schermi**.

## Regole fisse
**[D]** = deciso da Daniele, non si cambia senza un suo messaggio. **[P]** = proposta motivata: vale da subito, Daniele può cambiarla quando vuole (elenco in `docs/29-decisioni-aperte.md`).

| N. | Regola | Chi | Come si controlla |
|---|---|---|---|
| R1 | **Gioco 100% originale.** Nessun nome, mappa, modello, icona, musica o testo di Metin2, Gameforge o Webzen. Del genere si riprendono le idee di gioco, mai le cose loro. | D | `strumenti/controllo-nomi.mjs` a ogni consegna, più occhio del revisore |
| R2 | **Niente alchimia e niente che le somigli.** Vietati: gemme da raccogliere ogni giorno per restare forti, raffinazione a più gradi con riuscita casuale, oggetti di forza che scadono, uno strato di forza nuovo che diventa obbligatorio. "Ha rovinato il gioco." | D | nessun sistema nuovo di forza entra senza passare dal budget di potenza (docs/06) |
| R3 | **Se il Fabbro fallisce, l'oggetto scende di un solo grado.** Non si distrugge mai. | D | prova automatica del potenziamento |
| R4 | **Grafica da capolavoro 3D tripla A**, fedele alle immagini di Daniele in `riferimenti/daniele/`. | D | voto del revisore con la scheda in docs/18: minimo 85 su 100 |
| R5 | **Personaggi, mostri ed edifici sono nostri**, fatti con Blender. Niente pacchetti comprati. Da fuori si prendono solo cose con licenza libera anche commerciale (CC0 prima di tutto) e si scrivono in `CREDITS.md`. | D | riga in `CREDITS.md` per ogni file esterno |
| R6 | **Si parte da zero.** Il vecchio prototipo non si usa, non si cerca e non si mostra: a Daniele la sua grafica non piaceva. | D | nessun file o immagine vecchia nel progetto |
| R7 | **Three.js + modelli Blender, multipiattaforma.** | D | - |
| R8 | **Combattimento morbido, pensato per il PvP**, con abilità belle da vedere: ogni azione si può interrompere, i tasti anticipati restano in memoria, si schiva. | D | docs/04, prove di fluidità |
| R9 | **Quattro classi iniziali: Guerriero, Ninja, Eclissario, Sciamana.** Ogni Via ha 5 abilità: 3 d'attacco e 2 di potenziamento, che crescono di grado C, B, A con 10 letture riuscite per grado. Una lettura può fallire (riesce 7 volte su 10 verso B, 5 su 10 verso A) e consuma il libro; passi e grado non scendono mai (25/12/2026). | D | `dati/classi.json` |
| R10 | **60 fotogrammi al secondo su un telefono medio**, con qualità bassa, media, alta e ultra. | D | misure in docs/25 |
| R11 | **Il server decide tutto** (danni, bottino, esperienza, scambi). Il gioco sul telefono chiede, non comanda. | D | docs/21 |
| R12 | **Nel repository mai password, chiavi, token, segreti o dati finanziari personali.** Al massimo il nome di un segreto, mai il valore. | D | controllo automatico prima di ogni commit |
| R13 | **Nessuna pull request si unisce senza l'ok esplicito di Daniele.** | D | - |
| R14 | **Chi costruisce non approva.** Ogni risultato passa dall'agente `revisore`, e a Daniele arriva solo quello approvato. | D | `.claude/agents/revisore.md` |
| R15 | **Anteprime prima di tutto.** Prima gli screenshot approvati, poi l'ok di Daniele, poi il file da installare con una breve lista di cose da provare. | D | - |
| R16 | **Niente forza in vendita e niente casse a sorpresa.** Con soldi veri si comprano solo aspetti e comodità che non danno vantaggio. | P | docs/13 |
| R17 | **Nessuna spesa senza chiedere**: server, abbonamenti, crediti di generazione, account dei negozi. Si presenta il costo e si aspetta il sì. | P | - |
| R18 | **Ogni correzione di Daniele diventa una regola scritta** in `docs/26-lezioni.md` prima di essere applicata. | D | - |
| R19 | **I regni sono due, non tre**: Solenne e Umbrar. Per ora se ne apre **uno solo, Solenne** (25/12/2026): Umbrar resta nel progetto e nel codice, ma non si può scegliere finché Daniele non lo dice. | D | `dati/regole.json` |
| R20 | **Farming e PvP devono essere entrambi spettacolari e bilanciati.** | D | docs/30, `strumenti/duelli.mjs`, `strumenti/bilanciamento.mjs` |

## Come si parla con Daniele
- In italiano, diretto, frasi complete e corte. Daniele non programma: niente gergo, niente codice da copiare, niente "lancia questo comando".
- Quando deve decidere: due o tre opzioni chiare e una raccomandazione. Una domanda alla volta.
- Le cose reversibili si fanno e poi si raccontano. Si chiede solo per soldi, pubblicazioni, cose che non si possono annullare e cambi di obiettivo.
- Le immagini vanno allegate o messe in una pagina che lui può aprire: quelle solo citate con un percorso non le vede.
- Si dice sempre la verità su quanto ci si è avvicinati al riferimento, con un voto e i difetti rimasti.
- Prima di usare un livello di lavoro più costoso del solito si avvisa.

## Che cosa prendiamo dal genere, che cosa miglioriamo, che cosa lasciamo fuori
| Sistema classico | Che cosa resta | Che cosa cambia in Vaelora |
|---|---|---|
| Pietre che evocano mostri | cadono, non si muovono, fanno ondate, danno libri e pietre | cadono davvero dal cielo, ogni livello ha una sua "legge", bottino proporzionato al contributo |
| Potenziamento a gradi fino a +9 | brivido, bagliore a +7, prestigio a +9 | mai distruzione, fallimento -1, aiuto crescente dopo i fallimenti, ore stimate e scritte |
| Gruppo da 8 con ruoli e capogruppo | bonus che cresce con i giocatori, ruoli, abilità di comando | ricerca gruppo vera, bottino a dadi o personale, richiamo del gruppo, patto maestro e allievo |
| Due strade per classe, libri per i gradi | scelta che pesa, libri come premio | la probabilità si dice prima, i passi fatti non si perdono mai, varianti che cambiano il gioco, non solo i numeri |
| Bonus casuali sugli oggetti | caccia al pezzo perfetto | si vede il risultato prima di accettarlo, si può bloccare una riga |
| Regni nemici | mappe proprie, incursioni, orgoglio | tre torri ogni sera, assedi a orari umani, equilibrio tra regni |
| Gilde con terreni e guerre | livelli, abilità, guerre a punti e a bandiera | sala propria per tutte le Compagnie, fortezze a rotazione |
| Bancarelle dei giocatori | passeggiare al mercato | si compra anche cercando, si vende anche da scollegati, tasse chiare |
| Pesca, miniere, cavallo, animali | mestieri con abilità di mano | niente percentuali assurde, niente animali che muoiono o scadono |
| Missioni di caccia e ricerche del biologo | una caccia per livello, bonus permanenti | ogni missione dice cosa, dove e quanto; le consegne riescono sempre |
| Grafica del 2004 | atmosfera orientale | capolavoro 3D moderno |

**Eccezione voluta da Daniele (24/12/2026)**: fondendo due famigli (pet), se la fusione fallisce si perdono (docs/14.2). Vale solo per i famigli.

**Fuori per sempre** (motivi e fonti in docs/27): alchimia, oggetti distrutti, forza comprata, costumi che danno statistiche, casse a sorpresa, caccia automatica a pagamento, libri con riuscita del 30% e attesa di un giorno, eventi alle tre di notte, posti di caccia che costringono a litigare per ore.

## Glossario (i nostri nomi)
| Parola | Significato |
|---|---|
| **Solenne** | regno del giorno, capitale Aurelia. Oro #F2B840 e cremisi, piastre e mantelli, leoni e fenici. Contro Umbrar subisce meno danni (diviso 1,10). "La luce non arretra." |
| **Umbrar** | regno del crepuscolo, capitale Nyxhal. Viola #9E52FF e azzurro ghiaccio, tessuti lunghi e lame curve, cervi e gufi. Contro Solenne fa più danno (x1,10): i due bonus si annullano. "Nell'ombra, la vittoria." |
| **Pietra Mistica** | pietra che cade dal cielo, evoca ondate e lascia bottino |
| **Aurei** | la moneta |
| **Via** | la dottrina scelta al livello 5 (due per classe) |
| **Compagnia** | la gilda |
| **Incisioni** | bonus casuali sugli oggetti |
| **Frammenti d'Eco** | pietre da incastonare, senza scadenza e senza raccolta quotidiana |
| **Scheggia Mistica, Cuore di Pietra** | materiali per i gradi alti del Fabbro |
| **Comando** | l'abilità del capogruppo |
| **Affiatamento** | bonus del gruppo che resta insieme |
| **Patto del Maestro** | un giocatore alto accompagna uno più basso |
| **Livelli Leggenda** | la crescita dopo il livello massimo (100, deciso il 24/12/2026) |
