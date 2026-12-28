// LA SALA D'ALLENAMENTO DELLA VIA (docs/03.2, docs/29 riga 25): dove sta, quando è aperta, e il conto dei colpi. Lo stesso conto lo fa chi gioca (dal server arrivano i colpi) e lo fanno le prove.
import type { Evento, IdEntita, MappaSim, StatoGiocatore } from '@vaelora/protocol';
import dati from '../../../dati/allenamento.json' with { type: 'json' };
import { DATI } from './dati.ts';
import { potenzaAbilita } from './formule.ts';

export interface Cortile { centro: { x: number; z: number; raggio: number }; manichini: { x: number; z: number }[] }
/** i numeri di dati/allenamento.json */ export const ALLENAMENTO = dati;
let accesa: boolean = dati.accesa;
/** la sala è spenta finché `accesa` è false nei dati. Le prove la accendono così; nel gioco non lo chiama nessuno */ export function accendiAllenamento(si = true) { accesa = si; }
/** il cortile di questa mappa; niente se è spenta o se la mappa non ce l'ha */
export const cortileDi = (mappa: Pick<MappaSim, 'id'> | null | undefined): Cortile | undefined => (accesa && mappa ? (dati.posti as Record<string, Cortile | undefined>)[mappa.id] : undefined);
/** dal livello della Via in poi */ export const LIVELLO_ALLENAMENTO: number = DATI.regole.abilita.livelloDottrina;

/** quello che ha fatto un'abilità, o il colpo base ('base') */
export interface Riga { id: string; colpi: number; critici: number; danno: number; massimo: number; quota: number }
export interface Lettura { /** danno in tutto */ danno: number; colpi: number; /** quota di colpi critici */ critici: number; /** secondi dal primo all'ultimo colpo, almeno 1 */ secondi: number; /** danno al secondo da quando si è cominciato */ media: number; /** negli ultimi secondi */ adesso: number; righe: Riga[] }
/** il quarto colpo della sequenza e il veleno di un'abilità stanno con chi li ha dati */
const diChi = (mossa: string | undefined) => (!mossa || /^base\d|^schegge_luce$/.test(mossa) ? 'base' : mossa);
/** conta i colpi dati ai propri manichini. Tutti i numeri sono quelli mandati dal server */
export function creaMisura(finestra = dati.finestra) {
  let righe = new Map<string, Riga>(), primo = -1, ultimo = -1, coda: { ora: number; danno: number }[] = [];
  return {
    azzera() { righe = new Map(); primo = ultimo = -1; coda = []; },
    colpo(e: Extract<Evento, { t: 'colpo' }>, io: IdEntita, manichini: readonly IdEntita[], ora: number): boolean {
      if (e.da !== io || !manichini.includes(e.a) || e.tipo === 'cura' || e.tipo === 'mancato' || e.danno <= 0) return false; const id = diChi(e.mossa); let r = righe.get(id); if (!r) righe.set(id, (r = { id, colpi: 0, critici: 0, danno: 0, massimo: 0, quota: 0 }));
      r.colpi++; if (e.critico) r.critici++; r.danno += e.danno; r.massimo = Math.max(r.massimo, e.danno); if (primo < 0) primo = ora; ultimo = ora; coda.push({ ora, danno: e.danno }); return true;
    },
    leggi(ora: number): Lettura {
      coda = coda.filter((x) => x.ora > ora - finestra); const v = [...righe.values()], danno = v.reduce((n, r) => n + r.danno, 0), colpi = v.reduce((n, r) => n + r.colpi, 0), secondi = primo < 0 ? 0 : Math.max(1, ultimo - primo), breve = primo < 0 ? 1 : Math.max(1, Math.min(finestra, ora - primo));
      for (const r of v) r.quota = danno ? r.danno / danno : 0; return { danno, colpi, critici: colpi ? v.reduce((n, r) => n + r.critici, 0) / colpi : 0, secondi, media: secondi ? danno / secondi : 0, adesso: coda.reduce((n, x) => n + x.danno, 0) / breve, righe: v.sort((a, b) => b.danno - a.danno) };
    },
  };
}
export type Misura = ReturnType<typeof creaMisura>;
/** quale abilità conviene salire: per ognuna, quanto danno in più avrebbe dato un livello sopra, sui colpi appena misurati. quota: di tutto il danno. Solo abilità della Via che si possono ancora salire con i punti */
export function daMigliorare(l: Lettura, abilita: StatoGiocatore['abilita'], massimo: number = DATI.regole.abilita.livelloMassimoConPunti): { id: string; livello: number; quota: number }[] {
  return abilita.flatMap((a) => { const r = l.righe.find((x) => x.id === a.id); if (!r || a.grado || a.livello < 1 || a.livello >= massimo || !DELLE_VIE.has(a.id)) return []; return [{ id: a.id, livello: a.livello, quota: r.quota * (potenzaAbilita(a.livello + 1) / potenzaAbilita(a.livello) - 1) }]; }).sort((a, b) => b.quota - a.quota);
}
const DELLE_VIE = new Set<string>(DATI.classi.classi.flatMap((c) => c.dottrine.flatMap((d) => d.abilita.map((a) => a.id))));
