import { describe, expect, it } from 'vitest';
import type { Evento, RigaFoto, SchedaEntita } from '@vaelora/protocol';
import { creaCaso } from '@vaelora/shared';
import { fantoccio } from '../combattimento/banco.ts';
import { banco } from '../mondo/banco.ts';
import { MASSIME_VISTE } from './index.ts';

/** Un client che crede solo a quello che riceve. */
function occhio() {
  const viste = new Map<number, SchedaEntita & Partial<RigaFoto>>(); let apparse = 0;
  return { viste, get apparse() { return apparse; }, leggi(l: Evento[]) { for (const e of l) if (e.t === 'appare') { apparse++; viste.set(e.e.id, { ...e.e, azione: 'fermo' }); } else if (e.t === 'sparisce') viste.delete(e.id); else if (e.t === 'foto') for (const r of e.righe) { const v = viste.get(r.id); expect(v, 'riga di chi non è mai apparso').toBeDefined(); Object.assign(v!, r, { vita: r.vita * v!.vitaMax }); } } };
}
describe('vista', () => {
  it('chi riceve solo differenze sa sempre dove sono tutti quelli entro 60 m, e nessuno oltre 68', () => {
    const b = banco(), c = creaCaso(4), g = Array.from({ length: 40 }, (_, i) => b.giocatore(c.tra(-90, 90), c.tra(-90, 90), 5, 'G' + i)), occhi = g.map(occhio);
    for (let k = 0; k < 200; k++) {
      for (const e of g) if ((k + e.id) % 9 === 0) { const a = c.tra(0, 6.28); b.sim.comando(e.id, { t: 'muovi', n: k, dx: Math.sin(a), dz: Math.cos(a), x: e.x, z: e.z }); }
      b.sim.passo();
      g.forEach((io, i) => {
        occhi[i].leggi(b.sim.ritira(io.id)); if ((b.m.passo + io.id) % 2) return;
        const sbagli: string[] = [];
        for (const e of b.m.entita.values()) { const d = Math.hypot(e.x - io.x, e.z - io.z), v = occhi[i].viste.get(e.id); if (d < 59.9 && !(v && Math.abs(v.x - e.x) + Math.abs(v.z - e.z) < 0.011 && v.azione === e.azione)) sbagli.push(`${e.id} a ${d}`); if (d > 68.1 && v) sbagli.push(`${e.id} oltre`); }
        expect(sbagli).toEqual([]);
      });
    }
  });
  it('in un assedio mostra le più vicine fino al tetto, sempre sé stessi e il bersaglio, senza lampeggiare', () => {
    const b = banco(), c = creaCaso(9), io = b.giocatore(0, 0), lontano = b.giocatore(45, 0, 5, 'Bersaglio');
    for (let i = 0; i < 220; i++) b.giocatore(c.tra(-25, 25), c.tra(-25, 25), 5, 'F' + i);
    io.g!.bersaglio = lontano.id; const o = occhio(); b.sim.ritira(io.id); b.sim.rientra(io.id); for (let k = 0; k < 4; k++) b.sim.passo(); o.leggi(b.sim.ritira(io.id));
    expect(o.viste.size).toBe(MASSIME_VISTE); expect(o.viste.has(io.id)).toBe(true); expect(o.viste.has(lontano.id)).toBe(true);
    const altri = [...b.m.giocatori.values()].filter((e) => e !== io && e !== lontano).map((e) => ({ id: e.id, d: Math.hypot(e.x, e.z) })).sort((p, q) => p.d - q.d);
    for (const e of altri.slice(0, MASSIME_VISTE - 20)) expect(o.viste.has(e.id)).toBe(true);
    const prima = o.apparse; for (let k = 0; k < 40; k++) { io.x = k % 2 ? 0.2 : -0.2; b.sim.passo(); o.leggi(b.sim.ritira(io.id)); } expect(o.apparse).toBe(prima); expect(o.viste.size).toBe(MASSIME_VISTE);
  });
  it('chi è vivo non arriva mai con la vita a zero, nemmeno un mostro enorme con un punto di vita', () => {
    const b = banco(), io = b.giocatore(0, 0), g = fantoccio(b as never, 6, 0, { vita: 90_000 }), vita = () => { g.azione = 'fermo'; for (let k = 0; k < 3; k++) b.sim.passo(); return b.sim.ritira(io.id).flatMap((e) => (e.t === 'foto' ? e.righe.filter((r) => r.id === g.id).map((r) => r.vita) : [])).at(-1); };
    vita(); g.vita = 45_000; expect(vita()).toBe(0.5); g.vita = 1; expect(vita()).toBe(0.001); g.vita = 0; g.morto = true; expect(vita()).toBe(0);
  });
  it('le persone del villaggio si vedono e nessuno può colpirle', () => {
    const b = banco({ png: [{ id: 'fabbro', x: 2, z: 0, dir: 1 }] }), io = b.giocatore(0, 0), o = occhio(); b.sim.passo(); b.sim.passo(); o.leggi(b.sim.ritira(io.id));
    const f = [...o.viste.values()].find((e) => e.tipo === 'png')!; expect(f).toMatchObject({ modello: 'fabbro', nome: 'png.fabbro', x: 2 }); expect(b.m.s.combattimento.nemici(io, b.m.entita.get(f.id)!)).toBe(false);
  });
  it('bottino riservato, arma nuova e morte arrivano a chi devono', () => {
    const b = banco(), a = b.giocatore(0, 0), z = b.giocatore(3, 0, 5, 'Altro'), oa = occhio(), oz = occhio(), gira = () => { b.sim.passo(); b.sim.passo(); oa.leggi(b.sim.ritira(a.id)); oz.leggi(b.sim.ritira(z.id)); };
    const cosa = b.m.aggiungi({ tipo: 'bottino', modello: 'aurei', nome: '', livello: 0, x: 1, z: 1, visibileA: [a.id], b: { aurei: 1, di: [a.id], riservatoFinoA: 1e9, sparisceA: 1e9, aMano: true } });
    gira(); expect(oa.viste.has(cosa.id)).toBe(true); expect(oz.viste.has(cosa.id)).toBe(false);
    cosa.visibileA = [z.id]; gira(); expect(oa.viste.has(cosa.id)).toBe(false); expect(oz.viste.has(cosa.id)).toBe(true);
    a.aspetto = { arma: 'spada_nuova', piuArma: 7, piuArmatura: 0 }; gira(); expect(oz.viste.get(a.id)!.aspetto!.piuArma).toBe(7);
    b.m.togli(cosa.id, 'raccolto'); gira(); expect(oz.viste.has(cosa.id)).toBe(false);
  });
  it('chi arriva dopo sa subito quali potenziamenti ha addosso un giocatore, con i secondi che restano; non i veleni, e una volta sola', () => {
    const b = banco(), a = b.giocatore(0, 0), z = b.giocatore(200, 0, 5, 'Lontano'), gira = () => { for (let k = 0; k < 6; k++) b.sim.passo(); return b.sim.ritira(z.id); };
    b.m.s.combattimento.effetto(a, { id: 'scudo_giada', durata: 120, dati: { grado: 3 } }); b.m.s.combattimento.effetto(a, { id: 'veleno', durata: 60, valore: 0 });
    expect(gira().some((e) => e.t === 'effetto')).toBe(false);
    z.x = 10; const ev = gira(), quando = ev.findIndex((e) => e.t === 'appare' && e.e.id === a.id), eff = ev.filter((e) => e.t === 'effetto');
    expect(quando).toBeGreaterThanOrEqual(0); expect(eff).toHaveLength(1); expect(eff[0]).toMatchObject({ su: a.id, id: 'scudo_giada', attivo: true, grado: 'A' }); expect(ev.indexOf(eff[0]!)).toBeGreaterThan(quando);
    const d = (eff[0] as { durata: number }).durata; expect(d).toBeGreaterThan(119); expect(d).toBeLessThan(120);
    expect(gira().some((e) => e.t === 'effetto')).toBe(false);
    z.x = 200; gira(); z.x = 10; expect(gira().filter((e) => e.t === 'effetto')).toHaveLength(1);
  });
});
