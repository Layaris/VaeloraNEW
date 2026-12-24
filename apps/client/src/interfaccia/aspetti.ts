// I cinque posti d'aspetto (docs/06): cambiano come si appare, mai la forza. Qui le loro sagome, incise nel bronzo, per quando sono vuoti.
import { sfuma, tela, vela, type Tela } from './pennello.ts';

export const ASPETTI = ['costume', 'acconciatura', 'arma', 'mantello', 'cavalcatura'] as const;
/** corpo della sagoma e righe incise sopra. Spazio 100 x 100 */
const DISEGNI: Record<(typeof ASPETTI)[number], [string, string]> = {
  costume: ['M36 14 L50 24 L64 14 L82 24 L94 54 L80 60 L72 44 L74 90 Q50 98 26 90 L28 44 L20 60 L6 54 L18 24Z', 'M36 14 L58 46 M64 14 L42 40 L30 58 M29 56 H71 M28 63 H72 M50 63 V92'],
  acconciatura: ['M50 10 Q62 8 63 19 Q62 25 57 27 Q80 32 82 58 Q83 78 74 92 Q70 74 69 58 Q58 56 47 42 Q42 54 31 58 Q30 76 26 92 Q17 78 18 58 Q20 32 43 27 Q38 25 37 19 Q38 8 50 10Z', 'M20 18 L80 14 M43 27 H57 M24 60 Q28 44 46 36 M76 60 Q72 44 56 34 M23 76 Q24 66 27 60 M77 76 Q76 66 73 60'],
  arma: ['M78 8 Q86 30 66 52 L48 70 L56 78 L49 85 L40 76 L24 92 L14 82 L30 66 L21 57 L28 50 L36 58 L54 40 Q72 24 78 8Z', 'M74 22 Q66 40 42 63 M24 74 L32 82 M20 78 L28 86'],
  mantello: ['M34 12 Q50 22 66 12 L74 22 Q92 62 88 90 Q78 84 70 92 Q60 84 50 92 Q40 84 30 92 Q22 84 12 90 Q8 62 26 22Z', 'M28 24 Q50 36 72 24 M50 32 V88 M36 34 Q26 60 28 86 M64 34 Q74 60 72 86 M44 20 L50 27 L56 20'],
  cavalcatura: ['M44 8 L52 22 Q74 28 82 52 Q88 72 86 94 L44 94 Q46 78 54 68 Q44 70 36 64 L22 72 Q12 72 12 62 Q14 54 24 44 Q28 26 40 20Z', 'M52 22 Q66 40 64 66 M60 26 Q78 44 74 74 M22 56 L36 64 M28 46 L44 62 M44 40 L50 42 M18 62 L22 64'],
};
const fatte = new Map<string, Tela>();
export function sagomaAspetto(k: (typeof ASPETTI)[number], lato = 88): Tela {
  let q = fatte.get(k + lato); if (q) return q; let x; [q, x] = tela(lato, lato); x.scale(lato / 100, lato / 100); x.lineJoin = x.lineCap = 'round'; const [corpo, righe] = DISEGNI[k].map((d) => new Path2D(d));
  // incavo: ombra in alto, filo di luce in basso
  x.save(); x.translate(0, 2.4); x.strokeStyle = '#d9b26a66'; x.lineWidth = 2.6; x.stroke(corpo); x.restore(); x.fillStyle = sfuma(x, 0, 8, 0, 94, '#17100a', '#3d2d1c', '#5a452b'); x.fill(corpo); x.strokeStyle = '#0a0604'; x.lineWidth = 2.6; x.stroke(corpo);
  x.save(); x.clip(corpo); x.translate(0, 1.8); x.strokeStyle = vela('#e8c88a', 0.3); x.lineWidth = 2; x.stroke(righe); x.translate(0, -1.8); x.strokeStyle = '#0d0805'; x.lineWidth = 2.4; x.stroke(righe); x.restore();
  fatte.set(k + lato, q); return q;
}
