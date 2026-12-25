// Quanto dura uno scontro vero, confrontato con la curva dei livelli (dati/curva-livelli.json).
import { expect, test } from 'vitest';
import { PASSO } from '@vaelora/protocol';
import { CURVA, curvaDi } from '@vaelora/shared';
import type { Entita } from '../nucleo.ts';
import { banco, type Banco, eroe, fantoccio } from './banco.ts';
import { distanza, versoDa } from './geometria.ts';

interface Modo { abilita: boolean; /** attacco del giocatore tipico della curva */ tipico: boolean }
const POTENZIAMENTI = ['furia_guerriera', 'lama_ardente'];
function combattente(livello: number, modo: Modo, seme: number): { b: Banco; e: Entita } {
  const b = banco({}, seme), e = eroe(b, { livello, via: livello >= 5 ? 'via_lama' : undefined, abilita: 1 }), st = e.g!.stato, n = st.puntiCaratteristica, meta = Math.round(n * 0.5), vita = Math.round(n * 0.3);
  st.caratteristiche.for += meta; st.caratteristiche.vit += vita; st.caratteristiche.des += n - meta - vita; b.sim.mondo.s.giocatore.ricalcola(e);
  if (modo.tipico) e.attacco = curvaDi(livello).giocatoreTipico.attacco;
  return { b, e };
}
/** Gioca un passo come una persona: raggiunge il nemico (la Carica serve per avvicinarsi, non addosso), usa le abilità pronte, tiene premuto l'attacco. */
let n = 0;
function gioca(b: Banco, e: Entita, f: Entita, modo: Modo) {
  const dir = versoDa(e, f), lontano = distanza(e, f) > 2.2, cmd = (c: any) => b.sim.comando(e.id, { n: ++n, ...c });
  cmd({ t: 'muovi', dx: lontano ? Math.sin(dir) : 0, dz: lontano ? Math.cos(dir) : 0, x: e.x, z: e.z });
  if (modo.abilita && !lontano) { const a = e.g!.stato.abilita.find((x) => x.livello > 0 && x.prontaA <= b.sim.mondo.ora && x.mana <= e.g!.stato.mana && !POTENZIAMENTI.includes(x.id) && x.id !== 'carica_leone'); if (a) cmd({ t: 'abilita', id: a.id, dir }); }
  if (modo.abilita && distanza(e, f) > 4) cmd({ t: 'abilita', id: 'carica_leone', dir });
  if (!lontano) cmd({ t: 'attacca', dir }); b.passi(PASSO);
}
/** Secondi per mostro in una fila di `fila` mostri che arrivano a 3 metri uno dopo l'altro: così le ricariche contano. Con fila = 1 è solo l'apertura. */
export function secondiPerMostro(livello: number, modo: Modo, fila = 30, prove = 6): number {
  let tot = 0;
  for (let i = 0; i < prove; i++) {
    const { b, e } = combattente(livello, modo, i + 1), t = b.sim.mondo.ora;
    for (let k = 0; k < fila; k++) { const f = fantoccio(b, e.x + Math.sin(e.dir) * 3, e.z + Math.cos(e.dir) * 3, { livello }); while (!f.morto && b.sim.mondo.ora - t < 600) gioca(b, e, f, modo); }
    tot += b.sim.mondo.ora - t;
  }
  return tot / prove / fila;
}
/** danno al secondo su un bersaglio che non cade mai, per un minuto */
export function dannoAlSecondo(livello: number, modo: Modo): number {
  const { b, e } = combattente(livello, modo, 3), f = fantoccio(b, 0, 2, { livello, vita: 1e9 }), t = b.sim.mondo.ora; while (b.sim.mondo.ora - t < 60) gioca(b, e, f, modo); return (1e9 - f.vita) / 60;
}
test('livello 5: un mostro del proprio livello dura quanto dice la curva', () => {
  const c = curvaDi(5), previsto = c.mostro.vita / c.giocatoreTipico.dps, vero = secondiPerMostro(5, { abilita: true, tipico: true });
  if (process.env.MISURE) {
    console.log('livello 5, secondi per mostro: previsto', previsto.toFixed(2), 'vero in fila', vero.toFixed(2), 'primo mostro con tutto pronto', secondiPerMostro(5, { abilita: true, tipico: true }, 1, 60).toFixed(2), 'solo attacco base', secondiPerMostro(5, { abilita: false, tipico: true }).toFixed(2), 'col corredo iniziale', secondiPerMostro(5, { abilita: true, tipico: false }).toFixed(2));
    for (const lv of [1, 5, 10, 20, 30, 50]) console.log('livello', lv, 'dps curva', CURVA[lv - 1].giocatoreTipico.dps, 'vero', dannoAlSecondo(lv, { abilita: true, tipico: true }).toFixed(0), 'solo base', dannoAlSecondo(lv, { abilita: false, tipico: true }).toFixed(0));
  }
  expect(vero / previsto).toBeGreaterThan(0.75); expect(vero / previsto).toBeLessThan(1.25);
});
