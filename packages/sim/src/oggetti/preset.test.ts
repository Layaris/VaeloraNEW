// I tre corredi pronti nel gioco vero: niente si perde, niente si duplica, e restano dopo il salvataggio.
import { expect, it } from 'vitest';
import type { Comando, Evento } from '@vaelora/protocol';
import { caricaMappa } from '@vaelora/mappe';
import { creaSimulazione } from '../simulazione.ts';

const entra = { t: 'entra', nome: 'Alba', classe: 'guerriero', corpo: 'm', regno: 'solenne' } as Extract<Comando, { t: 'entra' }>;
function gioco() {
  const s = creaSimulazione({ mappa: caricaMappa('valle_lumeria'), seme: 4 }), id = s.entra(entra), e = s.mondo.giocatori.get(id)!, st = e.g!.stato; let n = 0;
  const cmd = (c: Comando) => { s.ritira(id); s.comando(id, c); s.passo(); return s.ritira(id).filter((x: Evento) => x.t === 'esito').at(-1) as Extract<Evento, { t: 'esito' }>; };
  const preset = (azione: 'salva' | 'indossa', quale: 0 | 1 | 2) => cmd({ t: 'preset', op: `p${n++}`, azione, quale }), dai = (voce: string) => { s.mondo.s.oggetti.dai(e, s.mondo.s.oggetti.crea(voce)); return st.borsa.findIndex((o) => o?.id === voce); };
  const tutti = () => [...st.borsa.filter((o) => !!o), ...Object.values(st.indossato)].map((o) => o!.uid).sort();
  return { s, id, e, st, cmd, preset, dai, tutti };
}
it('salva due corredi e passa da uno all’altro senza perdere né duplicare pezzi', () => {
  const { st, cmd, preset, dai, tutti, e } = gioco(); st.livello = 10; expect(preset('salva', 0).ok).toBe(true);
  cmd({ t: 'indossa', casella: dai('spadone_1') }); expect(st.indossato.arma?.id).toBe('spadone_1'); expect(preset('salva', 1).ok).toBe(true); const prima = tutti(), forza = e.attacco;
  expect(preset('indossa', 0)).toMatchObject({ ok: true, dati: { mancano: 0 } }); expect(st.indossato.arma?.id).toBe('spada_1'); expect(e.attacco).not.toBe(forza); expect(tutti()).toEqual(prima);
  expect(preset('indossa', 1).ok).toBe(true); expect(st.indossato.arma?.id).toBe('spadone_1'); expect(e.attacco).toBe(forza); expect(tutti()).toEqual(prima); expect(new Set(prima).size).toBe(prima.length);
});
it('un pezzo che non c’è più si salta e lo dice; a borsa piena non cambia niente; in combattimento no; vuoto no', () => {
  const { s, st, cmd, preset, dai, tutti, e } = gioco(); expect(preset('indossa', 2)).toMatchObject({ ok: false, motivo: 'vuota' }); expect(preset('indossa', 7 as 0)).toMatchObject({ ok: false, motivo: 'fuori' });
  preset('salva', 0); cmd({ t: 'togli', posto: 'stivali' }); st.borsa[st.borsa.findIndex((o) => o?.id === 'stivali_1')] = null; expect(preset('indossa', 0)).toMatchObject({ ok: true, dati: { mancano: 1 } }); expect(st.indossato.stivali).toBeUndefined();
  delete st.preset![0]!.pezzi.arma; while (dai('zanna_di_lupo') >= 0 && s.mondo.s.oggetti.dai(e, s.mondo.s.oggetti.crea('stivali_1')));
  const prima = JSON.stringify([st.borsa, st.indossato]), quanti = tutti(); expect(preset('indossa', 0)).toMatchObject({ ok: false, motivo: 'borsa_piena' }); expect(JSON.stringify([st.borsa, st.indossato])).toBe(prima); expect(tutti()).toEqual(quanti);
  st.borsa.fill(null); e.ultimoScontro = s.mondo.ora; expect(preset('indossa', 0)).toMatchObject({ ok: false, motivo: 'in_combattimento' });
});
it('il corredo rimette anche la barra e resta nel salvataggio; una arma a due mani non lascia lo scudo in mano', () => {
  const { s, id, st, cmd, preset, dai } = gioco(); st.livello = 10; st.abilita.push({ ...st.abilita[0], id: 'ruota_tempesta', livello: 1 } as never); st.barra = ['ruota_tempesta', null, null, null, null, null]; preset('salva', 0);
  cmd({ t: 'indossa', casella: dai('spadone_1') }); st.barra = [null, null, null, null, null, 'ruota_tempesta']; preset('salva', 1); preset('indossa', 0); expect(st.barra[0]).toBe('ruota_tempesta');
  const salvato = JSON.parse(JSON.stringify(s.esci(id)!)), s2 = creaSimulazione({ mappa: caricaMappa('valle_lumeria'), seme: 5 }), id2 = s2.entra(entra, salvato), st2 = s2.mondo.giocatori.get(id2)!.g!.stato; expect(st2.preset).toHaveLength(3);
  const scudo = s2.mondo.s.oggetti.crea('scudo_1'); s2.mondo.s.oggetti.dai(s2.mondo.giocatori.get(id2)!, scudo); s2.comando(id2, { t: 'indossa', casella: st2.borsa.findIndex((o) => o?.id === 'scudo_1') }); expect(st2.indossato.mano2?.id).toBe('scudo_1');
  st2.preset![1]!.pezzi.mano2 = st2.indossato.mano2!.uid; s2.comando(id2, { t: 'preset', op: 'x', azione: 'indossa', quale: 1 }); expect(st2.indossato.arma?.id).toBe('spadone_1'); expect(st2.indossato.mano2).toBeUndefined(); expect(st2.borsa.some((o) => o?.id === 'scudo_1')).toBe(true);
});
