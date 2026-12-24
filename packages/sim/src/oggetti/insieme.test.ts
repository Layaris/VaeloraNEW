// Gli oggetti dentro il gioco vero: sistemi veri, mappa vera, salvataggio e rientro.
import { expect, it } from 'vitest';
import type { Comando, Evento } from '@vaelora/protocol';
import { caricaMappa } from '@vaelora/mappe';
import { creaSimulazione, type Simulazione } from '../simulazione.ts';

const entra = (nome: string) => ({ t: 'entra', nome, classe: 'guerriero', corpo: 'm', regno: 'solenne' }) as Extract<Comando, { t: 'entra' }>;
const nuova = (seme = 11) => creaSimulazione({ mappa: caricaMappa('valle_lumeria'), seme });
const avanza = (s: Simulazione, secondi: number) => { for (let i = 0; i < secondi * 20; i++) s.passo(); };
const esito = (ev: Evento[], op: string) => ev.filter((e) => e.t === 'esito').filter((e) => e.op === op).at(-1);
const vai = (s: Simulazione, id: number, png: string) => { const e = s.mondo.giocatori.get(id)!, p = s.mondo.mappa.png.find((x) => x.id === png)!; e.x = p.x + 1; e.z = p.z + 1; };

it('compra, indossa, potenzia, esce e rientra: niente si perde e la stessa op non si ripete', () => {
  const s = nuova(), id = s.entra(entra('Alba')), altro = s.entra(entra('Bruno')), e = s.mondo.giocatori.get(id)!, st = () => s.mondo.giocatori.get(id)!.g!.stato;
  expect(st().indossato.arma?.id).toBe('spada_1'); expect(e.attacco).toBeGreaterThan(0);
  s.mondo.s.giocatore.aurei(e, 50000); vai(s, id, 'maestro_armi'); avanza(s, 0.2); s.ritira(id); s.ritira(altro);
  s.comando(id, { t: 'compra', op: 'c1', negozio: 'maestro_armi', voce: 'spadone_1', quanti: 1 }); avanza(s, 0.1);
  expect(esito(s.ritira(id), 'c1')?.ok).toBe(true);
  const prima = e.attacco; s.comando(id, { t: 'indossa', casella: st().borsa.findIndex((o) => o?.id === 'spadone_1') });
  avanza(s, 0.5); expect(e.attacco).not.toBe(prima);
  expect(s.ritira(altro).some((x) => x.t === 'appare' && x.e.id === id && x.e.aspetto?.arma === 'spadone_1')).toBe(true);     // gli altri lo vedono in meno di mezzo secondo
  const i = st().borsa.findIndex((o) => o?.id === 'spada_1'); expect(i).toBeGreaterThanOrEqual(0);
  s.mondo.s.oggetti.dai(e, s.mondo.s.oggetti.crea('zanna_di_lupo', { quanti: 5 })); vai(s, id, 'fabbro');
  s.comando(id, { t: 'potenzia', op: 'p1', casella: i, aiuti: [] }); s.passo(); const r1 = esito(s.ritira(id), 'p1')!; expect(r1.ok).toBe(true);
  const salvato = JSON.parse(JSON.stringify(s.esci(id)!)), foto = JSON.stringify([salvato.stato.borsa, salvato.stato.indossato, salvato.stato.aurei, salvato.stato.pozioni]);

  const s2 = nuova(12), id2 = s2.entra(entra('Alba'), salvato), st2 = s2.mondo.giocatori.get(id2)!.g!.stato, ora = () => JSON.stringify([st2.borsa, st2.indossato, st2.aurei, st2.pozioni]);
  expect(ora()).toBe(foto); vai(s2, id2, 'fabbro'); s2.ritira(id2);
  s2.comando(id2, { t: 'potenzia', op: 'p1', casella: i, aiuti: [] }); s2.passo();                                            // la risposta si era persa: il client riprova
  expect(esito(s2.ritira(id2), 'p1')).toEqual(r1); expect(ora()).toBe(foto);
  expect(s2.mondo.giocatori.get(id2)!.aspetto?.arma).toBe('spadone_1');
});

it('caccia: dai mostri veri cade bottino, si raccoglie e arriva in borsa', () => {
  const s = nuova(5), id = s.entra(entra('Alba')), m = s.mondo, e = m.giocatori.get(id)!; let caduti = 0, presi = 0;
  for (let n = 0; n < 120; n++) {
    e.vita = e.vitaMax; e.x = 0; e.z = -120; const mostro = m.s.mostri.crea('lupo_grigio', 1, -119); m.s.combattimento.infliggi(e, mostro, { coeff: 1, tipo: 'normale', fisso: 1e9 });
    avanza(s, 0.1);
    for (const b of m.vicine(e.x, e.z, 8, 'bottino')) { caduti++; e.x = b.x; e.z = b.z; s.comando(id, { t: 'raccogli', id: b.id }); if (!m.entita.has(b.id)) presi++; }
  }
  expect(caduti).toBeGreaterThan(5); expect(presi).toBeGreaterThan(5);
  expect(e.g!.stato.borsa.some((o) => o?.id === 'zanna_di_lupo')).toBe(true); expect(e.g!.stato.aurei).toBeGreaterThan(0);
});
