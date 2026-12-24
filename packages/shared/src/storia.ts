// LA STORIA (docs/10.2, dati/missioni-storia.json): i passaggi che si giocano, letti una volta sola qui e usati dalla simulazione e dalle finestre.
import type { StatoGiocatore } from '@vaelora/protocol';
import storia from '../../../dati/missioni-storia.json' with { type: 'json' };

/** fai: 'caccia' (cosa = livello della Caccia del Capitano consegnata), 'indossa', 'grado' (un pezzo portato a +quanti dal Fabbro; cosa = posto), 'via', 'parla' (cosa = la persona), 'pietra', 'prestito', 'sella', 'uccidi' (cosa = il mostro). '*' = qualunque */
export interface PassoStoria { fai: string; cosa: string; quanti: number; /** fino a questo grado il Fabbro riesce sempre */ sicuroFino?: number }
export interface MissioneStoria {
  /** 'storia_1_1' */ id: string; atto: number; /** da 1, di fila tra tutti gli atti: StatoGiocatore.storia dice l'ultimo finito */ numero: number; livello: number;
  /** la persona che la dà e quella a cui si torna */ da: string; a: string; passi: PassoStoria[]; premio: { puntiAbilita?: number };
}
interface AttoDati { n: number; /** la storia di questo atto è stata letta e accettata: finché è false nessuno la vede giocando */ approvato?: boolean; missioni?: { id: string; livello: number; da: string; a: string; passi: PassoStoria[]; premio?: { puntiAbilita?: number } }[] }
export const STORIA: readonly MissioneStoria[] = (storia.atti as AttoDati[]).flatMap((a) => (a.missioni ?? []).map((q) => ({ ...q, id: 'storia_' + q.id, atto: a.n, premio: q.premio ?? {} }))).map((q, i) => ({ ...q, numero: i + 1 }));

/** Un atto non approvato resta spento: niente missioni, segni o linguette, e il server rifiuta. Le prove e le foto lo accendono con accendiStoria, che nel gioco non chiama nessuno */
const ACCESI = new Set((storia.atti as AttoDati[]).filter((a) => a.approvato === true).map((a) => a.n));
export function accendiStoria(si = true) { ACCESI.clear(); for (const a of storia.atti as AttoDati[]) if (a.approvato === true || (si && a.missioni)) ACCESI.add(a.n); }
export const storiaAccesa = (q?: { atto: number }): boolean => (q ? ACCESI.has(q.atto) : ACCESI.size > 0);

type Io = Pick<StatoGiocatore, 'livello' | 'storia' | 'missioni'>;
/** il passaggio a cui si è arrivati: quello in corso, o il prossimo da prendere; manca quando la storia scritta è finita */
export const storiaDi = (s: Io): MissioneStoria | undefined => { const q = STORIA[s.storia ?? 0]; return q && storiaAccesa(q) ? q : undefined; };
/** chi ha qualcosa da dire adesso per la storia, e che cosa: 'da' = la missione nuova, 'parla' = è un passo da fare con lui, 'a' = si consegna. Niente = è in corso e non tocca a nessuno */
export function vociStoria(s: Io): { chi: string; che: 'da' | 'parla' | 'a'; q: MissioneStoria } | undefined {
  const q = storiaDi(s); if (!q) return; const m = s.missioni?.find((x) => x.id === q.id); if (!m) return { chi: q.da, che: 'da', q }; if (m.pronta) return { chi: q.a, che: 'a', q };
  const k = q.passi.findIndex((p, i) => p.fai === 'parla' && (m.passi[i]?.fatti ?? 0) < p.quanti); return k >= 0 ? { chi: q.passi[k]!.cosa, che: 'parla', q } : undefined;
}
/** il Fabbro sta insegnando: questo tentativo è della missione e riesce sempre (docs/02.4, 10.2) */
export const fabbroInsegna = (s: Pick<StatoGiocatore, 'missioni'>, posto: string, grado: number): boolean => (s.missioni ?? []).some((m) => STORIA.find((q) => q.id === m.id && storiaAccesa(q))?.passi.some((p, i) => p.fai === 'grado' && (p.cosa === '*' || p.cosa === posto) && (p.sicuroFino ?? 0) >= grado && (m.passi[i]?.fatti ?? 0) < p.quanti));
