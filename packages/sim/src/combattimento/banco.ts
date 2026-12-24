// Banco di prova: una mappa piatta e pochi aiuti per scrivere le prove di combattimento e giocatore. Non entra nel gioco.
import { type Classe, type Evento, type MappaSim, PASSO, type Regno } from '@vaelora/protocol';
import { curvaDi } from '@vaelora/shared';
import type { Entita } from '../nucleo.ts';
import { creaSimulazione, type Simulazione } from '../simulazione.ts';
import { lavoro } from './lavoro.ts';

export const mappaPiatta = (altro: Partial<MappaSim> = {}): MappaSim => ({ id: 'prova', lato: 400, altezza: () => 0, ostacoli: [], sicure: [], png: [], branchi: [], pietre: [], nascita: { x: 0, z: 0, dir: 0 }, ...altro });
export interface Banco { sim: Simulazione; passi(secondi: number): void; eventi(e: Entita): Evento[] }
/** vivi = false: i mostri restano fermi (niente intelligenza), servono da bersaglio */
export function banco(altro: Partial<MappaSim> = {}, seme = 1, vivi = false): Banco {
  const sim = creaSimulazione({ mappa: mappaPiatta(altro), seme });
  if (!vivi) { sim.mondo.s.mostri.passo = undefined; sim.mondo.s.pietre.passo = undefined; sim.mondo.s.mondo.passo = undefined; }
  return { sim, passi: (s) => { for (let i = 0; i < Math.round(s / PASSO); i++) sim.passo(); }, eventi: (e) => sim.ritira(e.id) };
}
export function eroe(b: Banco, opz: { classe?: Classe; regno?: Regno; livello?: number; via?: string; abilita?: number; x?: number; z?: number; nome?: string } = {}): Entita {
  const m = b.sim.mondo, e = m.giocatori.get(b.sim.entra({ t: 'entra', nome: opz.nome ?? 'Prova', classe: opz.classe ?? 'guerriero', corpo: 'm', regno: opz.regno ?? 'solenne' }))!;
  while (e.g!.stato.livello < (opz.livello ?? 1)) m.s.giocatore.esperienza(e, e.g!.stato.espPerSalire);
  if (opz.via) b.sim.comando(e.id, { t: 'via', id: opz.via });
  if (opz.abilita) { for (const a of e.g!.stato.abilita) a.livello = opz.abilita; }
  if (opz.x !== undefined) e.x = opz.x; if (opz.z !== undefined) e.z = opz.z;
  m.s.giocatore.ricalcola(e); return e;
}
/** Un mostro fermo, senza testa: serve solo da bersaglio. */
export function fantoccio(b: Banco, x: number, z: number, opz: { livello?: number; vita?: number; dato?: string; velocita?: number } = {}): Entita {
  const lv = opz.livello ?? 1, c = curvaDi(lv).mostro, vita = opz.vita ?? c.vita;
  return b.sim.mondo.aggiungi({ tipo: 'mostro', modello: 'prova', nome: 'prova', livello: lv, x, z, vita, vitaMax: vita, attacco: c.attacco, difesa: c.difesa, velocita: opz.velocita ?? 0,
    m: { dato: opz.dato ?? 'volpe_rossa', branco: -1, casa: { x, z }, danni: new Map(), minaccia: new Map(), moltEsp: 1, ia: {} } });
}
/** Toglie il caso dai colpi: niente critici. */
export const senzaCaso = (e: Entita) => { e.critico = 0; lavoro(e).b.dannoCritico = 0; return e; };
