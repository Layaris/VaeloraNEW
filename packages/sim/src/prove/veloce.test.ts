// Le scorciatoie che fanno reggere la folla non devono cambiare niente: qui ognuna si confronta con il conto fatto per esteso.
import { expect, it } from 'vitest';
import { caricaMappa } from '@vaelora/mappe';
import type { Evento, FormaPericolo, RigaFoto } from '@vaelora/protocol';
import { creaCaso } from '@vaelora/shared';
import { creaTerreno, lungo2, PENDENZA_MASSIMA, toccaForma } from '../combattimento/geometria.ts';
import { creaCodificatore, creaDecodificatore } from '../codifica/index.ts';
import { conPezzi, spezza } from '../codifica/righe.ts';
import { creaGriglia } from '../griglia.ts';
import type { Entita } from '../nucleo.ts';
import { creaFolla } from './folla.ts';

it('cercare chi tocca una forma con le celle strette dà gli stessi, nello stesso ordine, di quando si guardano tutti', () => {
  const g = creaGriglia(), c = creaCaso(11), tutti = Array.from({ length: 400 }, (_, i) => ({ id: i * 3 + 1, x: 30 + c.tra(-20, 20), z: -110 + c.tra(-20, 20), raggio: c.scegli([0.45, 0.6, 1.5, 3]), morto: false }) as Entita); for (const e of tutti) g.metti(e);
  const chi = tutti[0]!, vale = (_: Entita, e: Entita) => e.id % 7 !== 0; let presi = 0;
  for (let k = 0; k < 1500; k++) {
    const e = c.scegli(tutti); if (k % 3 === 0) { e.x += c.tra(-6, 6); e.z += c.tra(-6, 6); g.rifai(e); } if (k % 50 === 0) e.morto = !e.morto;
    const r = c.scegli([1.5, 3, 6, 13, 18]), x = 30 + c.tra(-22, 22), z = -110 + c.tra(-22, 22), dir = c.tra(-Math.PI, Math.PI);
    const forma = c.scegli<FormaPericolo | undefined>([undefined, { tipo: 'cerchio', raggio: r * 0.8 }, { tipo: 'anello', raggio: r, interno: r / 2 }, { tipo: 'cono', raggio: r, angolo: c.tra(0.3, 4) }, { tipo: 'linea', lunghezza: r, larghezza: 2 }]);
    const lento = tutti.filter((b) => !b.morto && Math.sqrt((b.x - x) ** 2 + (b.z - z) ** 2) <= r + b.raggio && (!forma || toccaForma(forma, x, z, dir, b)) && vale(chi, b)).map((b) => b.id).sort((a, b) => a - b);
    const veloce = g.toccati(x, z, r, chi, vale, forma, dir).map((b) => b.id); expect(veloce).toEqual(lento); presi += veloce.length;
  }
  expect(presi).toBeGreaterThan(5000);
});

it('dove il terreno è segnato come dolce la salita non è mai troppo ripida, in nessuna direzione', () => {
  const mappa = caricaMappa('valle_lumeria'), t = creaTerreno(mappa), c = creaCaso(3), l = mappa.lato / 2 - 2; let dolci = 0;
  for (let i = 0; i < 40_000; i++) {
    const x = c.tra(-l, l), z = c.tra(-l, l); if (!t.dolce(x, z)) continue; dolci++;
    const a = c.tra(0, Math.PI * 2), salita = (mappa.altezza(x + Math.sin(a) * 0.5, z + Math.cos(a) * 0.5) - mappa.altezza(x, z)) / 0.5; if (salita > PENDENZA_MASSIMA) expect.fail(`ripido in ${x}, ${z}`);
  }
  expect(dolci).toBeGreaterThan(12_000); // con la valle da 1.024 metri metà sono montagne
}, 30_000);

it('la lunghezza veloce è quella di Math.hypot, cifra per cifra', () => {
  const c = creaCaso(9); for (let i = 0; i < 200_000; i++) { const g = 10 ** c.tra(-6, 4), x = c.tra(-g, g), z = c.tra(-g, g) * (i % 3 ? 1 : 1e-3); if (lungo2(x, z) !== Math.hypot(x, z)) expect.fail(`${x}, ${z}`); }
  for (const [x, z] of [[0, 0], [NaN, 0], [0, NaN], [Infinity, 1], [-3, 4]] as const) expect(lungo2(x, z)).toBe(Math.hypot(x, z));
});

it('la scheda di chi appare scritta a pezzi ha gli stessi byte di quella scritta intera, anche con nomi difficili', () => {
  const scheda = { id: 7, tipo: 'giocatore', modello: 'x', nome: 'O","x":1,"vitaMax":2 è\\', livello: 3, x: 1.25, z: -0, dir: 1e-7, vita: 12.345, vitaMax: 99, regno: 'solenne' } as const;
  const uno = { t: 'appare', e: scheda } as Evento, due = { t: 'appare', e: { ...scheda, x: -31.07, vita: 0 } } as Evento, pezzi = spezza(uno); expect(pezzi).not.toBeNull();
  for (const ev of [uno, due]) expect(creaCodificatore()([conPezzi({ ...ev }, pezzi)])).toEqual(creaCodificatore()([ev]));
});

it('le fotografie già scritte dalla vista dicono le stesse cose di quelle scritte riga per riga, anche per chi appare a metà di un colpo', () => {
  // La copia di un evento perde i byte già pronti: chi la codifica fa tutto il conto da capo. Se una scorciatoia sbagliasse, i due che leggono vedrebbero mondi diversi.
  const f = creaFolla({ quanti: 330, scena: 'mischia' }), provati = f.finti.filter((_, i) => i % 30 === 0).map((x) => {
    const vero = x.codifica, lento = creaCodificatore(), a = creaDecodificatore(), b = creaDecodificatore(), p = { id: x.id, veloci: new Map<number, RigaFoto>(), lente: new Map<number, RigaFoto>(), righe: 0 };
    x.codifica = (eventi) => {
      const byte = vero(eventi); for (const [l, dove] of [[a(byte), p.veloci], [b(lento(structuredClone(eventi))), p.lente]] as const) for (const e of l) {
        if (e.t === 'appare') dove.set(e.e.id, { id: e.e.id, x: e.e.x, z: e.e.z, dir: 0, azione: 'fermo', vita: 0 }); else if (e.t === 'sparisce') dove.delete(e.id); else if (e.t === 'foto') for (const r of e.righe) { dove.set(r.id, r); if (dove === p.veloci) p.righe++; }
      }
      return byte;
    }; return p;
  });
  for (let k = 0; k < 40; k++) { f.giro(); for (const p of provati) expect([...p.veloci]).toEqual([...p.lente]); }
  expect(provati.reduce((n, p) => n + p.righe, 0)).toBeGreaterThan(5000);
}, 60_000);

it('giocatori, mostri, Pietre, persone e bottino hanno gli stessi campi nello stesso ordine, anche dopo aver tolto quelli facoltativi', () => {
  const f = creaFolla({ quanti: 3, scena: 'caccia' }), e = f.finti[0]!.e; e.sella = 1; f.giro(); f.sim.comando(e.id, { t: 'gesto', id: 'siedi' }); f.giro(); f.m.s.oggetti.lascia(e.x, e.z, [{ aurei: 5 }], [e.id]);
  const forme = new Set([...f.m.entita.values()].map((x) => Reflect.ownKeys(x).map(String).join())), tipi = new Set([...f.m.entita.values()].map((x) => x.tipo));
  expect(forme.size).toBe(1); expect(tipi.size).toBeGreaterThanOrEqual(4);
});

it('una copia cambiata di un evento già mandato ad altri si scrive da capo: chi ha bloccato il padrone non riceve il cartello vero', () => {
  const nome = (ev: Evento) => { const [e] = creaDecodificatore()(creaCodificatore()([ev])); return e?.t === 'appare' ? e.e.nome : e?.t === 'colpo' ? e.danno : null; };
  const base = { t: 'appare', e: { id: 9, tipo: 'png', modello: 'bancarella_1', nome: 'Parole vere', livello: 0, x: 1, z: 2, dir: 0, vita: 1, vitaMax: 1 } } as Extract<Evento, { t: 'appare' }>, ev = conPezzi({ ...base }, spezza(base));
  const prima = { ...ev, e: { ...ev.e, nome: 'Bancarella' } } as Evento; expect(nome(ev)).toBe('Parole vere'); const dopo = { ...ev, e: { ...ev.e, nome: 'Bancarella' } } as Evento;
  expect([nome(prima), nome(dopo), nome(ev)]).toEqual(['Bancarella', 'Bancarella', 'Parole vere']);
  const colpo = { t: 'colpo', da: 1, a: 2, danno: 5, critico: false, tipo: 'normale', vita: 10 } as Evento; expect(nome(colpo)).toBe(5); expect(nome({ ...colpo, danno: 7 } as Evento)).toBe(7);
});
