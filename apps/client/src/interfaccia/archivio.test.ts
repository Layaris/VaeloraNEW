import { expect, it } from 'vitest';
import type { Evento } from '@vaelora/protocol';

(globalThis as { ResizeObserver?: unknown }).ResizeObserver ??= class { observe() {} disconnect() {} };
const { Archivio } = await import('./archivio.ts');

it('rientrando dopo che il server è caduto non restano sullo schermo i compagni di prima: se il gruppo c\'è ancora, il server lo rimanda', () => {
  const a = new Archivio(), benvenuto = { t: 'benvenuto', io: 1, ora: 0, mappa: 'valle_lumeria', stato: { nome: 'Aria', borsa: [], indossato: {} } } as unknown as Evento, gruppo = { t: 'gruppo', gruppo: { capo: 1, modo: 'equa', membri: [] } } as unknown as Evento;
  a.evento(benvenuto); a.evento(gruppo); expect(a.gruppo).toBeTruthy(); a.sporco.clear(); a.evento(benvenuto); expect(a.gruppo).toBeNull(); expect(a.sporco.has('gruppo')).toBe(true); a.evento(gruppo); expect(a.gruppo).toBeTruthy();
});
