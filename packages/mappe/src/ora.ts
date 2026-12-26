// Che ora è e che tempo fa nella valle: funzioni pure dell'orologio, uguali per tutti (docs/07 §7.6). Il client le disegna, il server le può usare per le regole.

export const MINUTI = { alba: 6, luce: 60, tramonto: 12, notte: 18 } as const, GIORNO_MS = (MINUTI.alba + MINUTI.luce + MINUTI.tramonto + MINUTI.notte) * 60_000;
/** Le ore del giorno di Vaelora: ogni parte ha le sue, anche se durano minuti diversi. [parte, dalle, alle] */
const ORE = [['alba', 5, 7], ['luce', 7, 18], ['tramonto', 18, 20], ['notte', 20, 29]] as const;
export type Parte = keyof typeof MINUTI;

/** Dall'orologio (millisecondi) all'ora del giorno di Vaelora, 0..24. */
export function oraDi(ms: number): number {
  let m = (((ms % GIORNO_MS) + GIORNO_MS) % GIORNO_MS) / 60_000;
  for (const [p, a, b] of ORE) { if (m < MINUTI[p]) return (a + (b - a) * m / MINUTI[p]) % 24; m -= MINUTI[p]; }
  return 5;
}
export function parteDi(ora: number): Parte { const h = ora < 5 ? ora + 24 : ora; return ORE.find(([, a, b]) => h >= a && h < b)?.[0] ?? 'notte'; }

const lis = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** 0 di giorno, 1 di notte piena, con tramonto e alba morbidi. */
export function notteDi(ora: number): number { const h = ora < 12 ? ora + 24 : ora; return lis(18.7, 20.2, h) * (1 - lis(28.8, 30.4, h)); }
/** Quanto il cielo è acceso di rosa e d'oro: 1 a metà del tramonto e dell'alba. */
export function crepuscoloDi(ora: number): number { return lis(17.4, 18.7, ora) * (1 - lis(19.3, 20.3, ora)) + lis(4.9, 5.8, ora) * (1 - lis(6.2, 7.6, ora)); }

export const TEMPI = ['sereno', 'nuvoloso', 'pioggia', 'nebbia', 'temporale'] as const; export type Tempo = (typeof TEMPI)[number];
/** Ogni quanto può cambiare il tempo, e quanto ci mette a passare dall'uno all'altro. */
export const TURNO_MS = 8 * 60_000, PASSAGGIO_MS = 80_000;
/** Parti su cento: il sereno resta la norma. */
const SORTE: Record<Tempo, number> = { sereno: 56, nuvoloso: 20, pioggia: 12, nebbia: 7, temporale: 5 };
const caso = (n: number) => { let x = Math.imul(n ^ 0x5bd1e995, 0x2545f491); x ^= x >>> 15; x = Math.imul(x, 0x27d4eb2d); x ^= x >>> 13; return (x >>> 0) / 4294967296; };
const turno = (n: number): Tempo => { let c = caso(n) * 100; for (const t of TEMPI) if ((c -= SORTE[t]) < 0) return t; return 'sereno'; };

export interface Cielo { /** 0 sereno, 1 tutto coperto */ coperto: number; pioggia: number; nebbia: number; temporale: number }
export const CIELI: Record<Tempo, Cielo> = { sereno: { coperto: 0, pioggia: 0, nebbia: 0, temporale: 0 }, nuvoloso: { coperto: 0.75, pioggia: 0, nebbia: 0, temporale: 0 }, pioggia: { coperto: 0.95, pioggia: 0.7, nebbia: 0.12, temporale: 0 }, nebbia: { coperto: 0.6, pioggia: 0, nebbia: 1, temporale: 0 }, temporale: { coperto: 1, pioggia: 1, nebbia: 0.16, temporale: 1 } };

/** Il tempo di questo momento. Il temporale arriva sempre dopo le nuvole: il passaggio copre prima il cielo e poi fa piovere. */
export function tempoDi(ms: number): { tempo: Tempo; cielo: Cielo } {
  const n = Math.floor(ms / TURNO_MS), tempo = turno(n), a = CIELI[turno(n - 1)], b = CIELI[tempo], k = (ms - n * TURNO_MS) / PASSAGGIO_MS;
  if (k >= 1) return { tempo, cielo: { ...b } };
  const apre = b.pioggia < a.pioggia, nubi = apre ? lis(0.35, 1, k) : lis(0, 0.7, k), acqua = apre ? lis(0, 0.6, k) : lis(0.45, 1, k), v = (p: keyof Cielo, t: number) => a[p] + (b[p] - a[p]) * t;
  return { tempo, cielo: { coperto: v('coperto', nubi), pioggia: v('pioggia', acqua), nebbia: v('nebbia', lis(0, 1, k)), temporale: v('temporale', acqua) } };
}
