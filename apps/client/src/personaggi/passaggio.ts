// Mettere e togliere arma e armatura senza scatti. L'armatura: una luce sale dai piedi e ricopre il corpo, sotto cambia l'abito, poi la luce si ritira dal basso e lo scopre.
// L'arma: la lama si accende, si ritira nell'elsa, e quella nuova cresce dalla mano. Un solo programma per tutto: è una pelle sopra le maglie vere, i loro materiali non si toccano.
import * as THREE from 'three';

const VERTICI = /* glsl */ `uniform float uGonfia; varying vec3 vMondo; varying vec3 vNorma; varying vec3 vOcchio; varying vec3 vPosto;
#include <common>
#include <skinning_pars_vertex>
void main() {
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>
  vNorma = normalize(transformedNormal); vPosto = position;
  #include <begin_vertex>
  #include <skinning_vertex>
  vec4 mv = modelViewMatrix * vec4(transformed, 1.); mv.xyz += vNorma * uGonfia; vOcchio = -mv.xyz; vMondo = (inverse(viewMatrix) * mv).xyz; gl_Position = projectionMatrix * mv;
}`;
const FRAMMENTI = /* glsl */ `uniform vec3 uA; uniform vec3 uB; uniform vec2 uTra; uniform float uT; uniform float uGrana; uniform float uPieno; uniform vec3 uTinta; varying vec3 vMondo; varying vec3 vNorma; varying vec3 vOcchio; varying vec3 vPosto;
float caso(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float nube(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(caso(i), caso(i + vec3(1, 0, 0)), f.x), mix(caso(i + vec3(0, 1, 0)), caso(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(caso(i + vec3(0, 0, 1)), caso(i + vec3(1, 0, 1)), f.x), mix(caso(i + vec3(0, 1, 1)), caso(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
void main() {
  vec3 asse = uB - uA; float k = dot(vMondo - uA, asse) / max(dot(asse, asse), 1e-5); vec3 q = (vMondo - uA) * 9.;
  float g = (nube(q) * .65 + nube(q * 2.7) * .35 - .5) * uGrana, h = k + g, sotto = uTra.y - h, sopra = h - uTra.x; if (sotto < 0. || sopra < 0.) discard;
  vec3 n = normalize(vNorma); float faccia = abs(dot(n, normalize(vOcchio))), orlo = pow(1. - faccia, 2.4), luce = .5 + .5 * n.y, filo = exp(-min(sotto, sopra) * 20.); // oro fuso: fondo scuro, bordi e vene accesi, forma leggibile
  float v = abs(nube(vec3(q.x * .9, q.y * .5 - uT * 7., q.z * .9)) - .5), vene = smoothstep(.055, .0, v);
  vec3 c = uTinta * uTinta * (.03 + .22 * luce * luce) + uTinta * (1.5 * orlo + 1.1 * vene + uPieno) + mix(uTinta, vec3(1., .93, .8), .6) * filo * 2.8;
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const SCINTILLE_V = /* glsl */ `attribute vec4 dati; uniform float uT; uniform float uGrande; varying float vVita;
void main() { float eta = uT - dati.x; vVita = eta < 0. ? 0. : max(0., 1. - eta / .55); vec3 p = position; p.y += eta * (.35 + .5 * dati.y); p.xz *= 1. + eta * .5 * dati.z; vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = vVita > 0. ? uGrande * (.4 + dati.w) * sqrt(vVita) / -mv.z : 0.; }`;
const SCINTILLE_F = /* glsl */ `uniform vec3 uTinta; varying float vVita; void main() { float d = length(gl_PointCoord - .5) * 2.; if (d > 1. || vVita <= 0.) discard; gl_FragColor = vec4(mix(uTinta, vec3(1., .96, .88), .5) * 2.2, pow(1. - d, 1.6) * vVita);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
const TINTE = { solenne: new THREE.Color(1.0, 0.47, 0.11), umbrar: new THREE.Color(0.36, 0.26, 1.0) };
type Pelle = THREE.ShaderMaterial; const riposte: Pelle[] = [], polveri: THREE.Points[] = [];
/** le pelli non si buttano: si tengono da parte, così il programma resta pronto */
const pelle = (): Pelle => riposte.pop() ?? new THREE.ShaderMaterial({ vertexShader: VERTICI, fragmentShader: FRAMMENTI, side: THREE.DoubleSide, uniforms: { uGonfia: { value: 0.006 }, uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3(0, 1, 0) }, uTra: { value: new THREE.Vector2(-9, -9) }, uT: { value: 0 }, uGrana: { value: 0.1 }, /** luce piena: la lama è tutta accesa, il corpo no */ uPieno: { value: 0 }, uTinta: { value: new THREE.Color() } } });
const COPRE = 0.26, SCOPRE = 0.28, FINE = 0.86;
/** scintille lungo il fronte che scopre l'armatura: nascono all'altezza a cui passa la luce */
function polvere(): THREE.Points {
  const p = polveri.pop(); if (p) return p; const n = 64, a = new Float32Array(n * 3), d = new Float32Array(n * 4); let s = 9; const c = () => (s = (s * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { const k = c(), g = c() * 6.283, r = 0.2 + c() * 0.22; a.set([Math.sin(g) * r, k * 1.75, Math.cos(g) * r], i * 3); d.set([SCOPRE + k * (FINE - SCOPRE) * 0.86, c(), c(), c()], i * 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('dati', new THREE.BufferAttribute(d, 4));
  const o = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: SCINTILLE_V, fragmentShader: SCINTILLE_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uGrande: { value: 26 }, uTinta: { value: new THREE.Color() } } })); o.frustumCulled = false; o.name = 'passaggio'; return o;
}
/** maglie finte da dare al motore all'avvio: i programmi si preparano prima della prima volta */
export function daScaldare(): THREE.Object3D { const g = new THREE.Group(), b = new THREE.BufferGeometry(), m = pelle(); g.add(new THREE.SkinnedMesh(b, m), new THREE.Mesh(b, m), polvere()); riposte.push(m); return g; }

/** una pelle di luce sopra alcune maglie, dalle stesse ossa */
class Rivestimento {
  readonly m = pelle(); private copie: THREE.Mesh[] = [];
  constructor(maglie: THREE.Mesh[], tinta: THREE.Color, gonfia: number, grana: number, pieno = 0) {
    const u = this.m.uniforms; u.uTinta.value.copy(tinta); u.uGonfia.value = gonfia; u.uGrana.value = grana; u.uPieno.value = pieno; u.uTra.value.set(-9, -9);
    for (const s of maglie) { const k = s as THREE.SkinnedMesh, n = k.isSkinnedMesh ? new THREE.SkinnedMesh(s.geometry, this.m) : new THREE.Mesh(s.geometry, this.m); n.position.copy(s.position); n.quaternion.copy(s.quaternion); n.scale.copy(s.scale); n.name = 'passaggio'; n.frustumCulled = false; if (k.isSkinnedMesh) (n as unknown as THREE.SkinnedMesh).bind(k.skeleton, k.bindMatrix); s.parent?.add(n); this.copie.push(n); }
  }
  tra(da: number, a: number, t: number) { this.m.uniforms.uTra.value.set(da, a); this.m.uniforms.uT.value = t; }
  via() { for (const c of this.copie) c.removeFromParent(); this.copie.length = 0; riposte.push(this.m); }
}
export interface Corpo { radice: THREE.Object3D; /** maglie del corpo che si vedono adesso */ maglie(): THREE.Mesh[]; /** i ferri in mano, con base e punta della lama */ ferri(): { o: THREE.Object3D; base: THREE.Object3D; punta: THREE.Object3D }[]; /** il ferro si vede o no */ mostra(si: boolean): void; regno(): 'solenne' | 'umbrar' }
const S = THREE.MathUtils.smoothstep, su = (t: number, a: number, b: number) => -0.12 + 1.42 * S(t, a, b), a = new THREE.Vector3(), b = new THREE.Vector3();
const maglieDi = (o: THREE.Object3D) => { const l: THREE.Mesh[] = []; o.traverse((q) => { if ((q as THREE.Mesh).isMesh && q.name !== 'passaggio' && !(q.parent?.name === 'passaggio') && q.visible) l.push(q as THREE.Mesh); }); return l; };

export class Passaggio {
  private veste: { t: number; pelle: Rivestimento; polvere: THREE.Points; scambia: (() => void) | null } | null = null;
  private lama: { t: number; pelli: Rivestimento[]; scambia: (() => void) | null; dopo: boolean } | null = null;
  constructor(private c: Corpo) {}
  /** le maglie vere del ferro nascoste mentre la luce lo sostituisce; il ferro resta, perché la pelle di luce ci sta attaccata */ private via: THREE.Mesh[] = [];
  private nascondi() { for (const f of this.c.ferri()) for (const m of maglieDi(f.o)) { m.visible = false; this.via.push(m); } }
  private ridai() { for (const m of this.via) m.visible = true; this.via.length = 0; }
  armatura(scambia: () => void) {
    if (this.veste) this.chiudiVeste(); const m = this.c.maglie(); if (!m.length) return scambia(); const tinta = TINTE[this.c.regno()], p = polvere(); (p.material as THREE.ShaderMaterial).uniforms.uTinta.value.copy(tinta); (p.material as THREE.ShaderMaterial).uniforms.uT.value = 0; this.c.radice.add(p);
    this.veste = { t: 0, pelle: new Rivestimento(m, tinta, 0.007, 0.13), polvere: p, scambia };
  }
  /** prima: c'era un ferro in mano; dopo: ce ne sarà uno */
  arma(prima: boolean, dopo: boolean, scambia: () => void) { if (this.lama) this.chiudiLama(); this.lama = { t: prima ? 0 : 0.28, pelli: prima ? this.accendi() : [], scambia, dopo }; if (!prima) this.aggiorna(0); }
  private accendi() { return this.c.ferri().map((f) => new Rivestimento(maglieDi(f.o), TINTE[this.c.regno()], 0.004, 0.05, 1.7)); }
  private chiudiVeste() { const v = this.veste!; this.veste = null; v.pelle.via(); v.polvere.removeFromParent(); polveri.push(v.polvere); v.scambia?.(); }
  private chiudiLama() { const l = this.lama!; this.lama = null; for (const p of l.pelli) p.via(); this.ridai(); l.scambia?.(); this.c.mostra(l.dopo); }
  aggiorna(dt: number) {
    const v = this.veste; if (v) {
      v.t += dt; if (v.scambia && v.t >= COPRE) { const f = v.scambia; v.scambia = null; v.pelle.via(); f(); v.pelle = new Rivestimento(this.c.maglie(), TINTE[this.c.regno()], 0.007, 0.13); }
      if (v.t >= FINE) this.chiudiVeste(); else { const u = v.pelle.m.uniforms; this.c.radice.getWorldPosition(a); u.uA.value.copy(a); u.uB.value.copy(a); u.uB.value.y += 1.9; v.pelle.tra(v.scambia ? -9 : su(v.t, SCOPRE, FINE), v.scambia ? su(v.t, 0, COPRE - 0.02) : 9, v.t); (v.polvere.material as THREE.ShaderMaterial).uniforms.uT.value = v.t; }
    }
    const l = this.lama; if (!l) return; l.t += dt;
    if (l.scambia && l.t >= 0.28) { const f = l.scambia; l.scambia = null; for (const p of l.pelli) p.via(); l.pelli = []; this.ridai(); f(); if (!l.dopo) return this.chiudiLama(); this.c.mostra(true); l.pelli = this.accendi(); }
    if (l.t >= 0.82) return this.chiudiLama(); if (l.t >= 0.12 && l.t < 0.5) this.nascondi(); else this.ridai();
    this.c.ferri().forEach((f, i) => { const p = l.pelli[i]; if (!p) return; f.base.getWorldPosition(a); f.punta.getWorldPosition(b); p.m.uniforms.uB.value.copy(b); p.m.uniforms.uA.value.copy(a).addScaledVector(b.sub(a), -0.45);
      const t = l.t; p.tra(t < 0.5 ? -9 : su(t, 0.5, 0.82), t < 0.12 ? su(t, 0, 0.11) : t < 0.28 ? su(t, 0.28, 0.12) : t < 0.5 ? su(t, 0.28, 0.49) : 9, t); });
  }
  /** finisce subito quello che è in corso */ chiudi() { if (this.veste) this.chiudiVeste(); if (this.lama) this.chiudiLama(); }
  libera() { if (this.veste) { this.veste.scambia = null; this.chiudiVeste(); } if (this.lama) { this.lama.scambia = null; this.chiudiLama(); } }
}
