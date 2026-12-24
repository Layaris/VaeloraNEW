// Quello che gli oggetti ricordano di un personaggio e il client non vede. Sta in e.g.oggetti e finisce nel salvataggio: solo JSON semplice.
import type { Oggetto } from '@vaelora/protocol';
import type { Caso } from '@vaelora/shared';
import type { Entita } from '../nucleo.ts';

export type Esito = { ok: boolean; motivo?: string; dati?: unknown };
export const no = (motivo: string): Esito => ({ ok: false, motivo });
export interface Privato {
  /** ultime operazioni con chiave unica e loro esito */ op?: [string, Esito][];
  /** posto nella fila del bottino di gruppo */ turno?: number;
  /** uccisioni di boss senza un raro */ sfortuna?: number;
  /** parte propria degli uid e contatore: due oggetti non hanno mai lo stesso nome, neanche con lo stesso seme */ chiave?: string; uid?: number;
  /** abilità -> secondi dell'orologio vero (mondo.adesso) in cui si può leggere ancora */ letture?: Record<string, number>;
  incenso?: boolean;
  /** Pietre del Ricordo fallite di fila, per abilità */ ricordi?: Record<string, number>;
  /** Rinnovo in attesa della scelta */ rinnovo?: { uid: string; nuove: NonNullable<Oggetto['incisioni']> };
}
export const privato = (e: Entita) => e.g!.oggetti as Privato;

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
