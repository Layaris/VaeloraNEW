// Il giro intero nella Valle vera, dal primo Aureo alla vendita, solo con i comandi che manda il gioco: attrezzi, esche, pesca, vena, erba, raffinare, falò, tavolata, mercante, scambio.
import { expect, it } from 'vitest';
import { caricaMappa } from '@vaelora/mappe';
import type { StatoScambio } from '@vaelora/protocol';
import { dovePesce, prezzoVendita, MESTIERI } from '@vaelora/shared';
import proposti from '../../../../dati/proposte/luoghi-mestieri.json' with { type: 'json' };
import type { Comando, Entita, Evento } from '../nucleo.ts';
import { banco } from '../mondo/banco.ts';

type Ev = Extract<Evento, { t: 'mestiere' }>;
it('dalla prima canna alla vendita, in una partita vera', () => {
  const v = caricaMappa('valle_lumeria'), mappa = { ...v, branchi: [], pietre: [], png: [...v.png.filter((p) => !proposti.png.some((q) => q.id === p.id)), ...proposti.png], acque: proposti.acque, vene: proposti.vene, erbe: proposti.erbe, falo: proposti.falo };
  const b = banco(mappa, 5), e = b.giocatore(0, 6, 20, 'Aldric'), amico = b.giocatore(1, 6, 20, 'Mira'); let n = 0; const st = e.g!.stato; st.borsa.fill(null); st.aurei = 20000; amico.g!.stato.borsa.fill(null); amico.g!.stato.aurei = 5000;
  const manda = (c: Comando, chi = e) => { b.sim.comando(chi.id, c); return b.tipo('esito').at(-1) as Extract<Evento, { t: 'esito' }> & { dati?: any }; }, op = () => 'g' + ++n, ultimo = () => b.eventi.filter((k) => k.ev.t === 'mestiere' && (k.a as { solo?: number }).solo === e.id).at(-1)!.ev as Ev;
  const vicino = (modello: string) => [...b.m.entita.values()].find((x) => x.tipo === 'png' && x.modello === modello)!, da = (x: { x: number; z: number }, chi = e) => { chi.x = x.x + 1.5; chi.z = x.z; b.avanza(0.1); }, tocca = (x: Entita) => { da(x); b.sim.comando(e.id, { t: 'interagisci', id: x.id }); return ultimo(); };
  const ho = (id: string, chi = e) => chi.g!.stato.borsa.reduce((s, o) => s + (o?.id === id ? o.quanti : 0), 0), dove = (id: string) => st.borsa.findIndex((o) => o?.id === id);

  // il Pescatore: apre la sua finestra, vende canna ed esche
  expect(tocca(vicino('pescatore')).apri).toBe('pescatore'); expect(manda({ t: 'lavoro', op: op(), fai: 'attrezzo', cosa: 'canna' }).ok).toBe(true); expect(manda({ t: 'compra', op: op(), negozio: 'pescatore', voce: 'verme_di_terra', quanti: 20 }).ok).toBe(true); expect(ho('verme_di_terra')).toBe(20);
  // la riva: si pesca finché ci sono due pesci
  expect(tocca(vicino('acqua_lago')).apri).toBe('pesca'); let presi = 0;
  for (let k = 0; k < 20 && presi < 3; k++) { b.sim.comando(e.id, { t: 'mestiere', fai: 'lancia', ...(ho('verme_di_terra') && { cosa: 'verme_di_terra' }) }); while (ultimo().pesca?.fase === 'attesa') b.avanza(0.05); b.sim.comando(e.id, { t: 'mestiere', fai: 'tira', verso: 0 }); const p = ultimo().pesca!; b.avanza(p.a - p.da + 0.1, () => b.sim.comando(e.id, { t: 'mestiere', fai: 'tira', verso: dovePesce(p.guizzi!, b.m.ora - p.da) })); if (ultimo().fine?.preso) presi++; }
  expect(presi).toBe(3); expect(st.mestieri!.pescati).toBe(3);
  // il Minatore e una vena, poi il Gioielliere
  expect(tocca(vicino('minatore')).apri).toBe('minatore'); expect(manda({ t: 'lavoro', op: op(), fai: 'attrezzo', cosa: 'piccone' }).ok).toBe(true); tocca(vicino('vena_rame')); while (ultimo().scavo) { const s = ultimo().scavo!; b.avanza(0.4); b.sim.comando(e.id, { t: 'mestiere', fai: 'colpo', n: s.n, x: s.x, y: s.y }); }
  expect(ho('rame')).toBe(10); expect(tocca(vicino('gioielliere')).apri).toBe('gioielliere'); expect(manda({ t: 'lavoro', op: op(), fai: 'raffina', cosa: 'rame', n: 1 }).ok).toBe(true); expect([ho('rame'), ho('rame_lavorato')]).toEqual([5, 1]);
  // un'erba e il falò: si cucina quello che si è pescato, si mangia
  tocca(vicino('erba_salvia_del_borgo')); b.avanza(1.6); tocca(vicino('erba_menta_di_fiume')); b.avanza(1.6); expect([ho('salvia_del_borgo'), ho('menta_di_fiume')]).toEqual([2, 2]);
  expect(tocca(vicino('falo')).apri).toBe('cucina'); const ricetta = MESTIERI.cucina!.ricette.find((r) => r.ingredienti.every((i) => ho(i)))!; expect(manda({ t: 'lavoro', op: op(), fai: 'cucina', lista: ricetta.ingredienti }).ok).toBe(true); expect(st.mestieri!.ricette).toEqual([ricetta.id]);
  expect(manda({ t: 'usa', op: op(), casella: dove(ricetta.id) }).ok).toBe(true); expect(e.effetti.some((x) => x.id === 'piatto')).toBe(true);
  // la bottega compra il rame al prezzo scritto, l'amico riceve il lavorato con lo scambio
  da(v.png.find((p) => p.id === 'mercante_generale')!); const soldi = st.aurei, i = dove('rame'), paga = prezzoVendita(st.borsa[i]!, 5); expect(manda({ t: 'vendi', op: op(), casella: i, quanti: 5 }).ok).toBe(true); expect(st.aurei).toBe(soldi + paga); expect(paga).toBe(100);
  da(e, amico); const x = (chi: Entita, c: Omit<Extract<Comando, { t: 'scambio' }>, 't'>) => manda({ t: 'scambio', ...c }, chi), vede = (chi: Entita) => (b.eventi.filter((k) => k.ev.t === 'scambio' && (k.a as { solo?: number }).solo === chi.id).at(-1)!.ev as { scambio: StatoScambio }).scambio;
  x(e, { azione: 'chiedi', chi: amico.id }); x(amico, { azione: 'accetta', chi: e.id }); expect(x(e, { azione: 'metti', casella: dove('rame_lavorato') }).ok).toBe(true); x(amico, { azione: 'aurei', aurei: 700 }); b.avanza(3.1); for (const azione of ['pronto', 'conferma'] as const) for (const chi of [e, amico]) x(chi, { azione, versione: vede(chi).versione });
  expect([ho('rame_lavorato'), ho('rame_lavorato', amico), st.aurei]).toEqual([0, 1, soldi + paga + 700]);
  // con la pratica la canna sale di grado, e tutto resta nel salvataggio
  st.mestieri!.pescati = 50; da(vicino('pescatore')); expect(manda({ t: 'lavoro', op: op(), fai: 'attrezzo', cosa: 'canna' })).toMatchObject({ ok: true, dati: { grado: 2, costo: 2000 } }); expect(JSON.parse(JSON.stringify(b.sim.salva(e.id)!)).stato.mestieri).toMatchObject({ canna: 2, piccone: 1, ricette: [ricetta.id] });
});
