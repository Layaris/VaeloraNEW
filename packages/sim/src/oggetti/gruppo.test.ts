// Bottino con un gruppo vero e una Pietra Mistica rotta davvero: turno, 15 s, poi il gruppo, poi tutti; dado per i rari; chi vede che cosa.
import { describe, expect, it } from 'vitest';
import type { Comando, Evento } from '@vaelora/protocol';
import { DATI, voceCatalogo } from '@vaelora/shared';
import { mappaPiatta } from '../combattimento/banco.ts';
import type { Entita } from '../nucleo.ts';
import { creaSimulazione } from '../simulazione.ts';
import { scaglioneDi } from './bottino.ts';

function gioco(seme = 3) {
  const sim = creaSimulazione({ mappa: mappaPiatta(), seme }), m = sim.mondo, tutto = new Map<number, Evento[]>();
  const leggi = (e: Entita) => { const l = tutto.get(e.id) ?? []; l.push(...sim.ritira(e.id)); tutto.set(e.id, l); return l; };
  const entra = (nome: string, classe: 'guerriero' | 'ninja' | 'sciamana', x: number, livello = 25) => { const e = m.giocatori.get(sim.entra({ t: 'entra', nome, classe, corpo: 'm', regno: 'solenne' }))!; e.g!.stato.livello = livello; m.s.giocatore.ricalcola(e); e.x = x; e.z = 40; return e; };
  const passa = (s: number) => { for (let i = 0; i < Math.round(s * 20); i++) sim.passo(); };
  const di = (e: Entita, c: Comando) => { const prima = leggi(e).length; sim.comando(e.id, c); return leggi(e).slice(prima).filter((x) => x.t === 'esito').at(-1); };
  const unisci = (capo: Entita, ...altri: Entita[]) => { for (const a of altri) { sim.comando(capo.id, { t: 'gruppo', azione: 'invita', chi: a.id }); sim.comando(a.id, { t: 'gruppo', azione: 'accetta', chi: capo.id }); } };
  const terra = () => [...m.entita.values()].filter((e) => e.b);
  /** chi ha addosso alla vista quell'entità, secondo gli eventi arrivati */
  const vede = (e: Entita, id: number) => { let r = false; for (const x of leggi(e)) { if (x.t === 'appare' && x.e.id === id) r = true; if (x.t === 'sparisce' && x.id === id) r = false; } return r; };
  return { sim, m, entra, passa, di, unisci, terra, vede, leggi };
}
/** quattro nel gruppo, lontani dal bottino, e un estraneo */
function squadra(seme = 3) {
  const g = gioco(seme), a = g.entra('Alba', 'guerriero', 0), b = g.entra('Bruno', 'ninja', 1), c = g.entra('Cora', 'sciamana', -1), x = g.entra('Estraneo', 'guerriero', 2);
  g.unisci(a, b, c); expect(g.m.s.gruppo.membri(a)).toHaveLength(3);
  const mostro = { tipo: 'mostro', modello: 'vecchio_squarcio', livello: 25, x: 0, z: 60, m: { dato: 'vecchio_squarcio' } } as unknown as Entita;
  /** élite: il materiale cade sempre. Si ripete finché cade (o non cade) anche un raro. */
  const cade = (raro: boolean) => { for (let i = 0; i < 2000; i++) { g.m.s.oggetti.bottinoDi(mostro, [a, b, c]); const t = g.terra(); if (t.some((o) => o.b!.oggetto!.rarita === 'raro') === raro) return t; for (const o of t) o.b!.sparisceA = 0; g.passa(0.2); } throw new Error('mai'); };
  return { ...g, a, b, c, x, cade };
}

describe('gruppo vero', () => {
  it('15 s a chi ha il turno, poi chiunque nel gruppo, poi tutti; l’estraneo lo vede solo quando può prenderlo', () => {
    const g = squadra(), t = g.cade(false).find((o) => voceCatalogo(o.b!.oggetto!.id).categoria === 'materiale')!, turno = [g.a, g.b, g.c].find((e) => e.id === t.b!.di[0])!, altro = [g.a, g.b, g.c].find((e) => e !== turno)!;
    const prova = (e: Entita) => { const { x, z } = e; e.x = t.x; e.z = t.z - 2.5; const r = g.di(e, { t: 'raccogli', id: t.id }); e.x = x; e.z = z; return r?.t === 'esito' ? r.ok || r.motivo : 'niente'; };
    g.passa(0.2); expect(g.vede(turno, t.id)).toBe(true); expect(g.vede(altro, t.id)).toBe(true); expect(g.vede(g.x, t.id)).toBe(false);
    expect(prova(altro)).toBe('riservato'); expect(prova(g.x)).toBe('riservato'); g.passa(15);
    expect(prova(g.x)).toBe('riservato'); expect(g.vede(g.x, t.id)).toBe(false); g.passa(15.2); expect(g.vede(g.x, t.id)).toBe(true); expect(prova(g.x)).toBe(true); expect(g.vede(turno, t.id)).toBe(false);
    const u = g.cade(false).find((o) => voceCatalogo(o.b!.oggetto!.id).categoria === 'materiale')!, altri = [g.a, g.b, g.c].filter((e) => e.id !== u.b!.di[0]);
    g.passa(15.1); altri[0].x = u.x; altri[0].z = u.z; expect(g.di(altri[0], { t: 'raccogli', id: u.id })).toMatchObject({ ok: true });
  });
  const dado = (seme: number, scelte: ('serve' | 'vorrei' | 'passo' | null)[]) => {
    const g = squadra(seme), t = g.cade(true).find((o) => o.b!.oggetto!.rarita === 'raro')!, o = t.b!.oggetto!, tre = [g.a, g.b, g.c];
    const inviti = tre.map((e) => g.leggi(e).filter((x) => x.t === 'dado' && x.id === t.id).at(-1) as Extract<Evento, { t: 'dado' }>); inviti.forEach((i, k) => expect(i.serve).toBe(voceCatalogo(o.id).classi.includes(tre[k].g!.stato.classe)));
    expect(g.leggi(g.x).some((x) => x.t === 'dado')).toBe(false);
    tre[0].x = t.x; tre[0].z = t.z; expect(g.di(tre[0], { t: 'raccogli', id: t.id })).toMatchObject({ motivo: 'riservato' }); tre[0].x = 0; tre[0].z = 40;
    const esiti = tre.map((e, k) => { const s = scelte[k]; return s && g.di(e, { t: 'dado', id: t.id, scelta: s === 'serve' && !inviti[k].serve ? 'vorrei' : s }); });
    const fine = () => g.leggi(g.a).filter((x) => x.t === 'dado_esito' && x.id === t.id).at(-1) as Extract<Evento, { t: 'dado_esito' }> | undefined;
    return { g, t, o, tre, inviti, esiti, fine };
  };
  it('dado: "Mi serve" vale solo per la propria classe e batte "Lo vorrei"; l’oggetto va in borsa a chi vince', () => {
    let provati = 0;
    for (let seme = 1; seme < 12; seme++) {
      const d = dado(seme, ['serve', 'serve', 'serve']), f = d.fine()!; expect(f).toBeTruthy(); expect(f.tiri).toHaveLength(3);
      const serve = f.tiri.filter((t) => t.scelta === 'serve'), vince = f.tiri.find((t) => t.chi === f.vince)!;
      if (serve.length) { expect(vince.scelta).toBe('serve'); provati++; } const chi = d.tre.find((e) => e.id === f.vince)!;
      expect(chi.g!.stato.borsa.some((o) => o?.id === d.o.id && o.rarita === 'raro' && !o.uid.startsWith('_'))).toBe(true); expect(d.g.m.entita.has(d.t.id)).toBe(false); expect(d.g.di(chi, { t: 'dado', id: d.t.id, scelta: 'vorrei' })).toMatchObject({ motivo: 'chiuso' });
    }
    expect(provati).toBeGreaterThan(5);
  });
  it('dado: chi non risponde passa dopo 20 s; se passano tutti resta a terra per il gruppo', () => {
    const d = dado(5, ['vorrei', null, null]); expect(d.fine()).toBeUndefined(); d.g.passa(19.5); expect(d.fine()).toBeUndefined(); d.g.passa(0.8); expect(d.fine()).toMatchObject({ vince: d.g.a.id });
    const p = dado(6, ['passo', 'passo', 'passo']); expect(p.fine()).toMatchObject({ vince: null }); p.g.x.x = p.t.x; p.g.x.z = p.t.z; expect(p.g.di(p.g.x, { t: 'raccogli', id: p.t.id })).toMatchObject({ motivo: 'riservato' });
    p.g.b.x = p.t.x; p.g.b.z = p.t.z; expect(p.g.di(p.g.b, { t: 'raccogli', id: p.t.id })).toMatchObject({ ok: true });
  });
  it('dado: chi esce non blocca gli altri; borsa piena = resta suo a terra', () => {
    const d = dado(5, ['vorrei', 'passo', null]); expect(d.fine()).toBeUndefined(); d.g.sim.esci(d.g.c.id); d.g.passa(20.5); expect(d.fine()).toMatchObject({ vince: d.g.a.id });
    const p = dado(7, [null, null, null]); while (p.g.m.s.oggetti.dai(p.g.a, p.g.m.s.oggetti.crea('collana_1')));
    p.g.di(p.g.a, { t: 'dado', id: p.t.id, scelta: 'vorrei' }); for (const e of [p.g.b, p.g.c]) p.g.di(e, { t: 'dado', id: p.t.id, scelta: 'passo' });
    expect(p.fine()).toMatchObject({ vince: p.g.a.id }); expect(p.t.b!.di).toEqual([p.g.a.id]); p.g.passa(60); p.g.b.x = p.t.x; p.g.b.z = p.t.z; expect(p.g.di(p.g.b, { t: 'raccogli', id: p.t.id })).toMatchObject({ motivo: 'riservato' });
  });
});

it('boss: ognuno vede e raccoglie solo il suo', () => {
  const g = squadra(), boss = { tipo: 'mostro', modello: 'lupo_alfa', livello: 15, x: 0, z: 60, m: { dato: 'lupo_alfa' } } as unknown as Entita; g.m.s.oggetti.bottinoDi(boss, [g.a, g.b, g.c]); g.passa(0.2);
  const t = g.terra(); expect(t.length).toBeGreaterThanOrEqual(3); for (const o of t) for (const e of [g.a, g.b, g.c, g.x]) expect(g.vede(e, o.id)).toBe(o.b!.di[0] === e.id);
  g.passa(40); for (const o of g.terra()) for (const e of [g.a, g.b, g.c, g.x]) expect(g.vede(e, o.id)).toBe(o.b!.di[0] === e.id);
});

it('una Pietra rotta davvero da un gruppo: schegge ed equipaggiamento a turno, ondate vere, l’estraneo non prende niente', () => {
  const g = squadra(8), m = g.m, id = m.s.pietre.faiCadere('brace', 0, 60); g.passa(5.2); const pietra = m.entita.get(id)!; expect(pietra.tipo).toBe('pietra');
  for (let i = 0; i < 400 && m.entita.has(id) && !pietra.morto; i++) {
    for (const e of [g.a, g.b, g.c]) { e.vita = e.vitaMax; e.x = [0, 2, -2][[g.a, g.b, g.c].indexOf(e)]; e.z = 57; m.s.combattimento.infliggi(e, pietra, { coeff: 1, tipo: 'normale', fisso: Math.ceil(pietra.vitaMax / 90), senzaCritico: true }); }
    g.passa(0.1);
  }
  expect(pietra.vita).toBe(0);
  const caduti = [...m.entita.values()].filter((e) => e.b), borse = [g.a, g.b, g.c].flatMap((e) => e.g!.stato.borsa.filter((o) => !!o)), schegge = [...caduti.map((e) => e.b!.oggetto!), ...borse].filter((o) => o.id === 'scheggia_mistica').reduce((s, o) => s + o.quanti, 0), [min, max] = scaglioneDi(pietra.livello).schegge as [number, number];
  expect(schegge).toBeGreaterThanOrEqual(min); expect(schegge).toBeLessThanOrEqual(max); expect([...caduti.map((e) => e.b!.oggetto!), ...borse].some((o) => voceCatalogo(o.id).posto)).toBe(true);
  for (const o of caduti) { expect(o.b!.gruppo?.length).toBe(3); expect(g.vede(g.x, o.id)).toBe(false); }
  expect(g.x.g!.stato.borsa.every((o) => !o)).toBe(true); for (const e of [g.a, g.b, g.c]) expect(e.g!.stato.aurei).toBeGreaterThan(0);
});
