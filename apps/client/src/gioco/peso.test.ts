import { describe, expect, it } from 'vitest';
import { Peso } from './peso.ts';
describe('il peso di chi si muove', () => {
  const dt = 1 / 60, corri = (v: (t: number) => number, sec: number) => { const p = new Peso(); let x = 0, prima = 0, vp = 0; const r = { strappo: 0, scarto: 0, fine: 0 }; p.passa(0, 0, dt); for (let i = 1; i <= sec * 60; i++) { x += v(i * dt) * dt; p.passa(x, 0, dt); const w = (p.x - prima) / dt; r.strappo = Math.max(r.strappo, Math.abs(w - vp)); vp = w; prima = p.x; r.fine = Math.abs(p.x - x); r.scarto = Math.max(r.scarto, r.fine); } return r; };
  it('partire e fermarsi in un fotogramma non dà uno strappo', () => { const r = corri((t) => (t > 0.5 && t < 1.2 ? 6.2 : 0), 2); expect(r.strappo).toBeLessThan(2.2); expect(r.scarto).toBeLessThan(0.16); expect(r.fine).toBeLessThan(0.002); });
  it('a velocità costante il corpo è dove dice il gioco', () => { expect(corri(() => 6.2, 1.5).fine).toBeLessThan(0.002); });
  it('un trasporto non si disegna come una corsa', () => { const p = new Peso(); p.passa(0, 0, dt); p.passa(8, 3, dt); expect([p.x, p.z]).toEqual([8, 3]); });
});
