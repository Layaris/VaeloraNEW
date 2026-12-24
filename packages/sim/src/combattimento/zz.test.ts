import { test } from 'vitest';
import { banco, eroe, fantoccio, senzaCaso } from './banco.ts';
test('x', () => { const b = banco(), e = senzaCaso(eroe(b)), f = fantoccio(b, 0, 2, { vita: 1e6 });
  b.sim.comando(e.id, { t: 'attacca', n: 1, dir: 0 }); b.passi(0.6);
  console.log(JSON.stringify(b.eventi(e)).slice(0,3000), e.x, e.z, e.dir, f.vita, f.morto, e.attacco, b.sim.mondo.s.combattimento.nemici(e, f)); });
