// Le persone del Borgo: modelli condivisi, movimenti propri, meno lavoro quando sono lontane.
import * as THREE from 'three';
import { clone as clonaScheletro } from 'three/addons/utils/SkeletonUtils.js';
import { caricaMappa, PERSONE_BORGO } from '@vaelora/mappe';
import { arricchisci, caricaModello } from '../grafica/carica.ts';
import { dopo as poi } from '../grafica/dopo.ts';
import { Cammino } from './giri.ts';
import { GIRI_PAESANI } from './giri-paesani.ts';
import { Gonna } from './gonna.ts';
import { MOSSE_PAESANI } from './mosse-paesani.ts';

export interface OpzioniPaesani { qualita?: string; evento?: (nome: string, posizione: THREE.Vector3) => void }
export interface Paesani {
  /** eroe: dove sta il giocatore, per decidere chi fa ombra vera. Se manca si usa il punto guardato dalla camera. */
  aggiorna(dt: number, tempo: number, camera: THREE.Camera, eroe?: { x: number; z: number }): void;
  /** Gesto di saluto; torna da sola al suo lavoro. */
  saluta(id: string): void;
  /** Chi si vede entro tanti metri da un punto, con la cima della testa: per le voci della piazza. */
  intorno(x: number, z: number, metri: number): { id: string; testa: THREE.Vector3; lontano: number }[];
  /** Punto nel mondo sopra la testa, per il nome. */
  testa(id: string): THREE.Vector3;
  /** Chiamata nell'istante giusto: 'martello' quando il ferro tocca l'incudine. */
  evento?: (nome: string, posizione: THREE.Vector3) => void;
  /** Quanti giocatori ci sono attorno: con la piazza piena la gente parte da un livello più leggero. Lo scrive main.ts. */
  folla: number;
  /** Chi gira per il Borgo (vuoto finché non è arrivato). */
  readonly cammini: readonly Cammino[];
}

export const DOVE = '/modelli/personaggi/paesani_';
/** Si muovono a ogni fotogramma, si muovono, si vedono: fin dove, in metri. */
const SCIOLTI = 22, VIVI = 75;
/** Per qualità: fin dove arriva ogni livello di dettaglio (metri dalla camera), fin dove dall'eroe l'ombra è vera, con quale livello si disegna l'ombra, fin dove le persone si vedono (negli ultimi tre metri svaniscono a retino), in quanti possono avere insieme il primo livello (13.800 triangoli) e in quanti quando la piazza è piena, quanti camminano per il Borgo. Oltre l'ombra vera c'è la macchia morbida sotto i piedi. */
const REGOLE = {
  bassa: { livelli: [3.2, 7.5, 16], ombra: 0, formaOmbra: 3, fino: 30, pieni: 1, pieniFolla: 0, giri: 3 }, media: { livelli: [5, 10, 22], ombra: 8, formaOmbra: 3, fino: 35, pieni: 2, pieniFolla: 0, giri: 4 },
  alta: { livelli: [8, 17, 32], ombra: 30, formaOmbra: 3, fino: 90, pieni: 4, pieniFolla: 1, giri: 4 }, ultra: { livelli: [14, 28, 50], ombra: 80, formaOmbra: 1, fino: 150, pieni: 8, pieniFolla: 4, giri: 4 },
};
type Regola = (typeof REGOLE)['alta'];
/** Da quanti giocatori attorno la piazza conta come piena. */
const PIENA = 12, STRAPIENA = 60;
/** Quanto si riposa tra un'attività ampia e l'altra (secondi: da, a), quanto dura il passaggio, quanto spesso ne attacca subito un'altra. Così nessuno resta nello stesso gesto più di una decina di secondi e nessuno va a tempo con il vicino. */
const VITA = { riposo: [2.2, 5.5], passaggio: 0.55, attacca: 0.35 };

/** Stoffa, capelli e cuoio non brillano come plastica: più sono ruvidi, meno riflettono (di taglio, al sole, sembravano d'argento). */
const OPACO = `#include <lights_physical_fragment>
float opaco = smoothstep(.66, .95, roughnessFactor) * (1. - metalnessFactor);
material.specularColor *= 1. - .8 * opaco; material.specularColorBlended = mix(material.specularColor, diffuseColor.rgb, metalnessFactor); material.specularF90 = mix(material.specularF90, .12, opaco);`;
/** La trama della stoffa da vicino: fili incrociati in un quadratino che si ripete, uguale per tutti. In r il chiaro, in g e b l'inclinazione. Da lontano sfuma da sola. */
let tela: THREE.DataTexture | undefined;
function tramaTela(): THREE.DataTexture {
  if (tela) return tela; const L = 64, h = new Float32Array(L * L), d = new Uint8Array(L * L * 4), P = Math.PI * 2, c = (v: number) => (v + L) % L;
  for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) { const i = Math.floor(x / 8), j = Math.floor(y / 8), sopra = (i + j) % 2 === 0, u = Math.abs(Math.sin((x / 8) * P / 2)), v = Math.abs(Math.sin((y / 8) * P / 2)), storto = 0.12 * Math.sin((i * 5 + j * 3) * 1.7); h[y * L + x] = (sopra ? u * (0.45 + 0.55 * v) : v * (0.45 + 0.55 * u) * 0.86) + storto; }
  for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) { const k = (y * L + x) * 4, q = (X: number, Y: number) => h[c(Y) * L + c(X)]; d[k] = Math.max(0, Math.min(255, q(x, y) * 215)); d[k + 1] = Math.max(0, Math.min(255, 128 - (q(x + 1, y) - q(x - 1, y)) * 150)); d[k + 2] = Math.max(0, Math.min(255, 128 - (q(x, y + 1) - q(x, y - 1)) * 150)); d[k + 3] = 255; }
  tela = new THREE.DataTexture(d, L, L); tela.wrapS = tela.wrapT = THREE.RepeatWrapping; tela.magFilter = THREE.LinearFilter; tela.minFilter = THREE.LinearMipmapLinearFilter; tela.generateMipmaps = true; tela.anisotropy = 4; tela.needsUpdate = true; return tela;
}
/** Quante volte la trama si ripete sul quadro: otto fili ogni quadratino, circa un filo ogni due millimetri e mezzo. */
const FILI = new THREE.Vector2(2 * 320, 320);
/** Lanterna e pietra del saggio: nel quadro sono metallo pieno e lucidissimo insieme, che nessuna stoffa e nessun bronzo ha. Qui fanno luce da sole. */
const ACCESO = `{ float acceso = step(.5, vMapUv.x) * smoothstep(.80, .95, metalnessFactor) * (1. - smoothstep(.12, .20, roughnessFactor)); totalEmissiveRadiance += diffuseColor.rgb * acceso * 1.9; diffuseColor.rgb *= 1. - .7 * acceso; metalnessFactor *= 1. - acceso; roughnessFactor = mix(roughnessFactor, .6, acceso); }`;
const FILATO = `#include <normal_fragment_maps>
${ACCESO}
{ float stoffa = step(.5, vMapUv.x) * smoothstep(.80, .92, roughnessFactor) * (1. - metalnessFactor); vec3 filo = texture2D(tramaTela, vMapUv * FILI).rgb; diffuseColor.rgb *= 1. + stoffa * (filo.r - .52) * .42;
#ifdef USE_NORMALMAP_TANGENTSPACE
normal = normalize(normal + tbn * vec3((filo.gb - .5) * .55 * stoffa, 0.));
#endif
}
if (uLampo > 0.) totalEmissiveRadiance += vec3(1., .62, .28) * uLampo * (.10 + 1.4 * pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.));`;
/** Luce che rimbalza: la terra calda da sotto e il cielo azzurro da sopra facevano macchie arancio e viola sulla pelle in ombra. Qui la tinta si spegne (il chiaro e lo scuro restano) e il viso in ombra si legge un poco di più. */
const RIMBALZO = `#include <lights_fragment_maps>
{ float pelle = 1. - step(.5, vMapUv.x), spegni = mix(.55, .80, pelle); reflectedLight.directDiffuse *= mix(1., .86 * mix(.30, 1., smoothstep(.12, .55, texture2D(aoMap, vAoMapUv).r)), pelle); totalEmissiveRadiance += vec3(.55, .53, .50) * pelle * smoothstep(.62, .85, min(diffuseColor.r, diffuseColor.b)) * (1. - smoothstep(.16, .30, roughnessFactor)); float su = inverseTransformDirection(geometryNormal, viewMatrix).y; irradiance *= mix(.80, 1.16, su * .5 + .5) * mix(1., mix(.66, 1.10, saturate(dot(geometryNormal, geometryViewDir))), pelle); const vec3 OCCHIO = vec3(.2126, .7152, .0722); float li = dot(irradiance, OCCHIO), lr = dot(radiance, OCCHIO);
irradiance = mix(irradiance, li * mix(vec3(1.05, .995, .93), vec3(1.16, .97, .83), pelle), spegni) * mix(1.12, 1.36, pelle); radiance = mix(radiance, lr * vec3(1.03, 1., .95), spegni * (1. - metalnessFactor)) * mix(1., mix(.35, 1., saturate(dot(geometryNormal, geometryViewDir) * 1.6)), pelle); }`;
/** Chi sta tra la camera e l'eroe si apre a retino, tutto insieme: conta dove sta la persona, non il singolo punto. Corridoio stretto, in pianta; svanisce anche chi è addosso alla camera. L'ombra a terra resta (ha un altro materiale). */
const eroeOra = { value: new THREE.Vector3(0, 0, 1e6) }, finoOra = { value: 90 }, CORRIDOIO = { da: 0.15, dentro: 0.5, fuori: 0.8, camera: 1.2, cameraFuori: 1.45 };
const VEDE = `{ vec2 e = uEroe.xz, ab = cameraPosition.xz - e, q = modelMatrix[3].xz - e; float t = dot(q, ab) / max(dot(ab, ab), .01), d = length(q - ab * clamp(t, 0., 1.));
vVede = min(mix(1., smoothstep(${CORRIDOIO.dentro}, ${CORRIDOIO.fuori}, d), smoothstep(${CORRIDOIO.da - 0.04}, ${CORRIDOIO.da + 0.02}, t)), smoothstep(${CORRIDOIO.camera}, ${CORRIDOIO.cameraFuori}, distance(modelMatrix[3].xz, cameraPosition.xz))) * (1. - smoothstep(uFino - 3., uFino, distance(modelMatrix[3].xyz, cameraPosition))) * uNasce; }`;
const RETINO = `if (vVede < .999) { ivec2 b = ivec2(gl_FragCoord.xy) & 3; int k = ((b.x ^ b.y) & 1) * 8 + (b.y & 1) * 4 + (((b.x ^ b.y) >> 1) & 1) * 2 + ((b.y >> 1) & 1); if (vVede < (float(k) + .5) / 16.) discard; }`;
/** La stessa regola per gli oggetti sciolti (il ferro rovente nelle tenaglie). */
function coperta(p: { x: number; z: number }, eroe: { x: number; z: number }, cam: { x: number; z: number }): boolean {
  const ax = cam.x - eroe.x, az = cam.z - eroe.z, qx = p.x - eroe.x, qz = p.z - eroe.z, t = (qx * ax + qz * az) / Math.max(ax * ax + az * az, 0.01), u = Math.min(1, Math.max(0, t)); return Math.hypot(p.x - cam.x, p.z - cam.z) < CORRIDOIO.cameraFuori || (t > CORRIDOIO.da && Math.hypot(qx - ax * u, qz - az * u) < CORRIDOIO.fuori);
}
/** Il buio cotto sotto falde e grembiuli vale a persona ferma: quando la falda si sposta il calzone non deve sembrare un buco nero. */
const CHIUSO = THREE.ShaderChunk.aomap_fragment.replace('* aoMapIntensity + 1.0;', '* aoMapIntensity + 1.0; ambientOcclusion = mix(ambientOcclusion, .42 + .58 * ambientOcclusion, step(.5, vMapUv.x));');
/** Un solo materiale per tutta la persona: volto a sinistra, abiti a destra nello stesso quadro. La tinta tocca solo gli abiti. */
/** Cotto dal fuoco: busto, volto e mani stanno nello stesso quadro e prendono la stessa tinta; gli abiti no. */
const PELLE_FABBRO = 0xf7ede6;
/** Il bagliore di chi è appena stato colpito (solo soldati) sta in userData.lampo: da 0 a 1. */
export function preparaMateriale(trame: THREE.Object3D, tinta = 0xffffff): THREE.MeshStandardMaterial {
  let base!: THREE.MeshStandardMaterial; trame.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m) base = m; });
  const m = base.clone(); m.name = 'paesani'; m.alphaTest = 0.5; m.transparent = false; m.side = THREE.DoubleSide; m.shadowSide = THREE.DoubleSide; m.aoMapIntensity = 1; const tintaAbiti = { value: new THREE.Color(tinta === PELLE_FABBRO ? 0xffffff : tinta) }, tintaPelle = { value: new THREE.Color(tinta === PELLE_FABBRO ? tinta : 0xffffff) };
  const lampo = (m.userData.lampo = { value: 0 }), nasce = (m.userData.nasce = { value: 1 }); /* 0..1: chi arriva a gioco avviato si compone a retino */
  m.onBeforeCompile = (x) => { x.uniforms.uLampo = lampo; x.uniforms.uNasce = nasce; x.uniforms.tintaAbiti = tintaAbiti; x.uniforms.tintaPelle = tintaPelle; x.uniforms.tramaTela = { value: tramaTela() }; x.uniforms.FILI = { value: FILI }; x.uniforms.uEroe = eroeOra; x.uniforms.uFino = finoOra; x.vertexShader = 'uniform vec3 uEroe; uniform float uFino; uniform float uNasce; varying float vVede;\n' + x.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VEDE); x.fragmentShader = 'varying float vVede; uniform float uLampo; uniform vec3 tintaAbiti; uniform vec3 tintaPelle; uniform sampler2D tramaTela; uniform vec2 FILI;\n' + x.fragmentShader.replace('#include <clipping_planes_fragment>', RETINO).replace('#include <normal_fragment_maps>', FILATO).replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= mix(tintaPelle, tintaAbiti, step(.5, vMapUv.x)); if (tintaPelle.b < .99 && vMapUv.x < .5) diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.2126, .7152, .0722))), diffuseColor.rgb, .8);\n{ float M = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), m = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b)), carne = step(vMapUv.x, .5) * smoothstep(.10, .26, M) * smoothstep(.16, .30, (M - m) / max(M, .01)); diffuseColor.rgb *= mix(vec3(1.), vec3(.95, .875, .82), carne); float somma = diffuseColor.r + diffuseColor.g + diffuseColor.b; carne *= step(diffuseColor.b, diffuseColor.g) * smoothstep(1.05, 1.18, diffuseColor.r / max(diffuseColor.g, .01)) * smoothstep(.36, .46, diffuseColor.g / max(diffuseColor.r, .01)); /* le labbra restano loro */ diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.588, .262, .153), vec3(.532, .285, .183), smoothstep(.12, .85, somma)) * somma, .6 * carne); /* sangue sotto la pelle: in ombra i visi erano grigi (gli stessi colori degli eroi, opaco.ts) */ }').replace('#include <lights_physical_fragment>', OPACO).replace('#include <lights_fragment_maps>', RIMBALZO).replace('#include <aomap_fragment>', CHIUSO); };
  m.customProgramCacheKey = () => 'paesani-tredici'; return m;
}

/** Macchie d'ombra morbide sotto i piedi: una sola mesh per tutti. */
class Macchie {
  mesh: THREE.InstancedMesh; private m = new THREE.Matrix4(); private n = 0;
  constructor(quanti: number) {
    const L = 64, d = new Uint8Array(L * L * 4); for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) { const r = Math.min(1, Math.hypot(x - 31.5, y - 31.5) / 31.5), a = (1 - r) ** 2 * (1 + 2 * r); d[(y * L + x) * 4 + 3] = Math.round(a * 255); }
    const t = new THREE.DataTexture(d, L, L); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
    const g = new THREE.PlaneGeometry(1.25, 1.05); g.rotateX(-Math.PI / 2); this.mesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ map: t, color: 0x000000, transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), quanti);
    this.mesh.name = 'paesani_macchie'; this.mesh.frustumCulled = false; this.mesh.renderOrder = 1;
  }
  inizia() { this.n = 0; }
  metti(o: THREE.Object3D) { this.m.copy(o.matrixWorld); this.m.elements[13] += 0.025; this.mesh.setMatrixAt(this.n++, this.m); }
  finisci() { this.mesh.count = this.n; this.mesh.visible = this.n > 0; this.mesh.instanceMatrix.needsUpdate = true; }
}

/** Scintille del martello: pochi punti accesi che schizzano dal ferro, rimbalzano e si spengono. Si disegnano solo mentre volano. */
class Scintille {
  punti: THREE.Points; private N = 54; private p = new Float32Array(this.N * 3); private c = new Float32Array(this.N * 3); private v = new Float32Array(this.N * 3); private eta = new Float32Array(this.N).fill(9); private vita = new Float32Array(this.N).fill(1); private k = 0;
  constructor() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.c, 3)); this.p.fill(-999);
    const L = 16, d = new Uint8Array(L * L * 4); for (let i = 0; i < L * L; i++) d.fill(Math.round(255 * Math.max(0, 1 - Math.hypot((i % L) - 7.5, Math.floor(i / L) - 7.5) / 7.5) ** 1.5), i * 4, i * 4 + 4); const tondo = new THREE.DataTexture(d, L, L); tondo.magFilter = THREE.LinearFilter; tondo.needsUpdate = true;
    this.punti = new THREE.Points(g, new THREE.PointsMaterial({ map: tondo, size: 0.04, vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); this.punti.frustumCulled = false; this.punti.visible = false; this.punti.name = 'paesani_scintille';
  }
  colpo(o: THREE.Vector3, dir: number) {
    for (let i = 0; i < 18; i++) { const j = this.k++ % this.N, a = dir + (Math.random() - 0.5) * 5.4, f = 0.9 + Math.random() * 2.3; this.p.set([o.x, o.y, o.z], j * 3); this.v.set([Math.sin(a) * f, 0.7 + Math.random() * 2.1, Math.cos(a) * f], j * 3); this.eta[j] = 0; this.vita[j] = 0.25 + Math.random() * 0.45; } this.terra = o.y - 0.9;
  }
  private terra = 0;
  aggiorna(dt: number) {
    let vive = 0; for (let j = 0; j < this.N; j++) { const q = j * 3; this.eta[j] += dt; const u = 1 - this.eta[j] / this.vita[j]; if (u <= 0) { this.p[q + 1] = -999; this.c.fill(0, q, q + 3); continue; } vive++; this.v[q + 1] -= 7.5 * dt; for (let i = 0; i < 3; i++) this.p[q + i] += this.v[q + i] * dt; if (this.p[q + 1] < this.terra) { this.p[q + 1] = this.terra; this.v[q + 1] *= -0.4; } this.c[q] = 3.6 * u; this.c[q + 1] = 1.25 * u * u; this.c[q + 2] = 0.22 * u * u * u; }
    this.punti.visible = vive > 0; if (vive) { this.punti.geometry.attributes.position.needsUpdate = true; this.punti.geometry.attributes.color.needsUpdate = true; }
  }
}

/** Chi passa vicino viene guardato: da che distanza (metri dall'eroe) comincia e smette, fin dove gira la testa rispetto al corpo (radianti: 50 gradi), quanto ancora ci mettono gli occhi, oltre quale angolo l'eroe è alle spalle e si lascia andare. Si calcola solo per chi è entro 'costo' metri dalla camera. */
const SGUARDO = { entra: 7, esce: 8, lato: 0.873, alto: 0.32, occhiLato: 0.36, occhiAlto: 0.17, occhiGiu: 0.44, dietro: 2.0, costo: 20 };
const versoZero = (v: number, m: number) => Math.max(-m, Math.min(m, v)), giraVerso = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), dolce = (dt: number, t: number) => 1 - Math.exp(-dt / t);
/** Testa, collo, occhi e palpebre sopra il gesto che la persona sta facendo: seguono l'eroe dopo un attimo, tornano piano al lavoro, e intanto gli occhi si muovono da soli. Nessun oggetto nuovo a ogni passo. */
class Sguardo {
  private collo?: THREE.Object3D; private occhi: THREE.Object3D[]; private palpebre: THREE.Object3D[]; private puroCapo = new THREE.Quaternion(); private puroCollo = new THREE.Quaternion(); private toccato = false;
  private guarda = false; private attesa = 0; private w = 0; private lato = 0; private alto = 0; private lLato = 0; private lAlto = 0; private oLato = 0; private oAlto = 0; private svago = 0; private sLato = 0; private sAlto = 0; private batte = 1 + Math.random() * 3; private chiusa = 0;
  private static D = new THREE.Vector3(); private static Q = new THREE.Quaternion(); private static P = new THREE.Quaternion(); private static E = new THREE.Euler(0, 0, 0, 'YXZ'); private static B = new THREE.Quaternion();
  /** opera: il punto del lavoro nel sistema della persona (per il fabbro il ferro sull'incudine). */
  constructor(private radice: THREE.Object3D, private capo: THREE.Object3D, private giro = 0, private aperta = 0.09, private opera?: THREE.Vector3) {
    const ossa = (n: string) => [n + '_l', n + '_r'].map((q) => radice.getObjectByName(q)).filter((o): o is THREE.Object3D => !!o); this.palpebre = ossa('palpebra'); this.occhi = ossa('occhio'); this.collo = radice.getObjectByName('neck_01');
  }
  /** Prima del movimento: si toglie quello che lo sguardo aveva aggiunto. */
  rimetti() { if (!this.toccato) return; this.toccato = false; this.capo.quaternion.copy(this.puroCapo); this.collo?.quaternion.copy(this.puroCollo); }
  /** Gira l'osso di 'lato' e 'alto' nel sistema del corpo, qualunque sia la posa dei suoi genitori. */
  private gira(o: THREE.Object3D, lato: number, alto: number, avanti: number) {
    const S = Sguardo; S.Q.setFromEuler(S.E.set(0, avanti + lato, 0)).multiply(S.P.setFromEuler(S.E.set(-alto, 0, 0))).multiply(S.P.setFromEuler(S.E.set(0, -avanti, 0)));
    this.radice.getWorldQuaternion(S.B); S.Q.premultiply(S.B).multiply(S.P.copy(S.B).invert()); o.parent!.getWorldQuaternion(S.P); S.Q.multiply(S.P); S.Q.premultiply(S.P.invert()); o.quaternion.premultiply(S.Q); o.updateMatrixWorld(true);
  }
  /** occupato: 0 = libero di guardare, 1 = ha gli occhi sul lavoro. */
  aggiorna(dt: number, eroe: { x: number; z: number }, dEroe: number, vicino: boolean, occupato: number, alPezzo = true) {
    this.toccato = true; this.puroCapo.copy(this.capo.quaternion); if (this.collo) this.puroCollo.copy(this.collo.quaternion); const S = Sguardo, G = SGUARDO;
    this.capo.getWorldPosition(S.D); const p = this.radice.position, giro = this.radice.rotation.y, versoEroe = giraVerso(Math.atan2(eroe.x - S.D.x, eroe.z - S.D.z) - giro), su = Math.atan2(p.y + 1.62 - S.D.y - 0.06, Math.max(0.8, dEroe)), alta = S.D.y - p.y + 0.06, hx = S.D.x, hz = S.D.z;
    // si accorge dell'eroe dopo un attimo: prima gli occhi, poi la testa; quando smette, torna piano al suo lavoro
    const prima = this.guarda; this.guarda = dEroe < (prima ? G.esce : G.entra) && dEroe > 0.35 && Math.abs(versoEroe) < (prima ? G.dietro : G.dietro - 0.2); if (this.guarda && !prima) this.attesa = 0.25 + Math.random() * 0.45; else if (this.attesa > 0) this.attesa -= dt;
    const libero = this.guarda ? 1 - occupato : 0, vuole = this.attesa > 0 ? 0 : libero; this.w += (vuole - this.w) * dolce(dt, vuole > this.w ? 0.42 : 0.85);
    // dove guarda già da sola con il suo gesto
    this.capo.getWorldQuaternion(S.B); S.D.set(0, 0, 1).applyQuaternion(S.B); const ora = giraVerso(Math.atan2(S.D.x, S.D.z) - giro), oraAlto = Math.asin(versoZero(S.D.y, 1));
    if (this.w < 0.01) { this.lato = versoZero(ora, G.lato); this.alto = oraAlto; } if (this.guarda) { this.lato += (versoZero(versoEroe, G.lato) - this.lato) * dolce(dt, 0.26); this.alto += (versoZero(su, G.alto) - this.alto) * dolce(dt, 0.26); }      // direzioni nel sistema del corpo: il limite vale qualunque gesto stia facendo
    // chi ha un lavoro preciso tiene il viso sul pezzo anche mentre il corpo si muove
    let vOpera = 0, aOpera = 0; const fa = this.opera && alPezzo ? occupato : 0; if (this.opera) { const o = this.opera, c = Math.cos(giro), s = Math.sin(giro), x = p.x + o.x * c + o.z * s - hx, z = p.z - o.x * s + o.z * c - hz; vOpera = giraVerso(Math.atan2(x, z) - giro) - ora; aOpera = Math.atan2(o.y - alta, Math.hypot(x, z)) - oraAlto; this.lLato += (versoZero(vOpera, 0.4) * 0.7 * fa - this.lLato) * dolce(dt, 0.16); this.lAlto += (versoZero(aOpera, 0.4) * 0.6 * fa - this.lAlto) * dolce(dt, 0.16); }
    const a = (this.lato - ora) * this.w + this.lLato, b = (this.alto - oraAlto) * 0.7 * this.w + this.lAlto; if (Math.abs(a) + Math.abs(b) > 0.002) { if (this.collo) this.gira(this.collo, a * 0.38, b * 0.3, ora); this.gira(this.capo, a * (this.collo ? 0.62 : 1), b * (this.collo ? 0.7 : 1), ora + (this.collo ? a * 0.38 : 0)); }
    if (!this.occhi.length || !vicino) return;
    // piccoli salti degli occhi: ampi quando si guarda attorno, appena accennati quando fissa l'eroe o il ferro
    this.svago -= dt; if (this.svago < 0) { const fisso = Math.max(libero, fa) > 0.5, f = fisso ? 0.045 : 0.24; this.svago = fisso ? 0.6 + Math.random() * 1.5 : 0.7 + Math.random() * 2.6; this.sLato = (Math.random() - 0.5) * 2 * f; this.sAlto = (Math.random() - 0.62) * f; }
    const pieno = this.attesa > 0.2 ? 0 : libero, k = dolce(dt, 0.05), vl = versoZero((versoEroe - ora - a) * pieno + (vOpera - a) * fa + this.sLato, G.occhiLato), va = Math.max(-G.occhiGiu, Math.min(G.occhiAlto, (su - oraAlto - b) * pieno + (aOpera - b) * fa + this.sAlto)); this.oLato += (vl - this.oLato) * k; this.oAlto += (va - this.oAlto) * k;
    // battito: giù in un attimo, su un poco più piano, ogni tanto due di fila; la palpebra accompagna anche lo sguardo che scende
    this.batte -= dt; if (this.batte < -0.24) this.batte = Math.random() < 0.18 ? 0.05 : 1.8 + Math.random() * 3.6; const t = -this.batte, giu = t <= 0 ? 0 : t < 0.07 ? t / 0.07 : t < 0.11 ? 1 : Math.max(0, 1 - (t - 0.11) / 0.13); this.chiusa = giu * this.giro + (1 - giu) * (Math.max(-0.10, Math.min(0.26, -this.oAlto * 0.6)) - this.aperta);
    for (let i = 0; i < this.occhi.length; i++) { const o = this.occhi[i]; o.quaternion.setFromEuler(S.E.set(-this.oAlto, this.oLato, 0)); o.scale.setScalar(1 - 0.10 * giu); }
    for (let i = 0; i < this.palpebre.length; i++) { const o = this.palpebre[i]; o.quaternion.setFromEuler(S.E.set(this.chiusa, 0, 0)); o.scale.setScalar(1 + 0.09 * giu); }
  }
}
/** Il fabbro in piazza si vede da lontano: quando il martello è in alto il braccio si apre e sale, così ferro e pugno si staccano dalla testa. Con il martello sul ferro non cambia nulla. */
/** Quanto corre il suo gesto a martello basso e a martello alto: la posa che resta negli occhi è quella sull'incudine, col volto libero. */
const RITMO_FABBRO = { basso: 0.62, alto: 1.75 };
const APRE = { spalla: [-0.62, 0.10], gomito: [-0.80, 0], polso: [0.45, 0] } as const;
/** Quanto la palpebra sta su a riposo: poco per chi ha lo sguardo quieto o severo. */
const APERTA: Record<string, number> = { mercante_stoffe: -0.03, passante_b: -0.03, custode: -0.02, capitano: -0.06, maestro_vie: -0.03, saggio: -0.02, stalliere: -0.03, allevatrice: 0.01 };
class Paesano {
  private braccio: THREE.Object3D[] = []; private bPuro: THREE.Quaternion[] = []; private static A = new THREE.Quaternion(); private static B = new THREE.Quaternion(); private static E = new THREE.Euler();
  private rimettiBraccio() { this.braccio.forEach((o, i) => { if (this.bPuro[i]) o.quaternion.copy(this.bPuro[i]); }); }
  private apriBraccio() {
    if (!this.braccio.length) return; const [spalla, gomito, mano] = this.braccio, P = Paesano; this.braccio.forEach((o, i) => { (this.bPuro[i] ??= new THREE.Quaternion()).copy(o.quaternion); });
    if (this.adesso !== this.fermo) return; this.radice.updateMatrixWorld(true); const alto = mano.matrixWorld.elements[13] - this.radice.position.y, k = THREE.MathUtils.smoothstep(alto, 1.38, 1.68); this.fermo.setEffectiveTimeScale(THREE.MathUtils.lerp(RITMO_FABBRO.basso, RITMO_FABBRO.alto, THREE.MathUtils.smoothstep(alto, 1.12, 1.5))); if (k < 0.01) return;
    for (const [o, [x, z]] of [[spalla, APRE.spalla], [gomito, APRE.gomito], [mano, APRE.polso]] as const) { this.radice.getWorldQuaternion(P.A); P.B.setFromEuler(P.E.set(x * k, 0, z * k)).premultiply(P.A).multiply(P.A.invert()); o.parent!.getWorldQuaternion(P.A); P.B.multiply(P.A).premultiply(P.A.invert()); o.quaternion.premultiply(P.B); o.updateMatrixWorld(true); }
  }
  radice = new THREE.Group(); private misto: THREE.AnimationMixer; private fermo: THREE.AnimationAction; private ciao: THREE.AnimationAction; private maglia!: THREE.SkinnedMesh; private opere: THREE.AnimationAction[] = []; private passi?: THREE.AnimationAction; private gonna?: Gonna;
  /** L'attività ampia in corso; tra una e l'altra resta 'fermo'. */ private opera?: THREE.AnimationAction; private ultima = -1; private riposo = 1 + Math.random() * 4; private primaOpera = 0; private numero = 0; /** solo per chi gira */ cammino?: Cammino; /** quanti livelli più leggero deve partire, deciso ogni passo da chi conta la gente */ sotto = 0; /** con la piazza strapiena i livelli leggeri arrivano prima */ stringe = 1;
  private tCiao = -1; private sospeso = 0; private capo: THREE.Object3D; private alto: number; private prima = 0; private livello = 0; private ferro?: THREE.Mesh; private casa?: THREE.Vector3; private colpo?: THREE.Vector3; private sguardo: Sguardo;
  constructor(public id: string, private tipo: string, modello: { scene: THREE.Object3D; animations: THREE.AnimationClip[] }, mat: THREE.Material, fase: number, private regola: Regola, private ritmo = 1) {
    const corpo = modello.scene; this.radice.add(corpo); this.radice.name = `paesano_${id}`; const dati = MOSSE_PAESANI[tipo];
    corpo.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) this.maglia = o as THREE.SkinnedMesh; });
    const m = this.maglia, livelli = m.userData.livelli as [number, number][]; m.material = mat; m.receiveShadow = true; m.castShadow = false; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.6);
    // stessi vertici, altri triangoli: il livello è solo un pezzo dell'indice, e l'ombra può usarne uno più leggero
    const usa = (g: THREE.BufferGeometry, l: number) => g.setDrawRange(livelli[l][0], livelli[l][1]);
    m.onBeforeRender = (_r, _s, _c, g) => usa(g, this.livello); m.onBeforeShadow = (_r, _o, _c, _sc, g) => usa(g, Math.max(this.livello, regola.formaOmbra));
    this.capo = corpo.getObjectByName('head')!; this.sguardo = new Sguardo(this.radice, this.capo, dati.palpebra ?? 0, APERTA[tipo] ?? 0, dati.colpo ? new THREE.Vector3(...(dati.colpo as [number, number, number])) : undefined); this.radice.updateMatrixWorld(true);
    this.alto = dati.testa - this.capo.getWorldPosition(new THREE.Vector3()).y;
    if (dati.ferro && dati.colpo) {      // il pezzo rovente stretto nelle tenaglie
      const [q, a] = dati.ferro, g = new THREE.BoxGeometry(0.022, 0.012, 0.15, 1, 1, 8), c = new Float32Array(g.attributes.position.count * 3), z = g.attributes.position; for (let i = 0; i < z.count; i++) { const u = THREE.MathUtils.clamp(z.getZ(i) / 0.15 + 0.5, 0, 1), k = u * u * u * u; c.set([0.028 + 1.05 * k, 0.022 + 0.26 * k * u, 0.020 + 0.03 * k], i * 3); }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3)); this.ferro = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true })); this.ferro.position.set(q[0], q[1], q[2]); this.ferro.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(a[0], a[1], a[2])); corpo.getObjectByName('hand_l')?.add(this.ferro); this.colpo = new THREE.Vector3(...(dati.colpo as [number, number, number]));
    }
    if (tipo.startsWith('guardia')) { Gonna.sciogli(this.maglia); this.gonna = new Gonna(this.maglia); }
    if (tipo === 'fabbro') this.braccio = ['upperarm_r', 'lowerarm_r', 'hand_r'].map((n) => corpo.getObjectByName(n)!); this.misto = new THREE.AnimationMixer(corpo); const clip = (n: string) => THREE.AnimationClip.findByName(modello.animations, n)!;
    this.fermo = this.misto.clipAction(clip('fermo')); this.fermo.play(); this.fermo.setEffectiveTimeScale(ritmo); this.fermo.time = fase * dati.mosse.fermo.durata; this.prima = this.fermo.time;
    this.ciao = this.misto.clipAction(clip('saluto')); this.ciao.setLoop(THREE.LoopOnce, 1); this.ciao.clampWhenFinished = true; this.misto.update(0);
  }
  /** Le attività ampie arrivano a gioco avviato: prima c'è solo il gesto di sempre. */
  impara(clip: THREE.AnimationClip[]) {
    for (const c of clip) { const a = this.misto.clipAction(c); if (c.name === 'cammina') { this.passi = a; a.play(); a.setEffectiveWeight(0); a.setEffectiveTimeScale(0); continue; } a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; this.opere.push(a); }
  }
  private get adesso() { return this.tCiao >= 0 ? this.ciao : (this.opera ?? this.fermo); }
  private passa(a: THREE.AnimationAction, t: number) { const da = this.adesso; if (da === a) return; a.reset().play(); a.setEffectiveWeight(1); da.crossFadeTo(a, t, false); }
  private vai(i: number, t = VITA.passaggio) { const a = this.opere[i]; if (!a) return; this.passa(a, t); this.tCiao = -1; this.opera = a; this.ultima = i; this.primaOpera = 0; a.setEffectiveTimeScale(0.94 + Math.random() * 0.12); }
  private torna(t = VITA.passaggio) { this.passa(this.fermo, t); this.fermo.setEffectiveTimeScale(this.ritmo); this.opera = undefined; this.tCiao = -1; this.prima = this.fermo.time; this.riposo = VITA.riposo[0] + Math.random() * (VITA.riposo[1] - VITA.riposo[0]); if (this.tipo === 'fabbro') this.riposo += 9; }
  /** Fa un gesto per nome; null = torna tranquillo. */
  fai(nome: string | null) { if (nome === 'saluto') this.saluta(); else if (nome?.startsWith('opera')) this.vai(+nome.slice(5) - 1); else if (this.adesso !== this.fermo) this.torna(); }
  saluta() { if (this.tCiao >= 0) return; this.passa(this.ciao, 0.35); this.opera = undefined; this.tCiao = 0; }
  testa(v: THREE.Vector3) { this.capo.getWorldPosition(v); v.y += this.alto + 0.06; return v; }
  /** Le altre mosse prendono quello che la camminata lascia. */
  private resto(k: number) { this.fermo.weight = this.ciao.weight = k; for (const a of this.opere) a.weight = k; }
  /** d: metri dalla camera; eroe: dove sta il giocatore; dEroe: quanto è lontano. */
  aggiorna(dt: number, d: number, eroe: { x: number; z: number }, cam: { x: number; z: number }, dEroe: number, giro: number, macchie: Macchie, scintille: Scintille, evento?: Paesani['evento'], mira: { x: number; z: number } = eroe, dMira = dEroe) {
    this.radice.visible = d < this.regola.fino; if (!this.radice.visible) return;
    const R = this.regola.livelli; let l = 0; while (l < 3 && d > R[l] * this.stringe + (this.livello <= l ? 0.8 : 0)) l++; this.livello = Math.max(l, this.sotto); if (this.ferro) { this.casa ??= this.radice.position.clone(); this.ferro.visible = d < 32 && !coperta(this.casa, eroe, cam) && this.casa.distanceToSquared(this.radice.position) < 0.25; }
    const vera = dEroe < this.regola.ombra + (this.maglia.castShadow ? 0.8 : 0); this.maglia.castShadow = vera; if (!vera && d < 60) macchie.metti(this.radice);
    if (d > VIVI) return; this.sospeso += dt; if (d > SCIOLTI && giro % (d > 45 ? 4 : 2)) return; const passo = Math.min(this.sospeso, 0.25); this.sospeso = 0; const m = MOSSE_PAESANI[this.tipo].mosse;
    const via = this.cammino;
    if (this.tCiao >= 0) { this.tCiao += passo; if (this.tCiao > m.saluto.durata - 0.4) this.torna(0.4); }
    else if (this.opera) { if (this.opera.time > this.opera.getClip().duration - 0.5) { if (!via && this.opere.length > 1 && this.tipo !== 'fabbro' && Math.random() < VITA.attacca) this.vai((this.ultima + 1) % this.opere.length); else this.torna(); } }
    else if (!via && this.opere.length) { this.riposo -= passo; const pausa = this.tipo !== 'fabbro' || (this.fermo.time > 4.5 && this.fermo.time < 5.6); if (this.riposo <= 0 && pausa) this.vai(this.ultima < 0 ? Math.floor(Math.random() * this.opere.length) : (this.ultima + (Math.random() < 0.8 ? 1 : 0)) % this.opere.length); }
    if (via && this.passi) {      // il piede e la strada vanno insieme: il peso della camminata è proprio la velocità
      if (via.numero !== this.numero) { this.numero = via.numero; this.fai(via.gesto); } const w = via.passo; this.passi.setEffectiveWeight(w); this.passi.setEffectiveTimeScale(w > 0.01 ? 1 : 0); this.resto(1 - w);
    }
    this.sguardo.rimetti(); this.rimettiBraccio(); this.gonna?.rimetti(); this.misto.update(passo); this.gonna?.segui(); this.apriBraccio();
    if (d < SGUARDO.costo) {      // il fabbro alza gli occhi solo nella pausa, a martello basso; chi saluta finisce il suo cenno
      const u = this.fermo.time, occupato = this.tCiao >= 0 ? 0.75 : this.opera ? 0.5 : via && via.passo > 0.5 ? 0.25 : this.colpo ? 1 - THREE.MathUtils.smoothstep(u, 4.1, 4.6) * (1 - THREE.MathUtils.smoothstep(u, 5.5, 5.95)) : 0; this.sguardo.aggiorna(passo, mira, dMira, d < 14, occupato, !this.opera);
    }
    if (this.opera) { const t = this.opera.time; for (const [q, nome] of MOSSE_PAESANI[this.tipo].vive?.[this.opera.getClip().name]?.eventi ?? []) if (q > this.primaOpera && q <= t) evento?.(nome, this.radice.localToWorld(new THREE.Vector3(0, 0.1, 0.9))); this.primaOpera = t; }
    else if (this.tCiao < 0) { const t = this.fermo.time; for (const [q, nome] of m.fermo.eventi) if (this.prima <= t ? q > this.prima && q <= t : q > this.prima || q <= t) { const o = this.radice.localToWorld((this.colpo ?? new THREE.Vector3(0, 1, 0)).clone()); if (nome === 'martello' && d < 32) scintille.colpo(o, this.radice.rotation.y); evento?.(nome, o); } this.prima = t; }
  }
}

export async function creaPaesani(scena: THREE.Scene, opzioni: OpzioniPaesani = {}): Promise<Paesani> {
  const mappa = caricaMappa('valle_lumeria'); const trame = await caricaModello(DOVE.replace('/modelli/', '/modelli/leggeri/') + 'trame.glb'); poi(async () => arricchisci(trame.scene, (await caricaModello(DOVE + 'trame.glb')).scene)); // si entra con i quadri a metà, quelli interi arrivano a gioco avviato
  const tutti = new Map<string, Paesano>(); const V = new THREE.Vector3(), Z = new THREE.Vector3(); let giro = 0;
  const regola: Regola = REGOLE[(opzioni.qualita ?? 'alta') as keyof typeof REGOLE] ?? REGOLE.alta, gente = PERSONE_BORGO, macchie = new Macchie(gente.length + GIRI_PAESANI.length), scintille = new Scintille(); scena.add(macchie.mesh, scintille.punti); finoOra.value = regola.fino;
  /** Prima serie: chi si vede appena si entra, con il suo quadro di colori. Seconda e terza (missioni e mestieri): un quadro a testa, si caricano a gioco già partito. */
  const nascenti: { a: Paesano; nuovo: THREE.Material; vero: THREE.Material }[] = [];
  /** Della prima serie, chi non parla e chi sta oltre venti metri da dove si nasce arriva appena dentro, a retino: 0,6 MB in meno prima di giocare. */
  const conChi = new Set(mappa.png.map((p) => p.id)), dopoDentro = (p: { id: string; x: number; z: number }) => !conChi.has(p.id) || Math.hypot(p.x - mappa.nascita.x, p.z - mappa.nascita.z) > 20;
  const metti = (serie: number, trame: THREE.Object3D, tardi = serie > 1) => { const tinte = new Map<number, THREE.Material>(), materiale = (t = 0xffffff) => { let m = tinte.get(t); if (!m) { m = preparaMateriale(trame, t); tinte.set(t, m); } return m; }; return Promise.all(gente.map(async (p, i) => {
    if ((MOSSE_PAESANI[p.modello]?.serie ?? (MOSSE_PAESANI[p.modello] ? 1 : 0)) !== serie || (serie === 1 && dopoDentro(p) !== tardi)) return;
    try {
      const colore = p.modello === 'fabbro' ? PELLE_FABBRO : (p.tinta ?? MOSSE_PAESANI[p.modello].tinta) ? parseInt((p.tinta ?? MOSSE_PAESANI[p.modello].tinta)!.slice(1), 16) : undefined, vero = materiale(colore), nuovo = tardi ? preparaMateriale(trame, colore) : null; if (nuovo) (nuovo.userData.nasce as { value: number }).value = 0;
      const modello = await caricaModello(`${DOVE}${MOSSE_PAESANI[p.modello].come ?? p.modello}.glb`), a = new Paesano(p.id, p.modello, { scene: clonaScheletro(modello.scene), animations: modello.animations }, nuovo ?? vero, p.modello === 'fabbro' ? 0.66 : (i * 0.37) % 1, regola, p.modello === 'fabbro' ? 1 : 0.92 + 0.16 * ((i * 0.618) % 1));
      a.radice.position.set(p.x, mappa.altezza(p.x, p.z), p.z); a.radice.rotation.y = p.dir; scena.add(a.radice); a.radice.updateMatrixWorld(true); tutti.set(p.id, a); if (nuovo) nascenti.push({ a, nuovo, vero });
    } catch (e) { console.error('paesano', p.id, e); }
  })); };
  await metti(1, trame.scene);
  /** I quadri che arrivano dopo, uno per volta: [serie, lettera del file]. */
  const dopo = ([[2, 'b'], [3, 'c']] as const).filter(([n]) => gente.some((p) => MOSSE_PAESANI[p.modello]?.serie === n));
  const cammini: Cammino[] = [], girano: Paesano[] = [], arrivati = new Map<string, Promise<unknown>>();
  /** Le attività ampie di chi c'è già: un file di sole mosse per modello, uno per volta. */
  const vivi = async () => { for (const p of gente) { const a = tutti.get(p.id), m = MOSSE_PAESANI[p.modello]?.come ?? p.modello; if (!a || arrivati.has(p.id)) continue; const c = caricaModello(`${DOVE}vive_${m}.glb`).then((g) => a.impara(g.animations.filter((q) => q.name !== 'cammina'))).catch((e) => console.error('paesani, attività', m, e)); arrivati.set(p.id, c); await c; } };
  /** Chi gira: gli stessi modelli con abiti di un altro colore. Senza ostacolo e senza missioni: ci si passa accanto. */
  const inGiro = async () => { for (const [i, g] of GIRI_PAESANI.slice(0, regola.giri).entries()) try {
    const lettera = { 1: '', 2: '_b', 3: '_c' }[MOSSE_PAESANI[g.modello].serie ?? 1], [corpo, mosse, quadro] = await Promise.all([caricaModello(`${DOVE}${g.modello}.glb`), caricaModello(`${DOVE}vive_${g.modello}.glb`), caricaModello(`${DOVE}trame${lettera}.glb`)]), colore = parseInt(g.tinta.slice(1), 16), vero = preparaMateriale(quadro.scene, colore), nuovo = preparaMateriale(quadro.scene, colore); (nuovo.userData.nasce as { value: number }).value = 0;
    const a = new Paesano(g.id, g.modello, { scene: clonaScheletro(corpo.scene), animations: corpo.animations }, nuovo, 0.3 * i, regola), c = new Cammino(g, MOSSE_PAESANI[g.modello].vive!.cammina.passo!, (0.17 + 0.29 * i) % 1); a.impara(mosse.animations); a.cammino = c; cammini.push(c); girano.push(a); a.radice.position.set(c.x, mappa.altezza(c.x, c.z), c.z); a.radice.rotation.y = c.dir; scena.add(a.radice); tutti.set(g.id, a); nascenti.push({ a, nuovo, vero });
  } catch (e) { console.error('paesani, giro', g.id, e); } };
  /** Chi sta fermo guarda chi gli passa davanti; chi cammina guarda chi incontra. L'eroe vicino viene prima di tutti. */
  const mira = (a: Paesano, eroe: { x: number; z: number }, dEroe: number): [{ x: number; z: number }, number] => { if (a.cammino?.guarda) return [a.cammino.guarda, 1.5]; if (dEroe < 4.5) return [eroe, dEroe]; let m = eroe, d = dEroe; const p = a.radice.position; for (const c of cammini) { if (c === a.cammino) continue; const q = Math.hypot(c.x - p.x, c.z - p.z); if (q < Math.min(d, 6)) { m = c; d = q; } } return [m, d]; };
  const vicini: { a: Paesano; d: number }[] = [];
  const arriva = async () => { for (const [n, l] of dopo) await caricaModello(DOVE + `trame_${l}.glb`).then((t) => metti(n, t.scene)).catch((e) => console.error('paesani, serie', n, e)); }; if (dopo.length) poi(arriva, true); poi(() => metti(1, trame.scene, true), true);
  poi(vivi); poi(inGiro); poi(vivi); /* la seconda volta per chi è arrivato nel frattempo */
  const r: Paesani = {
    evento: opzioni.evento, folla: 0, cammini,
    aggiorna(dt, _tempo, camera, eroe) {
      giro++; for (let i = nascenti.length; i--;) { const n = nascenti[i], q = n.nuovo.userData.nasce as { value: number }; if (n.a.radice.visible) q.value = Math.min(1, q.value + dt / 0.8); if (q.value < 1) continue; n.a.radice.traverse((o) => { const m = o as THREE.Mesh; if (m.material === n.nuovo) m.material = n.vero; }); n.nuovo.dispose(); nascenti.splice(i, 1); }
      camera.getWorldPosition(Z); if (!eroe) { camera.getWorldDirection(V).setY(0).normalize().multiplyScalar(6.5).add(Z); eroe = V; } eroeOra.value.set(eroe.x, 0, eroe.z); let k = 0; macchie.inizia();
      Cammino.incontri(cammini); for (const a of girano) { const c = a.cammino!, p = a.radice.position; c.aggiorna(Math.min(dt, 0.1), eroe, cammini); p.set(c.x, mappa.altezza(c.x, c.z), c.z); a.radice.rotation.y = c.dir; }
      // il primo livello è solo per i più vicini alla camera, in pochi; con la piazza piena per nessuno (o quasi)
      vicini.length = 0; for (const a of tutti.values()) { const d = a.radice.position.distanceTo(Z); if (d < regola.livelli[0] + 1) vicini.push({ a, d }); a.sotto = 0; a.stringe = r.folla >= STRAPIENA ? 0.72 : 1; } vicini.sort((a, b) => a.d - b.d); const pieni = r.folla >= PIENA ? regola.pieniFolla : regola.pieni; for (let i = pieni; i < vicini.length; i++) vicini[i].a.sotto = 1;
      for (const a of tutti.values()) { const p = a.radice.position, dE = Math.hypot(p.x - eroe.x, p.z - eroe.z), [m, dM] = mira(a, eroe, dE); a.aggiorna(dt, p.distanceTo(Z), eroe, Z, dE, giro + k++, macchie, scintille, r.evento, m, dM); } macchie.finisci(); scintille.aggiorna(Math.min(dt, 0.05));
    },
    saluta(id) { tutti.get(id)?.saluta(); },
    intorno(x, z, metri) { const l: { id: string; testa: THREE.Vector3; lontano: number }[] = []; for (const [id, a] of tutti) { const p = a.radice.position, lontano = Math.hypot(p.x - x, p.z - z); if (lontano < metri && a.radice.visible) l.push({ id, testa: a.testa(new THREE.Vector3()), lontano }); } return l; },
    testa(id) { const a = tutti.get(id); if (a) return a.testa(new THREE.Vector3()); const p = gente.find((q) => q.id === id); return p ? new THREE.Vector3(p.x, mappa.altezza(p.x, p.z) + (MOSSE_PAESANI[p.modello]?.testa ?? 1.75) + 0.06, p.z) : new THREE.Vector3(); },
  };
  return r;
}
