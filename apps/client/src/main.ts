import * as THREE from 'three';
import type { Azione, SchedaEntita } from '@vaelora/protocol';
import { caricaMappa, DATI_LUMERIA } from '@vaelora/mappe';
import type { AzioneGioco } from './contratti.ts';
import { Motore } from './grafica/motore.ts';
import { preparaCaricatore } from './grafica/carica.ts';
import { qualitaIniziale, LIVELLI, type Qualita } from './grafica/qualita.ts';
import { CameraGioco } from './gioco/camera.ts';
import { nuovoMoto, passoMoto, PASSO_MOTO, SCHIVATA_T, CORSA, type Voglia } from './gioco/movimento.ts';
import { Azioni } from './gioco/azioni.ts';
import { collegaComandi } from './comandi/tastiera.ts';
import { Effetti } from './effetti/abilita.ts';
import { PietraMistica } from './effetti/pietra.ts';
import { mondoProvvisorio, PersonaggioProvvisorio } from './gioco/provvisorio.ts';

const parametri = new URLSearchParams(location.search);
// inquadratura uguale alla bozza del villaggio di Daniele (riferimenti/LEGGIMI-riferimenti.md)
if (parametri.get('cam') === 'bozza-villaggio') for (const [k, v] of Object.entries({ pos: '0,6', dir: '3.1416', giro: '3.1416', alza: '0.052', dist: '6.5', campo: '52', sguardo: '2.05', ferma: '20', qualita: 'alta' })) if (!parametri.has(k)) parametri.set(k, v);
const numero = (k: string, d: number) => (parametri.has(k) ? +parametri.get(k)! : d);
const barra = document.querySelector<HTMLElement>('#caricamento b')!, schermo = document.querySelector<HTMLElement>('#caricamento')!;
const avanza = (f: number) => { barra.style.transform = `scaleX(${f})`; };
const W = window as unknown as { PRONTO?: boolean; PASSO?: (dt: number) => void; MISURE?: () => unknown; VAELORA?: unknown };

/** Le parti fatte da altri si caricano se ci sono: il gioco parte comunque. */
const parti = { ...import.meta.glob('./mondo/index.ts'), ...import.meta.glob('./personaggi/index.ts'), ...import.meta.glob('./interfaccia/index.ts'), ...import.meta.glob('./audio/index.ts') };
async function parte<T>(nome: string): Promise<T | null> { const f = parti[`./${nome}/index.ts`]; return f ? ((await f()) as T) : null; }

async function avvia() {
  const qualita = (parametri.get('qualita') as Qualita) ?? qualitaIniziale();
  const motore = new Motore(document.querySelector('#scena')!, qualita); const { scena, camera, renderer } = motore; const livello = LIVELLI[qualita];
  preparaCaricatore(renderer, livello.anisotropia); avanza(0.05);
  const mappa = caricaMappa('valle_lumeria');

  const [mMondo, mPers] = await Promise.all([parte<any>('mondo'), parte<any>('personaggi')]);
  let mondo: ReturnType<typeof mondoProvvisorio>; let eroe: any;
  try { mondo = mMondo ? await mMondo.creaMondo(scena, { qualita, renderer, avanzamento: (f: number) => avanza(0.05 + f * 0.6) }) : mondoProvvisorio(scena, mappa); }
  catch (e) { console.error('mondo', e); mondo = mondoProvvisorio(scena, mappa); }
  let crea = () => new PersonaggioProvvisorio() as any;
  try { if (mPers) { const modello = await mPers.caricaPersonaggio('guerriero'); crea = () => new mPers.Personaggio(modello); } } catch (e) { console.error('personaggio', e); }
  eroe = crea(); scena.add(eroe.radice); avanza(0.8);
  const s = mondo.sole.shadow; s.mapSize.set(livello.ombre, livello.ombre); const R = livello.raggioOmbre;
  Object.assign(s.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 220 }); s.camera.updateProjectionMatrix(); s.bias = -0.0004; s.normalBias = 0.03;

  // ------------------------------------------------ stato del proprio personaggio
  const nascita = DATI_LUMERIA.nascita; const [px, pz] = (parametri.get('pos') ?? `${nascita.x},${nascita.z}`).split(',').map(Number);
  const moto = nuovoMoto(px, pz, numero('dir', nascita.dir), mappa); const prima = { ...moto }; const voglia: Voglia = { dx: 0, dz: 0, salta: false, moltiplicatore: 1, guarda: null };
  const vista = new CameraGioco(camera, (a, b) => mondo.collisioniCamera(a, b), mappa.altezza);
  vista.giro = numero('giro', nascita.dir); vista.alza = numero('alza', 0.13); vista.distanza = vista.distanzaVoluta = numero('dist', 6.4); vista.campo = numero('campo', 50); vista.altezzaSguardo = numero('sguardo', 1.62);
  const levetta = { x: 0, y: 0 }; let tempo = 0, fermo = 0, accumulo = 0, cariche = 2, ricarica = 0;
  const pos = new THREE.Vector3(moto.x, moto.y, moto.z), petto = new THREE.Vector3(), punta = new THREE.Vector3(), base = new THREE.Vector3();
  const autore = { pos, dir: moto.dir, petto: () => petto.set(pos.x, pos.y + 1.22, pos.z) };
  const effetti = new Effetti(scena, mappa.altezza, livello.particelle, { scuoti: (f) => vista.scuoti(f), ferma: (t) => { fermo = Math.max(fermo, t); } }, qualita === 'bassa' ? 1 : 2);
  eroe.evento = (n: string) => { if (n === 'passo') effetti.passo(pos.x, pos.z); else if (n === 'scia_inizio') effetti.scia.attiva = true; else if (n === 'scia_fine') effetti.scia.attiva = false; };

  const versoCamera = () => { const s = Math.sin(vista.giro), c = Math.cos(vista.giro); voglia.dx = s * levetta.y - c * levetta.x; voglia.dz = c * levetta.y + s * levetta.x; const l = Math.hypot(voglia.dx, voglia.dz); if (l > 1) { voglia.dx /= l; voglia.dz /= l; } };
  const azioni = new Azioni((nome, m, combo) => {
    voglia.guarda = Math.hypot(voglia.dx, voglia.dz) > 0.1 ? Math.atan2(voglia.dx, voglia.dz) : vista.giro; if (parametri.has('dir')) voglia.guarda = numero('dir', 0);
    autore.dir = voglia.guarda; eroe.mossa(m.id, m.durata);
    if (nome === 'attacco') effetti.fendente(autore, combo, m.durata); else if (nome === 'ruota_tempesta') effetti.ruotaTempesta(autore, m.durata); else if (nome === 'carica_leone') effetti.caricaLeone(autore, m.durata); else if (nome === 'fendente_sole') effetti.fendenteSole(autore, m.durata); else effetti.furia(autore, m.durata, nome === 'lama_ardente');
    if (nome === 'lama_ardente') effetti.scia.brucia(true);
  }, () => {});
  const casella = ['ruota_tempesta', 'carica_leone', 'fendente_sole', 'furia_guerriera', 'lama_ardente'];
  const azione = (a: AzioneGioco) => {
    if (a.a === 'muovi') { levetta.x = a.x; levetta.y = a.y; } else if (a.a === 'camera') vista.trascina(a.dx, a.dy); else if (a.a === 'zoom') vista.zoom(a.d);
    else if (a.a === 'attacca') { azioni.tenuto = a.premuto; if (a.premuto) azioni.chiedi('attacco', tempo); } else if (a.a === 'abilita') { if (casella[a.casella]) azioni.chiedi(casella[a.casella], tempo); } else if (a.a === 'salta') voglia.salta = true;
    else if (a.a === 'schiva' && cariche > 0 && moto.schiva <= 0) { cariche--; versoCamera(); azioni.interrompi(); effetti.annullaInArrivo(); effetti.scia.attiva = false; moto.schiva = SCHIVATA_T; moto.schivaDir = Math.hypot(voglia.dx, voglia.dz) > 0.1 ? Math.atan2(voglia.dx, voglia.dz) : moto.dir; eroe.mossa('schivata', SCHIVATA_T); effetti.schivata(autore); }
  };
  collegaComandi(motore.tela, azione);

  const interfaccia = parametri.get('interfaccia') === '0' ? null : (await parte<any>('interfaccia'))?.creaInterfaccia(document.querySelector('#interfaccia')!, { invia() {}, azione, tocco: matchMedia('(pointer: coarse)').matches });
  void interfaccia; void (null as unknown as SchedaEntita);

  const pietre: PietraMistica[] = [];
  if (parametri.has('pietra')) { // scena di prova: ?pietra=branco&cadetra=2.6
    const g = numero('dir', nascita.dir), d = numero('lontana', 11), q = new PietraMistica(scena, effetti, mappa.altezza, px + Math.sin(g) * d, pz + Math.cos(g) * d, parametri.get('pietra')!, (f) => vista.scuoti(f)); pietre.push(q); q.cade(0, numero('cadetra', 2.6));
  }

  // ------------------------------------------------ un passo di gioco
  function passo(dt: number) {
    if (fermo > 0) { fermo -= dt; dt *= 0.06; } // fermo immagine: solo un respiro, mai la camera
    tempo += dt; accumulo += dt; copione?.(tempo, azione, vista);
    if (cariche < 2 && (ricarica += dt) > 1.1) { cariche++; ricarica = 0; }
    versoCamera(); azioni.aggiorna(tempo);
    const m = azioni.ora; const e = azioni.avanzamento(tempo);
    voglia.moltiplicatore = m ? m.velocita : 1; if (!m) voglia.guarda = null;
    while (accumulo >= PASSO_MOTO) {
      Object.assign(prima, moto);
      if (m?.spinta && moto.schiva <= 0) { // spostamento della mossa: curva morbida nella parte centrale
        const [i, f] = m.id === 'carica_leone' ? [0.12, 0.74] : [0.2, 0.5];
        if (e > i && e < f) { const v = m.spinta / ((f - i) * m.durata); const sd = moto.dir, vero = { dx: voglia.dx, dz: voglia.dz, mo: voglia.moltiplicatore }; voglia.dx = Math.sin(sd); voglia.dz = Math.cos(sd); voglia.moltiplicatore = v / CORSA; moto.vx = voglia.dx * v; moto.vz = voglia.dz * v; passoMoto(moto, voglia, mappa); voglia.dx = vero.dx; voglia.dz = vero.dz; voglia.moltiplicatore = vero.mo; accumulo -= PASSO_MOTO; continue; }
      }
      passoMoto(moto, voglia, mappa); voglia.salta = false; accumulo -= PASSO_MOTO;
    }
    const k = accumulo / PASSO_MOTO; pos.set(prima.x + (moto.x - prima.x) * k, prima.y + (moto.y - prima.y) * k, prima.z + (moto.z - prima.z) * k);
    let dd = moto.dir - prima.dir; if (dd > Math.PI) dd -= 6.28319; if (dd < -Math.PI) dd += 6.28319; const dir = prima.dir + dd * k;
    const v = Math.hypot(moto.vx, moto.vz); const st: Azione = moto.schiva > 0 ? 'schiva' : v > 3.2 ? 'corre' : v > 0.25 ? 'cammina' : 'fermo';
    eroe.radice.position.copy(pos); eroe.radice.rotation.y = dir; eroe.stato(st, v); eroe.aggiorna(dt, camera.position.distanceTo(pos)); eroe.radice.updateMatrixWorld(true);
    if (!m) autore.dir = dir;
    eroe.puntaLama.getWorldPosition(punta); eroe.baseLama.getWorldPosition(base); effetti.aggiorna(tempo, punta, base); for (const q of pietre) q.aggiorna(dt, tempo);
    vista.aggiorna(dt, pos.x, pos.y, pos.z, v > 4); mondo.aggiorna(dt, tempo, camera, pos);
  }

  // copioni per i video (docs/20.22): gli stessi comandi di un giocatore, a tempi fissi
  type Copione = (t: number, a: (x: AzioneGioco) => void, v: CameraGioco) => void;
  const righe: Record<string, [number, AzioneGioco][]> = {
    corsa: [[0.4, { a: 'muovi', x: 0, y: 1 }], [2.6, { a: 'muovi', x: 0.7, y: 0.7 }], [3.6, { a: 'muovi', x: -0.6, y: 0.8 }], [4.6, { a: 'schiva' }], [5.2, { a: 'muovi', x: 0, y: 1 }], [6.6, { a: 'muovi', x: 0, y: 0 }]],
    combattimento: [[0.5, { a: 'attacca', premuto: true }], [2.2, { a: 'attacca', premuto: false }], [2.5, { a: 'abilita', casella: 0 }], [4.2, { a: 'abilita', casella: 1 }], [5.6, { a: 'abilita', casella: 2 }], [8, { a: 'abilita', casella: 3 }]],
  };
  let copione: Copione | null = null; const scelto = righe[parametri.get('copione') ?? '']; if (scelto) { let i = 0; const gira = numero('ruota', 0); let t0 = 0; copione = (t, a, v) => { v.giro += gira * (t - t0); t0 = t; while (i < scelto.length && scelto[i][0] <= t) a(scelto[i++][1]); }; }

  // ------------------------------------------------ preparazione: ogni materiale si compila adesso, non in battaglia
  const manuale = parametri.has('manuale') || parametri.has('ferma'); motore.adattiva = !manuale && !parametri.has('qualita');
  passo(1 / 60); effetti.forme.mostraTutto(true); effetti.scia.mesh.visible = true; await renderer.compileAsync(scena, camera); motore.disegna(); effetti.forme.mostraTutto(false); avanza(1);
  if (parametri.has('azione')) azioni.chiedi(parametri.get('azione')!, tempo);
  if (parametri.has('ferma')) { const n = numero('ferma', 30), l = numero('lento', 1); for (let i = 0; i < n; i++) passo((1 / 60) * l); }
  motore.disegna(); schermo.style.opacity = '0'; if (manuale) schermo.remove(); else setTimeout(() => schermo.remove(), 700);
  W.PASSO = (dt) => { const n = Math.max(1, Math.round(dt * 60)); for (let i = 0; i < n; i++) passo(dt / n); motore.disegna(); };
  W.MISURE = () => ({ disegni: renderer.info.render.calls, triangoli: renderer.info.render.triangles, programmi: renderer.info.programs?.length, texture: renderer.info.memory.textures, scala: motore.scala });
  W.VAELORA = { motore, vista, moto, effetti, mondo, eroe, azione };
  if (!manuale) { let ultimo = performance.now(); renderer.setAnimationLoop((ora) => { const ms = ora - ultimo; ultimo = ora; motore.bilancia(ms); passo(Math.min(0.05, ms / 1000)); motore.disegna(); }); }
  W.PRONTO = true;
}
avvia().catch((e) => { console.error(e); document.querySelector('#caricamento p')!.textContent = 'Qualcosa non è partito. Ricarica la pagina.'; });
