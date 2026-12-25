// Forma delle mappe: funzioni pure, usate uguali dal client (per disegnare) e dalla simulazione (per muovere).
import type { MappaSim, Ostacolo } from '@vaelora/protocol';
import { pratiDi } from '@vaelora/shared';
import lumeria from './valle_lumeria.json' with { type: 'json' };
import { natura, ostacoliDi, puntoDi, POSTI_PERSONE, POSE, PINNACOLI, PIEDI_GUGLIE, FORGIA, PORTALE, ALBERO_GIGANTE, RUSCELLO, centroRuscello, PONTE, ROVINA, TANE, varco } from './disposizione.ts';
export * from './disposizione.ts';

const mescola = (a: number, b: number, t: number) => a + (b - a) * t;
const liscio = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const caso = (ix: number, iz: number) => { let h = Math.imul(ix, 374761393) + Math.imul(iz, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Rumore liscio 0..1, uguale ovunque (niente Math.random). */
export function rumore(x: number, z: number): number {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  return mescola(mescola(caso(ix, iz), caso(ix + 1, iz), u), mescola(caso(ix, iz + 1), caso(ix + 1, iz + 1), u), v);
}

/** Quanto manca al bordo giocabile (metri). La usano tutti: montagne, mostri, nebbia, piante (lezione VE12). */
export const distanzaDalBordo = (x: number, z: number, lato = lumeria.lato) => lato / 2 - Math.max(Math.abs(x), Math.abs(z));

/** Dove passa il centro della strada alla quota z: dalla piazza piega verso il portale, poi serpeggia verso nord. */
export const centroStrada = (z: number) => z > -40 ? PORTALE.x * liscio(2, -20, z) : PORTALE.x + Math.sin((z + 40) * 0.025) * 14;
/** 1 al centro della strada, 0 fuori. */
export function strada(x: number, z: number): number {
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
  const fuori = liscio(48, 95, Math.hypot(x, z + 6)); let c = 0;
  if (fuori > 0) { c = colline(x, z); if (z < 14) { const cs = centroStrada(z), k = 1 - liscio(3.5, 34, Math.abs(x - cs)); if (k > 0) c = mescola(c, colline(cs, z), k); } c *= fuori; }
  const va = varco(x, z), bordo = liscio(46, 0, distanzaDalBordo(x, z)) * 34 * (1 - 0.94 * va);
  // fianchi della valle: due dorsali boscose ai lati della strada
  const dorsali = (1 - 0.8 * va) * 15 * liscio(42, 96, Math.abs(x - centroStrada(z))) * liscio(-34, -70, z) * (0.55 + 0.9 * rumore(x * 0.018 + 31, z * 0.018));
  // gobbe e avvallamenti: i pendii non sono mai lisci (la strada sì)
  const gobbe = fuori > 0 ? fuori * (1 - 0.85 * strada(x, z)) * ((rumore(x * 0.105 + 3, z * 0.105) - 0.5) * 1.7 + (rumore(x * 0.26, z * 0.26 + 5) - 0.5) * 0.55) : 0;
  return c + bordo + dorsali + gobbe + 3 * liscio(-30, -60, z);
}
/** Radure dei branchi e punti dove cadono le Pietre: quasi piatte, raccordate ai pendii, così si combatte e si vede bene. */
const PIANI = [...lumeria.branchi.map((b) => ({ x: b.x, z: b.z, r: b.raggio })), ...lumeria.pietre.map((p) => ({ ...p, r: 8 }))].map((p) => { let s = 0; for (let k = 0; k < 8; k++) s += terrenoBase(p.x + Math.cos(k * 0.785) * p.r * 0.7, p.z + Math.sin(k * 0.785) * p.r * 0.7); return { ...p, h: s / 8 }; });
for (const p of PIANI) for (const q of PIANI) if (p !== q && q.r > p.r && Math.hypot(p.x - q.x, p.z - q.z) < p.r + q.r + 6) p.h = q.h; // due radure che si toccano stanno alla stessa quota
function terrenoPiano(x: number, z: number): number {
  const h = terrenoBase(x, z); let w = 0, s = 0, m = 0;
  // chi è più vicino comanda: dentro una radura le altre non contano
  for (const p of PIANI) { const d = Math.hypot(x - p.x, z - p.z) - p.r; if (d > 24) continue; const k = 1 - liscio(1, 24, d), q = k / (Math.max(0, d) + 0.6) ** 3; w = Math.max(w, k); s += q; m += q * p.h; }
  return s > 0 ? mescola(h, m / s + (h - m / s) * 0.17, w) : h;
}
/** Quota delle rive del ruscello, calcolata una volta lungo il suo corso e resa liscia. */
const CORSO = (() => { const n = 100, da = RUSCELLO.da - 9, passo = (RUSCELLO.a - RUSCELLO.da + 18) / (n - 1), q: number[] = []; for (let i = 0; i < n; i++) { const x = da + i * passo, z = centroRuscello(x); q.push(Math.min(terrenoPiano(x, z), terrenoPiano(x, z - 4), terrenoPiano(x, z + 4))); }
  const l = q.map((_, i) => { let s = 0, w = 0; for (let k = -5; k <= 5; k++) { const v = q[Math.min(n - 1, Math.max(0, i + k))], g = Math.exp(-k * k / 9); s += v * g; w += g; } return s / w; }); return { da, passo, l }; })();
export const quotaRuscello = (x: number) => { const u = Math.min(CORSO.l.length - 1.001, Math.max(0, (x - CORSO.da) / CORSO.passo)), i = Math.floor(u); return mescola(CORSO.l[i], CORSO.l[i + 1], u - i); };
/** Distanza dal centro del ruscello, 99 dove non scorre. */
export function dalRuscello(x: number, z: number): number { const fuori = Math.max(RUSCELLO.da - x, x - RUSCELLO.a, 0); if (fuori > 9 || z > -55 || z < -92) return 99; const pend = 0.3 * Math.cos(x * 0.05 + 1) + 0.063 * Math.cos(x * 0.021); return Math.hypot((z - centroRuscello(x)) / Math.sqrt(1 + pend * pend), fuori); }
/** Pozza dove si rotolano i cinghiali. */
export const FANGO = { x: 2, z: -172 };
export const quotaFango = () => terrenoPiano(FANGO.x, FANGO.z) - 0.16;
const QUOTA_ROVINA = terrenoPiano(ROVINA.x, ROVINA.z);

export function altezzaTerreno(x: number, z: number): number {
  let h = terrenoPiano(x, z); const r = Math.hypot(x - ROVINA.x, z - ROVINA.z); if (r < 15) h = mescola(QUOTA_ROVINA + 0.25, h, liscio(7, 15, r));
  for (const t of TANE) { const g = t.giro * Math.PI / 180, u = x - t.x + Math.sin(g) * 13, v = z - t.z + Math.cos(g) * 13, q = (u * u + v * v) / 225; if (q < 1) h += 4.4 * (1 - q) * (1 - q) * (0.8 + 0.4 * rumore(x * 0.22, z * 0.22)); } // la tana è scavata in un dosso
  const f = Math.hypot(x - FANGO.x, z - FANGO.z); if (f < 6) h -= 0.38 * (1 - liscio(2.6, 5.6, f + (rumore(x * 0.6, z * 0.6) - 0.5) * 1.6));
  const d = dalRuscello(x, z); if (d < 12) { const q = quotaRuscello(x); h = mescola(q + 0.12, h, liscio(2.6, 12, d)); h -= 0.62 * (1 - liscio(0.9, 2.7, d + (rumore(x * 0.9, z * 0.9) - 0.5) * 0.5)); }
  return h + (rumore(x * 0.35, z * 0.35) - 0.5) * 0.07;
}

/** Fuori dalla mappa il terreno continua: resta alto per una decina di metri (il colle ha uno spessore), poi scende alla piana. Al confine coincide con `altezzaTerreno`. */
export function altezzaFuori(x: number, z: number): number {
  const L = lumeria.lato / 2, cx = Math.min(L, Math.max(-L, x)), cz = Math.min(L, Math.max(-L, z)), d = Math.hypot(x - cx, z - cz), h = altezzaTerreno(cx, cz); if (d <= 0) return h;
  const piana = PIANA + 5 * Math.sin(x * 0.021 + 1) * Math.cos(z * 0.017), nord = liscio(-150, -256, cz), meta = mescola(Math.min(h - 16, 14), piana, nord), k = liscio(10, 78, d + 9 * (rumore(x * 0.05 + 7, z * 0.05) - 0.5) * liscio(0, 12, d));
  const n = rumore(x * 0.011 + 2, z * 0.011);
  return mescola(h + (rumore(x * 0.09, z * 0.09 + 3) - 0.5) * 3 * liscio(0, 14, d), meta, k) + liscio(170, 430, d) * Math.max((62 + 26 * n) * (1 - 0.45 * nord), h - meta + 8 + 22 * n); // in fondo un giro di colli azzurri: anche dalla cima del bordo il mondo non finisce
}
const PIANA = altezzaTerreno(-42, -254) - 6;

/** Come si posa un oggetto: quota della base e verso l'alto. */
export interface Posato { x: number; y: number; z: number; nx: number; ny: number; nz: number }
/** Posa un oggetto largo `r` sul terreno vero: si inclina col pendio (`segue` 0..1) e scende finché nessun punto della base resta sospeso. */
export function appoggio(x: number, z: number, r: number, segue: number, affonda = 0): Posato {
  const h0 = altezzaTerreno(x, z), n = 16, q: number[] = []; let gx = 0, gz = 0;
  for (let k = 0; k < n; k++) { const a = k * 2 * Math.PI / n, c = Math.cos(a), s = Math.sin(a), h = altezzaTerreno(x + c * r, z + s * r) - h0; q.push(h, altezzaTerreno(x + c * r * 0.55, z + s * r * 0.55) - h0); gx += h * c; gz += h * s; }
  gx *= 2 * segue / (n * r); gz *= 2 * segue / (n * r); let giu = 0;
  for (let k = 0; k < n; k++) { const a = k * 2 * Math.PI / n, p = gx * Math.cos(a) * r + gz * Math.sin(a) * r; giu = Math.min(giu, q[k * 2] - p, q[k * 2 + 1] - p * 0.55); }
  const l = Math.hypot(gx, 1, gz); return { x, y: h0 + giu - affonda, z, nx: -gx / l, ny: 1 / l, nz: -gz / l };
}
/** Raggio della base, quanto segue il pendio e quanto affonda, per ogni cosa posata nella valle. Il client e le prove usano solo queste. */
export const BASI = { albero: (s: number) => [0.8 * s, 0, 0.04] as const, masso: (s: number) => [0.95 * s, 0.5, 0.05 + 0.19 * s + 0.16 * Math.max(0, s - 1)] as const, cespuglio: (s: number) => [0.7 * s, 0.85, 0.06 + 0.12 * s] as const, ciuffo: (s: number) => [0.18 * s, 0.4, 0.06] as const, canna: (s: number) => [0.14 * s, 0, 0.1] as const };
const DRITTI = /stendardo|lanterna|segnavia|colonna|tettoia|bancarella|pozzo|muretto|paletto/;
export function baseOggetto(p: { m: string; s?: number; y?: number }): readonly [number, number, number] | null {
  if (/portale|forgia|ponte|casa|padiglione|rovina_arco/.test(p.m)) return null; // hanno le fondamenta
  const r = ({ staccionata: 1.05, staccionata_rotta: 1.2, tronco_caduto: 2.4, tana: 4.6, albero_secco: 0.8, ossa: 1.1, bancarella: 2.4, carretto: 1.2, pozzo: 1, muretto: 2, rovina_blocchi: 1.4 } as Record<string, number>)[p.m] ?? 0.6; return [r * (p.s ?? 1), DRITTI.test(p.m) ? 0 : 1, 0.03 - (p.y ?? 0)];
}

/** Distanza da un ostacolo con spigoli veri (0 dentro). Serve alle ombre di contatto sul terreno e a non piantare alberi nelle case. */
function distanzaPosa(p: { x: number; z: number; giro: number }, mx: number, mz: number, x: number, z: number): number {
  const a = p.giro * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), dx = x - p.x, dz = z - p.z, u = c * dx - s * dz, v = s * dx + c * dz; return Math.hypot(Math.max(0, Math.abs(u) - mx), Math.max(0, Math.abs(v) - mz));
}
const GRANDI: [{ x: number; z: number; giro: number }, number, number][] = [[FORGIA, 5.5 * FORGIA.s, 4.3 * FORGIA.s], [PORTALE, 7, 1.6], ...POSE.filter((p) => /casa|padiglione|bancarella|pozzo|carretto/.test(p.m)).map((p): [typeof p, number, number] => [p, ...(({ casa_alta: [5.8, 5.1], padiglione: [5.2, 4.2], casa_bassa: [4.5, 3.3], bancarella: [2.4, 1.6], pozzo: [0.9, 0.9], carretto: [1.1, 0.7] } as Record<string, [number, number]>)[p.m])])];

/** Quanto terreno è piazza: 1 al centro, 0 nel prato. */
export function piazza(x: number, z: number): number { const a = Math.hypot(x - 1.6, (z + 0.5) / 1.12); return 1 - liscio(10.5, 18, a + (rumore(x * 0.17, z * 0.17) - 0.5) * 9); }

/** Suolo in un punto: [erba, lastre, luce di contatto, fiori], tutti 0..1. */
export function pesiSuolo(x: number, z: number): [number, number, number, number] {
  const n = rumore(x * 0.21 + 3, z * 0.21) * 0.6 + rumore(x * 0.6, z * 0.6 + 9) * 0.4; let p = piazza(x, z);
  p = Math.max(p, strada(x, z) * (0.75 + 0.5 * n)); let e = 1 - Math.min(1, p);
  // chiazze d'erba dentro la piazza, larghe e sfrangiate: tutto il lato sinistro fino in primo piano, il recinto, i piedi delle case (come nella bozza)
  const gob = (cx: number, cz: number, rx: number, rz: number, f: number) => f * Math.exp(-(((x - cx) / rx) ** 2) - ((z - cz) / rz) ** 2);
  const zona = Math.max(gob(-9.2, 3.8, 7.6, 7.5, 1.12), gob(-6.4, 0.4, 4.6, 2.6, 0.9), gob(-10, -13, 7, 4.5, 1), gob(-4.5, -20.5, 6, 3, 0.75), gob(10.5, -9.2, 4.4, 3.6, 0.85), gob(5.2, 1.4, 2.4, 1.7, 0.55), gob(12, -19.5, 5, 2.4, 0.85), gob(9, 11, 6, 4, 0.7), gob(-3, 15, 6, 4, 0.6));
  const c = rumore(x * 0.30 + 3, z * 0.46) * 0.50 + rumore(x * 0.85, z * 1.15 + 9) * 0.32 + rumore(x * 2.1 + 5, z * 2.4) * 0.18;
  e = Math.max(e, liscio(-0.10, 0.62, zona * 0.80 + c - 0.84) * 0.96); e = Math.max(e, liscio(0.72, 0.90, c) * 0.5, 0.26 * liscio(0.52, 0.66, c), 0.78 * liscio(0.72, 0.86, rumore(x * 1.25 + 31, z * 1.25)) * liscio(0.42, 0.58, rumore(x * 0.17 + 8, z * 0.17)));
  if (p <= 0) { const k = Math.hypot(x, z + 6); if (k > 40) e *= 1 - 0.8 * liscio(0.60, 0.76, rumore(x * 0.085 + 40, z * 0.085) * 0.62 + rumore(x * 0.36, z * 0.36 + 7) * 0.38) * liscio(40, 60, k); } // terra nuda a chiazze sui pendii
  let o = 1, l = 0; const vicino = Math.abs(x) < 45 && z > -65 && z < 45;
  if (vicino) { for (const [q, mx, mz] of GRANDI) { const d = distanzaPosa(q, mx, mz, x, z); if (q !== PORTALE) o = Math.min(o, 0.34 + 0.66 * liscio(0, 2.2, d)); if (d > 0 && d < 1.6 && q !== PORTALE) e = Math.max(e, liscio(1.5, 0.2, d) * liscio(0.3, 0.6, n) * 0.8); }
    const da = Math.hypot(x - ALBERO_GIGANTE.x, z - ALBERO_GIGANTE.z); o = Math.min(o, 0.45 + 0.55 * liscio(1, 5.5, da)); l = 1 - liscio(1.2, 2.4, distanzaPosa(PORTALE, 6.3, 0.5, x, z)) ; if (l > 0.3) e *= 0.3; }
  // valle: rive di ghiaia, lastricato della rovina, terra battuta dove girano i branchi
  const ra = dalRuscello(x, z); if (ra < 6) e *= liscio(1.9, 4.2, ra + (n - 0.5) * 2.4);
  const ro = Math.hypot(x - ROVINA.x, z - ROVINA.z); if (ro < 11) { l = Math.max(l, (1 - liscio(4.2, 7.2, ro + (n - 0.5) * 4)) * 0.95); e *= liscio(3.5, 8, ro + (n - 0.5) * 5); for (const p of POSE) if (p.g === 'rovina') o = Math.min(o, 0.5 + 0.5 * liscio(0.2, 1.8, Math.hypot(p.x - x, p.z - z))); }
  for (const b of lumeria.branchi) { const d = Math.hypot(x - b.x, z - b.z); if (d < b.raggio) e *= 1 - 0.85 * liscio(0.52, 0.74, n) * liscio(b.raggio, b.raggio * 0.5, d); }
  // davanti alle tane: terra calpestata che si allarga verso il centro della radura
  for (const t of TANE) { const g = t.giro * Math.PI / 180, dx = x - t.x, dz = z - t.z, u = Math.cos(g) * dx - Math.sin(g) * dz, v = Math.sin(g) * dx + Math.cos(g) * dz; if (Math.abs(u) > 16 || v < -5 || v > 26) continue; const largo = v < 9 ? 5.2 + 0.25 * v : 7.4 - 0.33 * (v - 9), k = 1 - liscio(largo * 0.55, largo * 1.15, Math.abs(u + Math.sin(v * 0.35) * 1.4) + (n - 0.5) * 5.5); e *= 1 - 0.97 * k * liscio(26, 14, v); }
  for (const t of TANE) { const g = t.giro * Math.PI / 180, dx = x - t.x, dz = z - t.z, u = (Math.cos(g) * dx - Math.sin(g) * dz) / t.s, v = (Math.sin(g) * dx + Math.cos(g) * dz) / t.s; if (Math.abs(u) < 5 && v < 4 && v > -6) o *= 1 - 0.97 * liscio(2.6, 1.5, Math.abs(u)) * liscio(2.4, 0.3, v); } // dentro la bocca non arriva luce
  const fa = Math.hypot(x - FANGO.x, z - FANGO.z); if (fa < 12) { const k = 1 - liscio(4.5, 11, fa + (n - 0.5) * 6); e *= 1 - k; o *= 1 - 0.55 * k; }
  let fiori = 0.22 * liscio(0.5, 0.75, n); for (const b of lumeria.branchi) if (b.mostro.startsWith('volpe')) fiori = Math.max(fiori, liscio(b.raggio + 5, b.raggio - 5, Math.hypot(x - b.x, z - b.z)) * liscio(0.30, 0.62, n));
  if (Math.hypot(x, z + 6) > 34) fiori = Math.max(fiori, 0.16) * (1 - liscio(0.55, 0.95, fitto(x, z)) * liscio(0.35, 0.6, rumore(x * 0.13 + 40, z * 0.13))); // sotto il bosco fitto niente fiori: foglie secche
  return [Math.min(1, e), l, o, fiori];
}

const libero = (x: number, z: number, r: number) => {
  if (Math.hypot(x, z + 6) < 24 || strada(x, z) > 0.02 || distanzaDalBordo(x, z) < 3 || dalRuscello(x, z) < 3 + r || Math.hypot(x - ROVINA.x, z - ROVINA.z) < 8 + r) return false;
  for (const p of POSE) if ((p.g === 'campi' && Math.hypot(p.x - x, p.z - z) < (p.m === 'tana' ? 9 : p.m === 'ossa' || p.m === 'albero_secco' ? 1.6 : r < 0.5 ? 1.6 : 5) + r) || (p.m === 'segnavia' && Math.hypot(p.x - x, p.z - z) < 4 + r)) return false;
  if (r > 1.9 && (strada(x + 4, z) > 0.02 || strada(x - 4, z) > 0.02 || Math.hypot(x - PONTE.x, z - PONTE.z) < 8)) return false;
  for (const [q, mx, mz] of GRANDI) if (distanzaPosa(q, mx, mz, x, z) < r + 2) return false;
  if (r === 2.2 && Math.hypot(altezzaTerreno(x + 1.3, z) - altezzaTerreno(x - 1.3, z), altezzaTerreno(x, z + 1.3) - altezzaTerreno(x, z - 1.3)) > 2.6 * 0.5) return false; // niente alberi sulle scarpate: le radici resterebbero all'aria
  for (const [cx, cz, g] of PIEDI_GUGLIE) if (Math.hypot(cx - x, cz - z) < g + r * 0.5) return false;
  return true;
};
/** Quanto è fitto il bosco: radure larghe dove stanno i mostri, alberi ai bordi e attorno al Borgo. */
const fitto = (x: number, z: number) => { let f = liscio(0.50, 0.58, rumore(x * 0.034 + 5, z * 0.034 + 2)) * 1.1 + liscio(60, 12, distanzaDalBordo(x, z)) * 0.6 + 0.04 + 0.75 * liscio(34, 46, Math.hypot(x, z + 6)) * liscio(86, 66, Math.hypot(x, z + 6)) + 0.45 * liscio(44, 80, Math.abs(x - centroStrada(z))) * liscio(-40, -80, z); for (const b of lumeria.branchi) { const d = Math.hypot(x - b.x, z - b.z); f = f * (0.06 + 0.94 * liscio(b.raggio - 2, b.raggio + 8, d)) + 0.5 * liscio(b.raggio + 2, b.raggio + 8, d) * liscio(b.raggio + 24, b.raggio + 12, d); } return f; };

/** Alberi, massi, cespugli: calcolati una volta sola, uguali per client e simulazione. */
export const NATURA_LUMERIA = natura(libero, (x, z) => dalRuscello(x, z) > 5 && Math.hypot(x - ROVINA.x, z - ROVINA.z) > 12 && Math.hypot(x - PONTE.x, z - PONTE.z) > 8 && (z > -50 || Math.abs(x - centroStrada(z)) > 7.5) && !POSE.some((p) => p.m === 'segnavia' && Math.hypot(p.x - x, p.z - z) < 5), lumeria.branchi, fitto, lumeria.lato, (x, z) => pesiSuolo(x, z)[0]);
// niente erba alta sugli spigoli del terreno: lì la griglia disegnata taglia la curva e il ciuffo resterebbe a mezz'aria
NATURA_LUMERIA.ciuffi = NATURA_LUMERIA.ciuffi.filter((c) => { const h = altezzaTerreno(c.x, c.z); return Math.max(h - (altezzaTerreno(c.x + 1, c.z) + altezzaTerreno(c.x - 1, c.z)) / 2, h - (altezzaTerreno(c.x, c.z + 1) + altezzaTerreno(c.x, c.z - 1)) / 2, (altezzaTerreno(c.x + 1, c.z) + altezzaTerreno(c.x - 1, c.z)) / 2 - h, (altezzaTerreno(c.x, c.z + 1) + altezzaTerreno(c.x, c.z - 1)) / 2 - h) < 0.13; });
// i massi grandi non stanno in bilico sulle scarpate: sarebbero già rotolati giù
NATURA_LUMERIA.massi = NATURA_LUMERIA.massi.filter((m) => { const e = m.s * 0.9; if (TANE.some((t) => { const g = t.giro * Math.PI / 180; return Math.hypot(m.x - t.x + Math.sin(g) * 8, m.z - t.z + Math.cos(g) * 8) < 10; })) return true; // gli spuntoni del dosso sono roccia viva
  if (m.s >= 0.6 && altezzaTerreno(m.x, m.z) - appoggio(m.x, m.z, ...BASI.masso(m.s)).y > 0.48 * m.s) return false; return m.s < 0.6 || distanzaDalBordo(m.x, m.z) < 40 || Math.hypot(altezzaTerreno(m.x + e, m.z) - altezzaTerreno(m.x - e, m.z), altezzaTerreno(m.x, m.z + e) - altezzaTerreno(m.x, m.z - e)) / (2 * e) < 0.5; });
/** Ingombri di edifici e oggetti grandi. Nascono dalla disposizione, non si scrivono a mano. */
const ostacoliLumeria: Ostacolo[] = ostacoliDi(NATURA_LUMERIA);

/** dove tra giocatori ci sono solo duelli: lo dicono le zone della mappa; finché non ci sono, i posti dove vivono i mostri dei principianti */
const ZONE = (lumeria as { zone?: MappaSim['zone'] }).zone, PRATI = ZONE ? ZONE.filter((z) => !z.libera).map(({ x, z, raggio }) => ({ x, z, raggio })) : pratiDi(lumeria.id, lumeria.branchi);
// ---- le persone del Borgo: una lista sola, il client le disegna e la simulazione ne ricava i corpi
/** L'incudine nel sistema della forgia, quanto il fabbro ne sta lontano (il martello deve cadere sul ferro) e da che parte è girato: di tre quarti di schiena rispetto alla piazza, come nella bozza. */
const INCUDINE = { x: 3.95, z: 3.62 }, PASSO_INCUDINE = 0.86, VERSO_FABBRO = 2.3;
/** Dove lavora il fabbro: davanti all'incudine vera, girato verso di lei. */
export function postoFabbro(dir = VERSO_FABBRO) { const i = puntoDi(FORGIA, INCUDINE.x, INCUDINE.z); return { x: i.x - Math.sin(dir) * PASSO_INCUDINE, z: i.z - Math.cos(dir) * PASSO_INCUDINE, dir }; }
export interface PersonaBorgo { id: string; modello: string; x: number; z: number; dir: number; tinta?: string }
/** Quelle con cui si parla: il fabbro sta dove sta davvero l'incudine, anche se la forgia si sposta. */
const PNG_LUMERIA = lumeria.png.map((p) => (p.id === 'fabbro' ? { ...p, ...postoFabbro() } : p));
/** Tutte le persone davvero presenti: quelle della mappa e le comparse, che stanno nei POSTI_PERSONE o in un posto scritto nei dati. */
export const PERSONE_BORGO: PersonaBorgo[] = [...PNG_LUMERIA.map((p) => ({ ...p, modello: p.id })), ...(lumeria.comparse as { id: string; modello: string; x?: number; z?: number; dir?: number; tinta?: string }[]).map((c): PersonaBorgo => {
  const q = POSTI_PERSONE.find((o) => o.id === c.id), x = c.x ?? q?.x, z = c.z ?? q?.z; if (x === undefined || z === undefined) throw new Error('comparsa senza posto: ' + c.id);
  return { id: c.id, modello: c.modello, x, z, dir: c.dir ?? (q ? Math.atan2(q.guarda[0] - x, q.guarda[1] - z) : 0), tinta: c.tinta };
})];
/** Il corpo di una persona: l'eroe ci gira attorno, non ci passa dentro. */
export const CORPO_PERSONA = 0.32;
ostacoliLumeria.push(...PERSONE_BORGO.map((p): Ostacolo => ({ f: 'cerchio', x: p.x, z: p.z, r: CORPO_PERSONA })));

export function caricaMappa(id: string): MappaSim {
  if (id !== lumeria.id) throw new Error('mappa sconosciuta: ' + id);
  return { ...lumeria, png: PNG_LUMERIA, altezza: altezzaLumeria, ostacoli: ostacoliLumeria, principianti: PRATI };
}
export const DATI_LUMERIA = lumeria;
