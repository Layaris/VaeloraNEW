// Difetti trovati dalla revisione del 24/12/2026: una prova per ciascuno, perché non tornino.
import { describe, expect, it } from 'vitest';
import type { Evento, Oggetto } from '@vaelora/protocol';
import { creaCaso, DATI, voceCatalogo } from '@vaelora/shared';
import { creaGuardiano } from '../codifica/salvare.ts';
import { banco, eroe, fantoccio } from '../combattimento/banco.ts';
import { ABILITA } from '../combattimento/interprete.ts';
import { lavoro } from '../combattimento/lavoro.ts';
import type { Entita } from '../nucleo.ts';
import { cadute } from '../oggetti/bottino.ts';

type B = ReturnType<typeof banco>;
const gr = (b: B, e: Entita, azione: string, altro: object = {}) => b.sim.comando(e.id, { t: 'gruppo', azione, ...altro } as never);
function squadra(b: B, quanti: number, livello = 5) { const l = Array.from({ length: quanti }, (_, i) => eroe(b, { livello, x: i, z: 0, nome: 'G' + i })); for (const g of l.slice(1)) { gr(b, l[0], 'invita', { chi: g.id }); gr(b, g, 'accetta', { chi: l[0].id }); } return l; }
const crea = (b: B) => b.sim.mondo.s.oggetti.crea;
const pietraDi = (livello: number) => ({ tipo: 'pietra', livello, modello: 'x', p: {} }) as unknown as Entita;
const capoDi = (livello: number) => ({ tipo: 'mostro', livello, modello: 'lupo_alfa', m: { dato: 'lupo_alfa' } }) as unknown as Entita;

describe('salvataggi', () => {
  it('raccogliere, spostare, bere non salvano subito; buttare a terra e le operazioni con chiave sì', () => {
    const g = creaGuardiano(), esito = (op: string, ok = true, dati?: unknown): Evento => ({ t: 'esito', op, ok, ...(dati !== undefined && { dati }) });
    for (const op of ['raccogli', 'sposta', 'ordina', 'blocca', 'indossa', 'togli', 'pozione', 'gruppo', 'impara', 'caratteristica', 'dado']) expect(g([esito(op, true, {})], 1), op).toBe(false);
    expect(g([esito('gruppo', false, { nome: 'Leo' })], 1)).toBe(false); expect(g([esito('butta')], 1)).toBe(true); expect(g([esito('k-17', true, { riuscito: false })], 1)).toBe(true);
    const o = { uid: 'u', id: 'spada_1', quanti: 1, piu: 0, rarita: 'raro', livello: 1 } as Oggetto; g([{ t: 'stato', stato: { borsa: [null] } }], 1); expect(g([esito('raccogli'), { t: 'stato', stato: { borsa: [o] } }], 1)).toBe(true);
  });

  it('il potenziamento di un compagno resta "di un altro" dopo il rientro: non si somma a un altro uguale', () => {
    const b = banco(), a = eroe(b, { livello: 20, nome: 'A' }), c1 = eroe(b, { livello: 20, nome: 'C1' }), c2 = eroe(b, { livello: 20, nome: 'C2' }), C = b.sim.mondo.s.combattimento, base = a.attacco;
    const aiuta = (su: Entita, da: Entita) => C.effetto(su, { id: 'ardore_fenice', durata: 100, stat: { attacco: 0.2 }, da });
    aiuta(a, c1); expect(a.attacco / base).toBeCloseTo(1.2);
    const salvato = JSON.parse(JSON.stringify(b.sim.esci(a.id))), torna = b.sim.mondo.giocatori.get(b.sim.entra({ t: 'entra', nome: 'A', classe: 'guerriero', corpo: 'm', regno: 'solenne' }, salvato))!;
    expect(torna.attacco / base).toBeCloseTo(1.2); aiuta(torna, c2); expect(torna.attacco / base).toBeCloseTo(1.2);
  });
});

describe('bottino', () => {
  it('i libri delle Pietre sono della classe di chi è nel gruppo (docs/05.3)', () => {
    const b = banco(), n = eroe(b, { classe: 'ninja', livello: 20 }), s = eroe(b, { classe: 'sciamana', livello: 20 }), caso = creaCaso(3), viste = new Set<string>();
    for (let i = 0; i < 600; i++) for (const c of cadute(pietraDi(20), [n, s], caso, crea(b), () => 1)) { const v = voceCatalogo(c.oggetto.id); if (v.abilita) for (const k of v.classi) viste.add(k); }
    expect([...viste].sort()).toEqual(['ninja', 'sciamana']);
  });
  it('"aurei trovati %" dà davvero più Aurei a chi la porta, e solo a lui', () => {
    const presi = (inciso: number) => { const b = banco(), l = squadra(b, 2, 8), O = b.sim.mondo.s.oggetti, vero = O.bonus.bind(O); const inc: Record<string, number> = { 'aurei trovati %': inciso }; if (inciso) O.bonus = (x) => ({ ...vero(x), incisioni: x === l[0] ? inc : {} }); for (let i = 0; i < 30; i++) b.sim.mondo.s.combattimento.infliggi(l[0], fantoccio(b, 0, 3, { livello: 8 }), { coeff: 0, tipo: 'normale', fisso: 1e6 }); return l.map((g) => g.g!.stato.aurei); };
    const senza = presi(0), con = presi(50); expect(senza[0]).toBeGreaterThan(50); expect(con[0] / senza[0]).toBeCloseTo(1.5, 1); expect(con[1]).toBe(senza[1]);
  });
  it('buttare pezzi a uno a uno non riempie il mondo: oltre un tanto si aspetta, e niente si perde', () => {
    const b = banco(), e = eroe(b), m = b.sim.mondo, O = m.s.oggetti; while (e.g!.stato.borsa.some(Boolean)) e.g!.stato.borsa.fill(null); O.dai(e, O.crea('zanna_di_lupo', { quanti: 200 }));
    for (let i = 0; i < 150; i++) b.sim.comando(e.id, { t: 'butta', casella: 0, quanti: 1 });
    const terra = () => [...m.entita.values()].filter((x) => x.b).length, a = terra(); expect(a).toBeGreaterThan(20); expect(a).toBeLessThanOrEqual(60); expect(e.g!.stato.borsa[0]!.quanti).toBe(200 - a);
    b.passi(95); expect(terra()).toBe(0); b.sim.comando(e.id, { t: 'butta', casella: 0, quanti: 1 }); expect(terra()).toBe(1);
  });
  it('la protezione sfortuna non si accumula sui capi troppo bassi, che non possono dare niente', () => {
    const b = banco(), e = eroe(b, { livello: 60 }), caso = creaCaso(3); for (let i = 0; i < 40; i++) expect(cadute(capoDi(15), [e], caso, crea(b), () => 1)).toHaveLength(0);
    expect(e.g!.oggetti.sfortuna ?? 0).toBe(0);
  });
});

describe('gruppo', () => {
  it('se il capo esce comanda chi ha il Comando più alto (docs/01.3)', () => {
    const b = banco(), l = squadra(b, 4, 20); l[2].g!.stato.comando = { livello: 6, libri: 0 } as never; l[3].g!.stato.comando = { livello: 2, libri: 0 } as never;
    gr(b, l[0], 'esci'); expect(b.sim.mondo.s.gruppo.stato(l[1])!.capo).toBe(l[2].id);
  });
  it('il posto di chi è caduto dalla linea resta suo per 10 minuti: nessuno lo prende', () => {
    const b = banco(), l = squadra(b, DATI.gruppo.massimoGiocatori), nono = eroe(b, { livello: 5, nome: 'Nono' }), salvato = b.sim.esci(l[3].id)!;
    gr(b, l[0], 'invita', { chi: nono.id }); gr(b, nono, 'accetta', { chi: l[0].id }); expect(b.sim.mondo.s.gruppo.stato(nono)).toBeNull();
    const torna = b.sim.mondo.giocatori.get(b.sim.entra({ t: 'entra', nome: 'G3', classe: 'guerriero', corpo: 'm', regno: 'solenne' }, salvato))!; expect(b.sim.mondo.s.gruppo.stato(torna)?.membri).toHaveLength(DATI.gruppo.massimoGiocatori);
    b.sim.esci(torna.id); b.passi(DATI.gruppo.rientro.minuti * 60 + 1); gr(b, l[0], 'invita', { chi: nono.id }); gr(b, nono, 'accetta', { chi: l[0].id }); expect(b.sim.mondo.s.gruppo.stato(nono)).not.toBeNull();
  });
  it("un invito vecchio non fa entrare nel gruppo di un altro capo", () => {
    const b = banco(), [a, c, x] = ['A', 'C', 'X'].map((nome) => eroe(b, { livello: 5, nome })); gr(b, a, 'invita', { chi: x.id }); gr(b, c, 'invita', { chi: a.id }); gr(b, a, 'accetta', { chi: c.id });
    gr(b, x, 'accetta', { chi: a.id }); expect(b.sim.mondo.s.gruppo.stato(x)).toBeNull(); expect(b.sim.mondo.s.gruppo.stato(c)!.membri).toHaveLength(2);
  });
});

it('ripetere la stessa variante non ridà le cariche; cambiarla non toglie la ricarica', () => {
  let n = 0;
  const b = banco(), e = eroe(b, { classe: 'guerriero', via: 'via_lama', livello: 45, abilita: 10 }), sceglie = (abilita: string, quale: 0 | 1) => b.sim.comando(e.id, { t: 'variante', op: `v-${++n}`, abilita, quale });
  const conCariche = e.g!.stato.abilita.filter((v) => ABILITA.get(v.id)!.via).flatMap((v) => { v.grado = 'B'; return ([0, 1] as const).filter((q) => { sceglie(v.id, q); return !!v.cariche; }).map((q) => [v, q] as const); });
  expect(conCariche.length).toBeGreaterThan(0); const [v, q] = conCariche[0]; sceglie(v.id, q); const max = v.cariche!;
  b.sim.comando(e.id, { t: 'abilita', n: 1, id: v.id, dir: 0 }); b.passi(1.5); expect(v.cariche).toBe(max - 1);
  sceglie(v.id, q); expect(v.cariche).toBe(max - 1); expect(lavoro(e).cariche[v.id].usate).toBe(1);
  const pronta = lavoro(e).cariche[v.id].prossima; sceglie(v.id, (1 - q) as 0 | 1); sceglie(v.id, q); expect(v.prontaA).toBeGreaterThanOrEqual(pronta - 1e-6);
});

it("cambiando Via passano anche i tentativi falliti con la Pietra del Ricordo: la protezione non si perde", () => {
  const b = banco(), e = eroe(b, { classe: 'guerriero', via: 'via_lama', livello: 20, abilita: 10 }), mie = () => e.g!.stato.abilita.filter((a) => ABILITA.get(a.id)!.via).map((a) => a.id), prima = mie()[0];
  e.g!.oggetti.ricordi = { [prima]: 2 }; b.sim.comando(e.id, { t: 'via', id: 'via_scudo', op: 'cambio' }); expect(e.g!.stato.via).toBe('via_scudo'); expect(e.g!.oggetti.ricordi).toEqual({ [mie()[0]]: 2 });
});
