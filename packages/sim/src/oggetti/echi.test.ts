// I Frammenti d'Eco nelle caselle degli oggetti (docs/06.6): caselle, riuscita, casella incrinata, fusione, effetti in battaglia.
import type { Comando } from '@vaelora/protocol';
import { caselleEco, DATI, INCRINATA, prezzoRipara, voceCatalogo } from '@vaelora/shared';
import { expect, test } from 'vitest';
import { banco } from '../mondo/banco.ts';
import { lavoro } from '../combattimento/lavoro.ts';

const FURIA = 'frammento_eco_della_furia_', PUNTA = 'frammento_eco_della_punta_', MURO = 'frammento_eco_del_muro_';
function pronto(seme = 7) {
  const b = banco({ png: [{ id: 'fabbro', nome: 'Fabbro', x: 2, z: 0, dir: 0 }] as never }, seme), e = b.giocatore(0, 0, 60), st = e.g!.stato; let n = 0;
  const fai = (c: Record<string, unknown>) => { b.sim.comando(e.id, { t: 'frammento', op: 'e' + ++n, ...c } as Comando); b.avanza(0.05); return b.tipo('esito').at(-1)!; };
  const dai = (id: string, quanti = 1) => { expect(b.m.s.oggetti.dai(e, b.m.s.oggetti.crea(id, { quanti }))).toBe(true); return st.borsa.findIndex((o) => o?.id === id); };
  const quanti = (id: string) => st.borsa.reduce((s, o) => s + (o?.id === id ? o.quanti : 0), 0); return { b, e, st, fai, dai, quanti };
}
/** finché non riesce, riparando ogni volta */
function infila(p: ReturnType<typeof pronto>, casella: number, quale: number, frammento: string) {
  for (let k = 0; k < 40; k++) { p.dai(frammento); p.st.aurei = 1e9; const r = p.fai({ azione: 'metti', casella, quale, frammento }); expect(r.ok).toBe(true); if ((r.dati as { riuscito: boolean }).riuscito) return; expect(p.fai({ azione: 'ripara', casella, quale }).ok).toBe(true); }
  throw new Error('mai riuscito');
}
test('le caselle: 1 fino al 24, 2 dal 25, 3 dal 55; solo arma, mano secondaria e armatura', () => {
  const n = (id: string) => caselleEco({ id, livello: voceCatalogo(id).livello }).length;
  expect([1, 25, 55].map((l) => caselleEco({ id: 'spada_1', livello: l }).length)).toEqual([1, 2, 3]); expect(caselleEco({ id: 'spada_1', livello: 24 }).length).toBe(1); expect(caselleEco({ id: 'spada_1', livello: 54 }).length).toBe(2);
  expect(n('stivali_1')).toBe(0); expect(n('elmo_1')).toBe(0); expect(n('scudo_1')).toBe(1);
});
test('riesce tre volte su quattro; se fallisce il frammento si perde, la casella si incrina e il Fabbro la ripara in Aurei', () => {
  const p = pronto(), casella = p.dai('spada_1'), spada = p.st.borsa[casella]!; let si = 0; const N = 2000; p.st.aurei = 1e12; p.dai(FURIA + 1, 100);
  for (let k = 0; k < N; k++) {
    p.st.borsa.find((o) => o?.id === FURIA + 1)!.quanti = 100; const prima = p.quanti(FURIA + 1), r = p.fai({ azione: 'metti', casella, quale: 0, frammento: FURIA + 1 }), ok = (r.dati as { riuscito: boolean }).riuscito; if (ok) si++;
    if (p.quanti(FURIA + 1) !== prima - 1 || spada.echi![0] !== (ok ? FURIA + 1 : INCRINATA)) throw new Error('conti sbagliati');
    if (!ok && k < 50) { expect(p.fai({ azione: 'metti', casella, quale: 0, frammento: FURIA + 1 }).motivo).toBe('casella_incrinata'); const a = p.st.aurei; expect(p.fai({ azione: 'ripara', casella, quale: 0 }).ok).toBe(true); expect(a - p.st.aurei).toBe(5000); expect(spada.echi).toBeUndefined(); }
    delete spada.echi; p.b.eventi.length = 0;
  }
  expect(Math.abs(si / N - DATI.frammenti.riuscitaInserimento)).toBeLessThan(0.03); expect(prezzoRipara({ livello: 30 })).toBe(20000);
  spada.echi = [INCRINATA]; p.st.aurei = 10; expect(p.fai({ azione: 'ripara', casella, quale: 0 }).motivo).toBe('aurei'); expect(spada.echi).toEqual([INCRINATA]);
});
test('ognuno al suo posto, mai due dello stesso tipo, solo dal Fabbro', () => {
  const p = pronto(), spada = p.dai('spada_26'), corazza = p.dai('corazza_1'), stivali = p.dai('stivali_1'); expect(p.st.borsa[spada]!.livello).toBeGreaterThanOrEqual(25); infila(p, spada, 0, FURIA + 1); p.dai(FURIA + 2); p.dai(MURO + 1); const m = (casella: number, frammento: string, quale = 0) => p.fai({ azione: 'metti', casella, quale, frammento }).motivo;
  expect(m(spada, FURIA + 2, 1)).toBe('stesso_eco'); expect(m(spada, FURIA + 2, 0)).toBe('casella_piena'); expect(m(spada, MURO + 1, 1)).toBe('solo_armature'); expect(m(corazza, FURIA + 2)).toBe('solo_armi'); expect(m(stivali, MURO + 1)).toBe('senza_caselle');
  expect(m(spada, PUNTA + 1, 1)).toBe('pochi_frammenti'); expect(m(spada, PUNTA + 1, 7)).toBe('fuori'); expect(m(spada, 'spada_1', 1)).toBe('non_frammento'); expect(m(150, FURIA + 2)).toBe('vuota');
  expect(p.fai({ azione: 'ripara', casella: spada, quale: 1 }).motivo).toBe('non_incrinata'); p.e.x = 50; expect(m(corazza, MURO + 1)).toBe('lontano'); expect(p.quanti(MURO + 1)).toBe(1);
});
test('tre uguali fanno sempre quello del grado dopo, il quinto non sale', () => {
  const p = pronto(); p.dai(FURIA + 1, 7); expect(p.fai({ azione: 'fondi', frammento: FURIA + 1 }).ok).toBe(true); expect([p.quanti(FURIA + 1), p.quanti(FURIA + 2)]).toEqual([4, 1]);
  p.fai({ azione: 'fondi', frammento: FURIA + 1 }); expect(p.fai({ azione: 'fondi', frammento: FURIA + 1 }).motivo).toBe('pochi_frammenti'); expect([p.quanti(FURIA + 1), p.quanti(FURIA + 2)]).toEqual([1, 2]);
  p.dai(FURIA + 5, 3); expect(p.fai({ azione: 'fondi', frammento: FURIA + 5 }).motivo).toBe('grado_massimo'); expect(p.fai({ azione: 'fondi', frammento: 'spada_1' }).motivo).toBe('non_frammento');
  const prima = p.quanti(FURIA + 2); p.dai(FURIA + 2, 4); const op = { t: 'frammento', op: 'uguale', azione: 'fondi', frammento: FURIA + 2 } as Comando; p.b.sim.comando(p.e.id, op); p.b.sim.comando(p.e.id, op); p.b.avanza(0.1); expect(p.quanti(FURIA + 2)).toBe(prima + 4 - 3);   // ripetuta, non rifà
});
test('togliere: spento finché il prezzo non è scritto; con un prezzo il frammento torna intero', () => {
  const p = pronto(), casella = p.dai('spada_1'); infila(p, casella, 0, FURIA + 3); expect(p.fai({ azione: 'togli', casella, quale: 0 }).motivo).toBe('estrazione_spenta'); const D = DATI.frammenti as { estrazioneAurei: number | null };
  try { D.estrazioneAurei = 100; const a = p.st.aurei, q = p.quanti(FURIA + 3); expect(p.fai({ azione: 'togli', casella, quale: 0 }).ok).toBe(true); expect([p.quanti(FURIA + 3) - q, a - p.st.aurei, p.st.borsa[casella]!.echi]).toEqual([1, 100, undefined]); expect(p.fai({ azione: 'togli', casella, quale: 0 }).motivo).toBe('casella_vuota'); } finally { D.estrazioneAurei = null; }
});
test('indossati contano: critico, danno ai mostri, attesa delle abilità, difesa; restano nel salvataggio', () => {
  const p = pronto(), { e, st, b } = p, prima = { critico: e.critico }, spada = b.m.s.oggetti.crea('spada_1'); spada.uid = 'mia-1'; st.indossato.arma = spada; b.m.s.giocatore.ricalcola(e); prima.critico = e.critico; const att = e.attacco;
  spada.echi = [FURIA + 5]; b.m.s.giocatore.ricalcola(e); expect(e.critico - prima.critico).toBeCloseTo(0.06, 6); expect(e.attacco).toBe(att);
  const lupo = b.m.s.mostri.crea('lupo_grigio', 2, 2)!; lupo.vita = lupo.vitaMax = 1e9; e.critico = 0; const colpo = () => b.m.s.combattimento.infliggi(e, lupo, { coeff: 40, tipo: 'normale', senzaCritico: true });
  spada.echi = []; b.m.s.giocatore.ricalcola(e); const base = colpo(); spada.echi = ['frammento_eco_del_cacciatore_5']; b.m.s.giocatore.ricalcola(e); expect(colpo() / base).toBeCloseTo(1.09, 2);
  spada.echi = ['frammento_eco_del_rivale_5']; b.m.s.giocatore.ricalcola(e); expect(colpo()).toBe(base); expect(lavoro(e).b.controGiocatori).toBeCloseTo(0.05, 6);
  spada.echi = ['frammento_eco_del_lampo_5']; b.m.s.giocatore.ricalcola(e); expect(lavoro(e).b.menoRicarica).toBeCloseTo(0.08, 6);
  spada.echi = [INCRINATA]; b.m.s.giocatore.ricalcola(e); expect(e.critico).toBeCloseTo(prima.critico, 6); spada.echi = [FURIA + 5]; const s = JSON.parse(JSON.stringify(b.sim.esci(e.id))); expect(s.stato.indossato.arma.echi).toEqual([FURIA + 5]);
});
