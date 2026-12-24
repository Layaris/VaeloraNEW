// Banco di prova per le prove di questa cartella e delle vicine: un mondo piatto, giocatori finti, gli eventi mandati in una lista.
import { PASSO, type Evento, type MappaSim } from '@vaelora/protocol';
import type { Destinatari, Entita, Mondo } from '../nucleo.ts';
import { nuovoLavoro } from '../combattimento/lavoro.ts';
import { creaSimulazione, type Simulazione } from '../simulazione.ts';

export const mappaPiatta = (p: Partial<MappaSim> = {}): MappaSim => ({ id: 'prova', lato: 1000, altezza: () => 0, ostacoli: [], sicure: [], png: [], branchi: [], pietre: [], nascita: { x: 0, z: 0, dir: 0 }, ...p });

export interface Banco { /** i giocatori ritrovano la vita a ogni passo */ immortali: boolean; sim: Simulazione; m: Mondo; eventi: { ev: Evento; a: Destinatari; ora: number }[]; giocatore(x: number, z: number, livello?: number, nome?: string): Entita; avanza(secondi: number, ogniPasso?: () => void): void; tipo<T extends Evento['t']>(t: T): Extract<Evento, { t: T }>[]; mostri(): Entita[] }

export function banco(mappa: Partial<MappaSim> = {}, seme = 7): Banco {
  const sim = creaSimulazione({ mappa: mappaPiatta(mappa), seme }), m = sim.mondo, eventi: Banco['eventi'] = [];
  if (!m.s.giocatore.crea) Object.assign(m.s.giocatore, { crea(c: any) { const e = m.aggiungi({ tipo: 'giocatore', modello: c.classe, nome: c.nome, livello: 1, x: 0, z: 0, regno: c.regno, vita: 500, vitaMax: 500, attacco: 60, difesa: 20, velocita: 6.2 }); e.g = { stato: { classe: c.classe, livello: 1, mana: 1, manaMax: 1, vita: 1, catena: { uccisioni: 0, bonus: 0, scadeA: 0 }, schivate: {}, abilita: [], aurei: 0, pozioni: {}, borsa: [], barra: [], indossato: {} } as any, sporco: new Set(), n: 0, bersaglio: null, invulnerabileFinoA: 0, combattimento: nuovoLavoro({ tipo: 'spada', att: 10, colpiAlSecondo: 2, portata: 2, scudo: false }) as any, oggetti: {}, gruppo: {} }; return e; }, ricalcola() {}, esperienza(e: any, quanta: number, d: any) { m.manda({ t: 'esperienza', quanta, ...d }, { solo: e.id }); }, aurei(e: any, q: number) { e.g.stato.aurei += q; return true; }, salva: () => ({}) });
  const vera = m.manda; m.manda = (ev, a) => { eventi.push({ ev, a, ora: m.ora }); vera(ev, a); };
  const b: Banco = {
    immortali: true, sim, m, eventi,
    giocatore(x, z, livello = 5, nome = 'Prova') {
      const id = sim.entra({ t: 'entra', nome, classe: 'guerriero', corpo: 'm', regno: 'solenne' });
      const e = m.giocatori.get(id)!; e.x = x; e.z = z; e.livello = livello; e.g!.stato.livello = livello; m.s.giocatore.ricalcola(e);
      e.vita = e.vitaMax; return e;
    },
    avanza(secondi, ogni) { for (let k = Math.round(secondi / PASSO); k > 0; k--) { if (b.immortali) for (const g of m.giocatori.values()) if (!g.morto) g.vita = g.vitaMax; sim.passo(); ogni?.(); } },
    tipo: (t) => eventi.filter((x) => x.ev.t === t).map((x) => x.ev) as any,
    mostri: () => [...m.entita.values()].filter((e) => e.tipo === 'mostro'),
  };
  return b;
}
