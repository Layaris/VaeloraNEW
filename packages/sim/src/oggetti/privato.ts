// Quello che gli oggetti ricordano di un personaggio e il client non vede. Sta in e.g.oggetti e finisce nel salvataggio: solo JSON semplice.
import type { Oggetto } from '@vaelora/protocol';
import type { Caso } from '@vaelora/shared';
import type { Biglietto } from '../cripta/biglietto.ts';
import type { BigliettoGuerra } from '../guerra/biglietto.ts';
import type { Visita } from '../guerra/visita.ts';
import type { Entita, Mondo } from '../nucleo.ts';

export type Esito = { ok: boolean; motivo?: string; dati?: unknown };
export const no = (motivo: string): Esito => ({ ok: false, motivo });
export interface Privato {
  /** ultime operazioni con chiave unica e loro esito */ op?: [string, Esito][];
  /** posto nella fila del bottino di gruppo */ turno?: number;
  /** tentativi senza un uovo, per specie di famiglio */ uova?: Record<string, number>;
  /** uccisioni di boss senza un raro */ sfortuna?: number;
  /** parte propria degli uid e contatore: due oggetti non hanno mai lo stesso nome, neanche con lo stesso seme */ chiave?: string; uid?: number;
  /** abilità -> secondi dell'orologio vero (mondo.adesso) in cui si può leggere ancora */ letture?: Record<string, number>;
  incenso?: boolean;
  /** secondi dell'orologio vero da cui si può di nuovo soffiare nel Corno del Branco; chiamare a sé il gruppo; andare a un segnalibro */ corno?: number; richiamo?: number; segnalibro?: number;
  /** giorno italiano dell'ultimo Sale dell'Espiazione */ sale?: number;
  /** chi ho battuto e quando, nell'ultima ora (orologio vero): sta qui perché uscire e rientrare non lo cancelli */ battuti?: Record<string, number[]>;
  /** Aurei messi nella scommessa del duello in corso */ posta?: number;
  /** missioni consegnate che non si rifanno (le Cacce stanno in stato.cacciaFatta) */ missioni?: string[];
  /** missioni che hanno già messo in mano la loro cosa: non la ridanno */ avute?: string[];
  /** Pietre del Ricordo fallite di fila, per abilità */ ricordi?: Record<string, number>;
  /** il biglietto della Cripta (cripta/biglietto.ts) e i forzieri che aspettano una scelta: `altri` arriva insieme al pezzo scelto */ cripta?: Biglietto; forzieri?: { scelte: Oggetto[]; altri: Oggetto[] }[];
  /** il biglietto delle Tre Torri (guerra/biglietto.ts); a quale guerra ci si è iscritti (l'ora in cui comincia, orologio vero) */ guerra?: BigliettoGuerra; /** il biglietto per una guerra tra Compagnie o per la sala (guerra/visita.ts) */ visita?: Visita; iscritto?: number;
  /** esperienza di oggi (giorno italiano) e quanta ne è andata alla Compagnia: solo con i livelli delle Compagnie accesi */ dono?: { giorno: number; esp: number; donata: number };
  /** Rinnovo in attesa della scelta */ rinnovo?: { uid: string; nuove: NonNullable<Oggetto['incisioni']> };
}
export const privato = (e: Entita) => e.g!.oggetti as Privato;
/** operazioni ricordate per giocatore */ const MEMORIA = 100;
/** Fa l'operazione una volta sola per chiave e manda l'esito: ripetuta, ridà la stessa risposta senza rifarla. */
/** daTerra: `f` decide da sola che cosa può fare chi è caduto */
export function unaVolta(m: Mondo, e: Entita, op: unknown, f: () => Esito, daTerra = false): void {
  if (typeof op !== 'string' || !op || op.length > 64) return m.manda({ t: 'esito', op: '', ok: false, motivo: 'op_mancante' }, { solo: e.id });
  const p = privato(e), fatta = (p.op ??= []).find((x) => x[0] === op), r = fatta ? fatta[1] : e.morto && !daTerra ? no('morto') : f();
  if (!fatta) { p.op.push([op, r]); if (p.op.length > MEMORIA) p.op.shift(); }
  m.manda({ t: 'esito', op, ...r }, { solo: e.id });
}

/** m dal personaggio alla persona del villaggio con cui parla */ export const VICINO_AL_PNG = 6;
export const vicinoA = (m: Mondo, e: Entita, ids: readonly string[]): boolean => m.mappa.png.some((p) => ids.includes(p.id) && Math.hypot(p.x - e.x, p.z - e.z) <= VICINO_AL_PNG);

const impronta = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
const tiro = (caso: Caso) => Math.floor(caso.numero() * 2 ** 32).toString(36);
/** Oggetto appena nato: uid provvisorio, comincia con "_". Diventa definitivo quando arriva a qualcuno. */
export const PROVVISORIO = '_';
export function battezza(e: Entita, o: Oggetto, caso: Caso): Oggetto {
  if (!o.uid.startsWith(PROVVISORIO)) return o;
  const p = privato(e), st = e.g!.stato;
  p.chiave ??= impronta([st.nome, st.classe, st.corpo, st.regno].join('|')) + tiro(caso);
  p.uid = (p.uid ?? 0) + 1;
  o.uid = `${p.chiave}-${p.uid.toString(36)}-${tiro(caso)}`;
  return o;
}
