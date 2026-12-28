// Le cose delle missioni nel mondo (docs/35, punto 5): galline, casse, tracce, il carro, i soldati. Il corpo lo disegna la parte A; qui c'è il segno che le fa trovare da lontano: un medaglione con la figura della cosa, sopra il suo nome.
// Il nome lo scrive scritte.ts. Il segno non copre mai la cosa né chi gioca.
import { COSE } from '@vaelora/shared';
import type { VistaMondo } from '../contratti.ts';
import { sopraTesta } from './altezze.ts';
import type { Contesto } from './contesto.ts';
import { copia, el } from './dom.ts';
import { alone, sfuma, tela, volume, type C2, type Tela } from './pennello.ts';
import { BRONZO, CHIARO, CUPO, incidi, M } from './ritratti.ts';

const P = (d: string) => new Path2D(d), NERO = M('#c4bcd8', '#5c5474', '#1c1828'), ROSSO = M('#ff9a78', '#c8341e', '#480a06'), OSSO = M('#fffaf0', '#c8bca4', '#5a4e3c'), PIETRA = M('#d8d4cc', '#7c7870', '#2c2824'), LUCE = M('#fff6c0', '#ffb43a', '#a84a0c'), VIOLA = M('#f0dcff', '#9a5af0', '#2a0c5a'), PAGLIA = M('#ffe9a8', '#c89a48', '#5e3c12');
type Riq = [number, number, number, number]; const v = (x: C2, d: string, m: Parameters<typeof volume>[2], r: Riq, bordo = 2, lucido = 0.35) => volume(x, P(d), m, r, { bordo, lucido });
/** disegni in un quadrato di 100 */
const LANTERNA = (x: C2, accesa: boolean) => { v(x, 'M36 22 Q50 -2 64 22', M('#e8c060', '#8a5a18', '#2a1804'), [36, 4, 28, 18], 2.4); v(x, 'M30 24 L50 12 L70 24 Z', CUPO, [30, 12, 40, 12]); if (accesa) { x.shadowColor = '#bfe8ff'; x.shadowBlur = 18; } v(x, 'M33 26 H67 L71 78 H29Z', accesa ? M('#ffffff', '#bfe6ff', '#4a86b8') : M('#7a746c', '#3c3834', '#181614'), [29, 26, 42, 52], 2.2, 0.8); x.shadowBlur = 0; if (accesa) v(x, 'M50 34 Q62 52 57 64 Q50 72 43 64 Q38 52 50 34Z', M('#ffffff', '#8fd4ff', '#2a78c0'), [38, 34, 24, 36], 1.2, 0.9); incidi(x, 'M42 26 L40 78 M58 26 L60 78', 2.2); v(x, 'M26 78 H74 L78 92 H22Z', CUPO, [22, 78, 56, 14]); };
const LASTRA = (x: C2) => { v(x, 'M22 92 V34 Q24 8 50 7 Q76 8 78 34 V92Z', PIETRA, [22, 7, 56, 85], 2.6); incidi(x, 'M34 40 H66 M34 52 H66 M40 64 H60', 3); v(x, 'M12 90 H88 V97 H12Z', CUPO, [12, 90, 76, 7]); };
const FIGURE: Record<string, (x: C2) => void> = {
  traccia_cinghiale: (x) => { for (const [a, b, g] of [[36, 64, -0.2], [66, 34, 0.15]] as const) { x.save(); x.translate(a, b); x.rotate(g); v(x, 'M-2 -24 Q-16 -14 -14 10 Q-10 18 -2 12Z', CUPO, [-16, -24, 14, 42], 1.8); v(x, 'M2 -24 Q16 -14 14 10 Q10 18 2 12Z', CUPO, [2, -24, 14, 42], 1.8); x.restore(); } },
  biglietto_misure: (x) => { v(x, 'M16 18 L78 12 L86 80 L24 90Z', OSSO, [16, 12, 70, 78]); x.strokeStyle = '#7a2a14'; x.lineWidth = 3.2; x.stroke(P('M30 34 L68 30 L73 68 L35 73Z M50 32 L52 50 M33 54 L71 50')); incidi(x, 'M40 80 L62 78', 2.2); },
  manichino_orto: (x) => FIGURE.manichino!(x), manichino_vestito: (x) => { FIGURE.manichino!(x); v(x, 'M36 34 Q50 42 64 34 L84 84 Q50 94 16 84Z', M('#9a7ad0', '#4a2c78', '#1a0c30'), [16, 34, 68, 58], 2.4); incidi(x, 'M50 42 V90', 2.6); for (const y of [50, 62, 74]) { x.fillStyle = '#ffd98a'; x.beginPath(); x.arc(56, y, 3, 0, 7); x.fill(); } },
  posto_lanterna: (x) => LANTERNA(x, false), indizio_lanterna: (x) => LANTERNA(x, true), posto_lastra: LASTRA, biglietto_paga: (x) => { LASTRA(x); for (const [a, b] of [[36, 82], [52, 86], [66, 80]] as const) v(x, `M${a} ${b - 9} A9 9 0 1 0 ${a + 0.1} ${b - 9}Z`, LUCE, [a - 9, b - 9, 18, 18], 1.6, 0.9); },
  biglietto_registro: (x) => { v(x, 'M8 24 Q30 14 50 26 Q70 14 92 24 V82 Q70 72 50 84 Q30 72 8 82Z', OSSO, [8, 14, 84, 70], 2.6); incidi(x, 'M50 26 V84 M18 36 L40 36 M18 47 L40 47 M18 58 L40 58 M60 36 L82 36 M60 47 L82 47 M60 58 L74 58', 2.4); },
  gallina_nera: (x) => { v(x, 'M22 40 Q30 62 48 62 L70 58 Q88 50 84 26 Q94 44 88 62 Q80 84 54 84 Q28 82 24 56Z', NERO, [22, 26, 70, 58]); v(x, 'M24 56 Q16 44 20 30 Q26 18 38 22 Q48 28 44 46 Q42 60 30 62Z', NERO, [16, 18, 32, 44]); v(x, 'M22 24 Q20 12 28 16 Q30 8 36 14 Q42 12 40 24 Q32 18 22 24Z', ROSSO, [20, 8, 22, 16], 1.5); v(x, 'M18 32 L6 38 L19 42Z', LUCE, [6, 32, 13, 10], 1.4); v(x, 'M20 43 Q16 54 23 56 Q28 52 25 44Z', ROSSO, [16, 43, 12, 13], 1.2); x.fillStyle = '#fff'; x.beginPath(); x.arc(29, 32, 3.4, 0, 7); x.fill(); x.fillStyle = '#000'; x.beginPath(); x.arc(28.4, 32, 1.7, 0, 7); x.fill(); incidi(x, 'M44 60 Q58 74 76 62', 2); x.strokeStyle = '#e09a2a'; x.lineWidth = 3.4; x.stroke(P('M46 84 V95 M40 95 H52 M60 84 V95 M54 95 H66')); },
  manichino: (x) => { v(x, 'M46 60 H54 V97 H46Z', CUPO, [46, 60, 8, 37]); v(x, 'M10 38 H90 V47 H10Z', CUPO, [10, 38, 80, 9]); v(x, 'M34 34 Q50 28 66 34 L63 72 Q50 79 37 72Z', PAGLIA, [34, 28, 32, 50]); v(x, 'M50 6 A13 14 0 1 0 50.1 6Z', PAGLIA, [37, 6, 26, 28]); incidi(x, 'M35 46 Q50 52 65 46 M36 60 Q50 66 64 60 M40 24 Q50 29 60 24', 2.4); },
  cassa: (x) => { v(x, 'M12 34 L50 20 L88 34 V78 L50 94 L12 78Z', PAGLIA, [12, 20, 76, 74]); v(x, 'M12 34 L50 49 V94 L12 78Z', CUPO, [12, 34, 38, 60]); incidi(x, 'M12 34 L50 49 L88 34 M50 49 V94 M12 56 L50 71 L88 56 M30 27 L68 42', 2.6); v(x, 'M60 60 L78 53 V66 L60 73Z', ROSSO, [60, 53, 18, 20], 1.3); },
  ceppo: (x) => { const NERO_B = M('#6e645c', '#262020', '#080605'), arde = (n: number) => { x.shadowColor = '#ff2a10'; x.shadowBlur = n; };
    /* un tronco solo: radici larghe, un ramo mozzo, in cima schegge dove si è spezzato */ v(x, 'M4 94 Q20 84 23 62 L22 44 L8 34 L11 26 L23 32 L23 14 L31 26 L36 4 L44 24 L50 16 L56 30 L64 10 L69 28 L78 20 L77 62 Q80 84 96 94 L74 90 L64 96 L50 91 L36 96 L26 90Z', NERO_B, [4, 4, 92, 92], 2.8, 0.45);
    incidi(x, 'M30 36 L32 60 L26 80 M70 36 L69 58 L75 80 M38 78 L36 90 M62 78 L64 90', 2.4);
    /* la spaccatura e, dentro, il cuore rosso */ arde(14); x.fillStyle = '#5a0805'; x.fill(P('M44 24 L50 16 L56 30 L55 42 Q68 50 62 66 L53 80 L49 90 L46 78 L37 66 Q33 50 46 42Z')); v(x, 'M51 42 Q67 54 63 67 Q58 80 49 81 Q36 77 37 63 Q39 51 51 42Z', M('#ffc890', '#ff3018', '#8a0806'), [36, 42, 30, 39], 1.6, 0.7); incidi(x, 'M50 53 Q57 60 55 68 Q51 74 46 70 Q42 63 50 53', 1.8); x.strokeStyle = '#ff5a30'; x.lineWidth = 3; x.stroke(P('M51 24 L48 34 L52 45')); x.shadowBlur = 0; },
  resina: (x) => { v(x, 'M50 8 Q78 46 74 66 Q70 90 50 90 Q30 90 26 66 Q22 46 50 8Z', LUCE, [22, 8, 56, 82], 2.4, 0.9); x.fillStyle = '#fffbe0c0'; x.fill(P('M40 52 Q34 64 40 74 Q32 72 33 62Z')); },
  traccia: (x) => { for (const [a, b, g] of [[34, 62, -0.25], [66, 34, 0.1]] as const) { x.save(); x.translate(a, b); x.rotate(g); v(x, 'M0 -26 Q13 -25 11 -7 Q10 2 0 3 Q-10 2 -11 -7 Q-13 -25 0 -26Z', CUPO, [-13, -26, 26, 29], 1.8); v(x, 'M0 7 Q9 7 8 16 Q7 24 0 24 Q-7 24 -8 16 Q-9 7 0 7Z', CUPO, [-9, 7, 18, 17], 1.8); x.restore(); } },
  bastone: (x) => { v(x, 'M44 96 L50 34 Q48 12 64 10 Q80 12 76 28 Q72 36 65 31 Q70 22 63 21 Q56 24 58 38 L52 96Z', PAGLIA, [44, 10, 36, 86]); v(x, 'M46 50 L58 52 L56 60 L45 57Z', ROSSO, [45, 50, 13, 10], 1.2); },
  biglietto: (x) => { v(x, 'M22 16 L74 10 L82 84 L30 92Z', OSSO, [22, 10, 60, 82]); incidi(x, 'M34 34 L68 30 M36 46 L72 42 M37 58 L73 54 M39 70 L60 67', 2.6); v(x, 'M50 5 A7 7 0 1 0 50.1 5Z', ROSSO, [43, 5, 14, 14], 1.3, 0.8); },
  indizio: (x) => { v(x, 'M64 62 L72 55 L93 80 Q93 91 82 90Z', CUPO, [62, 55, 31, 36]); v(x, 'M42 8 A33 33 0 1 0 42.1 8Z M42 18 A23 23 0 1 1 41.9 18Z', BRONZO, [9, 8, 66, 66]); x.fillStyle = '#bfe8ff50'; x.beginPath(); x.arc(42, 41, 23, 0, 7); x.fill(); x.fillStyle = '#ffffffb0'; x.fill(P('M27 32 Q32 22 44 22 Q34 27 30 37Z')); },
  porta_antica: (x) => { v(x, 'M12 94 V38 Q14 8 50 6 Q86 8 88 38 V94Z', PIETRA, [12, 6, 76, 88]); x.fillStyle = '#0c0a10'; x.fill(P('M24 94 V42 Q26 20 50 18 Q74 20 76 42 V94Z')); v(x, 'M50 26 A11 11 0 1 0 50.1 26Z', VIOLA, [39, 26, 22, 22], 1.4, 0.8); incidi(x, 'M50 52 V94 M30 60 V94 M70 60 V94', 2); },
  cerchio_ombra: (x) => { for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, b = 50 + Math.cos(a) * 38, c = 58 + Math.sin(a) * 26; v(x, `M${b - 6} ${c + 9} L${b - 5} ${c - 12} L${b} ${c - 17} L${b + 5} ${c - 12} L${b + 6} ${c + 9}Z`, PIETRA, [b - 6, c - 17, 12, 26], 1.5); } v(x, 'M56 34 A18 18 0 1 0 60 66 A22 22 0 0 1 56 34Z', VIOLA, [34, 34, 28, 34], 1.6, 0.8); },
  carro: (x) => { v(x, 'M10 40 Q12 12 48 12 Q84 12 86 40 V58 H10Z', OSSO, [10, 12, 76, 46]); v(x, 'M6 54 H92 L86 72 H12Z', CUPO, [6, 54, 86, 18]); incidi(x, 'M34 14 V54 M60 14 V54', 2.2); for (const a of [28, 70]) { v(x, `M${a} 60 A17 17 0 1 0 ${a + 0.1} 60Z M${a} 67 A10 10 0 1 1 ${a - 0.1} 67Z`, BRONZO, [a - 17, 60, 34, 34]); incidi(x, `M${a} 62 V92 M${a - 15} 77 H${a + 15}`, 2.4); } },
  soldato_borgo: (x) => { v(x, 'M50 6 Q84 20 84 22 Q86 66 50 94 Q14 66 16 22 Q16 20 50 6Z', M('#9ac0ff', '#2a56a8', '#0a1c44'), [14, 6, 72, 88], 2.6); v(x, 'M46 22 H54 V74 L50 82 L46 74Z', CHIARO, [46, 22, 8, 60], 1.5, 0.7); v(x, 'M30 36 H70 V44 H30Z', CHIARO, [30, 36, 40, 8], 1.5, 0.7); },
};
/** di chi è alleato l'anello è azzurro, di chi si tocca è d'oro */ const AMICI = new Set(['soldato_borgo', 'carro']);
const fatte = new Map<string, Tela>();
export function iconaCosa(id: string): Tela {
  let q = fatte.get(id); if (q) return q; const [c, x] = tela(132, 132), k = 1.32, amico = AMICI.has(id); q = c; q.className = 'ic'; x.scale(k, k);
  x.fillStyle = '#120a05e8'; x.beginPath(); x.arc(50, 50, 48, 0, 7); x.fill(); x.fillStyle = alone(x, 40, 34, 60, amico ? '#4a78b8' : '#7a5a2a', amico ? '#1c3460' : '#3a2610', '#140c06'); x.beginPath(); x.arc(50, 50, 43, 0, 7); x.fill();
  x.strokeStyle = sfuma(x, 0, 4, 0, 96, amico ? '#d8f0ff' : '#fff0b8', amico ? '#5aa8e8' : '#e0a030', amico ? '#1a4a80' : '#7a4a10'); x.lineWidth = 5; x.beginPath(); x.arc(50, 50, 44, 0, 7); x.stroke();
  x.save(); x.translate(50, 50); x.scale(0.68, 0.68); x.translate(-50, -50); x.lineJoin = x.lineCap = 'round'; FIGURE[id]?.(x); x.restore(); fatte.set(id, q); return q;
}

/** quanto è grande, in unità; sotto quanto non scende mai, in pixel; da che distanza rimpicciolisce; oltre quanti metri non si vede */ const LATO = 46, MINIMO = 26, INTERO = 12, VISTA = 90, /** spazio fra il segno e quello che ha sotto */ ARIA = 3;
/** quanto è grande adesso, in pixel */ const grande = (lato: number, distanza: number) => Math.max(MINIMO / lato, Math.min(1, INTERO / distanza));
const FOGLIO = `
.segni-cose{position:absolute;inset:0;overflow:hidden;pointer-events:none}.segno-c{position:absolute;left:0;top:0;width:${LATO}u;height:${LATO}u;transform-origin:50% 100%;visibility:hidden}.segno-c .ic{width:100%;height:100%;display:block;filter:drop-shadow(0 2u 5u #000c)}
.segno-c.tocca .ic{animation:segno-c 1.8s ease-in-out infinite}.segno-c.presso .ic{filter:drop-shadow(0 0 6u #ffd35a) drop-shadow(0 0 14u #ffb020)}@keyframes segno-c{50%{transform:translateY(-5u)}}@media(prefers-reduced-motion:reduce){.segno-c .ic{animation:none!important}}.con-finestra .segni-cose{display:none}`;
export function creaSegniCose(cx: Contesto) {
  if (!document.getElementById('stile-segni-cose')) { const s = document.createElement('style'); s.id = 'stile-segni-cose'; s.textContent = FOGLIO.replace(/(-?\d*\.?\d+)u\b/g, 'calc($1*var(--u))'); document.head.append(s); }
  const suolo = el('div', 'segni-cose'), segni = new Map<number, HTMLElement>(); cx.radice.prepend(suolo);
  return { /** cima: dove è finito il nome, se si legge */ aggiorna(w: VistaMondo, pieni: DOMRect[], cima: (id: number) => readonly number[] | undefined, copreNomi: (id: number, x: number, y: number, g: number, margine?: number) => boolean) {
    /* chi gioca, dai piedi alla testa: un segno senza nome che gli cade addosso aspetta */ const giu = w.sulloSchermo(cx.arch.io, 0), su = w.sulloSchermo(cx.arch.io, 2), alto = giu && su ? giu.y - su.y : 0;
    for (const [id, n] of segni) if (!cx.arch.enti.has(id)) { n.remove(); segni.delete(id); }
    for (const [id, e] of cx.arch.enti) {
      const k = e.e.modello; if (e.e.tipo !== 'png' || !Object.hasOwn(FIGURE, k)) continue; let n = segni.get(id); if (!n) { n = el('div', 'segno-c' + (COSE[k] && !COSE[k].guarda ? ' tocca' : ''), copia(iconaCosa(k))); segni.set(id, n); suolo.append(n); }
      const p = w.sulloSchermo(id, sopraTesta(e.e)), lato = LATO * cx.u; if (!p || p.distanza > VISTA) { n.style.visibility = 'hidden'; continue; } const c = cima(id), s = grande(lato, p.distanza), g = lato * s, aria = ARIA * cx.u;
      /* sopra il nome; se lì c'è il nome di un altro, accanto al suo */ const posti: [number, number][] = c ? [[c[0]! + c[2]! / 2, c[1]! - aria - g], [c[0]! + c[2]! + aria + g / 2, c[1]! + c[3]! / 2 - g / 2], [c[0]! - aria - g / 2, c[1]! + c[3]! / 2 - g / 2]] : [[p.x, p.y - aria - g]];
      const quale = posti.findIndex(([x, b], i) => !copreNomi(id, x - g / 2, b, g, !i && n.dataset.lato ? 6 : -2)), [x, b] = posti[Math.max(0, quale)]!, a = x - g / 2; if (quale > 0) n.dataset.lato = '1'; else delete n.dataset.lato;
      const addosso = !c && !!su && Math.abs(x - su.x) < g / 2 + alto * 0.22 && b < giu!.y && b + g > su.y - alto * 0.2, coperto = addosso || quale < 0 || pieni.some((r) => a < r.right && a + g > r.x && b < r.bottom && b + g > r.y); n.style.visibility = coperto ? 'hidden' : 'visible'; n.style.transform = `translate(${Math.round(x - lato / 2)}px,${Math.round(b - (lato - g))}px) scale(${s.toFixed(2)})`; n.classList.toggle('presso', !!COSE[k] && !COSE[k].guarda && Math.hypot(e.x - w.io.x, e.z - w.io.z) < 4);
    }
  } };
}
