// I segni della carta: gli stessi disegni nella minimappa, nella mappa grande e nella legenda. Ognuno ha la sua forma, così si riconoscono anche senza i colori.
import { segnoSquadra } from '../guerra/squadra.ts';
import { alone, poligono, sfuma, tela, type Tela } from './pennello.ts';

/** missione nuova, da consegnare, livello troppo basso */ export type Pergamena = 'nuova' | 'pronta' | 'alta';
export type Segno = 'tu' | 'gruppo' | 'png' | 'pietra' | 'sicura' | 'branco' | Pergamena | /** dove si fa il passo di una missione */ 'meta' | /** un segnalibro */ 'posto' | /** il villaggio intero */ 'borgo' | /** una delle Tre Torri: tinta dice di chi è, '0', '1' o niente */ 'torre' | Segnalato;
/** quello che segnala un famiglio: un mostro con un nome, una vena, un banco di pesci */ export type Segnalato = 'nome' | 'vena' | 'pesci';
const CARTE: Record<Pergamena, [string, string, string, string]> = { nuova: ['#fffbe0', '#ffc63c', '#a86208', '#5a2c02'], pronta: ['#f4fdff', '#6fd0ff', '#1a6cb0', '#04304e'], alta: ['#d8d4cc', '#97928a', '#5a564f', '#2a2824'] };
/** i colori di una vena, dal suo minerale: chiaro e scuro */ export const VENE: Record<string, [string, string] | undefined> = { rame: ['#ffd2a8', '#c8602c'], argento: ['#ffffff', '#a9bcd2'], ferro_nero: ['#b9c4dc', '#2a3044'] };
/** r = mezza altezza in pixel della tela; tinta: il colore di un branco, o il minerale di una vena */
export function segno(x: CanvasRenderingContext2D, tipo: Segno, a: number, b: number, r: number, giro = 0, aura = true, tinta = '#f0dc84') {
  x.save(); x.translate(a, b); x.lineJoin = 'round'; const orlo = (p: Path2D, k = '#120a05', g = 0.42) => { x.strokeStyle = k; x.lineWidth = r * g; x.stroke(p); };
  if (tipo === 'tu') { x.rotate(giro); const p = poligono(0, -r, r * 0.72, r * 0.8, 0, r * 0.42, -r * 0.72, r * 0.8); orlo(p, '#4a1c04', 0.36); x.fillStyle = sfuma(x, 0, -r, 0, r, '#ffffff', '#ffc84a'); x.fill(p); }
  else if (tipo === 'torre') segnoSquadra(x, tinta === '0' ? 0 : tinta === '1' ? 1 : null, 0, 0, r * 0.8);
  else if (tipo === 'gruppo') { const p = new Path2D(); p.arc(0, 0, r * 0.72, 0, 7); orlo(p); x.fillStyle = sfuma(x, 0, -r, 0, r, '#c4f0ff', '#2fa6e0'); x.fill(p); }
  else if (tipo === 'png') { const p = poligono(0, -r, r * 0.74, 0, 0, r, -r * 0.74, 0); orlo(p); x.fillStyle = sfuma(x, 0, -r, 0, r, '#fff0b0', '#e09a1a'); x.fill(p); }
  else if (tipo === 'pietra') { if (aura) { x.fillStyle = alone(x, 0, 0, r * 2.4, '#ff8a2ab0', '#ff6a1a00'); x.fillRect(-r * 2.4, -r * 2.4, r * 4.8, r * 4.8); } const p = poligono(-r * 0.1, -r, r * 0.42, -r * 0.42, r * 0.62, r, -r * 0.66, r, -r * 0.5, -r * 0.2); orlo(p); x.fillStyle = sfuma(x, 0, -r, 0, r, '#ffe0a0', '#ff7a1a', '#8a2404'); x.fill(p); x.strokeStyle = '#fff0c0'; x.lineWidth = r * 0.12; x.stroke(poligono(-r * 0.1, -r, 0, r * 0.1, r * 0.62, r)); }
  else if (tipo === 'branco') { // un'impronta: quattro dita e il cuscinetto
    const p = new Path2D(); for (const [px, pz, a1, b1, g] of [[-0.66, -0.12, 0.2, 0.3, -0.45], [-0.25, -0.62, 0.21, 0.33, -0.14], [0.25, -0.62, 0.21, 0.33, 0.14], [0.66, -0.12, 0.2, 0.3, 0.45]]) { const dito = new Path2D(); dito.ellipse(px * r, pz * r, a1 * r, b1 * r, g, 0, 7); p.addPath(dito); }
    p.moveTo(0, r * 0.02); p.bezierCurveTo(r * 0.4, r * 0.02, r * 0.72, r * 0.5, r * 0.56, r * 0.78); p.bezierCurveTo(r * 0.42, r, r * 0.2, r * 0.74, 0, r * 0.76); p.bezierCurveTo(-r * 0.2, r * 0.74, -r * 0.42, r, -r * 0.56, r * 0.78); p.bezierCurveTo(-r * 0.72, r * 0.5, -r * 0.4, r * 0.02, 0, r * 0.02); orlo(p, '#120a05e0', 0.34); x.fillStyle = tinta; x.fill(p);
  }
  else if (tipo === 'borgo') { // il portale del villaggio: due pali e il tetto con gli angoli all'insù
    const pali = poligono(-r * 0.6, -r * 0.3, -r * 0.28, -r * 0.3, -r * 0.28, r * 0.9, -r * 0.6, r * 0.9); pali.addPath(poligono(r * 0.28, -r * 0.3, r * 0.6, -r * 0.3, r * 0.6, r * 0.9, r * 0.28, r * 0.9)); pali.addPath(poligono(-r * 0.6, -r * 0.06, r * 0.6, -r * 0.06, r * 0.6, r * 0.16, -r * 0.6, r * 0.16)); const cima = new Path2D(); cima.moveTo(-r * 1.08, -r * 0.44); cima.quadraticCurveTo(-r * 0.56, -r * 0.46, -r * 0.42, -r * 0.92); cima.lineTo(r * 0.42, -r * 0.92); cima.quadraticCurveTo(r * 0.56, -r * 0.46, r * 1.08, -r * 0.44); cima.lineTo(r * 0.84, -r * 0.18); cima.lineTo(-r * 0.84, -r * 0.18); cima.closePath();
    orlo(pali, '#120a05', 0.3); orlo(cima, '#120a05', 0.3); x.fillStyle = sfuma(x, 0, -r * 0.2, 0, r, '#ffe6b0', '#c88a3c'); x.fill(pali); x.fillStyle = sfuma(x, 0, -r, 0, -r * 0.1, '#ff9a70', '#a82c18'); x.fill(cima);
  }
  else if (tipo === 'meta') { // un bersaglio d'oro: l'anello e, dentro, la punta che dice "qui"
    if (aura) { x.fillStyle = alone(x, 0, 0, r * 1.9, '#ffd24a90', '#ffb02000'); x.fillRect(-r * 1.9, -r * 1.9, r * 3.8, r * 3.8); } const o = new Path2D(); o.arc(0, 0, r * 0.76, 0, 7); orlo(o, '#120a05', 0.66); x.strokeStyle = sfuma(x, 0, -r, 0, r, '#fff6c8', '#ffb01e'); x.lineWidth = r * 0.3; x.stroke(o); const p = poligono(0, -r * 0.42, r * 0.36, 0, 0, r * 0.42, -r * 0.36, 0); orlo(p, '#120a05', 0.24); x.fillStyle = '#fff3b8'; x.fill(p);
  }
  else if (tipo === 'posto') { // una bandierina piantata
    const asta = poligono(-r * 0.62, -r, -r * 0.4, -r, -r * 0.4, r, -r * 0.62, r), p = new Path2D(); p.moveTo(-r * 0.4, -r * 0.92); p.lineTo(r * 0.86, -r * 0.62); p.lineTo(r * 0.44, -r * 0.24); p.lineTo(r * 0.86, r * 0.12); p.lineTo(-r * 0.4, r * 0.22); p.closePath(); orlo(asta, '#120a05', 0.34); orlo(p, '#120a05', 0.34);
    x.fillStyle = '#e8d8b0'; x.fill(asta); x.fillStyle = sfuma(x, 0, -r, 0, r * 0.3, '#ffb0f0', '#b83cc8'); x.fill(p);
  }
  else if (tipo === 'nuova' || tipo === 'pronta' || tipo === 'alta') { // una pergamena srotolata: due rotoli e il foglio con le righe
    const [c1, c2, c3, riga] = CARTE[tipo], foglio = poligono(-r * 0.56, -r * 0.7, r * 0.56, -r * 0.7, r * 0.56, r * 0.7, -r * 0.56, r * 0.7), rotolo = (z: number) => { const p = new Path2D(); p.roundRect(-r * 0.86, z - r * 0.2, r * 1.72, r * 0.4, r * 0.2); return p; }, su = rotolo(-r * 0.74), giu = rotolo(r * 0.74);
    for (const p of [foglio, su, giu]) orlo(p, '#120a05', 0.3); x.fillStyle = sfuma(x, 0, -r, 0, r, c1, c2); x.fill(foglio); x.strokeStyle = riga; x.lineWidth = r * 0.13; x.lineCap = 'round'; x.beginPath(); for (const [z, w] of [[-0.26, 0.32], [0.02, 0.32], [0.3, 0.12]] as const) { x.moveTo(-r * 0.32, r * z); x.lineTo(r * w, r * z); } x.stroke();
    for (const [p, z] of [[su, -0.74], [giu, 0.74]] as const) { x.fillStyle = sfuma(x, 0, r * (z - 0.2), 0, r * (z + 0.2), c1, c3); x.fill(p); }
  }
  else if (tipo === 'nome') { // una corona rossa: qualcuno con un nome
    const p = poligono(-r * 0.86, r * 0.72, -r, -r * 0.5, -r * 0.42, r * 0.02, 0, -r * 0.92, r * 0.42, r * 0.02, r, -r * 0.5, r * 0.86, r * 0.72); orlo(p); x.fillStyle = sfuma(x, 0, -r, 0, r, '#ffb09a', '#d02a1a'); x.fill(p); x.fillStyle = '#ffe9a0'; x.fillRect(-r * 0.66, r * 0.32, r * 1.32, r * 0.2);
  }
  else if (tipo === 'vena' && tinta === 'rame') { // una pepita tonda e bitorzoluta
    const [chiaro, scuro] = VENE.rame!, p = new Path2D(); for (const [px, pz, k] of [[-0.4, 0.3, 0.56], [0.42, 0.34, 0.52], [0.02, -0.34, 0.6]] as const) { const q = new Path2D(); q.arc(px * r, pz * r, k * r, 0, 7); p.addPath(q); } orlo(p, '#120a05', 0.34); x.fillStyle = sfuma(x, 0, -r, 0, r, chiaro, scuro); x.fill(p); x.fillStyle = '#fff4e0'; x.beginPath(); x.ellipse(-r * 0.12, -r * 0.54, r * 0.22, r * 0.12, -0.5, 0, 7); x.fill();
  }
  else if (tipo === 'vena' && tinta === 'ferro_nero') { // un cubo con le tre facce
    const p = poligono(0, -r, r * 0.88, -r * 0.5, r * 0.88, r * 0.5, 0, r, -r * 0.88, r * 0.5, -r * 0.88, -r * 0.5); orlo(p, '#120a05', 0.34); for (const [k, f] of [['#b9c4dc', [0, -r, r * 0.88, -r * 0.5, 0, 0, -r * 0.88, -r * 0.5]], ['#5a6480', [-r * 0.88, -r * 0.5, 0, 0, 0, r, -r * 0.88, r * 0.5]], ['#2a3044', [r * 0.88, -r * 0.5, 0, 0, 0, r, r * 0.88, r * 0.5]]] as const) { x.fillStyle = k; x.fill(poligono(...f)); }
  }
  else if (tipo === 'vena') { const [chiaro, scuro] = VENE[tinta] ?? ['#f0ffff', '#4aa8c8']; for (const [d, w, h] of [[-0.42, 0.34, 0.72], [0.44, 0.3, 0.6], [0.02, 0.38, 1]] as const) { const p = poligono(d * r, -h * r, (d + w) * r, -h * r * 0.4, (d + w * 0.7) * r, r * 0.86, (d - w * 0.7) * r, r * 0.86, (d - w) * r, -h * r * 0.4); orlo(p, '#120a05', 0.3); x.fillStyle = sfuma(x, 0, -r, 0, r, chiaro, scuro); x.fill(p); } }
  else if (tipo === 'pesci') { const p = new Path2D(); p.moveTo(-r, 0); p.quadraticCurveTo(-r * 0.2, -r * 0.86, r * 0.44, -r * 0.06); p.lineTo(r, -r * 0.6); p.lineTo(r * 0.86, 0); p.lineTo(r, r * 0.6); p.lineTo(r * 0.44, r * 0.06); p.quadraticCurveTo(-r * 0.2, r * 0.86, -r, 0); p.closePath(); orlo(p); x.fillStyle = sfuma(x, 0, -r, 0, r, '#ffffff', '#5a9ae0'); x.fill(p); x.fillStyle = '#0a1420'; x.beginPath(); x.arc(-r * 0.56, -r * 0.08, r * 0.13, 0, 7); x.fill(); }
  else { x.strokeStyle = '#a6ec90'; x.lineWidth = r * 0.26; x.setLineDash([r * 0.62, r * 0.42]); x.beginPath(); x.arc(0, 0, r * 0.84, 0, 7); x.stroke(); }
  x.restore();
}
export function iconaSegno(tipo: Segno, tinta?: string): Tela { const [q, x] = tela(56, 56); segno(x, tipo, 28, 28, 21, 0, false, tinta); q.className = 'ic'; return q; }
