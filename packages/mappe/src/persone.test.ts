// Le persone del Borgo hanno un corpo: qui si controlla che stiano al loro posto, che nessuna resti chiusa e che le strade restino libere.
import { describe, expect, it } from 'vitest';
import type { Ostacolo } from '@vaelora/protocol';
import { caricaMappa, CORPO_PERSONA, PERSONE_BORGO, PORTALE, postoFabbro } from './index.ts';

const mappa = caricaMappa('valle_lumeria'), EROE = 0.35, PASSO = 0.2;
const corpi = mappa.ostacoli.filter((o) => PERSONE_BORGO.some((p) => o.f === 'cerchio' && o.x === p.x && o.z === p.z && o.r === CORPO_PERSONA)), cose = mappa.ostacoli.filter((o) => !corpi.includes(o));
const dista = (o: Ostacolo, x: number, z: number) => { const dx = x - o.x, dz = z - o.z; if (o.f === 'cerchio') return Math.hypot(dx, dz) - o.r; const c = Math.cos(o.giro), s = Math.sin(o.giro); return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - o.mx), Math.max(0, Math.abs(dx * s + dz * c) - o.mz)); };
/** Dove l'eroe arriva a piedi dal punto di nascita, dentro il Borgo. */
const chiave = (i: number, j: number) => i * 1000 + j;
const raggiunti = (() => {
  const X0 = -24, X1 = 26, Z0 = -48, Z1 = 20, vicini = mappa.ostacoli.filter((o) => o.x > X0 - 9 && o.x < X1 + 9 && o.z > Z0 - 9 && o.z < Z1 + 9), n = mappa.nascita, visti = new Set<number>(), fila: [number, number][] = [[0, 0]]; visti.add(chiave(500, 500));
  while (fila.length) { const [i, j] = fila.pop()!; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b, x = n.x + u * PASSO, z = n.z + v * PASSO, k = chiave(u + 500, v + 500); if (visti.has(k) || x < X0 || x > X1 || z < Z0 || z > Z1 || vicini.some((o) => dista(o, x, z) < EROE)) continue; visti.add(k); fila.push([u, v]); } }
  return (x: number, z: number, r: number) => { for (let u = -Math.ceil(r / PASSO); u <= r / PASSO; u++) for (let v = -Math.ceil(r / PASSO); v <= r / PASSO; v++) if (Math.hypot(u, v) * PASSO <= r && visti.has(chiave(Math.round((x - n.x) / PASSO) + u + 500, Math.round((z - n.z) / PASSO) + v + 500))) return true; return false; };
})();

describe('Le persone del Borgo', () => {
  it('hanno tutte un corpo, il fabbro davanti alla sua incudine', () => {
    expect(corpi.length).toBe(PERSONE_BORGO.length); expect(new Set(PERSONE_BORGO.map((p) => p.id)).size).toBe(PERSONE_BORGO.length);
    const f = mappa.png.find((p) => p.id === 'fabbro')!, v = postoFabbro(); expect([f.x, f.z]).toEqual([v.x, v.z]); for (const p of mappa.png) expect(PERSONE_BORGO.find((q) => q.id === p.id)).toMatchObject({ x: p.x, z: p.z });
  });
  it('non stanno dentro a niente e lasciano spazio tra loro', () => {
    // il fabbro lavora a ridosso dell'incudine: per lui vale il posto calcolato
    const vicine = PERSONE_BORGO.filter((p) => p.id !== 'fabbro').map((p) => `${p.id} ${Math.min(...cose.map((o) => dista(o, p.x, p.z))).toFixed(2)}`).filter((t) => +t.split(' ')[1] < 0.65); expect(vicine).toEqual([]);
    for (const [i, a] of PERSONE_BORGO.entries()) for (const b of PERSONE_BORGO.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z), `${a.id} ${b.id}`).toBeGreaterThan(1.2);
  });
  it('si raggiungono tutte: l\'eroe arriva a meno di due metri da ognuna', () => { expect(PERSONE_BORGO.filter((p) => Math.hypot(p.x, p.z + 6) < 58 && !raggiunti(p.x, p.z, 1.6)).map((p) => p.id)).toEqual([]); });
  it('la nascita e la strada verso il portale sono libere', () => {
    const n = mappa.nascita; expect(Math.min(...mappa.ostacoli.map((o) => dista(o, n.x, n.z)))).toBeGreaterThan(2);
    expect(raggiunti(PORTALE.x, PORTALE.z - 6, 0.4)).toBe(true); for (const p of PERSONE_BORGO) expect(Math.hypot(p.x - PORTALE.x, p.z - PORTALE.z), p.id).toBeGreaterThan(3.5);
  });
});
