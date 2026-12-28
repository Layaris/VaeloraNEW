// Icone degli oggetti: forma dal tipo, colori dalla serie. Sfondo trasparente: la casella dietro dà il colore della rarità.
import { accendi, regnoMio } from './aura.ts';
import { consuma } from './consumo.ts';
import { freccia, fiamma, goccia, lama, scudo } from './icone-abilita.ts';
import { formaMestiere } from './icone-mestieri.ts';
import { formaUovo } from './ritratti-famigli.ts';
import { arrivata, figuraDi, inAttesa } from './immagini.ts';
import { alone, brilla, dipinto, mischia, poligono, scalaDi, semina, sfuma, tela, vela, volume, ORO, type C2, type Materia, type Tela } from './pennello.ts';

interface Serie { m: Materia; stoffa: Materia; orlo: Materia; luce: string }
const M = (chiaro: string, medio: string, scuro: string): Materia => ({ chiaro, medio, scuro });
const CUOIO = M('#c08a58', '#6e4326', '#24120a'), ACCIAIO = M('#f1f4f6', '#8b949d', '#2b3037'), RAME = M('#ffc79a', '#b0643a', '#431b0c');
/** livello della serie -> materiali (aspetto da dati/oggetti.json) */
const SERIE: [number, Serie][] = [
  [1, { m: M('#c9ccca', '#6f7472', '#25282a'), stoffa: M('#d8c3a0', '#94795a', '#3a2b1e'), orlo: CUOIO, luce: '#d8c9a8' }],
  [5, { m: M('#d8dadc', '#7d828a', '#262a30'), stoffa: M('#b4604a', '#7a2c22', '#2a0d0a'), orlo: RAME, luce: '#ffb58a' }],
  [10, { m: M('#a9a49c', '#57524c', '#1b1917'), stoffa: M('#c9a47a', '#7a5636', '#2a1a10'), orlo: M('#f7ecd6', '#c2ae8a', '#5a4a34'), luce: '#ffe2b0' }],
  [15, { m: M('#8e8a8a', '#403c3e', '#121012'), stoffa: M('#5a4a48', '#2c2324', '#0c0809'), orlo: M('#ff8a78', '#a92a22', '#3c0a08'), luce: '#ff6a55' }],
  [20, { m: M('#a5d6b4', '#5c7d5a', '#1c2c20'), stoffa: M('#cfc4a4', '#7f7658', '#2d2a1c'), orlo: M('#f2e6c4', '#b09a68', '#4a3c20'), luce: '#8fffc8' }],
  [26, { m: M('#8a7a74', '#352a28', '#0e0908'), stoffa: M('#7a4034', '#3a1a14', '#120605'), orlo: M('#ffd08a', '#ff6a1a', '#6a1a04'), luce: '#ff7a22' }],
  [32, { m: M('#ffffff', '#cfc4b0', '#5c5346'), stoffa: M('#f0485a', '#a01828', '#3c060e'), orlo: ORO, luce: '#ffd977' }],
  [38, { m: M('#c0c6ce', '#5a626e', '#1a1e26'), stoffa: M('#6a86b8', '#2c4170', '#0c1428'), orlo: ORO, luce: '#9cc4ff' }],
  [45, { m: M('#ffffff', '#c4d4dc', '#5a6e7a'), stoffa: M('#fffaf0', '#d8ccb8', '#7a6e5c'), orlo: M('#e6fbff', '#98d2e0', '#3a6470'), luce: '#d6f7ff' }],
  [52, { m: M('#8a86a8', '#201c30', '#050409'), stoffa: M('#4a4458', '#1c1826', '#07050c'), orlo: ORO, luce: '#ffe08a' }],
  [60, { m: M('#f0faff', '#7fb6dc', '#1e4666'), stoffa: M('#ffffff', '#c8d6e2', '#667a8c'), orlo: M('#ffffff', '#a8e0ff', '#3a7aa4'), luce: '#8fe0ff' }],
  [68, { m: M('#7a706c', '#2c2624', '#0a0807'), stoffa: M('#5c3a2c', '#2a1610', '#0c0504'), orlo: M('#ffe0a0', '#ff7a2a', '#7a1c04'), luce: '#ff8a2a' }],
  [75, { m: M('#c4a878', '#6a5030', '#22180c'), stoffa: M('#7fa05a', '#3e5a2c', '#121e0c'), orlo: M('#dcffb0', '#6ed04a', '#1e4a10'), luce: '#7dff6a' }],
  [82, { m: M('#ff8a7a', '#b01c20', '#3a0408'), stoffa: M('#8a2a2a', '#4a0e12', '#180305'), orlo: ORO, luce: '#ff5a4a' }],
  [90, { m: M('#fff0c0', '#c8963c', '#5a380e'), stoffa: M('#fffaf0', '#dccfb4', '#7c6c50'), orlo: M('#ffffff', '#efe3c8', '#8a7650'), luce: '#ffe68a' }],
  [95, { m: M('#ffe6a0', '#8a5ad0', '#200a44'), stoffa: M('#8a5ad0', '#3a1a70', '#10042a'), orlo: ORO, luce: '#c890ff' }],
];
const serieDi = (l: number) => { let s = SERIE[0][1]; for (const [k, v] of SERIE) if (l >= k) s = v; return s; };
const g = Math.PI / 180;
const cerchio = (cx: number, cy: number, r: number, k = 1) => { const p = new Path2D(); p.ellipse(cx, cy, r, r * k, 0, 0, 7); return p; };
const curva = (d: string) => new Path2D(d);
function dentro(x: C2, cx: number, cy: number, giro: number, sx: number, sy: number, f: () => void) { x.save(); x.translate(cx, cy); x.rotate(giro * g); x.scale(sx, sy); f(); x.restore(); }
function gemma(x: C2, cx: number, cy: number, r: number, c: string) { const p = poligono(cx, cy - r, cx + r * 0.8, cy, cx, cy + r, cx - r * 0.8, cy); x.save(); x.shadowColor = c; x.shadowBlur = r * 1.5 * scalaDi(x); volume(x, p, M('#ffffff', c, mischia(c, '#000000', 0.75)), [cx - r, cy - r, r * 2, r * 2], { lucido: 0.9, bordo: r * 0.12 }); x.restore(); }
const V = (x: C2, d: string, m: Materia, b: [number, number, number, number], bordo = 1.6, lucido = 0.35) => volume(x, curva(d), m, b, { bordo, lucido });
const specchia = (x: C2, f: () => void) => { f(); x.save(); x.translate(100, 0); x.scale(-1, 1); f(); x.restore(); };
/** Le lame lunghe: sciabola orientale come quella della tavola di Daniele (dorso scuro inciso, filo chiaro), spadone. Spazio 100 x 300. */
function ferro(x: C2, s: Serie, l: number, tipo: 'sciabola' | 'spadone') {
  const D = {
    sciabola: { giro: 7, lama: 'M43 214 Q36 158 37 104 Q38 62 47 40 Q55 22 72 8 Q74 34 67 56 L61 68 Q58 88 59 118 Q60 168 57 214Z', cuore: 'M49 208 Q44 156 45 108 Q46 80 54 62 L58 66 Q54 88 55 118 Q56 168 53 208Z' },
    spadone: { giro: 4, lama: 'M39 204 L36 60 Q38 28 50 6 Q62 28 64 60 L61 204Z', cuore: 'M46 198 L45 64 Q46 44 50 32 Q54 44 55 64 L54 198Z' },
  }[tipo], y = tipo === 'spadone' ? 204 : 214;
  x.save(); x.translate(50, 150); x.rotate(D.giro * g); x.translate(-50, -150);
  const lama = curva(D.lama), cuore = curva(D.cuore); x.save(); x.shadowColor = s.luce; x.shadowBlur = 16 * l * scalaDi(x); volume(x, lama, s.m, [34, 6, 40, 208], { bordo: 2, lucido: 0.55 }); x.restore();
  x.save(); x.clip(lama); x.strokeStyle = '#ffffffd0'; x.lineWidth = 2.6; x.stroke(lama); x.strokeStyle = vela(s.luce, 0.35 + l * 0.5); x.lineWidth = 6 * l; x.stroke(lama); x.restore();
  x.fillStyle = sfuma(x, 44, 60, 58, 210, '#2c2622', '#0d0a09', '#241a14'); x.fill(cuore); x.strokeStyle = s.orlo.medio; x.lineWidth = 1.1; x.stroke(cuore);
  x.save(); x.clip(cuore); x.strokeStyle = l > 0.6 ? s.luce : s.orlo.chiaro; x.lineWidth = 1.3; for (let i = 0, k = 196; k > 50; k -= 17, i++) { const a = i % 2 ? 1 : -1; x.stroke(curva(`M50 ${k} q${6 * a} -6 0 -11 q${-5 * a} -3 ${-1.5 * a} 3 M50 ${k - 9} q${-6 * a} -4 0 -9`)); } x.restore();
  if (l > 0.6) brilla(x, cuore, s.luce, 1.4, 0.6);
  // elsa, impugnatura fasciata, pomo
  V(x, `M44 ${y + 8} L56 ${y + 8} L55 ${y + 58} L45 ${y + 58}Z`, M('#6a4436', '#2c1712', '#0a0403'), [44, y + 8, 12, 50], 1.4, 0.4); x.strokeStyle = s.stoffa.medio; x.lineWidth = 3; for (let k = y + 15; k < y + 56; k += 9) x.stroke(curva(`M45 ${k + 4} L55 ${k - 1}`));
  V(x, `M50 ${y - 8} L58 ${y - 1} L75 ${y - 6} L71 ${y + 5} L77 ${y + 13} L60 ${y + 9} L50 ${y + 15} L40 ${y + 9} L23 ${y + 13} L29 ${y + 5} L25 ${y - 6} L42 ${y - 1}Z`, s.orlo, [23, y - 8, 54, 23], 1.8, 0.8); gemma(x, 50, y + 3, 6, s.luce);
  V(x, `M44 ${y + 57} H56 L61 ${y + 65} L50 ${y + 78} L39 ${y + 65}Z`, s.orlo, [39, y + 57, 22, 21], 1.5, 0.8); x.restore();
}
type Disegno = (x: C2, s: Serie, luce: number) => void;

/** Spazio 100 x 100 per casella di larghezza: un'arma 1x3 è alta 300. */
const FORME: Record<string, [number, number, Disegno]> = {
  spada: [1, 3, (x, s, l) => ferro(x, s, l, 'sciabola')],
  spadone: [1, 3, (x, s, l) => ferro(x, s, l, 'spadone')],
  pugnali: [1, 2, (x, s, l) => { for (const v of [1, -1]) dentro(x, 50, 104, v * 21, 1, 1, () => { const p = curva('M-7 34 Q-10 -10 -9 -46 Q-6 -78 8 -98 Q9 -60 9 -20 Q9 10 7 34Z'), q = curva('M-2 28 Q-4 -20 -2 -52 L2 -66 Q3 -20 3 28Z'); x.save(); x.shadowColor = s.luce; x.shadowBlur = 14 * l * scalaDi(x); volume(x, p, s.m, [-10, -98, 20, 132], { bordo: 1.7, lucido: 0.55 }); x.restore(); x.save(); x.clip(p); x.strokeStyle = '#ffffffc8'; x.lineWidth = 2.2; x.stroke(p); x.restore(); x.fillStyle = '#14100d'; x.fill(q); x.strokeStyle = s.orlo.medio; x.lineWidth = 0.9; x.stroke(q); if (l > 0.6) brilla(x, q, s.luce, 1.1, 0.7);
    V(x, 'M-4 40 H4 L3.6 70 H-3.6Z', M('#6a4436', '#2c1712', '#0a0403'), [-4, 40, 8, 30], 1.2, 0.4); x.strokeStyle = s.stoffa.medio; x.lineWidth = 2.4; for (let k = 46; k < 68; k += 7) x.stroke(curva(`M-4 ${k + 3} L4 ${k - 1}`)); V(x, 'M0 28 L6 34 L20 28 L16 42 L4 40 L0 45 L-4 40 L-16 42 L-20 28 L-6 34Z', s.orlo, [-20, 28, 40, 17], 1.5, 0.8); V(x, 'M-4 69 H4 L7 76 L0 86 L-7 76Z', s.orlo, [-7, 69, 14, 17], 1.3, 0.8); }); }],
  arco: [2, 2, (x, s) => dentro(x, 94, 94, 43, 1, 1, () => {
    brilla(x, curva('M12 -112 L16 0 L12 112'), s.luce, 1.4, 0.6);
    specchiaGiu(x, () => V(x, 'M-22 4 Q-44 -22 -36 -56 Q-26 -84 6 -96 L8 -116 L18 -98 Q14 -82 -6 -74 Q-26 -58 -22 -34 Q-18 -14 -10 4Z', s.m, [-44, -116, 62, 120], 2, 0.6));
    V(x, 'M-24 -17 L-9 -17 L-9 17 L-24 17Z', s.stoffa, [-24, -17, 15, 34], 1.6); dentro(x, -30, 0, -90, 1.15, 1.15, () => freccia(x, ['#201008', s.luce, '#ffffff'])); gemma(x, -16, 0, 7, s.luce); })],
  // campana rituale: asta lunga, giogo aperto e campana appesa
  campana: [1, 3, (x, s) => { V(x, 'M45.5 118 L54.5 118 L53 288 L47 288Z', CUOIO, [45, 118, 10, 170], 1.8); for (const y of [136, 162, 268]) V(x, `M43 ${y} H57 V${y + 8} H43Z`, s.orlo, [43, y, 14, 8], 1, 0.6);
    specchia(x, () => V(x, 'M50 124 Q8 112 10 56 Q12 26 34 10 Q22 36 24 60 Q28 96 50 106Z', s.m, [8, 10, 42, 114], 1.8, 0.6)); V(x, 'M32 12 Q50 24 68 12 L68 18 Q50 31 32 18Z', s.orlo, [32, 12, 36, 18], 1.2, 0.6);
    V(x, 'M50 28 Q60 30 62 44 Q64 72 76 88 L76 93 H24 L24 88 Q36 72 38 44 Q40 30 50 28Z', s.orlo, [24, 28, 52, 65], 1.8, 0.8); V(x, 'M45 93 H55 L53 104 L50 107 L47 104Z', CUOIO, [45, 93, 10, 14], 1); gemma(x, 50, 62, 9, s.luce); }],
  // ventaglio: nove stecche a raggiera dal perno, manico corto
  ventaglio: [1, 2, (x, s) => dentro(x, 50, 100, 8, 1, 1, () => { V(x, 'M-4.5 28 H4.5 L3.6 84 H-3.6Z', CUOIO, [-5, 28, 10, 56], 1.6); for (let k = 0; k < 9; k++) { const a = -46 + k * 11.5, l = 1 / Math.hypot(Math.cos(a * Math.PI / 180) / 118, Math.sin(a * Math.PI / 180) / 62); dentro(x, 0, 28, a, 1, 1, () => V(x, `M-1.6 0 H1.6 L9 ${-l * 0.92} Q5 ${-l} 0 ${-l} Q-5 ${-l} -9 ${-l * 0.92}Z`, k % 2 ? s.stoffa : s.m, [-9, -l, 18, l], 1.2, 0.5)); }
    V(x, 'M0 0 L13 16 L0 40 L-13 16Z', s.orlo, [-13, 0, 26, 40], 1.4, 0.7); gemma(x, 0, 18, 7, s.luce); V(x, 'M-6 76 H6 L0 94Z', s.orlo, [-6, 76, 12, 18], 1, 0.6); })],
  corazza: [2, 2, (x, s) => armatura(x, s, 'corazza')], tenuta: [2, 2, (x, s) => armatura(x, s, 'tenuta')], giaco: [2, 2, (x, s) => armatura(x, s, 'giaco')], veste: [2, 2, (x, s) => armatura(x, s, 'veste')],
  scudo: [2, 2, (x, s, l) => scudo(x, 100, 100, 88, s.m, ['', s.luce, '#ffffff'], l)],
  faretra: [2, 2, (x, s) => dentro(x, 100, 106, 24, 1, 1, () => { for (let i = -2; i < 3; i++) dentro(x, i * 13, -44 - Math.abs(i) * -5, i * 5 + 180, 1, 1, () => freccia(x, ['#201008', s.luce, '#ffffff'])); V(x, 'M-38 -34 L38 -34 L30 88 Q0 98 -30 88Z', s.stoffa, [-38, -34, 76, 130], 2.4); V(x, 'M-41 -42 H41 L39 -20 H-39Z', s.orlo, [-41, -42, 82, 22], 1.8, 0.6); V(x, 'M-33 56 H33 L31 72 H-31Z', s.orlo, [-33, 56, 66, 16], 1.8, 0.6); gemma(x, 0, 18, 15, s.luce); })],
  catalizzatore: [2, 2, (x, s) => { V(x, 'M60 178 Q100 164 140 178 L128 150 Q100 142 72 150Z', s.m, [60, 142, 80, 36], 2, 0.6); x.save(); x.shadowColor = s.luce; x.shadowBlur = 40 * scalaDi(x); volume(x, cerchio(100, 88, 50), M('#ffffff', s.luce, mischia(s.luce, '#000000', 0.8)), [50, 38, 100, 100], { lucido: 0.9, bordo: 2 }); x.restore(); specchia2(x, () => V(x, 'M74 156 Q24 120 42 60 Q50 30 74 20 Q54 58 60 92 Q66 126 88 146Z', s.m, [24, 20, 64, 136], 2, 0.6)); brilla(x, curva('M62 88 A38 14 20 0 0 138 88'), s.luce, 2, 1); gemma(x, 100, 162, 9, s.luce); }],
  elmo: [1, 1, (x, s) => {
    // coprinuca a lamelle, calotta a spicchi, tesa d'oro, pennacchio: elmo da ufficiale orientale, senza corna
    specchia(x, () => { V(x, 'M22 50 Q12 66 8 92 L30 97 Q37 80 36 60Z', s.m, [8, 50, 30, 47], 1.6, 0.5); for (let i = 0; i < 4; i++) { const y = 62 + i * 9; x.strokeStyle = s.orlo.medio; x.lineWidth = 2; x.stroke(curva(`M${17 - i * 2.4} ${y} Q24 ${y + 4} ${36 - i} ${y + 4}`)); x.strokeStyle = '#00000088'; x.lineWidth = 1; x.stroke(curva(`M${17 - i * 2.4} ${y + 2} Q24 ${y + 6} ${36 - i} ${y + 6}`)); } });
    x.fillStyle = '#090605'; x.fill(curva('M34 60 H66 L63 88 Q50 95 37 88Z'));
    V(x, 'M52 12 Q58 -4 76 2 Q94 10 90 38 Q84 24 72 20 Q60 17 53 20Z', s.stoffa, [52, 0, 40, 38], 1.4, 0.4); x.strokeStyle = vela(s.stoffa.chiaro, 0.6); x.lineWidth = 1; for (const d of ['M55 14 Q66 4 82 18', 'M56 17 Q70 8 87 28']) x.stroke(curva(d));
    V(x, 'M18 58 Q16 24 50 18 Q84 24 82 58 Q50 44 18 58Z', s.m, [18, 18, 64, 40], 2, 0.75); x.strokeStyle = s.orlo.medio; x.lineWidth = 1.8; for (const d of ['M50 18 V48', 'M48 19 Q34 28 32 51', 'M52 19 Q66 28 68 51']) x.stroke(curva(d));
    V(x, 'M45 20 L47 8 Q50 3 53 8 L55 20Z', s.orlo, [45, 4, 10, 16], 1.2, 0.8); V(x, 'M10 64 Q50 36 90 64 L85 71 Q50 50 15 71Z', s.orlo, [10, 44, 80, 27], 1.6, 0.7);
    V(x, 'M50 30 Q56 38 68 36 Q62 46 50 56 Q38 46 32 36 Q44 38 50 30Z', s.orlo, [32, 30, 36, 26], 1.2, 0.8); gemma(x, 50, 43, 6, s.luce);
  }],
  stivali: [1, 1, (x, s) => { for (const [dx, k] of [[14, 0.92], [-8, 1]] as const) dentro(x, dx, 0, 0, 1, 1, () => { V(x, 'M30 12 L58 10 L57 56 Q76 62 82 74 L82 86 L30 88 Q26 60 30 12Z', k < 1 ? M(s.stoffa.medio, s.stoffa.scuro, '#080504') : s.stoffa, [26, 10, 56, 78], 2.2); V(x, 'M29 84 H84 V92 H29Z', CUOIO, [29, 84, 55, 8], 1.4); V(x, 'M30 16 L58 14 L56 46 Q44 58 31 48Z', s.m, [30, 14, 28, 44], 1.5, 0.6); V(x, 'M28 9 H60 V18 H28Z', s.orlo, [28, 9, 32, 9], 1.3, 0.6); gemma(x, 44, 32, 5, s.luce); }); }],
  bracciali: [1, 1, (x, s) => { for (const [dx, dy, r] of [[14, -8, 14], [-12, 8, 14]] as const) dentro(x, 50 + dx, 50 + dy, r, 0.92, 0.92, () => { V(x, 'M-24 -36 L24 -36 L18 38 L-18 38Z', s.stoffa, [-24, -36, 48, 74], 2.2); V(x, 'M-17 -30 Q0 -48 17 -30 L13 20 Q0 36 -13 20Z', s.m, [-17, -44, 34, 78], 1.7, 0.6); V(x, 'M-26 -40 H26 V-31 H-26Z', s.orlo, [-26, -40, 52, 9], 1.3, 0.6); V(x, 'M-20 33 H20 V41 H-20Z', s.orlo, [-20, 33, 40, 8], 1.3, 0.6); gemma(x, 0, -6, 7, s.luce); }); }],
  collana: [1, 1, (x, s) => { x.lineCap = 'round'; for (let i = 0; i < 17; i++) { const a = (200 + i * 17.5) * g, cx = 50 + Math.cos(a) * 35 * (i < 1 || i > 15 ? 0.9 : 1), cy = 38 + Math.sin(a) * -30; volume(x, cerchio(cx, cy, 4.2), s.orlo, [cx - 4, cy - 4, 8, 8], { bordo: 0.9, lucido: 0.8 }); } V(x, 'M50 50 L68 66 L50 96 L32 66Z', s.orlo, [32, 50, 36, 46], 1.8, 0.7); gemma(x, 50, 71, 14, s.luce); }],
  orecchini: [1, 1, (x, s) => { for (const [cx, cy] of [[33, 6], [68, 14]] as const) { const p = curva(`M${cx} ${cy} A10 10 0 1 1 ${cx - 1} ${cy + 20}`); x.strokeStyle = '#0a0705'; x.lineWidth = 7; x.stroke(p); x.strokeStyle = s.orlo.medio; x.lineWidth = 4.4; x.stroke(p); x.strokeStyle = s.orlo.chiaro; x.lineWidth = 1.4; x.stroke(p); V(x, `M${cx} ${cy + 22} L${cx + 11} ${cy + 36} L${cx} ${cy + 46} L${cx - 11} ${cy + 36}Z`, s.orlo, [cx - 11, cy + 22, 22, 24], 1.4, 0.7); goccia(x, cx, cy + 58, 15, [mischia(s.luce, '#000000', 0.75), s.luce, '#ffffff']); } }],
  cintura: [1, 1, (x, s) => { V(x, 'M4 40 Q50 62 96 40 L96 62 Q50 86 4 62Z', s.stoffa, [4, 40, 92, 46], 2.2); specchia(x, () => { V(x, 'M10 41 L22 46 L22 70 L10 65Z', s.m, [10, 41, 12, 29], 1.2, 0.6); }); V(x, 'M50 30 Q74 34 76 58 Q70 82 50 88 Q30 82 24 58 Q26 34 50 30Z', s.orlo, [24, 30, 52, 58], 2, 0.7); V(x, 'M50 40 Q64 44 65 58 Q62 72 50 76 Q38 72 35 58 Q36 44 50 40Z', s.m, [35, 40, 30, 36], 1.4, 0.5); gemma(x, 50, 58, 9, s.luce); }],
  pozione_vita: [1, 1, (x) => pozione(x, ['#5a0404', '#ff2f22', '#ffc0a8'])], pozione_mana: [1, 1, (x) => pozione(x, ['#04124e', '#2f7bff', '#c4e6ff'])], tonico: [1, 1, (x) => pozione(x, ['#06401e', '#46d86a', '#e2ffd0'])], infuso: [1, 1, (x) => pozione(x, ['#4a2404', '#ff9a2a', '#fff0c0'])],
  aurei: [1, 1, (x) => { for (const [cx, cy] of [[34, 78], [66, 80], [50, 72], [36, 64], [64, 62], [48, 54], [52, 40]] as const) moneta(x, cx, cy, 21, 0.52); }],
  pergamena: [1, 1, (x, s) => dentro(x, 50, 50, -16, 1, 1, () => { V(x, 'M-32 -30 H32 V30 H-32Z', M('#fff2cf', '#d9b980', '#7c5a30'), [-32, -30, 64, 60], 1.8, 0.4); for (let i = 0; i < 4; i++) { x.strokeStyle = '#6a3c1caa'; x.lineWidth = 1.8; x.stroke(curva(`M-22 ${-16 + i * 9} q8 -4 14 0 t14 0 t${12 - i * 3} 0`)); } for (const y of [-34, 34]) { V(x, `M-38 ${y - 7} H38 Q43 ${y} 38 ${y + 7} H-38 Q-43 ${y} -38 ${y - 7}Z`, M('#ffeab8', '#b98a4c', '#54330f'), [-42, y - 7, 84, 14], 1.6, 0.6); } gemma(x, 14, 12, 9, s.luce); })],
  libro: [1, 1, (x, s) => dentro(x, 50, 50, -10, 1, 1, () => { V(x, 'M-30 -38 H34 V40 H-30Z', M('#fff4d8', '#cdb488', '#6c5230'), [-30, -38, 64, 78], 1.6); V(x, 'M-36 -42 H28 Q32 -42 32 -38 V34 Q32 38 28 38 H-36Z', s.stoffa, [-36, -42, 68, 80], 2, 0.4); V(x, 'M-36 -42 H-25 V38 H-36Z', s.orlo, [-36, -42, 11, 80], 1.4, 0.5); brilla(x, cerchio(4, -2, 17), s.luce, 1.4, 0.9); gemma(x, 4, -2, 11, s.luce); })],
  zanna: [1, 1, (x) => { for (const [a, k] of [[24, 0.85], [-14, 1]] as const) dentro(x, 50 + a * 0.5, 50, a, k, k, () => V(x, 'M-15 -38 Q-2 -46 14 -36 Q24 6 -8 44 Q0 4 -15 -38Z', M('#fffdf0', '#d8c69c', '#6a5430'), [-15, -44, 34, 88], 2, 0.8)); }],
  scheggia: [1, 1, (x) => { x.save(); x.shadowColor = '#5ad8ff'; x.shadowBlur = 14 * scalaDi(x); for (const [cx, cy, r, a] of [[34, 62, 22, -24], [68, 64, 20, 22], [50, 44, 36, 4]] as const) dentro(x, cx, cy, a, 1, 1, () => { V(x, `M0 ${-r} L${r * 0.42} ${-r * 0.4} L${r * 0.32} ${r * 0.8} L0 ${r} L${-r * 0.32} ${r * 0.8} L${-r * 0.42} ${-r * 0.4}Z`, M('#ffffff', '#3fb4e8', '#0a2c5a'), [-r * 0.4, -r, r * 0.8, r * 2], 1.6, 0.8); brilla(x, curva(`M0 ${-r} L${-r * 0.08} ${-r * 0.3} L0 ${r}`), '#7fe4ff', 1.1, 0.9); }); x.restore(); }],
  cuore: [1, 1, (x) => { const p = curva('M50 90 Q10 60 14 34 Q20 10 42 18 L50 28 L60 16 Q84 14 86 38 Q86 64 50 90Z'); x.save(); x.shadowColor = '#ff3a1a'; x.shadowBlur = 16 * scalaDi(x); volume(x, p, M('#a89a94', '#4a403e', '#120d0c'), [14, 14, 72, 76], { bordo: 2, lucido: 0.4 }); x.restore(); brilla(x, curva('M50 28 L44 44 L56 54 L46 68 L50 88 M44 44 L24 40 M56 54 L76 44 M46 68 L32 64'), '#ff5a22', 2.4, 1, '#fff0b0'); }],
  sigillo: [1, 1, (x) => { const p = new Path2D(), r = semina('sigillo'); for (let i = 0; i < 24; i++) { const a = i * 15 * g, d = 38 + r() * 6; p.lineTo(50 + Math.cos(a) * d, 50 + Math.sin(a) * d); } p.closePath(); volume(x, p, M('#ff9a80', '#b8202a', '#3c0408'), [8, 8, 84, 84], { bordo: 2, lucido: 0.7 }); volume(x, cerchio(50, 50, 27), M('#e85a4a', '#9a1620', '#4a060c'), [23, 23, 54, 54], { bordo: 1.6 }); dentro(x, 50, 50, 40, 0.62, 0.62, () => { V(x, 'M-7 -6 H7 V40 H-7Z', ORO, [-7, -6, 14, 46], 1.6, 0.6); V(x, 'M-26 -28 H26 V-4 H-26Z', ORO, [-26, -28, 52, 24], 1.8, 0.7); }); }],
  polvere: [1, 1, (x) => { V(x, 'M28 40 Q8 70 20 88 Q50 98 80 88 Q92 70 72 40Z', CUOIO, [10, 40, 80, 56], 2); V(x, 'M30 34 H70 L74 44 H26Z', ORO, [26, 34, 48, 10], 1.4, 0.6); fiamma(x, 50, 24, 40, ['#2f0a02', '#ff7a1e', '#ffe9a0'], semina('polvere')); }],
  fibbia: [1, 1, (x, s) => { V(x, 'M14 24 H86 V76 H14Z M34 40 V60 H66 V40Z', s.m, [14, 24, 72, 52], 2, 0.6); V(x, 'M44 18 H56 V82 H44Z', s.orlo, [44, 18, 12, 64], 1.6, 0.6); }],
  insegna: [1, 1, (x) => { V(x, 'M22 8 H28 V94 H22Z', CUOIO, [22, 8, 6, 86], 1.4); V(x, 'M28 14 H82 L74 34 L84 50 L70 66 L58 58 L48 70 L40 60 L28 66Z', M('#ff8a78', '#b0202a', '#3c060a'), [28, 14, 56, 56], 2, 0.4); brilla(x, cerchio(54, 36, 11), '#ffc860', 1.8, 0.9); }],
  carapace: [1, 1, (x) => { for (let i = 0; i < 4; i++) V(x, `M${16 + i * 5} ${70 - i * 17} Q50 ${40 - i * 17} ${84 - i * 5} ${70 - i * 17} Q80 ${92 - i * 16} 50 ${92 - i * 16} Q20 ${92 - i * 16} ${16 + i * 5} ${70 - i * 17}Z`, M('#c8fff4', '#3a8a8c', '#0c2a34'), [16, 40 - i * 17, 68, 54], 1.8, 0.8); }],
  // protezioni di chi viene battuto (docs/11.6)
  anello: [1, 1, (x) => { x.save(); x.shadowColor = '#ffb84a'; x.shadowBlur = 9 * scalaDi(x); V(x, 'M50 30 A36 34 0 1 1 49.9 30Z M50 42 A23 22 0 1 0 50.1 42Z', ORO, [14, 30, 72, 68], 2.2, 0.9); x.restore(); x.strokeStyle = '#6a3c0c'; x.lineWidth = 1.7; x.stroke(curva('M24 50 Q17 64 24 78 M31 89 Q50 98 69 89 M76 50 Q83 64 76 78')); x.fillStyle = '#6a3c0c'; for (const [a, b] of [[20, 57], [20, 71], [80, 57], [80, 71], [42, 92.5], [58, 92.5]]) x.fill(cerchio(a!, b!, 1.6)); V(x, 'M31 35 Q30 25 38 22 L45 29 L55 29 L62 22 Q70 25 69 35 L60 42 Q50 45 40 42Z', ORO, [30, 22, 40, 23], 1.8, 0.8); gemma(x, 50, 20, 17, '#e02a34'); specchia2Meta(x, () => V(x, 'M33 32 Q29 18 40 12 L43 17 Q37 22 40 31Z', ORO, [29, 12, 14, 20], 1.3, 0.8)); }],
  mantello: [1, 1, (x) => { const B = M('#8d9cc4', '#3c4668', '#10131f'), F = M('#5c6a94', '#262d48', '#090b14'); V(x, 'M50 20 Q82 34 88 92 Q76 99 66 92 Q58 99 50 93 Q42 99 34 92 Q24 99 12 92 Q18 34 50 20Z', B, [12, 20, 76, 78], 2.4, 0.3); x.strokeStyle = '#141828'; x.lineWidth = 2; x.stroke(curva('M36 58 Q30 76 33 91 M50 62 V92 M64 58 Q70 76 67 91')); V(x, 'M50 4 Q76 8 76 38 Q74 56 62 62 Q50 68 38 62 Q26 56 24 38 Q24 8 50 4Z', B, [24, 4, 52, 62], 2.2, 0.4); V(x, 'M50 15 Q66 18 66 40 Q64 54 50 60 Q36 54 34 40 Q34 18 50 15Z', F, [34, 15, 32, 45], 1.6, 0.1); x.fillStyle = alone(x, 50, 38, 20, '#000000', '#00000030'); x.fill(curva('M50 15 Q66 18 66 40 Q64 54 50 60 Q36 54 34 40 Q34 18 50 15Z')); brilla(x, curva('M44 36 L47 37 M53 37 L56 36'), '#a8d8ff', 1.6, 0.9); x.strokeStyle = '#c9a35a'; x.lineWidth = 2; x.stroke(curva('M14 87 Q24 94 34 87 Q42 94 50 88 Q58 94 66 87 Q76 94 86 87')); V(x, 'M50 56 L60 63 L50 72 L40 63Z', ORO, [40, 56, 20, 16], 1.6, 0.8); gemma(x, 50, 64, 4.5, '#7ac8ff'); }],
  sale: [1, 1, (x) => { x.save(); x.shadowColor = '#e8f6ff'; x.shadowBlur = 14 * scalaDi(x); V(x, 'M16 62 Q26 40 38 36 L46 22 L54 34 Q74 38 84 62 Q50 74 16 62Z', M('#ffffff', '#d5e2ea', '#7f94a4'), [16, 22, 68, 48], 1.8, 0.9); x.restore(); for (const [a, b, r, g] of [[36, 48, 9, 14], [54, 42, 11, -10], [66, 54, 8, 24], [47, 57, 7, 40], [27, 58, 6, -20]] as const) dentro(x, a, b, g, 1, 1, () => V(x, `M${-r} ${-r * 0.6} L0 ${-r} L${r} ${-r * 0.6} V${r * 0.6} L0 ${r} L${-r} ${r * 0.6}Z`, M('#ffffff', '#e6f0f6', '#9db2c0'), [-r, -r, r * 2, r * 2], 1.1, 0.9)); V(x, 'M8 60 Q50 80 92 60 Q90 88 68 94 H32 Q10 88 8 60Z', M('#c08a58', '#6e4326', '#24120a'), [8, 60, 84, 34], 2.2, 0.4); x.strokeStyle = '#e8c07a'; x.lineWidth = 2; x.stroke(curva('M11 67 Q50 87 89 67')); V(x, 'M50 76 L57 83 L50 90 L43 83Z', ORO, [43, 76, 14, 14], 1.2, 0.8); brilla(x, curva('M74 14 V26 M68 20 H80 M24 26 V34 M20 30 H28'), '#ffffff', 1.4, 0.9); }],
  taschino: [1, 1, (x) => { V(x, 'M16 26 Q50 18 84 26 L88 78 Q86 92 70 93 H30 Q14 92 12 78Z', M('#d09a62', '#7c4c2a', '#28140a'), [12, 20, 76, 74], 2.4, 0.35); x.save(); x.setLineDash([5, 4]); x.strokeStyle = '#f0d6a0'; x.lineWidth = 2.2; x.stroke(curva('M20 40 L18 78 Q20 87 31 87 H69 Q80 87 82 78 L80 40')); x.restore(); V(x, 'M13 24 Q50 12 87 24 L84 46 Q68 62 50 62 Q32 62 16 46Z', M('#b9804c', '#643a1e', '#200f07'), [13, 14, 74, 48], 2.2, 0.4); x.save(); x.setLineDash([4.5, 4]); x.strokeStyle = '#f0d6a0'; x.lineWidth = 2; x.stroke(curva('M20 44 Q34 56 50 56 Q66 56 80 44')); x.restore(); volume(x, cerchio(50, 55, 8), ORO, [42, 47, 16, 16], { bordo: 1.6, lucido: 0.9 }); }],
  materiale: [1, 1, (x, s) => { V(x, 'M22 66 L36 24 L64 16 L82 44 L72 80 L42 88Z', s.m, [22, 16, 60, 72], 2, 0.6); brilla(x, curva('M36 24 L50 48 L82 44 M50 48 L42 88'), s.luce, 1.4, 0.8); }],
};
/** ripete il disegno capovolto: sotto è uguale a sopra */
function specchiaGiu(x: C2, f: () => void) { f(); x.save(); x.scale(1, -1); f(); x.restore(); }
function specchia2(x: C2, f: () => void) { f(); x.save(); x.translate(200, 0); x.scale(-1, 1); f(); x.restore(); }
/** come specchia2, per una casella sola */ function specchia2Meta(x: C2, f: () => void) { f(); x.save(); x.translate(100, 0); x.scale(-1, 1); f(); x.restore(); }
function moneta(x: C2, cx: number, cy: number, r: number, k = 1) { volume(x, cerchio(cx, cy + r * 0.2, r, k), M('#c8923c', '#8a5a1c', '#3a2006'), [cx - r, cy - r * k, r * 2, r * 2 * k], { bordo: 1.4 }); volume(x, cerchio(cx, cy, r, k), ORO, [cx - r, cy - r * k, r * 2, r * 2 * k], { bordo: 1, lucido: 0.9 }); x.strokeStyle = '#7a4a12'; x.lineWidth = 1.2; x.stroke(cerchio(cx, cy, r * 0.74, k)); x.stroke(curva(`M${cx - r * 0.3} ${cy - r * 0.3 * k} L${cx} ${cy + r * 0.4 * k} L${cx + r * 0.3} ${cy - r * 0.3 * k}`)); }
function pozione(x: C2, c: [string, string, string]) {
  x.save(); x.shadowColor = c[1]; x.shadowBlur = 12 * scalaDi(x); x.fillStyle = c[1]; x.fill(cerchio(50, 62, 29)); x.restore();
  V(x, 'M40 16 H60 V36 H40Z', M('#e8f4f8', '#8fa8b2', '#33454e'), [40, 16, 20, 20], 1.6, 0.8);
  volume(x, cerchio(50, 62, 31), M(c[2], c[1], c[0]), [19, 31, 62, 62], { bordo: 2, lucido: 0.25 });
  x.save(); x.clip(cerchio(50, 62, 29.5)); x.fillStyle = '#ffffff22'; x.fillRect(18, 30, 64, 20); x.globalCompositeOperation = 'lighter'; x.fillStyle = alone(x, 58, 78, 26, vela(c[2], 0.75), vela(c[1], 0.3), '#00000000'); x.fillRect(18, 30, 64, 64); x.restore();
  x.fillStyle = '#ffffffdd'; x.beginPath(); x.ellipse(38, 51, 4.5, 10, 0.6, 0, 7); x.fill(); x.fillStyle = '#ffffff88'; x.beginPath(); x.ellipse(33, 64, 2, 3.4, 0.2, 0, 7); x.fill();
  V(x, 'M42 6 H58 L56 19 H44Z', CUOIO, [42, 6, 16, 13], 1.4); V(x, 'M36 28 H64 V36 H36Z', ORO, [36, 28, 28, 8], 1.3, 0.7);
}
function armatura(x: C2, s: Serie, tipo: 'corazza' | 'tenuta' | 'giaco' | 'veste') {
  const lunga = tipo === 'veste', busto = lunga ? 'M62 40 Q100 58 138 40 L150 92 L172 186 Q100 198 28 186 L50 92Z' : 'M58 40 Q100 60 142 40 L154 96 L146 128 L158 184 L112 172 L100 188 L88 172 L42 184 L54 128 L46 96Z';
  V(x, busto, s.stoffa, [28, 40, 144, 150], 3);
  if (lunga) { specchia2(x, () => V(x, 'M60 42 L18 128 L46 142 L72 84Z', s.stoffa, [18, 42, 54, 100], 2.6)); V(x, 'M86 52 H114 L122 190 H78Z', mischiaM(s.stoffa, '#ffffff', 0.3), [78, 52, 44, 138], 2.4); specchia2(x, () => V(x, 'M84 50 L92 50 L82 191 L72 190Z', s.orlo, [72, 50, 20, 141], 1.4, 0.6)); specchia2(x, () => V(x, 'M17 124 L48 138 L44 150 L12 134Z', s.orlo, [12, 124, 36, 26], 1.6, 0.6)); }
  if (tipo === 'corazza' || tipo === 'giaco') {
    // gonna di lamelle su due file, petto a squame cucite, piastra centrale incisa, spalle a tre scaglie bordate
    for (let r = 1; r >= 0; r--) for (let i = 0; i < 6; i++) { const u = i - 2.5, w = 17 + r * 2, a = 100 + u * w - w / 2, b = 136 + r * 22, d = Math.abs(u) * 2; V(x, `M${a + 1} ${b - d * 0.4} h${w - 2} l${u * 0.9} ${22 - d} q${-w / 2 + 1} 7 ${-w + 2} 0Z`, r ? s.m : mischiaM(s.m, '#000000', 0.12), [a, b, w, 28], 1.5, 0.4); x.fillStyle = s.orlo.medio; x.fill(cerchio(a + w / 2 + u * 0.8, b + 17 - d, 1.7)); }
    V(x, 'M60 50 Q100 72 140 50 L147 94 Q130 124 100 128 Q70 124 53 94Z', mischiaM(s.m, '#000000', 0.3), [53, 50, 94, 78], 2.4, 0.4);
    x.save(); x.clip(curva('M60 50 Q100 72 140 50 L147 94 Q130 124 100 128 Q70 124 53 94Z')); for (let r = 0; r < 7; r++) for (let i = -5; i < 5; i++) { const a = 100 + (i + (r % 2) / 2) * 11, b = 52 + r * 11; V(x, `M${a} ${b} h10 v7 q-5 7 -10 0Z`, s.m, [a, b, 10, 13], 0.9, 0.3); } x.restore();
    V(x, 'M100 60 L124 72 Q126 100 100 120 Q74 100 76 72Z', mischiaM(s.m, '#ffffff', 0.12), [74, 60, 52, 60], 1.8, 0.7); x.strokeStyle = s.orlo.medio; x.lineWidth = 2; x.stroke(curva('M100 65 L119 75 Q120 97 100 113 Q80 97 81 75Z')); x.lineWidth = 1.5; specchia2(x, () => x.stroke(curva('M100 104 Q88 98 88 86 Q90 78 96 82 Q98 88 93 89'))); gemma(x, 100, 80, 6.5, s.luce);
    specchia2(x, () => V(x, 'M60 50 Q58 44 64 40 L74 46 Q70 52 70 62 L59 60Z', s.orlo, [58, 40, 16, 22], 1.4, 0.6));
    specchia2(x, () => { for (let i = 2; i >= 0; i--) { const d = `M${67 - i * 5} ${38 + i * 14} Q${32 - i * 4} ${26 + i * 14} ${18 - i * 2} ${64 + i * 16} Q${40 - i * 2} ${59 + i * 14} ${63 - i * 5} ${65 + i * 12}Z`; V(x, d, s.m, [14, 28 + i * 13, 54, 42], 1.8, 0.6); x.save(); x.clip(curva(d)); x.strokeStyle = s.orlo.scuro; x.lineWidth = 7; const o = curva(`M${18 - i * 2} ${64 + i * 16} Q${40 - i * 2} ${59 + i * 14} ${63 - i * 5} ${65 + i * 12}`); x.stroke(o); x.strokeStyle = s.orlo.chiaro; x.lineWidth = 3.6; x.stroke(o); x.restore(); } });
  }
  if (tipo === 'tenuta') { V(x, 'M66 44 L112 126 L92 126 L58 66Z', s.orlo, [58, 44, 54, 82], 2, 0.4); V(x, 'M134 44 L88 126 L108 126 L142 66Z', s.m, [88, 44, 54, 82], 2, 0.5); specchia2(x, () => V(x, 'M60 40 Q34 44 28 82 L50 90 L62 60Z', s.m, [28, 40, 34, 50], 2, 0.6)); V(x, 'M64 36 Q100 66 136 36 Q138 54 100 70 Q62 54 64 36Z', s.stoffa, [62, 36, 76, 34], 2); }
  if (tipo === 'giaco') { specchia2(x, () => V(x, 'M30 58 L4 26 L42 42Z', s.orlo, [4, 26, 38, 32], 1.6, 0.6)); brilla(x, curva('M100 74 V122 M78 84 L100 100 L122 84'), mischia(s.luce, '#a044ff', 0.6), 2, 1); }
  V(x, 'M52 122 Q100 138 148 122 L148 138 Q100 154 52 138Z', CUOIO, [52, 122, 96, 32], 2); V(x, 'M100 118 Q118 122 118 137 Q112 154 100 156 Q88 154 82 137 Q82 122 100 118Z', s.orlo, [82, 118, 36, 38], 1.8, 0.7); gemma(x, 100, 137, 9, s.luce);
}
const mischiaM = (m: Materia, c: string, t: number): Materia => M(mischia(m.chiaro, c, t), mischia(m.medio, c, t), mischia(m.scuro, c, t));

/** se l'immagine manca o non arriva: il nostro disegno più vicino */
const RIPIEGO: Record<string, string> = { anello_del_giuramento: 'anello', sigillo_della_cripta: 'sigillo', sale_dell_espiazione: 'sale', mantello_del_viandante_senza_nome: 'mantello', incenso: 'polvere', lacrima: 'infuso', artiglio: 'zanna', corno: 'zanna', ingranaggio: 'fibbia', pelo: 'zanna', linfa: 'cuore', scoria: 'polvere', cera: 'sigillo', pietra: 'cuore', pergamena_del_ritorno: 'pergamena', pergamena_del_rinnovo: 'pergamena', pergamena_dell_incisione: 'pergamena' };
/** Gli Echi (frammenti da incastonare): un cristallo solo, del colore di quello che danno, chiuso in una ghiera di bronzo con due onde d'eco. Così non si confondono con la Scheggia Mistica, che è un grappolo azzurro. */
const ECHI: Record<string, string> = { furia: '#f0281c', punta: '#ff8f1f', cacciatore: '#86e02c', rivale: '#ff3fa0', lampo: '#ffe93a', quercia: '#2fae5c', fiume: '#2f7dff', muro: '#c98a4e', passo: '#28e0c8', specchio: '#e4dcff' };
function eco(x: C2, im: ImageBitmap | null, tinta: string) {
  x.save(); x.translate(50, 50); x.rotate(20 * Math.PI / 180); for (const v of [-1, 1]) for (const [r, f] of [[25, 0.95], [35, 0.6]] as const) { const p = new Path2D(); p.arc(0, -8, r, v < 0 ? Math.PI * 0.78 : -Math.PI * 0.22, v < 0 ? Math.PI * 1.22 : Math.PI * 0.22); brilla(x, p, tinta, 2.4, f, mischia(tinta, '#ffffff', 0.6)); }
  x.save(); x.shadowColor = tinta; x.shadowBlur = 12 * scalaDi(x);
  if (im) { // dal grappolo si prende solo il cristallo grande, e lo si tinge
    const [c, y] = tela(im.width, im.height), w = im.width, h = im.height; y.drawImage(im, 0, 0); y.globalCompositeOperation = 'color'; y.fillStyle = tinta; y.fillRect(0, 0, w, h); y.globalCompositeOperation = 'soft-light'; y.fillStyle = vela(tinta, 0.7); y.fillRect(0, 0, w, h); y.globalCompositeOperation = 'destination-in'; const p = poligono(w * 0.44, h * 0.03, w * 0.34, h * 0.22, w * 0.345, h * 0.6, w * 0.37, h * 0.8, w * 0.545, h * 0.8, w * 0.595, h * 0.6, w * 0.6, h * 0.22); y.fillStyle = '#000'; y.fill(p); y.drawImage(c, 0, 0);
    const [d, z] = tela(w, h); z.save(); z.clip(p); z.drawImage(im, 0, 0); z.restore(); y.globalCompositeOperation = 'destination-in'; y.drawImage(d, 0, 0); x.drawImage(c, -0.47 * 158, -50, 158, 100);
  } else { V(x, 'M0 -44 L15 -26 L13 28 L-13 28 L-15 -26Z', M('#ffffff', tinta, mischia(tinta, '#000000', 0.7)), [-15, -44, 30, 72], 1.6, 0.8); brilla(x, curva('M0 -44 L-2 -20 L0 26'), tinta, 1.1, 0.9); } x.restore();
  V(x, 'M-22 12 L-15 20 Q0 26 15 20 L22 12 L19 34 Q12 47 0 48 Q-12 47 -19 34Z', M('#e0b070', '#7a4c22', '#2a1408'), [-22, 12, 44, 36], 1.8, 0.6); x.strokeStyle = '#3a1e08'; x.lineWidth = 1.6; x.stroke(curva('M-17 29 Q0 36 17 29')); gemma(x, 0, 38, 6, tinta); x.restore();
}
export const formeOggetti = () => Object.keys(FORME);
const fatte = new Map<string, Tela>();
/** Vetro, cristallo e fuoco: niente setole sopra. */
const VETRI = new Set(['pozione_vita', 'pozione_mana', 'tonico', 'tonico_vita', 'tonico_mana', 'infuso', 'scheggia', 'cuore']);
/** Il nome dell'immagine in indice.json per una forma: 'pesce:carpa_dorata' usa l'immagine 'carpa_dorata', 'spada@cripta' la 'spada_cripta'. */
export const nomeFigura = (forma: string) => forma.split(':').at(-1)!.replace('@', '_');
/** forma: chiave di FORME; livello: quello della serie; piu: +0..+9 (dal 7 l'oggetto si accende, dati/potenziamento.json) */
/** sugli schermi fitti si dipinge più grande, così le icone restano nitide */ const FITTO = (globalThis.devicePixelRatio ?? 1) > 1.4 ? 1.5 : 1;
export function iconaOggetto(forma: string, livello = 1, piu = 0, misura = 96): Tela {
  const casella = Math.round(misura * FITTO), comune = forma.split('@')[0]!, f = formaMestiere(forma) ?? formaUovo(forma) ?? FORME[comune] ?? FORME[RIPIEGO[forma]] ?? FORME.materiale, acceso = piu >= 7 ? piu : 0, chiave = `${forma}|${livello}|${acceso}|${regnoMio()}|${casella}`;
  let c = fatte.get(chiave); if (c) return c;
  const [w, h, disegna] = f, [q, x] = tela(w * casella, h * casella), s = serieDi(livello), k = casella / 100, regno = regnoMio(); fatte.set(chiave, q); inAttesa(q);
  // prima si cerca l'immagine fatta in Blender; se manca, il disegno
  const tintaEco = ECHI[/^frammento_.*_([a-z]+)$/.exec(forma)?.[1] ?? ''];
  void figuraDi(nomeFigura(forma), livello, w, regno).then((im) => im ?? (tintaEco ? figuraDi('scheggia', 1, 1) : comune !== forma ? figuraDi(comune, livello, w, regno) /* il pezzo speciale non ha un'immagine sua: quella del suo tipo */ : RIPIEGO[forma] ? figuraDi(RIPIEGO[forma], livello, w) : null)).then((im) => {
    x.imageSmoothingQuality = 'high'; if (tintaEco) { x.scale(k, k); eco(x, im, tintaEco); } else if (im) { const z = Math.min(q.width / im.width, q.height / im.height) * (acceso ? 0.9 : 1), l = im.width * z, m = im.height * z; x.drawImage(im, (q.width - l) / 2, (q.height - m) / 2, l, m); }
    else { x.scale(k, k); if (w === 1 && h === 1) { x.translate(6, 6); x.scale(0.88, 0.88); } disegna(x, s, acceso ? 1 : 0.4); dipinto(q, chiave, VETRI.has(forma) ? 0.25 : forma.startsWith('uovo_') ? 0.6 : acceso ? 0.55 : 1); }
    if (acceso) accendi(x, acceso, s.luce, k, chiave, regno);
    arrivata(q);
  });
  return q;
}

/** Simboli in bronzo chiaro dei pulsanti tondi, come nella barra in basso a destra. */
const SIMBOLI: Record<string, string | string[]> = {
  personaggio: ['M50 6 Q56 6 57 12 Q56 16 52 18 L46 18 Q43 10 50 6Z', 'M50 15 Q69 15 69 35 Q69 50 60 57 L50 62 L40 57 Q31 50 31 35 Q31 15 50 15Z', 'M37 57 Q50 68 63 57 L74 64 Q84 68 88 80 L92 96 H8 L12 80 Q16 68 26 64Z', 'M33 55 Q50 72 67 55 L73 65 Q50 86 27 65Z', 'M22 66 Q6 68 5 88 L22 92 Q24 78 32 70Z', 'M78 66 Q94 68 95 88 L78 92 Q76 78 68 70Z'],
  gruppo: ['M30 14 Q44 14 44 30 Q44 41 37 46 L30 50 L23 46 Q16 41 16 30 Q16 14 30 14Z', 'M20 47 Q30 56 40 47 L52 56 L52 84 H2 Q3 58 20 47Z', 'M70 14 Q84 14 84 30 Q84 41 77 46 L70 50 L63 46 Q56 41 56 30 Q56 14 70 14Z', 'M60 47 Q70 56 80 47 Q97 58 98 84 H48 L48 56Z', 'M50 28 Q65 28 65 45 Q65 57 57 62 L50 66 L43 62 Q35 57 35 45 Q35 28 50 28Z', 'M39 62 Q50 73 61 62 Q80 70 82 96 H18 Q20 70 39 62Z'],
  borsa: ['M30 34 Q28 8 50 8 Q72 8 70 34 L61 34 Q62 18 50 18 Q38 18 39 34Z', 'M20 32 Q50 24 80 32 Q94 58 90 84 Q86 94 50 94 Q14 94 10 84 Q6 58 20 32Z', 'M18 31 Q50 22 82 31 L85 54 Q68 66 50 66 Q32 66 15 54Z', 'M42 55 H58 V74 Q50 80 42 74Z'],
  abilita: ['M18 14 Q18 6 26 6 H80 Q86 6 86 12 V82 H26 Q18 82 18 90Z', 'M18 90 Q18 82 26 82 H86 V94 H26 Q18 96 18 90Z', 'M30 6 H37 V82 H30Z', 'M61 20 L66 38 L80 44 L66 50 L61 68 L56 50 L43 44 L56 38Z'],
  missioni: ['M26 14 H78 V80 Q78 92 66 92 H30 Q18 92 18 80 H26Z', 'M18 8 Q30 8 30 18 V26 H10 V18 Q10 8 18 8Z', 'M38 74 H88 Q92 74 92 80 Q92 92 80 92 H38 Q46 88 46 80Z', 'M37 28 H68 V34 H37Z', 'M37 42 H68 V48 H37Z', 'M37 56 H58 V62 H37Z'],
  mappa: ['M10 24 L36 12 V76 L10 88Z', 'M36 12 L64 24 V88 L36 76Z', 'M64 24 L90 12 V76 L64 88Z', 'M43 52 L47 48 L51 53 L56 49 L59 53 L54 57 L58 62 L54 66 L50 61 L45 65 L42 60 L47 57Z', 'M72 32 Q82 26 83 36 Q82 46 76 54 Q70 46 70 38Z'],
  impostazioni: 'M43 8 H57 L60 21 L70 26 L82 19 L91 30 L83 41 L86 50 L94 57 L88 71 L75 70 L67 78 L66 91 L52 93 L46 81 L36 79 L25 87 L13 77 L19 65 L15 55 L4 48 L9 34 L22 34 L30 26 L30 13Z M50 34 A16 16 0 1 0 50.1 34Z',
  modo_pace: ['M14 88 Q30 44 80 12 L85 17 Q42 48 22 92Z', 'M66 20 Q46 8 34 18 Q38 34 58 36 Q66 30 66 20Z', 'M84 24 Q92 44 78 54 Q64 48 64 34 Q74 24 84 24Z', 'M46 36 Q26 28 16 40 Q22 54 40 52 Q46 46 46 36Z', 'M66 46 Q74 64 60 76 Q46 70 46 56 Q56 46 66 46Z'],
  modo_regno: ['M50 6 L88 18 V48 Q88 78 50 95 Q12 78 12 48 V18Z', 'M50 24 L56 41 L74 42 L60 53 L65 71 L50 61 L35 71 L40 53 L26 42 L44 41Z'],
  modo_vendetta: ['M50 4 L60 18 L57 56 L43 56 L40 18Z', 'M28 56 L72 56 L72 65 L28 65Z', 'M45 65 L55 65 L55 86 L60 92 L50 97 L40 92 L45 86Z', 'M20 20 Q4 44 16 70 L6 72 L26 86 L32 64 L23 67 Q15 46 28 27Z', 'M80 80 Q96 56 84 30 L94 28 L74 14 L68 36 L77 33 Q85 54 72 73Z'],      // un pugnale tra due frecce che tornano indietro
  modo_libera: ['M10 8 L24 10 L70 60 L62 68 L12 22Z', 'M56 70 L72 54 L78 60 L73 67 L90 84 L84 90 L67 73 L62 78Z', 'M90 8 L76 10 L30 60 L38 68 L88 22Z', 'M44 70 L28 54 L22 60 L27 67 L10 84 L16 90 L33 73 L38 78Z'],
  /** chiuso */ lucchetto: ['M28 46 V32 Q28 8 50 8 Q72 8 72 32 V46 H60 V32 Q60 20 50 20 Q40 20 40 32 V46Z', 'M16 44 H84 V92 H16Z M50 56 A9 9 0 0 0 45 72 L42 82 H58 L55 72 A9 9 0 0 0 50 56Z'],
  /** spunta */ fatto: 'M10 52 L24 38 L42 56 L78 14 L92 28 L42 86Z',
  /** scudo con la spunta: qui nessuno ti colpisce */ sicura: ['M50 6 L88 18 V48 Q88 78 50 95 Q12 78 12 48 V18Z', 'M26 50 L36 40 L46 51 L66 28 L77 38 L46 72Z'],
  /** i due regni: il Sole di Solenne, la Luna di Umbrar */ regno_solenne: ['M50 2 L58 22 L74 8 L74 28 L94 26 L80 42 L98 50 L80 58 L94 74 L74 72 L74 92 L58 78 L50 98 L42 78 L26 92 L26 72 L6 74 L20 58 L2 50 L20 42 L6 26 L26 28 L26 8 L42 22Z', 'M50 32 A18 18 0 1 0 50.1 32Z'], regno_umbrar: 'M62 4 Q14 8 12 52 Q14 94 62 96 Q80 94 92 82 Q48 82 46 50 Q46 20 90 18 Q78 6 62 4Z',
  chiudi: 'M20 12 L50 40 L80 12 L90 22 L61 50 L88 80 L78 90 L50 61 L20 90 L10 78 L39 50 L12 24Z', piu: 'M42 14 H58 V42 H86 V58 H58 V86 H42 V58 H14 V42 H42Z', meno: 'M10 38 H90 V62 H10Z',
  menu: 'M50 6 L58 30 L82 18 L70 42 L94 50 L70 58 L82 82 L58 70 L50 94 L42 70 L18 82 L30 58 L6 50 L30 42 L18 18 L42 30Z M50 40 A10 10 0 1 0 50.1 40Z',
  chat: ['M12 16 H88 Q92 16 92 22 V64 Q92 70 86 70 H52 L30 90 V70 H14 Q8 70 8 64 V22 Q8 16 12 16Z', 'M24 32 H76 V39 H24Z', 'M24 48 H60 V55 H24Z'], mano: 'M30 46 V22 Q36 16 41 22 V42 V14 Q47 8 52 14 V42 V18 Q58 12 63 18 V46 V28 Q69 23 73 29 V66 Q70 90 50 91 Q34 90 26 74 L14 56 Q18 47 30 56Z',
  fabbro: ['M10 34 H62 Q78 34 92 22 Q92 48 66 53 L60 64 H40 L38 53 Q18 50 10 34Z', 'M36 62 H64 L70 78 H30Z', 'M22 78 H78 V92 H22Z', 'M36 6 H70 V24 H36Z'], negozio: 'M14 16 H86 L94 44 H6Z M14 50 H86 V88 H14Z M30 58 V88 H48 V58Z M56 58 V74 H78 V58Z',
  corona: 'M10 30 L30 50 L50 16 L70 50 L90 30 L82 80 H18Z', teschio: 'M50 10 Q86 12 84 46 Q84 60 72 68 V86 H28 V68 Q16 60 16 46 Q14 12 50 10Z M35 40 A9 9 0 1 0 35.1 40Z M65 40 A9 9 0 1 0 65.1 40Z M50 58 L44 70 H56Z',
  sella: ['M28 94 Q24 72 42 58 L28 62 L18 58 Q11 52 15 45 L36 24 L38 7 L50 17 Q82 20 88 60 Q90 78 84 94Z', 'M56 24 Q74 34 76 60 Q78 80 74 94 L84 94 Q90 78 88 60 Q82 26 56 18Z', 'M42 31 L50 35 L42 38Z'],
  /** un'impronta */ famiglio: ['M50 46 Q66 46 76 64 Q86 80 76 90 Q66 97 50 88 Q34 97 24 90 Q14 80 24 64 Q34 46 50 46Z', 'M34 8 Q45 8 46 25 Q46 40 36 40 Q25 40 24 25 Q24 9 34 8Z', 'M66 8 Q76 9 76 25 Q75 40 64 40 Q54 40 54 25 Q55 8 66 8Z', 'M13 34 Q23 33 25 48 Q26 61 17 61 Q7 60 5 47 Q5 35 13 34Z', 'M87 34 Q95 35 95 47 Q93 60 83 61 Q74 61 75 48 Q77 33 87 34Z'],
  freccia: 'M50 8 L82 88 L50 70 L18 88Z', uscita: 'M14 12 H60 V26 H28 V74 H60 V88 H14Z M44 42 H70 V28 L94 50 L70 72 V58 H44Z',
};
export function simbolo(nome: string, lato = 64, m: Materia = M('#fff6e0', '#c9b48c', '#6a5638')): Tela {
  const chiave = `s|${nome}|${lato}|${m.medio}`; let c = fatte.get(chiave); if (c) return c;
  const [q, x] = tela(lato, lato), pezzi = [SIMBOLI[nome] ?? SIMBOLI.menu].flat(); x.scale(lato / 112, lato / 112); x.translate(6, 6); x.lineJoin = 'round';
  // sagoma con ombra sotto, poi ogni pezzo come un rilievo: contorno scuro, luce dall'alto a sinistra, filo chiaro
  x.save(); x.shadowColor = '#000'; x.shadowBlur = 7 * lato / 112; x.shadowOffsetY = 3 * lato / 112; x.fillStyle = m.scuro; for (const d of pezzi) x.fill(curva(d), 'evenodd'); x.restore();
  for (const d of pezzi) {
    const p = curva(d); x.strokeStyle = '#1c130a'; x.lineWidth = 5.5; x.stroke(p); x.fillStyle = sfuma(x, 18, 6, 78, 98, m.chiaro, m.medio, m.scuro); x.fill(p, 'evenodd');
    x.save(); x.clip(p, 'evenodd'); x.translate(-2, -2.6); x.strokeStyle = vela(m.scuro, 0.75); x.lineWidth = 5; x.stroke(p); x.translate(4, 5.2); x.strokeStyle = '#fffaf0e0'; x.lineWidth = 2.4; x.stroke(p); x.restore();
  }
  if (lato >= 48) consuma(q, chiave, 0.38, { densita: 1 });
  fatte.set(chiave, q); return q;
}
