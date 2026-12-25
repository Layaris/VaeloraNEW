// Pesca, miniera, erbe e cucina (docs/14), con i numeri veri del gioco (dati/mestieri.json).
import { describe, expect, it } from 'vitest';
import { accesi, ANELLO, aureiDiCaccia, CATALOGO, costoGioiello, creaCaso, dovePesce, MESTIERI, muoviLenza, nellaZona, SALE, scarto, voceCatalogo } from '@vaelora/shared';
import veri from '../../../../dati/mestieri.json' with { type: 'json' };
import type { Comando, Entita, Evento } from '../nucleo.ts';
import { banco, type Banco } from '../mondo/banco.ts';

type Ev = Extract<Evento, { t: 'mestiere' }>;
const LUOGHI = {
  acque: [{ x: 0, z: 0, ambiente: 'lago' }], vene: [{ cosa: 'rame', x: 60, z: 0, raggio: 10, quante: 1 }, { cosa: 'ferro_nero', x: 90, z: 0, raggio: 10, quante: 1 }], erbe: [{ cosa: 'salvia_del_borgo', x: 0, z: 60, raggio: 8, quante: 3 }],
  falo: [{ x: 0, z: -40 }], png: [{ id: 'pescatore', x: 5, z: 0, dir: 0 }, { id: 'minatore', x: 60, z: 20, dir: 0 }, { id: 'gioielliere', x: 60, z: 30, dir: 0 }],
};
let nOp = 0;
const vuoto = (e: Entita) => { e.g!.stato.borsa.fill(null); return e; };
const quanti = (e: Entita, id: string) => e.g!.stato.borsa.reduce((s, o) => s + (o?.id === id ? o.quanti : 0), 0);
const miei = (b: Banco, e: Entita) => b.eventi.filter((k) => k.ev.t === 'mestiere' && (k.a as { solo?: number }).solo === e.id).map((k) => k.ev as Ev);
const fai = (b: Banco, e: Entita, c: Omit<Extract<Comando, { t: 'mestiere' }>, 't'>) => { b.sim.comando(e.id, { t: 'mestiere', ...c }); return miei(b, e).at(-1); };
const lavora = (b: Banco, e: Entita, c: Omit<Extract<Comando, { t: 'lavoro' }>, 't' | 'op'>) => { b.sim.comando(e.id, { t: 'lavoro', op: 'l' + ++nOp, ...c }); return b.tipo('esito').at(-1) as Extract<Evento, { t: 'esito' }>; };
const regala = (b: Banco, e: Entita, id: string, n: number) => b.m.s.oggetti.dai(e, b.m.s.oggetti.crea(id, { quanti: n }));
const cerca = (b: Banco, modello: string) => [...b.m.entita.values()].find((e) => e.modello === modello);
const vai = (e: Entita, x: number, z: number) => { e.x = x; e.z = z; };
/** pesca come una mano vera: vede il pesce con un ritardo e sbaglia un po' */
const mano = creaCaso(77);
function pesca(b: Banco, e: Entita, ritardo: number, trema = 0.2): Ev['fine'] {
  fai(b, e, { fai: 'lancia' });
  for (let k = 0; k < 20 * 40; k++) {
    const v = miei(b, e).at(-1)!; if (v.fine) return v.fine; if (v.pesca!.fase === 'abbocca') fai(b, e, { fai: 'tira', verso: 0 });
    else if (v.pesca!.fase === 'lotta' && k % 3 === 0) fai(b, e, { fai: 'tira', verso: dovePesce(v.pesca!.guizzi!, Math.max(0, b.m.ora - v.pesca!.da - ritardo)) + mano.tra(-trema, trema) }); b.avanza(0.05);
  }
  throw new Error('la pesca non finisce');
}

it('i mestieri sono accesi, e un numero che manca ne spegne uno solo', () => {
  expect(Object.keys(MESTIERI).sort()).toEqual(['cucina', 'erbe', 'miniera', 'pesca']); expect(CATALOGO.has('trota_di_lumeria')).toBe(true);
  expect(Object.keys(accesi({ ...veri, pesca: { ...veri.pesca, attesa: null }, cucina: { ...veri.cucina, ricette: [] } })).sort()).toEqual(['erbe', 'miniera']);
  // dove la mappa non ha i luoghi non succede niente
  const b = banco({ png: LUOGHI.png }), e = b.giocatore(0, 0, 30); expect([...b.m.entita.values()].filter((x) => x.tipo === 'png').length).toBe(3); expect(fai(b, e, { fai: 'lancia' })!.fine!.motivo).toBe('lontano');
});

describe('il giro dei mestieri', () => {
  it('i dati stanno insieme: ingredienti, esche e gradi esistono, e valgono le regole scritte in docs/14', () => {
    const { pesca: p, miniera: v, erbe: h, cucina: k } = MESTIERI, ids = new Set([...p!.pesci, ...h!.erbe].map((x) => x.id)); expect([p!.dalLivello, v!.dalLivello, h!.dalLivello, k!.dalLivello, k!.minuti]).toEqual([10, 20, 15, 15, 30]); expect(p!.secondi).toEqual([6, 10]); expect([v!.colpi, v!.precisiPerIlDoppio]).toEqual([5, 5]);
    for (const x of p!.pesci) { expect(p!.esche.some((q) => q.id === x.esca), x.id).toBe(true); expect(x.canna).toBeLessThanOrEqual(p!.canna.length); } for (const r of k!.ricette) for (const i of r.ingredienti) expect(ids.has(i), i).toBe(true);
  });
  it('la canna si compra dal Pescatore dal livello 10 e si migliora solo dopo aver pescato', () => {
    const b = banco(LUOGHI), e = vuoto(b.giocatore(3, 0, 9)); e.g!.stato.aurei = 3000; expect(lavora(b, e, { fai: 'attrezzo', cosa: 'canna' }).motivo).toBe('livello'); e.g!.stato.livello = 10; expect(fai(b, e, { fai: 'lancia' })!.fine!.motivo).toBe('mestiere.senza_canna');
    expect(lavora(b, e, { fai: 'attrezzo', cosa: 'canna' })).toMatchObject({ ok: true, dati: { attrezzo: 'canna', grado: 1, costo: 500 } }); expect(e.g!.stato.aurei).toBe(2500); expect(lavora(b, e, { fai: 'attrezzo', cosa: 'canna' }).motivo).toBe('mestiere.poca_pratica');
    e.g!.stato.mestieri!.pescati = 50; expect(lavora(b, e, { fai: 'attrezzo', cosa: 'canna' }).ok).toBe(true); expect(e.g!.stato.mestieri!.canna).toBe(2); vai(e, 40, 0); expect(lavora(b, e, { fai: 'attrezzo', cosa: 'canna' }).motivo).toBe('lontano');
  });
  it('conta la mano: chi segue il pesce lo prende quasi sempre, chi non fa niente quasi mai, e la canna non c\'entra', () => {
    const prova = (ritardo: number, trema: number, pesce?: string) => { const tutti = MESTIERI.pesca!.pesci; if (pesce) MESTIERI.pesca!.pesci = tutti.filter((x) => x.id === pesce); const b = banco(LUOGHI, 3), e = vuoto(b.giocatore(2, 0, 30)); e.g!.stato.mestieri = { canna: 5, piccone: 0, pescati: 0, scavati: 0, record: {}, ricette: [] }; let presi = 0; for (let k = 0; k < 60; k++) if (pesca(b, e, ritardo, trema)?.preso) presi++; expect(e.g!.stato.mestieri.pescati).toBe(presi); MESTIERI.pesca!.pesci = tutti; return Math.round((presi / 60) * 100) / 100; };
    if (process.env.MISURE) console.table(Object.fromEntries(MESTIERI.pesca!.pesci.map((x) => [x.id, { bravo: prova(0.2, 0.2, x.id), medio: prova(0.4, 0.4, x.id), lento: prova(0.7, 0.6, x.id), fermo: prova(99, 0, x.id) }])));
    const bravo = prova(0.2, 0.2), fermo = prova(99, 0); expect(bravo).toBeGreaterThan(0.9); expect(fermo).toBeLessThan(0.25);
  });
  it('tirare prima che abbocchi, muoversi o essere colpiti fa perdere il pesce; l\'esca si consuma', () => {
    const b = banco(LUOGHI), e = vuoto(b.giocatore(2, 0, 20)); e.g!.stato.mestieri = { canna: 1, piccone: 0, pescati: 0, scavati: 0, record: {}, ricette: [] }; regala(b, e, 'verme_di_terra', 3);
    expect(fai(b, e, { fai: 'lancia', cosa: 'grillo_verde' })!.fine!.motivo).toBe('mestiere.senza_esca'); fai(b, e, { fai: 'lancia', cosa: 'verme_di_terra' }); expect(quanti(e, 'verme_di_terra')).toBe(2); expect(fai(b, e, { fai: 'tira', verso: 1 })!.fine!.motivo).toBe('mestiere.troppo_presto');
    fai(b, e, { fai: 'lancia' }); e.x += 1; b.avanza(0.1); expect(miei(b, e).at(-1)!.fine!.motivo).toBe('mestiere.interrotto'); expect(fai(b, e, { fai: 'lancia' })!.fa).toBe('pesca'); expect(fai(b, e, { fai: 'smetti' })!.fa).toBe(null); vai(e, 30, 0); expect(fai(b, e, { fai: 'lancia' })!.fine!.motivo).toBe('lontano');
  });
  it('il pesce va in borsa con la sua misura, il record resta', () => {
    const b = banco(LUOGHI, 5), e = vuoto(b.giocatore(2, 0, 20)); e.g!.stato.mestieri = { canna: 1, piccone: 0, pescati: 0, scavati: 0, record: {}, ricette: [] }; const massimi: Record<string, number> = {}; let n = 0;
    for (let k = 0; k < 25; k++) { const p = pesca(b, e, 0.1)?.preso; if (!p) continue; n++; const d = MESTIERI.pesca!.pesci.find((x) => x.id === p.cosa)!; expect(p.cm).toBeGreaterThanOrEqual(d.cm[0]); expect(p.cm).toBeLessThanOrEqual(d.cm[1]); expect(!!p.record).toBe(p.cm! > (massimi[p.cosa] ?? 0)); massimi[p.cosa] = Math.max(massimi[p.cosa] ?? 0, p.cm!); }
    expect(e.g!.stato.mestieri.record).toEqual(massimi); expect(e.g!.stato.borsa.reduce((s, o) => s + (o?.quanti ?? 0), 0)).toBe(n); const s = b.sim.salva(e.id)!; expect(s.stato.mestieri!.record).toEqual(massimi);
  });
  it('miniera: cinque colpi precisi danno il doppio; la vena è di tutti, ognuno una volta, poi ricompare altrove nella zona', () => {
    const b = banco(LUOGHI, 9), vena = cerca(b, 'vena_rame')!, due = ['Uno', 'Due'].map((n, i) => { const e = vuoto(b.giocatore(vena.x + 1, vena.z + i, 20, n)); e.g!.stato.mestieri = { canna: 0, piccone: 1, pescati: 0, scavati: 0, record: {}, ricette: [] }; return e; });
    const scava = (e: Entita, sbaglia: number) => { b.sim.comando(e.id, { t: 'interagisci', id: vena.id }); for (let k = 0; k < 5; k++) { const s = miei(b, e).at(-1)!.scavo!; b.avanza(0.2); fai(b, e, { fai: 'colpo', n: s.n, x: k < sbaglia ? s.x + 0.5 : s.x, y: s.y }); } return miei(b, e).at(-1)!.fine!; };
    expect(scava(due[0]!, 0).preso).toEqual({ cosa: 'rame', quanti: 10, doppio: true }); expect(scava(due[1]!, 1).preso).toEqual({ cosa: 'rame', quanti: 5 }); expect(quanti(due[0]!, 'rame')).toBe(10);
    b.sim.comando(due[0]!.id, { t: 'interagisci', id: vena.id }); expect(miei(b, due[0]!).at(-1)!.fine!.motivo).toBe('mestiere.gia_presa'); b.avanza(61); expect(cerca(b, 'vena_rame')).toBeUndefined(); b.avanza(121); const nuova = cerca(b, 'vena_rame')!; expect(nuova.id).not.toBe(vena.id); expect(Math.hypot(nuova.x - 60, nuova.z)).toBeLessThanOrEqual(10);
    const ferro = cerca(b, 'vena_ferro_nero')!; vai(due[0]!, ferro.x, ferro.z); b.sim.comando(due[0]!.id, { t: 'interagisci', id: ferro.id }); expect(miei(b, due[0]!).at(-1)!.fine!.motivo).toBe('mestiere.piccone_debole');
  });
  it('chi non colpisce mai non prende niente; il Gioielliere raffina senza mai fallire', () => {
    const b = banco(LUOGHI), v = cerca(b, 'vena_rame')!, e = vuoto(b.giocatore(v.x, v.z, 25)); e.g!.stato.mestieri = { canna: 0, piccone: 1, pescati: 0, scavati: 0, record: {}, ricette: [] }; b.sim.comando(e.id, { t: 'interagisci', id: v.id }); b.avanza(12); expect(miei(b, e).at(-1)!.fine!.motivo).toBe('mestiere.fermo'); expect(quanti(e, 'rame')).toBe(0);
    regala(b, e, 'rame', 12); e.g!.stato.aurei = 1000; vai(e, 60, 30); expect(lavora(b, e, { fai: 'raffina', cosa: 'rame', n: 3 }).motivo).toBe('materiali'); expect(lavora(b, e, { fai: 'raffina', cosa: 'rame', n: 2 }).ok).toBe(true); expect([quanti(e, 'rame'), quanti(e, 'rame_lavorato'), e.g!.stato.aurei]).toEqual([2, 2, 1000 - 2 * Math.round(voceCatalogo('rame_lavorato').prezzo * 0.2)]);
  });
  it('il Gioielliere fabbrica l\'Anello del Giuramento: minerali fissi, Aurei secondo il livello, in tutto trenta minuti di caccia', () => {
    const g = MESTIERI.miniera!.gioielli.find((x) => x.id === ANELLO)!, valore = Object.entries(g.materiali).reduce((s, [id, n]) => s + voceCatalogo(id).prezzo * n, 0);
    for (const lv of [20, 30, 50, 100]) { expect(costoGioiello(g, lv) + valore).toBe(aureiDiCaccia(30, lv)); expect(costoGioiello(g, lv)).toBeGreaterThan(0); } expect(costoGioiello(g, 1)).toBe(costoGioiello(g, 20));
    const b = banco(LUOGHI), e = vuoto(b.giocatore(60, 30, 19)), st = e.g!.stato, costo = costoGioiello(g, 20), fa = (cosa = ANELLO) => lavora(b, e, { fai: 'gioiello', cosa }); st.aurei = costo; for (const [id, n] of Object.entries(g.materiali)) regala(b, e, id, n);
    expect(fa().motivo).toBe('livello'); st.livello = 20; st.aurei = costo - 1; expect(fa().motivo).toBe('aurei'); st.aurei = costo; expect(fa('spada').motivo).toBe('non_valida'); vai(e, 0, 0); expect(fa().motivo).toBe('lontano'); vai(e, 60, 30);
    expect(fa()).toMatchObject({ ok: true, dati: { cosa: ANELLO, costo } }); expect([st.aurei, quanti(e, ANELLO), ...Object.keys(g.materiali).map((id) => quanti(e, id))]).toEqual([0, 1, 0, 0, 0]); st.aurei = 1e6; expect(fa().motivo).toBe('materiali'); expect(st.aurei).toBe(1e6);
    b.sim.comando(e.id, { t: 'indossa', op: 'i', casella: st.borsa.findIndex((o) => o?.id === ANELLO) } as Comando); expect(st.indossato.anello?.id).toBe(ANELLO);
  });
  it('dalla pesca viene su anche il Sale dell\'Espiazione, circa quante volte dicono i dati, sempre insieme a un pesce', () => {
    const veri = MESTIERI.pesca!.tesori; expect(veri.map((x) => CATALOGO.has(x.id))).toEqual(veri.map(() => true)); MESTIERI.pesca!.tesori = [{ id: SALE, unoSu: 4 }];
    try { const b = banco(LUOGHI, 13), e = vuoto(b.giocatore(2, 0, 20)); e.g!.stato.mestieri = { canna: 1, piccone: 0, pescati: 0, scavati: 0, record: {}, ricette: [] }; let presi = 0, sali = 0; for (let k = 0; k < 120; k++) { const f = pesca(b, e, 0.1); if (f?.preso) presi++; if (f?.preso?.tesoro) { expect(f.preso.tesoro).toBe(SALE); sali++; } } expect(quanti(e, SALE)).toBe(sali); expect(sali / presi).toBeGreaterThan(0.15); expect(sali / presi).toBeLessThan(0.35); } finally { MESTIERI.pesca!.tesori = veri; }
  });
  it('erbe e cucina: si raccoglie, si prova una combinazione, il piatto dura 30 minuti e si divide col gruppo seduto al fuoco', () => {
    const b = banco(LUOGHI), h = cerca(b, 'erba_salvia_del_borgo')!, e = vuoto(b.giocatore(h.x, h.z, 15, 'Cuoca')), f = b.giocatore(1, -41, 15, 'Amico'), fuori = b.giocatore(30, -40, 15, 'Lontano'); b.sim.comando(e.id, { t: 'interagisci', id: h.id }); b.avanza(1.6); expect(miei(b, e).at(-1)!.fine!.preso).toEqual({ cosa: 'salvia_del_borgo', quanti: 2 });
    for (const x of [f, fuori]) { vai(x, 0, -40); vai(e, 0, -39); b.sim.comando(e.id, { t: 'gruppo', azione: 'invita', chi: x.id }); b.sim.comando(x.id, { t: 'gruppo', azione: 'accetta' }); } vai(fuori, 40, -40);
    regala(b, e, 'carpa_dorata', 1); expect(lavora(b, e, { fai: 'cucina', lista: ['salvia_del_borgo', 'salvia_del_borgo'] }).motivo).toBe('mestiere.niente_ricetta'); expect(quanti(e, 'salvia_del_borgo')).toBe(2);
    expect(lavora(b, e, { fai: 'cucina', lista: ['salvia_del_borgo', 'carpa_dorata'] })).toMatchObject({ ok: true, dati: { piatto: 'carpa_alla_salvia', nuova: true } }); expect(e.g!.stato.mestieri!.ricette).toEqual(['carpa_alla_salvia']); expect([quanti(e, 'salvia_del_borgo'), quanti(e, 'carpa_dorata')]).toEqual([1, 0]);
    const vita = [e, f, fuori].map((x) => x.vitaMax); b.sim.comando(e.id, { t: 'usa', op: 'mangia', casella: e.g!.stato.borsa.findIndex((o) => o?.id === 'carpa_alla_salvia') }); expect((b.tipo('esito').at(-1) as any).dati).toMatchObject({ durata: 1800, tavola: 2 });
    expect(e.vitaMax / vita[0]!).toBeCloseTo(1.08, 1); expect(f.vitaMax).toBeGreaterThan(vita[1]!); expect(fuori.vitaMax).toBe(vita[2]);
    regala(b, e, 'trota_alla_brace', 1); b.sim.comando(e.id, { t: 'usa', op: 'ancora', casella: e.g!.stato.borsa.findIndex((o) => o?.id === 'trota_alla_brace') }); expect(e.effetti.filter((x) => x.id === 'piatto').map((x) => x.stat)).toEqual([{ vita: 0.05 }]);
  });
  it('il piatto dell\'esperienza vale per i mostri', () => {
    const b = banco(LUOGHI), e = b.giocatore(200, 0, 15), uccidi = () => { const g = b.m.s.mostri.crea('cinghiale_zannuto', 202, 0, { livello: 15 }), n = b.tipo('esperienza').length; g.vita = 1; b.m.s.combattimento.infliggi(e, g, { coeff: 1, tipo: 'normale', fisso: 9999, senzaCritico: true }); return (b.tipo('esperienza')[n] as any).quanta as number; };
    const prima = uccidi(); regala(b, e, 'stufato_della_veglia', 1); b.sim.comando(e.id, { t: 'usa', op: 's', casella: e.g!.stato.borsa.findIndex((o) => o?.id === 'stufato_della_veglia') }); e.g!.stato.catena.uccisioni = 0; expect(uccidi() / prima).toBeGreaterThan(1.08);
  });
  it('trentamila gesti a caso: niente si rompe e niente nasce dal nulla', () => {
    const b = banco(LUOGHI, 11), c = creaCaso(4), g = [0, 1, 2].map((i) => { const e = b.giocatore(i, 0, 30, 'G' + i); e.g!.stato.aurei = 1e6; return e; }), punti = [[0, 0], [60, 0], [90, 0], [0, 60], [0, -40], [60, 25]], STRANI: any[] = [undefined, null, NaN, Infinity, -1, 0.5, '', '__proto__', [], {}, { length: 3 }];
    const s = (l: any[]) => (c.prova(0.2) ? c.scegli(STRANI) : c.scegli(l)); let presi = 0; const motivi: Record<string, number> = {};
    for (let k = 0; k < 30000; k++) {
      const e = c.scegli(g), ult = miei(b, e).at(-1); if (c.prova(0.004)) { const [x, z] = c.scegli(punti)!; vai(e, x! + c.tra(-2, 2), z! + c.tra(-2, 2)); }
      const r = c.numero(); if (r < 0.2) b.sim.comando(e.id, { t: 'interagisci', id: c.scegli(c.prova(0.2) ? [...b.m.entita.keys()] : [e.id, ...b.m.vicine(e.x, e.z, 14, 'png').map((x) => x.id)]) }); else if (r < 0.6) b.sim.comando(e.id, { t: 'mestiere', fai: ult?.pesca ? (ult.pesca.fase === 'attesa' && c.prova(0.999) ? 'colpo' : 'tira') : s([...Array(60).fill('colpo'), ...Array(10).fill('lancia'), 'smetti']), cosa: c.prova(0.1) ? 'verme_di_terra' : undefined, verso: ult?.pesca?.guizzi ? dovePesce(ult.pesca.guizzi, b.m.ora - ult.pesca.da) : s([0, 1, null]), n: ult?.scavo?.n ?? s([0]), x: ult?.scavo?.x ?? s([0]), y: ult?.scavo?.y ?? s([0]) } as Comando);
      else if (r < 0.75) b.sim.comando(e.id, { t: 'lavoro', op: 'c' + k, fai: s(['attrezzo', 'raffina', 'gioiello', 'cucina']), cosa: s(['canna', 'piccone', 'rame', ANELLO]), n: s([1, 2]), lista: s([['trota_di_lumeria'], ['salvia_del_borgo']]) } as Comando); else b.avanza(0.3);
      if (b.eventi.length > 2000) for (const x of b.eventi.splice(0, 1500)) if (x.ev.t === 'mestiere' && x.ev.fine) { if (x.ev.fine.preso) presi++; const q = x.ev.fine.motivo ?? 'preso'; motivi[q] = (motivi[q] ?? 0) + 1; }
      if (k % 1000 === 0) for (const e of g) { const st = e.g!.stato; expect(Number.isInteger(st.aurei) && st.aurei >= 0 && st.aurei <= 1e6).toBe(true); expect([e.x, e.z, e.dir].every(Number.isFinite)).toBe(true); for (const o of st.borsa) if (o) expect(Number.isInteger(o.quanti) && o.quanti > 0).toBe(true); }
    }
    if (process.env.MISURE) console.log(motivi);
    expect(presi).toBeGreaterThan(20); expect([...b.m.entita.values()].filter((e) => /^(vena|erba)_/.test(e.modello)).length).toBeLessThanOrEqual(5);
  }, 60000);
  it('la matematica del cerchio regge anche oltre il giro', () => {
    expect(scarto(3, -3)).toBeCloseTo(6 - 2 * Math.PI); expect(Math.abs(scarto(100, 0))).toBeLessThanOrEqual(Math.PI); expect(muoviLenza(0, Math.PI / 2, 90, 0.5)).toBeCloseTo(Math.PI / 4); expect(nellaZona(0.1, 2 * Math.PI, 80)).toBe(true); expect(nellaZona(1, 0, 80)).toBe(false);
  });
});
