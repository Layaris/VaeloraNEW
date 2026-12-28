// Fermi in mezzo a un branco non si colpisce l'aria: caduto chi stava davanti, ci si gira verso chi sta alle spalle. Se invece si corre via, chi insegue non ci fa voltare.
import { expect, it } from 'vitest';
import { Regista } from './regista.ts';
const attori = new Map([[1, { id: 1, x: -0.84, z: 1.48, azione: 'fermo' }], [2, { id: 2, x: 1.08, z: 1.65, azione: 'fermo' }]]);
const mira = (dir: number, accanto?: number) => (Regista.prototype.mira.call({ attori, nemico: () => true } as never, 0, 0, dir, 5, undefined, accanto) as { id: number } | null)?.id ?? null;
it('da fermi vale chi è addosso anche alle spalle', () => { expect(mira(-2.68, 3.2)).toBe(1); expect(mira(2.6, 3.2)).toBe(2); });
it('correndo via no', () => { expect(mira(-2.68)).toBe(null); });
