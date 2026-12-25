// Il letto del ruscello dove il colle è ripido: pozze piane una sotto l'altra, separate da salti di roccia. Nel fondovalle resta com'è nato, una corrente quieta.
import { centroRuscello, RUSCELLO } from './disposizione.ts';
import { casoDi, liscio, lungo, mescola, rumore } from './rumore.ts';

/** Un salto: `x` è l'orlo da cui l'acqua cade, `verso` da che parte cade (+1 verso est), `sopra` e `sotto` le quote delle due pozze, `w` quanto va in avanti cadendo. */
export interface Salto { x: number; verso: 1 | -1; sopra: number; sotto: number; w: number }
/** Tra questi due punti il fondovalle è quasi piano: niente salti (ci passa anche il ponte). */
export const QUIETO = { da: -33, a: 45 };

/** Costruisce i salti dai due colli verso il fondovalle. `riva` è la quota liscia delle sponde. */
export function creaSalti(riva: (x: number) => number): Salto[] {
  const g = casoDi(5, 5, 21), tutti: Salto[] = [];
  for (const [da, fine, verso] of [[RUSCELLO.da + 2, QUIETO.da, 1], [RUSCELLO.a - 2, QUIETO.a, -1]] as const) {
    const orli = [da]; let x: number = da, k = 0;
    while ((fine - x) * verso > 0) { const p = Math.max(0.02, (riva(x) - riva(x + verso * 4)) / 4), alto = Math.min(1.9, (0.16 + p * 2.3) * (0.45 + g() * 0.6 + (++k % 3 === 0 ? 0.75 : 0))); x += verso * Math.min(9, Math.max(1.9, alto / p)); if ((fine - x) * verso > 1.5) orli.push(x); }
    orli.push(fine); // ogni pozza sta alla quota dell'orlo da cui esce: l'acqua non è mai più alta della sponda
    const basso = (a: number, b: number) => { let m = Infinity; for (let u = 0; u <= 8; u++) m = Math.min(m, riva(a + (b - a) * u / 8)); return m; }, quote = orli.map((o, i) => basso(i ? orli[i - 1] : o - verso * 11, o)); for (let i = 1; i < quote.length; i++) quote[i] = Math.min(quote[i], quote[i - 1]);
    for (let i = 0; i < orli.length - 1; i++) { const sopra = quote[i], sotto = quote[i + 1], d = sopra - sotto; if (d > 0.04) tutti.push({ x: orli[i], verso, sopra, sotto, w: 0.16 + 0.30 * d }); }
  }
  return tutti.sort((a, b) => a.x - b.x);
}

const stringi = (v: number) => Math.min(1, Math.max(0, v));
/** L'orlo dei salti non è mai una riga dritta: chi sta più avanti e chi più indietro. */
const frastaglio = (a: number, x: number) => ((rumore(a * 0.9 + x * 7.3, x * 3.1) - 0.5) * 0.9 + Math.min(a * a, 2.6) * 0.05) * liscio(3, 1.6, Math.abs(a));

export function creaLetto(salti: Salto[], riva: (x: number) => number) {
  const ripido = (x: number) => x > RUSCELLO.da - 9 && x < RUSCELLO.a + 9 && (x < QUIETO.da || x > QUIETO.a);
  /** Il salto più vicino e quanto si è oltre il suo orlo, in metri lungo la corrente (negativo: prima dell'orlo). `a` = metri di traverso dal centro. */
  const vicino = (x: number, a: number): { s: Salto; t: number } | null => { let m: Salto | null = null, d = 1e9; for (const s of salti) { const e = Math.abs(x - s.x - s.w * 0.5 * s.verso); if (e < d) { d = e; m = s; } } return m && ripido(x) ? { s: m, t: (x - m.x) * m.verso - frastaglio(a, m.x) } : null; };
  /** Pelo dell'acqua: piano nelle pozze, a parabola dove cade. */
  const pelo = (x: number, a = 0): number => { const v = vicino(x, a); if (!v) return riva(x); const { s, t } = v; return t <= 0 ? s.sopra : t >= s.w ? s.sotto : s.sopra - (s.sopra - s.sotto) * (t / s.w) ** 1.6; };
  /** Quanto l'acqua è rotta: 1 sulla caduta, poi si spegne nella pozza. */
  const rotta = (x: number, a: number): number => { const v = vicino(x, a); if (!v) return 0; const { s, t } = v, d = s.sopra - s.sotto; return t < -0.06 ? 0 : t < s.w + 0.1 ? stringi(0.35 + d * 1.6) : (0.62 * liscio(s.w + 0.7 + d * 1.1, s.w + 0.1, t)) * stringi(0.3 + d); };
  /** Fondo sotto l'acqua al centro della corrente: basso sull'orlo, una buca sotto la caduta, e la roccia sempre dietro al velo d'acqua. */
  const fondo = (x: number, a: number): number => { const v = vicino(x, a); if (!v) return riva(x) - 0.62; const { s, t } = v, d = s.sopra - s.sotto, su = s.sopra - mescola(0.45, 0.64, liscio(-0.2, -1.1, t)), giu = s.sotto - mescola(0.72 + 0.16 * d, 0.64, liscio(0.6, 2.2, t)); return mescola(su, giu, liscio(-0.10, s.w * 0.55 + 0.04, t)); };
  /** Terreno attorno al ruscello, dato quello che ci sarebbe senza (`h`) e la distanza `d` dal centro. */
  const scavo = (x: number, z: number, h: number, d: number): number => { const q = riva(x), a = z - centroRuscello(x); h = mescola(q + 0.12, h, liscio(2.6, 12, d)); const n = d + (rumore(x * 0.9, z * 0.9) - 0.5) * 0.5; if (!ripido(x)) return h - 0.62 * (1 - liscio(0.9, 2.7, n)); h = Math.max(h, mescola(q + 0.12, h, liscio(3.8, 6.5, d))); /* dove il colle scende di lato resta un argine basso */ return h - (q - fondo(x, a)) * (1 - liscio(1.0, 3.0, n)); };
  /** L'argine basso che tiene l'acqua dove una radura vicina abbassa il colle. */
  const argine = (x: number, d: number, h: number): number => (d > 2.9 && d < 6.5 && ripido(x) ? Math.max(h, mescola(riva(x) + 0.12, h, liscio(3.8, 6.5, d))) : h);
  /** Quanto abbassare la maglia larga del terreno perché non buchi il letto disegnato a parte. */
  const sotto = (x: number, d: number): number => { if (!ripido(x) || d > 3.3) return 0; const l = lungo(Math.max(0, RUSCELLO.da - x, x - RUSCELLO.a), 0); return 1.1 * liscio(3.2, 2.2, d) * liscio(5, 1, l) * liscio(0.8, 3, Math.max(QUIETO.da - x, x - QUIETO.a)); };
  return { pelo, rotta, scavo, argine, sotto, ripido };
}
