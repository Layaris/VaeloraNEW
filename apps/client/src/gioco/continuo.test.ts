// Il movimento sullo schermo è continuo: nessun gradino fra un aggiornamento e l'altro, nessuno sbalzo quando la rete balla. La partita intera la misura tools/b/fluidita-lotta.mjs.
import { describe, expect, it } from 'vitest';
import { Fermo, Morbido, Orologio, Traccia, passoAvanti } from './continuo.ts';

const caso = (seme: number) => () => (seme = (seme * 16807) % 2147483647) / 2147483647;
/** la molla finale del corpo (45 al secondo) sta sempre indietro di questi secondi: il posto vero si guarda lì */ const MOLLA = 2 / 45;
/** una bestia vera: corre, frena, sta ferma, riparte di lato. Le righe partono solo se cambia qualcosa, arrotondate come nei messaggi */
function mostra({ fps = 60, balla = 0, ritardo = 0.03, seme = 5, ferma = 1.5 } = {}) {
  const tra = caso(seme), dove = (t: number) => { const c = Math.floor(t / 2.5), k = t - c * 2.5, s = 5.5 * Math.min(k, ferma), a = c * 0.9; return { s, a, c }; }; let base = [{ x: 0, z: 0 }]; for (let i = 0; i < 20; i++) base.push({ x: base[i]!.x + Math.sin(i * 0.9) * 5.5 * ferma, z: base[i]!.z + Math.cos(i * 0.9) * 5.5 * ferma });
  const vera = (t: number) => { const { s, a, c } = dove(Math.max(0, t)); return { x: base[c]!.x + Math.sin(a) * s, z: base[c]!.z + Math.cos(a) * s, dir: Math.atan2(Math.sin(a), Math.cos(a)) }; };
  const tr = new Traccia(), or = new Orologio(), posta: { t: number; ora: number; r: { x: number; z: number; dir: number } | null }[] = []; let ultimo = '', arrivo = 0, ultima = -1; for (let n = 0; n < 12 / 0.05; n++) { const ora = n * 0.05, q = vera(ora), r = { x: Math.round(q.x * 64) / 64, z: Math.round(q.z * 64) / 64, dir: q.dir }, k = JSON.stringify(r); arrivo = Math.max(arrivo, ora + ritardo + tra() * balla); posta.push({ t: arrivo, ora, r: k === ultimo ? null : r }); ultimo = k; }
  const vel: number[] = [], acc: number[] = []; let prima: { x: number; z: number } | null = null, vp: [number, number] | null = null, peggio = 0, dt = 1 / fps;
  for (let t = 0; t < 11.5; t += dt) { while (posta.length && posta[0]!.t <= t) { const p = posta.shift()!; or.riceve(t, p.ora); ultima = p.ora; if (p.r) tr.metti(p.ora, p.r.x, p.r.z, p.r.dir, vera(0)); } if (tr.vuota) continue; const vista = or.avanza(dt, t); tr.guarda(vista, dt, ultima); const v: [number, number] | null = prima && [(tr.x - prima.x) / dt, (tr.z - prima.z) / dt]; if (t > 1 && v && vp) { vel.push(Math.hypot(...v)); acc.push(Math.hypot(v[0] - vp[0], v[1] - vp[1]) * dt * 100); const q = vera(vista - MOLLA); peggio = Math.max(peggio, Math.hypot(q.x - tr.x, q.z - tr.z)); } prima = { x: tr.x, z: tr.z }; vp = v; }
  return { massima: Math.max(...vel), scatto: Math.max(...acc), peggio };
}
describe('chi si vede muoversi', () => {
  it('senza rete che balla: corsa, frenata e ripartenza senza gradini, mai oltre il posto vero', () => { for (const fps of [30, 60, 144]) { const m = mostra({ fps }); expect(m.massima).toBeLessThan(6.6); expect(m.scatto).toBeLessThan(fps < 60 ? 13 : 5); expect(m.peggio).toBeLessThan(0.22); } });
  it('con 20 e 40 ms di arrivi irregolari resta continuo', () => { for (const balla of [0.02, 0.04]) for (const seme of [3, 8, 21]) { const m = mostra({ balla, seme, ritardo: 0.06 }); expect(m.massima).toBeLessThan(8); expect(m.scatto).toBeLessThan(6); } });
  it('chi si ferma si ferma dove dice il server e la sua velocità torna zero', () => { const t = new Traccia(); for (let i = 0; i <= 10; i++) t.metti(i * 0.05, i * 0.3, 0, 0, { x: 0, z: 0, dir: 0 }); for (let v = 0.4; v < 2; v += 0.016) t.guarda(v, 0.016, v + 0.1); expect(t.x).toBeCloseTo(3); expect(t.v).toBe(0); });
  it('le righe rade della folla non fanno fermate', () => { const t = new Traccia(), x: number[] = []; let n = 0; for (let v = -0.3; v < 4; v += 1 / 60) { while (n * 0.2 <= v + 0.1) { t.metti(n * 0.2, n * 0.2 * 5, 0, 0, { x: 0, z: 0, dir: 0 }); n++; } t.guarda(v, 1 / 60, v + 0.1); x.push(t.x); } const passi = x.slice(90).map((a, i) => a - x[89 + i]!); expect(Math.min(...passi) * 60).toBeGreaterThan(3); expect(Math.max(...passi) * 60).toBeLessThan(7); });
});
describe('orologio', () => {
  it('scorre sempre avanti e quasi alla velocità vera, anche se la rete migliora di colpo o il gioco perde un fotogramma', () => {
    const o = new Orologio(), r = caso(7); let prima: number | null = null, perso = 0; for (let i = 0; i < 1200; i++) { const vero = i / 60; if (i === 500) perso = 0.12; const t = vero - perso; if (i % 3 === 0) o.riceve(t, vero - (i < 300 ? 0.12 : 0.04) - r() * 0.02); const v = o.avanza(1 / 60, t); if (prima !== null && i > 40) { const k = (v - prima) * 60; expect(k).toBeGreaterThan(0.85); expect(k).toBeLessThan(1.17); } prima = v; }
  });
});
describe('molle e fermo immagine', () => {
  it('una meta che salta non fa saltare il corpo, a qualunque numero di fotogrammi', () => { for (const fps of [30, 60, 120]) { const m = new Morbido(20); let v = 0, peggio = 0; for (let i = 0; i < fps; i++) { const a = m.x, b = m.passo(1, 1 / fps); peggio = Math.max(peggio, Math.abs((b - a) * fps - v)); v = (b - a) * fps; } expect(m.x).toBeCloseTo(1, 3); expect(peggio).toBeLessThan((400 / fps) * 1.01); } });
  it('gira per la strada più corta', () => { const m = new Morbido(20); m.metti(3); for (let i = 0; i < 60; i++) m.gira(-3, 1 / 60); expect(m.x).toBeCloseTo(-3 + Math.PI * 2, 2); });
  it('il passo avanti fa tutti i suoi metri, non torna mai indietro, parte alla velocità che si ha e finisce fermi', () => { for (const [metri, v0] of [[1.4, 0], [1.4, 1.2], [0.3, 5], [9, 0]] as const) { let p = 0, massimo = 0; for (let i = 1; i <= 60; i++) { const q = passoAvanti(i / 60, metri, v0); expect(q).toBeGreaterThanOrEqual(p - 1e-9); massimo = Math.max(massimo, q - p); p = q; } expect(p).toBeCloseTo(metri, 6); expect(massimo * 60).toBeLessThan(metri * 3.01); expect(passoAvanti(1, metri, v0) - passoAvanti(59 / 60, metri, v0)).toBeLessThan(metri * 0.06); } });
  it('il fermo immagine rende tutto il tempo che ha preso', () => { const f = new Fermo(); f.ferma(0.075); let t = 0, vero = 0, piano = 9; for (let i = 0; i < 40; i++) { const q = f.tempo(1 / 60); piano = Math.min(piano, q * 60); t += q; vero += 1 / 60; } expect(piano).toBeCloseTo(0.3); expect(t).toBeCloseTo(vero, 6); });
});
