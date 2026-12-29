// Chi parla in piazza e che cosa dice (dati/voci.json): solo la scelta, il fumetto lo disegna voci-borgo.ts.
import { VOCI } from '@vaelora/shared';
import type { Gente } from '../contratti.ts';

/** Che cosa si vede di chi gioca. */
export interface Chi { livello: number; vita: number; grado: number }
/** Quali frasi non personali può dire chi vede passare questo giocatore. */
export function commento(c: Chi): 'nuovo' | 'brilla' | 'esperto' | 'ferito' | null { return c.vita < 0.35 ? 'ferito' : c.grado >= 7 ? 'brilla' : c.livello <= 3 ? 'nuovo' : c.livello >= 20 ? 'esperto' : null; }

/** Sceglie chi parla e che cosa dice: separato dal disegno, così si prova. */
export class Regia {
  private dette = new Set<string>(); private ultimoGuarda = -1e9; private coda: { id: string; chiave: string }[] = [];
  constructor(private ha: (k: string) => boolean, private caso: () => number = Math.random) {}
  private una(chiavi: string[]): string | null { if (!chiavi.length) return null; let libere = chiavi.filter((k) => !this.dette.has(k)); if (!libere.length) { for (const k of chiavi) this.dette.delete(k); libere = chiavi; } const k = libere[Math.floor(this.caso() * libere.length)]!; this.dette.add(k); return k; }
  private serie(base: string): string[] { const r: string[] = []; for (let i = 0; this.ha(`${base}.${i}`); i++) r.push(`${base}.${i}`); return r; }
  /** la prossima battuta di uno scambio cominciato; se chi deve rispondere non si vede più lo scambio finisce */
  risposta(vede: (id: string) => boolean) { const p = this.coda.shift(); if (!p) return null; if (vede(p.id)) return p; this.coda.length = 0; return null; }
  get aperto() { return this.coda.length > 0; }
  zitti() { this.coda.length = 0; }
  scegli(ora: number, g: Gente, chi: Chi | null): { id: string; chiave: string } | null {
    const vicini = g.persone.filter((p) => p.lontano < VOCI.vicino).sort((a, b) => a.lontano - b.lontano); if (!vicini.length) return null; const ci = new Set(g.persone.filter((p) => p.lontano < VOCI.vicino * 1.4).map((p) => p.id));
    const c = chi && ora - this.ultimoGuarda > VOCI.guardaDopo ? commento(chi) : null; if (c && vicini[0]!.lontano < 4.5) { const k = this.una(this.serie(`voci.guarda.${c}`)); if (k) { this.ultimoGuarda = ora; return { id: vicini[0]!.id, chiave: k }; } }
    if (this.caso() < VOCI.dueOgni) { const n = VOCI.due.map((d, i) => ({ d, i })).filter(({ d }) => d.every((id) => ci.has(id)) && vicini.some((p) => d.includes(p.id))), libere = n.filter(({ i }) => !this.dette.has(`voci.due.${i}`)), s = libere[Math.floor(this.caso() * libere.length)];
      if (s) { this.dette.add(`voci.due.${s.i}`); this.coda = this.serie(`voci.due.${s.i}`).map((chiave, k) => ({ id: s.d[k % s.d.length]!, chiave })); return this.coda.shift()!; } }
    // parla più spesso chi è più vicino, ma non sempre lo stesso
    const ordine = vicini.slice(0, 5), p = ordine[Math.floor(this.caso() * this.caso() * ordine.length)]!, k = this.una([...this.serie(`voci.gente.${p.id}`), ...(g.notte > 0.6 ? this.serie(`voci.notte.${p.id}`) : []), ...(g.pioggia > 0.25 ? this.serie(`voci.pioggia.${p.id}`) : [])]); return k ? { id: p.id, chiave: k } : null;
  }
}
