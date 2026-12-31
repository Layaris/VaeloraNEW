// Cibo, carattere e nido dei famigli (docs/29, 180-182). Accesi il 30/12/2026: ogni prova parte da spenti e accende quello che le serve, così si prova anche che da spenti non lasciano traccia.
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import type { Comando, Famiglio } from '@vaelora/protocol';
import { ABITUDINI, carattereDi, CATALOGO, covaDi, covata, DATI, INDOLI, panciaDi, saziaDi, SPECIE } from '@vaelora/shared';
import { fantoccio } from '../combattimento/banco.ts';
import { type Banco, banco, mappaPiatta } from '../mondo/banco.ts';
import type { Entita } from '../nucleo.ts';
import { creaSimulazione } from '../simulazione.ts';

const F = DATI.famigli; let n = 0;
type Che = 'cibo' | 'carattere' | 'nido'; const accendi = (...c: Che[]) => { for (const k of c) (F[k] as { approvato: boolean }).approvato = true; };
const NEI_DATI = [F.cibo.approvato, F.carattere.approvato, F.nido.approvato], tutti = (si: boolean) => { for (const k of ['cibo', 'carattere', 'nido'] as const) (F[k] as { approvato: boolean }).approvato = si; };
beforeEach(() => tutti(false)); afterEach(() => tutti(true));
const di = (b: Banco, e: Entita, c: object) => { b.sim.comando(e.id, { t: 'famiglio', op: 'v' + ++n, ...c } as Comando); return b.tipo('esito').at(-1) as { ok: boolean; motivo?: string; dati?: any }; };
const mondo = (livello = 30, mappa: Parameters<typeof banco>[0] = {}) => { const b = banco(mappa), e = b.giocatore(0, 0, livello); e.g!.stato.borsa.fill(null); return { b, e }; };
const metti = (b: Banco, e: Entita, specie: string, ore = 30): Famiglio => { const { uid } = b.m.s.famigli!.dai(e, specie).dati as { uid: string }, f = e.g!.stato.famigli!.lista.find((x) => x.uid === uid)!; f.ore = ore; di(b, e, { azione: 'congeda', uid: e.g!.stato.famiglio?.uid ?? uid }); di(b, e, { azione: 'chiama', uid }); return f; };
const inBorsa = (b: Banco, e: Entita, id: string, quanti = 1) => { b.m.s.oggetti.dai(e, b.m.s.oggetti.crea(id, { quanti })); return e.g!.stato.borsa.filter((o) => o?.id === id).at(-1)!; };
const ORE = (h: number) => h * 3600, sposta = (b: Banco, s: number) => { const p = b.m.adesso.bind(b.m), da = s; b.m.adesso = () => p() + da; };

describe('spento: il gioco è quello di prima', () => {
  test('nei dati sono accesi tutti e tre (Daniele, 30/12)', () => { expect(NEI_DATI).toEqual([true, true, true]); });
  test('nessun campo nuovo nella scheda né addosso, l\'uovo si apre subito, i comandi nuovi non fanno niente', () => {
    const { b, e } = mondo(20), uovo = inBorsa(b, e, 'uovo_gufetto'), pesce = inBorsa(b, e, 'trota_di_lumeria', 3); expect(di(b, e, { azione: 'cova', uid: uovo.uid }).motivo).toBe('famiglio.spento'); for (const azione of ['scalda', 'schiudi', 'riprendi']) expect(di(b, e, { azione }).motivo).toBe('famiglio.spento');
    b.sim.comando(e.id, { t: 'usa', op: 'apre', casella: e.g!.stato.borsa.findIndex((o) => o?.uid === uovo.uid) }); const f = e.g!.stato.famigli!.lista[0]!; expect(Object.keys(f).sort()).toEqual(['da', 'ore', 'specie', 'uid']);
    b.avanza(200); expect(di(b, e, { azione: 'nutri', uid: f.uid, altro: pesce.uid }).motivo).toBe('famiglio.spento'); expect(di(b, e, { azione: 'accarezza', uid: f.uid }).motivo).toBe('famiglio.spento'); expect(pesce.quanti).toBe(3);
    expect(Object.keys(f).sort()).toEqual(['da', 'ore', 'specie', 'uid']); expect(e.famiglio).toEqual({ specie: 'gufetto', stadio: 1 }); expect(Object.keys(e.g!.stato.famigli!).sort()).toEqual(['falliti', 'lista']);
  });
  test('stesso seme, stessa partita: mezz\'ora di caccia uguale, evento per evento, con l\'acceso che cambia solo i suoi campi', () => {
    const gioca = (acceso: boolean) => { if (acceso) accendi('cibo', 'carattere'); const { b, e } = mondo(30); metti(b, e, 'lupacchiotto'); b.eventi.length = 0; const t = fantoccio(b as never, 0, 2, { livello: 30, vita: 1e7 });
      for (let i = 0; i < 400; i++) { b.m.s.combattimento.infliggi(e, t, { coeff: 1, tipo: 'normale' }); b.avanza(0.5); } return { colpi: b.tipo('colpo').map((c) => [c.danno, c.mossa]), tiro: b.m.caso.numero() }; };
    const spento = gioca(false); expect(spento.colpi.length).toBeGreaterThan(400); expect(gioca(true)).toEqual(spento);   // da sazio rende uguale, e non si consuma nessun tiro di dado
  });
});

describe('il cibo', () => {
  test('ogni preferito esiste, si mangia, e ce l\'hanno tutti e dieci; quello che non è cibo no', () => {
    for (const s of SPECIE.keys()) { const id = (F.cibo.preferiti as Record<string, string>)[s]!; expect(CATALOGO.has(id), s).toBe(true); expect(saziaDi(s, id)).toMatchObject({ preferito: true }); expect(saziaDi(s, id).vale).toBeGreaterThan(saziaDi(s, 'salvia_del_borgo').vale); }
    for (const id of ['scheggia_mistica', 'verme_di_terra', 'uovo_volpe', 'spada_1', 'nessuna_cosa']) expect(saziaDi('volpe', id).vale).toBe(0);
  });
  test('in otto ore di gioco passa da pieno a vuoto: lo dice due volte, poi non aiuta, ma resta e cresce; mangia e riprende', () => {
    accendi('cibo'); const { b, e } = mondo(30), f = metti(b, e, 'volpe', 5), S = b.m.s.famigli!; expect(S.vale(e, 'esperienza')).toBeGreaterThan(0); b.eventi.length = 0; f.pancia = 0.26; b.avanza(600); expect(b.tipo('annuncio').map((x) => x.chiave)).toEqual(['famiglio.ha_fame']); expect(f.pancia).toBeCloseTo(0.26 - 1 / 48, 2);
    expect(S.vale(e, 'esperienza')).toBeGreaterThan(0); f.pancia = 0.001; b.avanza(121); expect(f.pancia).toBe(0); expect(b.tipo('annuncio').map((x) => x.chiave)).toEqual(['famiglio.ha_fame', 'famiglio.affamato']); expect([S.vale(e, 'esperienza'), e.famiglio!.fame]).toEqual([0, true]);
    b.avanza(600); expect(b.tipo('annuncio')).toHaveLength(2); expect(e.g!.stato.famigli!.lista).toContain(f); const prima = f.ore; S.cresce(e, 1e6); expect(f.ore).toBeGreaterThan(prima);
    const o = inBorsa(b, e, 'trota_di_lumeria', 2), r = di(b, e, { azione: 'nutri', uid: f.uid, altro: o.uid }); expect(r).toMatchObject({ ok: true, dati: { pancia: 0.4, preferito: false } }); expect(o.quanti).toBe(1); expect(e.famiglio!.fame).toBeUndefined(); expect(S.vale(e, 'esperienza')).toBeGreaterThan(0); expect(b.tipo('famiglio').at(-1)).toMatchObject({ fa: 'mangia', chi: e.id });
  });
  test('affamato non colpisce, non raccoglie e non segnala', () => {
    accendi('cibo'); const { b, e } = mondo(30), t = fantoccio(b as never, 0, 2, { livello: 30, vita: 1e6 }), l = metti(b, e, 'lupacchiotto'); l.pancia = 0; b.eventi.length = 0; for (let i = 0; i < 20; i++) { b.m.s.combattimento.infliggi(e, t, { coeff: 1, tipo: 'normale' }); b.avanza(0.5); } expect(b.tipo('colpo').filter((c) => c.mossa === 'famiglio')).toEqual([]);
    const r = metti(b, e, 'riccio'); r.pancia = 0; b.m.s.oggetti.lascia(4, 0, [{ oggetto: b.m.s.oggetti.crea('spada_1') }], [e.id]); b.avanza(2); expect(b.tipo('famiglio').filter((x) => x.fa === 'raccoglie')).toEqual([]);
  });
  test('il preferito vale di più e si scopre assaggiandolo; da sazio, o se non è cibo, o se è bloccato, non si consuma niente', () => {
    accendi('cibo'); const { b, e } = mondo(30), f = metti(b, e, 'lupacchiotto'), c = inBorsa(b, e, 'carpa_dorata', 5), s = inBorsa(b, e, 'scheggia_mistica'); const da = (uid: string | undefined) => di(b, e, { azione: 'nutri', uid: f.uid, altro: uid });
    expect(da(c.uid).motivo).toBe('famiglio.sazio'); f.pancia = 0.2; expect(da(s.uid).motivo).toBe('famiglio.non_mangia'); expect(da('altro').motivo).toBe('vuota'); expect(da(undefined).motivo).toBe('vuota'); c.bloccato = true; expect(da(c.uid).motivo).toBe('bloccato'); delete c.bloccato; expect([c.quanti, s.quanti, f.gusto]).toEqual([5, 1, undefined]);
    expect(da(c.uid).dati).toMatchObject({ preferito: true }); expect(f.pancia).toBeCloseTo(0.8, 3); expect(f.gusto).toBe(true); expect(b.tipo('famiglio').at(-1)).toMatchObject({ gusto: true }); expect(c.quanti).toBe(4);
  });
  test('la stessa richiesta due volte consuma un pesce solo; si dà solo a chi segue', () => {
    accendi('cibo'); const { b, e } = mondo(30), g = metti(b, e, 'gufetto'), f = metti(b, e, 'volpe'), o = inBorsa(b, e, 'carpa_dorata', 5); f.pancia = 0; const q = { t: 'famiglio', op: 'due', azione: 'nutri', uid: f.uid, altro: o.uid } as Comando; b.sim.comando(e.id, q); b.sim.comando(e.id, q); expect(o.quanti).toBe(4); expect(di(b, e, { azione: 'nutri', uid: g.uid, altro: o.uid }).motivo).toBe('famiglio.non_segue');
  });
  test('a riposo torna su da solo, ma solo fino a metà; cambiarlo di continuo non lo sfama', () => {
    accendi('cibo'); const { b, e } = mondo(30), f = metti(b, e, 'volpe'), g = metti(b, e, 'gufetto'); f.pancia = 0; f.visto = b.m.adesso(); sposta(b, ORE(6)); expect(panciaDi(f, b.m.adesso())).toBeCloseTo(0.25, 2); sposta(b, ORE(100)); expect(panciaDi(f, b.m.adesso())).toBe(0.5); di(b, e, { azione: 'chiama', uid: f.uid }); expect(f.pancia).toBe(0.5);
    f.pancia = 0.3; for (let i = 0; i < 60; i++) { b.avanza(30); di(b, e, { azione: 'chiama', uid: g.uid }); di(b, e, { azione: 'chiama', uid: f.uid }); } expect(f.pancia).toBeCloseTo(0.3 - 0.5 / 8, 1); expect(f.pancia).toBeLessThan(0.25);
  });
  test('uscendo si salva quanta fame ha; rientrando dopo un giorno è a metà, non a zero', () => {
    accendi('cibo', 'carattere'); const mappa = mappaPiatta(), entra = { t: 'entra', nome: 'Prova', classe: 'ninja', corpo: 'f', regno: 'umbrar' } as const, s = creaSimulazione({ mappa, seme: 3, inizio: 1000 }), e = s.mondo.giocatori.get(s.entra(entra))!; e.livello = e.g!.stato.livello = 40; s.mondo.s.famigli!.dai(e, 'volpe'); const f = e.g!.stato.famigli!.lista[0]!; f.pancia = 0.1; for (let i = 0; i < 20 * 30; i++) s.passo();
    const salvato = JSON.parse(JSON.stringify(s.esci(e.id))), k = salvato.stato.famigli.lista[0]; expect(k.pancia).toBeCloseTo(0.1 - 30 / 28800, 4); expect(k.visto).toBeGreaterThanOrEqual(1029); const s2 = creaSimulazione({ mappa, seme: 4, inizio: 1030 + ORE(24) }), e2 = s2.mondo.giocatori.get(s2.entra(entra, salvato))!, g = e2.g!.stato.famigli!.lista[0]!; expect(g.pancia).toBe(0.5); expect(g.nato).toBe(k.nato); expect(carattereDi(g)).toEqual(carattereDi(f));
  });
  test('pochi messaggi: in un\'ora la scheda dei famigli parte al massimo tre volte', () => {
    accendi('cibo'); const { b, e } = mondo(30); metti(b, e, 'volpe'); let volte = 0; const p = b.m.sporca.bind(b.m); b.m.sporca = (x, ...c) => { if (c.includes('famigli')) volte++; p(x, ...c); }; b.avanza(3600); expect(volte).toBeGreaterThan(0); expect(volte).toBeLessThanOrEqual(3);
  });
});

describe('il carattere', () => {
  test('viene dal nome proprio: sempre uguale, due abitudini diverse, e tutte le combinazioni escono', () => {
    const visti = new Map<string, number>(); for (let i = 0; i < 9000; i++) { const c = carattereDi({ uid: `ab${i}-${i.toString(36)}-x${i * 7}` }); expect(c.abitudini[0]).not.toBe(c.abitudini[1]); expect(INDOLI.has(c.indole) && c.abitudini.every((a) => ABITUDINI.has(a))).toBe(true); const k = c.indole + [...c.abitudini].sort().join(); visti.set(k, (visti.get(k) ?? 0) + 1); }
    expect(visti.size).toBe(6 * 15); expect(Math.min(...visti.values())).toBeGreaterThan(50); expect(Math.max(...visti.values())).toBeLessThan(170);
  });
  test('si vede addosso, non cambia i numeri; una carezza ogni tanto, mai in combattimento', () => {
    accendi('carattere'); const { b, e } = mondo(30), f = metti(b, e, 'volpe'), c = carattereDi(f); expect(e.famiglio).toMatchObject({ indole: c.indole, abitudini: c.abitudini }); expect(f.nato).toBe(Math.floor(b.m.adesso())); expect(b.m.s.famigli!.vale(e, 'esperienza')).toBeCloseTo(0.05);
    expect(di(b, e, { azione: 'accarezza', uid: f.uid }).ok).toBe(true); expect(b.tipo('famiglio').at(-1)).toMatchObject({ fa: 'carezza' }); expect(di(b, e, { azione: 'accarezza', uid: f.uid }).motivo).toBe('famiglio.carezza_presto'); b.avanza(F.carattere.carezza + 0.1); expect(di(b, e, { azione: 'accarezza', uid: f.uid }).ok).toBe(true);
    b.avanza(30); b.m.s.combattimento.infliggi(e, fantoccio(b as never, 0, 2, { livello: 30 }), { coeff: 1, tipo: 'normale' }); expect(di(b, e, { azione: 'accarezza', uid: f.uid }).motivo).toBe('in_combattimento');
  });
  test('chi nasce da una fusione tiene il carattere di chi gli dà l\'aspetto, e la fame del più affamato', () => {
    accendi('cibo', 'carattere'); const { b, e } = mondo(60), a = metti(b, e, 'volpe'), c = metti(b, e, 'lucertola'), g = metti(b, e, 'gufetto'); expect(g).toBeDefined(); a.pancia = 0.7; c.pancia = 0.2; a.gusto = true; e.g!.stato.aurei = 1e9; e.g!.stato.famigli!.falliti = [3, 3]; const q = { uid: a.uid, altro: c.uid, aspetto: a.uid }; expect(di(b, e, { azione: 'prepara', ...q }).ok).toBe(true); b.avanza(2);
    const r = di(b, e, { azione: 'fondi', ...q }); expect(r.dati.riuscito).toBe(true); const f = e.g!.stato.famigli!.lista.find((x) => x.uid === r.dati.uid)!; expect(carattereDi(f)).toEqual(carattereDi(a)); expect(f.gusto).toBe(true); expect(f.pancia).toBeLessThan(0.3); expect(f.da).toEqual(['volpe', 'lucertola']);
  });
});

describe('il nido', () => {
  const ALLEV = { png: [{ id: 'allevatrice', nome: 'Allevatrice', x: 0, z: 3 }] } as never;
  const nel = (id = 'uovo_volpe', livello = 30) => { accendi('nido'); const { b, e } = mondo(livello, ALLEV), o = inBorsa(b, e, id); return { b, e, o }; };
  test('l\'uovo non si apre più dalla borsa: cova quanto dice la sua rarità, e si schiude solo quando è ora', () => {
    const { b, e, o } = nel(); b.sim.comando(e.id, { t: 'usa', op: 'x', casella: e.g!.stato.borsa.indexOf(o) }); expect((b.tipo('esito').at(-1) as { motivo: string }).motivo).toBe('famiglio.nel_nido'); expect(e.g!.stato.borsa).toContain(o);
    const r = di(b, e, { azione: 'cova', uid: o.uid }), N = e.g!.stato.famigli!.nido!; expect(r.ok).toBe(true); expect(N.fino - Math.floor(b.m.adesso())).toBe(ORE(2)); expect(e.g!.stato.borsa.every((x) => !x)).toBe(true); expect(covata(N, b.m.adesso()).fatta).toBeLessThan(0.01);
    sposta(b, ORE(1)); expect(covata(N, b.m.adesso()).fatta).toBeCloseTo(0.5, 2); expect(di(b, e, { azione: 'schiudi' })).toMatchObject({ ok: false, motivo: 'attesa' }); expect(e.g!.stato.famigli!.lista).toEqual([]);
    sposta(b, ORE(1)); const s = di(b, e, { azione: 'schiudi' }); expect(s).toMatchObject({ ok: true, dati: { specie: 'volpe' } }); expect(e.g!.stato.famigli!.nido).toBeUndefined(); expect(e.g!.stato.famigli!.lista.map((f) => [f.specie, f.ore])).toEqual([['volpe', 0]]); expect(b.tipo('famiglio').at(-1)).toMatchObject({ fa: 'schiude' }); expect(di(b, e, { azione: 'schiudi' }).motivo).toBe('famiglio.nido_vuoto');
  });
  test('una scaldata toglie un decimo, a distanza di tempo e al massimo tre volte', () => {
    const { b, e, o } = nel(); di(b, e, { azione: 'cova', uid: o.uid }); const N = e.g!.stato.famigli!.nido!, fino = N.fino; expect(di(b, e, { azione: 'scalda' }).ok).toBe(true); expect(di(b, e, { azione: 'scalda' })).toMatchObject({ ok: false, motivo: 'attesa' }); for (let i = 0; i < 2; i++) { sposta(b, 15 * 60 + 1); expect(di(b, e, { azione: 'scalda' }).ok).toBe(true); } sposta(b, 15 * 60 + 1); expect(di(b, e, { azione: 'scalda' }).motivo).toBe('famiglio.caldo'); expect(fino - N.fino).toBe(covaDi('volpe') * 0.3);
  });
  test('uno alla volta, solo dall\'Allevatrice, solo un uovo vero, sbloccato e del proprio livello', () => {
    const { b, e, o } = nel(), alto = inBorsa(b, e, 'uovo_leoncino'), s = inBorsa(b, e, 'scheggia_mistica'), cova = (uid?: string) => di(b, e, { azione: 'cova', uid }).motivo; expect(cova(alto.uid)).toBe('livello'); expect(cova(s.uid)).toBe('vuota'); expect(cova()).toBe('vuota'); o.bloccato = true; expect(cova(o.uid)).toBe('bloccato'); delete o.bloccato; e.x = 100; expect(cova(o.uid)).toBe('lontano'); e.x = 0; e.z = 0; expect(cova(o.uid)).toBeUndefined(); expect(cova(inBorsa(b, e, 'uovo_gufetto').uid)).toBe('famiglio.nido_pieno');
  });
  test('ci si ripensa: l\'uovo torna in borsa intero, con lo stesso nome; con la borsa piena resta nel nido', () => {
    const { b, e, o } = nel(), uid = o.uid; di(b, e, { azione: 'cova', uid }); e.g!.stato.borsa.fill(b.m.s.oggetti.crea('spada_1')); expect(di(b, e, { azione: 'riprendi' }).motivo).toBe('borsa_piena'); expect(e.g!.stato.famigli!.nido).toBeDefined(); e.g!.stato.borsa.fill(null); expect(di(b, e, { azione: 'riprendi' }).ok).toBe(true); expect(e.g!.stato.borsa.filter(Boolean)).toMatchObject([{ uid, id: 'uovo_volpe', quanti: 1 }]); expect(e.g!.stato.famigli!.nido).toBeUndefined();
  });
  test('cova anche da scollegati; se il nido si spegne, chi aveva un uovo dentro non lo perde', () => {
    accendi('nido'); const mappa = mappaPiatta(), entra = { t: 'entra', nome: 'Prova', classe: 'ninja', corpo: 'f', regno: 'umbrar' } as const, s = creaSimulazione({ mappa, seme: 3, inizio: 1000 }), e = s.mondo.giocatori.get(s.entra(entra))!; e.livello = e.g!.stato.livello = 40; const o = s.mondo.s.oggetti.crea('uovo_volpe'); s.mondo.s.oggetti.dai(e, o); s.comando(e.id, { t: 'famiglio', op: 'c', azione: 'cova', uid: e.g!.stato.borsa.find((x) => x?.id === 'uovo_volpe')!.uid }); expect(e.g!.stato.famigli!.nido).toBeDefined();
    const salvato = JSON.parse(JSON.stringify(s.esci(e.id))); (F.nido as { approvato: boolean }).approvato = false; const s2 = creaSimulazione({ mappa, seme: 4, inizio: 1000 + ORE(3) }), e2 = s2.mondo.giocatori.get(s2.entra(entra, salvato))!; s2.comando(e2.id, { t: 'famiglio', op: 'd', azione: 'schiudi' }); expect(e2.g!.stato.famigli!.lista.map((f) => f.specie)).toEqual(['volpe']);
  });
  test('una covata per ogni rarità, e nessun modo di pagare per fare prima', () => { for (const s of SPECIE.keys()) expect(covaDi(s)).toBeGreaterThan(0); expect(JSON.stringify(F.nido)).not.toMatch(/aurei|gemme|prezzo/i); });
});
