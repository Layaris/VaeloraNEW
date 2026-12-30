// LE FAMIGLIE DEI MOSTRI (docs/41.4), accese da Daniele il 30/12/2026: la tabella è intera, da spente non cambia niente, da accese l'Incisione vale solo contro la sua.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { accendiFamiglie, CATALOGO, CONTRO_FAMIGLIA, creaCaso, DATI, famigliaDi, famiglieAccese, incisioniDi, MOSTRI } from '@vaelora/shared';
import { banco, eroe } from '../combattimento/banco.ts';
import { tiraIncisioni } from './bottino.ts';

const NEL_GIOCO = famiglieAccese(); beforeEach(() => accendiFamiglie(false)); afterEach(() => accendiFamiglie(NEL_GIOCO));

it('sono accese nel gioco, e ogni mostro ha una famiglia fra quelle delle Incisioni', () => {
  expect(NEL_GIOCO).toBe(true);
  for (const id of MOSTRI.keys()) expect(DATI.incisioni.famiglie, id).toContain(famigliaDi(id));
  expect(new Set([...MOSTRI.keys()].map(famigliaDi)).size).toBe(DATI.incisioni.famiglie.length); expect(famigliaDi('colosso_imperiale')).toBe('macchine antiche'); expect(famigliaDi(undefined)).toBeUndefined();
});
it('l’Incisione esce solo quando sono accese, su arma, elmo, bracciali e orecchini', () => {
  const con = () => (['arma', 'elmo', 'bracciali', 'orecchini', 'armatura'] as const).filter((p) => CONTRO_FAMIGLIA in incisioniDi(p)); expect(con()).toEqual([]);
  accendiFamiglie(); expect(con()).toEqual(['arma', 'elmo', 'bracciali', 'orecchini']);
  const caso = creaCaso(4), uscite = new Set<string>(); for (const v of CATALOGO.values()) if (v.posto) for (let i = 0; i < 20; i++) for (const x of tiraIncisioni(v.id, 'leggendario', v.livello, caso, 5)) if (x.tipo.startsWith(CONTRO_FAMIGLIA)) uscite.add(x.tipo.split(':')[1]!);
  expect([...uscite].sort()).toEqual([...DATI.incisioni.famiglie].sort());
});
describe('il danno', () => {
  const colpisce = (incisione: boolean, mostro: string) => {
    const b = banco(), e = eroe(b, { livello: 30 }), O = b.sim.mondo.s.oggetti, st = e.g!.stato, arma = O.crea('spada_26', { rarita: 'leggendario', incisioni: incisione ? [{ tipo: `${CONTRO_FAMIGLIA}:bestie`, valore: 10 }] : [] });
    st.indossato.arma = arma; b.sim.mondo.s.giocatore.ricalcola(e); const m = b.sim.mondo.s.mostri.crea(mostro, 1, 0)!;
    return b.sim.mondo.s.combattimento.infliggi(e, m, { coeff: 1, tipo: 'fisico', senzaCritico: true } as never);
  };
  it('+10% contro le bestie, niente contro gli altri; da spente niente per nessuno', () => {
    expect(colpisce(true, 'lupo_nero')).toBe(colpisce(false, 'lupo_nero')); accendiFamiglie();
    const base = colpisce(false, 'lupo_nero'), forte = colpisce(true, 'lupo_nero'); expect(forte / base).toBeGreaterThan(1.08); expect(forte / base).toBeLessThan(1.12); expect(colpisce(true, 'predone_bosco')).toBe(colpisce(false, 'predone_bosco'));
  });
});
