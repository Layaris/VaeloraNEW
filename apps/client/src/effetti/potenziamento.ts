// Il bagliore degli oggetti potenziati dal Fabbro: da +7 a +9 arma e armatura luccicano, ognuno con la sua firma (docs/33).
//   +4..+6 metallo appena più lucido · +7 una lama di luce chiara corre dall'elsa alla punta · +8 filo del taglio acceso e stelle a quattro punte
//   +9 onde continue nel colore del regno, scintille che si staccano e salgono, alone e piccola scia
// Due strati soli: il riflesso sta nello shader del materiale che c'è già (nessun disegno in più, solo sul metallo: volto e stoffe restano com'erano);
// stelle, scintille e aloni di TUTTI i personaggi sono un disegno solo a istanze. Niente luci vere, niente oggetti creati durante il gioco.
// Non è un'abilità: niente fiamme (quelle sono di LamaViva). Se un'abilità accende la lama o il corpo, questo bagliore si abbassa.
import * as THREE from 'three';
import type { SchedaEntita } from '@vaelora/protocol';
import type { Qualita } from '../grafica/qualita.ts';
import { copre, FUSIONE } from './fusione.ts';

// ------------------------------------------------ LA TABELLA: qui si ritocca tutto
export interface Strato {
  /** quanto il metallo si fa liscio, 0..1 */ lucido: number;
  /** secondi fra un riflesso e il successivo */ ogni: number;
  /** secondi che il riflesso impiega a percorrere il pezzo */ corsa: number;
  /** larghezza del riflesso: parte della lama, oppure metri sull'armatura */ largo: number;
  /** luce del riflesso */ luce: number;
  /** luce ferma sul filo del taglio (arma) o sui profili del metallo (armatura) */ filo: number;
  /** onde continue di colore */ onde: number;
  /** quanto il metallo stesso prende il colore del regno, 0..1 */ tinge: number;
  /** alone attorno alla lama, 0..1 */ alone: number;
  /** stelle nate al secondo, addosso al metallo */ stelle: number;
  /** metri dal centro alla punta della stella */ grande: number;
  /** 0 = puntino, 1 = quattro punte nette */ punte: number;
  /** scintille al secondo che si staccano e salgono */ salgono: number;
  /** copie dell'alone lasciate indietro dalla lama che si muove */ scia: number;
}
type Grado = 6 | 7 | 8 | 9;
export const GRADI: Record<Grado, { arma: Strato; armatura: Strato }> = {
  6: { arma: { lucido: 0.45, ogni: 9, corsa: 1, largo: 0.1, luce: 0, filo: 0, onde: 0, tinge: 0, alone: 0, stelle: 0, grande: 0, punte: 0, salgono: 0, scia: 0 },
    armatura: { lucido: 0.4, ogni: 9, corsa: 1, largo: 0.1, luce: 0, filo: 0, onde: 0, tinge: 0, alone: 0, stelle: 0, grande: 0, punte: 0, salgono: 0, scia: 0 } },
  7: { arma: { lucido: 0.7, ogni: 2.4, corsa: 0.7, largo: 0.095, luce: 3.2, filo: 0.15, onde: 0, tinge: 0, alone: 0, stelle: 2.4, grande: 0.06, punte: 0.6, salgono: 0, scia: 0 },
    armatura: { lucido: 0.6, ogni: 3.4, corsa: 1.1, largo: 0.085, luce: 3, filo: 0.15, onde: 0, tinge: 0, alone: 0, stelle: 1.7, grande: 0.046, punte: 0.6, salgono: 0, scia: 0 } },
  8: { arma: { lucido: 0.85, ogni: 1.5, corsa: 0.7, largo: 0.105, luce: 3.3, filo: 1.7, onde: 0, tinge: 0.3, alone: 0.6, stelle: 5, grande: 0.085, punte: 1, salgono: 0, scia: 0 },
    armatura: { lucido: 0.75, ogni: 2.2, corsa: 1.1, largo: 0.08, luce: 3, filo: 0.9, onde: 0, tinge: 0.05, alone: 0, stelle: 3.6, grande: 0.062, punte: 1, salgono: 0, scia: 0 } },
  9: { arma: { lucido: 1, ogni: 1.1, corsa: 0.8, largo: 0.15, luce: 2.6, filo: 2.2, onde: 1.5, tinge: 0.75, alone: 1, stelle: 8, grande: 0.11, punte: 1, salgono: 12, scia: 2 },
    armatura: { lucido: 0.9, ogni: 1.7, corsa: 1.15, largo: 0.1, luce: 3, filo: 1.6, onde: 1.35, tinge: 0.52, alone: 0, stelle: 9, grande: 0.075, punte: 1, salgono: 2.5, scia: 0 } },
};
const C = (r: number, g: number, b: number) => new THREE.Color(r, g, b);
/** cuore = il riflesso, vivo = filo, onde e aloni. Fino a +8 la luce è chiara; a +9 prende il colore del regno */
export const TINTE: Record<'solenne' | 'umbrar', Record<Grado, { cuore: THREE.Color; vivo: THREE.Color }>> = {
  solenne: { 6: { cuore: C(1, 1, 1), vivo: C(1, 1, 1) }, 7: { cuore: C(1, 0.96, 0.86), vivo: C(0.8, 0.86, 1) }, 8: { cuore: C(0.92, 0.97, 1), vivo: C(0.5, 0.76, 1.1) }, 9: { cuore: C(1.3, 0.74, 0.2), vivo: C(0.12, 0.52, 1.3) } },
  umbrar: { 6: { cuore: C(1, 1, 1), vivo: C(1, 1, 1) }, 7: { cuore: C(0.9, 0.95, 1), vivo: C(0.85, 0.85, 1) }, 8: { cuore: C(0.94, 0.92, 1), vivo: C(0.62, 0.42, 1.2) }, 9: { cuore: C(0.72, 0.28, 1.4), vivo: C(0.3, 0.85, 1.15) } },
};
/** metri: da dove comincia a calare e dove è spento */ export const CALA = 15, SPENTO = 25;
/** quante stelle, scintille e aloni in tutta la scena, e quanto fitti */
export const QUANTE: Record<Qualita, { posti: number; fitto: number; aloni: boolean }> = { bassa: { posti: 48, fitto: 0.3, aloni: false }, media: { posti: 220, fitto: 1, aloni: true }, alta: { posti: 360, fitto: 1, aloni: true }, ultra: { posti: 480, fitto: 1.15, aloni: true } };
/** quando il grado sale: quanto dura il lampo e quante stelle lancia */ const LAMPO = 0.9, LAMPO_STELLE = 12;

// ------------------------------------------------ logica pura (provata in potenziamento.test.ts)
/** quale firma porta un oggetto a quel grado; null = nessuna */
export const firma = (piu: number | undefined): Grado | null => (!piu || piu < 4 ? null : piu < 7 ? 6 : (Math.min(9, Math.floor(piu)) as Grado));
/** quanto si vede a quella distanza dalla camera, 0..1 */
export const vicinanza = (d: number) => { const k = Math.max(0, Math.min(1, (SPENTO - d) / (SPENTO - CALA))); return k * k * (3 - 2 * k); };

// ------------------------------------------------ il riflesso, dentro il materiale
const TEMPO = { value: 0 }, PIENO = { value: 1 }, NULLO = { value: 0 };
interface Vive { forza: THREE.IUniform<number>; lampo: THREE.IUniform<number> }
const COMUNI: Vive = { forza: PIENO, lampo: NULLO };
const V_TESTA = 'uniform vec3 bDa; uniform vec3 bPer; attribute float aFilo; varying vec3 vBp; varying float vBf; varying float vBfase;\n';
const V_CORPO = '#include <begin_vertex>\nvBp = (position - bDa) * bPer; vBf = aFilo; vBfase = dot(modelMatrix[3].xz, vec2(.043, .071));'; // la fase viene dal posto: due vicini non luccicano insieme e camminando il riflesso scorre
const F_TESTA = 'uniform float bTempo; uniform float bForza; uniform float bLampo; uniform vec4 bA; uniform vec4 bB; uniform vec3 bCuore; uniform vec3 bVivo; varying vec3 vBp; varying float vBf; varying float vBfase;\n';
// bA: lucido, ogni, corsa, largo. bB: luce, filo, onde, tinge.
const F_CORPO = (arma: boolean) => `#include <emissivemap_fragment>
{ float metallo = smoothstep(.42, .88, metalnessFactor), presso = bForza * (1. - smoothstep(${CALA.toFixed(1)}, ${SPENTO.toFixed(1)}, vViewPosition.z));
  vec3 bv = normalize(vViewPosition); float taglio = 1. - abs(dot(normal, bv)); vec3 br = reflect(-bv, normal);
  roughnessFactor *= 1. - .5 * bA.x * metallo; ${arma ? 'metallo = max(metallo, .55);' : ''}
  ${arma ? 'float s = vBp.y + vBp.x * .55, dentro = smoothstep(-.03, .02, vBp.y);' : 'float s = length((vBp - vec3(0., 1.18, 0.)) * vec3(1., .85, 1.)), dentro = 1. - .85 * smoothstep(.9, 1.1, s); s += .06 * br.x;'}
  float giro = fract(bTempo / bA.y + vBfase) * bA.y / bA.z, dove = giro * ${arma ? '1.35 - .18' : '1.35 - .12'};
  float d = (s - dove) / bA.w, passa = exp(-d * d) + .45 * exp(-pow((s - dove + bA.w * 2.1) / (bA.w * .32), 2.)); // un riflesso pieno e, subito dietro, una riga sottile: come il cielo su un ferro molato
  passa *= .55 + .45 * smoothstep(-.2, .7, br.y);
  float fil = ${arma ? 'smoothstep(.62, .97, vBf) * (.62 + .38 * sin(vBp.y * 9. - bTempo * 3.1))' : 'pow(taglio, 2.2)'};
  float onda = .5 + .5 * sin(s * ${arma ? '10.' : '7.'} - bTempo * 2.7 + 1.5 * sin(s * 4.3 + bTempo * 1.1) + br.x * 2.4 + br.y * 1.6); onda *= onda * onda; float cambia = .5 + .5 * sin(s * 5.2 - bTempo * 1.9 + br.y * 2.);
  vec3 luce = mix(bCuore, vec3(1.), .25) * passa * bB.x + mix(bCuore, bVivo, ${arma ? '(bB.z > 0. ? .3 : .6)' : '.35'}) * fil * bB.y + mix(bVivo, bCuore, smoothstep(${arma ? '.12, .45' : '.05, .35'}, cambia)) * onda * bB.z * (.6 + .4 * taglio);
  { float chiaro = dot(diffuseColor.rgb, vec3(.3, .6, .1)); vec3 regno = mix(bVivo, bCuore, smoothstep(${arma ? '.08, .36' : '.02, .22'}, cambia)); diffuseColor.rgb = mix(diffuseColor.rgb, regno * chiaro * ${arma ? '1.25' : '1.5'}, bB.w * metallo * presso * ${arma ? 'dentro' : '1.'}); } // il ferro stesso riflette il colore del regno
  luce += (bCuore + .35) * bLampo * (.35 + 1.3 * taglio);
  vec3 pasta = sqrt(clamp(diffuseColor.rgb, 0., 1.)); float rilievo = .35 + .95 * pow(clamp(normal.y * .55 + normal.z * .5 + normal.x * .2 + .12, 0., 1.), 1.6); /* la luce segue il cesello: i solchi restano scuri, mai una macchia piatta */
  luce *= ${arma ? 'mix(pasta * 1.25, vec3(1.), .35) * rilievo' : 'mix(pasta, diffuseColor.rgb * 1.6, .45) * (.2 + 1.35 * rilievo * rilievo)'};
  totalEmissiveRadiance += luce * metallo * dentro * presso; }`;

const variante = new WeakMap<THREE.Material, Map<string, THREE.MeshStandardMaterial>>(), sotto = new WeakMap<THREE.Material, THREE.MeshStandardMaterial>();
/** il materiale com'era prima del bagliore: chi cambia i colori del regno parte da questo */
export const senzaBagliore = <T extends THREE.Material>(m: T): T => (sotto.get(m) as unknown as T) ?? m;
interface Pezzo { arma: boolean; da: THREE.Vector3; per: THREE.Vector3 }
function lucida(m: THREE.MeshStandardMaterial, g: Grado, regno: 'solenne' | 'umbrar', p: Pezzo, vive: Vive, chiave: string) {
  let voci = variante.get(m); if (!voci) variante.set(m, (voci = new Map())); const k = `${g}${regno}${chiave}`; let n = voci.get(k); if (n) return n;
  n = m.clone(); const prima = m.onBeforeCompile, nome = m.customProgramCacheKey(), t = GRADI[g][p.arma ? 'arma' : 'armatura'], c = TINTE[regno][g];
  const u = { bTempo: TEMPO, bForza: vive.forza, bLampo: vive.lampo, bA: { value: new THREE.Vector4(t.lucido, t.ogni, t.corsa, t.largo) }, bB: { value: new THREE.Vector4(t.luce, t.filo, t.onde, t.tinge) }, bCuore: { value: c.cuore }, bVivo: { value: c.vivo }, bDa: { value: p.da }, bPer: { value: p.per } };
  n.onBeforeCompile = (s, r) => {
    prima.call(m, s, r); Object.assign(s.uniforms, u); s.vertexShader = V_TESTA + s.vertexShader.replace('#include <begin_vertex>', V_CORPO);
    s.fragmentShader = F_TESTA + s.fragmentShader.replace('#include <emissivemap_fragment>', F_CORPO(p.arma));
  };
  n.customProgramCacheKey = () => nome + (p.arma ? 'bagliore-arma' : 'bagliore'); sotto.set(n, m); voci.set(k, n); return n;
}

// ------------------------------------------------ dove nascono le stelle: punti veri del modello, trovati una volta per geometria
interface Lama { pezzo: Pezzo; punta: THREE.Vector3; /** lungo il filo e lungo il dorso, nello spazio della lama */ punti: THREE.Vector3[]; /** quanto la lama curva a metà, rispetto alla corda */ curva: THREE.Vector3 }
const lame = new WeakMap<THREE.BufferGeometry, Lama>(), TRATTI = 16;
/** base e punta nello spazio della geometria. Segna anche su ogni vertice quanto è vicino al filo (aFilo, 1 = sul taglio) */
export function studiaLama(g: THREE.BufferGeometry, base: THREE.Vector3, punta: THREE.Vector3): Lama {
  const gia = lame.get(g); if (gia) return gia; const p = g.attributes.position, idx = g.index, asse = punta.clone().sub(base), L = asse.length(), a = asse.clone().divideScalar(L), v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Vector3();
  // il lato largo della lama: fra i due assi traversi, quello con più materia
  g.computeBoundingBox(); const dim = g.boundingBox!.getSize(new THREE.Vector3()), traverso = new THREE.Vector3(dim.x >= dim.z ? 1 : 0, 0, dim.x >= dim.z ? 0 : 1); traverso.addScaledVector(a, -traverso.dot(a)).normalize();
  const min = new Float32Array(TRATTI).fill(1e9), max = new Float32Array(TRATTI).fill(-1e9), segna = (x: THREE.Vector3) => { q.copy(x).sub(base); const u = q.dot(a) / L, i = Math.floor(u * TRATTI); if (i < 0 || i >= TRATTI) return; const l = q.dot(traverso); if (l < min[i]) min[i] = l; if (l > max[i]) max[i] = l; };
  const n = idx ? idx.count : p.count, di = (i: number) => (idx ? idx.getX(i) : i); for (let i = 0; i < n; i += 3) for (let e = 0; e < 3; e++) { v.fromBufferAttribute(p, di(i + e)); w.fromBufferAttribute(p, di(i + ((e + 1) % 3))); for (let k = 0; k < 8; k++) segna(q.copy(v).lerp(w, k / 8).clone()); }
  for (let i = 0; i < TRATTI; i++) if (min[i] > max[i]) { min[i] = i ? min[i - 1] : 0; max[i] = i ? max[i - 1] : 0; }
  let gobba = 0; for (let i = 0; i < TRATTI; i++) gobba += min[i] + max[i]; const verso = gobba >= 0 ? 1 : -1; // il taglio sta sul lato che sporge
  const filo = new Float32Array(p.count); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).sub(base); const u = (v.dot(a) / L) * TRATTI - 0.5, j = Math.max(0, Math.min(TRATTI - 2, Math.floor(u))), f = Math.max(0, Math.min(1, u - j)), lo = min[j] + (min[j + 1] - min[j]) * f, hi = max[j] + (max[j + 1] - max[j]) * f; filo[i] = u < -0.6 ? -1 : Math.max(-1, Math.min(1, (verso * (v.dot(traverso) - (lo + hi) / 2)) / Math.max(1e-4, (hi - lo) / 2))); }
  g.setAttribute('aFilo', new THREE.BufferAttribute(filo, 1));
  const punti: THREE.Vector3[] = []; for (let i = 1; i < TRATTI; i++) { const lo = verso > 0 ? min[i] : max[i], hi = verso > 0 ? max[i] : min[i]; punti.push(base.clone().addScaledVector(a, ((i + 0.5) / TRATTI) * L).addScaledVector(traverso, hi)); if (i % 3 === 0) punti.push(base.clone().addScaledVector(a, ((i + 0.5) / TRATTI) * L).addScaledVector(traverso, lo)); }
  const m = TRATTI >> 1, per = new THREE.Vector3(1 / L, 1 / L, 1 / L); // si misura in lunghezze di lama: y = 0 all'elsa, 1 alla punta
  const r: Lama = { pezzo: { arma: true, da: base.clone(), per }, punta: punta.clone(), punti, curva: traverso.clone().multiplyScalar((min[m] + max[m]) / 2) }; lame.set(g, r); return r;
}
interface Punto { osso: string; p: THREE.Vector3 }
const corpi = new WeakMap<THREE.BufferGeometry, Punto[]>(), misure = new WeakMap<THREE.BufferGeometry, Pezzo & { alto: number }>();
/** porta i vertici, qualunque sia la loro scala, in metri dai piedi */
function misuraCorpo(g: THREE.BufferGeometry) {
  let r = misure.get(g); if (r) return r; g.computeBoundingBox(); const b = g.boundingBox!, alto = Math.max(1e-6, b.max.y - b.min.y), k = 1.86 / alto;
  r = { arma: false, alto, da: new THREE.Vector3((b.min.x + b.max.x) / 2, b.min.y, (b.min.z + b.max.z) / 2), per: new THREE.Vector3(k, k, k) }; misure.set(g, r); return r;
}
/** la mappa del metallo letta una volta sola dalla scheda grafica (le texture sono compresse): dice dove una stella può nascere */
const LATO = 256, mappe = new WeakMap<THREE.Texture, Uint8Array>();
function metallo(r: THREE.WebGLRenderer, t: THREE.Texture) {
  let q = mappe.get(t); if (q) return q; q = new Uint8Array(LATO * LATO * 4); const b = new THREE.WebGLRenderTarget(LATO, LATO, { depthBuffer: false }), prima = r.getRenderTarget(), m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { t: { value: t } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 u; uniform sampler2D t; void main(){ gl_FragColor=vec4(texture2D(t,u).rgb,1.); }' })); m.frustumCulled = false;
  r.setRenderTarget(b); r.render(m, new THREE.Camera()); r.readRenderTargetPixels(b, 0, 0, LATO, LATO, q); r.setRenderTarget(prima); b.dispose(); m.geometry.dispose(); (m.material as THREE.Material).dispose(); mappe.set(t, q); return q;
}
/** punti sparsi il più possibile su tutto il metallo dell'armatura: fibbia, bracciali, borchie, schinieri. Vale per qualunque armatura, anche quelle che verranno */
export function puntiCorpo(m: THREE.SkinnedMesh, r: THREE.WebGLRenderer | null, quanti = 26): Punto[] {
  const gia = corpi.get(m.geometry); if (gia) return gia; const g = m.geometry, p = g.attributes.position, uv = g.attributes.uv, oi = g.attributes.skinIndex, ow = g.attributes.skinWeight, v = new THREE.Vector3(), ossa = m.skeleton.bones, { da, per } = misuraCorpo(g);
  const mt = (m.material as THREE.MeshStandardMaterial).metalnessMap, q = r && mt && uv ? metallo(r, mt) : null, u2 = new THREE.Vector2(), buoni: number[] = []; mt?.updateMatrix();
  for (let i = 0; i < p.count; i++) { const y = (p.getY(i) - da.y) * per.y; if (y < 0.2 || y > 1.55) continue; if (q) { u2.fromBufferAttribute(uv as THREE.BufferAttribute, i).applyMatrix3(mt!.matrix); const x = Math.floor((u2.x - Math.floor(u2.x)) * LATO), z = Math.floor((u2.y - Math.floor(u2.y)) * LATO); if (q[(z * LATO + x) * 4 + 2] < 150) continue; } buoni.push(i); } // sotto le ginocchia poco, sopra il collo mai: il volto resta libero
  const punti: Punto[] = [], lontano = new Float32Array(buoni.length).fill(1e9); let k = 0; let alto = -1; buoni.forEach((i, n) => { const y = p.getY(i); if (y > alto || alto === -1) { alto = y; k = n; } });
  for (let n = 0; n < quanti && buoni.length; n++) {
    const i = buoni[k]; let o = 0, w = -1; for (let j = 0; j < 4; j++) { const x = ow.getComponent(i, j); if (x > w) { w = x; o = oi.getComponent(i, j); } } punti.push({ osso: ossa[o].name, p: v.fromBufferAttribute(p, i).applyMatrix4(m.bindMatrix).applyMatrix4(m.skeleton.boneInverses[o]).clone() });
    const x0 = p.getX(i), y0 = p.getY(i), z0 = p.getZ(i); let far = -1; for (let h = 0; h < buoni.length; h++) { const b = buoni[h], d = (p.getX(b) - x0) ** 2 + (p.getY(b) - y0) ** 2 + (p.getZ(b) - z0) ** 2; if (d < lontano[h]) lontano[h] = d; if (lontano[h] > far) { far = lontano[h]; k = h; } } if (far <= 0) break;
  }
  corpi.set(g, punti); return punti;
}

// ------------------------------------------------ stelle, scintille e aloni: un disegno solo
const VERT = `attribute vec4 iPos; attribute vec4 iCol; attribute vec4 iAsse; attribute vec4 iAltro; varying vec2 vQ; varying vec4 vCol; varying float vTipo; varying vec2 vDati; uniform float tempo;
void main(){ vCol=iCol; vTipo=iAsse.w; vQ=position.xy*2.; vDati=vec2(iAltro.w,0.); vec3 p;
 if(iAsse.w>.5){ /* alone: un nastro lungo la lama, girato verso chi guarda, un dito dietro al ferro */ float u=position.y+.5, w=u*1.07-.03; vec3 an=normalize(iAsse.xyz); p=iPos.xyz+iAsse.xyz*w+iAltro.xyz*4.*w*(1.-w); vec3 occhio=normalize(cameraPosition-p); vec3 f=cross(an,occhio); float l=length(f); p+=f/max(l,.05)*position.x*2.*iPos.w*(.55+.45*sin(3.1416*min(1.,u*.9+.08)))-occhio*.035; vDati.y=smoothstep(.0,.35,l); }
 else { float c=cos(iAltro.x), s=sin(iAltro.x); vec4 mv=viewMatrix*vec4(iPos.xyz,1.); vec2 q=vec2(vQ.x*c-vQ.y*s,vQ.x*s+vQ.y*c); mv.xyz*=1.-.05/max(.3,length(mv.xyz)); mv.xy+=q*iPos.w; gl_Position=projectionMatrix*mv; return; }
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const FRAG = `varying vec2 vQ; varying vec4 vCol; varying float vTipo; varying vec2 vDati; uniform float tempo;
void main(){ float a; vec3 c=vCol.rgb; vec2 q=abs(vQ);
 if(vTipo>.5){ float d=q.x, u=vQ.y*.5+.5; a=(exp(-d*3.2)-.04)*(1.-d)*smoothstep(0.,.12,u)*smoothstep(1.,.90,u)*vDati.y*(.78+.22*sin(u*11.-tempo*3.4+vDati.x)); }
 else { float r=length(vQ), cuore=exp(-r*r*46.), polvere=exp(-r*r*9.)*.30, lunga=exp(-q.x*(30.+34.*q.y))*pow(max(0.,1.-q.y),1.7), corta=exp(-q.y*(30.+34.*q.x*1.6))*pow(max(0.,1.-q.x*1.55),1.7);
  a=cuore+polvere+(lunga+corta)*.95*vDati.x; c=mix(c,vec3(1.15,1.12,1.05),clamp(cuore*1.3+(lunga+corta)*.35*vDati.x,0.,.92))*1.35; }
 a*=vCol.a; if(a<.006) discard; gl_FragColor=vec4(c,min(a,1.));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 ${copre(0.55)} }`;

interface Stella { di: Bagliore | null; arma: boolean; punto: number; da: number; vita: number; grande: number; giro: number; punte: number; vivo: number; /** staccata: vive nel mondo e sale */ sola: boolean; x: number; y: number; z: number; vx: number; vy: number; vz: number }
const m0 = new THREE.Vector3(), m1 = new THREE.Vector3(), m2 = new THREE.Vector3(), occhio = new THREE.Vector3(), avanti = new THREE.Vector3(), tinta = new THREE.Color();
const caso = (a: number, b: number) => a + Math.random() * (b - a);
type Aspetto = SchedaEntita['aspetto'];
/** quello che serve di un personaggio: la radice, le ossa per nome, base e punta della lama */
export interface Portatore { radice: THREE.Object3D; ossa?: Map<string, THREE.Object3D>; puntaLama?: THREE.Object3D; baseLama?: THREE.Object3D; /** chiamata quando in mano c'è un'altra arma */ armaCambiata?: () => void }

/** il bagliore di un personaggio */
export class Bagliore {
  arma: Grado | null = null; armatura: Grado | null = null; private detto = false;
  /** 1 = pieno; chi ha un'abilità accesa addosso lo abbassa */ velo = 1;
  /** quando è salito l'ultimo grado: 1 = arma, 2 = armatura, 3 = tutte e due */ private salita = 0; lampoDa = -9; resto = [0, 0, 0, 0]; lanci = 0;
  readonly vive: Vive; private maglie: { m: THREE.Mesh; pezzo: Pezzo }[] = []; lama: { m: THREE.Mesh; studio: Lama } | null = null; corpo: Punto[] = []; acceso = false;
  /** base e punta nel mondo, adesso e poco fa: per la piccola scia */ readonly storia = Array.from({ length: 3 }, () => ({ a: new THREE.Vector3(), b: new THREE.Vector3() })); storiaDa = -9;
  constructor(readonly chi: Portatore, public regno: 'solenne' | 'umbrar', private proprio: string | null, private renderer: THREE.WebGLRenderer | null = null) {
    this.vive = proprio === null ? COMUNI : { forza: { value: 1 }, lampo: { value: 0 } }; this.raccogli();
    if ('armaCambiata' in chi || 'impugna' in chi) chi.armaCambiata = () => this.raccogli();
  }
  /** trova le maglie e la lama; si rifà quando in mano arriva un'altra arma */
  raccogli() {
    this.maglie = []; this.lama = null; const { radice, puntaLama, baseLama } = this.chi; radice.updateMatrixWorld(true); let prima: (Pezzo & { alto: number }) | null = null, leggera: THREE.SkinnedMesh | null = null;
    radice.traverse((o) => {
      const m = o as THREE.SkinnedMesh; if (!m.isMesh || !(m.material as THREE.MeshStandardMaterial).isMeshStandardMaterial) return;
      if (m.isSkinnedMesh) { const c = misuraCorpo(m.geometry); if (!prima || c.alto > prima.alto * 0.9) { prima = c; leggera = m; } this.maglie.push({ m, pezzo: prima }); } // le stoffe sono più corte del corpo: si misurano con lui
      else if (puntaLama && baseLama && !this.lama) { const s = studiaLama(m.geometry, m.worldToLocal(baseLama.getWorldPosition(new THREE.Vector3())), m.worldToLocal(puntaLama.getWorldPosition(new THREE.Vector3()))); this.lama = { m, studio: s }; this.maglie.push({ m, pezzo: s.pezzo }); }
    });
    if (leggera) this.corpo = puntiCorpo(leggera, this.renderer);
  }
  /** l'aspetto detto dalla simulazione; si può richiamare quando vuole: se un grado sale parte un breve lampo */
  imposta(a: Aspetto, regno = this.regno, adesso = TEMPO.value) {
    const arma = a?.arma === undefined && !a?.piuArma ? null : firma(a?.piuArma), armatura = firma(a?.piuArmatura); let su = 0; if (this.detto) { if ((arma ?? 0) >= 7 && (arma ?? 0) > (this.arma ?? 0)) su |= 1; if ((armatura ?? 0) >= 7 && (armatura ?? 0) > (this.armatura ?? 0)) su |= 2; }
    this.arma = arma; this.armatura = armatura; this.regno = regno; this.detto = true; if (su) { this.salita = su; this.lampoDa = adesso; this.lanci = 0; }
  }
  /** come imposta, ma senza lampo: alla partenza */ scorda(a: Aspetto) { this.detto = false; this.imposta(a); this.lampoDa = -9; }
  /** 0..1, si spegne in meno di un secondo */ lampo(t: number, arma: boolean) { const e = (t - this.lampoDa) / LAMPO; return e >= 0 && e < 1 && this.salita & (arma ? 1 : 2) ? Math.min(1, e * 9) * (1 - e) ** 2 : 0; }
  /** mette o toglie il riflesso dai materiali: solo sulle maglie che si vedono, e solo se è cambiato qualcosa */
  vesti(si: boolean) {
    for (const q of this.maglie) {
      if (!q.m.visible) continue; if (this.lama && q.m === this.lama.m && !q.m.geometry.attributes.aFilo) studiaLama(q.m.geometry, this.lama.studio.pezzo.da, this.lama.studio.punta); /* l'arma ha cambiato livello di dettaglio */ const ora = q.m.material as THREE.MeshStandardMaterial, nudo = senzaBagliore(ora), g = si ? (q.pezzo.arma ? this.arma : this.armatura) : null, vuole = g ? lucida(nudo, g, this.regno, q.pezzo, this.vive, this.proprio ?? '') : nudo; if (vuole !== ora) q.m.material = vuole;
    }
    this.acceso = si;
  }
  /** dove sta adesso un punto della lama o dell'armatura */
  punto(arma: boolean, i: number, su: THREE.Vector3) { if (arma) return this.lama ? su.copy(this.lama.studio.punti[i % this.lama.studio.punti.length]).applyMatrix4(this.lama.m.matrixWorld) : null; const p = this.corpo[i % Math.max(1, this.corpo.length)], o = p && this.chi.ossa?.get(p.osso); return o ? su.copy(p.p).applyMatrix4(o.matrixWorld) : null; }
}

export class Potenziamenti {
  readonly mesh: THREE.Mesh; readonly tutti = new Set<Bagliore>(); private stelle: Stella[]; private a: THREE.InstancedBufferAttribute[]; private g = new THREE.InstancedBufferGeometry(); private n = 0; private q; private stretta = 1; private prossima = 0; private u = { tempo: TEMPO };
  constructor(private scena: THREE.Object3D, qualita: Qualita, private renderer: THREE.WebGLRenderer | null = null) {
    const q = (this.q = QUANTE[qualita]), piano = new THREE.PlaneGeometry(1, 1, 1, 6), posti = q.posti + (q.aloni ? 90 : 0); this.g.index = piano.index; this.g.setAttribute('position', piano.attributes.position);
    this.a = ['iPos', 'iCol', 'iAsse', 'iAltro'].map((n) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(posti * 4), 4); b.setUsage(THREE.DynamicDrawUsage); this.g.setAttribute(n, b); return b; }); this.g.instanceCount = 0;
    this.stelle = Array.from({ length: q.posti }, () => ({ di: null, arma: false, punto: 0, da: 0, vita: 1, grande: 0, giro: 0, punte: 0, vivo: 0, sola: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }));
    this.mesh = new THREE.Mesh(this.g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: this.u, ...FUSIONE, side: THREE.DoubleSide })); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.mesh.renderOrder = 10; this.mesh.visible = false; scena.add(this.mesh);
  }
  /** mio = il proprio personaggio: il suo riflesso si abbassa e lampeggia in modo morbido; gli altri dividono i materiali */
  per(chi: Portatore, regno: 'solenne' | 'umbrar' = 'solenne', mio = false) { const b = new Bagliore(chi, regno, mio ? 'mio' : null, this.renderer); this.tutti.add(b); return b; }
  togli(b: Bagliore) { this.tutti.delete(b); for (const s of this.stelle) if (s.di === b) s.di = null; }

  private nasce(b: Bagliore, arma: boolean, s: Strato, t: number, sola: boolean, spinta = 0) {
    let q: Stella | null = null; for (let k = 0; k < 8; k++) { const c = this.stelle[(this.prossima = (this.prossima + 1) % this.stelle.length)]; if (!c.di) { q = c; break; } } if (!q) return; // tutto occupato: una stella in meno, mai uno scatto
    const quanti = arma ? b.lama?.studio.punti.length ?? 0 : b.corpo.length; if (!quanti) return; q.punto = Math.floor(Math.random() * quanti); if (!b.punto(arma, q.punto, m0)) return;
    q.di = b; q.arma = arma; q.da = t; q.sola = sola; q.giro = caso(-0.22, 0.22); q.punte = sola ? 0.25 : s.punte; q.vivo = Math.random(); q.vita = sola ? caso(0.7, 1.3) : caso(0.34, 0.6); q.grande = sola ? s.grande * caso(0.34, 0.6) : s.grande * caso(0.6, 1.1) * (1 + spinta * 0.35);
    q.x = m0.x + caso(-0.02, 0.02); q.y = m0.y; q.z = m0.z + caso(-0.02, 0.02); q.vx = caso(-0.12, 0.12); q.vy = caso(0.3, 0.7); q.vz = caso(-0.12, 0.12);
  }
  private scrivi(x: number, y: number, z: number, w: number, c: THREE.Color, alfa: number, ax: number, ay: number, az: number, tipo: number, bx: number, by: number, bz: number, bw: number) {
    if (this.n >= this.a[0].count) return; const k = this.n++; this.a[0].setXYZW(k, x, y, z, w); this.a[1].setXYZW(k, c.r, c.g, c.b, alfa); this.a[2].setXYZW(k, ax, ay, az, tipo); this.a[3].setXYZW(k, bx, by, bz, bw);
  }
  /** a ogni fotogramma, quando i corpi sono al loro posto */
  aggiorna(dt: number, t: number, camera: THREE.Camera) {
    TEMPO.value = t; this.n = 0; occhio.setFromMatrixPosition(camera.matrixWorld); avanti.setFromMatrixColumn(camera.matrixWorld, 2).negate(); let chiede = 0;
    for (const b of this.tutti) {
      const r = b.chi.radice, dentro = r.visible && r.parent !== null; m0.setFromMatrixPosition(r.matrixWorld); const d = m0.distanceTo(occhio), davanti = m0.sub(occhio).dot(avanti) > -2, forte = Math.max(b.arma ?? 0, b.armatura ?? 0);
      if (!dentro || !forte || d > SPENTO + (b.acceso ? 2 : 0)) { if (b.acceso || (dentro && d <= SPENTO)) b.vesti(false); continue; }
      b.vesti(true); b.vive !== COMUNI && ((b.vive.forza.value = b.velo), (b.vive.lampo.value = Math.max(b.lampo(t, true), b.lampo(t, false)))); if (forte < 7 || !davanti) continue; const k = vicinanza(d) * b.velo; if (k < 0.02) continue;
      for (const arma of [true, false]) {
        const g = arma ? b.arma : b.armatura; if (!g || g < 7) continue; const s = GRADI[g][arma ? 'arma' : 'armatura'], c = TINTE[b.regno][g], i = arma ? 0 : 2, f = this.q.fitto * k * this.stretta; chiede += (s.stelle * 0.47 + s.salgono) * this.q.fitto * k;
        for (b.resto[i] += dt * s.stelle * f; b.resto[i] >= 1; b.resto[i]--) this.nasce(b, arma, s, t, false); if (this.q.aloni) for (b.resto[i + 1] += dt * s.salgono * f; b.resto[i + 1] >= 1; b.resto[i + 1]--) this.nasce(b, arma, s, t, true);
        const l = b.lampo(t, arma); if (l > 0) while (b.lanci < LAMPO_STELLE * Math.min(1, (t - b.lampoDa) / (LAMPO * 0.45))) { b.lanci++; this.nasce(b, arma, s, t, b.lanci % 3 === 0, 1); }
        if (!arma || !b.lama || !this.q.aloni || (!s.alone && l <= 0)) continue;
        // alone: dalla guardia alla punta, segue la curva della lama
        const { pezzo, punta, curva } = b.lama.studio, M = b.lama.m.matrixWorld; m0.copy(pezzo.da).applyMatrix4(M); m1.copy(punta).applyMatrix4(M).sub(m0); m2.copy(curva).transformDirection(M).multiplyScalar(curva.length() * M.getMaxScaleOnAxis());
        const respiro = 0.86 + 0.14 * Math.sin(t * 2.3 + b.resto[0]), largo = 0.13 + 0.07 * s.alone + 0.07 * l, forza = (s.alone * respiro + l * 0.6) * k, nastro = (w: number, f: number) => this.scrivi(m0.x, m0.y, m0.z, w, tinta, f, m1.x, m1.y, m1.z, 1, m2.x, m2.y, m2.z, b.resto[0]);
        tinta.copy(c.vivo).lerp(c.cuore, g === 9 ? 0 : 0.2); nastro(largo, forza * (g === 9 ? 0.6 : 1)); if (g === 9) { tinta.copy(c.cuore); nastro(largo * 0.7, forza); } // a +9 due aloni, il freddo fuori e il caldo dentro: si legge sulla terra chiara e contro il cielo
        if (!s.scia) continue; const h = b.storia; // piccola scia: l'alone di un attimo fa, solo se la lama si muove davvero ma non durante i tagli, che hanno la loro
        for (let j = 0; j < s.scia; j++) { const v = h[j], passo = v.b.distanceTo(m2.copy(m0).add(m1)); if (passo < 0.03 || passo > 0.6) continue; tinta.copy(c.vivo); this.scrivi(v.a.x, v.a.y, v.a.z, 0.09, tinta, 0.34 * k * Math.min(1, passo * 7) * (1 - passo / 0.6) / (j + 1), v.b.x - v.a.x, v.b.y - v.a.y, v.b.z - v.a.z, 1, 0, 0, 0, 0); }
        if (t - b.storiaDa > 0.04) { b.storiaDa = t; const u = h.pop()!; u.a.copy(m0); u.b.copy(m0).add(m1); h.unshift(u); }
      }
    }
    this.stretta = chiede > this.q.posti * 0.8 ? (this.q.posti * 0.8) / chiede : 1; // folla: ne hanno tutti un po' meno
    for (const s of this.stelle) {
      const b = s.di; if (!b) continue; const e = (t - s.da) / s.vita, g = s.arma ? b.arma : b.armatura; if (e >= 1 || e < 0 || !g || g < 7 || !b.acceso) { s.di = null; continue; }
      if (s.sola) { s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; m0.set(s.x, s.y, s.z); } else if (!b.punto(s.arma, s.punto, m0)) { s.di = null; continue; }
      const d = m0.distanceTo(occhio), k = vicinanza(d) * b.velo, c = TINTE[b.regno][g], apre = s.sola ? Math.min(1, e * 6) * (1 - e) : Math.sin(Math.PI * Math.min(1, e * 1.05)) ** 1.6, lontana = Math.min(2.1, Math.max(1, d / 5)); // da lontano la stella non rimpicciolisce del tutto: la firma si legge a colpo d'occhio
      tinta.copy(c.cuore).lerp(c.vivo, g === 9 ? (s.vivo > 0.62 ? 0.9 : 0.05) : s.vivo * 0.6); this.scrivi(m0.x, m0.y, m0.z, s.grande * lontana * (0.45 + 0.55 * apre), tinta, apre * k, 0, 0, 0, 0, s.giro + e * 0.35, 0, 0, s.punte);
    }
    this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) for (const b of this.a) b.needsUpdate = true;
  }
  /** per la preparazione iniziale: gli shader si compilano prima di giocare */ mostra(si: boolean) { this.mesh.visible = si; }
  libera() { this.scena.remove(this.mesh); this.g.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
