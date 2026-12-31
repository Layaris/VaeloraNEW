import * as THREE from 'three';
import type { Azione, Classe, Fattezze, Trasporto } from '@vaelora/protocol';
import { DATI_LUMERIA, dalLago, LAGO, mappaCripta, PERSONE_BORGO, zonaDi } from '@vaelora/mappe';
import type { TrasportoRete } from '../../../packages/sim/src/rete.ts';
import type { AzioneGioco } from './contratti.ts';
import { mappaViva } from './cripta/passaggio.ts';
import { creaPassaggi } from './guerra/passaggio.ts';
import { avversario, haFiaccola, miaSquadra } from './guerra/squadra.ts';
import { Motore } from './grafica/motore.ts';
import { caricaModello, lascia, preparaCaricatore, trattieni } from './grafica/carica.ts';
import { qualitaIniziale, LIVELLI, type Qualita } from './grafica/qualita.ts';
import { CameraGioco } from './gioco/camera.ts';
import { calma } from './interfaccia/calma.ts';
import { coloriRegno } from './effetti/grado.ts';
import { nuovoMoto, passoMoto, terrenoDi, PASSO_MOTO, SCHIVATA_T, CORSA, type Voglia } from './gioco/movimento.ts';
import { Azioni } from './gioco/azioni.ts';
import { daLontano, portataArma } from './gioco/portata.ts';
import { sfidabile } from './gioco/ostili.ts';
import { daScaldare } from './personaggi/passaggio.ts';
import { annotaSuoni } from './audio/annota.ts';
import { passoSu } from './audio/passi.ts';
import { SuoniLuoghi } from './gioco/suoni-luoghi.ts';
import { ToccoScena } from './gioco/tocco-scena.ts';
import { collegaComandi } from './comandi/tastiera.ts';
import { COLORI, Effetti, type Autore } from './effetti/abilita.ts';
import { MOSSE } from './personaggi/mosse-guerriero.ts';
import { EnergiaCorpo } from './effetti/corpo.ts';
import { Potenziamenti } from './effetti/potenziamento.ts';
import { Ritratti } from './gioco/ritratto.ts';
import { Corpi } from './gioco/corpi.ts';
import { Morbido, Passato, passoAvanti, Peso, Scarto } from './gioco/continuo.ts';
import { PietraMistica, TINTE } from './effetti/pietra.ts';
import { Regista } from './gioco/regista.ts';
import { AL_CHIUSO } from './gioco/fusa.ts';
import { provini } from './gioco/provini.ts';
import { apriFila, dopo } from './grafica/dopo.ts';
import { posaPronta, rendiPigro } from './grafica/pigro.ts';
import { Bersagli, PORTATA } from './gioco/bersagli.ts';
import { creaTrasportoAPassi, Partita } from './gioco/partita.ts';
import { vestiRegno } from './personaggi/regno.ts';
import { AltroGiocatore, Comparse, manichino, Presenza } from './gioco/altri.ts';
import { FOLLA, Folla } from './personaggi/folla.ts';
import mappe from '../../../dati/mappe.json';
import regole from '../../../dati/regole.json';
import { calpesta } from './mondo/pesta.ts';
import { mondoProvvisorio, PersonaggioProvvisorio } from './gioco/provvisorio.ts';

const parametri = new URLSearchParams(location.search);
// inquadratura uguale alla bozza del villaggio di Daniele (riferimenti/LEGGIMI-riferimenti.md)
if (parametri.get('cam') === 'bozza-villaggio') for (const [k, v] of Object.entries({ pos: '0,6', dir: '3.1416', giro: '3.1416', alza: '0.052', dist: '6.5', campo: '52', sguardo: '2.05', ferma: '20', qualita: 'alta' })) if (!parametri.has(k)) parametri.set(k, v);
const numero = (k: string, d: number) => (parametri.has(k) ? +parametri.get(k)! : d);
const barra = document.querySelector<HTMLElement>('#caricamento b')!, schermo = document.querySelector<HTMLElement>('#caricamento')!;
const avanza = (f: number) => { barra.style.transform = `scaleX(${f})`; };
const W = window as unknown as { PRONTO?: boolean; PASSO?: (dt: number) => void; MISURE?: () => unknown; VAELORA?: unknown };

/** Le parti fatte da altri si caricano se ci sono: il gioco parte comunque. */
const parti = { ...import.meta.glob('./mondo/index.ts'), ...import.meta.glob('./personaggi/{index,paesani}.ts'), ...import.meta.glob('./interfaccia/index.ts'), ...import.meta.glob('./audio/index.ts') };
const motori = import.meta.glob(['../../../packages/sim/src/locale.ts', '../../../packages/sim/src/rete.ts', '../../../packages/sim/src/index.ts']);
const motoreDi = (nome: string) => motori[`../../../packages/sim/src/${nome}.ts`] as (() => Promise<any>) | undefined;
async function parte<T>(nome: string): Promise<T | null> { const f = parti[`./${nome}/index.ts`]; return f ? ((await f()) as T) : null; }

const LUNARE = new THREE.Color(0.26, 0.34, 0.52);
async function avvia() {
  const qualita = (parametri.get('qualita') as Qualita) ?? qualitaIniziale();
  const motore = new Motore(document.querySelector('#scena')!, qualita); const { scena, camera, renderer } = motore; const livello = LIVELLI[qualita];
  let corpiQui: Corpi | null = null, ecco: (c: Corpi) => void = () => {}; const corpiPronti = new Promise<Corpi>((f) => { ecco = f; });
  // in rete si entra dal proprio conto mentre il mondo si carica; con ?nome= si salta (prove)
  /** ?gioca: si arriva dalla pagina principale (src/sito), e il server sta dietro allo stesso indirizzo */ const gioca = parametri.has('gioca'), rete = parametri.get('rete') ?? (gioca ? `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/zona` : null), dito = parametri.has('tocco') || matchMedia('(pointer: coarse)').matches, opzioni: Omit<Parameters<typeof import('./interfaccia/accesso/ingresso.ts').creaIngresso>[1], 'rete'> = { tocco: dito, specchio: async (quadro) => (await import('./gioco/specchio.ts')).creaSpecchio(quadro, await corpiPronti), corpoPronto: (c, s) => !!corpiQui?.suo(c, s), fuoco: parametri.get('fuoco') === '0' ? undefined : async (segna, lento) => (await import('./gioco/al-fuoco.ts')).creaAlFuoco({ motore, corpi: await corpiPronti, segna, lento: parametri.has('fuoco') ? undefined : lento }) };
  const ingresso = !rete || parametri.has('nome') ? null : gioca ? import('./sito/soglia.ts').then((m) => m.collega({ palco: async () => (await import('./sito/palco.ts')).creaPalco({ motore, corpi: await corpiPronti }), fuoco: opzioni })) : import('./interfaccia/accesso/ingresso.ts').then((m) => m.creaIngresso(document.body, { rete, ...opzioni }));
  preparaCaricatore(renderer, livello.anisotropia); avanza(0.05);
  /** ?mappa=cripta: l'interno della Cripta da solo, per guardarlo. Chi gioca ci arriva dalla porta, con le regole */ const sotto = parametri.get('mappa') === 'cripta', viva = mappaViva(sotto ? 'cripta_lumeria' : 'valle_lumeria'), { mappa } = viva; // una mappa sola per tutti: nella Cripta cambia contenuto
  if (sotto) Object.assign(mappa, mappaCripta(parametri.get('chiuse')?.split(',')));
  /** sottoterra niente foglie: il vento alza scaglie d'osso e di pietra, e gli scheletri si leggono */ const alChiuso = (si: boolean) => { AL_CHIUSO.value = si ? 1 : 0; if (si) { COLORI.foglia.setRGB(0.46, 0.41, 0.33); COLORI.fogliaSecca.setRGB(0.30, 0.26, 0.21); } else { COLORI.foglia.setRGB(0.32, 0.36, 0.09); COLORI.fogliaSecca.setRGB(0.62, 0.33, 0.08); } }; alChiuso(sotto);

  const [mMondo, mPers] = await Promise.all([parte<any>('mondo'), parte<any>('personaggi')]);
  // un corpo per classe: si scarica quando serve, e chi non ha ancora il suo usa quello del Guerriero. Prima del mondo: chi sceglie il personaggio al fuoco non aspetta la valle
  const corpi = new Corpi(mPers, qualita !== 'bassa'); corpiQui = corpi; ecco(corpi);
  let mondo: ReturnType<typeof mondoProvvisorio>; let eroe: any;
  try { mondo = mMondo ? await mMondo[sotto ? 'creaCripta' : 'creaMondo'](scena, { qualita, renderer, chiuse: parametri.get('chiuse')?.split(','), avanzamento: (f: number) => avanza(0.05 + f * 0.6), da: (([x, z]) => ({ x, z }))((new URLSearchParams(location.search).get('pos') ?? `${DATI_LUMERIA.nascita.x},${DATI_LUMERIA.nascita.z}`).split(',').map(Number)) }) : mondoProvvisorio(scena, mappa); }
  catch (e) { console.error('mondo', e); mondo = mondoProvvisorio(scena, mappa); }
  const crea = (classe?: string, corpo?: string, viso?: Fattezze) => (corpi.pronto(classe, corpo, viso) ?? new PersonaggioProvvisorio()) as any; /** ?viso=volto,capelli,tinta,pelle */ const visoDiProva = parametri.get('viso')?.split(',').map(Number); let mio: { classe: string; corpo: string; fattezze?: Fattezze } = { classe: parametri.get('classe') ?? 'guerriero', corpo: parametri.get('corpo') ?? 'm', ...(visoDiProva && { fattezze: { volto: visoDiProva[0], capelli: visoDiProva[1], tinta: visoDiProva[2], pelle: visoDiProva[3] } }) };
  // chi entra dal suo conto sceglie chi essere mentre il mondo si carica: il corpo si scarica quando si sa quale (sotto, all'ingresso), non uno di prova che poi si butta
  if (!ingresso) await corpi.carica(mio.classe, mio.corpo);
  const gente = new THREE.Group(); gente.name = 'gente'; scena.add(gente); let paesani: any = null; if (!sotto) try { paesani = await (await parti['./personaggi/paesani.ts']?.() as any)?.creaPaesani(gente, { qualita }); } catch (e) { console.error('paesani', e); }
  for (const o of gente.children) if (o.name.startsWith('paesano_')) rendiPigro(o, ['pelvis', 'spine_02', 'spine_03', 'head', 'upperarm_r', 'hand_l', 'palpebra_l', 'occhio_l']);
  eroe = ingresso ? new PersonaggioProvvisorio() : crea(mio.classe, mio.corpo, mio.fattezze); if (parametri.get('regno') === 'umbrar') vestiRegno(eroe.radice, 'umbrar'); scena.add(eroe.radice); avanza(0.8);
  const bagagli = mPers ? await import('./gioco/bagaglio.ts') : null; /** la forma da vicino dell'armatura (fino a 4 MB) arriva a gioco avviato: si entra con quella media, come per il corpo */ let entrato = false;
  const conCalma = (armatura?: string) => { if (entrato || !bagagli || qualita === 'bassa') return; const fini = bagagli.armaturaFine(mio.classe, mio.corpo, armatura).filter(trattieni); if (fini.length) dopo(async () => { fini.forEach(lascia); await Promise.all(fini.map(caricaModello)); }); };
  const s = mondo.sole.shadow; s.mapSize.set(livello.ombre, livello.ombre); const R = livello.raggioOmbre;
  Object.assign(s.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 220 }); s.camera.updateProjectionMatrix(); s.bias = -0.00012; s.normalBias = 0.02; /* 2,6 cm: con più distacco l'ombra non toccava i piedi */

  const valle = mondo, viaSuoni: (() => void)[] = []; let rifaiSuoni = () => {};
  const passaggio = creaPassaggi(viva, { scena, camera, effetti: () => effetti, valle: () => valle, altri: [gente], usa: (m) => { mondo = m as typeof mondo; }, qualita, ombre: livello.ombre, raggioOmbre: livello.raggioOmbre, prepara: () => motore.prepara(), renderer, suona: (id, dove) => { partita?.audio?.suona(id, dove, 1); }, dove: (id) => { const c = partita?.regista.attori.get(id); return c ? { x: c.x, z: c.z } : null; }, cambiata: (dentro) => { alChiuso(mappa.id === 'cripta_lumeria'); for (const f of viaSuoni.splice(0)) f(); if (!dentro) rifaiSuoni(); } });

  // ------------------------------------------------ stato del proprio personaggio
  const nascita = sotto ? mappa.nascita! : DATI_LUMERIA.nascita; const [px, pz] = (parametri.get('pos') ?? `${nascita.x},${nascita.z}`).split(',').map(Number);
  const moto = nuovoMoto(px, pz, numero('dir', nascita.dir), mappa); const prima = { ...moto }; const voglia: Voglia = { dx: 0, dz: 0, salta: false, moltiplicatore: 1, guarda: null };
  const vista = new CameraGioco(camera, (a, b) => mondo.collisioniCamera(a, b), mappa.altezza);
  vista.giro = numero('giro', nascita.dir); vista.alza = numero('alza', 0.075); vista.distanza = vista.distanzaVoluta = numero('dist', 6.6); vista.campo = numero('campo', 52); vista.altezzaSguardo = numero('sguardo', 1.95); vista.aiuto = localStorage.getItem('vaelora.cameraAiuto') !== '0';
  addEventListener('vaelora.cameraAiuto', (e) => { vista.aiuto = !!(e as CustomEvent<boolean>).detail; e.preventDefault(); }); // la voce nelle impostazioni vale subito
  Object.assign(eroe, { suolo: mappa.altezza, vicino: qualita === 'bassa' ? 1 : 0 }); const ROSSO = new THREE.Color(1.5, 0.16, 0.05); const levetta = { x: 0, y: 0 }; let tempo = 0, accumulo = 0, cariche = 2, ricarica = 0;
  /** il giro disegnato del proprio eroe: parte e arriva morbido */ const voltato = new Morbido(20); voltato.metti(moto.dir);
  const pos = new THREE.Vector3(moto.x, moto.y, moto.z), disegnato = new THREE.Vector3(), petto = new THREE.Vector3(), punta = new THREE.Vector3(), base = new THREE.Vector3();
  const regno = parametri.get('regno') === 'umbrar' ? 'umbrar' as const : 'solenne' as const; coloriRegno(regno);
  const energia = new EnergiaCorpo(scena, (eroe as any).livelli?.[2]?.length ? (eroe as any).livelli[2] : [], qualita === 'bassa' ? 2 : 5); const autore: Autore = { get giu() { return !!partita?.morto; }, steso: () => { const o = eroe.radice.getObjectByName('spine_03'); return o ? o.getWorldPosition(new THREE.Vector3()) : pos; }, get classe() { return mio.classe ?? undefined; }, get via() { return partita?.stato?.via ?? undefined; }, get arma() { return armaDiProva ? (/_\d+/.test(armaDiProva) ? armaDiProva : armaDiProva + '_10') : partita?.aspettoMio?.arma; }, pos, dir: moto.dir, tutti: (r, arco) => (partita?.regista ?? registaProva)?.tutti(pos.x, pos.z, autore.dir, r, arco) ?? [], mira: (r, arco) => (partita?.regista ?? registaProva)?.sotto(pos.x, pos.z, autore.dir, r, arco) ?? null, petto: () => petto.set(pos.x, pos.y + 1.22, pos.z), energia, corpo: (si) => { eroe.radice.visible = si; }, mio: true, grado: (id: string) => { if (parametri.has('grado')) return Math.max(0, Math.min(4, numero('grado', 1))); const v = partita?.stato?.abilita.find((q) => q.id === id)?.grado; return v ? ' CBAS'.indexOf(v) : partita ? 0 : 1; } };
  const effetti = new Effetti(scena, mappa.altezza, livello.particelle, { scuoti: (f) => vista.scuoti(f * 0.4), ferma() {} /* niente fermo immagine: il combattimento non si blocca mai (Daniele, 27/12) */ }, qualita === 'bassa' ? 1 : 2, qualita === 'bassa' ? 28 : qualita === 'media' ? 48 : 90); Object.defineProperty(effetti, 'classe', { get: () => mio.classe ?? undefined });
  calma(vista, effetti); // accessibilità: meno scossa e meno lampi, se il giocatore li chiede nelle Impostazioni
  // bagliore di arma e armatura da +7 a +9; ?piuArma=9&piuArmatura=8 lo fa solo vedere, senza toccare le regole
  /** ?arma=spadone per guardarlo senza averlo nella borsa */ const armaDiProva = parametri.get('arma'); if (armaDiProva) void eroe.impugna?.(/_\d+/.test(armaDiProva) ? armaDiProva : armaDiProva + '_10');
  /** ?armatura=pesante (o un id del catalogo) per guardarla addosso */ const armaturaDiProva = parametri.get('armatura'); eroe.vestito = () => energia.cambia((eroe as any).livelli[2]); if (armaturaDiProva) { conCalma(armaturaDiProva); eroe.indossa?.(armaturaDiProva, parametri.get('tinta') ?? undefined); } /** ?mantello: il Mantello del Viandante addosso */ if (parametri.has('mantello')) eroe.copri?.(true);
  const potenziamenti = new Potenziamenti(scena, qualita, renderer); let bagliore = potenziamenti.per(eroe, regno, true); const diProva = parametri.has('piuArma') || parametri.has('piuArmatura') ? { arma: 'prova', piuArma: numero('piuArma', 0), piuArmatura: numero('piuArmatura', 0) } : null;
  potenziamenti.altezza = mappa.altezza; // le rune del +9 si stendono sul terreno
  let frenata = ''; // il tallone che frena alza la polvere in avanti, l'altro piede arriva piano
  eroe.evento = (n: string) => { if (n === 'passo') { const mossa: string = eroe.mossaInCorso ?? ''; if (mossa.startsWith('arresto_') && frenata !== mossa) { frenata = mossa; effetti.frenata(pos.x, pos.z, moto.dir); } else { if (!mossa.startsWith('arresto_')) frenata = ''; effetti.passo(pos.x, pos.z, Math.hypot(moto.vx, moto.vz) > 3.5, moto.dir); } if (!eroe.aCavallo) { partita?.audio?.suona(passaggio.guerra ? 'passo_erba' : passaggio.dentro ? 'passo_pietra' : passoSu(pos.x, pos.z), undefined, 0.6); } } else if (n === 'scia_inizio') effetti.scia.attiva = true; else if (n === 'scia_fine') effetti.scia.attiva = false; };
  const SUONO_LAVORO: Record<string, [string, number]> = { piccone: ['piccone', 0.9], lancio: ['fendente_leggero', 0.6], tuffo: ['tuffo', 0.6], abbocca: ['tuffo', 0.5], strappo: ['tuffo', 1], raccolto: ['erba_colta', 1], cavallo_arriva: ['cavallo_nitrito', 1], cavallo_parte: ['cavallo_sbuffo', 1], zoccolo: ['zoccolo', 0.8] };
  eroe.fatto = (f: string, x: number, y: number, z: number, k?: number) => { effetti.lavoro(f, x, y, z, k, eroe.radice.rotation.y); const s = SUONO_LAVORO[f]; if (s) partita?.audio?.suona(s[0], undefined, s[1]); }; const sguardo0 = vista.altezzaSguardo; // pesca, scavo, raccolta; a cavallo la visuale sale

  const versoCamera = () => {
    const s = Math.sin(vista.giro), c = Math.cos(vista.giro); voglia.dx = s * levetta.y - c * levetta.x; voglia.dz = c * levetta.y + s * levetta.x;
    const m = partita?.meta; if (m) { const dx = m.x - moto.x, dz = m.z - moto.z, d = Math.hypot(dx, dz); if (levetta.x || levetta.y || d < 1) partita!.meta = null; else { voglia.dx = dx / d; voglia.dz = dz / d; } }
    const l = Math.hypot(voglia.dx, voglia.dz); if (l > 1) { voglia.dx /= l; voglia.dz /= l; }
  };
  const ritratti = new Ritratti(renderer, () => scena.environment, () => crea());
  /** finestra di un dialogo aperta: la visuale tiene nel quadro chi parla, riconosciuto dal nome in testa alla finestra (dove sta la finestra si rilegge ogni mezzo secondo, non a ogni fotogramma) */
  let chiParla: { x: number; z: number; y: number; cima: number } | null = null, riguarda = 0, testata = '', parola: ((k: string) => string) | null = null;
  const ascolta = (dt: number) => {
    if ((riguarda -= dt) > 0) return; riguarda = chiParla ? 0.4 : 0.12; const f = partita?.interfaccia ? document.querySelector('.f-dialogo') : null; if (!f || !partita) { chiParla = vista.parla = null; testata = ''; return; }
    if (!parola) void import('./interfaccia/dom.ts').then((m) => { parola = m.t; }); const cima = Math.min(1, Math.max(0.3, f.getBoundingClientRect().top / innerHeight)), testa = f.querySelector('header')?.textContent ?? ''; if (chiParla && testa === testata) { chiParla.cima = cima; return; }
    let d0 = 7; chiParla = null; testata = testa; for (const a of partita.regista.attori.values()) { const m = a.scheda.modello; if (a.scheda.tipo !== 'png' || !PERSONE_BORGO.some((p) => p.id === m)) continue; const d = Math.hypot(a.x - pos.x, a.z - pos.z) - (parola && testa.includes(parola('png.' + m)) ? 9 : 0); if (d < d0) { d0 = d; chiParla = { x: a.x, z: a.z, y: mappa.altezza(a.x, a.z), cima }; } } vista.parla = chiParla; if (!parola) testata = '';
  };
  let partita: Partita | null = null; let comparse: Comparse | null = null; let registaProva: Regista | null = null, bersagli: Bersagli | null = null; const guardaDove = () => (Math.hypot(voglia.dx, voglia.dz) > 0.1 ? Math.atan2(voglia.dx, voglia.dz) : partita ? moto.dir : vista.giro);
  /** metri del passo avanti di un colpo base, e distanza dal corpo a cui ci si ferma (simulazione, PASSO_AVANTI) */ const AVANTI = 1.4; /** la velocità con cui si entra nel passo avanti */ let slancio: { m: unknown; x: number; z: number } | null = null; /** la correzione del server che resta da assorbire */ const scartoX = new Scarto(), scartoZ = new Scarto(), peso = new Peso(), passato = new Passato();
  let girato = 0; /** strada disegnata nell'animazione: i piedi restano dove appoggiano */ let strada: { curva: number[]; da: number; scala: number; k: number } | null = null;
  const azioni = new Azioni((nome, m, combo) => {
    let k = 1, dir = guardaDove(); if (parametri.has('dir') && !partita) dir = numero('dir', 0);
    if (partita) { // aiuto alla mira: ci si gira verso il nemico e, se manca poco, si fa un passo avanti (come nella simulazione)
      const portata = portataArma(partita.aspettoMio?.arma, partita.stato?.via), tiro = daLontano(portata), b = partita.mira(nome === 'attacco' ? (tiro ? portata : 5) : (PORTATA[nome]?.[0] ?? 12) + 0.6, dir, Math.hypot(voglia.dx, voglia.dz) < 0.1); if (b) dir = b.dir;
      if (nome === 'attacco') { partita.attacca(dir, b); const passa = b && !tiro && b.vera - b.raggio > portata + AVANTI ? null : b /* troppo lontano: la simulazione colpisce a vuoto e non avanza */, manca = passa ? b!.vera - b!.raggio - AVANTI : 0; const totale = (MOSSE[m.id] as { strada?: number[] })?.strada?.at(-1) ?? 0; if (b && totale) k = tiro ? 0 : Math.max(0, Math.min(1, manca / totale)); /* chi tira non avanza */ azioni.ora = { ...m, spinta: manca > 0.05 && !tiro ? Math.min(AVANTI, manca) : undefined }; if (!passa) k = tiro ? 0 : 0.35; } else { partita.abilita(nome, dir, b, carico); const totale = (MOSSE[m.id] as { strada?: number[] })?.strada?.at(-1) ?? 0; k = b && totale ? Math.max(0, Math.min(1, (b.distanza - b.muso - 0.75) / totale)) : 0.6; } // il piede davanti si ferma a due spanne dal muso; a vuoto passi corti, che la simulazione accetta
    }
    if (nome === 'carica_leone') { const q = (partita?.regista ?? registaProva)?.fondo(moto.x, moto.z, dir, 9); if (q) azioni.ora = { ...m, spinta: Math.max(0.5, q - 1.15) }; } // la carica si ferma addosso all'ultimo travolto, come nella simulazione
    if (nome === 'affondo_ruggente') { const b = (partita?.regista ?? registaProva)?.mira(moto.x, moto.z, dir, 6, 0.9); if (b) { const metri = Math.max(0.05, Math.min(m.spinta ?? 3, Math.hypot(b.x - moto.x, b.z - moto.z) - 1.55)), totale = (MOSSE[m.id] as { strada?: number[] })?.strada?.at(-1) ?? 0; azioni.ora = { ...m, spinta: metri }; if (totale) k = Math.min(1, metri / totale); } } // un passo avanti, mai dentro il nemico
    voglia.guarda = dir; autore.dir = dir; const q = MOSSE[m.id] as { durata: number; strada?: number[] } | undefined; strada = q && q.strada ? { curva: q.strada, da: tempo - 2 * PASSO_MOTO, scala: m.durata / q.durata, k } : null; if (strada && azioni.ora && m.id !== 'carica_leone' && !(partita && (azioni.ora.spinta ?? 0) > strada.k * strada.curva.at(-1)! + 0.05)) azioni.ora = { ...azioni.ora, spinta: undefined }; else strada = null;
    if (eroe.aCavallo) { const d = dir - moto.dir; eroe.lato = Math.atan2(Math.sin(d), Math.cos(d)); strada = null; if (azioni.ora) azioni.ora = { ...azioni.ora, spinta: undefined, velocita: 1 }; if (Math.hypot(voglia.dx, voglia.dz) > 0.1) voglia.guarda = null; } // in sella si colpisce dalla parte del nemico, senza fermarsi né girarsi
    if (eroe.conArco) { strada = null; if (azioni.ora) azioni.ora = { ...azioni.ora, spinta: undefined }; const b = autore.mira?.(16, 0.5); eroe.bersaglio = !b ? null : { x: b.x, y: b.y + b.alto * 0.62, z: b.z }; } // con l'arco non si avanza: la freccia va al petto del nemico, a vuoto vola dritta
    eroe.mossa(eroe.sa(nome) ? nome : m.id, m.durata, k);
    effetti.mossa(nome === 'attacco' ? 'base' + combo : nome, autore, m.durata);
    partita?.audio?.mia?.(nome === 'attacco' ? 'base' + combo : nome, m.durata, m.impatti.map((q) => q * m.durata)); // il suono parte con il gesto, non quando risponde il server
    if (!partita && /^(lama_ardente|furia_guerriera|pelle_bronzo|spirito_indomito|velo_notte|veleno_lunare|occhio_falco|respiro_vento)$/.test(nome)) effetti.resta(nome, true, autore);
  }, (nome, m, quale) => { if (bersagli) bersagli.colpisci(nome, pos.x, pos.z, autore.dir, quale > 0); else if (partita) partita.regista.anticipa(nome, pos.x, pos.z, autore.dir, +m.id.slice(-1) || 1); });
  ritratti.crea = () => { const p = crea(mio.classe, mio.corpo, mio.fattezze), a = partita?.aspettoMio; p.impugna?.(armaDiProva ? (/_\d+/.test(armaDiProva) ? armaDiProva : armaDiProva + '_10') : a ? a.arma ?? 'mano' : undefined); p.indossa?.(armaturaDiProva ?? a?.armatura, parametri.get('tinta') ?? a?.tinta); if (eroe.coperto) p.copri?.(true); return p; }; // la figura della finestra Personaggio porta quello che porto io
  let suoniLuoghi: SuoniLuoghi | null = null;
  let scena3d: ToccoScena | null = null; // il clic e il tocco sul mondo
  const casella = ['ruota_tempesta', 'carica_leone', 'fendente_sole', 'furia_guerriera', 'lama_ardente']; let carico: boolean | undefined;
  const azione = (a: AzioneGioco) => {
    void partita?.audio?.sblocca();
    if (a.a === 'attacca' && scena3d?.mangia(a.premuto)) return; if (a.a === 'vai') scena3d?.ferma();
    if (a.a === 'muovi') { levetta.x = a.x; levetta.y = a.y; } else if (a.a === 'camera') vista.trascina(a.dx, a.dy); else if (a.a === 'zoom') vista.zoom(a.d);
    else if (partita && !partita.puoAgire) { if (a.a === 'attacca' && !a.premuto) azioni.tenuto = false; }
    else if (a.a === 'attacca') { azioni.tenuto = a.premuto; if (a.premuto) azioni.chiedi('attacco', tempo); }
    else if (a.a === 'abilita') { carico = (a as { carico?: true }).carico; const id = partita ? partita.stato?.barra[a.casella] : casella[a.casella]; if (!id) return; if (!partita || partita.pronta(id)) azioni.chiedi(id, tempo); else partita.abilita(id, moto.dir, null); /* il rifiuto lo spiega la simulazione */ }
    else if (a.a === 'salta') voglia.salta = true;
    else if (a.a === 'schiva' && (partita ? partita.stato!.schivate.cariche : cariche) > 0 && moto.schiva <= 0) {
      cariche--; versoCamera(); azioni.interrompi(); effetti.annullaInArrivo(); effetti.scia.attiva = false; moto.schiva = SCHIVATA_T; moto.schivaDir = Math.hypot(voglia.dx, voglia.dz) > 0.1 ? Math.atan2(voglia.dx, voglia.dz) : moto.dir; eroe.mossa('schivata', SCHIVATA_T); effetti.schivata(autore); partita?.audio?.mia?.('schivata', SCHIVATA_T, []);
      if (partita) { partita.stato!.schivate.cariche--; partita.schiva(moto.schivaDir); }
    } else if (a.a === 'pozione') partita?.invia({ t: 'pozione', tipo: a.tipo }); else if (a.a === 'bersaglio') partita?.prossimo(); else if (a.a === 'raccogli') partita?.raccogli(); else if (a.a === 'interagisci') partita?.interagisci(); else if (a.a === 'vai' && partita) partita.meta = { x: a.x, z: a.z };
  };

  // ------------------------------------------------ simulazione, interfaccia, suoni: se ci sono si gioca davvero, altrimenti resta la prova libera
  const vuota = parametri.get('partita') === '0' || parametri.has('azione') || parametri.has('pietra') || (parametri.has('cam') && !parametri.has('partita')); let filo: Trasporto | null = null; let aPassi: ReturnType<typeof creaTrasportoAPassi> | null = null;
  const tocco = dito;
  if (!vuota) try {
    if (parametri.has('manuale') || parametri.has('ferma')) {
      /* nella Cripta il Maestro delle Vie non c'è: per le prove sta fuori dai muri, solo per dare la Via */ const terreno = sotto ? { ...mappa, png: DATI_LUMERIA.png.filter((q) => q.id === 'maestro_vie').map((q) => ({ ...q, x: 60, z: 60 })) } : mappa;
      const mod = await motoreDi('index')?.(), finta = parametri.has('guerra') ? await import('../../../packages/sim/src/guerra/prova.ts') : null; const liv = numero('livello', 1), via = parametri.get('via'), dove = parametri.get('luogo')?.split(',').map(Number);
      if (mod) filo = aPassi = creaTrasportoAPassi(mod, terreno, numero('seme', 7), (sim, io) => { const e = sim.mondo.giocatori.get(io), g = sim.mondo.s.giocatore; while (e.g.stato.livello < liv) g.esperienza(e, e.g.stato.espPerSalire); if (via) { const m = terreno.png.find((q: { id: string }) => q.id === 'maestro_vie'); if (m) { e.x = m.x; e.z = m.z; } sim.comando(io, { t: 'via', id: via }); } /* la Via si sceglie dal suo Maestro */ if (liv > 5) { for (const a of e.g.stato.abilita) a.livello = Math.min(10, liv >> 1); e.g.stato.barra = [...e.g.stato.abilita.map((a: any) => a.id), null, null, null, null, null, null].slice(0, 6); } if (parametri.has('cavallo')) e.g.stato.cavalcatura = { stadio: numero('cavallo', 1) }; if (dove) { e.x = dove[0]; e.z = dove[1]; } const mia = armaDiProva && e.g.stato.indossato.arma; if (mia) { mia.id = /_\d+/.test(armaDiProva!) ? armaDiProva! : armaDiProva + '_10'; /* i rari della Cripta hanno i loro numeri */ e.aspetto = { ...e.aspetto, arma: mia.id }; } g.ricalcola(e); e.vita = e.vitaMax; e.g.stato.mana = e.g.stato.manaMax; }, finta ? (sim, io) => finta.provaGuerra(sim, io, numero('guerra', 0)) : undefined);
    } else if (rete) filo = (await motoreDi('rete')?.())?.creaTrasportoRete(rete, ingresso ? { gettone: (await ingresso).gettone } : {}); else filo = (await motoreDi('locale')?.())?.creaTrasportoLocale(mappa.id, { daZero: parametri.has('nuovo'), ...(parametri.has('guerra') && { guerra: numero('guerra', 0) || 8 }) });
  } catch (e) { console.error('simulazione', e); }
  if (filo) {
    const scelto = await ingresso; if (scelto) { coloriRegno(scelto.personaggio.regno); const { classe, corpo, fattezze } = scelto.personaggio; { // il corpo provvisorio dell'attesa lascia il posto al suo
      mio = { classe, corpo, fattezze }; await corpi.carica(classe, corpo); const n = crea(classe, corpo, fattezze); for (const k of ['suolo', 'vicino', 'evento', 'fatto', 'vestito']) n[k] = eroe[k]; scena.remove(eroe.radice); potenziamenti.togli(bagliore); eroe.libera?.(); eroe = n; scena.add(n.radice); energia.cambia(n.livelli?.[2] ?? []); bagliore = potenziamenti.per(n, regno, true);
    } } const inRete = scelto && { servizio: scelto.servizio, canale: () => (filo as TrasportoRete).canale(), cambiaCanale: (n: number) => (filo as TrasportoRete).cambiaCanale(n) };
    const regista = new Regista(scena, effetti, mappa.altezza, { vicino: qualita === 'bassa' ? 1 : 0, suona: (a, e) => partita?.audio?.tocca?.(a.scheda.id, e.da, e.mossa ?? '', e.tipo, e.critico, { x: a.fx, y: a.y + 1, z: a.fz }, 'danno' in e), schianta: (a, tra, dove) => partita?.audio?.schianta?.(a, tra, dove), scuoti: (f) => vista.scuoti(f), ioMorto() {}, ioRialzato() {}, giu: () => !!partita?.morto, steso: () => autore.steso!(), io: () => ({ x: pos.x, z: pos.z, dir: autore.dir }), prepara: (o) => motore.prepara(o),
      siDifende: regole.fama.siDifende, ioColpito: (da, forte, pesante) => { vista.scuoti(forte ? 0.22 : 0.06); energia.avvolgi(ROSSO, ROSSO, 0.14, 0.4, 0.012, 0.02); if (moto.schiva <= 0) eroe.colpitoDa(da, forte, pesante); },
      correggi: (x, z) => { [x, z] = passato.corretto(tempo, partita?.viaggio ?? 0, x, z, moto.x, moto.z); if (Math.hypot(moto.x - x, moto.z - z) > 12) { vista.taglia(); effetti.canti.saltato(x, mappa.altezza(x, z), z); } /* Ritorno e segnalibri: la camera salta con lui e la luce azzurra lo segue */ scartoX.metti(moto.x - x); scartoZ.metti(moto.z - z); if (Math.hypot(scartoX.x, scartoZ.x) > 12 || !eroe.radice.visible) { scartoX.azzera(); scartoZ.azzera(); } /* nel Passo d'Ombra il corpo non c'è: salta e basta */ prima.x = moto.x = x; prima.z = moto.z = z; prima.y = moto.y = mappa.altezza(x, z); },
      // chi adesso si può colpire tra i giocatori: lo mostra il client, decide comunque la simulazione
      ostile: (s, x, z, miHaColpito) => avversario(s) ?? sfidabile(partita?.stato as Parameters<typeof sfidabile>[0], s, { io: moto, lui: { x, z }, mappa, regole: regole.pvp, miHaColpito }),
      creaGiocatore: (s) => (comparse ? new Presenza(comparse, s) : new AltroGiocatore(crea(), s.regno).luccica(potenziamenti)), tetto: FOLLA[qualita], folla: (dt, t) => comparse?.aggiorna(dt, t), acqua: (x, z) => (!passaggio.dentro && dalLago(x, z) < 6 ? LAGO.quota : null) });
    if (mPers && parametri.get('comparse') !== '0') { const folla = new Folla(qualita, () => mondo.sole.position.clone().sub(mondo.sole.target.position), mappa.altezza, mPers.CORPI); comparse = new Comparse(folla, { scena, camera, eroe: () => eroe, crea: (s) => (corpi.ha(s.modello, s.corpo) ? new AltroGiocatore(crea(s.modello, s.corpo, s.fattezze)).luccica(potenziamenti).mestieri((f, x, y, z, k) => effetti.lavoro(f, x, y, z, k)) : (void corpi.carica(s.modello, s.corpo), null)), conta: (id) => Math.max(regista.conta(id), haFiaccola(id) ? 1 : 0) /* chi porta la fiaccola ha sempre il corpo vero: la figura della folla la fiaccola in mano non ce l'ha */, prepara: (o) => motore.prepara(o), disegnati: () => [renderer.info.render.frame, renderer.info.render.triangles] }); comparse.serve = () => { if (!folla.pronta) void folla.carica(async () => { await corpi.carica(); return manichino(crea()); }, (o) => motore.prepara(o)); }; } // la folla, docs/36
    effetti.canti.avvisa = (id, dove, vol, tono) => partita?.audio?.suona(id, dove, vol, 0, tono);
    partita = new Partita(filo, regista, moto, { mappa: (id) => passaggio.mappa(id), cripta: (e) => passaggio.evento(e), guerra: (e) => passaggio.evento(e),
      arriva(x, z, dir) { passato.azzera(); Object.assign(moto, nuovoMoto(x, z, dir, mappa)); Object.assign(prima, moto); scartoX.azzera(); scartoZ.azzera(); pos.set(moto.x, moto.y, moto.z); voltato.metti(moto.dir); vista.giro = numero('giro', dir); vista.taglia(); },
      intervallo(sec) { azioni.intervallo = sec; }, effetto(id, attivo) { if (attivo && /^(stordimento|caduta|barcollamento)$/.test(id) && moto.schiva <= 0) { strada = null; if (azioni.ora) azioni.ora = { ...azioni.ora, spinta: undefined }; } /* la simulazione ha fermato il colpo: anche il passo avanti si ferma qui */ if (!partita?.morto) eroe.canta?.(id, attivo, id === 'rialza' ? regista.aTerra(pos) : undefined); effetti.resta(id, attivo, autore); }, aspetto(s) { if (!armaDiProva) eroe.impugna(s.aspetto ? s.aspetto.arma ?? 'mano' : undefined); if (!armaturaDiProva) { conCalma(s.aspetto?.armatura); eroe.indossa?.(s.aspetto?.armatura, s.aspetto?.tinta); } if (!parametri.has('mantello')) eroe.copri?.(!!s.coperto); eroe.cavalca?.(s.sella ?? 0); if (!s.seduto) eroe.alzati?.(); ritratti.veste(armaDiProva ? undefined : s.aspetto?.arma, armaturaDiProva ?? s.aspetto?.armatura, !!eroe.coperto, s.aspetto?.tinta); if (!diProva) bagliore.imposta(s.aspetto, s.regno); }, monta(id, durata) { eroe.mossa(id, durata); }, lavora(fa, dati) { if (fa && dati.dove) moto.dir = Math.atan2(dati.dove.x - moto.x, dati.dove.z - moto.z); eroe.lavora?.(fa, dati); }, gesto(id, con) { eroe.gesto?.(id, con); }, cade() { azioni.tenuto = false; azioni.interrompi(); effetti.annullaInArrivo(); effetti.scia.attiva = false; levetta.x = levetta.y = 0; }, siRialza() {} });
    partita.gente = () => { if (passaggio.dentro || !paesani || Math.hypot(pos.x, pos.z) > 60) return null; const c = (mondo as { atmosfera?: import('./mondo/atmosfera.ts').Atmosfera }).atmosfera; return { notte: c?.notte ?? 0, pioggia: c?.cielo.pioggia ?? 0, persone: paesani.intorno(pos.x, pos.z, 14) }; }; // le voci della piazza
    { let testa: THREE.Object3D | undefined, di: unknown; partita.capoMio = (v) => { if (di !== eroe || !testa?.parent) { di = eroe; testa = eroe.radice.getObjectByName('head'); } if (!testa || !eroe.radice.visible) return false; testa.getWorldPosition(v); return Number.isFinite(v.x + v.y + v.z); }; }
    try { partita.audio = aPassi ? annotaSuoni() : (await parte<any>('audio'))?.creaAudio() ?? null; const audio = partita.audio; if (audio) { rifaiSuoni = () => { suoniLuoghi = new SuoniLuoghi(Object.create(audio, { punto: { value: audio.punto && ((...q: Parameters<NonNullable<typeof audio.punto>>) => { const f = audio.punto!(...q); viaSuoni.push(f); return f; }) } }) as typeof audio, mappa); }; rifaiSuoni(); } } catch (e) { console.error('audio', e); }
    try { if (parametri.get('interfaccia') !== '0') partita.interfaccia = (await parte<any>('interfaccia'))?.creaInterfaccia(document.querySelector('#interfaccia')!, { invia: (c: any) => { if (!scena3d?.accosta(c)) filo!.invia(c); }, azione, tocco, rete: inRete ?? undefined, figura: (quadro: HTMLElement) => ritratti.apri(quadro), viso: (tela: HTMLCanvasElement) => ritratti.medaglione(tela), volumi: (v: object) => partita?.audio && Object.assign(partita.audio.volumi, v) }) ?? null; } catch (e) { console.error('interfaccia', e); }
    const { Famigli } = await import('./gioco/famigli.ts'), p = partita, famigli = p.famigli = new Famigli(scena, { attori: regista.attori, io: () => ({ id: p.io, x: pos.x, z: pos.z, dir: moto.dir }), altezza: mappa.altezza, fuori: (q, r) => { terrenoDi(mappa).libera(q, r); }, stretto: () => camera.aspect < 0.8, buio: () => (passaggio.dentro ? 1 : (mondo as { atmosfera?: { notte: number } }).atmosfera?.notte ?? 0), luce: (x, y, z, ok, q) => effetti.lettura(x, y - 0.5, z, ok, q), prepara: (o) => motore.prepara(o), qui: () => { const c = passaggio.dentro ? undefined : (mondo as { atmosfera?: import('./mondo/atmosfera.ts').Atmosfera }).atmosfera; return { lampo: c?.lampo ?? 0, notte: c?.notte ?? 0, piove: (c?.cielo.pioggia ?? 0) > 0.15, fuochi: passaggio.dentro ? [] : mappa.falo ?? [] }; } }, qualita === 'bassa' ? 4 : qualita === 'media' ? 8 : 14);
    /** ?famiglio=volpe,3 per guardarlo senza averlo */ /* ?famiglio=volpe,3,pigro,farfalle,fuoco con il suo carattere */ const bestia = parametri.get('famiglio')?.split(','), suo = bestia && { specie: bestia[0]!, stadio: +(bestia[1] ?? 1) as 1 | 2 | 3, ...(bestia[2] && { indole: bestia[2], abitudini: bestia.slice(3) }) }; if (bestia) Object.defineProperty(famigli, 'mio', { get: () => suo, set() {} });
    filo.invia({ t: 'entra', ...(scelto?.personaggio ?? { nome: parametri.get('nome') ?? (parametri.get('corpo') === 'f' ? 'Liora' : 'Aldric'), classe: (parametri.get('classe') ?? 'guerriero') as Classe, corpo: mio.corpo as 'm' | 'f', regno }) });
    addEventListener('pagehide', () => filo?.chiudi());
  }
  if (partita?.interfaccia && !parametri.has('copione')) scena3d = new ToccoScena({ camera, tela: motore.tela, altezza: mappa.altezza, partita: () => partita, io: moto, azioni, levetta, segna: (x, z) => partita?.regista.segnali.passo(x, z) });
  if (!partita?.interfaccia) collegaComandi(motore.tela, azione); // tasti e mouse sono dell'interfaccia, quando c'è
  const terra = mappe.mappe.find((m) => m.id === mappa.id), borgo = mappa.sicure[0], luogo = { nome: '', suono: 'borgo' };
  const TERRE_SUONO: Record<string, string> = { cedrombra: 'cedri', tumuli: 'tumuli', cripta: 'tumuli', braci: 'braci', lago: 'lago' }; let daQuando = 0;
  const doveSono = () => { if (passaggio.sala) { luogo.nome = 'Sala della Compagnia'; luogo.suono = 'interno'; return luogo; } if (passaggio.guerra) { luogo.nome = passaggio.sfida ? 'Campo di guerra' : 'Le Tre Torri'; luogo.suono = 'torri'; return luogo; } if (passaggio.dentro) { luogo.nome = 'Cripta di Lumeria'; luogo.suono = 'cripta'; return luogo; } if (sotto) { luogo.nome = mappa.zone?.find((z) => Math.hypot(pos.x - z.x, pos.z - z.z) < z.raggio)?.nome ?? ''; luogo.suono = 'cripta'; return luogo; } const dentro = Math.hypot(pos.x - borgo.x, pos.z - borgo.z) < borgo.raggio; luogo.nome = (dentro ? terra?.centro : terra?.nome) ?? ''; const vuole = dentro ? 'borgo' : TERRE_SUONO[zonaDi(pos.x, pos.z).id] ?? 'valle'; if (vuole === luogo.suono) daQuando = tempo; else if (vuole === 'borgo' || luogo.suono === 'borgo' || tempo - daQuando > 4) { luogo.suono = vuole; daQuando = tempo; } /* sul confine tra due terre la musica non va avanti e indietro */ return luogo; };

  const folla = parametri.has('folla') && partita ? new (await import('./gioco/folla-prova.ts')).FollaDiProva(parametri.get('folla') === 'caccia' ? 'caccia' : 'piazza', numero('quanti', 125), parametri.has('ondate'), mappa, { x: numero('fx', px), z: numero('fz', pz) }, parametri.has('ninja')) : null; // prova della folla, docs/36
  const pietre: PietraMistica[] = [], attese: { t: number; f: () => void }[] = [];
  if (parametri.has('pietra')) { // scena di prova: ?pietra=branco&cadetra=2.6
    const g = numero('dir', nascita.dir), d = numero('lontana', 11), q = new PietraMistica(scena, effetti, mappa.altezza, px + Math.sin(g) * d, pz + Math.cos(g) * d, parametri.get('pietra')!, (f) => vista.scuoti(f)); pietre.push(q); q.cade(0, numero('cadetra', 2.6)); /* &rompi=5: si rompe da sola dopo tanti secondi; &onda=4: un'ondata */ for (const [n, f] of [['onda', () => q.ondata(3)], ['rompi', () => q.rompi()]] as const) if (parametri.has(n)) attese.push({ t: numero(n, 5), f });
  }

  if (parametri.has('colpo')) { // ?colpo=cerchio|linea|cono|anello&che=terra|eruzione|fulmine|veleno|gelo|anime&legge=brace: il colpo di un mostro o di una Pietra dopo il segnale di pericolo, ogni due secondi
    const che = parametri.get('che') ?? 'terra', tipo = parametri.get('colpo'), g = numero('verso', vista.giro), forma = tipo === 'linea' ? { tipo, lunghezza: 7, larghezza: 1.8 } as const : tipo === 'cono' ? { tipo, raggio: 7, angolo: 1.3 } as const : tipo === 'anello' ? { tipo, interno: 3, raggio: 5 } as const : { tipo: 'cerchio', raggio: numero('raggio', 3) } as const, q = pietre[0] ? TINTE[parametri.get('pietra')!] : che === 'terra' ? null : TINTE[parametri.get('legge') ?? 'brace'];
    for (let i = 0; i < 6; i++) attese.push({ t: 1 + i * 2, f: () => { const x = pos.x + Math.sin(g) * 4, z = pos.z + Math.cos(g) * 4; partita?.regista.pericoloDiProva(900 + i, forma, x, z, g, 1, che, q ? new THREE.Color(...q) : null); } });
  }
  // ------------------------------------------------ un passo di gioco
  let contro = 0;
  function passo(dt: number) {
    tempo += dt; accumulo += dt; while (attese.length && tempo > attese[0].t) attese.shift()!.f(); copione?.(tempo, azione, vista); if (aPassi) aPassi.avanza(dt); if (partita) azioni.colpiCombo = (partita.stato?.livello ?? 1) >= 50 ? 5 : (partita.stato?.livello ?? 1) >= 30 ? 4 : 3; eroe.sequenza = azioni.colpiCombo;
    if (cariche < 2 && (ricarica += dt) > 1.1) { cariche++; ricarica = 0; }
    scena3d?.aggiorna(tempo); if (!passaggio.dentro) suoniLuoghi?.aggiorna(dt); versoCamera(); azioni.aggiorna(tempo);
    const m = azioni.ora; const e = azioni.avanzamento(tempo);
    const passoMio = partita ? partita.passo(CORSA) : 1, salta = voglia.salta; if (azioni.tenuto && partita?.interfaccia?.finestraAperta) azioni.tenuto = false;
    /** quanta parte della direzione premuta si dice alla simulazione: se il colpo tiene fermi qui, deve tenere fermi anche là, o poi ci si trova altrove */ const va = m && azioni.nome !== 'attacco' && e < (m.impatti.at(-1) ?? 0.5) ? Math.min(1, m.velocita / regole.combattimento.movimentoDuranteAbilita) : 1;
    voglia.moltiplicatore = (m && (!partita || e < (m.impatti.at(-1) ?? 0.5)) ? m.velocita : 1) * passoMio; if (!m) voglia.guarda = null; else if (partita && e > m.impatti[0] && Math.hypot(voglia.dx, voglia.dz) > 0.1 && e >= (m.impatti.at(-1) ?? 0.5)) voglia.guarda = null;
    while (accumulo >= PASSO_MOTO) {
      Object.assign(prima, moto);
      if (m?.spinta && moto.schiva <= 0) { // spostamento della mossa: curva morbida nella parte centrale
        const [i, f] = m.id === 'carica_leone' ? [0.22, 0.74] : partita ? [0, 0.4] : [0.2, 0.5];
        const T = (f - i) * m.durata, u = ((e - i) * m.durata - accumulo) / T; if (u > -PASSO_MOTO / T && u < 1) { if (slancio?.m !== m) slancio = { m, x: moto.vx * T, z: moto.vz * T }; /* si va dritti verso il nemico anche mentre il corpo si sta ancora girando, e la corsa di prima si piega in quella direzione invece di spezzarsi */ const verso = voglia.guarda ?? moto.dir, [ax, az] = passoAvanti(u, m.spinta, verso, slancio, m.id === 'carica_leone'), [bx, bz] = passoAvanti(u + PASSO_MOTO / T, m.spinta, verso, slancio, m.id === 'carica_leone'), v = Math.hypot(bx - ax, bz - az) / PASSO_MOTO, sd = v > 0.01 ? Math.atan2(bx - ax, bz - az) : verso, vero = { dx: voglia.dx, dz: voglia.dz, mo: voglia.moltiplicatore }; voglia.dx = Math.sin(sd); voglia.dz = Math.cos(sd); voglia.moltiplicatore = v / CORSA; moto.vx = voglia.dx * v; moto.vz = voglia.dz * v; passoMoto(moto, voglia, mappa); voglia.dx = vero.dx; voglia.dz = vero.dz; voglia.moltiplicatore = vero.mo; accumulo -= PASSO_MOTO; continue; }
        if (e >= f) { const c = Math.hypot(moto.vx, moto.vz); if (c > CORSA) { moto.vx *= 2 / c; moto.vz *= 2 / c; } } // lo scatto finisce dove finisce: niente scivolata oltre lo schianto
      }
      if (strada && moto.schiva <= 0 && (m || Math.hypot(voglia.dx, voglia.dz) < 0.1)) {
        const i = ((tempo - accumulo - strada.da) / strada.scala) * 60, c = strada.curva, a = Math.max(0, Math.min(c.length - 1, i)), b = Math.min(c.length - 1, a + PASSO_MOTO * 60 / strada.scala), val = (x: number) => { const n = Math.floor(x), w = x - n; return c[n] + ((c[n + 1] ?? c[n]) - c[n]) * w; };
        if (a >= c.length - 1) strada = null; else { const v = ((val(b) - val(a)) * strada.k) / PASSO_MOTO; if (Math.abs(v) > 0.02) { moto.x += Math.sin(moto.dir) * v * PASSO_MOTO; moto.z += Math.cos(moto.dir) * v * PASSO_MOTO; } }
      }
      const aTerra = moto.aTerra; passoMoto(moto, voglia, mappa); if (aTerra && !moto.aTerra && moto.vy > 1) { eroe.mossa('salto', 0.9); partita?.audio?.suona('salto', undefined, 0.8); } else if (!aTerra && moto.aTerra) partita?.audio?.suona('atterra', undefined, 0.7); voglia.salta = false; accumulo -= PASSO_MOTO;
    }
    passato.segna(tempo, moto.x, moto.z); const k = accumulo / PASSO_MOTO; pos.set(prima.x + (moto.x - prima.x) * k, prima.y + (moto.y - prima.y) * k, prima.z + (moto.z - prima.z) * k);
    { const sx = scartoX.passo(dt), sz = scartoZ.passo(dt), [ax, az] = peso.passo(pos.x + sx, pos.z + sz, dt), dx = sx + ax, dz = sz + az; if (dx || dz) { const su = pos.y - mappa.altezza(pos.x, pos.z); pos.x += dx; pos.z += dz; pos.y = mappa.altezza(pos.x, pos.z) + su; } } // una correzione si assorbe, non si vede: parte piano e arriva piano, coi piedi per terra
    let dd = moto.dir - prima.dir; if (dd > Math.PI) dd -= 6.28319; if (dd < -Math.PI) dd += 6.28319; const dir = voltato.gira(prima.dir + dd * k, dt);
    /* contro un muro o una salita il tasto è premuto ma non si va: il corpo si ferma invece di correre sul posto */ const v = Math.min(Math.hypot(moto.vx, moto.vz), moto.fatta); contro = v < 0.25 * Math.hypot(moto.vx, moto.vz) ? contro + dt : 0; const st: Azione = partita?.morto ? 'morto' : moto.schiva > 0 ? 'schiva' : v > 3.2 ? 'corre' : v > 0.25 ? 'cammina' : 'fermo';
    eroe.radice.position.copy(pos); eroe.radice.rotation.y = dir; { const vuole = Math.min(1, Math.hypot(voglia.dx, voglia.dz)); eroe.intento = !partita?.morto && moto.schiva <= 0 && moto.aTerra ? { vel: contro > 0.12 ? v : vuole * CORSA * voglia.moltiplicatore, dir: vuole > 0.05 && voglia.guarda === null ? Math.atan2(voglia.dx, voglia.dz) : dir } : null; } vista.altezzaSguardo = sguardo0 + (eroe.rialzo ?? 0); effetti.scia.sella = eroe.aCavallo ? 1 : 0; eroe.stato(st, v); effetti.scia.coppia = eroe.coppia; effetti.lama.ferro = eroe.baseLama; const tratti = effetti.scia.attiva ? Math.min(6, Math.ceil(dt / (qualita === 'bassa' ? 0.009 : 0.0045))) : 1; let gira = dir - girato; gira = Math.atan2(Math.sin(gira), Math.cos(gira)); // la lama fa anche 90 gradi in un fotogramma: si misura più volte, così il nastro resta tondo
    for (let i = 1; i < tratti; i++) { eroe.radice.position.lerpVectors(disegnato, pos, i / tratti); eroe.radice.rotation.y = girato + gira * i / tratti; eroe.aggiorna(dt / tratti, camera.position.distanceTo(pos)); eroe.radice.updateMatrixWorld(true); eroe.puntaLama.getWorldPosition(punta); eroe.baseLama.getWorldPosition(base); effetti.scia.aggiorna(tempo - dt * (1 - i / tratti), punta, base); }
    eroe.radice.position.copy(pos); disegnato.copy(pos); eroe.radice.rotation.y = girato = dir; eroe.aggiorna(dt / tratti, camera.position.distanceTo(pos)); eroe.radice.updateMatrixWorld(true); posaPronta(eroe.radice);
    if (!m) autore.dir = prima.dir + dd * k;
    eroe.puntaLama.getWorldPosition(punta); eroe.baseLama.getWorldPosition(base); effetti.destra.setFromMatrixColumn(camera.matrixWorld, 0); effetti.occhio.copy(camera.position); effetti.particelle.eroe.set(pos.x, pos.y, pos.z, 1); effetti.aggiorna(tempo, punta, base); energia.aggiorna(); for (const q of pietre) q.aggiorna(dt, tempo);
    vista.folla = partita?.regista.intorno(pos.x, pos.z) ?? 0; eroe.allerta = vista.folla > 0; vista.affronto = partita?.affronto ?? null; { const b = partita?.affronto; eroe.sguardo = b ? { x: b.fx, y: b.y + (b.corpo?.altezza ?? 1.6) * 0.7, z: b.fz } : null; } ascolta(dt); vista.aggiorna(dt, pos.x, pos.y, pos.z, v > 4); calpesta(dt, (partita?.regista ?? registaProva)?.attori.values() ?? [], pos.x, pos.z); mondo.aggiorna(dt, tempo, camera, pos); { const c = (mondo as { atmosfera?: import('./mondo/atmosfera.ts').Atmosfera }).atmosfera; effetti.particelle.aria.value.setRGB(1, 1, 1); effetti.particelle.asciutto.value = c ? 1 - 0.65 * c.cielo.pioggia : 1; if (c) effetti.particelle.aria.value.lerp(LUNARE, Math.max(c.notte, 0.35 * c.cielo.pioggia)); else if (sotto || (passaggio.dentro && !passaggio.guerra)) effetti.particelle.aria.value.setRGB(0.62, 0.5, 0.4); if (c) partita?.audio?.cielo?.(c.notte, c.cielo.pioggia, c.tuono > 0 && c.tuono <= dt); } if (paesani && !passaggio.dentro) { paesani.folla = comparse?.folla.tutte.size ?? 0; paesani.aggiorna(dt, tempo, camera, pos); }
    registaProva?.aggiorna(dt, tempo, camera.position); if (folla && partita?.stato && W.PRONTO) for (const e of folla.aggiorna(dt, partita.ora)) partita.riceve(e); partita?.aggiorna(dt, tempo, camera, { dx: voglia.dx * va, dz: voglia.dz * va, salta, inScatto: moto.schiva > 0 || (m?.spinta ?? 0) > 2, fermati: va === 0 && moto.schiva <= 0 }, vista.giro, doveSono()); passaggio.segna(partita, pos, miaSquadra(), eroe);
    bagliore.cala(Math.max(effetti.lama.viva, energia.accesa)); potenziamenti.aggiorna(dt, tempo, camera); // un'abilità accesa abbassa il bagliore della lama, non quello dell'armatura
  }

  if (vuota && parametri.has('bersagli')) { registaProva = new Regista(scena, effetti, mappa.altezza, { vicino: 0, scuoti: (f) => vista.scuoti(f), ioMorto() {}, ioRialzato() {}, ioColpito() {}, correggi() {}, io: () => ({ x: pos.x, z: pos.z, dir: autore.dir }) }); registaProva.io = -2; bersagli = new Bersagli(registaProva, parametri.get('bersagli') || 'lupo_grigio'); bersagli.schiera(moto.x, moto.z, numero('dir', moto.dir)); }

  if (sotto) (mondo as any).sigilli.avvisa = (x: number, y: number, z: number) => partita?.audio?.suona('sigillo_apre', { x, y, z }, 1);
  /* ?chiuse=sigillo_ossari&apre=2.5: il sigillo chiuso, che si apre dopo tot secondi */ if (sotto && parametri.has('apre')) { const q = numero('apre', 2), via = parametri.get('chiuse')!.split(',')[0]; const conta = () => { if (tempo >= q) (mondo as any).sigilli.apri(via); else requestAnimationFrame(conta); }; conta(); }

  // copioni per i video (docs/20.22): gli stessi comandi di un giocatore, a tempi fissi
  type Copione = (t: number, a: (x: AzioneGioco) => void, v: CameraGioco) => void;
  const righe: Record<string, [number, AzioneGioco][]> = { guarda: [], /* una passeggiata sempre dritta */ dritto: [[0.6, { a: 'muovi', x: 0, y: 1 }]],
    corsa: [[0.4, { a: 'muovi', x: 0, y: 1 }], [2.6, { a: 'muovi', x: 0.7, y: 0.7 }], [3.6, { a: 'muovi', x: -0.6, y: 0.8 }], [4.6, { a: 'schiva' }], [5.2, { a: 'muovi', x: 0, y: 1 }], [6.6, { a: 'muovi', x: 0, y: 0 }]],
    /* verso chi guarda: fermo, camminata, corsa, serie e abilità una dopo l'altra */ mosse: [[0.8, { a: 'muovi', x: 0, y: -0.25 }], [3, { a: 'muovi', x: 0, y: -1 }], [4.6, { a: 'muovi', x: 0, y: 0 }], [5.1, { a: 'attacca', premuto: true }], [7.8, { a: 'attacca', premuto: false }], [8.2, { a: 'abilita', casella: 0 }], [9.7, { a: 'abilita', casella: 1 }], [11, { a: 'abilita', casella: 2 }], [12.6, { a: 'abilita', casella: 3 }]],
    combattimento: [[0.5, { a: 'attacca', premuto: true }], [2.2, { a: 'attacca', premuto: false }], [2.5, { a: 'abilita', casella: 0 }], [4.2, { a: 'abilita', casella: 1 }], [5.6, { a: 'abilita', casella: 2 }], [8, { a: 'abilita', casella: 3 }]],
  };
  // chi gioca da solo nei video: va dal mostro più vicino, lo attacca, usa le abilità pronte (?copione=caccia)
  let prossimaAb = 1.5, tiene = false, guardaFino = 0, svolta = 0, t1 = 0, caduta = false; /** ?lato=1.4: solo colpi normali, ripresi di fianco, per guardare come il nemico li accusa */ const lato = numero('lato', 0), /** ?copione=caccia&pronte=1: tutte le abilità della barra una dopo l'altra, senza attese e con nemici che non muoiono, per giudicarle */ pronte = parametri.has('pronte'); /** ?da=9: si attacca da questa distanza (arco, magie). ?fermi=1: i nemici restano dove sono, per guardare i tiri */ const daQui = numero('da', 2.4), fermi = parametri.has('fermi') ? new Map<number, { x: number; z: number }>() : null; const branco = parametri.get('branco')?.split(','); let miei: { id: number; morto?: boolean }[] | undefined; let turno = 0, prove = 0; const caccia: Copione = (t, a, v) => {
    if (fermi && aPassi) for (const e of aPassi.sim.mondo.entita.values()) { if (e.tipo !== 'mostro') continue; const q = fermi.get(e.id); if (q) { e.x = q.x; e.z = q.z; } else fermi.set(e.id, { x: e.x, z: e.z }); }
    /* ?branco=orso_bruno,lupo_nero,lupo_nero: solo questi, che muoiono davvero e vengono sostituiti: per i video in cui si guardano danni e barre della vita */
    if (branco && aPassi && partita?.stato && t > 0.2) { const m = aPassi.sim.mondo, io = m.giocatori.get(partita.io)!; if (!miei) { miei = []; for (const e of [...m.entita.values()]) if (e.tipo === 'mostro' && Math.hypot(e.x - io.x, e.z - io.z) < 90) m.togli(e.id, 'uscito'); }
      for (let vivi = miei.filter((e) => !e.morto).length; vivi < Math.min(4, branco.length); vivi++) { const n = miei.length, g = v.giro + [0, 0.5, -0.45, 0.9, -0.85][n % 5]!, d = n < 4 ? 8 + n : 13; miei.push(m.s.mostri.crea(branco[n % branco.length]!, io.x + Math.sin(g) * d, io.z + Math.cos(g) * d, { livello: numero('livelloNemici', 12), bersaglio: partita.io })); } }
    if (pronte && aPassi && partita?.stato) { const m = aPassi.sim.mondo, io = m.giocatori.get(partita.io); if (!branco) for (const e of m.entita.values()) if (!e.morto) e.vita = e.vitaMax; if (io) { io.vita = io.vitaMax; io.g.stato.mana = io.g.stato.manaMax; for (const q of io.g.stato.abilita) q.prontaA = 0; } const id = partita.stato.barra[turno % 6]; if (!id || prove > 12 || (azioni.ora && azioni.nome === id)) { turno++; prove = 0; if (id) prossimaAb = t + 1.9; } }
    /* ?cade=<id della Pietra>: nei video una Pietra cade davanti */ if (!caduta && t > 0.3 && aPassi && parametri.has('cade')) { caduta = true; aPassi.sim.mondo.s.pietre.faiCadere(parametri.get('cade')!, moto.x + Math.sin(v.giro) * 9, moto.z + Math.cos(v.giro) * 9); }
    const passata = Math.min(0.1, t - t1); t1 = t; if (azioni.ora && azioni.nome !== 'attacco') guardaFino = t + 0.3; if (t < guardaFino) { if (partita) partita.meta = null; svolta *= Math.exp(-10 * passata); v.giro += svolta * passata; return; } // chi gioca guarda dove è andato il colpo, poi cerca il prossimo
   
    if (!partita?.stato || partita.morto || t < 0.6) return; const r = partita.regista; let b = r.bersaglio !== null ? r.attori.get(r.bersaglio) : undefined; if (!b || b.azione === 'morto') { b = undefined; let d0 = 60; for (const q of r.attori.values()) { if (!r.nemico(q) || q.azione === 'morto') continue; const d = Math.hypot(q.x - moto.x, q.z - moto.z); if (d < d0) { d0 = d; b = q; } } if (b) partita.scegli(b.scheda.id); }
    if (!b) { if (tiene) a({ a: 'attacca', premuto: tiene = false }); return; } const dx = b.x - moto.x, dz = b.z - moto.z, d = Math.hypot(dx, dz), dg = Math.atan2(dx, dz) + (d < Math.max(5, daQui + 2) ? lato : 0) - v.giro; if (lato) v.aiuto = false; svolta += (Math.atan2(Math.sin(dg), Math.cos(dg)) * (d < Math.max(5, daQui + 2) ? 0.25 : 1.1) - svolta) * (1 - Math.exp(-5 * passata)); v.giro += svolta * passata;
    if (d > daQui) { if (tiene) a({ a: 'attacca', premuto: tiene = false }); partita.meta = { x: b.x, z: b.z }; } else { partita.meta = null; if (!tiene) a({ a: 'attacca', premuto: tiene = true }); if (t > prossimaAb && pronte) { a({ a: 'abilita', casella: turno % 6 }); prove++; prossimaAb = t + 0.2; } else if (t > prossimaAb && !lato) { const i = partita.stato.barra.findIndex((id) => id && partita!.pronta(id)); if (i >= 0) { a({ a: 'abilita', casella: i }); prossimaAb = t + 1.7; } } }
  };
  // ?copione=passeggio: giro della piazza di corsa, fermata e volto in primo piano
  let t2 = 0, corsa = 0; const passeggio: Copione = (t, a, v) => {
    const d = Math.min(0.1, t - t2), y = t > 0.5 && t < 6 ? 1 : 0; t2 = t; if (y !== corsa) a({ a: 'muovi', x: 0, y: corsa = y });
    const giro = t > 1.3 && t < 3.2 ? Math.PI / 1.9 : t > 6.4 && t < 8.8 ? Math.PI / 2.4 : 0; svolta += (giro - svolta) * (1 - Math.exp(-6 * d)); v.giro += svolta * d; if (t > 6.4) { const k = 1 - Math.exp(-1.2 * d); v.distanzaVoluta += (4 - v.distanzaVoluta) * k; v.altezzaSguardo += (1.25 - v.altezzaSguardo) * k; }
  };
  // ?copione=veste: si mettono e si tolgono arma e armatura, da fermi e di corsa; la camera gira piano
  const CAMBI: [number, 'arma' | 'veste', string | undefined][] = [[0.8, 'veste', 'pesante'], [2.4, 'arma', 'mano'], [3.7, 'arma', 'spadone_10'], [5.3, 'veste', undefined], [6.9, 'arma', 'spada_10'], [8.2, 'veste', 'pesante'], [8.7, 'arma', 'spadone_10']]; let cambio = 0;
  const veste: Copione = (t, a, v) => { v.giro += 0.0045; if (cambio === 0) { eroe.impugna('spada_10'); eroe.indossa?.(undefined); } while (cambio < CAMBI.length && t > CAMBI[cambio][0]) { const [, che, id] = CAMBI[cambio++]; if (che === 'arma') { eroe.impugna(id); partita?.audio?.suona(id === 'mano' ? 'arma_riposta' : 'arma_presa'); } else { eroe.indossa?.(id); partita?.audio?.suona(id ? 'armatura_messa' : 'armatura_tolta'); } } const y = t > 7.6 && t < 10 ? 1 : 0; if (y !== corsa) a({ a: 'muovi', x: 0, y: corsa = y }); };
  // ?copione=duello: uno sfidante vero nella stessa simulazione, che si avvicina, colpisce e usa le sue abilità
  let rivale = -1, passoR = 0, nR = 0, abR = 2.2; const duello: Copione = (t, a, v) => {
    const sim = aPassi?.sim, io = partita?.io; if (!sim || !partita?.stato || t < 0.2) return;
    if (rivale < 0) {
      rivale = sim.entra({ t: 'entra', nome: 'Kaelin', classe: 'guerriero', corpo: 'm', regno: regno === 'solenne' ? 'umbrar' : 'solenne' }); const e = sim.mondo.giocatori.get(rivale), g = sim.mondo.s.giocatore, mio = sim.mondo.giocatori.get(io);
      while (e.g.stato.livello < partita.stato.livello) g.esperienza(e, e.g.stato.espPerSalire); sim.comando(rivale, { t: 'via', id: parametri.get('rivale') ?? 'via_scudo' }); for (const q of e.g.stato.abilita) q.livello = 10; g.ricalcola(e); e.vita = e.vitaMax; e.g.stato.mana = e.g.stato.manaMax;
      e.x = mio.x + Math.sin(vista.giro) * 6; e.z = mio.z + Math.cos(vista.giro) * 6; e.dir = vista.giro + Math.PI; sim.rientra(rivale); sim.comando(rivale, { t: 'duello', azione: 'proponi', chi: io }); sim.comando(io, { t: 'duello', azione: 'accetta', chi: rivale }); return;
    }
    const e = sim.mondo.giocatori.get(rivale), mio = sim.mondo.giocatori.get(io); sim.ritira(rivale);
    if (t > 3.6 && t - passoR > 0.1 && !e.morto) {
      const dt = t - passoR, dx = mio.x - e.x, dz = mio.z - e.z, d = Math.hypot(dx, dz) || 1, dir = Math.atan2(dx, dz); passoR = t;
      if (d > 2) { const m = Math.min(d - 1.8, 5 * Math.min(0.15, dt)); sim.comando(rivale, { t: 'muovi', n: ++nR, dx: dx / d, dz: dz / d, x: e.x + (dx / d) * m, z: e.z + (dz / d) * m }); }
      else { sim.comando(rivale, { t: 'muovi', n: ++nR, dx: 0, dz: 0, x: e.x, z: e.z }); const q = t > abR && e.g.stato.abilita.find((w: { livello: number; prontaA: number; mana: number }) => w.livello > 0 && w.prontaA <= sim.mondo.ora && w.mana <= e.g.stato.mana); if (q) { abR = t + 2.4; sim.comando(rivale, { t: 'abilita', n: ++nR, id: q.id, dir, bersaglio: io, punto: { x: mio.x, z: mio.z } }); } else sim.comando(rivale, { t: 'attacca', n: ++nR, dir, bersaglio: io }); }
    }
    if (t > 3.4) caccia(t, a, v);
  };
  // ?copione=canti&canto=ritorno|segnalibro|richiamo|rialza|livello|fuochi_fiore|fuochi_salice|fuochi_festa: le cose che si fanno stando fermi cinque secondi. &rotto=3: interrotto dopo tanti secondi. &verso=x,z: dove porta il ritorno. Il compagno da rialzare è vero, nella stessa simulazione
  let compagno = -1, cantato = false; const canti: Copione = (t) => {
    const sim = aPassi?.sim, io = partita?.io; if (!sim || !partita?.stato || t < 0.2) return; const m = sim.mondo, mio = m.giocatori.get(io), id = parametri.get('canto') ?? 'ritorno', d = numero('dir', moto.dir);
    if (id === 'rialza' && compagno < 0) { compagno = sim.entra({ t: 'entra', nome: 'Mirea', classe: 'sciamana', corpo: 'f', regno }); const e = m.giocatori.get(compagno); e.x = mio.x + Math.sin(d) * 1.6; e.z = mio.z + Math.cos(d) * 1.6; e.dir = d + 1.4; sim.rientra(compagno); }
    if (compagno >= 0) { sim.ritira(compagno); const e = m.giocatori.get(compagno); if (t > 0.9 && !e.morto && !cantato) { e.vita = 0; e.morto = true; e.azione = 'morto'; m.manda({ t: 'caduto', chi: e.id }, { vicino: e }); m.annuncia('morte', { chi: e }); } }
    if (!cantato && t > (id === 'rialza' ? 2.6 : 1)) { cantato = true; if (id === 'rialza') sim.comando(io, { t: 'rialza', chi: compagno }); else if (id === 'livello') m.manda({ t: 'livello', chi: io!, livello: 17 }, { vicino: mio }); else if (id.startsWith('fuochi_')) m.manda({ t: 'effetto', su: io!, id, durata: 0, attivo: false }, { vicino: mio }); else m.s.canti.inizia(mio, { id, op: 'usa', sec: 5, fine() { const v = parametri.get('verso')?.split(',').map(Number); if (v && id !== 'richiamo') { mio.x = v[0]; mio.z = v[1]; m.manda({ t: 'correggi', n: mio.g!.n, x: mio.x, z: mio.z }, { solo: io }); } } }); }
    if (cantato && parametri.has('rotto') && t > numero('rotto', 3)) mio.x += 0.6;
  };
  // ?copione=cade&legge=brace: una Pietra vera cade a otto metri, il gruppo di mostri esce, un'ondata, poi si rompe. Con i suoni e il bottino veri
  let pietraVera = -1, passoP = 0; const cade: Copione = (t, a, v) => {
    const sim = aPassi?.sim, io = partita?.io; if (!sim || !partita?.stato || t < 0.6) return; const m = sim.mondo, mio = m.giocatori.get(io); if (pietraVera < 0) { const d = numero('lontana', 8), g = numero('dir', vista.giro); pietraVera = m.s.pietre.faiCadere(parametri.get('legge') ?? 'branco', mio.x + Math.sin(g) * d, mio.z + Math.cos(g) * d); }
    mio.vita = mio.vitaMax; const e = m.entita.get(pietraVera); if (e && passoP === 0 && t > 8.5) { passoP = 1; e.vita = e.vitaMax * 0.6; } if (e && passoP === 1 && t > numero('rompi', 11.5)) { passoP = 2; e.vita = 0; m.annuncia('morte', { chi: e, da: mio }); } if (t > 6.3) caccia(t, a, v);
  };
  // ?copione=capi&nemici=orso_bruno,vecchio_grugno&ogni=7: un nemico alla volta davanti all'eroe, e ognuno fa subito il suo colpo speciale. Per guardare il segnale di pericolo e quello che succede dopo
  let quale = -1, chiCapo = -1; const capi: Copione = (t, a, v) => {
    const sim = aPassi?.sim, io = partita?.io; if (!sim || !partita?.stato || t < 0.6) return; const m = sim.mondo, mio = m.giocatori.get(io), lista = (parametri.get('nemici') ?? 'orso_bruno').split(','), ogni = numero('ogni', 7), k = Math.min(lista.length - 1, Math.floor((t - 0.6) / ogni)); mio.vita = mio.vitaMax;
    const e = m.entita.get(chiCapo); if (e && !e.morto) { const tardi = t - 0.6 > (k + 1) * ogni - 1.6 || quale < k; if (tardi) e.vita = Math.min(e.vita, 1); else { e.vita = e.vitaMax; const ia = e.m as unknown as { prossimaSpeciale: number }; ia.prossimaSpeciale = Math.min(ia.prossimaSpeciale, m.ora + 1.6); } }
    if (quale < k && (!e || e.morto)) { quale = k; chiCapo = m.s.mostri.crea(lista[k], mio.x + Math.sin(v.giro) * 6, mio.z + Math.cos(v.giro) * 6, { livello: numero('livello', 16), bersaglio: io! }).id; } caccia(t, a, v);
  };
  // ?gruppo=5 (fino a 7), con qualunque copione: compagni veri nella stessa simulazione, ognuno con la sua classe, la sua arma e le sue abilità. Seguono, circondano il nemico più vicino, chi tira resta lontano
  const COMPAGNI = [['Mirea', 'sciamana', 'f', 'via_fenice', 'ventaglio_10', 7], ['Kaelin', 'guerriero', 'm', 'via_scudo', 'spada_10', 1.9], ['Selin', 'ninja', 'f', 'via_arco', 'arco_10', 9], ['Dorian', 'eclissario', 'm', 'via_lama_oscura', 'spada_10', 1.9], ['Brannor', 'guerriero', 'm', 'via_lama', 'spadone_10', 2.1], ['Ivena', 'eclissario', 'f', 'via_eclissi', 'spada_10', 8], ['Teo', 'ninja', 'm', 'via_pugnale', 'pugnali_10', 1.7]] as const;
  const amici: { id: number; n: number; ab: number; /** sta correndo; fino a quando resta dov'è */ va: boolean; sta: number }[] = []; let passoA = 0; const conAmici = (t: number) => {
    const sim = aPassi?.sim, io = partita?.io; if (!sim || !partita?.stato || t < 0.2) return; const m = sim.mondo, mio = m.giocatori.get(io), quanti = Math.min(COMPAGNI.length, numero('gruppo', 0));
    if (amici.length < quanti) for (let i = 0; i < quanti; i++) {
      const [nome, classe, corpo, via, arma] = COMPAGNI[i], id = sim.entra({ t: 'entra', nome, classe, corpo, regno }), e = m.giocatori.get(id), g = m.s.giocatore; while (e.g.stato.livello < partita.stato.livello) g.esperienza(e, e.g.stato.espPerSalire); sim.comando(id, { t: 'via', id: via }); if (!e.g.stato.via) e.g.stato.via = via;
      for (const q of e.g.stato.abilita) q.livello = Math.min(10, partita.stato.livello >> 1); const w = e.g.stato.indossato.arma; if (w) { w.id = arma; e.aspetto = { ...e.aspetto, arma }; } g.ricalcola(e); e.vita = e.vitaMax; e.g.stato.mana = e.g.stato.manaMax;
      const b = vista.giro + 1.9 + (i / Math.max(1, quanti - 1)) * 2.5, d = 2.2 + (i % 2) * 1.1; e.x = mio.x + Math.sin(b) * d; e.z = mio.z + Math.cos(b) * d; e.dir = vista.giro; sim.rientra(id); amici.push({ id, n: 0, ab: 1.5 + i * 0.45, va: false, sta: 0 }); sim.comando(io, { t: 'gruppo', azione: 'invita', chi: id }); sim.comando(id, { t: 'gruppo', azione: 'accetta', chi: io });
    }
    for (const q of amici) sim.ritira(q.id); if (t - passoA < 0.1) return; const dt = Math.min(0.15, t - passoA); passoA = t;
    amici.forEach((q, i) => {
      const e = m.giocatori.get(q.id), vicino = COMPAGNI[i][5]; if (!e || e.morto) return; e.vita = e.vitaMax; e.g.stato.mana = e.g.stato.manaMax; let b: any = null, d0 = 16; for (const o of m.entita.values()) { if ((o.tipo !== 'mostro' && (o.tipo !== 'pietra' || t < 6.3)) || o.morto || Math.hypot(o.x - mio.x, o.z - mio.z) > 15) continue; const d = Math.hypot(o.x - e.x, o.z - e.z) + ((o.id * 7 + i * 3) % 5) * 1.6; if (d < d0) { d0 = d; b = o; } }
      const giro = !b ? 0 : b.tipo === 'pietra' ? Math.atan2(mio.x - b.x, mio.z - b.z) + (i % 2 ? 1 : -1) * (0.6 + (i >> 1) * 0.55) : Math.atan2(e.x - b.x, e.z - b.z) + Math.sin(i * 2.1) * 0.25, largo = b?.tipo === 'pietra' ? 1.1 : 0, qx = b ? b.x + Math.sin(giro) * (vicino + largo) : mio.x + Math.sin(vista.giro + 2.2 + i) * 3, qz = b ? b.z + Math.cos(giro) * (vicino + largo) : mio.z + Math.cos(vista.giro + 2.2 + i) * 3, dx = qx - e.x, dz = qz - e.z, d = Math.hypot(dx, dz) || 1, /* come una persona: chi corre arriva fino in fondo, chi si è fermato resta un momento. Senza, si fermavano un decimo di secondo e ripartivano */ lontano = t > q.sta && (b ? Math.hypot(b.x - e.x, b.z - e.z) > vicino + largo + (q.va ? 0.12 : 0.5) : d > (q.va ? 0.3 : 1.2)); if (q.va && !lontano) q.sta = t + 0.45; q.va = lontano;
      if (lontano) { const s = Math.min(d, 5 * dt); sim.comando(q.id, { t: 'muovi', n: ++q.n, dx: dx / d, dz: dz / d, x: e.x + (dx / d) * s, z: e.z + (dz / d) * s }); return; }
      sim.comando(q.id, { t: 'muovi', n: ++q.n, dx: 0, dz: 0, x: e.x, z: e.z }); if (!b) return; const dir = Math.atan2(b.x - e.x, b.z - e.z), k = t > q.ab && e.g.stato.abilita.find((w: { livello: number; prontaA: number }) => w.livello > 0 && w.prontaA <= m.ora);
      if (k) { q.ab = t + 2.6 + (i % 3) * 0.5; sim.comando(q.id, { t: 'abilita', n: ++q.n, id: k.id, dir, bersaglio: b.id, punto: { x: b.x, z: b.z } }); } else sim.comando(q.id, { t: 'attacca', n: ++q.n, dir, bersaglio: b.id });
    });
  };
  let copione: Copione | null = parametri.get('copione') === 'capi' ? capi : parametri.get('copione') === 'cade' ? cade : parametri.get('copione') === 'caccia' ? caccia : parametri.get('copione') === 'duello' ? duello : parametri.get('copione') === 'passeggio' ? passeggio : parametri.get('copione') === 'veste' ? veste : parametri.get('copione') === 'canti' ? canti : null; const scelto = righe[parametri.get('copione') ?? '']; if (scelto) { let i = 0; const gira = numero('ruota', 0); let t0 = 0; copione = (t, a, v) => { v.giro += gira * (t - t0); t0 = t; while (i < scelto.length && scelto[i][0] <= t) a(scelto[i++][1]); }; }
  if (parametri.has('gruppo') && copione) { const suo = copione; copione = (t, a, v) => { conAmici(t); suo(t, a, v); }; }

  // ------------------------------------------------ preparazione: ogni materiale si compila adesso, non in battaglia
  const manuale = parametri.has('manuale') || parametri.has('ferma'); motore.adattiva = !manuale && !parametri.has('qualita');
  if (manuale) await (mondo as { pronto?: () => Promise<void> }).pronto?.(); // gli scatti aspettano che la valle sia tutta al suo posto
  bagliore.imposta({ arma: 'prova', piuArma: 9, piuArmatura: 9 }); passo(1 / 60); potenziamenti.mostra(true); effetti.mostraTutto(true); energia.mostra(true); try { if (partita) await provini(motore, effetti, partita.regista, pos, mappa.altezza, DATI_LUMERIA.branchi, () => { const uno = () => crea(mio.classe, mio.corpo); /* il corpo che c'è già: gli altri si scaricano quando si incontrano */ return [new AltroGiocatore(uno(), 'solenne'), new AltroGiocatore(uno(), 'umbrar'), new AltroGiocatore(uno(), 'umbrar').luccica(potenziamenti, true)]; }); } catch (e) { console.error('provini', e); } await motore.prepara(); await motore.prepara(daScaldare()); motore.disegna(); effetti.mostraTutto(false); energia.mostra(false); avanza(1);
  // la schermata si alza su un eroe vestito e armato: con una rete lenta i suoi pezzi possono arrivare per ultimi. Dopo un po' si comincia lo stesso
  if (partita && bagagli) { const p = partita, limite = performance.now() + 20000, aspetta = (ms: number) => new Promise<void>((f) => setTimeout(f, ms)); while (!p.aspettoMio && performance.now() < limite - 17000) await aspetta(50);
    if (p.aspettoMio) await Promise.race([Promise.allSettled(bagagli.bagaglio(mio.classe, mio.corpo, p.aspettoMio.arma, p.aspettoMio.armatura).map(caricaModello)).then(() => aspetta(30)), aspetta(Math.max(0, limite - performance.now()))]); }
  bagliore.scorda(diProva ?? partita?.aspettoMio);
  entrato = true; if (manuale) await apriFila(); // gli scatti aspettano tutto
  if (parametri.has('azione')) azioni.chiedi(parametri.get('azione')!, tempo);
  if (parametri.has('ferma')) { const n = numero('ferma', 30), l = numero('lento', 1); for (let i = 0; i < n; i++) passo((1 / 60) * l); }
  motore.disegna(); schermo.style.opacity = '0'; if (manuale) schermo.remove(); else setTimeout(() => schermo.remove(), 700);
  W.PASSO = (dt) => { const n = Math.max(1, Math.round(dt * 60)); for (let i = 0; i < n; i++) passo(dt / n); ritratti.aggiorna(dt); motore.disegna(); };
  W.MISURE = () => ({ quadro: vista.quadro, disegni: renderer.info.render.calls, triangoli: renderer.info.render.triangles, programmi: renderer.info.programs?.length, texture: renderer.info.memory.textures, scala: motore.scala });
  W.VAELORA = { bersagli, passaggio, folla, comparse, potenziamenti, bagliore, crea, scena, motore, vista, moto, effetti, autore, mondo, eroe, azione, partita, paesani, prova: (n: string | null) => { if (n && bersagli) bersagli.schiera(moto.x, moto.z, numero('dir', moto.dir)); if (n === 'attacco') { azioni.tenuto = true; azioni.intervallo = 0.55; } else azioni.tenuto = false; if (n) azioni.chiedi(n, tempo); } };
  if (!manuale) { let ultimo = performance.now(); renderer.setAnimationLoop((ora) => { const ms = Math.max(0, ora - ultimo); ultimo = ora; /* il primo fotogramma può essere "prima" di adesso: un tempo negativo mandava la camera lontanissima (schermo nero) */ motore.bilancia(ms); passo(Math.min(0.05, ms / 1000)); ritratti.aggiorna(Math.min(0.1, ms / 1000)); motore.disegna(); }); }
  Object.assign(W.VAELORA as object, { azioni, scena3d }); W.PRONTO = true; if (!manuale) setTimeout(() => void apriFila(), 700); // chi gioca comincia subito, il resto arriva mentre cammina
}
avvia().catch((e) => { console.error(e); document.querySelector('#caricamento p')!.textContent = /* qui i file dei testi possono non essere arrivati: si dice nelle due lingue */ 'Qualcosa non è partito. Ricarica la pagina. · Something didn’t start. Reload the page.'; });
