// Il carattere di un famiglio nei gesti (docs/14.2, dati/famigli.json "carattere"): due abitudini sue, il ritmo della sua indole, la fame che si vede.
// Usa solo le dodici animazioni che ci sono già. Non chiede niente al server: ognuno se le vede sul suo schermo, e un gesto non conta niente nel gioco.
import type { AspettoFamiglio } from '@vaelora/protocol';
import { DATI, INDOLI } from '@vaelora/shared';
import type { Famiglio } from '../personaggi/famiglio.ts';

const C = DATI.famigli.carattere;
/** quello che succede attorno, che le abitudini guardano */
export interface Attorno { /** 0-1, un lampo adesso */ lampo: number; notte: number; piove: boolean; /** i fuochi accesi */ fuochi: readonly { x: number; z: number }[] }
export const QUIETE: Attorno = { lampo: 0, notte: 0, piove: false, fuochi: [] };
/** metri: fin dove sente un fuoco, a quanto gli si accuccia, quanto si allontana per giocare */ const FUOCO = 9, ACCANTO = 1.5, GIOCA = 2.6;
/** secondi: quanto dorme al fuoco, quanto dura uno spavento, da quanto si deve essere fermi, quanto si deve aver corso prima di far festa */ const DORME = 40, TREMA = 3.5, FERMI = 2.5, CORSA = 6, /** la pancia vuota si fa sentire */ BRONTOLA = 22, SONNO_FAME = 10;

export class Indole {
  private fermo = 0; private corso = 0; private poi = 6; private fame = 8; private dorme = false; private giro = 0;
  /** l'ultimo gesto fatto, per chi scrive i suoi pensieri: si legge e si toglie */ gesto = '';
  constructor(private caso: () => number = Math.random) {}
  /** a ogni fotogramma. p: il padrone; v: quanto va veloce; combatte: niente giochi mentre si lotta */
  passo(dt: number, c: Famiglio, f: AspettoFamiglio, p: { x: number; z: number; dir: number }, v: number, qui: Attorno, combatte: boolean) {
    const io = INDOLI.get(f.indole ?? ''), sa = (a: string) => f.abitudini?.includes(a) === true; c.sonno = f.fame ? SONNO_FAME : io?.sonno ?? 45;
    if (v > 0.6) { if (this.dorme || this.fermo > 0) c.lascia(); this.dorme = false; if (v > 3) this.corso += dt; this.fermo = 0; return; }
    this.fermo += dt; if (combatte || f.paura) { this.corso = 0; return; }
    if (sa('tuoni') && qui.lampo > 0.3 && c.libero) { c.mossa('paura', TREMA); this.fa('tuoni'); return; }
    if (f.fame) { if ((this.fame -= dt) < 0 && c.libero) { this.fame = BRONTOLA; c.mossa('fermo2'); } return; }   // affamato non ha voglia di giocare
    if (this.fermo > 0.8 && this.corso > CORSA) { this.corso = 0; if (sa('capriole') && c.libero) { c.mossa('esulta'); this.fa('capriole'); return; } }
    if (this.fermo < FERMI || !c.libero || (this.poi -= dt) > 0) return; const [da, a] = C.ogni as [number, number]; this.poi = (da + this.caso() * (a - da)) * (io?.ritmo ?? 1);
    // una alla volta, a turno; quella che adesso non si può fare lascia il posto all'altra
    const mie = f.abitudini ?? []; for (let i = 0; i < mie.length; i++) if (this.prova(mie[(this.giro + i) % mie.length]!, c, p, qui)) { this.giro += i + 1; return; }
  }
  private fa(g: string) { this.gesto = g; }
  private prova(a: string, c: Famiglio, p: { x: number; z: number; dir: number }, qui: Attorno): boolean {
    const verso = this.caso() * Math.PI * 2, d = GIOCA * (0.7 + this.caso() * 0.6), x = p.x + Math.sin(verso) * d, z = p.z + Math.cos(verso) * d;
    if (a === 'farfalle') { if (qui.notte > 0.4 || qui.piove) return false; c.vai(x, z, 'esulta'); }
    else if (a === 'fiuta') c.vai(x, z, 'raccoglie');
    else if (a === 'guardia') { const g = p.dir + (this.caso() - 0.5) * 0.8; c.vai(p.x + Math.sin(g) * 2, p.z + Math.cos(g) * 2, 'fermo2'); }
    else if (a === 'fuoco') { const q = qui.fuochi.find((k) => Math.hypot(k.x - p.x, k.z - p.z) < FUOCO); if (!q) return false; const g = Math.atan2(p.x - q.x, p.z - q.z) + (this.caso() - 0.5); c.vai(q.x + Math.sin(g) * ACCANTO, q.z + Math.cos(g) * ACCANTO, 'dorme', DORME); this.dorme = true; }
    else return false;
    this.fa(a); return true;
  }
}
