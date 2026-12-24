// Gli emblemi delle persone del villaggio, per i dialoghi: lo stesso medaglione delle classi (ritratti.ts) con il mestiere di ognuno, finché non ci sono i ritratti dei modelli 3D.
import { brilla, tela, volume, type Tela } from './pennello.ts';
import { BRONZO, due, incidi, M, medaglione, type Figura } from './ritratti.ts';

const P = (d: string) => new Path2D(d), CHIARO = M('#fff2cc', '#d8a050', '#5a3212'), CUPO = M('#b8854a', '#5e3a1a', '#1c0e06'), FERRO = M('#e8e2d4', '#8c8478', '#2a241c');
interface Persona { smalto: [string, string, string]; figura: Figura }
const PERSONE: Record<string, Persona> = {
  // l'elmo della Guardia del Borgo: coppo a spicchi con il pennacchio rosso, fascia sulla fronte e paranuca di lamelle legate, su due lance
  capitano: { smalto: ['#050b1c', '#12295c', '#5a86e0'], figura: (x) => {
    const ROSSO = M('#ff9a78', '#b8321e', '#3c0a06');
    due(x, () => { volume(x, P('M4 97 L76 16 L79 19 L8 100Z'), CUPO, [4, 16, 75, 84], { bordo: 1.2 }); volume(x, P('M75 23 L74 14 L94 -3 L85 20 L79 25Z'), M('#f4f0e6', '#a8a298', '#3a342c'), [74, -3, 20, 28], { bordo: 1.3, lucido: 0.5 }); incidi(x, 'M78 21 L91 2', 1.1); volume(x, P('M70 22 L79 29 Q80 37 76 42 Q74 36 71 41 Q70 34 66 37 Q65 28 70 22Z'), ROSSO, [65, 22, 15, 20], { bordo: 1.1 }); });
    x.fillStyle = '#0a0503'; x.fill(P('M29 44 H71 L69 84 Q50 94 31 84Z'));   // dentro è buio: non è il volto di nessuno
    due(x, () => { for (let r = 3; r >= 0; r--) { const y = 47 + r * 10.5, giro = r * 3.4; for (let i = 3; i >= 0; i--) { const a = 63 + i * 5.6 + giro * (0.35 + i * 0.24), k = 1.5 + r * 0.35, y1 = y + i * 1.1; volume(x, P(`M${a} ${y1} h6.4 l${k} 11 q-3.600 3 -7.200 .4Z`), r % 2 ? CUPO : BRONZO, [a, y1, 8, 13], { bordo: 0.9, lucido: 0.25 }); x.fillStyle = '#d8402a'; x.fillRect(a + 2.6, y1 + 5.6, 2.3, 1.5); } } });
    due(x, () => volume(x, P('M64 45 L73 45 Q74 60 67 73 L60 79 Q64 62 64 45Z'), CUPO, [60, 45, 14, 34], { bordo: 1.3 })); incidi(x, 'M38 78 Q50 90 62 78', 2);
    volume(x, P('M46 9 Q34 3 27 13 Q22 22 25 31 Q30 22 37 20 Q33 27 36 32 Q41 20 50 17Z'), ROSSO, [22, 4, 28, 28], { bordo: 1.3, lucido: 0.3 }); for (const d of ['M43 11 Q32 11 27 24', 'M46 14 Q38 17 36 27']) incidi(x, d, 0.9);
    volume(x, P('M24 45 Q24 20 47 15 H53 Q76 20 76 45 Q50 37 24 45Z'), BRONZO, [24, 15, 52, 30], { bordo: 2, lucido: 0.5 }); due(x, () => { incidi(x, 'M53 15.500 Q62 24 61 39', 1.5); incidi(x, 'M55 16 Q71 24 71 42', 1.3); for (const [a, b] of [[57.4, 25], [59, 33], [66.8, 28], [69, 36]] as const) { x.fillStyle = '#ffe9b0'; x.beginPath(); x.arc(a, b, 1, 0, 7); x.fill(); } });
    volume(x, P('M46.500 16 L48 7 L50 1 L52 7 L53.500 16Z'), CHIARO, [46, 1, 8, 15], { bordo: 1.3, lucido: 0.6 }); volume(x, P('M20 47 Q50 34 80 47 L79 55 Q50 43 21 55Z'), CHIARO, [20, 37, 60, 18], { bordo: 1.8, lucido: 0.5 }); volume(x, P('M50 30 L56 38 L54 49 L50 53 L46 49 L44 38Z'), CHIARO, [44, 30, 12, 23], { bordo: 1.5, lucido: 0.6 }); volume(x, P('M50 37 A3.600 3.600 0 1 0 50.1 37Z'), ROSSO, [46, 37, 8, 8], { bordo: 0.9, lucido: 0.9 });
  } },
  // il martello sull'incudine, con il ferro rosso
  fabbro: { smalto: ['#180602', '#5a1e08', '#ff8a34'], figura: (x) => {
    volume(x, P('M8 54 H66 Q80 53 93 45 Q92 66 68 71 L63 80 H37 L33 71 Q15 68 8 54Z'), FERRO, [8, 45, 85, 35], { bordo: 2, lucido: 0.3 }); volume(x, P('M31 79 H69 L78 94 H22Z'), FERRO, [22, 79, 56, 15], { bordo: 1.8 }); incidi(x, 'M16 58 H68 Q80 57 87 53', 1.3);
    volume(x, P('M22 47 H60 L58 54 H24Z'), M('#fff0a0', '#ff7a1a', '#8a1e04'), [22, 47, 38, 7], { bordo: 1, lucido: 0.9 }); x.save(); x.shadowColor = '#ff8a2a'; x.shadowBlur = 14; x.fillStyle = '#ffb040a0'; x.fill(P('M26 48 H56 L55 51 H27Z')); x.restore();
    x.save(); x.translate(54, 34); x.rotate(-0.62); volume(x, P('M-4 -4 H4 L5 44 H-5Z'), CUPO, [-5, -4, 10, 48], { bordo: 1.5 }); volume(x, P('M-22 -17 H17 L24 -11 V-3 L17 2 H-22 Z'), CHIARO, [-22, -17, 46, 19], { bordo: 2, lucido: 0.5 }); incidi(x, 'M-15 -16 V1 M11 -16 V1', 1.3); x.restore();
    for (const d of ['M20 40 L12 32', 'M30 38 L26 27', 'M66 44 L74 38']) brilla(x, P(d), '#ffb040', 1.8, 0.9);
  } },
  // la strada che si divide in due, sotto una stella
  maestro_vie: { smalto: ['#03110f', '#0c4a44', '#5ad8c0'], figura: (x) => {
    volume(x, P('M42 97 L44 70 Q44 58 34 50 L20 38 L13 45 L10 20 L35 23 L28 30 L43 43 Q48 48 50 54 Q52 48 57 43 L72 30 L65 23 L90 20 L87 45 L80 38 L66 50 Q56 58 56 70 L58 97Z'), BRONZO, [10, 20, 80, 77], { bordo: 2.2, lucido: 0.4 });
    due(x, () => incidi(x, 'M48 92 L48.500 70 Q48 60 38 50 L22 34', 1.4)); volume(x, P('M50 2 L55 15 L68 16 L58 25 L61 38 L50 31 L39 38 L42 25 L32 16 L45 15Z'), CHIARO, [32, 2, 36, 36], { bordo: 1.7, lucido: 0.7 }); volume(x, P('M50 15 A6 6 0 1 0 50.1 15Z'), M('#e0fff4', '#3ad0b0', '#06443c'), [44, 15, 12, 12], { bordo: 1.1, lucido: 0.9 });
  } },
  // il libro aperto e la pietra
  saggio: { smalto: ['#0b0416', '#35176a', '#b48aff'], figura: (x) => {
    for (const [r, a] of [[24, 0.75], [32, 0.5], [40, 0.3]] as const) { const p = new Path2D(); p.arc(50, 32, r, Math.PI * 1.12, Math.PI * 1.88); brilla(x, p, '#c8a4ff', 2, a); }
    volume(x, P('M50 6 L61 24 L57 50 L50 58 L43 50 L39 24Z'), M('#f4e6ff', '#9a5af0', '#2a0c5a'), [39, 6, 22, 52], { bordo: 1.7, lucido: 0.9 }); incidi(x, 'M50 8 L47 26 L50 56 M47 26 L40 24 M47 26 L60 25', 1);
    due(x, () => { volume(x, P('M50 66 Q34 54 8 58 L8 88 Q34 84 50 95Z'), CUPO, [8, 55, 42, 40], { bordo: 1.8 }); volume(x, P('M50 63 Q35 51 12 54 L12 82 Q35 79 50 90Z'), CHIARO, [12, 52, 38, 38], { bordo: 1.6, lucido: 0.25 }); for (const y of [0, 7, 14]) incidi(x, `M18 ${61 + y} Q34 ${60 + y} 44 ${67 + y}`, 1.1); }); incidi(x, 'M50 64 V90', 1.5);
  } },
  // la testa del cavallo con la briglia
  stalliere: { smalto: ['#0a0d04', '#33420f', '#b8cc50'], figura: (x) => {
    volume(x, P('M50 6 Q86 12 90 56 Q91 80 84 97 L72 97 Q78 72 68 50 Q60 30 44 22Z'), CUPO, [44, 6, 47, 91], { bordo: 1.8 }); for (const d of ['M58 14 Q78 26 80 56', 'M66 14 Q84 32 85 66']) incidi(x, d, 1.2);
    volume(x, P('M28 96 Q26 76 44 60 L30 65 L18 61 Q9 55 14 47 L35 25 L37 6 L50 18 Q72 24 78 54 Q81 78 76 97Z'), BRONZO, [9, 6, 71, 91], { bordo: 2.2, lucido: 0.4 }); incidi(x, 'M40 16 L42 24', 1.2); x.fillStyle = '#160903'; x.fill(P('M37 34 Q42 30 47 34 Q42 40 37 34Z')); x.fillStyle = '#ffe9b8'; x.fillRect(41, 33, 1.8, 1.8); incidi(x, 'M18 53 Q20 51 22 53', 1.5);
    x.save(); x.lineCap = 'round'; for (const [g, c] of [[5, '#2a0d06'], [3, '#a8341c'], [1, '#ff9a6a80']] as const) { x.lineWidth = g; x.strokeStyle = c; x.stroke(P('M27 34 Q34 46 33 63 M32 44 Q46 44 57 28 M33 55 Q56 62 68 88')); } x.restore(); volume(x, P('M33 50 A4.500 4.500 0 1 0 33.1 50Z'), CHIARO, [28, 50, 10, 9], { bordo: 1.1, lucido: 0.7 });
  } },
};
const fatti = new Map<string, Tela>();
/** l'emblema di una persona; chi non ce l'ha ancora prende quello del Capitano */
export function ritrattoPersona(id: string): Tela {
  let q = fatti.get(id); if (!q) { const chi = Object.hasOwn(PERSONE, id) ? id : 'capitano'; [q] = tela(240, 240); q.className = 'ic'; medaglione(q, PERSONE[chi]!.smalto, PERSONE[chi]!.figura, 'persona' + chi); fatti.set(id, q); } return q;
}
