// "Portami lì" arriva davvero: dal Capitano a ogni caccia dei primi dieci livelli e ritorno, con le collisioni vere dell'eroe.
import { expect, test } from 'vitest';
import { caricaMappa } from '@vaelora/mappe';
import { apparizioniDi, DATI } from '@vaelora/shared';
import { creaPercorsi } from '@vaelora/sim/src/mondo/percorso.ts';
import type { AzioneGioco } from '../contratti.ts';
import { nuovoMoto, passoMoto } from '../gioco/movimento.ts';
import { creaStrada } from './strada.ts';

const mappa = caricaMappa('valle_lumeria'), DT = 1 / 30;
/** come main.ts: la meta è un punto solo, ci si va dritti e a un metro si spegne */
function cammina(da: { x: number; z: number }, a: { x: number; z: number }, max = 120) {
  const moto = nuovoMoto(da.x, da.z, 0, mappa), voglia = { dx: 0, dz: 0, salta: false, moltiplicatore: 1, guarda: null }; let meta: { x: number; z: number } | null = null, svolte = 0;
  const strada = creaStrada((q: AzioneGioco) => { if (q.a === 'vai') { meta = { x: q.x, z: q.z }; svolte++; } }, () => mappa); strada.ogni(DT, moto); strada.va(a.x, a.z);
  for (let t = 0; t < max; t += DT) {
    strada.ogni(DT, moto); if (!strada.attiva) return { arriva: Math.hypot(a.x - moto.x, a.z - moto.z), t, svolte };
    const m = meta as { x: number; z: number } | null, d = m ? Math.hypot(m.x - moto.x, m.z - moto.z) : 0; if (d < 1) meta = null; voglia.dx = m && d >= 1 ? (m.x - moto.x) / d : 0; voglia.dz = m && d >= 1 ? (m.z - moto.z) / d : 0; for (let k = 0; k < 2; k++) passoMoto(moto, voglia, mappa);
  }
  return { arriva: Math.hypot(a.x - moto.x, a.z - moto.z), t: max, svolte };
}
const capitano = mappa.png.find((q) => q.id === 'capitano')!, qui = { x: capitano.x + Math.sin(capitano.dir) * 1.6, z: capitano.z + Math.cos(capitano.dir) * 1.6 };
const branco = (mostro: string) => [...mappa.branchi, ...apparizioniDi(mappa)].filter((b) => b.mostro === mostro).sort((p, q) => Math.hypot(p.x - qui.x, p.z - qui.z) - Math.hypot(q.x - qui.x, q.z - qui.z))[0];

test('dalla prima alla decima caccia: si parte dal Capitano, si arriva dal branco e si torna', () => {
  const fermi: string[] = []; for (const id of new Set(DATI.cacce.cacce.filter((c) => c.livello <= 10).flatMap((c) => c.bersagli.map((b) => b.mostro)))) { const b = branco(id); if (!b) { fermi.push(id + ': nessun branco'); continue; } const va = cammina(qui, b), torna = cammina(b, qui); if (va.arriva > 4) fermi.push(`${id}, andata: mancano ${va.arriva.toFixed(0)} m`); if (torna.arriva > 4) fermi.push(`${id}, ritorno: mancano ${torna.arriva.toFixed(0)} m`); }
  expect(fermi).toEqual([]);
}, 60000);
test('si arriva davanti a ogni persona del Borgo, da dove si nasce', () => {
  expect(mappa.png.filter((p) => Math.hypot(p.x, p.z) < 60).map((p) => [p.id, cammina(mappa.nascita, p)] as const).filter(([, v]) => v.arriva > 4.2).map(([id]) => id)).toEqual([]);
}, 30000);
test('anche da un angolo stretto si trova l\'uscita: dalla fucina del Fabbro al Mercante e al Capitano', () => {
  const fermi: string[] = []; for (const [x, z] of [[-13, -1.4], [-13.6, -1.5], [-12, -1.6], [-12.5, 1]] as const) for (const id of ['mercante_generale', 'capitano', 'fabbro']) { const p = mappa.png.find((q) => q.id === id)!, v = cammina({ x, z }, p); if (v.arriva > 4.2) fermi.push(`da (${x}, ${z}) a ${id}: mancano ${v.arriva.toFixed(0)} m`); }
  expect(fermi).toEqual([]);
}, 30000);
test('chi prende i comandi interrompe la strada; un viaggio la cancella', () => {
  const detti: AzioneGioco[] = [], s = creaStrada((a) => detti.push(a), () => mappa); s.ogni(0.1, { x: 15, z: -66 }); s.va(qui.x, qui.z); expect(s.attiva).toBe(true); expect(detti.length).toBe(1); s.ferma(); expect(s.attiva).toBe(false); expect(detti.at(-1)).toEqual({ a: 'vai', x: 15, z: -66 }); s.ferma(); expect(detti.length).toBe(2);
  s.va(qui.x, qui.z); s.ogni(0.1, { x: 200, z: 200 }); expect(s.attiva).toBe(false);
});
test('dal Borgo si arriva da ogni mostro della Valle, anche in cima alle alture con un solo sentiero', () => {
  // Varro (storia 2_3), gli esploratori dei Predoni e tutta la Gola delle Braci: la ricerca si perdeva a metà e lasciava l'eroe contro una scarpata
  const fermi: string[] = []; for (const id of ['varro', 'predone_esploratore', 'predone_fuochista', 'iena_cinerea', 'bruto_cremisi']) { const b = branco(id)!, v = cammina(qui, b, 400); if (v.arriva > 4) fermi.push(`${id}: mancano ${v.arriva.toFixed(0)} m`); }
  expect(fermi).toEqual([]);
}, 60000);
test('una strada lunga si cerca un po\' per fotogramma: il gioco non si ferma ad aspettarla', () => {
  const P = creaPercorsi(mappa), v = P.viaggio(qui, { x: 404, z: -74 }); let pezzi = 0, r = null; while (!r && ++pezzi < 9999) { let n = 0; r = v.avanza(() => ++n > 8); } // otto blocchi di 64 celle alla volta
  expect(r!.completa).toBe(true); expect(pezzi).toBeGreaterThan(5); expect(r!.punti).toEqual(P.viaggio(qui, { x: 404, z: -74 }).avanza()!.punti);
}, 30000);
test('mentre si sta fermi le strade lunghe si guardano prima: poi si parte senza pensarci', () => {
  let guardate = 0; const contata = { ...mappa, altezza: (x: number, z: number) => { guardate++; return mappa.altezza(x, z); } }; const parti = (s: ReturnType<typeof creaStrada>, detti: AzioneGioco[]) => { s.ogni(DT, qui); guardate = 0; detti.length = 0; s.va(404, -74); for (let i = 0; i < 5000 && !detti.length; i++) s.ogni(DT, qui); expect(detti.length).toBe(1); s.lascia(); return guardate; };
  const a: AzioneGioco[] = [], b: AzioneGioco[] = [], fredda = creaStrada((q) => a.push(q), () => contata), calda = creaStrada((q) => b.push(q), () => contata), prima = parti(fredda, a); let ferme = 0; for (let i = 0, n = 0; i < 60000 && ferme < 1500; i++) { n = guardate; calda.ogni(DT, qui); ferme = i > 300 && guardate === n ? ferme + 1 : 0; } expect(b.length).toBe(0);
  expect(parti(calda, b)).toBeLessThan(prima / 2);
}, 120000);

test('chi cammina e chiede una meta lontana si ferma ad aspettare: non va avanti verso quella di prima', () => {
  const detti: AzioneGioco[] = [], s = creaStrada((q) => detti.push(q), () => ({ ...mappa })); s.ogni(DT, qui); s.va(qui.x + 6, qui.z); const passo = { x: qui.x + 0.1, z: qui.z }; s.ogni(DT, passo); detti.length = 0;
  s.va(404, -74); expect(detti[0]).toEqual({ a: 'vai', ...passo }); expect(s.attiva).toBe(true); for (let i = 0; i < 5000 && detti.length < 2; i++) s.ogni(DT, passo); expect(detti.length).toBe(2);
}, 60000);

test('le due ricerche usano gli stessi fogli senza confondersi: alternate danno le stesse strade di una ricerca nuova', () => {
  const m = mappa, usati = creaPercorsi(m), c = m.png.find((q) => q.id === 'capitano')!, da = { x: c.x + Math.sin(c.dir) * 1.6, z: c.z + Math.cos(c.dir) * 1.6 }, opz = { raggio: 0.55, pendii: true, nodi: 6000 }, mete = [...m.branchi].sort((p, q) => Math.hypot(p.x - da.x, p.z - da.z) - Math.hypot(q.x - da.x, q.z - da.z)).slice(0, 6);
  for (let g = 0; g < 4; g++) for (const b of mete) { usati.viaggio(da, b, { raggio: 0.55 }).avanza(); expect(usati.percorso(da, b, opz)).toEqual(creaPercorsi(m).percorso(da, b, opz)); }
}, 60000);
test('mentre si combatte non si guardano le strade a vuoto: ogni fotogramma serve alla lotta', () => {
  let guardate = 0; const contata = { ...mappa, altezza: (x: number, z: number) => { guardate++; return mappa.altezza(x, z); } }, s = creaStrada(() => {}, () => contata), qui = { x: 15, z: -66 };
  for (let i = 0; i < 900; i++) s.ogni(1 / 60, qui, true); expect(guardate).toBe(0);
  for (let i = 0; i < 400; i++) s.ogni(1 / 60, qui); expect(guardate).toBeGreaterThan(0);   // finita la lotta, dopo un po' di calma si riprende
});
