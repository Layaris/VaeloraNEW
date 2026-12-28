// LA SALA DI UNA COMPAGNIA (docs/12.4): un salone e le stanze attorno, ognuna si apre quando è costruita. Provvisoria, a blocchi: l'arte definitiva è della parte A e può tenere queste misure. Funzioni pure, le stesse per chi disegna e per chi muove.
import type { MappaSim, Ostacolo } from '@vaelora/protocol';

export const MAPPA_SALA = 'sala_compagnia';
/** le stanze: rettangoli [x0, x1, z0, z1], altezza del soffitto; porta: a che z si apre nel muro del salone. Si entra da sud (z alta) e si guarda verso il trono, a nord */
export const STANZE_SALA = [
  { id: 'salone', x0: -10, x1: 10, z0: -14, z1: 14, alto: 7.5 },
  { id: 'magazzino', x0: -24, x1: -12, z0: 0, z1: 11, alto: 5, porta: 5.5 }, { id: 'trofei', x0: -24, x1: -12, z0: -13, z1: -2, alto: 5, porta: -7.5 },
  { id: 'addestramento', x0: 12, x1: 28, z0: -5, z1: 11, alto: 6, porta: 3 }, { id: 'forgia', x0: 12, x1: 24, z0: -18, z1: -8, alto: 5, porta: -11 },
] as const;
/** larghezza di una porta e spessore dei muri, metri */ export const PORTA_SALA = 3, MURO_SALA = 2;
/** i manichini per provare i colpi */ export const MANICHINI = [{ x: 24, z: -1.5 }, { x: 24, z: 3 }, { x: 24, z: 7.5 }] as const;
/** colonne del salone: raggio 0,55 */ export const COLONNE_SALA = [-6.5, 6.5].flatMap((x) => [-8, -1, 6].map((z) => ({ x, z })));
/** chi lavora in una stanza: arriva quando la stanza c'è */ export const GENTE_SALA = [{ stanza: 'magazzino', id: 'custode', x: -20.6, z: 5.5, dir: Math.PI / 2 }, { stanza: 'forgia', id: 'fabbro', x: 20.4, z: -13, dir: -Math.PI / 2 }] as const;
/** il tavolo lungo del salone, il pannello dei trofei, le casse, l'incudine: [x, z, metà x, metà z] */
export const ARREDI_SALA = { tavolo: [0, -2, 1.3, 5], trono: [0, -12.6, 1.2, 0.8], braciere_a: [-3.6, -12.4, 0.5, 0.5], braciere_b: [3.6, -12.4, 0.5, 0.5], lanterna_a: [-4.5, 13, 0.4, 0.4], lanterna_b: [4.5, 13, 0.4, 0.4], botti_a: [-8.9, 12.6, 0.9, 0.9], botti_b: [8.9, 12.6, 0.9, 0.9] } as const, ARREDI_STANZE = { magazzino: [[-22.8, 2.6, 0.9, 1.9], [-22.8, 8.6, 0.9, 1.7], [-13.2, 9.8, 0.9, 0.9], [-13.2, 1, 0.9, 0.7]], trofei: [[-23.4, -7.5, 0.5, 4]], forgia: [[22.9, -13, 1, 2.6], [19.5, -13, 0.35, 0.5], [13.2, -16.9, 0.9, 0.8]], addestramento: [[26.9, 3, 0.7, 5], [20, -4.4, 3.8, 0.5]] } as const;
/** la porta verso la valle: chi le sta vicino esce */ export const USCITA_SALA = { x: 0, z: 13 } as const;

const rett = (x0: number, x1: number, z0: number, z1: number): Ostacolo => ({ f: 'rett', x: (x0 + x1) / 2, z: (z0 + z1) / 2, mx: (x1 - x0) / 2, mz: (z1 - z0) / 2, giro: 0 }), arredo = ([x, z, mx, mz]: readonly [number, number, number, number]): Ostacolo => ({ f: 'rett', x, z, mx, mz, giro: 0 });
/** quello che ferma: muri, colonne, arredi. Una stanza che non c'è ancora ha la porta murata */
export function ostacoliSala(stanze: readonly string[]): Ostacolo[] {
  const o: Ostacolo[] = [], S = MURO_SALA, m = PORTA_SALA / 2, [salone, ...altre] = STANZE_SALA; o.push(rett(salone.x0 - S, salone.x1 + S, salone.z0 - S, salone.z0), rett(salone.x0 - S, salone.x1 + S, salone.z1, salone.z1 + S));
  for (const lato of [-1, 1]) { let z = salone.z0; const muro = (a: number, b: number) => { if (b > a) o.push(lato < 0 ? rett(salone.x0 - S, salone.x0, a, b) : rett(salone.x1, salone.x1 + S, a, b)); }; for (const p of altre.filter((q) => Math.sign(q.x0) === lato && stanze.includes(q.id)).sort((a, b) => a.porta - b.porta)) { muro(z, p.porta - m); z = p.porta + m; } muro(z, salone.z1); }
  for (const q of altre) {
    if (!stanze.includes(q.id)) continue; const est = q.x0 > 0; o.push(rett(q.x0 - (est ? 0 : S), q.x1 + (est ? S : 0), q.z0 - S, q.z0), rett(q.x0 - (est ? 0 : S), q.x1 + (est ? S : 0), q.z1, q.z1 + S), est ? rett(q.x1, q.x1 + S, q.z0, q.z1) : rett(q.x0 - S, q.x0, q.z0, q.z1));
    if (q.z0 < salone.z0) o.push(est ? rett(q.x0 - S, q.x0, q.z0, salone.z0) : rett(q.x1, q.x1 + S, q.z0, salone.z0)); for (const a of ARREDI_STANZE[q.id]) o.push(arredo(a));
  }
  for (const c of COLONNE_SALA) o.push({ f: 'cerchio', x: c.x, z: c.z, r: 0.55 }); o.push(...Object.values(ARREDI_SALA).map(arredo)); return o;
}
/** dappertutto ci si riposa in pace, tranne dove ci si allena: da un posto sicuro non si colpisce nemmeno un manichino */
const SICURE = [{ x: 0, z: -7, raggio: 12.2 }, { x: 0, z: 7, raggio: 12.2 }, { x: -18, z: 5.5, raggio: 8.2 }, { x: -18, z: -7.5, raggio: 8.2 }, { x: 18, z: -13, raggio: 7.8 }];
export const mappaSala = (stanze: readonly string[] = ['salone']): MappaSim => ({ id: MAPPA_SALA, lato: 96, altezza: () => 0, ostacoli: ostacoliSala(stanze), sicure: SICURE.map((s) => ({ ...s })), png: [], branchi: [], pietre: [], nascita: { x: 0, z: 8.5, dir: Math.PI }, zone: [], luoghi: [] });
