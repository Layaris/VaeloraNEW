// Ricerca del gruppo (docs/01.7) e Richiamo del Capitano (docs/01.5).
import { describe, expect, it } from 'vitest';
import type { Entita } from '../nucleo.ts';
import { banco, type Banco } from '../mondo/banco.ts';

const cerca = (b: Banco, e: Entita, azione: any, altro: object = {}) => { b.eventi.length = 0; b.sim.comando(e.id, { t: 'cerca', azione, ...altro } as any); return b.tipo('esito').at(-1)?.motivo; };
const cmd = (b: Banco, e: Entita, azione: any, altro: object = {}) => { b.eventi.length = 0; b.sim.comando(e.id, { t: 'gruppo', azione, ...altro }); return b.tipo('esito').at(-1)?.motivo; };
const vista = (b: Banco, e: Entita) => { cerca(b, e, 'elenco'); return b.tipo('ricerca_gruppo').at(-1)!; };
const G = (b: Banco) => b.m.s.gruppo;
const via = (e: Entita, classe: any, id: string) => { e.g!.stato.classe = classe; e.g!.stato.via = id; };

describe('annunci', () => {
  it('si scrive, si vede solo nel proprio regno, si toglie; se non è aperto decide il capo', () => {
    const b = banco(), a = b.giocatore(0, 0, 12, 'A'), c = b.giocatore(30, 0, 14, 'C'), basso = b.giocatore(5, 0, 3, 'B'), altro = b.giocatore(1, 0, 14, 'D'); altro.regno = 'umbrar';
    expect(cerca(b, a, 'annuncia', { attivita: 'inventata' })).toBe('non_valida'); expect(cerca(b, a, 'annuncia', { attivita: 'covi', testo: 'x'.repeat(61) })).toBe('non_valida'); expect(cerca(b, a, 'annuncia', { attivita: 'covi', da: 20, a: 10 })).toBe('non_valida');
    expect(cerca(b, a, 'annuncia', { attivita: 'covi', testo: 'Covi insieme', da: 10, a: 20, ruolo: 'cura' })).toBe('cerca.messo');
    expect(vista(b, c).annunci).toEqual([{ capo: a.id, nome: 'A', livello: 12, testo: 'Covi insieme', attivita: 'covi', da: 10, a: 20, ruolo: 'cura', aperto: false, membri: 1, dist: 30 }]); expect(vista(b, altro).annunci).toEqual([]); expect(cerca(b, altro, 'chiedi', { chi: a.id })).toBe('cerca.finito');
    expect(cerca(b, basso, 'chiedi', { chi: a.id })).toBe('cerca.livello'); expect(cerca(b, c, 'chiedi', { chi: a.id })).toBe('cerca.chiesto'); expect(b.eventi.find((x) => x.ev.t === 'gruppo')).toMatchObject({ a: { solo: a.id }, ev: { chiede: { da: c.id, nome: 'C', livello: 14 } } });
    expect(cerca(b, c, 'chiedi', { chi: a.id })).toBe('cerca.gia_chiesto'); expect(G(b).stesso(a, c)).toBe(false); expect(cerca(b, a, 'accogli', { chi: basso.id })).toBe('gruppo.invito_scaduto'); cerca(b, a, 'accogli', { chi: c.id }); expect(G(b).stesso(a, c)).toBe(true); expect(G(b).stato(c)!.capo).toBe(a.id);
    expect(vista(b, basso).annunci[0]!.membri).toBe(2); cerca(b, a, 'ritira'); expect(vista(b, basso).annunci).toEqual([]);
  });
  it('chi ha bloccato l\'altro non lo vede, da nessuna delle due parti', () => {
    const b = banco(), a = b.giocatore(0, 0, 12, 'Aria'), c = b.giocatore(30, 0, 14, 'Boro'), capi = (e: Entita) => vista(b, e).annunci.map((x) => x.nome); for (const e of [a, c]) cerca(b, e, 'annuncia', { attivita: 'covi' });
    expect(capi(a)).toEqual(['Aria', 'Boro']); expect(capi(c)).toEqual(['Boro', 'Aria']); b.sim.ignora(a.id, ['boro']); expect(capi(a)).toEqual(['Aria']); expect(capi(c)).toEqual(['Boro']);
    b.sim.ignora(a.id, []); expect(capi(a)).toEqual(['Aria', 'Boro']); b.sim.comando(c.id, { t: 'richieste', cosa: 'gruppo', da: 'nessuno' }); expect(capi(c)).toEqual(['Boro', 'Aria']);   // chi non vuole inviti vede lo stesso gli annunci degli altri
  });
  it('gruppo aperto: si entra con un tocco; quando è pieno, o il capo esce, l\'annuncio sparisce', () => {
    const b = banco(), l = Array.from({ length: 9 }, (_, i) => b.giocatore(i * 10, 0, 10, 'P' + i)); cerca(b, l[0]!, 'annuncia', { attivita: 'caccia', aperto: true });
    for (const e of l.slice(1, 8)) cerca(b, e, 'chiedi', { chi: l[0]!.id }); expect(G(b).membri(l[0]!).length).toBe(8); expect(vista(b, l[8]!).annunci).toEqual([]); expect(cerca(b, l[8]!, 'chiedi', { chi: l[0]!.id })).toBe('cerca.finito');
    expect(cerca(b, l[3]!, 'annuncia', { attivita: 'caccia' })).toBe('gruppo.non_capo'); cerca(b, l[8]!, 'annuncia', { attivita: 'caccia' }); b.sim.esci(l[8]!.id); const x = b.giocatore(0, 0, 10, 'X'); expect(vista(b, x).annunci).toEqual([]);
  });
});
describe('trovami un gruppo', () => {
  it('da tre in su, stessa attività, al massimo 20 livelli di differenza; prima chi resiste, chi cura e chi colpisce', () => {
    const b = banco(), l = Array.from({ length: 3 }, (_, i) => b.giocatore(i * 50, 0, 10 + i, 'T' + i)); cerca(b, l[0]!, 'trova', { attivita: 'covi' }); cerca(b, l[1]!, 'trova', { attivita: 'covi' }); expect(vista(b, l[0]!)).toMatchObject({ attesa: 'covi', insieme: 2 });
    const lontano = b.giocatore(0, 0, 60, 'L'), altra = b.giocatore(0, 0, 10, 'M'); cerca(b, lontano, 'trova', { attivita: 'covi' }); cerca(b, altra, 'trova', { attivita: 'pietre' }); b.avanza(6); expect(G(b).stato(l[0]!)).toBeNull();
    cerca(b, l[2]!, 'trova', { attivita: 'covi' }); b.avanza(6); expect(G(b).membri(l[0]!).map((e) => e.nome).sort()).toEqual(['T0', 'T1', 'T2']); expect(G(b).stato(lontano)).toBeNull(); expect(G(b).stato(altra)).toBeNull(); expect(vista(b, l[1]!).attesa).toBeUndefined();
  });
  it('in tanti: otto alla volta, con chi cura anche se è arrivato per ultimo', () => {
    const b = banco(), l = Array.from({ length: 10 }, (_, i) => b.giocatore(i, 0, 10, 'T' + i)); l.forEach((e) => via(e, 'ninja', 'via_arco')); via(l[8]!, 'guerriero', 'via_scudo'); via(l[9]!, 'sciamana', 'via_fulmine');
    for (const e of l) cerca(b, e, 'trova', { attivita: 'caccia' }); b.avanza(6); expect(G(b).membri(l[0]!).length).toBe(8); expect(G(b).stesso(l[0]!, l[8]!)).toBe(true); expect(G(b).stesso(l[0]!, l[9]!)).toBe(true); expect(G(b).stato(l[7]!)).toBeNull(); expect(vista(b, l[7]!)).toMatchObject({ attesa: 'caccia', insieme: 2 });
    cerca(b, l[7]!, 'lascia'); expect(vista(b, l[7]!).attesa).toBeUndefined();
  });
});
describe('Richiamo del Capitano', () => {
  const squadra = (livello: number) => { const b = banco(), l = [0, 1, 2].map((i) => b.giocatore(i * 40, 0, 25, 'R' + i)); for (const g of l.slice(1)) { cmd(b, l[0]!, 'invita', { chi: g.id }); cmd(b, g, 'accetta', { chi: l[0]!.id }); } l[0]!.g!.stato.comando = { livello, leggiA: 0 }; for (const g of l) g.ultimoScontro = -99; return { b, l: l as [Entita, Entita, Entita] }; };
  it('da Comando 10, cinque secondi fermo; viene solo chi accetta; poi 30 minuti di attesa, anche uscendo e rientrando', () => {
    { const { b, l } = squadra(9); expect(cmd(b, l[0], 'richiamo')).toBe('gruppo.richiamo_comando'); }
    const { b, l: [a, c, d] } = squadra(10); expect(G(b).stato(a)!.richiamoA).toBe(0); expect(G(b).stato(c)!.richiamoA).toBeUndefined(); expect(cmd(b, c, 'richiamo')).toBe('gruppo.non_capo'); expect(cmd(b, c, 'vieni')).toBe('gruppo.invito_scaduto');
    cmd(b, a, 'richiamo'); b.avanza(4.8); expect(b.eventi.some((x) => x.ev.t === 'gruppo' && x.ev.richiamo)).toBe(false); b.avanza(0.4); expect(b.eventi.filter((x) => x.ev.t === 'gruppo' && x.ev.richiamo).map((x) => (x.a as any).solo)).toEqual([c.id, d.id]);
    a.x = 9; cmd(b, c, 'vieni'); expect([c.x, c.z]).toEqual([0, 0]); expect(d.x).toBe(80); expect(cmd(b, c, 'vieni')).toBe('gruppo.invito_scaduto'); expect(cmd(b, a, 'richiamo')).toBe('gruppo.richiamo_presto'); expect(G(b).stato(a)!.richiamoA).toBeGreaterThan(b.m.ora + 1700);
    expect((b.sim.esci(a.id)!.extra.oggetti as any).richiamo).toBeGreaterThan(b.m.adesso() + 1700);
  });
  it('mai in combattimento, né chi chiama né chi viene; muovendosi si interrompe e l\'attesa non parte', () => {
    const { b, l: [a, c] } = squadra(10); a.ultimoScontro = b.m.ora; expect(cmd(b, a, 'richiamo')).toBe('in_combattimento'); a.ultimoScontro = -99; cmd(b, a, 'richiamo'); b.avanza(1); a.x = 3; b.avanza(0.1); expect(b.tipo('esito').at(-1)!.motivo).toBe('canto.interrotto');
    cmd(b, a, 'richiamo'); b.avanza(5.2); c.ultimoScontro = b.m.ora; expect(cmd(b, c, 'vieni')).toBe('in_combattimento'); expect(c.x).toBe(40); c.ultimoScontro = -99; b.avanza(61); expect(cmd(b, c, 'vieni')).toBe('gruppo.invito_scaduto');
  });
});
