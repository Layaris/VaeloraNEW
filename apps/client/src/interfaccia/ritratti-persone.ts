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
  // il sentiero di pietra che si divide in due, e al bivio una lanterna accesa
  maestro_vie: { smalto: ['#03110f', '#0c4a44', '#5ad8c0'], figura: (x) => {
    const GIADA = M('#8ed8b8', '#2f7a66', '#08302a'), LUME = M('#fff6c0', '#ffb43a', '#a84a0c');
    due(x, () => { volume(x, P('M50 78 Q62 63 79 58 Q91 54 98 44 L103 53 Q97 65 85 69 Q70 75 66 100 H50Z'), CHIARO, [50, 44, 53, 56], { bordo: 1.8, lucido: 0.3 }); for (const d of ['M50 88 L67 89', 'M55 72 L69 80', 'M66 63 L76 73', 'M80 57 L88 67', 'M91 51 L98 60']) incidi(x, d, 1.3); });
    due(x, () => { volume(x, P('M50 63 L43 71 Q50 75 57 71Z'), CUPO, [43, 63, 14, 11], { bordo: 1.2 }); }); volume(x, P('M46.500 45 H53.500 L55 70 H45Z'), CUPO, [45, 45, 10, 25], { bordo: 1.4 }); volume(x, P('M35 42 H65 L60 48 H40Z'), GIADA, [35, 42, 30, 6], { bordo: 1.4, lucido: 0.3 });
    x.save(); x.shadowColor = '#ffb84a'; x.shadowBlur = 40; x.fillStyle = '#ffcf6ac0'; x.fill(P('M39 20 H61 V43 H39Z')); x.restore(); volume(x, P('M39 20 H61 L60 43 H40Z'), LUME, [39, 20, 22, 23], { bordo: 1.3, lucido: 0.9 }); volume(x, P('M50 24 Q56 31 53.500 36 Q50 40 46.500 36 Q44 31 50 24Z'), M('#fff8d0', '#ff9a2a', '#d8400c'), [44, 24, 12, 15], { bordo: 0.4, lucido: 0.3 });
    due(x, () => { volume(x, P('M57 19 H63 L62 43 H58Z'), CUPO, [57, 19, 6, 24], { bordo: 1.1 }); }); volume(x, P('M50 3 Q56 14 69 15 Q77 15 80 10 Q80 21 69 23 Q50 26 31 23 Q20 21 20 10 Q23 15 31 15 Q44 14 50 3Z'), GIADA, [20, 3, 60, 22], { bordo: 1.8, lucido: 0.5 }); due(x, () => { incidi(x, 'M53 13 Q59 19 66 21', 1.1); }); volume(x, P('M50 -3 A4 4 0 1 0 50.1 -3Z'), CHIARO, [46, -3, 8, 8], { bordo: 1.1, lucido: 0.7 });
  } },
  // il libro aperto e la pietra
  saggio: { smalto: ['#0b0416', '#35176a', '#b48aff'], figura: (x) => {
    for (const [r, a] of [[24, 0.75], [32, 0.5], [40, 0.3]] as const) { const p = new Path2D(); p.arc(50, 32, r, Math.PI * 1.12, Math.PI * 1.88); brilla(x, p, '#c8a4ff', 2, a); }
    volume(x, P('M50 6 L61 24 L57 50 L50 58 L43 50 L39 24Z'), M('#f4e6ff', '#9a5af0', '#2a0c5a'), [39, 6, 22, 52], { bordo: 1.7, lucido: 0.9 }); incidi(x, 'M50 8 L47 26 L50 56 M47 26 L40 24 M47 26 L60 25', 1);
    due(x, () => { volume(x, P('M50 66 Q34 54 8 58 L8 88 Q34 84 50 95Z'), CUPO, [8, 55, 42, 40], { bordo: 1.8 }); volume(x, P('M50 63 Q35 51 12 54 L12 82 Q35 79 50 90Z'), CHIARO, [12, 52, 38, 38], { bordo: 1.6, lucido: 0.25 }); for (const y of [0, 7, 14]) incidi(x, `M18 ${61 + y} Q34 ${60 + y} 44 ${67 + y}`, 1.1); }); incidi(x, 'M50 64 V90', 1.5);
  } },
  // la testa del cavallo con la briglia; la criniera a ciocche, il buio sotto la mascella
  stalliere: { smalto: ['#0a0d04', '#33420f', '#b8cc50'], figura: (x) => {
    const CRINE = M('#a87440', '#4c2c14', '#140a04');
    for (const [d, r] of [['M74 60 Q93 66 92 88 Q86 82 81 84 Q84 92 80 99 L66 98 Q76 80 70 60Z', [66, 58, 27, 42]], ['M70 42 Q92 44 97 68 Q90 62 83 64 Q87 72 86 80 Q79 70 72 68Z', [68, 40, 30, 41]], ['M62 26 Q86 24 95 46 Q87 42 80 45 Q86 52 87 60 Q78 51 68 50Z', [60, 24, 36, 37]], ['M50 14 Q74 6 88 26 Q79 25 74 28 Q81 34 83 42 Q72 34 58 34Z', [48, 8, 41, 35]]] as const) volume(x, P(d), CRINE, r as unknown as [number, number, number, number], { bordo: 1.6, lucido: 0.35 });
    for (const d of ['M60 19 Q74 16 81 24', 'M68 31 Q81 31 88 41', 'M74 47 Q86 50 91 60', 'M77 66 Q86 71 88 80']) incidi(x, d, 1.2);
    volume(x, P('M28 96 Q26 76 44 60 L30 65 L18 61 Q9 55 14 47 L35 25 L37 6 L50 18 Q72 24 78 54 Q81 78 76 97Z'), BRONZO, [9, 6, 71, 91], { bordo: 2.2, lucido: 0.4 });
    // sotto la mascella il collo è in ombra: così la testa si stacca
    x.save(); x.clip(P('M28 96 Q26 76 44 60 L30 65 L18 61 Q9 55 14 47 L35 25 L37 6 L50 18 Q72 24 78 54 Q81 78 76 97Z')); x.shadowColor = '#120602'; x.shadowBlur = 16; x.fillStyle = '#1e0c04b8'; x.fill(P('M30 65 L44 59 Q57 55 62 39 Q67 56 55 69 Q42 80 34 97 H24 Q24 76 30 65Z')); x.restore(); incidi(x, 'M43 60 Q58 56 62 39 Q63 32 58 27', 1.6);
    volume(x, P('M53 17 Q43 14 41 23 Q40 27 42 31 Q45 26 48 28 Q51 24 56 25 Q58 20 53 17Z'), CRINE, [40, 14, 18, 17], { bordo: 1.3, lucido: 0.35 }); incidi(x, 'M51 19 Q45 20 43 26', 0.9);
    incidi(x, 'M40 13 L42 21', 1.2); x.fillStyle = '#160903'; x.fill(P('M33 38 Q38 34 43 38 Q38 44 33 38Z')); x.fillStyle = '#ffe9b8'; x.fillRect(37, 37, 1.8, 1.8); incidi(x, 'M18 53 Q20 51 22 53', 1.5); incidi(x, 'M17 58 Q22 59 27 56', 1.1);
    x.save(); x.lineCap = 'round'; for (const [g, c] of [[5, '#2a0d06'], [3, '#a8341c'], [1, '#ff9a6a80']] as const) { x.lineWidth = g; x.strokeStyle = c; x.stroke(P('M25 36 Q33 47 33 63 M32 47 Q46 47 58 28 M33 55 Q56 62 68 88')); } x.restore(); volume(x, P('M33 50 A4.500 4.500 0 1 0 33.1 50Z'), CHIARO, [28, 50, 10, 9], { bordo: 1.1, lucido: 0.7 });
  } },
  // la bilancia del banco, con le monete su un piatto e una bottiglia sull'altro
  mercante_generale: { smalto: ['#0a0c04', '#3c4a12', '#e0d060'], figura: (x) => {
    volume(x, P('M46 14 H54 L56 84 H44Z'), CUPO, [44, 14, 12, 70], { bordo: 1.8 }); volume(x, P('M28 96 Q30 82 50 82 Q70 82 72 96Z'), BRONZO, [28, 82, 44, 14], { bordo: 1.8, lucido: 0.4 }); volume(x, P('M6 26 Q50 12 94 26 L94 32 Q50 20 6 32Z'), CHIARO, [6, 18, 88, 14], { bordo: 1.8, lucido: 0.5 }); volume(x, P('M50 4 A7 7 0 1 0 50.1 4Z'), CHIARO, [43, 4, 14, 14], { bordo: 1.4, lucido: 0.7 });
    due(x, () => { incidi(x, 'M88 31 L76 60 M88 31 L100 60', 1.5); }); for (const [d, y] of [['M72 60 H104 Q102 76 88 76 Q74 76 72 60Z', 60], ['M-4 60 H28 Q26 76 12 76 Q-2 76 -4 60Z', 60]] as const) volume(x, P(d), BRONZO, [d.startsWith('M7') ? 72 : -4, y, 32, 16], { bordo: 1.7, lucido: 0.5 });
    for (const [a, b] of [[4, 55], [14, 56], [9, 49], [20, 52]]) volume(x, P(`M${a} ${b - 5} a7 5 0 1 0 .1 0Z`), CHIARO, [a - 7, b - 5, 14, 10], { bordo: 1, lucido: 0.9 }); volume(x, P('M85 34 H91 V42 Q99 47 97 60 H79 Q77 47 85 42Z'), M('#ffb0a0', '#c0281c', '#480806'), [77, 34, 22, 26], { bordo: 1.3, lucido: 0.9 });
  } },
  // il rocchetto di filo rosso con l'ago, davanti a una stoffa piegata
  mercante_stoffe: { smalto: ['#12040c', '#5a1438', '#ff9ac0'], figura: (x) => {
    const FILO = M('#ffb8a8', '#c4302a', '#4a0a10'), STOFFA = M('#a8d8e8', '#3a7a9a', '#0c2c40'); volume(x, P('M4 60 Q30 48 60 58 Q84 66 98 56 L96 92 Q70 100 44 92 Q20 86 6 94Z'), STOFFA, [4, 50, 94, 48], { bordo: 1.8 }); for (const d of ['M14 66 Q40 58 62 68 Q82 74 94 68', 'M12 80 Q40 74 62 82 Q80 88 94 82']) incidi(x, d, 1.4);
    volume(x, P('M28 8 H68 V18 H28Z'), CHIARO, [28, 8, 40, 10], { bordo: 1.7, lucido: 0.4 }); volume(x, P('M28 62 H68 V72 H28Z'), CHIARO, [28, 62, 40, 10], { bordo: 1.7, lucido: 0.4 }); volume(x, P('M33 18 H63 Q58 40 63 62 H33 Q38 40 33 18Z'), FILO, [33, 18, 30, 44], { bordo: 1.6, lucido: 0.5 }); for (let y = 23; y < 61; y += 5) incidi(x, `M36 ${y} Q48 ${y + 4} 61 ${y - 1}`, 1.1);
    x.strokeStyle = '#ff8a70'; x.lineWidth = 2; x.stroke(P('M61 50 Q82 46 80 30 Q78 20 86 16')); volume(x, P('M88 6 L93 9 L72 88 L70 88Z'), FERRO, [70, 6, 23, 82], { bordo: 1.2, lucido: 0.9 });
  } },
  // l'elmo da allenamento davanti a due spade incrociate
  maestro_armi: { smalto: ['#0c0606', '#4a1a1a', '#ff8a6a'], figura: (x) => {
    due(x, () => { volume(x, P('M6 2 L18 6 L80 82 L72 88 L4 14Z'), FERRO, [4, 2, 76, 86], { bordo: 1.8, lucido: 0.8 }); incidi(x, 'M10 8 L74 82', 1.3); volume(x, P('M62 88 L86 70 L90 76 L67 95Z'), BRONZO, [62, 70, 28, 25], { bordo: 1.5, lucido: 0.5 }); volume(x, P('M80 84 L86 80 L98 95 L91 100Z'), CUPO, [80, 80, 18, 20], { bordo: 1.3 }); });
    volume(x, P('M26 52 Q26 18 50 16 Q74 18 74 52 L72 76 Q50 90 28 76Z'), BRONZO, [26, 16, 48, 70], { bordo: 2.1, lucido: 0.5 }); x.fillStyle = '#0a0503'; x.fill(P('M32 46 H68 V54 H54 L53 72 H47 L46 54 H32Z')); volume(x, P('M46 14 H54 V44 H46Z'), CHIARO, [46, 14, 8, 30], { bordo: 1.3, lucido: 0.6 }); for (const a of [36, 41, 59, 64]) { x.fillStyle = '#0a0503'; x.fillRect(a - 1, 62, 2, 10); }
  } },
  // il libro dei conti con la penna, e la chiave del magazzino
  custode: { smalto: ['#04090c', '#12384a', '#7ac8e0'], figura: (x) => {
    volume(x, P('M14 22 L66 14 L78 78 L26 88Z'), CUPO, [14, 14, 64, 74], { bordo: 2 }); volume(x, P('M20 24 L64 17 L75 74 L31 83Z'), CHIARO, [20, 17, 55, 66], { bordo: 1.6, lucido: 0.2 }); for (let i = 0; i < 6; i++) incidi(x, `M${27 + i * 1.6} ${34 + i * 8} L${i === 5 ? 52 : 63 + i * 1.6} ${28 + i * 8}`, 1.5);
    volume(x, P('M96 4 Q78 14 66 46 L64 58 L72 50 Q92 34 96 4Z'), M('#ffffff', '#b8c8d8', '#3a4a5a'), [64, 4, 32, 54], { bordo: 1.4, lucido: 0.5 }); incidi(x, 'M92 10 Q78 26 66 54', 1.2);
    volume(x, P('M20 60 A15 15 0 1 0 20.1 60Z M20 68 A7 7 0 1 1 19.9 68Z'), BRONZO, [5, 60, 30, 30], { bordo: 1.7, lucido: 0.7 }); volume(x, P('M32 78 L74 92 L71 99 L64 97 L62 91 L56 89 L54 95 L48 93 L50 87 L30 82Z'), BRONZO, [30, 78, 44, 21], { bordo: 1.6, lucido: 0.6 });
  } },
  // il pesce che salta sull'onda, con l'amo
  pescatore: { smalto: ['#020a14', '#0c3a5e', '#6ad0ff'], figura: (x) => {
    volume(x, P('M14 62 Q18 26 54 20 Q80 18 88 34 Q80 46 62 48 Q36 52 30 68 L36 84 L22 76 L4 82Z'), M('#e8fbff', '#5a9ab8', '#0c2c44'), [4, 18, 84, 66], { bordo: 2.1, lucido: 0.6 }); volume(x, P('M48 22 Q56 6 70 10 L68 22Z'), BRONZO, [48, 6, 22, 16], { bordo: 1.5 }); volume(x, P('M50 48 L60 62 L64 47Z'), BRONZO, [50, 46, 14, 16], { bordo: 1.4 }); incidi(x, 'M70 22 Q62 34 70 45 M56 26 Q50 36 56 46 M44 32 Q40 40 44 50 M34 40 Q31 48 34 56', 1.4); x.fillStyle = '#0a0a10'; x.beginPath(); x.arc(78, 31, 3.2, 0, 7); x.fill(); x.fillStyle = '#fff'; x.fillRect(78, 29, 1.6, 1.6);
    x.strokeStyle = '#f0e0b0'; x.lineWidth = 2.4; x.stroke(P('M94 -4 V34 Q94 44 87 42 Q83 40 85 36')); for (const [d, y] of [['M-4 78 Q12 68 28 78 T60 78 T92 78 T110 78 V104 H-4Z', 72], ['M-4 88 Q14 80 32 88 T66 88 T100 88 V104 H-4Z', 82]] as const) volume(x, P(d), M('#9adcf4', '#2a78a8', '#082c4a'), [0, y, 100, 28], { bordo: 1.5, lucido: 0.4 });
  } },
  // il piccone piantato nella roccia, con la vena di rame e un cristallo che spunta
  minatore: { smalto: ['#080706', '#3a2f24', '#ffb070'], figura: (x) => {
    volume(x, P('M-2 100 L6 74 L22 62 L36 68 L50 58 L66 66 L82 58 L98 76 L104 100Z'), FERRO, [0, 58, 104, 42], { bordo: 2, lucido: 0.25 }); incidi(x, 'M22 62 L28 78 L20 98 M50 58 L54 76 L46 98 M82 58 L78 76 L88 96 M28 78 L54 76 L78 76', 1.2);
    for (const [d, r] of [['M10 82 L19 78 L22 86 L14 91Z', [10, 78, 12, 13]], ['M60 84 L70 80 L74 89 L64 93Z', [60, 80, 14, 13]], ['M34 86 L42 84 L43 92 L36 95Z', [34, 84, 9, 11]]] as const) volume(x, P(d), M('#ffd0a0', '#d8702a', '#4a1a06'), r as unknown as [number, number, number, number], { bordo: 1, lucido: 0.9 });
    x.save(); x.translate(50, 44); x.rotate(0.62); volume(x, P('M-4 -30 H4 L5.500 52 H-5.500Z'), CUPO, [-6, -30, 12, 82], { bordo: 1.6 }); for (const y of [34, 40, 46]) incidi(x, `M-5 ${y} L5 ${y - 3}`, 1.3); volume(x, P('M-46 -14 Q-26 -38 0 -39 Q26 -38 46 -14 L41 -13 Q22 -27 9 -27 V-23 H-9 V-27 Q-22 -27 -41 -13Z'), M('#f6f2e8', '#9a9488', '#2e2a24'), [-46, -39, 92, 26], { bordo: 2, lucido: 0.6 }); incidi(x, 'M-36 -21 Q-20 -33 0 -34 Q20 -33 36 -21', 1.2); volume(x, P('M-9 -40 H9 V-22 H-9Z'), BRONZO, [-9, -40, 18, 18], { bordo: 1.5, lucido: 0.5 }); x.restore();
    volume(x, P('M76 66 L80 46 L87 40 L93 48 L92 68 L84 73Z'), M('#e0fbff', '#4ab8e0', '#0a3a5a'), [76, 40, 17, 33], { bordo: 1.4, lucido: 0.9 }); incidi(x, 'M87 40 L85 54 L84 73 M85 54 L80 46 M85 54 L93 48', 1); for (const d of ['M22 34 L13 27', 'M29 24 L24 14', 'M16 45 L6 43']) brilla(x, P(d), '#ffcf7a', 1.8, 0.9);
  } },
  // l'anello con la pietra tagliata, e la lente di chi la guarda
  gioielliere: { smalto: ['#0a0412', '#3a1456', '#ff9ae0'], figura: (x) => {
    volume(x, P('M47 38 A29 29 0 1 0 47.1 38Z M47 48 A19 19 0 1 1 46.9 48Z'), CHIARO, [18, 38, 58, 58], { bordo: 2, lucido: 0.8 }); incidi(x, 'M24 66 A23 23 0 0 0 70 66', 1.3); for (const [a, b] of [[27, 80], [35, 88], [59, 88], [67, 80]] as const) volume(x, P(`M${a} ${b - 3} a3 3 0 1 0 .1 0Z`), M('#ffffff', '#c8d8f0', '#4a5a7a'), [a - 3, b - 3, 6, 6], { bordo: 0.8, lucido: 0.9 });
    due(x, () => volume(x, P('M53 42 L66 34 L70 24 L74 27 L70 39 L58 47Z'), BRONZO, [53, 24, 21, 23], { bordo: 1.3, lucido: 0.6 }));
    x.save(); x.shadowColor = '#ff5a9a'; x.shadowBlur = 22; volume(x, P('M32 8 H62 L74 21 L47 48 L20 21Z'), M('#ffd8e8', '#e8286a', '#4a0418'), [20, 8, 54, 40], { bordo: 2, lucido: 0.9 }); x.restore(); incidi(x, 'M20 21 H74 M32 8 L37 21 L47 48 L57 21 L62 8 M37 21 L47 8 L57 21', 1.2); for (const d of ['M47 -2 V-10', 'M70 6 L77 -1', 'M24 6 L17 -1']) brilla(x, P(d), '#ffc0e0', 1.8, 0.9);
    volume(x, P('M82 52 A15 15 0 1 0 82.1 52Z M82 57 A10 10 0 1 1 81.9 57Z'), BRONZO, [67, 52, 30, 30], { bordo: 1.6, lucido: 0.6 }); x.fillStyle = '#bfe8ff38'; x.beginPath(); x.arc(82, 67, 10, 0, 7); x.fill(); brilla(x, P('M76 63 Q79 59 84 60'), '#ffffff', 1.6, 0.9); volume(x, P('M79 81 H86 L88 101 H79Z'), CUPO, [79, 81, 9, 20], { bordo: 1.4 });
  } },
  // l'impronta di una zampa sopra la ciotola piena, con il fiocco di chi la porta
  allevatrice: { smalto: ['#04100a', '#144a30', '#9af0b0'], figura: (x) => {
    const PELO = M('#ffe8c0', '#d08a48', '#54280e'); for (const [a, b, r, g] of [[22, 34, 9, -0.5], [39, 18, 10, -0.15], [61, 18, 10, 0.15], [78, 34, 9, 0.5]] as const) { x.save(); x.translate(a, b); x.rotate(g); volume(x, P(`M0 ${-r * 1.35} Q${r} ${-r * 1.2} ${r} ${r * 0.1} Q${r * 0.9} ${r * 1.2} 0 ${r * 1.25} Q${-r * 0.9} ${r * 1.2} ${-r} ${r * 0.1} Q${-r} ${-r * 1.2} 0 ${-r * 1.35}Z`), PELO, [-r, -r * 1.35, r * 2, r * 2.6], { bordo: 1.6, lucido: 0.5 }); x.restore(); }
    volume(x, P('M50 34 Q63 34 70 48 Q76 58 68 65 Q61 69 50 65 Q39 69 32 65 Q24 58 30 48 Q37 34 50 34Z'), PELO, [26, 34, 48, 34], { bordo: 2, lucido: 0.5 }); incidi(x, 'M37 52 Q42 43 50 42', 1.3);
    for (const [a, b] of [[26, 74], [37, 71], [49, 70], [61, 71], [73, 74], [43, 75], [56, 75]] as const) volume(x, P(`M${a} ${b - 6} a7 6 0 1 0 .1 0Z`), M('#ffc8a0', '#b84a2a', '#401006'), [a - 7, b - 6, 14, 12], { bordo: 1, lucido: 0.7 });
    volume(x, P('M8 76 H92 Q90 97 74 101 H26 Q10 97 8 76Z'), BRONZO, [8, 76, 84, 25], { bordo: 2, lucido: 0.5 }); volume(x, P('M5 73 H95 V80 H5Z'), CHIARO, [5, 73, 90, 7], { bordo: 1.6, lucido: 0.6 }); volume(x, P('M50 85 L38 81 L39 94 L50 90 L61 94 L62 81Z'), M('#ff9a78', '#c02c1c', '#480806'), [38, 81, 24, 13], { bordo: 1.2, lucido: 0.4 });
  } },
  // la ruota del carro, con i chiodi lucidi e la frusta
  carrettiere: { smalto: ['#100a04', '#4a3012', '#e0a850'], figura: (x) => {
    for (let i = 0; i < 8; i++) { x.save(); x.translate(50, 52); x.rotate((i * Math.PI) / 4); volume(x, P('M-3.6 -34 L3.6 -34 L4.6 -8 L-4.6 -8Z'), CUPO, [-5, -34, 10, 26], { bordo: 1.4 }); x.restore(); }
    volume(x, P('M50 8 A44 44 0 1 1 49.9 8Z M50 19 A33 33 0 1 0 50.1 19Z'), CHIARO, [6, 8, 88, 88], { bordo: 2.2, lucido: 0.45 }); for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8; volume(x, P(`M${50 + Math.sin(a) * 38.5} ${50 - Math.cos(a) * 38.5} a2.4 2.4 0 1 0 .1 0Z`), FERRO, [47 + Math.sin(a) * 38.5, 49 - Math.cos(a) * 38.5, 6, 6], { bordo: 0.7, lucido: 0.8 }); }
    volume(x, P('M50 39 A13 13 0 1 1 49.9 39Z'), BRONZO, [37, 39, 26, 26], { bordo: 2, lucido: 0.6 }); volume(x, P('M50 46 A6 6 0 1 1 49.9 46Z'), CUPO, [44, 46, 12, 12], { bordo: 1.3 });
  } },
  // la falce di luna che tiene una stella a otto punte, e due stelle piccole
  veggente: { smalto: ['#06030f', '#2c1a5e', '#b79aff'], figura: (x) => {
    const LUNA = M('#fffbe8', '#d8cfae', '#5e573c'), STELLA = M('#fff6c0', '#ffb43a', '#a84a0c'), punte = (r: number, k: number, n = 8) => { let d = ''; for (let i = 0; i < n * 2; i++) { const a = (i * Math.PI) / n, q = i % 2 ? r * k : i % 4 ? r * 0.62 : r; d += `${i ? 'L' : 'M'}${(Math.sin(a) * q).toFixed(1)} ${(-Math.cos(a) * q).toFixed(1)} `; } return P(d + 'Z'); };
    volume(x, P('M62 6 A46 46 0 1 0 94 66 A37 37 0 1 1 62 6Z'), LUNA, [8, 4, 86, 94], { bordo: 2.2, lucido: 0.6 }); incidi(x, 'M30 22 Q15 40 19 62 M37 84 Q54 93 72 86', 1.3); x.save(); x.translate(62, 45); volume(x, punte(28, 0.3), STELLA, [-28, -28, 56, 56], { bordo: 1.8, lucido: 0.8 }); volume(x, P('M0 -6 L6 0 L0 6 L-6 0Z'), CHIARO, [-6, -6, 12, 12], { bordo: 1, lucido: 0.9 }); x.restore();
    for (const [a, b, r] of [[90, 22, 8], [88, 84, 6]] as const) { x.save(); x.translate(a, b); volume(x, punte(r, 0.35, 4), STELLA, [-r, -r, r * 2, r * 2], { bordo: 0.9, lucido: 0.8 }); x.restore(); }
  } },
  // la borsa di cuoio con la lettera che spunta, sigillata a cera
  messo: { smalto: ['#04080f', '#1c3a5e', '#9ac8ff'], figura: (x) => {
    const CARTA = M('#fffaf0', '#e4d2a6', '#8a6a34'), CUOIO = M('#e0a468', '#8a4a20', '#2c1206'), CERA = M('#ff9a78', '#b8241c', '#480806'); brilla(x, P('M16 50 Q30 4 84 6'), '#7a4a22', 5, 0.2); volume(x, P('M12 52 Q30 2 90 6 L91 13 Q38 12 20 54Z'), CUOIO, [12, 2, 79, 52], { bordo: 1.6, lucido: 0.4 });
    x.save(); x.translate(56, 40); x.rotate(-0.16); volume(x, P('M-34 -24 H34 V26 H-34Z'), CARTA, [-34, -24, 68, 50], { bordo: 1.8, lucido: 0.4 }); incidi(x, 'M-34 -24 L0 6 L34 -24', 1.8); volume(x, P('M0 -5 A9 9 0 1 0 .1 -5Z'), CERA, [-9, -5, 18, 18], { bordo: 1.3, lucido: 0.8 }); incidi(x, 'M-4 4 H4 M0 0 V8', 1.2); x.restore();
    volume(x, P('M8 50 H90 L86 92 Q84 98 76 98 H22 Q14 98 12 92Z'), CUOIO, [8, 50, 82, 48], { bordo: 2.2, lucido: 0.45 }); volume(x, P('M6 48 H92 Q90 72 70 76 Q50 82 28 76 Q9 71 6 48Z'), M('#c88848', '#6e3816', '#240e04'), [6, 48, 86, 32], { bordo: 1.9, lucido: 0.5 }); incidi(x, 'M12 53 Q15 68 31 71 Q50 76 68 71 Q84 67 86 53', 1.2); volume(x, P('M43 68 H56 V86 H43Z'), BRONZO, [43, 68, 13, 18], { bordo: 1.5, lucido: 0.8 }); volume(x, P('M47 73 H52 V81 H47Z'), CUPO, [47, 73, 5, 8], { bordo: 0.9 });
  } },
  // il corno d'ottone dell'araldo con il suo drappo
  araldo: { smalto: ['#140406', '#5c1420', '#ff9a6a'], figura: (x) => {
    volume(x, P('M28 44 L76 27 L80 92 L66 80 L56 94 L46 82 L34 95Z'), M('#8ab4ff', '#1e4aa8', '#081a48'), [28, 27, 52, 68], { bordo: 2, lucido: 0.3 }); volume(x, P('M55 50 L64 60 L55 72 L46 61Z'), CHIARO, [46, 50, 18, 22], { bordo: 1.4, lucido: 0.6 }); incidi(x, 'M33 50 L38 86 M73 37 L76 82', 1.2);
    volume(x, P('M4 56 L62 32 Q78 26 88 8 Q98 24 97 46 Q84 40 66 43 L7 65Z'), BRONZO, [4, 8, 94, 58], { bordo: 2.2, lucido: 0.6 }); volume(x, P('M88 6 Q101 24 98 48 L93 46 Q95 25 84 12Z'), CHIARO, [84, 6, 16, 42], { bordo: 1.5, lucido: 0.7 }); for (const d of ['M26 46 L30 57 L36 55 L32 44Z', 'M56 34 L60 46 L66 43 L62 32Z']) volume(x, P(d), CHIARO, [26, 32, 40, 26], { bordo: 1.1, lucido: 0.6 }); volume(x, P('M3 53 L9 51 L12 65 L6 67Z'), CHIARO, [3, 51, 9, 16], { bordo: 1.2 });
  } },
  // la bandiera rossa del posto di guardia, la luna e un fuoco piccolo
  guardia_lontana: { smalto: ['#04040e', '#1c2450', '#8a9aff'], figura: (x) => {
    volume(x, P('M80 6 A16 16 0 1 0 90 32 A20 20 0 0 1 80 6Z'), M('#fffbe8', '#d8d0b0', '#6a6448'), [62, 6, 30, 32], { bordo: 1.2, lucido: 0.6 }); volume(x, P('M30 4 H36 L38 92 H29Z'), CUPO, [29, 4, 9, 88], { bordo: 1.6 }); volume(x, P('M37 10 Q56 2 70 14 Q80 20 88 44 Q72 38 60 46 Q48 52 37 46Z'), M('#ff9a78', '#c02c1c', '#480806'), [37, 6, 51, 42], { bordo: 1.7, lucido: 0.3 }); incidi(x, 'M44 16 Q56 12 66 22 M44 34 Q56 32 68 34', 1.4);
    volume(x, P('M50 92 L92 84 L93 91 L52 98Z'), CUPO, [50, 84, 43, 14], { bordo: 1.3 }); volume(x, P('M54 84 L92 92 L90 98 L52 91Z'), CUPO, [52, 84, 40, 14], { bordo: 1.3 }); volume(x, P('M72 54 Q88 70 84 80 Q80 88 71 88 Q60 86 60 76 Q61 66 68 66 Q74 64 72 54Z'), M('#fff6b0', '#ff9a2a', '#c03408'), [60, 54, 26, 34], { bordo: 1, lucido: 0.9 }); volume(x, P('M8 92 Q32 82 48 94 V100 H8Z'), FERRO, [8, 84, 40, 16], { bordo: 1.3 });
  } },
};
/** ha un emblema tutto suo? */ export const haEmblema = (id: string) => Object.hasOwn(PERSONE, id);
const fatti = new Map<string, Tela>();
/** l'emblema di una persona; chi non ce l'ha ancora prende quello del Capitano */
export function ritrattoPersona(id: string): Tela {
  let q = fatti.get(id); if (!q) { const chi = haEmblema(id) ? id : 'capitano'; [q] = tela(240, 240); q.className = 'ic'; medaglione(q, PERSONE[chi]!.smalto, PERSONE[chi]!.figura, 'persona' + chi); fatti.set(id, q); } return q;
}
