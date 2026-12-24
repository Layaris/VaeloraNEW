// Ritratti rotondi. Il Guerriero viene dalla tavola di Daniele; gli altri sono vestiti dipinti attorno allo stesso volto, mezzo coperto, in attesa dei modelli 3D definitivi.
import type { Classe } from '@vaelora/protocol';
import { alone, brilla, dipinto, granaSu, sfuma, tela, vela, volume, ORO, type C2, type Materia, type Tela } from './pennello.ts';
import guerriero from './img/ritratto-guerriero.webp';

const TINTE: Record<Classe, [string, string, string]> = { guerriero: ['#3a2418', '#c86a3c', '#ffc27a'], ninja: ['#0c2628', '#2f9a92', '#a8fff0'], shura: ['#1c0a2e', '#8a44d0', '#e0a8ff'], sciamana: ['#2c1608', '#d8823a', '#ffe0a0'] };
const M = (chiaro: string, medio: string, scuro: string): Materia => ({ chiaro, medio, scuro }), P = (d: string) => new Path2D(d);
const NOTTE = M('#5a5662', '#25222c', '#08070a'), FERRO = M('#c4c0ba', '#5c5852', '#17140f'), CANUTA = M('#f4eef8', '#a79cb8', '#3a3148');
const due = (x: C2, f: () => void) => { f(); x.save(); x.translate(100, 0); x.scale(-1, 1); f(); x.restore(); };
/** Il volto dentro cappuccio o elmo: quello della tavola di Daniele, con un altro incarnato e la luce della classe, sempre in parte coperto (finché non ci sono i modelli delle altre classi).
 *  Senza immagine resta il buio con un filo di volto. Torna quello che accende gli occhi. */
const PIU = 1.2, VICINO: [number, number, number, number, number, number] = [1.8 * PIU, 0, 0, 1.8 * PIU, 90 - 90 * PIU, 84 - 81 * PIU]; // il volto riempie il cerchio come quello del Guerriero
const APERTURA = P('M31.4 40 Q31 20 50 19 Q69 20 68.6 40 Q68.6 60 50 76 Q31.4 60 31.4 40Z');
function volto(x: C2, viso: HTMLImageElement | null, l: string, y: number, largo: number, pelle: string, stretto = 1) {
  x.save(); x.fillStyle = '#0b0708'; x.fill(APERTURA); x.clip(APERTURA);
  if (viso) {
    // nella tavola gli occhi stanno a 280 e 452 su 720, alti 360: si portano dove li vuole la figura
    const lato = (720 * 2 * largo) / 172; x.imageSmoothingQuality = 'high'; x.drawImage(viso, 50 - 0.508 * lato * stretto, y - lato / 2, lato * stretto, lato);
    x.globalCompositeOperation = 'color'; x.globalAlpha = 0.45; x.fillStyle = pelle; x.fillRect(20, 0, 60, 90); x.globalCompositeOperation = 'soft-light'; x.globalAlpha = 0.5; x.fillStyle = l; x.fillRect(50, 0, 40, 90); x.globalCompositeOperation = 'color-dodge'; x.globalAlpha = 0.12; x.fillStyle = '#c8b0a0'; x.fillRect(20, 0, 60, 90); x.globalAlpha = 1;
    x.globalCompositeOperation = 'multiply'; x.fillStyle = sfuma(x, 0, y - 15, 0, y + 1, '#4a3a34', '#ffffff'); x.fillRect(20, 0, 60, y + 1); x.fillStyle = alone(x, 48, y + 4, 21, '#ffffff', '#e2d4cc', '#4a3a32'); x.fillRect(20, 0, 60, 90);
  } else { x.fillStyle = alone(x, 46, y + 2, 20, vela(pelle, 0.75), vela(pelle, 0.28), '#00000000'); x.fillRect(20, y - 22, 60, 44); x.fillStyle = '#0a0606b0'; x.fill(P(`M30 ${y - 9} Q42 ${y - 3} 50 ${y - 1} Q58 ${y - 3} 70 ${y - 9} V${y - 20} H30Z`)); }
  x.restore();
  if (viso) return () => due(x, () => { const a = 50 - largo * stretto; x.save(); x.globalCompositeOperation = 'screen'; x.fillStyle = alone(x, a, y, 5, vela(l, 0.5), vela(l, 0.08), '#00000000'); x.fillRect(a - 6, y - 6, 12, 12); x.restore(); });
  return () => due(x, () => { const a = 50 - largo; x.save(); x.shadowColor = l; x.shadowBlur = 9; x.fillStyle = l; x.fill(P(`M${a - 4.4} ${y - 0.5} Q${a - 0.6} ${y - 2.5} ${a + 3.8} ${y + 1.2} Q${a - 0.6} ${y + 1.9} ${a - 4.4} ${y - 0.5}Z`)); x.restore(); });
}
function busto(q: Tela, c: Classe, viso: HTMLImageElement | null) {
  // due strati, dietro e davanti al volto: le pennellate vanno sulle vesti e non sulla faccia
  const sotto = q.getContext('2d')!, [sopra, y] = tela(q.width, q.height); y.setTransform(...VICINO); let x: C2 = sotto; const ombra = (_: C2, l: string, alt = 45, largo = 8.5, pelle = '#a8704e', stretto = 1) => { dipinto(q, 'volto' + c, 0.9); const o = volto(sotto, viso, l, alt, largo, pelle, stretto); x = y; return o; };
  const [f, m, l] = TINTE[c], veste = M(m, f, '#070504'); let occhi: () => void;
  x.fillStyle = alone(x, 56, 38, 74, vela(m, 0.62), f, '#070505'); x.fillRect(0, 0, 100, 100);
  if (c === 'ninja') {
    volume(x, P('M4 102 Q8 76 34 70 L50 80 L66 70 Q92 76 96 102Z'), veste, [4, 70, 92, 32], { bordo: 1.5 }); due(x, () => volume(x, P('M2 100 Q4 78 24 73 L30 80 Q14 88 12 102Z'), M('#8a8f90', '#33393c', '#0a0d0e'), [2, 73, 28, 28], { bordo: 1.2, lucido: 0.4 }));
    volume(x, P('M50 4 Q82 6 84 46 Q84 70 70 84 L50 92 L30 84 Q16 70 16 46 Q18 6 50 4Z'), M('#3f6668', '#16302f', '#040c0c'), [16, 4, 68, 88], { bordo: 1.6 }); occhi = ombra(x, l, 43, 8.5, '#b07a58');
    volume(x, P('M31 48 Q50 55 69 48 Q70 62 62 71 L50 79 L38 71 Q30 62 31 48Z'), M('#4a8a86', '#1b4442', '#06100f'), [31, 48, 38, 31], { bordo: 1.1 }); x.strokeStyle = '#06141390'; x.lineWidth = 1.1; for (const d of ['M33 55 Q50 62 67 55', 'M34 62 Q50 69 66 62', 'M50 52 V78']) x.stroke(P(d));
    volume(x, P('M31 31 Q50 25 69 31 L69 37.5 Q50 32 31 37.5Z'), FERRO, [31, 25, 38, 13], { bordo: 1, lucido: 0.6 }); x.strokeStyle = l; x.lineWidth = 1.2; x.stroke(P('M46 31 L50 28.6 L54 31 L50 34Z'));
    x.strokeStyle = '#0a1c1cc0'; x.lineWidth = 1.4; due(x, () => { x.stroke(P('M50 6 Q28 12 26 46')); x.stroke(P('M24 24 Q19 46 26 72')); });
  } else if (c === 'shura') {
    volume(x, P('M14 100 Q4 44 28 20 Q50 2 72 20 Q96 44 86 100Z'), CANUTA, [4, 2, 92, 98], { bordo: 1.3 }); x.strokeStyle = '#4a3f5cb0'; x.lineWidth = 1.2; for (let i = 0; i < 6; i++) due(x, () => x.stroke(P(`M${40 - i * 4} ${12 + i * 3} Q${24 - i * 2.4} ${46 + i * 3} ${30 - i * 3.4} 98`)));
    volume(x, P('M8 102 Q12 84 36 78 L50 86 L64 78 Q88 84 92 102Z'), veste, [8, 78, 84, 24], { bordo: 1.5 }); due(x, () => volume(x, P('M4 88 L-2 66 L20 80 L30 88 L14 100Z'), M('#8a7aa0', '#3a2a52', '#0f0818'), [-2, 66, 32, 34], { bordo: 1.3, lucido: 0.4 }));
    occhi = ombra(x, l, 44, 8.5, '#a894b0');
    volume(x, P('M30 50 Q40 50 50 57 Q60 50 70 50 L68 64 L58 79 L50 83 L42 79 L32 64Z'), M('#9a8ab0', '#43345c', '#120a1e'), [30, 50, 40, 33], { bordo: 1.3, lucido: 0.5 }); x.strokeStyle = '#0a0510'; x.lineWidth = 2.2; for (const k of [-9, -4.5, 0, 4.5, 9]) x.stroke(P(`M${50 + k} ${64 + Math.abs(k) * 0.1} L${50 + k * 0.8} ${74 - Math.abs(k) * 0.35}`)); x.strokeStyle = '#d8b45c'; x.lineWidth = 1.1; x.stroke(P('M31 53 Q41 53 50 60 Q59 53 69 53'));
    due(x, () => volume(x, P('M40 27 Q16 25 9 -1 Q24 13 46 14 L47 24Z'), M('#fff4dc', '#b8a48a', '#3a2c24'), [9, -1, 38, 28], { bordo: 1.3, lucido: 0.5 })); volume(x, P('M29 34 Q32 17 50 15 Q68 17 71 34 L60 30 L50 38 L40 30Z'), M('#9a8ab0', '#43345c', '#120a1e'), [29, 15, 42, 23], { bordo: 1.3, lucido: 0.5 });
    brilla(x, P('M50 19 L53 26 L50 33 L47 26Z'), l, 1, 0.8);
  } else if (c === 'sciamana') {
    volume(x, P('M20 100 Q10 40 34 18 H66 Q90 40 80 100Z'), M('#6a4632', '#2a1710', '#0a0504'), [10, 18, 80, 82], { bordo: 1.2 }); x.strokeStyle = '#120906b0'; x.lineWidth = 1.2; for (let i = 0; i < 5; i++) due(x, () => x.stroke(P(`M${34 - i * 3} ${24 + i * 5} Q${22 - i * 2} ${58 + i * 3} ${32 - i * 4} 98`)));
    for (let i = -3; i <= 3; i++) { x.save(); x.translate(50, 36); x.rotate(i * 0.36); volume(x, P('M-4 -8 Q-7.5 -26 0 -37 Q7.5 -26 4 -8Z'), i % 2 ? M('#ffd08a', '#c0642a', '#4a1608') : ORO, [-7, -37, 14, 29], { bordo: 1, lucido: 0.4 }); x.fillStyle = '#7a1c10'; x.beginPath(); x.ellipse(0, -26, 1.7, 3.6, 0, 0, 7); x.fill(); x.restore(); }
    volume(x, P('M6 102 Q10 82 36 76 L50 90 L64 76 Q90 82 94 102Z'), veste, [6, 76, 88, 26], { bordo: 1.5 }); due(x, () => volume(x, P('M34 76 L50 91 L48 100 L28 80Z'), ORO, [28, 76, 22, 24], { bordo: 1, lucido: 0.5 }));
    occhi = ombra(x, l, 46, 8, '#c88a60', 0.94); volume(x, P('M29 38 Q50 24 71 38 L70 31 Q50 16 30 31Z'), ORO, [29, 16, 42, 22], { bordo: 1.1, lucido: 0.6 }); volume(x, P('M50 21 L54.5 29 L50 38 L45.5 29Z'), M('#ffc8a0', '#d8381c', '#4a0c04'), [45, 21, 10, 17], { bordo: 0.9, lucido: 0.9 });
    for (let i = -4; i <= 4; i++) { const h = 72 - Math.abs(i) * 3; x.strokeStyle = '#c8963c'; x.lineWidth = 0.7; x.stroke(P(`M${50 + i * 4.4} 54 V${h}`)); for (let y = 55; y < h; y += 4.2) volume(x, P(`M${50 + i * 4.4} ${y} a1.6 1.6 0 1 0 .01 0Z`), ORO, [48 + i * 4.4, y, 3.4, 3.4], { bordo: 0.4, lucido: 0.7 }); } volume(x, P('M31 52 Q50 58 69 52 L69 55 Q50 61 31 55Z'), ORO, [31, 52, 38, 9], { bordo: 0.7, lucido: 0.6 });
    due(x, () => { volume(x, P('M27 44 L31 52 L27 64 L23 52Z'), M('#ffc8a0', '#d8381c', '#4a0c04'), [23, 44, 8, 20], { bordo: 0.8, lucido: 0.8 }); });
  } else {
    volume(x, P('M6 102 Q10 82 36 76 L50 86 L64 76 Q90 82 94 102Z'), veste, [6, 76, 88, 26], { bordo: 1.5 }); due(x, () => { for (let i = 0; i < 3; i++) volume(x, P(`M${2 + i * 2} ${82 + i * 7} Q14 ${72 + i * 6} 30 ${79 + i * 6} L28 ${88 + i * 6} Q14 ${82 + i * 6} ${i * 2} ${94 + i * 7}Z`), FERRO, [0, 72 + i * 6, 30, 22], { bordo: 1, lucido: 0.4 }); });
    volume(x, P('M50 16 Q44 4 54 -4 Q74 -2 88 22 Q74 12 58 16Z'), M('#ff8a78', '#a82a20', '#380806'), [44, -4, 44, 26], { bordo: 1.1 }); occhi = ombra(x, l, 46);
    for (let i = 0; i < 4; i++) due(x, () => volume(x, P(`M${30 - i * 2} ${40 + i * 9} L${20 - i * 3} ${44 + i * 10} L${22 - i * 3} ${54 + i * 10} L${34 - i} ${50 + i * 9}Z`), i % 2 ? M('#d87a50', '#7a2c18', '#220a06') : FERRO, [10, 40 + i * 9, 24, 16], { bordo: 1, lucido: 0.4 }));
    volume(x, P('M22 42 Q20 14 50 11 Q80 14 78 42 Q50 28 22 42Z'), FERRO, [20, 11, 60, 31], { bordo: 1.5, lucido: 0.6 }); volume(x, P('M20 42 Q50 24 80 42 L82 48 Q50 32 18 48Z'), ORO, [18, 26, 64, 22], { bordo: 1.1, lucido: 0.6 }); volume(x, P('M50 14 L58 26 L50 38 L42 26Z'), ORO, [42, 14, 16, 24], { bordo: 1, lucido: 0.6 });
  }
  dipinto(sopra, 'veste' + c, 0.9); sotto.save(); sotto.setTransform(1, 0, 0, 1, 0, 0); sotto.shadowColor = '#000'; sotto.shadowBlur = 7; sotto.shadowOffsetY = 3; sotto.drawImage(sopra, 0, 0); sotto.restore(); occhi();
}
export function ritratto(c: Classe, corpo: 'm' | 'f'): Tela {
  const [q, x] = tela(180, 180), suo = c === 'guerriero' && corpo === 'm'; q.className = 'ic';
  const fai = (viso: HTMLImageElement | null) => { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 180, 180); x.setTransform(...VICINO); busto(q, c, viso); x.setTransform(1.8, 0, 0, 1.8, 0, 0); x.fillStyle = sfuma(x, 0, 0, 0, 100, '#00000000', '#00000088'); x.fillRect(0, 0, 100, 100); granaSu(x, 100, 100, 0.08); };
  fai(null); const i = new Image();
  i.onload = () => { if (!suo) return fai(i); x.setTransform(1, 0, 0, 1, 0, 0); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, 180, 180); const o = x.createRadialGradient(90, 80, 40, 90, 90, 100); o.addColorStop(0, '#00000000'); o.addColorStop(1, '#000000b0'); x.fillStyle = o; x.fillRect(0, 0, 180, 180); };
  i.src = guerriero; return q;
}
