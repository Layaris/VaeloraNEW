// La carta del territorio, per la minimappa e la mappa grande. La Valle ha la sua carta dipinta (parte A, docs/CONTRATTI.md): si scarica a gioco cominciato e si usa com'è; nomi e livelli li scrive chi la mostra.
// Una mappa senza carta dipinta si disegna qui dai suoi dati: suolo, poi alberi, massi e tetti, a pezzi di pochi millesimi, così il gioco non si ferma mai.
import { caricaMappa, MAPPA_CRIPTA, MAPPA_SALA, MAPPA_TORRI, distanzaDalBordo, rumore, strada } from '@vaelora/mappe';
import type { MappaSim } from '@vaelora/protocol';
import { dopo } from '../grafica/dopo.ts';
import { aPezzi } from './a-pezzi.ts';
import { extraDi, suolo, type Extra } from './carta-suolo.ts';
import { alone, poligono, sfuma, tela, type C2, type Tela } from './pennello.ts';

/** carte dipinte: coprono tutta la mappa, nord in alto. Vale solo finché la mappa ha quel lato */ const DIPINTE: Record<string, { file: string; lato: number }> = { valle_lumeria: { file: '/texture/mondo/mappa_valle.webp', lato: 1024 } };
/** un quadrato della stessa carta con più punti, da mettere sopra quando si ingrandisce. x e z: l'angolo in alto a sinistra */ export interface Vicina { tela: ImageBitmap; x: number; z: number; lato: number }
const VICINE: Record<string, { file: string } & Omit<Vicina, 'tela'>> = { valle_lumeria: { file: '/texture/mondo/mappa_borgo.webp', x: -128, z: -138, lato: 256 } }, vicine = new Map<string, Vicina | null>();
/** null finché non è arrivata, o se non c'è: la carta grande basta. `poi` quando arriva */
export function vicina(id: string, poi?: () => void): Vicina | null {
  const V = VICINE[id]; if (!V || vicine.has(id)) return vicine.get(id) ?? null; vicine.set(id, null);
  void (async () => { const { file, ...q } = V, r = await fetch(file); if (!r.ok) throw new Error(`${file}: ${r.status}`); vicine.set(id, { ...q, tela: await createImageBitmap(await r.blob()) }); poi?.(); })().catch((e) => console.warn('carta vicina', e)); return null;
}
export interface Carta { tela: Tela | ImageBitmap; lato: number; mappa: MappaSim | null; /** la versione fine */ pronta: boolean; /** c'è almeno la bozza: si può mostrare */ bozza: boolean; /** serve adesso: chi apre la mappa non aspetta la fila del dopo */ subito(): Promise<void>; /** il pezzo di lavoro più lungo sulla pagina, in millesimi (docs/36: nessuno sopra 8) */ pezzo: number }
const carte = new Map<string, Carta>();

/** Alberi visti dall'alto: chiome irregolari di misure diverse, luce in alto a sinistra e ombra a destra. */
const timbri: Tela[] = [], TINTE = [['#8f9f52', '#4f6330', '#1f2c13'], ['#7c9048', '#415627', '#182410'], ['#9aa55a', '#5a6a34', '#263216'], ['#6f8347', '#384c26', '#141f0e'], ['#b0934e', '#6b5a2c', '#2b230f']];
function* chiome(caso: () => number) {
  if (timbri.length < TINTE.length * 3) { timbri.length = 0; for (const c of TINTE) for (let i = 0; i < 3; i++) {
    const [q, y] = tela(56, 56), foglie = Array.from({ length: 13 }, (_, i) => { const a = i * 2.4 + caso(), r = i ? 5 + caso() * 9 : 0; return [25 + Math.cos(a) * r, 25 + Math.sin(a) * r, 5.5 + caso() * 4.5]; }).sort((p, s) => s[0] + s[1] - p[0] - p[1]);
    y.fillStyle = '#0a0d0566'; for (const [a, b, r] of foglie) { y.beginPath(); y.arc(a + 5, b + 6, r, 0, 7); y.fill(); }
    for (const [a, b, r] of foglie) { y.fillStyle = alone(y, a - r * 0.35, b - r * 0.4, r * 1.35, c[0], c[1], c[2]); y.beginPath(); y.arc(a, b, r, 0, 7); y.fill(); }
    y.globalCompositeOperation = 'source-atop'; y.fillStyle = alone(y, 17, 15, 34, '#fff4c02e', '#0000', '#0a120870'); y.fillRect(0, 0, 56, 56); timbri.push(q); yield;
  } } return timbri;
}
/** Tetto di tegole scure visto dall'alto, con il colmo e gli angoli all'insù. Misure in metri. */
function tetto(x: C2, mx: number, mz: number, caldo: boolean | 'borgo' = false) {
  const dolce = caldo === 'borgo';
  const g = 0.55, p = poligono(-mx - g, -mz - g, 0, -mz + 0.15, mx + g, -mz - g, mx - 0.1, 0, mx + g, mz + g, 0, mz - 0.15, -mx - g, mz + g, -mx + 0.1, 0); x.save(); x.shadowColor = dolce ? '#1a100870' : '#000000b0'; x.shadowBlur = dolce ? 9 : 5; x.shadowOffsetX = 3; x.shadowOffsetY = 4; x.fillStyle = dolce ? '#4a382c' : '#2a2522'; x.fill(p); x.restore();
  x.save(); x.clip(p); const [alto, basso] = dolce ? [['#b08e74', '#7c5f4c'], ['#6e5241', '#46332a']] : caldo ? [['#b98a58', '#7a5230'], ['#6e4828', '#3c2414']] : [['#8d8a88', '#56524f'], ['#4a4644', '#262220']];
  x.fillStyle = sfuma(x, 0, -mz - g, 0, 0, alto[1], alto[0]); x.fillRect(-mx - 1, -mz - 1, mx * 2 + 2, mz + 1); x.fillStyle = sfuma(x, 0, 0, 0, mz + g, basso[0], basso[1]); x.fillRect(-mx - 1, 0, mx * 2 + 2, mz + 1);
  x.strokeStyle = dolce ? '#20120a38' : '#0000004a'; x.lineWidth = 0.13; for (let a = -mx - g; a < mx + g; a += 0.62) { x.beginPath(); x.moveTo(a, -mz - 1); x.lineTo(a, mz + 1); x.stroke(); } x.restore();
  x.lineJoin = 'round'; if (dolce) for (const [k, w] of [['#3a281c40', 0.9], ['#3a281c70', 0.5], ['#3a281cc0', 0.22]] as const) { x.strokeStyle = k; x.lineWidth = w; x.stroke(p); } else { x.strokeStyle = '#17110d'; x.lineWidth = 0.28; x.stroke(p); } x.strokeStyle = dolce ? '#dcbc98' : caldo ? '#d8b078' : '#b4aca4'; x.lineWidth = 0.42; x.beginPath(); x.moveTo(-mx + 0.4, 0); x.lineTo(mx - 0.4, 0); x.stroke();
}
const TETTI: Record<string, [number, number, boolean?]> = { casa_alta: [6.2, 5.4], padiglione: [5.6, 4.6], casa_bassa: [4.9, 3.7], bancarella: [2.5, 1.8, true], tettoia: [1.7, 1.3, true], portale: [7, 1.9] };
/** quello che sta sopra il suolo, un oggetto per volta */
function* cose(x: C2, id: string, mappa: MappaSim, m: number, E: Extra) {
  let seme = 7919; const caso = () => { seme = (seme * 1664525 + 1013904223) >>> 0; return seme / 4294967296; }, lato = mappa.lato, T = yield* chiome(caso), alberi: number[][] = [], lum = id === 'valle_lumeria'; x.imageSmoothingQuality = 'high';
  const tinta = () => (caso() < 0.05 ? 12 : Math.floor(caso() * 4) * 3) + Math.floor(caso() * 3), nel = (a: number, b: number, giro: number, f: () => void) => { x.save(); x.translate((a + lato / 2) / m, (b + lato / 2) / m); x.scale(1 / m, 1 / m); x.rotate(-giro); f(); x.restore(); };
  if (E.NATURA_LUMERIA) { // la natura vera: ogni albero è dove sta nel mondo
    const N = E.NATURA_LUMERIA; for (const k of N.massi) { const r = 0.95 * k.s; if (r < 0.5) continue; yield; nel(k.x, k.z, 0, () => { x.fillStyle = '#0000006a'; x.beginPath(); x.arc(r * 0.35, r * 0.45, r * 1.05, 0, 7); x.fill(); x.fillStyle = alone(x, -r * 0.35, -r * 0.4, r * 1.5, '#b4aa9a', '#6c645a', '#332e29'); x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); }); }
    for (const [gruppo, g] of [[N.cespugli, 2.2], [N.alberi, 7.4], [N.fondo ?? [], 7.4]] as const) for (const k of gruppo) { alberi.push([k.x, k.z, g * k.s, tinta()]); if (alberi.length % 200 === 0) yield; } if (E.ALBERO_GIGANTE) alberi.push([E.ALBERO_GIGANTE.x, E.ALBERO_GIGANTE.z, 17, 0]);
  } else { const meta = lato / 2 - 6; for (let i = Math.round(lato * lato / 9); i > 0; i--) { if (i % 50 === 0) yield; // ripiego: boschi a macchie, come il suolo li disegna
    const wx = (caso() * 2 - 1) * meta, wz = (caso() * 2 - 1) * meta, c = caso(), dentro = rumore(wx * 0.055 + 40, wz * 0.055) > 0.5 && rumore(wx * 0.11, wz * 0.11 + 7) > 0.44; if (c > (dentro ? 0.62 : 0.055) || Math.hypot(wx, wz + 8) < 32 || (lum && strada(wx, wz) > 0) || (distanzaDalBordo(wx, wz, lato) < 40 && caso() > 0.14)) continue; alberi.push([wx, wz, 3 + caso() ** 2 * 5.4, tinta()]);
  } }
  if (E.POSE) for (const p of E.POSE) { yield; const s = p.s ?? 1, giro = (p.giro * Math.PI) / 180, q = TETTI[p.m];
    if (p.m === 'ponte') nel(p.x, p.z, giro, () => { x.fillStyle = '#000000a0'; x.fillRect(-1.5, -3.6, 4, 8); x.fillStyle = sfuma(x, -1.9, 0, 1.9, 0, '#8a6238', '#c49a62', '#7a5430'); x.fillRect(-1.9, -4, 3.8, 8); x.strokeStyle = '#2c1a0c'; x.lineWidth = 0.18; for (let a = -4; a <= 4; a += 0.8) { x.beginPath(); x.moveTo(-1.9, a); x.lineTo(1.9, a); x.stroke(); } x.lineWidth = 0.4; x.strokeRect(-1.9, -4, 3.8, 8); });
    else if (p.m.startsWith('rovina')) nel(p.x, p.z, giro, () => { const r = (p.m.endsWith('blocchi') ? 1.1 : p.m.endsWith('arco') ? 1.4 : 0.75) * s; x.fillStyle = '#00000080'; x.fillRect(-r + 0.5, -r + 0.6, r * 2, r * 2); x.fillStyle = sfuma(x, -r, -r, r, r, '#d8cfbc', '#7e7666'); x.fillRect(-r, -r, r * 2, r * 2); });
    else if (q) nel(p.x, p.z, giro, () => tetto(x, q[0] * s, q[1] * s, q[2]));
  } else for (const o of mappa.ostacoli) { yield; if (o.f === 'rett') { if (Math.min(o.mx, o.mz) > 1) nel(o.x, o.z, o.giro, () => tetto(x, o.mx, o.mz)); } else if (o.r > 1) nel(o.x, o.z, 0, () => { x.beginPath(); x.arc(0, 0, o.r, 0, 7); x.fillStyle = '#4a4238'; x.fill(); }); }
  yield; if (E.FORGIA) nel(E.FORGIA.x, E.FORGIA.z, (E.FORGIA.giro * Math.PI) / 180, () => { tetto(x, 5.6, 4.4); x.fillStyle = alone(x, 1.4, 1.4, 2.4, '#ffd070', '#ff7a1ab0', '#ff5a0000'); x.fillRect(-1.2, -1.2, 5.2, 5.2); });
  /* dal fondo verso di noi, a strisce di pochi metri: metterli in fila tutti insieme è un pezzo troppo lungo */ const file: number[][][] = Array.from({ length: 64 }, () => []); for (const [i, a] of alberi.entries()) { file[Math.max(0, Math.min(63, Math.floor((a[1] / lato + 0.5) * 64)))]!.push(a); if (i % 400 === 0) yield; }
  for (const fila of file) for (const [wx, wz, g, t] of fila.sort((p, s) => p[1] - s[1])) { yield; x.drawImage(T[t], (wx + lato / 2 - g / 2) / m, (wz + lato / 2 - g / 2) / m, g / m, g / m); }
}
/** Il villaggio visto dall'alto, nitido, per quando la carta è ingrandita: sulle stesse case della carta dipinta (che lì si sgrana), più il portale, le bancarelle e gli steccati. x e z: l'angolo in alto a sinistra; largo e alto in metri */
export interface Borgo { tela: Tela; x: number; z: number; largo: number; alto: number }
const borghi = new Map<string, Borgo | null>(), PUNTI = 10, /** nella carta dipinta le case sono tutte uguali e più grandi del vero, mezza larghezza e mezza altezza: attorno al tetto torna il colore del prato */ DIPINTA = [6.8, 5.4] as const;
export function borgo(id: string): Borgo | null {
  if (borghi.has(id)) return borghi.get(id)!; const c = carta(id); if (!c.pronta) return null; const E = extraDi(id), casa = c.mappa?.sicure?.[0], pose = casa ? (E.POSE ?? []).filter((p) => Math.hypot(p.x - casa.x, p.z - casa.z) < casa.raggio) : []; if (!casa || !pose.length) { borghi.set(id, null); return null; }
  const R = casa.raggio, B: Borgo = { tela: tela(R * 2 * PUNTI, R * 2 * PUNTI)[0], x: casa.x - R, z: casa.z - R, largo: R * 2, alto: R * 2 }, x = B.tela.getContext('2d')!; x.scale(PUNTI, PUNTI);
  const nel = (p: { x: number; z: number; giro: number }, f: () => void) => { x.save(); x.translate(p.x - B.x, p.z - B.z); x.rotate((-p.giro * Math.PI) / 180); f(); x.restore(); };
  if (c.tela instanceof ImageBitmap) { // le case dipinte: sopra, il colore di quello che hanno attorno, sfumato
    const s = c.tela.width / c.lato, n = Math.ceil(26 * s), [, y] = tela(n, n), via = (p: { x: number; z: number; giro: number }) => {
      y.drawImage(c.tela, (p.x + c.lato / 2) * s - n / 2, (p.z + c.lato / 2) * s - n / 2, n, n, 0, 0, n, n); const d = y.getImageData(0, 0, n, n).data, T = [0, 0, 0]; let quanti = 0; const chiari: number[][] = [];
      for (let i = 0; i < n * n; i++) { const a = Math.hypot((i % n) - n / 2, Math.floor(i / n) - n / 2) / s; if (a < 9.5 || a > 12.5) continue; const k = [d[i * 4]!, d[i * 4 + 1]!, d[i * 4 + 2]!]; if (k[1]! - k[2]! > 22) chiari.push(k); }
      for (const k of chiari.sort((p, q) => p[0]! + p[1]! - q[0]! - q[1]!).slice(Math.floor(chiari.length * 0.35), Math.ceil(chiari.length * 0.8))) { k.forEach((v, i) => { T[i]! += v; }); quanti++; } if (!quanti) return; const k = `rgb(${T.map((v) => Math.round(v / quanti)).join()})`;
      nel(p, () => { x.shadowColor = k; x.shadowBlur = 14; x.fillStyle = k; for (let i = 0; i < 2; i++) x.fillRect(-DIPINTA[0], -DIPINTA[1], DIPINTA[0] * 2, DIPINTA[1] * 2); }); };
    for (const p of pose) if (TETTI[p.m] && !TETTI[p.m]![2]) via(p); if (E.FORGIA) via(E.FORGIA);
  }
  for (const p of pose) if (p.m === 'staccionata') nel(p, () => { x.fillStyle = '#1a100860'; x.fillRect(-0.9, 0.2, 2.3, 0.8); x.fillStyle = '#4a2c14'; x.fillRect(-1.2, -0.45, 2.4, 0.95); x.fillStyle = '#e0b072'; x.fillRect(-1.2, -0.28, 2.4, 0.5); x.fillStyle = '#7a4c24'; for (const a of [-1, 0, 1]) x.fillRect(a - 0.2, -0.6, 0.4, 1.2); }); else if (p.m === 'pozzo') nel(p, () => { x.fillStyle = '#2a2420'; x.beginPath(); x.arc(0, 0, 1.5, 0, 7); x.fill(); x.fillStyle = '#a89c8a'; x.beginPath(); x.arc(0, 0, 1.2, 0, 7); x.fill(); x.fillStyle = '#2f5a68'; x.beginPath(); x.arc(0, 0, 0.75, 0, 7); x.fill(); });
  for (const p of pose) { const q = TETTI[p.m], s = p.s ?? 1; if (!q) continue; nel(p, () => {
    if (p.m === 'portale') { for (const a of [-4.4, 4.4]) { x.fillStyle = '#3a1410'; x.fillRect(a * s - 0.8, -1.9, 1.6, 3.8); } tetto(x, q[0] * s, q[1] * s, 'borgo'); x.strokeStyle = '#d0402a'; x.lineWidth = 0.7; x.beginPath(); x.moveTo(-q[0] * s + 0.4, 0); x.lineTo(q[0] * s - 0.4, 0); x.stroke(); }
    else tetto(x, q[0] * s, q[1] * s, q[2] ?? 'borgo'); }); }
  if (E.FORGIA) nel(E.FORGIA, () => { tetto(x, 4.2, 3.2, 'borgo'); x.fillStyle = alone(x, 1.4, 1.4, 2.4, '#ffd070', '#ff7a1ab0', '#ff5a0000'); x.fillRect(-1.2, -1.2, 5.2, 5.2); });
  borghi.set(id, B); return B;
}
/** i pixel del suolo: da un lavoratore in disparte; se il browser non lo permette, a fette nella pagina */
function pixel(id: string, n: number, segna: (ms: number) => void): Promise<Uint8ClampedArray<ArrayBuffer>> {
  const qui = async () => { const dati = new Uint8ClampedArray(n * n * 4), riga = suolo(id, n); await aPezzi((function* () { for (let y = 0; y < n; y++) { riga(y, dati, y * n * 4); yield; } })(), segna); return dati; };
  return new Promise<Uint8ClampedArray<ArrayBuffer>>((va, no) => { const w = new Worker(new URL('./carta-lavoro.ts', import.meta.url), { type: 'module' }); w.onmessage = (e: MessageEvent<{ dati: Uint8ClampedArray<ArrayBuffer> }>) => { w.terminate(); va(e.data.dati); }; w.onerror = (e) => { e.preventDefault(); w.terminate(); no(e); }; w.postMessage({ id, n }); }).catch(qui);
}
/** una carta disegnata dai dati è di riserva: un punto ogni metro basta, e il lavoro resta corto */ const PIXEL_MASSIMI = 1024, STRISCIA = 24, /** il browser mette da parte i disegni e li fa tutti insieme, anche un decimo di secondo dopo: ogni tanti si chiede un punto, e lì li deve fare */ TANTI = 60;
/** tutto quello che si fa sulla pagina per una carta di k punti, un passo breve per volta */
export function* passi(x: C2, id: string, mappa: MappaSim, k: number, dati: Uint8ClampedArray<ArrayBuffer>) { for (let y = 0; y < k; y += STRISCIA) { const alte = Math.min(STRISCIA, k - y); x.putImageData(new ImageData(dati.subarray(y * k * 4, (y + alte) * k * 4), k, alte), 0, y); yield; } let i = 0; if (id === MAPPA_CRIPTA || id === MAPPA_TORRI || id === MAPPA_SALA) return; /* il campo di guerra è già tutto nel suolo; */ /* sottoterra non ci sono né alberi né case */ for (const _ of cose(x, id, mappa, mappa.lato / k, extraDi(id))) { if (++i % TANTI === 0) x.getImageData(0, 0, 1, 1); yield; } }
/** Senza carta dipinta: prima una bozza piccola, che si vede subito; quella fine si prepara a parte e prende il suo posto quando è finita: mai una carta a metà. */
async function calcola(c: Carta, id: string, n: number) {
  const segna = (ms: number) => { c.pezzo = Math.max(c.pezzo, ms); };
  for (const k of [Math.round(n / 6), n]) {
    const dati = await pixel(id, k, segna), q = tela(k, k)[0], x = q.getContext('2d', { willReadFrequently: true })!; await aPezzi(passi(x, id, c.mappa!, k, dati), segna);
    c.tela = q; c.bozza = true; } c.pronta = true;
}
/** scaricata e aperta fuori dalla pagina: qui resta solo da usarla */
async function apriDipinta(c: Carta, file: string) { const r = await fetch(file); if (!r.ok) throw new Error(`${file}: ${r.status}`); c.tela = await createImageBitmap(await r.blob()); c.bozza = c.pronta = true; }
/** risoluzione: pixel per una mappa di 512 metri, quando la carta si calcola; una più grande ne ha in proporzione, così il dettaglio resta lo stesso */
export function carta(id: string, risoluzione = 1024): Carta {
  const gia = carte.get(id); if (gia) return gia;
  let mappa: MappaSim | null = null; try { mappa = caricaMappa(id); } catch { /* mappa non ancora descritta: carta vuota */ }
  const lato = mappa?.lato ?? 512, n = Math.min(PIXEL_MASSIMI, Math.round(risoluzione * Math.max(1, lato / 512))), [q, x] = tela(8, 8), dipinta = DIPINTE[id]; x.fillStyle = '#2a2418'; x.fillRect(0, 0, 8, 8);
  let lavoro: Promise<void> | null = null; const c: Carta = { tela: q, lato, mappa, pronta: !mappa, bozza: !mappa, pezzo: 0, subito: () => (lavoro ??= !mappa ? Promise.resolve() : dipinta?.lato === lato ? apriDipinta(c, dipinta.file).catch((e) => { console.warn('carta dipinta', e); return calcola(c, id, n); }) : calcola(c, id, n)) };
  carte.set(id, c); if (mappa) dopo(c.subito, true); return c;
}
