// Ordini d'acquisto e aste (docs/13.2): regole, avvisi, e soprattutto il conto. Quello che esce da una borsa deve ritrovarsi, sempre, in un posto solo.
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Comando, Evento, MiaPiazza, Oggetto, PaginaAste, PaginaOrdini, ValorePiazza } from '@vaelora/protocol';
import { accendiPiazza, accendiVillaggio, apriRitiro, CASELLE, creaCaso, DATI, offertaMinima, PILE_SACCA, voceCatalogo } from '@vaelora/shared';
import { CHIUSURA } from '@vaelora/sim/src/codifica/index.ts';
import type { EsitoPratica, Scheda } from './ambiente.ts';
import { accese, cosa, dentro, regno, respira, tra } from './banco-prova.ts';

type Linea = Awaited<ReturnType<typeof dentro>>; type Regno = ReturnType<typeof regno>;
const P1 = 'porto_franco/1', P2 = 'porto_franco/2', ORA = 3_600_000, MATTINA = Date.UTC(2026, 11, 26, 9);   // mai nell'Ora del Mercante: la tassa è quella intera
beforeEach(() => { vi.setSystemTime(MATTINA); vi.spyOn(console, 'error').mockImplementation(() => {}); accendiPiazza(); }); afterEach(() => { accendiPiazza(false); accendiVillaggio(); vi.restoreAllMocks(); });
const eroe = (nome: string) => { for (const s of [...accese].reverse()) for (const g of s.mondo.giocatori.values()) if (g.nome === nome) return g; throw new Error('non c’è ' + nome); };
const borsa = (nome: string) => eroe(nome).g!.stato.borsa, aurei = (nome: string) => eroe(nome).g!.stato.aurei, ha = (nome: string, id: string) => borsa(nome).reduce((s, o) => s + (o?.id === id ? o.quanti : 0), 0), dove = (nome: string, uid: string) => borsa(nome).findIndex((o) => o?.uid === uid);
function prepara(nome: string, soldi: number, cose: Oggetto[] = []) { const e = eroe(nome), st = e.g!.stato, m = accese.find((s) => s.mondo.giocatori.get(e.id) === e)!.mondo; st.borsa.fill(null); cose.forEach((o, i) => { if (voceCatalogo(o.id).impila > 1) st.borsa[180 + i] = o; else st.borsa[i * 15] = o; }); st.aurei = soldi; m.sporca(e, 'borsa', 'aurei'); }
let n = 0; type E = Extract<Evento, { t: 'esito' }>;
const di = async (l: Linea, c: object, ms = 100) => { const op = `p${++n}`; l.invia({ t: 'aste', op, ...c } as unknown as Comando); await respira(ms); return l.eventi.find((e): e is E => e.t === 'esito' && e.op === op); };
const elenco = async <T>(l: Linea, azione: string, c: object = {}) => { const r = await di(l, { azione, ...c }); expect(r).toMatchObject({ ok: true }); return r!.dati as T; }, detti = (l: Linea) => l.eventi.flatMap((e) => (e.t === 'annuncio' && e.chiave.startsWith('aste.') ? [{ che: e.chiave.slice(11), ...e.valori }] : []));
const schegge = (quanti: number, x: Partial<Oggetto> = {}) => cosa('scheggia_mistica', { quanti, livello: 1, ...x });

/** Tutto quello che è scritto: nelle schede, nelle pratiche a metà e nell'archivio. Gli Aurei della tassa si contano a parte: aurei + tasse non cambia mai */
function conta(r: Regno) {
  const q = <T>(t: string) => (r.MERCATO.getByName('tutto') as unknown as { sql(t: string): T[] }).sql(t), pezzi = new Map<string, string[]>(), pile = new Map<string, number>(); let soldi = 0; const metti = (o: Oggetto | null | undefined, d: string, quanti = o?.quanti ?? 0) => { if (!o) return; if (voceCatalogo(o.id).impila > 1) pile.set(o.id, (pile.get(o.id) ?? 0) + quanti); else pezzi.set(o.uid, [...(pezzi.get(o.uid) ?? []), d]); };
  const tabelle = q<{ name: string }>("SELECT name FROM sqlite_master WHERE type = 'table'").map((x) => x.name), pratiche = new Map(tabelle.includes('pratica') ? q<{ id: string; esito: string }>('SELECT id, esito FROM pratica').map((x) => [x.id, JSON.parse(x.esito) as EsitoPratica]) : []);
  for (const c of (r.env.CONTO as { m: Map<string, unknown> }).m.values()) for (const { scheda } of (c as { sql(t: string): { scheda: string }[] }).sql('SELECT scheda FROM personaggio')) {
    const s = JSON.parse(scheda) as Scheda, st = s.salvato.stato, p = s.pratica; soldi += st.aurei; for (const o of st.borsa) metti(o, st.nome); if (!p) continue; const e = pratiche.get(p.id);
    if (p.arrivo) for (const o of p.arrivo) metti(o, 'in arrivo'); else if (e?.ok) { soldi += e.aurei ?? 0; for (const o of e.oggetti ?? []) metti(o, 'in arrivo'); } else { soldi += p.aurei ?? 0; metti(p.oggetto, 'in viaggio'); }
  }
  if (tabelle.includes('asta')) { for (const a of q<{ cosa: string; offerta: number }>('SELECT cosa, offerta FROM asta')) { soldi += a.offerta; metti(JSON.parse(a.cosa) as Oggetto, 'asta'); } for (const a of q<{ restano: number; prezzo: number }>('SELECT restano, prezzo FROM ordine')) soldi += a.restano * a.prezzo; for (const c of q<{ k: string; quanti: number; cosa: string }>('SELECT * FROM cassa')) if (!c.k) soldi += c.quanti; else metti(JSON.parse(c.cosa) as Oggetto, 'cassa', c.quanti); }
  const tasse = q<{ t: number | null }>('SELECT SUM(tassa) AS t FROM vendita')[0]!.t ?? 0; return { soldi, tasse, tutto: soldi + tasse, pezzi, pile: Object.fromEntries(pile) };
}
async function piazza(nomi = ['Aria', 'Boro', 'Ciro'], o: Parameters<typeof regno>[0] = {}) { const r = regno({ vuota: true, ...o }), z = r.zona(P1), g: string[] = [], l: Linea[] = []; for (const x of nomi) { const k = await r.ospite(x.toLowerCase()); g.push(k); l.push(await dentro(z, x, k)); } return { r, z, g, l: l as [Linea, Linea, Linea, ...Linea[]] }; }

test('spento: il gioco è quello di oggi, nessuna tabella, nessuna richiesta, il server rifiuta', async () => {
  accendiVillaggio(false, ['posta']);   // la posta è accesa dal 30/12/2026 e usa lo stesso archivio: qui si guarda ordini e aste da soli
  accendiPiazza(false); expect(JSON.parse((await import('node:fs')).readFileSync('dati/commercio.json', 'utf8'))).toMatchObject({ ordini: { accesi: false }, aste: { accese: false } }); const { r, l } = await piazza(['Aria']); prepara('Aria', 1000, [cosa()]);
  for (const azione of ['aste', 'ordini', 'mie', 'metti', 'ordina', 'ritira']) expect(await di(l[0]!, { azione, casella: 0, prezzo: 10, cosa: 'scheggia_mistica', quanti: 1 })).toMatchObject({ ok: false, motivo: 'non_valida' }); expect(aurei('Aria')).toBe(1000); expect(borsa('Aria')[0]).toBeTruthy();
  const t = (r.MERCATO.getByName('tutto') as unknown as { sql(t: string): { name: string }[] }).sql("SELECT name FROM sqlite_master WHERE type = 'table'").map((x) => x.name).sort(); expect(t).toEqual(['banco', 'merce', 'vendita']); expect(detti(l[0]!)).toEqual([]);
});

test('con la posta accesa e il resto spento: ordini e aste restano chiusi e nel loro archivio non entra niente', async () => {
  accendiPiazza(false); const { r, l } = await piazza(['Aria']); prepara('Aria', 1000, [cosa()]);
  for (const azione of ['aste', 'ordini', 'mie', 'metti', 'ordina', 'ritira']) expect(await di(l[0]!, { azione, casella: 0, prezzo: 10, cosa: 'scheggia_mistica', quanti: 1 })).toMatchObject({ ok: false, motivo: 'non_valida' }); expect(aurei('Aria')).toBe(1000); expect(borsa('Aria')[0]).toBeTruthy(); expect(detti(l[0]!)).toEqual([]);
  const m = r.MERCATO.getByName('tutto') as unknown as { sql(t: string): unknown[] }; for (const t of ['asta', 'ordine', 'cassa', 'pratica', 'novita', 'offerente']) expect(m.sql('SELECT * FROM ' + t), t).toEqual([]);
});

test('spente dopo essere state usate: niente di nuovo, ma ognuno riprende il suo', async () => {
  const { r, l: [a, b, c] } = await piazza(); prepara('Aria', 30_000); prepara('Boro', 0, [schegge(80), cosa()]); prepara('Ciro', 0);
  await di(a, { azione: 'ordina', cosa: 'scheggia_mistica', quanti: 50, prezzo: 400 }); const o = (await elenco<PaginaOrdini>(b, 'ordini')).righe[0]!; await di(b, { azione: 'vendi', n: o.n, casella: 180, quanti: 10, prezzo: 400 });
  const casella = borsa('Boro').findIndex((x) => x && x.id !== 'scheggia_mistica'); expect(await di(b, { azione: 'metti', casella, prezzo: 1000 })).toMatchObject({ ok: true });
  accendiPiazza(false); try {
    expect(await di(a, { azione: 'ritira' })).toMatchObject({ ok: false, motivo: 'non_valida' }); apriRitiro();
    for (const azione of ['aste', 'ordini', 'metti', 'ordina', 'vendi', 'offri']) expect(await di(a, { azione, n: o.n, casella: 0, prezzo: 400, cosa: 'scheggia_mistica', quanti: 1 })).toMatchObject({ ok: false, motivo: 'non_valida' });
    expect(await di(a, { azione: 'ritira' })).toMatchObject({ ok: true, dati: { cose: 1, restano: 0 } }); expect(ha('Aria', 'scheggia_mistica')).toBe(10);
    const m = await elenco<MiaPiazza>(a, 'mie'); expect(await di(a, { azione: 'annulla', n: m.ordini[0]!.n })).toMatchObject({ ok: true, dati: { aurei: 16_000 } }); expect(aurei('Aria')).toBe(26_000);
    const n = (await elenco<MiaPiazza>(b, 'mie')).aste[0]!.n; expect(await di(b, { azione: 'lascia', n })).toMatchObject({ ok: true }); expect(borsa('Boro').filter((x) => x && x.id !== 'scheggia_mistica')).toHaveLength(1);
    expect(await di(c, { azione: 'ritira' })).toMatchObject({ ok: false, motivo: 'aste.niente_da_ritirare' }); await respira(2500); expect(conta(r)).toMatchObject({ tutto: 30_000, pile: { scheggia_mistica: 80 } });
  } finally { apriRitiro(false); }
});

test('ordine: gli Aurei escono subito, chi ha le Schegge vende all’istante, il resto si annulla', async () => {
  const { r, l: [a, b, c] } = await piazza(); prepara('Aria', 30_000); prepara('Boro', 0, [schegge(80)]); prepara('Ciro', 0, [schegge(5)]);
  expect(await di(a, { azione: 'ordina', cosa: 'scheggia_mistica', quanti: 50, prezzo: 400 })).toMatchObject({ ok: true }); expect(aurei('Aria')).toBe(10_000);
  const p = await elenco<PaginaOrdini>(b, 'ordini'); expect(p.righe).toMatchObject([{ cosa: 'scheggia_mistica', di: 'Aria', prezzo: 400, restano: 50, tutti: 50, resta: 72 * 3600 }]); const o = p.righe[0]!;
  expect(await di(c, { azione: 'vendi', n: o.n, casella: 180, quanti: 5, prezzo: 399 })).toMatchObject({ ok: false, motivo: 'bancarella.prezzo_cambiato' }); expect(ha('Ciro', 'scheggia_mistica')).toBe(5);
  expect(await di(c, { azione: 'vendi', n: o.n, casella: 180, quanti: 5, prezzo: 400 })).toMatchObject({ ok: true, dati: { quanti: 5, aurei: 1900 } }); expect(aurei('Ciro')).toBe(1900); expect(detti(a)).toEqual([{ che: 'ordine', id: 'scheggia_mistica', piu: 0, quanti: 5, n: 2000 }]);
  expect(await di(b, { azione: 'vendi', n: o.n, casella: 180, quanti: 80, prezzo: 400 })).toMatchObject({ ok: true, dati: { quanti: 45, aurei: 17_100 } }); expect(ha('Boro', 'scheggia_mistica')).toBe(35); expect(detti(a).at(-1)).toMatchObject({ che: 'ordine_finito', quanti: 50 });
  expect(await di(b, { azione: 'vendi', n: o.n, casella: 180, quanti: 1, prezzo: 400 })).toMatchObject({ ok: false, motivo: 'aste.ordine_finito' }); expect(ha('Boro', 'scheggia_mistica')).toBe(35);
  expect(await di(a, { azione: 'ritira' })).toMatchObject({ ok: true, dati: { aurei: 0, cose: 1, restano: 0 } }); expect(ha('Aria', 'scheggia_mistica')).toBe(50); expect(await elenco<ValorePiazza>(a, 'valore', { cosa: 'scheggia_mistica' })).toMatchObject({ medio: 400, venduti: 50 });
  expect(await di(a, { azione: 'ordina', cosa: 'zanna_di_lupo', quanti: 10, prezzo: 500 })).toMatchObject({ ok: true }); expect(aurei('Aria')).toBe(5000); const m = await elenco<MiaPiazza>(a, 'mie'); expect(await di(a, { azione: 'annulla', n: m.ordini[0]!.n })).toMatchObject({ ok: true, dati: { aurei: 5000 } }); expect(aurei('Aria')).toBe(10_000);
  await respira(2500); expect(conta(r)).toMatchObject({ tutto: 30_000, tasse: 1000, pile: { scheggia_mistica: 85 } });
});

test('ordine: niente spade, niente più di quello che si ha, mai con sé stessi, dieci a testa; i Cuori dal livello chiesto', async () => {
  const { r, g, l: [a, b] } = await piazza(['Aria', 'Boro']); prepara('Aria', 10_000, [schegge(20)]); prepara('Boro', 0, [cosa('cuore_di_pietra', { quanti: 3, livello: 10 }), cosa('cuore_di_pietra', { quanti: 2, livello: 20 })]);
  for (const [c, motivo] of [[{ cosa: 'spada_10', quanti: 1, prezzo: 10 }, 'non_valida'], [{ cosa: 'non_esiste', quanti: 1, prezzo: 10 }, 'non_valida'], [{ cosa: 'scheggia_mistica', quanti: 100, prezzo: 101 }, 'aurei'], [{ cosa: 'scheggia_mistica', quanti: 9999, prezzo: 2 ** 40 }, 'non_valida']] as const) expect(await di(a, { azione: 'ordina', ...c })).toMatchObject({ ok: false, motivo }); expect(aurei('Aria')).toBe(10_000);
  await di(a, { azione: 'ordina', cosa: 'scheggia_mistica', quanti: 5, prezzo: 10 }); await di(a, { azione: 'ordina', cosa: 'cuore_di_pietra', quanti: 5, prezzo: 100, livelloMin: 15 }); const p = await elenco<PaginaOrdini>(a, 'ordini', { ordine: 'nuove' }), [cuori, sch] = p.righe; expect(cuori).toMatchObject({ da: 15, mio: true });
  expect(await di(a, { azione: 'vendi', n: sch!.n, casella: 180, quanti: 5, prezzo: 10 })).toMatchObject({ ok: false, motivo: 'aste.tuo_ordine' }); expect(ha('Aria', 'scheggia_mistica')).toBe(20);
  expect(await di(b, { azione: 'vendi', n: cuori!.n, casella: 180, prezzo: 100 })).toMatchObject({ ok: false, motivo: 'aste.non_questo' }); expect(await di(b, { azione: 'vendi', n: cuori!.n, casella: 181, prezzo: 100 })).toMatchObject({ ok: true, dati: { quanti: 2 } }); expect(ha('Boro', 'cuore_di_pietra')).toBe(3);
  for (let i = 0; i < 8; i++) expect(await di(a, { azione: 'ordina', cosa: 'zanna_di_lupo', quanti: 1, prezzo: 1 })).toMatchObject({ ok: true }); expect(await di(a, { azione: 'ordina', cosa: 'zanna_di_lupo', quanti: 1, prezzo: 1 })).toMatchObject({ ok: false, motivo: 'aste.troppi_ordini', dati: { n: 10 } });
  // un altro personaggio dello stesso conto non vende a sé stesso
  a.cade(CHIUSURA.esco); await respira(500); const a2 = await dentro(r.zone.get(P1)!, 'Arianna', g[0]!); prepara('Arianna', 0, [schegge(5)]); expect(await di(a2, { azione: 'vendi', n: sch!.n, casella: 180, prezzo: 10 })).toMatchObject({ ok: false, motivo: 'aste.tuo_conto' }); expect(ha('Arianna', 'scheggia_mistica')).toBe(5);
});

test('asta: partenza, rilancio del 5%, chi è superato riha tutto e lo sa, si vince a scadenza, la tassa è di chi vende', async () => {
  const { r, l: [a, b, c] } = await piazza(), spada = cosa('spada_10', { piu: 4, rarita: 'raro', incisioni: [{ tipo: 'critico %', valore: 5 }] }); prepara('Aria', 0, [spada]); prepara('Boro', 5000); prepara('Ciro', 5000);
  expect(await di(a, { azione: 'metti', casella: 0, prezzo: 1000, subito: 1000 })).toMatchObject({ ok: false, motivo: 'aste.subito_basso' }); expect(await di(a, { azione: 'metti', casella: 0, prezzo: 1000 })).toMatchObject({ ok: true }); expect(dove('Aria', spada.uid)).toBe(-1);
  const [x] = (await elenco<PaginaAste>(b, 'aste', { tipo: 'arma', piuMin: 4, incisioni: [{ tipo: 'critico %', valore: 5 }] })).righe; expect(x).toMatchObject({ di: 'Aria', offerta: 0, minima: 1000, offerte: 0, resta: 86_400 }); expect(x!.oggetto).toEqual(spada); expect((await elenco<PaginaAste>(b, 'aste', { incisioni: [{ tipo: 'critico %', valore: 6 }] })).righe).toEqual([]);
  expect(await di(a, { azione: 'offri', n: x!.n, prezzo: 1000 })).toMatchObject({ ok: false, motivo: 'aurei' }); expect(await di(b, { azione: 'offri', n: x!.n, prezzo: 999 })).toMatchObject({ ok: false, motivo: 'aste.poco', dati: { n: 1000 } }); expect(aurei('Boro')).toBe(5000);
  expect(await di(b, { azione: 'offri', n: x!.n, prezzo: 1000 })).toMatchObject({ ok: true }); expect(aurei('Boro')).toBe(4000); expect(await di(b, { azione: 'offri', n: x!.n, prezzo: 2000 })).toMatchObject({ ok: false, motivo: 'aste.gia_primo' }); expect(await di(a, { azione: 'lascia', n: x!.n })).toMatchObject({ ok: false, motivo: 'aste.ha_offerte' });
  expect(await di(c, { azione: 'offri', n: x!.n, prezzo: 1049 })).toMatchObject({ ok: false, motivo: 'aste.poco', dati: { n: 1050 } }); expect(await di(c, { azione: 'offri', n: x!.n, prezzo: 1050 })).toMatchObject({ ok: true }); expect(detti(b)).toEqual([{ che: 'superato', id: 'spada_10', piu: 4, quanti: 1, n: 1000 }]);
  const m = await elenco<MiaPiazza>(b, 'mie'); expect(m).toMatchObject({ offerte: [{ io: 'superato', minima: offertaMinima(1050, 1000) }], cassa: { aurei: 1000, cose: [] }, novita: [{ che: 'superato' }] }); expect(await di(b, { azione: 'ritira' })).toMatchObject({ ok: true, dati: { aurei: 1000 } }); expect(aurei('Boro')).toBe(5000); expect(await di(b, { azione: 'ritira' })).toMatchObject({ ok: false, motivo: 'aste.niente_da_ritirare' });
  tra(24 * ORA - 61_000); await respira(10_000); tra(61_000); await respira(1500); expect(await di(b, { azione: 'offri', n: x!.n, prezzo: 3000 })).toMatchObject({ ok: false, motivo: 'aste.finita' }); await respira(1000); expect(aurei('Boro')).toBe(5000); expect(detti(c)).toMatchObject([{ che: 'vinta', id: 'spada_10', n: 1050 }]); expect(detti(a)).toMatchObject([{ che: 'venduta', n: 1050 - 53 }]);
  expect(await di(c, { azione: 'ritira' })).toMatchObject({ ok: true }); expect(borsa('Ciro').find((o) => o?.uid === spada.uid)).toEqual(spada); expect(await di(a, { azione: 'ritira' })).toMatchObject({ ok: true, dati: { aurei: 997 } }); await respira(2500); const k = conta(r); expect(k).toMatchObject({ tutto: 10_000, tasse: 53 }); expect(k.pezzi.get(spada.uid)).toEqual(['Ciro']);
});

test('rilancio negli ultimi istanti: cinque minuti in più, finché nessuno rilancia; compra subito chiude e dà il resto', async () => {
  const { l: [a, b, c] } = await piazza(), s1 = cosa('spada_10'), s2 = cosa('arco_10'); prepara('Aria', 0, [s1, s2]); prepara('Boro', 100_000); prepara('Ciro', 100_000);
  await di(a, { azione: 'metti', casella: 0, prezzo: 1000 }); await di(a, { azione: 'metti', casella: 15, prezzo: 1000, subito: 3000 }); const p = await elenco<PaginaAste>(b, 'aste', { ordine: 'nuove' }), [y, x] = p.righe as [PaginaAste['righe'][0], PaginaAste['righe'][0]]; expect(y.subito).toBe(3000);
  await di(b, { azione: 'offri', n: y.n, prezzo: 1000 }); expect(await di(c, { azione: 'offri', n: y.n, prezzo: 9000 })).toMatchObject({ ok: true, dati: { comprata: true, aurei: 3000 } }); expect(aurei('Ciro')).toBe(97_000); expect(dove('Ciro', s2.uid)).toBeGreaterThanOrEqual(0); expect(detti(b)).toMatchObject([{ che: 'superato', n: 1000 }]);
  tra(24 * ORA - 60_000); expect(await di(b, { azione: 'offri', n: x.n, prezzo: 1000 })).toMatchObject({ ok: true, dati: { allungata: 300 } }); tra(4 * 60_000); expect(await di(c, { azione: 'offri', n: x.n, prezzo: 1050 })).toMatchObject({ ok: true, dati: { allungata: 300 } }); expect((await elenco<PaginaAste>(b, 'aste')).righe[0]).toMatchObject({ io: 'superato', offerte: 2 });
  tra(5 * 60_000); expect((await elenco<PaginaAste>(b, 'aste')).righe).toEqual([]); expect((await elenco<MiaPiazza>(c, 'mie')).cassa.cose).toMatchObject([{ uid: s1.uid }]);
});

test('chi è già primo può comprare subito: paga la differenza, la sua offerta gli torna', async () => {
  const { l: [a, b] } = await piazza(), x = cosa('spada_10'); prepara('Aria', 0, [x]); prepara('Boro', 10_000); await di(a, { azione: 'metti', casella: 0, prezzo: 1000, subito: 3000 }); const { n } = (await elenco<PaginaAste>(b, 'aste')).righe[0]!;
  await di(b, { azione: 'offri', n, prezzo: 1000 }); expect(await di(b, { azione: 'offri', n, prezzo: 2000 })).toMatchObject({ ok: false, motivo: 'aste.gia_primo' }); expect(aurei('Boro')).toBe(9000);
  expect(await di(b, { azione: 'offri', n, prezzo: 3000 })).toMatchObject({ ok: true, dati: { comprata: true } }); expect(aurei('Boro')).toBe(7000); expect(dove('Boro', x.uid)).toBeGreaterThanOrEqual(0); expect((await elenco<MiaPiazza>(a, 'mie')).cassa.aurei).toBe(2850); expect(detti(b)).toEqual([]);
});
test('due che rilanciano nello stesso istante: uno solo è primo, l’altro non perde niente', async () => {
  const { r, l: [a, b, c] } = await piazza(); prepara('Aria', 0, [cosa('spada_10')]); prepara('Boro', 5000); prepara('Ciro', 5000); await di(a, { azione: 'metti', casella: 0, prezzo: 1000 }); const [x] = (await elenco<PaginaAste>(b, 'aste')).righe;
  const [u, d] = await Promise.all([di(b, { azione: 'offri', n: x!.n, prezzo: 1000 }), di(c, { azione: 'offri', n: x!.n, prezzo: 1000 })]); expect([u!.ok, d!.ok].sort()).toEqual([false, true]); expect([aurei('Boro'), aurei('Ciro')].sort()).toEqual([4000, 5000]); await respira(2500); expect(conta(r).tutto).toBe(10_000);
  // e lo stesso clic due volte conta una volta: la chiave è la stessa
  const libero = u!.ok ? c : b; for (let i = 0; i < 2; i++) libero.invia({ t: 'aste', op: 'doppio', azione: 'offri', n: x!.n, prezzo: 1050 } as Comando); await respira(2500); expect(conta(r).tutto).toBe(10_000); expect((await elenco<PaginaAste>(a, 'aste')).righe[0]).toMatchObject({ offerta: 1050, offerte: 2, io: 'mia' });
});

test('scade mentre non c’è nessuno e il server riparte: chi entra trova tutto e lo sa', async () => {
  const { r, z, g, l: [a, b] } = await piazza(['Aria', 'Boro']), spada = cosa('spada_10'); prepara('Aria', 5000, [spada, cosa('arco_10')]); prepara('Boro', 5000);
  await di(a, { azione: 'metti', casella: 0, prezzo: 1000 }); await di(a, { azione: 'metti', casella: 15, prezzo: 1000 }); await di(a, { azione: 'ordina', cosa: 'zanna_di_lupo', quanti: 10, prezzo: 100 }); const x = (await elenco<PaginaAste>(b, 'aste')).righe[0]!; await di(b, { azione: 'offri', n: x.n, prezzo: 1200 }); a.cade(CHIUSURA.esco); b.cade(CHIUSURA.esco); await respira(1000); expect(z.rapporto()).toMatchObject({ accesa: false });
  // l'oggetto del mercato riparte da capo: la memoria è persa, resta solo quello che è scritto
  const spazio = r.env.MERCATO as { m: Map<string, { ctx: unknown }> }, vecchio = spazio.m.get('tutto')!, { Mercato } = await import('./mercato.ts'); spazio.m.set('tutto', new Mercato(vecchio.ctx as never, r.env as never) as never);
  tra(73 * ORA); const b2 = await dentro(r.cade(P1), 'Boro', g[1]!); expect(detti(b2)).toMatchObject([{ che: 'vinta', n: 1200 }, { che: 'aspettano_cose', cose: 1 }]); const a2 = await dentro(r.zone.get(P1)!, 'Aria', g[0]!); expect(detti(a2)).toMatchObject([{ che: 'mentre_via', quante: 3 }, { che: 'aspettano', n: 1140 + 1000, cose: 1 }]);
  await di(b2, { azione: 'ritira' }); await di(a2, { azione: 'ritira' }); expect(dove('Boro', spada.uid)).toBeGreaterThanOrEqual(0); expect(aurei('Aria')).toBe(4000 + 2140); await respira(2500); expect(conta(r)).toMatchObject({ tutto: 10_000, tasse: 60 });
  // già detto: rientrando non si ripete
  a2.cade(CHIUSURA.esco); await respira(500); expect(detti(await dentro(r.zone.get(P1)!, 'Aria', g[0]!))).toEqual([]);
});

test('la sveglia: chi gioca sa di aver vinto anche se nessuno guarda le aste, e i risvegli sono pochi', async () => {
  const { r, l: [a, b] } = await piazza(['Aria', 'Boro']); const m = r.MERCATO.getByName('tutto') as unknown as { alarm(): Promise<void> }, sveglie = vi.spyOn(m, 'alarm'); prepara('Aria', 0, [cosa('spada_10'), cosa('arco_10'), cosa('elmo_10')]); prepara('Boro', 5000);
  DATI.commercio.aste.ore = 0.02; try { for (const casella of [0, 15, 30]) await di(a, { azione: 'metti', casella, prezzo: 100 }); const p = await elenco<PaginaAste>(b, 'aste'); expect(await di(b, { azione: 'offri', n: p.righe[0]!.n, prezzo: 100 })).toMatchObject({ ok: true, dati: { allungata: 300 } }); await respira(7 * 60_000); } finally { DATI.commercio.aste.ore = 24; }
  expect(detti(b)).toMatchObject([{ che: 'vinta' }]); expect(detti(a).map((x) => x.che).sort()).toEqual(['invenduta', 'invenduta', 'venduta']); expect(sveglie.mock.calls.length).toBeLessThanOrEqual(3);
}, 60_000);

test('zaino pieno: quello che non ci sta resta al sicuro, e si ritira dopo', async () => {
  const { r, l: [a, b] } = await piazza(['Aria', 'Boro']), s = cosa('spada_10'); prepara('Aria', 0, [s]); prepara('Boro', 5000); await di(a, { azione: 'metti', casella: 0, prezzo: 1000 }); const [x] = (await elenco<PaginaAste>(b, 'aste')).righe; await di(b, { azione: 'offri', n: x!.n, prezzo: 1000 }); tra(24 * ORA);
  const piena = () => { for (let i = 0; i < 180; i++) borsa('Boro')[i] = cosa('collana_1', { uid: 'peso-' + i }); }; piena(); expect(await di(b, { azione: 'ritira' })).toMatchObject({ ok: false, motivo: 'borsa_piena' }); expect((await elenco<MiaPiazza>(b, 'mie')).cassa.cose).toHaveLength(1);
  for (let i = 0; i < 15; i++) borsa('Boro')[i] = null; expect(await di(b, { azione: 'ritira' })).toMatchObject({ ok: true, dati: { cose: 1, restano: 0 } }); expect(dove('Boro', s.uid)).toBe(0);
  // un ordine che riempie più pile di quante ce ne stiano: se ne ritira una parte
  const st = eroe('Boro').g!.stato; st.aurei = 100_000; for (let i = CASELLE; i < CASELLE + PILE_SACCA - 1; i++) st.borsa[i] = cosa('zanna_di_lupo', { quanti: 200, livello: 1, uid: 'zan-' + i }); prepara('Aria', 0, [schegge(200), schegge(200), schegge(50)]);
  await di(b, { azione: 'ordina', cosa: 'scheggia_mistica', quanti: 450, prezzo: 1 }); const [q] = (await elenco<PaginaOrdini>(a, 'ordini')).righe; for (const casella of [180, 181, 182]) expect(await di(a, { azione: 'vendi', n: q!.n, casella, prezzo: 1 })).toMatchObject({ ok: true });
  expect(await di(b, { azione: 'ritira' })).toMatchObject({ ok: true, dati: { cose: 1, restano: 2 } }); expect(ha('Boro', 'scheggia_mistica')).toBe(200); await respira(2500); expect(conta(r).pile.scheggia_mistica).toBe(450);
});

test('la linea cade a metà, il canale muore, la risposta si perde: o è fatto o torna tutto, una volta sola', async () => {
  for (const punto of ['pratica', 'pratica:risposta'] as const) for (const modo of ['errore', 'cade'] as const) {
    let guasto = false, r: Regno; const x0 = await piazza(['Aria', 'Boro'], { rete: (che) => { if (!guasto || che !== punto) return; guasto = false; if (modo === 'cade') { r.cade(P1); return new Promise<void>(() => {}); } throw new Error('rete'); } }); r = x0.r; const [a, b] = x0.l, s = cosa('spada_10'); prepara('Aria', 0, [s]); prepara('Boro', 5000); await respira(1500);
    await di(a, { azione: 'metti', casella: 0, prezzo: 1000 }); const [x] = (await elenco<PaginaAste>(b, 'aste')).righe; await respira(1500); guasto = true; b.invia({ t: 'aste', op: 'rotta', azione: 'offri', n: x!.n, prezzo: 1000 } as Comando); await respira(300);
    let l = b; if (modo === 'cade') { await respira(200); l = await dentro(r.zone.get(P1)!, 'Boro', x0.g[1]!); } await respira(6500); const fatta = punto === 'pratica:risposta', dopo = r.MERCATO.getByName('tutto') as unknown as { sql(t: string): { offerta: number; offerte: number }[] };
    expect([punto, modo, aurei('Boro'), dopo.sql('SELECT offerta, offerte FROM asta')[0]]).toEqual([punto, modo, fatta ? 4000 : 5000, { offerta: fatta ? 1000 : 0, offerte: fatta ? 1 : 0 }]); expect(conta(r).tutto).toBe(5000); expect(l.eventi.filter((e) => e.t === 'esito' && e.op === 'rotta' && e.ok === fatta).length).toBe(1); vi.clearAllTimers();
  }
}, 60_000);

test('due regni trattano solo a Porto Franco; il nome cambia e le cose lo seguono', async () => {
  const { r, l: [a, b] } = await piazza(['Aria', 'Boro']); prepara('Aria', 5000, [cosa('spada_10')]); await di(a, { azione: 'metti', casella: 0, prezzo: 1000 }); await di(a, { azione: 'ordina', cosa: 'zanna_di_lupo', quanti: 1, prezzo: 10 }); expect((await elenco<PaginaAste>(b, 'aste')).righe).toHaveLength(1);
  const m = r.MERCATO.getByName('tutto') as unknown as { piazza(c: object, q: object): Promise<PaginaAste>; pratica(c: object, q: object, a: boolean): Promise<EsitoPratica>; impegni(n: string): Promise<boolean>; rinomina(a: string, b: string): Promise<void>; saluta(n: string): Promise<{ aurei: number }> }, lui = (qui: string) => ({ nome: 'Ombra', regno: 'umbrar', conto: 'z', qui }), q = { t: 'aste', op: 'x', azione: 'aste' };
  expect((await m.piazza(lui('valle_lumeria'), q)).righe).toEqual([]); const [x] = (await m.piazza(lui('porto_franco'), q)).righe; expect(await m.pratica(lui('valle_lumeria'), { id: '1', n: 1, op: 'x', fa: { azione: 'offri', n: x!.n }, aurei: 1000 }, false)).toMatchObject({ ok: false, motivo: 'scambio.altro_regno' }); expect(await m.pratica(lui('porto_franco'), { id: '2', n: 2, op: 'x', fa: { azione: 'offri', n: x!.n }, aurei: 1000 }, false)).toMatchObject({ ok: true });
  expect(await m.pratica(lui('porto_franco'), { id: '1', n: 1, op: 'x', fa: { azione: 'ritira', prendi: [] } }, false)).toMatchObject({ ok: false, motivo: 'riprova' });   // una vecchia arrivata tardi
  expect([await m.impegni('Aria'), await m.impegni('Boro')]).toEqual([true, false]); await m.rinomina('Aria', 'Nuvola'); expect(await m.impegni('Aria')).toBe(false); tra(80 * ORA); expect(await m.saluta('Nuvola')).toMatchObject({ aurei: 950 + 10 });
});

test('migliaia di operazioni a caso, con guasti, cadute, uscite e ripartenze: ogni Aureo e ogni pezzo al suo posto', async () => {
  const dado = creaCaso(20261228), caso = () => dado.numero(), tiro = (k: number) => Math.floor(caso() * k), uno = <T>(l: readonly T[]) => l[tiro(l.length)]!, NOMI = ['Aria', 'Boro', 'Ciro', 'Dora', 'Elio', 'Fosca'], GIRI = 1200, ROTTI = 0.04; let guasti = 0, prove = 0, attivo = false;
  const x0 = await piazza(NOMI, { rete: (che) => { if (attivo && che.startsWith('pratica') && caso() < ROTTI) { guasti++; throw new Error('rete'); } } }), { r, g } = x0, linee = [...x0.l]; let inizio = 0; const pezzi = new Set<string>();
  NOMI.forEach((x) => { const s = Array.from({ length: 6 }, (_, i) => cosa(uno(['spada_10', 'arco_10', 'elmo_10', 'collana_10']), { piu: i })); s.forEach((o) => pezzi.add(o.uid)); prepara(x, 1_000_000, [...s, schegge(200), cosa('zanna_di_lupo', { quanti: 200, livello: 1 })]); inizio += 1_000_000; }); await respira(61_000);
  // l'elenco delle cose sta in caselle fisse: quelle impilabili dopo le altre
  const PILE = { scheggia_mistica: 1200, zanna_di_lupo: 1200 }, giusto = async (dove: string) => { await respira(8000); const k = conta(r); expect([dove, k.tutto, k.pile]).toEqual([dove, inizio, PILE]); expect(k.pezzi.size).toBe(pezzi.size); for (const [u, l] of k.pezzi) { expect(pezzi.has(u)).toBe(true); expect([dove, u, l.length]).toEqual([dove, u, 1]); } return k; };
  await giusto('inizio'); attivo = true; const fatte: Record<string, number> = {};
  for (let i = 0; i < GIRI; i++) {
    const gruppo = Array.from({ length: 1 + tiro(4) }, () => tiro(NOMI.length));   // da uno a quattro insieme, anche la stessa persona
    await Promise.all(gruppo.map(async (k) => {
      const l = linee[k]!, nome = NOMI[k]!, b = borsa(nome), q = r.MERCATO.getByName('tutto') as unknown as { sql<T>(t: string, ...v: unknown[]): T[] }, aste = q.sql<{ n: number; chi: string; offerta: number; partenza: number }>('SELECT n, chi, offerta, partenza FROM asta'), ordini = q.sql<{ n: number; chi: string; oggetto: string; prezzo: number }>('SELECT n, chi, oggetto, prezzo FROM ordine'), a = aste.length ? uno(aste) : null, o = ordini.length ? uno(ordini) : null, scelta = tiro(100); let c: object;
      if (scelta < 14) { const pieni = b.flatMap((y, j) => (y ? [j] : [])), prezzo = 100 + tiro(5000); c = { azione: 'metti', casella: uno(pieni.length ? pieni : [0]), quanti: 1, prezzo, ...(tiro(2) && { subito: prezzo + 1 + tiro(5000) }) }; }
      else if (scelta < 48) c = { azione: 'offri', n: a?.n ?? 1, prezzo: a ? offertaMinima(a.offerta, a.partenza) + tiro(3) * tiro(3000) - (tiro(8) ? 0 : 1) : 100 };
      else if (scelta < 58) c = { azione: 'ordina', cosa: uno(['scheggia_mistica', 'zanna_di_lupo']), quanti: 1 + tiro(80), prezzo: 1 + tiro(300) };
      else if (scelta < 80) { const j = b.findIndex((y) => y?.id === o?.oggetto); c = { azione: 'vendi', n: o?.n ?? 1, casella: Math.max(0, j), quanti: 1 + tiro(60), prezzo: o?.prezzo ?? 1 }; }
      else if (scelta < 92) c = { azione: 'ritira' }; else { const io = nome.toLowerCase(); c = scelta < 95 ? { azione: 'annulla', n: ordini.find((y) => y.chi === io)?.n ?? 1 } : { azione: 'lascia', n: aste.find((y) => y.chi === io && !y.offerta)?.n ?? 1 }; }
      prove++; const e = await di(l, c, 20); if (e?.ok) { const x = (c as { azione: string }).azione; fatte[x] = (fatte[x] ?? 0) + 1; }
    }));
    if (i % 7 === 3) tra(uno([60_000, ORA, 5 * ORA])); if (i % 40 === 20) { const k = tiro(NOMI.length); linee[k]!.cade(uno([CHIUSURA.esco, 1006])); await respira(300); linee[k] = await dentro(r.zone.get(P1)!, NOMI[k]!, g[k]!); }
    if (i % 100 === 60) { const z = r.cade(P1); await respira(200); for (let k = 0; k < NOMI.length; k++) linee[k] = await dentro(z, NOMI[k]!, g[k]!); }
    if (i % 200 === 199) { attivo = false; await giusto('giro ' + i); attivo = true; }
  }
  attivo = false; tra(100 * ORA); for (const l of linee) await di(l, { azione: 'ritira' }); const k = await giusto('fine'); expect(prove).toBeGreaterThan(2500); expect(guasti).toBeGreaterThan(30); for (const x of ['metti', 'offri', 'ordina', 'vendi', 'ritira', 'annulla', 'lascia']) expect(fatte[x] ?? 0, x).toBeGreaterThan(5); expect(k.tasse).toBeGreaterThan(0); if (process.env.RACCONTA) process.stdout.write(JSON.stringify({ prove, guasti, fatte, tasse: k.tasse }) + '\n');
}, 600_000);

/** le domande fatte all'archivio mentre gira `f`, e come le legge il database */
async function spia(r: Regno, f: () => Promise<unknown>) {
  const x = (r.MERCATO.getByName('tutto') as unknown as { ctx: { storage: { sql: { exec(t: string, ...v: unknown[]): { toArray(): { detail: string }[] } } } } }).ctx.storage.sql, vero = x.exec, l: string[] = []; x.exec = (t, ...v) => { l.push(t); return vero(t, ...v); }; try { await f(); } finally { x.exec = vero; }
  return { l, piani: l.filter((t) => /^(SELECT|UPDATE|DELETE)/.test(t)).map((t) => [t, vero('EXPLAIN QUERY PLAN ' + t, ...new Array(t.split('?').length - 1).fill(1)).toArray().map((y) => y.detail).join(' / ')] as const) };
}
test('un oggetto che cambia nome mentre è all’asta, o in cassa: si trova, si vince e si ritira col nome nuovo, e non ferma gli altri', async () => {
  const { r, l: [a, b] } = await piazza(), v = cosa('spada_10'), w = cosa('campana_10'), q = (t: string) => (r.MERCATO.getByName('tutto') as unknown as { sql(t: string): unknown[] }).sql(t); prepara('Aria', 0, [v, w, cosa('arco_10')]); prepara('Boro', 5000); for (const i of [0, 15, 30]) await di(a, { azione: 'metti', casella: i, prezzo: 1000 });
  const righe = (await elenco<PaginaAste>(b, 'aste', { ordine: 'nuove' })).righe; await di(b, { azione: 'offri', n: righe.find((x) => x.oggetto.uid === v.uid)!.n, prezzo: 1000 }); await di(a, { azione: 'lascia', n: righe.find((x) => x.oggetto.uid === w.uid)!.n }); prepara('Aria', 0, []);
  q(`UPDATE asta SET oggetto = 'lama_oscura_10', cosa = replace(cosa, '"spada_10"', '"lama_oscura_10"') WHERE oggetto = 'spada_10'`); q(`INSERT INTO cassa VALUES ('aria', '${w.uid}', 1, '${JSON.stringify({ ...w, id: 'bastone_10' })}')`); q(`INSERT INTO novita (chi, quando, che, di, id, piu, quanti, aurei) VALUES ('aria', 1, 'invenduta', 1, 'bastone_10', 0, 1, 0)`);
  expect((await elenco<PaginaAste>(b, 'aste')).righe.map((x) => x.oggetto.id).sort()).toEqual(['arco_10', 'spada_10']); expect((await elenco<MiaPiazza>(a, 'mie')).novita.map((x) => x.id)).toContain('campana_10');
  tra(24 * ORA + 60_000); await respira(200); expect((await elenco<MiaPiazza>(b, 'mie')).cassa.cose).toMatchObject([{ uid: v.uid, id: 'spada_10' }]); expect(await di(b, { azione: 'ritira' })).toMatchObject({ ok: true }); expect(borsa('Boro').find((o) => o?.uid === v.uid)?.id).toBe('spada_10'); expect(await di(a, { azione: 'ritira' })).toMatchObject({ ok: true, dati: { aurei: 950, cose: 2 } }); expect(borsa('Aria').find((o) => o?.uid === w.uid)?.id).toBe('campana_10');
}, 30_000);
test('consumi: il prezzo medio non si ricalcola a ogni ricerca, e una vendita si vede lo stesso', async () => {
  const { r, l: [a, b, c] } = await piazza(); prepara('Aria', 90_000); prepara('Boro', 0, [schegge(100)]); prepara('Ciro', 0, [schegge(100)]); await di(a, { azione: 'ordina', cosa: 'scheggia_mistica', quanti: 50, prezzo: 400 }); const n = (await elenco<PaginaOrdini>(b, 'ordini')).righe[0]!.n;
  const { l } = await spia(r, async () => { for (let i = 0; i < 5; i++) { await elenco(b, 'ordini'); await elenco(c, 'valore', { cosa: 'scheggia_mistica' }); } }); expect(l.filter((t) => /FROM vendita/.test(t)).length).toBeLessThanOrEqual(1);
  await di(b, { azione: 'vendi', n, casella: 180, quanti: 10, prezzo: 400 }); expect(await elenco<ValorePiazza>(a, 'valore', { cosa: 'scheggia_mistica' })).toMatchObject({ medio: 400, venduti: 10 }); await di(c, { azione: 'vendi', n, casella: 180, quanti: 5, prezzo: 400 }); expect(await elenco<ValorePiazza>(a, 'valore', { cosa: 'scheggia_mistica' })).toMatchObject({ medio: 400, venduti: 15 });
  tra(8 * 24 * ORA); await respira(200); expect(await elenco<ValorePiazza>(a, 'valore', { cosa: 'scheggia_mistica' })).toEqual({ venduti: 0 });   // dopo una settimana non conta più
}, 30_000);
test('consumi: con tante aste si leggono solo le righe che servono', async () => {
  const { r, l: [a] } = await piazza(['Aria']); prepara('Aria', 0, [cosa('spada_10')]); await di(a, { azione: 'metti', casella: 0, prezzo: 1000 }); const m = r.MERCATO.getByName('tutto');
  const { piani } = await spia(r, async () => { await elenco(a, 'aste'); await elenco(a, 'aste', { ordine: 'nuove' }); await elenco(a, 'aste', { id: ['spada_10', 'arco_10'] }); await elenco(a, 'mie'); tra(25 * ORA); await m.alarm(); });
  for (const [t, p] of piani) { if (/asta/.test(t) && !/ORDER BY n DESC/.test(t)) expect(p, t).not.toMatch(/SCAN (a|asta)\b(?!.*INDEX)/); if (/oggetto IN/.test(t)) expect(p).toMatch(/asta_oggetto/); }
}, 30_000);
