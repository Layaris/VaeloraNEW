import { expect, it, vi } from 'vitest';
import { apriFila, dopo } from '../grafica/dopo.ts';
import { Corpi } from './corpi.ts';

it('la forma fine di chi si è visto solo al fuoco non parte entrando in gioco, ma la prima volta che lo si incontra', async () => {
  const fine: Record<string, ReturnType<typeof vi.fn>> = {}, armatura = vi.fn(async () => {});
  const corpi = new Corpi({ CORPI: ['guerriero', 'ninja'], Personaggio: class {} as never, caricaPersonaggio: async (id) => { const subito = (fine[id] = vi.fn(async () => {})) as never as () => Promise<void>; dopo(subito); return { subito }; } }, true);
  await corpi.carica('ninja', 'm'); await corpi.carica('guerriero', 'm'); corpi.pronto('guerriero', 'm'); corpi.rimanda('guerriero', 'm', armatura);
  await apriFila(); expect(fine.ninja).toHaveBeenCalledTimes(1); expect(fine.guerriero).not.toHaveBeenCalled(); expect(armatura).not.toHaveBeenCalled();
  await corpi.carica('guerriero', 'm'); await apriFila(); expect(fine.guerriero).toHaveBeenCalledTimes(1); expect(armatura).toHaveBeenCalledTimes(1);
  await corpi.carica('guerriero', 'm'); await apriFila(); expect(fine.guerriero).toHaveBeenCalledTimes(1);
});
