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
/** Alberi visti dall'alto: chiome tonde con luce a sinistra e ombra a destra. */
function chiome(x: CanvasRenderingContext2D, n: number, m: number, lato: number, lum: boolean) {
  const timbri = [['#a3b45c', '#5a7030', '#243214'], ['#8ea354', '#48602a', '#1b2a10'], ['#c0a052', '#73602c', '#2e240f']].map((c) => { const [q, y] = tela(40, 40); y.fillStyle = '#00000070'; y.beginPath(); y.arc(23, 24, 14, 0, 7); y.fill(); for (let i = 0; i < 9; i++) { const a = i * 0.7, r = i ? 7.5 : 0; y.fillStyle = alone(y, 17 + Math.cos(a) * r - 2, 17 + Math.sin(a) * r - 3, 8.5, c[0], c[1], c[2]); y.beginPath(); y.arc(18 + Math.cos(a) * r, 18 + Math.sin(a) * r, 6.6, 0, 7); y.fill(); } return q; });
  const passo = 3.4, meta = lato / 2 - 6; x.imageSmoothingQuality = 'high';
  for (let z = -meta; z < meta; z += passo) for (let a = -meta; a < meta; a += passo) {
    const c = rumore(a * 7.3 + 0.5, z * 7.3 + 0.5), d = rumore(z * 5.1 + 0.5, a * 5.1 + 0.5), wx = a + (c - 0.5) * 3, wz = z + (d - 0.5) * 3, dentro = nelBosco(wx, wz, rumore(wx * 0.055 + 40, wz * 0.055));
    if (!(dentro ? c > 0.3 : c > 0.86) || Math.hypot(wx, wz + 8) < 32 || (lum && strada(wx, wz) > 0)) continue;
    const g = (5 + d * 3.6) / m; x.drawImage(timbri[c * 10 % 1 > 0.86 ? 2 : d > 0.5 ? 1 : 0], (wx + lato / 2) / m - g / 2, (wz + lato / 2) / m - g / 2, g, g);
  }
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
        const macchia = rumore(wx * 0.055 + 40, wz * 0.055), fine2 = rumore(wx * 0.19 + 3, wz * 0.19) * 0.6 + rumore(wx * 0.47, wz * 0.47 + 9) * 0.4, piazza = Math.max(0, 1 - Math.hypot(wx, wz + 8) / 34), via = lum ? Math.max(0, strada(wx, wz)) : 0, terra = Math.min(1, Math.max(0, Math.max(piazza * 2.3 - fine2 * 0.9, via * 1.25 - fine2 * 0.55))), orlo = terra * (1 - terra) * 4;
        let r = 74 + macchia * 46 + fine2 * 16, g = 84 + macchia * 26 + fine2 * 12, b = 42 + macchia * 18;
        const folto = Math.max(0, Math.min(1, (macchia - 0.44) * 8)) * Math.max(0, Math.min(1, (rumore(wx * 0.11, wz * 0.11 + 7) - 0.36) * 6)) * (1 - terra); r *= 1 - folto * 0.34; g *= 1 - folto * 0.28; b *= 1 - folto * 0.32;
        const roccia = Math.min(1, Math.max(0, pend * 1.7 - 0.5 + (distanzaDalBordo(wx, wz, lato) < 34 ? 0.5 : 0))); r += (112 - r) * roccia; g += (106 - g) * roccia; b += (94 - b) * roccia;
        r += (172 - r) * terra - orlo * 16; g += (142 - g) * terra - orlo * 14; b += (100 - b) * terra - orlo * 10;
        const k = luce * (0.9 + fine2 * 0.2) * (Math.hypot(wx - centro.x, wz - centro.z) < centro.raggio ? 1.04 : 0.96), j = i * 4;
        riga.data[j] = chiaro(r * k); riga.data[j + 1] = chiaro(g * k); riga.data[j + 2] = chiaro(b * k); riga.data[j + 3] = 255;
      }
      x.putImageData(riga, 0, y); sopra = h; y++;
    }
    if (y < n) requestAnimationFrame(giro); else {
      chiome(x, n, m, lato, lum);
      // ostacoli grandi (case, mura) come sagome di tetto
      for (const o of mappa!.ostacoli) { x.save(); x.translate((o.x + lato / 2) / m, (o.z + lato / 2) / m); x.fillStyle = '#3a2f28'; x.strokeStyle = '#1a1410'; x.lineWidth = 1; if (o.f === 'rett') { x.rotate(-o.giro); x.fillRect(-o.mx / m, -o.mz / m, (o.mx * 2) / m, (o.mz * 2) / m); x.strokeRect(-o.mx / m, -o.mz / m, (o.mx * 2) / m, (o.mz * 2) / m); } else if (o.r > 1) { x.beginPath(); x.arc(0, 0, o.r / m, 0, 7); x.fillStyle = '#33401f'; x.fill(); } x.restore(); }
      fatta.pronta = true;
    }
  };
  giro(); return c;
}
