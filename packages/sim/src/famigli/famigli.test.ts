// I famigli (docs/14.2): uova, un solo compagno, che cosa fa, crescita, fusione, e i trucchi di chi prova ad averne due al prezzo di uno.
import { describe, expect, test } from 'vitest';
import type { Comando, Evento, Famiglio } from '@vaelora/protocol';
import { aureiOra, CURVA, DATI, MOSTRI, preventivoFusione, resaDi, SPECIE, stadioDi } from '@vaelora/shared';
import type { Entita } from '../nucleo.ts';
import { fantoccio } from '../combattimento/banco.ts';
import { lavoro } from '../combattimento/lavoro.ts';
import { type Banco, banco, mappaPiatta } from '../mondo/banco.ts';
import { privato } from '../oggetti/privato.ts';
import { creaSimulazione } from '../simulazione.ts';

const F = DATI.famigli; let n = 0;
const di = (b: Banco, e: Entita, c: object) => { b.eventi.length = 0; b.sim.comando(e.id, { t: 'famiglio', op: 'f' + ++n, ...c } as Comando); return b.tipo('esito').at(-1) as { ok: boolean; motivo?: string; dati?: any }; };
const lista = (e: Entita): Famiglio[] => e.g!.stato.famigli?.lista ?? [], attivo = (e: Entita) => e.g!.stato.famiglio?.uid;
/** mette un famiglio già cresciuto, senza passare dall'uovo */
const metti = (b: Banco, e: Entita, specie: string, ore = 30): Famiglio => { const { uid } = b.m.s.famigli!.dai(e, specie).dati as { uid: string }, f = lista(e).find((x) => x.uid === uid)!; f.ore = ore; return f; };
const segui = (b: Banco, e: Entita, f: Famiglio) => { di(b, e, { azione: 'congeda', uid: attivo(e) ?? f.uid }); expect(di(b, e, { azione: 'chiama', uid: f.uid }).ok).toBe(true); };
const mostro = (b: Banco, x: number, z: number, o: object = {}) => { const t = fantoccio(b as never, x, z, { livello: 30, vita: 1e6, ...o }); t.critico = 0; return t; };
const mondo = (livello = 30, mappa: Parameters<typeof banco>[0] = {}) => { const b = banco(mappa), e = b.giocatore(0, 0, livello); return { b, e }; };
const fondi = (b: Banco, e: Entita, c: object, attesa = 2) => { const p = di(b, e, { azione: 'prepara', ...c }); if (!p.ok) return p; b.avanza(attesa); return di(b, e, { azione: 'fondi', ...c }); };

describe('le uova', () => {
  const PROVE = 40_000, caduto = (b: Banco, tipo: 'pietra' | 'elite' | 'covo' | 'normale', livello: number) => {
    const t = mostro(b, 0, 5, { livello, dato: tipo === 'elite' || tipo === 'covo' ? 'vecchio_squarcio' : 'lupo_grigio' }); if (tipo === 'covo') t.m!.ia.covo = true; if (tipo === 'pietra') { t.tipo = 'pietra'; t.m = undefined; } return t;
  };
  test.each([['pietra', 'gufetto', 20, 60], ['pietra', 'volpe', 30, 300], ['elite', 'lupacchiotto', 30, 100], ['covo', 'gazza', 40, 250]] as const)('%s: %s circa 1 su %3$i, e mai più di tre volte tanto', (che, specie, livello, uno) => {
    const { b, e } = mondo(livello), t = caduto(b, che, livello); let viste = 0, attesa = 0, massimo = 0;
    for (let i = 0; i < PROVE; i++) { attesa++; for (const c of b.m.s.famigli!.uova(t, [e])) if (c.oggetto.id === 'uovo_' + specie) { viste++; massimo = Math.max(massimo, attesa); attesa = 0; } }
    // la garanzia aggiunge poco: un caso su venti arriva da lei
    expect(PROVE / viste / uno).toBeGreaterThan(0.85); expect(PROVE / viste / uno).toBeLessThan(1.08); expect(massimo).toBeLessThanOrEqual(uno * F.uova.garanzia);
  });
  test('da chi non le lascia non cadono: mostri comuni, Pietre basse, livelli lontani, posti che non ci sono ancora', () => {
    const { b, e } = mondo(30), conta = (t: Entita, chi = e) => { const v = new Set<string>(); for (let i = 0; i < 4000; i++) for (const c of b.m.s.famigli!.uova(t, [chi])) v.add(c.oggetto.id); return [...v].sort(); };
    expect(conta(caduto(b, 'normale', 30))).toEqual([]); expect(conta(caduto(b, 'pietra', 14))).toEqual([]); expect(conta(caduto(b, 'pietra', 30))).toEqual(['uovo_gufetto', 'uovo_volpe']); expect(conta(caduto(b, 'elite', 46))).toEqual([]);
    expect(conta(caduto(b, 'covo', 30))).toEqual(['uovo_gazza']); expect(F.specie.filter((s) => (s.fonte as { spenta?: boolean }).spenta).map((s) => s.id)).toEqual(['lucertola', 'lince', 'draghetto']);
  });
  test('la Tartaruga sale con la lenza: solo dai pesci rari, 1 su 200, e dopo 600 di sicuro', () => {
    const { b, e } = mondo(35), f = b.m.s.famigli!, st = e.g!.stato, uova = () => st.borsa.filter((o) => o?.id === 'uovo_tartaruga').length; for (let i = 0; i < 3000; i++) f.pescato(e, 1); expect(uova()).toBe(0); expect(privato(e).uova?.tartaruga).toBeUndefined();
    const giri = PROVE * 3; let viste = 0; for (let i = 0; i < giri; i++) { f.pescato(e, 2 + (i % 3)); if (uova()) { viste++; st.borsa.fill(null); } } expect(giri / viste / 200).toBeGreaterThan(0.85); expect(giri / viste / 200).toBeLessThan(1.08);
    b.m.caso.prova = () => false; privato(e).uova = { tartaruga: 598 }; f.pescato(e, 3); expect(uova()).toBe(0); f.pescato(e, 3); expect(uova()).toBe(1); expect(privato(e).uova!.tartaruga).toBeUndefined();
    // con la borsa piena l'uovo resta a terra, solo per chi l'ha pescato
    st.borsa.fill(b.m.s.oggetti.crea('scheggia_mistica', { quanti: 999 })); privato(e).uova = { tartaruga: 599 }; f.pescato(e, 3); expect([...b.m.entita.values()].some((x) => x.tipo === 'bottino')).toBe(true);
  });
  test('la garanzia: al triplo dei tentativi arriva di sicuro e poi riparte da zero', () => {
    const { b, e } = mondo(20), t = caduto(b, 'pietra', 20); privato(e).uova = { gufetto: 179 }; b.m.caso.prova = () => false; expect(b.m.s.famigli!.uova(t, [e]).map((c) => c.oggetto.id)).toEqual(['uovo_gufetto']); expect(privato(e).uova!.gufetto).toBeUndefined(); expect(b.m.s.famigli!.uova(t, [e])).toEqual([]);
  });
  test('in gruppo un raro si tira al dado, un uovo comune no', () => {
    const { b, e } = mondo(30), a = b.giocatore(1, 0, 30, 'Altra'); b.m.caso.prova = () => true; const c = b.m.s.famigli!.uova(caduto(b, 'pietra', 30), [e, a]); expect(c.map((x) => [x.oggetto.id, x.dado])).toEqual([['uovo_gufetto', false], ['uovo_volpe', true]]);
  });
  test('un uovo leggendario lo sanno tutti', () => {
    const { b, e } = mondo(75), re = [...MOSTRI.values()].find((s) => s.tipo === 'capo'), t = mostro(b, 0, 5, { livello: 75, dato: re!.id }); b.m.caso.prova = () => true; b.eventi.length = 0; expect(b.m.s.famigli!.uova(t, [e]).map((x) => x.oggetto.id)).toContain('uovo_leoncino');
    expect(b.eventi.some((x) => x.a === 'tutti' && x.ev.t === 'annuncio' && x.ev.chiave === 'annuncio.uovo_leggendario')).toBe(true);
  });
});

describe('aprire un uovo', () => {
  const uovo = (b: Banco, e: Entita, id = 'uovo_gufetto') => { e.g!.stato.borsa.fill(null); b.m.s.oggetti.dai(e, b.m.s.oggetti.crea(id)); return e.g!.stato.borsa.findIndex((o) => o?.id === id); };
  test('nasce un Cucciolo e l\'uovo si consuma; la stessa richiesta due volte ne dà uno solo', () => {
    const { b, e } = mondo(20), casella = uovo(b, e), c = { t: 'usa', op: 'apri', casella } as Comando; b.sim.comando(e.id, c); b.sim.comando(e.id, c); b.sim.comando(e.id, { ...c, op: 'apri2' } as Comando);
    expect(lista(e)).toHaveLength(1); expect(lista(e)[0]).toMatchObject({ specie: 'gufetto', da: ['gufetto'], ore: 0 }); expect(e.g!.stato.borsa.every((o) => !o)).toBe(true); expect(attivo(e)).toBe(lista(e)[0]!.uid); expect(e.famiglio).toEqual({ specie: 'gufetto', stadio: 1 });
  });
  test('sotto il suo livello resta chiuso, e l\'uovo resta in borsa', () => {
    const { b, e } = mondo(29), casella = uovo(b, e, 'uovo_volpe'); b.eventi.length = 0; b.sim.comando(e.id, { t: 'usa', op: 'x', casella }); expect((b.tipo('esito')[0] as { motivo: string }).motivo).toBe('livello'); expect(e.g!.stato.borsa[casella]!.id).toBe('uovo_volpe'); expect(lista(e)).toEqual([]);
  });
  test('un uovo offerto in uno scambio e aperto intanto non passa: resta un solo famiglio e nessun uovo', () => {
    const { b, e } = mondo(20), a = b.giocatore(2, 0, 20, 'Altra'), casella = uovo(b, e); a.g!.stato.borsa.fill(null); const s = (x: Entita, c: object) => b.sim.comando(x.id, { t: 'scambio', op: 's' + ++n, ...c } as unknown as Comando);
    s(e, { azione: 'chiedi', chi: a.id }); s(a, { azione: 'accetta', chi: e.id }); s(e, { azione: 'metti', casella: 0, da: casella, quanti: 1 }); b.avanza(4); for (const x of [e, a]) s(x, { azione: 'pronto' });
    b.sim.comando(e.id, { t: 'usa', op: 'aperto', casella }); for (const x of [e, a]) s(x, { azione: 'conferma' }); b.avanza(4); for (const x of [e, a]) s(x, { azione: 'conferma' });
    const uova = [e, a].reduce((k, x) => k + x.g!.stato.borsa.filter((o) => o?.id === 'uovo_gufetto').length, 0); expect(uova + lista(e).length + lista(a).length).toBe(1); expect(lista(e)).toHaveLength(1);
  });
});

describe('il Riccio del Saggio', () => {
  test('dal 15, vicino al Saggio, una volta sola; non si fonde', () => {
    const { b, e } = mondo(14, { png: [] }); expect(di(b, e, { azione: 'riccio' }).motivo).toBe('livello'); e.g!.stato.livello = e.livello = 15; { const s = mondo(15, { png: [{ id: 'saggio', x: 2, z: 0, dir: 0 }] }); expect(di(s.b, s.e, { azione: 'riccio' }).motivo).toBe('famiglio.dal_saggio'); }   // con il Saggio c'è la sua missione
    expect(di(b, e, { azione: 'riccio' }).ok).toBe(true); expect(di(b, e, { azione: 'riccio' }).motivo).toBe('famiglio.gia_riccio'); expect(b.m.s.famigli!.dai(e, 'riccio').motivo).toBe('famiglio.gia_riccio'); expect(lista(e)).toHaveLength(1);
    const r = lista(e)[0]!, v = { uid: 'z', specie: 'volpe', da: ['volpe'], ore: 30 }; r.ore = 30; expect(preventivoFusione(r, v, 30).motivo).toBe('famiglio.legato');
  });
});

describe('quello che fa', () => {
  test('uno solo alla volta; si vede nella scheda e gli altri lo ricevono; in combattimento non si cambia', () => {
    const { b, e } = mondo(), a = b.giocatore(3, 0, 30, 'Altra'), v = metti(b, e, 'volpe'), g = metti(b, e, 'gufetto'); segui(b, e, v); b.sim.ritira(a.id); segui(b, e, g); expect(e.famiglio).toMatchObject({ specie: 'gufetto', stadio: 3 }); expect(b.m.s.famigli!.vale(e, 'esperienza')).toBe(0); b.avanza(0.5);
    const visti = b.sim.ritira(a.id).filter((x) => x.t === 'appare' && x.e.id === e.id) as Extract<Evento, { t: 'appare' }>[]; expect(visti.at(-1)!.e.famiglio).toMatchObject({ specie: 'gufetto' });
    b.m.s.combattimento.infliggi(e, mostro(b, 0, 2), { coeff: 1, tipo: 'normale' }); expect(di(b, e, { azione: 'chiama', uid: v.uid }).motivo).toBe('in_combattimento'); expect(attivo(e)).toBe(g.uid);
  });
  test('le percentuali valgono metà, tre quarti e intere; quelle dei documenti sono da Adulto', () => {
    for (const s of SPECIE.values()) for (const [u, v] of Object.entries(s.utilita)) for (const [ore, k] of [[0, 0.5], [10, 0.75], [30, 1]] as const) expect((resaDi({ specie: s.id, da: [s.id], ore }) as Record<string, number>)[u]).toBeCloseTo(v * k, 9);
  });
  test('esperienza e Aurei: +5% e +10% da Adulti', () => {
    const prende = (specie: string | null) => { const { b, e } = mondo(), v = specie && metti(b, e, specie); if (v) segui(b, e, v); b.eventi.length = 0; e.g!.stato.aurei = 0; b.m.caso.prova = () => true; b.m.caso.tra = () => 1; const t = mostro(b, 0, 2); t.m!.danni.set(e.id, 100); b.m.s.gruppo.premia(t); return [(b.tipo('esperienza')[0] as { quanta: number }).quanta, e.g!.stato.aurei] as const; };
    const [esp, soldi] = prende(null), v = prende('volpe'), g = prende('gazza'); expect(v[0] / esp).toBeCloseTo(1.05, 1); expect(v[1]).toBe(soldi); expect(g[0]).toBe(esp); expect(Math.abs(g[1] - soldi * 1.1)).toBeLessThanOrEqual(1);
  });
  test('danno, caccia grossa e difesa: solo contro i mostri', () => {
    const { b, e } = mondo(80), t = mostro(b, 0, 2, { livello: 80 }), grosso = mostro(b, 0, 2, { livello: 80, dato: 'vecchio_squarcio' }), a = b.giocatore(2, 0, 80, 'Altra'); a.critico = 0; const f = b.m.s.famigli!, d = metti(b, e, 'draghetto'), l = metti(b, e, 'lince'), g = metti(b, e, 'tartaruga');
    segui(b, e, d); expect(f.danno(e, t)).toBeCloseTo(0.08); segui(b, e, l); expect([f.danno(e, t), f.danno(e, grosso)]).toEqual([0, 0.08]); segui(b, e, g); expect(f.vale(e, 'difesa')).toBeCloseTo(0.05);
    b.m.caso.tra = () => 1; const colpo = (da: Entita, su: Entita) => { su.vita = su.vitaMax = 1e7; return b.m.s.combattimento.infliggi(da, su, { coeff: 0, tipo: 'dot', fisso: 10_000 }); }, con = colpo(t, e), daGiocatore = colpo(a, e); lavoro(e).ultimoPvp = -99; di(b, e, { azione: 'congeda', uid: g.uid }); expect(con / colpo(t, e)).toBeCloseTo(0.95, 3); expect(daGiocatore).toBe(colpo(a, e));
  });
  test('attacca con il padrone: in tutto il 5% del suo danno, su chi ha colpito', () => {
    const { b, e } = mondo(), t = mostro(b, 0, 2), v = metti(b, e, 'lupacchiotto'); segui(b, e, v); e.critico = 0;
    for (let i = 0; i < 60; i++) { b.m.s.combattimento.infliggi(e, t, { coeff: 1, tipo: 'normale' }); b.avanza(0.5); } b.avanza(3); const tolta = t.vitaMax - t.vita; expect(tolta).toBeGreaterThan(0); expect(b.tipo('colpo').filter((c) => c.mossa === 'famiglio').length).toBeGreaterThan(10);
    const daLui = b.tipo('colpo').filter((c) => c.mossa === 'famiglio').reduce((s, c) => s + c.danno, 0); expect(daLui / (tolta - daLui)).toBeGreaterThan(0.045); expect(daLui / (tolta - daLui)).toBeLessThanOrEqual(0.0505);
  });
  test('ad area: divide lo stesso danno tra chi gli è addosso, non lo moltiplica', () => {
    const { b, e } = mondo(50), folla = [0, 1, 2, 3].map((i) => mostro(b, i - 1.5, 3, { livello: 50 })), v = metti(b, e, 'lucertola'); segui(b, e, v); for (const t of folla) t.m!.minaccia.set(e.id, 1); const lontano = mostro(b, 3, 3, { livello: 50 });
    for (let i = 0; i < 40; i++) { b.m.s.combattimento.infliggi(e, folla[0]!, { coeff: 1, tipo: 'normale' }); b.avanza(0.5); } b.avanza(3); const c = b.tipo('colpo'), daLui = c.filter((x) => x.mossa === 'famiglio'), somma = (l: typeof c) => l.reduce((s, x) => s + x.danno, 0);
    expect(new Set(daLui.map((x) => x.a)).size).toBe(4); expect(lontano.vita).toBe(lontano.vitaMax); expect(somma(daLui) / somma(c.filter((x) => x.da === e.id && x.mossa !== 'famiglio'))).toBeLessThanOrEqual(0.0805);
  });
  test('raccoglie da terra il suo, non quello riservato a un altro; con la borsa piena lo lascia lì; sotto il Velo non raccoglie', () => {
    const { b, e } = mondo(), a = b.giocatore(200, 0, 30, 'Altra'), r = metti(b, e, 'riccio'); segui(b, e, r); const posa = (chi: Entita) => { b.m.s.oggetti.lascia(4, 0, [{ oggetto: b.m.s.oggetti.crea('spada_1') }], [chi.id]); }, terra = () => [...b.m.entita.values()].filter((x) => x.tipo === 'bottino').length;
    const spade = () => e.g!.stato.borsa.filter((o) => o?.id === 'spada_1').length; e.g!.stato.borsa.fill(null); posa(e); posa(a); b.avanza(1.5); expect([spade(), terra()]).toEqual([1, 1]); expect(b.tipo('famiglio').some((x) => x.fa === 'raccoglie')).toBe(true);
    for (let i = 0; i < 200; i++) b.m.s.oggetti.dai(e, b.m.s.oggetti.crea('spada_1')); const piena = spade(); posa(e); b.avanza(1.5); expect([spade(), terra()]).toEqual([piena, 2]);
    e.g!.stato.borsa.fill(null); b.m.s.combattimento.effetto(e, { id: 'velo', durata: 5 }); b.avanza(1); expect(spade()).toBe(0);
  });
  test('il Gufetto segnala Pietre, vene e mostri con un nome, solo al suo padrone e solo quando cambia', () => {
    const { b, e } = mondo(20), g = metti(b, e, 'gufetto'); mostro(b, 30, 0); mostro(b, 60, 0, { dato: 'vecchio_squarcio' }); mostro(b, 400, 0, { dato: 'vecchio_squarcio' }); segui(b, e, g); b.avanza(0.2); const s = b.tipo('segnalati'); expect(s).toHaveLength(1); expect(s[0]!.cose).toMatchObject([{ cosa: 'nome', x: 60, z: 0 }]);
    b.eventi.length = 0; b.avanza(6); expect(b.tipo('segnalati').length).toBeLessThanOrEqual(1); b.eventi.length = 0; di(b, e, { azione: 'congeda', uid: g.uid }); expect(b.tipo('segnalati')).toEqual([{ t: 'segnalati', cose: [] }]);
  });
  test('contro un giocatore si spaventa: dieci secondi senza aiuti, e da caduti niente', () => {
    const { b, e } = mondo(80), t = mostro(b, 0, 2, { livello: 80 }), d = metti(b, e, 'draghetto'), f = b.m.s.famigli!; segui(b, e, d); lavoro(e).ultimoPvp = b.m.ora; expect([f.danno(e, t), f.vale(e, 'esperienza')]).toEqual([0, 0]); b.avanza(0.5); expect(e.famiglio).toMatchObject({ paura: true }); b.avanza(10); expect(e.famiglio!.paura).toBeUndefined(); expect(f.danno(e, t)).toBeCloseTo(0.08);
    e.morto = true; expect(f.danno(e, t)).toBe(0);
  });
  test('in duello non c\'è proprio', () => {
    const { b, e } = mondo(80), t = mostro(b, 0, 2), d = metti(b, e, 'draghetto'); segui(b, e, d); b.m.s.combattimento.inDuello = (x) => x === e; b.avanza(0.5); expect(e.famiglio).toBeUndefined(); expect(b.m.s.famigli!.danno(e, t)).toBe(0); b.m.s.combattimento.inDuello = () => false; b.avanza(0.5); expect(e.famiglio).toBeDefined();
  });
});

describe('come cresce', () => {
  test('dieci ore di caccia al suo livello lo fanno Giovane, trenta Adulto; solo quello che segue', () => {
    const { b, e } = mondo(), v = metti(b, e, 'volpe', 0), g = metti(b, e, 'gufetto', 0); segui(b, e, v); const ora = CURVA[29]!, totale = (ora.expPerSalire * F.crescita.quotaMostri * 60) / ora.minutiDaSolo; b.eventi.length = 0;
    for (let i = 0; i < 99; i++) b.m.s.famigli!.cresce(e, totale / 10); expect(stadioDi(v.ore)).toBe(1); for (let i = 0; i < 2; i++) b.m.s.famigli!.cresce(e, totale / 10); expect(stadioDi(v.ore)).toBe(2); expect(e.famiglio!.stadio).toBe(2); expect(b.tipo('annuncio').some((x) => x.chiave === 'famiglio.cresciuto')).toBe(true);
    for (let i = 0; i < 250; i++) b.m.s.famigli!.cresce(e, totale / 10); expect(v.ore).toBe(30); expect(e.famiglio!.stadio).toBe(3); expect(g.ore).toBe(0);
  });
  test('uscendo e rientrando resta com\'era, anche la crescita', () => {
    const mappa = mappaPiatta(), s = creaSimulazione({ mappa, seme: 3 }), entra = { t: 'entra', nome: 'Prova', classe: 'ninja', corpo: 'f', regno: 'umbrar' } as const, e = s.mondo.giocatori.get(s.entra(entra))!; e.livello = e.g!.stato.livello = 40; s.mondo.s.famigli!.dai(e, 'volpe'); s.mondo.s.famigli!.dai(e, 'gazza'); s.mondo.s.famigli!.cresce(e, 5000); const ore = lista(e)[0]!.ore; expect(ore).toBeGreaterThan(0);
    const salvato = JSON.parse(JSON.stringify(s.esci(e.id))), s2 = creaSimulazione({ mappa, seme: 4 }), e2 = s2.mondo.giocatori.get(s2.entra(entra, salvato))!; expect(lista(e2).map((f) => f.specie)).toEqual(['volpe', 'gazza']); expect(lista(e2)[0]!.ore).toBe(ore); expect(e2.famiglio).toMatchObject({ specie: 'volpe' }); expect(s2.mondo.s.famigli!.vale(e2, 'esperienza')).toBeCloseTo(0.025);
  });
});

describe('la fusione', () => {
  const due = (livello = 40, png = false) => { const { b, e } = mondo(livello, png ? { png: [{ id: 'allevatrice', x: 2, z: 0, dir: 0 }] } : {}), v = metti(b, e, 'volpe'), g = metti(b, e, 'gazza'); di(b, e, { azione: 'congeda', uid: attivo(e) }); e.g!.stato.aurei = 1e7; return { b, e, v, g, c: { uid: v.uid, altro: g.uid, aspetto: g.uid } }; };
  test('riuscita: i due spariscono, ne resta uno con tutte e due le utilità all\'80% e l\'aspetto scelto', () => {
    const { b, e, v, g, c } = due(); g.nome = 'Bianca'; v.ore = 12; b.m.caso.prova = () => true; const r = fondi(b, e, c); expect(r).toMatchObject({ ok: true, dati: { riuscito: true } }); expect(lista(e)).toHaveLength(1); const f = lista(e)[0]!; expect(f).toMatchObject({ specie: 'gazza', da: ['gazza', 'volpe'], ore: 12, nome: 'Bianca' }); expect([v.uid, g.uid]).not.toContain(f.uid);
    f.ore = 30; expect(resaDi(f).aurei).toBeCloseTo(0.08); expect(resaDi(f).esperienza).toBeCloseTo(0.04); expect(1e7 - e.g!.stato.aurei).toBe(Math.round(aureiOra(40) / 1000) * 1000);
  });
  test('fallita: si perdono tutti e due e gli Aurei; dopo tre fallimenti di fila la quarta riesce', () => {
    const { b, e, c } = due(); b.m.caso.prova = () => false; expect(fondi(b, e, c)).toMatchObject({ ok: true, dati: { riuscito: false } }); expect(lista(e)).toEqual([]); expect(e.g!.stato.famigli!.falliti).toEqual([1, 0]);
    for (let i = 0; i < 2; i++) { const v = metti(b, e, 'volpe'), g = metti(b, e, 'gazza'); di(b, e, { azione: 'congeda', uid: attivo(e) }); fondi(b, e, { uid: v.uid, altro: g.uid, aspetto: v.uid }); } expect(e.g!.stato.famigli!.falliti).toEqual([3, 0]);
    const v = metti(b, e, 'volpe'), g = metti(b, e, 'gazza'); di(b, e, { azione: 'congeda', uid: attivo(e) }); expect(preventivoFusione(v, g, 40, e.g!.stato.famigli!.falliti)).toMatchObject({ sicura: true, riuscita: 1 }); expect(fondi(b, e, { uid: v.uid, altro: g.uid, aspetto: v.uid })).toMatchObject({ dati: { riuscito: true } }); expect(e.g!.stato.famigli!.falliti).toEqual([0, 0]);
  });
  test('70% e 45%, costo di una e tre ore di caccia', () => {
    const f = (...da: string[]): Famiglio => ({ uid: da.join(), specie: da[0]!, da, ore: 30 }); expect(preventivoFusione(f('volpe'), f('gazza'), 50)).toMatchObject({ utilita: 2, riuscita: 0.7, aurei: Math.round(aureiOra(50) / 1000) * 1000 }); expect(preventivoFusione(f('volpe', 'gazza'), f('lupacchiotto'), 50)).toMatchObject({ utilita: 3, riuscita: 0.45, aurei: Math.round((aureiOra(50) * 3) / 1000) * 1000 });
    expect(preventivoFusione(f('leoncino'), f('gazza'), 80).utilita).toBe(3); expect(preventivoFusione(f('leoncino'), f('draghetto'), 80).motivo).toBe('famiglio.doppione'); expect(preventivoFusione(f('leoncino', 'gazza'), f('tartaruga'), 80).motivo).toBe('famiglio.troppe'); expect(preventivoFusione(f('volpe'), f('gazza'), 29).motivo).toBe('livello');
    const { b, e, c } = due(); let si = 0; for (let i = 0; i < 1500; i++) { e.g!.stato.aurei = 1e7; e.g!.stato.famigli!.falliti = [0, 0]; e.g!.stato.famigli!.lista = [{ uid: c.uid, specie: 'volpe', da: ['volpe'], ore: 30 }, { uid: c.altro, specie: 'gazza', da: ['gazza'], ore: 30 }]; di(b, e, { azione: 'prepara', ...c }); (b.m as { ora: number }).ora += 2; if (di(b, e, { azione: 'fondi', ...c }).dati.riuscito) si++; } expect(si / 1500).toBeGreaterThan(0.66); expect(si / 1500).toBeLessThan(0.74);
  });
  test('non si può: Cucciolo, bloccato, quello che ti segue, lo stesso due volte, senza Aurei, lontano dall\'Allevatrice; non cambia niente', () => {
    const { b, e, v, g, c } = due(40, true), prima = () => JSON.stringify(lista(e)); v.ore = 3; expect(fondi(b, e, c).motivo).toBe('famiglio.cucciolo'); v.ore = 30; di(b, e, { azione: 'blocca', uid: v.uid, si: true }); expect(fondi(b, e, c).motivo).toBe('famiglio.bloccato'); di(b, e, { azione: 'blocca', uid: v.uid, si: false });
    const p = prima(); di(b, e, { azione: 'chiama', uid: v.uid }); expect(fondi(b, e, c).motivo).toBe('famiglio.attivo'); di(b, e, { azione: 'congeda', uid: v.uid }); expect(fondi(b, e, { ...c, altro: v.uid }).motivo).toBe('famiglio.due'); expect(fondi(b, e, { ...c, aspetto: 'altro' }).motivo).toBe('famiglio.due');
    e.x = 60; expect(fondi(b, e, c).motivo).toBe('lontano'); e.x = 0; e.g!.stato.aurei = 5; expect(fondi(b, e, c).motivo).toBe('aurei'); expect(prima()).toBe(p); expect(g.ore).toBe(30);
  });
  test('senza tenere premuto due secondi non parte, e vale solo per quei due e quell\'aspetto', () => {
    const { b, e, v, c } = due(); expect(di(b, e, { azione: 'fondi', ...c }).motivo).toBe('famiglio.tieni'); expect(fondi(b, e, c, 1).motivo).toBe('famiglio.tieni'); di(b, e, { azione: 'prepara', ...c }); b.avanza(2); expect(di(b, e, { azione: 'fondi', ...c, aspetto: v.uid }).motivo).toBe('famiglio.tieni'); expect(lista(e)).toHaveLength(2);
  });
  test('premuta due volte: si paga una volta e nasce un solo famiglio, anche con due richieste diverse', () => {
    const { b, e, c } = due(); b.m.caso.prova = () => true; di(b, e, { azione: 'prepara', ...c }); b.avanza(2); const x = { t: 'famiglio', op: 'uguale', azione: 'fondi', ...c } as Comando; b.sim.comando(e.id, x); const dopo = e.g!.stato.aurei; b.sim.comando(e.id, x); expect(di(b, e, { azione: 'fondi', ...c }).ok).toBe(false); expect(di(b, e, { azione: 'prepara', ...c }).motivo).toBe('famiglio.due'); expect([lista(e).length, e.g!.stato.aurei]).toEqual([1, dopo]);
  });
  test('quello fuso resta nei tetti: 8% ogni utilità, 15% di velocità di caccia in tutto', () => {
    const r = resaDi({ specie: 'draghetto', da: ['draghetto', 'lupacchiotto', 'lucertola'], ore: 30 }), veloci = ['esperienza', 'bersaglio', 'area', 'grossa', 'danno'] as const; for (const v of Object.values(r)) expect(v).toBeLessThanOrEqual(0.08); expect(veloci.reduce((s, u) => s + (r[u] ?? 0), 0)).toBeLessThanOrEqual(0.15 + 1e-9);
  });
});
