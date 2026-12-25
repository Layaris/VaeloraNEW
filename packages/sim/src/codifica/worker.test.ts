import { expect, it } from 'vitest';
import type { Evento } from '@vaelora/protocol';
import type { DalWorker, VersoWorker } from '../locale.ts';

it('worker: 20 passi al secondo, e dopo un minuto di scheda ferma recupera solo un quarto di secondo', async () => {
  let ora = 0, prossima: { a: number; f: () => void } | null = null; const usciti: Evento[] = [], errori: string[] = [];
  const g = globalThis as any, veri = { setTimeout: g.setTimeout, now: performance.now };
  g.self = { postMessage: (m: DalWorker) => { if (m.k === 'eventi') usciti.push(...m.e); if (m.k === 'errore') errori.push(m.m); }, close() {} };
  g.setTimeout = (f: () => void, ms: number) => { prossima = { a: ora + ms, f }; return 1; }; performance.now = () => ora;
  try {
    await import('../worker.ts'); const manda = (m: VersoWorker) => g.self.onmessage({ data: m });
    const respira = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };
    const passa = (ms: number) => { const fine = ora + ms; while (prossima && prossima.a <= fine) { const p = prossima; prossima = null; ora = Math.max(ora, p.a); p.f(); } ora = fine; };
    const oraSim = () => { usciti.length = 0; manda({ k: 'comando', c: { t: 'eco', ms: 1 } }); passa(50); return (usciti.find((e) => e.t === 'eco') as Extract<Evento, { t: 'eco' }>).ora; };
    manda({ k: 'avvio', idMappa: 'valle_lumeria', seme: 1, daZero: false, salva: false });
    manda({ k: 'comando', c: { t: 'entra', nome: 'Aria', classe: 'ninja', corpo: 'f', regno: 'umbrar' } }); await respira();
    expect(usciti[0].t).toBe('benvenuto');
    const a = oraSim(); passa(950); const b = oraSim(); expect(b - a).toBeGreaterThan(0.9); expect(b - a).toBeLessThan(1.1);
    ora += 60_000; const c = oraSim(); expect(c - b).toBeLessThan(0.35);          // un minuto fermo: si perde, non si rincorre
    passa(950); expect(oraSim() - c).toBeGreaterThan(0.9); expect(errori).toEqual([]);
  } finally { g.setTimeout = veri.setTimeout; performance.now = veri.now; delete g.self; }
});
