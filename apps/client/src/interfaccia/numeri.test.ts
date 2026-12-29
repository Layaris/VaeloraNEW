// I numeri del danno: i miei si leggono sempre, quelli fra altri non riempiono lo schermo (foto della guerra fra Compagnie, 28/12/2026).
import type { Evento } from '@vaelora/protocol';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { Contesto } from './contesto.ts';

let creaNumeri: typeof import('./numeri.ts').creaNumeri; beforeAll(async () => { vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} }); ({ creaNumeri } = await import('./numeri.ts')); });
const colpo = (da: number, a: number, tipo = 'normale') => ({ t: 'colpo', da, a, danno: 40, critico: false, tipo, vita: 100 }) as Evento;
const nuovi = () => creaNumeri({ arch: { io: 1 }, imp: { danni: true }, tocco: false } as unknown as Contesto);

describe('numeri del danno', () => {
  it('in una mischia fra altri ne restano al massimo quattro', () => {
    const n = nuovi(); for (let i = 0; i < 60; i++) n.evento(colpo(10 + (i % 8), 20 + (i % 8), i % 3 ? 'normale' : 'dot')); expect(n.quanti()).toEqual({ miei: 0, terzi: 4 });
  });
  it('i colpi dati e presi da me ci sono tutti, anche in mezzo alla mischia', () => {
    const n = nuovi(); for (let i = 0; i < 60; i++) n.evento(colpo(10, 20)); for (let i = 0; i < 15; i++) { n.evento(colpo(1, 30 + i)); n.evento(colpo(30 + i, 1)); } expect(n.quanti()).toEqual({ miei: 30, terzi: 4 });
  });
});
