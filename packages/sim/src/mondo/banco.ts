// Banco di prova per le prove di questa cartella e delle vicine: un mondo piatto, giocatori finti, gli eventi mandati in una lista.
import { PASSO, type Evento, type MappaSim } from '@vaelora/protocol';
import { curvaDi } from '@vaelora/shared';
import type { Destinatari, Entita, Mondo } from '../nucleo.ts';
import { creaSimulazione, type Simulazione } from '../simulazione.ts';

export const mappaPiatta = (p: Partial<MappaSim> = {}): MappaSim => ({ id: 'prova', lato: 1000, altezza: () => 0, ostacoli: [], sicure: [], png: [], branchi: [], pietre: [], nascita: { x: 0, z: 0, dir: 0 }, ...p });

export interface Banco { sim: Simulazione; m: Mondo; eventi: { ev: Evento; a: Destinatari; ora: number }[]; giocatore(x: number, z: number, livello?: number, nome?: string): Entita; avanza(secondi: number, ogniPasso?: () => void): void; tipo<T extends Evento['t']>(t: T): Extract<Evento, { t: T }>[]; mostri(): Entita[] }

export function banco(mappa: Partial<MappaSim> = {}, seme = 7): Banco {
  const sim = creaSimulazione({ mappa: mappaPiatta(mappa), seme }), m = sim.mondo, eventi: Banco['eventi'] = [];
  const vera = m.manda; m.manda = (ev, a) => { eventi.push({ ev, a, ora: m.ora }); vera(ev, a); };
  return {
    sim, m, eventi,
    giocatore(x, z, livello = 5, nome = 'Prova') {
      const c = curvaDi(livello).giocatoreTipico;
      const id = sim.entra({ t: 'entra', nome, classe: 'guerriero', corpo: 'm', regno: 'solenne' });
      const e = m.giocatori.get(id)!; e.x = x; e.z = z; e.livello = livello; e.g!.stato.livello = livello; m.s.giocatore.ricalcola(e);
      e.vitaMax = e.vita = c.vita * 1000; return e;
    },
    avanza(secondi, ogni) { for (let k = Math.round(secondi / PASSO); k > 0; k--) { sim.passo(); ogni?.(); } },
    tipo: (t) => eventi.filter((x) => x.ev.t === t).map((x) => x.ev) as any,
    mostri: () => [...m.entita.values()].filter((e) => e.tipo === 'mostro'),
  };
}
