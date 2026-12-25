import { expect, test } from 'vitest';
import { DATI } from '@vaelora/shared';
import { ABILITA, abilitaDi, leggiEffetto, leggiForma, valoreDi } from './interprete.ts';

const TUTTE = DATI.classi.classi.flatMap((c) => [c.arteBase as any, ...c.dottrine.flatMap((d) => d.abilita as any[])]);
test('ogni abilità di ogni classe si legge: 4 di base e 40 delle Vie', () => {
  expect(ABILITA.size).toBe(44); expect(TUTTE.length).toBe(44);
  for (const c of DATI.classi.classi) for (const d of c.dottrine) expect(abilitaDi(c.id as any, d.id).length).toBe(6);
  for (const a of TUTTE) {
    const l = ABILITA.get(a.id)!; expect(l, a.id).toBeTruthy();
    expect(l.ricarica).toBe(a.ricarica); expect(l.mana).toBeCloseTo(a.mana / 100); expect(l.effetti.length).toBe((a.effetti ?? []).length);
    if (l.tipo === 'attacco') { expect(l.forma, a.id).not.toBeNull(); expect(l.coefficiente).toBe(a.coefficiente); expect(l.colpi).toBe(a.colpi ?? 1); }
    else { expect(l.su, a.id).not.toBeNull(); expect(!!l.cura || l.bonus.length > 0).toBe(true); }
  }
});
test('le frasi strane non passano in silenzio', () => {
  expect(() => leggiForma('spirale di 3 m')).toThrow(); expect(() => leggiEffetto({ tipo: 'gelo' })).toThrow();
  expect(leggiForma('cono 90°, 4,5 m')).toEqual({ tipo: 'cono', angolo: Math.PI / 2, raggio: 4.5 });
});
test('le particolarità scritte nelle descrizioni diventano numeri', () => {
  const x = (id: string) => ABILITA.get(id)!.extra;
  expect(x('ruota_tempesta').attira).toBe(1); expect(x('fendente_sole').controFermi).toBe(0.2); expect(x('urlo_guerra').respinge).toBe(true); expect(x('pelle_bronzo').saldoDalGrado).toBe('A');
  expect(x('passo_ombra').critAlleSpalle).toBe(0.3); expect(x('freccia_perforante').ignoraDifesa).toBe(0.2); expect(x('occhio_falco').portata).toBe(2); expect(x('velo_notte').velo).toBe(3);
  expect(x('veleno_lunare').dotColpiBase).toEqual({ quota: 0.02, sec: 5 }); expect(x('artiglio_spettrale').bruciaMana).toBe(0.03); expect(x('patto_sangue').costoVita).toBe(0.05);
  expect(x('fuoco_vuoto').quotaBruciatura).toBe(0.5); expect(x('spiriti_vendicativi').caloSalto).toBe(0.15); expect(x('saetta_errante').caloSalto).toBe(0.1);
  expect(x('cielo_frecce').secondiArea).toBe(3); expect(x('tempesta').secondiArea).toBe(3); expect(x('fonte_vita')).toMatchObject({ menoCuraPvp: 0.4, pulisce: true });
});
test('i bonus crescono dal livello 1 verso il grado C e poi seguono i gradi', () => {
  const v = ABILITA.get('lama_ardente')!.bonus[0].valori;
  expect(valoreDi(v, 1, null)).toBe(0.08); expect(valoreDi(v, 10, null)).toBeGreaterThan(0.11); expect(valoreDi(v, 10, 'C')).toBe(0.12); expect(valoreDi(v, 10, 'S')).toBe(0.245);
});
