import { expect, test } from 'vitest';
import { cuoci, PERCUSSIONI, RICETTE, STRUMENTI } from './ricette.ts';
import { filtro, SR } from './sintesi.ts';

/** quota di energia in ogni terzo d'ottava, con una DFT rada: basta a vedere se è un tono solo */
function bande(s: Float32Array): number[] {
  const n = Math.min(s.length, 16384), da = 0, r: number[] = [];
  for (let f = 40; f < 14000; f *= 2 ** (1 / 6)) {
    const w = (2 * Math.PI * f) / SR, k = 2 * Math.cos(w); let a = 0, b = 0;
    const lung = Math.min(n, Math.ceil((SR / f) * 12)); let e = 0;
    for (let p = da; p + lung <= n; p += lung) { a = b = 0; for (let i = 0; i < lung; i++) { const y = s[p + i] + k * a - b; b = a; a = y; } e += a * a + b * b - k * a * b; }
    r.push(e / lung);
  }
  const t = r.reduce((x, y) => x + y, 0); return r.map((x) => x / t);
}
for (const [id, r] of Object.entries(RICETTE))
  test(id, () => {
    let prima: Float32Array | null = null;
    for (let v = 0; v < r.varianti; v++) {
      const s = cuoci(id, v); let p = 0, e = 0, dc = 0;
      for (const x of s) { if (!Number.isFinite(x)) throw new Error('numero non valido'); p = Math.max(p, Math.abs(x)); e += x * x; dc += x; }
      const sec = s.length / SR;
      expect(p).toBeLessThanOrEqual(0.9); expect(p).toBeGreaterThan(0.85);
      expect(Math.sqrt(e / s.length)).toBeGreaterThan(0.012); expect(Math.abs(dc / s.length)).toBeLessThan(0.01);
      expect(sec).toBeGreaterThan(0.05); expect(sec).toBeLessThan(r.anello ? 13 : 7);
      if (!id.startsWith('mu_')) expect(Math.max(...bande(s)), 'un tono solo').toBeLessThan(0.75);
      if (!r.anello) { expect(Math.abs(s[0])).toBeLessThan(0.01); expect(Math.abs(s[s.length - 1])).toBeLessThan(0.01); }
      if (prima) { let d = 0; for (let i = 0; i < Math.min(s.length, prima.length); i++) d += Math.abs(s[i] - prima[i]); expect(d, 'varianti uguali').toBeGreaterThan(1); }
      prima = s;
    }
  });
test('la caduta cresce e dura tre secondi', () => {
  const s = cuoci('pietra_cade', 0), q = [0, 1, 2].map((k) => { let e = 0; for (let i = k * SR; i < (k + 1) * SR && i < s.length; i++) e += s[i] ** 2; return e; });
  expect(s.length / SR).toBeCloseTo(3, 1); expect(q[1]).toBeGreaterThan(q[0] * 2); expect(q[2]).toBeGreaterThan(q[1] * 2);
});
test('i colpi restano chiari su un altoparlante piccolo (sopra 300 Hz)', () => {
  for (const id of ['colpo', 'colpo_critico', 'colpito', 'colpo_osso', 'colpo_pietra', 'fendente', 'pericolo', 'ab_pestone_sismico', 'ab_fendente_sole', 'pietra_impatto', 'pietra_rotta']) {
    const s = cuoci(id, 0), e = (x: Float32Array) => x.reduce((a, b) => a + b * b, 0), tutto = e(s); filtro(s, 'alto', 300, 0.7); filtro(s, 'alto', 300, 0.7);
    expect(10 * Math.log10(e(s) / tutto), id).toBeGreaterThan(-13);
  }
});
test('stesso suono a ogni cottura', () => expect(cuoci('colpo', 2)).toEqual(cuoci('colpo', 2)));
test('le frasi dei momenti da ricordare durano poco, stanno sullo strumento e finiscono sulla nota di casa', async () => {
  const { FRASI } = await import('./musica.ts'); expect(Object.keys(FRASI).sort()).toEqual(['livello', 'pietra', 'piu9', 'raro']);
  for (const [nome, q] of Object.entries(FRASI)) {
    const b = 60 / q.bpm; expect(q.sec, nome).toBeLessThanOrEqual(6); expect(Math.max(...q.note.map((x) => x.t * b)), nome).toBeLessThan(q.sec);
    for (const x of q.note) if (x.semi !== undefined) { const v = Math.min(...STRUMENTI[x.con].note.map((n) => Math.abs(n - x.semi!))); expect(v, `${nome} ${x.con} ${x.semi}`).toBeLessThanOrEqual(7); expect([0, 2, 4, 7, 9]).toContain((((x.semi + 7) % 12) + 12) % 12); } else expect(PERCUSSIONI[x.con], x.con).toBeTruthy();
  }
});
test('ogni brano usa strumenti che ci sono, vicino alle note registrate, e non ammucchia troppe note', async () => {
  const { BRANI } = await import('./musica.ts');
  for (const [nome, b] of Object.entries(BRANI)) for (let giro = 0; giro < 4; giro++) for (let n = 0; n < b.battute; n++) {
    const note = b.battuta(n, giro), sereno = note.filter((x) => x.strato === 'base' || x.strato === 'melodia'); expect(sereno.length, `${nome} ${n}`).toBeLessThan(28); expect(sereno.length).toBeGreaterThan(0);
    for (const x of note) { expect(x.t).toBeGreaterThanOrEqual(0); expect(x.t).toBeLessThan(4.1); if (x.semi === undefined) expect(PERCUSSIONI[x.con], x.con).toBeTruthy(); else { expect(Number.isFinite(x.semi)).toBe(true); expect(Math.min(...STRUMENTI[x.con].note.map((q) => Math.abs(q - x.semi!))), `${nome} ${x.con} ${x.semi}`).toBeLessThanOrEqual(12); } }
  }
});
