// Le guerre tra Compagnie sul campo delle Tre Torri: i quattro modi, chi si alza e quando, chi se ne va, la zona che cade. Tutto con la simulazione vera.
import { describe, expect, it } from 'vitest';
import { caricaMappa, MAPPA_CAMPO, MAPPA_TORRI, torri as L } from '@vaelora/mappe';
import { type Evento, PASSO, type StatoGuerra } from '@vaelora/protocol';
import { DATI, MODI_GUERRA } from '@vaelora/shared';
import { salvatoPer } from '../cripta/squadra.ts';
import { ammesso, durataIstanza, ritornoDa } from '../istanze.ts';
import type { Entita, Salvataggio } from '../nucleo.ts';
import { creaSimulazione } from '../simulazione.ts';
import { durataSfida, POSTI_STENDARDO } from './sfida.ts';
import { tornaDallaVisita, type Visita, visitaDi } from './visita.ts';

const G = DATI.compagnie.seconda.guerre, VIA = 1_800_000_000, INSEGNA = { nome: 'Lupi', sigla: 'LUPI', stendardo: [0, 0, 0, 0, 1, 1] };
type Modo = Visita['sfida'] & object;
const biglietto = (squadra: 0 | 1, modo: Modo['modo'], misura: number): Visita => ({ mappa: MAPPA_CAMPO, id: '180000000000001', fino: VIA + durataSfida(modo, misura) + G.fineSecondi, da: { x: 3, z: 4, canale: 2 }, sfida: { inizio: VIA, squadra, modo, misura, nomi: [INSEGNA, { ...INSEGNA, nome: 'Orsi', sigla: 'ORSI' }] } });
const salvato = (nome: string, livello: number, v: Visita): Salvataggio => { const s = salvatoPer('via_lama', livello, nome), o = s.extra.oggetti as Record<string, unknown>; delete o.cripta; o.visita = v; return s; };
function apri(inizio: number) {
  const sim = creaSimulazione({ mappa: caricaMappa(MAPPA_CAMPO), seme: 5, inizio }), eventi: Evento[] = [], passa: { chi: Entita; verso: string }[] = [], fine: any[] = [], vero = sim.mondo.manda; sim.mondo.manda = (e, a) => { eventi.push(e); vero(e, a); }; sim.mondo.quando('passa', (p) => passa.push(p)); sim.mondo.quando('sfida_finita', (f) => fine.push(f));
  return { sim, eventi, passa, fine, vai(s: number, ogni?: () => void) { for (let k = Math.round(s / PASSO); k > 0; k--) { sim.passo(); ogni?.(); } } };
}
type P = ReturnType<typeof apri>;
const entra = (p: P, nome: string, s: Salvataggio) => p.sim.mondo.giocatori.get(p.sim.entra({ t: 'entra', nome, classe: s.stato.classe, corpo: 'm', regno: 'solenne' }, s))!, stato = (p: P) => (p.eventi.filter((e) => e.t === 'guerra' && e.stato).at(-1) as any).stato as StatoGuerra, classifica = (p: P) => (p.eventi.filter((e) => e.t === 'guerra' && e.classifica).at(-1) as any)?.classifica;
const metti = (p: P, e: Entita, x: number, z: number) => { e.x = x; e.z = z; p.sim.mondo.spostato(e); }, uccidi = (p: P, da: Entita, a: Entita) => { for (let k = 0; k < 60 && !a.morto; k++) p.sim.mondo.s.combattimento.infliggi(da, a, { coeff: 0, tipo: 'normale', fisso: 1e7 }); };
function campo(modo: Modo['modo'], misura: number, quanti = 2, livello = 20, inizio = VIA) { const p = apri(inizio), g = ([0, 1] as const).map((s) => Array.from({ length: quanti }, (_, i) => entra(p, 'FO'[s] + 'abcdefg'[i]!, salvato('FO'[s] + 'abcdefg'[i]!, livello, biglietto(s, modo, misura))))); p.vai(0.5); g.flat().forEach((e, i) => metti(p, e, (e.squadra ? 30 : -30), -14 + i * 2)); return { p, f: g[0]!, o: g[1]! }; }

describe('il biglietto', () => {
  it('apre solo quel campo, finché la guerra dura, e riporta dove si era', () => {
    const s = salvato('Fa', 20, biglietto(0, 'campo', 10)); expect(ammesso(MAPPA_CAMPO, s, '180000000000001', VIA - 10)).toBe(true); expect(ammesso(MAPPA_CAMPO, s, '180000000000002', VIA)).toBe(false); expect(ammesso(MAPPA_CAMPO, s, '180000000000001', VIA + 600 + G.fineSecondi + 1)).toBe(false); expect(ammesso(MAPPA_CAMPO, salvatoPer('via_lama', 20, 'x'), '180000000000001', VIA)).toBe(false);
    expect(ritornoDa(MAPPA_CAMPO, s)).toBe('valle_lumeria/2'); expect(ritornoDa(MAPPA_CAMPO, null)).toBe('valle_lumeria'); expect(tornaDallaVisita(s)).toBe(s); const p = apri(VIA - 30), e = entra(p, 'Fa', s), via = p.sim.esci(e.id)!; expect(visitaDi(via)!.dentro).toBe(true); const r = tornaDallaVisita(via); expect([r.x, r.z, visitaDi(r)!.dentro]).toEqual([3, 4, false]);
  });
  it('ogni guerra finisce prima che la sua zona non sia più valida', () => { for (const m of MODI_GUERRA) for (const n of m.misure) expect(durataIstanza(MAPPA_CAMPO)).toBeGreaterThan(G.attesaSecondi + durataSfida(m.id, n) + G.fineSecondi); expect(caricaMappa(MAPPA_TORRI).sfida).toBeUndefined(); });
  it('gli stendardi stanno in posti liberi, uguali per tutti e fuori dai campi base', () => { const m = caricaMappa(MAPPA_CAMPO); for (const [i, q] of POSTI_STENDARDO.entries()) { expect(m.ostacoli.some((o) => (o.f === 'cerchio' ? Math.hypot(o.x - q.x, o.z - q.z) < o.r + 1 : Math.abs(o.x - q.x) < o.mx + 1 && Math.abs(o.z - q.z) < o.mz + 1))).toBe(false); const b = L.BASI[i]!; expect(Math.hypot(b.x - q.x, b.z - q.z)).toBeGreaterThan(b.raggio + 3); } expect(POSTI_STENDARDO[0].x).toBe(-POSTI_STENDARDO[1].x); });
});

describe('campo aperto', () => {
  it('prima del via nessuno si colpisce; poi ogni battuto vale il suo livello diviso 10', () => {
    const p = apri(VIA - 5), a = entra(p, 'Fa', salvato('Fa', 30, biglietto(0, 'campo', 10))), b = entra(p, 'Oa', salvato('Oa', 25, biglietto(1, 'campo', 10))); p.vai(1); metti(p, a, 0, 20); metti(p, b, 0, 22); expect(p.sim.mondo.s.combattimento.nemici(a, b)).toBe(false); expect(stato(p).fase).toBe('attesa'); p.vai(5); expect(stato(p).fase).toBe('battaglia'); metti(p, a, 0, 20); metti(p, b, 0, 22); expect(p.sim.mondo.s.combattimento.nemici(a, b)).toBe(true); uccidi(p, a, b); p.vai(1.1); expect(stato(p).punti).toEqual([2.5, 0]);
    expect(stato(p).sfida).toMatchObject({ modo: 'campo', misura: 10 }); expect(stato(p).fiaccole.every((q) => !q.accesa)).toBe(true);
  });
  it('chi cade si rialza con la sua ondata, nel suo campo, con tutta la vita', () => { const { p, f, o } = campo('campo', 10); uccidi(p, f[0]!, o[0]!); p.vai(G.rientroSecondi * 2 + 1); expect(o[0]!.morto).toBe(false); expect(o[0]!.vita).toBe(o[0]!.vitaMax); expect(Math.hypot(o[0]!.x - L.BASI[1].x, o[0]!.z)).toBeLessThan(13); });
  it('allo scadere vince chi ha più punti; poi tutti a casa; l’archivio lo sa una volta sola', () => {
    const { p, f, o } = campo('campo', 10); uccidi(p, f[0]!, o[0]!); p.vai(601); expect(p.fine).toHaveLength(1); expect(p.fine[0].fine).toMatchObject({ id: '180000000000001', vince: 0, punti: [2, 0] }); expect(p.fine[0].fine.righe).toHaveLength(4); expect(p.fine[0].fine.righe[0]).toMatchObject({ nome: 'Fa', battuti: 1, squadra: 0 }); expect(classifica(p)).toMatchObject({ vince: 0, sfida: { modo: 'campo' } });
    expect(p.sim.mondo.s.combattimento.nemici(f[0]!, o[0]!)).toBe(false); p.vai(G.fineSecondi + 1); expect(p.passa.length).toBeGreaterThanOrEqual(4); expect(p.passa[0]!.verso).toBe('valle_lumeria/2'); expect(p.fine).toHaveLength(1); expect(ammesso(MAPPA_CAMPO, p.sim.esci(f[0]!.id), '180000000000001', VIA + 610)).toBe(false);
  }, 30_000);
  it('stessi punti: pari', () => { const { p } = campo('campo', 10, 1); p.vai(601); expect(p.fine[0].fine.vince).toBeNull(); }, 30_000);
  it('nessuno perde esperienza, Aurei o oggetti; nemmeno se cade', () => { const { p, f, o } = campo('campo', 10), st = o[0]!.g!.stato, prima = JSON.stringify([st.esp, st.aurei, st.fama, st.borsa, st.indossato]); uccidi(p, f[0]!, o[0]!); p.vai(20); expect(JSON.stringify([st.esp, st.aurei, st.fama, st.borsa, st.indossato])).toBe(prima); });
  it('se una squadra se ne va e non torna entro un minuto, vincono gli altri', () => { const { p, o } = campo('campo', 10); for (const e of o) p.sim.esci(e.id); p.vai(55); expect(p.fine).toHaveLength(0); p.vai(8); expect(p.fine[0].fine.vince).toBe(0); expect(classifica(p).sfida.abbandono).toBe(true); });
  it('nel campo degli altri non si entra', () => { const { p, f } = campo('campo', 10); metti(p, f[0]!, 80, 0); p.vai(0.2); expect(Math.hypot(f[0]!.x - 82, f[0]!.z)).toBeGreaterThan(13); });
});

describe('arena a punti', () => {
  it('ogni battuto vale uno, ci si rialza subito, e finisce appena uno ci arriva', () => {
    const { p, f, o } = campo('arena', 30, 1); for (let i = 0; i < 29; i++) { uccidi(p, f[0]!, o[0]!); p.vai(6); /* due per rialzarsi e tre protetto, come sempre */ expect(o[0]!.morto).toBe(false); metti(p, o[0]!, 30, 0); } expect(stato(p).punti).toEqual([29, 0]); expect(p.fine).toHaveLength(0); uccidi(p, f[0]!, o[0]!); p.vai(0.2); expect(p.fine[0].fine).toMatchObject({ vince: 0, punti: [30, 0] });
  });
});

describe('ruba lo stendardo', () => {
  const [A, B] = POSTI_STENDARDO;
  it('si prende il loro, si cammina piano, e vale solo se il nostro è a casa', () => {
    const { p, f, o } = campo('stendardo', 3); metti(p, f[0]!, B.x - 1, 0); p.vai(0.1); expect(stato(p)).toBeDefined(); p.vai(1); expect(stato(p).sfida!.stendardi![1]).toMatchObject({ casa: false, chi: f[0]!.id }); expect(f[0]!.velocita).toBeLessThanOrEqual(5); p.sim.comando(f[0]!.id, { t: 'sella' }); p.vai(1); expect(f[0]!.sella).toBeFalsy();
    metti(p, o[0]!, A.x + 1, 0); p.vai(0.2); metti(p, f[0]!, A.x, 0); p.vai(1); expect(stato(p).punti).toEqual([0, 0]); /* il nostro ce l'ha un altro */ uccidi(p, f[1]!, o[0]!); p.vai(0.3); expect(stato(p).punti[0]).toBeGreaterThanOrEqual(0); p.vai(1.1); expect(stato(p).punti).toEqual([1, 0]); expect(stato(p).sfida!.stendardi!.every((s) => s.casa)).toBe(true);
  });
  it('chi cade lo lascia lì: un compagno lo riporta toccandolo, o torna da solo', () => {
    const { p, f, o } = campo('stendardo', 3), torna = MODI_GUERRA.find((m) => m.id === 'stendardo')!.tornaSecondi!; metti(p, f[0]!, B.x, 0); p.vai(0.2); metti(p, f[0]!, 0, 40); p.vai(0.2); uccidi(p, o[0]!, f[0]!); p.vai(1.1); let s = stato(p).sfida!.stendardi![1]; expect(s.casa).toBe(false); expect(s.chi).toBeUndefined(); expect(Math.hypot(s.x, s.z - 40)).toBeLessThan(2); metti(p, o[1]!, s.x, s.z); p.vai(1.1); expect(stato(p).sfida!.stendardi![1].casa).toBe(true);
    metti(p, f[1]!, B.x, 0); p.vai(0.2); metti(p, f[1]!, 0, -40); p.vai(0.2); metti(p, o[1]!, 60, 30); uccidi(p, o[0]!, f[1]!); p.vai(torna - 2); expect(stato(p).sfida!.stendardi![1].casa).toBe(false); p.vai(4); expect(stato(p).sfida!.stendardi![1].casa).toBe(true);
  });
  it('il terzo portato vince; chi esce lo lascia', () => { const { p, f } = campo('stendardo', 3); for (let i = 0; i < 3; i++) { metti(p, f[0]!, B.x, 0); p.vai(0.3); metti(p, f[0]!, A.x, 0); p.vai(0.3); } p.vai(1); expect(p.fine[0].fine).toMatchObject({ vince: 0, punti: [3, 0] }); const q = campo('stendardo', 3); metti(q.p, q.f[0]!, B.x, 0); q.p.vai(0.3); q.p.sim.esci(q.f[0]!.id); q.p.vai(1.1); expect(stato(q.p).sfida!.stendardi![1].chi).toBeUndefined(); });
});

describe('assedio del Focolare', () => {
  const T = L.TORRI[2]!;
  it('prima attacca chi ha sfidato, poi si scambiano, e vince chi ci mette meno', () => {
    const { p, f, o } = campo('assedio', 10); p.vai(1); expect(stato(p).sfida!.assedio).toMatchObject({ turno: 0, attacca: 0, pausa: false }); expect(stato(p).torri[2]!.di).toBe(1); const vai = (l: Entita[]) => l.forEach((e, i) => metti(p, e, T.x + 3 + i, T.z + 2)); vai(f); p.vai(120, () => { if (p.sim.mondo.passo % 40 === 0 && !stato(p).sfida!.assedio!.pausa && stato(p).sfida!.assedio!.turno === 0) vai(f); }); const a = stato(p).sfida!.assedio!; expect(a.turno).toBe(1); expect(a.presi[0]).toBeGreaterThan(5); expect(a.attacca).toBe(1);
    metti(p, f[0]!, -60, 20); metti(p, f[1]!, -60, 22); for (const e of o) metti(p, e, 60, 20); p.vai(40); const c = stato(p).sfida!.assedio!; expect(c.pausa).toBe(false); expect(c.fine - p.sim.mondo.ora).toBeLessThanOrEqual(a.presi[0]!); /* hanno solo il tempo che ci ha messo il primo */ p.vai(a.presi[0]! + 2); expect(p.fine[0].fine.vince).toBe(0);
  }, 30_000);
  it('se nessuno lo prende vince chi ci è andato più vicino', () => {
    const { p, f, o } = campo('assedio', 10, 1); metti(p, f[0]!, T.x + 3, T.z + 2); p.vai(6); const v = stato(p).sfida!.assedio!.meglio[0]; expect(v).toBeGreaterThan(0); expect(v).toBeLessThan(100); metti(p, f[0]!, -60, 20); p.vai(1240); expect(p.fine[0].fine).toMatchObject({ vince: 0 }); void o;
  }, 60_000);
});

describe('la zona che cade', () => {
  it('chi rientra per primo riporta punti e turno; una foto più vecchia non cambia niente', () => {
    const { p, f, o } = campo('campo', 30); uccidi(p, f[0]!, o[0]!); p.vai(12); const s = p.sim.salva(f[0]!.id)!, vecchia = structuredClone(s); visitaDi(vecchia)!.sfida!.foto!.punti = [0, 9]; visitaDi(vecchia)!.sfida!.foto!.a -= 5; const q = apri(VIA + 40), e = entra(q, 'Fa', s); q.vai(1.1); expect(stato(q).fase).toBe('battaglia'); expect(stato(q).punti).toEqual([2, 0]); expect(e.squadra).toBe(0); entra(q, 'Fb', vecchia); q.vai(1.1); expect(stato(q).punti).toEqual([2, 0]);
  });
  it('l’assedio riprende dal turno in cui era', () => { const { p, f } = campo('assedio', 10, 1), T = L.TORRI[2]!; metti(p, f[0]!, T.x + 3, T.z + 2); p.vai(120, () => { if (!stato(p)?.sfida?.assedio?.turno && p.sim.mondo.passo % 40 === 0) metti(p, f[0]!, T.x + 3, T.z + 2); }); const prima = stato(p).sfida!.assedio!; expect(prima.turno).toBe(1); const s = p.sim.salva(f[0]!.id)!, q = apri(VIA + 125); entra(q, 'Fa', s); q.vai(1.1); expect(stato(q).sfida!.assedio).toMatchObject({ turno: 1, attacca: 1, presi: prima.presi }); }, 30_000);
  it('chi era a terra ci resta, chi rientra a guerra finita è in piedi', () => { const { p, f, o } = campo('campo', 10); uccidi(p, f[0]!, o[0]!); const s = p.sim.salva(o[0]!.id)!; expect(entra(apri(VIA + 1), 'Oa', s).morto).toBe(true); expect(entra(apri(VIA + 60), 'Oa', s).morto).toBe(false); });
  it('stessi comandi, stesso risultato', () => { const gioca = () => { const { p, f, o } = campo('stendardo', 3); metti(p, f[0]!, 62, 0); p.vai(2); uccidi(p, o[0]!, f[0]!); p.vai(30); return JSON.stringify(stato(p)); }; expect(gioca()).toBe(gioca()); });
});
