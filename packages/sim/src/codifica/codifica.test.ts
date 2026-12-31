import { describe, expect, it } from 'vitest';
import type { Comando, Evento, StatoGiocatore } from '@vaelora/protocol';
import { creaCaso } from '@vaelora/shared';
import { creaTrasportoRete } from '../rete.ts';
import { creaCodificatore, creaDecodificatore, creaGuardiano, creaRegolatore, leggiComando, MASSIMO_COMANDO, scriviComando } from './index.ts';

const oggetto = { uid: 'u1', id: 'spada', quanti: 1, piu: 3, rarita: 'raro' as const, livello: 5, incisioni: [{ tipo: 'vita', valore: 10 }] };
const stato: StatoGiocatore = {
  nome: 'Aria', classe: 'ninja', corpo: 'f', regno: 'umbrar', via: null, livello: 3, esp: 10, espPerSalire: 100, vita: 50.5, vitaMax: 80, mana: 3, manaMax: 9, attacco: 1, difesa: 2, critico: 0.05, velocita: 6.2,
  caratteristiche: { vit: 1, int: 0, for: 0, des: 2 }, puntiCaratteristica: 0, puntiAbilita: 1, aurei: 1234567, borsa: [null, oggetto, ...Array(178).fill(null)], indossato: { arma: oggetto }, pozioni: { vita: 5, mana: 5 },
  barra: ['a', null, null, null, null, null], abilita: [{ id: 'a', livello: 1, grado: null, prontaA: 1.5, ricarica: 5, mana: 10 }], schivate: { cariche: 2, massimo: 2, prossimaA: 0 }, catena: { uccisioni: 0, bonus: 0, scadeA: 0 },
};
// Record completo: se il contratto aggiunge un tipo e qui manca, il controllo dei tipi si ferma.
const comandi: { [K in Comando['t']]: Extract<Comando, { t: K }>[] } = {
  compagnia: [{ t: 'compagnia', op: 'k-c', azione: 'prepara', nome: 'Lupi del Nord', sigla: 'LUPI', testo: 'Sempre insieme', stendardo: [0, 1, 2, 3, 4, 5] }, { t: 'compagnia', op: 'k-c2', azione: 'vetrina', vetrina: { testo: 'Cerchiamo gente', stile: 'attiva', orario: 'sera', lingua: 'it', livello: 20 } }, { t: 'compagnia', op: 'k-c3', azione: 'vetrina', vetrina: null }, { t: 'compagnia', op: 'k-c4', azione: 'gradi', grado: 3, puo: ['invitare', 'annunci'], testo: 'Scout' }],
  titolo: [{ t: 'titolo', op: 'k-t', id: 'segugio' }, { t: 'titolo', op: 'k-u', id: null }],
  ignora: [{ t: 'ignora', op: 'k-i', nome: 'Brutto Ceffo', si: true }], segnala: [{ t: 'segnala', op: 'k-s', nome: 'Brutto Ceffo', perche: 'pubblicita' }],
  entra: [{ t: 'entra', nome: "D'Ombra È", classe: 'eclissario', corpo: 'm', regno: 'solenne', gettone: 'a'.repeat(32) }, { t: 'entra', nome: 'Leo99', classe: 'ninja', corpo: 'f', regno: 'umbrar' }],
  muovi: [{ t: 'muovi', n: 70000, dx: 1, dz: 0, x: -200.025, z: 12.5 }, { t: 'muovi', n: 0, dx: 0, dz: -1, x: 0, z: 0, salto: true }],
  mestiere: [{ t: 'mestiere', fai: 'lancia', cosa: 'verme' }, { t: 'mestiere', fai: 'tira', verso: -1.5 }, { t: 'mestiere', fai: 'tira', verso: null }, { t: 'mestiere', fai: 'colpo', n: 0, x: -0.25, y: 0.5 }, { t: 'mestiere', fai: 'smetti' }], lavoro: [{ t: 'lavoro', op: 'k-9', fai: 'cucina', lista: ['a', 'b'] }, { t: 'lavoro', op: 'k-8', fai: 'raffina', cosa: 'rame', n: 2 }],
  attacca: [{ t: 'attacca', n: 5, dir: 0 }, { t: 'attacca', n: 5, dir: Math.PI / 2, bersaglio: 300 }],
  abilita: [{ t: 'abilita', n: 6, id: 'taglio_di_luna', dir: -Math.PI / 2 }, { t: 'abilita', n: 6, id: 'x', dir: 0, bersaglio: 0, punto: { x: 1.5, z: -2 } }, { t: 'abilita', n: 7, id: 'freccia', dir: 0, carico: true }, { t: 'abilita', n: 8, id: 'freccia', dir: 0, punto: { x: 1, z: 2 }, carico: true }],
  schiva: [{ t: 'schiva', n: 9, dir: Math.PI }], bersaglio: [{ t: 'bersaglio', id: 4 }, { t: 'bersaglio', id: null }], raccogli: [{ t: 'raccogli', id: 4 }], interagisci: [{ t: 'interagisci', id: 4 }],
  pozione: [{ t: 'pozione', tipo: 'mana' }], indossa: [{ t: 'indossa', casella: 179 }], togli: [{ t: 'togli', posto: 'mano2' }], sposta: [{ t: 'sposta', da: 0, a: 9 }], butta: [{ t: 'butta', casella: 1, quanti: 2 }], blocca: [{ t: 'blocca', casella: 4, si: true }], ordina: [{ t: 'ordina' }],
  usa: [{ t: 'usa', op: 'k-4', casella: 3 }, { t: 'usa', op: 'k-5', casella: 3, su: 4, cere: [0, 2], abilita: 'taglio' }, { t: 'usa', op: 'k-7', casella: 3, su: 4, scelta: "velocità d'attacco %" }], rinnovo: [{ t: 'rinnovo', op: 'k-6', nuove: false }], dado: [{ t: 'dado', id: 5, scelta: 'vorrei' }],
  preset: [{ t: 'preset', op: 'k-p', azione: 'salva', quale: 0 }, { t: 'preset', op: 'k-q', azione: 'indossa', quale: 2 }], riacquista: [{ t: 'riacquista', op: 'k-7', uid: 'a1~b-2' }], magazzino: [{ t: 'magazzino', op: 'k-8', azione: 'deposita', da: 3 }, { t: 'magazzino', op: 'k-9', azione: 'sposta', da: 3, a: 134 }], barra: [{ t: 'barra', casella: 2, id: 'taglio' }, { t: 'barra', casella: 2, id: null }],
  guerra: [{ t: 'guerra', op: 'k-g', azione: 'partecipa' }],
  allenamento: [{ t: 'allenamento', op: 'k-l', azione: 'entra', via: 'via_arco' }, { t: 'allenamento', op: 'k-l2', azione: 'esci' }],
  cripta: [{ t: 'cripta', op: 'k-c', azione: 'apri' }, { t: 'cripta', op: 'k-c2', azione: 'premio', scelta: 2 }],
  villaggio: [{ t: 'villaggio', op: 'k-v', fai: 'carro', luogo: 'lago' }, { t: 'villaggio', op: 'k-v', fai: 'stelle' }, { t: 'villaggio', op: 'k-v', fai: 'fuochi', luogo: 'salice' }, { t: 'villaggio', op: 'k-v', fai: 'titolo', luogo: 'mano_larga' }],
  tingi: [{ t: 'tingi', op: 'k-9', id: 'notte' }, { t: 'tingi', op: 'k-9', id: null }],
  compra: [{ t: 'compra', op: 'k-1', negozio: 'fabbro', voce: 'spada', quanti: 1 }], vendi: [{ t: 'vendi', op: 'k-2', casella: 3, quanti: 1 }], potenzia: [{ t: 'potenzia', op: 'k-3', casella: 3, aiuti: ['sigillo'] }], veloce: [{ t: 'veloce', casella: 2, id: 'tonico_del_vento' }, { t: 'veloce', casella: 7, id: null }], autopozioni: [{ t: 'autopozioni', vita: 0.4, mana: 0 }], dividi: [{ t: 'dividi', casella: 3, quanti: 20 }], frammento: [{ t: 'frammento', op: 'k-e', azione: 'metti', casella: 3, quale: 1, frammento: 'frammento_eco_della_furia_1' }, { t: 'frammento', op: 'k-f', azione: 'fondi', frammento: 'frammento_eco_della_furia_1' }],
  ricerca: [{ t: 'ricerca', op: 'k-r' }], sella: [{ t: 'sella' }], gesto: [{ t: 'gesto', id: 'seduto' }, { t: 'gesto', id: 'ballo', con: 9 }], segnalibro: [{ t: 'segnalibro', op: 'k-u', azione: 'metti', quale: 2, nome: 'Tana dei lupi' }, { t: 'segnalibro', op: 'k-v', azione: 'vai', quale: 2 }], stalliere: [{ t: 'stalliere', op: 'k-s', fai: 'prestito' }, { t: 'stalliere', op: 'k-t', fai: 'nome', nome: 'Vento' }],
  modo: [{ t: 'modo', modo: 'libera' }], taschino: [{ t: 'taschino', op: 'k-t', azione: 'metti', da: 181 }, { t: 'taschino', op: 'k-u', azione: 'sposta', da: 0, a: 5 }], caratteristica: [{ t: 'caratteristica', quale: 'for' }], impara: [{ t: 'impara', abilita: 'x' }], via: [{ t: 'via', id: 'y' }, { t: 'via', id: 'y', op: 'k-10' }], variante: [{ t: 'variante', op: 'k-11', abilita: 'x', quale: 1 }],
  gruppo: [{ t: 'gruppo', azione: 'ruolo', ruolo: 'lama' }, { t: 'gruppo', azione: 'ruolo', ruolo: null }, { t: 'gruppo', azione: 'invita', chi: 9 }, { t: 'gruppo', azione: 'modo', modo: 'equa' }, { t: 'gruppo', azione: 'esci' }, { t: 'gruppo', azione: 'richiamo' }], cerca: [{ t: 'cerca', azione: 'elenco' }, { t: 'cerca', azione: 'annuncia', testo: 'Covi insieme!', attivita: 'covi', da: 10, a: 20, ruolo: 'cura', aperto: true }, { t: 'cerca', azione: 'chiedi', chi: 9 }], rialzati: [{ t: 'rialzati', dove: 'qui' }], rialza: [{ t: 'rialza', chi: 9 }], missione: [{ t: 'missione', op: 'k-12', id: 'caccia_1', azione: 'prendi' }, { t: 'missione', op: 'k-13', id: 'caccia_25', azione: 'consegna', scelta: 'arma' }], azzera: [{ t: 'azzera', op: 'k-15' }], azzera_abilita: [{ t: 'azzera_abilita', op: 'k-16' }], duello: [{ t: 'duello', azione: 'proponi', chi: 9, scommessa: 500 }, { t: 'duello', azione: 'resa' }], scambio: [{ t: 'scambio', azione: 'chiedi', chi: 9 }, { t: 'scambio', azione: 'metti', casella: 4, quanti: 3 }, { t: 'scambio', azione: 'togli', uid: 'a1~b-2' }, { t: 'scambio', azione: 'aurei', aurei: 0 }, { t: 'scambio', azione: 'conferma', versione: 7 }], saggio: [{ t: 'saggio', op: 'k-14', azione: 'libri', caselle: [3, 3, 9], abilita: 'ruota_tempesta' }],
  chat: [{ t: 'chat', canale: 'vicini', testo: 'ciao, è bello qui 🙂' }, { t: 'chat', canale: 'privato', testo: 'ci sei?', a: "D'Ombra È" }, { t: 'chat', canale: 'commercio', testo: 'vendo [Spada]', mostra: { cosa: 'oggetto', uid: 'a1~b-2' } }, { t: 'chat', canale: 'gruppo', testo: '[Lupo]', mostra: { cosa: 'mostro', chi: 9 } }], osserva: [{ t: 'osserva', chi: 9 }], richieste: [{ t: 'richieste', cosa: 'sussurri', da: 'amici' }], assente: [{ t: 'assente', si: true }],
  mercato: [{ t: 'mercato', op: 'a:3', azione: 'cerca', id: ['spada_5', 'spada_10'], tipo: 'arma', livelloMin: 5, piuMin: 3, prezzoMax: 9000, incisioni: [{ tipo: 'critico %', valore: 2.5 }], ordine: 'prezzo', pagina: 1 }, { t: 'mercato', op: 'a:4', azione: 'compra', di: 'Leo99', uid: 'x-1', prezzo: 500 }],
  posta: [{ t: 'posta', op: 'l:1', azione: 'leggi' }, { t: 'posta', op: 'l:2', azione: 'scrivi', a: 'Bruno', testo: 'Ci vediamo al ponte', aurei: 100, casella: 3, quanti: 2 }, { t: 'posta', op: 'l:3', azione: 'prendi', n: 4 }],
  aste: [{ t: 'aste', op: 'a:8', azione: 'aste', id: ['spada_5'], tipo: 'arma', incisioni: [{ tipo: 'critico %', valore: 2.5 }], ordine: 'finisce', pagina: 1 }, { t: 'aste', op: 'a:9', azione: 'ordina', cosa: 'scheggia_mistica', quanti: 50, prezzo: 400 }, { t: 'aste', op: 'a:10', azione: 'metti', casella: 4, quanti: 1, prezzo: 1000, subito: 5000 }, { t: 'aste', op: 'a:11', azione: 'offri', n: 7, prezzo: 1050 }],
  famiglio: [{ t: 'famiglio', op: 'a:5', azione: 'fondi', uid: 'x-1', altro: 'x-2', aspetto: 'x-1' }, { t: 'famiglio', op: 'a:6', azione: 'nome', uid: 'x-1', nome: 'Nebbia' }, { t: 'famiglio', op: 'a:7', azione: 'blocca', uid: 'x-1', si: true }],
  bancarella: [{ t: 'bancarella', op: 'a:1', azione: 'apri', scritta: 'Spade e libri', banco: 0, colore: 3, merce: [{ casella: 4, quanti: 2, prezzo: 1200 }] }, { t: 'bancarella', op: 'a:2', azione: 'compra', chi: 9, uid: 'x-1', prezzo: 500 }],
  amico: [{ t: 'amico', azione: 'chiedi', chi: 9 }, { t: 'amico', azione: 'togli', nome: 'Leo99' }, { t: 'amico', azione: 'nota', nome: 'Leo99', nota: 'cura bene' }, { t: 'amico', azione: 'nota', nome: 'Leo99', nota: '' }], eco: [{ t: 'eco', ms: 123456 }],
};
const eventi: { [K in Evento['t']]: Extract<Evento, { t: K }>[] } = {
  compagnia: [{ t: 'compagnia', n: 7, mia: null, carta: null, inviti: [{ genere: 'entra', id: 3, da: 'Bruno', sigla: 'LUPI', stendardo: [0, 1, 2, 3, 4, 5], nome: 'Lupi del Nord', motto: '', quanti: 4, scade: 9 }], nuovo: 3 }],
  benvenuto: [{ t: 'benvenuto', io: 1, ora: 0, mappa: 'valle_lumeria', seme: 4294967295, stato }],
  appare: [{ t: 'appare', e: { id: 7, tipo: 'mostro', modello: 'lupo', nome: 'Lupo', livello: 2, x: 10, z: -10, dir: 0, vita: 50, vitaMax: 100, rarita: 'fine', ostile: true } }],
  foto: [{ t: 'foto', ora: 12.35, n: 42, righe: [{ id: 7, x: 10.5, z: -10, dir: 0, azione: 'corre', vita: 0.5 }, { id: 900, x: -255.975, z: 200, dir: Math.PI / 2, azione: 'morto', vita: 0 }] }],
  colpo: [{ t: 'colpo', da: 1, a: 7, danno: 14, critico: true, tipo: 'normale', vita: 0, mossa: 'taglio', spinta: 1.5, pieno: 420 }, { t: 'colpo', da: 1, a: 7, danno: 12345, critico: true, tipo: 'abilita', vita: 38, mossa: 'taglio', spinta: 1.5 }, { t: 'colpo', da: 1, a: 7, danno: 5, critico: false, tipo: 'abilita', vita: 3, spinta: -3 }, { t: 'colpo', da: 1, a: 7, danno: 5, critico: false, tipo: 'abilita', vita: 3, spinta: -1.25 }, { t: 'colpo', da: 7, a: 1, danno: 0, critico: false, tipo: 'mancato', vita: 5 }, { t: 'colpo', da: 1, a: 7, danno: 0, critico: false, tipo: 'mancato', vita: 5, mossa: 'taglio', parato: true }],
  mossa: [{ t: 'mossa', chi: 7, mossa: 'taglio', dir: 0, durata: 0.6, impatti: [0.2, 0.45], punto: { x: 1, z: 2 }, bersaglio: 1 }, { t: 'mossa', chi: 1, mossa: 'morso', dir: 0, durata: 1, impatti: [] }, { t: 'mossa', chi: 1, mossa: 'lame', dir: 0, durata: 1, impatti: [0.3], punto: { x: 1, z: 2 }, resta: 4.5 }, { t: 'mossa', chi: 1, mossa: 'lame', dir: 0, durata: 1, impatti: [], resta: 0 }, { t: 'mossa', chi: 1, mossa: 'lame', dir: 0, durata: 1, impatti: [], punto: { x: 1, z: 2 }, resta: 2, grado: 'S' }, { t: 'mossa', chi: 1, mossa: 'lame', dir: 0, durata: 1, impatti: [], grado: 'C' }],
  pericolo: ([{ tipo: 'cerchio', raggio: 3 }, { tipo: 'anello', interno: 2, raggio: 6 }, { tipo: 'cono', raggio: 5, angolo: 1.5 }, { tipo: 'linea', lunghezza: 12, larghezza: 2 }] as const).map((forma, id) => ({ t: 'pericolo' as const, id, chi: 7, forma, x: 1, z: 2, dir: Math.PI / 2, durata: 1.2 })),
  sparisce: (['lontano', 'morto', 'raccolto', 'uscito'] as const).map((motivo) => ({ t: 'sparisce' as const, id: 7, motivo })),
  effetto: [{ t: 'effetto', su: 7, id: 'veleno', durata: 1800, attivo: true }, { t: 'effetto', su: 7, id: 'veleno', durata: 0, attivo: false }, { t: 'effetto', su: 7, id: 'segno', durata: 4, attivo: true, grado: 'B' }, { t: 'effetto', su: 7, id: 'lettura', durata: 0, attivo: false, grado: 'A', riuscito: false }, { t: 'effetto', su: 7, id: 'lettura', durata: 0, attivo: false, riuscito: true }],
  caduto: [{ t: 'caduto', chi: 7, da: 1 }], rialzato: [{ t: 'rialzato', chi: 1, x: 0, z: 6 }], esperienza: [{ t: 'esperienza', quanta: 120, base: 100, bonusGruppo: 0.1, affiatamento: 0.05, catena: 0.02 }, { t: 'esperienza', quanta: 150, base: 100, bonusGruppo: 0, affiatamento: 0, catena: 0, riposo: 50 }], livello: [{ t: 'livello', chi: 1, livello: 4 }],
  pietra: [{ t: 'pietra', fase: 'ondata', id: 9, x: 35, z: -110, livello: 5, tra: 3, ondata: 2 }], stato: [{ t: 'stato', stato: { vita: 12, borsa: stato.borsa } }, { t: 'stato', stato: { mana: 1.25, fama: 3 } }, { t: 'stato', stato: { magazzino: [null, null, oggetto, null], venduti: [{ oggetto, aurei: 30 }] } }],
  dado: [{ t: 'dado', id: 12, oggetto, finoA: 40.5, serve: true }], dado_esito: [{ t: 'dado_esito', id: 12, oggetto, tiri: [{ chi: 1, nome: 'Aria', scelta: 'serve', tiro: 77 }], vince: null }],
  gesto: [{ t: 'gesto', chi: 3, id: 'saluto' }, { t: 'gesto', chi: 3, id: 'ballo', con: 4 }], gesto_invito: [{ t: 'gesto_invito', da: 3, nome: 'Aria', id: 'ballo' }],
  ricerca_gruppo: [{ t: 'ricerca_gruppo', annunci: [{ capo: 3, nome: 'Aria', livello: 12, testo: 'Covi insieme', attivita: 'covi', da: 10, a: 20, ruolo: null, aperto: true, membri: 2, dist: 40 }], attesa: 'covi', insieme: 2 }],
  gruppo: [{ t: 'gruppo', gruppo: null, richiamo: { nome: 'Aria', finoA: 90 } }, { t: 'gruppo', gruppo: null, chiede: { da: 4, nome: 'Leo', livello: 9, classe: 'ninja' } }, { t: 'gruppo', gruppo: null, invito: { da: 2, nome: 'Bruno' } }, { t: 'gruppo', gruppo: { capo: 1, modo: 'equa', bonusEsp: 0.1, affiatamento: 0.2, membri: [{ id: 1, nome: 'Aria', classe: 'ninja', livello: 3, vita: 1, mana: 1, x: 0, z: 0, vicino: true }] } }],
  esito: [{ t: 'esito', op: 'k-3', ok: false, motivo: 'fallito', dati: { piu: 2 } }], mestiere: [{ t: 'mestiere', chi: 1, fa: 'scava', dove: 7, scavo: { n: 0, su: 5, x: 0.1, y: -0.3, da: 1, a: 2.5, precisi: 0 } }, { t: 'mestiere', chi: 2, fa: null, fine: { preso: { cosa: 'rame', quanti: 5 } } }], duello: [{ t: 'duello', duello: null, invito: { da: 2, nome: 'Bruno', livello: 15, scommessa: 100 } }, { t: 'duello', duello: { a: { id: 1, nome: 'Aria', vinti: 1 }, b: { id: 2, nome: 'Bruno', vinti: 0 }, fase: 'pronti', round: 2, scommessa: 100, x: 1, z: 2, iniziaA: 12.5 } }], scambio: [{ t: 'scambio', scambio: null, invito: { da: 2, nome: 'Bruno' } }, { t: 'scambio', scambio: null, fine: 'annullato', motivo: 'scambio.uscito' }, { t: 'scambio', scambio: { versione: 3, con: { id: 2, nome: 'Bruno', livello: 15 }, io: { caselle: [oggetto, null], aurei: 5, pronto: true, conferma: false }, altro: { caselle: [null, null], aurei: 0, pronto: false, conferma: false }, attesa: 2.5, tolti: [oggetto] } }], correggi: [{ t: 'correggi', n: 5, x: 1.5, z: -3 }], chat: [{ t: 'chat', canale: 'regno', da: 'Aria', testo: 'è <b>', ora: 1.5 }],
  amici: [{ t: 'amici', amici: [{ nome: 'Leo99', stato: 'collegato', id: 9, livello: 12, classe: 'ninja', mappa: 'valle_lumeria', x: 3, z: -4 }, { nome: 'Bruno', nota: 'x', stato: 'scollegato' }] }, { t: 'amici', invito: { da: 2, nome: 'Bruno', livello: 7 } }],
  guerra: [{ t: 'guerra', tua: 1, invito: { fase: 'aperta', inizio: 600, chiude: 540, iscritti: 12, minimo: 10, iscritto: true, puo: true } }, { t: 'guerra', fatto: { cosa: 'presa', torre: 2, squadra: 0 } }],
  sala: [{ t: 'sala', stanze: ['salone', 'forgia'] }],
  allenamento: [{ t: 'allenamento', attivo: true, finoA: 190, arrivato: true, manichini: [7, 8], centro: { x: 21, z: -25, raggio: 11 }, via: 'via_arco' }, { t: 'allenamento', attivo: false, perche: 'tempo' }],
  cripta: [{ t: 'cripta', stato: { sala: 1, aperte: 1, finoA: 2400, capo: 7, scudo: { colpi: 4, su: 10 } } }, { t: 'cripta', premio: null }],
  famiglio: [{ t: 'famiglio', chi: 3, fa: 'raccoglie', x: 4, z: -2 }, { t: 'famiglio', chi: 3, fa: 'schiude', specie: 'riccio' }], segnalati: [{ t: 'segnalati', cose: [{ cosa: 'pietra', x: 10, z: -20, nome: 'Pietra' }, { cosa: 'vena', x: 3, z: 4 }] }],
  bancarella: [{ t: 'bancarella', id: 9, di: 'Leo99', scritta: 'Spade e libri', merce: [{ oggetto, prezzo: 1200 }] }, { t: 'bancarella', id: 9, di: 'Leo99', scritta: 'Spade e libri' }],
  osservato: [{ t: 'osservato', chi: 9, nome: 'Leo99', classe: 'ninja', corpo: 'f', regno: 'umbrar', livello: 12, via: null, fama: 0, indossato: { arma: oggetto } }],
  annuncio: [{ t: 'annuncio', chiave: 'x.y', valori: { n: 1 } }], eco: [{ t: 'eco', ms: 99, ora: 3.05 }],
};

/** uguali a meno dell'arrotondamento dichiarato (2,5 cm, 1/256 di giro nelle foto) */
function simili(a: unknown, b: unknown, via = '') {
  if (typeof b === 'number') return expect(Math.abs((a as number) - b), via).toBeLessThanOrEqual(0.0131);
  if (b && typeof b === 'object') { expect(Object.keys(a as object).sort(), via).toEqual(Object.keys(b).sort()); for (const k of Object.keys(b)) simili((a as any)[k], (b as any)[k], `${via}.${k}`); return; }
  expect(a, via).toBe(b);
}

describe('comandi', () => {
  for (const c of Object.values(comandi).flat()) it(`andata e ritorno: ${JSON.stringify(c).slice(0, 70)}`, () => { const r = leggiComando(scriviComando(c)); expect(r).not.toBeNull(); simili(r, c); });
  it('i frequenti sono piccoli', () => { expect(scriviComando(comandi.muovi[0]).length).toBeLessThanOrEqual(10); expect(scriviComando(comandi.attacca[1]).length).toBeLessThanOrEqual(6); });
  it('scarta i comandi truccati', () => {
    const j = (o: unknown) => { const t = new TextEncoder().encode(typeof o === 'string' ? o : JSON.stringify(o)), b = [0]; let n = t.length; while (n > 127) { b.push((n % 128) | 128); n = Math.floor(n / 128); } b.push(n); return new Uint8Array([...b, ...t]); };
    for (const o of ['', '{', 'null', '[]', '"x"', { t: 'boh' }, { t: '__proto__' }, { t: 'constructor' }, { t: 'indossa' }, { t: 'indossa', casella: -1 }, { t: 'indossa', casella: 1.5 }, { t: 'indossa', casella: '1' }, { t: 'butta', casella: 1, quanti: -5 }, { t: 'butta', casella: 1, quanti: 1e300 },
      { t: 'vendi', op: 'x'.repeat(65), casella: 1, quanti: 1 }, { t: 'potenzia', op: 'a', casella: 1, aiuti: Array(9).fill('a') }, { t: 'potenzia', op: 'a', casella: 1, aiuti: 'a' }, { t: 'entra', nome: '<b>x</b>', classe: 'ninja', corpo: 'f', regno: 'umbrar' }, { t: 'entra', nome: 'Aria', classe: 'mago', corpo: 'f', regno: 'umbrar' },
      { t: 'entra', nome: 'Aria', classe: 'ninja', corpo: 'f', regno: 'umbrar', gettone: 'corto' }, { t: 'chat', canale: 'vicini', testo: '\u202e\u0000 ' }, { t: 'chat', canale: 'vicini', testo: 'x'.repeat(201) }, { t: 'muovi', n: 1, dx: 50, dz: 0, x: 0, z: 0 }, { t: 'bersaglio' }]) expect(leggiComando(j(o)), JSON.stringify(o)).toBeNull();
    expect(leggiComando(j({ t: 'raccogli', id: 3, trucco: 1 }))).toEqual({ t: 'raccogli', id: 3 });
    const nato = { t: 'entra', nome: 'Aria', classe: 'ninja', corpo: 'f', regno: 'umbrar' }; expect(leggiComando(j({ ...nato, fattezze: { volto: 4, capelli: 3, tinta: '2', pelle: -1, naso: 1 } }))).toEqual({ ...nato, fattezze: { volto: 4 } }); expect((leggiComando(j({ ...nato, fattezze: { volto: 9 } })) as any).fattezze).toBeUndefined(); expect(leggiComando(j({ ...nato, fattezze: 3 }))).toBeNull();
    expect(leggiComando(new Uint8Array(MASSIMO_COMANDO + 1))).toBeNull();
    expect(leggiComando(new Uint8Array([...scriviComando(comandi.attacca[0]), 1]))).toBeNull();
    const veloce = leggiComando(new Uint8Array([1, 1, 127, 127, 0, 0, 0, 0])) as Extract<Comando, { t: 'muovi' }>;
    expect(Math.hypot(veloce.dx, veloce.dz)).toBeLessThanOrEqual(1.0001);
  });
  it('30.000 pacchetti a caso o rovinati: mai un errore, mai numeri non finiti', () => {
    const c = creaCaso(7), buoni = Object.values(comandi).flat().map(scriviComando);
    const finiti = (o: unknown): void => { if (typeof o === 'number') expect(Number.isFinite(o)).toBe(true); else if (o && typeof o === 'object') Object.values(o).forEach(finiti); };
    for (let i = 0; i < 30000; i++) {
      let b: Uint8Array;
      if (i % 2) b = Uint8Array.from({ length: c.intero(0, 40) }, () => c.intero(0, 255)); else { b = c.scegli(buoni).slice(); b[c.intero(0, b.length - 1)] = c.intero(0, 255); if (c.prova(0.3)) b = b.slice(0, c.intero(0, b.length)); }
      finiti(leggiComando(b));
    }
  });
});

describe('eventi', () => {
  it('andata e ritorno di tutti i tipi, in un solo pacchetto e nell\'ordine giusto', () => {
    const tutti = Object.values(eventi).flat(), scrivi = creaCodificatore(), leggi = creaDecodificatore();
    for (let giro = 0; giro < 2; giro++) { const r = leggi(scrivi(tutti)); expect(r.map((e) => e.t)).toEqual(tutti.map((e) => e.t)); }
    const s2 = creaCodificatore(), l2 = creaDecodificatore(); l2(s2(eventi.appare));
    for (const e of tutti) { const r = l2(s2([e])); expect(r.length).toBe(1); simili(r[0], e, e.t); if (e.t === 'appare' || e.t === 'sparisce') l2(s2([{ t: 'sparisce', id: 7, motivo: 'lontano' }])); }
  });
  it('una fotografia con 15 presenze che corrono sta in meno di 120 byte', () => {
    const scrivi = creaCodificatore(), leggi = creaDecodificatore();
    const righe = (k: number) => Array.from({ length: 15 }, (_, i) => ({ id: 100 + i, x: i * 3 + k * 0.6, z: -i + k * 0.1, dir: 1.2, azione: 'corre' as const, vita: 1 }));
    leggi(scrivi([{ t: 'foto', ora: 1, n: 1, righe: righe(0) }]));
    for (let k = 1; k < 50; k++) { const b = scrivi([{ t: 'foto', ora: 1 + k / 10, n: 1, righe: righe(k) }]); expect(b.length).toBeLessThan(120); const f = leggi(b)[0] as Extract<Evento, { t: 'foto' }>; f.righe.forEach((r, i) => { expect(Math.abs(r.x - righe(k)[i].x)).toBeLessThan(0.0131); expect(r.azione).toBe('corre'); }); }
  });
  it('chi ha un filo di vita non sembra morto', () => { const r = creaDecodificatore()(creaCodificatore()([{ t: 'foto', ora: 0, n: 0, righe: [{ id: 1, x: 0, z: 0, dir: 0, azione: 'fermo', vita: 0.0001 }] }, { t: 'colpo', da: 2, a: 1, danno: 5, critico: false, tipo: 'normale', vita: 0.2 }])); expect((r[0] as any).righe[0].vita).toBeGreaterThan(0); expect((r[1] as any).vita).toBe(1); });
  it('un pacchetto troncato lancia (il client si ricollega) invece di inventare', () => { const b = creaCodificatore()(eventi.colpo); expect(() => creaDecodificatore()(b.slice(0, b.length - 3))).toThrow(); });
});

describe('versione', () => {
  it('un server che parla un altro formato: dopo tre pacchetti illeggibili si smette, con il motivo giusto', async () => {
    const g = globalThis as any, Vero = g.WebSocket; let aperti = 0;
    g.WebSocket = class { readyState = 1; onopen?: () => void; onmessage?: (m: { data: unknown }) => void; constructor() { aperti++; queueMicrotask(() => { this.onopen?.(); const s = creaCodificatore(); this.onmessage?.({ data: s(eventi.benvenuto) }); this.onmessage?.({ data: new Uint8Array([9, 1, 2]) }); }); } send() {} close() {} };
    try {
      const stati: string[] = [], note: string[] = [], r = creaTrasportoRete('ws://finto', { gettone: 'a'.repeat(32), stato: (s, m) => stati.push(m ? `${s}:${m}` : s) }); r.allaRicezione((e) => { if (e.t === 'annuncio') note.push(e.chiave); });
      for (let i = 0; i < 100 && stati.at(-1) !== 'chiuso:versione'; i++) await new Promise((s) => setTimeout(s, 20));
      expect(stati.at(-1)).toBe('chiuso:versione'); expect(note.at(-1)).toBe('rete.chiusa.versione'); await new Promise((s) => setTimeout(s, 100)); expect(aperti).toBe(3);
    } finally { g.WebSocket = Vero; }
  });
});

describe('regole di risparmio', () => {
  it('muovi: solo se cambia o ogni 500 ms, mai oltre 10 al secondo, la fermata parte sempre', async () => {
    let ora = 0; const usciti: { ms: number; c: Comando }[] = [];
    const veri = [globalThis.setTimeout, globalThis.clearTimeout], attese = new Map<number, { a: number; f: () => void }>(); let k = 0;
    (globalThis as any).setTimeout = (f: () => void, ms: number) => { attese.set(++k, { a: ora + ms, f }); return k; }; (globalThis as any).clearTimeout = (i: number) => attese.delete(i);
    try {
      const r = creaRegolatore((c) => usciti.push({ ms: ora, c }), () => ora);
      const passa = (n: number, d: (ms: number) => [number, number]) => { for (const fine = ora + n; ora < fine; ora += 16) { for (const [i, t] of [...attese]) if (t.a <= ora) { attese.delete(i); t.f(); } const [dx, dz] = d(ora); r.invia({ t: 'muovi', n: ora, dx, dz, x: 0, z: 0 }); } };
      passa(1000, () => [0, 0]); expect(usciti.length).toBe(0);
      passa(3000, () => [1, 0]); expect(usciti.length).toBeGreaterThanOrEqual(6); expect(usciti.length).toBeLessThanOrEqual(7);
      usciti.length = 0; passa(2000, (ms) => [Math.sin(ms / 100), Math.cos(ms / 100)]); expect(usciti.length).toBeLessThanOrEqual(21); expect(usciti.length).toBeGreaterThan(15);
      usciti.length = 0; passa(300, () => [0, 0]); expect(usciti.at(-1)!.c).toMatchObject({ dx: 0, dz: 0 }); const n = usciti.length; passa(3000, () => [0, 0]); expect(usciti.length).toBe(n);
    } finally { [globalThis.setTimeout, globalThis.clearTimeout] = veri as [typeof setTimeout, typeof clearTimeout]; }
  });
  it('si salva subito per esiti, livelli e oggetti rari, non per il resto', () => {
    const g = creaGuardiano(); expect(g(eventi.benvenuto, 1)).toBe(false); expect(g([{ t: 'stato', stato: { mana: 1 } }], 1)).toBe(false); expect(g([{ t: 'stato', stato: { borsa: [oggetto, oggetto] } }], 1)).toBe(true);
    expect(g([{ t: 'livello', chi: 2, livello: 4 }], 1)).toBe(false); expect(g(eventi.livello, 1)).toBe(true); expect(g(eventi.esito, 1)).toBe(true); expect(g([{ t: 'esito', op: 'a', ok: false, motivo: 'pochi' }], 1)).toBe(false);
  });
});
