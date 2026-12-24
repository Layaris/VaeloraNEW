// La carta del territorio, dipinta dall'altezza vera del terreno: serve alla minimappa e alla mappa grande.
import { altezzaLumeria, caricaMappa, distanzaDalBordo, rumore, strada } from '@vaelora/mappe';
import type { MappaSim } from '@vaelora/protocol';
import { alone, tela, type Tela } from './pennello.ts';

const FETTA = 5; // millisecondi di lavoro per giro: nessuno scatto mentre si gioca
export interface Carta { tela: Tela; lato: number; mappa: MappaSim | null; pronta: boolean }
const carte = new Map<string, Carta>();
const chiaro = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);

/** Dove la carta segna il bosco: le stesse macchie della vegetazione rada, a cartina. */
const nelBosco = (wx: number, wz: number, macchia: number) => macchia > 0.5 && rumore(wx * 0.11, wz * 0.11 + 7) > 0.44;
/** Alberi visti dall'alto: chiome irregolari di misure diverse, luce in alto a sinistra e ombra a destra. */
function chiome(x: CanvasRenderingContext2D, m: number, lato: number, lum: boolean) {
  let seme = 7919; const caso = () => { seme = (seme * 1664525 + 1013904223) >>> 0; return seme / 4294967296; };
  const tinte = [['#8f9f52', '#4f6330', '#1f2c13'], ['#7c9048', '#415627', '#182410'], ['#9aa55a', '#5a6a34', '#263216'], ['#6f8347', '#384c26', '#141f0e'], ['#b0934e', '#6b5a2c', '#2b230f']];
  const timbri = tinte.flatMap((c) => [0, 1, 2].map(() => {
    const [q, y] = tela(56, 56), foglie = Array.from({ length: 13 }, (_, i) => { const a = i * 2.4 + caso(), r = i ? 5 + caso() * 9 : 0; return [25 + Math.cos(a) * r, 25 + Math.sin(a) * r, 5.5 + caso() * 4.5]; }).sort((p, s) => s[0] + s[1] - p[0] - p[1]);
    y.fillStyle = '#0a0d0566'; for (const [a, b, r] of foglie) { y.beginPath(); y.arc(a + 5, b + 6, r, 0, 7); y.fill(); }
    for (const [a, b, r] of foglie) { y.fillStyle = alone(y, a - r * 0.35, b - r * 0.4, r * 1.35, c[0], c[1], c[2]); y.beginPath(); y.arc(a, b, r, 0, 7); y.fill(); }
    y.globalCompositeOperation = 'source-atop'; y.fillStyle = alone(y, 17, 15, 34, '#fff4c02e', '#0000', '#0a120870'); y.fillRect(0, 0, 56, 56); return q;
  }));
  const meta = lato / 2 - 6, alberi: number[][] = []; x.imageSmoothingQuality = 'high';
  for (let i = Math.round(lato * lato / 9); i > 0; i--) {
    const wx = (caso() * 2 - 1) * meta, wz = (caso() * 2 - 1) * meta, c = caso(), dentro = nelBosco(wx, wz, rumore(wx * 0.055 + 40, wz * 0.055));
    if (c > (dentro ? 0.62 : 0.055) || Math.hypot(wx, wz + 8) < 32 || (lum && strada(wx, wz) > 0)) continue;
    alberi.push([wx, wz, 3 + caso() ** 2 * 5.4, (caso() < 0.05 ? 12 : Math.floor(caso() * 4) * 3) + Math.floor(caso() * 3)]);
  }
  for (const [wx, wz, g, t] of alberi.sort((p, s) => p[1] - s[1])) x.drawImage(timbri[t], (wx + lato / 2 - g / 2) / m, (wz + lato / 2 - g / 2) / m, g / m, g / m);
}
export function carta(id: string, risoluzione = 1024): Carta {
  let c = carte.get(id); if (c) return c;
  let mappa: MappaSim | null = null; try { mappa = caricaMappa(id); } catch { /* mappa non ancora descritta: carta vuota */ }
  const lato = mappa?.lato ?? 512, n = risoluzione, [q, x] = tela(n, n), m = lato / n; c = { tela: q, lato, mappa, pronta: false }; carte.set(id, c);
  x.fillStyle = '#4a4a30'; x.fillRect(0, 0, n, n); if (!mappa) { c.pronta = true; return c; }
  const lum = id === 'valle_lumeria', alt = mappa.altezza, fatta = c; let y = 0, sopra: Float32Array | null = null;
  const centro = mappa.sicure[0] ?? { x: 0, z: 0, raggio: 40 };
  const giro = () => {
    const fine = performance.now() + FETTA;
    while (y < n && performance.now() < fine) {
      const riga = x.createImageData(n, 1), h = new Float32Array(n), wz = (y + 0.5) * m - lato / 2;
      for (let i = 0; i < n; i++) h[i] = lum ? altezzaLumeria((i + 0.5) * m - lato / 2, wz) : alt((i + 0.5) * m - lato / 2, wz);
      for (let i = 0; i < n; i++) {
        const wx = (i + 0.5) * m - lato / 2, dx = (h[i] - (h[i - 1] ?? h[i])) / m, dz = (h[i] - (sopra ? sopra[i] : h[i])) / m, luce = 1 + (dx + dz) * 0.62, pend = Math.hypot(dx, dz);
        const macchia = rumore(wx * 0.055 + 40, wz * 0.055), fine2 = rumore(wx * 0.19 + 3, wz * 0.19) * 0.6 + rumore(wx * 0.47, wz * 0.47 + 9) * 0.4, piazza = Math.max(0, 1 - Math.hypot(wx, wz + 8) / 34), via = lum ? Math.max(0, strada(wx, wz)) * Math.min(1, Math.max(0, (13 - wz) / 12)) : 0, terra = Math.min(1, Math.max(0, Math.max(piazza * 2.3 - fine2 * 0.9, via * 1.25 - fine2 * 0.55))), orlo = terra * (1 - terra) * 4;
        const nuda = Math.max(0, Math.min(1, (rumore(wx * 0.028 + 71, wz * 0.028) * 0.62 + fine2 * 0.5 - 0.5) * 3.4)); let r = 60 + macchia * 34 + fine2 * 20, g = 68 + macchia * 20 + fine2 * 15, b = 34 + macchia * 14 + fine2 * 6; r += (112 - r) * nuda * 0.8; g += (92 - g) * nuda * 0.8; b += (62 - b) * nuda * 0.8;
        const folto = Math.max(0, Math.min(1, (macchia - 0.44) * 8)) * Math.max(0, Math.min(1, (rumore(wx * 0.11, wz * 0.11 + 7) - 0.36) * 6)) * (1 - terra); r *= 1 - folto * 0.34; g *= 1 - folto * 0.28; b *= 1 - folto * 0.32;
        const roccia = Math.min(1, Math.max(0, pend * 1.7 - 0.5 + (distanzaDalBordo(wx, wz, lato) < 34 ? 0.5 : 0))); r += (112 - r) * roccia; g += (106 - g) * roccia; b += (94 - b) * roccia;
        r += (150 + fine2 * 18 - r) * terra - orlo * 18; g += (121 + fine2 * 16 - g) * terra - orlo * 16; b += (84 + fine2 * 12 - b) * terra - orlo * 12;
        const k = luce * (0.9 + fine2 * 0.2) * (Math.hypot(wx - centro.x, wz - centro.z) < centro.raggio ? 1.04 : 0.96), j = i * 4;
        riga.data[j] = chiaro(r * k); riga.data[j + 1] = chiaro(g * k); riga.data[j + 2] = chiaro(b * k); riga.data[j + 3] = 255;
      }
      x.putImageData(riga, 0, y); sopra = h; y++;
    }
    if (y < n) requestAnimationFrame(giro); else {
      chiome(x, m, lato, lum);
      // ostacoli grandi (case, mura) come sagome di tetto
      for (const o of mappa!.ostacoli) { x.save(); x.translate((o.x + lato / 2) / m, (o.z + lato / 2) / m); x.fillStyle = '#3a2f28'; x.strokeStyle = '#1a1410'; x.lineWidth = 1; if (o.f === 'rett') { x.rotate(-o.giro); x.fillRect(-o.mx / m, -o.mz / m, (o.mx * 2) / m, (o.mz * 2) / m); x.strokeRect(-o.mx / m, -o.mz / m, (o.mx * 2) / m, (o.mz * 2) / m); } else if (o.r > 1) { x.beginPath(); x.arc(0, 0, o.r / m, 0, 7); x.fillStyle = '#33401f'; x.fill(); } x.restore(); }
      fatta.pronta = true;
    }
  };
  giro(); return c;
}
