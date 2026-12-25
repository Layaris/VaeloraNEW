// Le sei reazioni tra classi (docs/04.10): funzionano tra compagni di gruppo, e solo tra loro.
import { expect, test } from 'vitest';
import { type Classe, type Evento } from '@vaelora/protocol';
import type { Entita } from '../nucleo.ts';
import { banco, type Banco, eroe, fantoccio, senzaCaso } from './banco.ts';
import { REAZIONI } from './reazioni.ts';

type Colpo = Extract<Evento, { t: 'colpo' }>;
const lancia = (b: Banco, e: Entita, id: string, z: number, bersaglio?: number) => { b.sim.comando(e.id, { t: 'abilita', n: 0, id, dir: 0, punto: { x: 0, z }, ...(bersaglio && { bersaglio }) }); };
const colpi = (ev: Evento[], mossa: string) => ev.filter((x): x is Colpo => x.t === 'colpo' && x.mossa === mossa);
/** chi prepara e chi completa, nello stesso gruppo oppure no */
function coppia(p: [Classe, string], c: [Classe, string], gruppo: boolean) {
  const b = banco(), P = senzaCaso(eroe(b, { classe: p[0], via: p[1], livello: 28, abilita: 10, x: 0, z: 0, nome: 'Prepara' })), C = senzaCaso(eroe(b, { classe: c[0], via: c[1], livello: 28, abilita: 10, x: 0, z: 0, nome: 'Completa' }));
  if (gruppo) { b.sim.comando(P.id, { t: 'gruppo', azione: 'invita', chi: C.id }); b.passi(0.1); b.sim.comando(C.id, { t: 'gruppo', azione: 'accetta', chi: P.id }); b.passi(0.1); } b.eventi(C); return { b, P, C };
}
const nemico = (b: Banco, x: number, z: number) => fantoccio(b, x, z, { vita: 1e7, livello: 28 });

for (const gruppo of [true, false]) {
  const nome = gruppo ? 'in gruppo' : 'senza gruppo non succede';
  test(`Pestone Sismico + Tempesta: i fulmini saltano sui rallentati (${nome})`, () => {
    const { b, P, C } = coppia(['guerriero', 'via_scudo'], ['sciamana', 'via_fulmine'], gruppo), f = nemico(b, 0, 4), g = nemico(b, 0, -4), lontano = nemico(b, 12, 4); lancia(b, P, 'pestone_sismico', 0); b.passi(0.6);
    lancia(b, C, 'tempesta', 6); b.passi(1.5); const v = colpi(b.eventi(C), 'reazione_salto'); expect(v.some((x) => x.a === g.id)).toBe(gruppo); expect(v.some((x) => x.a === lontano.id || x.a === f.id)).toBe(false);
  });
  test(`Fuoco del Vuoto + Fenice Nascente: scoppio, una volta sola (${nome})`, () => {
    const { b, P, C } = coppia(['eclissario', 'via_eclissi'], ['sciamana', 'via_fenice'], gruppo), f = nemico(b, 0, 8), vicino = nemico(b, 2.9, 8); lancia(b, P, 'fuoco_vuoto', 6); b.passi(1); lancia(b, C, 'fenice_nascente', 8); b.passi(1.5);
    const v = colpi(b.eventi(C), 'reazione_scoppio'); expect(v.filter((x) => x.a === f.id).length).toBe(gruppo ? v.length ? 1 : 0 : 0); expect(v.length > 0).toBe(gruppo); expect(b.sim.mondo.s.combattimento.ha(f, 'bruciatura')).toBe(!gruppo); if (gruppo) expect(vicino.vita).toBeLessThan(1e7);
  });
  test(`Passo d'Ombra su un nemico provocato: critico sicuro (${nome})`, () => {
    const { b, P, C } = coppia(['guerriero', 'via_scudo'], ['ninja', 'via_pugnale'], gruppo), f = nemico(b, 0, 4); C.critico = -1; lancia(b, P, 'urlo_guerra', 4); b.passi(0.6); expect(b.sim.mondo.s.combattimento.ha(f, 'provocazione')).toBe(true); C.critico = -1; lancia(b, C, 'passo_ombra', 4, f.id); b.passi(0.5); expect(colpi(b.eventi(C), 'passo_ombra')[0].critico).toBe(gruppo);
  });
  test(`Cielo di Frecce + Alito di Fuoco: frecce di fuoco (${nome})`, () => {
    const danno = (alito: boolean) => { const { b, P, C } = coppia(['sciamana', 'via_fenice'], ['ninja', 'via_arco'], gruppo), f = nemico(b, 0, 5); if (alito) lancia(b, P, 'alito_fuoco', 5); b.passi(1.3); b.eventi(C); lancia(b, C, 'cielo_frecce', 5); b.passi(0.8); return colpi(b.eventi(C), 'cielo_frecce')[0].danno; };
    expect(danno(true) / danno(false)).toBeCloseTo(gruppo ? 1 + REAZIONI.frecce : 1, 1);
  });
  test(`Lancia che Segna + Freccia Perforante: +15% (${nome})`, () => {
    const danno = (segno: boolean) => { const { b, P, C } = coppia(['sciamana', 'via_fulmine'], ['ninja', 'via_arco'], gruppo), f = nemico(b, 0, 6), v = P.g!.stato.abilita.find((a) => a.id === 'lancia_luce')!; v.grado = 'B'; b.sim.comando(P.id, { t: 'variante', op: 'x', abilita: 'lancia_luce', quale: 0 }); if (segno) lancia(b, P, 'lancia_luce', 6); b.passi(1); if (segno) expect(b.sim.mondo.s.combattimento.ha(f, 'segno')).toBe(true); lancia(b, C, 'freccia_perforante', 6); b.passi(1); return colpi(b.eventi(C), 'freccia_perforante')[0].danno; };
    expect(danno(true) / danno(false)).toBeCloseTo(1.08 * (gruppo ? 1.15 : 1), 1);
  });
}
test('Fendente del Sole su un nemico gelato: schegge su chi gli sta vicino', () => {
  const b = banco(), e = senzaCaso(eroe(b, { via: 'via_lama', livello: 28, abilita: 10 })), f = nemico(b, 0, 3), v = nemico(b, 0, 6.8); lancia(b, e, 'fendente_sole', 3); b.passi(1); expect(v.vita).toBe(1e7);
  b.passi(13); b.sim.mondo.s.combattimento.effetto(f, { id: 'gelo', durata: 5 }); lancia(b, e, 'fendente_sole', 3); b.passi(1); expect(v.vita).toBeLessThan(1e7);
});
