import { describe, expect, it } from 'vitest';
import type { Ostacolo, Vec2 } from '@vaelora/protocol';
import { banco, mappaPiatta } from './banco.ts';
import { creaPercorsi, NODI } from './percorso.ts';
import { mente } from '../mostri/index.ts';
import { dist } from '../mostri/comune.ts';

const muro = (x: number, z: number, mx: number, mz: number, giro = 0): Ostacolo => ({ f: 'rett', x, z, mx, mz, giro });
/** una U aperta verso -Z: chi sta dentro deve uscire dal lato opposto alla preda */
const conca = [muro(0, 4, 5, 0.5), muro(-5, 0, 0.5, 4.5), muro(5, 0, 0.5, 4.5)];
const lunga = (da: Vec2, p: Vec2[]) => p.reduce((s, q, i) => s + dist(i ? p[i - 1]! : da, q), 0);
/** millisecondi di processore usati da questa prova: non conta l'attesa quando la macchina è occupata da altro */ const lavoro = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1000; };

describe('percorso', () => {
  it('linea libera: un punto solo, nessuna ricerca', () => {
    const p = creaPercorsi(mappaPiatta({ ostacoli: conca })); expect(p.percorso({ x: 20, z: 0 }, { x: 30, z: 5 })).toEqual({ punti: [{ x: 30, z: 5 }], completa: true, costo: 0 });
  });
  it('muro e conca: arriva, senza toccare niente, con poca strada in più e sempre uguale', () => {
    for (const [ostacoli, da, a, massimo] of [[[muro(0, 0, 8, 0.5)], { x: 0, z: -5 }, { x: 0, z: 5 }, 24], [conca, { x: 0, z: 1 }, { x: 0, z: 9 }, 32], [[muro(0, 0, 8, 0.5, 0.7)], { x: 0, z: -6 }, { x: 0, z: 6 }, 26]] as const) {
      const mappa = mappaPiatta({ ostacoli: [...ostacoli] }), p = creaPercorsi(mappa), r = p.percorso(da, a, { raggio: 0.5 });
      expect(r.completa).toBe(true); expect(r.punti.at(-1)).toEqual(a); expect(lunga(da, r.punti)).toBeLessThan(massimo); expect(r.costo).toBeLessThan(NODI);
      let qui: Vec2 = da; for (const q of r.punti) { expect(p.aperta(qui, q, 0.5)).toBe(true); qui = q; }
      expect(creaPercorsi(mappa).percorso(da, a, { raggio: 0.5 })).toEqual(r); expect(p.percorso(da, a, { raggio: 0.5 })).toEqual(r);
    }
  });
  it('recinto chiuso: si ferma al tetto o al punto più vicino e lo dice', () => {
    const p = creaPercorsi(mappaPiatta({ ostacoli: [...conca, muro(0, -4, 5, 0.5)] })), r = p.percorso({ x: 0, z: 15 }, { x: 0, z: 0 }); expect(r.completa).toBe(false); expect(r.costo).toBeLessThanOrEqual(NODI); expect(r.punti.at(-1)!.z).toBeGreaterThan(4);
  });
  it('il lupo gira attorno al muro ed esce dalla conca, non colpisce attraverso il muro, rinuncia a chi è chiuso', () => {
    for (const [ostacoli, z, quanto] of [[[muro(0, 0, 8, 0.5)], -5, 8], [conca, 1, 10]] as const) {
      const b = banco({ ostacoli: [...ostacoli] }), g = b.giocatore(0, 8.5, 5), e = b.m.s.mostri.crea('lupo_grigio', 0, z, { bersaglio: g.id });
      let colpiDa = Infinity; b.avanza(quanto, () => { if (colpiDa === Infinity && b.tipo('colpo').length) colpiDa = e.z; }); expect(dist(e, g)).toBeLessThan(6); expect(colpiDa).toBeGreaterThan(0.5); expect(colpiDa).toBeLessThan(99);
    }
    const b = banco({ ostacoli: [...conca, muro(0, -4, 5, 0.5)] }), g = b.giocatore(0, 0, 5), e = b.m.s.mostri.crea('lupo_grigio', 0, 6, { bersaglio: g.id });
    b.avanza(15); expect(b.tipo('colpo').length).toBe(0); expect(mente(e).stato).not.toBe('insegue');
  });
  it('costo: una ricerca sta sotto i 5 ms e 200 mostri tra 300 ostacoli restano leggeri', () => {
    const p = creaPercorsi(mappaPiatta({ ostacoli: conca })); p.percorso({ x: 0, z: 1 }, { x: 0, z: 9 });
    let t0 = lavoro(), costo = 0; for (let k = 0; k < 200; k++) costo = p.percorso({ x: 0, z: 1 }, { x: 0, z: 9 }).costo; const una = (lavoro() - t0) / 200;
    const ostacoli: Ostacolo[] = Array.from({ length: 300 }, (_, i) => (i % 3 ? { f: 'cerchio', x: ((i * 37) % 100) - 50, z: ((i * 61) % 97) - 48, r: 0.5 + (i % 4) * 0.3 } : muro(((i * 53) % 100) - 50, ((i * 29) % 97) - 48, 2.5, 0.4, i)));
    const b = banco({ ostacoli, branchi: Array.from({ length: 25 }, (_, i) => ({ mostro: ['lupo_grigio', 'volpe_famelica', 'cinghiale', 'orso_bruno', 'arciere_osso'][i % 5]!, x: (i % 5) * 14 - 28, z: Math.floor(i / 5) * 14 - 28, raggio: 6, quanti: 8 })) });
    const l = Array.from({ length: 8 }, (_, i) => b.giocatore((i % 4) * 16 - 24, Math.floor(i / 4) * 16 - 8, 10, 'P' + i)); b.avanza(1); for (const e of b.mostri()) b.m.s.combattimento.infliggi(l[e.id % 8]!, e, { coeff: 0, tipo: 'normale', fisso: 1 });
    let peggio = 0; t0 = lavoro(); for (let k = 0; k < 300; k++) { l.forEach((g, i) => { b.m.s.combattimento.sposta(g, Math.sin(b.m.ora + i) * 0.2, 0.05); }); const t = process.hrtime.bigint(); b.avanza(0.05); peggio = Math.max(peggio, Number(process.hrtime.bigint() - t) / 1e6); l.forEach((g) => b.sim.ritira(g.id)); }
    const ms = (lavoro() - t0) / 300; console.log(`una ricerca ${una.toFixed(2)} ms (${costo} celle); passo con 300 ostacoli e ${b.mostri().filter((e) => mente(e).stato === 'insegue').length} in lotta: medio ${ms.toFixed(2)} ms, peggiore ${peggio.toFixed(1)} ms`);
    expect(una).toBeLessThan(5); expect(ms).toBeLessThan(25);
  }, 30000);   // a macchina carica l'avvio da solo può passare i 5 s
  it('in coda: quaranta mostri dietro lo stesso muro trovano tutti la strada in meno di un secondo, e due partite uguali restano uguali', () => {
    const gioca = () => {
      const b = banco({ ostacoli: [muro(0, 0, 14, 0.5)] }), g = b.giocatore(0, 6, 10), l = Array.from({ length: 40 }, (_, i) => b.m.s.mostri.crea('lupo_grigio', (i % 10) * 1.6 - 7.2, -4 - Math.floor(i / 10) * 1.6)); b.avanza(0.6);
      for (const e of l) b.m.s.combattimento.infliggi(g, e, { coeff: 0, tipo: 'normale', fisso: 1 }); b.avanza(1);
      const senza = l.filter((e) => !e.morto && mente(e).stato === 'insegue' && !mente(e).vede && !mente(e).strada).length; b.avanza(6);
      return { senza, arrivati: l.filter((e) => e.z > 0).length, dove: l.map((e) => [e.x, e.z]) };
    };
    const a = gioca(); expect(a.senza).toBe(0); expect(a.arrivati).toBeGreaterThan(35); expect(gioca()).toEqual(a);
  }, 30000);
});
