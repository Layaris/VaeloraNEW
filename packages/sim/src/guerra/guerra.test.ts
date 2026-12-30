// Le Tre Torri: iscrizione, squadre, conquista, punti, chi si può colpire, rientro, fine, linea caduta. Tutto con la simulazione vera.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { caricaMappa, MAPPA_CRIPTA, MAPPA_TORRI, torri as L } from '@vaelora/mappe';
import { type Evento, PASSO, type StatoGuerra } from '@vaelora/protocol';
import { aureiDiCaccia, DATI, EVENTO_GUERRA, GUERRA, oraItaliana } from '@vaelora/shared';
import { salvatoPer } from '../cripta/squadra.ts';
import type { Entita, Salvataggio } from '../nucleo.ts';
import { creaSimulazione, type Simulazione } from '../simulazione.ts';
import { creaFinti, salvatoGuerra } from './finti.ts';
import { aiutoPer, bigliettoGuerra, contributo, fuoriDalCampo, puoCombattere } from './index.ts';
import { dividi, faiSquadre } from './squadre.ts';
import { avanza, secondiPer, type Torre } from './torre.ts';

const R = GUERRA.regole, P = GUERRA.proposte, DURATA = EVENTO_GUERRA.durata * 60;
/** le 20:30 italiane del 15/1/2027 */ const SERA = (() => { const t = Date.UTC(2027, 0, 15, 12) / 1000; return t - oraItaliana(t).secondi + 20.5 * 3600; })();
interface Prova { sim: Simulazione; eventi: Evento[]; passa: { chi: Entita; verso: string }[]; vai(s: number, ogni?: () => void): void }
function apri(mappa: string, inizio: number, canale?: number): Prova {
  const sim = creaSimulazione({ mappa: mappa === MAPPA_TORRI ? caricaMappa(mappa) : { ...caricaMappa(mappa), branchi: [], covi: [], apparizioni: [], pietre: [] }, seme: 5, inizio, ...(canale && { canale }) }), eventi: Evento[] = [], passa: Prova['passa'] = [], vero = sim.mondo.manda;
  sim.mondo.manda = (e, a) => { eventi.push(e); vero(e, a); }; sim.mondo.quando('passa', (p) => passa.push(p)); return { sim, eventi, passa, vai(s, ogni) { for (let k = Math.round(s / PASSO); k > 0; k--) { sim.passo(); ogni?.(); } } };
}
const entra = (p: Prova, nome: string, s: Salvataggio) => p.sim.mondo.giocatori.get(p.sim.entra({ t: 'entra', nome, classe: s.stato.classe, corpo: 'm', regno: 'solenne' }, s))!;
const nuovo = (nome: string, livello = 20, via = 'via_lama') => { const s = salvatoPer(via, livello, nome); delete (s.extra.oggetti as any).cripta; return s; };
const cmd = (p: Prova, e: Entita, azione: any, op: string) => p.sim.comando(e.id, { t: 'guerra', op, azione }), esito = (p: Prova, op: string) => p.eventi.filter((e) => e.t === 'esito' && e.op === op).at(-1) as any;
const stato = (p: Prova) => (p.eventi.filter((e) => e.t === 'guerra' && e.stato).at(-1) as any).stato as StatoGuerra, fatti = (p: Prova, cosa: string) => p.eventi.flatMap((e) => (e.t === 'guerra' && e.fatto?.cosa === cosa ? [e.fatto as any] : []));
/** un campo già in battaglia con tanti Falchi e Orsi fermi, fuori dai campi base */
function campo(falchi: number, orsi: number, o: { livello?: number } = {}) {
  const p = apri(MAPPA_TORRI, SERA), g = [falchi, orsi].map((n, s) => Array.from({ length: n }, (_, i) => entra(p, 'FO'[s] + 'abcdefghilmnop'[i]!, salvatoGuerra('via_lama', o.livello ?? 20, 'FO'[s] + 'abcdefghilmnop'[i]!, { id: '1', inizio: SERA, squadra: s as 0 | 1 }))));
  p.vai(0.5); g.flat().forEach((e, i) => { e.x = (e.squadra ? 30 : -30) + (i % 7) * 1.5; e.z = -8 + Math.floor(i / 7) * 2; }); return { p, f: g[0]!, o: g[1]! };
}
const metti = (e: Entita, x: number, z: number) => { e.x = x; e.z = z; };
const uccidi = (p: Prova, da: Entita, a: Entita) => { for (let k = 0; k < 60 && !a.morto; k++) p.sim.mondo.s.combattimento.infliggi(da, a, { coeff: 0, tipo: 'normale', fisso: 1e7 }); };
const [ALBA, VESPRO, GUADO] = L.TORRI;

describe('la mappa', () => {
  it('è uguale per le due squadre e nessun posto importante è dentro a un ostacolo', () => {
    for (let x = -96; x < 97; x += 7) for (let z = -64; z < 65; z += 7) expect(L.altezzaCampo(x, z)).toBeCloseTo(L.altezzaCampo(-x, -z), 6);
    expect(Math.hypot(L.BASI[1].x - ALBA.x, L.BASI[1].z - ALBA.z)).toBeCloseTo(Math.hypot(L.BASI[0].x - VESPRO.x, L.BASI[0].z - VESPRO.z), 6); expect([GUADO.x, GUADO.z]).toEqual([0, 0]);
    // a porte aperte si esce dritti, dal centro del campo
    for (const b of L.BASI) for (const o of L.ostacoliCampo(false)) if (o.f === 'rett') for (let r = 0; r < 20; r += 0.2) { const x = b.x + Math.sin(b.dir) * r - o.x, z = b.z + Math.cos(b.dir) * r - o.z, c = Math.cos(o.giro), s = Math.sin(o.giro); expect(Math.abs(x * c - z * s) < o.mx + 0.45 && Math.abs(x * s + z * c) < o.mz + 0.45).toBe(false); }
    const p = apri(MAPPA_TORRI, SERA), m = p.sim.mondo; for (const q of [...L.POSTI_PIETRA.flat(), ...L.COVI]) { const e = m.aggiungi({ tipo: 'mostro', modello: 'x', nome: 'x', livello: 1, x: q.x, z: q.z }); expect(m.s.combattimento.sposta(e, 0.3, 0), JSON.stringify(q)).toBe(true); m.togli(e.id, 'uscito'); }
  });
});

describe('le squadre', () => {
  const g = (id: number, livello = 20, classe = 'guerriero', gruppo?: number) => ({ id, livello, classe, ...(gruppo !== undefined && { gruppo }) }), lati = (l: ReturnType<typeof g>[]) => { const r = faiSquadre(l); return [0, 1].map((s) => l.filter((x) => r.get(x.id) === s)); };
  it('pari di numero, di livello e di classi', () => {
    const C = ['guerriero', 'ninja', 'eclissario', 'sciamana'], l = Array.from({ length: 40 }, (_, i) => g(i, 15 + ((i * 7) % 30), C[(i * i) % 4]!)), [a, b] = lati(l) as any; expect(a.length).toBe(20); const media = (q: any[]) => q.reduce((n, x) => n + x.livello, 0) / q.length; expect(Math.abs(media(a) - media(b))).toBeLessThan(0.5); for (const c of C) expect(Math.abs(a.filter((x: any) => x.classe === c).length - b.filter((x: any) => x.classe === c).length)).toBeLessThanOrEqual(2);
    expect([...faiSquadre(l)]).toEqual([...faiSquadre([...l].reverse())].sort((p, q) => [...faiSquadre(l).keys()].indexOf(p[0]) - [...faiSquadre(l).keys()].indexOf(q[0])));
  });
  it('un gruppo resta insieme; si divide solo se altrimenti i numeri non tornano', () => {
    const insieme = (l: ReturnType<typeof g>[], q: number) => { const r = faiSquadre(l); return new Set(l.filter((x) => x.gruppo === q).map((x) => r.get(x.id))).size === 1; };
    const l = [...[1, 2, 3, 4].map((i) => g(i, 40, 'ninja', 1)), ...[5, 6, 7].map((i) => g(i, 20, 'ninja', 2)), ...[8, 9, 10, 11, 12].map((i) => g(i))]; expect(insieme(l, 1)).toBe(true); expect(insieme(l, 2)).toBe(true); expect(lati(l).map((x) => x.length)).toEqual([6, 6]);
    const solo8 = [...Array.from({ length: 8 }, (_, i) => g(i, 20, 'ninja', 1)), g(20), g(21)]; expect(lati(solo8).map((x) => x.length).sort()).toEqual([5, 5]);
  });
  it('più di 160: due guerre con lo stesso numero, i gruppi interi', () => {
    const l = Array.from({ length: 200 }, (_, i) => g(i, 20, 'ninja', i < 80 ? i >> 3 : undefined)), r = dividi(l, 160); expect(r.map((x) => x.length)).toEqual([100, 100]); for (let q = 0; q < 10; q++) expect(r.filter((x) => x.some((y) => y.gruppo === q)).length).toBe(1);
  });
});

describe('la conquista, da sola', () => {
  const quanto = (t: Torre, a: number, b: number, r = 0) => { let s = 0; for (; s < 400; s += 0.5) { if (avanza(t, a, b, r, 0.5)) return s + 0.5; } return s; };
  it('più giocatori più in fretta, oltre otto non cambia; prima torna libera e poi si prende', () => {
    expect(quanto({ di: null, v: 0 }, 1, 0)).toBeCloseTo(P.conquista.daSolo, 0); expect(quanto({ di: null, v: 0 }, 8, 0)).toBeCloseTo(P.conquista.inOtto, 0); expect(quanto({ di: null, v: 0 }, 30, 0)).toBeCloseTo(P.conquista.inOtto, 0); expect(secondiPer(4)).toBeLessThan(secondiPer(3));
    const t: Torre = { di: 0, v: 1 }; expect(quanto(t, 0, 8)).toBeCloseTo(P.conquista.inOtto, 0); expect(t.di).toBeNull(); expect(quanto(t, 0, 8)).toBeCloseTo(P.conquista.inOtto, 0); expect(t.di).toBe(1);
  });
  it('pari nel cerchio non si muove; vuota torna di chi era; i Razziatori la liberano ma non la prendono', () => {
    const t: Torre = { di: 0, v: 0.4 }; avanza(t, 3, 3, 0, 5); expect(t.v).toBe(0.4); expect(quanto({ di: 1, v: -0.3 }, 0, 0)).toBe(400); const u: Torre = { di: 1, v: -0.3 }; for (let i = 0; i < 200; i++) avanza(u, 0, 0, 0, 0.5); expect(u).toEqual({ di: 1, v: -1 });
    const r: Torre = { di: 1, v: -1 }; expect(quanto(r, 0, 0, 5)).toBeLessThan(P.conquista.daSolo); expect(r).toEqual({ di: null, v: 0 }); avanza(r, 0, 0, 5, 5); expect(r).toEqual({ di: null, v: 0 });
  });
  it('chi ha meno gente è più forte, fino al 15%', () => { expect(aiutoPer([10, 10])).toBeNull(); expect(aiutoPer([7, 10])).toEqual({ squadra: 0, quanto: 0.15 }); expect(aiutoPer([80, 20])).toEqual({ squadra: 1, quanto: 0.15 }); expect(aiutoPer([20, 17])!.quanto).toBeCloseTo(0.08, 2); expect(aiutoPer([5, 0])).toBeNull(); });
});

describe("l'iscrizione nella valle", () => {
  it('si apre alle 20:20, chiede il livello 15, si chiude un minuto prima e porta tutti nel campo; il gruppo resta insieme', () => {
    const p = apri('valle_lumeria', SERA - 11 * 60, 3), m = p.sim.mondo, g = Array.from({ length: 12 }, (_, i) => entra(p, 'Gio' + 'abcdefghilmn'[i], nuovo('Gio' + 'abcdefghilmn'[i], 20 + i))), piccolo = entra(p, 'Piccolo', nuovo('Piccolo', 14));
    for (const x of [g[1]!, g[2]!]) { p.sim.comando(g[0]!.id, { t: 'gruppo', azione: 'invita', chi: x.id }); p.sim.comando(x.id, { t: 'gruppo', azione: 'accetta', chi: g[0]!.id }); }
    cmd(p, g[0]!, 'guarda', 'x'); expect((p.eventi.at(-1) as any).invito).toMatchObject({ fase: 'niente', prossima: 60 }); cmd(p, g[0]!, 'partecipa', 'presto'); expect(esito(p, 'presto')).toMatchObject({ ok: false, motivo: 'guerra.chiusa' });
    p.vai(62); const inviti = p.sim.ritira(g[5]!.id).filter((e) => e.t === 'guerra') as any[]; expect(inviti.at(-1).invito).toMatchObject({ fase: 'aperta', puo: true, iscritto: false }); expect(p.sim.ritira(piccolo.id).some((e) => e.t === 'guerra')).toBe(false);
    cmd(p, piccolo, 'partecipa', 'p'); expect(esito(p, 'p')).toMatchObject({ ok: false, motivo: 'livello' }); for (const e of g) cmd(p, e, 'partecipa', 's' + e.id); cmd(p, g[11]!, 'ritira', 'r'); cmd(p, g[11]!, 'partecipa', 'r2'); expect(p.passa.length).toBe(0);
    p.vai(9 * 60); expect(p.passa.length).toBe(12); expect(new Set(p.passa.map((x) => x.verso)).size).toBe(1); expect(p.passa[0]!.verso).toMatch(/^campo_tre_torri\/\d{10}00300$/); expect(p.passa.map((x) => x.chi).indexOf(g[0]!)).toBe(11);
    const b = g.map((e) => (e.g!.oggetti as any).guerra); expect(b.filter((x) => x.squadra === 0).length).toBe(6); expect(new Set([b[0], b[1], b[2]].map((x) => x.squadra)).size).toBe(1); expect(b[0].inizio).toBe(SERA);
    const s = p.sim.esci(g[0]!.id)!, id = p.passa[0]!.verso.split('/')[1]!; expect(puoCombattere(s, id, SERA)).toBe(true); expect(puoCombattere(s, '9', SERA)).toBe(false); expect(puoCombattere(s, id, SERA + DURATA + 60)).toBe(false); expect(fuoriDalCampo(bigliettoGuerra(s))).toBe('valle_lumeria/3');
    // chi arriva tardi entra finché c'è posto e tempo
    cmd(p, piccolo, 'entra', 'pe'); expect(esito(p, 'pe').motivo).toBe('livello'); const tardi = entra(p, 'Tardi', nuovo('Tardi')); cmd(p, tardi, 'entra', 't'); expect(esito(p, 't').ok).toBe(true); expect((tardi.g!.oggetti as any).guerra).toMatchObject({ id, inizio: SERA }); expect((tardi.g!.oggetti as any).guerra.squadra).toBeUndefined(); void m;
  });
  it('in pochi non si parte e lo si dice; chi combatte non viene portato via ma può entrare dopo', () => {
    const p = apri('valle_lumeria', SERA - 65, 1), a = entra(p, 'Aldo', nuovo('Aldo')); p.vai(1); cmd(p, a, 'partecipa', '1'); expect(esito(p, '1').ok).toBe(true); p.vai(6); expect(p.passa.length).toBe(0); expect(p.eventi.some((e) => e.t === 'annuncio' && e.chiave === 'guerra.annullata')).toBe(true);
    const q = apri('valle_lumeria', SERA - 65, 1), g = Array.from({ length: 10 }, (_, i) => entra(q, 'G' + 'abcdefghil'[i], nuovo('G' + 'abcdefghil'[i]))); q.vai(1); for (const e of g) cmd(q, e, 'partecipa', 's' + e.id); q.vai(3, () => { g[0]!.ultimoScontro = q.sim.mondo.ora; }); q.vai(2, () => { g[0]!.ultimoScontro = q.sim.mondo.ora; }); expect(q.passa.length).toBe(9);
    cmd(q, g[0]!, 'entra', 'no'); expect(esito(q, 'no').motivo).toBe('in_combattimento'); g[0]!.ultimoScontro = -99; q.vai(0.1); cmd(q, g[0]!, 'entra', 'si'); expect(esito(q, 'si').ok).toBe(true); expect(q.passa.length).toBe(10); q.vai(2.5); expect(q.passa.length).toBe(10);
  });
  it('chi combatteva alla chiusura parte da solo appena ha finito, una volta sola', () => {
    const q = apri('valle_lumeria', SERA - 65, 1), g = Array.from({ length: 10 }, (_, i) => entra(q, 'G' + 'abcdefghil'[i], nuovo('G' + 'abcdefghil'[i]))); q.vai(1); for (const e of g) cmd(q, e, 'partecipa', 's' + e.id); q.vai(6, () => { g[0]!.ultimoScontro = q.sim.mondo.ora; }); expect(q.passa.length).toBe(9); g[0]!.ultimoScontro = -99; q.vai(3); expect(q.passa.filter((x) => x.chi === g[0]).length).toBe(1);
  });
  it('da soli (senza canale) e fuori orario non succede niente', () => { const p = apri('valle_lumeria', SERA - 300), a = entra(p, 'Aldo', nuovo('Aldo')); p.vai(3); cmd(p, a, 'guarda', 'x'); const v = (p.eventi.filter((e) => e.t === 'guerra').at(-1) as any).invito; expect(v.fase).toBe('niente'); expect(v.prossima).toBeUndefined(); expect(p.eventi.filter((e) => e.t === 'guerra').length).toBe(1); });
});

describe('chi si può colpire', () => {
  it("solo l'altra squadra, con qualunque modalità, e mai prima dell'inizio né dai campi base", () => {
    const p = apri(MAPPA_TORRI, SERA - 5), a = entra(p, 'Fa', salvatoGuerra('via_lama', 20, 'Fa', { id: '1', inizio: SERA, squadra: 0 })), b = entra(p, 'Fb', salvatoGuerra('via_lama', 20, 'Fb', { id: '1', inizio: SERA, squadra: 0 })), c = entra(p, 'Oa', salvatoGuerra('via_lama', 20, 'Oa', { id: '1', inizio: SERA, squadra: 1 })), C = p.sim.mondo.s.combattimento;
    metti(a, 1, 8); metti(b, 2, 8); metti(c, 3, 8); expect(C.nemici(a, c)).toBe(false); expect(stato(p).fase).toBe('attesa'); p.vai(5.2); expect(stato(p).fase).toBe('battaglia');
    for (const modo of ['pace', 'regno', 'libera'] as const) { a.g!.stato.modo = modo; a.libera = modo === 'libera'; expect(C.nemici(a, b)).toBe(false); expect(C.nemici(b, a)).toBe(false); expect(C.nemici(a, c)).toBe(true); expect(C.nemici(c, a)).toBe(true); }
    metti(a, L.BASI[0].x, 0); expect(C.nemici(a, c)).toBe(false); expect(C.nemici(c, a)).toBe(false);
  });
  it('battere un avversario non costa Fama, non fa cadere niente, non toglie esperienza; vale nella classifica', () => {
    const { p, f, o } = campo(2, 1), a = f[0]!, c = o[0]!; metti(a, 0, 8); metti(c, 1.5, 8); a.g!.stato.fama = 500; c.g!.stato.fama = -12000; c.g!.stato.esp = 100; const borsa = JSON.stringify(c.g!.stato.borsa), n = p.sim.mondo.entita.size; uccidi(p, a, c); expect(c.morto).toBe(true);
    expect(a.g!.stato.fama).toBe(500); expect(JSON.stringify(c.g!.stato.borsa)).toBe(borsa); expect(p.sim.mondo.entita.size).toBe(n); expect(c.g!.stato.esp).toBe(100); expect((a.g!.oggetti as any).guerra.conti.battuti).toBe(1); expect((a.g!.oggetti as any).battuti ?? {}).toEqual({});
    const m = p.sim.mondo, r = m.s.mostri.crea('razziatore', 0, 9, { livello: 20 }); f[1]!.g!.stato.esp = 300; for (let k = 0; k < 60 && !f[1]!.morto; k++) m.s.combattimento.infliggi(r, f[1]!, { coeff: 0, tipo: 'normale', fisso: 1e7 }); expect(f[1]!.morto).toBe(true); expect(f[1]!.g!.stato.esp).toBe(300);
  });
  it('nella valle, fuori dalla guerra, tra compagni di regno in Pace non cambia niente', () => { const p = apri('valle_lumeria', SERA - 9999, 1), a = entra(p, 'Aldo', nuovo('Aldo')), b = entra(p, 'Bice', nuovo('Bice')); a.g!.stato.modo = 'pace'; metti(a, 0, -120); metti(b, 1, -120); p.vai(0.1); expect(a.squadra).toBeUndefined(); expect(p.sim.mondo.s.combattimento.nemici(a, b)).toBe(false); });
  it('si cura e si rialza solo chi è della propria squadra, anche se il gruppo è diviso', () => {
    const { p, f, o } = campo(2, 1), [a, b] = f as [Entita, Entita], c = o[0]!; uccidi(p, c, b); metti(b, -20, 0); metti(c, -20, 1); a.ultimoScontro = c.ultimoScontro = -99; (c as any).g.combattimento.ultimoPvp = -99; p.sim.comando(c.id, { t: 'rialza', chi: b.id }); expect(esito(p, 'rialza')).toMatchObject({ ok: false, motivo: 'rialza.altro_regno' });
  });
});

describe('la battaglia', () => {
  it('otto nel cerchio prendono la torre in 10 secondi, poi un punto ogni 5; chi è in sella o a terra non conta', () => {
    const { p, f } = campo(8, 1); f.forEach((e, i) => metti(e, ALBA.x + 4, ALBA.z - 4 + i)); p.vai(P.conquista.inOtto + 1.1); expect(stato(p).torri[0]).toMatchObject({ di: 0, v: 1 }); expect(fatti(p, 'presa')).toEqual([{ cosa: 'presa', torre: 0, squadra: 0 }]); expect((f[0]!.g!.oggetti as any).guerra.conti.torri).toBe(1);
    const prima = stato(p).punti[0]; p.vai(20); expect(stato(p).punti[0] - prima).toBe(4 * R.puntiTorre); expect(stato(p).punti[1]).toBe(0);
    for (const e of f.slice(1)) metti(e, -60, 0); f[0]!.sella = 2; metti(f[0]!, VESPRO.x + 4, VESPRO.z); p.vai(3); expect(stato(p).torri[1]!.n).toEqual([0, 0]);
  });
  it('una fiaccola vale 10; si perde cadendo; a cavallo non si prende', () => {
    const { p, f, o } = campo(1, 1), a = f[0]!, q = L.BASI[0].fiaccola; cmd(p, a, 'fiaccola', 'f0'); expect(esito(p, 'f0').motivo).toBe('lontano'); metti(a, q.x, q.z + 1); a.sella = 1; cmd(p, a, 'fiaccola', 'f1'); expect(esito(p, 'f1').motivo).toBe('guerra.a_piedi'); a.sella = undefined; cmd(p, a, 'fiaccola', 'f2'); expect(esito(p, 'f2').ok).toBe(true); p.vai(1); expect(stato(p).fiaccole[0]).toEqual({ accesa: false, chi: a.id }); expect(a.effetti.some((e) => e.id === 'fiaccola')).toBe(true);
    const prima = stato(p).punti[0]; metti(a, VESPRO.x + 4, VESPRO.z); p.vai(1.2); expect(stato(p).punti[0] - prima).toBe(R.puntiFiaccola); expect(a.effetti.some((e) => e.id === 'fiaccola')).toBe(false); cmd(p, a, 'fiaccola', 'f3'); expect(esito(p, 'f3').motivo).toBe('guerra.spenta');
    p.vai(P.fiaccola.ogniSecondi); metti(a, q.x, q.z + 1); cmd(p, a, 'fiaccola', 'f4'); expect(esito(p, 'f4').ok).toBe(true); metti(a, 0, 8); metti(o[0]!, 1, 8); uccidi(p, o[0]!, a); p.vai(1); expect(stato(p).fiaccole[0]!.chi).toBeUndefined();
  });
  it('la Pietra Corrotta dà 25 alla squadra che le fa più danno, senza ondate né bottino', () => {
    const { p, f, o } = campo(1, 1), m = p.sim.mondo, C = m.s.combattimento; p.vai(P.pietra.primaSecondi + 8); const s = stato(p).pietra!, x = m.entita.get(s.id)!; expect(x.nome).toBe('Pietra Corrotta'); expect([...m.entita.values()].filter((e) => e.tipo === 'mostro').length).toBe(0); metti(f[0]!, s.x + 2, s.z); metti(o[0]!, s.x - 2, s.z); const exp = f[0]!.g!.stato.esp;
    C.infliggi(o[0]!, x, { coeff: 0, tipo: 'normale', fisso: Math.floor(x.vita * 0.3), esatto: true }); const prima = stato(p).punti; for (let k = 0; k < 9 && !x.morto; k++) C.infliggi(f[0]!, x, { coeff: 0, tipo: 'normale', fisso: 1e8 }); p.vai(1.1); expect(stato(p).punti[0] - prima[0]).toBeGreaterThanOrEqual(R.puntiPietra); expect(stato(p).punti[1] - prima[1]).toBeLessThan(5); expect(fatti(p, 'pietra')[0]).toMatchObject({ squadra: 0 }); expect(f[0]!.g!.stato.esp).toBe(exp); expect([...m.entita.values()].filter((e) => e.tipo === 'bottino' || e.tipo === 'pietra').length).toBe(0);
  });
  it('i Razziatori vanno alla torre di chi è in vantaggio e, se nessuno la difende, la liberano', () => {
    const { p, f } = campo(8, 2); f.forEach((e, i) => metti(e, ALBA.x + 4, ALBA.z - 4 + i)); p.vai(12); for (const e of f) metti(e, -60, -4 + f.indexOf(e)); p.vai(P.razziatori.primaSecondi - 12); expect(fatti(p, 'razziatori')).toEqual([{ cosa: 'razziatori', torre: 0 }]); p.vai(2); expect(stato(p).razziatori).toBe(0); expect([...p.sim.mondo.entita.values()].filter((e) => e.modello === 'razziatore').length).toBe(3); p.vai(55); expect(fatti(p, 'persa')).toEqual([{ cosa: 'persa', torre: 0, squadra: 0 }]); expect(stato(p).torri[0]!.di).toBeNull();
  });
  it('si torna in piedi a ondate ogni 12 secondi dal proprio campo, più tardi se si è in vantaggio; da soli non ci si alza', () => {
    const { p, f, o } = campo(8, 2), m = p.sim.mondo, a = f[0]!, c = o[0]!; metti(a, 0, 8); metti(c, 1.5, 8); uccidi(p, a, c); p.sim.comando(c.id, { t: 'rialzati', dove: 'villaggio' }); expect(esito(p, 'rialzati').motivo).toBe('guerra.rientro'); expect(c.morto).toBe(true);
    p.vai(R.rientroSecondi); expect(c.morto).toBe(false); expect(Math.hypot(c.x - L.BASI[1].x, c.z)).toBeLessThan(L.BASI[1].raggio); expect(c.vita).toBeGreaterThan(c.vitaMax * 0.95);
    f.forEach((e, i) => metti(e, ALBA.x + 4, ALBA.z - 4 + i)); p.vai(30); expect(stato(p).punti[0]).toBeGreaterThan(0); p.vai(20); const q = stato(p).rientro; expect(q[0]).toBeGreaterThan(m.ora); let tempi: number[] = [], prima = q[0]; p.vai(40, () => { const r = stato(p).rientro[0]; if (r !== prima) { tempi.push(r - prima); prima = r; } }); for (const t of tempi) expect(t).toBeCloseTo(R.rientroSecondi + P.rientroInVantaggio, 0); expect(tempi.length).toBeGreaterThan(1);
  });
  it('nel campo degli altri non si entra; la squadra con meno gente ha più vita e difesa', () => {
    const { p, f, o } = campo(10, 7), c = o[0]!, prima = f[0]!.vitaMax; p.vai(1.1); expect(stato(p).aiuto).toEqual({ squadra: 1, quanto: 0.15 }); expect(c.vitaMax / prima).toBeCloseTo(1.15, 1); metti(f[0]!, L.BASI[1].x - 5, 2); p.vai(0.1); expect(Math.hypot(f[0]!.x - L.BASI[1].x, f[0]!.z)).toBeGreaterThan(L.BASI[1].raggio);
  });
  it('niente duelli, bancarelle, segnalibri o pergamene nel campo; il canale del regno lo legge solo la propria squadra', () => {
    const { p, f, o } = campo(2, 1); p.sim.comando(f[0]!.id, { t: 'duello', azione: 'proponi', chi: o[0]!.id }); expect(esito(p, 'duello').motivo).toBe('guerra.non_qui'); for (const e of [...f, ...o]) p.sim.ritira(e.id); p.sim.comando(f[0]!.id, { t: 'chat', canale: 'regno', testo: 'al Guado' }); expect(p.sim.ritira(f[1]!.id).some((e) => e.t === 'chat')).toBe(true); expect(p.sim.ritira(o[0]!.id).some((e) => e.t === 'chat')).toBe(false);
  });
});

describe('i premi (dati/guerra.json, spenti finché non li approva Daniele)', () => {
  const Q = GUERRA.premi, era = Q.approvato, finisci = (p: Prova) => { const m = p.sim.mondo, v = m.adesso; m.adesso = () => v() + DURATA; p.vai(1); return (p.eventi.filter((e) => e.t === 'guerra' && e.classifica) as any[]).map((e) => e.classifica); };
  beforeEach(() => { Q.approvato = true; }); afterEach(() => { Q.approvato = era; });
  it('chi vince prende di più, chi perde prende comunque, la Fama non passa il limite; una volta sola', () => {
    const { p, f, o } = campo(3, 2), dai = (e: Entita, battuti: number) => { (e.g!.oggetti as any).guerra.conti = { battuti, cadute: 0, torri: 0, cerchio: 0, fiaccole: 0, pietre: 0, cure: 0 }; }, borsa = (e: Entita) => [e.g!.stato.fama ?? 0, e.g!.stato.aurei]; dai(f[0]!, 5); dai(f[1]!, 4); dai(o[0]!, 5); dai(o[1]!, 9); o[1]!.g!.stato.fama = 19990;
    for (const e of f) metti(e, ALBA.x, ALBA.z); p.vai(60); const prima = [...f, ...o].map(borsa), k = finisci(p), dopo = [...f, ...o].map(borsa), piu = dopo.map((x, i) => [x[0]! - prima[i]![0]!, x[1]! - prima[i]![1]!]); expect(k[0].vince).toBe(0);
    const A = aureiDiCaccia(Q.vince.aureiMinutiDiCaccia, 20), B = aureiDiCaccia(Q.perde.aureiMinutiDiCaccia, 20); expect(A).toBeGreaterThan(B); expect(piu[0]).toEqual([60, A]); expect(piu[3]).toEqual([30, B]); expect(piu[4]).toEqual([10, B]); expect(k.find((x) => x.mia.nome === 'Fa').premio).toEqual({ fama: 60, aurei: A });
    p.vai(5); expect([...f, ...o].map(borsa)).toEqual(dopo);
  });
  it('chi non ha fatto niente non prende niente; in parità c’è il premio del pari', () => {
    const { p, f, o } = campo(1, 1); (o[0]!.g!.oggetti as any).guerra.conti = { battuti: 6, cadute: 0, torri: 0, cerchio: 0, fiaccole: 0, pietre: 0, cure: 0 }; const prima = [f[0]!.g!.stato.aurei, o[0]!.g!.stato.aurei], k = finisci(p); expect(k[0].vince).toBeNull(); expect(k.find((x) => x.mia.nome === 'Fa').premio).toBeUndefined(); expect(f[0]!.g!.stato.aurei).toBe(prima[0]); expect(o[0]!.g!.stato.aurei - prima[1]!).toBe(aureiDiCaccia(Q.pari.aureiMinutiDiCaccia, 20));
  });
  it('stare fermi in una torre già presa e tranquilla non conta; con un nemico dentro sì, fino a un massimo', () => {
    const { p, f, o } = campo(3, 1), conti = (e: Entita) => (e.g!.oggetti as any).guerra.conti; for (const e of f) metti(e, ALBA.x, ALBA.z); p.vai(60); const n = conti(f[0]!).cerchio; expect(n).toBeGreaterThan(1); p.vai(40); expect(conti(f[0]!).cerchio).toBe(n);
    p.vai(20, () => metti(o[0]!, ALBA.x + 5, ALBA.z)); expect(conti(f[0]!).cerchio).toBeGreaterThan(n); conti(f[0]!).cerchio = 500; expect(contributo({ ...conti(f[0]!), torri: 0, battuti: 0 })).toBe(Q.cerchioMassimo);
  });
});

describe('la fine e la linea', () => {
  it('a tempo scaduto: classifica, nessuno si colpisce più, tutti in piedi, poi si torna dove si era', () => {
    const { p, f, o } = campo(2, 1), m = p.sim.mondo; metti(f[0]!, 0, 8); metti(o[0]!, 1.5, 8); uccidi(p, f[0]!, o[0]!); m.adesso = ((v) => () => v() + DURATA - 5)(m.adesso); uccidi(p, f[0]!, o[0]!); p.vai(5); expect(stato(p).fase).toBe('fine'); expect(o[0]!.morto).toBe(false); expect(m.s.combattimento.nemici(f[0]!, o[0]!)).toBe(false);
    const k = (p.eventi.filter((e) => e.t === 'guerra' && e.classifica) as any[]).map((e) => e.classifica); expect(k.length).toBe(3); expect(k[0]).toMatchObject({ su: 3, mia: { nome: 'Fa', battuti: 1, squadra: 0 }, posto: 1 }); expect(k[0].righe[0].nome).toBe('Fa'); expect(p.passa.length).toBe(0); const aurei = f[0]!.g!.stato.aurei, fama = f[0]!.g!.stato.fama;
    p.vai(P.classificaSecondi + 1); expect(p.passa.length).toBeGreaterThanOrEqual(3); expect(p.passa[0]!.verso).toBe('valle_lumeria/1'); expect(GUERRA.premi.approvato).toBe(false); expect([f[0]!.g!.stato.aurei, f[0]!.g!.stato.fama]).toEqual([aurei, fama]); const s = p.sim.esci(f[0]!.id)!; expect(puoCombattere(s, '1', SERA + 60)).toBe(false);
  });
  it("chi cade dalla linea rientra nella sua squadra; se cade tutto il campo, il primo che rientra riporta punti e torri; chi esce torna dov'era con il suo Eco", () => {
    const { p, f, o } = campo(8, 3); f.forEach((e, i) => metti(e, ALBA.x + 4, ALBA.z - 4 + i)); p.vai(40); const prima = stato(p), s = p.sim.salva(o[1]!.id)!, s2 = p.sim.esci(f[7]!.id)!; expect(prima.punti[0]).toBeGreaterThan(3); const di = entra(p, 'Fh', s2); expect(di.squadra).toBe(0); expect(Math.hypot(di.x - L.BASI[0].x, di.z)).toBeLessThan(L.BASI[0].raggio);
    const q = apri(MAPPA_TORRI, SERA + 45), r = entra(q, 'Ob', s); expect(r.squadra).toBe(1); q.vai(1.1); expect(stato(q).fase).toBe('battaglia'); expect(stato(q).torri[0]!.di).toBe(0); expect(Math.abs(stato(q).punti[0] - prima.punti[0])).toBeLessThanOrEqual(2); cmd(q, r, 'esci', 'e'); q.vai(0.2); expect(q.passa).toHaveLength(1);
    const fuori = q.sim.esci(r.id)!; bigliettoGuerra(fuori)!.da = { x: 12, z: -90, canale: 1 }; bigliettoGuerra(fuori)!.eco = { x: 5, z: 5 }; const v = apri('valle_lumeria', SERA + 60, 1), e = entra(v, 'Ob', fuori); expect([e.x, e.z]).toEqual([12, -90]); expect(e.squadra).toBeUndefined(); expect(bigliettoGuerra(v.sim.salva(e.id))!.dentro).toBe(false); v.vai(1.2); expect((v.eventi.filter((x) => x.t === 'guerra').at(-1) as any).invito).toMatchObject({ entra: true }); cmd(v, e, 'entra', 'torna'); expect(v.passa.at(-1)!.verso).toBe('campo_tre_torri/1');
  });
  it('chi esce e rientra con una foto vecchia non cambia punti e torri di nessuno', () => {
    const { p, f } = campo(8, 3); f.forEach((e, i) => metti(e, ALBA.x + 4, ALBA.z - 4 + i)); p.vai(30); const s = p.sim.esci(f[7]!.id)!, vecchia = bigliettoGuerra(s)!.foto!; expect(vecchia.torri[0]!.di).toBe(0);
    f.slice(0, 7).forEach((e, i) => metti(e, VESPRO.x + 4, VESPRO.z - 4 + i)); p.vai(61); const prima = stato(p); expect(prima.punti[0]).toBeGreaterThan(vecchia.punti[0] + 10); expect(prima.torri[1]!.di).toBe(0);
    entra(p, 'Fh', s); expect(stato(p).punti).toEqual(prima.punti); p.vai(0.05); cmd(p, f[0]!, 'guarda', 'g'); const dopo = stato(p); expect(dopo.punti).toEqual(prima.punti); expect(dopo.torri.map((t) => [t.di, t.v])).toEqual(prima.torri.map((t) => [t.di, t.v]));
  });
  it('campo caduto: chi rientra dopo con una foto più nuova aggiunge solo quello che mancava, e quella più vecchia non toglie niente', () => {
    const foto = (a: number, uno: number, di: 0 | null) => ({ a: SERA + a, punti: [uno, 2] as [number, number], torri: [{ di, v: di === null ? 0 : 1 }, { di: null, v: 0 }, { di: null, v: 0 }] }), con = (nome: string, fo: ReturnType<typeof foto>) => entra(p, nome, salvatoGuerra('via_lama', 20, nome, { id: '1', inizio: SERA, squadra: 0, foto: fo })), p = apri(MAPPA_TORRI, SERA + 100);
    con('Fa', foto(80, 10, null)); p.vai(0.05); expect(stato(p).punti).toEqual([10, 2]); con('Fb', foto(95, 14, 0)); p.vai(1.1); expect(stato(p).punti).toEqual([14, 2]); expect(stato(p).torri[0]!.di).toBe(0); p.vai(20); const q = stato(p).punti[0]; expect(q).toBeGreaterThan(16);
    con('Fc', foto(60, 3, null)); con('Fd', foto(97, 15, 0)); p.vai(1); expect(stato(p).punti[0] - q).toBeGreaterThanOrEqual(1); expect(stato(p).punti[0] - q).toBeLessThanOrEqual(2); expect(stato(p).torri[0]!.di).toBe(0);
  });
  it("uscire o staccarsi da a terra e rientrare non fa saltare l'attesa: ci si rialza con un'ondata; passata quella, si è in piedi", () => {
    for (const modo of ['esce', 'linea'] as const) {
      const { p, f, o } = campo(2, 2), m = p.sim.mondo, a = f[0]!, c = o[0]!; p.vai(1); p.vai(Math.max(0, stato(p).rientro[1] - m.ora - 9)); uccidi(p, a, c); const onda = stato(p).rientro[1]; if (modo === 'esce') { cmd(p, c, 'esci', 'e'); p.vai(0.2); expect(p.passa.at(-1)!.chi).toBe(c); }
      const s = p.sim.esci(c.id)!; expect(bigliettoGuerra(s)!.rialza).toBeGreaterThan(m.adesso()); p.vai(1); const r = entra(p, 'Oa', structuredClone(s)); expect(r.morto).toBe(true); p.sim.comando(r.id, { t: 'rialzati', dove: 'villaggio' }); expect(r.morto).toBe(true); p.vai(onda - m.ora - 0.2); expect(r.morto).toBe(true); p.vai(0.4); expect(r.morto).toBe(false); expect(Math.hypot(r.x - L.BASI[1].x, r.z)).toBeLessThan(L.BASI[1].raggio);
      p.sim.esci(r.id); if (modo === 'esce') { const t = entra(p, 'Oa', s); expect(t.morto).toBe(false); }
    }
    // chi un compagno ha già rialzato, e chi era in piedi, rientra in piedi
    const { p, f, o } = campo(2, 2); uccidi(p, f[0]!, o[0]!); p.sim.mondo.s.giocatore.inPiedi(o[0]!); expect(entra(p, 'Oa', p.sim.esci(o[0]!.id)!).morto).toBe(false); expect(entra(p, 'Ob', p.sim.esci(o[1]!.id)!).morto).toBe(false);
  });
  it('campo caduto a battaglia iniziata: il primo che rientra da a terra si rialza con la sua ondata; in piedi resta com\'era, e con la fiaccola in mano non la porta per sempre', () => {
    const riacceso = (s: Salvataggio, nome: string) => { const q = apri(MAPPA_TORRI, SERA + 100), e = entra(q, nome, s); return { q, e }; };
    { // a terra
      const { p, f, o } = campo(2, 2); uccidi(p, f[0]!, o[0]!); const s = p.sim.salva(o[0]!.id)!; bigliettoGuerra(s)!.rialza = SERA + 112; const { q, e } = riacceso(s, 'Oa'); expect(e.morto).toBe(true); expect(e.vita).toBe(0); q.vai(1.1); expect(stato(q).fase).toBe('battaglia'); expect(e.morto).toBe(true); expect(e.vita).toBe(0);
      const s2 = q.sim.salva(e.id)!; expect(bigliettoGuerra(s2)!.rialza).toBeGreaterThan(q.sim.mondo.adesso()); const onda = stato(q).rientro[1]; q.vai(onda - q.sim.mondo.ora - 0.2); expect(e.morto).toBe(true); q.vai(0.4); expect(e.morto).toBe(false); expect(e.vita).toBeGreaterThan(0); expect(Math.hypot(e.x - L.BASI[1].x, e.z)).toBeLessThan(L.BASI[1].raggio); expect(bigliettoGuerra(q.sim.salva(e.id)!)!.rialza).toBeUndefined();
    }
    { // a terra, ma la sua ondata è già passata: in piedi
      const { p, f, o } = campo(2, 2); uccidi(p, f[0]!, o[0]!); const s = p.sim.salva(o[0]!.id)!; bigliettoGuerra(s)!.rialza = SERA + 90; const { q, e } = riacceso(s, 'Oa'); q.vai(0.1); expect(e.morto).toBe(false); expect(e.vita).toBeGreaterThan(0);
    }
    { // in piedi e ferito: la battaglia è già cominciata, la vita non si riempie
      const { p, o } = campo(2, 2), c = o[0]!; c.vita = c.g!.stato.vita = Math.round(c.vitaMax / 2); const s = p.sim.salva(c.id)!, { q, e } = riacceso(s, 'Oa'); expect(e.morto).toBe(false); expect(e.vita).toBeLessThan(e.vitaMax * 0.6); q.vai(1.1); expect(e.morto).toBe(false);
    }
    { // prima dell'inizio vero si è sempre in piedi e con la vita piena, anche se si era a terra
      const { p, f, o } = campo(2, 2); uccidi(p, f[0]!, o[0]!); const s = p.sim.salva(o[0]!.id)!, q = apri(MAPPA_TORRI, SERA - 20), e = entra(q, 'Oa', s); expect(e.morto).toBe(false); expect(e.vita).toBe(e.vitaMax);
    }
    { // con la fiaccola in mano: torna al braciere, che è acceso, e si può riprendere
      const { p, f } = campo(2, 2), a = f[0]!, b = L.BASI[0].fiaccola; metti(a, b.x + 1, b.z); cmd(p, a, 'fiaccola', 'k'); p.vai(0.1); expect(a.effetti.some((x) => x.id === 'fiaccola')).toBe(true); const s = p.sim.salva(a.id)!, { q, e } = riacceso(s, 'Fa'); q.vai(1.1);
      expect(e.morto).toBe(false); expect(e.effetti.some((x) => x.id === 'fiaccola')).toBe(false); expect(stato(q).fiaccole[0]).toMatchObject({ accesa: true }); metti(e, b.x + 1, b.z); cmd(q, e, 'fiaccola', 'k2'); q.vai(0.1); expect(e.effetti.some((x) => x.id === 'fiaccola')).toBe(true); metti(e, GUADO.x, GUADO.z + 3); q.vai(0.1); expect(fatti(q, 'fiaccola')).toHaveLength(1);
    }
  });
  it('chi arriva senza squadra va in quella con meno gente', () => { const { p } = campo(3, 1), e = entra(p, 'Nuovo', salvatoGuerra('via_arco', 20, 'Nuovo', { id: '1', inizio: SERA })); expect(e.squadra).toBe(1); });
  it('due guerre con lo stesso seme finiscono uguali, e due squadre finte pari giocano davvero', () => {
    const gioca = () => { const p = apri(MAPPA_TORRI, SERA), F = creaFinti(p.sim, { perSquadra: [8, 8], livello: 20, inizio: SERA, seme: 3 }); p.vai(180, () => F.pensa()); return stato(p); }, a = gioca(), b = gioca(); expect(a).toEqual(b); expect(a.punti[0] + a.punti[1]).toBeGreaterThan(5);
  }, 60_000);
});
void DATI;
it('dalla Cripta non si parte per la guerra: niente invito, e il biglietto resta buono per dopo', () => {
  const s = salvatoPer('via_lama', 20, 'Aldo'); (s.extra.oggetti as any).guerra = { id: '180000000000100', inizio: SERA, fino: SERA + DURATA + 45, squadra: 0, da: { x: 100, z: 50, canale: 3 } };
  (s.extra.oggetti as any).cripta = { id: '180000000000101', fino: SERA + 2000, sala: 0, da: { x: 436, z: -421, canale: 3 } };
  const p = apri(MAPPA_CRIPTA, SERA + 120), e = entra(p, 'Aldo', s); p.vai(1.5); expect(p.eventi.filter((x) => x.t === 'guerra' && x.invito?.entra)).toEqual([]);
  cmd(p, e, 'entra', 'g'); expect(esito(p, 'g')).toMatchObject({ ok: false, motivo: 'cripta.non_qui' }); expect(p.passa).toEqual([]); expect(bigliettoGuerra(p.sim.salva(e.id))!.da).toEqual({ x: 100, z: 50, canale: 3 });
});
it('fare le squadre costa poco anche con il campo pieno', () => {
  const C = ['guerriero', 'ninja', 'eclissario', 'sciamana'], l = Array.from({ length: 160 }, (_, i) => ({ id: i, livello: 15 + ((i * 37) % 80), classe: C[(i * 7 + (i >> 3)) % 4]!, ...(i % 5 === 0 && { gruppo: i >> 4 }) }));
  faiSquadre(l); const tempi = [1, 2, 3].map(() => { const t = performance.now(); faiSquadre(l); return performance.now() - t; }); expect(Math.min(...tempi)).toBeLessThan(25);   // prima 130 ms: più di due passi del server
});
