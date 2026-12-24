// Un client onesto con la rete lenta: si muove subito sul suo schermo, i comandi arrivano dopo e a tempi irregolari.
import { expect, test } from 'vitest';
import { PASSO } from '@vaelora/protocol';
import { creaCaso, DATI } from '@vaelora/shared';
import { banco, eroe } from './banco.ts';

function prova(ritardo: number, balla: number, seme: number) {
  const b = banco(), e = eroe(b), caso = creaCaso(seme), V = DATI.regole.combattimento.velocitaCorsa, coda: { quando: number; c: any }[] = [];
  let x = 0, z = 0, dx = 0, dz = 0, n = 0, correzioni = 0, peggio = 0, prossimo = 0, ultimoArrivo = 0; const SEC = 120;
  for (let p = 0; p < SEC / PASSO; p++) {
    const t = p * PASSO;
    if (t >= prossimo) {                                                 // cambia direzione ogni tanto, a volte si ferma; al massimo 10 comandi al secondo
      prossimo = t + caso.tra(0.1, 1.2); const a = caso.tra(-Math.PI, Math.PI), fermo = caso.prova(0.2); dx = fermo ? 0 : Math.sin(a); dz = fermo ? 0 : Math.cos(a);
      ultimoArrivo = Math.max(ultimoArrivo, t + ritardo + caso.tra(0, balla)); coda.push({ quando: ultimoArrivo, c: { t: 'muovi', n: ++n, dx, dz, x, z } });
    }
    while (coda.length && coda[0].quando <= t) b.sim.comando(e.id, coda.shift()!.c);
    x += dx * V * PASSO; z += dz * V * PASSO; b.sim.passo();
    for (const ev of b.sim.ritira(e.id)) if (ev.t === 'correggi') { correzioni++; x = ev.x; z = ev.z; }
    peggio = Math.max(peggio, Math.hypot(e.x - x, e.z - z));
  }
  return { alMinuto: correzioni / (SEC / 60), peggio };
}
test('client onesto: con 60-120 ms di ritardo irregolare quasi mai un richiamo', () => {
  for (const [r, j] of [[0.03, 0.02], [0.06, 0.04], [0.08, 0.06], [0.15, 0.1], [0.25, 0.15]]) {
    const m = [1, 2, 3, 4].map((s) => prova(r, j, s)), alMinuto = m.reduce((a, b) => a + b.alMinuto, 0) / m.length;
    if (process.env.MISURE) console.log(`ritardo ${r * 1000}+${j * 1000} ms: richiami al minuto ${alMinuto.toFixed(2)}, distacco massimo ${Math.max(...m.map((q) => q.peggio)).toFixed(2)} m`);
    if (r <= 0.08) expect(alMinuto).toBeLessThanOrEqual(1);
  }
});
