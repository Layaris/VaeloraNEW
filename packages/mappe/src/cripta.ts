// La Cripta di Lumeria vista da dentro (docs/09): scala, Sala degli Ossari, Sala del Custode, Trono del Re Sepolto. Numeri uguali a quelli di art/sorgenti/edifici/ricetta_cripta.py.
// Si entra da sud e si scende verso nord (z che cala). Funzioni pure: le usa il client per disegnare e la simulazione per muovere.
import type { MappaSim, Ostacolo } from '@vaelora/protocol';

export const ID_CRIPTA = 'cripta_lumeria';
/** Le sale: rettangoli [x0, x1, z0, z1] con l'altezza del soffitto. Il Custode sta in una sala tonda. */
export const SALE_CRIPTA = [
  { id: 'scala', x0: -3, x1: 3, z0: 38, z1: 50, alto: 5 }, { id: 'ossari', x0: -12, x1: 12, z0: 12, z1: 38, alto: 7.4 }, { id: 'passaggio_1', x0: -2.4, x1: 2.4, z0: 6.4, z1: 12, alto: 4.2 },
  { id: 'custode', x0: -11, x1: 11, z0: -15, z1: 7, alto: 9.5, tonda: 11 }, { id: 'passaggio_2', x0: -2.4, x1: 2.4, z0: -21, z1: -14.4, alto: 4.2 }, { id: 'trono', x0: -15, x1: 15, z0: -53, z1: -21, alto: 13 },
] as const;
export const CENTRO_CUSTODE = { x: 0, z: -4 } as const, TRONO = { x: 0, z: -49.2 } as const;
/** Porte che le regole aprono: finché una è chiusa il suo ostacolo c'è (le apre chi tiene le istanze, parte B). */
export const PORTE_CRIPTA = [{ id: 'sigillo_ossari', x: 0, z: 12, mx: 2.4, mz: 0.4 }, { id: 'sigillo_custode', x: 0, z: -14.8, mx: 2.4, mz: 0.4 }] as const;
/** Bracieri: qui il client accende fuoco e luce. [x, y della brace, z] */
export const BRACIERI_CRIPTA = [[-4.1, 1.1, 33], [4.1, 1.1, 33], [-4.1, 1.1, 17], [4.1, 1.1, 17], [-9.4, 1.1, 25], [9.4, 1.1, 25], [-7, 1.1, 2.6], [7, 1.1, 2.6], [-7, 1.1, -10.6], [7, 1.1, -10.6], [-5, 1.1, -23.6], [5, 1.1, -23.6], [-5, 1.1, -34.5], [5, 1.1, -34.5], [-6.2, 2.3, -46.6], [6.2, 2.3, -46.6]] as const;
export const PILASTRI_CRIPTA = [...[33, 25, 17].flatMap((z) => [[-6, z, 0.85], [6, z, 0.85]] as const), ...[-28.5, -36, -43.5].flatMap((z) => [[-8.6, z, 1.25], [8.6, z, 1.25]] as const)];
const SARCOFAGI = [[-9.2, 29], [9.2, 29], [-9.2, 21], [9.2, 21], [-11.9, -32.2], [11.9, -32.2], [-11.9, -39.8], [11.9, -39.8]] as const;

const liscio = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Piano in piano: la scala d'ingresso scende di tre metri, il trono sta su un rialzo di quattro gradini. */
export function altezzaCripta(x: number, z: number): number {
  if (z > 38) return Math.min(3, Math.max(0, (z - 39.2) * 0.36));
  if (z < -21) { const r = Math.hypot(x * 0.82, z - TRONO.z); return 1.2 * (1 - liscio(6.4, 8.6, r)); }
  return 0;
}
/** Quanto è alto il soffitto sopra (x,z): serve alla camera, che non deve mai uscire dalle volte. Zero dove c'è muro. */
export function soffittoCripta(x: number, z: number): number {
  const arco = (a: number, y: number, h: number) => y + h * Math.sqrt(Math.max(0, 1 - (x / a) ** 2)), ax = Math.abs(x), rc = Math.hypot(x, z - CENTRO_CUSTODE.z);
  if (rc < 10.9) return 5.2 + 4.2 * Math.sqrt(Math.max(0, 1 - (rc / 11) ** 2));
  if (z > 38 && z < 48.4) return ax < 2.9 ? arco(3, 5.1, 1.6) : 0;
  if (z > 12 && z <= 38) return ax < 5.6 ? arco(6.4, 5.4, 2.3) : ax < 11.9 ? 4.45 : 0;
  if ((z > 5.5 && z <= 12) || (z > -21 && z < -13.4)) return ax < 2.3 ? arco(2.4, 2.95, 1.35) : 0;
  if (z > -52.9 && z <= -21) return ax < 7.3 ? arco(7.95, 10.8, 2.9) : ax < 14.9 ? 10.2 : 0;
  return 0;
}
const rett = (x0: number, x1: number, z0: number, z1: number): Ostacolo => ({ f: 'rett', x: (x0 + x1) / 2, z: (z0 + z1) / 2, mx: (x1 - x0) / 2, mz: (z1 - z0) / 2, giro: 0 });

export function ostacoliCripta(chiuse: readonly string[] = []): Ostacolo[] {
  const o: Ostacolo[] = [], S = 2; // muri spessi due metri attorno a ogni sala, con i varchi larghi quanto i passaggi
  o.push(rett(-3 - S, -3, 38, 50), rett(3, 3 + S, 38, 50), rett(-5, 5, 48.6, 50.6));
  o.push(rett(-12 - S, -12, 12, 38), rett(12, 12 + S, 12, 38), rett(-12, -3, 38, 40), rett(3, 12, 38, 40), rett(-12, -2.4, 10, 12), rett(2.4, 12, 10, 12));
  o.push(rett(-4.4, -2.4, 6, 12), rett(2.4, 4.4, 6, 12), rett(-4.4, -2.4, -21, -14.4), rett(2.4, 4.4, -21, -14.4));
  for (let k = 0; k < 36; k++) { const a = (k + 0.5) / 36 * Math.PI * 2, x = Math.sin(a) * 12, z = CENTRO_CUSTODE.z + Math.cos(a) * 12; if (Math.abs(x) > 3) o.push({ f: 'cerchio', x, z, r: 1.25 }); } // muro tondo
  o.push(rett(-15 - S, -15, -53, -21), rett(15, 15 + S, -53, -21), rett(-15, -2.4, -21, -19), rett(2.4, 15, -21, -19), rett(-17, 17, -55, -53), rett(-1.7, 1.7, -51.2, -48.6));
  for (const [x, z, r] of PILASTRI_CRIPTA) o.push({ f: 'cerchio', x, z, r }); for (const [x, z] of SARCOFAGI) o.push(rett(x - 0.75, x + 0.75, z - 1.35, z + 1.35)); for (const [x, , z] of BRACIERI_CRIPTA) o.push({ f: 'cerchio', x, z, r: 0.55 });
  o.push({ f: 'cerchio', x: -7.1, z: -12, r: 0.8 }); // la testa di pietra caduta dalla statua del Custode
  for (const p of PORTE_CRIPTA) if (chiuse.includes(p.id)) o.push(rett(p.x - p.mx, p.x + p.mx, p.z - p.mz, p.z + p.mz));
  return o;
}

export function mappaCripta(chiuse: readonly string[] = []): MappaSim {
  return {
    id: ID_CRIPTA, lato: 160, altezza: altezzaCripta, ostacoli: ostacoliCripta(chiuse), sicure: [{ x: 0, z: 45, raggio: 5 }], png: [], pietre: [], nascita: { x: 0, z: 45, dir: Math.PI },
    branchi: [{ mostro: 'ossuto_cripta', x: 0, z: 30, raggio: 4, quanti: 5 }, { mostro: 'ossuto_cripta', x: -4, z: 21, raggio: 4, quanti: 4 }, { mostro: 'arciere_cripta', x: 5, z: 16, raggio: 3, quanti: 3 }, { mostro: 'custode_cripta', x: 0, z: -6, raggio: 1, quanti: 1, unico: true }, { mostro: 're_sepolto', x: 0, z: -41, raggio: 1, quanti: 1, unico: true }],
    zone: [{ id: 'cripta_ossari', nome: 'Sala degli Ossari', livelli: [18, 21], x: 0, z: 26, raggio: 16, libera: true }, { id: 'cripta_custode', nome: 'Sala del Custode', livelli: [21, 23], x: 0, z: -4, raggio: 11, libera: true }, { id: 'cripta_trono', nome: 'Trono del Re Sepolto', livelli: [23, 26], x: 0, z: -38, raggio: 18, libera: true }],
  };
}

// ------------------------------------------------------------------ quello che serve alle regole (parte B): dove si ricomincia, dove stanno mostri, capi e forziere. I posti stanno liberi da muri, pilastri, sarcofagi e bracieri: lo controlla posti.test.ts
export const MAPPA_CRIPTA = ID_CRIPTA;
export interface Rettangolo { /** bordi, metri */ x0: number; x1: number; z0: number; z1: number }
const stanza = (id: (typeof SALE_CRIPTA)[number]['id']): Rettangolo => SALE_CRIPTA.find((s) => s.id === id)!;
/** Le tre sale: dove si ricomincia e i loro posti. */
export const SALE = [
  { id: 'ossari', stanza: stanza('ossari'), inizio: { x: 0, z: 43.4 }, /** centro dei tre gruppi: in mezzo alla navata, poi i due angoli in fondo */ gruppi: [{ x: 0, z: 25.5 }, { x: 9.1, z: 14.9 }, { x: -9.1, z: 14.9 }], /** il loculo di ogni gruppo, nel muro: la sua fiamma si spegne quando il gruppo è finito. giro in gradi, verso la sala */ ossari: [{ x: -11.75, z: 28.3, giro: 90 }, { x: 11.75, z: 14, giro: -90 }, { x: -11.75, z: 15.7, giro: 90 }] },
  { id: 'custode', stanza: stanza('custode'), inizio: { x: 0, z: 9.4 }, capo: { x: 0, z: -5 } },
  { id: 'trono', stanza: stanza('trono'), inizio: { x: 0, z: -18 }, capo: { x: 0, z: -39.2 } },
] as const;
export const FORZIERE = { x: 3.7, z: -44.2 }, /** la luce da cui si torna fuori: in cima alla scala */ USCITA = { x: 0, z: 47.4, raggio: 2.6 };
/** i sigilli ancora chiusi quando ne sono stati aperti tanti (0, 1, 2) */
export const chiuse = (aperte: number): string[] => PORTE_CRIPTA.slice(aperte).map((p) => p.id);
/** In che sala è chi sta a questa quota: 0, 1, 2. I passaggi sono della sala a cui portano */
export const salaDi = (z: number) => (z > PORTE_CRIPTA[0].z ? 0 : z > PORTE_CRIPTA[1].z ? 1 : 2);
/** la mappa di chi gioca: tutto chiuso, i mostri li mette la Cripta stessa sala per sala, e il nome è uno solo con i livelli di docs/09 */
export const criptaChiusa = (): MappaSim => ({ ...mappaCripta(chiuse(0)), sicure: [], branchi: [], nascita: { ...SALE[0].inizio, dir: Math.PI }, luoghi: [{ id: 'uscita_cripta', ...USCITA }], zone: [{ id: 'cripta', nome: 'Cripta di Lumeria', livelli: [18, 26], x: 0, z: 0, raggio: 120, libera: false }] });
