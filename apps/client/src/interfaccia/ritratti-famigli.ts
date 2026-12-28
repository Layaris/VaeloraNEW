// I dieci famigli: muso di ognuno sul medaglione di smalto (lo stesso delle classi) e le uova, una per rarità con le macchie del colore della specie. Tutto disegnato da noi.
import { uovoDi, SPECIE, specieUovo } from '@vaelora/shared';
import { alone, brilla, mischia, tela, vela, volume, type C2, type Materia, type Tela } from './pennello.ts';
import { due, incidi, M, medaglione, type Figura } from './ritratti.ts';

const P = (d: string) => new Path2D(d);
/** una forma dipinta: il riquadro che la contiene serve alla luce */
const V = (x: C2, d: string, m: Materia, box: [number, number, number, number], bordo = 1.4, lucido = 0.25, grana = 0.3) => volume(x, P(d), m, box, { bordo, lucido, grana });
/** occhio lucido: iride, pupilla e due luci. Senza, un muso resta una maschera */
function occhio(x: C2, a: number, b: number, r: number, iride: string, pupilla: 'tonda' | 'stretta' = 'tonda') {
  const c = (px: number, py: number, k: number, f: string | CanvasGradient) => { x.fillStyle = f; x.beginPath(); x.arc(px, py, k, 0, 7); x.fill(); };
  c(a, b, r * 1.22, '#120805'); c(a, b, r, alone(x, a, b + r * 0.45, r * 1.25, mischia(iride, '#ffffff', 0.55), iride, mischia(iride, '#000000', 0.62)));
  if (pupilla === 'tonda') c(a, b, r * 0.58, '#0a0402'); else { x.fillStyle = '#0a0402'; x.beginPath(); x.ellipse(a, b, r * 0.24, r * 0.82, 0, 0, 7); x.fill(); }
  c(a - r * 0.36, b - r * 0.4, r * 0.32, '#ffffff'); c(a + r * 0.34, b + r * 0.4, r * 0.15, '#ffffffb0');
}
const naso = (x: C2, a: number, b: number, l: number, m = M('#8a7470', '#2c1c1c', '#080404')) => V(x, `M${a - l} ${b - l * 0.5} Q${a} ${b - l * 1.05} ${a + l} ${b - l * 0.5} Q${a + l * 0.8} ${b + l * 0.55} ${a} ${b + l * 0.85} Q${a - l * 0.8} ${b + l * 0.55} ${a - l} ${b - l * 0.5}Z`, m, [a - l, b - l, l * 2, l * 2], 1, 0.9);
/** tratti di pelo, come pennellate */ const pelo = (x: C2, colore: string, w: number, ...d: string[]) => { x.save(); x.strokeStyle = colore; x.lineWidth = w; x.lineCap = 'round'; for (const k of d) x.stroke(P(k)); x.restore(); };

interface Aspetto { smalto: [string, string, string]; /** il colore che lo fa riconoscere: macchie dell'uovo */ tinta: string; figura: Figura; /** quello che fa luce: sopra a tutto, dopo le pennellate che la spegnerebbero */ luci?: Figura }
const ASPETTI: Record<string, Aspetto> = {
  // un ventaglio di aculei bruni, il muso chiaro a cuore e una bacca in bilico
  riccio: { smalto: ['#0c0f04', '#33401a', '#a8b85a'], tinta: '#9a6a3c', figura: (x) => {
    const A = [M('#8a5a34', '#4a2a16', '#160a04'), M('#c08a54', '#6e4424', '#24120a'), M('#efd0a0', '#a8743e', '#3e200e')];
    [47, 41, 35].forEach((r, k) => { const n = 17 - k * 2; for (let i = 0; i < n; i++) { const g = -Math.PI * 1.16 + (Math.PI * 1.32 * (i + (k % 2) * 0.5)) / (n - 1), c = Math.cos(g), s = Math.sin(g), a = 50 + c * r, b = 56 + s * r, w = 4.4, a0 = 50 + c * (r - 21), b0 = 56 + s * (r - 21); V(x, `M${a} ${b} L${a0 - s * w} ${b0 + c * w} L${a0 + s * w} ${b0 - c * w}Z`, A[k]!, [Math.min(a, a0) - 4, Math.min(b, b0) - 4, 24, 24], 1, 0.2); } });
    due(x, () => { V(x, 'M31 47 Q19 40 21 30 Q32 28 39 39Z', M('#e8b48a', '#a86a44', '#46220f'), [19, 28, 20, 19], 1.3); x.fillStyle = '#5a2c1ca0'; x.fill(P('M31 43 Q24 38 25 33 Q32 33 36 40Z')); });
    V(x, 'M50 40 Q62 32 72 42 Q80 54 72 68 Q64 84 50 90 Q36 84 28 68 Q20 54 28 42 Q38 32 50 40Z', M('#fff0d4', '#dcb88c', '#7a5230'), [22, 34, 56, 56], 1.6, 0.35);
    pelo(x, '#8a5e3a90', 1, 'M31 66 l-5 3', 'M34 73 l-4 4', 'M69 66 l5 3', 'M66 73 l4 4', 'M44 44 l-2 5', 'M56 44 l2 5', 'M50 45 v5'); x.fillStyle = '#f0a08a70'; due(x, () => { x.beginPath(); x.ellipse(32.5, 66, 5, 3.4, 0, 0, 7); x.fill(); });
    occhio(x, 37, 56, 7, '#5a3418'); occhio(x, 63, 56, 7, '#5a3418'); naso(x, 50, 71, 6.2); incidi(x, 'M50 77 V80 Q45 84 41 81 M50 80 Q55 84 59 81', 1.4);
    V(x, 'M57 20 A7.500 7.500 0 1 0 57.1 20Z', M('#ff9a8a', '#c42a2a', '#4a0608'), [49, 12, 16, 16], 1.2, 0.9); pelo(x, '#3a5a1c', 1.8, 'M57 20 Q58 14 63 12');
  } },
  // una palla di piume grigio-azzurre, dischi chiari attorno a occhi enormi, ciuffi storti e un filo di nebbia
  gufetto: { smalto: ['#060a14', '#22334e', '#8fb4dc'], tinta: '#8fa8c4', figura: (x) => {
    const G = M('#c4d0e0', '#6e7f98', '#232c3c'), C = M('#ffffff', '#c8d2de', '#66748a'), S = M('#94a6be', '#48566e', '#141a28');
    V(x, 'M50 18 Q84 18 86 58 Q88 96 74 118 H26 Q12 96 14 58 Q16 18 50 18Z', G, [14, 18, 74, 96], 2, 0.3); due(x, () => { V(x, 'M40 24 Q26 20 16 5 Q14 24 24 40Z', S, [14, 5, 26, 35], 1.5); V(x, 'M16 56 Q6 78 19 104 Q28 88 26 64Z', S, [8, 56, 20, 48], 1.5); incidi(x, 'M14 70 Q18 74 24 71 M14 80 Q19 84 25 81 M16 90 Q20 94 24 91', 1.1); });
    for (const [r, n] of [[70, 5], [78, 6], [86, 5], [94, 6], [102, 5]] as const) for (let i = 0; i < n; i++) { const a = 50 + (i - (n - 1) / 2) * 10; V(x, `M${a - 5.5} ${r - 5} Q${a} ${r - 8} ${a + 5.5} ${r - 5} Q${a + 5} ${r + 5} ${a} ${r + 9} Q${a - 5} ${r + 5} ${a - 5.5} ${r - 5}Z`, C, [a - 5.5, r - 7, 11, 16], 0.9, 0.25); pelo(x, '#66748a80', 0.8, `M${a} ${r - 2} V${r + 6}`); }
    due(x, () => { V(x, 'M49 47 Q50 24 33 24 Q16 25 16 45 Q17 64 34 65 Q48 64 49 47Z', C, [16, 24, 33, 41], 1.5, 0.3); for (let i = 0; i < 12; i++) { const g = (i / 12) * 6.28; pelo(x, '#6e7f9880', 1, `M${33 + Math.cos(g) * 13} ${44.5 + Math.sin(g) * 14} L${33 + Math.cos(g) * 15.6} ${44.5 + Math.sin(g) * 18}`); } });
    occhio(x, 34, 45, 10.5, '#f0a020'); occhio(x, 66, 45, 10.5, '#f0a020'); V(x, 'M50 47 L57 55 Q56 65 50 69 Q44 65 43 55Z', M('#ffe2a0', '#d08a2c', '#5a2c08'), [43, 47, 14, 22], 1.3, 0.6); incidi(x, 'M44 57 Q50 61 56 57', 1);
    V(x, 'M50 19 L55 30 L50 38 L45 30Z', S, [45, 19, 10, 19], 1); x.save(); x.globalAlpha = 0.5; for (const [a, b, w] of [[18, 92, 26], [76, 96, 30], [48, 102, 30]] as const) { x.fillStyle = alone(x, a, b, w, '#eaf2ffb0', '#eaf2ff00'); x.fillRect(0, 56, 100, 44); } x.restore();
  } },
  // una volpe d'oro chiaro con la fronte accesa
  volpe: { smalto: ['#160a02', '#5a3208', '#ffc860'], tinta: '#ffb84a', figura: (x) => {
    const O = M('#ffe6a8', '#ee9c3a', '#7a3408'), B = M('#ffffff', '#f4e2c4', '#a88458'), N = M('#8a5a3c', '#3a1a0c', '#120402');
    x.fillStyle = alone(x, 50, 44, 56, '#ffe9a870', '#ffe9a800'); x.fillRect(-8, -8, 116, 116);
    due(x, () => { V(x, 'M46 32 Q36 16 17 2 Q8 26 18 50Z', O, [8, 2, 38, 48], 1.8, 0.3); V(x, 'M37 32 Q28 20 19.500 13 Q15 28 21 43Z', N, [15, 13, 22, 30], 1); V(x, 'M36 33 Q30 27 24.500 24 Q21 33 25 42Z', B, [21, 24, 15, 18], 0.8); });
    V(x, 'M50 24 Q78 24 84 46 L96 60 L82 62 L84 72 L70 73 Q60 90 50 94 Q40 90 30 73 L16 72 L18 62 L4 60 L16 46 Q22 24 50 24Z', O, [4, 24, 92, 70], 2, 0.4);
    due(x, () => { V(x, 'M50 60 Q38 52 25 56 L7 60 L20 63 L18 71 L31 71 Q40 88 50 93Z', B, [7, 52, 43, 41], 1.2, 0.35); pelo(x, '#b0885a80', 1.1, 'M16 60 L27 60', 'M23 67 L32 65', 'M33 74 L38 70'); V(x, 'M25 43 Q32 36 42 44 Q35 48 25 43Z', N, [25, 38, 17, 10], 0.6); });
    occhio(x, 34, 47, 5.4, '#c86a10', 'stretta'); occhio(x, 66, 47, 5.4, '#c86a10', 'stretta'); V(x, 'M43 58 Q50 52 57 58 L56 76 Q50 82 44 76Z', B, [43, 54, 14, 27], 0.7, 0.3); naso(x, 50, 77, 6); incidi(x, 'M50 83 Q46 88 42 85 M50 83 Q54 88 58 85', 1.3);
  }, luci: (x) => { brilla(x, P('M50 27 L53 34 L50 42 L47 34Z'), '#ffb020', 1.7, 1); brilla(x, P('M42 30 Q40 35 42 39 M58 30 Q60 35 58 39'), '#ffb020', 1.1, 0.8); } },
  // un cucciolo di lupo color cenere, un orecchio piegato e crepe di brace sul pelo
  lupacchiotto: { smalto: ['#0c0605', '#3a2420', '#e8704a'], tinta: '#8a8482', figura: (x) => {
    const G = M('#c4bcb6', '#6e6662', '#221c1c'), S = M('#7c7472', '#393232', '#0e0a0a'), C = M('#f6efe6', '#bfb2a6', '#5c4e46');
    V(x, 'M44 34 Q36 14 20 5 Q9 24 17 52Z', S, [9, 5, 35, 47], 1.8); V(x, 'M36 34 Q30 22 22 16 Q16 30 21 44Z', M('#c89a90', '#7a4a44', '#2c1210'), [16, 16, 20, 28], 0.9);
    V(x, 'M56 34 Q62 12 78 8 Q94 12 96 32 Q92 42 84 40 Q82 30 76 30 Q82 40 82 52Z', S, [56, 8, 40, 44], 1.8); V(x, 'M78 9 Q94 13 95 32 Q91 40 85 38 Q84 22 78 9Z', M('#c89a90', '#7a4a44', '#2c1210'), [78, 9, 17, 30], 0.9);
    V(x, 'M50 24 Q76 23 84 44 L94 58 L85 60 L89 71 L77 71 L75 80 Q64 91 50 93 Q36 91 25 80 L23 71 L11 71 L15 60 L6 58 L16 44 Q24 23 50 24Z', G, [6, 24, 88, 69], 2, 0.3);
    due(x, () => { V(x, 'M50 56 Q40 48 31 52 Q22 60 27 72 Q36 88 50 92Z', C, [22, 49, 28, 43], 1.2, 0.3); V(x, 'M30 38 Q36 33 42 38 Q37 41 30 38Z', C, [30, 34, 12, 7], 0.7); pelo(x, '#4a403c90', 1.1, 'M15 62 L24 61', 'M20 70 L28 67', 'M30 78 L35 73', 'M44 28 l-2 7', 'M38 30 l-3 6'); });
    V(x, 'M50 25 L57 40 L54 58 H46 L43 40Z', S, [43, 25, 14, 33], 0.9, 0.2); occhio(x, 35, 50, 6.6, '#f07a20'); occhio(x, 65, 50, 6.6, '#f07a20'); V(x, 'M40 64 Q50 54 60 64 Q64 76 50 80 Q36 76 40 64Z', C, [37, 58, 26, 22], 0.9, 0.3); naso(x, 50, 66, 6.6);
    incidi(x, 'M50 72 V76 Q44 82 38 78 M50 76 Q56 82 62 78', 1.4); V(x, 'M46 79 Q50 77 54 79 Q55 87 50 88 Q45 87 46 79Z', M('#ffb0a8', '#e0605c', '#7a1c1c'), [45, 78, 10, 10], 0.8, 0.6);
  }, luci: (x) => { for (const d of ['M17 48 L23 51 L21 57 L26 60', 'M82 47 L77 51 L80 56', 'M64 28 L69 33 L66 38 L70 41']) brilla(x, P(d), '#ff5a12', 1.5, 1, '#ffd890'); } },
  // il guscio di giada a scudi, la testa verde che si affaccia e un germoglio
  tartaruga: { smalto: ['#02100c', '#0c4236', '#5ad8a8'], tinta: '#3fae88', figura: (x) => {
    const J = M('#d4ffe8', '#3fae88', '#0a3a2c'), S = M('#8ad8b4', '#1f7a5c', '#062218'), T = M('#e0f0a8', '#8fae58', '#2e4014');
    V(x, 'M50 5 Q92 10 95 54 Q94 72 84 78 H16 Q6 72 5 54 Q8 10 50 5Z', S, [5, 5, 90, 73], 2.2, 0.4);
    for (const [d, b] of [['M50 11 L66 20 L64 38 L50 46 L36 38 L34 20Z', [34, 11, 32, 35]], ['M70 19 Q84 27 87 42 L76 50 L68 39Z', [68, 19, 19, 31]], ['M30 19 Q16 27 13 42 L24 50 L32 39Z', [13, 19, 19, 31]], ['M78 54 L89 47 Q91 62 84 71 L73 68Z', [73, 47, 18, 24]], ['M22 54 L11 47 Q9 62 16 71 L27 68Z', [9, 47, 18, 24]], ['M66 43 L74 53 L69 68 H53 L52 50Z', [52, 43, 22, 25]], ['M34 43 L26 53 L31 68 H47 L48 50Z', [26, 43, 22, 25]]] as [string, [number, number, number, number]][]) V(x, d, J, b, 1.2, 0.7);
    incidi(x, 'M50 18 L59 24 L58 34 L50 39 L42 34 L41 24Z', 1.2); V(x, 'M3 66 Q50 88 97 66 L93 78 Q50 97 7 78Z', S, [3, 66, 94, 28], 1.4, 0.4);
    due(x, () => V(x, 'M20 78 Q8 80 8 91 Q18 98 30 92 Q34 84 28 79Z', T, [8, 78, 26, 18], 1.4)); V(x, 'M50 46 Q71 46 73 67 Q72 88 50 92 Q28 88 27 67 Q29 46 50 46Z', T, [27, 46, 46, 46], 1.9, 0.45);
    x.fillStyle = '#5a7a30a0'; for (const [a, b, r] of [[42, 52, 2.4], [50, 50, 3], [58, 52, 2.4], [46, 57, 1.6], [55, 57, 1.8]] as const) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } occhio(x, 38, 67, 6.4, '#3a5a1a'); occhio(x, 62, 67, 6.4, '#3a5a1a'); x.fillStyle = '#2a3a10'; for (const a of [47.500, 52.500]) { x.beginPath(); x.arc(a, 74, 0.9, 0, 7); x.fill(); } incidi(x, 'M38 79 Q50 88 62 79', 1.6);
    pelo(x, '#4a7a1c', 1.8, 'M50 12 Q49 5 52 -1'); V(x, 'M52 1 Q60 -8 69 -4 Q65 6 52 1Z', M('#e4ffa0', '#8ac83a', '#2e5a0c'), [52, -7, 17, 11], 1, 0.6); V(x, 'M51 3 Q42 -4 35 1 Q40 9 51 3Z', M('#e4ffa0', '#8ac83a', '#2e5a0c'), [35, -2, 16, 9], 1, 0.6);
  } },
  // di profilo, nera e bianca con i riflessi d'argento, tiene una moneta nel becco
  gazza: { smalto: ['#07080e', '#2a3044', '#b8c8e8'], tinta: '#cdd6e2', figura: (x) => {
    const N = M('#6e7a9c', '#1c2234', '#04060c'), B = M('#ffffff', '#e4e8f0', '#8290a4'), A = M('#dfe6f0', '#5c6676', '#171c26'), BLU = M('#b8dcff', '#3f6cc0', '#0c1c48');
    V(x, 'M36 54 Q8 70 -4 118 H92 Q92 78 70 60Z', N, [-4, 54, 96, 64], 1.8, 0.3); V(x, 'M50 66 Q76 66 82 86 Q86 104 80 118 H46 Q34 92 50 66Z', B, [38, 66, 48, 52], 1.5, 0.4);
    for (const [d, m, b] of [['M34 66 Q46 74 42 96 Q38 110 26 120 H-4 Q4 88 34 66Z', B, [-4, 66, 48, 54]], ['M30 78 Q38 88 32 104 Q28 114 18 120 H-4 Q6 92 30 78Z', BLU, [-4, 78, 40, 42]]] as [string, Materia, [number, number, number, number]][]) V(x, d, m, b, 1.4, 0.5); incidi(x, 'M8 100 Q20 92 33 92 M4 110 Q18 102 31 103', 1.3);
    V(x, 'M48 9 Q74 9 77 33 Q79 46 73 56 Q68 74 46 72 Q26 70 25 44 Q26 12 48 9Z', N, [25, 9, 53, 64], 2, 0.4); for (const d of ['M44 11 Q34 2 24 6 Q30 11 32 21Z', 'M37 15 Q26 9 17 15 Q25 18 28 28Z']) V(x, d, N, [17, 2, 27, 26], 1.2, 0.4);
    pelo(x, '#9cb4f070', 1.5, 'M36 22 Q30 32 32 44', 'M43 16 Q36 28 38 46', 'M34 54 Q38 62 46 64', 'M50 63 Q58 63 64 60'); V(x, 'M74 27 Q92 28 106 40 Q92 41 75 39Z', A, [74, 27, 32, 14], 1.4, 0.9); V(x, 'M75 40 Q88 41 98 43 Q87 47 74 46Z', A, [74, 40, 24, 7], 1.2, 0.6); incidi(x, 'M76 39.500 Q90 41 101 40.500', 1);
    V(x, 'M90 42 A11 11 0 1 0 90.1 42Z', M('#fff0b0', '#e0a030', '#6a3c06'), [79, 42, 22, 22], 1.5, 0.9); incidi(x, 'M90 45 A8 8 0 1 0 90.1 45Z', 0.9); V(x, 'M90 49 L94 53 L90 57 L86 53Z', M('#c88820', '#7a4808', '#3a2002'), [86, 49, 8, 8], 0.7); occhio(x, 58, 33, 7.6, '#c89048');
  }, luci: (x) => brilla(x, P('M97 41 V49 M93 45 H101'), '#ffe9b0', 0.9, 0.9) },
  // salamandra di lato: muso lungo che guarda a destra, un occhio grande, cresta di fiamme dalla fronte alla schiena, brace tra le scaglie
  lucertola: { smalto: ['#140302', '#541008', '#ff7a2a'], tinta: '#ff6a22', figura: (x) => {
    const R = M('#ff9a6a', '#a83218', '#320804'), S = M('#8a4438', '#421410', '#120404'), F = M('#fff0a0', '#ff8a1e', '#a82404'), G = M('#ffd8a0', '#e08a4a', '#7a2c0e');
    for (const d of ['M12 66 Q-4 58 -6 42 Q6 50 20 50Z', 'M16 52 Q2 40 4 20 Q14 34 30 37Z', 'M26 39 Q18 22 27 3 Q32 20 44 28Z', 'M40 30 Q40 14 53 1 Q51 18 57 28Z']) V(x, d, F, [-6, 1, 64, 66], 1.4, 0.7);
    V(x, 'M10 112 Q4 82 12 60 Q22 34 46 27 Q60 25 68 35 Q74 43 86 48 Q99 53 98 62 Q97 70 84 73 Q66 77 58 84 Q56 98 62 112Z', R, [4, 25, 95, 87], 2.1, 0.4);
    V(x, 'M97 64 Q95 71 84 74 Q66 78 58 85 Q56 98 62 112 H40 Q36 92 44 80 Q56 70 78 68Z', G, [38, 63, 60, 49], 1.3, 0.35); incidi(x, 'M97 62 Q78 71 60 66 Q53 64 50 58', 2.2); for (const d of ['M43 90 Q50 93 57 90', 'M41 100 Q50 104 58 100']) incidi(x, d, 1.1);
    V(x, 'M44 34 Q56 27 66 37 Q58 36 50 42Z', S, [44, 29, 22, 13], 1); for (const [a, b, k] of [[24, 58, 1.2], [20, 72, 1.1], [32, 68, 1], [26, 86, 1.2], [36, 80, 0.9], [18, 98, 1.1]] as const) V(x, `M${a - 5 * k} ${b} L${a} ${b - 5 * k} L${a + 6 * k} ${b} L${a} ${b + 5 * k}Z`, S, [a - 5, b - 5, 11, 10], 0.9);
    x.fillStyle = '#3a0a04'; x.beginPath(); x.ellipse(89, 55, 2.2, 1.4, 0.5, 0, 7); x.fill(); occhio(x, 57, 47, 9, '#ffc020', 'stretta');
  }, luci: (x) => { for (const d of ['M30 60 L38 58', 'M27 65 L25 79', 'M33 74 L31 82', 'M23 90 L31 94', 'M74 50 L80 54', 'M44 66 L41 73']) brilla(x, P(d), '#ff7a12', 1.6, 1, '#ffe08a'); } },
  // il muso viola scuro della lince, basette larghe e pennacchi sulle orecchie
  lince: { smalto: ['#07030f', '#291348', '#9a6af0'], tinta: '#7a52c8', figura: (x) => {
    const D = M('#a08cc8', '#4a386e', '#140c26'), S = M('#5c4a84', '#231838', '#08040f'), C = M('#efe6ff', '#b8a4dc', '#54407c');
    due(x, () => { V(x, 'M43 32 Q34 16 22 10 Q12 26 17 48Z', D, [12, 10, 31, 38], 1.7); V(x, 'M35 32 Q29 23 23 19 Q18 30 21 41Z', S, [18, 19, 17, 22], 0.9); V(x, 'M23 13 Q17 4 19 -7 Q26 -2 29 14Z', S, [17, -7, 12, 21], 1.1); });
    due(x, () => { V(x, 'M22 48 L4 58 L14 62 L3 74 L16 74 L9 88 L24 82 L26 94 L40 82 Q28 66 22 48Z', C, [3, 48, 37, 46], 1.4, 0.3); pelo(x, '#54407cb0', 1.4, 'M10 60 L22 58', 'M9 73 L23 67', 'M15 84 L28 74'); });
    V(x, 'M50 24 Q74 24 80 46 Q82 66 66 80 Q58 87 50 88 Q42 87 34 80 Q18 66 20 46 Q26 24 50 24Z', D, [19, 24, 62, 64], 2, 0.35); for (const d of ['M50 26 V38', 'M42 27 L44 39', 'M58 27 L56 39', 'M34 31 L39 41', 'M66 31 L61 41', 'M23 52 L31 55', 'M77 52 L69 55']) pelo(x, '#140a2ad0', 2.6, d);
    due(x, () => V(x, 'M50 62 Q38 58 33 68 Q34 80 50 82Z', C, [33, 60, 17, 22], 1, 0.35)); V(x, 'M45 44 H55 L57 62 H43Z', D, [43, 44, 14, 18], 0.5, 0.2); occhio(x, 35, 51, 7.2, '#a0f060', 'stretta'); occhio(x, 65, 51, 7.2, '#a0f060', 'stretta'); naso(x, 50, 65, 5.6, M('#e8a8c8', '#9a4a74', '#38102a'));
    incidi(x, 'M50 70 V74 Q44 79 39 75 M50 74 Q56 79 61 75', 1.3); pelo(x, '#ffffffb0', 0.8, 'M36 70 L12 66', 'M36 74 L14 78', 'M64 70 L88 66', 'M64 74 L86 78');
  } },
  // criniera di fiamme come petali di lanterna, il muso d'oro e un lanternino al collo
  leoncino: { smalto: ['#160402', '#6a1a08', '#ffb040'], tinta: '#ff8a2a', figura: (x) => {
    const R = M('#ffb08a', '#d03a1e', '#4e0a06'), A = M('#fff0b0', '#f0a02c', '#7a3406'), O = M('#fff0c4', '#e8b05a', '#7a4214'), B = M('#ffffff', '#f6e4c0', '#a8804a');
    x.fillStyle = alone(x, 50, 46, 58, '#ffc06070', '#ffc06000'); x.fillRect(-8, -8, 116, 116);
    [[48, R, 14, 0], [41, A, 14, 0.5], [35, R, 12, 0]].forEach((q) => { const [r, m, n, f] = q as [number, Materia, number, number]; for (let i = 0; i < n; i++) { x.save(); x.translate(50, 49); x.rotate(((i + f) / n) * Math.PI * 2); V(x, `M0 ${-r} Q9 ${-r + 9} 7 ${-r + 22} H-7 Q-10 ${-r + 10} 0 ${-r}Z`, m, [-9, -r, 18, 22], 1.1, 0.4); x.restore(); } });
    due(x, () => { V(x, 'M36 34 Q26 32 24 23 Q34 16 43 26Z', O, [24, 19, 19, 15], 1.4); x.fillStyle = '#c05a3cb0'; x.fill(P('M36 31 Q30 30 28 25 Q34 21 39 27Z')); }); V(x, 'M50 25 Q73 25 76 48 Q76 70 50 78 Q24 70 24 48 Q27 25 50 25Z', O, [24, 25, 52, 53], 1.9, 0.45);
    due(x, () => V(x, 'M50 57 Q37 53 34 63 Q36 74 50 75Z', B, [34, 55, 16, 20], 1, 0.35)); occhio(x, 38, 48, 6.8, '#b85a10'); occhio(x, 62, 48, 6.8, '#b85a10'); naso(x, 50, 59.5, 5.6, M('#d88a70', '#7a2c1c', '#280806')); incidi(x, 'M50 64 V67 Q45 72 40 69 M50 67 Q55 72 60 69', 1.3); pelo(x, '#a8662ca0', 1.2, 'M44 28 l1 7', 'M50 27 v8', 'M56 28 l-1 7');
    V(x, 'M50 31 Q56 36 50 43 Q44 36 50 31Z', A, [44, 31, 12, 12], 0.8, 0.9); V(x, 'M43 81 H57 L60 88 Q58 97 50 98 Q42 97 40 88Z', M('#fff6c0', '#ff7a2a', '#8a1c06'), [40, 81, 20, 17], 1.3, 0.9); V(x, 'M42 78 H58 V82.500 H42Z', A, [42, 78, 16, 5], 0.9);
  }, luci: (x) => { x.fillStyle = alone(x, 50, 90, 13, '#ffe08ac0', '#ff8a2a00'); x.fillRect(34, 74, 32, 32); brilla(x, P('M50 85 V93'), '#ffb030', 1.8, 1); } },
  // piegato nella carta: facce piatte, tagli netti, il sigillo rosso sulla fronte
  draghetto: { smalto: ['#080b18', '#2c2a5c', '#f0d890'], tinta: '#f0e4c4', figura: (x) => {
    const faccia = (c: string, bordo: string, ...p: number[]) => { const q = new Path2D(); for (let i = 0; i < p.length; i += 2) i ? q.lineTo(p[i]!, p[i + 1]!) : q.moveTo(p[0]!, p[1]!); q.closePath(); x.fillStyle = c; x.fill(q); x.strokeStyle = bordo; x.lineWidth = 1; x.lineJoin = 'round'; x.stroke(q); }, K = '#6a4e2ab0';
    for (const s of [-1, 1]) { x.save(); x.translate(50, 0); x.scale(s, 1);
      faccia('#c8402c', '#4a0e08', 16, 22, 48, -4, 44, 20, 24, 34); faccia('#8e2418', '#4a0e08', 44, 20, 24, 34, 34, 36); faccia('#e8d4a4', K, 26, 40, 54, 34, 46, 50); faccia('#c0a268', K, 46, 50, 26, 40, 30, 56); faccia('#e0c890', K, 29, 58, 50, 62, 36, 72); faccia('#a88850', K, 36, 72, 29, 58, 24, 70);
      faccia(s < 0 ? '#fff8e4' : '#e4d0a0', K, 0, 16, 18, 22, 30, 42, 20, 50, 0, 40); faccia(s < 0 ? '#f0dfb4' : '#c4a870', K, 30, 42, 31, 58, 20, 70, 20, 50); faccia(s < 0 ? '#fffdf2' : '#ecdcb0', K, 0, 40, 20, 50, 15, 74, 0, 70); faccia(s < 0 ? '#e8d4a2' : '#b4945a', K, 20, 50, 20, 70, 15, 74); faccia(s < 0 ? '#f8ecc8' : '#d0b67c', K, 0, 70, 15, 74, 10, 88, 0, 94);
      x.fillStyle = '#3a1c10'; x.beginPath(); x.ellipse(7, 80, 2, 1.2, 0.5, 0, 7); x.fill(); x.restore(); }
    occhio(x, 35.5, 53, 6.6, '#e03a28', 'stretta'); occhio(x, 64.500, 53, 6.6, '#e03a28', 'stretta'); for (const s of [-1, 1]) { x.save(); x.translate(50, 0); x.scale(s, 1); faccia(s < 0 ? '#f6e8c0' : '#cdb47c', K, 5, 42, 22, 43, 23, 48.5); x.restore(); }
    V(x, 'M42 22 H58 V38 H42Z', M('#ff8a70', '#c8281c', '#5a0a06'), [42, 22, 16, 16], 1, 0.4); pelo(x, '#ffe9c8', 1.7, 'M45.500 27 H54.500', 'M50 25 V35.500', 'M46 31.500 H54');
  } },
};
const fatti = new Map<string, Tela>();
/** il ritratto rotondo; si dipinge una volta sola. Va copiato (dom.ts, copia) per metterlo in pagina */
export function ritrattoFamiglio(specie: string): Tela {
  let q = fatti.get(specie); if (q) return q; const a = ASPETTI[specie] ?? ASPETTI.riccio!; [q] = tela(200, 200); 
  // in basso il corpo finisce dietro l'anello, in alto orecchie e ciuffi escono fuori
  medaglione(q, a.smalto, (x) => { x.save(); x.beginPath(); x.rect(-20, -20, 140, 70); x.arc(50, 50, 51.6, 0, Math.PI); x.clip(); a.figura(x); x.restore(); }, 'famiglio-' + specie);
  if (a.luci) { const x = q.getContext('2d')!, k = q.width / 100; x.setTransform(k * 0.86, 0, 0, k * 0.86, k * 7, k * 7); a.luci(x); x.setTransform(1, 0, 0, 1, 0, 0); } fatti.set(specie, q); return q;
}

// ---------------------------------------------------------------- uova
/** guscio e fregio per rarità: pietra con lichene, viola con le venature, rosa con la rete d'oro, oro che brucia dentro */
const GUSCI: Record<string, { m: Materia; fregio: Materia; luce?: string }> = {
  comune: { m: M('#fbf4e2', '#cbbd9e', '#5e5038'), fregio: M('#b8c890', '#6e8848', '#28381a') }, raro: { m: M('#f2dcff', '#a878d8', '#3a1c5c'), fregio: M('#ffffff', '#c8b0e8', '#5a3c86'), luce: '#c890ff' },
  prezioso: { m: M('#ffe4ea', '#ec7c98', '#6a1c34'), fregio: M('#ffeab0', '#d8982c', '#6a3a08'), luce: '#ff9ab4' }, leggendario: { m: M('#fff6c8', '#f0a834', '#7a3408'), fregio: M('#ffc890', '#c8381c', '#4e0a06'), luce: '#ffc040' },
};
const GUSCIO = 'M50 5 Q72 8 82 44 Q91 82 50 94 Q9 82 18 44 Q28 8 50 5Z';
function uovo(x: C2, specie: string) {
  const s = SPECIE.get(specie)!, g = GUSCI[s.rarita]!, tinta = ASPETTI[specie]!.tinta, box: [number, number, number, number] = [14, 5, 72, 89]; if (g.luce) { x.fillStyle = alone(x, 50, 52, 54, vela(g.luce, s.rarita === 'leggendario' ? 0.75 : 0.4), vela(g.luce, 0)); x.fillRect(-10, -10, 120, 120); }
  volume(x, P(GUSCIO), g.m, box, { bordo: 2.4, lucido: 0.75, grana: 0.25 }); x.save(); x.clip(P(GUSCIO));
  x.globalAlpha = 0.85; for (const [a, b, r, k] of [[30, 34, 6, 0.8], [64, 26, 5, 1.2], [70, 52, 7.500, 0.9], [26, 62, 5, 1.1], [44, 18, 3, 1], [58, 80, 6, 0.8], [36, 84, 3.500, 1], [80, 70, 4, 1]] as const) { x.fillStyle = alone(x, a, b, r * 1.15, tinta, tinta, vela(tinta, 0)); x.beginPath(); x.ellipse(a, b, r, r * k, 0.4, 0, 7); x.fill(); } x.globalAlpha = 1;
  if (s.rarita === 'comune') for (const [d, b] of [['M10 72 Q24 62 34 74 Q44 68 50 80 Q62 72 70 82 L74 100 H10Z', [10, 64, 64, 34]]] as [string, [number, number, number, number]][]) V(x, d, g.fregio, b, 1.4, 0.2, 0.6);
  if (s.rarita === 'raro') { V(x, 'M10 44 Q50 60 90 44 V52 Q50 69 10 52Z', g.fregio, [10, 44, 80, 22], 1.2, 0.6); V(x, 'M50 47 L58 57 L50 68 L42 57Z', M('#ffffff', '#b060ff', '#3a0c6a'), [42, 47, 16, 21], 1.2, 0.9); }
  if (s.rarita === 'prezioso') { x.lineWidth = 3; for (let i = -3; i < 5; i++) for (const v of [-1, 1]) { x.strokeStyle = g.fregio.scuro; x.stroke(P(`M${50 + v * (i * 22 - 44)} -4 L${50 + v * (i * 22 + 34)} 104`)); } x.lineWidth = 1.6; for (let i = -3; i < 5; i++) for (const v of [-1, 1]) { x.strokeStyle = g.fregio.chiaro; x.stroke(P(`M${50 + v * (i * 22 - 44)} -4 L${50 + v * (i * 22 + 34)} 104`)); } V(x, 'M50 38 L61 50 L50 62 L39 50Z', M('#fff0f4', '#ff5a84', '#6a0c28'), [39, 38, 22, 24], 1.6, 0.9); }
  if (s.rarita === 'leggendario') { for (const v of [1, -1]) { x.save(); x.translate(50, 0); x.scale(v, 1); V(x, 'M0 92 Q10 70 26 62 Q22 72 30 78 Q36 60 30 44 Q46 58 42 96 H0Z', g.fregio, [0, 44, 44, 52], 1.5, 0.6); x.restore(); } }
  x.restore(); if (s.rarita === 'leggendario') { for (const [c, w] of [['#8a3a04', 4.600], ['#ff7a1a', 3], ['#fff2b0', 1.300]] as const) pelo(x, c, w, 'M50 18 L45 28 L53 36 L48 50', 'M53 36 L62 41', 'M45 28 L36 33'); V(x, 'M50 56 L58 66 L50 77 L42 66Z', M('#ffffff', '#ffd24a', '#8a4a04'), [42, 56, 16, 21], 1.4, 1); }
}
/** aggancio delle icone degli oggetti (icone-oggetti.ts): le uova, 'uovo_<specie>' */
export const formaUovo = (id: string): [number, number, (x: C2) => void] | undefined => { const s = specieUovo(id); return s && [1, 1, (x) => uovo(x, s.id)]; };
export const formeUova = () => [...SPECIE.keys()].map(uovoDi);

// ---------------------------------------------------------------- il nido
const LEGNI = [M('#b98a54', '#7a5430', '#2e1a0a'), M('#d8b070', '#9a7038', '#3e260e'), M('#8e6a48', '#573a22', '#1e1008')], PAGLIA = ['#f0d890', '#d8b45c', '#b98a3c', '#fff0b8'];
/** rametti intrecciati lungo un arco d'ellisse. Sempre gli stessi: il nido non cambia ogni volta che si ridisegna */
function rametti(x: C2, cy: number, rx: number, ry: number, da: number, a: number, giri: number, seme: number) {
  let s = seme; const caso = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let g = 0; g < giri; g++) for (let i = 0; i < 15; i++) {
    const t = da + ((a - da) * (i + caso() * 0.7)) / 15, k = 1 - g * 0.055, px = 60 + Math.cos(t) * rx * k, py = cy + Math.sin(t) * ry * k + g * 2.4 - caso() * 2, v = Math.atan2(Math.cos(t) * ry, -Math.sin(t) * rx) + (caso() - 0.5) * 0.7, l = 9 + caso() * 7, w = 1.3 + caso() * 1.1, c = Math.cos(v), n = Math.sin(v);
    V(x, `M${px - c * l} ${py - n * l} Q${px - n * w * 2} ${py + c * w * 2 - 1.5} ${px + c * l} ${py + n * l} Q${px + n * w} ${py - c * w - 1.5} ${px - c * l} ${py - n * l}Z`, LEGNI[Math.floor(caso() * 3)]!, [px - l, py - l, l * 2, l * 2], 0.8, 0.25, 0.2);
    if (caso() > 0.45) pelo(x, PAGLIA[Math.floor(caso() * 4)]!, 0.9, `M${px - c * l * 0.8} ${py - n * l * 0.8} q${c * l * 0.7 + n * 3} ${n * l * 0.7 - c * 3} ${c * l * 1.7} ${n * l * 1.5 + 1}`);
  }
}
let conca: [Tela, Tela] | null = null;
/** Il nido con dentro l'uovo di questa specie: dietro, uovo, davanti, uno sull'altro (l'uovo si muove da solo, nel foglio di stile). crepe: 0 intero, 1 un filo, 2 si vede, 3 si apre */
export function quadroNido(specie: string, crepe: 0 | 1 | 2 | 3): [Tela, Tela, Tela] {
  const nuova = () => { const [q, x] = tela(300, 250); x.scale(2.5, 2.5); return [q, x] as const; };
  if (!conca) {
    const [d, x] = nuova(), [f, y] = nuova(); x.fillStyle = alone(x, 60, 62, 52, '#ffd98a50', '#ffd98a00'); x.fillRect(0, 0, 120, 100); x.save(); x.translate(60, 70); x.scale(1, 0.42); x.fillStyle = alone(x, 0, 0, 48, '#1a0e06', '#2a180cd0', '#2a180c00'); x.beginPath(); x.arc(0, 0, 48, 0, 7); x.fill(); x.restore();
    rametti(x, 66, 43, 13, Math.PI, Math.PI * 2, 2, 41); for (let i = 0; i < 26; i++) pelo(x, PAGLIA[i % 4]!, 1, `M${24 + i * 2.8} ${66 + (i % 3) * 3} q${(i % 5) - 2} -${5 + (i % 4)} ${((i * 7) % 11) - 5} -${8 + ((i * 5) % 6)}`);
    rametti(y, 70, 45, 17, 0, Math.PI, 4, 97); for (let i = 0; i < 18; i++) pelo(y, PAGLIA[(i * 3) % 4]!, 1, `M${20 + i * 4.6} ${77 + ((i * 7) % 9)} q${((i * 5) % 9) - 4} -4 ${((i * 11) % 15) - 7} -${3 + ((i * 3) % 6)}`);
    for (const [a, b, g] of [[22, 72, -0.7], [98, 74, 0.6]] as const) { y.save(); y.translate(a, b); y.rotate(g); V(y, 'M0 -11 Q5 -3 0 6 Q-5 -3 0 -11Z', M('#c4dc8c', '#6c9444', '#22380f'), [-5, -11, 10, 17], 0.9, 0.4); pelo(y, '#e8f4c0a0', 0.6, 'M0 -8 V5'); y.restore(); } conca = [d, f];
  }
  const [q, x] = nuova(); x.save(); x.translate(32, 8); x.scale(0.56, 0.7); uovo(x, specie);
  if (crepe) { const c = ['M50 34 L45 42 L53 49 L47 57', 'M53 49 L63 53 L68 47 M45 42 L35 45 L31 40', 'M47 57 L54 65 L49 72 M63 53 L70 60 M35 45 L30 54 M31 40 L22 42 M68 47 L78 49']; for (let i = 0; i < crepe; i++) { if (crepe === 3) { x.save(); x.shadowColor = '#fff0a0'; x.shadowBlur = 18; pelo(x, '#ffe89a', 4.2, c[i]!); x.restore(); } pelo(x, crepe === 3 ? '#fffbe0' : '#241208', crepe === 3 ? 1.8 : 2.4, c[i]!); if (crepe < 3) pelo(x, '#ffffff70', 0.8, c[i]!.replace(/M(\d+) (\d+)/g, (_, a, b) => `M${+a + 1.6} ${+b + 1}`)); } }
  x.restore(); return [conca[0], q, conca[1]];
}
