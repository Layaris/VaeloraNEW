// Il Lupo Alfa della storia (docs/10.2, livello 13) si batte da soli con i due soldati e qualche pozione, con ogni classe e con l'equipaggiamento tipico della curva; e si sente che è un capo. Con MISURE=1 stampa la tabella.
import { beforeEach, expect, test } from 'vitest';
import { type Classe } from '@vaelora/protocol';
import { accendiStoria, curvaDi, DATI } from '@vaelora/shared';
import type { Entita } from '../nucleo.ts';
import { banco } from '../mondo/banco.ts';
import { distanza, versoDa } from '../combattimento/geometria.ts';

beforeEach(() => accendiStoria());
const L = 13, T = curvaDi(L).giocatoreTipico;
function scontro(classe: Classe, seme: number, soldati: boolean) {
  const b = banco({}, seme); b.immortali = false;
  const e = b.m.giocatori.get(b.sim.entra({ t: 'entra', nome: 'Prova', classe, corpo: 'm', regno: 'solenne' }))!, st = e.g!.stato; e.livello = st.livello = L; b.m.s.giocatore.ricalcola(e);
  b.sim.comando(e.id, { t: 'via', id: DATI.classi.classi.find((c) => c.id === classe)!.dottrine[0]!.id }); for (const a of st.abilita) if (a.livello < 1) a.livello = 1;
  Object.assign(e, { attacco: T.attacco, difesa: T.difesa, vitaMax: T.vita, vita: T.vita }); st.vitaMax = st.vita = T.vita; st.pozioni.vita = 30; st.pozioni.mana = 30;
  if (soldati) { st.storia = 5; st.missioni = [{ id: 'storia_1_6', tipo: 'storia', livello: L, pronta: false, passi: [{ cosa: 'lupo_alfa', quanti: 1, fatti: 0 }] }]; }
  const lupo = b.m.s.mostri.crea('lupo_alfa', 0, 12); let n = 0, pozioni = 0, da = -9, minima = 1; const t0 = b.m.ora, cmd = (c: object) => b.sim.comando(e.id, { n: ++n, ...c } as never), portata = classe === 'sciamana' ? 7 : 2.2;
  /** l'equipaggiamento tipico della curva, anche dopo un ricalcolo */ const tipico = () => { e.attacco = T.attacco; e.difesa = T.difesa; if (e.vitaMax !== T.vita) { e.vita = e.vita / e.vitaMax * T.vita; e.vitaMax = T.vita; } };
  while (!lupo.morto && !e.morto && b.m.ora - t0 < 600) {
    const su = b.mostri().filter((x) => !x.morto && distanza(e, x) < 3.5).sort((x, y) => x.vita - y.vita)[0] ?? lupo, dir = versoDa(e, su), lontano = distanza(e, su) > portata;
    cmd({ t: 'muovi', dx: lontano ? Math.sin(dir) : 0, dz: lontano ? Math.cos(dir) : 0, x: e.x, z: e.z });
    if (!lontano) { const a = st.abilita.find((x) => x.livello > 0 && x.prontaA <= b.m.ora && x.mana <= st.mana); if (a) cmd({ t: 'abilita', id: a.id, dir }); cmd({ t: 'attacca', dir }); }
    if (e.vita < e.vitaMax * 0.5 && b.m.ora - da > 1) { const p = st.pozioni.vita; cmd({ t: 'pozione', tipo: 'vita' }); if (st.pozioni.vita < p) pozioni++; da = b.m.ora; }
    tipico(); b.sim.passo(); minima = Math.min(minima, e.vita / e.vitaMax);
  }
  return { vinto: lupo.morto, secondi: b.m.ora - t0, pozioni, minima };
}
test('il Lupo Alfa si batte da soli con i due soldati, con ogni classe', () => {
  for (const classe of ['guerriero', 'ninja', 'eclissario', 'sciamana'] as Classe[]) for (const soldati of [true, false]) {
    const r = [1, 2, 3, 4, 5, 6].map((s) => scontro(classe, s, soldati)), m = (f: (x: (typeof r)[0]) => number) => r.reduce((s, x) => s + f(x), 0) / r.length;
    if (process.env.MISURE) console.log(classe, soldati ? 'con i soldati' : 'da solo', 'vinti', r.filter((x) => x.vinto).length + '/6', 'secondi', m((x) => x.secondi).toFixed(0), 'pozioni', m((x) => x.pozioni).toFixed(1), 'vita minima', (m((x) => x.minima) * 100).toFixed(0) + '%');
    if (soldati) { expect(r.filter((x) => x.vinto).length, classe).toBeGreaterThanOrEqual(5); expect(m((x) => x.secondi), classe).toBeGreaterThan(150); expect(m((x) => x.secondi), classe).toBeLessThan(300); }   // un capo dura 3-5 minuti (docs/08)
  }
}, 120_000);
