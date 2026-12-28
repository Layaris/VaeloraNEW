// La luce dei famigli rari (docs/14.2: "chi lo ha si deve riconoscere da lontano"): un'aura sui segni della specie, granelli che salgono e, sui pezzi del corpo che la portano, il pelo stesso che si accende.
// Un disegno solo in più per famiglio, e solo dai rari in su: i comuni restano com'erano. Più è raro, più luce fa.
import * as THREE from 'three';

export interface Luce { colore: string; /** il cuore, più chiaro */ cuore: string; /** dove brilla l'aura */ ossa: string[]; /** pezzi che si accendono, al massimo quattro */ accese: string[]; /** quanto: 1 raro, 1.3 prezioso, 1.7 leggendario */ forza: number; granelli: number }
export const LUCI: Readonly<Record<string, Luce>> = {
  volpe: { colore: '#ffb02e', cuore: '#fff2b8', ossa: ['coda4', 'coda3', 'punta_s', 'punta_d'], accese: ['coda4', 'coda3', 'punta_s', 'punta_d'], forza: 1.1, granelli: 5 },
  lupacchiotto: { colore: '#ff5a1c', cuore: '#ffc27a', ossa: ['coda4', 'coda3', 'torace'], accese: ['coda4', 'coda3'], forza: 1, granelli: 5 },
  tartaruga: { colore: '#3fe08a', cuore: '#d8ffe0', ossa: ['cosa', 'guscio'], accese: ['cosa'], forza: 1, granelli: 5 },
  gazza: { colore: '#9fd0ff', cuore: '#ffffff', ossa: ['cosa', 'coda2', 'ala3_s', 'ala3_d'], accese: ['coda2', 'ala3_s', 'ala3_d', 'cosa'], forza: 1, granelli: 5 },
  lucertola: { colore: '#ff6a1a', cuore: '#ffe08a', ossa: ['fiamma1', 'fiamma2', 'fiamma3', 'fiamma4'], accese: ['fiamma1', 'fiamma2', 'fiamma3', 'fiamma4'], forza: 1.3, granelli: 7 },
  lince: { colore: '#9a5cff', cuore: '#e6d4ff', ossa: ['punta_s', 'punta_d', 'coda4', 'torace'], accese: ['punta_s', 'punta_d', 'coda4', 'coda3'], forza: 1.35, granelli: 7 },
  leoncino: { colore: '#ff9a2e', cuore: '#fff0b8', ossa: ['cosa', 'coda4', 'testa'], accese: ['coda4', 'cosa'], forza: 1.6, granelli: 9 },
  draghetto: { colore: '#ff4d3a', cuore: '#ffe2a0', ossa: ['ala2_s', 'ala2_d', 'coda4', 'testa'], accese: ['ala2_s', 'ala2_d', 'coda4', 'orecchio_s'], forza: 1.1, granelli: 9 },
};
/** 0 a mezzogiorno, 1 di notte o sottoterra: col sole una luce così si vede appena, e un alone pieno sembra una macchia di colore davanti alla bestiola */ export const BUIO = { value: 0 };
/**
 * I segni accesi (rombo della volpe, brace del lupo, lanternina del gufo) sono scritti nel quadro con metallo 0,5: qui diventano luce, senza un disegno in più.
 * Dai rari in su si accendono anche i pezzi del corpo scelti sopra: la quantità viene dai pesi delle ossa, così sfuma da sola lungo la coda.
 */
export function vestiLuce(m: THREE.SkinnedMesh, specie: string) {
  const q = m.material as THREE.MeshStandardMaterial, l = LUCI[specie], segni = !!q.metalnessMap; if (q.userData.acceso || (!segni && !l)) return; q.userData.acceso = true;
  const nomi = m.skeleton.bones.map((b) => b.name), quali = new THREE.Vector4(-1, -1, -1, -1); l?.accese.slice(0, 4).forEach((n, i) => quali.setComponent(i, nomi.indexOf(n)));
  q.onBeforeCompile = (s) => {
    if (l) { Object.assign(s.uniforms, { uAccese: { value: quali }, uLuce: { value: new THREE.Color(l.colore) }, uForza: { value: l.forza }, uBuio: BUIO });
      s.vertexShader = s.vertexShader.replace('void main() {', 'uniform vec4 uAccese; varying float vAcceso;\nvoid main() {\n vAcceso = 0.; for (int i = 0; i < 4; i++) { vec4 q = 1. - step(.5, abs(vec4(skinIndex[i]) - uAccese)); vAcceso += skinWeight[i] * max(max(q.x, q.y), max(q.z, q.w)); }');
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec3 uLuce; uniform float uForza; uniform float uBuio; varying float vAcceso;\nvoid main() {'); }
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ ${segni ? `float acceso = smoothstep(.25, .42, metalnessFactor) * (1. - smoothstep(.6, .75, metalnessFactor)); totalEmissiveRadiance += diffuseColor.rgb * acceso * ${l ? (1.5 + l.forza * 1.4).toFixed(2) : '1.5'}; metalnessFactor *= 1. - acceso;` : ''}
${l ? 'float chiaro = dot(diffuseColor.rgb, vec3(.3, .55, .15)); totalEmissiveRadiance += uLuce * uForza * (.38 + .62 * uBuio) * smoothstep(.15, .95, vAcceso) * (.16 + 1.5 * chiaro);' : ''} }`);
  }; q.customProgramCacheKey = () => 'famiglio-' + (l ? 'luce' + l.forza : '') + (segni ? '-segni' : '');
}

const VERTICE = 'attribute float misura; attribute vec4 tinta; varying vec4 vT; uniform float uAlto; void main() { vT = tinta; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = misura * projectionMatrix[1][1] * uAlto * .5 / max(.1, -p.z); }';
const PIXEL = 'varying vec4 vT; void main() { float d = length(gl_PointCoord - .5) * 2.; float a = pow(max(0., 1. - d), 2.2); if (a < .004) discard; gl_FragColor = vec4(vT.rgb * a * vT.a, 1.); \n#include <colorspace_fragment>\n}';
const v = new THREE.Vector3(), vista = new THREE.Vector4();
/** l'aura e i granelli di un famiglio: seguono le sue ossa */
export class Lume {
  readonly punti: THREE.Points; private n: number; private pos: Float32Array; private tin: Float32Array; private a: THREE.Color; private b: THREE.Color; private semi: number[];
  constructor(private l: Luce, private ossa: THREE.Object3D[], private alto: number) {
    this.n = ossa.length + l.granelli; this.a = new THREE.Color(l.colore); this.b = new THREE.Color(l.cuore); this.semi = Array.from({ length: l.granelli }, (_, i) => (i * 0.618) % 1); this.pos = new Float32Array(this.n * 3); this.tin = new Float32Array(this.n * 4); const mis = new Float32Array(this.n);
    for (let i = 0; i < this.n; i++) mis[i] = i < ossa.length ? alto * (0.62 + 0.18 * l.forza) : alto * 0.11;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('tinta', new THREE.BufferAttribute(this.tin, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('misura', new THREE.BufferAttribute(mis, 1));
    const m = new THREE.ShaderMaterial({ vertexShader: VERTICE, fragmentShader: PIXEL, uniforms: { uAlto: { value: 720 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); this.punti = new THREE.Points(g, m); this.punti.frustumCulled = false; this.punti.renderOrder = 2; this.punti.name = 'lume';
    this.punti.onBeforeRender = (r) => { m.uniforms.uAlto!.value = r.getCurrentViewport(vista).w; };
  }
  /** t: secondi; radice: il famiglio, perché le ossa sono nel mondo e i punti nel suo spazio */
  passo(t: number, radice: THREE.Object3D) {
    radice.updateWorldMatrix(true, true); const { pos, tin, l, alto } = this, k = this.ossa.length, resp = 0.82 + 0.18 * Math.sin(t * 2.1);
    this.ossa.forEach((o, i) => { v.setFromMatrixPosition(o.matrixWorld); radice.worldToLocal(v); v.toArray(pos, i * 3); this.a.toArray(tin, i * 4); tin[i * 4 + 3] = (0.09 + 0.25 * BUIO.value) * l.forza * resp * (i ? 0.8 : 1); });
    for (let i = 0; i < l.granelli; i++) { const s = this.semi[i]!, u = (t * (0.22 + 0.1 * s) + s) % 1, g = s * 40 + Math.floor(t * (0.22 + 0.1 * s) + s) * 2.4, da = this.ossa.length ? (i % this.ossa.length) * 3 : 0, r = alto * (0.12 + 0.3 * u), j = k + i; pos[j * 3] = pos[da]! + Math.sin(g + u * 3) * r; pos[j * 3 + 1] = pos[da + 1]! + alto * (0.05 + 0.75 * u); pos[j * 3 + 2] = pos[da + 2]! + Math.cos(g + u * 3) * r; this.b.toArray(tin, j * 4); tin[j * 4 + 3] = (0.7 + 0.8 * BUIO.value) * Math.sin(Math.PI * u) * l.forza; }
    const g = this.punti.geometry; g.getAttribute('position').needsUpdate = true; g.getAttribute('tinta').needsUpdate = true;
  }
  libera() { this.punti.geometry.dispose(); (this.punti.material as THREE.Material).dispose(); }
}
