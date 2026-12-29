import { expect, it } from 'vitest';
import { caricaMappa } from '@vaelora/mappe';
import { creaTerreno, RAGGIO_GIOCATORE } from '@vaelora/sim/src/combattimento/geometria.ts';
import { CORSA, nuovoMoto, passoMoto } from './movimento.ts';

/** Chi gioca si muove subito sul suo schermo, il server fa la stessa strada per conto suo. Se non scivolano allo stesso modo lungo salite, massi e bordo, si allontanano e ogni due secondi il corpo viene tirato indietro. */
it('schermo e server fanno la stessa strada, anche contro salite e ostacoli', () => {
  const mappa = caricaMappa('valle_lumeria'), t = creaTerreno(mappa), l = mappa.lato / 2 - 5; let s = 7; const caso = () => (s = (s * 16807) % 2147483647) / 2147483647, lontani: string[] = []; let provati = 0;
  while (provati < 3000) {
    const x = (caso() * 2 - 1) * l, z = (caso() * 2 - 1) * l, p = { tipo: 'giocatore', x, z }; t.libera(p, RAGGIO_GIOCATORE); if (Math.hypot(p.x - x, p.z - z) > 0) continue; provati++;
    const a = caso() * Math.PI * 2, dx = Math.sin(a), dz = Math.cos(a), io = nuovoMoto(x, z, a, mappa), v = { dx, dz, salta: false, moltiplicatore: 1, guarda: null }; let peggio = 0;
    // tre secondi come nella partita: ogni decimo lo schermo dice dov'è, e il server gli va incontro con il poco credito che ha (mosse.ts) oppure lo corregge
    let credito = 0.6; for (let i = 0; i < 60; i++) {
      t.muovi(p, dx * CORSA * 0.05, dz * CORSA * 0.05, RAGGIO_GIOCATORE); for (let k = 0; k < 3; k++) passoMoto(io, v, mappa); credito = Math.min(0.6, credito + 0.025); if (i % 2) continue;
      const qx = io.x - p.x, qz = io.z - p.z, d = Math.hypot(qx, qz), c = Math.min(d, credito); peggio = Math.max(peggio, d); if (c > 0.01) { credito -= c; t.muovi(p, (qx / d) * c, (qz / d) * c, RAGGIO_GIOCATORE); }
    }
    if (peggio > 1.2) lontani.push(`${x.toFixed(1)},${z.toFixed(1)} verso ${a.toFixed(2)}: ${peggio.toFixed(1)} m`);
  }
  /* restano i tronchi presi proprio in mezzo: lì si passa a destra o a sinistra per un millimetro. Prima della funzione unica erano 79 */ expect(lontani.length, lontani.join('; ')).toBeLessThanOrEqual(6);
}, 60000);

it('chi spinge contro una parete non corre sul posto', () => {
  const m = { id: 'prova', lato: 400, altezza: (_x: number, z: number) => Math.max(0, z - 3) * 3, ostacoli: [], sicure: [], png: [], branchi: [], pietre: [], nascita: { x: 0, z: 0, dir: 0 } } as unknown as Parameters<typeof nuovoMoto>[3], s = nuovoMoto(0, 0, 0, m), v = { dx: 0, dz: 1, salta: false, moltiplicatore: 1, guarda: null };
  for (let i = 0; i < 20; i++) passoMoto(s, v, m); expect(s.fatta).toBeCloseTo(CORSA, 1); for (let i = 0; i < 120; i++) passoMoto(s, v, m); expect(s.fatta).toBeLessThan(0.05);
});
