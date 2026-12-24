// Il grado di un'abilità si vede (docs/03.3): stesso gesto e stessa area, cambiano nucleo, bordo e numero di strati.
//   0 appena imparata · 1 C bronzo · 2 B argento · 3 A oro · 4 S bordo vivo nel colore del regno
import * as THREE from 'three';

export interface Veste { /** quanto il cuore della luce è rovente, 0..1 */ nucleo: number; /** quanto il bordo cambia colore da solo, 0..1 */ iride: number; tono: THREE.Color; /** quanto il tono del grado entra nel colore dell'abilità */ quanto: number; /** alone della lama */ largo: number; forza: number }
const C = (r: number, g: number, b: number) => new THREE.Color(r, g, b);
export const VESTI: Veste[] = [
  { nucleo: 0, iride: 0, tono: C(1, 0.4, 0.12), quanto: 0, largo: 0.8, forza: 0.8 },
  { nucleo: 0, iride: 0, tono: C(0.46, 0.15, 0.04), quanto: 0.82, largo: 0.8, forza: 0.7 },
  { nucleo: 0.3, iride: 0, tono: C(0.1, 0.66, 1.55), quanto: 0.85, largo: 1.3, forza: 1.05 },
  { nucleo: 0.8, iride: 0, tono: C(1.6, 0.72, 0.08), quanto: 0.6, largo: 1.75, forza: 1.15 },
  { nucleo: 0.6, iride: 1, tono: C(1.6, 0.55, 0.1), quanto: 0.5, largo: 1.9, forza: 1.18 },
];
/** i due colori che si inseguono sul bordo al grado S */
export const REGNO = { uno: { value: C(1.35, 0.03, 0.13) }, due: { value: C(0.02, 0.46, 1.3) } };
export const coloriRegno = (r: 'solenne' | 'umbrar') => { REGNO.uno.value.copy(r === 'umbrar' ? C(0.42, 0.06, 1.5) : C(1.35, 0.03, 0.13)); REGNO.due.value.copy(r === 'umbrar' ? C(0.02, 0.95, 0.75) : C(0.02, 0.46, 1.3)); };

export const uniformiVeste = () => ({ nucleo: { value: 0 }, iride: { value: 0 }, regnoUno: REGNO.uno, regnoDue: REGNO.due });
export const vestiUniformi = (u: Record<string, THREE.IUniform>, g: number) => { u.nucleo.value = VESTI[g].nucleo; u.iride.value = VESTI[g].iride; };
/** colore pieno e colore di coda come si vedono a quel grado; la coda tiene il colore dell'abilità, così si riconosce sempre */
export function tingi(g: number, c: THREE.Color, c2: THREE.Color, su: THREE.Color, su2: THREE.Color, peso = 1) {
  const v = VESTI[g], vita = c.g > c.r * 1.3 ? 0.3 : peso; // il verde della cura resta verde a ogni grado
  su2.copy(c2); if (g === 2) su2.lerp(c, 0.4); if (g >= 3) su2.multiplyScalar(0.8); su.copy(c).lerp(v.tono, v.quanto * vita);
}
/** per gli shader: c = colore, a = intensità, s = posizione lungo il bordo */
export const GLSL_VESTE = `uniform float nucleo; uniform float iride; uniform vec3 regnoUno; uniform vec3 regnoDue;
vec3 veste(vec3 c, float a, float s){ float o=.5+.5*sin(s); float verde=step(c.r*1.3,c.g); c=mix(c,mix(regnoUno,regnoDue,smoothstep(.25,.75,o)),(1.-.25*verde)*iride*(.45+.4*smoothstep(.04,.25,a))*(1.-smoothstep(.30,.80,a))); vec3 vivo=c/max(max(c.r,c.g),max(c.b,.01)); return mix(c,vivo*.9+vec3(.62,.52,.40),nucleo*smoothstep(.72,1.15,a)); }
`;
