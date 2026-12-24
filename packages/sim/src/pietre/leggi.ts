// LE LEGGI delle Pietre Mistiche: una meccanica per ogni pietra. Per aggiungerne una basta una voce in LEGGI.
import type { DatoPietra } from '@vaelora/shared';
import { MOSTRI } from '@vaelora/shared';
import type { Entita, IdEntita, Mondo } from '../nucleo.ts';
import { mente } from '../mostri/index.ts';
import { dist } from '../mostri/comune.ts';
import { rialza } from '../mostri/rialza.ts';
import { LEGGI_ALTE } from './leggi-alte.ts';

export interface Contesto {
  m: Mondo; /** la pietra */ e: Entita; dato: DatoPietra;
  /** ora dell'ultimo colpo ricevuto dalla pietra */ colpitaA: number;
  /** mostri suoi ancora in piedi */ evocati: () => Entita[];
  evoca(dato: string, opz?: { moltVita?: number; bersaglio?: Entita; vicinoA?: Entita }): Entita;
  /** un altro gruppo di mostri */ gruppo(): void;
  /** allontana un giocatore dalla pietra, senza danno */ spingi(g: Entita, metri: number): void;
  /** la pietra si spegne senza premi */ spegni(): void;
  /** giocatori vivi attorno */ attorno: (raggio: number) => Entita[];
  /** spazio della legge */ lavoro: Record<string, any>;
}
export interface Legge {
  passo?(c: Contesto): void;
  /** un mostro evocato è appena nato / caduto */ nato?(c: Contesto, chi: Entita): void; caduto?(c: Contesto, chi: Entita): void;
}

const CORAGGIO = 0.3, CAPOBRANCO_VITA = 4;                                       // Branco: +30% di attacco finché vive il capobranco
const FERMO = 4, FERMO_METRI = 0.6, RAGGIO_LEGGE = 24;                            // Zanna: secondi fermi prima della carica
const SILENZIO = 5, TERRA_MINIMO = 1.2, RISALGONO = 0.5, RISALITE = 2;                          // Osso: secondi senza colpi alla pietra
const ANELLO_OGNI = 15, ANELLI = 5, ANELLO_LARGO = 2.4, ANELLO_PASSO = 0.55;      // Crepuscolo
const BRACE_OGNI = 6, BRACE_RAGGIO = 2.4, BRACE_AVVISO = 1.3;                     // Brace

function coraggio(c: Contesto, e: Entita, attivo: boolean): void {
  const C = c.m.s.combattimento; if (C.ha(e, 'coraggio') === attivo) return;
  if (attivo) C.effetto(e, { id: 'coraggio', durata: 600, stat: { attacco: CORAGGIO }, da: c.m.entita.get(c.lavoro.capo) }); else C.togliEffetto(e, 'coraggio');
}

export const LEGGI: Record<string, Legge> = {
  ...LEGGI_ALTE,
  /** al 50% arriva un capobranco che dà coraggio agli altri: va ucciso per primo */
  branco: {
    passo(c) {
      const w = c.lavoro;
      if (w.capo === undefined && c.e.vita / c.e.vitaMax <= 0.5) {
        const k = c.evoca(c.dato.mostri[0]!, { moltVita: CAPOBRANCO_VITA }); w.capo = k.id; k.rarita = 'fine'; mente(k).capobranco = true;
        c.m.manda({ t: 'annuncio', chiave: 'pietra.capobranco' }, { vicino: c.e });
      }
      if (w.capo === undefined || c.m.passo % 5) return;
      const vivo = !(c.m.entita.get(w.capo)?.morto ?? true);
      for (const e of c.evocati()) if (e.id !== w.capo) coraggio(c, e, vivo);
    },
  },
  /** chi resta fermo più di 4 secondi viene caricato */
  zanna: {
    passo(c) {
      const fermi: Map<IdEntita, { x: number; z: number; da: number }> = (c.lavoro.fermi ??= new Map()), qui = c.attorno(RAGGIO_LEGGE);
      for (const g of qui) {
        const f = fermi.get(g.id);
        if (!f || Math.hypot(g.x - f.x, g.z - f.z) > FERMO_METRI) { fermi.set(g.id, { x: g.x, z: g.z, da: c.m.ora }); continue; }
        if (c.m.ora - f.da < FERMO) continue;
        f.da = c.m.ora;
        // carica chi è libero e alla distanza giusta; se non c'è nessuno esce un cinghiale nuovo
        const libero = c.evocati().filter((e) => !mente(e).corsa && e.azioneFinoA <= c.m.ora && dist(e, g) > 2 && dist(e, g) < 12).sort((a, b) => dist(a, g) - dist(b, g) || a.id - b.id)[0];
        const chi = libero ?? c.evoca(c.dato.mostri.find((id) => MOSTRI.get(id)?.modelloBase === 'cinghiale') ?? c.dato.mostri[0]!, { bersaglio: g, vicinoA: g });
        chi.m!.minaccia.set(g.id, (chi.m!.minaccia.get(g.id) ?? 0) + 1); mente(chi).stato = 'insegue'; mente(chi).caricaSu = g.id;
      }
      for (const id of [...fermi.keys()]) if (!qui.some((g) => g.id === id)) fermi.delete(id);
    },
  },
  /** gli scheletri si rialzano se la pietra non viene colpita per 5 secondi */
  osso: {
    caduto(c, chi) { (c.lavoro.caduti ??= []).push({ e: chi, da: c.m.ora }); },
    passo(c) {
      const l: { e: Entita; da: number }[] = c.lavoro.caduti ?? []; if (!l.length) return;
      c.lavoro.caduti = l.filter(({ e, da }) => {
        if (!e.morto || c.m.entita.get(e.id) !== e) return false;
        if (c.m.ora - c.colpitaA < SILENZIO || c.m.ora - da < TERRA_MINIMO) return true;
        const ia = mente(e); if ((ia.risalite ?? 0) >= RISALITE) return false; ia.risalite = (ia.risalite ?? 0) + 1;
        rialza(c.m, e, RISALGONO); const g = c.attorno(RAGGIO_LEGGE)[0]; if (g) e.m!.minaccia.set(g.id, 1); return false;
      });
    },
  },
  /** ogni 15 secondi un anello scuro si allarga: si salta con la schivata */
  crepuscolo: {
    passo(c) {
      if (c.m.ora < (c.lavoro.anello ??= c.m.ora + ANELLO_OGNI / 2)) return;
      c.lavoro.anello = c.m.ora + ANELLO_OGNI;
      for (let k = 0; k < ANELLI; k++) c.m.s.combattimento.pericolo(c.e, { tipo: 'anello', interno: 2 + k * ANELLO_LARGO, raggio: 2 + (k + 1) * ANELLO_LARGO }, c.e.x, c.e.z, 0, 1 + k * ANELLO_PASSO, { coeff: 2, tipo: 'abilita', mossa: 'anello' });
    },
  },
  /** il terreno si accende a chiazze */
  brace: {
    passo(c) {
      if (c.m.ora < (c.lavoro.chiazze ??= c.m.ora + BRACE_OGNI / 2)) return;
      c.lavoro.chiazze = c.m.ora + BRACE_OGNI;
      for (const g of c.attorno(RAGGIO_LEGGE).slice(0, 8)) c.m.s.combattimento.pericolo(c.e, { tipo: 'cerchio', raggio: BRACE_RAGGIO }, g.x, g.z, 0, BRACE_AVVISO, (presi) => {
        for (const p of presi) { c.m.s.combattimento.infliggi(c.e, p, { coeff: 1.5, tipo: 'abilita', mossa: 'chiazza' }); if (!p.morto) c.m.s.combattimento.effetto(p, { id: 'bruciatura', durata: 3, valore: Math.round(c.e.attacco * 0.3), da: c.e }); }
      });
    },
  },
};
