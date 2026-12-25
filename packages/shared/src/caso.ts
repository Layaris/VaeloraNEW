/** Caso ripetibile: stesso seme, stessa sequenza. Nella simulazione si usa solo questo, mai Math.random. */
export interface Caso {
  /** 0 compreso, 1 escluso */
  numero(): number;
  tra(min: number, max: number): number;
  intero(min: number, max: number): number;
  prova(probabilita: number): boolean;
  scegli<T>(lista: readonly T[]): T;
  stato: number;
}
export function creaCaso(seme: number): Caso {
  const c: Caso = {
    stato: seme >>> 0,
    numero() {
      c.stato = (c.stato + 0x6d2b79f5) >>> 0;
      let t = c.stato;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    tra: (min, max) => min + (max - min) * c.numero(),
    intero: (min, max) => min + Math.floor(c.numero() * (max - min + 1)),
    prova: (p) => c.numero() < p,
    scegli: (lista) => lista[Math.floor(c.numero() * lista.length)],
  };
  return c;
}
