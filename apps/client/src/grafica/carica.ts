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
/** scaricati in anticipo e non ancora aperti */ const scorte = new Map<string, ArrayBuffer>(); /** e quelli che stanno arrivando: null se ci si è fermati */ const arrivano = new Map<string, Promise<unknown>>();
/** modelli che per ora si fanno aspettare: chi li chiede li avrà quando si lasciano andare */ const cancelli = new Map<string, { attesa: Promise<void>; apri: () => void }>();
/** già chiesto e non fermo al cancello */ const partito = (p: string) => pronti.has(p) && !cancelli.has(p);
const cartella = (p: string) => p.slice(0, p.lastIndexOf('/') + 1);
/**
 * Scarica dei modelli senza aprirli, e si può smettere a metà: chi li chiede dopo con caricaModello li trova qui. Se intanto li chiede il gioco, aspetta questo scaricamento invece di farne un altro; se qui ci si ferma, li scarica per conto suo.
 */
export async function scorta(percorsi: string[], ferma: AbortSignal): Promise<void> {
  const prendi = async (p: string) => { const r = await fetch(COMPRESSI ? p.slice(0, -4) + '.glz' : p, { signal: ferma, priority: 'low' }); if (!r.ok || !r.body) throw new Error(`${p}: ${r.status}`);
    const b = await (COMPRESSI ? new Response(r.body.pipeThrough(new DecompressionStream('gzip'))) : r).arrayBuffer(); if (!ferma.aborted) scorte.set(p, b); };
  await Promise.all(percorsi.map((p) => { if (partito(p) || scorte.has(p)) return; const q = arrivano.get(p) ?? prendi(p).finally(() => arrivano.delete(p)); if (!arrivano.has(p)) arrivano.set(p, q); return q; }));
}
/** butta quello che è stato scaricato in anticipo e non serve più */ export const vuotaScorte = () => scorte.clear();
/** chi chiede questo modello aspetta che lo si lasci andare; falso se è già stato chiesto */
export function trattieni(p: string): boolean { if (pronti.has(p) && !cancelli.has(p)) return false; if (!cancelli.has(p)) { let apri = () => {}; const attesa = new Promise<void>((f) => { apri = f; }); cancelli.set(p, { attesa, apri }); } return true; }
export function lascia(p: string) { cancelli.get(p)?.apri(); cancelli.delete(p); }
async function leggi(percorso: string): Promise<GLTF> {
  await cancelli.get(percorso)?.attesa;
  await arrivano.get(percorso)?.catch(() => null); const gia = scorte.get(percorso); if (gia) { scorte.delete(percorso); return loader!.parseAsync(gia, cartella(percorso)); }
  if (!COMPRESSI) return loader!.loadAsync(percorso); const r = await fetch(percorso.slice(0, -4) + '.glz'); if (!r.ok || !r.body) throw new Error(`${percorso}: ${r.status}`);
  return loader!.parseAsync(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), cartella(percorso));
}

export function preparaCaricatore(renderer: THREE.WebGLRenderer, filtro: number) {
  scheda = renderer; anisotropia = Math.min(filtro, renderer.capabilities.getMaxAnisotropy());
  ktx = new KTX2Loader().setTranscoderPath('/decodificatori/').detectSupport(renderer);
  loader = new GLTFLoader().setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder);
}

/** il filtro delle immagini scelto con la qualità: 2 vuol dire telefono piccolo */ export const filtroScelto = () => anisotropia;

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

/** quelle che stanno arrivando o che qualcuno usa ancora: la stessa immagine non si scarica due volte */ const inArrivo = new Map<string, Promise<THREE.Texture>>(), vive = new Map<string, WeakRef<THREE.Texture>>();
/** Texture del mondo: accetta .ktx2 oppure .webp/.png. Ognuno riceve la sua, da buttare quando vuole; l'immagine sotto è una sola. */
export async function caricaTexture(percorso: string, colore: boolean, ripeti = true): Promise<THREE.Texture> {
  const altra = vive.get(percorso)?.deref() ?? await inArrivo.get(percorso)?.catch(() => undefined); let t: THREE.Texture;
  if (altra) t = altra.clone(); else { const p = (percorso.endsWith('.ktx2') ? ktx! : new THREE.TextureLoader()).loadAsync(percorso) as Promise<THREE.Texture>; inArrivo.set(percorso, p); try { t = await p; vive.set(percorso, new WeakRef(t)); } finally { inArrivo.delete(percorso); } }
  t.colorSpace = colore ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = ripeti ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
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
