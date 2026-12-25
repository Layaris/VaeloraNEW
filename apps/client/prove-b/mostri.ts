// Pagina di prova dei mostri. Parametri: ?mostro=lupo&anim=corre&t=0.3&livello=0&variante=lupo_nero&vista=fianco&nudo=1
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { preparaCaricatore, caricaModello } from '../src/grafica/carica.ts';

type Tinta = { modello: string; colore: string; scala: number; /** 0-1: quanto si spegne il colore del pelo prima della tinta; chiaro: quanto si schiarisce */ grigio?: number; chiaro?: number; ossa?: Record<string, number>; luce?: string; opacita?: number; accessori?: string[]; attacchi?: string[] };
const par = new URLSearchParams(location.search); const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const nudo = par.has('nudo'); if (nudo) $('pannello').style.display = 'none';
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(nudo ? 1 : Math.min(devicePixelRatio, 2)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; document.body.append(r.domElement);
preparaCaricatore(r, 8);
const scena = new THREE.Scene(); scena.background = new THREE.Color('#9fb2c4'); scena.fog = new THREE.Fog('#9fb2c4', 9, 30);
// cielo semplice per i riflessi: azzurro sopra, terra sotto, sole caldo
{ const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d')!; const s = g.createLinearGradient(0, 0, 0, 128); s.addColorStop(0, '#8fadc9'); s.addColorStop(0.48, '#d6dde2'); s.addColorStop(0.52, '#8d7a58'); s.addColorStop(1, '#4a3d2a'); g.fillStyle = s; g.fillRect(0, 0, 256, 128); g.fillStyle = '#fff6df'; g.beginPath(); g.arc(70, 30, 9, 0, 7); g.fill(); const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; scena.environment = new THREE.PMREMGenerator(r).fromEquirectangular(t).texture; scena.environmentIntensity = 0.75; }
const sole = new THREE.DirectionalLight('#ffe9c8', 3.4); sole.position.set(3.2, 5, 2.6); sole.castShadow = true; sole.shadow.mapSize.set(2048, 2048); Object.assign(sole.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -2.4, near: 1, far: 14 }); sole.shadow.normalBias = 0.003; sole.shadow.bias = -0.0004; scena.add(sole);
const terra = new THREE.Mesh(new THREE.CircleGeometry(30, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#8c744c', roughness: 1 })); terra.receiveShadow = true; scena.add(terra);
const righe = new THREE.GridHelper(20, 40, '#6d5a3a', '#7d6844'); righe.position.y = 0.001; scena.add(righe);
const cam = new THREE.PerspectiveCamera(32, 1, 0.05, 80); const giro = new OrbitControls(cam, r.domElement);
const misura = () => { r.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }; addEventListener('resize', misura); misura();

const tinte = (await (await fetch('/modelli/mostri/tinte.json')).json()) as Record<string, Tinta>; const modelli = [...new Set(['lupo', 'volpe', 'cinghiale', 'orso', 'scheletro', ...Object.values(tinte).map((t) => t.modello), ...par.getAll('mostro')])];
const riempi = (s: HTMLSelectElement, v: string[], scelto?: string | null) => { s.replaceChildren(...v.map((x) => new Option(x, x))); if (scelto && v.includes(scelto)) s.value = scelto; };
const sM = $<HTMLSelectElement>('mostro'), sV = $<HTMLSelectElement>('variante'), sA = $<HTMLSelectElement>('anim'), sL = $<HTMLSelectElement>('livello'), vel = $<HTMLInputElement>('velocita');
riempi(sM, modelli, par.get('mostro')); sL.value = par.get('livello') ?? '0';
let mixer: THREE.AnimationMixer | null = null, corpo: THREE.Object3D | null = null, clip: THREE.AnimationClip[] = [], tinta: Tinta | undefined, passo = 0; const fermo = par.get('t');

/** Peli sfumati: la trasparenza della trama diventa copertura dei campioni, quindi niente bordi netti e niente da ordinare. L'opacita' dello schermo resta com'era. */
function sfuma(m: THREE.Material) { m.alphaToCoverage = true; m.alphaTest = 0; m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.ZeroFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; }
/** Velo di sola profondita' davanti al fantasma: si vede in trasparenza lo sfondo, non denti, occhi e zampe che stanno dietro la pelle. */
function velo(o: THREE.Object3D, acceso: boolean) {
  const vecchi: THREE.Object3D[] = [], corpi: THREE.SkinnedMesh[] = []; o.traverse((x) => { const m = x as THREE.SkinnedMesh; if (x.name === 'velo') vecchi.push(x); else if (m.isMesh && m.visible && !['pelo', 'bagliore', 'occhi'].includes((m.material as THREE.Material).name)) corpi.push(m); }); for (const x of vecchi) x.removeFromParent(); if (!acceso) return;
  for (const m of corpi) { const c = m.clone(); c.name = 'velo'; c.material = new THREE.MeshBasicMaterial({ colorWrite: false, side: (m.material as THREE.Material).side }); c.castShadow = c.receiveShadow = false; c.renderOrder = -1; m.parent!.add(c); }
}
/** Un pelo rosso moltiplicato per l'argento resta rosso: qui il colore della trama si spegne prima della tinta. */
function spegni(m: THREE.MeshStandardMaterial, t?: Tinta) {
  const g = t?.grigio ?? 0, c = t?.chiaro ?? 1; m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '').replace('#include <color_fragment>', `vec4 tinta = diffuseColor; diffuseColor = vec4(1.);\n#include <map_fragment>\n#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.35, .5, .15))), ${g.toFixed(3)}) * ${c.toFixed(3)}; diffuseColor *= tinta;`); }; m.customProgramCacheKey = () => `spento${g}|${c}`; m.needsUpdate = true;
}
function applica(o: THREE.Object3D, t?: Tinta) {
  velo(o, false);
  o.traverse((x) => { if (x.name.startsWith('acc_')) x.visible = t?.accessori?.includes(x.name) ?? false; const m = x as THREE.SkinnedMesh; if (!m.isMesh) return; m.castShadow = (m.material as THREE.Material).name !== 'pelo'; m.receiveShadow = true; (m.material as THREE.Material).shadowSide = THREE.DoubleSide; m.frustumCulled = false; const mt = m.material as THREE.MeshStandardMaterial; if (mt.name === 'pelo') { m.visible = (!x.name.startsWith('acc_') || x.visible) && (t?.opacita ?? 1) >= 1; sfuma(mt); } /* le strisce trasparenti si bucano a vicenda: il fantasma resta liscio */ if (mt.name === 'bagliore' || mt.name === 'occhi') return; mt.color.set(t?.colore ?? '#ffffff'); spegni(mt, t); mt.emissive.set(t?.luce ?? '#000000'); mt.transparent = (t?.opacita ?? 1) < 1; mt.opacity = t?.opacita ?? 1; });
  velo(o, (t?.opacita ?? 1) < 1);
}
/** Le ossa ingrandite cambiano la sagoma della variante: si applicano dopo ogni passo dell'animazione. */
function ossa() { if (!corpo || !tinta?.ossa) return; for (const [n, k] of Object.entries(tinta.ossa)) corpo.getObjectByName(n)?.scale.setScalar(k); }
function suona(nome: string, t?: number) { if (!mixer) return; mixer.stopAllAction(); const c = clip.find((x) => x.name === nome); if (!c) return; const a = mixer.clipAction(c); a.reset().play(); mixer.setTime(Math.min(t ?? 0, c.duration - 1e-3)); ossa(); }
async function carica() {
  const nome = sM.value, l = sL.value; const base = await caricaModello(`/modelli/mostri/${nome}.glb`); const g = l === '0' ? base : await caricaModello(`/modelli/mostri/${nome}_l${l}.glb`).catch(() => base);
  if (corpo) scena.remove(corpo); corpo = g.scene; clip = base.animations; tinta = tinte[sV.value]; corpo.scale.setScalar(tinta?.scala ?? 1); applica(corpo, tinta); scena.add(corpo); mixer = new THREE.AnimationMixer(corpo);
  /* ognuno mostra solo le mosse della sua arma: chi ha la spada non tira con l'arco */ const armi = ['attacca1', 'attacca2', 'attacca3', 'parata', 'tiro']; riempi(sA, clip.map((c) => c.name).filter((n) => !tinta?.attacchi || !armi.includes(n) || tinta.attacchi.includes(n)), sA.value || par.get('anim')); suona(sA.value, fermo ? +fermo : 0); r.info.reset(); r.render(scena, cam);
  let tri = 0, ver = 0; corpo.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh && m.name !== 'velo') { tri += (m.geometry.index?.count ?? 0) / 3; ver += m.geometry.attributes.position!.count; } }); $('misure').textContent = `Triangoli: ${tri}\nVertici: ${ver}\nAnimazioni: ${clip.length}`;
}
const varianti = () => riempi(sV, Object.keys(tinte).filter((k) => tinte[k]!.modello === sM.value), par.get('variante'));
sM.onchange = () => { varianti(); void carica().then(() => inquadra('tre')).then(() => suona(sA.value)); }; sV.onchange = sL.onchange = () => void carica(); sA.onchange = () => { inquadra('tre'); comprendi(sA.value, tempi(sA.value), 'tre'); suona(sA.value); };
function inquadra(v: string) {
  const p = new THREE.Vector3(); suona('fermo', 0); corpo!.updateMatrixWorld(true); const b = corpo!.getObjectByName('testa'); if (b) b.getWorldPosition(p); else new THREE.Box3().setFromObject(corpo!).getCenter(p).multiplyScalar(1.7).setX(0).setZ(0.2); const h = p.y, k = Math.max(h / 0.885, p.z / 0.57); const c = new THREE.Vector3(0, h * 0.52, p.z - 0.52 * k); const m = p.clone().add(new THREE.Vector3(0, -0.01 * k, 0.09 * k));
  const V: Record<string, [THREE.Vector3, THREE.Vector3]> = { fianco: [new THREE.Vector3(3.0 * k, 0.10 * k, 0).add(c), c], davanti: [new THREE.Vector3(0.05, h * 0.9, p.z + 2.0 * k), new THREE.Vector3(0, h * 0.56, 0)], tre: [new THREE.Vector3(1.75 * k, h * 1.0, p.z + 1.45 * k), c], dietro: [new THREE.Vector3(2.0 * k, h * 1.5, p.z - 3.6 * k), c], muso: [new THREE.Vector3(0.66 * k, 0.09 * k, 0.66 * k).add(m), m.clone().add(new THREE.Vector3(0, 0.02 * k, 0.03 * k))], profilo: [new THREE.Vector3(1.0 * k, 0.02 * k, 0.02 * k).add(m), m], fronte: [new THREE.Vector3(0.05 * k, 0.03 * k, 1.05 * k).add(m), m], gioco: [new THREE.Vector3(3.6, 5.2, 7.5), c], largo: [new THREE.Vector3(3.9 * k, 0.4 * k, 0.9 * k).add(c), c] };
  V.destra = [V.fianco![0].clone().setX(-V.fianco![0].x), V.fianco![1]];
  if (v[0] === '@') { const [az = 45, el = 10, d = 1, y = 0.5, z = 0, x = 0] = v.slice(1).split(',').map(Number), a = az * Math.PI / 180, e = el * Math.PI / 180, q = new THREE.Vector3(x, y, z); V[v] = [new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(d).add(q), q]; }   // vista libera: @giro,alzata,distanza,y,z,x
  const [a, t] = V[v] ?? V.tre!; cam.position.copy(a); giro.target.copy(t); giro.update(); cam.updateMatrixWorld();
}
/** Sposta e allontana la camera quanto basta perche' tutto il corpo resti nell'inquadratura (balzi, cadute). momenti: istanti della mossa da comprendere. */
function comprendi(anim: string, momenti: number[], vista: string) {
  if (vista === 'gioco' || vista[0] === '@' || !corpo) return; const testa = corpo.getObjectByName('testa');
  if (['muso', 'profilo', 'fronte'].includes(vista)) { if (!testa) return; const dove = () => { corpo!.updateMatrixWorld(true); return testa.getWorldPosition(new THREE.Vector3()); }; suona('fermo', 0); const a = dove(); suona(anim, momenti[0]); const d = dove().sub(a); cam.position.add(d); giro.target.add(d); cam.position.y = Math.max(cam.position.y, 0.12); giro.update(); return; }
  const punti: THREE.Vector3[] = []; for (const t of momenti) { suona(anim, t); corpo.updateMatrixWorld(true); corpo.traverse((o) => { if ((o as THREE.Bone).isBone) punti.push(new THREE.Vector3().setFromMatrixPosition(o.matrixWorld)); }); } if (!punti.length) return;
  const mezzo = new THREE.Box3().setFromPoints(punti); const c = mezzo.getCenter(new THREE.Vector3()); const v = cam.position.clone().sub(giro.target); const q = new THREE.Vector3(); c.y = Math.max(c.y, 0.3); if (vista !== 'davanti') giro.target.copy(c);
  for (let i = 0; i < 12; i++) { cam.position.copy(giro.target).add(v); cam.lookAt(giro.target); cam.updateMatrixWorld(); let m = 0; for (const p of punti) { q.copy(p).project(cam); m = Math.max(m, Math.abs(q.x), Math.abs(q.y)); } if (m > 0.78) v.multiplyScalar(1.07); else break; }
  giro.update();
}
const tempi = (n: string) => { const d = clip.find((c) => c.name === n)?.duration ?? 0; return Array.from({ length: 12 }, (_, i) => (d * i) / 11); };
varianti(); await carica(); inquadra(par.get('vista') ?? 'tre'); suona(sA.value, fermo ? +fermo : 0);
// per gli scatti automatici
/** Palco per i confronti: quanti mostri si vogliono, ognuno al suo posto e nel suo istante, con la camera ferma dove si dice. */
type Posa = { specie: string; x?: number; z?: number; giro?: number; anim?: string; t?: number; livello?: number }; const inScena: THREE.Object3D[] = [];
async function palco(chi: Posa[], occhio: number[], mira: number[], campo = 32) {
  if (corpo) corpo.visible = false; for (const o of inScena.splice(0)) scena.remove(o);
  for (const q of chi) {
    const t = tinte[q.specie]!, base = await caricaModello(`/modelli/mostri/${t.modello}.glb`), g = q.livello ? await caricaModello(`/modelli/mostri/${t.modello}_l${q.livello}.glb`) : base, o = clone(g.scene);
    o.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) m.material = (m.material as THREE.Material).clone(); }); o.visible = true; applica(o, t); o.scale.setScalar(t.scala); o.position.set(q.x ?? 0, 0, q.z ?? 0); o.rotation.y = ((q.giro ?? 0) * Math.PI) / 180; scena.add(o); inScena.push(o);
    const mx = new THREE.AnimationMixer(o), c = base.animations.find((x) => x.name === (q.anim ?? 'fermo')); if (c) { mx.clipAction(c).play(); mx.setTime(Math.max(0, Math.min((q.t ?? 0) < 0 ? c.duration : (q.t ?? 0), c.duration - 1e-3))); } for (const [n, k] of Object.entries(t.ossa ?? {})) o.getObjectByName(n)?.scale.setScalar(k);
  }
  cam.fov = campo; cam.updateProjectionMatrix(); cam.position.fromArray(occhio); giro.target.fromArray(mira); giro.update(); sole.target.position.fromArray(mira); scena.add(sole.target); sole.position.set(3.2, 5, 2.6).add(sole.target.position); const l = Math.max(2.4, cam.position.distanceTo(giro.target) * 0.55); Object.assign(sole.shadow.camera, { left: -l, right: l, top: l, bottom: -l, far: 24 }); sole.shadow.camera.updateProjectionMatrix(); r.render(scena, cam); return r.domElement.toDataURL('image/png');
}
Object.assign(window, { palco, durate: async (specie: string) => Object.fromEntries((await caricaModello(`/modelli/mostri/${tinte[specie]!.modello}.glb`)).animations.map((c) => [c.name, c.duration])), scatto(anim: string, t: number, vista: string) { inquadra(vista); comprendi(anim, [t], vista); suona(anim, t); r.render(scena, cam); return r.domElement.toDataURL('image/png'); }, durata: (n: string) => clip.find((c) => c.name === n)?.duration ?? 0, pronto: true });
const orologio = new THREE.Timer(); r.setAnimationLoop((ms) => { orologio.update(ms); if (fermo === null && !nudo) { passo = orologio.getDelta(); mixer?.update(passo * +vel.value); ossa(); } if (!nudo) { giro.update(); r.render(scena, cam); } });
