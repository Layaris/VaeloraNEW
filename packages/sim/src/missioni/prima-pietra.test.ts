// La prima Pietra della storia (docs/10.2, missione 1_4), a livello 5, da soli con i due soldati. Comincia piano (docs/29, riga 54): qui si misura quante volte si cade, con ogni classe. Con MISURE=1 (e VOLTE=40) stampa la tabella.
import { beforeEach, expect, test } from 'vitest';
import { type Classe } from '@vaelora/protocol';
import { accendiStoria, curvaDi, DATI, STORIA } from '@vaelora/shared';
import { type Banco, banco } from '../mondo/banco.ts';
import { distanza, versoDa } from '../combattimento/geometria.ts';

beforeEach(() => accendiStoria());
const L = 5, T = curvaDi(L).giocatoreTipico, VOLTE = +(process.env.VOLTE ?? 20), CLASSI = ['guerriero', 'ninja', 'eclissario', 'sciamana'] as const, PASSO_PIETRA = STORIA.find((q) => q.id === 'storia_1_4')!.passi[1]!;
/** quello che chi arriva qui dalla storia ha addosso davvero, rispetto al giocatore tipico della curva (tools/b/prima-ora-veloce.mjs, 30/12/2026) */ const VERO = { attacco: 0.68, difesa: 0.92, vita: 1.08 }, POZIONI = 10;
const inMissione = () => [{ id: 'storia_1_4', tipo: 'storia' as const, livello: L, pronta: false, passi: [{ cosa: 'saggio', quanti: 1, fatti: 1 }, { cosa: '*', quanti: 1, fatti: 0 }] }];
/** nuovo = chi non sa ancora giocare: colpisce solo la Pietra, piano, senza abilità, e beve tardi. Altrimenti abbatte prima chi lo morde e usa le abilità. */
function scontro(classe: Classe, seme: number, nuovo: boolean) {
  const b = banco({}, seme); b.immortali = false;
  const e = b.m.giocatori.get(b.sim.entra({ t: 'entra', nome: 'Prova', classe, corpo: 'm', regno: 'solenne' }))!, st = e.g!.stato; e.livello = st.livello = L; e.x = 0; e.z = 30; b.m.s.giocatore.ricalcola(e);
  b.sim.comando(e.id, { t: 'via', id: DATI.classi.classi.find((c) => c.id === classe)!.dottrine[seme % 2]!.id }); for (const a of st.abilita) if (a.livello < 1) a.livello = 1;
  const V = Math.round(T.vita * VERO.vita), veste = () => { e.attacco = T.attacco * VERO.attacco; e.difesa = T.difesa * VERO.difesa; if (e.vitaMax !== V) { e.vita = e.vita / e.vitaMax * V; e.vitaMax = V; } }; veste(); st.vitaMax = st.vita = V; st.pozioni.vita = st.pozioni.mana = POZIONI; st.storia = 3; st.missioni = inMissione();
  const id = b.m.s.pietre.faiCadere('branco', 0, 0); b.avanza(5.1 + (seme % 3) * 8); const p = b.m.entita.get(id)!, t0 = b.m.ora, portata = classe === 'sciamana' ? 7 : 2.2, sotto = nuovo ? 0.3 : 0.5, cmd = (c: object) => b.sim.comando(e.id, { n: ++n, ...c } as never); let n = 0, da = -9, minima = 1, bevute = 0;
  while (!p.morto && !e.morto && b.m.ora - t0 < 400) {
    const su = (nuovo ? undefined : b.mostri().filter((x) => !x.morto && distanza(e, x) < 3.5).sort((x, y) => x.vita - y.vita)[0]) ?? p, dir = versoDa(e, su), lontano = distanza(e, su) > portata + (su === p ? 1.2 : 0);
    cmd({ t: 'muovi', dx: lontano ? Math.sin(dir) : 0, dz: lontano ? Math.cos(dir) : 0, x: e.x, z: e.z });
    if (!lontano && (!nuovo || n % 3 === 0)) { const a = nuovo ? undefined : st.abilita.find((x) => x.livello > 0 && x.prontaA <= b.m.ora && x.mana <= st.mana); if (a) cmd({ t: 'abilita', id: a.id, dir }); cmd({ t: 'attacca', dir }); }
    if (e.vita < e.vitaMax * sotto && b.m.ora - da > 1) { const q = st.pozioni.vita; cmd({ t: 'pozione', tipo: 'vita' }); if (st.pozioni.vita < q) bevute++; da = b.m.ora; }
    veste(); b.sim.passo(); minima = Math.min(minima, e.vita / e.vitaMax);
  }
  return { rotta: p.morto, caduto: e.morto, secondi: b.m.ora - t0, bevute, minima };
}
test('da soli: chi usa le abilità e le pozioni non cade mai, chi non sa ancora giocare meno di una volta su quattro', () => {
  for (const nuovo of [false, true]) { let cadute = 0, tutte = 0;
    for (const classe of CLASSI) {
      const r = Array.from({ length: nuovo ? VOLTE : Math.ceil(VOLTE / 3) }, (_, k) => scontro(classe, k + 1, nuovo)), m = (f: (x: (typeof r)[0]) => number) => r.reduce((s, x) => s + f(x), 0) / r.length, giu = r.filter((x) => x.caduto).length; cadute += giu; tutte += r.length;
      if (process.env.MISURE) console.log(classe, nuovo ? 'alle prime armi' : 'con le abilità', 'cade', `${giu}/${r.length}`, 'secondi', m((x) => x.secondi).toFixed(0), 'pozioni', m((x) => x.bevute).toFixed(1), 'vita minima', (m((x) => x.minima) * 100).toFixed(0) + '%'); expect(r.every((x) => x.rotta || x.caduto), classe).toBe(true);
    } if (process.env.MISURE) console.log(nuovo ? 'alle prime armi' : 'con le abilità', `${cadute}/${tutte}`); if (nuovo) expect(cadute / tutte).toBeLessThan(0.25); else expect(cadute).toBe(0); }
}, 240_000);

/** quanti mostri nascono all'arrivo e in ognuna delle prime ondate */
function nati(pietra: string, chi: (b: Banco) => void, seme: number) {
  const b = banco({}, seme); chi(b); const id = b.m.s.pietre.faiCadere(pietra, 0, 0), l: number[] = []; let prima = 0; b.avanza(5.1); const p = b.m.entita.get(id)!, g = [...b.m.giocatori.values()][0]!, conta = () => { const n = b.mostri().length; l.push(n - prima); prima = n; }; conta();
  for (const q of [0.87, 0.74]) { p.vita = p.vitaMax * q; g.x = 0; g.z = 20; b.avanza(0.1); conta(); } return l;
}
test('comincia piano solo la Pietra della storia, solo per chi la sta facendo: per gli altri e per le altre Pietre è quella di sempre', () => {
  const [min, max] = DATI.pietre.ondate.mostriPerGruppo as [number, number], [da, a] = PASSO_PIETRA.primaOndata!.mostri; expect([PASSO_PIETRA.primaOndata!.pietra, a]).toEqual(['branco', 1]); expect(a).toBeLessThan(min);
  const io = (b: Banco, x = 0) => { b.giocatore(x, 20, L, 'P' + x).g!.stato.missioni = inMissione(); }, dentro = (n: number, u: number, v: number) => { expect(n).toBeGreaterThanOrEqual(u); expect(n).toBeLessThanOrEqual(v); };
  for (let seme = 1; seme <= 12; seme++) {
    const sua = nati('branco', io, seme); dentro(sua[0]!, da, a); dentro(sua[1]!, da, a); dentro(sua[2]!, min, max);
    for (const l of [nati('branco', (b) => { b.giocatore(0, 20, L); }, seme), nati('branco', (b) => { io(b); b.giocatore(3, 20, L, 'Altro'); }, seme), nati('zanna', io, seme)]) for (const n of l) dentro(n, min, max);
  }
});
