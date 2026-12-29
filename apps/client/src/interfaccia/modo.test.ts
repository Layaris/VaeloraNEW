import { describe, expect, it } from 'vitest';
import { gradoFama } from '@vaelora/shared';
import { banco, eroe } from '../../../../packages/sim/src/combattimento/banco.ts';
import type { Entita } from '../../../../packages/sim/src/nucleo.ts';
import type { Contesto } from './contesto.ts';

(globalThis as { ResizeObserver?: unknown }).ResizeObserver ??= class { observe() {} disconnect() {} };
const { siPuoColpire } = await import('./modo.ts');

// il colore del nome e della barra segue la modalità che vale davvero in quel punto, non quella scelta
type Posto = 'fuori' | 'sicura' | 'prato';
const finto = (modo: string, posto: Posto = 'fuori', io: { livello?: number; fama?: number } = {}) => ({ sicuro: () => posto === 'sicura', prato: () => posto === 'prato', neutrale: () => false, mappa: undefined, arch: { io: 1, mappa: 'valle_lumeria', stato: { regno: 'solenne', livello: 32, fama: 0, ...io, modo }, enti: new Map([[1, { x: 0, z: 0, e: { id: 1 } }], [2, { x: 1, z: 0, e: { id: 2 } }]]) } }) as unknown as Contesto;
const chi = (regno: string, altro = {}) => ({ id: 2, tipo: 'giocatore', nome: 'Drusk', livello: 26, regno, fama: 0, ...altro }) as never;

describe('chi si può colpire', () => {
  it('in Libera sono rossi tutti, tranne i miei che hanno 15 livelli meno di me', () => { expect(siPuoColpire(finto('libera'), chi('umbrar'))).toBe(true); expect(siPuoColpire(finto('libera'), chi('solenne', { livello: 18 }))).toBe(true); expect(siPuoColpire(finto('libera'), chi('solenne', { livello: 17 }))).toBe(false); expect(siPuoColpire(finto('libera'), chi('umbrar', { livello: 17 }))).toBe(true); });
  it('Libera scelta e poi sotto il suo livello: nessuno è rosso', () => expect(siPuoColpire(finto('libera', 'fuori', { livello: 14 }), chi('solenne'))).toBe(false));
  it('chi è in Pace vede rosso chi può colpirlo: l\'altro regno e chi ha un titolo cattivo, non i suoi', () => { expect(siPuoColpire(finto('pace'), chi('umbrar'))).toBe(true); expect(siPuoColpire(finto('pace'), chi('solenne', { fama: -1 }))).toBe(true); expect(siPuoColpire(finto('pace'), chi('solenne'))).toBe(false); });
  it('se il titolo cattivo è il mio, sono rossi tutti: mi possono colpire', () => expect(siPuoColpire(finto('pace', 'fuori', { fama: -1000 }), chi('solenne'))).toBe(true));
  it('la Libera di un altro conta, ma non se ha 15 livelli più di me', () => { expect(siPuoColpire(finto('regno'), chi('solenne', { libera: true, livello: 46 }))).toBe(true); expect(siPuoColpire(finto('regno'), chi('solenne', { libera: true, livello: 47 }))).toBe(false); });
  it('sotto il livello minimo nessuno è rosso', () => expect(siPuoColpire(finto('regno'), chi('umbrar', { livello: 5 }))).toBe(false));
  it('stessa risposta del server: tutte le modalità, i livelli attorno alle soglie, i titoli, i prati, nei due versi', () => {
    const b = banco({ principianti: [{ x: 0, z: 0, raggio: 5 }], sicure: [{ x: 100, z: 0, raggio: 5 }] }), nemici = b.sim.mondo.s.combattimento.nemici, io = eroe(b, { nome: 'Io', livello: 1 }), lui = { solenne: eroe(b, { nome: 'Suo', livello: 1 }), umbrar: eroe(b, { nome: 'Altro', livello: 1, regno: 'umbrar' }) }; let n = 0;
    const veste = (e: Entita, livello: number, modo: string, fama: number, x: number) => { e.livello = e.g!.stato.livello = livello; e.g!.stato.modo = modo as 'pace'; e.g!.stato.fama = fama; e.x = x; e.z = 0; };
    for (const posto of ['fuori', 'sicura', 'prato'] as const) for (const mia of ['pace', 'regno', 'libera']) for (const sua of ['pace', 'regno', 'libera']) for (const regno of ['solenne', 'umbrar'] as const) for (const [mioLv, suoLv] of [[14, 20], [20, 14], [15, 15], [30, 15], [29, 15], [15, 30], [15, 29], [60, 20]] as const) for (const [mf, sf] of [[0, 0], [-1000, 0], [0, -1000], [-999, -999]] as const) {
      const x = { fuori: 50, sicura: 100, prato: 0 }[posto], l = lui[regno]; veste(io, mioLv, mia, mf, x); veste(l, suoLv, sua, sf, x + 1); n++;
      const rosso = siPuoColpire(finto(mia, posto, { livello: mioLv, fama: mf }), chi(regno, { livello: suoLv, libera: sua === 'libera', fama: gradoFama(sf) })), puo = nemici(io, l) || nemici(l, io);
      if (puo) expect(rosso, `${posto} ${mia} ${sua} ${regno} ${mioLv} ${suoLv} ${mf} ${sf}`).toBe(true); else if (rosso) expect([regno, posto], `${posto} ${mia} ${sua} ${regno} ${mioLv} ${suoLv} ${mf} ${sf}`).toEqual(['umbrar', 'fuori']); // della sua modalità non sappiamo niente: meglio un rosso in più
    } expect(n).toBe(1728);
  });
  it('Vendetta: rosso chi mi ha attaccato e chi può vendicarsi di me, finché dura', () => { for (const lato of ['mie', 'sue'] as const) { const cx = finto('regno'); Object.assign(cx.arch, { ora: 100, vendette: { mie: new Map(), sue: new Map() } }); expect(siPuoColpire(cx, chi('solenne'))).toBe(false); cx.arch.vendette[lato].set('Drusk', 101); expect(siPuoColpire(cx, chi('solenne'))).toBe(true); expect(siPuoColpire(cx, chi('solenne', { nome: 'Altro' }))).toBe(false); cx.arch.ora = 102; expect(siPuoColpire(cx, chi('solenne'))).toBe(false); } });
  it('la mia Compagnia non è mai rossa, nemmeno in Libera; quella di un altro sì', () => { const cx = finto('libera'), segno = (id: number) => ({ compagnia: { id, sigla: 'BRMA', stendardo: [0, 0, 0, 0, 0, 1] } }); (cx.arch as { compagnia: unknown }).compagnia = { mia: { id: 7 } }; expect(siPuoColpire(cx, chi('solenne', { fama: -3, libera: true, ...segno(7) }))).toBe(false); expect(siPuoColpire(cx, chi('solenne', segno(8)))).toBe(true); expect(siPuoColpire(finto('libera'), chi('solenne', segno(7)))).toBe(true); });
  it('in zona sicura e nei prati nessuno è rosso', () => { for (const p of ['sicura', 'prato'] as const) expect(siPuoColpire(finto('libera', p), chi('umbrar', { fama: -4 }))).toBe(false); });
});
