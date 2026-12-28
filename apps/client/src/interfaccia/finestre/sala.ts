// Nella sala della Compagnia (docs/12.4): che cosa si può fare qui (porta, trono, scaffali, trofei), le stanze sulla mappa, l'aiuto della forgia. Le finestre sono quelle della Compagnia.
import { MAPPA_SALA, sala as L } from '@vaelora/mappe';
import type { Comando, Evento } from '@vaelora/protocol';
import { STANZE } from '@vaelora/shared';
import { carta } from '../carta.ts';
import type { Contesto } from '../contesto.ts';
import { t } from '../dom.ts';

/** quanto ci si deve avvicinare a un posto, metri */ const PRESSO = 3;
let stanze: string[] = [];
export const inSala = (cx: Contesto) => cx.arch.mappa === MAPPA_SALA;
export const esciDallaSala = (cx: Contesto) => cx.operazione((op) => ({ t: 'guerra', op, azione: 'esci' }) as Comando);
/** quanto aiuta la forgia di casa, 0-1: solo lì dentro, come dice il server */
export const aiutoForgia = (cx: Contesto) => (inSala(cx) && stanze.includes('forgia') ? STANZE.find((s) => s.id === 'forgia')!.potenziamento ?? 0 : 0);
/** le stanze che non ci sono ancora: sulla mappa si coprono */ export const stanzeChiuse = (cx: Contesto) => (inSala(cx) ? L.STANZE_SALA.filter((s) => s.id !== 'salone' && !stanze.includes(s.id)).map((s) => ({ x0: s.x0 > 0 ? s.x0 - 1.6 : s.x0 - 2.4, x1: s.x0 > 0 ? s.x1 + 2.4 : s.x1 + 1.6, z0: s.z0 - 2.4, z1: s.z1 + 2.4 })) : []);
/** i nomi delle stanze, per la mappa grande */ export const stanzeSullaCarta = (cx: Contesto) => (inSala(cx) ? L.STANZE_SALA.filter((s) => s.id === 'salone' || stanze.includes(s.id)).map((s) => ({ tipo: 'borgo' as const, x: (s.x0 + s.x1) / 2, z: (s.z0 + s.z1) / 2, r: 3, nome: t('compagnia.stanza.' + s.id), colore: '#ffe2a0' })) : []);
export function creaSala(cx: Contesto) {
  return {
    evento(e: Evento) { if (e.t === 'benvenuto') stanze = []; else if (e.t === 'sala') { stanze = e.stanze; const c = carta(MAPPA_SALA); if (c.mappa) c.mappa = { ...c.mappa, ostacoli: L.ostacoliSala(stanze) }; /* il cammino automatico passa dalle porte che ci sono */ } },
    punto(x: number, z: number): { testo: string; fai(): void } | null {
      if (!inSala(cx)) return null; const presso = (p: readonly number[], piu = 0) => Math.hypot(Math.max(0, Math.abs(x - p[0]!) - p[2]!), Math.max(0, Math.abs(z - p[1]!) - p[3]!)) < 1.5 + piu;
      if (Math.hypot(L.USCITA_SALA.x - x, L.USCITA_SALA.z - z) < PRESSO) return { testo: t('compagnia.b.esci_sala'), fai: () => esciDallaSala(cx) };
      if (presso(L.ARREDI_SALA.trono, 0.3)) return { testo: t('compagnia.sala_apri'), fai: () => cx.apri('compagnia', 'sala') }; if (stanze.includes('magazzino') && L.ARREDI_STANZE.magazzino.slice(0, 2).some((p) => presso(p))) return { testo: t('compagnia.deposito_apri'), fai: () => cx.apri('compagnia', 'deposito') };
      return stanze.includes('trofei') && presso(L.ARREDI_STANZE.trofei[0]) ? { testo: t('compagnia.trofei_apri'), fai: () => cx.apri('compagnia', 'guerre') } : null;
    },
  };
}
