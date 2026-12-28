// Unico punto in cui il codice legge dati/*.json. Nessun numero di gioco si copia altrove.
import classi from '../../../dati/classi.json' with { type: 'json' };
import curva from '../../../dati/curva-livelli.json' with { type: 'json' };
import dungeon from '../../../dati/dungeon.json' with { type: 'json' };
import economia from '../../../dati/economia.json' with { type: 'json' };
import eventi from '../../../dati/eventi.json' with { type: 'json' };
import frammenti from '../../../dati/frammenti-eco.json' with { type: 'json' };
import cavalcature from '../../../dati/cavalcature-famigli.json' with { type: 'json' };
import famigli from '../../../dati/famigli.json' with { type: 'json' };
import cacce from '../../../dati/missioni-caccia.json' with { type: 'json' };
import guerra from '../../../dati/guerra.json' with { type: 'json' };
import gruppo from '../../../dati/gruppo.json' with { type: 'json' };
import incisioni from '../../../dati/incisioni.json' with { type: 'json' };
import mappe from '../../../dati/mappe.json' with { type: 'json' };
import mostri from '../../../dati/mostri.json' with { type: 'json' };
import oggetti from '../../../dati/oggetti.json' with { type: 'json' };
import pietre from '../../../dati/pietre-mistiche.json' with { type: 'json' };
import potenziamento from '../../../dati/potenziamento.json' with { type: 'json' };
import ricerche from '../../../dati/ricerche.json' with { type: 'json' };
import regole from '../../../dati/regole.json' with { type: 'json' };
import conversioni from '../../../dati/conversioni.json' with { type: 'json' };
import commercio from '../../../dati/commercio.json' with { type: 'json' };
import compagnie from '../../../dati/compagnie.json' with { type: 'json' };
import sociale from '../../../dati/sociale.json' with { type: 'json' };

export interface VoceCurva {
  livello: number; expPerSalire: number; /** minuti di caccia da soli per salire da qui */ minutiDaSolo: number;
  mostro: { vita: number; attacco: number; difesa: number; esperienza: number; aurei: number };
  giocatoreTipico: { attacco: number; difesa: number; vita: number; critico: number; dps: number; potenziamentoMedio: number };
  vitaPietra: number; /** docs/09: dps x durata del combattimento con un boss, per ogni giocatore previsto */ vitaBossPerGiocatore: number;
}
export interface TipoMostro { vita: number | string; attacco: number; esperienza: number; aurei: number; ricomparsa: number }
export interface DatoMostro { id: string; nome: string; livello: number; tipo: string; zona: string; modelloBase: string; comportamento: string; gemelloUmbrar?: string; /** approvato, ma senza branchi sulla mappa: le Cacce non lo chiedono */ daPosare?: boolean; /** nasce solo con un altro mostro */ compagno?: boolean }
export interface DatoPietra { livello: number; id: string; nome: string; legge: string; mostri: string[]; colore: string }

export const DATI = { classi, dungeon, economia, gruppo, incisioni, oggetti, pietre, potenziamento, regole, frammenti, mappe, cacce, cavalcature, ricerche, eventi, sociale, compagnie, commercio, famigli, conversioni } as const;
export const CURVA = curva.livelli as VoceCurva[];
export const curvaDi = (livello: number): VoceCurva => CURVA[Math.min(CURVA.length, Math.max(1, Math.round(livello))) - 1];
export const TIPI_MOSTRO = mostri.tipi as Record<string, TipoMostro>;
export const MOSTRI = new Map((mostri.mostri as DatoMostro[]).map((m) => [m.id, m]));
/** la Cripta di Lumeria (docs/09) e i suoi numeri */ export const CRIPTA_DATI = dungeon.dungeon.find((d) => d.id === 'cripta')!, NUMERI_CRIPTA = CRIPTA_DATI.numeri!;
/** Le proposte della Cripta ancora da approvare (docs/29) prendono il posto dei numeri di oggi. Si chiama da sola se nei dati sono accese; le prove e tools/b/cripta.mjs la chiamano per misurarle */
export function accendiProposteCripta(): void { const N = NUMERI_CRIPTA, P = N.proposte; P.accese = true; N.custode.vita = P.custodeVita; N.ossari.ondate = P.ondate; }
if (NUMERI_CRIPTA.proposte.accese) accendiProposteCripta();
/** la guerra delle Tre Torri tra due squadre (docs/11.4, dati/guerra.json); ore e durata dal calendario */ export const GUERRA = guerra, EVENTO_GUERRA = eventi.giornalieri.find((e) => e.nome === guerra.evento)!;
/** i regni in cui oggi si può creare un personaggio (dati/regole.json) */ export const regnoAperto = (r: string) => regole.regni.aperti.includes(r);
/** ce n'è uno solo: nessun nemico dell'altro regno, si gioca tra compagni */ export const unRegnoSolo = () => regole.regni.aperti.length < 2;
/** i prati dei principianti di una mappa (docs/11.1): le radure dove vivono i mostri della sua zona che finisce prima della modalità Libera */
export function pratiDi(mappa: string, branchi: readonly { mostro: string; x: number; z: number; raggio: number }[]): { x: number; z: number; raggio: number }[] {
  const zone = new Set((mappe.mappe.find((m) => m.id === mappa)?.zone ?? []).filter((z) => z.livelli[1]! <= regole.pvp.libera.livelloMinimo).map((z) => z.id)); return branchi.filter((b) => zone.has(MOSTRI.get(b.mostro)?.zona ?? '')).map(({ x, z, raggio }) => ({ x, z, raggio }));
}
export const PIETRE = new Map((pietre.pietre as DatoPietra[]).map((p) => [p.id, p]));

/** colpo: quanto pesa il colpo normale; abilita: quanto pesano le abilità con quest'arma in mano (1 = niente). La seconda vale per l'abilità di base della classe e per quelle della Via abilitaDi */
export interface DatoArma { tipo: string; att: number; colpiAlSecondo: number; portata: number; scudo: boolean; colpo?: number; abilita?: number; abilitaDi?: string }
/** Le armi di una classe. La prima è quella con cui si comincia. */
export const armiDi = (classe: string): DatoArma[] => classi.classi.find((c) => c.id === classe)!.armi;
