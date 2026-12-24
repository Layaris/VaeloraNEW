import { describe, expect, it } from 'vitest';
import { creaFama } from '../../../../packages/sim/src/combattimento/fama.ts';
import type { Contesto } from './contesto.ts';

(globalThis as { ResizeObserver?: unknown }).ResizeObserver ??= class { observe() {} disconnect() {} };
const { siPuoColpire } = await import('./modo.ts');

// il colore del nome e della barra segue la modalità che vale davvero in quel punto, non quella scelta
const finto = (modo: string, sicuro = false, neutrale = false) => ({ sicuro: () => sicuro, neutrale: () => neutrale, mappa: undefined, arch: { io: 1, mappa: 'valle_di_lumeria', stato: { regno: 'solenne', livello: 32, modo }, enti: new Map([[1, { x: 0, z: 0, e: { id: 1 } }], [2, { x: 1, z: 0, e: { id: 2 } }]]) } }) as unknown as Contesto;
const chi = (regno: string, altro = {}) => ({ id: 2, tipo: 'giocatore', nome: 'Drusk', livello: 26, regno, fama: 0, ...altro }) as never;

describe('chi si può colpire', () => {
  it('con Libera scelta dove è chiusa, il nemico dell\'altro regno resta rosso', () => expect(siPuoColpire(finto('libera'), chi('umbrar'))).toBe(true));
  it('e chi è del mio regno no', () => expect(siPuoColpire(finto('libera'), chi('solenne'))).toBe(false));
  it('chi è in Pace vede rosso chi può colpirlo: l\'altro regno e chi ha un titolo cattivo, non i suoi', () => { expect(siPuoColpire(finto('pace'), chi('umbrar'))).toBe(true); expect(siPuoColpire(finto('pace'), chi('solenne', { fama: -1 }))).toBe(true); expect(siPuoColpire(finto('pace'), chi('solenne'))).toBe(false); });
  it('la Libera di un altro conta solo dove è aperta', () => { expect(siPuoColpire(finto('regno'), chi('solenne', { libera: true, livello: 40 }))).toBe(false); expect(siPuoColpire(finto('regno', false, true), chi('solenne', { libera: true, livello: 40 }))).toBe(true); });
  it('sotto il livello minimo nessuno è rosso', () => expect(siPuoColpire(finto('regno'), chi('umbrar', { livello: 5 }))).toBe(false));
  it('stessa risposta del server, in tutte le modalità e nei due versi', () => {
    for (const neutrale of [false, true]) for (const mia of ['pace', 'regno', 'libera']) for (const sua of ['pace', 'regno', 'libera']) for (const regno of ['solenne', 'umbrar']) for (const mioLv of [10, 20, 40]) for (const suoLv of [10, 20, 40]) {
      const m = { mappa: { neutrale }, s: {}, ora: 0, passo: 0, quando() {} } as never, f = creaFama(m), ente = (r: string, livello: number, modo: string) => ({ regno: r, livello, libera: modo === 'libera', g: { stato: { modo, fama: 0 }, combattimento: {} } }) as never;
      const io = ente('solenne', mioLv, mia), lui = ente(regno, suoLv, sua), cx = finto(mia, false, neutrale); (cx.arch.stato as { livello: number }).livello = mioLv;
      const rosso = siPuoColpire(cx, chi(regno, { livello: suoLv, libera: sua === 'libera' })), puo = f.possoColpire(io, lui) || f.possoColpire(lui, io);
      if (puo) expect(rosso, `${neutrale} ${mia} ${sua} ${regno} ${mioLv} ${suoLv}`).toBe(true); else if (rosso) expect(regno).toBe('umbrar'); // della sua modalità non sappiamo niente: meglio un rosso in più
    }
  });
  it('in zona sicura nessuno è rosso', () => expect(siPuoColpire(finto('regno', true), chi('umbrar'))).toBe(false));
});
