// LA CRIPTA DI LUMERIA (docs/09): dove sono muri, colonne, porte e punti. Funzioni pure, le stesse per chi disegna e per chi muove.
// Si scende verso nord (z che cala): scala d'ingresso, Sala degli Ossari, Sala del Custode, Trono del Re Sepolto. Griglia di 4 metri.
// I punti e gli identificativi sono il contratto con la parte A: l'arte definitiva può cambiare tutto quello che si vede, non i posti.
import type { MappaSim, Ostacolo } from '@vaelora/protocol';

export const MAPPA_CRIPTA = 'cripta_lumeria';
export interface Rettangolo { /** bordi, metri */ x0: number; x1: number; z0: number; z1: number }
interface Posto { x: number; z: number }
/** metri: quanto è alto un muro, quanto è spesso, quanto è largo un pezzo */ export const MURO = { alto: 7, spesso: 1, pezzo: 4 };

/** il pavimento, in ordine da chi entra. I passaggi scendono */
export const STANZE = {
  scala: { x0: -6, x1: 6, z0: 64, z1: 80 }, arco: { x0: -4, x1: 4, z0: 56, z1: 64 }, ossari: { x0: -20, x1: 20, z0: 12, z1: 56 },
  passaggio1: { x0: -4, x1: 4, z0: 0, z1: 12 }, custode: { x0: -16, x1: 16, z0: -32, z1: 0 }, passaggio2: { x0: -4, x1: 4, z0: -44, z1: -32 }, trono: { x0: -20, x1: 20, z0: -84, z1: -44 },
} satisfies Record<string, Rettangolo>;
export type IdStanza = keyof typeof STANZE;

/** Le tre sale: dove si ricomincia e i loro posti. */
export const SALE = [
  { id: 'ossari', stanza: STANZE.ossari, inizio: { x: 0, z: 70 }, /** centro dei tre gruppi */ gruppi: [{ x: -12, z: 44 }, { x: 12, z: 32 }, { x: 0, z: 21 }], /** l'ossario di ogni gruppo: si accende quando il gruppo è finito */ ossari: [{ x: -18.6, z: 44, giro: 90 }, { x: 18.6, z: 32, giro: -90 }, { x: -7, z: 13.2, giro: 0 }] },
  { id: 'custode', stanza: STANZE.custode, inizio: { x: 0, z: 4 }, capo: { x: 0, z: -19 } },
  { id: 'trono', stanza: STANZE.trono, inizio: { x: 0, z: -41 }, capo: { x: 0, z: -66 } },
] as const;
/** le due porte di pietra: si aprono quando la loro sala è finita. Dopo si passa */
export const PORTE = [{ x: 0, z: 10, mx: 4, mz: 0.5 }, { x: 0, z: -35, mx: 4, mz: 0.5 }] as const;
export const TRONO = { x: 0, z: -80.5, mx: 1.7, mz: 1.5 }, FORZIERE = { x: 0, z: -70.5 }, /** la luce da cui si torna fuori */ USCITA = { x: 0, z: 78, raggio: 3 };
export const COLONNE: readonly Posto[] = [
  ...[50, 38, 26].flatMap((z) => [-6.5, 6.5].map((x) => ({ x, z }))), ...[16.5, 50.5].flatMap((z) => [-15.5, 15.5].map((x) => ({ x, z }))),
  ...[-6, -26].flatMap((z) => [-10, 10].map((x) => ({ x, z }))), ...[-50, -60, -70, -79].flatMap((z) => [-13, 13].map((x) => ({ x, z }))),
];
export const RAGGIO_COLONNA = 0.95;
/** i sarcofagi lungo i muri del Custode, la testa contro la parete: lunghi 2,6 metri, larghi 1,4 */
export const SARCOFAGI: readonly (Posto & { giro: number })[] = [-1, 1].flatMap((l) => [-12, -16, -20].map((z) => ({ x: l * 14.5, z, giro: -90 * l })));
/** i bracieri a terra: angoli del Custode, ingresso del Trono e ai lati del trono */
export const BRACIERI: readonly Posto[] = [-1, 1].flatMap((l) => [{ x: l * 14.4, z: -30.4 }, { x: l * 7.4, z: -45.4 }, { x: l * 4.4, z: -79.6 }]), RAGGIO_BRACIERE = 0.6;
/** le fiaccole: x, z e da che parte guardano (gradi). Guidano verso la porta */
export const FIACCOLE: readonly (Posto & { giro: number })[] = [
  ...[-1, 1].flatMap((l) => [{ x: l * 5.4, z: 68, giro: -90 * l }, { x: l * 5.4, z: 76, giro: -90 * l }, { x: l * 19.4, z: 50, giro: -90 * l }, { x: l * 19.4, z: 24, giro: -90 * l }, { x: l * 6, z: 12.6, giro: 0 }, { x: l * 6, z: 55.4, giro: 180 },
    { x: l * 15.4, z: -8, giro: -90 * l }, { x: l * 15.4, z: -24, giro: -90 * l }, { x: l * 6, z: -31.4, giro: 0 }, { x: l * 19.4, z: -56, giro: -90 * l }, { x: l * 19.4, z: -72, giro: -90 * l }, { x: l * 6, z: -83.4, giro: 0 }]),
];

const liscio = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Si scende di due metri a ogni passaggio; il trono sta su una pedana di mezzo metro. */
export function altezzaCripta(x: number, z: number): number {
  void x; return -2 * (liscio(64, 56, z) + liscio(12, 0, z) + liscio(-32, -44, z)) + 0.5 * liscio(-72.5, -74, z);
}
const dentro = (x: number, z: number) => Object.values(STANZE).some((r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1);
/** Un pezzo di muro ogni 4 metri lungo tutto il bordo del pavimento. `giro` in gradi: la faccia guarda dentro. */
export const MURI: readonly (Posto & { giro: number })[] = (() => {
  const v: (Posto & { giro: number })[] = [], P = MURO.pezzo, m = P / 2, s = MURO.spesso / 2;
  for (let x = -24; x < 24; x += P) for (let z = -88; z < 84; z += P) {
    const cx = x + m, cz = z + m; if (dentro(cx, cz)) continue;
    if (dentro(cx, cz + P)) v.push({ x: cx, z: z + P - s, giro: 0 }); if (dentro(cx, cz - P)) v.push({ x: cx, z: z + s, giro: 180 });
    if (dentro(cx + P, cz)) v.push({ x: x + P - s, z: cz, giro: 90 }); if (dentro(cx - P, cz)) v.push({ x: x + s, z: cz, giro: -90 });
  }
  return v;
})();
/** Quello che ferma chi cammina. aperte: quante porte sono già aperte (0, 1, 2). */
export function ostacoliCripta(aperte = 0): Ostacolo[] {
  const rett = (o: { x: number; z: number; mx: number; mz: number }): Ostacolo => ({ f: 'rett', x: o.x, z: o.z, mx: o.mx, mz: o.mz, giro: 0 });
  return [
    ...MURI.map((o) => rett(Math.abs(o.giro) === 90 ? { ...o, mx: MURO.spesso / 2, mz: MURO.pezzo / 2 } : { ...o, mx: MURO.pezzo / 2, mz: MURO.spesso / 2 })),
    ...COLONNE.map((c): Ostacolo => ({ f: 'cerchio', x: c.x, z: c.z, r: RAGGIO_COLONNA })), ...SALE[0].ossari.map((c): Ostacolo => ({ f: 'cerchio', x: c.x, z: c.z, r: 1 })), rett(TRONO),
    ...SARCOFAGI.map((s) => rett({ ...s, mx: 1.3, mz: 0.7 })), ...BRACIERI.map((b): Ostacolo => ({ f: 'cerchio', x: b.x, z: b.z, r: RAGGIO_BRACIERE })), ...PORTE.slice(aperte).map(rett),
  ];
}
/** In che sala è chi sta a questa quota: 0, 1, 2. */
export const salaDi = (z: number) => (z > 10 ? 0 : z > -35 ? 1 : 2);
export const mappaCripta = (): MappaSim => ({
  id: MAPPA_CRIPTA, lato: 256, altezza: altezzaCripta, ostacoli: ostacoliCripta(), sicure: [], png: [], branchi: [], pietre: [], nascita: { ...SALE[0].inizio, dir: Math.PI },
  zone: [{ id: 'cripta', nome: 'Cripta di Lumeria', livelli: [20, 25], x: 0, z: 0, raggio: 120, libera: false }], luoghi: [{ id: 'uscita_cripta', ...USCITA }],
});
