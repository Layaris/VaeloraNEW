// Quello che un famiglio lascia sul terreno: l'ombra stretta sotto le zampe e, al buio, la luce della sua coda che batte per terra.
// L'ombra del sole ha punti di quattro centimetri: le zampe di una volpe ne misurano tre e non ci finivano dentro, così la bestiola sembrava sospesa. Un disegno solo per famiglio, e solo da vicino.
import * as THREE from 'three';
import { BUIO, type Luce } from './luce-famiglio.ts';

const VERTICE = 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const PIXEL = `varying vec2 vP; uniform vec3 uZampe[4]; uniform vec4 uCorpo; uniform float uRaggio; uniform float uSotto; uniform vec3 uTorce[2]; uniform vec3 uLuce; uniform float uLargo;
void main() {
  vec2 ab = uCorpo.zw - uCorpo.xy, q = vP - uCorpo.xy; float t = clamp(dot(q, ab) / max(1e-5, dot(ab, ab)), 0., 1.), d = length(q - ab * t) / uRaggio;
  float a = 1. - .62 * uSotto * exp(-d * d * 1.5);
  for (int i = 0; i < 4; i++) { vec2 z = (vP - uZampe[i].xy) / (uRaggio * .36); a *= 1. - .86 * uZampe[i].z * exp(-dot(z, z)); }
  float bordo = 1. - smoothstep(.72, 1., length(vP) / uLargo), l = 0.; for (int i = 0; i < 2; i++) { vec2 z = (vP - uTorce[i].xy) / (uRaggio * 2.6); l += uTorce[i].z * exp(-dot(z, z)); }
  gl_FragColor = vec4(uLuce * l * bordo, (1. - a) * bordo);
  #include <colorspace_fragment>
}`;
const v = new THREE.Vector3(), su = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
export class Terra {
  readonly maglia: THREE.Mesh; private u; private piedi: THREE.Object3D[]; private torce: THREE.Object3D[]; /** quanto sta alta ogni giuntura quando la zampa è a terra */ private basse: number[]; private largo: number;
  constructor(nodi: Map<string, THREE.Object3D>, private alto: number, private luce: Luce | undefined) {
    const di = (l: string[]) => l.map((n) => nodi.get(n)).filter((n): n is THREE.Object3D => !!n); this.piedi = di(['mano_s', 'mano_d', 'piede_s', 'piede_d']); this.basse = this.piedi.map(() => Infinity); this.torce = di(luce?.ossa ?? []).slice(0, 2); this.largo = alto * 1.7 + 0.2;
    this.u = { uZampe: { value: Array.from({ length: 4 }, () => new THREE.Vector3()) }, uCorpo: { value: new THREE.Vector4() }, uRaggio: { value: Math.max(0.09, alto * 0.24) }, uSotto: { value: 1 }, uTorce: { value: [new THREE.Vector3(), new THREE.Vector3()] }, uLuce: { value: new THREE.Color(luce?.terra ?? luce?.colore ?? '#000') }, uLargo: { value: this.largo } };
    const m = new THREE.ShaderMaterial({ vertexShader: VERTICE, fragmentShader: PIXEL, uniforms: this.u, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    this.maglia = new THREE.Mesh(new THREE.PlaneGeometry(this.largo * 2, this.largo * 2).rotateX(-Math.PI / 2), m); this.maglia.name = 'terra'; this.maglia.renderOrder = 1; this.maglia.position.y = 0.012;
  }
  /** da chiamare con la bestiola ferma in piedi: si segna a che altezza stanno le giunture quando le zampe toccano terra. Prenderle dal minimo visto non va: comparendo si rimpicciolisce fino a terra */
  misura(radice: THREE.Object3D) { radice.updateWorldMatrix(true, true); this.piedi.forEach((o, i) => { v.setFromMatrixPosition(o.matrixWorld); this.basse[i] = radice.worldToLocal(v).y; }); }
  /** radice: il famiglio; suolo: la quota del terreno, per stendersi anche su una salita */
  passo(radice: THREE.Object3D, distanza: number, suolo?: (x: number, z: number) => number) {
    this.maglia.visible = distanza < 22; if (!this.maglia.visible) return; radice.updateWorldMatrix(true, true); const { u } = this, z = u.uZampe.value, davanti = new THREE.Vector2(), dietro = new THREE.Vector2(); let nd = 0, np = 0, minima = Infinity;
    this.piedi.forEach((o, i) => {
      v.setFromMatrixPosition(o.matrixWorld); radice.worldToLocal(v); const h = Math.max(0, v.y - this.basse[i]!); minima = Math.min(minima, h); const mano = o.name.startsWith('mano');
      z[i]!.set(v.x, v.z, Math.exp(-h * 22)); if (mano) { davanti.x += v.x; davanti.y += v.z; nd++; } else { dietro.x += v.x; dietro.y += v.z; np++; }
    });
    if (nd) davanti.multiplyScalar(1 / nd); if (np) dietro.multiplyScalar(1 / np); if (!nd) davanti.copy(dietro); u.uCorpo.value.set(davanti.x, davanti.y, dietro.x, dietro.y); u.uSotto.value = Number.isFinite(minima) ? Math.exp(-minima * 5) : 0;
    this.torce.forEach((o, i) => { v.setFromMatrixPosition(o.matrixWorld); radice.worldToLocal(v); u.uTorce.value[i]!.set(v.x, v.z, this.luce && BUIO.value > 0.02 ? BUIO.value * this.luce.forza * 0.085 * Math.exp(-Math.max(0, v.y) * 0.9) : 0); });
    // si stende sul terreno: quattro assaggi intorno
    if (suolo) { const p = radice.position, r = this.alto * 0.7 + 0.1, a = radice.rotation.y, s = Math.sin(a), c = Math.cos(a), dz = (suolo(p.x + s * r, p.z + c * r) - suolo(p.x - s * r, p.z - c * r)) / (2 * r), dx = (suolo(p.x + c * r, p.z - s * r) - suolo(p.x - c * r, p.z + s * r)) / (2 * r); this.maglia.quaternion.setFromUnitVectors(Y, su.set(-dx, 1, -dz).normalize()); this.maglia.position.y = suolo(p.x, p.z) - p.y + 0.012; }
  }
  libera() { this.maglia.geometry.dispose(); (this.maglia.material as THREE.Material).dispose(); }
}
