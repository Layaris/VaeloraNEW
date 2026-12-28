// IL BIGLIETTO DELLE COMPAGNIE: come quelli di Cripta e Tre Torri, sta nel salvataggio e basta lui. Serve per il campo di una guerra tra Compagnie e per la sala. Lo scrive la zona quando l'archivio delle Compagnie ha detto di sì.
import { MAPPA_CAMPO, MAPPA_SALA } from '@vaelora/mappe';
import type { ModoGuerraCompagnie, RigaGuerra, Squadra, Stendardo } from '@vaelora/protocol';
import type { Entita, Salvataggio } from '../nucleo.ts';
import { privato } from '../oggetti/privato.ts';
import type { ContiGuerra } from './biglietto.ts';

export interface InsegnaSfida { nome: string; sigla: string; stendardo: Stendardo }
/** la guerra com'è: chi rientra per primo in un campo che si è riacceso la rimette così */
export interface FotoSfida { /** orologio vero */ a: number; punti: [number, number]; assedio?: { turno: 0 | 1; /** secondi dall'inizio in cui è cominciato questo turno */ dal: number; v: number; presi: [number | null, number | null]; meglio: [number, number] } }
export interface Visita {
  mappa: typeof MAPPA_CAMPO | typeof MAPPA_SALA; id: string; /** orologio vero, secondi: dopo si è fuori */ fino: number; da: { x: number; z: number; canale?: number }; dentro?: boolean; eco?: unknown;
  /** la sala: che cosa è stato costruito */ stanze?: string[];
  sfida?: { inizio: number; squadra: Squadra; modo: ModoGuerraCompagnie; misura: number; nomi: [InsegnaSfida, InsegnaSfida]; conti?: ContiGuerra; foto?: FotoSfida; /** a terra: orologio vero di quando si rialza */ rialza?: number; finita?: boolean };
}
export const visitaDi = (s: Salvataggio | undefined | null): Visita | undefined => (s?.extra.oggetti as { visita?: Visita } | undefined)?.visita;
export const visitaAperta = (v: Visita | undefined, adesso: number): boolean => !!v && !v.sfida?.finita && adesso < v.fino;
export const puoVisitare = (mappa: string, s: Salvataggio | undefined | null, canale: string, adesso: number): boolean => { const v = visitaDi(s); return !!v && v.mappa === mappa && v.id === canale && visitaAperta(v, adesso); };
export const fuoriDallaVisita = (v: Visita | undefined, valle = 'valle_lumeria'): string => (v?.da.canale === undefined ? valle : `${valle}/${v.da.canale}`);
export const delleCompagnie = (mappa: string) => mappa === MAPPA_CAMPO || mappa === MAPPA_SALA;
export const visita = (e: Entita): Visita | undefined => privato(e).visita;
/** arriva in un posto delle Compagnie: quello che c'era nella valle resta nel biglietto */
export function entraIn(s: Salvataggio, p: { x: number; z: number; dir: number }): Salvataggio { const v = visitaDi(s)!; if (!v.dentro) { v.eco = s.extra.eco ?? undefined; s.extra.eco = null; } v.dentro = true; s.x = p.x; s.z = p.z; s.extra.dir = p.dir; return s; }
/** nella valle: chi torna riappare dov'era */
export function tornaDallaVisita(s: Salvataggio): Salvataggio { if (!visitaDi(s)?.dentro) return s; const r = structuredClone(s), v = visitaDi(r)!; r.x = v.da.x; r.z = v.da.z; v.dentro = false; const eco = r.extra.eco as { x: number; z: number } | null | undefined; if (eco) { eco.x = v.da.x; eco.z = v.da.z; } else if (v.eco) r.extra.eco = v.eco; delete v.eco; return r; }
/** com'è finita: la zona lo scrive e lo dice all'archivio */ export interface FineSfida { id: string; vince: Squadra | null; punti: [number, number]; righe: RigaGuerra[] }
