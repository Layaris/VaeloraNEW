// Carica i modelli una volta sola: GLB con geometria meshopt e texture KTX2.
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

let loader: GLTFLoader | null = null; let ktx: KTX2Loader | null = null;
const pronti = new Map<string, Promise<GLTF>>();
let anisotropia = 4;

export function preparaCaricatore(renderer: THREE.WebGLRenderer, filtro: number) {
  anisotropia = Math.min(filtro, renderer.capabilities.getMaxAnisotropy());
  ktx = new KTX2Loader().setTranscoderPath('/decodificatori/').detectSupport(renderer);
  loader = new GLTFLoader().setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder);
}

export function caricaModello(percorso: string): Promise<GLTF> {
  if (!loader) throw new Error('chiama prima preparaCaricatore');
  let p = pronti.get(percorso);
  if (!p) {
    p = loader.loadAsync(percorso).then((g) => {
      g.scene.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
        if (!m) return;
        for (const t of [m.map, m.normalMap, m.roughnessMap]) if (t) t.anisotropy = anisotropia;
      });
      return g;
    });
    pronti.set(percorso, p);
  }
  return p;
}

/** Texture del mondo: accetta .ktx2 oppure .webp/.png. */
export async function caricaTexture(percorso: string, colore: boolean, ripeti = true): Promise<THREE.Texture> {
  const t = percorso.endsWith('.ktx2') ? await ktx!.loadAsync(percorso) : await new THREE.TextureLoader().loadAsync(percorso);
  t.colorSpace = colore ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (ripeti) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = anisotropia;
  return t;
}
