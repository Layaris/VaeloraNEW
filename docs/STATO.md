# STATO del progetto

Da aggiornare alla fine di ogni sessione. Chi arriva dopo deve capire tutto in due minuti.

**Tappa attuale**: 1, prima mappa completa per i livelli 1-26 (25/12/2026). Due Claude in parallelo: vedi `docs/CONTRATTI.md`.
**Prossimo passo**: il 26/12 Daniele ha bocciato pugnali, Sciamana e abilità di Sciamana ed Eclissario. Sono stati rifatti da capo dai video di Metin2 al rallentatore: mosse (docs/39), poi gli effetti delle undici abilità di Ninja, Sciamana ed Eclissario, una sagoma per ognuna. I video sono stati mandati il 26/12 (colpi alle 04:08 UTC, abilità alle 06:17 UTC): si aspetta il suo giudizio, che per il movimento è l'unico che conta. Ogni commento diventa una riga in docs/26. Le pull request 1, 2 e 3 sono unite: un lavoro nuovo vuole una pull request nuova e un sì nuovo di Daniele.
**26/12, dopo le 09:15 UTC (parte A)**: fatti giorno, notte e tempo (`mondo/atmosfera.ts`, orologio in `packages/mappe/src/ora.ts`), l'interno della Cripta (`mondo/cripta.ts`, `?mappa=cripta`), la musica con strumenti veri. In corso: colpi normali di Guerriero e Ninja al rallentatore, aspetto di armi e armature per serie. Non ancora provati su un telefono vero. Fatti anche i sigilli della Cripta che si aprono (con il suono), un brano per ogni terra e le frasi dei momenti importanti, la pioggia più fitta. Video mandati a Daniele: `giorno-notte-temporale-01`, `cripta-01`, `musica-01`. Dopo: il revisore su Cripta e notte.
**26/12, dopo le 14:00 UTC (parte A)**: canti dei ritorni e del rialzarsi (`effetti/canti.ts`, `?canto=…`), sei armature di serie per ogni corpo (`modelli/armature`, `art/sorgenti/personaggi/serie/`), Cripta secondo giro (pietra e luce più morbide), scheletri che si staccano dalla pietra (`AL_CHIUSO` in `gioco/fusa.ts`), volti nuovi di Sciamano ed Eclissario uomo (`_BELLO`), Ninja donna con coda alta, occhi più grandi e vita più stretta. Video mandati: `cripta-02`, `gesti-fermi-01`, `armature-serie-cambio`; foto nella pagina privata «Armature di Vaelora». Giudizio di Daniele in attesa, ma non ci si ferma. **Quando si rifà un corpo**: rifare anche la sua corazza pesante e i suoi pezzi di serie (`corpo.mjs`, `ricetta.py`, `finisci.mjs`), e guardarli addosso con `?armatura=corazza_1|tenuta_1|giaco_oscuro_1|veste_1` (livelli 1, 5, 10, 15, 20, 26). Difetti noti: da lontano le serie si distinguono solo dal colore; volti di Guerriero e Ninja uomo ancora del primo giro; niente è stato provato su un telefono vero.
**26/12, sera (parte A)**: otto suoni nuovi, furia dei capi, armi e corazza rare della Cripta, campo delle Tre Torri (tre torri, muri, campi, fiaccola, Pietra Corrotta, marcia di guerra), personaggi seduti sui ceppi al fuoco con l'arma accanto, aure che si spengono da sole. Trovato un errore: le Pietre che cadevano avevano tutte lo stesso aspetto. Le modifiche ai file di B sono in `docs/consegne/tre-torri.patch` (vedi in fondo a `docs/CONTRATTI.md`). Prossimo: versioni leggere di spadone e armatura del Guerriero, prova su un telefono vero, giudizio di Daniele su movimenti, musica e suoni.
**26/12, notte (parte A)**: secondo e terzo giro su campo delle Tre Torri e scelta al fuoco. Voti del revisore: campo 68, 76, 79; fuoco 72, 79, 81 (si passa a 85: **non approvati**). Resta: chi sta in mezzo ha i piedi vicino alla fiamma. Dopo l'ultimo voto, non ancora rivisti: gonna da seduta con una forma sua, terra della Pietra senza righe tirate, canne che si abbassano davanti alla camera, stendardo che non tocca più i nomi, pendii senza erba, massi più affondati, ombre più decise, luce più forte su chi è scelto.
**26/12, tarda notte (parte A)**: scelta al fuoco **approvata a 86** e campo delle Tre Torri **approvato a 85,9** (video -03). Poi: mosse, spadone, arco, campana e armatura pesante in versione leggera all'ingresso, quella piena arriva dopo (`tools/leggeri.mjs`); la pelle sotto l'armatura pesante è rientrata, la spalla non buca più la mantella (`pesante/sotto.mjs`); al fuoco le armi si prendono e si posano con la mano e brillano del loro grado (`personaggi/arma-accanto.ts`, video -04); Passo d'Ombra del Ninja è un'ombra sfilacciata dal vento e non più rettangoli bianchi; la campana sul nemico fa schegge di luce e non fiamme (`coloreColpo` in `effetti/abilita.ts`); scheletri lontani color osso. Video delle quattro classi con le armi rare nella Cripta: `armi-rare-cripta-01.mp4`. Rifatti anche i conci dei muri delle Tre Torri (consumati, con gemello leggero `_l1` costruito e non ridotto) e le frecce; al fuoco via le righe nere dentro le tende e più luce su chi veste di nero. Restano: telefono vero mai provato, spadone ancora pesante. Le modifiche ai file della parte B stanno in `docs/consegne/tre-torri.patch`.
**27/12, notte (parte A)**: pietre consumate e frecce vere al campo, tende di stoffa al fuoco, prova di camminabilità più severa. Provata l'unione con la richiesta 4 della parte B (testa `f1c452d4`) in una copia a parte: nessun conflitto, 1.548 prove, ingresso 10,4-10,9 MB su 12. **Non unita: si aspetta il sì di Daniele.** Tutte le richieste di B in `docs/CONTRATTI.md` risultano già fatte. Il Re Sepolto nella Cripta prende meno luce di stacco degli scheletri (`STACCO` in `gioco/fusa.ts`): prima sembrava di vetro. Per B: `tools/peso.mjs` usa `esbuild`, che non è scritto in `package.json`.
**27/12, dopo le 01:00 UTC (parte A)**: lampi del Ninja dietro al nemico colpito (`SegniNinja` LAMPO, terzo numero = metri dietro); segnale di pericolo a terra che non copre più i piedi (`effetti/segnali.ts`); folla da vicino: la fila dei cambi di corpo si bloccava quando il primo non aveva ancora le mosse della sua figura, e chi stava davanti restava una sagoma (`gioco/altri.ts`, prova in `folla.test.ts`). Limiti di triangoli rispettati: piazza 229 mila in bassa e 544 mila in media.
**27/12, dopo le 03:34 UTC (parte A)**: Daniele ha bocciato il Guerriero (spada portata male, spadone mosso come la spada, poca fluidità) e l'Eclissario (magie brutte, spada mossa male). Rifatti da zero dai video: portamento e tutti i colpi base di spada, spadone ed Eclissario (`spada.py`, `spadone.py`, `eclissario.py`); undici abilità dell'Eclissario con fuoco e fumo simulati (`effetti/magia.ts`, `effetti/eclissario.ts`). Pollice chiuso sull'elsa, `effetti.altrui` per le magie degli altri. **Richiesta 4 della parte B: Daniele ha risposto "Aspetta", non si unisce.** Si aspetta il suo giudizio sui video nuovi.
**27/12, dopo le 05:45 UTC (parte A)**: lo stile nuovo delle magie portato a tutte: undici abilità della Sciamana, undici del Ninja, undici del Guerriero (`effetti/guerriero.ts`, nuovo), spada azzurra per la Via della Luce. Tolti i disegni piatti a terra (sole, rosoni, orme, luna, occhio). Filmati con i suoni mandati via via; il giudizio di Daniele manca per tutte. Da fare: prova su telefono vero, dettagli del campo delle Tre Torri dopo la richiesta 4.
**27/12, dopo le 07:00 UTC (parte A)**: stesso fuoco e fumo simulati anche per ritorno, segnalibro, richiamo, rialzo (`effetti/canti.ts`), libro d'arte riuscito e **salita di livello**, che prima aveva solo la musica: `ArteCanti.salita`, chiamata dal regista per chiunque si veda. Per guardarli: `?copione=canti&canto=ritorno|richiamo|rialza|livello`.
**27/12, dopo le 07:10 UTC (parte A)**: Pietra Mistica con fuoco, fumo e polvere simulati (`effetti/arte-pietra.ts`: scia, caduta, ondata, rottura con un finale per ogni legge), via i cerchi e le colonne disegnate. Prove: `?pietra=<legge>&cadetra=2.6&onda=4&rompi=5&lontana=6` (muta) e `?copione=cade&legge=<legge>` (Pietra vera, con mostri, suoni e bottino).
**27/12, dopo le 07:15 UTC (parte A)**: i colpi speciali di mostri, capi e Pietre ora si vedono arrivare: finito il segnale di pericolo, la stessa forma (cerchio, anello, cono, linea) si riempie di polvere, fuoco, gelo, fulmine o anime (`ArtePietra.colpo`, chiamato dal regista in `case 'pericolo'`; non parte se chi colpisce è caduto o stordito). La polvere è un tipo nuovo di sbuffo, senza fuoco (`polvere()` in `effetti/arte.ts`). Prove: `?colpo=cerchio|linea|cono|anello&che=terra|eruzione|gelo|fulmine|veleno|anime&legge=<legge>&verso=0.9`.
**27/12, dopo le 07:30 UTC (parte A)**: tolti gli ultimi disegni piatti dalle magie (`forme.ts` da 22 a 8 disegni, `ninja-forme.ts` da 11 a 3, via la testa di leone): anelli d'aria a terra, anelli della campana, radici dello Spirito Indomito, cerchi della Lancia di Luce. Rifatte più forti Lancia di Luce, Scintilla Sacra, Lame Gemelle; scia dei pugnali più sottile. **Errore trovato e corretto**: le Pietre che cadevano avevano tutte l'aspetto della prima (`leggeDi` in `gioco/regista.ts`). Cratere di terra bruciata e braci. Prove nuove: `?copione=capi&nemici=orso_bruno,ramiro&ogni=6` (un nemico alla volta col suo colpo speciale) e `&gruppo=5` con qualunque copione (compagni veri di classi diverse che combattono accanto). Giudizio di Daniele in attesa su tutte le classi.
**27/12, dopo le 08:40 UTC (parte A)**: via tutte le macchie di colore piatte e le tende dritte dalle magie; la reazione del nemico cade nell'istante della lama (`PRIMA` in `gioco/regista.ts`, misura con `node tools/tempi.mjs`); Guerriero, Eclissario e Ninja con la spada caricano il colpo dopo invece di restare fermi (`carica` in `spada.py`); il Ninja con la spada corre con la lama avanti; Eclissario senza avvitamento fra secondo e terzo colpo. Segnali di pericolo (`effetti/segnali.ts`): terra che si scalda con vene di brace, visibili solo nell'ultimo 1,2 s prima del colpo, spenti se chi colpisce cade. Polvere ai piedi morbida. Prove: 1.423 superate. La colonna di luce dritta non esiste più in tutto il gioco: la Pietra si annuncia con un cielo che si addensa e scintille; saette con gomiti a caso; la sfera nera dell'Eclissario è un buco che brucia. **Da fare**: giudizio di Daniele su tutte le classi.
**27/12, dopo le 09:40 UTC (parte A)**: secondo giro sulle magie di tutte le classi con le strisce davanti: polvere con luce e volume che non copre chi la solleva, ali di Ali di Seta e Scudo di Giada rifatti (fibre di luce, cristalli), fumo scuro che arriva dopo il fuoco (`spegne` in `effetti/arte.ts`), via bolle e batuffoli (Velo di notte, Velo di Perla, Spirito Indomito, carica dell'arco), Fiamma Pallida fitta; segnali di pericolo: dove si sovrappongono si riempie solo quello che colpisce per primo (`pieno1` in `segnali.ts`); onda delle Pietre = anello di fuoco basso. Filmati: `caccia-gruppo-crepuscolo-01`, `ninja-spada-05`, `guerriero-spada-06`. Giudizio di Daniele sospeso. PR 4 della parte B: Daniele ha detto "Aspetta".
**27/12, dopo le 11:05 UTC (parte A)**: il fuoco a terra di tutte le classi è fatto di lingue vere, disegnate dal calcolo (`vampa`, PENNACCHIO in `effetti/magia.ts`); le scie di fuoco sono un nastro unico (`nastro` e `coda` in `effetti/arte.ts`, tipo NASTRO); Fonte di Vita ha due fili d'acqua; i potenziamenti di tutte le classi hanno due nastri che girano attorno al corpo (`avvolge`) al posto delle nuvolette. Filmati 07 e 08 mandati, giudizio di Daniele in attesa.
**27/12, dopo le 16:19 UTC (parte A)**: tutto il combattimento bocciato. Si rifà **una classe sola, il Guerriero con la spada**: guardia, cinque colpi e quattro abilità da movimenti di un animatore (`vero.py`), fuoco e fumo simulati in tre dimensioni (`fuoco3d.py`), niente blocco del gioco a ogni colpo, suoni di spade vere, il corpo di chi gioca si vede sempre. Pronti anche `effetti.altrui` a zero e l'ingresso più leggero al livello 26. **Tutto è in locale, non mandato, finché la richiesta 4 non è unita.** Lo spadone ha cinque colpi e quattro abilità dalla stessa fonte (`vero_due.py`), le scie di fuoco sono fiamme vere. Mandati tre filmati `guerriero-spada-20-*`, giudizio di Daniele in attesa. Difetti noti: le altre classi hanno ancora i movimenti vecchi.
**27/12, sera (parte A)**: **pagina principale, ingresso, creazione del personaggio e guida** (docs/40), già unita al resto nel ramo locale `prep-dopo-unione`. Si va dalla pagina al mondo senza ricaricare; il personaggio è in 3D nell'alba del Borgo; 24 capitoli di guida in due lingue nati dai dati. Un giocatore nuovo costa 2 richieste al server (prima 3), chi torna 1 (prima 2), chi guarda 0. `/` senza parametri è la pagina principale, con un parametro qualsiasi si apre il gioco. Non pubblicato. Da provare su un iPhone vero; giudizio di Daniele e voto del revisore mancano.
**27/12, notte (parte A)**: tutte le classi con mosse di un animatore (`vero*.py`, tabella in fondo a docs/39), tolte le soste dopo i colpi (misura "fermo" in `mosse.py`), magie di Eclissario, Ninja e Sciamana senza aghi, falci e righe, frecce vere, foto dei due regni con un personaggio. Prove su movimenti ed effetti 212 su 212; ingresso 10,3-10,6 MB su 12. **Il giudizio di Daniele manca su tutto.** Difetti noti: qualche potenziamento con una sosta di 0,17 s; benedizioni ancora fatte a mano; mai provato su un telefono vero.
**28/12, mattina (parte A)**: trovata la causa vera degli "scatti": dopo ogni colpo il corpo aspettava un quarto di secondo. Tutte le classi hanno ora i colpi in catena (docs/39, sesto giro). Prove dei movimenti 153 su 153. Filmati 28 in arrivo; **il giudizio di Daniele manca su tutto**. Ancora fatti a mano: benedizioni della Sciamana, tre abilità dell'Eclissario, arco del Ninja.
**28/12, dopo le 02:45 UTC (parte A)**: tolte altre due cause degli scatti: il corpo che saltava fra un movimento e l'altro (`disteso`, prova `posto.test.ts`) e i piedi che pattinavano indietro a ogni colpo (`SPOSTA` a zero). Fumo senza bordo netto, niente nuvole sopra chi si potenzia. Prove 1.599 su 1.599. In corso: filmati 30 di tutte le classi. Blocco per B: `docs/PROMPT-PARTE-B-6.md`. **Il giudizio di Daniele manca su tutto.**
**Telefono di prova di Daniele**: da chiedere una volta.
**Renderer scelto**: `WebGLRenderer` (misure in docs/20.3), da confermare sul telefono.

## Funzioni
Segna qui i codici del MASTERPROMPT, capitolo 5: `fatto`, `in corso`, `da rifare`.

| Codice | Stato | Data | Nota |
|---|---|---|---|
| | | | |

## Voti del revisore
| Data | Che cosa | Voto | Difetto principale rimasto |
|---|---|---|---|
| 24/12/2026 | Borgo di Lumeria (borgo-07) | 72 | piazza vuota, chiome a cuscino |
| 24/12/2026 | Radura dei lupi (valle-03) | 55 | massi senza contatto, forme tutte uguali |
| 24/12/2026 | Guerriero (guerriero-03) | 68 | volto, capelli, falde, mani |
| 24/12/2026 | Combattimento | non votato | camminata e corsa (bocciate da Daniele) |
| 24/12/2026 | Borgo di Lumeria (borgo-08) | 73 | chiome, piazza vuota (ora ci sono dodici persone) |
| 24/12/2026 | Radura dei lupi (valle-04) | 64 | massi e chiome |
| 24/12/2026 | Guerriero nel gioco (04) | 55 | volto 51, capelli, materiali: in lavorazione la 06 |
| 24/12/2026 | Abilità del guerriero, primo giro | 75 | lo stesso ornamento su tutte |
| 24/12/2026 | Abilità del guerriero, secondo giro | 82 | Spirito 76, forme ripetute tra abilità diverse |
| 24/12/2026 | Abilità, terzo giro | 84 | chi attacca non si vede di fronte |
| 24/12/2026 | Abilità, quarto giro | 86 | Furia chiusa in un cilindro, leone che copre il guerriero (rifatti dopo il voto); manca il video |
| 24/12/2026 | Camminata e corsa (passo-05, passo-06) | 78 e 82, poi 84 e 87 | ginocchio piegato, busto troppo diritto, abito rigido |
| 24/12/2026 | Guerriero (guerriero-06) | 62 | volto 57, capelli 55 |
| 24/12/2026 | Borgo (borgo-10) | 79 | terra, stoffe, montagne |
| 24/12/2026 | Radura (valle-06) | 71 | cortecce uguali, parete, orizzonte; ruscello rifatto dopo il voto |
| 24/12/2026 | Abilità, quinto giro (con il video contro i lupi) | 86 | effetti lontani dal nemico, lupi sbiancati, reazioni deboli (rifatti dopo il voto) |
| 24/12/2026 | Abilità, sesto giro (tutte contro tre lupi) | 88 | scie staccate, leone di spalle che copre l'eroe, zolle ferme a mezz'aria (rifatti dopo il voto) |
| 24/12/2026 | Abilità, settimo giro (anche viste dall'avversario) | 89 | Furia con le ali, schegge troppo chiare, colonna davanti all'eroe, corpo troppo acceso (rifatti dopo il voto) |
| 24/12/2026 | Abilità, ottavo giro | 89 (media 89,5) | Furia di spalle, falò della Lama, finale vuoto dello Spaccaguardia (rifatti dopo il voto); manca la prova in movimento |
| 24/12/2026 | Camminata, corsa, arresto, giro, pendii | 83 | arresto e giro bruschi (74); i passi sono a 88 |
| 24/12/2026 | Borgo di Lumeria, undicesima tavola | 84 | albero a grumi, stoffe sfocate, fabbro |
| 24/12/2026 | Valle, settima tavola | 76 | buco nel confine al varco, parete, bosco poco fitto |
| 24/12/2026 | Camminata e corsa (passo-07) | 87 e 90 | braccio sinistro, pendii, spada senza rimbalzo |
| 24/12/2026 | Guerriero (guerriero-07) | 69 | basso viso largo, sguardo, capelli a riccio |
| 24/12/2026 | Combattimento intero dal gioco vero, nono giro | 79 (non si confronta con gli effetti da soli) | nemici insensibili ai colpi, pose finali tagliate, corpi uno dentro l'altro, attacco cancellato dall'arresto (corretti dopo il voto) |
| 24/12/2026 | Movimento: arresti, partenze e giri (passo-09) | 86 | giro senza perno (80), partenza a balzo (83), arrivo a piedi uniti |
| 24/12/2026 | Combattimento intero dal gioco vero, decimo giro | 84 | spaccaguardia più debole di un colpo normale, scudo nel vuoto, nastri spigolosi, nemico al bordo (corretti dopo il voto, da rivedere a 60 fotogrammi) |
| 24/12/2026 | Movimento, decimo giro | 89 | busto a scatto in partenza, eroe che non accusa i colpi, giri in parte per aria |
| 24/12/2026 | Combattimento, undicesimo giro (fotogrammi a 60) | 86 | nastri ancora ad angoli, Urlo lontano dal lupo, nemico al bordo, leone di spalle, Ruota troppo piena (corretti dopo il voto) |
| 24/12/2026 | Borgo (borgo-12) | 86, approvato | fabbro, solchi, tegole |
| 24/12/2026 | Valle (valle-08) | 79, respinta | canne e cespugli a pezzi, corteccia a squame, acqua opaca, nessun lupo negli scatti |
| 24/12/2026 | Guerriero (guerriero-09) | 77, respinto (era 69) | volto da fumetto nel gioco, capelli a casco, colletto e scollo, fibbia piatta |
| 24/12/2026 | Abitanti (paesani-13) | 77, respinti (era 68) | attaccature e barbe, volti lisci, fabbro, maestro uguale alla guardia |
| 24/12/2026 | Movimento, dodicesimo giro (passo-10) | 91 (era 89) | colpito alle spalle e colpito mentre attacca si leggono poco, spada rigida in discesa |
| 24/12/2026 | Combattimento, tredicesimo giro | 86 | effetti dell'avversario fuori posto, guerriero colpito che reagisce poco, avversari uguali, bersaglio fuori dal quadro |
| 24/12/2026 | Borgo (borgo-13) | 87, approvato | chiome troppo chiare, gomito del fabbro, pali davanti ai pilastri |
| 24/12/2026 | Valle (valle-09) | 81, respinta | due stili di foglie, acqua opaca, cortecce uguali |
| 24/12/2026 | Abitanti (paesani-14) | 83, respinti (era 77) | pelle del viandante, baffi incollati, busto del fabbro |
| 24/12/2026 | Quattordicesimo giro: guerriero (guerriero-10) | 82, respinto (era 77) | mandibola larga, occhi senza luce, chiazze sulla pelle in ombra, drago simmetrico |
| 24/12/2026 | Quattordicesimo giro: movimento (passo-11) | 93, approvato sui fotogrammi | colpito mentre attacca, spada nell'arresto |
| 24/12/2026 | Quattordicesimo giro: combattimento | 88, approvato sui fotogrammi | bersaglio al bordo, nastri a bandiera, contatti |
| 24/12/2026 | Quattordicesimo giro: Borgo (borgo-14) | 88, approvato | tronco grande, ombre a destra, foschia |
| 24/12/2026 | Quattordicesimo giro: valle (valle-10) | 83, respinta | rocce, sassi nel ruscello, tronchi |
| 24/12/2026 | Quattordicesimo giro: abitanti (paesani-15) | 86, approvati | baffi, sguardi fissi |
| 25/12/2026 | Quindicesimo giro: schermata completa con interfaccia (schermata-01) | 84, respinta | nomi, inquadratura bassa, terra grigio-rosata |
| 25/12/2026 | Quindicesimo giro: guerriero (guerriero-11) | 85, approvato | sotto la bocca largo, sopracciglia, nuca |
| 25/12/2026 | Quindicesimo giro: movimento (passo-12) e combattimento | 94 e 90, approvati sui fotogrammi | nastri con lati dritti, lama scura |
| 25/12/2026 | Quindicesimo giro: Borgo (borgo-15) e valle (valle-11) | 89 approvato, 84 respinta | terra e tegole; parete e muschio |
| 25/12/2026 | Quindicesimo giro: abitanti (paesani-16) | 88, approvati | baffi di mercante e guardia |
| 25/12/2026 | Sedicesimo giro: guerriero (guerriero-14) | 88, approvato | occhi, bocca, ginocchiere |
| 25/12/2026 | Sedicesimo giro: Borgo (borgo-17) | 91, chiuso | |
| 25/12/2026 | Sedicesimo giro: soldati (guardie-15) | 88, approvati | |
| 25/12/2026 | Bagliore del Fabbro, primo e secondo giro | 79, poi 86 | il primo ignorava la bozza di Daniele; giro 4 in corso: metallo più chiaro a ogni grado |
| 25/12/2026 | Spadone (spadone-01) | 80, respinto | mani, guardia sua, peso |
| 25/12/2026 | Valle grande (valle-14) | 80, respinta | lago 82, Tumuli 76, Cripta 84, Cedrombra 79, Gola 78 |
| 25/12/2026 | Valle grande (valle-15) | 85 | lago 83, Cedrombra 87, campo dei predoni 82, Tumuli 85, Cripta 88, Gola 84, Prati 86; carta dipinta 84 |
| 25/12/2026 | Abitanti (paesani-17) | 87, approvati | sguardi fissi, Pescatore e Minatore lontani da acqua e roccia |
| 25/12/2026 | Bagliore da +1 a +9 (bagliore-04) | 85, respinto (traguardo 90) | +1..+6 poco distinti, polvere, fedeltà alla bozza di Daniele |
| 25/12/2026 | Vene, erbe, falò (cose-01) | 78, respinti | aspetto di plastica: vene ed erbe sostituite con i modelli scolpiti della parte B alleggeriti (non ancora rivotate), falò da rifinire |
| 25/12/2026 | Spadone (spadone-02) | 86, approvato | lama coperta dalla fiamma in Ruota e Fendente, dita in guardia, tenute più vive |
| 25/12/2026 | Spadone (spadone-03) e guerriero (guerriero-15) | 88 e 88, approvati | dita in guardia (rifatte dopo il voto); ginocchiere e bocca in rifacimento |
| 25/12/2026 | Ninja, corpo (ninja-02) | 84, respinto | colori meno accesi, falde senza righe, stoffe rigide nel salto |
| 25/12/2026 | Pugnali (pugnali-02) | 86, approvati | primi due colpi più bassi, scia del quarto più stretta |
| 25/12/2026 | Bagliore (bagliore-05) | 83, respinto | pesante: +9 da insegna al neon, da +0 a +7 non sale; leggera 87 |
| 25/12/2026 | Falò (falo-02) | 86, approvato | alone più piccolo di giorno |
| 25/12/2026 | Cavallo (cavallo-01) | 75, respinto | bardatura piatta, manto arancione, criniera; manca la vista da dietro con il cavaliere |
| 25/12/2026 | Vene ed erbe scolpite | 82 e 84, provvisori | da rivedere da vicino, senza eroe davanti |
| 25/12/2026 | Ninja (ninja-03) | 88, approvato | |
| 25/12/2026 | Valle grande (valle-16) | 87, approvata | lago 87, Cedrombra 88, predoni 85, Tumuli 87, Cripta 89, Gola 86, Prati 87; carta dipinta 87 |
| 25/12/2026 | Armatura pesante (pesante-02) | 84, respinta | davanti 87, di spalle 80: schiena in rifacimento |
| 25/12/2026 | Armatura pesante (pesante-03) | 88, approvata | drago dietro un po' scuro da lontano, teli dietro a pieghe strette, orlo a corda |
| 25/12/2026 | Bagliore (bagliore-07) | 87, approvato, si può mostrare | da +1 a +4 davanti poco diversi; +9 di spalle più spento del +8 |
| 25/12/2026 | Guerriera (guerriera-01) | 82, respinta | guance larghe e mento a punta, falde gonfie, dita fuori dall'elsa |
| 25/12/2026 | Cavallo (cavallo-02) e cavaliere | 86 approvato, 81 respinto | criniera a ciocche staccate, coda rigida; scia lontana dalla lama, busto dritto al galoppo |
| 25/12/2026 | Mestieri (mestieri-01) | 83, respinti | pesca 87; piccone 83 non tocca il minerale; raccolta 78 senza pianta |
| 25/12/2026 | Gesti (gesti-01) | 83 | sedersi 88 e saluto 86 approvati; abbraccio 84, ballo 82, sfida 80, ballo in due 78 da rifare |
| 25/12/2026 | Pugnali (pugnali-03), falò (falo-03), persone (paesani-18) | 88, 89, 89, approvati | copricapo dell'Allevatrice da cambiare, macchiolina viola del Minatore |
| 25/12/2026 | Famigli | riccio 85, gufetto 87, volpe 84, lupacchiotto 82 | occhi troppo grandi per lo stile del gioco: scelta di Daniele |
| 25/12/2026 | Giro 28: approvati | creazione 88, pesante Guerriera 88 / Ninja 87 / Ninja donna 86, cavaliere 87, arco 89, pesca 89, sfida 85, ballo in due 86, bagliore 89, Pietre Crepuscolo 88, Zanna 87, Veleno 86, Brace 85 | bordi bianchi uguali sulla pesante del Ninja, poca armatura di spalle |
| 25/12/2026 | Giro 28: respinti | Pietre Osso 80, Ferro 80, Tuono e Tormenta 84, rottura 84, effetti Ninja 84, mosse con la spada 82 e con l'arco 82, raccolta 81, piccone 80, abbraccio 81, folla da vicino 68 (da lontano 86) | tutti rifatti dopo il voto, da rivotare |
| 25/12/2026 | Suoni (92, da registrazioni CC0) | li giudica Daniele a orecchio | Claude misura forza, durata e toni, non sente |
| 25/12/2026 | Giro 29: approvati | arco del Ninja 86, Pietre 86 | falde rigide in ginocchio, triangolini sulla luna |
| 25/12/2026 | Giro 29: respinti | maghi 78, maghi in caccia 75, pugnali e lupi 80, mantello 66, Borgo 79, famigli 78, spada del Ninja 78, Guerriera 80, guardia 83, mestieri 74, gesti 76, folla di mezzo 77 | ginocchiere staccate, stoffa bucata, effetti sopra i corpi, sorrisi disegnati ai famigli; effetti, vene e lupi caduti rifatti dopo il voto. La fascia bianca all'orizzonte erano pezzi di terra lontana non ancora arrivati: ora sotto c'è aria azzurra |
| 26/12/2026 | Giro 30: approvati | Ninja coi pugnali contro i lupi 86, cintura 88, Sciamana donna 85, cavallo 85, sfida 85, Gufetto e Gazza 85, Draghetto e Lucertola 87 | falda della Sciamana in corsa, dita nell'elsa |
| 26/12/2026 | Giro 31: approvati | fuoco della Sciamana 86, colpi dell'Eclissario 85, abbraccio 85, Pietre 87 | la Sciamana copre il bersaglio quando è in linea |
| 26/12/2026 | Giro 31: respinti di poco | fulmine 83, Via dell'Ombra 82, mantello 82 | nemici che cedevano poco alle abilità, anelli incrociati, mantellina a schegge: tutti rifatti dopo il voto |
| 26/12/2026 | Giri 32-34: approvati dal revisore | fulmine 85, Via dell'Ombra 86, famigli 86, mantello 86, Guerriera 85, Borgo con la gente 85, guardia 87, spada del Ninja 87, mestieri 85, ginocchiere 86 | folla da vicino 83, respinta |
| 26/12/2026 | **Daniele: pugnali, Sciamana, abilità di Sciamana ed Eclissario** | **bocciati** | i voti del revisore (85-87) non contano: si rifanno dai video al rallentatore |
| 26/12/2026 | Pugnali, Sciamana, Eclissario rifatti dai video; effetti delle tre classi rifatti | li giudica Daniele | video mandati; gonna della Sciamana che copre le gambe, testa ferma nel terzo colpo dei pugnali, terzo colpo con scia corta; provati solo nel cloud, mai su un telefono |
| 26/12/2026 | Scelta al fuoco e campo delle Tre Torri, ultimo giro | 86 e 85,9, approvati | bordi delle pietre troppo puliti, frecce semplici, braccia di Valdric scure |

## Misure
| Data | Scena | Dispositivo | Qualità | Fotogrammi al secondo | Nota |
|---|---|---|---|---|---|
| 24/12/2026 | Borgo | cloud, senza scheda video | alta, media, bassa | non misurabili qui | triangoli con le ombre: 1,34 milioni, 519 mila, 260 mila (limiti 1,5 milioni, 500 mila, 200 mila) |
| 24/12/2026 | Ingresso del Borgo dal portale, con le persone | cloud, senza scheda video | alta, media, bassa | non misurabili qui | triangoli con le ombre: 1,31 milioni, 389 mila, 190 mila; le persone pesano 36,5 mila (media) e 20,5 mila (bassa) |
| 24/12/2026 | Abilità al grado S, valle | cloud | bassa, media, alta | non misurabili qui | in più: 15-28 disegni e 14-39 mila, 27-53 mila, 61-98 mila triangoli; tutto dentro i limiti. Manca la misura della sovrapposizione sul telefono |
| 25/12/2026 | Borgo, caccia, duello | cloud, solo processore | media; bassa rallentata 4 volte | non misurabili qui | mediana 2,3-2,5 ms in media e 14-15 ms in bassa rallentata; scatto peggiore a caccia da 250 a 81 ms; ingresso da 28,4 a 9,5 MB. Tutto in docs/36 |
| 25/12/2026 | 125 giocatori attorno, piazza e caccia | cloud, solo processore | bassa, media, alta | non misurabili qui | piazza 220 mila, 532 mila, 1,49 milioni di triangoli e 98, 160, 195 disegni; caccia 208 mila, 500 mila, 1,41 milioni e 128, 178, 229, con 4, 8 e da 5 a 10 corpi veri vicini alla camera. In media il processore passa da 39-45 a 8-10 ms (senza folla 5). `npm run folla` controlla i limiti; docs/36 |

## Diario
Data, che cosa è stato fatto, che cosa ha detto Daniele, che cosa viene dopo. La voce più recente in alto.

- **24/12/2026, pomeriggio**: studio delle abilità su YouTube (`docs/33`), un'idea propria e un gesto proprio per ognuna delle undici abilità, gradi C/B/A/S visibili, dodici persone in piazza, abito nuovo del guerriero. Daniele: tutto deve arrivare a 100 su 100, il guerriero per primo; video del combattimento solo a 100.
- **24/12/2026, mattina**: effetti delle abilità rifatti a cinque strati, lama che resta accesa, potenziamenti visibili addosso, mostri che cadono e vengono respinti, guerriero 3D nella finestra Personaggio, prova automatica contro gli oggetti sospesi. Daniele: direzione del combattimento giusta, camminata da rifare, abilità più vicine alla sensazione delle due scuole del guerriero di Metin, prossimo video di combattimento solo a 100.
- **24/12/2026**: repository preparato, contratti tra le parti, scelta del renderer, regole per Cloudflare (`docs/31`). Daniele: 2 agenti insieme per ora, repository pubblico, non si pubblica finché non lo dice lui.
