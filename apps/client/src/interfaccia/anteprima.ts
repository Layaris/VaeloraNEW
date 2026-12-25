// Anteprima animata di un'abilità: il campo visto dall'alto e di sbieco, chi colpisce, i nemici e la forma vera del colpo, letta dai dati (docs/17.4).
import { alone, brilla, sfuma, tela, telaNuvole, vela, type C2, type Tela } from './pennello.ts';

type Forma = { che: 'cerchio' | 'cono' | 'linea' | 'area' | 'punto' | 'catena' | 'se'; r: number; largo: number; lontano: number; quanti: number; salto?: boolean; vola?: boolean; gruppo?: boolean };
const cifra = (s: string, k: RegExp, no: number) => { const m = k.exec(s); return m ? parseFloat(m[1].replace(',', '.')) : no; };
/** "cono 90°, 4,5 m", "salto fino a 10 m, area raggio 3": dalle parole dei dati ai metri */
export function leggiForma(forma = '', bersaglio = ''): Forma {
  const f = { che: 'se', r: 0, largo: 0, lontano: 0, quanti: 1, gruppo: bersaglio.includes('gruppo') || bersaglio.includes('compagno') } as Forma, raggio = cifra(forma, /raggio (\d+(?:,\d+)?)/, 0);
  if (!forma) return f;
  if (forma.startsWith('cerchio')) return { ...f, che: 'cerchio', r: raggio };
  if (/^(cono|ventaglio)/.test(forma)) return { ...f, che: 'cono', largo: cifra(forma, /(\d+(?:,\d+)?)°/, 90), r: cifra(forma, /(\d+(?:,\d+)?) m/, 4) };
  if (forma.startsWith('linea')) return { ...f, che: 'linea', r: cifra(forma, /(\d+(?:,\d+)?) m/, 9), largo: cifra(forma, /larga (\d+(?:,\d+)?)/, 1) };
  if (forma.startsWith('catena')) return { ...f, che: 'catena', quanti: cifra(forma, /fino a (\d+)/, 4), lontano: cifra(forma, /(\d+(?:,\d+)?) m/, 13) };
  const lontano = cifra(forma, /(\d+(?:,\d+)?) m/, 10); return { ...f, che: raggio ? 'area' : 'punto', r: raggio, lontano, salto: forma.startsWith('salto') || forma.startsWith('bersaglio'), vola: forma.startsWith('proiettile') };
}
const GIRO = 2.6, PIATTO = 0.5;
/** l'arma in mano, una per classe */ const ARMI: Record<string, string> = { guerriero: 'M6.4 -12.6 Q14 -18 18.6 -27.6 L16.4 -20 Q13 -13.6 7.4 -10.6Z', ninja: 'M6.6 -12.4 L15.4 -18.6 L8 -10.2Z M-8.4 -12.4 L-16.4 -7 L-7.8 -9.8Z', eclissario: 'M5.6 -11.6 L14 -30 L20 -27.4 L15.6 -23.6 L17 -20 L12.4 -18 L8.4 -9.8Z', sciamana: 'M7.2 -1 L9.4 -24 Q5.4 -28 9.8 -32.6 Q14.8 -28 11 -24 L8.8 -1Z' };
const morbido = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };

/** colore: [scuro, vivo, chiaro] dell'abilità */
export function anteprima(forma: string | undefined, bersaglio: string | undefined, [, vivo, chiaro]: string[], classe = 'guerriero', L = 292, A = 132): Tela {
  const f = leggiForma(forma, bersaglio), k = Math.min(2, devicePixelRatio || 1) * 1.3, [q, x] = tela(L * k, A * k); q.className = 'anteprima';
  const portata = Math.max(f.r * (f.che === 'cerchio' ? 2 : 1), f.lontano + f.r, 5), centrale = f.che === 'cerchio' || f.che === 'se', alta = f.che === 'cono' ? 2 * f.r * Math.sin(Math.min(90, f.largo / 2) * 0.01745) : Math.max(f.r * (f.che === 'linea' ? 0 : 2), 3), m = Math.min(f.che === 'se' ? 34 : 44, (L - 58) / (portata + (centrale ? 1.5 : 0.8)), (A * (centrale ? 0.66 : 0.8)) / (alta * PIATTO)), io: [number, number] = centrale ? [L / 2, A * 0.6] : [Math.max(32, (L - portata * m) / 2), A * 0.58];
  const P = (a: number, b: number): [number, number] => [io[0] + a * m, io[1] + b * m * PIATTO];
  // nemici: dentro la forma e uno fuori, così si capisce dove finisce
  const D = f.lontano || f.r, nemici: [number, number][] = f.che === 'cerchio' ? [[f.r * 0.72, -f.r * 0.3], [-f.r * 0.62, -f.r * 0.45], [-f.r * 0.4, f.r * 0.66], [f.r * 0.5, f.r * 0.62], [f.r * 1.55, -f.r * 0.2]] : f.che === 'cono' ? [[D * 0.7, -D * 0.16 * Math.min(1, f.largo / 60)], [D * 0.82, D * 0.2 * Math.min(1, f.largo / 60)], [D * 0.48, D * 0.02], [D * 0.3, -D * 0.75]] : f.che === 'linea' ? [[D * 0.42, 0], [D * 0.66, f.largo * 0.2], [D * 0.9, -f.largo * 0.15], [D * 0.6, f.largo + 1.4]] : f.che === 'area' ? [[D, -f.r * 0.45], [D - f.r * 0.6, f.r * 0.25], [D + f.r * 0.55, f.r * 0.3], [D * 0.45, -f.r * 0.7]] : f.che === 'catena' ? Array.from({ length: Math.min(5, f.quanti) }, (_, i): [number, number] => [D * (0.42 + i * 0.14), (i % 2 ? 1 : -1) * D * 0.11]) : f.che === 'punto' ? [[D * 0.86, 0]] : [];
  const amici: [number, number][] = f.che === 'se' && f.gruppo ? [[-1.7, 0.5], [1.7, -0.3]] : [];
  const area = (r = 1): Path2D => { const p = new Path2D(), [a, b] = f.che === 'area' ? P(D, 0) : P(0, 0);
    if (f.che === 'cerchio' || f.che === 'area') p.ellipse(a, b, f.r * m * r, f.r * m * PIATTO * r, 0, 0, 7);
    else if (f.che === 'cono') { const w = (f.largo * Math.PI) / 360; p.moveTo(a, b); for (let i = 0; i <= 24; i++) { const g = -w + (w * 2 * i) / 24; p.lineTo(...P(Math.cos(g) * f.r * r, Math.sin(g) * f.r * r)); } p.closePath(); }
    else if (f.che === 'linea') { const l = f.largo / 2; p.moveTo(...P(0.3, -l)); p.lineTo(...P(f.r * r, -l)); p.lineTo(...P(f.r * r, l)); p.lineTo(...P(0.3, l)); p.closePath(); }
    return p; };
  const [suolo, s] = tela(q.width, q.height); s.scale(k, k); s.fillStyle = sfuma(s, 0, 0, 0, A, '#1b1510', '#2f261c', '#1d1610'); s.fillRect(0, 0, L, A); s.globalCompositeOperation = 'overlay'; s.globalAlpha = 0.55; s.fillStyle = s.createPattern(telaNuvole(), 'repeat')!; s.fillRect(0, 0, L, A); s.globalAlpha = 1; s.globalCompositeOperation = 'source-over';
  s.strokeStyle = '#c9a86a26'; s.lineWidth = 1; for (let r = 2; r * m < L; r += 2) { s.beginPath(); s.ellipse(io[0], io[1], r * m, r * m * PIATTO, 0, 0, 7); s.stroke(); } // un cerchio ogni due metri
  s.fillStyle = alone(s, L / 2, A * 0.55, L * 0.62, '#00000000', '#00000030', '#000000b8'); s.fillRect(0, 0, L, A);
  /** sagome: il guerriero con la lama, il compagno, il lupo che guarda verso di lui */
  function sagoma(x: C2, [a, b]: [number, number], chi: string, alto: number, luce = 0) {
    x.save(); x.translate(a, b); x.scale(alto / 30, alto / 30); x.fillStyle = '#000000a8'; x.beginPath(); x.ellipse(0, 0, chi === 'n' ? 13 : 8.5, chi === 'n' ? 4.2 : 3.2, 0, 0, 7); x.fill();
    const p = new Path2D(chi === 'n' ? 'M-13 -15 L-15 -10.5 L-19 -9 L-18.5 -6.6 L-13.5 -6.4 L-10 -4.6 L-10.6 0 L-7.6 0 L-6.4 -5 L3.4 -5.2 L5 0 L8 0 L8.4 -5.4 L11 -9 Q16 -8 18 -12.6 Q13.4 -11 10.6 -13.4 Q3 -15.2 -3.4 -14.4 L-7.6 -17 L-8.6 -20 L-10.6 -16.6 L-12.4 -18.8Z' : 'M-2.8 -23 Q-3.4 -29 0 -29.4 Q3.4 -29 2.8 -23 L6.4 -21 L8 -12.6 L5.6 -12 L4.6 -15.6 L4.4 -11 L7 -3 L6 0 L2.4 0 L1 -7.6 L-1 -7.6 L-2.8 0 L-6.4 0 L-6.6 -4 L-4.6 -11 L-9 -5 L-9.4 -13 L-6.6 -21Z'), arma = new Path2D(ARMI[classe] ?? ARMI.guerriero), c = chi === 'n' ? ['#d2694c', '#4a140c'] : chi === 'a' ? ['#a5dcef', '#1f4c62'] : ['#ffe6a8', '#8a5a1c'];
    x.lineJoin = 'round'; x.strokeStyle = '#080403'; x.lineWidth = 2.2; x.stroke(p); if (chi === 'io') x.stroke(arma); x.fillStyle = sfuma(x, -4, -28, 4, 0, c[0], c[1]); x.fill(p); if (chi === 'io') { x.fillStyle = '#f4f0e4'; x.fill(arma); } if (chi === 'n') { x.fillStyle = '#ffd977'; x.fillRect(-14.4, -13.4, 1.8, 1.4); }
    if (luce > 0) { x.globalCompositeOperation = 'lighter'; x.fillStyle = vela(chi === 'n' ? '#ff9a4a' : chiaro, luce * 0.62); x.fill(p); } x.restore();
  }
  function disegna(t: number) {
    x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(suolo, 0, 0); x.scale(k, k); const g = t / GIRO, apre = morbido((g - 0.12) / 0.2), via = 1 - morbido((g - 0.72) / 0.22), colpo = Math.max(0, 1 - Math.abs(g - 0.4) * 9);
    let mia = P(0, 0); if (f.salto) { const v = morbido((g - 0.14) / 0.18) * (1 - morbido((g - 0.86) / 0.1)); mia = P((D - (f.che === 'punto' ? 1 : 0)) * v, 0); mia[1] -= Math.sin(v * Math.PI) * 22; }
    const fuori = f.che === 'area' || f.che === 'cerchio' || f.che === 'cono' || f.che === 'linea';
    if (fuori) { const p = area(0.25 + apre * 0.75), forza = apre * via; x.save(); x.globalAlpha = forza; x.fillStyle = vela(vivo, 0.16 + colpo * 0.3); x.fill(p); x.restore(); if (forza > 0.02) { x.save(); x.globalAlpha = forza; brilla(x, p, vivo, 1.5 + colpo * 1.6, 0.95, chiaro); x.restore(); } }
    // la scia del colpo: gira nel cerchio, spazza il cono, corre sulla linea, vola sull'area
    x.save(); x.beginPath(); x.rect(0, 0, L, A); x.clip(); const corsa = (g - 0.2) / 0.34; if (corsa > 0 && corsa < 1.15) { const c = Math.min(1, corsa), giu = corsa > 1 ? 1 - (corsa - 1) / 0.15 : 1, p = new Path2D(); x.globalAlpha = giu;
      if (f.che === 'cerchio') { const a = c * Math.PI * 2.6 - 1; p.ellipse(io[0], io[1], f.r * m * 0.8, f.r * m * 0.8 * PIATTO, 0, a - 1.5, a); brilla(x, p, vivo, 3.4, 1, chiaro); }
      else if (f.che === 'cono') { const w = (f.largo * Math.PI) / 360, a = -w + w * 2 * c; for (let i = 0; i <= 12; i++) { const h = Math.max(-w, a - (w * i) / 9); i ? p.lineTo(...P(Math.cos(h) * f.r * 0.8, Math.sin(h) * f.r * 0.8)) : p.moveTo(...P(Math.cos(h) * f.r * 0.8, Math.sin(h) * f.r * 0.8)); } brilla(x, p, vivo, 3.4, 1, chiaro); }
      else if (f.che === 'linea') { p.moveTo(...P(Math.max(0.4, f.r * c - 2.6), 0)); p.lineTo(...P(f.r * c, 0)); brilla(x, p, vivo, 4.2, 1, chiaro); }
      else if (f.che === 'area' && !f.salto) { const [a, b] = P(D, 0); if (f.vola) { const [u, v] = P(D * c, 0); x.fillStyle = alone(x, u, v - 12, 11, '#ffffff', chiaro, vivo, vela(vivo, 0)); x.fillRect(u - 12, v - 24, 24, 24); } else for (let i = 0; i < 6; i++) { const z = Math.max(0, Math.min(1, c * 1.5 - i * 0.09)), u = a + Math.cos(i * 2.4) * f.r * m * 0.62, v = b + Math.sin(i * 2.4) * f.r * m * 0.62 * PIATTO; const r = new Path2D(); r.moveTo(u + 10 * (1 - z), v - 86 * (1 - z)); r.lineTo(u + 10 * (1 - z) + 4, v - 86 * (1 - z) - 15); if (z > 0 && z < 1) brilla(x, r, vivo, 2.2, 1, chiaro); } }
      else if (f.che === 'punto' && !f.salto) { p.moveTo(...P(Math.max(0.4, D * 0.86 * c - 3), -0.6)); p.lineTo(...P(D * 0.86 * c, -0.6)); brilla(x, p, vivo, 3.2, 1, chiaro); }
      else if (f.che === 'catena') { const tappe = [P(0.3, 0), ...nemici.map(([a, b]) => P(a, b))], fin = c * (tappe.length - 1); p.moveTo(tappe[0][0], tappe[0][1] - 11); for (let i = 1; i <= Math.ceil(fin); i++) { const z = Math.min(1, fin - i + 1), a = tappe[i - 1], b = tappe[i]; p.lineTo((a[0] + b[0]) / 2 + 3, (a[1] + b[1]) / 2 - 15); p.lineTo(a[0] + (b[0] - a[0]) * z, a[1] + (b[1] - a[1]) * z - 11); } brilla(x, p, vivo, 2.4, 1, chiaro); }
    } x.restore();
    if (f.che === 'se') for (const [a, b] of [[0, 0] as [number, number], ...amici]) { const [u, v] = P(a, b), z = (g * 2) % 1; for (const w of [z, (z + 0.5) % 1]) { const p = new Path2D(); p.ellipse(u, v - w * 34, 19 - w * 5, (19 - w * 5) * 0.36, 0, 0, 7); x.save(); x.globalAlpha = Math.sin(w * Math.PI); brilla(x, p, vivo, 1.7, 0.95, chiaro); x.restore(); } }
    const tutti = [...nemici.map(([a, b], i) => ({ p: P(a, b), i, chi: 'n' })), ...amici.map(([a, b], i) => ({ p: P(a, b), i, chi: 'a' })), { p: mia, i: 0, chi: 'io' }].sort((a, b) => a.p[1] - b.p[1]);
    for (const { p, i, chi } of tutti) { const preso = chi === 'n' && (f.che === 'catena' || f.che === 'punto' || i < nemici.length - 1); sagoma(x, p, chi, chi === 'n' ? 27 : 34, chi === 'n' ? (preso ? Math.max(0, 1 - Math.abs(g - 0.42 - (f.che === 'catena' ? i * 0.045 : 0)) * 8) : 0) : f.che === 'se' ? 0.25 + Math.sin(g * 12.6) * 0.15 : 0); }
  }
  const fermo = matchMedia('(prefers-reduced-motion:reduce)').matches; let t0 = 0, visto = false;
  const giro = (ora: number) => { if (!q.isConnected) { if (!visto && ora - t0 < 3000) requestAnimationFrame(giro); return; } visto = true; disegna(((ora - t0) / 1000) % GIRO); if (!fermo) requestAnimationFrame(giro); };
  t0 = performance.now() - GIRO * 400; disegna(GIRO * 0.4); if (!fermo) requestAnimationFrame(giro); return q;
}
