// Il rito del Fabbro (docs/06): tre martellate, un attimo di silenzio, poi luce o fumo. Una tela sopra la fucina, che vive solo finché serve.
import { bordoAcceso, contorno, lingua, TINTE_REGNO } from './aura.ts';
import { alone, brilla, scalaDi, semina, sfuma, tela, vela, volume, type Materia, type Tela } from './pennello.ts';

const L = 800, H = 340, BASE = 204, CX = 410; // le misure della fucina: l'incudine ha il piano a 204 ed è centrata a 410
const COLPI = [0.36, 0.84, 1.32], SILENZIO = 1.42; export const DURATA = 1.95; // secondi
const CUOIO: Materia = { chiaro: '#a8764e', medio: '#573420', scuro: '#1b0d07' }, ACCIAIO: Materia = { chiaro: '#9a928a', medio: '#48444a', scuro: '#131216' }, CONSUMO: Materia = { chiaro: '#e8dfd2', medio: '#8a8480', scuro: '#2c292c' }, OTTONE: Materia = { chiaro: '#e8c078', medio: '#94642a', scuro: '#36200c' }, LEGNO: Materia = { chiaro: '#b98452', medio: '#6a4224', scuro: '#200f06' };
const P = (d: string) => new Path2D(d), stringi = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v), dolce = (v: number) => { const k = stringi(v); return k * k * (3 - 2 * k); };

let braccio: Tela | null = null; const BL = 524, BA = 130;
/** il braccio del Fabbro con il martello, disteso verso sinistra; il perno è in fondo a destra */
function martello(): Tela {
  if (braccio) return braccio; const [q, x] = tela(BL * 1.5, BA * 1.5); x.scale(1.5, 1.5);
  volume(x, P('M40 60 H196 V74 H40Z'), LEGNO, [40, 60, 156, 14], { bordo: 1.8 }); x.strokeStyle = '#20100690'; x.lineWidth = 1; for (const y of [64, 69]) x.stroke(P(`M52 ${y} Q100 ${y - 2} 180 ${y}`)); for (const a of [78, 86, 94]) volume(x, P(`M${a} 58 h5 v18 h-5Z`), CUOIO, [a, 58, 5, 18], { bordo: 1 });
  // testa a blocco: spigoli smussati, due facce consumate dai colpi, fascia incisa
  volume(x, P('M16 20 H56 L68 33 V97 L56 110 H16 L4 97 V33Z'), ACCIAIO, [4, 20, 64, 90], { bordo: 2.6, lucido: 0.16 }); volume(x, P('M16 20 H56 L68 33 V36 H4 V33Z'), CONSUMO, [4, 20, 64, 16], { bordo: 1.5, lucido: 0.2 }); volume(x, P('M4 93 H68 V97 L56 110 H16 L4 97Z'), CONSUMO, [4, 93, 64, 17], { bordo: 1.5, lucido: 0.35 });
  x.fillStyle = '#00000048'; x.fill(P('M50 38 H67 V92 H50Z')); volume(x, P('M2 53 H70 V79 H2Z'), OTTONE, [2, 53, 68, 26], { bordo: 1.8, lucido: 0.25 }); for (const [k, g] of [['#3a1e08', 2.4], ['#ffe0a060', 0.8]] as const) { x.strokeStyle = k; x.lineWidth = g; x.stroke(P('M9 57 H63 M9 75 H63 M12 66 l6 -5 l6 5 l-6 5Z M30 66 l6 -5 l6 5 l-6 5Z M48 66 l6 -5 l6 5 l-6 5Z')); }
  x.strokeStyle = '#ffffff38'; x.lineWidth = 0.8; x.stroke(P('M12 42 l14 6 M20 88 l18 -4 M44 40 l8 8 M9 84 l6 4 M34 46 l5 -3'));
  // braccio, bracciale di cuoio con le fibbie, guanto
  volume(x, P('M208 48 Q290 36 360 40 Q450 34 524 30 V110 Q450 100 360 94 Q290 98 208 90Z'), { chiaro: '#8a5a3c', medio: '#43281a', scuro: '#140a06' }, [208, 30, 316, 80], { bordo: 2.4 });
  volume(x, P('M212 42 Q280 32 348 36 L352 98 Q280 102 212 94Z'), CUOIO, [212, 32, 140, 70], { bordo: 2.6 }); x.strokeStyle = '#e0a868a0'; x.lineWidth = 1; x.setLineDash([4, 3]); x.stroke(P('M217 48 Q280 38 344 42 M217 88 Q280 96 346 92')); x.setLineDash([]);
  for (const a of [234, 272, 312]) { volume(x, P(`M${a} 36 h12 v62 h-12Z`), { chiaro: '#7a4c30', medio: '#3a2114', scuro: '#140a06' }, [a, 36, 12, 62], { bordo: 1.4 }); volume(x, P(`M${a - 3} 58 h18 v16 h-18Z M${a + 2} 62 v8 h8 v-8Z`), OTTONE, [a - 3, 58, 18, 16], { bordo: 1.2, lucido: 0.4 }); }
  volume(x, P('M156 44 Q180 36 216 42 L220 94 Q186 100 160 92 Q148 70 156 44Z'), CUOIO, [150, 38, 68, 58], { bordo: 2.4 }); for (let i = 0; i < 4; i++) volume(x, P(`M${154 + i * 12} 48 q6 -8 12 0 l1 34 q-6 8 -13 0Z`), { chiaro: '#b98660', medio: '#6a4128', scuro: '#22110a' }, [154 + i * 12, 42, 14, 48], { bordo: 1.7 }); volume(x, P('M160 80 Q186 74 212 84 L212 96 Q184 100 162 94Z'), CUOIO, [160, 76, 52, 22], { bordo: 1.8 });
  // il fuoco della forgia lo prende da sinistra, il fondo si perde un poco nel buio
  x.globalCompositeOperation = 'source-atop'; x.fillStyle = sfuma(x, 0, 0, BL, 0, '#ff8a3a3a', '#ff7a2a10', '#00000030', '#00000070', '#000000a0'); x.fillRect(0, 0, BL, BA); return (braccio = q);
}
/** l'alone e i raggi, dipinti una volta e poi solo girati: ogni fotogramma costa poco anche sul telefono */
const luci = new Map<string, Tela>();
function raggiera(tinta: string, punta: string, forte: boolean, raggi = false): Tela {
  const k = `${tinta}${forte}${raggi}`; let q = luci.get(k); if (q) return q; const [c, x] = tela(600, 600); q = c; x.translate(300, 300);
  if (!raggi) { x.fillStyle = alone(x, 0, 0, 300, vela(tinta, forte ? 0.5 : 0.42), vela(punta, 0.16), '#00000000'); x.fillRect(-300, -300, 600, 600); }
  else { const n = forte ? 14 : 9; for (let i = 0; i < n; i++) { x.rotate((Math.PI * 2) / n); const l = (forte ? 300 : 190) * (0.7 + 0.3 * Math.sin(i * 2.3)); x.fillStyle = sfuma(x, 0, -30, 0, -l, vela(tinta, forte ? 0.3 : 0.17), vela(punta, 0)); x.beginPath(); x.moveTo(-3, -24); x.lineTo(3, -24); x.lineTo(l * 0.075, -l); x.lineTo(-l * 0.075, -l); x.fill(); } }
  luci.set(k, q); return q;
}
function scintilla(tinta: string): Tela { const k = 's' + tinta; let q = luci.get(k); if (q) return q; const [c, x] = tela(24, 24); q = c; x.fillStyle = alone(x, 12, 12, 12, '#ffd890', vela(tinta, 0.7), vela(tinta, 0)); x.fillRect(0, 0, 24, 24); luci.set(k, q); return q; }
/** Segni nostri del cerchio, solo orientali (NO4): nuvola, onda, loto, sole con la criniera. */
const CRINIERA = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2, p = (r: number, d: number) => `${(Math.sin(a + d) * r).toFixed(1)} ${(-Math.cos(a + d) * r).toFixed(1)}`; return `M${p(10, -0.26)} Q${p(17, -0.2)} ${p(21, 0.32)} Q${p(14, 0.3)} ${p(10, 0.26)}`; }).join(' ');
const SEGNI = [
  'M-22 12 H20 Q28 8 23 0 Q22 -8 13 -7 Q8 -18 -3 -14 Q-12 -14 -13 -5 Q-24 -6 -24 4 Q-26 10 -22 12 M-12 6 Q-17 3 -13 -1 Q-7 -4 -4 1 Q-3 6 -8 6 M3 6 Q0 -4 8 -5 Q15 -3 13 3 Q10 6 8 2', // nuvola a riccioli
  'M-25 13 Q-13 12 -8 1 Q-3 -15 11 -14 Q23 -11 21 0 Q18 7 11 4 Q7 -1 12 -4 M-15 13 Q-4 11 1 1 Q3 -4 7 -6 M-4 13 Q3 11 6 7 M4 13 Q15 15 25 10', // onda che si arriccia
  'M0 12 Q-10 1 0 -17 Q10 1 0 12Z M-4 9 Q-17 4 -14 -11 Q-7 -8 -5 -3 M4 9 Q17 4 14 -11 Q7 -8 5 -3 M-7 11 Q-22 12 -25 -2 Q-19 -3 -14 0 M7 11 Q22 12 25 -2 Q19 -3 14 0 M-13 17 Q0 12 13 17', // loto
  'M0 -7.5 A7.5 7.5 0 1 0 0.1 -7.5Z M-3 2 Q0 5 3 2 M-3 -2 V-1.9 M3 -2 V-1.9 ' + CRINIERA, // sole con la criniera
];
const cerchi = new Map<string, Tela>();
function cerchio(tinta: string): Tela {
  let q = cerchi.get(tinta); if (q) return q; const [c, x] = tela(420, 420); q = c; x.translate(210, 210); const r = (v: number) => { const p = new Path2D(); p.arc(0, 0, v, 0, 7); return p; };
  brilla(x, r(204), tinta, 2.6, 0.9, '#ffe9b8'); brilla(x, r(148), tinta, 1.8, 0.75, '#ffe9b8'); for (let i = 0; i < 12; i++) { x.save(); x.rotate((i / 12) * Math.PI * 2); x.translate(0, -176); x.scale(1.12, 1.12); brilla(x, P(SEGNI[i % SEGNI.length]), tinta, 2.1, 1, '#fff2cc'); x.restore(); }
  for (let i = 0; i < 24; i++) { x.save(); x.rotate((i / 24) * Math.PI * 2); brilla(x, P(i % 2 ? 'M-17 -146 Q0 -112 17 -146' : 'M-19 -147 Q-19 -126 0 -112 Q19 -126 19 -147 M0 -143 V-126'), tinta, 1.5, i % 2 ? 0.45 : 0.65, '#ffe9b8'); x.restore(); } /* corona di petali di loto */
  cerchi.set(tinta, q); return q;
}

export type StatoRito = 'fermo' | 'batte' | 'si' | 'no' | 'sommo';
interface Scintilla { x: number; y: number; vx: number; vy: number; vita: number; dura: number; tipo: 'scintilla' | 'fiamma' | 'fumo' | 'brace'; g: number }
export interface Rito { tela: Tela; /** il pezzo da mostrare: arma = si corica sull'incudine */ metti(im: Tela | null, arma: boolean, piu: number, tinte: [string, string]): void; /** da: secondi già passati, per saltare il lampo */ vai(s: StatoRito, da?: number): void; ferma(): void; /** solo per le prove: porta il disegno a quel momento */ a(t: number): void }
export function rito(): Rito {
  const [q, x] = tela(4, 4); q.className = 'rito'; let im: Tela | null = null, arma = false, piu = 0, tinte = TINTE_REGNO.solenne, bordo: Tela | null = null, punti: [number, number][] = [], caldo: Tela | null = null;
  let stato: StatoRito = 'fermo', t = 0, prima = 0, giro = 0, volte: Scintilla[] = [], colpito = 0, w = 0, h = 0; const r = semina('rito');
  const occhio = new ResizeObserver(([e]) => { const k = Math.min(2, devicePixelRatio || 1), { width, height } = e.contentRect; if (width === w && height === h) return; w = width; h = height; requestAnimationFrame(() => { q.width = Math.round(w * k); q.height = Math.round(h * k); disegna(); }); }); occhio.observe(q);
  /** dove sta il pezzo in questo momento: sull'incudine, o sollevato nella luce */
  function posa() {
    const su = stato === 'si' || stato === 'sommo' ? dolce(t / 0.55) : 0, r0 = im ? im.height / im.width : 1, alto = stato === 'sommo' ? 196 : 176; const l0 = arma ? 212 : 118, disteso = arma ? { a: -Math.PI / 2, y: BASE - 13, s: l0 / Math.max(1, im?.height ?? 1) } : { a: 0, y: BASE - 52, s: l0 / Math.max(1, im?.height ?? 1, (im?.width ?? 1)) };
    const dritto = { a: arma ? Math.PI * 0.12 : 0, y: 118, s: (r0 > 1.4 ? alto : alto * 0.8) / Math.max(1, im?.height ?? 1, im?.width ?? 1) }, m = (a: number, b: number) => a + (b - a) * su, onda = su * Math.sin(t * 1.7) * 2.5; let dy = 0, storto = 0;
    if (stato === 'batte') { const d = Math.min(...COLPI.map((c) => (t >= c ? t - c : 9))); if (d < 0.16) { dy = 5 * (1 - d / 0.16); storto = 0.02 * (1 - d / 0.16); } } if (stato === 'no') { storto = 0.05 * dolce(t / 0.3); dy = 3 * dolce(t / 0.3); }
    return { cx: m(CX, 400), cy: m(disteso.y, dritto.y) + dy + onda, a: m(disteso.a, dritto.a) + storto, s: m(disteso.s, dritto.s), piatto: arma ? m(0.82, 1) : 1, su };
  }
  const nasce = (n: number, f: () => Scintilla) => { for (let i = 0; i < n; i++) volte.push(f()); };
  function passo(dt: number) {
    const da = t; t += dt; if (stato === 'batte') for (const c of COLPI) if (da < c && t >= c) { colpito = 1; nasce(30, () => { const a = -Math.PI * (0.06 + r() * 0.88), v = 150 + r() * 380; return { x: CX - 6 + r() * 12, y: BASE - 24, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vita: 0, dura: 0.3 + r() * 0.6, tipo: 'scintilla', g: 1 + r() * 1.7 }; }); }
    colpito = Math.max(0, colpito - dt * 5); const p = posa(), bordoA = () => { const [a, b] = punti[Math.floor(r() * punti.length)] ?? [0.5, 0.5], X = (a - 0.5) * im!.width * p.s * p.piatto, Y = (b - 0.5) * im!.height * p.s; return [p.cx + X * Math.cos(p.a) - Y * Math.sin(p.a), p.cy + X * Math.sin(p.a) + Y * Math.cos(p.a)]; };
    if (im && stato === 'sommo' && t > 0.12) { nasce(+(r() < dt * 75) + +(r() < dt * 45), () => { const [a, b] = bordoA(); return { x: a, y: b, vx: (r() - 0.5) * 8, vy: -14 - r() * 22, vita: 0, dura: 0.45 + r() * 0.45, tipo: 'fiamma', g: 0.4 + r() * 0.55 }; }); nasce(+(r() < dt * 9), () => ({ x: 270 + r() * 260, y: 250, vx: (r() - 0.5) * 20, vy: -40 - r() * 60, vita: 0, dura: 1.4 + r() * 1.4, tipo: 'brace', g: 1 + r() * 1.3 })); }
    if (im && stato === 'si' && t < 1.4) nasce(+(r() < dt * 26), () => { const [a, b] = bordoA(); return { x: a, y: b, vx: (r() - 0.5) * 26, vy: -30 - r() * 50, vita: 0, dura: 0.6 + r() * 0.7, tipo: 'brace', g: 1 + r() * 1.2 }; });
    if (im && stato === 'no' && t < 1.1) nasce(+(r() < dt * 26), () => ({ x: p.cx + (r() - 0.5) * 130, y: p.cy - 6, vx: (r() - 0.5) * 24, vy: -28 - r() * 40, vita: 0, dura: 1 + r() * 0.8, tipo: 'fumo', g: 13 + r() * 15 }));
    volte = volte.filter((s) => { s.vita += dt; s.x += s.vx * dt; s.y += s.vy * dt; if (s.tipo === 'scintilla') { s.vy += 760 * dt; if (s.y > BASE + 96) return false; } else if (s.tipo !== 'fiamma') s.vx *= 1 - dt * 0.8; return s.vita < s.dura; });
  }
  function disegna() {
    if (!w || !h) return; const k = Math.max(q.width / L, q.height / H); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, q.width, q.height); x.setTransform(k, 0, 0, k, (q.width - L * k) / 2, (q.height - H * k) / 2); if (!im) return; x.imageSmoothingQuality = 'high';
    const p = posa(), forte = stato === 'sommo', luce = stato === 'si' || forte ? dolce(t / 0.4) : 0, [tinta, punta] = forte ? tinte : ['#ffb84a', '#ff7a1e'];
    // il silenzio: tutto si fa buio e resta solo il pezzo rovente
    const buio = stato === 'batte' ? 0.5 * dolce((t - SILENZIO) / 0.3) : forte ? 0.62 * luce : stato === 'si' ? 0.36 * luce : stato === 'no' ? 0.3 : 0; if (buio) { x.fillStyle = `rgba(6,3,8,${buio})`; x.fillRect(0, 0, L, H); }
    if (luce) { x.save(); x.translate(p.cx, p.cy); x.globalCompositeOperation = 'lighter'; x.globalAlpha = luce; const g = raggiera(tinta, punta, forte); x.drawImage(g, -220, -220, 440, 440); x.rotate(t * 0.12); x.drawImage(raggiera(tinta, punta, forte, true), -300, -300, 600, 600); x.restore(); }
    if (forte) { const c = cerchio(tinta), a = dolce((t - 0.15) / 0.6), l = 236 + (1 - a) * 90; x.save(); x.globalAlpha = a * (0.82 + 0.18 * Math.sin(t * 2.4)); x.globalCompositeOperation = 'lighter'; x.translate(p.cx, 122); x.rotate(t * 0.16); x.drawImage(c, -l / 2, -l / 2, l, l); x.restore(); }
    for (const s of volte) if (s.tipo === 'fiamma') fiamma(s, tinta, punta);
    x.save(); x.translate(p.cx, p.cy); if (p.su < 0.4) { x.fillStyle = `rgba(0,0,0,${0.55 * (1 - p.su * 2.5)})`; x.beginPath(); x.ellipse(0, BASE - p.cy + 1, arma ? 104 : 54, 6, 0, 0, 7); x.fill(); } x.rotate(p.a); x.scale(p.s * p.piatto, p.s); const iw = im.width, ih = im.height;
    const acceso = forte ? 0.8 + 0.2 * Math.sin(t * 3.1) : stato === 'si' ? luce * (1 - 0.45 * dolce((t - 1) / 1.2)) : piu >= 7 ? 0.55 : 0; if (acceso && bordo) { x.globalAlpha = acceso; x.globalCompositeOperation = 'lighter'; x.drawImage(bordo, -bordo.width / 2, -bordo.height / 2); if (forte) { x.globalAlpha = acceso * 0.35; x.drawImage(bordo, -bordo.width / 2, -bordo.height / 2); } x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
    x.drawImage(im, -iw / 2, -ih / 2);
    // rovente dove il martello batte; dopo l'esito si raffredda
    const fuoco = stato === 'batte' ? stringi(0.12 + COLPI.filter((c) => t >= c).length * 0.24 + colpito * 0.2) : stato === 'si' || forte ? 0.8 * (1 - dolce(t / 0.7)) : stato === 'no' ? 0.7 * (1 - dolce(t / 0.5)) : 0; if (fuoco && caldo) { x.globalAlpha = fuoco; x.globalCompositeOperation = 'lighter'; x.drawImage(caldo, -iw / 2, -ih / 2); x.globalCompositeOperation = 'source-over'; }
    if (stato === 'no' && caldo) { x.globalAlpha = 0.5 * dolce(t / 0.4); x.globalCompositeOperation = 'source-over'; x.filter = 'brightness(0)'; x.drawImage(im, -iw / 2, -ih / 2); x.filter = 'none'; } x.restore();
    if (stato === 'batte') { const v = [...COLPI].reverse().find((c) => t >= c), poi = COLPI.find((c) => t < c); let alza: number; // scende veloce, rimbalza, risale con calma
      if (poi === undefined) alza = dolce((t - COLPI[2]) / 0.34) * 1.5; else { const da = v ?? -0.2, f = (t - da) / (poi - da); alza = f < 0.62 ? dolce(f / 0.62) : 1 - ((f - 0.62) / 0.38) ** 2.4; }
      const m = martello(), s = 0.94; x.save(); x.globalAlpha = poi === undefined ? 1 - dolce((t - COLPI[2] - 0.12) / 0.26) : dolce(t / 0.12); x.translate(CX + (BL - 40) * s, BASE + 4 - 78 * s + 58 * s); x.rotate(alza * 0.29); x.shadowColor = '#000000b0'; x.shadowBlur = 10 * scalaDi(x); x.shadowOffsetY = 6 * scalaDi(x); x.drawImage(m, -BL * s, -78 * s, BL * s, BA * s); x.restore(); }
    if (colpito > 0) { x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = alone(x, CX, BASE - 22, 90 * (1.4 - colpito * 0.5), vela('#fff0c8', colpito * 0.95), vela('#ff9a2a', colpito * 0.6), '#00000000'); x.fillRect(CX - 140, BASE - 160, 280, 280); x.restore(); }
    for (const s of volte) if (s.tipo !== 'fiamma') altra(s, forte ? punta : '#ff8a2a'); else if (s.vita < s.dura * 0.5 && s.g < 0.62) fiamma(s, tinta, punta); // qualcuna passa davanti
    if (luce && t < 0.7) { x.save(); x.globalCompositeOperation = 'lighter'; const a = (1 - t / 0.7) ** 2; x.fillStyle = alone(x, p.cx, p.cy, 420, vela('#fff2d0', a), vela(tinta, a * 0.7), '#00000000'); x.fillRect(0, 0, L, H); x.strokeStyle = vela(tinta, a); x.lineWidth = 7 * a; x.beginPath(); x.arc(p.cx, p.cy, 40 + t * 460, 0, 7); x.stroke(); x.restore(); }
  }
  function fiamma(s: Scintilla, a: string, b: string) { const f = s.vita / s.dura, l = 26 * s.g * (1 + f * 0.6), al = Math.sin(Math.PI * Math.min(1, f * 1.15 + 0.12)); if (al <= 0) return; x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = al * 0.62; x.translate(s.x, s.y); x.scale(1 - f * 0.45, 1); x.drawImage(lingua(a, b), -l * 0.5, -l * 1.5, l, l * 1.8); x.restore(); }
  function altra(s: Scintilla, tinta: string) {
    const f = s.vita / s.dura; x.save();
    if (s.tipo === 'fumo') { const g = s.g * (1 + f * 1.9); x.globalAlpha = 0.42 * (1 - f) * Math.min(1, f * 6); x.fillStyle = alone(x, s.x, s.y, g, '#8d857e', '#5a524c80', '#3a343000'); x.fillRect(s.x - g, s.y - g, g * 2, g * 2); }
    else if (s.tipo === 'scintilla') { x.globalCompositeOperation = 'lighter'; x.lineCap = 'round'; for (const [c, g] of [['#ff6a1a', 2.4], ['#ffd890', 1]] as const) { x.strokeStyle = vela(c, 1 - f * f); x.lineWidth = s.g * g; x.beginPath(); x.moveTo(s.x, s.y); x.lineTo(s.x - s.vx * 0.026, s.y - s.vy * 0.026); x.stroke(); } }
    else { x.globalCompositeOperation = 'lighter'; const g = s.g * 3.2; x.globalAlpha = 1 - f; x.drawImage(scintilla(tinta), s.x - g, s.y - g, g * 2, g * 2); } x.restore();
  }
  const vivo = () => stato === 'batte' || stato === 'sommo' || (stato === 'si' && t < 3) || (stato === 'no' && t < 3) || volte.length > 0;
  const batti = (ora: number) => { giro = 0; if (!q.isConnected) return; if (stato === 'sommo' && t > 2.5 && ora - prima < 30) { giro = requestAnimationFrame(batti); return; } /* finita la festa bastano 30 fotogrammi al secondo */ passo(Math.min(0.05, Math.max(0, (ora - prima) / 1000))); prima = ora; disegna(); if (vivo()) giro = requestAnimationFrame(batti); };
  const parti = () => { if (!giro) { prima = performance.now(); giro = requestAnimationFrame(batti); } };
  return {
    tela: q, metti(n, a, p, tt) { im = n; arma = a; piu = p; tinte = tt; volte = []; if (!n) { bordo = caldo = null; return disegna(); } bordo = bordoAcceso(n, p >= 9 ? tt[0] : '#ffb84a', p >= 9 ? 15 : 9); punti = contorno(n); const [c, y] = tela(n.width, n.height); y.drawImage(n, 0, 0); y.globalCompositeOperation = 'source-atop'; y.fillStyle = '#5a1604'; y.fillRect(0, 0, c.width, c.height); y.fillStyle = arma ? sfuma(y, 0, 0, 0, c.height, '#ff7a1e', '#ffb040', '#ff7a1e', '#5a1604', '#200800') : alone(y, c.width / 2, c.height / 2, c.height * 0.6, '#ffa83a', '#c8440e', '#3a0e02'); y.fillRect(0, 0, c.width, c.height); caldo = c; disegna(); },
    vai(s, da = 0) { stato = s; t = da; volte = []; if (s === 'fermo') return disegna(); parti(); }, ferma() { cancelAnimationFrame(giro); giro = 0; }, a(v) { cancelAnimationFrame(giro); giro = 0; volte = []; t = 0; while (t < v) passo(1 / 60); disegna(); },
  };
}
