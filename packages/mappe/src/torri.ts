// IL CAMPO DELLE TRE TORRI (docs/11.4), provvisorio: dove sono campi, torri, ripari e ruscello. Funzioni pure, le stesse per chi disegna e per chi muove.
// È uguale per tutte e due le squadre: ogni punto (x, z) ha il suo gemello in (-x, -z). I Falchi partono da ovest, gli Orsi da est; i metri per arrivare alle torri sono gli stessi.
import type { MappaSim, Ostacolo } from '@vaelora/protocol';
import { liscio, rumore } from './rumore.ts';
export { rumore };

export const MAPPA_TORRI = 'campo_tre_torri';
interface Posto { x: number; z: number }
/** metà del prato su cui si gioca, metri */ export const CAMPO = { mx: 98, mz: 66 };
/** il campo di ogni squadra: un cerchio dove l'altra non entra. fiaccola: il braciere da cui si parte; dir: verso il centro */
export const BASI = [
  { x: -82, z: 0, raggio: 13, dir: Math.PI / 2, fiaccola: { x: -74, z: 6 } },
  { x: 82, z: 0, raggio: 13, dir: -Math.PI / 2, fiaccola: { x: 74, z: -6 } },
] as const;
/** Alba a est, Vespro a ovest, Guado in mezzo sul ruscello */
export const TORRI = [{ id: 'alba', x: 34, z: -36 }, { id: 'vespro', x: -34, z: 36 }, { id: 'guado', x: 0, z: 0 }] as const;
export type IdTorre = (typeof TORRI)[number]['id'];
export const RAGGIO_TORRE = 2.1;
/** dove può cadere la Pietra Corrotta: due posti per torre, uno per parte */
export const POSTI_PIETRA: readonly (readonly [Posto, Posto])[] = [[{ x: 18, z: -46 }, { x: 50, z: -26 }], [{ x: -18, z: 46 }, { x: -50, z: 26 }], [{ x: 7, z: -17 }, { x: -7, z: 17 }]];
/** da dove arrivano i Razziatori */ export const COVI: readonly Posto[] = [{ x: 0, z: -58 }, { x: 0, z: 58 }];

const gemelli = <T extends Posto>(l: readonly T[]): T[] => l.flatMap((p) => [p, { ...p, x: -p.x, z: -p.z }]);
/** massi: raggio r */
export const MASSI = gemelli([{ x: -52, z: -14, r: 2.2 }, { x: -58, z: 9, r: 1.8 }, { x: -20, z: 21, r: 1.9 }, { x: -44, z: 50, r: 2.3 }, { x: -14, z: -30, r: 2.1 }, { x: -36, z: -44, r: 2.6 }, { x: -70, z: -34, r: 2.5 }, { x: -68, z: 44, r: 2.4 }, { x: -12, z: -9, r: 1.5 }]);
/** muretti in rovina: metà lunghezza m, giro in gradi */
export const MURETTI = gemelli([{ x: -40, z: 2, m: 3.6, giro: 90 }, { x: -26, z: -18, m: 3.2, giro: 25 }, { x: -46, z: 28, m: 2.8, giro: 60 }, { x: -24, z: 45, m: 2.8, giro: -35 }, { x: -14, z: 7, m: 2.6, giro: 75 }]);
/** carri rovesciati accanto ai massi: i primi due sono di qua, gli altri i gemelli. Giri in guerra/scena.ts */
export const CARRI = [...[{ x: -57, z: 12.6 }, { x: -33, z: -47.5 }], ...[{ x: 57, z: -12.6 }, { x: 33, z: 47.5 }]].map((c) => ({ ...c, r: 1.15 }));
/** alberi: fanno ombra e riparo */
export const ALBERI = gemelli([{ x: -62, z: -20, s: 1 }, { x: -48, z: -52, s: 1.15 }, { x: -56, z: 34, s: 0.9 }, { x: -8, z: 56, s: 1.1 }, { x: -28, z: -56, s: 0.95 }, { x: -86, z: 26, s: 1.1 }, { x: -84, z: -28, s: 1 }, { x: -34, z: 16, s: 0.9 }]);
/** palizzata attorno al campo base: pezzi in cerchio, giro in radianti. `porta`: il pezzo che si apre quando comincia */
export const PALI = BASI.flatMap((b, i) => Array.from({ length: 24 }, (_, k) => { const a = (k / 24) * Math.PI * 2, x = Math.sin(a), z = Math.cos(a), fronte = i ? -x : x; return { squadra: i as 0 | 1, x: b.x + x * b.raggio, z: b.z + z * b.raggio, giro: a, porta: fronte > 0.6 }; }));

/** i sentieri battuti: dai campi alle torri, e tra una torre e l'altra */
export const SENTIERI: readonly (readonly [number, number, number, number])[] = [...BASI.flatMap((b) => TORRI.map((t) => [b.x + Math.sin(b.dir) * 12, b.z, t.x, t.z] as const)), [TORRI[0].x, TORRI[0].z, TORRI[2].x, TORRI[2].z], [TORRI[1].x, TORRI[1].z, TORRI[2].x, TORRI[2].z]];
/** metri dal sentiero più vicino */ export const dalSentiero = (x: number, z: number) => { let m = 99; for (const [a, b, c, d] of SENTIERI) { const vx = c - a, vz = d - b, k = Math.min(1, Math.max(0, ((x - a) * vx + (z - b) * vz) / (vx * vx + vz * vz))), piega = Math.sin(k * Math.PI) * Math.sin((a + c) * 0.7 + b + d) * 5, l = Math.hypot(vx, vz) || 1; m = Math.min(m, Math.hypot(a + vx * k + (vz / l) * piega - x, b + vz * k - (vx / l) * piega - z)); } return m; };
/** il ruscello corre da nord a sud e serpeggia: dispari, così è lo stesso visto dalle due parti */
export const centroAcqua = (z: number) => Math.sin(z * 0.055) * 7;
export const PELO_ACQUA = -0.42;
/** metri fuori dal prato: 0 = dentro */
export const oltreCampo = (x: number, z: number) => Math.max(0, Math.abs(x) - CAMPO.mx, Math.abs(z) - CAMPO.mz);
export function altezzaCampo(x: number, z: number): number {
  const n = (rumore(x * 0.021 + 40, z * 0.021 + 40) + rumore(-x * 0.021 + 40, -z * 0.021 + 40) - 1) * 2.6 + (rumore(x * 0.09 + 80, z * 0.09 + 80) + rumore(-x * 0.09 + 80, -z * 0.09 + 80) - 1) * 0.35;
  let piano = 1; for (const b of BASI) piano = Math.min(piano, liscio(b.raggio, b.raggio + 14, Math.hypot(x - b.x, z - b.z)));
  let h = n * piano; for (const t of TORRI) { const d = Math.hypot(x - t.x, z - t.z), k = 1 - liscio(9, 20, d); h += ((t.id === 'guado' ? 0.25 : 0.7) - h) * k; }
  const a = Math.abs(x - centroAcqua(z)), letto = 1 - liscio(2.2, 7.5, a), isola = liscio(5, 9, Math.hypot(x, z)); h += (-0.85 - h) * letto * isola;
  // fuori dal prato: colline mai uguali, con valloni e gobbe. |n(p) - n(-p)| cambia molto ed è lo stesso visto dalle due parti
  const f = oltreCampo(x, z); if (f <= 0) return h; const diverso = (k: number, o: number) => Math.min(1, 1.75 * (Math.hypot(rumore(x * k + o, z * k + o) - rumore(-x * k + o, -z * k + o), 0.09) - 0.09)); /* smussato: niente pieghe a spigolo */
  /* il ruscello esce da una gola */ const gola = 1 - (1 - liscio(5, 26, a)) * (1 - liscio(38, 80, f));
  const colle = liscio(0, 14 + 22 * diverso(0.024, 60), f) * (6.5 + 19 * diverso(0.031, 90)) + f * 0.13, su = colle + liscio(3, 15, f) * (diverso(0.075, 120) - 0.3) * 3.0 * (1 - 0.85 * liscio(0.45, 0.95, colle / (f + 6))) /* sulle pareti niente gobbe: l'erba colerebbe a strisce */;
  // balze di roccia: dove la collina è di sasso sale a gradoni, un salto ripido e un ripiano d'erba, invece che a cono liscio
  const passo = 3.4 + 2.4 * diverso(0.028, 210), rotto = 0.8 * diverso(0.030, 270) /* le balze non girano attorno come curve di livello, ma restano larghe: a rompere il profilo sono le rocce vere, il prato non fa pieghe */, gradino = su / passo + rotto, sotto = Math.floor(gradino), roccia = liscio(3, 9, f) * (1 - liscio(60, 80, f)) * (0.35 + 0.65 * liscio(0.02, 0.22, diverso(0.040, 150))); return h + gola * (su + ((sotto + liscio(0.30, 0.74, gradino - sotto) + 0.10 * (gradino - sotto) - rotto) * passo - su) * roccia * 0.72);
}
/** Quello che ferma chi cammina. chiuso: le porte dei campi non si sono ancora aperte */
export function ostacoliCampo(chiuso: boolean): Ostacolo[] {
  const { mx, mz } = CAMPO, bordo = (x: number, z: number, a: number, b: number): Ostacolo => ({ f: 'rett', x, z, mx: a, mz: b, giro: 0 });
  return [
    bordo(0, -mz - 1, mx + 2, 1), bordo(0, mz + 1, mx + 2, 1), bordo(-mx - 1, 0, 1, mz + 2), bordo(mx + 1, 0, 1, mz + 2),
    ...TORRI.map((t): Ostacolo => ({ f: 'cerchio', x: t.x, z: t.z, r: RAGGIO_TORRE })), ...MASSI.map((t): Ostacolo => ({ f: 'cerchio', x: t.x, z: t.z, r: t.r })), ...CARRI.map((t): Ostacolo => ({ f: 'cerchio', x: t.x, z: t.z, r: t.r })), ...ALBERI.map((t): Ostacolo => ({ f: 'cerchio', x: t.x, z: t.z, r: 0.6 * t.s })),
    ...MURETTI.map((t): Ostacolo => ({ f: 'rett', x: t.x, z: t.z, mx: t.m, mz: 0.45, giro: (t.giro * Math.PI) / 180 })), ...BASI.map((b): Ostacolo => ({ f: 'cerchio', x: b.fiaccola.x, z: b.fiaccola.z, r: 0.5 })),
    ...PALI.filter((p) => chiuso || !p.porta).map((p): Ostacolo => ({ f: 'rett', x: p.x, z: p.z, mx: 1.72, mz: 0.3, giro: p.giro })),
  ];
}
export const mappaTorri = (): MappaSim => ({
  id: MAPPA_TORRI, lato: 256, altezza: altezzaCampo, ostacoli: ostacoliCampo(true), sicure: BASI.map((b) => ({ x: b.x, z: b.z, raggio: b.raggio })), png: [], branchi: [], pietre: [], nascita: { x: BASI[0].x, z: BASI[0].z, dir: BASI[0].dir },
  zone: [], luoghi: [],
});
