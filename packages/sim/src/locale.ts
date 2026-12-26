// Gioco da soli: la simulazione gira in un Web Worker sullo stesso dispositivo. Il client non se ne accorge.
import type { Comando, Evento, StatoGiocatore, Trasporto } from '@vaelora/protocol';
import { creaRegolatore } from './codifica/regolatore.ts';
import { chiavePersonaggio } from './codifica/salvare.ts';
import { deposito } from './codifica/deposito.ts';

export interface OpzioniLocale {
  /** seme del mondo; se manca, uno nuovo a ogni avvio */ seme?: number;
  /** true = dimentica il personaggio salvato con quel nome e quella classe */ daZero?: boolean;
  /** false = non salvare niente (prove) */ salva?: boolean;
  /** solo per provare: le Tre Torri da soli, con tanti finti per squadra. Non salva niente */ guerra?: number;
  /** chiamata se la simulazione si rompe o se il Worker non parte */ errore?: (messaggio: string) => void;
}
export type VersoWorker =
  | { k: 'avvio'; idMappa: string; seme: number; daZero: boolean; salva: boolean; guerra?: number }
  | { k: 'comando'; c: Comando } | { k: 'salva' } | { k: 'fine' };
export type DalWorker = { k: 'eventi'; e: Evento[] } | { k: 'errore'; m: string } | { k: 'finito' };

export function creaTrasportoLocale(idMappa: string, opz: OpzioniLocale = {}): Trasporto {
  const w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module', name: 'vaelora-simulazione' });
  const parla = (m: VersoWorker) => w.postMessage(m);
  const ascolti: ((e: Evento) => void)[] = [], prima: Evento[] = [];
  const errore = opz.errore ?? ((m: string) => console.error('[simulazione]', m));
  let chiuso = false;
  w.onmessage = ({ data }: MessageEvent<DalWorker>) => {
    if (data.k === 'finito') return w.terminate();
    if (data.k === 'errore') return errore(data.m);
    if (chiuso) return;
    if (!ascolti.length) { prima.push(...data.e); return; }
    for (const e of data.e) for (const f of ascolti) f(e);
  };
  w.onerror = (e) => errore(e.message || 'il Worker della simulazione non è partito');
  const regola = creaRegolatore((c) => parla({ k: 'comando', c }));
  const nascosta = () => { if (document.visibilityState === 'hidden') parla({ k: 'salva' }); };
  document.addEventListener('visibilitychange', nascosta);
  parla({ k: 'avvio', idMappa, seme: opz.seme ?? crypto.getRandomValues(new Uint32Array(1))[0], daZero: !!opz.daZero, salva: opz.salva !== false && !opz.guerra, ...(opz.guerra && { guerra: opz.guerra }) });
  return {
    invia(c) { if (!chiuso) regola.invia(c); },
    allaRicezione(f) { ascolti.push(f); for (const e of prima.splice(0)) f(e); },
    chiudi() {
      if (chiuso) return; chiuso = true; regola.ferma();
      document.removeEventListener('visibilitychange', nascosta);
      parla({ k: 'fine' }); setTimeout(() => w.terminate(), 3000);   // il Worker salva e poi risponde 'finito'
    },
  };
}

/** Personaggi salvati su questo dispositivo (per la schermata iniziale). */
export async function personaggiLocali(): Promise<StatoGiocatore[]> { return (await deposito.tutti()).map((s) => s.stato); }
export const dimenticaPersonaggioLocale = (nome: string, classe: string) => deposito.cancella(chiavePersonaggio({ nome, classe }));
