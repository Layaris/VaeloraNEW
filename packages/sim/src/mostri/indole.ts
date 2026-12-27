// Come si comporta ogni mostro: la forma tecnica del campo "comportamento" di dati/mostri.json.
// Statistiche, livelli e nomi restano nei dati; qui solo misure del corpo, vista e mosse.
import { NUMERI_CRIPTA, type DatoMostro } from '@vaelora/shared';

export type Speciale = 'carica' | 'doppiaCarica' | 'triplaCarica' | 'zampata' | 'doppiaZampata' /** tre di fila, poi resta scoperto */ | 'triplaZampata' | 'balzo' | 'bersaglioATerra'
  /** fango o terra addosso: rallenta */ | 'schizzo' /** colpo dritto con un'arma lunga */ | 'affondo' /** colpo tutto attorno a sé, stordisce: vedi `rintocco` */ | 'rintocco' /** blocca chi non si sposta */ | 'rete' /** passa oltre la preda e colpisce da dietro */ | 'alleSpalle' /** tre frecce a ventaglio, una sola può colpire la stessa persona */ | 'treFrecce' /** la lapide del Re Sepolto: cerchio attorno a sé, numeri in dati/dungeon.json */ | 'colpoATerra';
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
  /** a queste quote di vita */ soglie?: number[]; allaSoglia?: 'ruggito' | 'chiamata' /** si ritira per un momento e poi torna */ | 'fuga' /** più forte e più svelto fino alla fine */ | 'furia' /** lo sciame punge chi gli sta addosso */ | 'api' /** nuvola che rallenta, e lui sbuca dall'altra parte */ | 'fumo' /** ci pensa la Cripta (cripta/index.ts) */ | 'cripta'; chiama?: { dato: string; quanti: number };
  /** al primo colpo soffia cenere: chi è a 4 m rallenta */ sbuffo?: boolean;
  /** secondi in cui salta via dopo ogni morso */ mordiFuggi?: number;
  /** nasce con dei compagni, che se ne vanno se lui cade */ scorta?: { dato: string; quanti: number };
  /** quota d'attacco in più ai compagni entro 12 m finché è vivo */ aura?: number;
  /** aspetta immobile, vede tutto attorno e attacca subito con la mossa speciale */ agguato?: boolean;
  /** quota di danno subito da dietro */ guscio?: number;
  /** secondi di bruciatura sul colpo */ brucia?: number;
  /** sceglie chi ha meno vita */ debole?: boolean;
  /** l'ululato d'inizio spaventa chi è vicino */ risata?: boolean;
  /** secondi di rallentamento sul colpo base */ rallenta?: number;
  /** finché non attacca è avvolto nell'ombra: non si può agganciare */ ombra?: boolean;
  /** non urta gli altri mostri: ci passa attraverso */ attraversa?: boolean;
  /** quota del mana massimo bruciata da ogni morso */ bruciaMana?: number;
  /** nel suo branco, ogni due come lui c'è uno di questi */ ogniDue?: string;
  /** colpo base con tempi suoi: la seconda mossa, secondi in tutto e fino all'impatto */ colpo?: { altro: string; durata: number; impatto: number };
  /** misure della mossa 'rintocco' */ rintocco?: { raggio: number; stordisce: number };
}

/** Le bestie hanno due clip diverse per il secondo colpo normale e per la mossa annunciata (attacca2): stessi secondi del morso di sempre, cambia solo che cosa si vede. */
const BESTIA = { colpo: { altro: 'attacca3', durata: 0.9, impatto: 0.42 } };
const CORPI: Record<string, Pick<Indole, 'raggio' | 'corsa' | 'portata' | 'lungo' | 'colpo'>> = {
  volpe: { ...BESTIA, raggio: 0.35, lungo: 0.3, corsa: 5.4, portata: 1.1 }, lupo: { ...BESTIA, raggio: 0.5, lungo: 0.55, corsa: 5.8, portata: 1.3 }, cinghiale: { ...BESTIA, raggio: 0.55, lungo: 0.45, corsa: 4.9, portata: 1.1 },
  orso: { ...BESTIA, raggio: 0.8, lungo: 0.65, corsa: 5, portata: 1.5 }, scheletro: { raggio: 0.42, corsa: 4.2, portata: 1.6 }, re_scheletro: { raggio: 0.8, corsa: 4, portata: 2.1 }, iena: { ...BESTIA, raggio: 0.5, lungo: 0.5, corsa: 5.9, portata: 1.3 },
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
  // le 33 specie approvate il 25/12/2026 (docs/35, punto 4)
  volpe_nerofumo: { vista: 0, squadra: 2, sbuffo: true, fuga: 1.5 },
  volpe_argento: { vista: 7, squadra: 2, mordiFuggi: 1 },
  codamozza: { vista: 9, squadra: 1, speciale: 'balzo', ricaricaSpeciale: 6, soglie: [0.66, 0.33], allaSoglia: 'fuga' },
  cinghiale_fango: { vista: 7, squadra: 2, speciale: 'schizzo', ricaricaSpeciale: 7 },
  scrofa: { vista: 0, squadra: 1, speciale: 'carica', ricaricaSpeciale: 6, scorta: { dato: 'cinghialetto', quanti: 3 } },
  cinghialetto: { vista: 0, squadra: 1, fuga: 3 },
  vecchio_grugno: { squadra: 1, speciale: 'triplaCarica', ricaricaSpeciale: 9, soglie: [0.5], allaSoglia: 'furia' },
  lupo_smagrito: { vista: 8, squadra: 1, soglie: [0.35], allaSoglia: 'fuga' },
  capobranco_grigio: { squadra: 1, ululato: true, aura: 0.2, scorta: { dato: 'lupo_grigio', quanti: 3 } },
  lupo_criniera_rossa: { squadra: 3, gira: true, speciale: 'balzo', ricaricaSpeciale: 7 },
  orecchio_mozzo: { squadra: 1, speciale: 'balzo', ricaricaSpeciale: 7, mordiFuggi: 1, soglie: [0.5], allaSoglia: 'chiamata', chiama: { dato: 'lupo_nero', quanti: 2 } },
  lupo_cedrombra: { vista: 6, squadra: 3, agguato: true, speciale: 'balzo', ricaricaSpeciale: 9 },
  orso_miele: { vista: 0, squadra: 1, speciale: 'zampata', ricaricaSpeciale: 7, soglie: [0.7, 0.35], allaSoglia: 'api' },
  orso_rocce: { vista: 7, squadra: 1, speciale: 'zampata', ricaricaSpeciale: 6, guscio: 0.5 },
  madre_orsa: { squadra: 1, tenace: true, speciale: 'doppiaZampata', ricaricaSpeciale: 6, soglie: [0.7, 0.35], allaSoglia: 'ruggito' },
  orso_ombroso: { vista: 6, squadra: 1, agguato: true, speciale: 'zampata', ricaricaSpeciale: 5, notte: 0.2 },
  ossuto_scavatore: { squadra: 3, speciale: 'schizzo', ricaricaSpeciale: 7 },
  ossuto_lanciere: { squadra: 3, portata: 2.4, speciale: 'affondo', ricaricaSpeciale: 5 },
  arciere_tumuli: { squadra: 3, distanza: 13, speciale: 'bersaglioATerra', ricaricaSpeciale: 7 },
  ossuto_portastendardo: { squadra: 1, aura: 0.2, scorta: { dato: 'ossuto_tumuli', quanti: 3 } },
  portatore_campana: { squadra: 1, speciale: 'rintocco', ricaricaSpeciale: 8, rintocco: { raggio: 5, stordisce: 0.8 }, soglie: [0.6, 0.3], allaSoglia: 'chiamata', chiama: { dato: 'ossuto_tumuli', quanti: 3 } },
  predone_rete: { squadra: 3, speciale: 'rete', ricaricaSpeciale: 8 },
  predone_esploratore: { vista: 13, squadra: 1, ululato: true, mordiFuggi: 0.8 },
  predone_portatorcia: { squadra: 3, brucia: 3 },
  vedetta_predoni: { vista: 15, squadra: 1, distanza: 14, ululato: true },
  nerina: { squadra: 1, speciale: 'alleSpalle', ricaricaSpeciale: 5, mordiFuggi: 1 },
  gobbo_martello: { squadra: 1, speciale: 'rintocco', ricaricaSpeciale: 6, rintocco: { raggio: 3.5, stordisce: 0.8 }, soglie: [0.5], allaSoglia: 'furia' },
  predone_fuochista: { squadra: 3, brucia: 3 },
  iena_cinerea: { squadra: 5, gira: true, debole: true },
  bruto_cremisi: { squadra: 1, speciale: 'doppiaZampata', ricaricaSpeciale: 7 },
  iena_ridente: { squadra: 4, gira: true, ululato: true, risata: true },
  arciere_cremisi: { squadra: 3, brucia: 3 },
  morso_brace: { squadra: 1, speciale: 'balzo', ricaricaSpeciale: 6, brucia: 4, scorta: { dato: 'iena_cinerea', quanti: 3 } },
  ramiro: { squadra: 1, speciale: 'affondo', ricaricaSpeciale: 5, brucia: 3, soglie: [0.6, 0.3], allaSoglia: 'chiamata', chiama: { dato: 'predone_cremisi', quanti: 2 } },
  // le undici specie dal 15 in su che avevano solo la descrizione
  predone_bosco: { squadra: 3, ogniDue: 'predone_arciere' },
  predone_arciere: { squadra: 3, rallenta: 2 },
  lupo_ombra: { squadra: 3, ombra: true, speciale: 'balzo', ricaricaSpeciale: 8 },
  bruto_predoni: { squadra: 1, speciale: 'rintocco', ricaricaSpeciale: 7, rintocco: { raggio: 3, stordisce: 0.8 } },
  varro: { squadra: 1, scudo: 0.5, soglie: [0.75, 0.5, 0.25], allaSoglia: 'fumo' },
  ossuto_tumuli: { vista: 5, squadra: 3, agguato: true, speciale: 'schizzo', ricaricaSpeciale: 9 },
  lupo_spettrale: { squadra: 3, gira: true, attraversa: true, bruciaMana: 0.04 },
  sentinella_tumuli: { squadra: 2, speciale: 'rintocco', ricaricaSpeciale: 6, rintocco: { raggio: 3, stordisce: 0 } },
  predone_cremisi: { squadra: 3, speciale: 'bersaglioATerra', ricaricaSpeciale: 8, brucia: 3 },
  iena_braci: { squadra: 6, gira: true, debole: true },
  // la Cripta di Lumeria (docs/09)
  ossuto_cripta: { squadra: 0 }, arciere_cripta: { squadra: 0, speciale: 'treFrecce', ricaricaSpeciale: 6 },
  custode_cripta: { squadra: 1, raggio: 0.6, portata: 1.9 },
  re_sepolto: { squadra: 1, colpo: { altro: 'attacca3', durata: 1.3, impatto: 0.6 }, vista: 12, cadenza: 2, tenace: true, speciale: 'colpoATerra', ricaricaSpeciale: NUMERI_CRIPTA.re.colpo.ogni, soglie: [...NUMERI_CRIPTA.re.servi.sotto, NUMERI_CRIPTA.re.furia.sotto], allaSoglia: 'cripta' },
  spaccaossa: { squadra: 1, speciale: 'triplaZampata', ricaricaSpeciale: 8 },
};

const fatte = new Map<string, Indole>();
export function indoleDi(d: DatoMostro): Indole {
  let i = fatte.get(d.id);
  if (!i) fatte.set(d.id, (i = { vista: 10, squadra: 0, cadenza: 1.8, ...(CORPI[d.modelloBase] ?? CORPO), ...TIPI[d.tipo], ...PER_ID[d.id] }));
  return i;
}
