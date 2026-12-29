// Come arriva un corpo: si entra con il livello medio e con il rilievo a metà, quello da vicino scende a gioco avviato e prende il suo posto senza che si veda un vuoto.
// I tre livelli hanno le stesse immagini a tre misure: se ne tiene una sola serie, la più grande scaricata, e i livelli lontani usano le sue versioni ridotte.
import * as THREE from 'three';
import { clone as clonaScheletro } from 'three/addons/utils/SkeletonUtils.js';
import { arricchisci, caricaModello, prestaImmagini } from '../grafica/carica.ts';
import { dopo } from '../grafica/dopo.ts';
import { misura, opaco } from './opaco.ts';

/** taglio dei bordi delle stoffe nel livello da vicino (art/sorgenti/personaggi/guerriero/finisci.mjs) */
const BORDO = 0.5;
export interface Arrivo { livelli: THREE.Object3D[]; /** chi è già in scena quando arriva il livello da vicino */ attende: Set<() => void>; /** il livello da vicino serve adesso: lo specchio della creazione */ subito(): Promise<void> }

/**
 * @param vicino scarica anche il livello da vicino (mai in qualità bassa, dove non si vede)
 * @param rifinisci quello che si fa a ogni modello appena arriva
 */
export async function arrivaCorpo(dove: string, id: string, vicino: boolean, rifinisci: (s: THREE.Object3D) => void): Promise<Arrivo> {
  const L = dove.replace('/modelli/', '/modelli/leggeri/'), [l1, l2] = await Promise.all([caricaModello(`${L}${id}_l1.glb`), caricaModello(`${L}${id}_l2.glb`)]);
  prestaImmagini(l1.scene, l2.scene); for (const g of [l1, l2]) rifinisci(g.scene);
  const primo = clonaScheletro(l1.scene), propri = new Map<string, THREE.MeshStandardMaterial>(); primo.traverse((o) => {
    const k = o as THREE.Mesh, q = k.material as THREE.MeshStandardMaterial | undefined; if (!q) return; let n = propri.get(q.name); if (!n) { n = q.clone(); opaco(n, k); if (n.alphaTest > 0) n.alphaTest = BORDO; propri.set(q.name, n); } k.material = n; });
  const a: Arrivo = { livelli: [primo, l1.scene, l2.scene], attende: new Set(), subito: () => (chiesto ??= vicinissimo()) }; let chiesto: Promise<void> | null = null;
  const vicinissimo = async () => {
    const intero = await caricaModello(`${dove}${id}_${vicino ? 'l0' : 'l1'}.glb`); await arricchisci(l1.scene, intero.scene); if (!vicino) return;
    intero.scene.traverse((o) => { const k = o as THREE.Mesh, q = k.material as THREE.MeshStandardMaterial | undefined; if (!q) return; k.castShadow = k.receiveShadow = true; const p = propri.get(q.name); if (p) misura(p, k); /* la forma da vicino è compressa a modo suo */ k.material = p ?? q; }); a.livelli[0] = intero.scene;
    for (const f of a.attende) { f(); await new Promise((r) => setTimeout(r, 20)); } a.attende.clear();
  }; dopo(a.subito);
  return a;
}
/** Il ferro e le mosse con cui una classe nasce. Chi entra con un'altra arma in mano li riceve a gioco avviato (28/12/2026: pesavano più di un megabyte sull'ingresso). */
export async function arrivaFerro(dove: string, mosse: string, ferro: string, rifinisci: (s: THREE.Object3D) => void): Promise<{ arma: THREE.Object3D; mosse: THREE.AnimationClip[] }> {
  const [m, arma] = await Promise.all([caricaModello(`${dove}${mosse}.glb`), caricaModello(`${dove.replace('/modelli/', '/modelli/leggeri/')}${ferro}.glb`)]); rifinisci(arma.scene);
  dopo(async () => arricchisci(arma.scene, (await caricaModello(`${dove}${ferro}.glb`)).scene)); return { arma: arma.scene, mosse: m.animations };
}
/** Le maglie già in scena prendono la forma nuova; ossa, materiali e colori restano i loro. */
export function cambiaForma(maglie: THREE.SkinnedMesh[], nuovo: THREE.Object3D, osso: (nome: string) => THREE.Bone) {
  const forme: THREE.SkinnedMesh[] = []; nuovo.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) forme.push(o as THREE.SkinnedMesh); });
  maglie.forEach((m, i) => { const s = forme.find((f) => f.name === m.name) ?? forme[i]; if (!s) return; m.geometry = s.geometry; m.position.copy(s.position); m.quaternion.copy(s.quaternion); m.scale.copy(s.scale); m.bind(new THREE.Skeleton(s.skeleton.bones.map((b) => osso(b.name)), s.skeleton.boneInverses), s.bindMatrix); });
}
