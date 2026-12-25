import { describe, expect, it } from 'vitest';
import { corpoDi, Corpi } from './corpi.ts';

describe('il corpo di ogni giocatore', () => {
  it('sceglie quello della classe e del sesso, e il Guerriero quando manca', () => {
    const p = ['guerriero', 'ninja', 'guerriera']; expect(corpoDi('ninja', 'm', p)).toBe('ninja'); expect(corpoDi('guerriero', 'f', p)).toBe('guerriera'); expect(corpoDi('ninja', 'f', p)).toBe('ninja'); expect(corpoDi('eclissario', 'f', p)).toBe('guerriera'); expect(corpoDi('sciamana', 'm', p)).toBe('guerriero'); expect(corpoDi(undefined, undefined, [])).toBe('guerriero');
  });
  it('scarica una volta sola e se un corpo non arriva usa quello del Guerriero', async () => {
    const chiesti: string[] = []; class P { constructor(readonly m: string) {} }
    const c = new Corpi({ CORPI: ['guerriero', 'ninja'], caricaPersonaggio: async (id: string) => { chiesti.push(id); if (id === 'ninja') throw new Error('manca'); return id; }, Personaggio: P as never }, true);
    const zitto = console.error; console.error = () => {}; await c.carica('ninja', 'm'); console.error = zitto; await c.carica('guerriero', 'm'); expect(chiesti).toEqual(['ninja', 'guerriero']); expect((c.pronto('ninja', 'm') as P).m).toBe('guerriero');
  });
  it('senza modelli non inventa niente', () => { expect(new Corpi(null, true).pronto('ninja')).toBeNull(); });
});
