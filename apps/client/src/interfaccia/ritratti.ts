// Ritratti rotondi. Il Guerriero viene dalla tavola di Daniele; le altre classi hanno il loro emblema: bronzo in rilievo su smalto scuro del colore della classe, finché non ci sono i ritratti dei modelli 3D.
import type { Classe } from '@vaelora/protocol';
import { alone, dipinto, granaSu, sfuma, tela, vela, volume, type C2, type Materia, type Tela } from './pennello.ts';
import guerriero from './img/ritratto-guerriero.webp';

export const M = (chiaro: string, medio: string, scuro: string): Materia => ({ chiaro, medio, scuro }); const P = (d: string) => new Path2D(d);
export const BRONZO = M('#ffe0a0', '#b67a38', '#3f210c'), CHIARO = M('#fff2cc', '#d8a050', '#5a3212'), CUPO = M('#b8854a', '#5e3a1a', '#1c0e06');
/** smalto: buio, colore, luce */
const SMALTO: Record<Classe, [string, string, string]> = { guerriero: ['#1c0605', '#5e130f', '#d85a3a'], ninja: ['#03110f', '#0b423e', '#36b8a8'], eclissario: ['#0b0414', '#351660', '#a064ec'], sciamana: ['#140803', '#5c2408', '#f09a3a'] };
export const due = (x: C2, f: () => void) => { f(); x.save(); x.translate(100, 0); x.scale(-1, 1); f(); x.restore(); };
/** solco inciso: buio in alto, filo di luce sotto */
export const incidi = (x: C2, d: string, g = 1.3) => { const p = P(d); x.save(); x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#fff0c890'; x.lineWidth = g; x.translate(0.6, 0.8); x.stroke(p); x.translate(-0.6, -0.8); x.strokeStyle = '#2a1206'; x.lineWidth = g; x.stroke(p); x.restore(); };
export type Figura = (x: C2) => void;
const FIGURE: Record<Classe, Figura> = {
  // scudo con la lama davanti e le ali di leone
  guerriero: (x) => {
    due(x, () => volume(x, P('M46 34 Q30 20 13 24 Q17 31 23 34 Q14 35 9 41 Q16 45 23 45 Q17 49 14 55 Q26 58 33 54 L46 60Z'), CUPO, [9, 20, 38, 40], { bordo: 1.6, lucido: 0.2 }));
    volume(x, P('M50 24 Q64 33 77 30 Q80 62 50 85 Q20 62 23 30 Q36 33 50 24Z'), BRONZO, [22, 24, 56, 61], { bordo: 2.2, lucido: 0.35 }); incidi(x, 'M50 31 Q61 38 71 36.500 Q72 58 50 77 Q28 58 29 36.500 Q39 38 50 31Z', 1.5);
    volume(x, P('M50 6 L56 17 L55 58 H45 L44 17Z'), CHIARO, [44, 6, 12, 52], { bordo: 1.7, lucido: 0.6 }); incidi(x, 'M50 16 V56', 1.1); volume(x, P('M33 57 Q50 62 67 57 L69 64 Q50 69 31 64Z'), CHIARO, [31, 57, 38, 11], { bordo: 1.6, lucido: 0.4 }); volume(x, P('M46 66 H54 V80 H46Z'), CUPO, [46, 66, 8, 14], { bordo: 1.3 }); volume(x, P('M50 79 A5.500 5.500 0 1 0 50.1 79Z'), CHIARO, [44, 79, 12, 11], { bordo: 1.3, lucido: 0.6 });
  },
  // falce di luna e due pugnali incrociati
  ninja: (x) => {
    volume(x, P('M50 9 A40 40 0 1 0 90 53 A33 33 0 1 1 50 9Z'), BRONZO, [10, 9, 80, 84], { bordo: 2.2, lucido: 0.35 }); incidi(x, 'M37 18 A34 34 0 1 0 82 67', 1.4);
    for (const s of [1, -1]) { x.save(); x.translate(52, 47); x.rotate(s * 0.72); volume(x, P('M0 -40 Q7 -26 5.500 6 H-5.500 Q-7 -26 0 -40Z'), CHIARO, [-7, -40, 14, 46], { bordo: 1.7, lucido: 0.5 }); incidi(x, 'M0 -30 V2', 1.1); volume(x, P('M-11 5 Q0 1 11 5 L10 11 Q0 8 -10 11Z'), BRONZO, [-11, 3, 22, 8], { bordo: 1.4, lucido: 0.4 }); volume(x, P('M-3.500 10 H3.500 L3 28 H-3Z'), CUPO, [-3.5, 10, 7, 18], { bordo: 1.2 }); volume(x, P('M0 26 A5 5 0 1 0 .1 26Z M0 29 A2 2 0 1 1 -.1 29Z'), CHIARO, [-5, 26, 10, 10], { bordo: 1.1 }); x.restore(); }
  },
  // la lama tra due corna, con le ali di fiamma nera
  eclissario: (x) => {
    due(x, () => { volume(x, P('M44 62 Q15 60 10 30 Q8 16 17 7 Q16 28 30 38 Q40 44 46 46Z'), BRONZO, [8, 7, 38, 56], { bordo: 2.1, lucido: 0.35 }); incidi(x, 'M15 20 Q15 40 32 50', 1.3); for (const d of ['M22 32 L17 36', 'M28 38 L23 43', 'M35 43 L31 49']) incidi(x, d, 1.2); volume(x, P('M44 62 Q30 68 20 62 Q24 74 34 76 Q30 82 24 83 Q38 90 47 78Z'), CUPO, [20, 60, 27, 28], { bordo: 1.6, lucido: 0.2 }); });
    volume(x, P('M50 3 L59 20 L57 40 L60 46 L55 74 L50 95 L45 74 L40 46 L43 40 L41 20Z'), CHIARO, [40, 3, 20, 92], { bordo: 1.9, lucido: 0.5 }); incidi(x, 'M50 14 V84', 1.3); volume(x, P('M32 50 Q50 40 68 50 L64 58 Q50 50 36 58Z'), BRONZO, [32, 44, 36, 14], { bordo: 1.7, lucido: 0.4 }); volume(x, P('M50 43 L56 51 L50 60 L44 51Z'), M('#f0d0ff', '#9a4ae8', '#2c0a52'), [44, 43, 12, 17], { bordo: 1.4, lucido: 0.9 });
  },
  // ventaglio di piume sul sole, con i sonagli
  sciamana: (x) => {
    for (const i of [-3, 3, -2, 2, -1, 1, 0]) { x.save(); x.translate(50, 66); x.rotate(i * 0.42); volume(x, P('M-4.500 -14 Q-10.500 -36 0 -58 Q10.500 -36 4.500 -14Z'), i % 2 ? BRONZO : CHIARO, [-9, -58, 18, 44], { bordo: 1.7, lucido: 0.35 }); incidi(x, 'M0 -50 V-16 M0 -30 L-4.500 -36 M0 -30 L4.500 -36 M0 -22 L-4 -28 M0 -22 L4 -28', 1); x.restore(); }
    volume(x, P('M50 48 A17 17 0 1 0 50.1 48Z'), BRONZO, [33, 48, 34, 34], { bordo: 2, lucido: 0.4 }); incidi(x, 'M50 53 A12 12 0 1 0 50.1 53Z', 1.3); volume(x, P('M50 57 A8 8 0 1 0 50.1 57Z'), M('#fff0b8', '#f08a22', '#6a2404'), [42, 57, 16, 16], { bordo: 1.4, lucido: 0.8 });
    due(x, () => { incidi(x, 'M36 78 L30 86', 1.5); volume(x, P('M28 84 A4.600 4.600 0 1 0 28.1 84Z'), CHIARO, [23, 84, 10, 10], { bordo: 1.2, lucido: 0.6 }); }); volume(x, P('M50 84 A5 5 0 1 0 50.1 84Z'), CHIARO, [45, 84, 10, 10], { bordo: 1.2, lucido: 0.6 });
  },
};
/** il medaglione: smalto con i raggi, anello di bronzo e la figura in rilievo. Vale per le classi e per le persone del villaggio (ritratti-persone.ts) */
export function medaglione(q: Tela, [buio, colore, luce]: [string, string, string], figura: Figura, seme: string) {
  const x = q.getContext('2d')!, k = q.width / 100; x.setTransform(k, 0, 0, k, 0, 0); x.fillStyle = alone(x, 42, 34, 68, colore, vela(colore, 1), buio); x.fillRect(0, 0, 100, 100);
  // raggi incisi nello smalto, poi l'anello di bronzo consumato
  x.save(); x.translate(50, 50); for (let i = 0; i < 24; i++) { x.rotate(Math.PI / 12); x.fillStyle = i % 2 ? '#00000030' : vela(luce, 0.1); x.beginPath(); x.moveTo(0, 0); x.lineTo(-6.6, -52); x.lineTo(6.6, -52); x.fill(); } x.restore(); x.fillStyle = alone(x, 50, 48, 40, vela(luce, 0.34), vela(luce, 0)); x.fillRect(0, 0, 100, 100);
  const [s, y] = tela(q.width, q.height); y.setTransform(k, 0, 0, k, 0, 0); volume(y, P('M50 -1 A51 51 0 1 0 50.1 -1Z M50 5.500 A44.500 44.500 0 1 1 49.9 5.500Z'), CUPO, [0, 0, 100, 100], { bordo: 1.4 }); y.save(); y.translate(50, 50); for (let i = 0; i < 36; i++) { y.rotate(Math.PI / 18); y.fillStyle = '#140a04c0'; y.fillRect(-0.7, -49, 1.4, 3); } y.restore();
  y.save(); y.translate(50, 50); y.scale(0.86, 0.86); y.translate(-50, -50); figura(y); y.restore(); dipinto(s, 'emblema' + seme, 0.85);
  x.setTransform(1, 0, 0, 1, 0, 0); x.shadowColor = '#000000e0'; x.shadowBlur = 5 * k; x.shadowOffsetX = 1.2 * k; x.shadowOffsetY = 2 * k; x.drawImage(s, 0, 0); x.shadowColor = 'transparent';
  // luce calda dall'alto a sinistra, buio in basso, grana del metallo
  x.setTransform(k, 0, 0, k, 0, 0); x.globalCompositeOperation = 'soft-light'; x.fillStyle = sfuma(x, 10, 0, 86, 100, '#fff0c8b0', '#80604000', '#000000c0'); x.fillRect(0, 0, 100, 100); x.globalCompositeOperation = 'source-over'; granaSu(x, 100, 100, 0.12, 0.5);
}
export function ritratto(c: Classe, corpo: 'm' | 'f'): Tela {
  const [q, x] = tela(200, 200); q.className = 'ic'; medaglione(q, SMALTO[c], FIGURE[c], c); if (c !== 'guerriero' || corpo !== 'm') return q;
  const i = new Image(); i.onload = () => { x.setTransform(1, 0, 0, 1, 0, 0); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, 200, 200); const o = x.createRadialGradient(100, 89, 44, 100, 100, 111); o.addColorStop(0, '#00000000'); o.addColorStop(1, '#000000b0'); x.fillStyle = o; x.fillRect(0, 0, 200, 200); };
  i.src = guerriero; return q;
}
