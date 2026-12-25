import { expect, it } from 'vitest';
import { creaCaso } from '@vaelora/shared';
import { caricaMappa } from '@vaelora/mappe';
import { vicini } from './vicini.ts';

it('cercare tra i vicini dà la stessa risposta che cercare tra tutti gli ostacoli della Valle', () => {
  const { ostacoli, lato } = caricaMappa('valle_lumeria'), c = creaCaso(5); let presi = 0;
  for (let i = 0; i < 1500; i++) {
    const o = ostacoli[Math.floor(c.numero() * ostacoli.length)]!, lontano = i % 5 === 0, x = lontano ? c.tra(-lato / 2, lato / 2) : o.x + c.tra(-6, 6), z = lontano ? c.tra(-lato / 2, lato / 2) : o.z + c.tra(-6, 6);
    const tocca = (q: typeof o) => Math.hypot(x - q.x, z - q.z) < (q.f === 'cerchio' ? q.r : Math.hypot(q.mx, q.mz)) + 1, tutti = ostacoli.some(tocca);
    if (vicini(ostacoli, x, z).some(tocca) !== tutti) expect.fail(`${x}, ${z}`); if (tutti) presi++;
  }
  expect(presi).toBeGreaterThan(300);
});
it('se la mappa riceve un ostacolo nuovo la griglia si rifà', () => {
  const o = [{ f: 'cerchio' as const, x: 0, z: 0, r: 1 }]; expect(vicini(o, 50, 50)).toEqual([]);
  o.push({ f: 'cerchio', x: 50, z: 50, r: 1 }); expect(vicini(o, 50, 50)).toEqual([o[1]]);
});
