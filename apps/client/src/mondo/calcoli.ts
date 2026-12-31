// I conti pesanti del mondo, un quadrato di 64 m alla volta: forma del terreno, carta del suolo, posizione di piante e sassi.
// Funzioni pure e senza grafica: le usa l'operaio in disparte (lavorante.ts) mentre si cammina, e il gioco stesso quando serve subito.
import { altezzaMaglia, altezzaTerreno, appoggio, balze, type Balza, baseOggetto, BASI, dalRuscello, NATURA_LUMERIA as A, pesiSuolo, PIEDI_GUGLIE, POSE, POSE_TERRE, QUIETO, TANE, TUMULI, zonaDi } from '@vaelora/mappe';

export const PEZZO = 64, FINESTRA = 512;
/** Le piante e i sassi, tipo per tipo, nell'ordine in cui il quadrato li manda. */
export const TIPI = ['albero_a', 'albero_b', 'cespuglio_a', 'cespuglio_b', 'cespuglio_c', 'roccia_a', 'roccia_b', 'roccia_c', 'sassolino', 'canna', 'felce', 'ciuffo', 'cedro_a', 'cedro_b', 'balza_a', 'balza_b'] as const;
/** Da qui in poi i tipi arrivano con i file scaricati strada facendo. */
export const CEDRI = 12, BALZE = 14;
export interface Forma { p: Float32Array; n: Float32Array; w: Uint8Array | null; ix: Uint16Array }
export interface Suolo { pesi: Uint8Array; altezze: Uint16Array; pesi2: Uint8Array }

type Segno = [x: number, z: number, r: number, buio: number, terra: number]; type Macchia = [x: number, z: number, r0: number, r1: number, canale: number, forza: number];
interface Quadrato { segni: Segno[]; macchie: Macchia[]; natura: { x: number; z: number; s: number; giro: number; y?: number; sy?: number; px?: number; pz?: number; /** quanto è affondato, in metri */ giu?: number }[][] }
let quadrati: Map<number, Quadrato> | null = null; const chiave = (tx: number, tz: number) => (tx + 64) * 128 + tz + 64;
type Pianta = { x: number; z: number; s: number; giro: number };
/** I cespugli non stanno soli in mezzo al prato: metà di quelli isolati sparisce, gli altri si raccolgono in macchie da tre a sette contro il masso, il tronco o lo steccato più vicino, con l'erba alta al piede. Solo figura: non fermano nessuno e il server non li conosce. */
function siepi(): { cespugli: Pianta[]; alti: Pianta[] } {
  const caso = (x: number, z: number, k: number) => Math.abs(Math.sin(x * 12.9898 + z * 78.233 + k * 3.71) * 43758.5) % 1, appoggi: { x: number; z: number; r: number; n: Pianta[] }[] = [], griglia = new Map<number, number[]>(), cella = (x: number, z: number) => Math.floor(x / 16) * 4096 + Math.floor(z / 16);
  const metti = (x: number, z: number, r: number) => { const k = cella(x, z), v = griglia.get(k); if (v) v.push(appoggi.length); else griglia.set(k, [appoggi.length]); appoggi.push({ x, z, r, n: [] }); };
  for (const m of A.massi) if (m.s > 0.7) metti(m.x, m.z, m.s * 0.95); for (const t of [...A.alberi, ...A.fondo]) if (t.s >= 0.5) metti(t.x, t.z, 0.45 * t.s + 0.15); for (const p of [...POSE, ...POSE_TERRE]) if (/staccionata/.test(p.m)) metti(p.x, p.z, 0.5);
  const vicino = (c: Pianta) => { let d = 1e9, b = -1; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const k of griglia.get(cella(c.x + i * 16, c.z + j * 16)) ?? []) { const a = appoggi[k], e = Math.hypot(a.x - c.x, a.z - c.z) - a.r; if (e < d && a.n.length < 7) { d = e; b = k; } } return [b, d] as const; };
  const buono = (x: number, z: number) => dalRuscello(x, z) > 2.6 && pesiSuolo(x, z)[0] > 0.45, fermi: Pianta[] = [], sciolti: Pianta[] = [];
  for (const c of A.cespugli) { const [b, d] = vicino(c); if (b >= 0 && d < 1.3) { appoggi[b].n.push(c); fermi.push(c); } else if (dalRuscello(c.x, c.z) < 6) fermi.push(c); else sciolti.push(c); }
  // gli alberelli più piccoli erano un pallone su un bastone: al loro posto un arbusto
  for (const t of A.alberi) if (t.s < 0.5) fermi.push({ x: t.x, z: t.z, s: 1.25, giro: t.giro });
  for (const c of sciolti) { if (caso(c.x, c.z, 1) < 0.5) continue; const [b] = vicino(c); if (b >= 0) appoggi[b].n.push({ ...c, s: -c.s }); }
  const cespugli = fermi, alti: Pianta[] = [];
  for (const a of appoggi) { const nuovi = a.n.filter((c) => c.s < 0); if (!nuovi.length) { if (a.n.length) for (let k = 0; k < 2; k++) { const c = a.n[k % a.n.length], g = caso(c.x, c.z, 20 + k) * 6.283, r = 0.55 + 0.4 * caso(c.x, c.z, 30 + k); if (buono(c.x + Math.cos(g) * r, c.z + Math.sin(g) * r)) alti.push({ x: c.x + Math.cos(g) * r, z: c.z + Math.sin(g) * r, s: 1.25, giro: g * 57 }); } continue; }
    const verso = caso(a.x, a.z, 2) * 6.283, tot = Math.max(3, a.n.length); let k = a.n.length - nuovi.length; const modello = nuovi[0];
    for (let i = 0; k < tot && i < tot + 5; i++) { const o = nuovi[i % nuovi.length], s = Math.min(1.35, -(o ?? modello).s) * (i < 1 ? 1 : 0.62 + 0.36 * caso(a.x + i, a.z, 4)), g = verso + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.75 * s) / Math.max(0.6, a.r + 0.35), r = a.r + 0.42 * s + 0.35 * caso(a.x, a.z + i, 5) + (i > 3 ? 0.7 : 0), x = a.x + Math.cos(g) * r, z = a.z + Math.sin(g) * r; if (!buono(x, z)) continue; k++; cespugli.push({ x, z, s, giro: caso(x, z, 6) * 360 });
      for (let h = i % 2; h < 2; h++) { const w = g + (h - 0.5) * 1.1, e = 0.62 * s + 0.25; alti.push({ x: x + Math.cos(w) * e, z: z + Math.sin(w) * e, s: 1.15 + 0.35 * caso(x, z, 7 + h), giro: caso(x, z, 9 + h) * 360 }); } } }
  return { cespugli, alti };
}
/** Le forme di masso sono tre, ma se ne disegnano due: girate e di misura diversa non si riconoscono, e la terza costava tre disegni a fotogramma. */ const MASSO = (m: { m: string; x: number; z: number }) => (m.m === 'roccia_a' ? 5 : m.m === 'roccia_b' ? 6 : 5 + (Math.floor(Math.abs(m.x * 7.3 + m.z * 3.1)) % 2));
/** Che cosa cade in ogni quadrato: si prepara una volta sola. */
function prepara() {
  const q = (quadrati = new Map<number, Quadrato>()), di = (tx: number, tz: number) => { const k = chiave(tx, tz); let v = q.get(k); if (!v) q.set(k, (v = { segni: [], macchie: [], natura: TIPI.map(() => []) })); return v; };
  const ovunque = (x: number, z: number, r: number, fai: (v: Quadrato) => void) => { for (let i = Math.floor((x - r) / PEZZO); i <= Math.floor((x + r) / PEZZO); i++) for (let j = Math.floor((z - r) / PEZZO); j <= Math.floor((z + r) / PEZZO); j++) fai(di(i, j)); };
  const { cespugli, alti } = siepi();
  // ai piedi di massi, tronchi e arredi: terra smossa e ombra di contatto, così nulla sembra appoggiato sopra il prato
  const segna = (...s: Segno) => ovunque(s[0], s[1], s[2] * 1.9 + 0.5, (v) => v.segni.push(s)), macchia = (...m: Macchia) => ovunque(m[0], m[1], m[3], (v) => v.macchie.push(m));
  for (const m of A.massi) if (m.s > 0.3) segna(m.x, m.z, m.s, 0.46, 0.55); for (const c of cespugli) segna(c.x, c.z, 0.62 * c.s, 0.6, 0.25); for (const t of A.alberi) if (t.s >= 0.5) segna(t.x, t.z, 0.8 * t.s, 0.45, 0.8); for (const p of [...POSE, ...POSE_TERRE]) { const b = baseOggetto(p); if (b && !/staccionata|bancarella/.test(p.m)) segna(p.x, p.z, Math.min(b[0], 1.6) * 0.9, 0.5, 0.3); else if (b && /staccionata/.test(p.m)) for (const u of [-1, -0.33, 0.33, 1]) { const a = p.giro * Math.PI / 180, k = u * (p.s ?? 1); segna(p.x + Math.cos(a) * k, p.z - Math.sin(a) * k, 0.2, 0.34, 0); } } // sotto le staccionate un filo d'ombra, e l'erba che nessuno calpesta
  // seconda carta del suolo: r = ghiaia ai piedi delle rocce, g = ombra di chioma e foglie secche sotto gli alberi
  for (const [x, z, r] of PIEDI_GUGLIE) macchia(x, z, r - 0.5, r + 3.2, 0, 0.75); for (const m of A.massi) if (m.s > 0.8) macchia(m.x, m.z, m.s * 0.8, m.s * 1.7 + 0.4, 0, 0.42); for (const t of TANE) macchia(t.x, t.z, 6, 11, 0, 0.35); for (const t of [...A.alberi, ...A.fondo]) macchia(t.x, t.z, 0.9 * t.s, 3.7 * t.s, 1, 0.75);
  const metti = (n: number, o: { x: number; z: number; s: number; giro: number; giu?: number } | Balza) => di(Math.floor(o.x / PEZZO), Math.floor(o.z / PEZZO)).natura[n].push(o);
  for (const t of [...A.alberi, ...A.fondo]) if (Math.max(Math.abs(t.x), Math.abs(t.z)) > 240 && zonaDi(t.x, t.z).id === 'cedrombra') { const h = Math.abs(Math.sin(t.x * 7.31 + t.z * 3.17)) * 97 % 1; metti(CEDRI + t.v, { ...t, s: t.s * 0.74 * (0.86 + 0.30 * h), sy: t.s * 0.74 * (1.42 - 0.66 * h) }); } else if (t.s >= 0.5) metti(t.v, t); for (const b of balze()) metti(BALZE + b.v, b);
  // due forme di cespuglio (la terza costava tre disegni e di lontano non si distingueva), scelte dal posto: il basso e largo sta di preferenza nel prato, l'arbusto sul bordo del bosco
  for (const c of cespugli) metti(Math.floor((Math.abs(Math.sin(c.x * 12.9898 + c.z * 78.233)) * 437.5) % 2) ? 4 : 2, c);
  for (const m of A.massi) metti(m.s <= 0.2 ? 8 : MASSO(m), m.s > 0.5 ? { ...m, giu: 0.09 * m.s } : m);
  // un masso non sta mai solo: due o tre compagni più piccoli, quasi tutti sotto terra, contro il suo piede. Solo figura, bassi: ci si cammina sopra
  for (const m of A.massi) if (m.s > 0.75 && dalRuscello(m.x, m.z) > 3 && Math.hypot(m.x, m.z + 6) > 62 /* nel Borgo i triangoli servono alla folla */) { const c = (k: number) => Math.abs(Math.sin(m.x * 17.13 + m.z * 53.7 + k * 9.17) * 7919.3) % 1, g0 = c(0) * 6.283, quanti = c(1) < 0.45 ? 2 : 3; for (let k = 0; k < quanti; k++) { const s = Math.min(0.62, m.s * (0.24 + 0.22 * c(k + 2))), g = g0 + (k ? (k === 1 ? 1 : -1) * (0.55 + 0.5 * c(k + 5)) : 0), r = m.s * (0.86 + 0.14 * c(k + 8)) + s * 0.55; metti(5 + Math.floor(c(k + 11) * 2), { x: m.x + Math.cos(g) * r, z: m.z + Math.sin(g) * r, s, giro: c(k + 14) * 360, giu: 0.42 * s }); } }
  // sui pendii e sui tumuli affiorano pietre vere, a gruppi: una grande piantata per metà, due medie contro, briciole a valle. Sotto hanno terra smossa e la loro ombra. Solo figura: mai più alte di un ginocchio, il server non le conosce
  const passi = [...A.massi.filter((m) => m.s > 0.4), ...A.alberi, ...A.fondo], pieno = new Set(passi.map((m) => Math.floor(m.x / 5) * 4096 + Math.floor(m.z / 5)));
  const pietra = (x: number, z: number, s: number, giro: number, sotto: number) => { if (s > 0.2) segna(x, z, s * 0.9, 0.24, 0.6); /* il buio al piede è quello di un sasso, non un buco */ metti(s <= 0.2 ? 8 : 5 + (Math.floor(giro * 7) % 2), { x, z, s, giro, giu: sotto * s }); };
  const pende = (x: number, z: number) => { const a = (altezzaTerreno(x + 1.5, z) - altezzaTerreno(x - 1.5, z)) / 3, b = (altezzaTerreno(x, z + 1.5) - altezzaTerreno(x, z - 1.5)) / 3, l = Math.hypot(a, b); return { l, gx: l > 0.01 ? -a / l : 1, gz: l > 0.01 ? -b / l : 0 }; };
  const affiora = (x: number, z: number, forza: number) => { const c = (k: number) => Math.abs(Math.sin(x * 19.7 + z * 41.3 + k * 7.77) * 6151.7) % 1, { gx, gz } = pende(x, z), s = (0.58 + 0.34 * c(0)) * forza; pietra(x, z, s, c(1) * 360, 0.06);
    for (let k = 0; k < 2; k++) { const v = k ? 1 : -1, q = s * (0.46 + 0.2 * c(k + 2)), d = (s + q) * (0.82 + 0.2 * c(k + 4)), g = (c(k + 6) - 0.3) * 0.8; pietra(x - gz * v * d + gx * g * s, z + gx * v * d + gz * g * s, q, c(k + 8) * 360, 0.04); }
    for (let k = 0; k < 3; k++) { const d = s * (1.3 + 1.8 * c(k + 10)), w = (c(k + 13) - 0.5) * s * 3.2; pietra(x + gx * d - gz * w, z + gz * d + gx * w, 0.12 + 0.08 * c(k + 16), c(k + 19) * 360, 0); } };
  for (let a = -300; a < 300; a += 15) for (let b = -300; b < 300; b += 15) { const c = Math.abs(Math.sin(a * 3.17 + b * 5.71) * 4127.3) % 1, x = a + c * 13, z = b + ((c * 37.7) % 1) * 13; if ((c * 91.3) % 1 > 0.62 || Math.hypot(x, z + 6) < 40 || dalRuscello(x, z) < 6 || pieno.has(Math.floor(x / 5) * 4096 + Math.floor(z / 5))) continue; const { l } = pende(x, z); if (l > 0.23 && l < 0.7 && pesiSuolo(x, z)[0] > 0.4) affiora(x, z, 1); }
  // un gradino: la terra ha ceduto e sul taglio resta una fila di pietre, più alta in mezzo. Rompe il profilo del tumulo, che era un uovo liscio
  const gradino = (x: number, z: number, forza: number, n: number) => { const c = (k: number) => Math.abs(Math.sin(x * 23.1 + z * 31.9 + k * 5.43) * 5381.9) % 1, { gx, gz } = pende(x, z); let w = 0; macchia(x + gx * 0.9, z + gz * 0.9, 0.6 * forza, 2.6 * forza + 0.9, 0, 0.85);
    for (let k = 0; k < n; k++) { const v = k % 2 ? 1 : -1, s = forza * (k < 1 ? 1 : k < 3 ? 0.72 : 0.5) * (0.85 + 0.3 * c(k)); if (k % 2) w += s * 1.35; pietra(x - gz * v * w - gx * w * w * 0.05, z + gx * v * w - gz * w * w * 0.05, s, c(k + 7) * 360, 0.16 * c(k + 14) - 0.16); }
    for (let k = 0; k < 4; k++) { const d = forza * (1.2 + 1.6 * c(k + 20)), t = (c(k + 24) - 0.5) * forza * 4; pietra(x + gx * d - gz * t, z + gz * d + gx * t, k ? 0.13 + 0.06 * c(k + 28) : 0.3 * forza, c(k + 32) * 360, 0); } };
  for (const [i, [a, b, r]] of TUMULI.entries()) { const n = r > 15 ? 7 : 4; for (let k = 0; k < n; k++) { const g = i * 1.7 + (k / n) * 6.283 + 0.5 * Math.sin(i * 5 + k * 3), d = r * [0.42, 0.66, 0.54, 0.74][(i + k) % 4]!; gradino(a + Math.cos(g) * d, b + Math.sin(g) * d, r > 15 ? 1.75 : 0.98 + r * 0.03, k % 2 ? 4 : 6); }
    if (r > 12.5) for (let k = 0; k < 26; k++) { const c = (j: number) => Math.abs(Math.sin(i * 7.1 + k * 12.9 + j * 5.3) * 4391.7) % 1; if (c(0) < 0.34) continue; const g = ((k + 0.7 * c(1)) / 26) * 6.283, d = r * (0.78 + 0.08 * c(2)), s = 0.62 + 0.95 * c(3) * c(4); pietra(a + Math.cos(g) * d, b + Math.sin(g) * d, s, c(5) * 360, 0.12 * c(6) - 0.14); } /* la corona di pietre al piede del tumulo grande, con i suoi vuoti */ }
  for (const c of A.canne) metti(9, c); for (const c of A.felci) metti(10, c);
  for (const c of A.ciuffi) if (dalRuscello(c.x, c.z) < 4.6 || pesiSuolo(c.x, c.z)[0] > (Math.hypot(c.x, c.z) < 30 ? 0.30 : 0.55)) metti(11, c); for (const c of alti) metti(11, c);
  return q;
}
const quadrato = (tx: number, tz: number) => (quadrati ?? prepara()).get(chiave(tx, tz));

/** Griglia del terreno con le gonne ai bordi. Con `lontano` porta anche i pesi del suolo in ogni punto: oltre la finestra delle carte il colore si prende da qui. */
export function forma(tx: number, tz: number, n: number, lontano: boolean): Forma {
  const cx = tx * PEZZO, cz = tz * PEZZO, m = n + 3, p = new Float32Array(m * m * 3), no = new Float32Array(m * m * 3), ix = new Uint16Array((m - 1) * (m - 1) * 6), passo = PEZZO / n, w = lontano ? new Uint8Array(m * m * 4) : null, l = lontano ? quadrato(tx, tz) : undefined; let c = 0;
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
    const gi = Math.min(n, Math.max(0, i - 1)), gj = Math.min(n, Math.max(0, j - 1)), x = cx + gi * passo, z = cz + gj * passo, k = (j * m + i) * 3, gonna = i === 0 || j === 0 || i === m - 1 || j === m - 1, e = 0.8;
    p[k] = x + (i === 0 ? 0.6 : i === m - 1 ? -0.6 : 0); p[k + 1] = altezzaMaglia(x, z) - (gonna ? 2.5 : 0) - (lontano && x > QUIETO.da - 1 && x < QUIETO.a + 1 ? 1.3 * Math.min(1, Math.max(0, 3.3 - dalRuscello(x, z))) : 0); /* da lontano il letto è quello di letto.ts, e questa maglia ci sta sotto */ p[k + 2] = z + (j === 0 ? 0.6 : j === m - 1 ? -0.6 : 0); /* la gonna rientra sotto la sua terra: dritta, vista di taglio da x = 0, disegnava una riga chiara davanti all'eroe */ const a = altezzaTerreno(x + e, z) - altezzaTerreno(x - e, z), b = altezzaTerreno(x, z + e) - altezzaTerreno(x, z - e), q = Math.sqrt(a * a + 4 * e * e + b * b); no[k] = -a / q; no[k + 1] = (2 * e) / q; no[k + 2] = -b / q;
    if (w) { const s = pesiSuolo(x, z), o = (j * m + i) * 4; let ch = 0; if (l) for (const t of l.macchie) if (t[4] === 1 && (t[0] - x) ** 2 + (t[1] - z) ** 2 < t[3] ** 2) ch = Math.min(1, ch + 0.5); w[o] = s[0] * 255; w[o + 1] = s[1] * 255; w[o + 2] = ch * 200; w[o + 3] = s[3] * 255; }
    if (i < m - 1 && j < m - 1) { const q0 = j * m + i; ix[c++] = q0; ix[c++] = q0 + m; ix[c++] = q0 + 1; ix[c++] = q0 + 1; ix[c++] = q0 + m; ix[c++] = q0 + m + 1; }
  }
  return { p, n: no, w, ix };
}

/** Mezza precisione, come la vuole la scheda video. */
const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);
function mezzo(v: number): number { f32[0] = v; const b = u32[0], s = (b >>> 16) & 0x8000, e = ((b >>> 23) & 255) - 112, m = b & 0x7fffff; return e <= 0 ? s : e > 30 ? s | 0x7bff : s | (e << 10) | (m >>> 13); }

/** La carta del suolo di un quadrato: `N` e `M` sono i punti su un lato del quadrato. */
export function suolo(tx: number, tz: number, N: number, M: number): Suolo {
  const x0 = tx * PEZZO, z0 = tz * PEZZO, d = new Uint8Array(N * N * 4), h = new Uint16Array(M * M), d2 = new Uint8Array(M * M * 4), u = PEZZO / N, v = PEZZO / M, l = quadrato(tx, tz);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const w = pesiSuolo(x0 + (i + 0.5) * u, z0 + (j + 0.5) * u), k = (j * N + i) * 4; d[k] = w[0] * 255; d[k + 1] = w[1] * 255; d[k + 2] = w[2] * 255; d[k + 3] = w[3] * 255; }
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) h[j * M + i] = mezzo(altezzaTerreno(x0 + (i + 0.5) * v, z0 + (j + 0.5) * v));
  if (l) {
    for (const [x, z, r, buio, terra] of l.segni) { const R = r * 1.9 + 0.5, a = Math.max(0, Math.floor((x - R - x0) / u)), b = Math.min(N - 1, Math.ceil((x + R - x0) / u)), c = Math.max(0, Math.floor((z - R - z0) / u)), e = Math.min(N - 1, Math.ceil((z + R - z0) / u));
      for (let j = c; j <= e; j++) for (let i = a; i <= b; i++) { const t = Math.min(1, Math.max(0, (Math.hypot(x0 + (i + 0.5) * u - x, z0 + (j + 0.5) * u - z) - r * 0.75) / (R - r * 0.75))), q = (j * N + i) * 4, f = t * t * (3 - 2 * t), g = Math.min(1, t / 0.45), nudo = 1 - g * g * (3 - 2 * g), era = d[q];
        // terra nuda solo a contatto; subito attorno l'erba torna più folta che altrove, perché lì nessuno la calpesta. L'ombra è profonda al piede e si scioglie presto
        d[q] = Math.min(255, era * (1 - terra * nudo * (0.7 + 0.3 * Math.sin((i + tx * N) * 2.1 + (j + tz * N) * 3.7))) + Math.min(70, era * 0.6) * 4 * t * (1 - t)); d[q + 2] *= 1 - Math.min(0.93, buio * 1.6) * (1 - f) * (1 - f * 0.45); } }
    for (const [x, z, r0, r1, ch, forza] of l.macchie) { const a = Math.max(0, Math.floor((x - r1 - x0) / v)), b = Math.min(M - 1, Math.ceil((x + r1 - x0) / v)), c = Math.max(0, Math.floor((z - r1 - z0) / v)), e = Math.min(M - 1, Math.ceil((z + r1 - z0) / v));
      for (let j = c; j <= e; j++) for (let i = a; i <= b; i++) { const t = (Math.hypot(x0 + (i + 0.5) * v - x, z0 + (j + 0.5) * v - z) - r0) / (r1 - r0); if (t > 1) continue; const f = t < 0 ? 1 : 1 - t * t * (3 - 2 * t), o = (j * M + i) * 4 + ch; d2[o] = 255 - (255 - d2[o]) * (1 - f * forza); } }
  }
  return { pesi: d, altezze: h, pesi2: d2 };
}

const BASE: Record<string, (s: number) => readonly [number, number, number]> = { a: BASI.albero, c: BASI.cespuglio, r: BASI.masso, s: BASI.masso, n: BASI.canna, f: BASI.ciuffo };
/** Un caso fisso per ogni posto. */ const vario = (x: number, z: number) => Math.abs(Math.sin(x * 27.17 + z * 61.7) * 918.3) % 1; // i cespugli lontani erano palline tutte uguali: chi è largo e basso, chi stretto e alto
/** Le matrici di piante e sassi di un quadrato, un elenco per tipo: posate sul pendio vero. */
export function natura(tx: number, tz: number): Float32Array[] {
  const l = quadrato(tx, tz); return TIPI.map((nome, t) => { const v = l?.natura[t] ?? [], o = new Float32Array(v.length * 16); v.forEach((a, i) => {
    if (a.y !== undefined) { scrivi(o, i * 16, { x: a.x, y: a.y, z: a.z, nx: a.px!, ny: Math.sqrt(1 - a.px! * a.px! - a.pz! * a.pz!), nz: a.pz! }, a.giro, a.s, a.sy!); return; }
    const base = nome.startsWith('albero') || nome.startsWith('cedro') ? BASE.a : nome.startsWith('cesp') ? BASE.c : nome === 'canna' ? BASE.n : nome === 'felce' || nome === 'ciuffo' ? BASE.f : BASE.r, [r, segue, giu] = base(a.s), p = appoggio(a.x, a.z, r, segue, giu);
    const s = a.s * (t === 2 ? 0.95 : t === 3 ? 0.9 : t === 4 ? 0.8 : t === 8 ? 1.15 : 1) * (t >= 2 && t <= 4 ? 0.88 + 0.34 * vario(a.x, a.z) : 1), sy = a.sy ?? (t >= 2 && t <= 4 ? s * (0.62 + 0.46 * vario(a.z, a.x)) : null) ?? (t >= 5 && t <= 7 ? a.s * (a.s < 0.6 && dalRuscello(a.x, a.z) < 2.4 ? 1.3 : 0.9) : s);
    scrivi(o, i * 16, p, a.giro, s, sy); if (a.giu) o[i * 16 + 13] -= a.giu; }); return o; });
}
/** Matrice: giro attorno all'asse, poi inclinata col pendio. */
function scrivi(o: Float32Array, k: number, p: { x: number; y: number; z: number; nx: number; ny: number; nz: number }, giro: number, s: number, sy: number) {
  const g = (giro * Math.PI) / 360, l = Math.sqrt(p.nz * p.nz + p.nx * p.nx + (1 + p.ny) ** 2), ax = p.nz / l, az = -p.nx / l, aw = (1 + p.ny) / l, by = Math.sin(g), bw = Math.cos(g);
  const x = ax * bw - az * by, y = aw * by, z = az * bw + ax * by, w = aw * bw;
  o[k] = (1 - 2 * (y * y + z * z)) * s; o[k + 1] = 2 * (x * y + w * z) * s; o[k + 2] = 2 * (x * z - w * y) * s; o[k + 4] = 2 * (x * y - w * z) * sy; o[k + 5] = (1 - 2 * (x * x + z * z)) * sy; o[k + 6] = 2 * (y * z + w * x) * sy; o[k + 8] = 2 * (x * z + w * y) * s; o[k + 9] = 2 * (y * z - w * x) * s; o[k + 10] = (1 - 2 * (x * x + y * y)) * s; o[k + 12] = p.x; o[k + 13] = p.y; o[k + 14] = p.z; o[k + 15] = 1;
}

export type Lavoro = { t: 'forma'; tx: number; tz: number; n: number; lontano: boolean } | { t: 'suolo'; tx: number; tz: number; N: number; M: number } | { t: 'natura'; tx: number; tz: number };
export type Esito<L extends Lavoro> = L extends { t: 'forma' } ? Forma : L extends { t: 'suolo' } ? Suolo : Float32Array[];
export function svolgi<L extends Lavoro>(l: L): Esito<L> { return (l.t === 'forma' ? forma(l.tx, l.tz, l.n, l.lontano) : l.t === 'suolo' ? suolo(l.tx, l.tz, l.N, l.M) : natura(l.tx, l.tz)) as Esito<L>; }
