// Corno del Branco (docs/06.7): attira i mostri vicini che non stanno già combattendo. Spento finché raggio e attesa non sono decisi.
import { expect, it } from 'vitest';
import { DATI } from '@vaelora/shared';
import { banco } from '../mondo/banco.ts';

it('spento finché mancano i numeri; con i numeri chiama i vicini, non i lontani, e poi si aspetta', () => {
  const b = banco(), e = b.giocatore(0, 0, 20), K = DATI.regole.cornoDelBranco as { raggio: number | null; attesa: number | null }; e.g!.stato.borsa[0] = { uid: 'c', id: 'corno_del_branco', quanti: 1, piu: 0, rarita: 'comune' } as any;
  const mostri = [b.m.s.mostri.crea('orso_bruno', 10, 0), b.m.s.mostri.crea('orso_bruno', -11, 3), b.m.s.mostri.crea('orso_bruno', 40, 0)], usa = (op: string) => { b.eventi.length = 0; b.sim.comando(e.id, { t: 'usa', op, casella: 0 }); return b.tipo('esito').at(-1)!; };
  b.avanza(0.3); expect(usa('a').motivo).toBe('corno.spento'); expect([K.raggio, K.attesa]).toEqual([null, null]); const verso = () => mostri.map((x) => (x.m!.minaccia.get(e.id) ?? 0) > 0);
  try {
    K.raggio = 15; K.attesa = 60; expect(usa('b')).toMatchObject({ ok: true, dati: { quanti: 2 } }); expect(verso()).toEqual([true, true, false]); expect(e.g!.stato.borsa[0]!.quanti).toBe(1); b.avanza(3); expect(Math.hypot(mostri[0]!.x, mostri[0]!.z)).toBeLessThan(6);
    expect(usa('c').motivo).toBe('corno.presto'); e.x = 150; e.g!.oggetti.corno = 0; expect(usa('d').motivo).toBe('corno.nessuno');
  } finally { K.raggio = null; K.attesa = null; }
});
