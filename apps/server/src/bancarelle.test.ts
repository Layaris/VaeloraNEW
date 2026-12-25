// Bancarelle e mercato sul server (docs/13.2): la roba e gli Aurei stanno sempre in un posto solo, anche se una zona si ferma nel momento peggiore.
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Comando, Evento, Oggetto, PaginaMercato } from '@vaelora/protocol';
import { CHIUSURA } from '@vaelora/sim/src/codifica/index.ts';
import { accese, cosa, dentro, linea, regno, respira, scritto, tra } from './banco-prova.ts';

type Linea = Awaited<ReturnType<typeof dentro>>;
const P1 = 'porto_franco/1', P2 = 'porto_franco/2', P3 = 'porto_franco/3', ORA = 3_600_000;
/** le prove partono sempre alle 10 di mattina in Italia: dalle 18 alle 19 c'è l'Ora del Mercante, che dimezza la tassa, e i conti cambierebbero da soli */ const MATTINA = Date.UTC(2026, 11, 26, 9);
beforeEach(() => { vi.setSystemTime(MATTINA); vi.spyOn(console, 'error').mockImplementation(() => {}); }); afterEach(() => { vi.restoreAllMocks(); });
/** il personaggio vivo, dovunque sia: l'ultima zona accesa che lo ha */
const eroe = (nome: string) => { for (const s of [...accese].reverse()) for (const g of s.mondo.giocatori.values()) if (g.nome === nome) return g; throw new Error('non c’è ' + nome); };
let n = 0;
function prepara(nome: string, aurei: number, cose: Oggetto[] = [], x = 0) { const e = eroe(nome), st = e.g!.stato, m = accese.find((s) => s.mondo.giocatori.get(e.id) === e)!.mondo; while (st.livello < 15) m.s.giocatore.esperienza(e, st.espPerSalire); st.borsa.fill(null); cose.forEach((o, i) => { st.borsa[i * 15] = o; }); st.aurei = aurei; e.x = x; e.z = 30; return e; }
const di = async (l: Linea, c: object, ms = 200) => { const op = `o${++n}`; l.invia({ op, ...c } as unknown as Comando); await respira(ms); return l.eventi.find((e): e is Extract<Evento, { t: 'esito' }> => e.t === 'esito' && e.op === op); };
const apri = (l: Linea, prezzi: number[], scritta = 'Spade') => di(l, { t: 'bancarella', azione: 'apri', scritta, banco: 0, colore: 0, merce: prezzi.map((prezzo, i) => ({ casella: i * 15, quanti: 1, prezzo })) });
const compra = (l: Linea, chi: number, o: Oggetto, prezzo: number) => di(l, { t: 'bancarella', azione: 'compra', chi, uid: o.uid, prezzo }), lontano = (l: Linea, da: string, o: Oggetto, prezzo: number, ms = 200) => di(l, { t: 'mercato', azione: 'compra', di: da, uid: o.uid, prezzo }, ms);
const banco = (s = accese.at(-1)!) => [...s.mondo.entita.values()].find((e) => e.modello.startsWith('bancarella'))?.id, ha = (nome: string, o: Oggetto) => eroe(nome).g!.stato.borsa.filter((x) => x?.uid === o.uid).length, aurei = (nome: string) => eroe(nome).g!.stato.aurei;
const cerca = async (l: Linea, c: object = {}) => { const r = await di(l, { t: 'mercato', azione: 'cerca', ...c }); expect(r).toMatchObject({ ok: true }); return r!.dati as PaginaMercato; };

/** due persone a Porto Franco, canale 1: Aria vende, Boro compra */
async function mercato(o: Parameters<typeof regno>[0] = {}, prezzi = [1000, 500]) {
  const r = regno({ mappe: true, ...o }), z = r.zona(P1), ga = await r.ospite(), gb = await r.ospite(), a = await dentro(z, 'Aria', ga), b = await dentro(z, 'Boro', gb), cose = prezzi.map(() => cosa()); prepara('Aria', 0, cose); prepara('Boro', 10_000, [], 2); await respira(2500);
  expect(await apri(a, prezzi)).toMatchObject({ ok: true }); return { r, z, ga, gb, a, b, cose };
}

test('si apre e si vende: tutto scritto subito, compratore e bancarella insieme, e la vendita nel registro', async () => {
  const { r, z, gb, b, cose } = await mercato(), [o, altro] = cose as [Oggetto, Oggetto]; expect(z.rapporto().bancarelle).toBe(1); expect(scritto(r).dove).toEqual(new Map([[o.uid, ['banco di Aria']], [altro.uid, ['banco di Aria']]])); expect(eroe('Aria').g!.stato.bancarella!.canale).toBe(1);
  expect(await compra(b, banco()!, o, 1000)).toMatchObject({ ok: true }); const s = scritto(r); expect(s.dove.get(o.uid)).toEqual(['Boro']); expect(s.soldi).toBe(10_000 - 50); expect(s.vendite).toMatchObject([{ da: 'Aria', a: 'Boro', uid: o.uid, prezzo: 1000, tassa: 50, commissione: 0 }]); expect(aurei('Aria')).toBe(950);
  expect((await r.conto(gb).movimenti(1))[0]!.perche).toContain('bancarella:Aria'); expect(await r.conto(gb).controlla()).toEqual([]);
});

test('guasto a metà della vendita: o tutto o niente, a chi vende e a chi compra', async () => {
  let rotto = ''; const { r, ga, gb, b, cose } = await mercato({ guasta: (k) => { if (rotto && k.includes(rotto)) throw new Error('rete'); } }), o = cose[0]!;
  rotto = 'boro'; expect(await compra(b, banco()!, o, 1000)).toMatchObject({ ok: true }); expect(r.diari.get(P1)!.length).toBeGreaterThan(0);                    // la bancarella è scritta, Boro non ancora: qui la zona cade
  rotto = ''; const z2 = r.cade(P1); await respira(200); accese.length = 0; await dentro(z2, 'Boro', gb); await dentro(z2, 'Aria', ga); expect([ha('Boro', o), aurei('Boro'), aurei('Aria')]).toEqual([1, 9000, 950]); expect(eroe('Aria').g!.stato.bancarella!.merce).toHaveLength(1);
  await respira(2000); const s = scritto(r); expect(s.dove.get(o.uid)).toEqual(['Boro']); expect(s.soldi).toBe(9950);
});

test('guasto subito dopo aver aperto: la roba è sul banco, non anche in borsa', async () => {
  let rotto = ''; const r = regno({ mappe: true, guasta: (k) => { if (rotto && k.includes(rotto)) throw new Error('rete'); } }), z = r.zona(P1), ga = await r.ospite(), a = await dentro(z, 'Aria', ga), o = cosa(); prepara('Aria', 0, [o]); await respira(61_000);
  rotto = 'aria'; expect(await apri(a, [700])).toMatchObject({ ok: true }); rotto = ''; const z2 = r.cade(P1); await respira(200); accese.length = 0; await dentro(z2, 'Aria', ga); expect(ha('Aria', o)).toBe(0); expect(eroe('Aria').g!.stato.bancarella!.merce).toHaveLength(1); expect(banco()).toBeTruthy(); await respira(2000); expect(scritto(r).dove.get(o.uid)).toEqual(['banco di Aria']);
});

test('il padrone se ne va e il canale si spegne: la bancarella torna al suo posto, si vende, e lui trova gli Aurei', async () => {
  const { r, z, ga, gb, a, b, cose } = await mercato(), o = cose[0]!; a.cade(CHIUSURA.esco); b.cade(CHIUSURA.esco); await respira(500); expect(z.rapporto()).toMatchObject({ accesa: false, bancarelle: 1 });
  const b2 = await dentro(z, 'Boro', gb); Object.assign(eroe('Boro'), { x: 2, z: 30 }); expect(await compra(b2, banco()!, o, 1000)).toMatchObject({ ok: true }); expect(scritto(r).dove.get(o.uid)).toEqual(['Boro']);
  b2.cade(CHIUSURA.esco); await respira(500); const z2 = r.cade(P1), a2 = await dentro(z2, 'Aria', ga); expect(aurei('Aria')).toBe(950); expect(a2.eventi).toContainEqual({ t: 'annuncio', chiave: 'bancarella.mentre_non_ceri', valori: { n: 950 } }); expect(z2.rapporto().bancarelle).toBe(1);
  await respira(1500); expect(scritto(r).soldi).toBe(9950); expect(await di(a2, { t: 'bancarella', azione: 'chiudi' })).toMatchObject({ ok: true }); expect(z2.rapporto().bancarelle).toBe(0); expect(ha('Aria', cose[1]!)).toBe(1); expect(scritto(r).dove.get(cose[1]!.uid)).toEqual(['Aria']);
});

test('dopo 24 ore chiude anche a mondo spento: la roba è del padrone, una volta sola, qui o in un altro canale', async () => {
  for (const dove of [P1, P2]) {
    const { r, z, ga, a, b, cose } = await mercato(); a.cade(CHIUSURA.esco); b.cade(CHIUSURA.esco); await respira(500); tra(25 * ORA); expect(z.rapporto().bancarelle).toBe(0);
    accese.length = 0; void linea(r.zone.get(dove) ?? r.zona(dove)).entra('Aria', ga); await respira(4000); const st = eroe('Aria').g!.stato.bancarella!; expect(st.finoA).toBe(0); expect(st.merce.map((v) => v.oggetto.uid).sort()).toEqual(cose.map((o) => o.uid).sort());
    await respira(1500); const s = scritto(r); expect(s.dove.size).toBe(2); for (const d of s.dove.values()) expect(d).toEqual(['banco di Aria']); expect(r.fogli.get(P1)!.has('banco/aria')).toBe(false);
  }
});

test('il padrone gioca in un altro canale: vede le vendite subito, non può toccare la roba, e quando chiude gli arriva', async () => {
  const { r, ga, b, cose } = await mercato(), [o, altro] = cose as [Oggetto, Oggetto], z2 = r.zona(P2), a2 = linea(z2); void a2.entra('Aria', ga); await respira(4000); const sua = () => eroe('Aria').g!.stato.bancarella!; expect(sua().merce).toHaveLength(2);
  expect(await compra(b, banco(accese[0])!, o, 1000)).toMatchObject({ ok: true }); expect(sua()).toMatchObject({ incasso: 950 }); expect(sua().merce).toHaveLength(1); expect(aurei('Aria')).toBe(0);
  for (const azione of ['chiudi', 'togli', 'amplia']) expect(await di(a2, { t: 'bancarella', azione, uid: altro.uid })).toMatchObject({ ok: false, motivo: 'bancarella.altrove' });
  // le ore finiscono mentre gioca là: il canale 1 lo dice al 2, e solo allora la roba cambia posto
  const banchetto = accese[0]!.mondo.s.bancarelle!; expect(banchetto.aperta('Aria')).toBeTruthy(); tra(24 * ORA); const passi = accese[0]!; const quando = JSON.parse(r.fogli.get(P1)!.get('banco/aria')!.testo!).stato.finoA; const vuota = () => { for (const e of [...passi.mondo.entita.values()]) if (e.tipo === 'mostro' || e.tipo === 'pietra') passi.mondo.togli(e.id, 'uscito'); };   // ventiquattro ore vere di passi: qui contano le bancarelle, non i trecento mostri della Valle
  for (let k = 0; passi.mondo.adesso() < quando; k++) { if (k % 200 === 0) vuota(); passi.passo(); }
  await respira(1500); expect(sua().finoA).toBe(0); expect(aurei('Aria')).toBe(950); expect(await di(a2, { t: 'bancarella', azione: 'chiudi' })).toMatchObject({ ok: true }); expect(ha('Aria', altro)).toBe(1); await respira(1500); const s = scritto(r); expect(s.dove.get(altro.uid)).toEqual(['Aria']); expect(s.soldi).toBe(9950); expect(r.fogli.get(P1)!.has('banco/aria')).toBe(false);
}, 240_000);

test('l’altro canale non risponde mentre il padrone entra: niente roba da prendere finché non risponde, e poi una volta sola', async () => {
  let muta = false; const { r, ga, a, b, cose } = await mercato({ rete: (che) => { if (muta && che === 'banco') throw new Error('rete'); } }); a.cade(CHIUSURA.esco); b.cade(CHIUSURA.esco); await respira(500); tra(25 * ORA);
  muta = true; const a2 = await dentro(r.zona(P2), 'Aria', ga); await respira(4000); expect(eroe('Aria').g!.stato.bancarella).toBeUndefined(); expect(await apri(a2, [])).toMatchObject({ ok: false, motivo: 'bancarella.altrove' });
  muta = false; await respira(6000); expect(eroe('Aria').g!.stato.bancarella!.merce).toHaveLength(2); await respira(1500); for (const o of cose) expect(scritto(r).dove.get(o.uid)).toEqual(['banco di Aria']);
});

test('ricerca: filtri veri, prezzo medio di 7 giorni, due regni solo a Porto Franco, niente fuori città', async () => {
  const { r, z, a, b, cose } = await mercato(), gc = await r.ospite(), c = await dentro(z, 'Ciro', gc), bella = cosa('spada_10', { piu: 4, incisioni: [{ tipo: 'critico %', valore: 5 }] }), zanne = cosa('zanna_di_lupo', { quanti: 10, livello: 1 }); prepara('Ciro', 5000, [bella, zanne], 8);
  expect(await di(c, { t: 'bancarella', azione: 'apri', scritta: 'Ciro', banco: 0, colore: 1, merce: [{ casella: 0, quanti: 1, prezzo: 4000 }, { casella: 15, quanti: 10, prezzo: 100 }] })).toMatchObject({ ok: true });
  const uid = async (f: object) => (await cerca(b, f)).righe.map((x) => x.oggetto.uid); expect(await uid({})).toEqual([zanne.uid, cose[1]!.uid, cose[0]!.uid, bella.uid]); expect(await uid({ ordine: 'prezzo_giu' })).toEqual([bella.uid, cose[0]!.uid, cose[1]!.uid, zanne.uid]);
  expect(await uid({ id: ['spada_10'] })).toEqual([bella.uid]); expect(await uid({ id: [] })).toEqual([]); expect(await uid({ tipo: 'materiale' })).toEqual([zanne.uid]); expect(await uid({ livelloMin: 10 })).toEqual([bella.uid]); expect(await uid({ piuMin: 4, piuMax: 4 })).toEqual([bella.uid]); expect(await uid({ prezzoMin: 500, prezzoMax: 1000 })).toEqual([cose[1]!.uid, cose[0]!.uid]);
  expect(await uid({ incisioni: [{ tipo: 'critico %', valore: 5 }] })).toEqual([bella.uid]); expect(await uid({ incisioni: [{ tipo: 'critico %', valore: 5.1 }] })).toEqual([]); expect(await uid({ incisioni: [{ tipo: "x' OR 1=1 --", valore: 0 }] })).toEqual([]);
  // prezzo medio: di un pezzo, solo quello che è stato venduto, solo gli ultimi 7 giorni
  expect((await cerca(b)).righe.every((x) => x.medio === undefined)).toBe(true); expect(await compra(b, banco()!, cose[0]!, 1000)).toMatchObject({ ok: true }); expect((await cerca(b, { id: ['spada_5'] })).righe).toMatchObject([{ di: 'Aria', prezzo: 500, medio: 1000, mappa: 'porto_franco', canale: 1 }]);
  expect(a.chiuso).toBeNull(); const m = r.MERCATO.getByName('tutto'), base = { t: 'mercato', op: 'x', azione: 'cerca' } as const; expect((await m.cerca(base, 'umbrar', 'porto_franco')).righe).toHaveLength(3); expect((await m.cerca(base, 'umbrar', 'colline_aurelia')).righe).toHaveLength(0); expect((await m.cerca(base, 'solenne', 'colline_aurelia')).righe).toHaveLength(3);
  tra(6 * 24 * ORA); expect((m as unknown as { medio(o: Oggetto): number | null }).medio(cose[1]!)).toBe(1000); tra(2 * 24 * ORA); expect((m as unknown as { medio(o: Oggetto): number | null }).medio(cose[1]!)).toBeNull(); expect((await m.cerca(base, 'solenne', 'porto_franco')).righe).toEqual([]);   // e le bancarelle finite non si vedono più
  const gd = await r.ospite(), v = await dentro(r.zona(), 'Dina', gd); expect((await di(v, { t: 'mercato', azione: 'cerca' }))?.ok).toBe(true);   // dal Borgo sì, da una mappa senza città no
  const ge = await r.ospite(), d = await dentro(r.zona('terre_brace/1'), 'Elio', ge); expect(await di(d, { t: 'mercato', azione: 'cerca' })).toMatchObject({ ok: false, motivo: 'mercato.non_qui' }); expect(await di(d, { t: 'mercato', azione: 'compra', di: 'Aria', uid: 'x', prezzo: 1 })).toMatchObject({ ok: false, motivo: 'mercato.non_qui' });
});

test('comprare da lontano: +2%, la roba arriva, il padrone guadagna uguale, anche col suo canale spento', async () => {
  for (const spento of [false, true]) {
    const { r, z, gb, a, b, cose } = await mercato(), o = cose[0]!; b.cade(CHIUSURA.esco); if (spento) a.cade(CHIUSURA.esco); await respira(500); expect(z.rapporto().accesa).toBe(!spento); const l = linea(r.zona(P2)); void l.entra('Boro', gb); await respira(4000);
    expect((await cerca(l)).righe.map((x) => x.oggetto.uid)).toContain(o.uid); expect(await lontano(l, 'Aria', o, 999)).toMatchObject({ ok: false, motivo: 'bancarella.prezzo_cambiato' }); eroe('Boro').g!.stato.aurei = 1019; expect(await lontano(l, 'Aria', o, 1000)).toMatchObject({ ok: false, motivo: 'aurei' }); eroe('Boro').g!.stato.aurei = 10_000; await respira(61_000);
    expect(await lontano(l, 'Aria', o, 1000)).toMatchObject({ ok: true, dati: { id: 'spada_5', aurei: 1020 } }); expect([ha('Boro', o), aurei('Boro')]).toEqual([1, 8980]); expect(await lontano(l, 'Aria', o, 1000)).toMatchObject({ ok: false, motivo: 'bancarella.venduto' }); await respira(1500);
    const s = scritto(r); expect(s.dove.get(o.uid)).toEqual(['Boro']); expect(s.soldi).toBe(10_000 - 50 - 20); expect(s.vendite).toMatchObject([{ da: 'Aria', a: 'Boro', tassa: 50, commissione: 20 }]); expect(z.rapporto().accesa).toBe(!spento); expect([...r.fogli.get(P1)!.keys()].filter((k) => !k.startsWith('banco'))).toEqual([]); expect(await r.conto(gb).controlla()).toEqual([]);
  }
});

test('da lontano con un guasto in ogni punto: o la roba o gli Aurei indietro, mai tutti e due e mai nessuno', async () => {
  for (const [dove, chi] of [['ordine', P2], ['ordine:risposta', P2], ['ordine', P1], ['ordine:risposta', P1], ['ordine', ''], ['ordine:risposta', ''], ['ordineChiuso', P2], ['ordineChiuso', '']] as const) {
    let arma = false; const { r, gb, b, cose } = await mercato({ rete: (che) => { if (!arma || che !== dove) return; arma = false; if (chi) r.cade(chi); throw new Error('rete'); } }), o = cose[0]!; b.cade(CHIUSURA.esco); await respira(500); const l = linea(r.zona(P2)); void l.entra('Boro', gb); await respira(61_000);
    arma = true; void lontano(l, 'Aria', o, 1000); await respira(500); expect(arma, dove).toBe(false); accese.splice(0, accese.length, ...accese.filter((s) => s.mondo.giocatori.size)); if (chi === P2) { accese.length = 0; await dentro(r.zone.get(P2)!, 'Boro', gb); } await respira(12_000);
    const s = scritto(r), sua = s.dove.get(o.uid)!; expect(sua, `${dove} ${chi}`).toHaveLength(1); expect(s.soldi, `${dove} ${chi}`).toBe(10_000 - s.usciti); expect([ha('Boro', o), aurei('Boro')], `${dove} ${chi}`).toEqual(sua[0] === 'Boro' ? [1, 8980] : [0, 10_000]); expect(s.vendite).toHaveLength(sua[0] === 'Boro' ? 1 : 0);
  }
}, 60_000);

test('borsa piena all’ultimo: la roba pagata aspetta scritta, e arriva appena c’è posto', async () => { for (const rientra of [false, true]) {
  let riempi = false; const { r, gb, b, cose } = await mercato({ rete: (che) => { if (riempi && che === 'ordine') { const bo = eroe('Boro').g!.stato.borsa; for (let i = 0; i < bo.length; i++) if (!bo[i]) bo[i] = cosa('scheggia_mistica', { uid: 'pieno-' + i, livello: 1000 + i }); } } }), o = cose[0]!; b.cade(CHIUSURA.esco); await respira(500); let l = linea(r.zona(P2)); void l.entra('Boro', gb); await respira(4000);
  riempi = true; expect(await lontano(l, 'Aria', o, 1000)).toMatchObject({ ok: true, dati: { attende: true, aurei: 1020 } }); riempi = false; expect(ha('Boro', o)).toBe(0); expect(scritto(r).dove.get(o.uid)).toEqual(['in arrivo a Boro']); expect(await lontano(l, 'Aria', cose[1]!, 500)).toMatchObject({ ok: false, motivo: 'mercato.aspetta' });
  if (rientra) { l.cade(CHIUSURA.esco); await respira(500); accese.length = 0; l = await dentro(r.zone.get(P2)!, 'Boro', gb); } else eroe('Boro').g!.stato.borsa.fill(null);
  await respira(6000); expect(ha('Boro', o)).toBe(1); expect(l.eventi).toContainEqual({ t: 'annuncio', chiave: 'mercato.arrivata' }); await respira(1500); const s = scritto(r); expect(s.dove.get(o.uid)).toEqual(['Boro']); expect(s.soldi).toBe(10_000 - s.usciti); }
});

test('due comprano la stessa cosa nello stesso momento, da qui e da lontano: la ha uno solo e paga uno solo', async () => {
  const { r, b, cose } = await mercato(), o = cose[0]!, g3 = await r.ospite(), g4 = await r.ospite(), c = await dentro(r.zona(P2), 'Ciro', g3); prepara('Ciro', 10_000); const d = await dentro(r.zona(P3), 'Dina', g4); prepara('Dina', 10_000); await respira(61_000);
  const e = await Promise.all([lontano(c, 'Aria', o, 1000), lontano(d, 'Aria', o, 1000), compra(b, banco(accese[0])!, o, 1000)]); expect(e.filter((x) => x?.ok)).toHaveLength(1); await respira(6000); const s = scritto(r); expect(s.dove.get(o.uid)).toHaveLength(1); expect(s.soldi).toBe(30_000 - s.usciti); expect(s.vendite).toHaveLength(1);
});

test('il cartello segue le regole della chat: niente caratteri che ingannano, chi è in silenzio non apre, si può segnalare', async () => {
  const r = regno({ mappe: true }), z = r.zona(P1), ga = await r.ospite(), a = await dentro(z, 'Aria', ga), b = await dentro(z, 'Boro', await r.ospite()); prepara('Aria', 0, [cosa()]); prepara('Boro', 0, [], 2); await respira(2500);
  await r.conto(ga).sanziona('ora', 'insulti'); expect(await apri(a, [100])).toMatchObject({ ok: false, motivo: 'bancarella.muto' }); await r.conto(ga).perdona(); expect(await apri(a, [100], 'Sp\u202eade\u200b belle')).toMatchObject({ ok: true }); expect(eroe('Aria').g!.stato.bancarella!.scritta).toBe('Spade belle');
  b.invia({ t: 'interagisci', id: banco()! }); await respira(300); expect(await di(b, { t: 'segnala', nome: 'Aria', perche: 'insulti' })).toMatchObject({ ok: true }); expect(r.segnalazioni.at(-1)!.messaggi).toEqual([{ da: 'Aria', testo: 'Spade belle', canale: 'bancarella' }]);
});

test('chi ha bloccato il padrone non legge il cartello, da subito e finché lo tiene bloccato; gli altri sì', async () => {
  const r = regno({ mappe: true }), z = r.zona(P1), ga = await r.ospite(), gb = await r.ospite(), a = await dentro(z, 'Aria', ga), b = await dentro(z, 'Boro', gb), c = await dentro(z, 'Ciro', await r.ospite()); prepara('Aria', 0, [cosa()]); prepara('Boro', 0, [], 2); prepara('Ciro', 0, [], 3); await respira(2500);
  const letto = (l: Linea) => l.eventi.flatMap((e) => (e.t === 'appare' && e.e.modello.startsWith('bancarella') ? [e.e.nome] : [])).at(-1), aperto = async (l: Linea) => { l.eventi.length = 0; l.invia({ t: 'interagisci', id: banco()! }); await respira(300); return l.eventi.find((e): e is Extract<Evento, { t: 'bancarella' }> => e.t === 'bancarella'); };
  await apri(a, [100], 'Brutte parole'); await respira(300); expect([letto(b), letto(c)]).toEqual(['Brutte parole', 'Brutte parole']);
  expect(await di(b, { t: 'ignora', nome: 'Aria', si: true })).toMatchObject({ ok: true }); expect([letto(b), letto(c)]).toEqual(['bancarella.titolo', 'Brutte parole']); expect(await aperto(b)).toMatchObject({ scritta: 'bancarella.titolo', di: 'Aria', merce: [{ prezzo: 100 }] }); expect(await aperto(c)).toMatchObject({ scritta: 'Brutte parole' });
  b.cade(CHIUSURA.esco); await respira(300); const b2 = await dentro(z, 'Boro', gb); await respira(500); expect(letto(b2)).toBe('bancarella.titolo'); expect(JSON.stringify(b2.eventi)).not.toContain('Brutte');
  expect(await di(b2, { t: 'ignora', nome: 'Aria', si: false })).toMatchObject({ ok: true }); expect(letto(b2)).toBe('Brutte parole');
});

test('tra gli amici "bancarella aperta" si vede anche da un altro canale: quando il padrone esce, entrando dopo, se la sua zona cade, e sparisce quando finisce', async () => {
  const r = regno({ mappe: true }), z = r.zona(P1), ga = await r.ospite(), gb = await r.ospite(), a = await dentro(z, 'Aria', ga), b0 = await dentro(z, 'Boro', gb); prepara('Aria', 0, [cosa()]); prepara('Boro', 0, [], 2); await respira(2500);
  a.invia({ t: 'amico', azione: 'chiedi', nome: 'Boro' }); await respira(200); b0.invia({ t: 'amico', azione: 'accetta', chi: eroe('Aria').id }); await respira(300);
  const vede = (l: Linea) => l.eventi.flatMap((e) => (e.t === 'amici' && e.amici ? [e.amici] : [])).at(-1)?.find((x) => x.nome === 'Aria'), di2 = { stato: 'bancarella', mappa: 'porto_franco', canale: 1 };
  b0.cade(CHIUSURA.esco); await respira(300); const b = linea(r.zona(P2)); void b.entra('Boro', gb); await respira(4000); expect(await apri(a, [100])).toMatchObject({ ok: true }); expect(vede(b)).toMatchObject({ stato: 'collegato', canale: 1 });
  a.cade(CHIUSURA.esco); await respira(500); expect(vede(b)).toMatchObject(di2); expect(vede(b)).not.toHaveProperty('x');
  // chi entra dopo lo chiede all'archivio
  await respira(61_000); b.cade(CHIUSURA.esco); await respira(500); const b2 = linea(r.zona(P3)); void b2.entra('Boro', gb); await respira(4500); expect(b2.chiuso).toBeNull(); expect(vede(b2)).toMatchObject(di2);
  // il padrone torna in un altro canale: è collegato; la sua zona cade: resta la bancarella
  const a2 = linea(r.zona(P2)); void a2.entra('Aria', ga); await respira(4500); expect(a2.chiuso).toBeNull(); expect(vede(b2)).toMatchObject({ stato: 'collegato', canale: 2 }); r.cade(P2); for (let i = 0; i < 5; i++) { tra(61_000); await respira(500); } expect(vede(b2)).toMatchObject(di2);
  // dopo 24 ore è finita anche se il padrone non c'è
  for (let i = 0; i < 3; i++) { tra(9 * ORA); await respira(2000); } tra(61_000); await respira(1000); expect(vede(b2)?.stato).toBe('scollegato');
}, 30_000);

/** Mescola tutto a caso: vendite da vicino e da lontano, aperture, chiusure, cambi di canale, uscite, reti rotte, zone che cadono. Alla fine si conta. */
test.each(process.env.SEMI ? Array.from({ length: +process.env.SEMI }, (_, i) => 100 + i) : [1, 2, 3, 4])('mille cose a caso con i guasti, seme %i: nessun oggetto doppio o perso, gli Aurei tornano', async (seme) => {
  let s = seme * 7919; const caso = (k: number) => { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 1013904223) | 0; return ((s ^ (s >>> 13)) >>> 0) % k; };
  const nomi = ['Aria', 'Boro', 'Ciro', 'Dina']; let chi: { nome: string; g: string; l: Linea | null; z: string }[] = [], guai = false; const guasto = () => { if (guai && caso(6) === 0) throw new Error('rete'); }, cade = () => { const p = [P1, P2, P3][caso(3)]!; r.cade(p); for (const c of chi) if (c.z === p) c.l = null; }, r = regno({ mappe: true, guasta: guasto, rete: () => { guasto(); if (guai && caso(25) === 0) cade(); } }); for (const p of [P1, P2, P3]) r.zona(p);
  chi = await Promise.all(nomi.map(async (nome) => ({ nome, g: await r.ospite(), l: null, z: '' }))); const tutte: Oggetto[] = [];
  const entra = async (c: (typeof chi)[number], z: string, ms = 3600) => { c.z = z; c.l = linea(r.zone.get(z)!); void c.l.entra(c.nome, c.g); await respira(ms); }, vivo = (nome: string) => { try { return eroe(nome); } catch { return null; } };
  for (const [i, c] of chi.entries()) { await entra(c, P1, 300); const l = [cosa(), cosa(), cosa()]; tutte.push(...l); prepara(c.nome, 5000, l, i * 5); } await respira(61_000); guai = true; vi.spyOn(console, 'error').mockImplementation(() => {});
  for (let giro = 0; giro < (process.env.GIRI ? +process.env.GIRI : 45); giro++) {
    const c = chi[caso(4)]!, e = vivo(c.nome), l = c.l; if (!l || l.chiuso || !e) { await entra(c, [P1, P2, P3][caso(3)]!); continue; } e.z = 30; e.x = nomi.indexOf(c.nome) * 5; const pieni = e.g!.stato.borsa.flatMap((o, i) => (o ? [i] : []));
    switch (caso(9)) {
      case 0: case 1: if (pieni.length) void di(l, { t: 'bancarella', azione: 'apri', scritta: 'Roba', banco: 0, colore: 0, merce: pieni.map((casella) => ({ casella, quanti: 1, prezzo: 100 + caso(300) })) }, 0); break;
      case 2: case 3: case 4: { const p = r.MERCATO.getByName('tutto'), q = await p.cerca({ t: 'mercato', op: 'x', azione: 'cerca' }, 'solenne', 'porto_franco'), v = q.righe[caso(Math.max(1, q.righe.length))]; if (v) void lontano(l, v.di, v.oggetto, v.prezzo, 0); break; }
      case 5: { const m = accese.find((x) => x.mondo.giocatori.get(e.id) === e)!, b = [...m.mondo.entita.values()].find((x) => x.modello.startsWith('bancarella')), st = b && chi.map((x) => vivo(x.nome)?.g!.stato.bancarella).find((x) => x?.x === b.x && x.merce.length); if (b && st) { e.x = b.x + 1; void di(l, { t: 'bancarella', azione: 'compra', chi: b.id, uid: st.merce[0]!.oggetto.uid, prezzo: st.merce[0]!.prezzo }, 0); } break; }
      case 6: void di(l, { t: 'bancarella', azione: 'chiudi' }, 0); break; case 7: l.cade(caso(2) ? CHIUSURA.esco : 1006); c.l = null; break; case 8: if (caso(2)) cade(); break;
    }
    await respira([0, 100, 300, 4000][caso(4)]!);
  }
  // la rete torna, tutti rientrano, si aspetta che ogni cosa a metà finisca
  guai = false; for (const p of [P1, P2, P3]) r.cade(p); await respira(300); accese.length = 0; tra(120_000); for (const c of chi) await entra(c, P1); await respira(70_000); const fine = scritto(r);
  if (process.env.CONTA) process.stderr.write(JSON.stringify({ seme, vendite: fine.vendite.length, lontano: fine.vendite.filter((v) => v.commissione).length, banchi: [...fine.dove.values()].flat().filter((d) => d.startsWith('banco')).length }) + '\n');
  for (const o of tutte) expect(fine.dove.get(o.uid), `${o.uid} (seme ${seme})`).toHaveLength(1); expect(fine.soldi, `Aurei (seme ${seme})`).toBe(20_000 - fine.usciti); for (const c of chi) expect(await r.conto(c.g).controlla()).toEqual([]);
}, 600_000);
