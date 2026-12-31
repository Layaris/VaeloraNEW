import { altezzaTerreno, dalLago, LAGO, pesiSuolo, PONTE, quotaRuscello, RUSCELLO, centroRuscello } from '@vaelora/mappe';
import { expect, test } from 'vitest';
import { passoSu } from './passi.ts';

test('sul ponte il passo è di legno, nel ruscello schizza, fuori no', () => {
  expect(passoSu(PONTE.x, PONTE.z)).toBe('passo_legno'); let bagnati = 0;
  for (let x = RUSCELLO.da + 10; x < RUSCELLO.a - 10; x += 3) { if (Math.abs(x - PONTE.x) < 6) continue; const z = centroRuscello(x), p = passoSu(x, z); if (p === 'passo_acqua') { bagnati++; expect(quotaRuscello(x) - altezzaTerreno(x, z)).toBeGreaterThan(0); } expect(passoSu(x, z + 9)).not.toBe('passo_acqua'); }
  expect(bagnati).toBeGreaterThan(20);
});
test('entrando nel lago: erba o terra, poi la sabbia della riva, poi l\'acqua', () => {
  for (const g of [0.3, 1.2, 2.4, 4]) { const visti: string[] = []; for (let k = 1.6; k > 0.86; k -= 0.004) { const x = LAGO.x + Math.cos(g) * LAGO.rx * k, z = LAGO.z + Math.sin(g) * LAGO.rz * k, p = passoSu(x, z); if (dalLago(x, z) > 14) expect(p).not.toMatch(/sabbia|acqua/); if (visti.at(-1) !== p) visti.push(p); } expect(visti.at(-1)).toBe('passo_acqua'); expect(visti.at(-2)).toBe('passo_sabbia'); }
});
test('le lastre del borgo sono pietra e i prati di erba', () => { let pietra = 0; for (let i = 0; i < 900; i++) { const x = -30 + (i % 30) * 2, z = -30 + Math.floor(i / 30) * 2, p = passoSu(x, z); if (p === 'passo_pietra') { pietra++; expect(pesiSuolo(x, z)[1]).toBeGreaterThan(0.5); } } expect(pietra).toBeGreaterThan(10); let erba = 0; for (let i = 0; i < 100; i++) if (passoSu(60 + (i % 10) * 4, -140 + Math.floor(i / 10) * 4) === 'passo_erba') erba++; expect(erba).toBeGreaterThan(50); });
