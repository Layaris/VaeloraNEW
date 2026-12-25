// Che cosa si perde quando ti batte un giocatore e che cosa lo impedisce (docs/11.6), visto anche da chi perde e da chi prova a fare il furbo.
import type { Comando, Oggetto, Regno } from '@vaelora/protocol';
import { ANELLO, aureiDiCaccia, CATALOGO, DATI, LACRIMA, listino, prezzoVendita, SALE, TASCHINO, voceCatalogo } from '@vaelora/shared';
import { afterEach, beforeEach, expect, test } from 'vitest';
import type { Entita } from '../nucleo.ts';
import { scheda } from '../vista/index.ts';
import { banco, eroe, type Banco } from './banco.ts';

const C = DATI.regole.pvp.oggettoPerso, R = DATI.regole.fama, vero = { tutti: C.tutti, cattivi: [...C.cattivi] }, MANTELLO = 'mantello_del_viandante_senza_nome';
beforeEach(() => { C.tutti = 1; C.cattivi = [1, 1, 1, 1]; }); afterEach(() => { C.tutti = vero.tutti; C.cattivi = vero.cattivi; });
const scena = (regno: Regno = 'umbrar') => { const b = banco({ neutrale: true }), a = eroe(b, { livello: 30, nome: 'Uno', x: 0, z: 0 }), c = eroe(b, { livello: 30, nome: 'Due', regno, x: 0, z: 2 }); for (const e of [a, c]) { vuota(e); e.g!.invulnerabileFinoA = 0; e.critico = 0; } return { b, a, c, m: b.sim.mondo, C: b.sim.mondo.s.combattimento }; };
const vuota = (e: Entita) => { e.g!.stato.borsa = e.g!.stato.borsa.map(() => null); };
let n = 0; const cosa = (id = 'spada_5', altro: Partial<Oggetto> = {}): Oggetto => ({ uid: 'c' + ++n, id, quanti: 1, piu: 0, rarita: 'comune', livello: 5, ...altro });
const batti = (d: ReturnType<typeof scena>, da = d.a, a = d.c) => { a.vita = 1; d.C.infliggi(da, a, { coeff: 5, tipo: 'normale' }); expect(a.morto).toBe(true); };
const tocca = (d: ReturnType<typeof scena>, da: Entita, a: Entita) => d.C.infliggi(da, a, { coeff: 0.05, tipo: 'normale' });
const alza = (d: ReturnType<typeof scena>, e = d.c) => { d.b.sim.comando(e.id, { t: 'rialzati', dove: 'qui' }); d.b.passi(6); d.b.sim.comando(e.id, { t: 'rialzati', dove: 'villaggio' }); e.g!.invulnerabileFinoA = 0; e.x = 0; e.z = 2; };
const aTerra = (d: ReturnType<typeof scena>) => [...d.m.entita.values()].filter((e) => e.tipo === 'bottino');
const fai = (d: ReturnType<typeof scena>, e: Entita, c: Comando) => { d.b.eventi(e); d.b.sim.comando(e.id, c); return d.b.eventi(e).find((x) => x.t === 'esito') as { ok: boolean; motivo?: string; dati?: Record<string, unknown> } | undefined; };
const sentiti = (b: Banco, e: Entita) => b.eventi(e).flatMap((x) => (x.t === 'annuncio' ? [x.chiave] : []));
const libera = (d: ReturnType<typeof scena>, ...chi: Entita[]) => { for (const e of chi) { e.ultimoScontro = -999; d.b.sim.comando(e.id, { t: 'modo', modo: 'libera' }); } };

test('i numeri approvati il 25/12', () => {
  expect([vero.tutti, ...vero.cattivi]).toEqual([0.01, 0.1, 0.25, 0.45, 0.7]); expect([R.mostri.approvato, C.approvato]).toEqual([true, true]);
  expect([R.ucciderePiuDebole, R.aiutareUccisione.fama]).toEqual([{ livelli: 10, fama: -3000 }, -1000]); expect(TASCHINO).toBe(6);
});
test('cade una cosa della borsa: mai quello che si ha addosso, pozioni, cose di missione o Aurei; lo sanno tutti e due', () => {
  const d = scena(), st = d.c.g!.stato, soldi = st.aurei, addosso = JSON.stringify(st.indossato); st.borsa[0] = cosa('pozione_vita_20', { quanti: 5 });
  const missione = [...CATALOGO.values()].find((v) => v.tipo === 'ricerca')!; st.borsa[180] = cosa(missione.id);
  batti(d); expect(aTerra(d)).toEqual([]); alza(d); d.b.passi(1); const e = scena(), s2 = e.c.g!.stato, o = cosa(); s2.borsa[0] = cosa('pozione_vita_20'); s2.borsa[3] = o; e.b.eventi(e.a); e.b.eventi(e.c); batti(e);
  expect(aTerra(e).map((x) => x.b!.oggetto!.uid)).toEqual([o.uid]); expect(s2.borsa.filter(Boolean).map((x) => x!.id)).toEqual(['pozione_vita_20']); expect(sentiti(e.b, e.c)).toContain('oggetto_perso'); expect(sentiti(e.b, e.a)).toContain('oggetto_vinto'); expect(e.a.g!.stato.fama ?? 0).toBeLessThanOrEqual(0); /* battere un giocatore non dà onore: quello viene solo dai mostri */
  expect(st.aurei).toBe(soldi); expect(JSON.stringify(st.indossato)).toBe(addosso);
});
test('di una pila ne cadono pochi e le copie non si moltiplicano; il lucchetto non protegge', () => {
  const d = scena(), st = d.c.g!.stato; st.borsa[0] = cosa('scheggia_mistica', { quanti: 50, bloccato: true }); batti(d); const giu = aTerra(d)[0]!.b!.oggetto!; expect(giu.quanti).toBe(C.pezzi); expect(st.borsa[0]!.quanti + giu.quanti).toBe(50); expect(giu.uid).not.toBe(st.borsa[0]!.uid); expect(giu.bloccato).toBeUndefined();
});
test('15 secondi a chi ha vinto, altri al suo gruppo, poi a tutti: anche a chi ha perso', () => {
  const d = scena(), amico = eroe(d.b, { livello: 30, nome: 'Amico', x: 1, z: 2 }), altro = eroe(d.b, { livello: 30, nome: 'Altro', x: 1, z: 1 }); d.b.sim.comando(d.a.id, { t: 'gruppo', azione: 'invita', chi: amico.id }); d.b.sim.comando(amico.id, { t: 'gruppo', azione: 'accetta' });
  d.c.g!.stato.borsa[0] = cosa(); batti(d); const id = aTerra(d)[0]!.id, prende = (e: Entita) => { e.x = d.c.x; e.z = d.c.z + 0.5; return fai(d, e, { t: 'raccogli', id })?.motivo; };
  const s = scheda(aTerra(d)[0]!).perso!, ora = d.m.ora; expect([s.di, s.poi]).toEqual([[d.a.id], [d.a.id, amico.id]]); expect(s.finoA - ora).toBeCloseTo(15, 0); expect(s.tuttiDa! - s.finoA).toBeCloseTo(15, 0);   // lo legge chi disegna
  expect(prende(amico)).toBe('riservato'); expect(prende(altro)).toBe('riservato'); d.b.passi(15.2); expect(prende(altro)).toBe('riservato'); d.b.passi(15); alza(d);
  d.c.x = aTerra(d)[0]!.x; d.c.z = aTerra(d)[0]!.z; vuota(d.c); expect(fai(d, d.c, { t: 'raccogli', id })?.ok).toBe(true); expect(d.c.g!.stato.borsa.filter(Boolean).length).toBe(1);
});
test('dopo i 15 secondi il gruppo di chi ha vinto può raccogliere; prima, chi ha vinto sì', () => {
  const d = scena(), amico = eroe(d.b, { livello: 30, nome: 'Amico', x: 0, z: 2.5 }); d.b.sim.comando(d.a.id, { t: 'gruppo', azione: 'invita', chi: amico.id }); d.b.sim.comando(amico.id, { t: 'gruppo', azione: 'accetta' });
  d.c.g!.stato.borsa[0] = cosa(); batti(d); d.b.passi(15.2); expect(fai(d, amico, { t: 'raccogli', id: aTerra(d)[0]!.id })?.ok).toBe(true);
  const e = scena(); e.c.g!.stato.borsa[0] = cosa(); batti(e); expect(fai(e, e.a, { t: 'raccogli', id: aTerra(e)[0]!.id })?.ok).toBe(true);
});
test('lo stesso che ti batte di nuovo entro un\'ora non prende niente, neanche uscendo e rientrando; un altro sì', () => {
  const d = scena(), st = d.c.g!.stato; st.borsa[0] = cosa(); st.borsa[1] = cosa(); st.borsa[2] = cosa(); batti(d); expect(aTerra(d).length).toBe(1); alza(d); d.b.passi(12); batti(d); expect(aTerra(d).length).toBe(1); alza(d); d.b.passi(12);
  const salvato = d.b.sim.salva(d.a.id)!; d.b.sim.esci(d.a.id); const a2 = d.m.giocatori.get(d.b.sim.entra({ t: 'entra', nome: 'Uno', classe: 'guerriero', corpo: 'm', regno: 'solenne' }, structuredClone(salvato)))!; Object.assign(a2, { x: 0, z: 0 }); a2.g!.invulnerabileFinoA = 0; batti(d, a2); expect(aTerra(d).length).toBe(1); alza(d);
  const terzo = eroe(d.b, { livello: 30, nome: 'Terzo', x: 0, z: 0 }); batti(d, terzo); expect(aTerra(d).length).toBe(2);
});
test('chi ha più di 5 livelli in più non prende niente da chi è in regola; dai cattivi sì', () => {
  const d = scena(); d.a.livello = d.a.g!.stato.livello = 36; d.c.g!.stato.borsa[0] = cosa(); batti(d); expect(aTerra(d)).toEqual([]);
  const e = scena('solenne'); e.a.livello = e.a.g!.stato.livello = 60; e.c.g!.stato.borsa[0] = cosa(); e.c.g!.stato.fama = -1000; batti(e); expect(aTerra(e).length).toBe(1);
});
test('taschino: mette, toglie, sposta, unisce le pile; una partita vecchia parte senza e funziona', () => {
  const d = scena(), st = d.c.g!.stato, t = (azione: 'metti' | 'togli' | 'sposta', da: number, a?: number) => fai(d, d.c, { t: 'taschino', op: 'k' + ++n, azione, da, ...(a !== undefined && { a }) }); delete st.taschino;
  const s = cosa(); st.borsa[0] = s; expect(t('metti', 0)!.ok).toBe(true); expect(st.borsa[0]).toBeNull(); expect(st.taschino).toHaveLength(TASCHINO); expect(st.taschino![0]!.uid).toBe(s.uid);
  expect(t('sposta', 0, 5)!.ok).toBe(true); expect(st.taschino![5]!.uid).toBe(s.uid); expect(t('togli', 5)!.ok).toBe(true); expect(st.taschino!.every((x) => !x)).toBe(true); expect(st.borsa.filter(Boolean).map((x) => x!.uid)).toEqual([s.uid]);
  vuota(d.c); st.borsa[0] = cosa('scheggia_mistica', { quanti: 30 }); t('metti', 0); st.borsa[0] = cosa('scheggia_mistica', { quanti: 5 }); t('metti', 0); expect(st.taschino!.map((x) => x?.quanti ?? 0)).toEqual([35, 0, 0, 0, 0, 0]);
  for (let i = 0; i < 5; i++) { st.borsa[0] = cosa('elmo_1'); expect(t('metti', 0)!.ok).toBe(true); } st.borsa[0] = cosa('elmo_1'); expect(t('metti', 0)).toMatchObject({ ok: false, motivo: 'taschino_pieno' });
  for (const [a, x, y] of [['metti', 999], ['metti', -1], ['togli', 6], ['togli', 0.5], ['sposta', 0, 9], ['metti', 0, 6]] as [any, number, number?][]) expect(t(a, x, y)!.ok, `${a} ${x} ${y}`).toBe(false);
  st.borsa = st.borsa.map((_, i) => (i < 180 && i % 45 < 45 ? cosa('collana_1') : null)); const prima = JSON.stringify([st.borsa, st.taschino]); expect(t('togli', 1)).toMatchObject({ ok: false, motivo: 'borsa_piena' }); expect(JSON.stringify([st.borsa, st.taschino])).toBe(prima);
});
test('taschino: scambiare due pezzi non ne crea e non ne perde, e la stessa richiesta due volte vale una volta', () => {
  const d = scena(), st = d.c.g!.stato, a = cosa('elmo_1'), b = cosa('spada_5'); st.borsa[0] = a; fai(d, d.c, { t: 'taschino', op: 'uno', azione: 'metti', da: 0 }); st.borsa[0] = b; const c: Comando = { t: 'taschino', op: 'due', azione: 'metti', da: 0, a: 0 };
  expect(fai(d, d.c, c)!.ok).toBe(true); const uid = () => [...st.borsa, ...st.taschino!].filter(Boolean).map((x) => x!.uid).sort(); expect(uid()).toEqual([a.uid, b.uid].sort()); expect(st.taschino![0]!.uid).toBe(b.uid); fai(d, d.c, c); expect(st.taschino![0]!.uid).toBe(b.uid); expect(uid()).toEqual([a.uid, b.uid].sort());
});
test('quello che è nel taschino è al sicuro; per chi è cattivo no', () => {
  const d = scena(), o = cosa(); d.c.g!.stato.taschino = [o, null, null, null, null, null]; batti(d); expect(aTerra(d)).toEqual([]);
  const e = scena(); e.c.g!.stato.taschino = [cosa(), null, null, null, null, null]; e.c.g!.stato.fama = -1000; batti(e); expect(aTerra(e).length).toBe(1); expect(e.c.g!.stato.taschino!.every((x) => !x)).toBe(true);
});
test('i furbi: da caduti non si riempie il taschino, e quello che è a terra non è più nella borsa', () => {
  const d = scena(), st = d.c.g!.stato, o = cosa(), altro = cosa('elmo_1'); st.borsa[0] = o; batti(d); st.borsa[0] = altro; expect(fai(d, d.c, { t: 'taschino', op: 'x1', azione: 'metti', da: 0 })).toMatchObject({ ok: false, motivo: 'morto' });
  expect([...st.borsa, ...(st.taschino ?? [])].filter((x) => x?.uid === o.uid)).toEqual([]);
});
test('i furbi: chi esce appena viene battuto ha già perso l\'oggetto, e chi esce prima non lascia copie', () => {
  const d = scena(), o = cosa(); d.c.g!.stato.borsa[0] = o; batti(d); const s = d.b.sim.salva(d.c.id)!; d.b.sim.esci(d.c.id); expect(JSON.stringify(s)).not.toContain(`"${o.uid}"`); expect(aTerra(d)[0]!.b!.oggetto!.uid).toBe(o.uid);
});
test('i furbi: battuti mentre si scambia, l\'oggetto promesso cade o resta, mai tutte e due le cose', () => {
  const d = scena('solenne'), x = eroe(d.b, { livello: 30, nome: 'Socio', x: 1, z: 2 }), o = cosa(); d.c.g!.stato.borsa[0] = o; libera(d, d.a);
  d.b.sim.comando(d.c.id, { t: 'scambio', azione: 'chiedi', chi: x.id }); d.b.sim.comando(x.id, { t: 'scambio', azione: 'accetta', chi: d.c.id }); d.b.eventi(x); d.b.sim.comando(d.c.id, { t: 'scambio', azione: 'metti', casella: 0, quanti: 1 }); expect(JSON.stringify(d.b.eventi(x))).toContain(o.uid); batti(d); d.b.passi(1);
  const copie = [d.a, d.c, x].flatMap((e) => [...e.g!.stato.borsa, ...(e.g!.stato.taschino ?? [])]).filter((k) => k?.uid === o.uid).length + aTerra(d).filter((k) => k.b!.oggetto?.uid === o.uid).length; expect(copie).toBe(1);
});
test('Anello del Giuramento: si spezza lui, una volta; vale anche per i cattivi; nella borsa non serve; senza niente da perdere resta intero', () => {
  for (const fama of [0, -20000]) {
    const d = scena(), st = d.c.g!.stato, o = cosa(); st.fama = fama; st.borsa[1] = cosa(ANELLO); expect(fai(d, d.c, { t: 'indossa', casella: 1 })?.ok ?? true).toBe(true); expect(st.indossato.anello!.id).toBe(ANELLO); batti(d); expect(st.indossato.anello!.id).toBe(ANELLO); alza(d); vuota(d.c); st.borsa[0] = o;
    d.b.eventi(d.a); d.b.eventi(d.c); const t = eroe(d.b, { livello: 30, nome: 'Terzo', x: 0, z: 0 }); batti(d, t); expect(aTerra(d)).toEqual([]); expect(st.indossato.anello).toBeUndefined(); expect(st.borsa[0]!.uid).toBe(o.uid); { const detto = sentiti(d.b, d.c); expect(detto).toContain('anello_spezzato'); expect(detto).not.toContain('oggetto_perso'); /* mai le due cose insieme */ } expect(sentiti(d.b, t)).toContain('anello_spezzato_altro');
    alza(d); const q = eroe(d.b, { livello: 30, nome: 'Quarto', x: 0, z: 0 }); batti(d, q); expect(aTerra(d).length).toBe(1);
  }
});
test('Anello e Mantello non danno forza e il Fabbro non li tocca', () => {
  const d = scena(), st = d.c.g!.stato, forza = () => [st.attacco, st.difesa, st.vitaMax, st.critico]; const prima = forza(); st.borsa[0] = cosa(ANELLO); st.borsa[1] = cosa(MANTELLO); d.b.sim.comando(d.c.id, { t: 'indossa', casella: 0 }); d.b.sim.comando(d.c.id, { t: 'indossa', casella: 1 }); expect([st.indossato.anello?.id, st.indossato.mantello?.id]).toEqual([ANELLO, MANTELLO]); expect(forza()).toEqual(prima);
  st.borsa[0] = cosa(ANELLO); st.aurei = 1e7; expect(fai(d, d.c, { t: 'potenzia', op: 'p', casella: 0, aiuti: [] })!.ok).toBe(false); st.borsa[1] = cosa('pergamena_dell_incisione'); expect(fai(d, d.c, { t: 'usa', op: 'u', casella: 1, su: 0 } as Comando)!.ok).toBe(false); expect(st.borsa[1]).not.toBeNull();
});
test('Sale: +500 solo sotto zero, mai oltre, uno al giorno italiano; il titolo cambia subito', () => {
  const d = scena(), st = d.c.g!.stato, usa = (op: string) => fai(d, d.c, { t: 'usa', op, casella: 0 } as Comando)!; st.borsa[0] = cosa(SALE, { quanti: 5 }); expect(usa('a')).toMatchObject({ ok: false, motivo: 'sale.non_serve' }); expect(st.borsa[0]!.quanti).toBe(5);
  st.fama = -1200; expect(usa('b')).toMatchObject({ ok: true, dati: { torna: 500 } }); expect(st.fama).toBe(-700); expect(d.c.fama! + 0).toBe(0); expect(st.borsa[0]!.quanti).toBe(4); expect(usa('c')).toMatchObject({ ok: false, motivo: 'sale.domani' });
  const vero = d.m.adesso; d.m.adesso = () => vero() + 86400; st.fama = -120; expect(usa('d')).toMatchObject({ ok: true, dati: { torna: 120 } }); expect(st.fama).toBe(0); d.m.adesso = vero;
});
test('Mantello: gli altri non vedono il titolo, neanche osservando; di un cattivo si vede solo che si può colpire', () => {
  const d = scena('solenne'), st = d.c.g!.stato, visto = () => { d.b.passi(0.2); return d.b.eventi(d.a).filter((x) => x.t === 'appare' && x.e.id === d.c.id).at(-1) as { e: { fama?: number; coperto?: boolean } } | undefined; }; st.fama = 12000; st.borsa[0] = cosa(MANTELLO); d.b.eventi(d.a);
  d.b.sim.comando(d.c.id, { t: 'indossa', casella: 0 }); let v = visto()!.e; expect(v.coperto).toBe(true); expect(v.fama).toBeUndefined(); d.b.sim.comando(d.a.id, { t: 'osserva', chi: d.c.id } as Comando); expect(d.b.eventi(d.a).find((x) => x.t === 'osservato')).toMatchObject({ fama: 0, coperto: true });
  st.fama = -12000; d.m.annuncia('abbattuto', { chi: d.c, cosa: { livello: 30, p: {} } as unknown as Entita }); v = visto()!.e; expect(v).toMatchObject({ fama: -1, coperto: true });
  d.b.sim.comando(d.c.id, { t: 'togli', posto: 'mantello' }); expect(visto()!.e).toMatchObject({ fama: -3 }); expect(d.c.coperto).toBeUndefined();
});
test('uccidere chi ha almeno 10 livelli meno e non si difende costa 3.000; con 9 costa 2.000', () => {
  for (const [lv, costo] of [[21, -2000], [20, -3000]] as const) { const d = scena('solenne'); libera(d, d.a); d.c.livello = d.c.g!.stato.livello = lv; batti(d); expect(d.a.g!.stato.fama).toBe(costo); }
});
test('chi aiuta un\'uccisione ingiusta perde 1.000: colpi o cure, una volta sola; chi passa di lì no; se la vittima si difende o è cattiva nessuno paga', () => {
  const fama = (e: Entita) => e.g!.stato.fama ?? 0, gruppo = (difesa = false, cattiva = false) => { const d = scena('solenne'), b = eroe(d.b, { livello: 30, nome: 'Botte', x: 1, z: 1 }), cura = eroe(d.b, { livello: 30, nome: 'Cura', x: -1, z: 1 }), passa = eroe(d.b, { livello: 30, nome: 'Passa', x: 2, z: 1 }); libera(d, d.a, b); if (cattiva) d.c.g!.stato.fama = -5000; if (difesa) { libera(d, d.c); tocca(d, d.c, d.a); }
    tocca(d, b, d.c); tocca(d, b, d.c); tocca(d, d.a, d.c); d.a.vita = 1; for (let i = 0; i < 2; i++) d.m.annuncia('cura', { da: cura, a: d.a, quanto: 50 } as never); d.m.annuncia('cura', { da: passa, a: passa, quanto: 50 } as never); batti(d); return { d, l: [d.a, b, cura, passa].map(fama), cura }; };
  const g = gruppo(); expect(g.l).toEqual([-2000, -1000, -1000, 0]); expect(sentiti(g.d.b, g.cura)).toContain('fama_aiuto'); expect(gruppo(true).l).toEqual([0, 0, 0, 0]); expect(gruppo(false, true).l).toEqual([0, 0, 0, 0]);
  const d = scena('solenne'), b = eroe(d.b, { livello: 30, nome: 'Botte', x: 1, z: 1 }); libera(d, d.a, b); tocca(d, b, d.c); d.b.passi(R.aiutareUccisione.entro + 1); batti(d); expect([d.a, b].map(fama)).toEqual([-2000, 0]);   // colpi di un altro scontro
});
test('Lacrima: il Saggio la vende a quanto si guadagna in 15 minuti di caccia al proprio livello, e rivenderla non conviene mai', () => {
  const p = (lv: number) => listino('saggio', lv).find((x) => x.voce === LACRIMA)!.prezzo; for (const lv of [1, 15, 20, 35, 60, 100]) { expect(p(lv)).toBe(aureiDiCaccia(15, Math.max(15, lv))); expect(prezzoVendita(cosa(LACRIMA))).toBeLessThan(p(lv)); } expect(p(60)).toBeGreaterThan(p(20));
  const PNG = DATI.oggetti.botteghe.vende as Record<string, string[]>; for (const id of [ANELLO, SALE, MANTELLO]) expect(Object.keys(PNG).some((k) => listino(k, 50).some((x) => x.voce === id)), id).toBe(false);
});
test('la Lacrima si compra davvero dal Saggio: solo vicino a lui, con gli Aurei che bastano, una volta per richiesta', () => {
  const b = banco({ png: [{ id: 'saggio', x: 0, z: 0, dir: 0 }] }), e = eroe(b, { livello: 20, x: 2, z: 0 }), d = { b } as ReturnType<typeof scena>, st = e.g!.stato, prezzo = listino('saggio', 20).find((x) => x.voce === LACRIMA)!.prezzo; vuota(e);
  const compra = (op: string) => fai(d, e, { t: 'compra', op, negozio: 'saggio', voce: LACRIMA, quanti: 1 } as Comando), quante = () => st.borsa.reduce((n, o) => n + (o?.id === LACRIMA ? o.quanti : 0), 0);
  st.aurei = prezzo - 1; expect(compra('l1')?.ok).toBe(false); e.x = 40; st.aurei = prezzo * 3; expect(compra('l2')?.ok).toBe(false); expect(quante()).toBe(0); e.x = 2;
  expect(compra('l3')?.ok).toBe(true); compra('l3'); expect([quante(), st.aurei]).toEqual([1, prezzo * 2]);
});
