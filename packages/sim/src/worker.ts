// La simulazione dentro a un Web Worker. Riceve comandi, avanza a passi fissi, rimanda gli eventi raggruppati.
import { PASSO, type Comando, type IdEntita } from '@vaelora/protocol';
import { caricaMappa } from '@vaelora/mappe';
import { DATI } from '@vaelora/shared';
import { creaSimulazione, type Simulazione } from './simulazione.ts';
import { chiavePersonaggio, creaGuardiano } from './codifica/salvare.ts';
import { nomeValido } from './codifica/comandi.ts';
import { deposito } from './codifica/deposito.ts';
import type { DalWorker, VersoWorker } from './locale.ts';

const PASSO_MS = PASSO * 1000;
/** Se la scheda è rimasta ferma si recuperano al massimo questi passi: il resto del tempo si perde. */
const RECUPERO = 5;
/** Qui scrivere costa pochissimo: chi chiude la pagina di colpo torna indietro al massimo di questi millisecondi */
const SALVA_OGNI_MS = 5_000, DOPO_UN_GESTO_MS = 400;

/** Solo quello che serve di un Worker: la libreria 'webworker' cambierebbe i tipi del DOM a tutto il client. */
const qui = self as unknown as { postMessage(m: unknown): void; onmessage: ((e: MessageEvent<VersoWorker>) => void) | null };
const scrivi = (m: DalWorker) => qui.postMessage(m);
const orologio = () => performance.now();
let sim: Simulazione | null = null, io: IdEntita | null = null, chiave = '', opz: { daZero: boolean; salva: boolean; guerra?: number } = { daZero: false, salva: true };
/** solo nella prova delle Tre Torri (locale.ts, `guerra`) */ let finta: typeof import('./guerra/prova.ts') | null = null, pensa: (() => void) | null = null;
let prossimo = 0, salvatoA = 0, entro = Infinity, guarda = creaGuardiano(), rotta = '';
let fila: Promise<unknown> = Promise.resolve();
/** la Cripta e la valle sono due simulazioni: qui ce n'è una accesa per volta. chi: con che cosa si è entrati; verso: dove la simulazione lo ha mandato */
let chi: Extract<Comando, { t: 'entra' }> | null = null, verso: string | null = null, casa = '';

function guasto(e: unknown) {
  const m = e instanceof Error ? e.stack ?? e.message : String(e);
  if (m !== rotta) { rotta = m; scrivi({ k: 'errore', m }); }   // lo stesso errore a ogni passo si dice una volta sola
}
function salva() {
  salvatoA = orologio(); entro = Infinity;
  if (!sim || io === null || !opz.salva) return;
  try { const s = sim.salva(io), k = chiave; if (s) fila = fila.then(() => deposito.scrivi(k, structuredClone(s))).catch(guasto); } catch (e) { guasto(e); }
}
function consegna() {
  if (!sim || io === null) return;
  const e = sim.ritira(io); if (!e.length) return;
  scrivi({ k: 'eventi', e });
  if (guarda(e, io)) salva();
  else if (e.some((x) => x.t === 'esito' && x.ok)) entro = Math.min(entro, orologio() + DOPO_UN_GESTO_MS);   // indossare, spostare, imparare: si salva appena le mani si fermano
}
function accendi(idMappa: string, seme: number) {
  sim = creaSimulazione({ mappa: caricaMappa(idMappa), seme, inizio: Date.now() / 1000, regni: DATI.regole.regni.aperti });
  sim.mondo.quando('passa', (f) => { if (f.chi.id === io) verso = f.verso; }); return sim;
}
/** da una zona all'altra, senza passare dal cassetto: quello che si ha in mano arriva di là così com'è */
function passa() {
  const dove = verso!.split('/')[0]!; verso = null; if (!sim || io === null || !chi) return;
  consegna(); const s = sim.esci(io); io = accendi(dove, crypto.getRandomValues(new Uint32Array(1))[0]!).entra(chi, s ?? undefined); pensa = finta?.provaGuerra(sim, io, opz.guerra!) ?? null; prossimo = orologio(); guarda = creaGuardiano(); consegna(); salva();
}
function giro() {
  if (!sim) return;
  const ora = orologio();
  if (ora - prossimo > RECUPERO * PASSO_MS) prossimo = ora;
  for (; prossimo <= ora; prossimo += PASSO_MS) try { pensa?.(); sim.passo(); } catch (e) { guasto(e); }
  if (verso) try { passa(); } catch (e) { guasto(e); }
  consegna();
  if (ora - salvatoA > SALVA_OGNI_MS || ora > entro) salva();
  setTimeout(giro, Math.max(0, prossimo - orologio()));
}
async function entra(c: Extract<Comando, { t: 'entra' }>) {
  if (!sim) return;
  if (!nomeValido(c.nome)) return scrivi({ k: 'eventi', e: [{ t: 'annuncio', chiave: 'rete.chiusa.nome' }] });
  if (io !== null) { salva(); sim.esci(io); io = null; }
  chiave = chiavePersonaggio(c); await fila;
  let salvato;
  if (opz.daZero) { await deposito.cancella(chiave).catch(guasto); opz.daZero = false; }
  else if (opz.salva) salvato = await deposito.leggi(chiave).catch((e) => { guasto(e); return undefined; });
  guarda = creaGuardiano(); salvatoA = orologio();
  if (sim.mondo.mappa.id !== casa) accendi(casa, crypto.getRandomValues(new Uint32Array(1))[0]!);   // si era nella Cripta con un altro personaggio
  if (opz.guerra) { finta ??= await import('./guerra/prova.ts'); salvato = finta.salvatoDiProva(c); }
  chi = c; verso = null; io = sim.entra(c, salvato); pensa = finta?.provaGuerra(sim, io, opz.guerra!) ?? null;
  consegna();
}
let ingresso: Promise<void> = Promise.resolve();
qui.onmessage = ({ data: m }: MessageEvent<VersoWorker>) => {
  try {
    if (m.k === 'avvio') {
      opz = m; casa = m.idMappa; accendi(casa, m.seme);
      prossimo = orologio(); giro();
    } else if (m.k === 'comando') {
      if (m.c.t === 'entra') { const c = m.c; ingresso = ingresso.then(() => entra(c)).catch(guasto); }
      else if (io !== null) sim?.comando(io, m.c);
    } else if (m.k === 'salva') salva();
    else ingresso.then(() => { salva(); sim = null; return fila; }).finally(() => { scrivi({ k: 'finito' }); self.close(); });
  } catch (e) { guasto(e); }
};
