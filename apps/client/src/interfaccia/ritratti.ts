// Ritratti rotondi. Il Guerriero viene dalla tavola di Daniele; gli altri sono busti dipinti in attesa dei modelli 3D definitivi.
import type { Classe } from '@vaelora/protocol';
import { alone, brilla, granaSu, sfuma, tela, vela, volume, ORO, type C2, type Tela } from './pennello.ts';
import guerriero from './img/ritratto-guerriero.webp';
import figuraGuerriero from './img/figura-guerriero.webp';

const TINTE: Record<Classe, [string, string, string]> = { guerriero: ['#3a2c20', '#c8963c', '#ffd98a'], ninja: ['#0c2426', '#2fb8ac', '#c8fff4'], shura: ['#1c0a2e', '#9a44e8', '#e8c4ff'], sciamana: ['#2c1808', '#ff9a3a', '#ffecc0'] };
function busto(x: C2, c: Classe) {
  const [f, m, l] = TINTE[c], pelle = { chiaro: '#ffd9b4', medio: '#c98a62', scuro: '#5c2f1c' }, notte = { chiaro: '#4a4450', medio: '#1c1922', scuro: '#070509' };
  x.fillStyle = alone(x, 60, 44, 74, vela(m, 0.75), f, '#080605'); x.fillRect(0, 0, 100, 100);
  if (c === 'sciamana' || c === 'shura') volume(x, new Path2D(c === 'shura' ? 'M26 98 Q14 40 38 18 Q58 2 74 22 Q90 50 80 98Z' : 'M22 98 Q14 34 40 16 Q56 6 70 18 Q92 40 80 98Z'), c === 'shura' ? { chiaro: '#e8e0f0', medio: '#9a8fae', scuro: '#2c2438' } : { chiaro: '#5a3a28', medio: '#22120c', scuro: '#080403' }, [14, 6, 78, 92], { bordo: 1.2 });
  volume(x, new Path2D('M42 60 L62 60 L64 82 L40 82Z'), pelle, [40, 60, 24, 22], { bordo: 0.8 });
  volume(x, new Path2D('M8 100 Q12 78 38 74 L52 86 L66 74 Q90 78 94 100Z'), { chiaro: m, medio: f, scuro: '#070504' }, [8, 74, 86, 26], { bordo: 1.4, lucido: 0.3 });
  volume(x, new Path2D('M36 36 Q36 16 53 16 Q70 16 70 38 Q70 54 62 62 L54 68 L46 63 Q37 54 36 36Z'), pelle, [36, 16, 34, 52], { bordo: 1, lucido: 0.25 });
  for (const [a, b] of [[45, 41], [61, 41]]) { x.fillStyle = '#1a0d08'; x.beginPath(); x.ellipse(a, b, 4.4, 1.9, 0, 0, 7); x.fill(); x.fillStyle = l; x.beginPath(); x.arc(a + 0.4, b, 1.4, 0, 7); x.fill(); x.strokeStyle = '#1c0f0a'; x.lineWidth = 1.7; x.stroke(new Path2D(a < 50 ? 'M39 37 L50 38.4' : 'M56 38.4 L67 37')); }
  x.strokeStyle = '#7a3f28'; x.lineWidth = 1; x.stroke(new Path2D('M54 41 L56 51 L52 52')); x.strokeStyle = '#8a3a30'; x.lineWidth = 1.5; x.stroke(new Path2D('M48 57 Q54 59 59 57'));
  if (c === 'ninja') { volume(x, new Path2D('M34 48 Q54 54 72 47 Q74 62 62 70 L54 76 L44 70 Q33 62 34 48Z'), { chiaro: '#2f6a6a', medio: '#10302f', scuro: '#040d0d' }, [34, 47, 40, 30], { bordo: 1.2 }); volume(x, new Path2D('M22 82 Q18 26 44 10 Q62 2 76 22 Q88 48 82 82 L70 68 Q76 40 68 26 Q54 14 40 26 Q32 40 38 68Z'), notte, [18, 4, 70, 78], { bordo: 1.4 }); }
  else if (c === 'sciamana') { volume(x, new Path2D('M34 44 Q30 14 54 12 Q76 14 72 44 Q68 26 54 24 Q42 26 34 44Z'), { chiaro: '#5a3a28', medio: '#22120c', scuro: '#080403' }, [30, 12, 46, 32], { bordo: 1 }); volume(x, new Path2D('M36 25 Q54 16 72 25 L70 30 Q54 21 38 30Z'), ORO, [36, 16, 36, 14], { bordo: 0.9, lucido: 0.6 }); brilla(x, new Path2D('M54 12 L57 20 L54 27 L51 20Z'), '#ffb04a', 1.2, 1); }
  else { volume(x, new Path2D('M33 46 Q26 12 54 8 Q80 12 74 46 L68 30 L62 36 L56 24 L48 36 L42 28Z'), c === 'shura' ? { chiaro: '#f0e8fa', medio: '#a294b8', scuro: '#30283e' } : notte, [26, 8, 54, 38], { bordo: 1 }); if (c === 'shura') brilla(x, new Path2D('M40 46 L43 58 M66 44 L63 56'), '#ff3a6a', 1, 0.9); }
}
export function ritratto(c: Classe, corpo: 'm' | 'f'): Tela {
  const [q, x] = tela(180, 180); q.className = 'ic'; x.scale(1.8, 1.8); busto(x, c); x.fillStyle = sfuma(x, 0, 0, 0, 100, '#00000000', '#00000088'); x.fillRect(0, 0, 100, 100); granaSu(x, 100, 100, 0.08);
  if (c === 'guerriero' && corpo === 'm') { const i = new Image(); i.onload = () => { x.setTransform(1, 0, 0, 1, 0, 0); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, 180, 180); const o = x.createRadialGradient(90, 80, 40, 90, 90, 100); o.addColorStop(0, '#00000000'); o.addColorStop(1, '#000000b0'); x.fillStyle = o; x.fillRect(0, 0, 180, 180); }; i.src = guerriero; }
  return q;
}
/** Figura intera per la finestra del personaggio: il Guerriero di Daniele, per gli altri il busto grande. */
export function figura(c: Classe, corpo: 'm' | 'f'): HTMLElement { if (c !== 'guerriero' || corpo !== 'm') return ritratto(c, corpo); const i = new Image(); i.src = figuraGuerriero; i.className = 'ic'; i.alt = ''; return i; }
