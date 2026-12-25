// Equilibrio dal vivo: giocatori programmati (solo colpo base, senza schivate, abilità o pozioni) con le statistiche tipiche del livello.
import { describe, expect, it } from 'vitest';
import { curvaDi } from '@vaelora/shared';
import type { Entita } from '../nucleo.ts';
import { dist } from '../mostri/comune.ts';
import { banco, type Banco } from './banco.ts';

function tipico(b: Banco, livello: number, x: number, z: number, nome: string): Entita {
  const g = b.giocatore(x, z, livello, nome), t = curvaDi(livello).giocatoreTipico, vero = b.m.s.giocatore.ricalcola;
  const veste = () => { g.attacco = t.attacco; g.difesa = t.difesa; g.vitaMax = t.vita; g.vita = Math.min(g.vita, t.vita); };
  b.m.s.giocatore.ricalcola = (e) => { vero(e); if (e === g) veste(); }; veste(); g.vita = g.vitaMax; return g;
}
let n = 0;
function gioca(b: Banco, g: Entita, su: Entita | undefined) {
  if (!su || g.morto) return; const dir = Math.atan2(su.x - g.x, su.z - g.z), tiro = dist(g, su) < 1.9 + su.raggio; n++;
  b.sim.comando(g.id, { t: 'muovi', n, dx: tiro ? 0 : Math.sin(dir), dz: tiro ? 0 : Math.cos(dir), x: g.x, z: g.z });
  if (tiro) b.sim.comando(g.id, { t: 'attacca', n, dir, bersaglio: su.id });
}
const vicini = (b: Banco, g: Entita, r: number) => b.m.vicine(g.x, g.z, r, 'mostro').sort((p, q) => dist(p, g) - dist(q, g));

describe('caccia', () => {
  it('due branchi di lupi del proprio livello: almeno 12 uccisioni al minuto, ma fanno male', () => {
    const b = banco({ branchi: [0, 40].map((x) => ({ mostro: 'lupo_grigio', x, z: 0, raggio: 14, quanti: 6 })) }), g = tipico(b, 5, 0, 10, 'Solo');
    b.avanza(120, () => gioca(b, g, vicini(b, g, 60)[0]));
    const presi = b.tipo('colpo').filter((c) => c.a === g.id).reduce((s, c) => s + c.danno, 0) / 2 / curvaDi(5).giocatoreTipico.vita;
    expect(b.tipo('esperienza').length / 2).toBeGreaterThan(12); expect(presi).toBeGreaterThan(0.25); expect(presi).toBeLessThan(2);
  });
  it('Pietra del Branco: da soli circa 60-150 s, in 4 molto meno', () => {
    const secondi = (quanti: number) => {
      const b = banco(), l = Array.from({ length: quanti }, (_, i) => tipico(b, 5, 8, i * 2, 'P' + i)), id = b.m.s.pietre.faiCadere('branco', 0, 0); b.avanza(5.1);
      const p = b.m.entita.get(id)!, t0 = b.m.ora;
      while (!p.morto && b.m.ora - t0 < 300) b.avanza(0.05, () => { for (const g of l) { const v = vicini(b, g, 5); gioca(b, g, v.length > 4 ? v[0] : p); } });
      return b.m.ora - t0;
    };
    const uno = secondi(1), quattro = secondi(4); expect(uno).toBeGreaterThan(55); expect(uno).toBeLessThan(150); expect(quattro).toBeLessThan(uno * 0.75);
  }, 30000);
});
