// Cornici: ferro scuro inciso con filo d'oro spento, borchie a rombo, cuoio nero. Dipinte una volta all'avvio e passate al CSS come variabili.
import { consuma } from './consumo.ts';
import { alone, granaSu, mischia, poligono, scalaDi, semina, sfuma, tela, telaNuvole, vela, volume, FERRO, ORO, type C2, type Tela } from './pennello.ts';

const FILO = '#af976b', FILO_LUCE = '#ead8ae', NERO = '#060403';
const g = Math.PI / 180;
/** Rettangolo con angoli smussati. */
export function smusso(x: number, y: number, w: number, h: number, s: number) { return poligono(x + s, y, x + w - s, y, x + w, y + s, x + w, y + h - s, x + w - s, y + h, x + s, y + h, x, y + h - s, x, y + s); }
/** Listello di metallo lungo un tracciato: ombra, ferro, solco, due fili chiari. */
function listello(x: C2, p: Path2D, w: number, b: [number, number, number, number], oro = 0.8) {
  const k = scalaDi(x), [bx, by, bw, bh] = b;
  x.save(); x.lineJoin = 'miter'; x.shadowColor = '#000000d0'; x.shadowBlur = w * 0.9 * k; x.shadowOffsetY = w * 0.25 * k;
  x.strokeStyle = NERO; x.lineWidth = w + 2.4; x.stroke(p); x.shadowColor = 'transparent';
  x.strokeStyle = sfuma(x, bx, by, bx + bw, by + bh, '#8a7a64', '#4b4034', '#2c251e', '#574a3b', '#1a1511'); x.lineWidth = w; x.stroke(p);
  x.strokeStyle = sfuma(x, bx, by, bx + bw, by + bh, vela(FILO_LUCE, oro), vela(FILO, oro * 0.8), vela('#6d5836', oro), vela(FILO, oro)); x.lineWidth = w * 0.72; x.stroke(p);
  x.strokeStyle = sfuma(x, bx, by, bx + bw, by + bh, '#2b241d', '#17120e', '#2e261e'); x.lineWidth = w * 0.52; x.stroke(p);
  x.restore();
}
/** Borchia a rombo, d'ottone. */
export function rombo(x: C2, cx: number, cy: number, r: number, gemma?: string) {
  const p = poligono(cx, cy - r * 1.35, cx + r, cy, cx, cy + r * 1.35, cx - r, cy); x.save(); x.shadowColor = '#000'; x.shadowBlur = r * scalaDi(x); volume(x, p, ORO, [cx - r, cy - r * 1.35, r * 2, r * 2.7], { bordo: r * 0.24, lucido: 0.6 }); x.restore();
  if (gemma) { const q = poligono(cx, cy - r * 0.72, cx + r * 0.52, cy, cx, cy + r * 0.72, cx - r * 0.52, cy); x.save(); x.shadowColor = gemma; x.shadowBlur = r * 1.2 * scalaDi(x); volume(x, q, { chiaro: '#ffffff', medio: gemma, scuro: mischia(gemma, '#000000', 0.7) }, [cx - r * 0.5, cy - r * 0.7, r, r * 1.4], { bordo: r * 0.1, lucido: 0.8 }); x.restore(); }
}
/** Ricciolo inciso negli angoli, disegnato per l'angolo in alto a sinistra (0,0). */
function ricciolo(x: C2, s: number) {
  const riccio = new Path2D('M4 34 Q4 4 34 4 M10 40 Q9 22 20 20 Q30 20 28 29 Q25 34 21 30 M40 10 Q22 9 20 20 M46 5 Q58 5 60 12 Q58 17 53 14 M5 46 Q5 58 12 60 Q17 58 14 53');
  x.save(); x.scale(s / 64, s / 64); x.lineCap = 'round';
  x.fillStyle = sfuma(x, 0, 0, 44, 44, '#5a4c3b', '#2a221a', '#14100c'); const base = new Path2D('M0 0 H66 Q60 8 48 9 Q30 11 27 27 Q11 30 9 48 Q8 60 0 66Z'); x.shadowColor = '#000'; x.shadowBlur = 6 * scalaDi(x); x.fill(base); x.shadowColor = 'transparent';
  x.strokeStyle = NERO; x.lineWidth = 2; x.stroke(base); x.strokeStyle = '#000000b0'; x.lineWidth = 5; x.stroke(riccio); x.strokeStyle = '#7d653c'; x.lineWidth = 3; x.stroke(riccio); x.translate(-0.7, -0.8); x.strokeStyle = FILO_LUCE; x.lineWidth = 1.2; x.stroke(riccio); x.restore();
}
/** Filigrana di ferro in rilievo: ogni tralcio ha ombra, corpo di metallo sfumato e filo di luce sul lato alto. */
function filigrana(x: C2, tralci: string[], w: number, b: [number, number, number, number]) {
  const [bx, by, bw, bh] = b, k = scalaDi(x), q = tralci.map((d) => new Path2D(d)); x.save(); x.lineCap = x.lineJoin = 'round';
  x.shadowColor = '#000'; x.shadowBlur = w * 1.2 * k; x.strokeStyle = NERO; x.lineWidth = w + 1.5; for (const p of q) x.stroke(p); x.shadowColor = 'transparent';
  x.strokeStyle = sfuma(x, bx, by, bx + bw, by + bh, '#8c7a5f', '#54462f', '#2a2118', '#6a5940'); x.lineWidth = w; for (const p of q) x.stroke(p);
  x.translate(w * 0.12, w * 0.2); x.strokeStyle = '#120d09b0'; x.lineWidth = w * 0.45; for (const p of q) x.stroke(p);
  x.translate(-w * 0.3, -w * 0.45); x.strokeStyle = sfuma(x, bx, by, bx + bw, by + bh, FILO_LUCE, FILO, '#7d683f'); x.lineWidth = w * 0.24; for (const p of q) x.stroke(p); x.restore();
}
/** Foglia d'acanto: tre lobi con nervatura, per legare anelli e barre. */
function acanto(x: C2, cx: number, cy: number, giro: number, s: number) {
  x.save(); x.translate(cx, cy); x.rotate(giro * g); x.scale(s, s); const M = { chiaro: '#94815f', medio: '#41362a', scuro: '#14100b' };
  for (const [a, k] of [[-34, 0.72], [34, 0.72], [0, 1]] as const) { x.save(); x.rotate(a * g); x.scale(k, k); volume(x, new Path2D('M0 0 Q-7 -6 -5.5 -14 Q-3 -20 0 -27 Q3 -20 5.5 -14 Q7 -6 0 0Z'), M, [-7, -27, 14, 27], { bordo: 0.9, lucido: 0.25, filo: '#d9c18cc0' }); x.strokeStyle = '#0c0805c0'; x.lineWidth = 0.9; x.stroke(new Path2D('M0 -3 L0 -21')); x.restore(); }
  x.restore();
}
function quattroAngoli(x: C2, w: number, h: number, f: () => void) { for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) { x.save(); x.translate(a > 0 ? 0 : w, b > 0 ? 0 : h); x.scale(a, b); f(); x.restore(); } }

function cuoio(): Tela {
  const n = 256, [c, x] = tela(n, n); x.fillStyle = '#17120e'; x.fillRect(0, 0, n, n);
  x.save(); x.globalCompositeOperation = 'overlay'; x.globalAlpha = 0.5; x.drawImage(telaNuvole(), 0, 0); x.restore();
  // damasco appena leggibile: losanghe con un fiore al centro
  x.strokeStyle = '#d9b8780b'; x.lineWidth = 1.4;
  for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) { const cx = (i + (k % 2) / 2) * 128, cy = k * 64 * 2; for (const y of [cy, cy]) { x.stroke(poligono(cx, y - 60, cx + 60, y, cx, y + 60, cx - 60, y)); for (let a = 0; a < 6; a++) { x.save(); x.translate(cx, y); x.rotate(a * 60 * g); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(12, -14, 0, -30); x.quadraticCurveTo(-12, -14, 0, 0); x.stroke(); x.restore(); } } }
  granaSu(x, n, n, 0.16); return c;
}
function pannello(): Tela {
  const n = 720, [c, x] = tela(n, n), b: [number, number, number, number] = [0, 0, n, n]; // larga come una finestra: i segni sul metallo non si stirano
  listello(x, smusso(12, 12, n - 24, n - 24, 6), 12, b); x.strokeStyle = '#d9a4412e'; x.lineWidth = 1.5; x.stroke(smusso(24, 24, n - 48, n - 48, 8));
  quattroAngoli(x, n, n, () => { x.translate(1, 1); ricciolo(x, 74); });
  return consuma(c, 'pannello', 0.9, { densita: 0.5 });
}
function targhetta(): Tela {
  const n = 96, w = 320, [c, x] = tela(w, n); x.fillStyle = '#0b0806e6'; x.fill(smusso(8, 8, w - 16, n - 16, 7));
  listello(x, smusso(8, 8, w - 16, n - 16, 7), 4, [0, 0, w, n], 0.7);
  quattroAngoli(x, w, n, () => { x.strokeStyle = FILO_LUCE; x.lineWidth = 1.6; x.stroke(new Path2D('M4 16 L16 4')); x.strokeStyle = '#8d7650'; x.stroke(new Path2D('M13 22 V13 H22')); });
  return consuma(c, 'targhetta', 0.8, { densita: 0.4 });
}
function bottone(acceso: boolean): Tela {
  const n = 96, w = 330, [c, x] = tela(w, n), p = smusso(7, 7, w - 14, n - 14, 8);
  x.fillStyle = acceso ? sfuma(x, 0, 0, 0, n, '#a02a20', '#6a1410', '#3a0806') : sfuma(x, 0, 0, 0, n, '#4d4032', '#2c241b', '#18130e'); x.fill(p); x.save(); x.clip(p); granaSu(x, w, n, 0.24); x.fillStyle = sfuma(x, 0, 6, 0, n * 0.5, acceso ? '#ffb08a40' : '#ffe9c030', '#ffffff00'); x.fillRect(0, 0, w, n * 0.5); x.strokeStyle = '#00000060'; x.lineWidth = 2; x.stroke(smusso(16, 16, w - 32, n - 32, 5)); x.strokeStyle = acceso ? '#ff9a7a30' : '#e8cf9a26'; x.lineWidth = 1; x.stroke(smusso(17, 17.5, w - 34, n - 34, 5)); x.restore();
  listello(x, p, 5, [0, 0, w, n], 1); quattroAngoli(x, w, n, () => { x.fillStyle = FILO_LUCE; x.beginPath(); x.arc(12, 12, 2.2, 0, 7); x.fill(); }); return consuma(c, 'bottone' + acceso, 1, { densita: 1.1 });
}
/** Casella: doppio bordo smussato con quattro chiodini, il centro resta vuoto. */
function casella(tinta = FILO, forte = false): Tela {
  const n = 168, [c, x] = tela(n, n);
  listello(x, smusso(9, 9, n - 18, n - 18, 9), 12, [0, 0, n, n], 0.55);
  x.strokeStyle = NERO; x.lineWidth = 5; x.stroke(smusso(18, 18, n - 36, n - 36, 5)); x.strokeStyle = sfuma(x, 0, 0, n, n, mischia(tinta, '#ffffff', 0.35), tinta, mischia(tinta, '#000000', 0.55), tinta); x.lineWidth = forte ? 4 : 2; x.stroke(smusso(18, 18, n - 36, n - 36, 5));
  quattroAngoli(x, n, n, () => { x.strokeStyle = '#cdb88c'; x.lineWidth = 2; x.stroke(new Path2D('M5 20 L20 5')); x.fillStyle = '#e6d3a4'; x.beginPath(); x.arc(15.5, 15.5, 2.4, 0, 7); x.fill(); });
  return consuma(c, 'casella', 1, { bordo: true });
}
/** Vano vuoto della borsa. */
function vano(): Tela {
  const n = 96, [c, x] = tela(n, n); x.fillStyle = '#0c0907'; x.fillRect(0, 0, n, n); x.fillStyle = alone(x, n / 2, n * 0.62, n * 0.7, '#2b221a', '#17110d', '#0a0705'); x.fillRect(2, 2, n - 4, n - 4); granaSu(x, n, n, 0.14);
  x.strokeStyle = '#000'; x.lineWidth = 4; x.strokeRect(1, 1, n - 2, n - 2); x.strokeStyle = '#4e412f'; x.lineWidth = 1.6; x.strokeRect(1, 1, n - 2, n - 2); x.strokeStyle = '#00000090'; x.beginPath(); x.moveTo(4, n - 4); x.lineTo(4, 4); x.lineTo(n - 4, 4); x.stroke(); return c;
}
function anello(x: C2, cx: number, cy: number, r: number, w: number, tacche = 0) {
  const p = new Path2D(); p.arc(cx, cy, r, 0, 7); listello(x, p, w, [cx - r, cy - r, r * 2, r * 2], 0.75);
  for (let i = 0; i < tacche; i++) { const a = (i / tacche) * Math.PI * 2; x.strokeStyle = i % 2 ? '#7d6a48' : '#a8925f'; x.lineWidth = 0.7; x.beginPath(); x.moveTo(cx + Math.cos(a) * (r - w * 0.2), cy + Math.sin(a) * (r - w * 0.2)); x.lineTo(cx + Math.cos(a) * (r + w * 0.2), cy + Math.sin(a) * (r + w * 0.2)); x.stroke(); }
}
function tondo(): Tela {
  const n = 128, [c, x] = tela(n, n); x.fillStyle = alone(x, 52, 44, 74, '#3a3026', '#1d1712', '#0a0806'); x.beginPath(); x.arc(64, 64, 52, 0, 7); x.fill(); x.save(); x.clip(); granaSu(x, n, n, 0.2); x.restore(); anello(x, 64, 64, 53, 8); return consuma(c, 'tondo', 1.05, { bordo: true, densita: 1.6 });
}
/** Ritratto con braccio delle barre, 400 x 104 unità, disegnato al doppio. */
export function corniceRitratto(): Tela {
  const [c, x] = tela(824, 216); x.scale(2, 2); x.translate(4, 0);
  // dorso delle barre: ferro brunito a doppia gola, con i bordi incisi e consumati
  const dorso = new Path2D('M84 21 H370 L385 15 L407 43 L385 71 L370 65 H84Z'), r = semina('dorso'), ferro = { chiaro: '#6b5e4d', medio: '#2b241d', scuro: '#0c0907' }; x.save(); x.shadowColor = '#000'; x.shadowBlur = 9; x.fillStyle = '#0b0806'; x.fill(dorso); x.restore();
  volume(x, dorso, ferro, [84, 15, 323, 56], { bordo: 1.3, filo: '#d8c08ab0', grana: 0.6 }); x.save(); x.clip(dorso); granaSu(x, 410, 104, 0.34, 0.5);
  for (const [y, v] of [[24.1, 1], [61.9, -1]]) { // incisione dei due listelli: una treccia di rombi e tratti, luce sotto e buio sopra
    for (const [dy, c] of [[-0.45, '#050302'], [0.45, '#a8936a']] as const) { x.strokeStyle = c; x.lineWidth = 0.75; x.beginPath(); for (let a = 122; a < 362; a += 12) { x.moveTo(a, y + dy); x.lineTo(a + 5, y + dy); x.moveTo(a + 8.5, y - 1.5 + dy); x.lineTo(a + 10, y + dy); x.lineTo(a + 8.5, y + 1.5 + dy); x.lineTo(a + 7, y + dy); x.closePath(); } x.stroke(); }
    x.strokeStyle = '#efe0b8a0'; x.lineWidth = 0.5; for (let i = 0; i < 26; i++) { const a = 96 + r() * 268, l = 1.5 + r() * 6; x.beginPath(); x.moveTo(a, y - v * 2.7); x.lineTo(a + l, y - v * 2.7); x.stroke(); } // graffi chiari sullo spigolo
  } x.restore();
  // punta intagliata a destra: lancia, foglie a spina e filigrana
  for (const v of [-1, 1]) { acanto(x, 380, 43 + v * 25, v < 0 ? 28 : 152, 0.62); acanto(x, 372, 43 + v * 23, v < 0 ? -34 : 214, 0.5); }
  volume(x, new Path2D('M369 20 L385 17 L409 43 L385 69 L369 66 Q379 55 379 43 Q379 31 369 20Z'), { chiaro: '#84725a', medio: '#30271e', scuro: '#0e0a07' }, [369, 17, 40, 52], { bordo: 1.3, lucido: 0.28, filo: '#dcc48ec0', grana: 0.6 });
  filigrana(x, ['M374 23 Q387 22 389 32 Q388 38 383 36 Q381 32 385 31', 'M374 63 Q387 64 389 54 Q388 48 383 50 Q381 54 385 55', 'M389 30 Q396 36 401 43 Q396 50 389 56', 'M392 25 Q399 32 404 42', 'M392 61 Q399 54 404 44'], 1.7, [370, 20, 36, 46]); rombo(x, 391, 43, 4.2, '#ffd27a');
  for (const [a, b] of [[104, 22], [104, 64], [366, 22], [366, 64]]) volume(x, poligono(a - 6.5, b, a, b - 4.4, a + 6.5, b, a, b + 4.4), { chiaro: '#a8936c', medio: '#4a3d2e', scuro: '#14100b' }, [a - 7, b - 5, 14, 10], { bordo: 0.9, lucido: 0.5 }); // borchie agli angoli
  // foglie che legano anello e barre
  for (const v of [1, -1]) { acanto(x, 82, 43 - v * 14, v > 0 ? 58 : 122, 0.95); acanto(x, 74, 43 - v * 27, v > 0 ? 24 : 156, 0.72); }
  filigrana(x, ['M92 21 Q104 13 116 20 Q121 25 116 27 Q111 26 113 22', 'M92 65 Q104 73 116 66 Q121 61 116 59 Q111 60 113 64'], 2, [90, 12, 32, 62]);
  // solchi delle barre
  for (const [y, h] of [[27.6, 15.2], [45.4, 13]]) { x.fillStyle = '#080504'; x.fillRect(98, y, 270, h); x.strokeStyle = '#000'; x.lineWidth = 1.4; x.strokeRect(98, y, 270, h); x.strokeStyle = '#6b5a40'; x.lineWidth = 0.6; x.strokeRect(97, y - 1, 272, h + 2); }
  x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(48, 50, 40, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over';
  for (const [a, r] of [[180, 1], [270, 1.1], [90, 1]] as const) { x.save(); x.translate(48, 50); x.rotate((a + 90) * g); const q = poligono(0, -51 * r, 5, -43, -5, -43); volume(x, q, FERRO, [-5, -52, 10, 10], { bordo: 0.9 }); x.restore(); }
  anello(x, 48, 50, 41.5, 7, 60); for (const a of [0, 90, 180, 270]) { const q = a * g; rombo(x, 48 + Math.cos(q) * 41.5, 50 + Math.sin(q) * 41.5, 2.4); }
  // livello
  x.fillStyle = alone(x, 14, 78, 18, '#2a221b', '#0b0806'); x.beginPath(); x.arc(17, 82, 14, 0, 7); x.fill(); anello(x, 17, 82, 14, 4);
  consuma(c, 'ritratto', 1, { bordo: true }); rombo(x, 391, 43, 4.2, '#ffd27a'); return c;
}
/** Anello della minimappa, 200 x 200 unità, doppio. */
export function corniceMappa(): Tela {
  const [c, x] = tela(416, 416); x.scale(2, 2); x.translate(4, 4);
  x.save(); x.shadowColor = '#000'; x.shadowBlur = 14; x.strokeStyle = '#000'; x.lineWidth = 6; x.beginPath(); x.arc(100, 100, 90, 0, 7); x.stroke(); x.restore();
  const o = x.createRadialGradient(100, 100, 60, 100, 100, 88); o.addColorStop(0, '#00000000'); o.addColorStop(0.8, '#0c080455'); o.addColorStop(1, '#000000cc'); x.fillStyle = o; x.beginPath(); x.arc(100, 100, 88, 0, 7); x.fill();
  anello(x, 100, 100, 91, 9, 72); x.strokeStyle = '#e6d2a066'; x.lineWidth = 0.7; x.beginPath(); x.arc(100, 100, 84.5, 0, 7); x.stroke();
  for (let i = 0; i < 4; i++) { x.save(); x.translate(100, 100); x.rotate(i * 90 * g); for (const v of [-1, 1]) { const q = new Path2D(`M0 -99 Q${v * 9} -97 ${v * 17} -90 Q${v * 9} -90 ${v * 6} -84 Q${v * 3} -88 0 -84Z`); volume(x, q, FERRO, [-17, -100, 34, 16], { bordo: 0.8, filo: '#cbb27cb0' }); } rombo(x, 0, -92, 4.4, '#ffd27a'); x.restore(); }
  return consuma(c, 'mappa', 1, { bordo: true, densita: 0.6 });
}
/** Ruota del colpo base: raggiera scura con otto punte, 100 x 100 unità, doppia. */
export function ruota(): Tela {
  const [c, x] = tela(208, 208); x.scale(2, 2); x.translate(52, 52);
  for (let i = 0; i < 16; i++) { x.save(); x.rotate(i * 22.5 * g); const l = i % 2 ? 43 : 49, q = new Path2D(`M0 ${-l} L4.4 -37 L-4.4 -37Z`); volume(x, q, FERRO, [-5, -l, 10, 14], { bordo: 1, filo: '#cdb68ac0' }); x.restore(); }
  x.fillStyle = alone(x, -8, -10, 44, '#332a22', '#15110d', '#080605'); x.beginPath(); x.arc(0, 0, 36, 0, 7); x.fill(); x.save(); x.clip(); x.translate(-52, -52); granaSu(x, 104, 104, 0.3, 0.6); x.restore();
  anello(x, 0, 0, 36.5, 6, 48); x.strokeStyle = '#8d7a58aa'; x.lineWidth = 0.7; x.beginPath(); x.arc(0, 0, 27, 0, 7); x.stroke(); x.beginPath(); x.arc(0, 0, 9, 0, 7); x.stroke();
  for (let i = 0; i < 8; i++) { x.save(); x.rotate(i * 45 * g); const l = i % 2 ? 24 : 32, w = i % 2 ? 2.6 : 3.6; volume(x, poligono(0, -l, w, -6, 0, 0), { chiaro: '#51463a', medio: '#2b241d', scuro: '#0d0a08' }, [0, -l, w, l], { bordo: 0.6 }); volume(x, poligono(0, -l, -w, -6, 0, 0), { chiaro: '#e4d3ac', medio: '#978465', scuro: '#4b3f2f' }, [-w, -l, w, l], { bordo: 0.6 }); x.restore(); }
  rombo(x, 0, 0, 4.6); return consuma(c, 'ruota', 1, { bordo: true });
}
/** Fascia bassa: cuoio e ferro con fregio, si ripete in orizzontale. 128 x 54 unità, doppia. */
function fascia(): Tela {
  const [c, x] = tela(512, 108); x.scale(2, 2); x.fillStyle = sfuma(x, 0, 0, 0, 54, '#2a231c', '#17120e', '#0e0b08', '#1b1611'); x.fillRect(0, 0, 256, 54);
  x.save(); x.scale(0.5, 0.5); x.globalCompositeOperation = 'overlay'; x.globalAlpha = 0.45; x.drawImage(telaNuvole(), 0, 0); x.drawImage(telaNuvole(), 256, 0); x.restore(); granaSu(x, 256, 54, 0.22, 0.5);
  // fregio inciso a fondo nel ferro: solco scuro, filo di luce sotto, borchie tra un tralcio e l'altro
  x.lineCap = 'round'; const tralcio = new Path2D('M0 0 Q10 -14 22 -8 Q30 -2 22 5 Q15 8 14 1 M22 5 Q28 14 32 0 M0 0 Q8 14 18 12 M4 -5 Q6 -14 14 -15 M19 12 Q26 16 31 13');
  for (const [dy, c1, l] of [[0.9, '#c9ad7a4a', 1.3], [0, '#000000d0', 1.7]] as const) { x.strokeStyle = c1; x.lineWidth = l; for (let i = 0; i < 4; i++) { x.save(); x.translate(i * 64 + 32, 27.5 + dy); for (const v of [1, -1]) { x.scale(v, 1); x.stroke(tralcio); } x.restore(); } }
  for (let i = 0; i < 4; i++) { volume(x, poligono(i * 64 + 32 - 3.4, 27.5, i * 64 + 32, 23, i * 64 + 32 + 3.4, 27.5, i * 64 + 32, 32), FERRO, [i * 64 + 28, 23, 8, 9], { bordo: 0.8, lucido: 0.2 }); }
  x.fillStyle = '#000'; x.fillRect(0, 0, 256, 1.2); x.fillStyle = '#8f7a55'; x.fillRect(0, 1.2, 256, 1.1); x.fillStyle = '#1a1410'; x.fillRect(0, 2.3, 256, 2.6); x.fillStyle = '#5d4d36'; x.fillRect(0, 4.9, 256, 0.8); x.fillStyle = '#000000a0'; x.fillRect(0, 5.7, 256, 2);
  x.fillStyle = '#5d4d36'; x.fillRect(0, 48.4, 256, 0.8); x.fillStyle = '#0a0705'; x.fillRect(0, 49.2, 256, 4.8); x.fillStyle = '#7a6847'; x.fillRect(0, 52.4, 256, 0.8);
  return consuma(c, 'fascia', 1.1, { ripete: true, densita: 1.5 });
}
/** Finale scolpito dove la fascia si interrompe. */
function angoloFascia(): Tela {
  const [c, x] = tela(108, 132); x.scale(2, 2); const p = new Path2D('M54 12 V66 H0 V30 Q8 34 14 26 Q14 10 30 14 Q38 2 54 0Z'); volume(x, p, { chiaro: '#5a4d3e', medio: '#231c16', scuro: '#0b0806' }, [0, 0, 54, 66], { bordo: 1.2, filo: '#c9b07a90' });
  filigrana(x, ['M53 7 Q36 6 31 18 Q30 29 40 28 Q46 25 43 19 Q39 16 37 20', 'M31 18 Q19 15 16 27 Q17 37 26 35 Q31 31 27 26 Q23 25 23 29', 'M16 27 Q6 31 4 42 Q5 52 14 50 Q18 46 14 42', 'M40 28 Q46 38 53 38', 'M26 35 Q27 48 38 51 Q47 50 46 43 Q42 39 39 43'], 2.3, [0, 0, 54, 66]); return consuma(c, 'angolo', 1, { bordo: true, densita: 1.4 });
}
function fregioTitolo(): Tela {
  const [c, x] = tela(640, 40); x.scale(2, 2); for (const v of [1, -1]) { x.save(); x.translate(160, 10); x.scale(v, 1); x.fillStyle = sfuma(x, 0, 0, 158, 0, '#e8cf94', '#b08a4a', '#b08a4a00'); x.fillRect(16, -0.8, 140, 1.6); x.fillStyle = sfuma(x, 0, 0, 110, 0, '#8a6a36', '#8a6a3600'); x.fillRect(20, 2.6, 90, 0.8); const q = new Path2D('M12 0 Q18 -7 28 -5 Q34 0 27 2 Q24 0 27 -1 M12 0 Q18 7 28 5'); x.strokeStyle = '#d6b877'; x.lineWidth = 1.2; x.stroke(q); x.restore(); } rombo(x, 160, 10, 5, '#c8321e'); return c;
}
/** Lanterna dell'esperienza, spenta o accesa. */
/** Le quattro sfere dell'esperienza, 64 unità, disegnate al triplo: vetro vuoto, ambra che sale, e sopra il lustro con il cerchio di ferro e oro. */
export function sfera(strato: 'vuota' | 'piena' | 'sopra'): Tela {
  const [c, x] = tela(192, 192); x.scale(3, 3); const dentro = () => { x.beginPath(); x.arc(32, 32, 24.5, 0, 7); };
  if (strato === 'vuota') { x.fillStyle = alone(x, 27, 24, 34, '#3b3128', '#1c1611', '#080605'); dentro(); x.fill(); x.save(); x.clip(); granaSu(x, 64, 64, 0.16); x.fillStyle = alone(x, 32, 56, 22, '#c98a3a38', '#c98a3a00'); x.fillRect(0, 0, 64, 64); x.restore(); x.strokeStyle = '#c9a56a90'; x.lineWidth = 1.4; x.beginPath(); x.arc(32, 32, 22.6, 0, 7); x.stroke(); return c; }
  if (strato === 'piena') {
    x.fillStyle = alone(x, 32, 42, 32, '#fff0b4', '#ffbe45', '#d9781a', '#7a3308'); dentro(); x.fill(); x.save(); x.clip(); x.globalCompositeOperation = 'overlay'; x.globalAlpha = 0.6; x.drawImage(telaNuvole(), 4, 4, 58, 58); x.restore();
    const r = semina('ambra'); x.save(); dentro(); x.clip(); for (let i = 0; i < 16; i++) { const a = 12 + r() * 40, b = 14 + r() * 40, q = 0.5 + r() * 1.3; x.fillStyle = alone(x, a, b, q * 2, '#fffbe0e0', '#ffe08a50', '#ffe08a00'); x.fillRect(a - 4, b - 4, 8, 8); } x.restore(); return c;
  }
  // ombra del bordo sul vetro, lustro in alto a sinistra, luce di rimbalzo in basso
  x.save(); dentro(); x.clip(); x.fillStyle = (() => { const g = x.createRadialGradient(32, 32, 15, 32, 32, 25); g.addColorStop(0, '#0000'); g.addColorStop(1, '#070302b8'); return g; })(); x.fillRect(0, 0, 64, 64);
  x.save(); x.translate(25, 19); x.rotate(-0.5); x.scale(1, 0.55); x.fillStyle = alone(x, 0, 0, 11, '#ffffffb0', '#ffffff40', '#ffffff00'); x.fillRect(-12, -12, 24, 24); x.restore(); x.strokeStyle = '#ffe9b83c'; x.lineWidth = 1.6; x.beginPath(); x.arc(32, 32, 21.5, 0.5, 1.9); x.stroke(); x.restore();
  anello(x, 32, 32, 26.4, 5); for (const a of [45, 135, 225, 315]) { x.save(); x.translate(32, 32); x.rotate(a * g); volume(x, new Path2D('M-3.4 -24 L0 -20.6 L3.4 -24 L2.4 -30 H-2.4Z'), ORO, [-4, -30, 8, 10], { bordo: 0.8, lucido: 0.4 }); x.restore(); } return consuma(c, 'sfera', 1.05, { bordo: true, densita: 1.4 });
}
export const url = (c: Tela) => `url(${c.toDataURL()})`;
let fatte: Record<string, string>;
/** Variabili CSS con tutte le cornici. */
export function cornici(): Record<string, string> {
  return (fatte ??= {
    '--t-cuoio': url(cuoio()), '--t-pannello': url(pannello()), '--t-targhetta': url(targhetta()), '--t-bottone': url(bottone(false)), '--t-bottone-acceso': url(bottone(true)),
    '--t-casella': url(casella()), '--t-casella-accesa': url(casella('#ffd27a', true)), '--t-vano': url(vano()), '--t-tondo': url(tondo()), '--t-fascia': url(fascia()), '--t-angolo': url(angoloFascia()), '--t-fregio': url(fregioTitolo()),
    '--t-ritratto': url(corniceRitratto()), '--t-mappa': url(corniceMappa()), '--t-ruota': url(ruota()), '--t-sfera': url(sfera('vuota')), '--t-sfera-piena': url(sfera('piena')), '--t-sfera-sopra': url(sfera('sopra')),
  });
}
