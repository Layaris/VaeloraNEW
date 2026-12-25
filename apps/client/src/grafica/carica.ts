// Carica i modelli una volta sola: GLB con geometria meshopt e texture KTX2.
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

let loader: GLTFLoader | null = null; let ktx: KTX2Loader | null = null;
const pronti = new Map<string, Promise<GLTF>>();
let anisotropia = 4, scheda: THREE.WebGLRenderer | null = null;
/** Nella versione finale ogni modello c'è anche compresso (.glz, tools/leggeri.mjs): si apre qui, così non dipende da come è regolato il server. */
const COMPRESSI = import.meta.env.PROD && typeof DecompressionStream !== 'undefined';
async function leggi(percorso: string): Promise<GLTF> {
  if (!COMPRESSI) return loader!.loadAsync(percorso); const r = await fetch(percorso.slice(0, -4) + '.glz'); if (!r.ok || !r.body) throw new Error(`${percorso}: ${r.status}`);
  return loader!.parseAsync(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), percorso.slice(0, percorso.lastIndexOf('/') + 1));
}

export function preparaCaricatore(renderer: THREE.WebGLRenderer, filtro: number) {
  scheda = renderer; anisotropia = Math.min(filtro, renderer.capabilities.getMaxAnisotropy());
  ktx = new KTX2Loader().setTranscoderPath('/decodificatori/').detectSupport(renderer);
  loader = new GLTFLoader().setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder);
}

export function caricaModello(percorso: string): Promise<GLTF> {
  if (!loader) throw new Error('chiama prima preparaCaricatore');
  let p = pronti.get(percorso);
  if (!p) {
    p = leggi(percorso).then((g) => {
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

const CASELLE = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap'] as const;
const materiali = (radice: THREE.Object3D) => { const m = new Map<string, THREE.MeshStandardMaterial>(); radice.traverse((o) => { const q = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (q) m.set(q.name, q); }); return m; };
/** I materiali di `a` senza immagini prendono quelle dei materiali con lo stesso nome in `da`. Tenere una copia sola fa risparmiare memoria anche alla scheda video. */
export function prestaImmagini(da: THREE.Object3D, a: THREE.Object3D) { const m = materiali(da); for (const [n, q] of materiali(a)) { const o = m.get(n); if (!o) continue; for (const k of CASELLE) q[k] ??= o[k]; q.normalScale.copy(o.normalScale); q.needsUpdate = true; } }
/**
 * Le immagini piccole con cui si è entrati diventano quelle intere, senza cambiare oggetto: chiunque le stia usando (copie, colori del regno, bagliori) le vede più nitide e basta.
 * Una per fotogramma, così la scheda video non si ferma.
 */
export async function arricchisci(radice: THREE.Object3D, intera: THREE.Object3D) {
  const vere = materiali(intera), fatte = new Map<THREE.Texture, THREE.Texture>(); for (const [n, q] of materiali(radice)) for (const k of CASELLE) { const a = q[k], b = vere.get(n)?.[k]; if (a && b && a !== b) fatte.set(a, b); }
  for (const [a, b] of fatte) {
    if ((a.image as { width: number }).width >= (b.image as { width: number }).width) continue;
    a.dispose(); a.source = b.source; a.mipmaps = b.mipmaps; a.format = b.format; a.needsUpdate = true; scheda?.initTexture(a); await new Promise((r) => setTimeout(r, 30));
  }
}
