// Come si comporta ogni mostro: la forma tecnica del campo "comportamento" di dati/mostri.json.
// Statistiche, livelli e nomi restano nei dati; qui solo misure del corpo, vista e mosse.
import type { DatoMostro } from '@vaelora/shared';

export type Speciale = 'carica' | 'doppiaCarica' | 'zampata' | 'balzo' | 'bersaglioATerra';
export interface Indole {
  /** raggio del corpo, metri */ raggio: number;
  /** m/s in corsa */ corsa: number;
  /** metri dal centro al petto e alla groppa: i quadrupedi sono lunghi e un cerchio solo non basta (GR4) */ lungo?: number;
  /** metri tra i bordi dei corpi per colpire */ portata: number;
  /** metri: 0 = pacifico, reagisce soltanto */ vista: number;
  /** quanti si aiutano tra loro dentro lo stesso territorio (0 = tutti) */ squadra: number;
  /** secondi tra un attacco e il successivo */ cadenza: number;
  /** gira sempre attorno alla preda tra un morso e l'altro */ gira?: boolean;
  /** tiratori: distanza preferita, metri */ distanza?: number;
  speciale?: Speciale; ricaricaSpeciale?: number;
  /** scappa per tanti secondi al primo colpo */ fuga?: number;
  /** ulula a inizio scontro e chiama i lupi vicini */ ululato?: boolean;
  /** quota di vita con cui si rialza una volta */ rialza?: number;
  /** quota di danno subito di fronte */ scudo?: number;
  /** secondi di veleno sul morso */ veleno?: number;
  /** non molla la preda anche se è lontana */ tenace?: boolean;
  /** quanto corre in più di notte */ notte?: number;
  /** a queste quote di vita */ soglie?: number[]; allaSoglia?: 'ruggito' | 'chiamata'; chiama?: { dato: string; quanti: number };
}

const CORPI: Record<string, Pick<Indole, 'raggio' | 'corsa' | 'portata' | 'lungo'>> = {
  volpe: { raggio: 0.35, lungo: 0.3, corsa: 5.4, portata: 1.1 }, lupo: { raggio: 0.5, lungo: 0.55, corsa: 5.8, portata: 1.3 }, cinghiale: { raggio: 0.55, lungo: 0.45, corsa: 4.9, portata: 1.1 },
  orso: { raggio: 0.8, lungo: 0.65, corsa: 5, portata: 1.5 }, scheletro: { raggio: 0.42, corsa: 4.2, portata: 1.6 },
};
const CORPO = { raggio: 0.5, corsa: 4.8, portata: 1.5 };

const TIPI: Record<string, Partial<Indole>> = {
  normale: { cadenza: 1.8 }, veloce: { cadenza: 1.5 }, robusto: { cadenza: 2.3 },
  tiratore: { cadenza: 2.4, distanza: 12 }, incantatore: { cadenza: 2.8, distanza: 10, speciale: 'bersaglioATerra', ricaricaSpeciale: 7 },
  elite: { cadenza: 2, vista: 12, speciale: 'zampata', ricaricaSpeciale: 7 }, capo: { cadenza: 1.8, vista: 12, speciale: 'balzo', ricaricaSpeciale: 8 },
};

const PER_ID: Record<string, Partial<Indole>> = {
  volpe_rossa: { vista: 0, squadra: 2, fuga: 2 },
  volpe_famelica: { vista: 6, squadra: 3 },
  cinghiale: { vista: 7, squadra: 2, speciale: 'carica', ricaricaSpeciale: 7 },
  lupo_grigio: { squadra: 4, gira: true },
  cinghiale_zannuto: { vista: 8, squadra: 2, speciale: 'doppiaCarica', ricaricaSpeciale: 8 },
  lupo_famelico: { squadra: 5, gira: true, ululato: true },
  orso_bruno: { vista: 8, squadra: 1, speciale: 'zampata', ricaricaSpeciale: 6 },
  lupo_nero: { squadra: 4, gira: true, notte: 0.2 },
  vecchio_squarcio: { squadra: 1, soglie: [0.5], allaSoglia: 'ruggito' },
  orso_famelico: { squadra: 1, tenace: true, speciale: 'zampata', ricaricaSpeciale: 6 },
  lupo_maledetto: { squadra: 4, gira: true, veleno: 4 },
  ossuto_errante: { squadra: 4, rialza: 0.25 },
  arciere_osso: { squadra: 4 },
  guardiano_osso: { squadra: 4, scudo: 0.5 },
  lupo_alfa: { squadra: 1, soglie: [0.6, 0.3], allaSoglia: 'chiamata', chiama: { dato: 'lupo_nero', quanti: 4 } },
};

const fatte = new Map<string, Indole>();
export function indoleDi(d: DatoMostro): Indole {
  let i = fatte.get(d.id);
  if (!i) fatte.set(d.id, (i = { vista: 10, squadra: 0, cadenza: 1.8, ...(CORPI[d.modelloBase] ?? CORPO), ...TIPI[d.tipo], ...PER_ID[d.id] }));
  return i;
}
