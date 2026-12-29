// La luce dei famigli rari (docs/14.2: "chi lo ha si deve riconoscere da lontano"): i segni della specie e il pelo che li porta si accendono da soli; di notte la coda e le ali fanno luce anche per terra (terra-famiglio.ts).
// Niente palline di luce e niente aloni di giorno: coprivano il muso e sembravano macchie. Più è raro, più luce fa.
import * as THREE from 'three';

export interface Luce { colore: string; /** il cuore, più chiaro */ cuore: string; /** da dove, di notte, la luce batte per terra */ ossa: string[]; /** colore per terra, se non è lo stesso: mai rosso, che in gioco vuol dire pericolo */ terra?: string; /** pezzi che si accendono, al massimo quattro */ accese: string[]; /** quanto: 1 raro, 1.3 prezioso, 1.7 leggendario */ forza: number }
export const LUCI: Readonly<Record<string, Luce>> = {
  volpe: { colore: '#ffb02e', cuore: '#fff2b8', ossa: ['coda4', 'coda3'], accese: ['coda4', 'coda3', 'punta_s', 'punta_d'], forza: 1.1 },
  lupacchiotto: { colore: '#ff5a1c', terra: '#ffa04a', cuore: '#ffc27a', ossa: ['coda4', 'coda3'], accese: ['coda4', 'coda3'], forza: 1 },
  tartaruga: { colore: '#3fe08a', cuore: '#d8ffe0', ossa: ['cosa', 'guscio'], accese: ['cosa'], forza: 1 },
  gazza: { colore: '#9fd0ff', cuore: '#ffffff', ossa: ['coda2', 'ala3_s', 'ala3_d'], accese: ['coda2', 'ala3_s', 'ala3_d', 'cosa'], forza: 1 },
  lucertola: { colore: '#ff6a1a', terra: '#ffa04a', cuore: '#ffe08a', ossa: ['fiamma1', 'fiamma2', 'fiamma3', 'fiamma4'], accese: ['fiamma1', 'fiamma2', 'fiamma3', 'fiamma4'], forza: 1.3 },
  lince: { colore: '#9a5cff', cuore: '#e6d4ff', ossa: ['coda4', 'coda3'], accese: ['punta_s', 'punta_d', 'coda4', 'coda3'], forza: 1.35 },
  leoncino: { colore: '#ff9a2e', cuore: '#fff0b8', ossa: ['coda4', 'cosa'], accese: ['coda4', 'cosa'], forza: 1.6 },
  draghetto: { colore: '#ff4d3a', terra: '#ffa04a', cuore: '#ffe2a0', ossa: ['ala2_s', 'ala2_d', 'coda4'], accese: ['ala2_s', 'ala2_d', 'coda4', 'orecchio_s'], forza: 1.1 },
};
/** 0 a mezzogiorno, 1 di notte o sottoterra: col sole una luce così si vede appena, e un alone pieno sembra una macchia di colore davanti alla bestiola */ export const BUIO = { value: 0 };
/**
 * I segni accesi (rombo della volpe, brace del lupo, lanternina del gufo) sono scritti nel quadro con metallo 0,5: qui diventano luce, senza un disegno in più.
 * Dai rari in su si accendono anche i pezzi del corpo scelti sopra: la quantità viene dai pesi delle ossa, così sfuma da sola lungo la coda.
 */
export function vestiLuce(m: THREE.SkinnedMesh, specie: string) {
  const q = m.material as THREE.MeshStandardMaterial, l = LUCI[specie], segni = !!q.metalnessMap; if (q.userData.acceso) return; q.userData.acceso = true;
  const nomi = m.skeleton.bones.map((b) => b.name), quali = new THREE.Vector4(-1, -1, -1, -1); l?.accese.slice(0, 4).forEach((n, i) => quali.setComponent(i, nomi.indexOf(n)));
  q.onBeforeCompile = (s) => {
    if (l) { Object.assign(s.uniforms, { uAccese: { value: quali }, uLuce: { value: new THREE.Color(l.colore) }, uForza: { value: l.forza }, uBuio: BUIO });
      s.vertexShader = s.vertexShader.replace('void main() {', 'uniform vec4 uAccese; varying float vAcceso;\nvoid main() {\n vAcceso = 0.; for (int i = 0; i < 4; i++) { vec4 q = 1. - step(.5, abs(vec4(skinIndex[i]) - uAccese)); vAcceso += skinWeight[i] * max(max(q.x, q.y), max(q.z, q.w)); }');
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec3 uLuce; uniform float uForza; uniform float uBuio; varying float vAcceso;\nvoid main() {'); }
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ ${segni ? `float acceso = smoothstep(.25, .42, metalnessFactor) * (1. - smoothstep(.6, .75, metalnessFactor)); totalEmissiveRadiance += diffuseColor.rgb * acceso * ${l ? (1.5 + l.forza * 1.4).toFixed(2) : '1.5'}; metalnessFactor *= 1. - acceso;` : ''}
${l ? 'float chiaro = dot(diffuseColor.rgb, vec3(.3, .55, .15)); totalEmissiveRadiance += uLuce * uForza * (.38 + .62 * uBuio) * smoothstep(.15, .95, vAcceso) * (.16 + 1.5 * chiaro);' : ''} }`);
    // il pelo e le piume non sono uno specchio: di taglio riflettevano il cielo e ogni punta sembrava una scheggia bianca
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularF90 = mix(mix(1., .1, smoothstep(.1, .45, roughnessFactor)), 1., smoothstep(.55, .8, metalnessFactor));');
  }; q.customProgramCacheKey = () => 'famiglio-' + (l ? 'luce' + l.forza : '') + (segni ? '-segni' : '');
}
