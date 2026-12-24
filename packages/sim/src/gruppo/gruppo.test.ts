import { describe, expect, it } from 'vitest';
import { curvaDi, DATI, espGruppo } from '@vaelora/shared';
import type { Entita } from '../nucleo.ts';
import { banco, type Banco } from '../mondo/banco.ts';

const cmd = (b: Banco, e: Entita, azione: any, altro: object = {}) => b.sim.comando(e.id, { t: 'gruppo', azione, ...altro });
function gruppo(b: Banco, livelli: number[]) {
  const l = livelli.map((lv, i) => b.giocatore(i * 2, 0, lv, 'G' + i));
  for (const g of l.slice(1)) { cmd(b, l[0]!, 'invita', { chi: g.id }); cmd(b, g, 'accetta', { chi: l[0]!.id }); }
  return l;
}
const colpisci = (b: Banco, da: Entita, e: Entita, fisso: number) => b.m.s.combattimento.infliggi(da, e, { coeff: 0, tipo: 'normale', fisso });
const avute = (b: Banco) => { const r = new Map<number, number>(); for (const x of b.eventi) if (x.ev.t === 'esperienza' && typeof x.a === 'object' && 'solo' in x.a) r.set(x.a.solo, (r.get(x.a.solo) ?? 0) + x.ev.quanta); return r; };
const expPerSalire = (l: number) => curvaDi(l).expPerSalire;

describe('gruppo', () => {
  it('inviti: accetta, rifiuta, espelli, capo, esci, pieno', () => {
    const b = banco(), l = gruppo(b, [5, 5, 5]), [a, c, d] = l as [Entita, Entita, Entita], x = b.giocatore(0, 5, 5, 'X'), G = b.m.s.gruppo;
    expect(G.membri(a).map((e) => e.id)).toEqual([a.id, c.id, d.id]); expect(G.stato(c)!.capo).toBe(a.id); expect(G.stesso(a, d)).toBe(true);
    cmd(b, c, 'invita', { chi: x.id }); expect(b.tipo('esito').at(-1)).toMatchObject({ ok: false, motivo: 'gruppo.non_capo' });
    cmd(b, a, 'invita', { chi: x.id }); cmd(b, x, 'rifiuta', { chi: a.id }); cmd(b, x, 'accetta', { chi: a.id }); expect(G.membri(x)).toEqual([x]);
    cmd(b, a, 'modo', { modo: 'livello' }); expect(G.stato(d)!.modo).toBe('livello');
    cmd(b, a, 'capo', { chi: c.id }); cmd(b, c, 'espelli', { chi: d.id }); expect(G.membri(d)).toEqual([d]); expect(G.membri(c).length).toBe(2);
    cmd(b, c, 'esci'); expect(G.stato(a)).toBeNull(); expect(G.stato(c)).toBeNull();
    const otto = banco(), pieni = gruppo(otto, Array(8).fill(5)), nono = otto.giocatore(0, 5, 5, 'Nono');
    cmd(otto, pieni[0]!, 'invita', { chi: nono.id }); expect(otto.tipo('esito').at(-1)).toMatchObject({ ok: false, motivo: 'gruppo.pieno' });
  });

  it.each([1, 2, 3, 4, 5, 6, 7, 8])('esperienza uguale alla formula con %i giocatori, equa e per livello', (n) => {
    for (const modo of ['equa', 'livello'] as const) {
      const b = banco(), livelli = Array.from({ length: n }, (_, i) => 5 + i), l = gruppo(b, livelli);
      if (n > 1) cmd(b, l[0]!, 'modo', { modo });
      const e = b.m.s.mostri.crea('orso_bruno', 0, 10); colpisci(b, l[0]!, e, 99999);
      const attesa = espGruppo({ mostroLv: 8, livelli, modo, moltTipo: e.m!.moltEsp, expPerSalire }), r = avute(b);
      expect(l.map((g) => r.get(g.id))).toEqual(attesa);
      const ev = b.tipo('esperienza')[0]!; expect(ev.bonusGruppo).toBeCloseTo(n === 1 ? 0 : (DATI.gruppo.bonusEsperienza as Record<string, number>)[n]!);
    }
  });

  it('chi è oltre 60 m, inattivo da 2 minuti o morto da 30 s non conta', () => {
    const b = banco(), l = gruppo(b, [8, 8, 8, 8]), [a, lontano, fermo, morto] = l as [Entita, Entita, Entita, Entita];
    b.immortali = false; lontano.x = 70; b.m.annuncia('morte', { chi: morto }); morto.morto = true;
    const attivi = () => { for (const g of [a, lontano, morto]) g.g!.ultimaAzione = b.m.ora; };
    b.avanza(20, attivi);
    colpisci(b, a, b.m.s.mostri.crea('orso_bruno', 0, 10), 99999); expect([...avute(b).keys()].sort()).toEqual([a.id, fermo.id, morto.id].sort());
    b.avanza(105, attivi); b.eventi.length = 0;
    colpisci(b, a, b.m.s.mostri.crea('orso_bruno', 0, 10), 99999); expect([...avute(b).keys()]).toEqual([a.id]);
  });

  it('più di 20 livelli: il gruppo resta, l\'esperienza non si divide e arriva l\'avviso', () => {
    const b = banco(), [a, z] = gruppo(b, [30, 8]) as [Entita, Entita];
    colpisci(b, z, b.m.s.mostri.crea('orso_bruno', 0, 10), 99999);
    expect(avute(b).get(z.id)).toBe(espGruppo({ mostroLv: 8, livelli: [8], moltTipo: 1.6, expPerSalire })[0]); expect(avute(b).has(a.id)).toBe(false);
    expect(b.tipo('annuncio')[0]!.chiave).toBe('gruppo.livelli_distanti');
  });

  it('tetto per uccisione e antitraino', () => {
    const b = banco(), g = b.giocatore(0, 0, 3), e = b.m.s.mostri.crea('lupo_alfa', 0, 5); colpisci(b, g, e, 1e9);
    expect(avute(b).get(g.id)).toBe(Math.round(expPerSalire(3) * 0.2));
  });

  it('chi aiuta da fuori: quota in proporzione dal 15%, niente sotto, il resto a chi ha fatto più danno', () => {
    const b = banco(), [a, c, d] = [b.giocatore(0, 0, 8, 'A'), b.giocatore(1, 0, 8, 'C'), b.giocatore(2, 0, 8, 'D')], e = b.m.s.mostri.crea('orso_bruno', 0, 6), v = e.vitaMax;
    colpisci(b, c, e, Math.round(v * 0.3)); colpisci(b, d, e, Math.round(v * 0.1)); colpisci(b, a, e, 99999);
    const pieno = espGruppo({ mostroLv: 8, livelli: [8], moltTipo: 1.6 })[0]!, r = avute(b);
    expect(r.has(d.id)).toBe(false); expect(r.get(c.id)! / pieno).toBeCloseTo(0.3, 1); expect((r.get(a.id)! + r.get(c.id)!) / pieno).toBeCloseTo(1, 1);
  });

  it('Affiatamento dopo 15 e 45 minuti, resta a chi rientra entro 10', () => {
    const b = banco(), l = gruppo(b, [8, 8, 8]), [a, c] = l as [Entita, Entita]; for (const g of l) g.g!.gruppo.insieme = 15 * 60 - 1;
    b.avanza(2); expect(b.m.s.gruppo.stato(a)!.affiatamento).toBe(0.05);
    colpisci(b, a, b.m.s.mostri.crea('orso_bruno', 0, 10), 99999);
    expect(avute(b).get(a.id)).toBe(espGruppo({ mostroLv: 8, livelli: [8, 8, 8], affiatamento: 0.05, moltTipo: 1.6 })[0]);
    const salvato = b.sim.esci(c.id)!; expect(b.m.s.gruppo.membri(a).length).toBe(2); b.avanza(30);
    const falso = b.giocatore(2, 0, 8, 'G1'); expect(b.m.s.gruppo.stesso(a, falso)).toBe(false);   // stesso nome, altro conto
    const io = { t: 'entra', nome: 'G1', classe: 'guerriero', corpo: 'm', regno: 'solenne' } as const, torna = b.m.giocatori.get(b.sim.entra(io, structuredClone(salvato)))!;
    const copia = b.m.giocatori.get(b.sim.entra(io, salvato))!; expect(b.m.s.gruppo.stesso(a, copia)).toBe(false);   // la chiave vale una volta sola
    expect(b.m.s.gruppo.stesso(a, torna)).toBe(true); expect(b.m.s.gruppo.stato(torna)!.affiatamento).toBe(0.05);
  });

  it('catena di caccia: sale a ogni uccisione, bonus alle soglie, si spezza dopo 12 s', () => {
    const b = banco(), g = b.giocatore(0, 0, 8), K = () => g.g!.stato.catena;
    for (let i = 0; i < 25; i++) { colpisci(b, g, b.m.s.mostri.crea('orso_bruno', 0, 10), 99999); b.avanza(0.5); if (i === 9) expect(K().bonus).toBe(0.02); }
    expect(K().uccisioni).toBe(25); expect(K().bonus).toBe(0.04);
    expect(b.tipo('esperienza').at(-1)!.catena).toBe(0.04); expect(b.tipo('esperienza').at(-1)!.quanta).toBeGreaterThan(b.tipo('esperienza')[0]!.quanta);
    b.avanza(14); expect(K()).toMatchObject({ uccisioni: 0, bonus: 0 });
  });

  it('la vita dei membri arriva al massimo una volta al secondo; gli Aurei si dividono', () => {
    const b = banco(), l = gruppo(b, [8, 8]); b.immortali = false; b.eventi.length = 0;
    b.avanza(5, () => { l[1]!.vita = l[1]!.vitaMax * (0.3 + 0.6 * b.m.caso.numero()); });
    const n = b.eventi.filter((x) => x.ev.t === 'gruppo' && 'solo' in (x.a as object) && (x.a as any).solo === l[0]!.id).length; expect(n).toBeGreaterThan(2); expect(n).toBeLessThanOrEqual(5);
    const prima = l.map((g) => g.g!.stato.aurei); for (let i = 0; i < 20; i++) colpisci(b, l[0]!, b.m.s.mostri.crea('orso_bruno', 0, 10), 99999);
    const presi = l.map((g, i) => g.g!.stato.aurei - prima[i]!); expect(presi[0]).toBeGreaterThan(50); expect(presi[1]).toBe(presi[0]);
  });
});

it('gli inviti non tempestano: uno alla volta, e dopo un rifiuto si aspetta', () => {
  const b = banco(), [a, c] = [b.giocatore(0, 0, 8, 'A'), b.giocatore(1, 0, 8, 'C')], invita = () => b.sim.comando(a.id, { t: 'gruppo', azione: 'invita', chi: c.id });
  const arrivati = () => b.eventi.filter((x) => x.ev.t === 'gruppo' && x.ev.invito).length; b.eventi.length = 0;
  for (let i = 0; i < 50; i++) invita(); expect(arrivati()).toBe(1);
  for (let i = 0; i < 50; i++) { b.sim.comando(c.id, { t: 'gruppo', azione: 'rifiuta', chi: a.id }); invita(); } expect(arrivati()).toBe(1);
  b.avanza(21); invita(); expect(arrivati()).toBe(2);
  b.avanza(61); invita(); expect(arrivati()).toBe(3); b.sim.comando(c.id, { t: 'gruppo', azione: 'accetta', chi: a.id }); expect(b.m.s.gruppo.stesso(a, c)).toBe(true);
});

it('chi riprende la linea senza essere uscito rivede subito il suo gruppo', () => {
  const b = banco(), [a, c] = gruppo(b, [8, 8]) as [Entita, Entita]; b.avanza(2); b.sim.ritira(c.id); b.sim.rientra(c.id);
  const g = b.sim.ritira(c.id).filter((e) => e.t === 'gruppo'); expect(g.length).toBe(1); expect(g[0]!.t === 'gruppo' && g[0]!.gruppo!.membri.map((x) => x.id)).toEqual([a.id, c.id]);
});

describe('ruoli e Comando', () => {
  function squadra(comando: number, quanti: number) { const b = banco(), l = gruppo(b, Array(quanti).fill(25)); l[0]!.g!.stato.comando = { livello: comando, leggiA: 0 }; for (const g of l) g.ultimoScontro = -99; return { b, l, ruolo: (i: number, ruolo: string | null, da = 0) => { cmd(b, l[da]!, 'ruolo', { chi: l[i]!.id, ruolo }); return b.tipo('esito').at(-1)?.motivo; } }; }
  const ha = (e: Entita, id: string) => e.effetti.find((f) => f.id === 'ruolo_' + id)?.valore;
  it('Lama dà attacco, al capo torna il 10%, oltre 60 m si spegne', () => {
    const { b, l, ruolo } = squadra(5, 3), prima = l[1]!.attacco; ruolo(1, 'lama'); expect(ha(l[1]!, 'lama')).toBe(0.03); expect(l[1]!.attacco / prima).toBeCloseTo(1.03, 2); expect(ha(l[0]!, 'lama')).toBeCloseTo(0.003);
    expect(b.m.s.gruppo.stato(l[2]!)).toMatchObject({ comando: 5, ruoli: 2 }); expect(b.m.s.gruppo.stato(l[2]!)!.membri[1]!.ruolo).toBe('lama');
    l[1]!.x = 70; b.avanza(1.1); expect(ha(l[1]!, 'lama')).toBeUndefined(); expect(ha(l[0]!, 'lama')).toBeUndefined(); l[1]!.x = 2; b.avanza(1.1); expect(ha(l[1]!, 'lama')).toBe(0.03); ruolo(1, null); expect(l[1]!.attacco).toBeCloseTo(prima);
  });
  it('limiti: Comando minimo, quanti ruoli, al massimo due uguali, solo il capo, non in combattimento', () => {
    const { l, ruolo } = squadra(10, 6); expect(ruolo(1, 'eco')).toBe('gruppo.comando_basso'); expect(ruolo(1, 'inventato')).toBe('gruppo.ruolo'); expect(ruolo(2, 'lama', 1)).toBe('gruppo.non_capo');
    ruolo(1, 'roccia'); ruolo(2, 'roccia'); expect(ruolo(3, 'roccia')).toBe('gruppo.ruolo_doppio'); ruolo(3, 'fonte'); expect(ruolo(4, 'lama')).toBe('gruppo.ruoli_finiti'); expect(ha(l[0]!, 'roccia')).toBeCloseTo(0.012);
    l[4]!.ultimoScontro = 0; expect(ruolo(3, 'lama')).toBe('gruppo.in_combattimento');
  });
  it('se il nuovo capo non ha Comando i ruoli cadono; chi esce perde il suo', () => {
    const { b, l, ruolo } = squadra(5, 4); ruolo(1, 'lama'); ruolo(2, 'scudo'); cmd(b, l[2]!, 'esci'); expect(ha(l[2]!, 'scudo')).toBeUndefined(); cmd(b, l[0]!, 'capo', { chi: l[3]!.id }); expect(ha(l[1]!, 'lama')).toBeUndefined(); expect(b.m.s.gruppo.stato(l[1]!)!.membri.some((x) => x.ruolo)).toBe(false);
  });
  it('Trattato di Comando: dal livello 20, uno ogni 8 ore', () => {
    const b = banco(), g = b.giocatore(0, 0, 20), basso = b.giocatore(0, 0, 19, 'B'), leggi = b.m.s.gruppo.leggiTrattato; expect(leggi(basso)).toMatchObject({ ok: false, motivo: 'livello' });
    expect(leggi(g).ok).toBe(true); expect(leggi(g)).toMatchObject({ ok: false, motivo: 'attesa' }); g.g!.stato.comando!.leggiA = 0; expect(leggi(g).ok).toBe(true); expect(g.g!.stato.comando!.livello).toBe(2); g.g!.stato.comando = { livello: 20, leggiA: 0 }; expect(leggi(g).motivo).toBe('massimo');
  });
  it('il capo caduto dalla linea torna capo entro 2 minuti, dopo no', () => {
    for (const [attesa, torna] of [[60, true], [150, false]] as const) { const b = banco(), l = gruppo(b, [8, 8, 8]); const salvato = b.sim.esci(l[0]!.id)!; expect(b.m.s.gruppo.stato(l[1]!)!.capo).toBe(l[1]!.id); b.avanza(attesa); const id = b.sim.entra({ t: 'entra', nome: 'G0', classe: 'guerriero', corpo: 'm', regno: 'solenne' }, salvato); expect(b.m.s.gruppo.stato(l[1]!)!.capo).toBe(torna ? id : l[1]!.id); expect(b.m.s.gruppo.membri(l[1]!).length).toBe(3); }
  });
});
