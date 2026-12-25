// Niente deve restare sospeso: per ogni albero, masso, cespuglio e oggetto la base sta entro 15 cm dal terreno, sia quello
// vero (su cui si cammina) sia quello disegnato (la griglia di triangoli del client).
import { describe, expect, it } from 'vitest';
import { altezzaFuori, altezzaMaglia, altezzaTerreno, appoggio, baseOggetto, BASI, centroRuscello, DATI_LUMERIA, dalRuscello, NATURA_LUMERIA as N, POSE, quotaRuscello, ruscelloRipido } from './index.ts';

/** Altezza del terreno come la disegna il client: pezzi di 64 m divisi in n parti (apps/client/src/mondo/terreno.ts). */
const nodi = new Map<number, number>(); // i vertici della griglia si ripetono: si calcolano una volta
const nodo = (i: number, j: number, p: number, L: number) => { const k = i * 100003 + j; let h = nodi.get(k); if (h === undefined) nodi.set(k, h = altezzaMaglia(i * p - L, j * p - L)); return h; };
function disegnato(x: number, z: number, n: number) {
  if (ruscelloRipido(x) && dalRuscello(x, z) < 4.8) return altezzaTerreno(x, z); // qui sopra la griglia larga c'è il letto del ruscello, disegnato fitto (mondo/letto.ts)
  const p = 64 / n, L = DATI_LUMERIA.lato / 2, i = Math.floor((x + L) / p), j = Math.floor((z + L) / p), u = (x + L) / p - i, v = (z + L) / p - j;
  const A = nodo(i, j, p, L), B = nodo(i + 1, j, p, L), C = nodo(i, j + 1, p, L), D = nodo(i + 1, j + 1, p, L); return u + v < 1 ? A + (B - A) * u + (C - A) * v : D + (C - D) * (1 - u) + (B - D) * (1 - v);
}
type Cosa = [string, number, number, readonly [number, number, number]];
const cose: Cosa[] = [
  ...[...N.alberi, ...N.fondo].map((o): Cosa => ['albero', o.x, o.z, BASI.albero(o.s)]), ...N.massi.filter((o) => o.y === undefined).map((o): Cosa => [o.m, o.x, o.z, BASI.masso(o.s)]), ...N.cespugli.map((o): Cosa => ['cespuglio', o.x, o.z, BASI.cespuglio(o.s)]), ...N.ciuffi.map((o): Cosa => ['ciuffo', o.x, o.z, BASI.ciuffo(o.s)]), ...N.canne.map((o): Cosa => ['canna', o.x, o.z, BASI.canna(o.s)]),
  ...POSE.flatMap((p): Cosa[] => { const b = baseOggetto(p); return b ? [[p.m, p.x, p.z, b]] : []; }),
];
/** Quanto il punto più alto della base sta sopra il terreno. */
function sospeso([, x, z, [r, segue, affonda]]: Cosa, terreno: (x: number, z: number) => number) {
  const a = appoggio(x, z, r, segue, affonda); let max = -9;
  for (const q of [0, 0.35, 0.7, 1]) for (let k = 0; k < 24; k++) { const c = Math.cos(k * 0.2618 + 0.1) * r * q, s = Math.sin(k * 0.2618 + 0.1) * r * q; max = Math.max(max, a.y - (a.nx * c + a.nz * s) / a.ny - terreno(x + c, z + s)); }
  return max;
}
const peggiori = (t: (x: number, z: number) => number, soglia: number) => cose.map((c) => ({ c: `${c[0]} ${c[1].toFixed(1)},${c[2].toFixed(1)} r ${c[3][0].toFixed(2)}`, v: sospeso(c, t) })).filter((e) => e.v > soglia).sort((a, b) => b.v - a.v);

describe('Valle di Lumeria: niente resta sospeso', () => {
  it('ogni oggetto tocca il terreno vero', () => { expect(cose.length).toBeGreaterThan(2000); expect(peggiori(altezzaTerreno, 0.15)).toEqual([]); }, 60000);
  it('ogni oggetto tocca il terreno disegnato da vicino', () => { expect(peggiori((x, z) => disegnato(x, z, 60), 0.15)).toEqual([]); }, 60000);
  it('i sassi dei salti del ruscello, posati a mano, entrano tutti nella roccia', () => { const l = N.massi.filter((o) => o.y !== undefined); expect(l.length).toBeGreaterThan(80); expect(l.filter((o) => o.y! - 0.7 * o.sy! > altezzaTerreno(o.x, o.z) + 0.02).map((o) => `${o.x.toFixed(1)},${o.z.toFixed(1)}`)).toEqual([]); });
  it('nei salti l\'acqua copre sempre il fondo e non sale mai sopra la sponda', () => { for (let x = -87; x < 91; x += 0.31) if (ruscelloRipido(x)) { const c = centroRuscello(x), p = quotaRuscello(x, 0) - 0.13; expect(p - altezzaTerreno(x, c), `secco in ${x}`).toBeGreaterThan(0.03); for (const a of [-3.2, 3.2]) expect(altezzaTerreno(x, c + a), `fuori in ${x}`).toBeGreaterThan(quotaRuscello(x, a) - 0.13); } });
  it('fuori dal confine il terreno continua senza salti', () => {
    const L = DATI_LUMERIA.lato / 2; for (let t = -L; t <= L; t += 4) for (const [x, z, dx, dz] of [[t, -L, 0, -1], [t, L, 0, 1], [-L, t, -1, 0], [L, t, 1, 0]]) { expect(Math.abs(altezzaFuori(x + dx * 0.01, z + dz * 0.01) - altezzaTerreno(x, z))).toBeLessThan(0.05); let prima = altezzaTerreno(x, z); for (let d = 1; d < 90; d++) { const h = altezzaFuori(x + dx * d, z + dz * d); expect(Math.abs(h - prima)).toBeLessThan(2.2); prima = h; } }
  });
  it('i branchi hanno radure quasi piane (massimo 8 gradi)', () => {
    for (const b of DATI_LUMERIA.branchi) for (let k = 0; k < 40; k++) { const a = k * 2.4, d = b.raggio * Math.sqrt(k / 40) * 0.95, x = b.x + Math.cos(a) * d, z = b.z + Math.sin(a) * d, e = 1.5; const g = Math.hypot(altezzaTerreno(x + e, z) - altezzaTerreno(x - e, z), altezzaTerreno(x, z + e) - altezzaTerreno(x, z - e)) / (2 * e); if (Math.hypot(x - 2, z + 172) > 7) expect(Math.atan(g) * 180 / Math.PI, `${b.mostro} ${x.toFixed(0)},${z.toFixed(0)}`).toBeLessThan(8); }
  });
});
