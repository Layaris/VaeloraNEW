// Dove sta ogni cosa della Valle di Lumeria. Una sola lista: il client la disegna, la simulazione ne ricava gli ostacoli.
import type { Ostacolo } from '@vaelora/protocol';
import { lungo } from './rumore.ts';

export interface Posa { m: string; x: number; z: number; /** gradi attorno all'asse verticale, 0 = fronte verso +Z */ giro: number; s?: number; /** gruppo di disegno */ g: string; y?: number }

/** Mezze misure degli ingombri [x, z] in metri, oppure raggio. */
const INGOMBRI: Record<string, [number, number] | number> = {
  casa_alta: [5.8, 5.1], padiglione: [5.2, 4.2], casa_bassa: [4.5, 3.3], tettoia: [1.3, 0.9], stendardo: 0.42, lanterna: 0.62, bancarella: [2.45, 1.75], tavolo: [0.95, 0.5], casse: 0.85, giare: 0.65, botti: 0.7, sacchi: 0.55, pozzo: 1.0, carretto: [1.2, 0.75],
  staccionata: [1.05, 0.14], paletto: 0.18, muretto: [2.02, 0.32], cavalletto: [0.6, 0.35], roccia_a: 1.05, roccia_b: 1.05, roccia_c: 1.05,
  rovina_colonna: 0.6, rovina_moncone: 0.6, rovina_blocchi: 1.0, segnavia: 0.2, rastrelliera: [1.05, 0.4], catasta: [1.0, 0.5], ceppo: 0.42, cesti: 0.6, mola: 0.5, tronco_caduto: [2.4, 0.7], tana: [6.2, 3.4], albero_secco: 0.5,
  manichino: 0.32, solco: 0, torre: [1.7, 1.7], tenda: [1.9, 2.4], tenda_giu: [2, 2.4], colonna_alta: 0.72, colonna_bassa: 0.72, colonna_giu: [2.9, 0.5], cedro_nero: 2.7, monolite: [0.85, 0.5], monolite_b: [0.85, 0.5], lastra: [1.3, 0.7], guglia_nera: 1.9, falo: 0, cova: 0.5, insegna: 0.3, sacco: 0.55, porta_cripta: [3.4, 1.4],
};

const P = (g: string, m: string, x: number, z: number, giro = 0, s = 1, y = 0): Posa => ({ g, m, x, z, giro, s, y });
/** Fila di staccionate da un punto a un altro. */
const fila = (g: string, x0: number, z0: number, x1: number, z1: number): Posa[] => { const l = lungo(x1 - x0, z1 - z0), n = Math.round(l / 2), a = Math.atan2(-(z1 - z0), x1 - x0) * 180 / Math.PI; return Array.from({ length: n }, (_, i) => P(g, 'staccionata', x0 + (x1 - x0) * (i + 0.5) / n, z0 + (z1 - z0) * (i + 0.5) / n, a)); };

export const FORGIA = { x: -11.7, z: -0.72, giro: 22, s: 0.76 };
export const PORTALE = { x: 5.4, z: -23.5, giro: -3 };
export const ALBERO_GIGANTE = { x: -11.4, z: -24.5, giro: 0 };

/** Il ruscello taglia la valle da ovest a est, tra il Borgo e i campi di caccia. */
export const RUSCELLO = { da: -88, a: 92 };
export const centroRuscello = (x: number) => -72 + 6 * Math.sin(x * 0.05 + 1) + 3 * Math.sin(x * 0.021);
export const PONTE = { x: -3.6, z: -67.8, giro: 15 };
export const ROVINA = { x: -25, z: -90, giro: 70 };
/** Tane dei lupi: sperone di roccia sul bordo della radura, bocca verso il centro. Tutto il resto della scena si misura da qui. */
export const TANE = [{ x: 71.5, z: -145.5, giro: -37, s: 1.12 }, { x: -81, z: -156.5, giro: 34, s: 1.22 }];
/** Oggetti della scena, nel sistema della tana (x a destra guardando la bocca, z in avanti). */
const SCENA_TANA: [string, number, number, number, number][] = [['ossa', -1.2, 5.6, 20, 1.15], ['ossa', 3.4, 7.6, 200, 0.8], ['tronco_caduto', -8.6, 7.4, 62, 1.15], ['albero_secco', 8.4, 3.6, 30, 1.25], ['albero_secco', -10.6, -1.6, 200, 0.95], ['albero_secco', 2.6, -9.6, 120, 0.8]];
const MASSI_TANA: ['roccia_a' | 'roccia_b' | 'roccia_c', number, number, number, number][] = [['roccia_b', -9.6, 1.0, 40, 1.9], ['roccia_c', -7.6, 3.0, 110, 1.15], ['roccia_a', 9.4, 0.4, 200, 1.7], ['roccia_c', 7.0, 5.6, 20, 0.95], ['roccia_a', 5.9, 7.4, 90, 0.42], ['roccia_a', -6.0, 5.0, 300, 0.5], ['roccia_b', 12.4, -3.0, 80, 2.3], ['roccia_a', -13.4, -4.4, 15, 2.1], ['roccia_c', -12.0, 5.6, 250, 0.7], ['roccia_a', 11.2, 6.6, 10, 0.6],
  // il dosso si rompe: spuntoni di roccia sulla cima e sui fianchi
  ['roccia_b', -3.4, -6.2, 70, 2.3], ['roccia_c', 2.8, -7.4, 150, 2.6], ['roccia_a', 6.4, -9.6, 20, 2.0], ['roccia_a', -7.6, -8.8, 260, 2.2], ['roccia_c', 0.2, -11.6, 330, 1.8], ['roccia_a', 5.0, -4.6, 110, 1.2], ['roccia_c', -5.6, -3.6, 200, 1.3], ['roccia_b', -1.2, -8.6, 40, 1.7], ['roccia_a', 1.4, -4.9, 250, 1.35], ['roccia_c', 8.8, -6.4, 310, 1.5], ['roccia_b', -9.8, -5.4, 120, 1.6]];
const attorno = (m: string, a: number, d: number, giro = 0, s = 1): Posa => P('rovina', m, ROVINA.x + Math.cos(a) * d, ROVINA.z + Math.sin(a) * d, giro, s);

export const POSE: Posa[] = [
  P('portale', 'portale', PORTALE.x, PORTALE.z, PORTALE.giro, 0.93),
  P('forgia', 'forgia', FORGIA.x, FORGIA.z, FORGIA.giro, FORGIA.s), P('forgia', 'tettoia', -8.9, -6.6, 14, 0.86), P('forgia', 'stendardo', -6.95, -2.7, 4), P('forgia', 'cavalletto', -7.6, -4.4, 60), P('forgia', 'paletto', -6.2, -1.9), P('forgia', 'casse', -9.6, -10.0, 30), P('forgia', 'botti', -11.6, -10.6, 0),
  P('casa', 'casa_alta', 17.7, -12.2, -100, 1.1), P('casa', 'stendardo', 10.0, -10.9, -6), P('casa', 'tavolo', 9.0, -3.2, 12), P('casa', 'casse', 10.3, -5.4, -20), P('casa', 'giare', 8.0, -9.4), P('casa', 'lanterna', 10.1, -21.7, 0, 0.7),
  P('banco', 'bancarella', 9.2, 3.3, -48), P('banco', 'paletto', 7.1, -0.5, 0, 1.25), P('banco', 'casse', 9.2, -1.0, 24), P('banco', 'botti', 13.4, 1.2),
  P('arredi', 'lanterna', -1.7, -19.6, 0, 0.95), P('arredi', 'lanterna', 15.2, -21.4, 0, 0.8), P('arredi', 'pozzo', -15.5, -15.2, 30), P('arredi', 'carretto', 13.6, -24.6, 160), P('arredi', 'stendardo', -1.9, -31, 0), P('arredi', 'stendardo', 13.4, -29, 0), P('forgia', 'giare', -8.9, -11.0),
  ...fila('arredi', -12.6, -11.6, -4.6, -13.6), ...fila('arredi', -5.6, -24.6, -1.6, -24.0), ...fila('arredi', 12.6, -23.6, 16.6, -24.2), ...fila('arredi', 0.6, -28, 0.2, -40), ...fila('arredi', 10.6, -28, 10.2, -38), P('arredi', 'sacchi', 14.6, -26.4),
  P('lontane', 'padiglione', -13.4, -47.5, 8), P('lontane', 'casa_bassa', -21.5, -33.5, 28), P('lontane', 'casa_bassa', -4.4, -52, -6), P('lontane', 'casa_bassa', 19.8, -34.5, -24), P('lontane', 'padiglione', 23, -51, -14), P('lontane', 'casa_bassa', -28, -44, 20),
  // dietro la bozza: la piazza continua alle spalle del giocatore
  P('sud', 'casa_bassa', -13.5, 17, 125), P('sud', 'padiglione', 1.5, 31, 180), P('sud', 'casa_bassa', 17.5, 17.5, -128), P('sud', 'casa_bassa', -22, 6.5, 84), P('sud', 'casa_bassa', 24.5, 1.5, -86), P('sud', 'lanterna', -6.4, 20), P('sud', 'lanterna', 8.4, 20), P('sud', 'stendardo', -9.6, 12.8, 150), P('sud', 'carretto', 10.4, 13.6, -130), P('sud', 'botti', -10.2, 19.6), P('sud', 'casse', 13.2, 20.4, 20), P('sud', 'sacchi', 12, 11.6),
  // la valle: ponte, segnavia, rovina antica, resti di un podere
  P('ponte', 'ponte', PONTE.x, PONTE.z, PONTE.giro, 1, 0.52), P('ponte', 'segnavia', 3.2, -56.5, -20), P('ponte', 'segnavia', -4.2, -98, 160),
  P('rovina', 'rovina_arco', ROVINA.x - 3.2, ROVINA.z - 1.2, ROVINA.giro), attorno('rovina_colonna', 0.5, 5.2), attorno('rovina_moncone', 1.45, 5.4, 30), attorno('rovina_colonna', 2.5, 5.6, 80, 0.86), attorno('rovina_moncone', -0.55, 5.2, 10), attorno('rovina_colonna', -1.5, 5.5, 200, 1.1), attorno('rovina_blocchi', 1.0, 3.6, 40), attorno('rovina_blocchi', -1.1, 7.6, 160, 0.9), attorno('rovina_blocchi', 2.9, 8.2, 250, 1.15),
  P('casa', 'rastrelliera', 8.6, -7.4, 16),
  // mestieri: carbone, legna, mola, secchi vicino alla forgia; ceste e giare vicino al banco
  P('forgia', 'cesti', -11.6, 3.7, -30), P('forgia', 'catasta', -7.9, -8.0, 14), P('forgia', 'ceppo', -6.6, -6.2, 40), P('forgia', 'mola', -5.75, -3.3, 60), P('forgia', 'secchi', -7.7, -3.5, 10),
  P('banco', 'cesti', 6.9, 0.4, 100, 0.95), P('banco', 'secchi', 11.6, -2.2, 0), P('casa', 'cesti', 9.9, -1.6, 200, 0.9), P('casa', 'botti', 11.8, -4.2, 60),
  // vita oltre il portale: siepi di oggetti davanti alle case e lungo la strada
  P('oltre', 'botti', -7.4, -39.8, 40), P('oltre', 'casse', -10.2, -41.2, 15), P('oltre', 'giare', -16.4, -41.6, 0), P('oltre', 'lanterna', -0.6, -44.5, 0, 0.85), P('oltre', 'lanterna', 11, -40.5, 0, 0.85), P('oltre', 'tavolo', -11.8, -40.6, 8), P('oltre', 'carretto', 13.6, -36.6, 120), P('oltre', 'stendardo', -6.6, -38.6, 6), P('oltre', 'stendardo', 15.6, -39.5, -10), P('oltre', 'sacchi', -8.9, -40.2), P('oltre', 'casse', 14.8, -31.6, -30), P('oltre', 'bancarella', -7.6, -33.4, 58, 0.9), P('oltre', 'giare', -5.6, -31.2, 40), ...fila('oltre', -17.4, -29.5, -10.2, -31), ...fila('oltre', 11, -42.5, 17.6, -45), ...fila('oltre', -1, -46, -1.6, -55),
  // recinto dello stalliere, fuori dal portale a sinistra della strada: aperto verso chi esce
  ...fila('oltre', -6.2, -24.8, -6.2, -28.8), ...fila('oltre', -6.2, -29.2, -2.2, -29.2), P('oltre', 'sacchi', -5.2, -28.2, 40, 0.9), P('oltre', 'secchi', -4.2, -28.3, 0),
  // un segno per ogni branco: radure in fiore, tana dei lupi, pozza dei cinghiali
  P('campi', 'tronco_caduto', 29, -90, 112, 1, -0.16), P('campi', 'tronco_caduto', -32, -118, 200, 0.9), ...TANE.flatMap((t) => { const c = Math.cos(t.giro * Math.PI / 180), n = Math.sin(t.giro * Math.PI / 180); return [P('campi', 'tana', t.x, t.z, t.giro, t.s), ...SCENA_TANA.map(([m, x, z, g, s]) => P('campi', m, t.x + c * x + n * z, t.z - n * x + c * z, t.giro + g, s))]; }), P('campi', 'tronco_caduto', -9, -177, 70, 1.25), P('campi', 'tronco_caduto', 8, -181, 150, 1.05),
  ...([[8, -79, 12], [10.4, -78.4, 16], [14, -77.6, 10], [18.4, -77.2, -6], [31, -76.5, -40], [33, -79.5, -62], [35.6, -86, -74], [36.6, -91, -80]] as const).map(([x, z, a]) => P('podere', 'staccionata_rotta', x, z, a)), P('podere', 'staccionata', 12.2, -78, 14), P('podere', 'staccionata', 34.3, -82.6, -66), P('podere', 'carretto', 30.6, -73.5, 35, 1, -0.12), P('podere', 'botti', 28.2, -74.8, 60), P('podere', 'casse', 32.4, -73.6, 10),

];

const PORTALE_PIEDI: [number, number, number][] = [[-3.35, 0, 0.85], [3.35, 0, 0.85], [-6.1, 0, 0.7], [6.1, 0, 0.7]];
/** Pezzi della forgia che fermano davvero: il pavimento si calpesta. [x, z, mezza x, mezza z] nel suo sistema */
const FORGIA_PEZZI: [number, number, number, number][] = [[0, -3.1, 4.6, 0.25], [-4.4, 0, 0.25, 3.1], [4.4, -1.55, 0.25, 1.6], [1.25, 1.2, 1.2, 1.25], [3.95, 3.62, 0.55, 0.36], [5, 2.1, 0.45, 0.8], [4.4, 3.1, 0.3, 0.3], [-0.9, 3.1, 0.3, 0.3], [-4.4, 3.1, 0.3, 0.3], [0.5, -2.1, 0.8, 0.4]];

const nel = (o: { x: number; z: number; giro: number }, x: number, z: number) => { const a = o.giro * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return { x: o.x + c * x + s * z, z: o.z - s * x + c * z }; };
/** Punto del mondo da un punto locale di un edificio. */
export const puntoDi = (o: { x: number; z: number; giro: number; s?: number }, x: number, z: number) => nel(o, x * (o.s ?? 1), z * (o.s ?? 1));

export interface Pianta { v: 0 | 1; x: number; z: number; giro: number; s: number }
export interface Masso { m: 'roccia_a' | 'roccia_b' | 'roccia_c'; x: number; z: number; giro: number; s: number; /** quota e altezza scelte a mano (i sassi dei salti): senza, il masso si posa da sé */ y?: number; sy?: number; px?: number; pz?: number }
/** Il varco: a nord il bordo della valle si apre e si vedono le guglie lontane. 1 in mezzo, 0 fuori. */
export const varco = (x: number, z: number) => { if (z > -120) return 0; const c = 4 + (z + 130) * 0.37, l = 12 + Math.max(0, -130 - z) * 0.17, d = Math.abs(x - c), k = Math.min(1, Math.max(0, (l * 2 - d) / l)); return k * k * (3 - 2 * k) * Math.min(1, (-120 - z) / 20); };
export interface Cespuglio { x: number; z: number; giro: number; s: number }

const caso = (seme: number) => { let s = seme; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };

/** Alberi ricollocati a mano a lavoro finito: [da x, da z, a x, a z, grandezza]. Si fa per ultimo, così il resto della valle non cambia di un filo d'erba. */
const RICOLLOCA: [number, number, number, number, number][] = [
  // oltre il portale: la strada si perde tra tre alberi, uno giovane davanti e due più indietro
  [30, -44, 9.4, -49.6, 0.62], [36, -60, 12.6, -55.2, 1.2], [-33, -34, 5.9, -60.0, 0.9],
  // il boschetto davanti al varco era un filare: due gruppi staccati, con alberi vecchi, medi e giovani
  [31.1, -131.4, 28.4, -132.4, 1.5], [35.1, -137.3, 32.2, -138.4, 0.6], [36.8, -141.9, 30.4, -144.2, 1.03], [26.5, -139.3, 26.5, -139.3, 0.62], [25.2, -135.7, 25.2, -135.7, 1.05], [29.3, -137.2, 28.8, -136.4, 1.35],
  [34.6, -132.5, 42.2, -129.8, 0.62], [38.4, -137.7, 40.0, -139.6, 1.5], [40.3, -142.3, 41.0, -142.9, 1.0], [38.8, -132.6, 39.6, -133.0, 1.1], [42.4, -136.5, 43.4, -137.0, 0.7],
];
/** Gli alberi spostati a mano; felci ed erba al piede (`piedi`) vengono con loro. */
function ricolloca(alberi: Pianta[], piedi: Cespuglio[][]) {
  for (const [x, z, a, b, s] of RICOLLOCA) {
    const t = alberi.find((q) => lungo(q.x - x, q.z - z) < 0.4); if (!t) throw new Error(`albero da ricollocare non trovato: ${x}, ${z}`); const dx = a - t.x, dz = b - t.z;
    if (lungo(dx, dz) > 0.3) for (const l of piedi) for (const o of l) if (lungo(o.x - t.x, o.z - t.z) < 2.2) { o.x += dx; o.z += dz; } // felci ed erba al piede vengono con lui
    t.x = a; t.z = b; t.s = s;
  }
}
/** Alberi, massi e cespugli della valle, sempre gli stessi. `libero` dice se lì si può piantare. Con `solo` si ferma dopo gli alberi e i massi che bloccano il passo (oltre 0,55): quelli che verrebbero dopo sono erba, felci e sassolini. */
export function natura(libero: (x: number, z: number, r: number) => boolean, asciutto: (x: number, z: number) => boolean, branchi: { x: number; z: number; raggio: number }[], fitto: (x: number, z: number) => number, lato: number, suoloBorgo: (x: number, z: number) => number, solo = false) {
  const r = caso(4177); const alberi: Pianta[] = [], massi: Masso[] = [], cespugli: Cespuglio[] = [];
  // messi a mano per la bozza
  for (const [x, z, s, v] of [[8.6, -58, 1.6, 1], [21.5, -41, 1.35, 1], [27, -30, 1.3, 0], [-1, -62, 1.45, 1], [13.5, -44, 1.25, 1], [-2.5, -39, 1.1, 0], [18, -62, 1.7, 1], [2.5, -78, 1.5, 0], [-9, -70, 1.6, 0], [26, -74, 1.6, 0], [-20, -58, 1.5, 1], [36, -60, 1.6, 1], [-30, -20, 1.4, 0], [-29, -8, 1.5, 1], [-20, -23, 1.2, 0], [-25, -14, 1.35, 1], [-24.5, -1, 1.3, 0], [29, -17, 1.4, 1], [-5.5, -45.5, 1.05, 0], [30, -44, 1.5, 0], [-33, -34, 1.5, 1], [26, 12, 1.3, 0], [-27, 14, 1.3, 1], [12, 30, 1.2, 0], [-12, 29, 1.35, 1]] as const) if (asciutto(x, z)) alberi.push({ x, z, s, v: v as 0 | 1, giro: r() * 360 });
  for (const [x, z, s] of [[-13.4, -12.8, 1.3], [-12.2, -12.6, 1.1], [-10.6, -13.1, 1.35], [-9.0, -13.4, 1.2], [-7.4, -13.8, 1.05], [-8.4, -19.4, 1.2], [-12.4, -19.2, 1.4], [-11.2, -22.6, 1.3], [-14.6, -21.4, 1.5], [-6.8, -23.8, 1.0], [15.2, -22.6, 1.2], [17.2, -23.2, 1.4], [-3.4, -25.2, .9], [13.6, -17.6, 1.0], [-16.6, 5.2, 1.3], [-10.8, -8.8, .9], [0.4, -30, 1.1], [0.0, -34, 1.35], [-0.6, -38.5, 1.1], [10.9, -31.5, 1.2], [10.6, -35.4, 1.4], [12.2, -39, 1.2], [-15.8, -30.6, 1.3], [-12.2, -31.8, 1.2], [-9.4, -30.4, 1], [-17.2, -36, 1.3], [16.4, -43.2, 1.3], [12.6, -46, 1.2], [-2.4, -48.5, 1.3], [-2.6, -53, 1.2], [18.4, -28.4, 1.3], [21, -29.6, 1.1]] as const) cespugli.push({ x, z, s, giro: r() * 360 });
  for (const [x, z, s] of [[-16.6, -17.8, .7], [-4.2, -26.6, .55], [16.4, -21.2, .5], [-19, 1, .6]] as const) massi.push({ m: 'roccia_b', x, z, s, giro: r() * 360 });
  // fuori campo alla destra della bozza: la sua chioma disegna macchie d'ombra sulla piazza
  alberi.push({ x: 14.2, z: 11.4, s: 1.15, v: 1, giro: 40 });
  // la scena delle tane: massi ai fianchi, due vecchi alberi, erba alta tutt'attorno alla radura
  for (const t of TANE) { for (const [m, x, z, g, s] of MASSI_TANA) massi.push({ m, ...nel(t, x, z), giro: t.giro + g, s }); for (const [x, z, s, v] of [[14.5, -8, 2.0, 1], [-15, -9, 2.15, 0], [3, -12, 1.7, 1], [-5, -13.5, 1.5, 0]] as const) alberi.push({ ...nel(t, x, z), s, v, giro: r() * 360 }); for (const [x, z, s] of [[-7.8, 1.2, 1.1], [7.6, 1.8, 0.9], [11.4, 2.6, 1.3], [-12.2, 1.4, 1.4], [-4.8, -7.6, 1.5], [5.6, -8.2, 1.6]] as const) cespugli.push({ ...nel(t, x, z), s, giro: r() * 360 }); }
  // massi e cespugli a gruppi attorno ai campi di caccia e lungo il ruscello
  const TIPI = ['roccia_a', 'roccia_b', 'roccia_c'] as const, tipo = () => TIPI[Math.floor(r() * 3)];
  /** Gruppo naturale: uno grande, due medi addossati, sassi piccoli sparsi ai piedi, un cespuglio. */
  const gruppo = (x: number, z: number, s: number) => {
    if (!libero(x, z, s)) return; const primo = tipo(); massi.push({ m: primo, x, z, giro: r() * 360, s }); let a = r() * 6.283;
    for (let j = 0; j < 2; j++) { a += 1.1 + r() * 1.6; const q = s * (0.42 + r() * 0.22), d = (s + q) * 0.88, u = x + Math.cos(a) * d, v = z + Math.sin(a) * d; if (libero(u, v, q)) massi.push({ m: TIPI[(TIPI.indexOf(primo) + 1 + j) % 3], x: u, z: v, giro: r() * 360, s: q }); }
    for (let j = 0; j < 4; j++) { const b = r() * 6.283, q = s * (0.12 + r() * 0.14), d = s * (1.25 + r() * 1.3), u = x + Math.cos(b) * d, v = z + Math.sin(b) * d; if (libero(u, v, 0.4)) massi.push({ m: tipo(), x: u, z: v, giro: r() * 360, s: q }); }
    a += 2; const u = x + Math.cos(a) * s * 1.35, v = z + Math.sin(a) * s * 1.35; if (libero(u, v, 0.8)) cespugli.push({ x: u, z: v, giro: r() * 360, s: 0.6 + r() * 0.5 });
  };
  for (const b of branchi) for (let k = 0; k < 5; k++) { const a = r() * 6.283, d = b.raggio + 1 + r() * 5, cx = b.x + Math.cos(a) * d, cz = b.z + Math.sin(a) * d; gruppo(cx, cz, 1.35 + r() * 1.05); for (let j = 0; j < 3; j++) { const x = cx + (r() - 0.5) * 22, z = cz + (r() - 0.5) * 22; if (libero(x, z, 0.8)) cespugli.push({ x, z, giro: r() * 360, s: 0.45 + r() * 0.9 }); } }
  for (let x = RUSCELLO.da; x <= RUSCELLO.a; x += 1.1) { const capo = x < RUSCELLO.da + 6 || x > RUSCELLO.a - 6, lato = r() > 0.5 ? 1 : -1, z = centroRuscello(x) + lato * (capo ? r() * 2.5 : 1.45 + r() * 0.85); if (lungo(x - PONTE.x, z - PONTE.z) < 4.5 || r() < 0.25) continue; if (r() < 0.8 || capo) massi.push({ m: (['roccia_a', 'roccia_b', 'roccia_c'] as const)[Math.floor(r() * 3)], x, z, giro: r() * 360, s: capo ? 1 + r() * 1.4 : 0.16 + r() ** 2 * 0.55 }); else cespugli.push({ x, z: z + lato * 1.4, giro: r() * 360, s: 0.6 + r() * 0.6 }); }
  // ghiaione e massi ai piedi dei pinnacoli vicini
  for (const [cx, cz, raggio] of PIEDI_VICINI) for (let k = 0, quanti = Math.round(raggio * 1.7); k < quanti; k++) {
    const a = r() * 6.283, d = raggio * (0.97 + r() * 0.07) + r() ** 2 * 3, s = 0.35 + r() ** 2 * 2.2, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, g = r() * 360, t = r(), v = tipo();
    if (PIEDI_VICINI.some(([ox, oz, or]) => lungo(ox - x, oz - z) < or * 0.95) || Math.max(Math.abs(x), Math.abs(z)) > 252 || lungo(x - ROVINA.x, z - ROVINA.z) < 9 || Math.abs(z - centroRuscello(x)) < 3 + s || TANE.some((q) => lungo(q.x - x, q.z - z) < 10)) continue;
    if (t < 0.55) massi.push({ m: v, x, z, giro: g, s }); else cespugli.push({ x, z, giro: g, s: 0.7 + s * 0.45 });
  }
  for (const [x, z, s] of [[-30.5, -86.5, 1.2], [-31, -93.5, 1.4], [-21, -95.5, 1], [-26.5, -83.8, 0.9], [28.6, -76.8, 1.1], [33.6, -75.4, 1.2]] as const) cespugli.push({ x, z, s, giro: r() * 360 });
  for (const [x, z, s, giro] of [[12.1, -16.9, 0.75, 40], [12.7, -18.0, 0.6, 200], [11.9, -15.6, 0.5, 310]] as const) cespugli.push({ x, z, s, giro }); // verde contro lo zoccolo della casa alta
  // boschetti veri: da 8 a 15 alberi con le chiome che si toccano, i giovani sul bordo. Tra un boschetto e l'altro resta radura
  const w = caso(6011); for (let i = 0, fatti = 0; i < 900 && fatti < 46; i++) {
    const cx = (w() - 0.5) * (lato - 50), cz = (w() - 0.5) * (lato - 50), quanti = 8 + Math.floor(w() * 8), seme = [w(), w()]; if (fitto(cx, cz) < 0.42 || varco(cx, cz) > 0.1 || lungo(cx, cz + 6) < 42) continue; let messi = 0;
    for (let k = 0; k < quanti * 5 && messi < quanti; k++) { const a = k * 2.4 + seme[0] * 6.283, d = 1.9 * Math.sqrt(k) * (0.85 + 0.3 * w()), x = cx + Math.cos(a) * d * (1.25 - 0.5 * seme[1]), z = cz + Math.sin(a) * d * (0.75 + 0.5 * seme[1]), orlo = k > quanti * 1.6 && w() < 0.55, s = orlo ? 0.38 + w() * 0.3 : 0.92 + w() * 0.62, v = w() > 0.5 ? 1 : 0, giro = w() * 360; if (!libero(x, z, 2.2) || alberi.some((q) => (q.x - x) ** 2 + (q.z - z) ** 2 < (orlo ? 5 : 11))) continue; alberi.push({ x, z, v, giro, s }); messi++; }
    if (messi > 5) fatti++;
  }
  for (let i = 0; i < 16000 && alberi.length < 760; i++) {
    const x = (r() - 0.5) * (lato - 12), z = (r() - 0.5) * (lato - 12), f = fitto(x, z), a = r(), b = r(); if (a > f) continue;
    const folto = f > 0.55; if (varco(x, z) > 0.25 || !libero(x, z, 2.2) || alberi.some((q) => (q.x - x) ** 2 + (q.z - z) ** 2 < (folto ? 15 : 62))) continue; alberi.push({ x, z, v: b > 0.5 ? 1 : 0, giro: r() * 360, s: 0.80 + r() * 0.85 });
    // alberi giovani attorno ai grandi, più fitti dove il bosco è fitto
    if (r() < (folto ? 0.42 : 0.12)) { const g = r() * 6.283, d = 2.2 + r() * 2.6, u = x + Math.cos(g) * d, w = z + Math.sin(g) * d; if (libero(u, w, 1.2)) alberi.push({ x: u, z: w, v: r() > 0.5 ? 1 : 0, giro: r() * 360, s: 0.26 + r() * 0.26 }); }
  }
  for (let i = 0; i < 4000 && massi.length < 720; i++) { const x = (r() - 0.5) * (lato - 10), z = (r() - 0.5) * (lato - 10); if (lungo(x, z + 20) < 48 || !libero(x, z, 1.6)) continue; if (r() < 0.55) gruppo(x, z, 0.5 + r() ** 2 * 1.9); else massi.push({ m: tipo(), x, z, giro: r() * 360, s: 0.2 + r() * 0.35 }); }
  if (solo) { ricolloca(alberi, []); return { alberi, massi, canne: [], cespugli: [], fondo: [], felci: [], ciuffi: [] }; }
  for (let i = 0; i < 9000 && cespugli.length < 860; i++) { const x = (r() - 0.5) * (lato - 10), z = (r() - 0.5) * (lato - 10); if (r() > 0.25 + fitto(x, z) || !libero(x, z, 1)) continue; cespugli.push({ x, z, giro: r() * 360, s: 0.4 + r() ** 1.5 * 1.3 }); }
  // erba alta a ciuffi: ai piedi di massi e tronchi, e a macchie sui pendii
  const felci: Cespuglio[] = []; for (const t of alberi) if (t.s > 0.7 && fitto(t.x, t.z) > 0.4 && lungo(t.x, t.z + 6) > 30) for (let k = 0; k < 4; k++) { const a = r() * 6.283, d = 0.8 + r() * 2.6, x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d; if (libero(x, z, 0.4)) felci.push({ x, z, giro: r() * 360, s: 0.6 + r() * 0.75 }); }
  const ciuffi: Cespuglio[] = [], ciuffo = (x: number, z: number) => { if (libero(x, z, 0.3)) ciuffi.push({ x, z, giro: r() * 360, s: 0.7 + r() * 0.8 }); };
  for (const m of massi) if (m.s > 0.4) for (let k = 0; k < 4; k++) { const a = r() * 6.283, d = m.s * (0.95 + r() * 0.5); ciuffo(m.x + Math.cos(a) * d, m.z + Math.sin(a) * d); }
  for (const t of alberi) for (let k = 0; k < 2; k++) { const a = r() * 6.283, d = 0.6 + r() * 1.2; ciuffo(t.x + Math.cos(a) * d, t.z + Math.sin(a) * d); }
  for (const b of branchi) for (let i = 0; i < 520; i++) { const a = r() * 6.283, d = b.raggio * (0.72 + 0.62 * Math.sqrt(r())); if (Math.sin(a * 3 + b.x) + Math.sin(a * 7 + b.z) * 0.6 < -0.5) continue; ciuffo(b.x + Math.cos(a) * d, b.z + Math.sin(a) * d); }
  // Borgo: ciuffi ai piedi di steccati, muri e lanterne, sassi al bordo del prato
  const SEMINA: Record<string, [number, number]> = { '10.1,-21.7': [9.1, -16.6], '15.2,-21.4': [13.6, -21.4] }, sparsi = POSE.map((p) => { const q = p.m === 'lanterna' ? SEMINA[`${p.x},${p.z}`] : undefined; return q ? { ...p, x: q[0], z: q[1] } : p; }); // due lanterne spostate dopo la semina: il caso le conta dov'erano, così il resto della valle non si rimescola
  const larghi = sparsi.map((p) => (/casa|padiglione/.test(p.m) ? 6.4 : /bancarella/.test(p.m) ? 2.6 : 0.5));
  const ingombro = (x: number, z: number) => { let m = lungo(FORGIA.x - x, FORGIA.z - z) - 5; for (let k = 0; k < sparsi.length; k++) m = Math.min(m, lungo(sparsi[k].x - x, sparsi[k].z - z) - larghi[k]); return m; };
  for (let i = 0; i < 1500; i++) { const x = -20 + r() * 40, z = -24 + r() * 42, d = ingombro(x, z), prato = suoloBorgo(x, z), q = r(), s = r(), g = r() * 360; if (d < 0.1) continue;
    if (prato > 0.62 && q < (d < 0.7 ? 0.9 : 0.12)) ciuffi.push({ x, z, giro: g, s: 0.30 + s * 0.42 }); else if (prato > 0.30 && prato <= 0.62 && q < 0.80) ciuffi.push({ x, z, giro: g, s: 0.26 + s * 0.34 }); else if (prato > 0.05 && prato < 0.75 && q > 0.40 && q < 0.72) massi.push({ m: tipo(), x, z, giro: g, s: 0.035 + s * s * 0.11 }); }
  for (let i = 0; i < 420; i++) { const x = (r() - 0.5) * (lato - 60), z = (r() - 0.5) * (lato - 60); if (lungo(x, z + 20) < 40) continue; for (let k = 0; k < 9; k++) ciuffo(x + (r() - 0.5) * 9, z + (r() - 0.5) * 9); }
  // isole nel prato aperto: un sasso basso, un cespuglio o due e una corona di erba alta. Rompono le distese lisce tra il ponte e il varco
  { const g = caso(9103); for (let i = 0, fatte = 0; i < 700 && fatte < 64; i++) { const cx = (g() - 0.5) * 150, cz = -78 - g() * 135, q = [g(), g(), g(), g()]; if (!libero(cx, cz, 2.5) || alberi.some((t) => lungo(t.x - cx, t.z - cz) < 5) || cespugli.some((o) => lungo(o.x - cx, o.z - cz) < 5) || suoloBorgo(cx, cz) < 0.6 || branchi.some((b) => lungo(b.x - cx, b.z - cz) < b.raggio)) continue; fatte++;
    if (q[0] < 0.7) massi.push({ m: (['roccia_a', 'roccia_b', 'roccia_c'] as const)[Math.floor(q[1] * 3)], x: cx, z: cz, giro: q[2] * 360, s: 0.3 + q[3] * 0.24 });
    for (let k = 0, n = 1 + Math.floor(g() * 2.4); k < n; k++) { const a = g() * 6.283, d = 0.7 + g() * 1.3; cespugli.push({ x: cx + Math.cos(a) * d, z: cz + Math.sin(a) * d, giro: g() * 360, s: 0.4 + g() * 0.55 }); }
    for (let k = 0, n = 7 + Math.floor(g() * 8); k < n; k++) { const a = g() * 6.283, d = 0.5 + g() * 2.6, x = cx + Math.cos(a) * d * 1.4, z = cz + Math.sin(a) * d; if (libero(x, z, 0.3)) ciuffi.push({ x, z, giro: g() * 360, s: 0.75 + g() * 0.7 }); } } }
  // sassi mezzi sommersi, a gruppetti: uno grande che rompe la corrente e due o tre piccoli accanto (tutti sotto 0,55: si guada senza sbattere)
  { const g = caso(8807); for (let x0 = RUSCELLO.da + 9; x0 < RUSCELLO.a - 8; x0 += 6 + g() * 7) { const lt = g() > 0.5 ? 1 : -1; for (let k = 0, n = 2 + Math.floor(g() * 3); k < n; k++) { const x = x0 + (k ? (g() - 0.5) * 2.6 : 0), z = centroRuscello(x) + lt * (0.7 + g() * 1.1); if (lungo(x - PONTE.x, z - PONTE.z) < 4.5) continue; g(); massi.push({ m: 'roccia_a', x, z, giro: g() * 360, s: k ? 0.22 + g() * 0.16 : 0.49 + g() * 0.055 }); } } }
  // riva del ruscello: canne e ciuffi a gruppi, dove l'acqua è lenta
  const canne: Cespuglio[] = [], c = caso(3301); for (let i = 0; i < 46; i++) { const x0 = RUSCELLO.da + 4 + c() * (RUSCELLO.a - RUSCELLO.da - 8), lt = c() > 0.5 ? 1 : -1, n = 4 + Math.floor(c() * 6), alte = c() < 0.6; for (let k = 0; k < n; k++) { const x = x0 + (c() - 0.5) * 3.2, z = centroRuscello(x) + lt * ((alte ? 1.75 : 2.5) + c() * 0.9), giro = c() * 360, s = 0.7 + c() * 0.6; if (lungo(x - PONTE.x, z - PONTE.z) < 4.2 || massi.some((m) => m.s > 0.2 && lungo(m.x - x, m.z - z) < m.s)) continue; (alte ? canne : ciuffi).push({ x, z, giro, s: alte ? s : s * 1.1 }); } }
  // bosco di fondo sui pendii del bordo: si vede da lontano, non ferma nessuno
  const fondo: Pianta[] = []; for (let i = 0; i < 9000 && fondo.length < 900; i++) { const x = (r() - 0.5) * (lato - 6), z = (r() - 0.5) * (lato - 6), b = lato / 2 - Math.max(Math.abs(x), Math.abs(z)); if (b > 40 || varco(x, z) > 0.1 || r() > 0.45 + 0.4 * Math.sin(x * 0.05) * Math.cos(z * 0.06) || !libero(x, z, 2) || fondo.some((q) => (q.x - x) ** 2 + (q.z - z) ** 2 < 22)) continue; fondo.push({ x, z, v: r() > 0.5 ? 1 : 0, giro: r() * 360, s: 1 + r() * 0.8 }); }
  // niente cespugli né erba che spuntano da dentro la pietra
  const grossi = massi.filter((m) => m.s > 0.5), fuori = (o: Cespuglio, r: number) => !grossi.some((m) => lungo(m.x - o.x, m.z - o.z) < m.s * 0.95 + r * o.s);
  // sulla terra nuda delle radure un cespuglio da solo sembra un giocattolo posato lì: resta solo dove c'è erba o contro un masso
  const nudo = (o: Cespuglio) => lungo(o.x, o.z + 6) > 40 && suoloBorgo(o.x, o.z) < 0.45 && !massi.some((m) => m.s > 0.45 && lungo(m.x - o.x, m.z - o.z) < m.s + 1.2);
  for (const m of massi) if ((m.m === 'roccia_c' && m.s > 1.5) || (m.m === 'roccia_b' && m.s > 0.9 && m.s < 1.2)) { m.m = 'roccia_a'; m.giro = (m.giro + 130) % 360; } // la forma a lastra, ingrandita, sembra una scatola: i massi grandi sono quelli tondeggianti
  ricolloca(alberi, [felci, ciuffi]);
  return { alberi, massi, canne, cespugli: cespugli.filter((o) => fuori(o, 0.2) && !nudo(o)), fondo, felci: felci.filter((o) => fuori(o, 0.2)), ciuffi: ciuffi.filter((o) => fuori(o, 0)) };
}

/** Pinnacoli: sempre visibili, tre file. I primi due sono quelli della bozza. */
export const PINNACOLI: { m: 'a' | 'b' | 'c'; x: number; z: number; giro: number; s: number; sy?: number; pagoda?: boolean; /** oltre il confine: fa da sfondo alle terre nuove */ oltre?: boolean }[] = [
  { m: 'a', x: 47, z: -262, giro: 20, s: 1.15, sy: 0.84, pagoda: true }, { m: 'b', x: 112, z: -250, giro: 140, s: 1.2, sy: 0.87, pagoda: true }, { m: 'c', x: 12, z: -300, giro: 60, s: 1.25, sy: 1.02 }, { m: 'a', x: 80, z: -360, giro: 300, s: 1.2, sy: 0.6 }, { m: 'c', x: 150, z: -262, giro: 200, s: 1.3 },
  { m: 'c', x: -66, z: -88, giro: 310, s: 1.05, sy: 0.44 }, { m: 'b', x: -118, z: -120, giro: 50, s: 0.8, sy: 0.42 }, { m: 'c', x: -246, z: -388, giro: 260, s: 1.45, sy: 1.62 }, { m: 'a', x: -322, z: -418, giro: 140, s: 1.2, sy: 1.62 }, { m: 'b', x: 150, z: -430, giro: 10, s: 1.5, sy: 0.8 }, { m: 'a', x: 215, z: -350, giro: 170, s: 1.5 },
  { m: 'c', x: 238, z: -140, giro: 90, s: 1.3 }, { m: 'a', x: 268, z: -20, giro: 0, s: 1.0 }, { m: 'b', x: 250, z: 110, giro: 220, s: 0.9 }, { m: 'c', x: 150, z: 262, giro: 30, s: 1.3 }, { m: 'a', x: 20, z: 275, giro: 75, s: 0.9 }, { m: 'b', x: -110, z: 262, giro: 120, s: 0.95, pagoda: true }, { m: 'c', x: -240, z: 180, giro: 10, s: 1.3, pagoda: true }, { m: 'a', x: -282, z: 40, giro: 200, s: 1.0 }, { m: 'b', x: -262, z: -120, giro: 330, s: 0.95 }, { m: 'c', x: -288, z: -205, giro: 80, s: 1.3 },
  // il varco a nord: cinque guglie lontane che si vedono intere, dalla base alla cima
  { m: 'c', x: -88, z: -500, giro: 40, s: 1.1, sy: 1.18 }, { m: 'b', x: -168, z: -575, giro: 200, s: 0.85, sy: 1.05 }, { m: 'c', x: -232, z: -520, giro: 120, s: 1.0, sy: 0.95 }, { m: 'a', x: -118, z: -680, giro: 300, s: 1.2, sy: 0.95 }, { m: 'a', x: -290, z: -610, giro: 20, s: 1.1 },
  // attorno alle terre nuove: da ogni zona se ne vedono due o tre, mai in fila e mai alte uguali
  ...([['c', -566, -430, 40, 1.25, 1.25], ['a', -452, -580, 200, 1.05, 0.95], ['b', -580, -262, 90, 1.0, 0.8], ['a', -572, -96, 20, 1.1, 1.2], ['c', -560, 26, 250, 1.2, 1.0], ['b', -590, 150, 130, 0.95, 1.1], ['a', -588, 58, 310, 0.8, 1.5],
    ['c', 286, -566, 10, 1.2, 1.3], ['a', 420, -588, 160, 1.15, 1.0], ['c', 574, -476, 300, 1.25, 1.45], ['b', 588, -330, 60, 1.05, 0.95], ['a', 572, -170, 110, 1.1, 1.35], ['c', 562, -24, 80, 1.2, 1.55], ['b', 590, 96, 210, 1.0, 1.1],
    ['a', 578, 318, 30, 1.1, 1.0], ['c', 470, 566, 140, 1.2, 1.2], ['b', 262, 584, 270, 1.05, 0.9], ['c', 96, 566, 50, 1.2, 1.35], ['a', -92, 590, 330, 1.1, 0.9], ['c', -286, 568, 100, 1.2, 1.15], ['a', -566, 440, 220, 1.15, 1.2], ['b', -584, 300, 15, 1.0, 0.9]] as const).map(([m, x, z, giro, s, sy]) => ({ m, x, z, giro, s, sy, oltre: true })),
];
/** Piede di ogni guglia (x, z, raggio), stampato da art/sorgenti/natura/ricetta_natura.py. */
const GUGLIE: Record<'a' | 'b' | 'c', [number, number, number][]> = {
  a: [[0, 0, 36], [28.3, 8.8, 14.5], [1.8, 22.7, 15.6], [-32.4, 13.3, 16], [-35, -4.6, 14], [9.1, -31.1, 17.2]],
  b: [[0, 0, 40], [35.8, -6.6, 16], [24.9, 19.1, 15.5], [-22.6, 20.4, 17.8], [-23.8, -10.4, 15], [-17.6, -24.2, 17.3], [4.5, -28.6, 15.8]],
  c: [[0, 0, 24.5], [23.3, 4.8, 10.5], [0.7, 20.8, 8.6], [-20, 2, 11], [-0.9, -24.1, 9.8]],
};
/** Il piede di ogni guglia che entra nella mappa: un cerchio l'una, in metri del mondo. Quelle del bordo si tengono a due metri di distanza: sono fatte per lo sfondo. */
export const PIEDI_GUGLIE: [number, number, number][] = PINNACOLI.flatMap((p) => { const bordo = p.m === 'a' || Math.max(Math.abs(p.x), Math.abs(p.z)) > 130; return GUGLIE[p.m].map(([x, z, r]): [number, number, number] => { const q = nel(p, x * p.s, z * p.s); return [q.x, q.z, r * p.s * (bordo ? 1.06 : 1) + (bordo ? 2 : 0)]; }); }).filter(([x, z, r]) => Math.max(Math.abs(x), Math.abs(z)) - r < 512);
/** Solo quelle che toccano la valle vicina, nell'ordine di sempre: il suo bosco è nato contando queste. */
export const PIEDI_VICINI = PIEDI_GUGLIE.filter(([x, z, r]) => Math.max(Math.abs(x), Math.abs(z)) - r < 256);

export function ostacoliDi(n: ReturnType<typeof natura>, altre: Posa[] = []): Ostacolo[] {
  const o: Ostacolo[] = []; const rad = Math.PI / 180;
  for (const p of altre.length ? [...POSE, ...altre] : POSE) { const q = INGOMBRI[p.m], s = p.s ?? 1; if (!q) continue; if (typeof q === 'number') o.push({ f: 'cerchio', x: p.x, z: p.z, r: q * s }); else o.push({ f: 'rett', x: p.x, z: p.z, mx: q[0] * s, mz: q[1] * s, giro: p.giro * rad }); }
  for (const [x, z, r] of PORTALE_PIEDI) o.push({ f: 'cerchio', ...nel(PORTALE, x, z), r });
  for (const [x, z, mx, mz] of FORGIA_PEZZI) o.push({ f: 'rett', ...puntoDi(FORGIA, x, z), mx: mx * FORGIA.s, mz: mz * FORGIA.s, giro: FORGIA.giro * rad });
  for (const sx of [-1, 1]) { o.push({ f: 'rett', ...nel(PONTE, sx * 1.66, 0), mx: 0.12, mz: 3.1, giro: PONTE.giro * rad }); const a = POSE.find((p) => p.m === 'rovina_arco')!; o.push({ f: 'rett', ...nel(a, sx * 2.65, 0), mx: 1.1, mz: 0.6, giro: a.giro * rad }); }
  o.push({ f: 'cerchio', x: ALBERO_GIGANTE.x, z: ALBERO_GIGANTE.z, r: 1.35 });
  for (const a of n.alberi) o.push({ f: 'cerchio', x: a.x, z: a.z, r: 0.36 * a.s });
  for (const m of n.massi) if (m.s > 0.55) o.push({ f: 'cerchio', x: m.x, z: m.z, r: 0.95 * m.s });
  for (const [x, z, r] of PIEDI_GUGLIE) o.push({ f: 'cerchio', x, z, r });
  return o;
}

/** Posti liberi per le persone del Borgo (oltre ai cinque in valle_lumeria.json): almeno 65 cm da ogni ostacolo. `guarda` è il punto verso cui sono girate. */
export const POSTI_PERSONE: { id: string; x: number; z: number; guarda: [number, number]; fa: string }[] = [
  { id: 'taglialegna', x: -6.4, z: -5.0, guarda: [-6.6, -6.2], fa: 'spacca la legna sul ceppo accanto alla forgia' },
  { id: 'apprendista', x: -10.4, z: 4.6, guarda: [-11.6, 3.7], fa: 'sceglie il carbone dalle ceste' },
  { id: 'cliente', x: 7.6, z: -4.1, guarda: [9.4, -3.4], fa: 'guarda le giare sul tavolo' },
  { id: 'garzone', x: 5.4, z: 3.4, guarda: [9.2, 3.3], fa: 'porta stoffe al banco' },
  { id: 'vecchio', x: -4.6, z: -11.6, guarda: [0, -4], fa: 'sta alla staccionata e guarda la piazza' },
  { id: 'massaia', x: -13.4, z: -14.6, guarda: [-15.5, -15.2], fa: 'prende acqua al pozzo' },
  { id: 'guardia_sinistra', x: 0.6, z: -20.6, guarda: [0.6, -10], fa: 'di guardia al portale' },
  { id: 'guardia_destra', x: 12.3, z: -19.1, guarda: [8, -10], fa: 'di guardia al portale' },
  { id: 'viandante', x: 3.4, z: -10.8, guarda: [0, 4], fa: 'attraversa la piazza verso sud' },
];
