// Il palco della creazione da solo, senza mondo e senza server: per guardarlo in fretta e per scattare le quattro classi della pagina principale (tools/sito/foto.mjs).
import { Corpi } from '../src/gioco/corpi.ts';
import { preparaCaricatore } from '../src/grafica/carica.ts';
import { Motore } from '../src/grafica/motore.ts';
import { LIVELLI } from '../src/grafica/qualita.ts';
import * as personaggi from '../src/personaggi/index.ts';
import { creaPalco } from '../src/sito/palco.ts';
const motore = new Motore(document.querySelector('#scena')!, 'alta'); motore.adattiva = false; preparaCaricatore(motore.renderer, LIVELLI.alta.anisotropia); const corpi = new Corpi(personaggi as never, true);
void creaPalco({ motore, corpi, manuale: true }).then((palco) => Object.assign(window, { PALCO: palco, MOTORE: motore, CORPI: corpi }));
