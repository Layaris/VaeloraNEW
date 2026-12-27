// UNA TORRE: di chi è e quanto manca per prenderla. Conto puro: v va da -1 (tutta degli Orsi) a 1 (tutta dei Falchi).
import type { Squadra } from '@vaelora/protocol';
import { GUERRA } from '@vaelora/shared';

const R = GUERRA.regole, C = GUERRA.proposte.conquista;
export interface Torre { di: Squadra | null; v: number }
/** secondi per portarla da libera a propria con tanti giocatori in più degli altri (docs/11.4: contano al massimo 8) */
export const secondiPer = (quanti: number): number => { const k = Math.min(R.contanoAlMassimo, Math.max(1, quanti)); return C.daSolo + ((C.inOtto - C.daSolo) * (k - 1)) / (R.contanoAlMassimo - 1); };
/** `razziatori` spingono contro chi la tiene, fino a renderla libera; loro non la prendono mai. Ritorna che cosa è successo */
export function avanza(t: Torre, falchi: number, orsi: number, razziatori: number, dt: number): 'presa' | 'persa' | null {
  const M = R.contanoAlMassimo, spinta = Math.min(M, falchi) - Math.min(M, orsi), segno = t.di === null ? 0 : t.di === 0 ? 1 : -1, tutto = segno ? spinta - segno * Math.min(M, razziatori) : spinta, soloLoro = razziatori > 0 && segno !== 0 && spinta * segno >= 0, prima = t.v;
  if (tutto) { t.v = Math.max(-1, Math.min(1, t.v + (Math.sign(tutto) * dt) / secondiPer(Math.abs(tutto)))); if (soloLoro && t.v * segno < 0) t.v = 0; }
  else if (!falchi && !orsi && !razziatori) { const meta = segno, d = meta - t.v; t.v += Math.sign(d) * Math.min(Math.abs(d), dt / C.tornaDaSola); }   // nessuno: torna piano com'era
  if (segno && t.v * segno <= 1e-9 && prima * segno > 0) { t.di = null; return 'persa'; }
  if (t.di === null && Math.abs(t.v) >= 1 - 1e-9) { t.di = t.v > 0 ? 0 : 1; return 'presa'; }
  return null;
}
