// LE TRE TORRI DA SOLI, solo per provarle (?guerra=8 senza server): l'iscrizione si apre subito e il campo si riempie di compagni e avversari finti. Il server e il gioco di tutti non caricano mai questo file.
import { MAPPA_TORRI } from '@vaelora/mappe';
import type { Comando, IdEntita } from '@vaelora/protocol';
import { VIE } from '../combattimento/duellanti.ts';
import { salvatoPer } from '../cripta/squadra.ts';
import type { Salvataggio } from '../nucleo.ts';
import type { Simulazione } from '../simulazione.ts';
import { creaFinti } from './finti.ts';

/** quanto si aspetta nella prova, secondi: per iscriversi e nel campo; e il livello di chi prova */ const ISCRIZIONE = 25, ATTESA = 15, LIVELLO = 30;
/** a ogni zona accesa. n: quanti per squadra. Torna che cosa fare prima di ogni passo */
export function provaGuerra(sim: Simulazione, io: IdEntita, n: number): (() => void) | null {
  const e = sim.mondo.giocatori.get(io); if (!e) return null; if (sim.mondo.mappa.id !== MAPPA_TORRI) { sim.mondo.s.guerra?.prova?.({ iscrizione: ISCRIZIONE, attesa: ATTESA }); return null; }
  return n > 0 ? creaFinti(sim, { perSquadra: [n, n], livello: e.livello, mio: e, pari: true, seme: 5, bravura: 0.5 }).pensa : null;
}
/** un personaggio già grande, con le abilità della sua Via: non si salva da nessuna parte */
export function salvatoDiProva(c: Extract<Comando, { t: 'entra' }>): Salvataggio {
  const s = salvatoPer(VIE.find((v) => v.classe === c.classe)!.via, LIVELLO, c.nome), O = s.extra.oggetti as Record<string, unknown>; delete O.cripta; s.stato.corpo = c.corpo; s.stato.barra = [...s.stato.abilita.map((a) => a.id), null, null, null, null, null, null].slice(0, 6) as typeof s.stato.barra; return s;
}
