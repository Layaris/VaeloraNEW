// Le terre attorno alla valle vicina: conche scavate fra le montagne, passi, sentieri, tumuli, lago. Solo dati e forme: chi compone il terreno è index.ts.
// Regola: la valle vicina (512 m) resta com'è; tutto quello che sta qui si aggiunge sopra o fuori, un posto alla volta.
import dati from './valle_lumeria.json' with { type: 'json' };
import { liscio, lungo, mescola, rumore } from './rumore.ts';

/** Lato della valle vicina, la prima costruita: le sue piante e i suoi colli nascono ancora da questa misura. */
export const LATO_VICINO = 512;
/** I branchi e le Pietre attorno a cui è nata la valle vicina: la sua forma non dipende più dai dati, che possono cambiare. */
export const BRANCHI_VICINI = [{ mostro: 'volpe_rossa', x: 20, z: -85, raggio: 16 }, { mostro: 'volpe_famelica', x: -22, z: -112, raggio: 16 }, { mostro: 'lupo_grigio', x: 60, z: -130, raggio: 18 }, { mostro: 'lupo_famelico', x: -70, z: -140, raggio: 18 }, { mostro: 'cinghiale', x: 0, z: -170, raggio: 20 }];
export const PIETRE_VICINE = [{ x: 35, z: -110 }, { x: -50, z: -120 }, { x: 5, z: -150 }, { x: 90, z: -160 }];

export type IdZona = 'prati' | 'cedrombra' | 'tumuli' | 'braci' | 'lago' | 'cripta';
type P2 = readonly [number, number];
/** Una conca: ellisse (r = [x, z]) o corridoio da `a` a `b` (r = mezza larghezza). `q` è la quota del fondo; senza, quella del terreno che trova. */
interface Conca { zona: IdZona; a: P2; b?: P2; r: number | P2; q?: number | P2; /** pareti più alte e ripide, da gola */ gola?: boolean }
export const CONCHE: Conca[] = [
  // i passi che escono dalla valle vicina
  { zona: 'prati', a: [-12, -224], b: [-62, -292], r: 20, q: [NaN, 7] }, { zona: 'prati', a: [-202, -42], b: [-318, -36], r: 15 }, { zona: 'prati', a: [78, 198], b: [86, 312], r: 16 }, { zona: 'prati', a: [-42, 192], b: [-48, 326], r: 15 }, { zona: 'prati', a: [180, -182], b: [286, -306], r: 15, q: [NaN, 11] },
  // prati e boschi del sud
  { zona: 'prati', a: [52, 384], r: [160, 90], q: 4 }, { zona: 'prati', a: [-88, 380], b: [-212, 352], r: 17, q: [4, 9] }, { zona: 'prati', a: [-318, 340], r: [146, 128], q: 9 }, { zona: 'prati', a: [196, 380], b: [268, 350], r: 17, q: [4, 6] }, { zona: 'prati', a: [352, 340], r: [124, 118], q: 6 },
  // il lago
  { zona: 'lago', a: [-384, 262], b: [-396, 140], r: 18, q: [9, 4] }, { zona: 'lago', a: [-404, 6], r: [84, 142], q: 4 },
  // Cedrombra: due bracci di bosco attorno alla guglia
  { zona: 'cedrombra', a: [-112, -386], r: [106, 94], q: 8 }, { zona: 'cedrombra', a: [-186, -326], b: [-296, -302], r: 19, q: [8, 13] }, { zona: 'cedrombra', a: [-380, -332], r: [104, 126], q: 14 },
  { zona: 'prati', a: [-26, -278], r: [15, 14] }, // la radura di Orecchio Mozzo, di fianco al passo
  // Tumuli
  { zona: 'tumuli', a: [368, -376], r: [120, 112], q: 12 }, { zona: 'tumuli', a: [362, -286], b: [394, -206], r: 17, q: [12, 7] },
  // Gola delle Braci: slarghi in fila tra due pareti
  { zona: 'braci', a: [394, -206], b: [372, -112], r: 37, q: [7, 3], gola: true }, { zona: 'braci', a: [372, -112], b: [410, -18], r: 38, q: [3, 0], gola: true }, { zona: 'braci', a: [410, -18], b: [384, 82], r: 38, q: [0, -2], gola: true }, { zona: 'braci', a: [384, 82], b: [400, 134], r: 34, q: [-2, 0], gola: true }, { zona: 'braci', a: [440, -104], r: [44, 40], q: 4, gola: true }, { zona: 'braci', a: [444, 58], r: [42, 40], q: -1, gola: true },
  { zona: 'braci', a: [400, 134], b: [384, 270], r: 14, q: [0, 6] },
];

/** Sentieri nuovi, larghi 5 m: linee spezzate. La strada del Borgo resta quella di `centroStrada`. */
export const SENTIERI: P2[][] = [
  [[10, 38], [16, 52], [45, 80], [68, 140], [80, 200], [85, 262], [86, 312], [66, 366], [52, 384]],
  [[16, 52], [-20, 50], [-70, 30], [-130, -12], [-200, -42], [-262, -42], [-318, -36], [-340, -28]],
  [[-20, 50], [-46, 110], [-42, 190], [-42, 262], [-48, 326], [-78, 378]],
  [[16, 52], [70, 34], [125, 0], [156, -56], [174, -120], [184, -186], [222, -236], [272, -292], [326, -346], [350, -386], [376, -406], [428, -412], [440, -424], [446.6, -430.6]],
  [[16, -196], [-8, -222], [-36, -252], [-62, -292], [-92, -340], [-120, -372], [-150, -344], [-186, -326], [-246, -308], [-296, -302], [-352, -318], [-398, -346]],
  [[52, 384], [140, 390], [196, 380], [268, 350], [345, 336]], [[52, 384], [-20, 388], [-78, 378], [-150, 368], [-212, 352], [-312, 338]],
  [[-312, 338], [-362, 290], [-384, 250], [-396, 180], [-392, 150], [-346, 112], [-338, 40], [-340, -28]],
  [[345, 336], [382, 284], [394, 220], [400, 134], [384, 82], [410, -18], [372, -112], [394, -206], [364, -282], [354, -330], [337, -362]],
];
export const LARGO_SENTIERO = 2.5;

/** Il lago: acqua calma a `quota`, un'isola nel mezzo. Da riva si entra per qualche passo, poi è fondo. */
export const LAGO = { x: -414, z: 0, rx: 54, rz: 92, quota: 2.3, isola: { x: -418, z: -14, r: 13 } };
/** Colline tonde degli antichi: [x, z, raggio, altezza]. */
export const TUMULI: [number, number, number, number][] = [[322, -372, 11.5, 4.6], [400, -330, 13, 5.2], [430, -471, 11, 4.2], [368, -474, 12, 4.8], [324, -475, 9, 3.4], [470, -335, 12, 4.8], [380, -304, 10, 3.8], [421, -384, 8.5, 3.4], [291, -342, 14, 6.6], [374, -425, 8.5, 4.4], [409, -361, 9.5, 4.3], [466, -450, 23, 13]];
/** L'ingresso della Cripta: una porta nel fianco del colle, a nord-est dei Tumuli. */
export const CRIPTA = { x: 451, z: -435, giro: -45 };

// ---- cercare in fretta: per ogni quadrato di 16 m, solo le conche, i tratti e le radure che lo possono toccare
const LATO_Q = 16, MEZZA = 11.4, META = 40, ORLO = 70;
interface Quadro { conche: Conca[]; tratti: [number, number, number, number][] }
const TRATTI = SENTIERI.flatMap((s) => s.slice(1).map((b, n): [number, number, number, number] => [s[n][0], s[n][1], b[0], b[1]]));
const quadri: (Quadro | undefined)[] = new Array((META * 2) ** 2);
const distanzaTratto = (x: number, z: number, ax: number, az: number, bx: number, bz: number) => { const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); T.t = t; return Math.sqrt((x - ax - t * dx) ** 2 + (z - az - t * dz) ** 2); };
const T = { t: 0 };
function distanzaConca(c: Conca, x: number, z: number): number {
  if (c.b) return distanzaTratto(x, z, c.a[0], c.a[1], c.b[0], c.b[1]) - (c.r as number);
  const [rx, rz] = c.r as P2, u = (x - c.a[0]) / rx, v = (z - c.a[1]) / rz, k = Math.sqrt(u * u + v * v); T.t = 0; if (k < 1e-6) return -Math.min(rx, rz);
  return (k - 1) * k / Math.sqrt((u / rx) ** 2 + (v / rz) ** 2);
}
export function quadro(x: number, z: number): Quadro {
  const i = Math.min(META * 2 - 1, Math.max(0, Math.floor(x / LATO_Q) + META)), j = Math.min(META * 2 - 1, Math.max(0, Math.floor(z / LATO_Q) + META)), k = j * META * 2 + i; let q = quadri[k]; if (q) return q;
  const cx = (i - META + 0.5) * LATO_Q, cz = (j - META + 0.5) * LATO_Q; q = { conche: [], tratti: [] };
  for (const c of CONCHE) if (distanzaConca(c, cx, cz) < ORLO + MEZZA * 1.6) q.conche.push(c);
  for (const s of TRATTI) if (distanzaTratto(cx, cz, s[0], s[1], s[2], s[3]) < 14 + MEZZA) q.tratti.push(s);
  return (quadri[k] = q);
}
/** Quanto si è fuori dalle conche nuove (metri, negativo dentro), con il bordo frastagliato. 99 se non ce n'è vicino. */
export function fuoriConca(x: number, z: number): number { let d = 99; for (const c of quadro(x, z).conche) d = Math.min(d, distanzaConca(c, x, z)); return d >= 99 ? 99 : d + orloMosso(x, z); }
const orloMosso = (x: number, z: number) => (rumore(x * 0.04 + 17, z * 0.04) - 0.5) * 9 + (rumore(x * 0.16, z * 0.16 + 5) - 0.5) * 3;
/** Distanza dal centro del sentiero nuovo più vicino (99 lontano) e il punto sul suo mezzo. */
export function dalSentiero(x: number, z: number, dove?: { x: number; z: number }): number {
  let m = 99; for (const t of quadro(x, z).tratti) { const ax = t[0], az = t[1], bx = t[2], bz = t[3], d = distanzaTratto(x, z, ax, az, bx, bz); if (d < m) { m = d; if (dove) { dove.x = ax + (bx - ax) * T.t; dove.z = az + (bz - az) * T.t; } } } return m;
}
/** 1 sul sentiero, 0 fuori; comincia a sfumare appena usciti dal Borgo. */
export const sentiero = (x: number, z: number) => { const d = dalSentiero(x, z); return d > 6 ? 0 : 1 - liscio(LARGO_SENTIERO, 5.4, d + (rumore(x * 0.21 + 3, z * 0.21) - 0.5) * 1.3); };

/** Scava le conche nel terreno di partenza `h0`: fondo quasi piano, parete ripida di roccia, poi il fianco del monte. */
export function scava(x: number, z: number, h0: number, partenza: (x: number, z: number) => number): number {
  const l = quadro(x, z).conche; if (!l.length) return h0; const m = orloMosso(x, z); let d = 99, s = 0, w = 0, g = 0;
  for (const c of l) { const e = distanzaConca(c, x, z) + m, t = T.t; if (e > ORLO) continue; d = Math.min(d, e); const k = (1 - liscio(38, ORLO, e)) / (Math.max(0, e) + 4) ** 2, q = quotaConca(c, t, partenza); s += k; w += k * q; if (c.gola) g += k; }
  if (d >= ORLO || s <= 0) return h0;
  const go = g / s, mosso = go * ((rumore(x * 0.043 + 9, z * 0.043) - 0.5) * 3.2 + 1.15 * liscio(0.50, 0.60, rumore(x * 0.10 + 40, z * 0.10 + 7)) + 0.6 * liscio(0.58, 0.68, rumore(x * 0.19 + 2, z * 0.19 + 31))) + (rumore(x * 0.021 + 60, z * 0.021) - 0.5) * 3.4 + (rumore(x * 0.07, z * 0.07 + 11) - 0.5) * 1.2 + (rumore(x * 0.24, z * 0.24 + 5) - 0.5) * 0.4, fondo = w / s + mosso + 1.8 * liscio(-13, 0, d); if (d <= 0) return fondo;
  const monte = h0 + go * 16, salto = monte - fondo, pareti = mescola(0.34, 0.62, go) * liscio(0, mescola(5.5, 9, go), d), p = mescola(liscio(0, 18, d), pareti + (1 - mescola(0.34, 0.62, go)) * liscio(4, 50, d), liscio(9, 17, salto)); return mescola(fondo + salto * p, h0, liscio(52, ORLO, d));
}
const quote = new Map<Conca, P2>();
function quotaConca(c: Conca, t: number, partenza: (x: number, z: number) => number): number {
  let q = quote.get(c); if (!q) { const s = c.q ?? NaN, v: P2 = typeof s === 'number' ? [s, s] : s, media = (p: P2) => { let m = 0; for (let k = 0; k < 8; k++) m += partenza(p[0] + Math.cos(k * 0.785) * 5, p[1] + Math.sin(k * 0.785) * 5); return m / 8; }; q = [Number.isNaN(v[0]) ? media(c.a) : v[0], Number.isNaN(v[1]) ? 4 : v[1]]; quote.set(c, q); }
  return q[0] + (q[1] - q[0]) * t;
}

/** Il confine della valle vicina: dove il colle finiva c'è ora una balza di roccia, che si apre solo ai passi. */
export const oltreBalza = (x: number, z: number) => { const a = Math.max(0, Math.abs(x) - 196 + ANGOLO), b = Math.max(0, Math.abs(z) - 196 + ANGOLO), d = Math.sqrt(a * a + b * b) - 36 - ANGOLO; if (d < -40 || d > 60) return d; return d + (rumore(x * 0.05 + 21, z * 0.05) - 0.5) * 7 + rientro(x, z); };
/** Quanto sono tondi gli angoli della valle vicina, oltre ai 36 metri di sempre. */
const ANGOLO = 78;
/** Il bordo della valle vicina entra ed esce a onde larghe; vicino a branchi, Pietre, vene e luoghi resta dov'era. */
function rientro(x: number, z: number): number { const lato = liscio(0.75, 1.1, Math.abs(x) / Math.max(1, Math.abs(z))), o = (rumore(x * 0.021 + 71, z * 0.021 + 13) - 0.34) * 34 + lato * (rumore(z * 0.0165 + 5, x > 0 ? 40 : 9) - 0.5) * 62; if (o <= 0) return Math.max(-7 - 13 * lato, o); let k = 1; for (const [a, b, r] of FERMI) { if (Math.abs(x - a) >= r + 34 || Math.abs(z - b) >= r + 34) continue; const d = lungo(x - a, z - b) - r; if (d < 34) k = Math.min(k, liscio(10, 34, d)); } return Math.min(18 + 12 * lato, o) * k; }
const FERMI: [number, number, number][] = [...dati.branchi.map((b): [number, number, number] => [b.x, b.z, b.raggio]), ...dati.pietre.map((p): [number, number, number] => [p.x, p.z, 8]), ...[...dati.vene, ...dati.erbe].map((v): [number, number, number] => [v.x, v.z, v.raggio]), ...[...dati.luoghi, ...dati.falo].map((l): [number, number, number] => [l.x, l.z, 4])].filter(([x, z]) => { const m = Math.max(Math.abs(x), Math.abs(z)); return m > 120 && m < 262; });
export const balza = (x: number, z: number) => { const m = Math.max(Math.abs(x), Math.abs(z)); if (m < 116) return 0; /* sotto i 116 metri il bordo non arriva mai: rientro toglie o aggiunge al massimo 30 metri */ const o = oltreBalza(x, z); return o <= 0 ? 0 : 8 * liscio(0, 4.5, o); };

/** Distanza dalla riva del lago: negativa in acqua. */
export function dalLago(x: number, z: number): number { const u = (x - LAGO.x) / LAGO.rx, v = (z - LAGO.z) / LAGO.rz, k = Math.sqrt(u * u + v * v); if (k > 2) return 99; if (k < 1e-6) return -LAGO.rx; return (k - 1) * k / Math.sqrt((u / LAGO.rx) ** 2 + (v / LAGO.rz) ** 2) + (rumore(x * 0.06 + 3, z * 0.06) - 0.5) * 9 + (rumore(x * 0.3, z * 0.3) - 0.5) * 1.1; }

export interface Zona { id: IdZona; nome: string; livelli: [number, number]; x: number; z: number; raggio: number; libera: boolean }
export const ZONE = dati.zone as unknown as Zona[];
/** In che zona si è: vale il primo cerchio che contiene il punto, quindi le zone piccole stanno prima dei prati. */
export const zonaDi = (x: number, z: number): Zona => ZONE.find((q) => lungo(x - q.x, z - q.z) < q.raggio) ?? ZONE[ZONE.length - 1];
