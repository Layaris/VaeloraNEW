// Difetti trovati dalla revisione del 24/12/2026: una prova per ciascuno, perché non tornino.
import { describe, expect, it } from 'vitest';
import type { Evento, Oggetto } from '@vaelora/protocol';
import { CATALOGO, creaCaso, DATI, incisioniDi, RINNOVI_PROTETTI, voceCatalogo } from '@vaelora/shared';
import { creaCodificatore, creaDecodificatore } from '../codifica/eventi.ts';
import { creaGuardiano } from '../codifica/salvare.ts';
import { banco, eroe, fantoccio } from '../combattimento/banco.ts';
import { ABILITA } from '../combattimento/interprete.ts';
import { lavoro } from '../combattimento/lavoro.ts';
import type { Entita } from '../nucleo.ts';
import { cadute, tiraIncisioni } from '../oggetti/bottino.ts';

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
  it('i libri delle Pietre sono di una classe a caso tra tutte e quattro, non di chi è nel gruppo (docs/05.3)', () => {
    const b = banco(), n = eroe(b, { classe: 'ninja', livello: 20 }), s = eroe(b, { classe: 'sciamana', livello: 20 }), caso = creaCaso(3), viste = new Set<string>();
    for (let i = 0; i < 600; i++) for (const c of cadute(pietraDi(20), [n, s], caso, crea(b), () => 1)) { const v = voceCatalogo(c.oggetto.id); if (v.abilita) for (const k of v.classi) viste.add(k); }
    expect([...viste].sort()).toEqual(['eclissario', 'guerriero', 'ninja', 'sciamana']);
  });
  it('"aurei trovati %" dà davvero più Aurei a chi la porta, e solo a lui', () => {
    const presi = (inciso: number) => { const b = banco(), l = squadra(b, 2, 8), O = b.sim.mondo.s.oggetti, vero = O.bonus.bind(O); const inc: Record<string, number> = { 'aurei trovati %': inciso }; if (inciso) O.bonus = (x) => ({ ...vero(x), incisioni: x === l[0] ? inc : {} }); for (let i = 0; i < 30; i++) b.sim.mondo.s.combattimento.infliggi(l[0], fantoccio(b, 0, 3, { livello: 8 }), { coeff: 0, tipo: 'normale', fisso: 1e6 }); return l.map((g) => g.g!.stato.aurei); };
    const senza = presi(0), con = presi(50); expect(senza[0]).toBeGreaterThan(50); expect(con[0] / senza[0]).toBeCloseTo(1.5, 1); expect(con[1]).toBe(senza[1]);
  });
  it('buttare pezzi a uno a uno non riempie il mondo: oltre un tanto si aspetta, e niente si perde', () => {
    const b = banco(), e = eroe(b), m = b.sim.mondo, O = m.s.oggetti; while (e.g!.stato.borsa.some(Boolean)) e.g!.stato.borsa.fill(null); O.dai(e, O.crea('zanna_di_lupo', { quanti: 200 })); const casella = e.g!.stato.borsa.findIndex(Boolean);
    for (let i = 0; i < 150; i++) b.sim.comando(e.id, { t: 'butta', casella, quanti: 1 });
    const terra = () => [...m.entita.values()].filter((x) => x.b).length, a = terra(); expect(a).toBeGreaterThan(20); expect(a).toBeLessThanOrEqual(60); expect(e.g!.stato.borsa[casella]!.quanti).toBe(200 - a);
    b.passi(95); expect(terra()).toBe(0); b.sim.comando(e.id, { t: 'butta', casella, quanti: 1 }); expect(terra()).toBe(1);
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

describe('Incisioni', () => {
  /* le famiglie sono accese dal 30/12 */ const SPENTE = ['resistenza a un elemento %', 'tasche in più'], base = (t: string) => t.split(':')[0];
  it('quelle che non funzionano ancora non escono da nessuna parte', () => {
    const caso = creaCaso(9); for (const v of CATALOGO.values()) if (v.posto) for (let i = 0; i < 40; i++) for (const x of tiraIncisioni(v.id, 'leggendario', v.livello, caso, 5)) expect(SPENTE).not.toContain(base(x.tipo));
  });
  function banchetto(id: string, incisioni: { tipo: string; valore: number }[], altro: object = {}) {
    const b = banco(), e = eroe(b, { livello: 30 }), O = b.sim.mondo.s.oggetti, st = e.g!.stato; let n = 0;
    const o = O.crea(id, { rarita: 'leggendario', incisioni }); Object.assign(o, altro); O.dai(e, o); O.dai(e, O.crea('pergamena_del_rinnovo', { quanti: 200 })); O.dai(e, O.crea('pergamena_dell_incisione', { quanti: 50 }));
    const dove = (x: string) => st.borsa.findIndex((q) => q?.id === x); b.sim.ritira(e.id);
    const manda = (c: object) => { b.sim.comando(e.id, { ...c, op: `r-${++n}` } as never); return b.sim.ritira(e.id).filter((x) => x.t === 'esito').at(-1) as Extract<Evento, { t: 'esito' }> & { dati: any }; };
    return { b, e, st, mio: () => st.borsa[dove(id)]!, usa: (x: string, piu: object = {}) => manda({ t: 'usa', casella: dove(x), su: dove(id), ...piu }), rinnovo: (nuove: boolean) => manda({ t: 'rinnovo', nuove }) };
  }
  it('chi le ha già non perde niente: il Rinnovo ridà lo stesso numero di righe, tutte intere e diverse', () => {
    const vecchie = [{ tipo: 'tasche in più', valore: 2 }, { tipo: 'vita', valore: 50 }, { tipo: 'difesa %', valore: 2 }, { tipo: 'resistenza a un elemento %:gelo', valore: 3 }, { tipo: 'effetto pozioni %', valore: 2 }], p = banchetto('cintura_20', vecchie);
    for (let i = 0; i < 20; i++) { const r = p.usa('pergamena_del_rinnovo'); expect(r.ok).toBe(true); const nuove = r.dati.nuove as { tipo: string; valore: number }[]; expect(nuove).toHaveLength(5); for (const x of nuove) expect(x.valore).toBeGreaterThan(0); expect(new Set(nuove.map((x) => base(x.tipo))).size).toBe(5); }
    p.rinnovo(false); expect(p.mio().incisioni).toEqual(vecchie);
  });
  it('se non c’è più niente da aggiungere la Pergamena dell’Incisione non si consuma', () => {
    const p = banchetto('cintura_20', Object.keys(incisioniDi('cintura')).map((tipo) => ({ tipo, valore: 1 }))), quante = () => p.st.borsa.find((x) => x?.id === 'pergamena_dell_incisione')!.quanti, prima = quante();
    expect(p.usa('pergamena_dell_incisione')).toMatchObject({ ok: false, motivo: 'piena' }); expect(quante()).toBe(prima);
  });
  it('ogni 30 Rinnovi sullo stesso oggetto una riga si sceglie, a valore medio (docs/06.5)', () => {
    const p = banchetto('spada_20', [{ tipo: 'critico %', valore: 1 }, { tipo: 'perforazione %', valore: 1 }]), scelta = 'furto vita %', con = () => p.usa('pergamena_del_rinnovo', { scelta });
    expect(con()).toMatchObject({ ok: false, motivo: 'scelta' }); for (let i = 1; i < RINNOVI_PROTETTI; i++) { expect(p.usa('pergamena_del_rinnovo').ok).toBe(true); if (i % 7 === 0) p.rinnovo(i % 2 === 0); }
    const copia = JSON.parse(JSON.stringify(p.b.sim.salva(p.e.id))); expect(JSON.stringify(copia)).toContain(`"rinnovi":${RINNOVI_PROTETTI - 1}`);
    expect(p.usa('pergamena_del_rinnovo', { scelta: 'tasche in più' })).toMatchObject({ ok: false, motivo: 'scelta' });
    const r = con(); expect(r.ok).toBe(true); const x = r.dati.nuove.filter((q: { tipo: string }) => q.tipo === scelta); expect(x).toHaveLength(1); expect(r.dati.nuove).toHaveLength(2);
    expect(x[0].valore).toBeCloseTo(incisioniDi('arma')[scelta] * (0.25 + 0.75 * p.mio().livello / 99) * (0.45 + 1) / 2, 1);
    p.rinnovo(true); expect(p.mio().incisioni!.some((q) => q.tipo === scelta)).toBe(true); expect(con()).toMatchObject({ ok: false, motivo: 'scelta' });
  });
});

it('dalla zona sicura non si colpiscono i mostri fuori; fuori sì', () => {
  const b = banco({ sicure: [{ x: 0, z: 0, raggio: 10 }] }), e = eroe(b, { classe: 'ninja', livello: 20, x: 0, z: 9 }), f = fantoccio(b, 0, 11, { vita: 1e6, livello: 20 }), C = b.sim.mondo.s.combattimento;
  expect(C.infliggi(e, f, { coeff: 1, tipo: 'normale' })).toBe(0); for (let n = 1; n < 10; n++) { b.sim.comando(e.id, { t: 'attacca', n, dir: 0, bersaglio: f.id }); b.passi(0.5); } expect(f.vita).toBe(1e6);
  e.z = 10.5; for (let n = 10; n < 20; n++) { b.sim.comando(e.id, { t: 'attacca', n, dir: 0, bersaglio: f.id }); b.passi(0.5); } expect(f.vita).toBeLessThan(1e6);
});

it('Velo della Notte: finché dura, ai nemici non arriva niente di chi è velato; ai suoi sì', () => {
  const b = banco(), n = eroe(b, { classe: 'ninja', via: 'via_pugnale', livello: 30, abilita: 10, x: 0, z: 0, nome: 'Ombra' }), nemico = eroe(b, { regno: 'umbrar', livello: 30, x: 0, z: 8, nome: 'Rivale' }), amico = eroe(b, { livello: 30, x: 0, z: -8, nome: 'Amico' }), chi = [nemico, amico, n];
  const leggi = () => chi.map((g) => b.sim.ritira(g.id)), parla = (l: Evento[]) => l.filter((x) => JSON.stringify(x).includes(`"chi":${n.id},`) || JSON.stringify(x).includes(`"su":${n.id},`) || JSON.stringify(x).includes(`"da":${n.id},`) || (x.t === 'foto' && x.righe.some((r) => r.id === n.id)) || (x.t === 'appare' && x.e.id === n.id));
  b.passi(0.5); leggi(); b.sim.comando(n.id, { t: 'abilita', n: 1, id: 'velo_notte', dir: 0 }); for (let i = 0; i < 40 && !b.sim.mondo.s.combattimento.ha(n, 'velo'); i++) b.passi(0.05);
  expect(b.sim.mondo.s.combattimento.ha(n, 'velo')).toBe(true); b.passi(0.15); const [subito, , io0] = leggi(); expect(subito.some((x) => x.t === 'sparisce' && x.id === n.id)).toBe(true); expect(io0.some((x) => x.t === 'sparisce' && x.id === n.id)).toBe(false);
  b.sim.comando(n.id, { t: 'muovi', n: 2, dx: 1, dz: 0, x: n.x, z: n.z }); b.sim.comando(n.id, { t: 'attacca', n: 3, dir: 0 }); b.passi(1); const [a, c, io] = leggi(); expect(parla(a)).toEqual([]); expect(parla(c).length).toBeGreaterThan(0); expect(parla(io).length).toBeGreaterThan(0);
  b.passi(3); const [poi] = leggi(); expect(poi.some((x) => x.t === 'appare' && x.e.id === n.id)).toBe(true);
});

it('Velo della Notte dalla parte di chi è colpito: il colpo e la sconfitta arrivano, l\'autore no; ai suoi sì', () => {
  const b = banco(), n = eroe(b, { classe: 'ninja', via: 'via_pugnale', livello: 30, x: 0, z: 0, nome: 'Ombra' }), vittima = eroe(b, { regno: 'umbrar', livello: 30, x: 0, z: 2, nome: 'Rivale' }), suo = eroe(b, { regno: 'umbrar', livello: 30, x: 2, z: 2, nome: 'Spalla' }), amico = eroe(b, { livello: 30, x: 0, z: -4, nome: 'Amico' }), C = b.sim.mondo.s.combattimento, chi = [vittima, suo, amico, n];
  const leggi = () => chi.map((g) => b.sim.ritira(g.id)), colpi = (l: Evento[]) => l.filter((x) => x.t === 'colpo') as Extract<Evento, { t: 'colpo' }>[], caduti = (l: Evento[]) => l.filter((x) => x.t === 'caduto');
  b.passi(0.5); C.effetto(n, { id: 'velo', durata: 3, da: n }); b.passi(0.2); leggi(); expect(C.infliggi(n, vittima, { coeff: 0.5, tipo: 'normale', mossa: 'base1' })).toBeGreaterThan(0); let [v, s, a, io] = leggi();
  expect(colpi(v)).toHaveLength(1); expect(colpi(v)[0]).toMatchObject({ da: 0, a: vittima.id }); expect(JSON.stringify(v)).not.toContain(`:${n.id},`); expect(colpi(s)).toEqual([]); expect(colpi(a)[0]).toMatchObject({ da: n.id }); expect(colpi(io)[0]).toMatchObject({ da: n.id });
  const byte = creaCodificatore()(v); expect(colpi(creaDecodificatore()(byte))[0]).toMatchObject({ da: 0, a: vittima.id });   // anche in rete
  vittima.vita = 1; C.infliggi(n, vittima, { coeff: 5, tipo: 'normale' }); expect(vittima.morto).toBe(true); [v, s, a, io] = leggi(); for (const l of [v, s]) expect(caduti(l)).toEqual([{ t: 'caduto', chi: vittima.id }]); for (const l of [a, io]) expect(caduti(l)).toEqual([{ t: 'caduto', chi: vittima.id, da: n.id }]);
  b.sim.comando(vittima.id, { t: 'rialzati', dove: 'villaggio' }); b.passi(4); Object.assign(vittima, { x: n.x, z: n.z + 2 }); vittima.g!.invulnerabileFinoA = 0; b.passi(0.3); leggi(); C.infliggi(n, vittima, { coeff: 0.5, tipo: 'normale' }); expect(colpi(leggi()[0]!)[0]).toMatchObject({ da: n.id });   // finito il Velo si sa chi è
});
it('nessuna abilità di un giocatore disegna un pericolo a terra: il Velo non si tradisce da lì', () => {
  for (const c of DATI.classi.classi) for (const d of c.dottrine) for (const q of d.abilita) { const b = banco(), e = eroe(b, { classe: c.id as never, via: d.id, livello: 30, abilita: 10, x: 0, z: 0 }), f = eroe(b, { regno: 'umbrar', livello: 30, x: 0, z: 3, nome: 'Altro' }); e.g!.stato.mana = e.g!.stato.manaMax; b.sim.comando(e.id, { t: 'abilita', n: 1, id: q.id, dir: 0, bersaglio: f.id, punto: { x: 0, z: 3 } }); b.passi(2); expect(b.sim.ritira(f.id).filter((x) => x.t === 'pericolo'), q.id).toEqual([]); }
});

it('dado aperto: chi rientra lo riceve di nuovo se non ha ancora risposto, una volta sola', () => {
  const b = banco(), l = squadra(b, 2, 20), m = b.sim.mondo; for (let i = 0; i < 200; i++) m.s.oggetti.bottinoDi({ ...pietraDi(20), x: 0, z: 50 } as Entita, l);
  const dadi = (g: Entita) => b.sim.ritira(g.id).filter((x) => x.t === 'dado') as Extract<Evento, { t: 'dado' }>[], prima = [dadi(l[0]), dadi(l[1])]; expect(prima[0].length).toBeGreaterThan(1);
  const [primo, ...altri] = prima[0]; b.sim.comando(l[0].id, { t: 'dado', id: primo.id, scelta: 'passo' }); b.sim.ritira(l[0].id); b.sim.rientra(l[0].id); expect(dadi(l[0])).toEqual(altri); expect(dadi(l[1])).toEqual([]);
  b.passi(21); b.sim.ritira(l[0].id); b.sim.rientra(l[0].id); expect(dadi(l[0])).toEqual([]);
});
