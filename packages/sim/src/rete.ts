// Gioco in rete: WebSocket binario verso il server. Il client lo usa come il trasporto locale, senza accorgersi della differenza.
// Se la linea cade si ricollega da solo (subito, poi 1, 2, 4, 8 secondi) e rientra: arriva un nuovo 'benvenuto' e le schede da capo.
import { type Comando, type Evento, type Trasporto } from '@vaelora/protocol';
import { BATTITO, CHIUSURA, VERSIONE_RETE, creaDecodificatore, creaRegolatore, scriviComando } from './codifica/index.ts';
import { istanza } from '@vaelora/mappe';

export interface OpzioniRete {
  /** gettone del conto; se manca si crea a caso e si conserva sul dispositivo */ gettone?: string;
  /** stato del collegamento, per l'interfaccia */ stato?: (s: 'collegato' | 'riprovo' | 'chiuso', motivo?: string) => void;
}
/** Il trasporto in rete sa anche in che canale si è, e come cambiarlo (docs/21.8). */
export interface TrasportoRete extends Trasporto { /** null finché non si è entrati */ canale(): number | null; /** 3 secondi, mai in combattimento, uno al minuto: se non si può il server rimanda qui e dice perché */ cambiaCanale(n: number): void }
const CASSETTO = 'vaelora.gettone';
const ATTESE_MS = [0, 1000, 2000, 4000, 8000];
/** Oltre, la borsa può essere cambiata: un numero di casella vecchio indicherebbe un altro oggetto. */
const SOSPESA_MS = 10_000;
/** Pacchetti illeggibili in questo tempo oltre i quali non è la linea: client e server parlano formati diversi. */
const ILLEGGIBILI_MASSIMI = 3, ILLEGGIBILI_MS = 120_000;
const BATTITO_MS = 15_000, SILENZIO_MS = 35_000;
/** Motivi per cui ricollegarsi non serve a niente. */
const DEFINITIVE: Record<number, string> = { [CHIUSURA.altrove]: 'altrove', [CHIUSURA.pieno]: 'pieno', [CHIUSURA.abuso]: 'abuso', [CHIUSURA.versione]: 'versione', [CHIUSURA.rifiutato]: 'rifiutato' };

/** Gettone di prova: 256 bit a caso, creato dal client. Chi lo possiede possiede il conto (vedi apps/server/LEGGIMI.md). */
function gettoneDelDispositivo(): string {
  const nuovo = () => [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, '0')).join('');
  try { let g = localStorage.getItem(CASSETTO); if (!g) localStorage.setItem(CASSETTO, (g = nuovo())); return g; } catch { return nuovo(); }
}

/** chi perde la linea nella Cripta o alle Tre Torri prova a tornare lì per questo tempo; poi va alla porta nella valle, da cui si rientra a mano */ const INSISTE_MS = 60_000;
export function creaTrasportoRete(url: string, opz: OpzioniRete = {}): TrasportoRete {
  const indirizzo = `${url}${url.includes('?') ? '&' : '?'}v=${VERSIONE_RETE}`;
  /** il canale in cui il server ha detto di andare (docs/21.8): vale finché lì si riesce a entrare */
  let canale: string | null = null, detta = '', mio: number | null = null; /** cambio chiesto dal giocatore: in corso, o rimandato indietro dal server */ let cambia: '' | 'si' | 'no' = '', /** si sta passando dalla valle alla Cripta o indietro */ passa = false;
  const verso = () => (canale ? indirizzo.replace(/\/zona(?:\/[^?]*)?(?=\?)/, '/zona/' + canale) : indirizzo);
  const gettone = opz.gettone ?? gettoneDelDispositivo();
  const ascolti: ((e: Evento) => void)[] = [], prima: Evento[] = [];
  /** operazioni economiche senza risposta: si rimandano dopo una caduta, la chiave unica 'op' evita i doppioni */
  const sospese = new Map<string, { c: Comando; quando: number }>();
  let ws: WebSocket | null = null, ingresso: Comando | null = null, chiuso = false, dentro = false, eraDentro = false, tentativi = 0, sentito = 0, illeggibili: number[] = [];
  let riprova: ReturnType<typeof setTimeout> | undefined, persaA = 0;

  const consegna = (e: Evento) => { if (!ascolti.length) prima.push(e); else for (const f of ascolti) f(e); };
  const manda = (c: Comando) => { if (ws?.readyState === 1) ws.send(scriviComando(c)); };
  const regola = creaRegolatore(manda);

  function ricevi(e: Evento) {
    if (e.t === 'benvenuto') {
      dentro = true; tentativi = 0; detta = ''; regola.azzera(); opz.stato?.('collegato');
      consegna(e); if (cambia === 'si') consegna({ t: 'annuncio', chiave: 'rete.canale.fatto', valori: { n: mio! } }); else if (!cambia && eraDentro && !passa) consegna({ t: 'annuncio', chiave: 'rete.ripresa' }); cambia = ''; passa = false;
      eraDentro = true; for (const [op, s] of sospese) if (performance.now() - s.quando < SOSPESA_MS) manda(s.c); else sospese.delete(op); return;
    }
    if (e.t === 'annuncio' && e.chiave === 'rete.qui') { mio = Number(e.valori?.canale) || null; return; }      // solo per sapere dove si è
    if (e.t === 'esito') sospese.delete(e.op);
    consegna(e);
  }
  function collega() {
    clearTimeout(riprova); if (chiuso) return;
    const questo = (ws = new WebSocket(verso())), leggi = creaDecodificatore();
    questo.binaryType = 'arraybuffer'; sentito = performance.now();
    questo.onopen = () => { if (questo === ws && ingresso) manda(ingresso); };
    questo.onmessage = ({ data }) => {
      if (questo !== ws) return; sentito = performance.now(); if (typeof data === 'string') return;
      let eventi: Evento[]; try { eventi = leggi(data as ArrayBuffer); } catch (e) {
        console.warn('[rete] pacchetto illeggibile', e); const ora = performance.now();
        illeggibili = [...illeggibili.filter((t) => ora - t < ILLEGGIBILI_MS), ora];      // non si azzera col 'benvenuto': il giro caduta-rientro sarebbe infinito
        return caduta(questo, illeggibili.length >= ILLEGGIBILI_MASSIMI ? CHIUSURA.versione : 0);
      }
      for (const e of eventi) ricevi(e);
    };
    questo.onclose = (e) => caduta(questo, e.code, e.reason);
    questo.onerror = () => caduta(questo, 0);
  }
  function caduta(quale: WebSocket, codice: number, detto = '') {
    if (quale !== ws) return;
    ws = null; try { quale.close(); } catch { /* già chiuso */ }
    regola.azzera(); const era = dentro; dentro = false;
    if (chiuso) return;
    if (!ingresso && codice === CHIUSURA.riparti) return;                      // non si sta ancora giocando: ci si ricollega quando si entra
    const torna = codice === CHIUSURA.torna ? /^([a-z]{2,20}):([a-z_]{2,40}\/\d{1,15})$/.exec(detto) : null, provato = canale;
    if (torna?.[1] === 'cripta') { canale = torna[2]; detta = ''; cambia = ''; passa = true; tentativi = 0; }   // si entra nella Cripta o se ne esce: non è una caduta, e non si dice niente
    else if (torna) {
      if (cambia) cambia = 'no'; canale = torna[2]; if (torna[1] !== 'resta' && detta !== torna[1]) { detta = torna[1]; consegna({ t: 'annuncio', chiave: 'rete.canale.' + torna[1] }); }
    } else if (era) persaA = performance.now(); else if (istanza(canale?.split('/')[0] ?? '') && codice !== CHIUSURA.rifiutato && performance.now() - persaA < INSISTE_MS) { /* il server non risponde: la Cripta (o la guerra) aspetta, si riprova lì */ }
    else canale = null;                                            // là non si entra: si torna alla porta principale
    const fine = codice === CHIUSURA.pieno && provato ? undefined : codice === CHIUSURA.rifiutato && /^[a-z_]{2,20}$/.test(detto) ? detto : DEFINITIVE[codice];   // es. 'nome', 'gettone', 'troppi_personaggi'
    if (fine) { chiuso = true; spegni(); opz.stato?.('chiuso', fine); consegna({ t: 'annuncio', chiave: 'rete.chiusa.' + fine }); return; }
    if (era && !passa) consegna({ t: 'annuncio', chiave: 'rete.persa' });
    opz.stato?.('riprovo');
    const base = ATTESE_MS[Math.min(tentativi++, ATTESE_MS.length - 1)];
    riprova = setTimeout(collega, base * (0.8 + Math.random() * 0.4));    // un po' di caso: dopo un guasto non rientrano tutti insieme
  }
  const battito = setInterval(() => {
    if (!ws) return;
    if (performance.now() - sentito > SILENZIO_MS) return caduta(ws, 0);         // anche se è rimasto a metà, né aperto né chiuso
    if (ws.readyState === 1) ws.send(BATTITO.domanda);
  }, BATTITO_MS);
  const torna = () => { if (!ws && !chiuso) { tentativi = 0; collega(); } };
  const pagina = typeof window === 'undefined' ? null : window;
  pagina?.addEventListener('online', torna);
  function spegni() { clearInterval(battito); clearTimeout(riprova); regola.ferma(); pagina?.removeEventListener('online', torna); }

  collega();
  return {
    invia(c) {
      if (chiuso) return;
      if (c.t === 'entra') { ingresso = { ...c, gettone: c.gettone ?? gettone }; eraDentro = false; if (ws) manda(ingresso); else collega(); return; }
      if ('op' in c && c.op && dentro) sospese.set(c.op, { c, quando: performance.now() });
      if (dentro) regola.invia(c);
    },
    canale: () => mio,
    cambiaCanale(n) {
      const mappa = /\/zona\/([^/?]+)/.exec(verso())?.[1] ?? 'valle_lumeria', vecchio = ws; if (chiuso || !dentro || !vecchio || n === mio || mio === null) return;
      canale = `${mappa}/${n}`; cambia = 'si'; detta = ''; dentro = false; ws = null; regola.azzera(); try { vecchio.close(CHIUSURA.torna, 'cambio'); } catch { /* già chiuso */ } opz.stato?.('riprovo'); collega();
    },
    allaRicezione(f) { ascolti.push(f); for (const e of prima.splice(0)) f(e); },
    chiudi() { if (chiuso) return; chiuso = true; spegni(); ws?.close(CHIUSURA.esco, 'esco'); ws = null; },
  };
}
