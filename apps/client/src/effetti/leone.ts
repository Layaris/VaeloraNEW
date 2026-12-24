// Muso di leone della Carica: disegno nostro, a pennellate che si assottigliano, fatto all'avvio su una tela. Nessun file da scaricare.
//   rosso = tratti e zanne · verde = ciocche della criniera · blu = massa piena, serve a dare corpo
import * as THREE from 'three';

type P = [number, number]; const N = 384;
export function disegnaLeone(): THREE.CanvasTexture {
  const tela = document.createElement('canvas'); tela.width = tela.height = N; const c = tela.getContext('2d')!; c.fillStyle = '#000'; c.fillRect(0, 0, N, N); c.globalCompositeOperation = 'lighter';
  const X = (x: number) => (x * 0.5 + 0.5) * N, Y = (y: number) => (0.5 - y * 0.5) * N; let s = 7; const caso = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  /** pennellata curva: larga in mezzo o all'inizio, sottile in punta; doppia, a specchio */
  const tratto = (colore: string, a: P, b: P, d: P, largo: number, verso = 0.35) => { for (const l of [1, -1]) {
    const su: P[] = [], giu: P[] = []; for (let i = 0; i <= 18; i++) { const t = i / 18, u = 1 - t, x = u * u * a[0] + 2 * u * t * b[0] + t * t * d[0], y = u * u * a[1] + 2 * u * t * b[1] + t * t * d[1]; let dx = u * (b[0] - a[0]) + t * (d[0] - b[0]), dy = u * (b[1] - a[1]) + t * (d[1] - b[1]); const q = Math.hypot(dx, dy) || 1; dx /= q; dy /= q; const w = largo * 0.5 * (t < verso ? Math.sqrt(t / verso) : Math.pow(1 - (t - verso) / (1 - verso), 0.8)); su.push([x - dy * w, y + dx * w]); giu.unshift([x + dy * w, y - dx * w]); }
    pieno(colore, [...su, ...giu], l); } };
  const pieno = (colore: string, punti: P[], l: number) => { c.fillStyle = colore; c.beginPath(); punti.forEach(([x, y], i) => (i ? c.lineTo(X(x * l), Y(y)) : c.moveTo(X(x * l), Y(y)))); c.closePath(); c.fill(); };
  const R = 'rgb(255,0,0)', M = 'rgb(150,0,0)', V = (k: number) => `rgb(0,${Math.round(k)},0)`, B = 'rgb(0,0,255)';
  // massa del muso e della criniera
  c.fillStyle = B; c.beginPath(); c.ellipse(X(0), Y(0.0), N * 0.24, N * 0.31, 0, 0, 7); c.fill();
  // criniera: tre giri di ciocche che partono dal muso e si piegano all'indietro, come fiamme
  for (let giro = 0; giro < 3; giro++) for (let i = 0; i < 17; i++) {
    const an = ((i + (giro % 2) * 0.5) / 17) * Math.PI * 0.99 + 0.03, r0 = 0.40 + giro * 0.10, l = (0.26 + caso() * 0.16) * (giro === 2 ? 1.05 : 1), sn = Math.sin(an), cs = Math.cos(an), piega = 0.20 + caso() * 0.12;
    const a: P = [sn * r0 * 0.92, cs * r0 * 1.02 + 0.02], b: P = [sn * (r0 + l * 0.55) - cs * piega * 0.4, cs * (r0 + l * 0.55) + sn * piega * 0.4 + 0.02], d: P = [sn * (r0 + l) + cs * piega * 0.5, cs * (r0 + l * 0.8) + piega * 0.75 * sn + 0.02]; tratto(V(235 - giro * 45), a, b, d, 0.075 - giro * 0.012, 0.3); tratto(V(90), [a[0] * 1.02, a[1] - 0.03], b, [d[0] * 0.96, d[1] - 0.05], 0.03, 0.4);
  }
  // orecchie
  tratto(R, [0.27, 0.40], [0.31, 0.62], [0.45, 0.60], 0.03); tratto(R, [0.45, 0.60], [0.52, 0.50], [0.44, 0.38], 0.028); tratto(M, [0.33, 0.43], [0.36, 0.55], [0.44, 0.54], 0.03);
  // fronte e sopracciglia aggrottate
  tratto(R, [0.025, 0.10], [0.15, 0.13], [0.37, 0.33], 0.085, 0.3); tratto(M, [0.05, 0.22], [0.15, 0.27], [0.27, 0.42], 0.03); tratto(M, [0.02, 0.20], [0.05, 0.32], [0.10, 0.46], 0.026); tratto(M, [0.0, 0.17], [0.01, 0.30], [0.0, 0.42], 0.022);
  // occhi
  pieno(R, [[0.075, 0.035], [0.13, 0.085], [0.20, 0.125], [0.285, 0.165], [0.255, 0.10], [0.20, 0.055], [0.13, 0.03]], 1); pieno(R, [[0.075, 0.035], [0.13, 0.085], [0.20, 0.125], [0.285, 0.165], [0.255, 0.10], [0.20, 0.055], [0.13, 0.03]], -1);
  tratto(M, [0.07, 0.0], [0.19, -0.01], [0.31, 0.10], 0.028); tratto(M, [0.12, -0.045], [0.21, -0.06], [0.30, 0.02], 0.02);
  // naso
  tratto(M, [0.05, 0.07], [0.03, -0.02], [0.085, -0.10], 0.028); for (const l of [1, -1]) pieno(R, [[0, -0.115], [0.055, -0.10], [0.11, -0.115], [0.10, -0.15], [0.065, -0.165], [0.045, -0.195], [0, -0.215]], l);
  tratto(M, [0.13, -0.09], [0.18, -0.06], [0.205, -0.10], 0.022); tratto(M, [0.125, -0.13], [0.19, -0.11], [0.225, -0.16], 0.018);
  // labbro, fauci, zanne
  tratto(R, [0.0, -0.21], [0.0, -0.25], [0.035, -0.268], 0.03); tratto(R, [0.02, -0.262], [0.17, -0.34], [0.265, -0.19], 0.045, 0.45); tratto(R, [0.225, -0.275], [0.29, -0.43], [0.13, -0.565], 0.035, 0.4); tratto(R, [0.17, -0.545], [0.08, -0.60], [0.0, -0.595], 0.034, 0.5);
  for (const l of [1, -1]) { pieno(R, [[0.095, -0.30], [0.175, -0.292], [0.155, -0.36], [0.128, -0.445], [0.108, -0.375]], l); pieno(R, [[0.085, -0.565], [0.145, -0.54], [0.128, -0.49], [0.118, -0.435], [0.10, -0.49]], l); pieno(M, [[0.015, -0.29], [0.045, -0.295], [0.03, -0.33]], l); pieno(M, [[0.05, -0.295], [0.08, -0.30], [0.066, -0.335]], l); }
  tratto(M, [0.0, -0.47], [0.05, -0.455], [0.075, -0.53], 0.024);
  // guance, baffi, barba
  tratto(R, [0.33, 0.12], [0.41, -0.08], [0.30, -0.34], 0.03); tratto(M, [0.27, -0.12], [0.35, -0.16], [0.47, -0.13], 0.016); tratto(M, [0.27, -0.16], [0.36, -0.22], [0.47, -0.21], 0.016);
  for (let i = 0; i < 4; i++) tratto(V(230), [i * 0.055, -0.61 + i * 0.012], [i * 0.07 + 0.02, -0.70], [i * 0.05, -0.84 + i * 0.03], 0.05);
  const t = new THREE.CanvasTexture(tela); t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t;
}
