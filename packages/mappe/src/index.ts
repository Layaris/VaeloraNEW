// Forma delle mappe: funzioni pure, usate uguali dal client (per disegnare) e dalla simulazione (per muovere).
import type { MappaSim, Ostacolo } from '@vaelora/protocol';
import lumeria from './valle_lumeria.json' with { type: 'json' };
import { natura, ostacoliDi, puntoDi, POSTI_PERSONE, POSE, PINNACOLI, PIEDI_GUGLIE, FORGIA, PORTALE, ALBERO_GIGANTE, RUSCELLO, centroRuscello, PONTE, ROVINA, TANE, varco, PIEDI_VICINI } from './disposizione.ts';
import { balza, oltreBalza, BRANCHI_VICINI, CRIPTA, dalLago, dalSentiero, fuoriConca, LAGO, LATO_VICINO, PIETRE_VICINE, quadro, scava, sentiero, TUMULI, ZONE, zonaDi } from './terre.ts';
import { casoDi, liscio, lungo, mescola, rumore } from './rumore.ts';
import { CAMPO, POSE_TERRE } from './luoghi.ts';
import { naturaTerre, storto } from './natura-terre.ts';
import { creaLetto, creaSalti } from './ruscello.ts';
export * from './disposizione.ts';
export { rumore } from './rumore.ts';
export * from './ora.ts';
export * from './cripta.ts';
export { CRIPTA, dalLago, dalSentiero, fuoriConca, LAGO, LATO_VICINO, SENTIERI, sentiero, TUMULI, ZONE, zonaDi, type IdZona, type Zona } from './terre.ts';
export { POSE_TERRE } from './luoghi.ts';
export { creaVicini } from './vicini.ts';
import { criptaChiusa, MAPPA_CRIPTA } from './cripta.ts';
export * as cripta from './cripta.ts';
import { MAPPA_TORRI, mappaTorri } from './torri.ts';
export * as torri from './torri.ts';
export { MAPPA_TORRI } from './torri.ts';
import { MAPPA_SALA, mappaSala } from './sala.ts';
export { MAPPA_SALA } from './sala.ts';
export * as sala from './sala.ts';
/** nome della zona per una guerra tra Compagnie: la mappa che si vede è quella delle Tre Torri */ export const MAPPA_CAMPO = 'campo_compagnie';
export { QUIETO, type Salto } from './ruscello.ts';


/** Quanto manca al bordo giocabile (metri). La usano tutti: montagne, mostri, nebbia, piante (lezione VE12). */
export const distanzaDalBordo = (x: number, z: number, lato = lumeria.lato) => lato / 2 - Math.max(Math.abs(x), Math.abs(z));

/** Dove passa il centro della strada alla quota z: dalla piazza piega verso il portale, poi serpeggia verso nord. */
export const centroStrada = (z: number) => z > -40 ? PORTALE.x * liscio(2, -20, z) : PORTALE.x + Math.sin((z + 40) * 0.025) * 14;
const bordoVicino = (x: number, z: number) => distanzaDalBordo(x, z, LATO_VICINO);
/** 1 al centro di una strada, 0 fuori: quella del Borgo e i sentieri. */
export const strada = (x: number, z: number) => Math.max(stradaVicina(x, z), sentiero(x, z));
function stradaVicina(x: number, z: number): number {
  if (z > 14 || z < -214) return 0;
  return (1 - liscio(2.6, 5.5, Math.abs(x - centroStrada(z)))) * liscio(-214, -192, z);
}

const suPonte = (x: number, z: number) => distanzaPosa(PONTE, 1.72, 3.1, x, z);
/** Pavimenti rialzati su cui si cammina (forgia, ponte): valgono solo per i piedi. */
export function altezzaLumeria(x: number, z: number) {
  const h = altezzaTerreno(x, z), d = distanzaPosa(FORGIA, 5.35 * FORGIA.s, 4.3 * FORGIA.s, x, z); if (d < 0.25) return h + 0.12 * (1 - d / 0.25);
  if (Math.abs(z - PONTE.z) < 5) { const p = suPonte(x, z); if (p < 0.5) return Math.max(h, mescola(quotaRuscello(PONTE.x) + 0.24, h, p / 0.5)); }
  return h;
}

const colline = (x: number, z: number) => (rumore(x * 0.012 + 9, z * 0.012 + 4) - 0.45) * 15 + (rumore(x * 0.045, z * 0.045) - 0.5) * 2.4;
/** Terreno prima dell'acqua. La strada segue le colline e ne addolcisce i fianchi: niente argini. */
function terrenoBase(x: number, z: number): number {
  const fuori = liscio(48, 95, lungo(x, z + 6)); let c = 0;
  if (fuori > 0) { c = colline(x, z); if (z < 14) { const cs = centroStrada(z), k = 1 - liscio(3.5, 34, Math.abs(x - cs)); if (k > 0) c = mescola(c, colline(cs, z), k); } c *= fuori; }
  const va = varco(x, z) * (z < -300 ? liscio(-345, -300, z) : 1), bordo = liscio(46, 0, bordoVicino(x, z)) * 34 * (1 - 0.94 * va);
  // fianchi della valle: due dorsali boscose ai lati della strada
  const dorsali = (1 - 0.8 * va) * 15 * liscio(42, 96, Math.abs(x - centroStrada(z))) * liscio(-34, -70, z) * (0.55 + 0.9 * rumore(x * 0.018 + 31, z * 0.018));
  // gobbe e avvallamenti: i pendii non sono mai lisci (la strada sì)
  const gobbe = fuori > 0 ? fuori * (1 - 0.85 * stradaVicina(x, z)) * ((rumore(x * 0.105 + 3, z * 0.105) - 0.5) * 1.7 + (rumore(x * 0.26, z * 0.26 + 5) - 0.5) * 0.55) : 0;
  return c + bordo + dorsali + gobbe + 3 * liscio(-30, -60, z);
}
/** Radure dei branchi e punti dove cadono le Pietre: quasi piatte, raccordate ai pendii, così si combatte e si vede bene. */
const PIANI = [...BRANCHI_VICINI.map((b) => ({ x: b.x, z: b.z, r: b.raggio })), ...PIETRE_VICINE.map((p) => ({ ...p, r: 8 }))].map((p) => { let s = 0; for (let k = 0; k < 8; k++) s += terrenoBase(p.x + Math.cos(k * 0.785) * p.r * 0.7, p.z + Math.sin(k * 0.785) * p.r * 0.7); return { ...p, h: s / 8 }; });
for (const p of PIANI) for (const q of PIANI) if (p !== q && q.r > p.r && lungo(p.x - q.x, p.z - q.z) < p.r + q.r + 6) p.h = q.h; // due radure che si toccano stanno alla stessa quota
function terrenoPiano(x: number, z: number): number {
  const h = terrenoBase(x, z); let w = 0, s = 0, m = 0;
  // chi è più vicino comanda: dentro una radura le altre non contano
  for (const p of PIANI) { const d = lungo(x - p.x, z - p.z) - p.r; if (d > 24) continue; const k = 1 - liscio(1, 24, d), q = k / (Math.max(0, d) + 0.6) ** 3; w = Math.max(w, k); s += q; m += q * p.h; }
  return s > 0 ? mescola(h, m / s + (h - m / s) * 0.17, w) : h;
}
/** Quota delle rive del ruscello, calcolata una volta lungo il suo corso e resa liscia. */
const CORSO = (() => { const n = 100, da = RUSCELLO.da - 9, passo = (RUSCELLO.a - RUSCELLO.da + 18) / (n - 1), q: number[] = []; for (let i = 0; i < n; i++) { const x = da + i * passo, z = centroRuscello(x); q.push(Math.min(terrenoPiano(x, z), terrenoPiano(x, z - 4), terrenoPiano(x, z + 4))); }
  const l = q.map((_, i) => { let s = 0, w = 0; for (let k = -5; k <= 5; k++) { const v = q[Math.min(n - 1, Math.max(0, i + k))], g = Math.exp(-k * k / 9); s += v * g; w += g; } return s / w; }); return { da, passo, l }; })();
const riva = (x: number) => { const u = Math.min(CORSO.l.length - 1.001, Math.max(0, (x - CORSO.da) / CORSO.passo)), i = Math.floor(u); return mescola(CORSO.l[i], CORSO.l[i + 1], u - i); };
/** I salti e le pozze del ruscello sui due colli. */
export const SALTI = creaSalti(riva);
const LETTO = creaLetto(SALTI, riva);
/** Pelo dell'acqua (le sponde stanno 12 cm sopra). `a` = metri di traverso dal centro della corrente. */
export const quotaRuscello = LETTO.pelo;
/** Quanto l'acqua è rotta dalla caduta, 0..1. */
export const acquaRotta = LETTO.rotta;
/** Vero dove il ruscello scende a salti e il letto si disegna a parte. */
export const ruscelloRipido = LETTO.ripido;
/** Distanza dal centro del ruscello, 99 dove non scorre. I limiti stanno oltre i 12 metri in cui il ruscello tocca il terreno: più stretti lasciavano un gradino invisibile che fermava chi passava. */
export function dalRuscello(x: number, z: number): number { const fuori = Math.max(RUSCELLO.da - x, x - RUSCELLO.a, 0); if (fuori > 9 || z > -52 || z < -94) return 99; const pend = 0.3 * Math.cos(x * 0.05 + 1) + 0.063 * Math.cos(x * 0.021); return lungo((z - centroRuscello(x)) / Math.sqrt(1 + pend * pend), fuori); }
/** Pozza dove si rotolano i cinghiali. */
export const FANGO = { x: 2, z: -172 };
export const quotaFango = () => terrenoPiano(FANGO.x, FANGO.z) - 0.16;
const QUOTA_ROVINA = terrenoPiano(ROVINA.x, ROVINA.z);

/** La valle vicina, com'è nata: da qui partono le terre nuove. */
function terrenoVicino(x: number, z: number): number {
  let h = terrenoPiano(x, z); const r = lungo(x - ROVINA.x, z - ROVINA.z); if (r < 15) h = mescola(QUOTA_ROVINA + 0.25, h, liscio(7, 15, r));
  for (const t of TANE) { const g = t.giro * Math.PI / 180, u = x - t.x + Math.sin(g) * 13, v = z - t.z + Math.cos(g) * 13, q = (u * u + v * v) / 225; if (q < 1) h += 4.4 * (1 - q) * (1 - q) * (0.8 + 0.4 * rumore(x * 0.22, z * 0.22)); } // la tana è scavata in un dosso
  const f = lungo(x - FANGO.x, z - FANGO.z); if (f < 6) h -= 0.38 * (1 - liscio(2.6, 5.6, f + (rumore(x * 0.6, z * 0.6) - 0.5) * 1.6));
  const d = dalRuscello(x, z); if (d < 12) h = LETTO.scavo(x, z, h, d);
  return h + (rumore(x * 0.35, z * 0.35) - 0.5) * 0.07;
}

const MEZZO = { x: 0, z: 0 };
/** Conche, passi e sentieri scavati nella valle, prima di spianare i posti dove si combatte. */
function terrenoScavato(x: number, z: number, liscia = false): number {
  let h = scava(x, z, terrenoVicino(x, z) + balza(x, z), terrenoVicino); if (liscia) return h;
  const d = dalSentiero(x, z, MEZZO); if (d < 11) { const k = (1 - liscio(2, 11, d)) * liscio(44, 62, lungo(x, z)); if (k > 0) h = mescola(h, terrenoScavato(MEZZO.x, MEZZO.z, true), k); } // il sentiero non pende di lato
  return h;
}
interface Piana { x: number; z: number; r: number; h: number; mostro?: string }
/** Radure, piazze dei covi, punti delle Pietre e luoghi aggiunti dopo la valle vicina. */
const PIANE: Piana[] = (() => { const vecchi = [...BRANCHI_VICINI, ...PIETRE_VICINE], nuovo = (p: { x: number; z: number }) => !vecchi.some((v) => lungo(v.x - p.x, v.z - p.z) < 1), l: Piana[] = [...lumeria.branchi.filter(nuovo).map((b) => ({ x: b.x, z: b.z, r: b.raggio + (b.unico ? 2 : 0), h: 0, mostro: b.mostro })), ...lumeria.covi.map((c) => ({ x: c.x, z: c.z, r: c.raggio, h: 0, mostro: c.mostri[0] })), ...lumeria.pietre.filter(nuovo).map((p) => ({ ...p, r: 8, h: 0 })), ...lumeria.luoghi.filter((q) => q.piana).map((q) => ({ x: q.x, z: q.z, r: q.piana!, h: 0 }))];
  for (const p of l) { for (let k = 0; k < 8; k++) p.h += terrenoScavato(p.x + Math.cos(k * 0.785) * p.r * 0.6, p.z + Math.sin(k * 0.785) * p.r * 0.6) / 8; }
  for (let g = 0; g < 3; g++) for (const p of l) for (const q of l) if (p !== q && q.r > p.r && lungo(p.x - q.x, p.z - q.z) < p.r + q.r + 5) p.h = q.h; return l; })();
const PIANE_Q = new Map<number, Piana[]>(), NIENTE: Piana[] = [];
for (const p of PIANE) for (let i = Math.floor((p.x - p.r - 16) / 32); i <= Math.floor((p.x + p.r + 16) / 32); i++) for (let j = Math.floor((p.z - p.r - 16) / 32); j <= Math.floor((p.z + p.r + 16) / 32); j++) { const k = i * 4096 + j, l = PIANE_Q.get(k); if (l) l.push(p); else PIANE_Q.set(k, [p]); }
const pianeQui = (x: number, z: number) => PIANE_Q.get(Math.floor(x / 32) * 4096 + Math.floor(z / 32)) ?? NIENTE;

export function altezzaTerreno(x: number, z: number): number {
  const l = pianeQui(x, z), q = quadro(x, z); if (!l.length && !q.conche.length && !q.tratti.length && Math.max(Math.abs(x), Math.abs(z)) < 190) return terrenoVicino(x, z); // la valle vicina non cambia
  let h = terrenoScavato(x, z);
  if (l.length) { let w = 0, s = 0, m = 0; for (const p of l) { const d = lungo(x - p.x, z - p.z) - p.r; if (d > 15) continue; const k = 1 - liscio(0, 15, d), e = k / (Math.max(0, d) + 0.6) ** 3; w = Math.max(w, k); s += e; m += e * p.h; } if (s > 0) h = mescola(h, m / s + (h - m / s) * 0.13, w); if (x > 45 && x < 99 && z > -92 && z < -55) h = LETTO.argine(x, dalRuscello(x, z), h); }
  if (x > 270 && z < -280) for (const [a, b, r, a2] of TUMULI) { const e = ((x - a) ** 2 + (z - b) ** 2) / (r * r); if (e < 1) h += a2 * (r > 15 ? (1 - e) ** 1.5 : (1 - e) * liscio(1, 0.8, e)); }
  { const u0 = x - CRIPTA.x, v0 = z - CRIPTA.z; if (Math.abs(u0) < 9 && Math.abs(v0) < 9) { const u = (u0 + v0) * 0.7071, v = (v0 - u0) * 0.7071; h += 1.15 * Math.exp(-(((Math.abs(u) - 4.9) / 1.35) ** 2)) * liscio(4.4, 1.2, v); } } // la terra è salita contro i fianchi della porta
  if (x < -330 && Math.abs(z) < 130) { const d = dalLago(x, z); if (d < 12) { h = mescola(LAGO.quota + 0.16, h, liscio(0.5, 12, d)); if (d < 0.5) h -= 3.2 * (1 - liscio(-9, 0.5, d)); const u = x - LAGO.isola.x, w = z - LAGO.isola.z, a = Math.atan2(w, u), i = lungo(u, w) / (LAGO.isola.r * (1 + 0.20 * Math.sin(a * 2 + 0.7) + 0.13 * Math.sin(a * 3 + 2) + 0.06 * Math.sin(a * 7))) + (rumore(x * 0.35 + 3, z * 0.35) - 0.5) * 0.16; if (i < 1.35) h = Math.max(h, mescola(LAGO.quota + 3, LAGO.quota - 3, liscio(0.2, 1.35, i))); } }
  return h;
}

/** Quota per la maglia larga del terreno: sotto i salti del ruscello scende di più, perché lì il letto vero è disegnato fitto a parte (client, mondo/letto.ts). */
export const altezzaMaglia = (x: number, z: number) => altezzaTerreno(x, z) - LETTO.sotto(x, dalRuscello(x, z));
/** Fuori dalla mappa il terreno continua: resta alto per una decina di metri (il colle ha uno spessore), poi scende e risale in un giro di colli azzurri. Al confine coincide con `altezzaTerreno`. */
export function altezzaFuori(x: number, z: number): number {
  const L = lumeria.lato / 2, cx = Math.min(L, Math.max(-L, x)), cz = Math.min(L, Math.max(-L, z)), d = lungo(x - cx, z - cz), h = altezzaTerreno(cx, cz); if (d <= 0) return h;
  const meta = Math.min(h - 16, 14), k = liscio(10, 78, d + 9 * (rumore(x * 0.05 + 7, z * 0.05) - 0.5) * liscio(0, 12, d)), n = rumore(x * 0.011 + 2, z * 0.011);
  return mescola(h + (rumore(x * 0.09, z * 0.09 + 3) - 0.5) * 3 * liscio(0, 14, d), meta, k) + liscio(170, 430, d) * Math.max(62 + 26 * n, h - meta + 8 + 22 * n); // in fondo un giro di colli: anche dalla cima del bordo il mondo non finisce
}

/** Come si posa un oggetto: quota della base e verso l'alto. */
export interface Posato { x: number; y: number; z: number; nx: number; ny: number; nz: number }
/** Posa un oggetto largo `r` sul terreno vero: si inclina col pendio (`segue` 0..1) e scende finché nessun punto della base resta sospeso. */
export const appoggio = (x: number, z: number, r: number, segue: number, affonda = 0): Posato => appoggioSu(altezzaTerreno, x, z, r, segue, affonda);
function appoggioSu(altezzaTerreno: (x: number, z: number) => number, x: number, z: number, r: number, segue: number, affonda = 0): Posato {
  const h0 = altezzaTerreno(x, z), n = 16, q: number[] = []; let gx = 0, gz = 0;
  for (let k = 0; k < n; k++) { const a = k * 2 * Math.PI / n, c = Math.cos(a), s = Math.sin(a), h = altezzaTerreno(x + c * r, z + s * r) - h0; q.push(h, altezzaTerreno(x + c * r * 0.55, z + s * r * 0.55) - h0); gx += h * c; gz += h * s; }
  gx *= 2 * segue / (n * r); gz *= 2 * segue / (n * r); let giu = 0;
  for (let k = 0; k < n; k++) { const a = k * 2 * Math.PI / n, p = gx * Math.cos(a) * r + gz * Math.sin(a) * r; giu = Math.min(giu, q[k * 2] - p, q[k * 2 + 1] - p * 0.55); }
  const l = lungo(gx, 1, gz); return { x, y: h0 + giu - affonda, z, nx: -gx / l, ny: 1 / l, nz: -gz / l };
}
/** Raggio della base, quanto segue il pendio e quanto affonda, per ogni cosa posata nella valle. Il client e le prove usano solo queste. */
export const BASI = { albero: (s: number) => [0.8 * s, 0, 0.04] as const, masso: (s: number) => [0.95 * s, 0.5, 0.05 + 0.19 * s + 0.16 * Math.max(0, s - 1)] as const, cespuglio: (s: number) => [0.7 * s, 0.85, 0.06 + 0.12 * s] as const, ciuffo: (s: number) => [0.18 * s, 0.4, 0.06] as const, canna: (s: number) => [0.14 * s, 0, 0.1] as const };
const DRITTI = /stendardo|insegna|lanterna|segnavia|colonna|tettoia|bancarella|pozzo|muretto|paletto|monolite|guglia_nera|manichino|cedro_nero|tenda/;
export function baseOggetto(p: { m: string; s?: number; y?: number }): readonly [number, number, number] | null {
  if (/portale|forgia|ponte|casa|padiglione|rovina_arco|torre|solco|porta_cripta/.test(p.m)) return null; // hanno le fondamenta
  const r = ({ staccionata: 1.05, staccionata_rotta: 1.2, tronco_caduto: 2.4, tana: 4.6, albero_secco: 0.8, ossa: 1.1, monolite: 0.9, monolite_b: 0.9, lastra: 1.3, guglia_nera: 1.9, falo: 0.8, manichino: 0.3, cova: 0.55, tenda: 2, tenda_giu: 2, colonna_giu: 2.2, cedro_nero: 2.6, bancarella: 2.4, carretto: 1.2, pozzo: 1, muretto: 2, rovina_blocchi: 1.4 } as Record<string, number>)[p.m] ?? 0.6; return [r * (p.s ?? 1), DRITTI.test(p.m) && p.m !== 'colonna_giu' ? 0 : 1, 0.03 - (p.y ?? 0)];
}

/** Distanza da un ostacolo con spigoli veri (0 dentro). Serve alle ombre di contatto sul terreno e a non piantare alberi nelle case. */
function distanzaPosa(p: { x: number; z: number; giro: number }, mx: number, mz: number, x: number, z: number): number {
  const a = p.giro * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), dx = x - p.x, dz = z - p.z, u = c * dx - s * dz, v = s * dx + c * dz; return lungo(Math.max(0, Math.abs(u) - mx), Math.max(0, Math.abs(v) - mz));
}
const GRANDI: [{ x: number; z: number; giro: number }, number, number][] = [[FORGIA, 5.5 * FORGIA.s, 4.3 * FORGIA.s], [PORTALE, 7, 1.6], ...POSE.filter((p) => /casa|padiglione|bancarella|pozzo|carretto/.test(p.m)).map((p): [typeof p, number, number] => [p, ...(({ casa_alta: [5.8, 5.1], padiglione: [5.2, 4.2], casa_bassa: [4.5, 3.3], bancarella: [2.4, 1.6], pozzo: [0.9, 0.9], carretto: [1.1, 0.7] } as Record<string, [number, number]>)[p.m])])];

const CASSE = GRANDI.map(([q, mx, mz]) => ({ x: q.x, z: q.z, c: Math.cos(q.giro * Math.PI / 180), s: Math.sin(q.giro * Math.PI / 180), mx, mz, l: lungo(mx, mz) }));
/** Quanto terreno è piazza: 1 al centro, 0 nel prato. */
export function piazza(x: number, z: number): number { const a = lungo(x - 1.6, (z + 0.5) / 1.12); return 1 - liscio(10.5, 18, a + (rumore(x * 0.17, z * 0.17) - 0.5) * 9); }

/** Il suolo della valle vicina, com'è nato (le sue piante dipendono da questo). */
function pesiVicini(x: number, z: number): [number, number, number, number] {
  const n = rumore(x * 0.21 + 3, z * 0.21) * 0.6 + rumore(x * 0.6, z * 0.6 + 9) * 0.4; let p = piazza(x, z);
  p = Math.max(p, stradaVicina(x + (rumore(x * 0.33, z * 0.33 + 5) - 0.5) * 2.4, z + (rumore(x * 0.33 + 9, z * 0.33) - 0.5) * 2) * (0.75 + 0.5 * n)); let e = 1 - Math.min(1, p);
  // chiazze d'erba dentro la piazza, larghe e sfrangiate: tutto il lato sinistro fino in primo piano, il recinto, i piedi delle case (come nella bozza)
  const gob = (cx: number, cz: number, rx: number, rz: number, f: number) => f * Math.exp(-(((x - cx) / rx) ** 2) - ((z - cz) / rz) ** 2);
  const zona = Math.max(gob(-9.2, 3.8, 7.6, 7.5, 1.12), gob(-6.4, 0.4, 4.6, 2.6, 0.9), gob(-10, -13, 7, 4.5, 1), gob(-4.5, -20.5, 6, 3, 0.75), gob(10.5, -9.2, 4.4, 3.6, 0.85), gob(5.2, 1.4, 2.4, 1.7, 0.55), gob(12, -19.5, 5, 2.4, 0.85), gob(9, 11, 6, 4, 0.7), gob(-3, 15, 6, 4, 0.6));
  const c = rumore(x * 0.30 + 3, z * 0.46) * 0.50 + rumore(x * 0.85, z * 1.15 + 9) * 0.32 + rumore(x * 2.1 + 5, z * 2.4) * 0.18;
  e = Math.max(e, liscio(-0.10, 0.62, zona * 0.80 + c - 0.84) * 0.96); e = Math.max(e, liscio(0.72, 0.90, c) * 0.5, 0.26 * liscio(0.52, 0.66, c), 0.78 * liscio(0.72, 0.86, rumore(x * 1.25 + 31, z * 1.25)) * liscio(0.42, 0.58, rumore(x * 0.17 + 8, z * 0.17)));
  if (p <= 0) { const k = lungo(x, z + 6); if (k > 40) e *= 1 - 0.8 * liscio(0.60, 0.76, rumore(x * 0.085 + 40, z * 0.085) * 0.62 + rumore(x * 0.36, z * 0.36 + 7) * 0.38) * liscio(40, 60, k); } // terra nuda a chiazze sui pendii
  let o = 1, l = 0; const vicino = Math.abs(x) < 45 && z > -65 && z < 45;
  if (vicino) { for (const [q, mx, mz] of GRANDI) { const d = distanzaPosa(q, mx, mz, x, z); if (q !== PORTALE) o = Math.min(o, 0.34 + 0.66 * liscio(0, 2.2, d)); if (d > 0 && d < 1.6 && q !== PORTALE) e = Math.max(e, liscio(1.5, 0.2, d) * liscio(0.3, 0.6, n) * 0.8); }
    const da = lungo(x - ALBERO_GIGANTE.x, z - ALBERO_GIGANTE.z); o = Math.min(o, 0.45 + 0.55 * liscio(1, 5.5, da)); l = 1 - liscio(1.2, 2.4, distanzaPosa(PORTALE, 6.3, 0.5, x, z)) ; if (l > 0.3) e *= 0.3; }
  // valle: rive di ghiaia, lastricato della rovina, terra battuta dove girano i branchi
  const ra = dalRuscello(x, z); if (ra < 6) e *= liscio(1.9, 4.2, ra + (n - 0.5) * 2.4);
  const ro = lungo(x - ROVINA.x, z - ROVINA.z); if (ro < 11) { l = Math.max(l, (1 - liscio(4.2, 7.2, ro + (n - 0.5) * 4)) * 0.95); e *= liscio(3.5, 8, ro + (n - 0.5) * 5); for (const p of POSE) if (p.g === 'rovina') o = Math.min(o, 0.5 + 0.5 * liscio(0.2, 1.8, lungo(p.x - x, p.z - z))); }
  for (const b of BRANCHI_VICINI) { const d = lungo(x - b.x, z - b.z); if (d < b.raggio) e *= 1 - 0.85 * liscio(0.52, 0.74, n) * liscio(b.raggio, b.raggio * 0.5, d); }
  // davanti alle tane: terra calpestata che si allarga verso il centro della radura
  for (const t of TANE) { const g = t.giro * Math.PI / 180, dx = x - t.x, dz = z - t.z, u = Math.cos(g) * dx - Math.sin(g) * dz, v = Math.sin(g) * dx + Math.cos(g) * dz; if (Math.abs(u) > 16 || v < -5 || v > 26) continue; const largo = v < 9 ? 5.2 + 0.25 * v : 7.4 - 0.33 * (v - 9), k = 1 - liscio(largo * 0.55, largo * 1.15, Math.abs(u + Math.sin(v * 0.35) * 1.4) + (n - 0.5) * 5.5); e *= 1 - 0.97 * k * liscio(26, 14, v); }
  for (const t of TANE) { const g = t.giro * Math.PI / 180, dx = x - t.x, dz = z - t.z, u = (Math.cos(g) * dx - Math.sin(g) * dz) / t.s, v = (Math.sin(g) * dx + Math.cos(g) * dz) / t.s; if (Math.abs(u) < 5 && v < 4 && v > -6) o *= 1 - 0.97 * liscio(2.6, 1.5, Math.abs(u)) * liscio(2.4, 0.3, v); } // dentro la bocca non arriva luce
  const fa = lungo(x - FANGO.x, z - FANGO.z); if (fa < 12) { const k = 1 - liscio(4.5, 11, fa + (n - 0.5) * 6); e *= 1 - k; o *= 1 - 0.55 * k; }
  let fiori = 0.22 * liscio(0.5, 0.75, n); for (const b of BRANCHI_VICINI) if (b.mostro.startsWith('volpe')) fiori = Math.max(fiori, liscio(b.raggio + 5, b.raggio - 5, lungo(x - b.x, z - b.z)) * liscio(0.30, 0.62, n));
  if (lungo(x, z + 6) > 34) fiori = Math.max(fiori, 0.16) * (1 - liscio(0.55, 0.95, fitto(x, z)) * liscio(0.35, 0.6, rumore(x * 0.13 + 40, z * 0.13))); // sotto il bosco fitto niente fiori: foglie secche
  return [Math.min(1, e), l, o, fiori];
}

const POSE_LIBERE = POSE.filter((p) => p.g === 'campi' || p.m === 'segnavia');
const libero = (x: number, z: number, r: number) => {
  if (lungo(x, z + 6) < 24 || stradaVicina(x, z) > 0.02 || bordoVicino(x, z) < 3 || dalRuscello(x, z) < 3 + r || lungo(x - ROVINA.x, z - ROVINA.z) < 8 + r) return false;
  for (const p of POSE_LIBERE) if ((p.g === 'campi' && lungo(p.x - x, p.z - z) < (p.m === 'tana' ? 9 : p.m === 'ossa' || p.m === 'albero_secco' ? 1.6 : r < 0.5 ? 1.6 : 5) + r) || (p.m === 'segnavia' && lungo(p.x - x, p.z - z) < 4 + r)) return false;
  if (r > 1.9 && (stradaVicina(x + 4, z) > 0.02 || stradaVicina(x - 4, z) > 0.02 || lungo(x - PONTE.x, z - PONTE.z) < 8)) return false;
  for (let k = 0; k < CASSE.length; k++) { const g = CASSE[k], dx = x - g.x, dz = z - g.z; if (dx * dx + dz * dz < (g.l + r + 2) ** 2 && lungo(Math.max(0, Math.abs(g.c * dx - g.s * dz) - g.mx), Math.max(0, Math.abs(g.s * dx + g.c * dz) - g.mz)) < r + 2) return false; }
  if (r === 2.2 && lungo(terrenoVicino(x + 1.3, z) - terrenoVicino(x - 1.3, z), terrenoVicino(x, z + 1.3) - terrenoVicino(x, z - 1.3)) > 2.6 * 0.5) return false; // niente alberi sulle scarpate: le radici resterebbero all'aria
  for (let k = 0; k < PIEDI_VICINI.length; k++) { const g = PIEDI_VICINI[k], a = g[0] - x, b = g[1] - z, m = g[2] + r * 0.5; if (a * a + b * b < m * m) return false; }
  return true;
};
/** Quanto è fitto il bosco: radure larghe dove stanno i mostri, alberi ai bordi e attorno al Borgo. */
const fitto = (x: number, z: number) => { let f = liscio(0.50, 0.58, rumore(x * 0.034 + 5, z * 0.034 + 2)) * 1.1 + liscio(60, 12, bordoVicino(x, z)) * 0.6 + 0.04 + 0.75 * liscio(34, 46, lungo(x, z + 6)) * liscio(86, 66, lungo(x, z + 6)) + 0.45 * liscio(44, 80, Math.abs(x - centroStrada(z))) * liscio(-40, -80, z); for (const b of BRANCHI_VICINI) { const d = lungo(x - b.x, z - b.z); f = f * (0.06 + 0.94 * liscio(b.raggio - 2, b.raggio + 8, d)) + 0.5 * liscio(b.raggio + 2, b.raggio + 8, d) * liscio(b.raggio + 24, b.raggio + 12, d); } return f; };

/** Alberi, massi, cespugli: calcolati una volta sola, uguali per client e simulazione, e solo quando qualcuno li chiede. Farli nascere appena il file si apre costa due secondi: il server non ne aspetta nemmeno uno
    e gli bastano alberi e massi (`corpi`); erba, felci e cespugli non fermano nessuno e li chiede solo chi disegna (`naturaIntera`). */
type Natura = ReturnType<typeof natura>;
const unaVolta = <T>(f: () => T) => { let v: T | undefined; return () => (v ??= f()); };
const vicina = (solo: boolean) => { const NATURA_VICINA = natura(libero, (x, z) => dalRuscello(x, z) > 5 && lungo(x - ROVINA.x, z - ROVINA.z) > 12 && lungo(x - PONTE.x, z - PONTE.z) > 8 && (z > -50 || Math.abs(x - centroStrada(z)) > 7.5) && !POSE.some((p) => p.m === 'segnavia' && lungo(p.x - x, p.z - z) < 5), BRANCHI_VICINI, fitto, LATO_VICINO, (x, z) => pesiVicini(x, z)[0], solo);
// i massi grandi non stanno in bilico sulle scarpate: sarebbero già rotolati giù
NATURA_VICINA.massi = NATURA_VICINA.massi.filter((m) => { const e = m.s * 0.9; if (TANE.some((t) => { const g = t.giro * Math.PI / 180; return lungo(m.x - t.x + Math.sin(g) * 8, m.z - t.z + Math.cos(g) * 8) < 10; })) return true; // gli spuntoni del dosso sono roccia viva
  if (m.s >= 0.6 && terrenoVicino(m.x, m.z) - appoggioSu(terrenoVicino, m.x, m.z, ...BASI.masso(m.s)).y > 0.48 * m.s) return false; return m.s < 0.6 || bordoVicino(m.x, m.z) < 40 || lungo(terrenoVicino(m.x + e, m.z) - terrenoVicino(m.x - e, m.z), terrenoVicino(m.x, m.z + e) - terrenoVicino(m.x, m.z - e)) / (2 * e) < 0.5; });
for (const k of ['alberi', 'massi'] as const) (NATURA_VICINA[k] as { x: number; z: number; s: number }[]) = NATURA_VICINA[k].filter((o) => sgombro(o, (k === 'alberi' ? 1.8 : 0.95) * o.s));
return NATURA_VICINA; };

/** Suolo in un punto: [erba, lastre, luce di contatto, fiori], tutti 0..1. */
export function pesiSuolo(x: number, z: number): [number, number, number, number] {
  const p = pesiVicini(x, z), l = pianeQui(x, z), q = quadro(x, z), fuori = Math.max(Math.abs(x), Math.abs(z)) > 190; if (!l.length && !q.conche.length && !q.tratti.length && !fuori) return p;
  const n = rumore(x * 0.21 + 3, z * 0.21) * 0.6 + rumore(x * 0.6, z * 0.6 + 9) * 0.4, s = q.tratti.length ? sentiero(x + (rumore(x * 0.33, z * 0.33 + 5) - 0.5) * 2.4, z + (rumore(x * 0.33 + 9, z * 0.33) - 0.5) * 2) * liscio(30, 46, lungo(x, z)) : 0; if (s > 0) { p[0] *= 1 - Math.min(1, s * (0.75 + 0.5 * n)); p[3] *= 1 - s; }
  for (const b of l) if (b.mostro) { const d = lungo(x - b.x, z - b.z); if (d < b.r) p[0] *= 1 - 0.8 * liscio(0.5, 0.72, n) * liscio(b.r, b.r * 0.5, d); if (b.mostro.startsWith('volpe')) p[3] = Math.max(p[3], liscio(b.r + 5, b.r - 5, d) * liscio(0.3, 0.62, n)); }
  if (!q.conche.length) return p; const d = fuoriConca(x, z), z0 = zonaDi(x, z).id; if (d > -2 && d < 11) p[0] *= 1 - 0.96 * liscio(-1.5, 1, d) * liscio(11, 7, d) * liscio(-3, 1, oltreBalza(x, z)); // la parete è roccia e terra; dentro la valle vicina lì non c'è parete
  if (z0 === 'braci') { const k = liscio(14, -2, d); p[0] *= 1 - k * (0.97 - 0.25 * liscio(0.62, 0.8, n)); p[3] *= 1 - k; } else if (z0 === 'cedrombra') { const k = liscio(20, 0, d); p[0] *= 1 - k * (0.35 + 0.5 * liscio(0.4, 0.62, rumore(x * 0.13 + 40, z * 0.13))); p[3] *= 1 - 0.9 * k; } else if (z0 === 'tumuli' || z0 === 'cripta') p[3] *= 0.2;
  // il viale della Cripta: lastre consumate che si perdono nella terra, erba tra i giunti e sui bordi
  if (z0 === 'cripta') { const u0 = x - CRIPTA.x, v0 = z - CRIPTA.z, u = (u0 + v0) * 0.7071, v = (v0 - u0) * 0.7071; if (Math.abs(u) < 8 && v > 0 && v < 26) { const b = Math.abs(u) + (rumore(x * 0.9 + 7, z * 0.9) - 0.5) * 2.2, resta = liscio(0.34, 0.50, rumore(x * 0.33 + 50, z * 0.33) + 0.34 - v * 0.017); p[1] = Math.max(p[1], liscio(2.7, 1.9, b) * resta); p[0] = Math.max(p[0] * liscio(1.6, 3.4, b), 0.85 * liscio(2.0, 2.9, b) * liscio(5.6, 3.8, b)); } }
  if (Math.abs(x - CAMPO.x) < 14 && Math.abs(z - CAMPO.z) < 14) p[0] *= liscio(7, 13, lungo(x - CAMPO.x, z - CAMPO.z) + (n - 0.5) * 6);
  const r = Math.max(dalLago(x, z), 11.5 - lungo(x - LAGO.isola.x, z - LAGO.isola.z)); if (r < 7) { p[0] *= liscio(1.6, 5.5, r + (n - 0.5) * 3); p[3] *= liscio(2, 6, r); } return p;
}

/** Vero se lì c'è un oggetto dei luoghi nuovi. */
const COSE_TERRE = POSE_TERRE.map((p) => ({ x: p.x, z: p.z, solco: p.m === 'solco', m: p.m === 'solco' ? 1.5 : /cedro|porta|torre|tenda|tettoia|arco|colonna_giu/.test(p.m) ? 3.4 : 1.1 }));
const cosaVicina = (x: number, z: number, r: number) => { for (let k = 0; k < COSE_TERRE.length; k++) { const p = COSE_TERRE[k], a = p.x - x, b = p.z - z, m = p.m + r; if (a * a < m * m && Math.abs(b) < (p.solco ? 7 : m)) return true; } return false; };
/** Chi ha un mestiere si vede da lontano insieme alla cosa che lavora: niente alberi né cespugli in mezzo. [da x, z, a x, z, mezza larghezza] */
const VISTE = [[-56, -196, -84, -207, 6], [-336, -32, -362, -18, 6]] as const;
const inVista = (x: number, z: number, r: number) => VISTE.some(([a, b, c, d, w]) => { const u = c - a, v = d - b, t = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v))); return lungo(x - a - u * t, z - b - v * t) < w + r; });
/** Quello che le terre nuove tolgono alla valle vicina: piante sui sentieri, nelle radure, sulla balza e nei passi. */
const sgombro = (o: { x: number; z: number; s: number }, r: number) => { for (const p of pianeQui(o.x, o.z)) if (lungo(o.x - p.x, o.z - p.z) < p.r * (r > 0.5 ? 1 : 0.8) + r) return false; if (dalSentiero(o.x, o.z) < 3 + r || cosaVicina(o.x, o.z, r) || (r > 0.18 && inVista(o.x, o.z, 0))) return false; if (r > 0.5 && balza(o.x, o.z) > 0 && balza(o.x, o.z) < 8) return false; const d = fuoriConca(o.x, o.z); return d > (r > 0.5 ? 9 : 5) && (d > 40 && (oltreBalza(o.x, o.z) < -5 || oltreBalza(o.x, o.z) > 10) || !storto(altezzaTerreno, o.x, o.z)); };
/** Le terre nuove: con `solo` nascono soltanto alberi e massi, gli stessi di quando nasce tutto. */
const nuova = (solo: boolean) => { const NATURA_NUOVA = naturaTerre(altezzaTerreno, (x, z) => { let d = 99; for (const p of pianeQui(x, z)) d = Math.min(d, lungo(x - p.x, z - p.z) - p.r); return d; }, pesiSuolo, solo);
for (const k of ['alberi', 'massi', 'cespugli', 'felci', 'ciuffi'] as const) (NATURA_NUOVA[k] as { x: number; z: number; s: number }[]) = (NATURA_NUOVA[k] as { x: number; z: number; s: number }[]).filter((o) => !cosaVicina(o.x, o.z, k === 'alberi' ? 1.6 : 0.6 * o.s) && !(/alberi|cespugli/.test(k) && inVista(o.x, o.z, 0)));
// prati: fiori ed erba alta crescono a gruppi, ai bordi delle radure e lungo le strade, mai sparsi a uno a uno
{ const g = casoDi(11, 4, 63), L = NATURA_NUOVA; for (let i = 0, n = 0; i < 900 && n < 95; i++) { const x = (g() - 0.5) * 380, z = (g() - 0.5) * 380, giro = g() * 360, lungoM = 1.6 + g() * 1.6, c = Math.cos(giro), s = Math.sin(giro); if (lungo(x, z + 6) < 40 || dalRuscello(x, z) < 6 || strada(x, z) > 0 || fuoriConca(x, z) < 6 || oltreBalza(x, z) > -8 || pesiSuolo(x, z)[0] < 0.7 || pianeQui(x, z).some((p) => lungo(p.x - x, p.z - z) < p.r * 0.75)) continue; n++;
  for (let k = 0; k < 16; k++) { const a = g() * 6.283, d = Math.sqrt(g()), u = Math.cos(a) * d * lungoM, v = Math.sin(a) * d * 0.9, px = x + u * c + v * s, pz = z - u * s + v * c; if (pesiSuolo(px, pz)[0] > 0.55 && !storto(altezzaTerreno, px, pz)) L.ciuffi.push({ x: px, z: pz, giro: g() * 360, s: 0.85 + g() * 0.5 }); } if (g() < 0.45) L.cespugli.push({ x: x + s * 1.5, z: z + c * 1.5, giro, s: 0.45 + g() * 0.35 }); } }
// sassi e canne dove ci si ferma davanti al lago
{ const g = casoDi(2, 9, 17), L = NATURA_NUOVA; for (const [z0, quanti] of [[-31, 26], [-14.5, 20], [-25, 9]] as const) for (let k = 0; k < quanti; k++) { const z = z0 + (g() - 0.5) * 5.5; let x = -330; while (dalLago(x, z) > 0.3 && x > -400) x -= 0.4; L.canne.push({ x: x + (g() - 0.62) * 2.2, z, giro: g() * 360, s: 0.75 + g() * 0.55 }); }
  for (let k = 0; k < 17; k++) { const z = -23 + (g() - 0.5) * 26, r = 0.16 + g() * g() * 0.75; let x = -330; while (dalLago(x, z) > 0.2 && x > -400) x -= 0.4; L.massi.push({ m: r > 0.5 ? 'roccia_a' : g() < 0.5 ? 'roccia_b' : 'roccia_c', x: x + (g() - 0.45) * 3.4, z, giro: g() * 360, s: r }); } }
// la roccia da cui il Minatore cava il rame: uno sperone che spunta dal dosso, dietro la vena
NATURA_NUOVA.massi.push(...([['roccia_a', -83.6, -210, 40, 2.5], ['roccia_b', -88.4, -215.4, 200, 2.6], ['roccia_a', -79.6, -207.6, 110, 1.3], ['roccia_c', -78.8, -212.6, 300, 1.8], ['roccia_a', -86.2, -207.6, 80, 0.6], ['roccia_b', -80.6, -204.8, 15, 0.45]] as const).map(([m, x, z, giro, s]) => ({ m, x, z, giro, s })));
return NATURA_NUOVA; };
// i salti del ruscello: su ogni orlo una fila rotta di sassi, ai lati i massi che reggono la sponda, erba e canne solo dove l'acqua è ferma
// Vale anche quando nascono solo alberi e massi: chi cammina deve trovare gli stessi sassi che si vedono.
const orliDeiSalti = (NATURA_VICINA: Natura, NATURA_NUOVA: Natura) => { const g = casoDi(3, 7, 40), R = ['roccia_a', 'roccia_b', 'roccia_c'] as const, N = NATURA_VICINA, L = NATURA_NUOVA, cade = (o: { x: number; z: number }) => dalRuscello(o.x, o.z) < 3.1 && SALTI.some((s) => { const t = (o.x - s.x) * s.verso; return t > -0.9 && t < 1.5; });
  N.canne = N.canne.filter((o) => !cade(o)); N.massi = N.massi.filter((o) => !cade(o)); N.ciuffi = N.ciuffi.filter((o) => !cade(o)); N.cespugli = N.cespugli.filter((o) => !cade(o));
  /** `y` = quota del cuore del sasso, `su` = quanto sporge sopra di essa */
  const metti = (x: number, a: number, s: number, y: number, su: number) => L.massi.push({ m: R[Math.floor(g() * 2.4)], x, z: centroRuscello(x) + a, giro: g() * 360, s, y: Math.min(y, altezzaTerreno(x, centroRuscello(x) + a) + 0.7 * su), sy: su / 0.8, px: (g() - 0.5) * 0.3, pz: (g() - 0.5) * 0.3 });
  for (const s of SALTI) { const d = s.sopra - s.sotto; if (d < 0.3) continue;
    for (const lt of [-1, 1]) { const x = s.x + s.verso * (g() * 0.6 - 0.1), m = 0.46 + d * 0.26 + g() * 0.30; metti(x, lt * (1.85 + m * 0.5 + g() * 0.3), m, Math.max(s.sotto + d * 0.35, s.sopra - m * 0.55), Math.min(m * 1.05, d * 0.65 + 0.12 + g() * 0.3)); // reggono la sponda ai lati della caduta
      for (let k = 0, n = 1 + Math.floor(g() * 2.5); k < n; k++) { const t = s.w + 0.3 + g() * 1.3, r = 0.2 + g() * 0.32, a = lt * (1.45 + g() * 1.1); metti(s.x + s.verso * t, a, r, altezzaTerreno(s.x + s.verso * t, centroRuscello(s.x + s.verso * t) + a) + r * 0.1, r * 0.85); } }
    for (let k = 0, n = 1 + Math.floor(g() * 2.4); k < n; k++) { const r = 0.24 + g() * 0.24; metti(s.x + s.verso * (g() * 0.3 - 0.08), (g() - 0.5) * 2.9, r, s.sopra - 0.24, 0.26 + g() * 0.22); } // spezzano il velo d'acqua
    if (g() < 0.7) { const r = 0.2 + g() * 0.26; metti(s.x + s.verso * (s.w + 0.5 + g() * 0.6), (g() - 0.5) * 2.2, r, s.sotto - 0.25, 0.22 + g() * 0.22); }
    for (let c = 0; c < 2; c++) { const lt = g() > 0.5 ? 1 : -1, x0 = s.x - s.verso * (0.5 + g() * 1.6), a0 = 2.7 + g() * 0.7; for (let k = 0; k < 8; k++) { const x = x0 + (g() - 0.5) * 1.6; L.ciuffi.push({ x, z: centroRuscello(x) + lt * (a0 + g() * 1.1), giro: g() * 360, s: 0.7 + g() * 0.5 }); } } if (g() < 0.4) { const x = s.x - s.verso * (1 + g()), lt = g() > 0.5 ? 1 : -1; L.cespugli.push({ x, z: centroRuscello(x) + lt * (3.6 + g() * 0.6), giro: g() * 360, s: 0.5 + g() * 0.4 }); } } };
const intera = unaVolta(() => {
const NATURA_VICINA = vicina(false), NATURA_NUOVA = nuova(false);
// niente erba alta sugli spigoli del terreno: lì la griglia disegnata taglia la curva e il ciuffo resterebbe a mezz'aria
NATURA_VICINA.ciuffi = NATURA_VICINA.ciuffi.filter((c) => { const h = terrenoVicino(c.x, c.z); return Math.max(h - (terrenoVicino(c.x + 1, c.z) + terrenoVicino(c.x - 1, c.z)) / 2, h - (terrenoVicino(c.x, c.z + 1) + terrenoVicino(c.x, c.z - 1)) / 2, (terrenoVicino(c.x + 1, c.z) + terrenoVicino(c.x - 1, c.z)) / 2 - h, (terrenoVicino(c.x, c.z + 1) + terrenoVicino(c.x, c.z - 1)) / 2 - h) < 0.13; });
{ const N = NATURA_VICINA; N.fondo = N.fondo.filter((o) => sgombro(o, 1.8 * o.s)); for (const k of ['cespugli', 'felci', 'ciuffi', 'canne'] as const) N[k] = N[k].filter((o) => sgombro(o, 0.4 * o.s)); }
orliDeiSalti(NATURA_VICINA, NATURA_NUOVA);
// l'erba alta non finisce di colpo: i ciuffi sul bordo di una macchia sono più bassi di quelli in mezzo
for (const N of [NATURA_VICINA, NATURA_NUOVA]) { const q = new Map<number, { x: number; z: number }[]>(), ch = (x: number, z: number) => Math.floor(x / 2.6) * 4096 + Math.floor(z / 2.6); for (const c of N.ciuffi) { const k = ch(c.x, c.z), l = q.get(k); if (l) l.push(c); else q.set(k, [c]); }
  for (const c of N.ciuffi) { let v = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const o of q.get(ch(c.x + a * 2.6, c.z + b * 2.6)) ?? []) if (lungo(o.x - c.x, o.z - c.z) < 2.6) v++; c.s *= mescola(0.42, 1.05, liscio(2, 9, v)); } }
return { alberi: [...NATURA_VICINA.alberi, ...NATURA_NUOVA.alberi], massi: [...NATURA_VICINA.massi, ...NATURA_NUOVA.massi], canne: [...NATURA_VICINA.canne, ...NATURA_NUOVA.canne], cespugli: [...NATURA_VICINA.cespugli, ...NATURA_NUOVA.cespugli], fondo: [...NATURA_VICINA.fondo, ...NATURA_NUOVA.fondo], felci: [...NATURA_VICINA.felci, ...NATURA_NUOVA.felci], ciuffi: [...NATURA_VICINA.ciuffi, ...NATURA_NUOVA.ciuffi] };
});
let fatta = false; const naturaIntera = (): Natura => { const n = intera(); fatta = true; return n; };
/** Tutte le piante e i sassi: prima la valle vicina, poi le terre nuove. Nascono la prima volta che se ne legge un elenco. */
export const NATURA_LUMERIA = Object.defineProperties({}, Object.fromEntries((['alberi', 'massi', 'canne', 'cespugli', 'fondo', 'felci', 'ciuffi'] as const).map((k) => [k, { enumerable: true, get: () => naturaIntera()[k] }]))) as Natura;
/** Solo quello che ferma chi cammina: alberi e massi (tranne i sassolini). Un quinto del lavoro di tutto il resto. */
const corpi = (): Natura => { if (fatta) return intera(); const a = vicina(true), b = nuova(true); orliDeiSalti(a, b); return { ...b, alberi: [...a.alberi, ...b.alberi], massi: [...a.massi, ...b.massi] }; };
/** Ingombri di edifici e oggetti grandi. Nascono dalla disposizione, non si scrivono a mano. */
const ostacoliValle = unaVolta(() => { const ostacoliLumeria: Ostacolo[] = ostacoliDi(corpi(), POSE_TERRE);
{ const a = POSE_TERRE.find((p) => p.m === 'rovina_arco')!; for (const sx of [-1, 1]) ostacoliLumeria.push({ f: 'rett', ...puntoDi(a, sx * 2.65, 0), mx: 1.1, mz: 0.6, giro: a.giro * Math.PI / 180 }); }
// le balze di roccia si vedono ripide, ma di traverso si salirebbero lo stesso: una fila fitta di appoggi le chiude davvero
for (let x = -510; x <= 510; x += 2.5) for (let z = -510; z <= 510; z += 2.5) { const o = oltreBalza(x, z); if (o < 1) continue; const d = fuoriConca(x, z); if (d > 2 && (o < 6.5 || d < 5)) ostacoliLumeria.push({ f: 'cerchio', x, z, r: 1.9 }); }
// il lago: vicino a riva si cammina nell'acqua bassa, più in là è fondo
for (let k = 0; k < 64; k++) { const a = k * Math.PI / 32, c = Math.cos(a), s = Math.sin(a); let r = 30; while (dalLago(LAGO.x + c * r, LAGO.z + s * r) < -3) r += 0.5; ostacoliLumeria.push({ f: 'cerchio', x: LAGO.x + c * (r - 9), z: LAGO.z + s * (r - 9), r: 9 }); }
ostacoliLumeria.push(...PERSONE_BORGO.map((p): Ostacolo => ({ f: 'cerchio', x: p.x, z: p.z, r: CORPO_PERSONA }))); return ostacoliLumeria; });

/** Dove tra giocatori ci sono solo duelli: i cerchi delle zone tranquille. Non toccano mai quelli delle zone libere (valle.test.ts). */
const PRATI = ZONE.filter((z) => !z.libera).map(({ x, z, raggio }) => ({ x, z, raggio }));
// ---- le persone del Borgo: una lista sola, il client le disegna e la simulazione ne ricava i corpi
/** L'incudine nel sistema della forgia, quanto il fabbro ne sta lontano (il martello deve cadere sul ferro) e da che parte è girato: di tre quarti di schiena rispetto alla piazza, come nella bozza. */
const INCUDINE = { x: 3.95, z: 3.62 }, PASSO_INCUDINE = 0.86, VERSO_FABBRO = 2.3;
/** Dove lavora il fabbro: davanti all'incudine vera, girato verso di lei. */
export function postoFabbro(dir = VERSO_FABBRO) { const i = puntoDi(FORGIA, INCUDINE.x, INCUDINE.z); return { x: i.x - Math.sin(dir) * PASSO_INCUDINE, z: i.z - Math.cos(dir) * PASSO_INCUDINE, dir }; }
export interface PersonaBorgo { id: string; modello: string; x: number; z: number; dir: number; tinta?: string }
/** Quelle con cui si parla: il fabbro sta dove sta davvero l'incudine, anche se la forgia si sposta. */
const PNG_LUMERIA = lumeria.png.map((p) => (p.id === 'fabbro' ? { ...p, ...postoFabbro() } : p));
/** Tutte le persone davvero presenti: quelle della mappa e le comparse, che stanno nei POSTI_PERSONE o in un posto scritto nei dati. */
export const PERSONE_BORGO: PersonaBorgo[] = [...(PNG_LUMERIA as { id: string; x: number; z: number; dir: number; modello?: string; tinta?: string }[]).map((p) => ({ ...p, modello: p.modello ?? p.id })), ...(lumeria.comparse as { id: string; modello: string; x?: number; z?: number; dir?: number; tinta?: string }[]).map((c): PersonaBorgo => {
  const q = POSTI_PERSONE.find((o) => o.id === c.id), x = c.x ?? q?.x, z = c.z ?? q?.z; if (x === undefined || z === undefined) throw new Error('comparsa senza posto: ' + c.id);
  return { id: c.id, modello: c.modello, x, z, dir: c.dir ?? (q ? Math.atan2(q.guarda[0] - x, q.guarda[1] - z) : 0), tinta: c.tinta };
})];
/** Il corpo di una persona: l'eroe ci gira attorno, non ci passa dentro. */
export const CORPO_PERSONA = 0.32;

/** Se questa mappa esiste, senza farne nascere gli ostacoli: chi smista i collegamenti chiede solo questo. */
/** mappe che nascono una volta per ogni gruppo (o per ogni guerra) che entra, e poi spariscono */ export const istanza = (id: string) => id === MAPPA_CRIPTA || id === MAPPA_TORRI || id === MAPPA_CAMPO || id === MAPPA_SALA;
export const esisteMappa = (id: string) => id === lumeria.id || istanza(id);
export function caricaMappa(id: string): MappaSim {
  if (!esisteMappa(id)) throw new Error('mappa sconosciuta: ' + id);
  if (id === MAPPA_CRIPTA) return criptaChiusa();
  if (id === MAPPA_TORRI) return mappaTorri();
  if (id === MAPPA_CAMPO) return { ...mappaTorri(), sfida: true }; if (id === MAPPA_SALA) return mappaSala();   // delle Compagnie (docs/12): lo stesso campo delle Tre Torri con altre regole, e la sala
  return { ...lumeria, zone: ZONE, png: PNG_LUMERIA, altezza: altezzaLumeria, ostacoli: ostacoliValle(), principianti: PRATI };
}
export const DATI_LUMERIA = lumeria;
export { balze, type Balza } from './balze.ts';
