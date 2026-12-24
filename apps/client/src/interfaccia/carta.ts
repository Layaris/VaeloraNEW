// La carta del territorio, dipinta dall'altezza vera del terreno: serve alla minimappa e alla mappa grande.
import { altezzaLumeria, caricaMappa, distanzaDalBordo, rumore, strada } from '@vaelora/mappe';
import type { MappaSim } from '@vaelora/protocol';
import { tela, type Tela } from './pennello.ts';

const FETTA = 5; // millisecondi di lavoro per giro: nessuno scatto mentre si gioca
export interface Carta { tela: Tela; lato: number; mappa: MappaSim | null; pronta: boolean }
const carte = new Map<string, Carta>();
const chiaro = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);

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
        const macchia = rumore(wx * 0.055 + 40, wz * 0.055), fine2 = rumore(wx * 0.7, wz * 0.7), piazza = Math.max(0, 1 - Math.hypot(wx, wz + 8) / 34), via = lum ? Math.max(0, strada(wx, wz)) : 0, terra = Math.min(1, Math.max(piazza * 2.2 - fine2 * 0.5, via * 0.9));
        let r = 92 + macchia * 40, g = 98 + macchia * 22, b = 52 + macchia * 14;
        const bosco = macchia > 0.53 && terra < 0.2 ? rumore(wx * 0.22, wz * 0.22 + 7) : 0; if (bosco > 0.42) { const k = Math.min(1, (bosco - 0.42) * 6); r += (44 - r) * k; g += (62 - g) * k; b += (30 - b) * k; }
        const roccia = Math.min(1, Math.max(0, pend * 1.7 - 0.5 + (distanzaDalBordo(wx, wz, lato) < 34 ? 0.5 : 0))); r += (112 - r) * roccia; g += (106 - g) * roccia; b += (94 - b) * roccia;
        r += (168 - r) * terra; g += (134 - g) * terra; b += (88 - b) * terra;
        const k = luce * (0.84 + fine2 * 0.3) * (Math.hypot(wx - centro.x, wz - centro.z) < centro.raggio ? 1.04 : 0.96), j = i * 4;
        riga.data[j] = chiaro(r * k); riga.data[j + 1] = chiaro(g * k); riga.data[j + 2] = chiaro(b * k); riga.data[j + 3] = 255;
      }
      x.putImageData(riga, 0, y); sopra = h; y++;
    }
    if (y < n) requestAnimationFrame(giro); else {
      // ostacoli grandi (case, mura) come sagome di tetto
      for (const o of mappa!.ostacoli) { x.save(); x.translate((o.x + lato / 2) / m, (o.z + lato / 2) / m); x.fillStyle = '#3a2f28'; x.strokeStyle = '#1a1410'; x.lineWidth = 1; if (o.f === 'rett') { x.rotate(-o.giro); x.fillRect(-o.mx / m, -o.mz / m, (o.mx * 2) / m, (o.mz * 2) / m); x.strokeRect(-o.mx / m, -o.mz / m, (o.mx * 2) / m, (o.mz * 2) / m); } else if (o.r > 1) { x.beginPath(); x.arc(0, 0, o.r / m, 0, 7); x.fillStyle = '#33401f'; x.fill(); } x.restore(); }
      fatta.pronta = true;
    }
  };
  giro(); return c;
}
