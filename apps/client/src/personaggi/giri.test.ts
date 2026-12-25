import { describe, expect, it } from 'vitest';
import { caricaMappa, PERSONE_BORGO } from '@vaelora/mappe';
import { Cammino } from './giri.ts';
import { GIRI_PAESANI } from './giri-paesani.ts';
import { MOSSE_PAESANI } from './mosse-paesani.ts';

const ost = caricaMappa('valle_lumeria').ostacoli.filter((o) => Math.abs(o.x) < 45 && o.z > -65 && o.z < 40);
const largo = (x: number, z: number) => Math.min(...ost.map((o) => { if (o.f === 'cerchio') return Math.hypot(x - o.x, z - o.z) - o.r; const c = Math.cos(o.giro), s = Math.sin(o.giro), dx = x - o.x, dz = z - o.z; return Math.hypot(Math.max(0, Math.abs(c * dx - s * dz) - o.mx), Math.max(0, Math.abs(s * dx + c * dz) - o.mz)); }));
const nuovi = () => GIRI_PAESANI.map((g, i) => new Cammino(g, MOSSE_PAESANI[g.modello].vive!.cammina.passo!, (0.17 + 0.29 * i) % 1));

describe('chi gira per il Borgo', () => {
  it('ha modello, mosse e gesti che esistono, e non prende il nome di chi dà missioni', () => {
    for (const g of GIRI_PAESANI) { const m = MOSSE_PAESANI[g.modello]; expect(m.vive?.cammina.passo).toBeGreaterThan(0.6); expect(PERSONE_BORGO.some((p) => p.id === g.id)).toBe(false); for (const t of g.tappe) if (t.fa) expect(t.fa in m.mosse || t.fa in m.vive!).toBe(true); }
  });
  it('in dieci minuti non entra in un muro, un banco o una persona, non salta, si ferma, si saluta', () => {
    const l = nuovi(), dt = 1 / 30, via = { x: 500, z: 500 }; let stretto = 9, salto = 0, saluti = 0, scivola = 0; const gesti = l.map(() => new Set<string>()), ferme = l.map(() => 0), strada = l.map(() => 0);
    for (let k = 0; k < 600 / dt; k++) {
      const cammina = l.map((c) => c.cammina), prima = l.map((c) => ({ x: c.x, z: c.z, d: c.dir, n: c.numero })); Cammino.incontri(l); for (const [i, c] of l.entries()) { c.aggiorna(dt, via, l); const p = prima[i], m = Math.hypot(c.x - p.x, c.z - p.z), v = MOSSE_PAESANI[GIRI_PAESANI[i].modello].vive!.cammina.passo!; strada[i] += m; salto = Math.max(salto, m); scivola = Math.max(scivola, Math.abs(m / dt - c.passo * v) * (c.cammina && cammina[i] ? 1 : 0)); if (c.numero !== p.n && c.gesto) gesti[i].add(c.gesto); if (c.numero !== p.n && c.gesto === 'saluto' && c.guarda) saluti++; if (c.passo < 0.02) ferme[i] += dt; if (k % 6 === 0) stretto = Math.min(stretto, largo(c.x, c.z)); }
    }
    expect(stretto).toBeGreaterThan(0.45); expect(salto).toBeLessThan(0.07); expect(scivola).toBeLessThan(0.01); expect(saluti).toBeGreaterThan(5); for (const [i, g] of gesti.entries()) { expect(g.size).toBeGreaterThan(0); expect(ferme[i]).toBeGreaterThan(60); expect(strada[i]).toBeGreaterThan(200); }
  });
  it('gira attorno al giocatore fermo sulla sua strada; se gli spunta davanti si ferma e saluta', () => {
    const prova = (davanti: number) => { const [c] = nuovi(), dt = 1 / 30; for (let k = 0; k < 60; k++) c.aggiorna(dt, { x: 500, z: 500 }, []); const io = { x: c.x + Math.sin(c.dir) * davanti, z: c.z + Math.cos(c.dir) * davanti }, da = { x: c.x, z: c.z }; let vicino = 9, saluta = false; for (let k = 0; k < 9 / dt; k++) { c.aggiorna(dt, io, []); if (c.gesto === 'saluto') saluta = true; vicino = Math.min(vicino, Math.hypot(c.x - io.x, c.z - io.z)); } return { saluta, vicino, strada: Math.hypot(c.x - da.x, c.z - da.z) }; };
    const largo_ = prova(3.4), addosso = prova(0.9); expect(largo_.vicino).toBeGreaterThan(0.5); expect(largo_.strada).toBeGreaterThan(3); expect(addosso.saluta).toBe(true); expect(addosso.vicino).toBeGreaterThan(0.3); expect(addosso.strada).toBeGreaterThan(1.5);
  });
});
