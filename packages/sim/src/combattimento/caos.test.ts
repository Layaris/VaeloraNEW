// Comandi a caso, con i mostri veri: niente numeri rotti, niente velocità impossibili, stessa partita con lo stesso seme.
import { expect, test } from 'vitest';
import { type Classe, type Evento, PASSO } from '@vaelora/protocol';
import { creaCaso, DATI } from '@vaelora/shared';
import { banco, eroe } from './banco.ts';
import { ABILITA } from './interprete.ts';

function partita(seme: number, passi: number, varianti = false) {
  const b = banco({ ostacoli: [{ f: 'cerchio', x: 6, z: 6, r: 2 }, { f: 'rett', x: -8, z: 4, mx: 3, mz: 1, giro: 0.7 }] }, seme, true), caso = creaCaso(seme + 1000), S = b.sim.mondo.s;
  const eroi = DATI.classi.classi.flatMap((c, i) => c.dottrine.map((d, j) => eroe(b, { classe: c.id as Classe, regno: (i + j) % 2 ? 'umbrar' : 'solenne', livello: 20, via: d.id, abilita: 5, x: i * 2 - 4, z: j * 3 - 2, nome: `${c.id.slice(0, 6)}${j}` })));
  if (varianti) for (const e of eroi) for (const a of e.g!.stato.abilita) if (ABILITA.get(a.id)!.via) { a.grado = 'B'; b.sim.comando(e.id, { t: 'variante', op: 'v', abilita: a.id, quale: caso.intero(0, 1) as 0 | 1 }); if (a.variante === undefined) throw new Error(`variante rifiutata: ${a.id}`); }
  for (let i = 0; i < 12; i++) S.mostri.crea(['lupo_grigio', 'cinghiale', 'volpe_famelica'][i % 3], caso.tra(-12, 12), caso.tra(-12, 12), { livello: 20 });
  const registro: string[] = []; let n = 0, piuVeloce = 0;
  for (let p = 0; p < passi; p++) {
    for (const e of eroi) {
      if (!caso.prova(0.3)) continue; const dir = caso.tra(-10, 10), k = caso.intero(0, 6), st = e.g!.stato;
      if (e.morto) { b.sim.comando(e.id, { t: 'rialzati', dove: 'qui' }); continue; }
      if (k <= 1) b.sim.comando(e.id, { t: 'muovi', n: ++n, dx: Math.sin(dir), dz: Math.cos(dir), x: e.x + caso.tra(-0.5, 0.5), z: e.z + caso.tra(-0.5, 0.5) });
      else if (k === 2) b.sim.comando(e.id, { t: 'schiva', n, dir }); else if (k === 3) { st.mana = st.manaMax; b.sim.comando(e.id, { t: 'abilita', n, id: caso.scegli(st.abilita).id, dir, ...(caso.prova(0.5) && { punto: { x: caso.tra(-20, 20), z: caso.tra(-20, 20) } }), ...(varianti && caso.prova(0.3) && { carico: true }) }); }
      else if (k === 4) b.sim.comando(e.id, { t: 'pozione', tipo: caso.prova(0.5) ? 'vita' : 'mana' }); else b.sim.comando(e.id, { t: 'attacca', n, dir });
    }
    const prima = eroi.map((e) => [e.x, e.z, e.morto] as const); b.sim.passo();
    eroi.forEach((e, i) => { if (!prima[i][2] && !e.morto) piuVeloce = Math.max(piuVeloce, Math.hypot(e.x - prima[i][0], e.z - prima[i][1])); });
    for (const e of b.sim.mondo.entita.values()) {
      if (![e.x, e.z, e.dir, e.vita, e.attacco, e.difesa].every(Number.isFinite)) throw new Error(`numero rotto in ${e.nome} al passo ${p}`);
      if (e.vita < 0 || e.vita > e.vitaMax + 1e-6 || (e.morto && e.vita > 0)) throw new Error(`vita impossibile in ${e.nome}: ${e.vita}/${e.vitaMax}`);
      if (e.g && (Math.hypot(e.x - 6, e.z - 6) < 2 + e.raggio - 1e-6 || e.g.stato.mana < 0 || e.g.stato.schivate.cariche < 0)) throw new Error(`regola rotta per ${e.nome}`);
    }
    for (const e of eroi) for (const ev of b.sim.ritira(e.id)) if (ev.t === 'colpo' || ev.t === 'mossa' || ev.t === 'caduto') registro.push(JSON.stringify(ev));
  }
  return { registro, piuVeloce };
}
test('otto eroi e dodici mostri per 60 secondi di comandi a caso', () => {
  const a = partita(5, 1200), b = partita(5, 1200), usate = new Set(a.registro.map((r) => JSON.parse(r) as Evento).filter((e) => e.t === 'mossa').map((e: any) => e.mossa).filter((x) => ABILITA.has(x)));
  expect(b.registro).toEqual(a.registro); expect(a.registro.length).toBeGreaterThan(500); expect(usate.size).toBe(44);
  expect(a.piuVeloce).toBeLessThan(11);                                  // solo il Passo d'Ombra sposta così tanto in un passo (10 m), tutto il resto molto meno
}, 60000);
test('le stesse partite con una variante a caso su ogni abilità: tutto regge e si ripete uguale', () => {
  const usate = new Set<string>();
  for (let seme = 11; seme <= 16; seme++) { const a = partita(seme, 800, true); if (seme === 11) expect(partita(seme, 800, true).registro).toEqual(a.registro); for (const r of a.registro) { const e = JSON.parse(r); if (e.t === 'mossa' && ABILITA.has(e.mossa)) usate.add(e.mossa); } }
  expect(usate.size).toBe(44);
}, 120000);
test('misura: un passo con 8 eroi in lotta costa poco', () => { const t = performance.now(); partita(9, 600); const ms = (performance.now() - t) / 600; if (process.env.MISURE) console.log('millisecondi per passo, prova compresa:', ms.toFixed(3)); expect(ms).toBeLessThan(PASSO * 1000 / 5); });
