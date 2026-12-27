// Il contorno di chi si sta colpendo nelle Tre Torri: un filo d'arancio attorno alla sua sagoma che si vede anche attraverso i corpi e gli effetti. Fuori dalla guerra non esiste e non costa niente.
// Come: il bersaglio si dipinge una volta in bianco su un'immagine piccola tagliata attorno a lui, poi un foglietto disegnato per ultimo ne tiene solo il bordo.
// Il foglietto si passa due volte, alla distanza del bersaglio: pieno dove davanti c'è qualcosa, tenue dove il corpo è già in vista. Il filo è chiaro con un orlo scuro: si legge anche senza vedere i colori, e lo ha una persona sola.
import * as THREE from 'three';
import type { Presenza } from '../gioco/altri.ts';
import type { Folla } from '../personaggi/folla.ts';
import { COLORE_SQUADRA } from './squadra.ts';

/** metri attorno al petto che entrano nell'immagine */ const RAGGIO = 1.6, /** il foglietto sta un po' davanti al corpo, così non è lui stesso a coprirlo */ AVANTI = 0.6, /** quanto si vede quando il corpo è già in vista; gli effetti non contano come corpi, quindi non può essere troppo poco */ TENUE = 0.8, /** spessore del filo, in punti dello schermo */ FILO = 1.7;
const VERT = 'uniform vec4 dove; uniform float fondo; varying vec2 u; void main(){ u=position.xy*.5+.5; gl_Position=vec4(dove.xy+position.xy*dove.zw,fondo,1.); }';
const FRAG = `varying vec2 u; uniform sampler2D sagoma; uniform vec2 passo; uniform vec3 colore; uniform float forza;
float s(vec2 d){ return texture2D(sagoma,u+d*passo).a; } /* la copertura, non il colore: un panno scuro vale come uno chiaro */
void main(){ float dentro=s(vec2(0.)),filo=0.,orlo=0.; for(int i=0;i<12;i++){ float a=float(i)*.5236; vec2 d=vec2(cos(a),sin(a)); filo=max(filo,s(d)); orlo=max(orlo,s(d*2.3)); }
 filo*=1.-dentro; orlo*=(1.-dentro)*(1.-filo)*.9; float al=(filo+orlo)*forza; if(al<.02) discard; gl_FragColor=vec4(mix(vec3(.035,.012,.004),colore,filo/(filo+orlo)),al);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

export type Contorno = ReturnType<typeof creaContorno>;
export function creaContorno(scena: THREE.Scene, camera: THREE.PerspectiveCamera, /** lato dell'immagine piccola */ lato = 384, /** per la sagoma si usa la copia più leggera del corpo, quella che si vede da lontano: stessa forma, un quinto dei triangoli */ leggero = false) {
  const tela = new THREE.WebGLRenderTarget(lato, lato, { depthBuffer: false }), palco = new THREE.Scene(), occhio = new THREE.Camera(), comune = { dove: { value: new THREE.Vector4() }, fondo: { value: 0 }, sagoma: { value: tela.texture }, passo: { value: new THREE.Vector2() }, colore: { value: new THREE.Color(COLORE_SQUADRA[1]).multiplyScalar(1.7) } };
  palco.matrixWorldAutoUpdate = occhio.matrixWorldAutoUpdate = false;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const foglio = (nome: string, forza: number, depthFunc: THREE.DepthModes) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...comune, forza: { value: forza } }, transparent: true, depthWrite: false, depthFunc })); m.name = nome; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 9000; m.visible = false; return m; };
  const fogli = [foglio('contorno_coperto', 1, THREE.GreaterDepth), foglio('contorno_in_vista', TENUE, THREE.LessEqualDepth)], radice = new THREE.Group(); radice.name = 'contorno_bersaglio'; radice.add(...fogli); scena.add(radice);

  // le maglie del corpo vero, ridette in bianco: stessa forma e stesse ossa, un materiale che non prende luce
  const bianchi = new WeakMap<THREE.Material, THREE.Material>(), rigide: THREE.Mesh[] = [], vive: THREE.SkinnedMesh[] = [], vuota = new THREE.BufferGeometry();
  const bianco = (m: THREE.MeshStandardMaterial) => { let b = bianchi.get(m); if (!b) bianchi.set(m, (b = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, depthTest: false, depthWrite: false, toneMapped: false, ...(m.alphaTest > 0 && m.map && { alphaTest: m.alphaTest, map: m.map }) }))); return b; };
  const pronta = <T extends THREE.Mesh>(m: T) => { m.frustumCulled = false; m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; palco.add(m); return m; };
  const vero = (m: THREE.SkinnedMesh) => { const k = m.material as THREE.MeshStandardMaterial; return m.isSkinnedMesh && k.isMeshStandardMaterial && k.colorWrite; }, triangoli = (m: THREE.Mesh) => m.geometry.index?.count ?? Infinity, magre = new Map<string, THREE.SkinnedMesh>();
  function corpo(radice: THREE.Object3D) {
    magre.clear(); if (leggero) radice.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isMesh || !vero(m)) return; const q = magre.get(m.name); if (!q || triangoli(m) < triangoli(q)) magre.set(m.name, m); });
    let r = 0, v = 0; radice.traverseVisible((o) => { let m = o as THREE.SkinnedMesh; if (m.isMesh && magre.size && vero(m)) m = magre.get(m.name) ?? m; if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh) return; const mat = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.MeshStandardMaterial; if (!mat?.isMeshStandardMaterial || !mat.colorWrite || !mat.depthWrite || mat.transparent) return; /* ombre, bagliori e scie non fanno la sagoma */
      let q: THREE.Mesh; if (m.isSkinnedMesh) { const k = (vive[v++] ??= pronta(new THREE.SkinnedMesh(vuota))); k.skeleton = m.skeleton; k.bindMode = m.bindMode; k.bindMatrix.copy(m.bindMatrix); k.bindMatrixInverse.copy(m.bindMatrixInverse); q = k; } else q = rigide[r++] ??= pronta(new THREE.Mesh(vuota)); q.geometry = m.geometry; q.material = bianco(mat); q.matrixWorld.copy(m.matrixWorld); q.visible = true; });
    for (let i = r; i < rigide.length; i++) rigide[i]!.visible = false; for (let i = v; i < vive.length; i++) vive[i]!.visible = false; return r + v;
  }

  let chi: Presenza | null = null, sua: THREE.Mesh[] = []; const c = new THREE.Vector3(), taglio = new THREE.Matrix4(), misura = new THREE.Vector2(), era = new THREE.Color();
  const spento = () => { for (const f of fogli) f.visible = false; return 0; };
  /** dipinge la sagoma; torna quante maglie ha disegnato, 0 = niente contorno */
  function dipingi(r: THREE.WebGLRenderer): number {
    const p = chi; if (!p || !p.radice.visible) return spento(); const P = camera.projectionMatrix.elements; c.copy(p.radice.position); c.y += 0.95; c.applyMatrix4(camera.matrixWorldInverse); const z = -c.z; if (z < 0.6) return spento();
    const vicino = Math.max(0.35, z - 0.45), hx = (P[0]! * RAGGIO) / vicino, hy = (P[5]! * RAGGIO) / vicino, x = (P[0]! * c.x) / z, y = (P[5]! * c.y) / z; if (Math.abs(x) > 1 + hx || Math.abs(y) > 1 + hy) return spento();
    for (const m of sua) m.visible = false; let n = 0; const vero = p.vero && p.attesa < 0 && !p.cede ? p.vero : null, folla = (p as unknown as { c: { folla: Folla } }).c.folla;
    if (vero?.radice.visible) n = corpo(vero.radice); else { corpo(palcoVuoto); const s = folla.sagoma(p.figura); if (s) { sua = s; for (const m of s) { if (m.parent !== palco) palco.add(m); if (m.visible) n++; } } } if (!n) return spento();
    occhio.matrixWorld.copy(camera.matrixWorld); occhio.matrixWorldInverse.copy(camera.matrixWorldInverse); occhio.projectionMatrix.multiplyMatrices(taglio.set(1 / hx, 0, 0, -x / hx, 0, 1 / hy, 0, -y / hy, 0, 0, 1, 0, 0, 0, 0, 1), camera.projectionMatrix);
    const prima = r.getRenderTarget(), al = r.getClearAlpha(), ombre = r.shadowMap.autoUpdate; r.getClearColor(era); r.setClearColor(0x000000, 0); r.shadowMap.autoUpdate = false; r.setRenderTarget(tela); r.render(palco, occhio); r.setRenderTarget(prima); r.setClearColor(era, al); r.shadowMap.autoUpdate = ombre;
    r.getDrawingBufferSize(misura); const filo = FILO * r.getPixelRatio() * Math.max(1, misura.y / r.getPixelRatio() / 620); comune.passo.value.set(filo / (hx * misura.x), filo / (hy * misura.y)); comune.dove.value.set(x, y, hx, hy); const zc = -Math.max(0.3, z - AVANTI); comune.fondo.value = (P[10]! * zc + P[14]!) / -zc; for (const f of fogli) f.visible = true; return n;
  }
  const palcoVuoto = new THREE.Group();
  /** disegni aggiunti nell'ultimo fotogramma */ let costo = 0;
  const prima = (r: THREE.WebGLRenderer, _s: THREE.Scene, k: THREE.Camera) => { if (k !== camera) { spento(); return; } /* specchi e ritratti guardano da un'altra parte */ const n = dipingi(r); costo = n && n + 2; };
  const niente = scena.onBeforeRender; let acceso = false;
  return {
    /** a ogni fotogramma: chi si sta colpendo, o nessuno */ segui(p: Presenza | null) { chi = p; const si = !!p; if (si === acceso) return; acceso = si; scena.onBeforeRender = si ? (prima as unknown as typeof scena.onBeforeRender) : niente; if (!si) { spento(); costo = 0; } },
    get costo() { return costo; }, get chi() { return chi; }, fogli, tela,
  };
}
