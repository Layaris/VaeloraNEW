// Duelli accettati (docs/11.1, 11.3): proposta, tre round, nessuno muore, la scommessa cambia mano una volta sola.
import { describe, expect, it } from 'vitest';
import { creaCaso } from '@vaelora/shared';
import type { Comando, Entita } from '../nucleo.ts';
import { banco, type Banco } from '../mondo/banco.ts';
import { privato } from '../oggetti/privato.ts';

type C = Extract<Comando, { t: 'duello' }>;
const due = (mappa = {}, livello = 15) => { const b = banco(mappa); b.immortali = false; const a = b.giocatore(0, 0, livello, 'Aria'), c = b.giocatore(2, 0, livello, 'Bruno'); a.g!.stato.aurei = c.g!.stato.aurei = 1000; return { b, a, c }; };
const fai = (b: Banco, e: Entita, x: Omit<C, 't'>) => { const n = b.eventi.length; b.sim.comando(e.id, { t: 'duello', ...x }); return b.eventi.slice(n).filter((k) => k.ev.t === 'esito' && (k.a as any).solo === e.id).map((k) => k.ev as any).at(-1); };
const inizia = (b: Banco, a: Entita, c: Entita, scommessa = 300) => { expect(fai(b, a, { azione: 'proponi', chi: c.id, scommessa }).ok).toBe(true); expect(fai(b, c, { azione: 'accetta', chi: a.id }).ok).toBe(true); };
const abbatti = (b: Banco, da: Entita, chi: Entita) => { for (let k = 0; k < 6; k++) b.m.s.combattimento.infliggi(da, chi, { coeff: 0, tipo: 'normale', fisso: 1e9 }); };
const aurei = (...e: Entita[]) => e.map((x) => x.g!.stato.aurei);

describe('duelli', () => {
  it('due round vinti chiudono il duello: nessuno muore, vita piena, la posta passa al vincitore e la Fama non cambia', () => {
    const { b, a, c } = due(); inizia(b, a, c); expect(aurei(a, c)).toEqual([700, 700]);
    abbatti(b, a, c); expect(c.vita).toBe(c.vitaMax);                                   // si parte dopo i tre secondi
    b.avanza(3.1); b.m.s.combattimento.infliggi(a, c, { coeff: 0, tipo: 'normale', fisso: 1e9 }); expect(c.vita).toBeGreaterThan(c.vitaMax * 0.7);   // il tetto del 25% vale anche qui
    abbatti(b, a, c); expect(c.morto).toBe(false); expect(c.vita).toBe(c.vitaMax); b.avanza(3.1); abbatti(b, c, a); b.avanza(3.1); abbatti(b, a, c);
    expect(aurei(a, c)).toEqual([1300, 700]); expect([a.morto, c.morto]).toEqual([false, false]); expect([a.vita, c.vita]).toEqual([a.vitaMax, c.vitaMax]); expect(a.g!.stato.fama ?? 0).toBe(0); expect(b.tipo('caduto').length).toBe(0);
    expect(b.tipo('duello').map((e: any) => e.duello?.fase).filter((f: any) => f)).toEqual(['pronti', 'round', 'pronti', 'round', 'pronti', 'round', 'finito']); expect(b.tipo('duello').at(-1)).toMatchObject({ duello: { vince: a.id, a: { vinti: 2 }, b: { vinti: 1 } } });
    b.avanza(4); abbatti(b, a, c); expect(c.vita).toBe(c.vitaMax); expect([privato(a).posta, privato(c).posta]).toEqual([undefined, undefined]);
  });
  it('chi si arrende, esce, cade per un mostro o entra nella zona sicura ha perso, una volta sola', () => {
    for (const come of [(b, a) => { fai(b, a, { azione: 'resa' }); }, (_, a) => { a.x = 100; }, (b, a) => { const l = b.m.s.mostri.crea('lupo_grigio', a.x + 1, a.z); a.vita = 1; b.m.s.combattimento.infliggi(l, a, { coeff: 0, tipo: 'normale', fisso: 1e9 }); }] as ((b: Banco, a: Entita) => void)[]) {
      const { b, a, c } = due({ sicure: [{ x: 100, z: 0, raggio: 10 }] }); inizia(b, a, c); b.avanza(3.1); come(b, a); b.avanza(0.1); expect(aurei(a, c)).toEqual([700, 1300]); b.avanza(5); expect(aurei(a, c)).toEqual([700, 1300]); expect(fai(b, c, { azione: 'resa' }).motivo).toBe('duello.nessuno');
    }
    const { b, a, c } = due(); inizia(b, a, c); b.avanza(3.1); const salvato = b.sim.esci(a.id)!; expect(salvato.stato.aurei).toBe(700); expect((salvato as any).stato.aurei + c.g!.stato.aurei).toBe(2000);
    const id = b.sim.entra({ t: 'entra', nome: 'Aria', classe: 'guerriero', corpo: 'm', regno: 'solenne' }, salvato); expect(b.m.giocatori.get(id)!.g!.stato.aurei).toBe(700);
  });
  it('se il server cade a metà ognuno ritrova la sua posta', () => {
    const { b, a, c } = due(); inizia(b, a, c); const s = JSON.parse(JSON.stringify([b.sim.salva(a.id), b.sim.salva(c.id)])); const n = banco();
    for (const [i, nome] of ['Aria', 'Bruno'].entries()) { const id = n.sim.entra({ t: 'entra', nome, classe: 'guerriero', corpo: 'm', regno: 'solenne' }, s[i]); expect(n.m.giocatori.get(id)!.g!.stato.aurei).toBe(1000); }
  });
  it('dal 15, fuori dalle zone sicure, vicini, con i soldi; niente pozioni; gli altri non si mettono in mezzo', () => {
    const x = due({}, 14); expect(fai(x.b, x.a, { azione: 'proponi', chi: x.c.id }).motivo).toBe('livello'); const y = due({ sicure: [{ x: 0, z: 0, raggio: 1 }] }); expect(fai(y.b, y.a, { azione: 'proponi', chi: y.c.id }).motivo).toBe('duello.zona_sicura');
    const { b, a, c } = due(); for (const [scommessa, motivo] of [[1001, 'aurei'], [100_001, 'duello.scommessa'], [-5, 'duello.scommessa'], [0.5, 'duello.scommessa']] as const) expect(fai(b, a, { azione: 'proponi', chi: c.id, scommessa }).motivo).toBe(motivo);
    c.x = 9; expect(fai(b, a, { azione: 'proponi', chi: c.id }).motivo).toBe('lontano'); c.x = 2; fai(b, a, { azione: 'proponi', chi: c.id, scommessa: 900 }); c.g!.stato.aurei = 10; expect(fai(b, c, { azione: 'accetta' }).motivo).toBe('aurei'); c.g!.stato.aurei = 1000; a.g!.stato.aurei = 10; expect(fai(b, c, { azione: 'accetta' }).motivo).toBe('duello.non_puo_pagare'); expect(aurei(a, c)).toEqual([10, 1000]);
    inizia(b, a, c, 0); b.avanza(3.1); const d = b.giocatore(1, 1, 15, 'Terzo'); expect(b.m.s.combattimento.nemici(a, c)).toBe(true); expect(b.m.s.combattimento.nemici(d, a) || b.m.s.combattimento.nemici(a, d)).toBe(false);
    a.g!.stato.pozioni.vita = 5; b.eventi.length = 0; b.sim.comando(a.id, { t: 'pozione', tipo: 'vita' }); expect(b.tipo('esito').at(-1)).toMatchObject({ motivo: 'duello.niente_pozioni' }); expect(a.g!.stato.pozioni.vita).toBe(5); expect(fai(b, d, { azione: 'proponi', chi: a.id }).motivo).toBe('duello.occupato');
  });
  it('ventimila gesti a caso in tre: gli Aurei in tasca più le poste fanno sempre lo stesso totale', () => {
    const { b, a, c } = due(), d = b.giocatore(1, 1, 15, 'Terzo'), tutti = [a, c, d], k = creaCaso(3); d.g!.stato.aurei = 1000; let fatti = 0; b.m.quando('duello', () => { fatti++; }); const tot = () => tutti.reduce((s, e) => s + e.g!.stato.aurei + (privato(e).posta ?? 0), 0);
    for (let n = 0; n < 20000; n++) {
      const e = k.scegli(tutti), o = k.scegli(tutti), t = k.numero(); if (t < 0.2) fai(b, e, { azione: 'proponi', chi: o.id, scommessa: k.scegli([0, 7, 60, 400, 1500]) }); else if (t < 0.4) fai(b, e, { azione: 'accetta', chi: o.id }); else if (t < 0.45) fai(b, e, { azione: 'rifiuta' }); else if (t < 0.46) fai(b, e, { azione: 'resa' }); else if (t < 0.75) b.m.s.combattimento.infliggi(e, o, { coeff: 0, tipo: 'normale', fisso: 1e9 }); else b.avanza(k.prova(0.1) ? (k.prova(0.5) ? 3.1 : 16) : 0.05);
      expect(tot()).toBe(3000); for (const g of tutti) if (!b.m.s.combattimento.inDuello(g)) expect(privato(g).posta).toBeUndefined(); if (b.eventi.length > 3000) b.eventi.length = 0;
    }
    expect(fatti).toBeGreaterThan(50);
  }, 60_000);
});
