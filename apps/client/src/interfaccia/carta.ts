// La carta del territorio: suolo dai dati veri della mappa, poi alberi, massi e tetti. Serve alla minimappa e alla mappa grande.
import { caricaMappa, distanzaDalBordo, rumore, strada } from '@vaelora/mappe';
import type { MappaSim } from '@vaelora/protocol';
import { extraDi, suolo, type Extra } from './carta-suolo.ts';
import { alone, poligono, sfuma, tela, type C2, type Tela } from './pennello.ts';

const FETTA = 6; // millisecondi per volta, solo dove il lavoratore in disparte non c'è
export interface Carta { tela: Tela; lato: number; mappa: MappaSim | null; /** la versione fine */ pronta: boolean; /** c'è almeno la bozza: si può mostrare */ bozza: boolean }
const carte = new Map<string, Carta>();

/** Alberi visti dall'alto: chiome irregolari di misure diverse, luce in alto a sinistra e ombra a destra. */
let timbri: Tela[] | null = null; const TINTE = [['#8f9f52', '#4f6330', '#1f2c13'], ['#7c9048', '#415627', '#182410'], ['#9aa55a', '#5a6a34', '#263216'], ['#6f8347', '#384c26', '#141f0e'], ['#b0934e', '#6b5a2c', '#2b230f']];
function chiome(caso: () => number) {
  return (timbri ??= TINTE.flatMap((c) => [0, 1, 2].map(() => {
    const [q, y] = tela(56, 56), foglie = Array.from({ length: 13 }, (_, i) => { const a = i * 2.4 + caso(), r = i ? 5 + caso() * 9 : 0; return [25 + Math.cos(a) * r, 25 + Math.sin(a) * r, 5.5 + caso() * 4.5]; }).sort((p, s) => s[0] + s[1] - p[0] - p[1]);
    y.fillStyle = '#0a0d0566'; for (const [a, b, r] of foglie) { y.beginPath(); y.arc(a + 5, b + 6, r, 0, 7); y.fill(); }
    for (const [a, b, r] of foglie) { y.fillStyle = alone(y, a - r * 0.35, b - r * 0.4, r * 1.35, c[0], c[1], c[2]); y.beginPath(); y.arc(a, b, r, 0, 7); y.fill(); }
    y.globalCompositeOperation = 'source-atop'; y.fillStyle = alone(y, 17, 15, 34, '#fff4c02e', '#0000', '#0a120870'); y.fillRect(0, 0, 56, 56); return q;
  })));
}
/** Tetto di tegole scure visto dall'alto, con il colmo e gli angoli all'insù. Misure in metri. */
function tetto(x: C2, mx: number, mz: number, caldo = false) {
  const g = 0.55, p = poligono(-mx - g, -mz - g, 0, -mz + 0.15, mx + g, -mz - g, mx - 0.1, 0, mx + g, mz + g, 0, mz - 0.15, -mx - g, mz + g, -mx + 0.1, 0); x.save(); x.shadowColor = '#000000b0'; x.shadowBlur = 5; x.shadowOffsetX = 3; x.shadowOffsetY = 4; x.fillStyle = '#2a2522'; x.fill(p); x.restore();
  x.save(); x.clip(p); const [alto, basso] = caldo ? [['#b98a58', '#7a5230'], ['#6e4828', '#3c2414']] : [['#8d8a88', '#56524f'], ['#4a4644', '#262220']];
  x.fillStyle = sfuma(x, 0, -mz - g, 0, 0, alto[1], alto[0]); x.fillRect(-mx - 1, -mz - 1, mx * 2 + 2, mz + 1); x.fillStyle = sfuma(x, 0, 0, 0, mz + g, basso[0], basso[1]); x.fillRect(-mx - 1, 0, mx * 2 + 2, mz + 1);
  x.strokeStyle = '#0000004a'; x.lineWidth = 0.13; for (let a = -mx - g; a < mx + g; a += 0.62) { x.beginPath(); x.moveTo(a, -mz - 1); x.lineTo(a, mz + 1); x.stroke(); } x.restore();
  x.strokeStyle = '#17110d'; x.lineWidth = 0.28; x.stroke(p); x.strokeStyle = caldo ? '#d8b078' : '#b4aca4'; x.lineWidth = 0.42; x.beginPath(); x.moveTo(-mx + 0.4, 0); x.lineTo(mx - 0.4, 0); x.stroke();
}
const TETTI: Record<string, [number, number, boolean?]> = { casa_alta: [6.2, 5.4], padiglione: [5.6, 4.6], casa_bassa: [4.9, 3.7], bancarella: [2.5, 1.8, true], tettoia: [1.7, 1.3, true], portale: [7, 1.9] };
/** quello che sta sopra il suolo */
function cose(x: C2, id: string, mappa: MappaSim, m: number, E: Extra) {
  let seme = 7919; const caso = () => { seme = (seme * 1664525 + 1013904223) >>> 0; return seme / 4294967296; }, lato = mappa.lato, T = chiome(caso), alberi: number[][] = [], lum = id === 'valle_lumeria'; x.imageSmoothingQuality = 'high';
  const tinta = () => (caso() < 0.05 ? 12 : Math.floor(caso() * 4) * 3) + Math.floor(caso() * 3), nel = (a: number, b: number, giro: number, f: () => void) => { x.save(); x.translate((a + lato / 2) / m, (b + lato / 2) / m); x.scale(1 / m, 1 / m); x.rotate(-giro); f(); x.restore(); };
  if (E.NATURA_LUMERIA) { // la natura vera: ogni albero è dove sta nel mondo
    const N = E.NATURA_LUMERIA; for (const k of N.massi) { const r = 0.95 * k.s; if (r < 0.5) continue; nel(k.x, k.z, 0, () => { x.fillStyle = '#0000006a'; x.beginPath(); x.arc(r * 0.35, r * 0.45, r * 1.05, 0, 7); x.fill(); x.fillStyle = alone(x, -r * 0.35, -r * 0.4, r * 1.5, '#b4aa9a', '#6c645a', '#332e29'); x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); }); }
    for (const k of N.cespugli) alberi.push([k.x, k.z, 2.2 * k.s, tinta()]); for (const k of [...N.alberi, ...(N.fondo ?? [])]) alberi.push([k.x, k.z, 7.4 * k.s, tinta()]); if (E.ALBERO_GIGANTE) alberi.push([E.ALBERO_GIGANTE.x, E.ALBERO_GIGANTE.z, 17, 0]);
  } else { const meta = lato / 2 - 6; for (let i = Math.round(lato * lato / 9); i > 0; i--) { // ripiego: boschi a macchie, come il suolo li disegna
    const wx = (caso() * 2 - 1) * meta, wz = (caso() * 2 - 1) * meta, c = caso(), dentro = rumore(wx * 0.055 + 40, wz * 0.055) > 0.5 && rumore(wx * 0.11, wz * 0.11 + 7) > 0.44; if (c > (dentro ? 0.62 : 0.055) || Math.hypot(wx, wz + 8) < 32 || (lum && strada(wx, wz) > 0) || (distanzaDalBordo(wx, wz, lato) < 40 && caso() > 0.14)) continue; alberi.push([wx, wz, 3 + caso() ** 2 * 5.4, tinta()]);
  } }
  if (E.POSE) for (const p of E.POSE) { const s = p.s ?? 1, giro = (p.giro * Math.PI) / 180, q = TETTI[p.m];
    if (p.m === 'ponte') nel(p.x, p.z, giro, () => { x.fillStyle = '#000000a0'; x.fillRect(-1.5, -3.6, 4, 8); x.fillStyle = sfuma(x, -1.9, 0, 1.9, 0, '#8a6238', '#c49a62', '#7a5430'); x.fillRect(-1.9, -4, 3.8, 8); x.strokeStyle = '#2c1a0c'; x.lineWidth = 0.18; for (let a = -4; a <= 4; a += 0.8) { x.beginPath(); x.moveTo(-1.9, a); x.lineTo(1.9, a); x.stroke(); } x.lineWidth = 0.4; x.strokeRect(-1.9, -4, 3.8, 8); });
    else if (p.m.startsWith('rovina')) nel(p.x, p.z, giro, () => { const r = (p.m.endsWith('blocchi') ? 1.1 : p.m.endsWith('arco') ? 1.4 : 0.75) * s; x.fillStyle = '#00000080'; x.fillRect(-r + 0.5, -r + 0.6, r * 2, r * 2); x.fillStyle = sfuma(x, -r, -r, r, r, '#d8cfbc', '#7e7666'); x.fillRect(-r, -r, r * 2, r * 2); });
    else if (q) nel(p.x, p.z, giro, () => tetto(x, q[0] * s, q[1] * s, q[2]));
  } else for (const o of mappa.ostacoli) { if (o.f === 'rett') { if (Math.min(o.mx, o.mz) > 1) nel(o.x, o.z, o.giro, () => tetto(x, o.mx, o.mz)); } else if (o.r > 1) nel(o.x, o.z, 0, () => { x.beginPath(); x.arc(0, 0, o.r, 0, 7); x.fillStyle = '#4a4238'; x.fill(); }); }
  if (E.FORGIA) nel(E.FORGIA.x, E.FORGIA.z, (E.FORGIA.giro * Math.PI) / 180, () => { tetto(x, 5.6, 4.4); x.fillStyle = alone(x, 1.4, 1.4, 2.4, '#ffd070', '#ff7a1ab0', '#ff5a0000'); x.fillRect(-1.2, -1.2, 5.2, 5.2); });
  for (const [wx, wz, g, t] of alberi.sort((p, s) => p[1] - s[1])) x.drawImage(T[t], (wx + lato / 2 - g / 2) / m, (wz + lato / 2 - g / 2) / m, g / m, g / m);
}
/** i pixel del suolo: da un lavoratore in disparte; se il browser non lo permette, a fette nella pagina */
function pixel(id: string, n: number): Promise<Uint8ClampedArray<ArrayBuffer>> {
  const qui = () => new Promise<Uint8ClampedArray<ArrayBuffer>>((va) => { const dati = new Uint8ClampedArray(n * n * 4), riga = suolo(id, n); let y = 0; const giro = () => { const fine = performance.now() + FETTA; while (y < n && performance.now() < fine) { riga(y, dati, y * n * 4); y++; } if (y < n) setTimeout(giro, 4); else va(dati); }; giro(); });
  return new Promise<Uint8ClampedArray<ArrayBuffer>>((va, no) => { const w = new Worker(new URL('./carta-lavoro.ts', import.meta.url), { type: 'module' }); w.onmessage = (e: MessageEvent<{ dati: Uint8ClampedArray<ArrayBuffer> }>) => { w.terminate(); va(e.data.dati); }; w.onerror = (e) => { e.preventDefault(); w.terminate(); no(e); }; w.postMessage({ id, n }); }).catch(qui);
}
/** Prima una bozza piccola, che si vede subito; quella fine si prepara a parte e prende il suo posto quando è finita: mai una carta a metà. */
/** pixel della carta al massimo: oltre peserebbe troppo sulla memoria */ const PIXEL_MASSIMI = 2560;
/** risoluzione: pixel per una mappa di 512 metri; una più grande ne ha in proporzione, così il dettaglio resta lo stesso */
export function carta(id: string, risoluzione = 1024): Carta {
  let c = carte.get(id); if (c) return c;
  let mappa: MappaSim | null = null; try { mappa = caricaMappa(id); } catch { /* mappa non ancora descritta: carta vuota */ }
  const lato = mappa?.lato ?? 512, n = Math.min(PIXEL_MASSIMI, Math.round(risoluzione * Math.max(1, lato / 512))), [q, x] = tela(n, n); c = { tela: q, lato, mappa, pronta: false, bozza: false }; carte.set(id, c);
  x.fillStyle = '#2a2418'; x.fillRect(0, 0, n, n); if (!mappa) { c.pronta = c.bozza = true; return c; }
  const fatta = c, M = mappa, E = extraDi(id), posa = async (k: number) => { const dati = await pixel(id, k), [s, y] = tela(k, k); y.putImageData(new ImageData(dati, k, k), 0, 0); x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, n, n); cose(x, id, M, lato / n, E); };
  void posa(Math.round(n / 6)).then(() => { fatta.bozza = true; return posa(n); }).then(() => { fatta.pronta = true; }); return c;
}
