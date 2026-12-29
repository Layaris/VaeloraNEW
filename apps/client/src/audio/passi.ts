// Su che cosa si cammina: lo dice il terreno vero della mappa (la stessa quota dell'acqua, lo stesso ponte, gli stessi pesi del suolo che si vedono), non una zona disegnata a mano.
import { altezzaLumeria, altezzaTerreno, dalLago, dalRuscello, LAGO, pesiSuolo, PONTE, quotaRuscello } from '@vaelora/mappe';
export type Passo = 'passo_erba' | 'passo_terra' | 'passo_pietra' | 'passo_legno' | 'passo_sabbia' | 'passo_acqua';
/** da quanti metri d'acqua il piede schizza, e quanto sopra il pelo del lago la riva è sabbia (come la colora mondo/materiali.ts) */
const BAGNA = 0.04, RIVA = 0.5;

export function passoSu(x: number, z: number): Passo {
  const h = altezzaTerreno(x, z);
  if (Math.abs(x - PONTE.x) < 5 && Math.abs(z - PONTE.z) < 5 && altezzaLumeria(x, z) - h > 0.03) return 'passo_legno';
  if (dalRuscello(x, z) < 1.9 && quotaRuscello(x) - h > BAGNA) return 'passo_acqua';
  if (x < -330 && dalLago(x, z) < 12) { const sopra = h - LAGO.quota; if (sopra < -BAGNA) return 'passo_acqua'; if (sopra < RIVA) return 'passo_sabbia'; }
  const [verde, lastre] = pesiSuolo(x, z); return lastre > 0.5 ? 'passo_pietra' : verde > 0.45 ? 'passo_erba' : 'passo_terra';
}
