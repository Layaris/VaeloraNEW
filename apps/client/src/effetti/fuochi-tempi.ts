// I fuochi d'artificio del Borgo (docs/41): quando parte ogni razzo e che cosa fa in cielo. Lo leggono in due, chi disegna (fuochi.ts) e chi suona (audio/index.ts), così botto e luce arrivano insieme.
export type Botto = 'fiore' | 'salice' | 'corona';
export interface Razzo { /** secondi dall'accensione */ da: number; botto: Botto; tinta: 'oro' | 'azzurro' | 'verde' | 'viola' | 'bianco'; /** metri di lato rispetto a chi l'ha acceso */ lato: number; /** 1 = diciotto metri */ alto: number }
/** secondi che il razzo impiega a salire */ export const SALITA = 1.15;
const uno = (da: number, botto: Botto, tinta: Razzo['tinta'], lato = 0, alto = 1): Razzo => ({ da, botto, tinta, lato, alto });
const FILE: Record<string, readonly Razzo[]> = {
  fiore: [uno(0, 'fiore', 'oro')],
  salice: [uno(0, 'salice', 'oro', 0, 1.1)],
  festa: [uno(0, 'fiore', 'oro'), uno(2.2, 'fiore', 'azzurro', -6), uno(3.4, 'fiore', 'verde', 6, 0.9), uno(5.4, 'corona', 'viola', 0, 1.1), uno(7.6, 'salice', 'oro', -5, 1.15), uno(10, 'fiore', 'bianco', 5), uno(10.8, 'fiore', 'viola', -4, 0.85), uno(12.6, 'corona', 'azzurro', 3), uno(14.4, 'fiore', 'verde', -7), uno(15, 'fiore', 'oro', 7, 0.95),
    uno(17.4, 'fiore', 'viola', -8), uno(17.7, 'corona', 'bianco', 0, 0.9), uno(18, 'fiore', 'azzurro', 8), uno(19, 'salice', 'oro', 0, 1.25), uno(19.3, 'salice', 'oro', -8, 1.05), uno(19.6, 'salice', 'oro', 8, 1.05)],
};
/** i razzi di `fuochi_fiore`, `fuochi_salice`, `fuochi_festa`; niente se è un altro effetto */
export const razziDi = (id: string): readonly Razzo[] | undefined => (id.startsWith('fuochi_') ? FILE[id.slice(7)] : undefined);
