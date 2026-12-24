import { describe, expect, it } from 'vitest';
import type { Contesto } from './contesto.ts';

(globalThis as { ResizeObserver?: unknown }).ResizeObserver ??= class { observe() {} disconnect() {} };
const { siPuoColpire } = await import('./modo.ts');

// il colore del nome e della barra segue la modalità che vale davvero in quel punto, non quella scelta
const finto = (modo: string, sicuro = false) => ({ sicuro: () => sicuro, neutrale: () => false, mappa: undefined, arch: { io: 1, mappa: 'valle_di_lumeria', stato: { regno: 'solenne', livello: 32, modo }, enti: new Map([[1, { x: 0, z: 0, e: { id: 1 } }], [2, { x: 1, z: 0, e: { id: 2 } }]]) } }) as unknown as Contesto;
const chi = (regno: string, altro = {}) => ({ id: 2, tipo: 'giocatore', nome: 'Drusk', livello: 26, regno, fama: 0, ...altro }) as never;

describe('chi si può colpire', () => {
  it('con Libera scelta dove è chiusa, il nemico dell\'altro regno resta rosso', () => expect(siPuoColpire(finto('libera'), chi('umbrar'))).toBe(true));
  it('e chi è del mio regno no', () => expect(siPuoColpire(finto('libera'), chi('solenne'))).toBe(false));
  it('in pace si colpisce solo chi ha un titolo cattivo', () => { expect(siPuoColpire(finto('pace'), chi('umbrar'))).toBe(false); expect(siPuoColpire(finto('pace'), chi('solenne', { fama: -1 }))).toBe(true); });
  it('in zona sicura nessuno è rosso', () => expect(siPuoColpire(finto('regno', true), chi('umbrar'))).toBe(false));
});
