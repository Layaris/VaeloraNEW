// Meno scossa e meno lampi (docs/04.11): il ponte tra le Impostazioni e il mondo 3D. Senza altri import, perché main.ts lo carica subito.
/** quello che il mondo deve sapere */ export interface Calma { /** 0..1: quanta scossa della camera passa */ scossa: number; /** lampi di luce più tenui */ lampi: boolean }
export const EVENTO_CALMA = 'vaelora.accessibile';
/** quanto resta di un lampo quando si chiedono meno lampi */ export const LAMPO_TENUE = 0.22;
/** Avvolge la camera e gli effetti che esistono già, senza toccarli: chiamata una volta da main.ts */
export function calma(camera: { scuoti(forza: number): void }, effetti: { lampo(x: number, y: number, z: number, colore: never, forza: number, durata: number): void }) {
  const ora: Calma = { scossa: 1, lampi: false }, scuoti = camera.scuoti.bind(camera), lampo = effetti.lampo.bind(effetti);
  camera.scuoti = (f) => { if (ora.scossa > 0) scuoti(f * ora.scossa); };
  effetti.lampo = (x, y, z, c, forza, durata) => lampo(x, y, z, c, ora.lampi ? forza * LAMPO_TENUE : forza, durata);
  addEventListener(EVENTO_CALMA, (e) => Object.assign(ora, (e as CustomEvent<Calma>).detail)); return ora;
}
