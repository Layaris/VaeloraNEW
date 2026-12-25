// La fucina del Fabbro, dipinta: muro di pietra, forno acceso, attrezzi appesi e incudine su cui poggia l'oggetto.
import { arrivata, fucinaVera, inAttesa } from './immagini.ts';
import { alone, dipinto, granaSu, poligono, semina, sfuma, tela, vela, volume, FERRO, type C2, type Materia, type Tela } from './pennello.ts';

const PIETRA: Materia = { chiaro: '#8a7866', medio: '#4a3e34', scuro: '#17110d' }, LEGNO: Materia = { chiaro: '#a8764a', medio: '#5a3820', scuro: '#1c0f07' }, ACCIAIO: Materia = { chiaro: '#d6cfc6', medio: '#5e5a58', scuro: '#17161a' };
export const L = 800, H = 340;
let fatta: Tela | null = null;
export function fucina(): Tela {
  if (fatta) return fatta; const [q, x] = tela(L, H); inAttesa(q);
  void fucinaVera().then((im) => { if (im) { const z = Math.max(L / im.width, H / im.height); x.imageSmoothingQuality = 'high'; x.drawImage(im, (L - im.width * z) / 2, (H - im.height * z) / 2, im.width * z, im.height * z); } else dipingi(q, x); arrivata(q); });
  return (fatta = q);
}
/** la nostra, finché non c'è la scena fatta in Blender */
function dipingi(q: Tela, x: C2) {
  const r = semina('fucina'), p = (d: string) => new Path2D(d);
  // muro a corsi irregolari
  x.fillStyle = '#120d0a'; x.fillRect(0, 0, L, H);
  for (let y = -6, k = 0; y < 262; y += 44, k++) for (let a = -30 - (k % 2) * 34; a < L; ) { const w = 62 + r() * 44, v = 0.25 + r() * 0.3, h = 42; volume(x, p(`M${a + 5} ${y + 2} H${a + w - 5} L${a + w - 1} ${y + 7} V${y + h - 6} L${a + w - 6} ${y + h - 1} H${a + 6} L${a + 1} ${y + h - 7} V${y + 7}Z`), { chiaro: `#${Math.round(120 * v + 24).toString(16)}${Math.round(98 * v + 20).toString(16)}${Math.round(80 * v + 18).toString(16)}`, medio: '#2a211b', scuro: '#0f0b08' }, [a, y, w, h], { bordo: 1.6, filo: '#6a543c40' }); a += w; }
  // pavimento di terra battuta
  x.fillStyle = sfuma(x, 0, 256, 0, H, '#1a110b', '#3a2616', '#120b07'); x.fillRect(0, 256, L, H - 256); x.fillStyle = sfuma(x, 0, 236, 0, 262, '#0000', '#000000c0'); x.fillRect(0, 236, L, 26);
  // travi e attrezzi appesi a destra
  volume(x, poligono(520, 34, L, 26, L, 46, 520, 52), LEGNO, [520, 26, 280, 26], { bordo: 2 });
  const appeso = (a: number, f: () => void) => { x.save(); x.translate(a, 46); x.strokeStyle = '#0b0705'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, -4); x.lineTo(0, 16); x.stroke(); f(); x.restore(); };
  appeso(566, () => { volume(x, p('M-5 14 H5 L7 128 H-7Z'), LEGNO, [-7, 14, 14, 114], { bordo: 1.6 }); volume(x, p('M-28 100 H22 L32 108 V130 L22 138 H-28Z'), ACCIAIO, [-28, 100, 60, 38], { bordo: 2, lucido: 0.4 }); });
  appeso(636, () => { for (const s of [1, -1]) volume(x, p(`M${-3 * s} 14 L${4 * s} 14 L${8 * s} 76 L${-9 * s} 112 Q${-16 * s} 134 ${-2 * s} 150 L${-5 * s} 154 Q${-26 * s} 136 ${-16 * s} 108 L0 74Z`), FERRO, [-20, 14, 40, 140], { bordo: 1.6, lucido: 0.4 }); });
  appeso(706, () => { volume(x, p('M-6 14 H6 V54 H-6Z'), LEGNO, [-6, 14, 12, 40], { bordo: 1.5 }); volume(x, p('M-16 52 H16 V60 H-16Z'), FERRO, [-16, 52, 32, 8], { bordo: 1.4 }); volume(x, p('M-10 60 H10 L9 142 L0 160 L-9 142Z'), ACCIAIO, [-10, 60, 20, 100], { bordo: 1.7, lucido: 0.5 }); });
  // ceppo con secchio
  volume(x, p('M646 236 H738 L732 316 H652Z'), LEGNO, [646, 236, 92, 80], { bordo: 2.4 }); for (const y of [252, 298]) volume(x, poligono(647, y, 737, y, 736, y + 9, 648, y + 9), FERRO, [647, y, 90, 9], { bordo: 1.4 }); x.fillStyle = '#0d1a22'; x.beginPath(); x.ellipse(692, 237, 45, 8, 0, 0, 7); x.fill(); x.strokeStyle = '#c0a070'; x.lineWidth = 2; x.stroke();
  // forno di pietra con il fuoco
  volume(x, p('M-10 0 H196 L232 110 V312 H-10Z'), PIETRA, [-10, 0, 242, 312], { bordo: 3 });
  const bocca = p('M22 268 V160 Q24 92 104 88 Q186 92 190 160 V268Z'); x.fillStyle = '#070302'; x.fill(bocca);
  for (let i = 0; i < 11; i++) { const a = Math.PI * (i / 10), a2 = a + 0.29, e = (z: number, b: number, c: number) => `${106 - Math.cos(z) * b} ${164 - Math.sin(z) * c}`; if (i < 10) volume(x, p(`M${e(a + 0.02, 84, 76)} L${e(a + 0.02, 108, 100)} L${e(a2, 108, 100)} L${e(a2, 84, 76)}Z`), PIETRA, [0, 60, 214, 110], { bordo: 2 }); }
  x.save(); x.clip(bocca); x.fillStyle = alone(x, 106, 270, 150, '#ff9a2ac0', '#c8400e80', '#5a140440', '#00000000'); x.fillRect(0, 60, 220, 220); x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 26; i++) { const k = r(), a = 40 + k * 132, h = (150 - Math.abs(k - 0.5) * 170) * (0.5 + r() * 0.55), w = 7 + r() * 9, d = (r() - 0.4) * 26, y = 270; const f = p(`M${a - w} ${y} C${a - w * 1.7} ${y - h * 0.35} ${a + d * 0.2 - w * 0.2} ${y - h * 0.5} ${a + d} ${y - h} C${a + d * 0.6 + w * 0.7} ${y - h * 0.55} ${a + w * 1.8} ${y - h * 0.4} ${a + w} ${y}Z`); x.fillStyle = sfuma(x, 0, y, 0, y - h, i % 3 ? '#ff862e60' : '#ffc89a78', '#ff681660', '#e8300c30', '#a0180000'); x.fill(f); }
  x.restore();
  volume(x, p('M8 262 H204 L214 288 H-2Z'), PIETRA, [-2, 262, 216, 26], { bordo: 2.4 }); for (let i = 0; i < 26; i++) { const a = 28 + r() * 154, g = 4 + r() * 6; x.fillStyle = alone(x, a, 260, g, '#ffe08a', '#ff5a12', '#3a0c04'); x.beginPath(); x.arc(a, 258 + r() * 5, g, 0, 7); x.fill(); }
  // ceppo e incudine
  x.fillStyle = '#000000a0'; x.beginPath(); x.ellipse(404, 332, 150, 16, 0, 0, 7); x.fill();
  volume(x, p('M330 286 Q400 276 470 286 L480 346 H320Z'), LEGNO, [320, 280, 160, 66], { bordo: 2.6 }); x.strokeStyle = '#1a0d06b0'; x.lineWidth = 2; for (let i = 0; i < 9; i++) x.stroke(p(`M${340 + i * 15} 292 q${r() * 6 - 3} 26 ${r() * 8 - 4} 54`));
  volume(x, p('M346 258 L364 244 H436 L454 258 L462 288 H338Z'), ACCIAIO, [338, 244, 124, 44], { bordo: 2.4 });
  volume(x, p('M372 226 Q380 240 366 252 H434 Q420 240 428 226Z'), ACCIAIO, [366, 226, 68, 26], { bordo: 2 });
  volume(x, p('M252 200 Q300 196 326 194 H520 V218 Q470 222 448 236 H352 Q322 232 300 220 Q268 214 252 200Z'), ACCIAIO, [252, 194, 268, 42], { bordo: 2.6, lucido: 0.5 });
  x.fillStyle = sfuma(x, 326, 194, 520, 194, '#fff0d8d0', '#b8b0a8a0', '#6a666a60'); x.fillRect(326, 194, 194, 5);
  dipinto(q, 'fucina', 0.8); x.setTransform(1, 0, 0, 1, 0, 0);
  // luce del fuoco su tutto, buio agli angoli
  x.globalCompositeOperation = 'color-dodge'; x.fillStyle = alone(x, 106, 230, 430, '#b0561c', '#5a260a', '#00000000'); x.fillRect(0, 0, L, H);
  x.globalCompositeOperation = 'lighter'; x.fillStyle = alone(x, 400, 130, 190, '#6a3a1660', '#00000000'); x.fillRect(0, 0, L, H); for (let i = 0; i < 46; i++) { const a = 60 + r() ** 1.4 * 560, b = 30 + r() * 230, g = 0.8 + r() * 1.9; x.fillStyle = alone(x, a, b, g * 3, '#fff0b0', vela('#ff8a22', 0.6), '#00000000'); x.fillRect(a - g * 3, b - g * 3, g * 6, g * 6); }
  x.globalCompositeOperation = 'source-over'; const v = x.createRadialGradient(400, 170, 180, 400, 170, 470); v.addColorStop(0, '#00000000'); v.addColorStop(1, '#000000d0'); x.fillStyle = v; x.fillRect(0, 0, L, H); granaSu(x, L, H, 0.06);
}
