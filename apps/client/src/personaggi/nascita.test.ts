// Chi entra con un'altra arma in mano comincia con quella: il ferro di nascita arriva dopo, e quando serve si aspetta (28/12/2026, peso dell'ingresso).
import { beforeAll, describe, expect, it } from 'vitest';
import { Personaggio, type ModelloPersonaggio } from './index.ts';
import { caricaProva, spadone } from './scena-prova.ts';

let intero: ModelloPersonaggio; beforeAll(async () => { intero = await caricaProva(); });
/** un corpo entrato con lo spadone: la sciabola si scarica solo quando la si chiede */
const entrato = () => { let volte = 0; const m: ModelloPersonaggio = { ...intero, base: spadone, nato: 'sciabola', nascita: async () => { volte++; return intero.base; } }; return { p: new Personaggio(m), volte: () => volte }; };
const quieto = () => new Promise((r) => setTimeout(r, 0));

describe('entrare con un’arma che non è quella di nascita', () => {
  it('ha subito lo spadone in mano, senza chiedere la sciabola', async () => { const { p, volte } = entrato(); expect(p['corredo']).toBe(spadone); p.impugna('spadone_38'); await quieto(); expect(p['corredo'].nome).toBe('spadone'); expect(volte()).toBe(0); });
  it('se poi impugna la spada la aspetta e la mette', async () => {
    const { p, volte } = entrato(); p.impugna('spadone_38'); await quieto(); p.impugna('spada_38'); await quieto(); expect(p['corredo'].nome).toBe('sciabola'); expect(volte()).toBe(1);
    p.cambia(spadone); expect(p['base0']).toBe(intero.base); p.impugna('mano'); p.impugna('spada_38'); await quieto(); expect(volte()).toBe(1);
  });
  it('la folla ha sempre le mosse della sciabola', async () => { const { p } = entrato(); expect((await p.manichino()).corredo.nome).toBe('sciabola'); expect((await new Personaggio(intero).manichino()).corredo).toBe(intero.base); });
});
