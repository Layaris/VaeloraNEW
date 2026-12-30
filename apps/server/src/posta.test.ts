// Le lettere del Messo (docs/41), accese il 30/12/2026 e provate con i dati veri: spente non esistono; accese, quello che esce da una borsa si ritrova sempre in un posto solo.
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Comando, Evento, LetteraArrivata, Oggetto } from '@vaelora/protocol';
import { accendiVillaggio, affrancatura, VILLAGGIO } from '@vaelora/shared';
import { CHIUSURA } from '@vaelora/sim/src/codifica/index.ts';
import type { Scheda } from './ambiente.ts';
import { cosa, dentro, eroe, regno, respira, tra, accese } from './banco-prova.ts';

type Linea = Awaited<ReturnType<typeof dentro>>; type E = Extract<Evento, { t: 'esito' }>; const V1 = 'valle_lumeria/1', L = VILLAGGIO.posta, GIORNO = 86_400_000;
beforeEach(() => { vi.setSystemTime(Date.UTC(2026, 11, 26, 9)); vi.spyOn(console, 'error').mockImplementation(() => {}); }); afterEach(() => { accendiVillaggio(); vi.restoreAllMocks(); });
let n = 0; const di = async (l: Linea, c: object) => { const op = `m${++n}`; l.invia({ t: 'posta', op, ...c } as unknown as Comando); await respira(120); return l.eventi.find((e): e is E => e.t === 'esito' && e.op === op)!; };
const cassetta = async (l: Linea) => { const r = await di(l, { azione: 'leggi' }); expect(r).toMatchObject({ ok: true }); return r.dati as LetteraArrivata[]; }, chi = (nome: string) => { for (const s of [...accese].reverse()) { const e = eroe(nome, s); if (e) return e; } throw new Error('non c’è ' + nome); };
function prepara(nome: string, aurei: number, cose: Oggetto[] = [], livello = 20) { const e = chi(nome), s = accese.find((x) => x.mondo.giocatori.get(e.id) === e)!, png = s.mondo.mappa.png.find((p) => p.id === 'messo')!; e.x = png.x + 1; e.z = png.z; e.livello = e.g!.stato.livello = livello; e.g!.stato.borsa.fill(null); cose.forEach((o, i) => { e.g!.stato.borsa[i * 15] = o; }); e.g!.stato.aurei = aurei; s.mondo.sporca(e, 'borsa', 'aurei'); }
const soldi = (nome: string) => chi(nome).g!.stato.aurei, ha = (nome: string, uid: string) => chi(nome).g!.stato.borsa.some((o) => o?.uid === uid), avvisi = (l: Linea) => l.eventi.flatMap((e) => (e.t === 'annuncio' && e.chiave.startsWith('posta.') ? [e] : []));
async function due() { const r = regno(), g = [await r.ospite('telefono-a'), await r.ospite('telefono-b')] as const, z = r.zona(V1), a = await dentro(z, 'Aria', g[0]), b = await dentro(z, 'Boro', g[1]); return { r, g, z, a, b }; }

test('spento: il Messo non prende niente e nel database non nasce niente', async () => {
  accendiVillaggio(false); const { r, a } = await due(); prepara('Aria', 5000); expect(await di(a, { azione: 'scrivi', a: 'Boro', testo: 'ciao' })).toMatchObject({ ok: false, motivo: 'niente_qui' }); expect(await di(a, { azione: 'leggi' })).toMatchObject({ ok: false, motivo: 'niente_qui' }); expect(soldi('Aria')).toBe(5000);
  expect((r.MERCATO.getByName('tutto') as unknown as { sql(t: string): unknown[] }).sql("SELECT name FROM sqlite_master WHERE name = 'lettera'")).toEqual([]);
});

test('una lettera con Aurei e una spada: arriva, si prende una volta sola, si butta solo vuota', async () => {
  const { a, b } = await due(), spada = cosa('spada_10', { piu: 4, rarita: 'raro' }); prepara('Aria', 20_000, [spada]); prepara('Boro', 0); const costo = affrancatura(10_000, true); expect(costo).toBe(L.conCosa + 100);
  expect(await di(a, { azione: 'scrivi', a: 'Boro', testo: 'Per te', aurei: 10_000, casella: 0, quanti: 1 })).toMatchObject({ ok: true, dati: { aurei: -(10_000 + costo) } }); expect(soldi('Aria')).toBe(10_000 - costo); expect(ha('Aria', spada.uid)).toBe(false); expect(avvisi(b)).toMatchObject([{ chiave: 'posta.arrivata', valori: { nome: 'Aria' } }]);
  const [x, ...altre] = await cassetta(b); expect(altre).toEqual([]); expect(x).toMatchObject({ da: 'Aria', testo: 'Per te', aurei: 10_000, cosa: { uid: spada.uid, piu: 4 }, nuova: true }); expect((await cassetta(b))[0]!.nuova).toBeUndefined(); expect(await cassetta(a)).toEqual([]);
  expect(await di(b, { azione: 'butta', n: x!.n })).toMatchObject({ ok: false, motivo: 'posta.ha_cose' }); expect(await di(a, { azione: 'prendi', n: x!.n })).toMatchObject({ ok: false, motivo: 'posta.sparita' });
  expect(await di(b, { azione: 'prendi', n: x!.n })).toMatchObject({ ok: true }); expect(soldi('Boro')).toBe(10_000); expect(ha('Boro', spada.uid)).toBe(true); expect(await di(b, { azione: 'prendi', n: x!.n })).toMatchObject({ ok: false }); expect(soldi('Boro')).toBe(10_000);
  expect(await di(b, { azione: 'butta', n: x!.n })).toMatchObject({ ok: true }); expect(await cassetta(b)).toEqual([]);
});

test('quello che non va torna indietro intero: nome che non c’è, sé stessi, vuota, pochi Aurei, lontano, livello, cosa legata', async () => {
  const { a } = await due(), spada = cosa('spada_10'), legata = cosa('spada_5', { bloccato: true }); prepara('Aria', 1000, [spada, legata]); const no = async (c: object, motivo: string) => { expect(await di(a, { azione: 'scrivi', ...c }), motivo).toMatchObject({ ok: false, motivo }); expect(soldi('Aria'), motivo).toBe(1000); expect(ha('Aria', spada.uid) && ha('Aria', legata.uid), motivo).toBe(true); };
  await no({ a: 'Nessuno', testo: 'ehi', casella: 0, quanti: 1 }, 'posta.nessuno'); await no({ a: 'aria', testo: 'io' }, 'posta.a_te'); await no({ a: 'Boro' }, 'posta.vuota'); await no({ a: 'Boro', aurei: 900 }, 'aurei'); chi('Aria').livello = 5; await no({ a: 'Boro', testo: 'x' }, 'livello'); chi('Aria').livello = 20;
  expect((await di(a, { azione: 'scrivi', a: 'Boro', testo: 'x', casella: 15, quanti: 1 })).ok).toBe(false); expect(soldi('Aria')).toBe(1000); chi('Aria').x += 30; await no({ a: 'Boro', testo: 'x' }, 'lontano');
});

test('parole coperte, cassetta che si riempie, persona bloccata, avviso a chi non c’era', async () => {
  const { r, g, z, a, b } = await due(); prepara('Aria', 100_000); prepara('Boro', 0); b.cade(CHIUSURA.esco); await respira(600);
  for (let i = 0; i < L.nonLette; i++) expect(await di(a, { azione: 'scrivi', a: 'Boro', testo: i ? `lettera ${i}` : 'sei uno stronzo' })).toMatchObject({ ok: true }); expect(await di(a, { azione: 'scrivi', a: 'Boro', testo: 'ancora' })).toMatchObject({ ok: false, motivo: 'posta.aspetta', dati: { nome: 'Boro' } }); expect(soldi('Aria')).toBe(100_000 - L.nonLette * L.lettera);
  const b2 = await dentro(z, 'Boro', g[1]); await respira(300); expect(avvisi(b2)).toMatchObject([{ chiave: 'posta.aspettano', valori: { n: L.nonLette } }]); prepara('Boro', 0); const l = await cassetta(b2); expect(l).toHaveLength(L.nonLette); expect(l.at(-1)!.testo).toContain('***');
  b2.invia({ t: 'ignora', op: 'ig', nome: 'Aria', si: true } as unknown as Comando); await respira(200); expect((await cassetta(b2)).every((x) => x.testo === '')).toBe(true); // le parole di chi è bloccato non si leggono; un dono resterebbe da prendere
  tra(L.giorni * GIORNO + 1000); void r; prepara('Boro', 0); expect(await cassetta(b2)).toEqual([]);
});

test('la rete cade a metà: la spada e gli Aurei stanno in un posto solo', async () => {
  let cade = false; const r = regno({ rete: (che) => { if (cade && che === 'pratica:risposta') { cade = false; r.cade(V1); } } }), g = [await r.ospite('telefono-a'), await r.ospite('telefono-b')] as const, a = await dentro(r.zona(V1), 'Aria', g[0]), spada = cosa('spada_10'); await dentro(r.zone.get(V1)!, 'Boro', g[1]); prepara('Aria', 10_000, [spada]); cade = true;
  a.invia({ t: 'posta', op: 'giu', azione: 'scrivi', a: 'Boro', aurei: 5000, casella: 0, quanti: 1 } as unknown as Comando); await respira(1500); await dentro(r.zone.get(V1)!, 'Aria', g[0]); const b2 = await dentro(r.zone.get(V1)!, 'Boro', g[1]); await respira(8000);
  const nellaLettera = (r.MERCATO.getByName('tutto') as unknown as { sql(t: string): { aurei: number; cosa: string }[] }).sql('SELECT aurei, cosa FROM lettera'); expect(nellaLettera).toHaveLength(1); expect(ha('Aria', spada.uid)).toBe(false); expect(soldi('Aria')).toBe(10_000 - 5000 - affrancatura(5000, true)); expect(nellaLettera[0]!.aurei).toBe(5000);
  prepara('Boro', 0); const [x] = await cassetta(b2); expect(await di(b2, { azione: 'prendi', n: x!.n })).toMatchObject({ ok: true }); expect(ha('Boro', spada.uid)).toBe(true); void ({} as Scheda);
});
